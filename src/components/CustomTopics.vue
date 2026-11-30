<script setup>
import { computed, ref, watch } from 'vue'
import { useTopics } from '../composables/useTopics.js'
import { filterByKeywords } from '../utils/custom-topics.js'
import { formatNewsTime, formatUpdatedTime } from '../utils/format.js'

const props = defineProps({
  news: {
    type: Array,
    default: () => [],
  },
  preferredTab: {
    type: String,
    default: '',
  },
})

const {
  topics,
  topicsGeneratedAt,
  keywords,
  addCustomKeyword,
  removeCustomKeyword,
} = useTopics()

const activeTab = ref('')
const keywordInput = ref('')
const selectedKeyword = ref('')

// 依外部指定或專區清單初始化目前子分頁
// 回傳: 無
watch(
  [topics, () => props.preferredTab],
  ([list, preferred]) => {
    if (preferred === 'keywords') {
      activeTab.value = 'keywords'
      return
    }
    if (preferred && list.some((item) => item.id === preferred)) {
      activeTab.value = preferred
      return
    }
    if (activeTab.value === 'keywords') return
    if (list.some((item) => item.id === activeTab.value)) return
    activeTab.value = list[0]?.id || 'keywords'
  },
  { immediate: true },
)

// 專區資料的抓取時間（台北時區）
// 回傳: 如「今天 07:20」或「11/29 21:23」
const updatedLabel = computed(() => formatUpdatedTime(topicsGeneratedAt.value))

// 目前選中的站方專區物件
// 回傳: 專區物件或 null
const activeTopic = computed(() => topics.value.find((item) => item.id === activeTab.value) ?? null)

// 合併今日主流新聞與所有專區項目，供個人關鍵字檢索使用
// 回傳: 候選項目陣列
const searchablePool = computed(() => {
  const topicItems = topics.value.flatMap((topic) => topic.items ?? [])
  return [...props.news, ...topicItems]
})

// 個人關鍵字全部命中的新聞清單
// 回傳: { item, matched } 陣列
const allKeywordMatches = computed(() => filterByKeywords(searchablePool.value, keywords.value))

// 依單一選中關鍵字或全部關鍵字篩出的結果
// 回傳: { item, matched } 陣列
const shownKeywordMatches = computed(() => {
  if (selectedKeyword.value) {
    return filterByKeywords(searchablePool.value, [selectedKeyword.value])
  }
  return allKeywordMatches.value
})

// 切換專區子分頁
// id: 專區代碼或 keywords
// 回傳: 無
const selectTab = (id) => {
  activeTab.value = id
}

// 送出新增個人關鍵字
// 回傳: 無
const submitKeyword = () => {
  const value = keywordInput.value.trim()
  if (!value) return
  addCustomKeyword(value)
  keywordInput.value = ''
  selectedKeyword.value = ''
  activeTab.value = 'keywords'
}

// 切換單一關鍵字篩選狀態，再點一次回到全部
// kw: 關鍵字
// 回傳: 無
const toggleSelectedKeyword = (kw) => {
  selectedKeyword.value = selectedKeyword.value === kw ? '' : kw
}

// 移除指定個人關鍵字
// kw: 關鍵字
// 回傳: 無
const onRemoveKeyword = (kw) => {
  if (selectedKeyword.value === kw) selectedKeyword.value = ''
  removeCustomKeyword(kw)
}

// 取出項目主要原文網址
// item: 新聞或專區項目
// 回傳: 網址或空字串
const primaryUrl = (item) => item?.url || item?.sources?.[0]?.url || ''

// 取出項目主要媒體名稱
// item: 新聞或專區項目
// 回傳: 媒體名稱
const primarySource = (item) => item?.source || item?.sources?.[0]?.name || '新聞來源'

// 判斷原標與中文標題是否不同，避免重複顯示
// item: 專區項目
// 回傳: 是否顯示原標
const hasDifferentOriginal = (item) => {
  if (!item?.originalTitle) return false
  return item.originalTitle.trim().toLowerCase() !== String(item.title ?? '').trim().toLowerCase()
}
</script>

