<script setup>
import { computed, ref, watch } from 'vue'
import { useMascot } from '../composables/useMascot.js'
import { parseMascotLines } from '../utils/preferences.js'

const props = defineProps({
  edition: {
    type: String,
    default: '',
  },
  weatherReminder: {
    type: String,
    default: '',
  },
})

const { mascot, updateMascot } = useMascot()

const broken = ref(false)
const showBubble = ref(true)
const lineIndex = ref(0)

// 組合互動台詞清單，有自訂台詞時優先輪播，否則依版次與天氣產生問候
// 回傳: 台詞字串陣列
const lines = computed(() => {
  const custom = parseMascotLines(mascot.value.linesText)
  if (custom.length) return custom
  const defaults = []
  if (props.edition) defaults.push(`${props.edition}送達！點我可以換句話喔。`)
  if (props.weatherReminder) defaults.push(props.weatherReminder)
  defaults.push('想一次瀏覽更多新聞，可以試試卡片版面。')
  defaults.push('看累了的話，右上角也能隨時切換字體與主題。')
  return defaults
})

// 目前要顯示的台詞
// 回傳: 台詞文字
const currentLine = computed(() => {
  const list = lines.value
  if (!list.length) return ''
  return list[lineIndex.value % list.length]
})

// 是否顯示自訂圖片，圖片破圖時自動退回預設插圖
// 回傳: 布林值
const hasCustomImage = computed(() => Boolean(mascot.value.image) && !broken.value)

// 點擊看板娘時顯示並切換下一句台詞
// 回傳: 無
const nextLine = () => {
  showBubble.value = true
  lineIndex.value = (lineIndex.value + 1) % Math.max(1, lines.value.length)
}

// 暫時收起對話氣泡
// 回傳: 無
const hideBubble = () => {
  showBubble.value = false
}

// 切換縮小或展開看板娘，避免遮擋閱讀區
// 回傳: 無
const toggleMinimize = () => {
  updateMascot({ minimized: !mascot.value.minimized })
}

// 圖片載入失敗時退回預設插圖
// 回傳: 無
const onImageError = () => {
  broken.value = true
}

watch(() => mascot.value.image, () => {
  broken.value = false
})

watch(() => mascot.value.linesText, () => {
  lineIndex.value = 0
  showBubble.value = true
})
</script>

<template>
  <aside
    v-if="mascot.enabled"
    class="mascot-widget"
    :class="mascot.position === 'left' ? 'is-left' : 'is-right'"
    :aria-label="`看板娘 ${mascot.name}`"
  >
    <template v-if="mascot.minimized">
      <button
        type="button"
        class="inline-flex size-12 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-line bg-card shadow-md hover:border-brand"
        :aria-label="`展開看板娘 ${mascot.name}`"
        @click="toggleMinimize"
      >
        <img
          v-if="hasCustomImage"
          :src="mascot.image"
          :alt="mascot.name"
          class="size-full object-cover"
          referrerpolicy="no-referrer"
          @error="onImageError"
        />
        <span v-else class="text-xs font-bold text-brand">{{ mascot.name.slice(0, 2) }}</span>
      </button>
    </template>

    <template v-else>
      <div
        v-if="showBubble && currentLine"
        class="mascot-bubble relative px-3.5 py-2.5 text-xs leading-5"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold text-brand">{{ mascot.name }}</span>
          <button
            type="button"
            class="inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink"
            aria-label="收起對話氣泡"
            @click="hideBubble"
          >
            ×
          </button>
        </div>
        <p class="mt-1 text-body">{{ currentLine }}</p>
      </div>

      <div class="relative flex items-end gap-1">
        <button
          type="button"
          class="mascot-minimize-btn absolute -top-2 -right-1 z-10 inline-flex size-6 cursor-pointer items-center justify-center rounded-full border border-line bg-card text-xs text-muted shadow-sm hover:border-brand hover:text-ink"
          aria-label="縮小看板娘"
          title="縮小"
          @click="toggleMinimize"
        >
          –
        </button>

        <button
          type="button"
          class="mascot-figure group cursor-pointer rounded-2xl focus-visible:outline-2"
          :aria-label="`點擊與 ${mascot.name} 互動`"
          @click="nextLine"
        >
          <img
            v-if="hasCustomImage"
            :src="mascot.image"
            :alt="mascot.name"
            class="h-24 w-24 rounded-2xl border border-line/70 bg-card object-cover transition-transform group-hover:-translate-y-0.5 sm:h-28 sm:w-28"
            referrerpolicy="no-referrer"
            @error="onImageError"
          />
          <div
            v-else
            class="flex h-24 w-24 items-center justify-center rounded-2xl border border-line bg-card p-2 transition-transform group-hover:-translate-y-0.5 sm:h-28 sm:w-28"
          >
            <svg
              class="size-full"
              viewBox="0 0 120 120"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle cx="60" cy="64" r="38" fill="var(--color-surface)" stroke="var(--color-line)" stroke-width="2.5" />
              <path d="M32 42 26 18 48 31Z" fill="var(--color-surface)" stroke="var(--color-line)" stroke-width="2.5" stroke-linejoin="round" />
              <path d="M88 42 94 18 72 31Z" fill="var(--color-surface)" stroke="var(--color-line)" stroke-width="2.5" stroke-linejoin="round" />
              <path d="M34 37 31 25 43 32Z" fill="var(--color-brand)" fill-opacity="0.3" />
              <path d="M86 37 89 25 77 32Z" fill="var(--color-brand)" fill-opacity="0.3" />
              <circle cx="46" cy="59" r="4" fill="var(--color-ink)" />
              <circle cx="74" cy="59" r="4" fill="var(--color-ink)" />
              <circle cx="47.5" cy="57.5" r="1.2" fill="var(--color-card)" />
              <circle cx="75.5" cy="57.5" r="1.2" fill="var(--color-card)" />
              <path d="M55 68 Q60 73 65 68" stroke="var(--color-ink)" stroke-width="2.5" stroke-linecap="round" />
              <circle cx="38" cy="67" r="4" fill="var(--color-brand)" fill-opacity="0.22" />
              <circle cx="82" cy="67" r="4" fill="var(--color-brand)" fill-opacity="0.22" />
              <rect x="34" y="82" width="52" height="24" rx="5" fill="var(--color-card)" stroke="var(--color-ink)" stroke-width="2" />
              <path d="M41 89h16M41 95h38M41 100h26" stroke="var(--color-brand)" stroke-width="2.2" stroke-linecap="round" />
            </svg>
          </div>
        </button>
      </div>
    </template>
  </aside>
</template>
