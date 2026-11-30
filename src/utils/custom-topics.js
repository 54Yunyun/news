export const KEYWORDS_STORAGE_KEY = 'news-custom-keywords'
export const MAX_CUSTOM_KEYWORDS = 12

// 正規化單一關鍵字，去除多餘空白並限制長度
// value: 原始輸入
// 回傳: 乾淨關鍵字，無效時回傳空字串
export const normalizeKeyword = (value) => {
  if (typeof value !== 'string') return ''
  return value.replace(/\s+/g, ' ').trim().slice(0, 24)
}

// 讀取使用者儲存的自訂關鍵字清單
// storage: 儲存介面，預設使用 localStorage
// 回傳: 關鍵字字串陣列
export const readSavedKeywords = (storage = globalThis.localStorage) => {
  try {
    const raw = storage?.getItem?.(KEYWORDS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const seen = new Set()
    const list = []
    for (const entry of parsed) {
      const clean = normalizeKeyword(entry)
      const lower = clean.toLowerCase()
      if (!clean || seen.has(lower)) continue
      seen.add(lower)
      list.push(clean)
      if (list.length >= MAX_CUSTOM_KEYWORDS) break
    }
    return list
  } catch {
    return []
  }
}

// 儲存使用者自訂關鍵字清單
// keywords: 關鍵字陣列
// storage: 儲存介面，預設使用 localStorage
// 回傳: 是否寫入成功
export const saveKeywords = (keywords, storage = globalThis.localStorage) => {
  try {
    const clean = (Array.isArray(keywords) ? keywords : [])
      .map(normalizeKeyword)
      .filter(Boolean)
      .slice(0, MAX_CUSTOM_KEYWORDS)
    storage?.setItem?.(KEYWORDS_STORAGE_KEY, JSON.stringify(clean))
    return true
  } catch {
    return false
  }
}

// 新增一個關鍵字並去重（不區分大小寫）
// list: 現有關鍵字陣列
// value: 新關鍵字
// 回傳: 更新後的關鍵字陣列
export const addKeyword = (list, value) => {
  const clean = normalizeKeyword(value)
  if (!clean) return [...(list ?? [])]
  const current = Array.isArray(list) ? list : []
  if (current.some((item) => item.toLowerCase() === clean.toLowerCase())) return [...current]
  return [clean, ...current].slice(0, MAX_CUSTOM_KEYWORDS)
}

// 移除指定關鍵字（不區分大小寫）
// list: 現有關鍵字陣列
// value: 要移除的關鍵字
// 回傳: 更新後的關鍵字陣列
export const removeKeyword = (list, value) => {
  const target = normalizeKeyword(value).toLowerCase()
  return (Array.isArray(list) ? list : []).filter((item) => item.toLowerCase() !== target)
}

// 收集一則新聞所有可檢索文字，轉小寫供關鍵字比對
// item: news.json 或 topics.json 的單筆項目
// 回傳: 合併後的小寫檢索字串
const searchableText = (item) => {
  if (!item || typeof item !== 'object') return ''
  const parts = [
    item.title,
    item.originalTitle,
    item.source,
    item.topicName,
    ...(Array.isArray(item.highlights) ? item.highlights : []),
    ...(Array.isArray(item.commonFacts) ? item.commonFacts : []),
    ...(Array.isArray(item.sources)
      ? item.sources.flatMap((src) => [src?.name, src?.title, src?.angle])
      : []),
  ]
  return parts.filter((part) => typeof part === 'string' && part.trim()).join(' ').toLowerCase()
}

// 判斷一則新聞是否符合指定關鍵字（支援以空白分隔的多詞 AND 條件）
// item: 新聞項目
// keyword: 關鍵字
// 回傳: 是否命中
export const matchKeyword = (item, keyword) => {
  const clean = normalizeKeyword(keyword).toLowerCase()
  if (!clean) return false
  const haystack = searchableText(item)
  if (!haystack) return false
  const terms = clean.split(' ').filter(Boolean)
  return terms.every((term) => haystack.includes(term))
}

// 從新聞清單中篩出符合任一關鍵字的項目，並標記命中的關鍵字
// items: 候選新聞陣列
// keywords: 關鍵字陣列
// 回傳: { item, matched } 陣列（依發布時間由新到舊並依連結去重）
export const filterByKeywords = (items, keywords) => {
  const list = (Array.isArray(keywords) ? keywords : []).map(normalizeKeyword).filter(Boolean)
  if (!list.length) return []
  const seen = new Set()
  const results = []
  for (const item of items ?? []) {
    if (!item?.id) continue
    const key = item.url || item.sources?.[0]?.url || item.id
    if (seen.has(key)) continue
    const matched = list.filter((kw) => matchKeyword(item, kw))
    if (!matched.length) continue
    seen.add(key)
    results.push({ item, matched })
  }
  return results.sort((a, b) => new Date(b.item.publishedAt) - new Date(a.item.publishedAt))
}
