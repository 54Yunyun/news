import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyTopicSummary,
  buildTopicsFile,
  dedupeTopicItems,
  googleNewsRssUrl,
  parseTopicFeed,
  splitGoogleNewsTitle,
  toFallbackTopicItem,
  withinDays,
} from './topics.mjs'
import {
  KEYWORDS_STORAGE_KEY,
  addKeyword,
  filterByKeywords,
  matchKeyword,
  readSavedKeywords,
  removeKeyword,
  saveKeywords,
} from '../../src/utils/custom-topics.js'

// 建立記憶體儲存供測試使用
// initial: 初始鍵值
// 回傳: 模擬 localStorage
const makeStorage = (initial = {}) => {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)) },
  }
}

test('Google News 標題尾端的媒體名稱會正確拆開', () => {
  assert.deepEqual(
    splitGoogleNewsTitle('パペットスンスン新作コラボ登場 - ORICON NEWS', 'ORICON NEWS'),
    { title: 'パペットスンスン新作コラボ登場', source: 'ORICON NEWS' },
  )
  assert.deepEqual(
    splitGoogleNewsTitle('BTS announces world tour dates - Billboard', ''),
    { title: 'BTS announces world tour dates', source: 'Billboard' },
  )
})

test('Google News RSS 搜尋網址正確編碼查詢參數', () => {
  const url = googleNewsRssUrl({ q: '"パペットスンスン"', hl: 'ja', gl: 'JP', ceid: 'JP:ja' })
  assert.ok(url.startsWith('https://news.google.com/rss/search?'))
  assert.ok(url.includes('hl=ja'))
  assert.ok(url.includes('gl=JP'))
})

test('解析專區 RSS 並去重、依天數篩選且依時間新到舊排序', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0"><channel>
    <item>
      <title>パペットスンスン限定快閃店登場 - PR TIMES</title>
      <link>https://example.com/sunsun-1?utm_source=rss</link>
      <pubDate>Sun, 29 Nov 2026 10:00:00 +0800</pubDate>
      <source>PR TIMES</source>
      <description>期間限定周邊公開。</description>
    </item>
    <item>
      <title>パペットスンスン限定快閃店登場 - PR TIMES</title>
      <link>https://example.com/sunsun-dup</link>
      <pubDate>Sun, 29 Nov 2026 09:00:00 +0800</pubDate>
      <source>PR TIMES</source>
    </item>
    <item>
      <title>舊聞：去年活動回顧 - 某媒體</title>
      <link>https://example.com/sunsun-old</link>
      <pubDate>Fri, 01 Nov 2026 09:00:00 +0800</pubDate>
      <source>某媒體</source>
    </item>
  </channel></rss>`

  const parsed = parseTopicFeed(xml, 'sunsun', 'sunsun-jp')
  assert.equal(parsed.length, 3)
  assert.equal(parsed[0].title, 'パペットスンスン限定快閃店登場')
  assert.equal(parsed[0].source, 'PR TIMES')

  const fresh = withinDays(parsed, 14, new Date('2026-11-30T12:00:00+08:00'))
  assert.equal(fresh.length, 2)

  const deduped = dedupeTopicItems(fresh, 5)
  assert.equal(deduped.length, 1)
  assert.equal(deduped[0].url, 'https://example.com/sunsun-1')
})

test('專區模型摘要套用與退回格式皆保留原連結與原標題', () => {
  const draft = {
    id: 'topic-sunsun-abc',
    topicId: 'sunsun',
    title: 'パペットスンスン新作グッズ発売',
    originalTitle: 'パペットスンスン新作グッズ発売',
    snippet: '全新聯名商品將於下週開賣。',
    source: 'PR TIMES',
    publishedAt: '2026-11-29T10:00:00+08:00',
    url: 'https://example.com/sunsun',
  }

  const applied = applyTopicSummary([draft], {
    items: [
      {
        id: 'topic-sunsun-abc',
        title: '玩偶順順（SUNSUN）推出全新聯名周邊',
        highlights: ['全新聯名商品預計於下週正式開賣。'],
      },
    ],
  })
  assert.equal(applied.length, 1)
  assert.equal(applied[0].title, '玩偶順順（SUNSUN）推出全新聯名周邊')
  assert.equal(applied[0].originalTitle, 'パペットスンスン新作グッズ発売')
  assert.equal(applied[0].url, 'https://example.com/sunsun')

  const fallback = toFallbackTopicItem(draft)
  assert.equal(fallback.title, 'パペットスンスン新作グッズ発売')
  assert.deepEqual(fallback.highlights, ['全新聯名商品將於下週開賣。'])

  const file = buildTopicsFile([{ id: 'sunsun', label: '玩偶順順', subtitle: 'SUNSUN', items: applied }])
  assert.equal(file.topics[0].items.length, 1)
  assert.ok(file.generatedAt)
})

test('個人關鍵字支援儲存、去重增刪與多欄位比對篩選', () => {
  const storage = makeStorage()
  assert.deepEqual(readSavedKeywords(storage), [])

  let list = addKeyword([], '  BTS  ')
  list = addKeyword(list, 'bts')
  list = addKeyword(list, '輝達')
  assert.deepEqual(list, ['輝達', 'BTS'])

  assert.equal(saveKeywords(list, storage), true)
  assert.deepEqual(readSavedKeywords(storage), ['輝達', 'BTS'])
  assert.ok(storage.getItem(KEYWORDS_STORAGE_KEY))

  list = removeKeyword(list, 'bts')
  assert.deepEqual(list, ['輝達'])

  const sampleItems = [
    {
      id: 'n1',
      title: '輝達宣布新一代 AI 晶片出貨計畫',
      highlights: ['市場關注供應鏈動向。'],
      publishedAt: '2026-11-30T08:00:00+08:00',
      url: 'https://example.com/n1',
    },
    {
      id: 'n2',
      title: '台北週末晴朗適合出遊',
      highlights: ['氣溫回升至 25 度。'],
      publishedAt: '2026-11-30T07:00:00+08:00',
      url: 'https://example.com/n2',
    },
    {
      id: 'n3',
      title: '玩偶順順聯名咖啡廳登場',
      originalTitle: 'パペットスンスン コラボカフェ',
      highlights: ['推出限定造型餐點。'],
      publishedAt: '2026-11-30T09:00:00+08:00',
      url: 'https://example.com/n3',
    },
  ]

  assert.equal(matchKeyword(sampleItems[0], '輝達 ai'), true)
  assert.equal(matchKeyword(sampleItems[2], 'パペットスンスン'), true)

  const filtered = filterByKeywords(sampleItems, ['輝達', '順順'])
  assert.equal(filtered.length, 2)
  assert.equal(filtered[0].item.id, 'n3')
  assert.deepEqual(filtered[0].matched, ['順順'])
  assert.equal(filtered[1].item.id, 'n1')
  assert.deepEqual(filtered[1].matched, ['輝達'])
})
