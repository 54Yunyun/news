import { onMounted, ref } from 'vue'
import {
  addKeyword,
  readSavedKeywords,
  removeKeyword,
  saveKeywords,
} from '../utils/custom-topics.js'

const topics = ref([])
const topicsGeneratedAt = ref('')
const keywords = ref(readSavedKeywords())
const loaded = ref(false)

// 組成 public/data/topics.json 的網址並保留子路徑
// 回傳: 靜態檔案網址
const topicsUrl = () => `${import.meta.env.BASE_URL}data/topics.json`

// 管理客製主題專區資料與使用者個人關鍵字清單
// 回傳: 專區資料、個人關鍵字與操作方法
export const useTopics = () => {
  // 讀取站方客製專區資料，讀不到時維持空清單不影響主新聞
  // 回傳: 無
  const loadTopics = async () => {
    try {
      const res = await fetch(topicsUrl(), { cache: 'no-store' })
      if (!res.ok) return
      const data = await res.json()
      if (!Array.isArray(data?.topics)) return
      topics.value = data.topics
      topicsGeneratedAt.value = data.generatedAt || data.updatedAt || ''
    } catch {
      // 專區資料尚未產生或讀取失敗時不阻擋主頁閱讀
    } finally {
      loaded.value = true
    }
  }

  // 新增個人關鍵字並儲存
  // value: 關鍵字文字
  // 回傳: 是否成功加入
  const addCustomKeyword = (value) => {
    const next = addKeyword(keywords.value, value)
    const changed = next.length !== keywords.value.length
    keywords.value = next
    saveKeywords(next)
    return changed
  }

  // 移除個人關鍵字並儲存
  // value: 關鍵字文字
  // 回傳: 無
  const removeCustomKeyword = (value) => {
    const next = removeKeyword(keywords.value, value)
    keywords.value = next
    saveKeywords(next)
  }

  onMounted(() => {
    if (!loaded.value) loadTopics()
  })

  return {
    topics,
    topicsGeneratedAt,
    keywords,
    loadTopics,
    addCustomKeyword,
    removeCustomKeyword,
  }
}
