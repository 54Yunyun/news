import { onMounted, ref } from 'vue'
import { readSavedViewMode, saveViewMode, viewModes } from '../utils/preferences.js'

const viewMode = ref(readSavedViewMode())

// 管理新聞版面顯示方式（報紙版或卡片版）
// 回傳: 目前模式與切換方法
export const useViewMode = () => {
  onMounted(() => {
    viewMode.value = readSavedViewMode()
  })

  // 切換版面顯示方式並記住偏好
  // mode: newspaper 或 grid
  // 回傳: 無
  const setViewMode = (mode) => {
    if (!viewModes.includes(mode)) return
    viewMode.value = mode
    saveViewMode(mode)
  }

  return {
    viewMode,
    setViewMode,
  }
}
