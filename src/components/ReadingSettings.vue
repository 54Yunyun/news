<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useFont } from '../composables/useFont.js'
import { useMascot } from '../composables/useMascot.js'
import { safeMascotImage } from '../utils/preferences.js'

const { fontId, fontOptions, setFont, fontSize, fontSizeOptions, setFontSize } = useFont()
const { mascot, updateMascot, resetMascot, uploadMascotImage } = useMascot()

const open = ref(false)
const trigger = ref(null)
const panel = ref(null)
const fileInput = ref(null)
const imageUrlInput = ref('')
const uploadError = ref('')

// 同步目前設定的網址到輸入框，上傳的 data URI 不直接顯示整串編碼
// 回傳: 無
const syncImageInput = () => {
  imageUrlInput.value = mascot.value.image.startsWith('http') ? mascot.value.image : ''
}

// 開啟閱讀設定面板並將焦點移入面板
// 回傳: 無
const show = async () => {
  syncImageInput()
  uploadError.value = ''
  open.value = true
  await nextTick()
  panel.value?.focus()
}

// 關閉閱讀設定面板並把焦點還給觸發按鈕
// 回傳: 無
const hide = () => {
  open.value = false
  trigger.value?.focus()
}

// 切換面板開合
// 回傳: 無
const toggle = () => {
  if (open.value) hide()
  else show()
}

// 按下 Escape 時關閉面板
// event: 鍵盤事件
// 回傳: 無
const onWindowKeydown = (event) => {
  if (open.value && event.key === 'Escape') hide()
}

// 點擊面板外部遮罩時收合
// event: 點擊事件
// 回傳: 無
const onBackdrop = (event) => {
  if (event.target === event.currentTarget) hide()
}

// 切換看板娘顯示開關
// 回傳: 無
const toggleMascotEnabled = () => {
  updateMascot({ enabled: !mascot.value.enabled, minimized: false })
}

// 更新看板娘名稱
// event: 輸入事件
// 回傳: 無
const onNameInput = (event) => {
  updateMascot({ name: event.target.value })
}

// 更新看板娘停留位置
// position: left 或 right
// 回傳: 無
const setPosition = (position) => {
  updateMascot({ position })
}

// 更新自訂台詞內容
// event: 輸入事件
// 回傳: 無
const onLinesInput = (event) => {
  updateMascot({ linesText: event.target.value })
}

// 套用使用者輸入的圖片網址
// 回傳: 無
const applyImageUrl = () => {
  const value = imageUrlInput.value.trim()
  if (!value) {
    uploadError.value = ''
    updateMascot({ image: '' })
    return
  }
  const safe = safeMascotImage(value)
  if (!safe) {
    uploadError.value = '請輸入 http:// 或 https:// 開頭的有效圖片網址。'
    return
  }
  uploadError.value = ''
  updateMascot({ image: safe })
}

// 觸發隱藏的檔案選擇框
// 回傳: 無
const pickFile = () => {
  fileInput.value?.click()
}

// 處理使用者上傳的本機看板娘圖片
// event: 檔案變更事件
// 回傳: 無
const onFileChange = async (event) => {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  uploadError.value = ''
  const result = await uploadMascotImage(file)
  if (!result.ok) {
    uploadError.value = result.error
    return
  }
  imageUrlInput.value = ''
}

// 清除自訂圖片並改回內建預設插圖
// 回傳: 無
const clearImage = () => {
  uploadError.value = ''
  imageUrlInput.value = ''
  updateMascot({ image: '' })
}

// 重設看板娘設定並同步清空輸入框
// 回傳: 無
const onResetMascot = () => {
  uploadError.value = ''
  imageUrlInput.value = ''
  resetMascot()
}

watch(() => mascot.value.image, syncImageInput)

onMounted(() => {
  window.addEventListener('keydown', onWindowKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onWindowKeydown)
})
</script>

