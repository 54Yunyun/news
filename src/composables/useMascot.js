import { onMounted, ref } from 'vue'
import { defaultMascot, normalizeMascot, readSavedMascot, saveMascot } from '../utils/preferences.js'

const mascot = ref(readSavedMascot())
const MAX_GIF_BYTES = 1_200_000
const MAX_IMAGE_SIDE = 280

// 將檔案讀成 Data URL
// file: 使用者選取的圖檔
// 回傳: Promise<string>
const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result || ''))
  reader.onerror = () => reject(new Error('讀取圖片失敗'))
  reader.readAsDataURL(file)
})

// 載入圖片元素供畫布縮放使用
// src: 圖片資料網址
// 回傳: Promise<HTMLImageElement>
const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image()
  img.onload = () => resolve(img)
  img.onerror = () => reject(new Error('無法解析圖片格式'))
  img.src = src
})

// 壓縮靜態圖片避免超過瀏覽器本機儲存空間
// file: 使用者選取的圖檔
// 回傳: Promise<string> 壓縮後的 Data URL
const prepareMascotFile = async (file) => {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('請選擇圖片檔案（PNG、JPG、WebP 或 GIF）。')
  }
  if (file.type === 'image/gif') {
    if (file.size > MAX_GIF_BYTES) {
      throw new Error('GIF 檔案過大，請改用 1.2MB 以內的圖片或貼上圖片網址。')
    }
    return readFileAsDataUrl(file)
  }
  const raw = await readFileAsDataUrl(file)
  const img = await loadImage(raw)
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.width || 1, img.height || 1))
  const width = Math.max(1, Math.round(img.width * scale))
  const height = Math.max(1, Math.round(img.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return raw
  ctx.drawImage(img, 0, 0, width, height)
  return file.type === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/webp', 0.86)
}

// 管理自訂看板娘狀態，預設關閉並儲存在瀏覽器本機
// 回傳: 狀態、更新、重設與圖片上傳方法
export const useMascot = () => {
  onMounted(() => {
    mascot.value = readSavedMascot()
  })

  // 局部更新看板娘設定並寫入儲存
  // patch: 要更新的欄位
  // 回傳: 是否儲存成功
  const updateMascot = (patch) => {
    const next = normalizeMascot({ ...mascot.value, ...patch })
    mascot.value = next
    return saveMascot(next)
  }

  // 重設看板娘外觀與台詞，保留開關狀態
  // 回傳: 無
  const resetMascot = () => {
    updateMascot({
      ...defaultMascot,
      enabled: mascot.value.enabled,
    })
  }

  // 上傳本機圖片作為看板娘外觀
  // file: 使用者選取的圖檔
  // 回傳: { ok, error }
  const uploadMascotImage = async (file) => {
    try {
      const dataUrl = await prepareMascotFile(file)
      const saved = updateMascot({ image: dataUrl })
      if (!saved) {
        return { ok: false, error: '圖片超過瀏覽器儲存空間上限，請改用較小圖片或網址。' }
      }
      return { ok: true, error: '' }
    } catch (err) {
      return { ok: false, error: err?.message || '圖片處理失敗，請換一張試試。' }
    }
  }

  return {
    mascot,
    updateMascot,
    resetMascot,
    uploadMascotImage,
  }
}