<template>
  <div class="custom-topics mt-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="tab-scroll flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="客製專區主題">
        <button
          v-for="topic in topics"
          :key="topic.id"
          type="button"
          role="tab"
          class="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm"
          :class="activeTab === topic.id ? 'border-brand bg-brand/10 font-semibold text-brand' : 'border-line bg-card text-muted hover:text-ink'"
          :aria-selected="activeTab === topic.id"
          @click="selectTab(topic.id)"
        >
          <span>{{ topic.label }}</span>
          <span v-if="topic.subtitle" class="text-xs opacity-80">{{ topic.subtitle }}</span>
          <span class="rounded-full bg-surface px-1.5 text-xs text-muted">{{ topic.items?.length ?? 0 }}</span>
        </button>

        <button
          type="button"
          role="tab"
          class="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm"
          :class="activeTab === 'keywords' ? 'border-brand bg-brand/10 font-semibold text-brand' : 'border-line bg-card text-muted hover:text-ink'"
          :aria-selected="activeTab === 'keywords'"
          @click="selectTab('keywords')"
        >
          <span>我的關鍵字</span>
          <span class="rounded-full bg-surface px-1.5 text-xs text-muted">{{ allKeywordMatches.length }}</span>
        </button>
      </div>
      <p v-if="updatedLabel && activeTab !== 'keywords'" class="text-xs text-muted">
        專區抓取 {{ updatedLabel }}
      </p>
    </div>

    <div v-if="activeTab === 'keywords'" class="mt-4">
      <form class="flex flex-wrap gap-2" @submit.prevent="submitKeyword">
        <input
          v-model="keywordInput"
          type="text"
          maxlength="24"
          placeholder="輸入想追蹤的關鍵字（如：台積電、AI、大谷翔平）"
          aria-label="新增個人關鍵字"
          class="min-w-0 flex-1 rounded-full border border-line bg-card px-4 py-2 text-sm text-ink placeholder:text-muted"
        />
        <button
          type="submit"
          class="inline-flex min-h-10 shrink-0 cursor-pointer items-center rounded-full border border-brand bg-brand px-4 text-sm font-medium text-white dark:text-ink"
        >
          新增關鍵字
        </button>
      </form>

      <div v-if="keywords.length" class="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex min-h-8 cursor-pointer items-center rounded-full border px-3 text-xs font-medium"
          :class="!selectedKeyword ? 'border-brand bg-brand/10 text-brand' : 'border-line bg-card text-muted hover:text-ink'"
          @click="selectedKeyword = ''"
        >
          全部（{{ allKeywordMatches.length }}）
        </button>
        <span
          v-for="kw in keywords"
          :key="kw"
          class="inline-flex min-h-8 items-center overflow-hidden rounded-full border text-xs"
          :class="selectedKeyword === kw ? 'border-brand bg-brand/10 text-brand' : 'border-line bg-card text-ink'"
        >
          <button
            type="button"
            class="cursor-pointer py-1 pr-1.5 pl-3 font-medium"
            @click="toggleSelectedKeyword(kw)"
          >
            # {{ kw }}
          </button>
          <button
            type="button"
            class="cursor-pointer py-1 pr-2.5 pl-1 text-muted hover:text-brand"
            :aria-label="`移除關鍵字 ${kw}`"
            @click="onRemoveKeyword(kw)"
          >
            ×
          </button>
        </span>
      </div>

      <p v-if="!keywords.length" class="mt-4 rounded-2xl border border-dashed border-line bg-card px-5 py-10 text-center text-sm text-muted">
        還沒有自訂關鍵字。新增後會自動從當日簡報與專區中挑出相關新聞。
      </p>

      <p v-else-if="!shownKeywordMatches.length" class="mt-4 rounded-2xl border border-dashed border-line bg-card px-5 py-10 text-center text-sm text-muted">
        目前簡報中還沒有符合「{{ selectedKeyword || keywords.join('、') }}」的新聞。
      </p>

      <ul v-else class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <li
          v-for="entry in shownKeywordMatches"
          :key="entry.item.id"
          class="flex flex-col rounded-2xl border border-line bg-card p-4 sm:p-5"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="inline-flex items-center rounded-md bg-brand/12 px-2 py-0.5 text-xs font-bold text-brand">
                {{ primarySource(entry.item) }}
              </span>
              <span
                v-for="tag in entry.matched"
                :key="tag"
                class="rounded-full border border-brand/30 bg-surface/60 px-2 py-0.5 text-[0.6875rem] font-semibold text-brand"
              >
                #{{ tag }}
              </span>
            </div>
            <time v-if="entry.item.publishedAt" class="text-xs text-muted tabular-nums" :datetime="entry.item.publishedAt">
              {{ formatNewsTime(entry.item.publishedAt) }}
            </time>
          </div>
          <h3 class="mt-2.5 font-serif text-lg font-bold leading-snug text-ink">
            {{ entry.item.title }}
          </h3>
          <p v-if="entry.item.highlights?.[0]" class="mt-2 text-[0.9375rem] leading-7 text-body">
            {{ entry.item.highlights[0] }}
          </p>
          <div v-if="primaryUrl(entry.item)" class="mt-auto border-t border-line/60 pt-3" :class="entry.item.highlights?.[0] ? 'mt-3.5' : 'mt-3'">
            <a
              class="inline-flex items-center gap-1 text-xs font-semibold text-brand underline decoration-1 underline-offset-4"
              :href="primaryUrl(entry.item)"
              target="_blank"
              rel="noopener noreferrer"
            >
              閱讀原文 ↗
              <span class="sr-only">（另開新視窗）</span>
            </a>
          </div>
        </li>
      </ul>
    </div>

    <div v-else-if="activeTopic" class="mt-4">
      <p v-if="activeTopic.description" class="text-xs text-muted">{{ activeTopic.description }}</p>

      <p
        v-if="!activeTopic.items?.length"
        class="mt-3 rounded-2xl border border-dashed border-line bg-card px-5 py-10 text-center text-sm text-muted"
      >
        這個專區近期尚無最新動態，下次排程會自動更新。
      </p>

      <ul v-else class="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
        <li
          v-for="item in activeTopic.items"
          :key="item.id"
          class="flex flex-col rounded-2xl border border-line bg-card p-4 sm:p-5"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="inline-flex items-center rounded-md bg-brand/12 px-2 py-0.5 text-xs font-bold tracking-wide text-brand">
              {{ item.source }}
            </span>
            <time v-if="item.publishedAt" class="text-xs text-muted tabular-nums" :datetime="item.publishedAt">
              {{ formatNewsTime(item.publishedAt) }}
            </time>
          </div>
          <h3 class="mt-2.5 font-serif text-lg font-bold leading-snug text-ink">
            {{ item.title }}
          </h3>
          <ul v-if="item.highlights?.length" class="mt-2.5 space-y-1.5">
            <li v-for="(line, index) in item.highlights" :key="index" class="flex gap-2 text-[0.9375rem] leading-7 text-body">
              <span class="mt-[0.65rem] size-1.5 shrink-0 rounded-full bg-brand/75" aria-hidden="true"></span>
              <span>{{ line }}</span>
            </li>
          </ul>
          <div class="mt-auto border-t border-line/65 pt-3" :class="item.highlights?.length ? 'mt-3.5' : 'mt-3'">
            <a
              v-if="item.url"
              class="group flex items-start justify-between gap-2 text-left"
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span v-if="hasDifferentOriginal(item)" class="min-w-0 flex-1 text-xs leading-5 text-muted group-hover:text-brand">
                <span class="mr-1 font-semibold opacity-80">原標</span>
                <span class="underline decoration-line underline-offset-4 group-hover:decoration-brand">{{ item.originalTitle }}</span>
              </span>
              <span v-else class="text-xs font-medium text-muted group-hover:text-brand">查看完整報導</span>
              <span class="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-brand">
                原文 ↗
              </span>
              <span class="sr-only">（另開新視窗）</span>
            </a>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>
