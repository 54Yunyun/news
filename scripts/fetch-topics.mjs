import { readFile } from 'node:fs/promises'
import { loadEnv, redact, readEnv } from './lib/env.mjs'
import { completeJson, configureLlmCalls, llmCallCount, llmCallLimitValue, llmLimitReached } from './lib/llm.mjs'
import {
  applyTopicSummary,
  buildTopicSummaryPrompt,
  buildTopicsFile,
  dedupeTopicItems,
  googleNewsRssUrl,
  parseTopicFeed,
  toFallbackTopicItem,
  topicSummarySystem,
  withinDays,
} from './lib/topics.mjs'
import { writeJson } from './lib/write-json.mjs'

const configFile = new URL('./topics.json', import.meta.url)
const outputFile = new URL('../public/data/topics.json', import.meta.url)

// 讀取正整數設定，不合法時退回預設值
// value: 設定值
// fallback: 預設值
// 回傳: 正整數
const positive = (value, fallback) => (Number.isInteger(value) && value > 0 ? value : fallback)

// 讀取上一份 topics.json，用來沿用已摘要過的文章，減少模型呼叫
// 回傳: 依網址索引的舊項目 Map
const readPreviousIndex = async () => {
  const index = new Map()
  try {
    const data = JSON.parse(await readFile(outputFile, 'utf8'))
    for (const topic of data?.topics ?? []) {
      for (const item of topic?.items ?? []) {
        if (item?.url && item?.title) index.set(item.url, item)
      }
    }
  } catch {
    // 尚無舊檔或無法解析時從空索引開始
  }
  return index
}

// 抓取單一查詢來源的 Google News RSS
// topicId: 專區代碼
// query: 查詢設定物件
// 回傳: 草稿陣列
const fetchQuery = async (topicId, query) => {
  const url = query.url || googleNewsRssUrl(query)
  try {
    const res = await fetch(url, {
      headers: {
        'user-agent': 'daily-briefing/1.0',
        accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const items = parseTopicFeed(await res.text(), topicId, query.id || 'rss')
    console.log(`[topics] ${topicId}/${query.id || 'rss'} 取得 ${items.length} 則`)
    return items
  } catch (err) {
    console.error(`[topics] 略過 ${topicId}/${query.id || 'rss'}：${redact(err?.message)}`)
    return []
  }
}

// 為專區未摘要的新項目呼叫模型整理為繁體中文，失敗或無金鑰時安全退回原文
// topic: 專區設定
// drafts: 待整理的新草稿
// hasLlm: 是否已設定模型金鑰
// 回傳: 專區新聞項目陣列
const summarizeTopicDrafts = async (topic, drafts, hasLlm) => {
  if (!drafts.length) return []
  if (!hasLlm || llmLimitReached()) return drafts.map(toFallbackTopicItem)
  try {
    const payload = await completeJson({
      user: buildTopicSummaryPrompt(topic, drafts),
      system: topicSummarySystem,
      maxTokens: Math.min(4800, 500 + drafts.length * 320),
    })
    const summarized = applyTopicSummary(drafts, payload)
    const byId = new Map(summarized.map((item) => [item.id, item]))
    return drafts.map((draft) => byId.get(draft.id) ?? toFallbackTopicItem(draft))
  } catch (err) {
    if (err?.code !== 'llm-limit') {
      console.error(`[topics] ${topic.label} 摘要失敗，退回原標題：${redact(err?.message)}`)
    }
    return drafts.map(toFallbackTopicItem)
  }
}

// 執行所有客製專區抓取與整理，並寫入 public/data/topics.json
// 回傳: 無
const run = async () => {
  await loadEnv()
  const config = JSON.parse(await readFile(configFile, 'utf8'))
  const maxAgeDays = positive(config.maxAgeDays, 14)
  const perTopic = positive(config.perTopic, 8)
  const maxLlmCalls = positive(config.maxLlmCalls, 10)
  const topicConfigs = Array.isArray(config.topics) ? config.topics : []
  configureLlmCalls(maxLlmCalls)

  const hasLlm = Boolean(readEnv('LLM_API_KEY') && readEnv('LLM_MODEL'))
  const previousIndex = await readPreviousIndex()
  const results = []

  for (const topic of topicConfigs) {
    const queries = Array.isArray(topic.queries) ? topic.queries : []
    const fetched = (await Promise.all(queries.map((query) => fetchQuery(topic.id, query)))).flat()
    const fresh = withinDays(fetched, maxAgeDays)
    const picked = dedupeTopicItems(fresh, perTopic)

    const carried = []
    const pending = []
    for (const draft of picked) {
      const reused = previousIndex.get(draft.url)
      const hasSummary = reused && Array.isArray(reused.highlights) && reused.highlights.length > 0
      if (reused && reused.topicId === topic.id && hasSummary) {
        carried.push(reused)
      } else {
        pending.push(draft)
      }
    }

    const summarized = await summarizeTopicDrafts(topic, pending, hasLlm)
    const items = [...carried, ...summarized]
    results.push({
      id: topic.id,
      label: topic.label,
      subtitle: topic.subtitle || '',
      description: topic.description || '',
      items,
    })
    console.log(`[topics] ${topic.label} 完成 ${items.length} 則（沿用 ${carried.length}，新增 ${summarized.length}）`)
  }

  await writeJson(outputFile, buildTopicsFile(results))
  if (hasLlm) console.log(`[topics] LLM 呼叫 ${llmCallCount()} 次，上限 ${llmCallLimitValue()}`)
}

run().catch((err) => {
  console.error(`[topics] 客製專區更新失敗：${redact(err?.message, [readEnv('LLM_API_KEY')])}`)
  process.exitCode = 1
})
