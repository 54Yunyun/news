<script setup>
import ReadingSettings from './ReadingSettings.vue'
import WeatherCard from './WeatherCard.vue'
import { useTheme } from '../composables/useTheme.js'

defineProps({
  edition: {
    type: String,
    default: '',
  },
  dateLabel: {
    type: String,
    required: true,
  },
  generatedLabel: {
    type: String,
    default: '',
  },
  weatherUpdatedLabel: {
    type: String,
    default: '',
  },
  staleLabel: {
    type: String,
    default: '',
  },
  weather: {
    type: Object,
    default: null,
  },
  cities: {
    type: Array,
    default: () => [],
  },
  cityId: {
    type: String,
    default: '',
  },
  weatherError: {
    type: String,
    default: '',
  },
})

defineEmits(['update:cityId', 'reload'])

const { dark, label, cycle } = useTheme()
</script>

<template>
  <header class="relative text-center">
    <div class="header-actions mb-3 flex items-center justify-end gap-2 sm:absolute sm:top-0 sm:right-0 sm:mb-0">
      <ReadingSettings />
      <button
        type="button"
        class="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-line text-ink hover:border-brand hover:text-brand"
        :aria-label="label"
        @click="cycle"
      >
        <svg
          v-if="dark"
          class="size-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z" />
        </svg>
        <svg
          v-else
          class="size-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      </button>
    </div>

    <div class="sm:px-28">
      <p v-if="edition" class="text-sm font-semibold tracking-[0.28em] text-brand">{{ edition }}</p>
      <h1 class="header-title mt-1.5 font-serif text-[2rem] font-bold leading-tight tracking-tight text-ink sm:text-4xl">
        每日新聞
      </h1>
      <p class="mt-2 font-serif text-base font-semibold text-ink sm:text-lg">{{ dateLabel }}</p>

      <div
        v-if="generatedLabel || staleLabel"
        class="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-muted sm:text-sm"
      >
        <span v-if="generatedLabel">抓取時間 {{ generatedLabel }}（台北時間）</span>
        <button
          v-if="staleLabel"
          type="button"
          class="stale-tag inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-bar/70 bg-amber-bar/20 px-2.5 py-0.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
          title="資料超過 8 小時未更新，點擊重新讀取"
          @click="$emit('reload')"
        >
          <span>{{ staleLabel }}</span>
          <span aria-hidden="true">↻</span>
        </button>
      </div>
    </div>

    <WeatherCard
      v-if="weather"
      :weather="weather"
      :cities="cities"
      :city-id="cityId"
      :updated-label="weatherUpdatedLabel"
      @update:city-id="$emit('update:cityId', $event)"
    />
    <p v-else-if="weatherError" class="mt-2 text-xs text-muted" role="alert">
      <span>{{ weatherError }}</span>
      <button
        type="button"
        class="ml-2 cursor-pointer font-medium text-brand underline decoration-1 underline-offset-4"
        @click="$emit('reload')"
      >
        重試
      </button>
    </p>

    <div class="mt-4 space-y-1" aria-hidden="true">
      <div class="h-[3px] bg-ink"></div>
      <div class="h-px bg-ink"></div>
    </div>
  </header>
</template>
