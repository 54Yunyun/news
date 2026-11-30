import { onMounted, ref } from 'vue'
import {
  fontOptions,
  fontSizeOptions,
  readSavedFont,
  readSavedFontSize,
  saveFont,
  saveFontSize,
} from '../utils/preferences.js'

const fontId = ref(readSavedFont())
const fontSize = ref(readSavedFontSize())

// 將字體設定套用到根元素 data-font 屬性
// id: 字體代碼
// 回傳: 無
const applyFont = (id) => {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.font = id
}

// 將文字大小設定套用到根元素 data-font-size 屬性
// size: 文字大小代碼
// 回傳: 無
const applyFontSize = (size) => {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.fontSize = size
}

// 管理閱讀字體與文字大小設定並同步儲存
// 回傳: 目前字體、文字大小、選項清單與切換方法
export const useFont = () => {
  onMounted(() => {
    fontId.value = readSavedFont()
    fontSize.value = readSavedFontSize()
    applyFont(fontId.value)
    applyFontSize(fontSize.value)
  })

  // 切換閱讀字體並寫入瀏覽器儲存
  // id: 字體代碼
  // 回傳: 無
  const setFont = (id) => {
    if (!fontOptions.some((item) => item.id === id)) return
    fontId.value = id
    saveFont(id)
    applyFont(id)
  }

  // 切換文字大小並寫入瀏覽器儲存
  // size: 文字大小代碼（sm、md、lg、xl）
  // 回傳: 無
  const setFontSize = (size) => {
    if (!fontSizeOptions.some((item) => item.id === size)) return
    fontSize.value = size
    saveFontSize(size)
    applyFontSize(size)
  }

  return {
    fontId,
    fontOptions,
    setFont,
    fontSize,
    fontSizeOptions,
    setFontSize,
  }
}
