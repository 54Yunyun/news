export const FONT_STORAGE_KEY = 'news-font'
export const FONT_SIZE_STORAGE_KEY = 'news-font-size'
export const VIEW_MODE_STORAGE_KEY = 'news-view-mode'
export const MASCOT_STORAGE_KEY = 'news-mascot'

export const DEFAULT_FONT_ID = 'sans'
export const DEFAULT_FONT_SIZE = 'md'
export const DEFAULT_VIEW_MODE = 'newspaper'

export const fontOptions = [
  { id: 'sans', label: '俐落黑體', sample: '每日新聞重點', previewClass: 'font-preview-sans' },
  { id: 'serif', label: '報紙明體', sample: '每日新聞重點', previewClass: 'font-preview-serif' },
  { id: 'wenkai', label: '文青楷體', sample: '每日新聞重點', previewClass: 'font-preview-wenkai' },
  { id: 'system', label: '系統字體', sample: '每日新聞重點', previewClass: 'font-preview-system' },
]

export const fontSizeOptions = [
  { id: 'sm', label: '小', hint: '緊湊' },
  { id: 'md', label: '標準', hint: '預設' },
  { id: 'lg', label: '大', hint: '舒適' },
  { id: 'xl', label: '特大', hint: '輕鬆' },
]

export const viewModes = ['newspaper', 'grid']

export const defaultMascot = {
  enabled: false,
  name: '小報',
  image: '',
  position: 'right',
  linesText: '',
  minimized: false,
}

const validFontIds = new Set(fontOptions.map((item) => item.id))
const validFontSizes = new Set(fontSizeOptions.map((item) => item.id))
const validViewModes = new Set(viewModes)
const safeDataImagePattern = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/

// 讀取上次選擇的字體，讀不到或值不合法時預設俐落黑體
// storage: 儲存介面，預設使用 localStorage
// 回傳: 字體代碼
export const readSavedFont = (storage = globalThis.localStorage) => {
  try {
    const saved = storage?.getItem?.(FONT_STORAGE_KEY)
    return validFontIds.has(saved) ? saved : DEFAULT_FONT_ID
  } catch {
    return DEFAULT_FONT_ID
  }
}

// 記住使用者選擇的字體，寫入失敗不中斷切換
// id: 字體代碼
// storage: 儲存介面，預設使用 localStorage
// 回傳: 是否寫入成功
export const saveFont = (id, storage = globalThis.localStorage) => {
  if (!validFontIds.has(id)) return false
  try {
    storage?.setItem?.(FONT_STORAGE_KEY, id)
    return true
  } catch {
    return false
  }
}

// 讀取上次選擇的文字大小，讀不到或值不合法時預設標準
// storage: 儲存介面，預設使用 localStorage
// 回傳: sm、md、lg 或 xl
export const readSavedFontSize = (storage = globalThis.localStorage) => {
  try {
    const saved = storage?.getItem?.(FONT_SIZE_STORAGE_KEY)
    return validFontSizes.has(saved) ? saved : DEFAULT_FONT_SIZE
  } catch {
    return DEFAULT_FONT_SIZE
  }
}

// 記住使用者選擇的文字大小
// size: sm、md、lg 或 xl
// storage: 儲存介面，預設使用 localStorage
// 回傳: 是否寫入成功
export const saveFontSize = (size, storage = globalThis.localStorage) => {
  if (!validFontSizes.has(size)) return false
  try {
    storage?.setItem?.(FONT_SIZE_STORAGE_KEY, size)
    return true
  } catch {
    return false
  }
}

// 讀取上次選擇的版面顯示方式，讀不到時預設報紙版
// storage: 儲存介面，預設使用 localStorage
// 回傳: newspaper 或 grid
export const readSavedViewMode = (storage = globalThis.localStorage) => {
  try {
    const saved = storage?.getItem?.(VIEW_MODE_STORAGE_KEY)
    return validViewModes.has(saved) ? saved : DEFAULT_VIEW_MODE
  } catch {
    return DEFAULT_VIEW_MODE
  }
}

// 記住使用者選擇的版面顯示方式
// mode: newspaper 或 grid
// storage: 儲存介面，預設使用 localStorage
// 回傳: 是否寫入成功
export const saveViewMode = (mode, storage = globalThis.localStorage) => {
  if (!validViewModes.has(mode)) return false
  try {
    storage?.setItem?.(VIEW_MODE_STORAGE_KEY, mode)
    return true
  } catch {
    return false
  }
}

// 過濾看板娘圖片位址，只允許 http、https 與安全的點陣圖 data URI
// value: 圖片網址或 data URI
// 回傳: 合法圖片位址，不合格時回傳空字串
export const safeMascotImage = (value) => {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return ''
  if (safeDataImagePattern.test(raw)) return raw
  try {
    const url = new URL(raw)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
    return url.toString()
  } catch {
    return ''
  }
}

// 將多行台詞拆成乾淨句子陣列，略過空白行
// text: 多行文字
// 回傳: 台詞字串陣列
export const parseMascotLines = (text) => {
  if (typeof text !== 'string') return []
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20)
}

// 正規化看板娘設定，補齊缺漏欄位並過濾不合法值
// input: 原始設定物件
// 回傳: 正規化後的設定物件
export const normalizeMascot = (input) => {
  const source = input && typeof input === 'object' ? input : {}
  const name = typeof source.name === 'string' && source.name.trim()
    ? source.name.trim().slice(0, 16)
    : defaultMascot.name
  const position = source.position === 'left' ? 'left' : 'right'
  const linesText = typeof source.linesText === 'string' ? source.linesText.slice(0, 600) : ''
  return {
    enabled: Boolean(source.enabled),
    name,
    image: safeMascotImage(source.image),
    position,
    linesText,
    minimized: Boolean(source.minimized),
  }
}

// 讀取看板娘設定，讀不到時回傳預設值（預設關閉）
// storage: 儲存介面，預設使用 localStorage
// 回傳: 看板娘設定物件
export const readSavedMascot = (storage = globalThis.localStorage) => {
  try {
    const raw = storage?.getItem?.(MASCOT_STORAGE_KEY)
    if (!raw) return { ...defaultMascot }
    return normalizeMascot(JSON.parse(raw))
  } catch {
    return { ...defaultMascot }
  }
}

// 儲存看板娘設定
// config: 看板娘設定物件
// storage: 儲存介面，預設使用 localStorage
// 回傳: 是否寫入成功
export const saveMascot = (config, storage = globalThis.localStorage) => {
  try {
    const next = normalizeMascot(config)
    storage?.setItem?.(MASCOT_STORAGE_KEY, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}