<template>
  <div class="reading-settings relative">
    <button
      ref="trigger"
      type="button"
      class="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-line text-ink hover:border-brand hover:text-brand"
      aria-label="閱讀與看板娘設定"
      aria-haspopup="dialog"
      :aria-expanded="open"
      aria-controls="reading-settings-panel"
      @click="toggle"
    >
      <svg
        class="size-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <line x1="4" y1="7" x2="20" y2="7" />
        <line x1="4" y1="17" x2="20" y2="17" />
        <circle cx="9" cy="7" r="2.25" fill="var(--color-paper)" />
        <circle cx="15" cy="17" r="2.25" fill="var(--color-paper)" />
      </svg>
    </button>

    <div
      v-if="open"
      class="settings-backdrop"
      @click="onBackdrop"
    ></div>

    <div
      v-if="open"
      id="reading-settings-panel"
      ref="panel"
      class="settings-panel p-5 text-left"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      tabindex="-1"
    >
      <div class="flex items-center justify-between gap-2 border-b border-line pb-3">
        <h2 id="settings-title" class="text-base font-bold text-ink">閱讀設定</h2>
        <button
          type="button"
          class="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink"
          aria-label="關閉閱讀設定"
          @click="hide"
        >
          <svg
            class="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <section class="mt-4" aria-labelledby="settings-font-heading">
        <h3 id="settings-font-heading" class="text-xs font-bold tracking-[0.16em] text-brand">閱讀字體</h3>
        <div class="mt-2.5 grid grid-cols-2 gap-2">
          <button
            v-for="option in fontOptions"
            :key="option.id"
            type="button"
            class="flex cursor-pointer flex-col items-start rounded-xl border px-3 py-2.5 text-left"
            :class="option.id === fontId ? 'border-brand bg-brand/10' : 'border-line bg-card hover:border-ink/40'"
            :aria-pressed="option.id === fontId"
            @click="setFont(option.id)"
          >
            <span class="text-xs font-medium" :class="option.id === fontId ? 'text-brand' : 'text-muted'">
              {{ option.label }}
            </span>
            <span class="mt-1 text-base font-bold text-ink" :class="option.previewClass">
              {{ option.sample }}
            </span>
          </button>
        </div>
      </section>

      <section class="mt-5 border-t border-line pt-4" aria-labelledby="settings-size-heading">
        <h3 id="settings-size-heading" class="text-xs font-bold tracking-[0.16em] text-brand">文字大小</h3>
        <div class="mt-2.5 grid grid-cols-4 gap-2" role="group" aria-label="文字大小">
          <button
            v-for="option in fontSizeOptions"
            :key="option.id"
            type="button"
            class="flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-2 text-center"
            :class="option.id === fontSize ? 'border-brand bg-brand/10 text-brand' : 'border-line bg-card text-ink hover:border-ink/40'"
            :aria-pressed="option.id === fontSize"
            @click="setFontSize(option.id)"
          >
            <span class="text-sm font-bold">{{ option.label }}</span>
            <span class="mt-0.5 text-[0.6875rem]" :class="option.id === fontSize ? 'text-brand/85' : 'text-muted'">
              {{ option.hint }}
            </span>
          </button>
        </div>
      </section>

      <section class="mt-5 border-t border-line pt-4" aria-labelledby="settings-mascot-heading">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 id="settings-mascot-heading" class="text-xs font-bold tracking-[0.16em] text-brand">自訂看板娘</h3>
            <p class="mt-0.5 text-xs text-muted">設定會儲存在這台裝置的瀏覽器</p>
          </div>
          <button
            type="button"
            role="switch"
            class="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors"
            :class="mascot.enabled ? 'border-brand bg-brand' : 'border-line bg-surface'"
            :aria-checked="mascot.enabled"
            aria-label="顯示自訂看板娘"
            @click="toggleMascotEnabled"
          >
            <span
              class="inline-block size-5 rounded-full bg-white shadow-sm transition-transform"
              :class="mascot.enabled ? 'translate-x-6' : 'translate-x-1'"
            ></span>
          </button>
        </div>

        <div v-if="mascot.enabled" class="mt-4 space-y-3.5">
          <div class="grid grid-cols-2 gap-2.5">
            <label class="block">
              <span class="text-xs font-medium text-muted">名稱</span>
              <input
                type="text"
                maxlength="16"
                :value="mascot.name"
                placeholder="小報"
                class="mt-1 w-full rounded-xl border border-line bg-paper/50 px-3 py-2 text-sm text-ink"
                @input="onNameInput"
              />
            </label>
            <div>
              <span class="text-xs font-medium text-muted">位置</span>
              <div class="mt-1 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="min-h-9 cursor-pointer rounded-xl border text-xs font-medium"
                  :class="mascot.position === 'left' ? 'border-brand bg-brand/10 text-brand' : 'border-line text-muted'"
                  :aria-pressed="mascot.position === 'left'"
                  @click="setPosition('left')"
                >
                  左下
                </button>
                <button
                  type="button"
                  class="min-h-9 cursor-pointer rounded-xl border text-xs font-medium"
                  :class="mascot.position === 'right' ? 'border-brand bg-brand/10 text-brand' : 'border-line text-muted'"
                  :aria-pressed="mascot.position === 'right'"
                  @click="setPosition('right')"
                >
                  右下
                </button>
              </div>
            </div>
          </div>

          <div>
            <span class="text-xs font-medium text-muted">圖片外觀（PNG、JPG、WebP、GIF）</span>
            <div class="mt-1.5 flex flex-wrap gap-2">
              <button
                type="button"
                class="inline-flex min-h-9 cursor-pointer items-center rounded-xl border border-line bg-paper/60 px-3 text-xs font-medium text-ink hover:border-brand hover:text-brand"
                @click="pickFile"
              >
                上傳本機圖片
              </button>
              <button
                v-if="mascot.image"
                type="button"
                class="inline-flex min-h-9 cursor-pointer items-center rounded-xl border border-line px-3 text-xs font-medium text-muted hover:text-ink"
                @click="clearImage"
              >
                改回預設圖
              </button>
              <input
                ref="fileInput"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                class="hidden"
                @change="onFileChange"
              />
            </div>
            <div class="mt-2 flex gap-1.5">
              <input
                v-model="imageUrlInput"
                type="url"
                placeholder="或貼上圖片網址（https://...）"
                class="min-w-0 flex-1 rounded-xl border border-line bg-paper/50 px-3 py-1.5 text-xs text-ink"
                @keydown.enter.prevent="applyImageUrl"
              />
              <button
                type="button"
                class="shrink-0 cursor-pointer rounded-xl border border-line bg-card px-3 text-xs font-medium text-ink hover:border-brand hover:text-brand"
                @click="applyImageUrl"
              >
                套用
              </button>
            </div>
            <p v-if="uploadError" class="mt-1.5 text-xs text-brand" role="alert">{{ uploadError }}</p>
          </div>

          <label class="block">
            <span class="text-xs font-medium text-muted">自訂台詞（一行一句，留空使用預設播報）</span>
            <textarea
              rows="3"
              maxlength="600"
              :value="mascot.linesText"
              placeholder="早安！今天也一起看重點吧&#10;記得補充水分～"
              class="mt-1 w-full rounded-xl border border-line bg-paper/50 px-3 py-2 text-xs leading-5 text-ink"
              @input="onLinesInput"
            ></textarea>
          </label>

          <div class="flex justify-end">
            <button
              type="button"
              class="cursor-pointer text-xs font-medium text-muted underline decoration-1 underline-offset-4 hover:text-ink"
              @click="onResetMascot"
            >
              重設看板娘
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
