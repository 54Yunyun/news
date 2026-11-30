<script setup>
import { computed, ref } from 'vue'
import CategoryTabs from './components/CategoryTabs.vue'
import CustomTopics from './components/CustomTopics.vue'
import Footer from './components/Footer.vue'
import Header from './components/Header.vue'
import MascotWidget from './components/MascotWidget.vue'
import NewsCard from './components/NewsCard.vue'
import { useBriefing } from './composables/useBriefing.js'
import { useTopics } from './composables/useTopics.js'
import { useViewMode } from './composables/useViewMode.js'
import { categoryLabel } from './constants/categories.js'
import { matchKeyword, normalizeKeyword } from './utils/custom-topics.js'
import { formatEdition, formatMastheadDate, formatStaleAge, formatUpdatedTime, isDataStale } from './utils/format.js'
import { briefCards, groupBlocks, splitLead } from './utils/layout.js'

const {
  news,
  weather,
  cityId,
  cityOptions,
  selectCity,
  generatedAt,
  todayBrief,
  presented,
  visibleNews,
  hiddenCount,
  revealMore,
  isFresh,
  newsError,
  weatherError,
  category,
  sortMode,
  filteredNews,
  loading,
  selectCategory,
  setSortMode,
  load,
} = useBriefing()

const { viewMode, setViewMode } = useViewMode()
const { topics, keywords, addCustomKeyword } = useTopics()

const searchQuery = ref('')
const preferredTopicTab = ref('')

// 目前是否停留在客製專區分頁
// 回傳: 布林值
const isTopicsTab = computed(() => category.value === 'topics')

// 客製專區的總動態則數，供分類列右側計數使用
// 回傳: 非負整數
const topicsItemCount = computed(() => {
  return topics.value.reduce((sum, topic) => sum + (topic.items?.length ?? 0), 0)
})

// 正規化後的即時篩選關鍵字
// 回傳: 乾淨關鍵字或空字串
const activeQuery = computed(() => normalizeKeyword(searchQuery.value))

// 套用即時關鍵字篩選後的新聞清單
// 回傳: 新聞陣列
const matchedNews = computed(() => {
  if (!activeQuery.value) return filteredNews.value
  return filteredNews.value.filter((item) => matchKeyword(item, activeQuery.value))
})

// 分類列右側要顯示的則數
// 回傳: 非負整數
const activeTabCount = computed(() => (isTopicsTab.value ? topicsItemCount.value : matchedNews.value.length))

// 實際畫面上要顯示的新聞陣列，有輸入關鍵字時直接呈現全部命中結果
// 回傳: 新聞陣列
const shownNews = computed(() => (activeQuery.value ? matchedNews.value : visibleNews.value))

// 清單版排版結果，搜尋時依命中清單重新分區
// 回傳: { lead, sides, blocks }
const shownPresented = computed(() => {
  if (!activeQuery.value) return presented.value
  const { lead, sides, rest } = splitLead(shownNews.value, sortMode.value)
  return { lead, sides, blocks: groupBlocks(rest) }
})

// 尚未展開的新聞則數，搜尋中全部呈現故回傳 0
// 回傳: 非負整數
const shownHiddenCount = computed(() => (activeQuery.value ? 0 : hiddenCount.value))

// 目前搜尋詞是否已收藏在個人關鍵字清單
// 回傳: 布林值
const queryPinned = computed(() => {
  const target = activeQuery.value.toLowerCase()
  if (!target) return false
  return keywords.value.some((item) => item.toLowerCase() === target)
})

// 切換分類。手動切到專區時清掉前一次跳轉指定的子分頁
// id: 分類代碼
// 回傳: 無
const onSelectCategory = (id) => {
  if (id !== 'topics') preferredTopicTab.value = ''
  selectCategory(id)
}

// 將目前搜尋關鍵字加入個人關鍵字並切至「專區 → 我的關鍵字」
// 回傳: 無
const pinSearchKeyword = () => {
  if (!activeQuery.value) return
  addCustomKeyword(activeQuery.value)
  preferredTopicTab.value = 'keywords'
  selectCategory('topics')
}

// 清空即時關鍵字篩選
// 回傳: 無
const clearSearch = () => {
  searchQuery.value = ''
}

// 刊頭日期，尚無資料時改顯示今天
// 回傳: 如「2026年11月23日 星期一」
const dateLabel = computed(() => formatMastheadDate(generatedAt.value))

// 版次。05–11 點晨間、11–17 點午間、17–05 點晚間
// 回傳: 晨間版、午間版或晚間版
const editionLabel = computed(() => formatEdition(generatedAt.value))

// 這份簡報的抓取時間（台北時區）
// 回傳: 如「今天 07:15」或「11/29 21:23」
const generatedLabel = computed(() => formatUpdatedTime(generatedAt.value))

// 天氣資料的抓取時間（台北時區）
// 回傳: 如「今天 07:15」或「11/29 21:23」
const weatherUpdatedLabel = computed(() => formatUpdatedTime(weather.value?.updatedAt))

// 資料超過 8 小時未更新時，在報頭顯示精簡過期小標籤
// 回傳: 標籤文字，未過期時回傳空字串
const staleLabel = computed(() => {
  if (newsError.value || !generatedAt.value) return ''
  if (!isDataStale(generatedAt.value, 8)) return ''
  return `已${formatStaleAge(generatedAt.value)}未更新`
})

// 今日重點配上分類標籤
// 回傳: { text, category } 陣列
const cards = computed(() => briefCards(todayBrief.value, news.value))

// 同一個話題裡，這一頁以外的子事件
// item: 頭條或次要那一則
// 回傳: 其餘子事件
const topicSiblings = (item) => {
  if (!item?.topicId) return []
  return shownNews.value.filter((other) => other.topicId === item.topicId && other.id !== item.id)
}

// 新聞列表是空的時候要顯示的句子
// 回傳: 提示文字
const emptyNewsLabel = computed(() => {
  if (activeQuery.value) return `找不到包含「${activeQuery.value}」的新聞。`
  if (category.value === 'all' && news.value.length === 0) return '今天還沒有新聞。'
  return '這個分類目前沒有新聞。'
})
</script>

<template>
  <div class="page-shell min-h-screen px-4 py-6 font-sans text-ink antialiased sm:px-6 sm:py-10">
    <a class="skip-link" href="#news">跳至新聞列表</a>
    <Header
      :edition="editionLabel"
      :date-label="dateLabel"
      :generated-label="generatedLabel"
      :weather-updated-label="weatherUpdatedLabel"
      :stale-label="staleLabel"
      :weather="weather"
      :cities="cityOptions"
      :city-id="cityId"
      :weather-error="weatherError"
      @update:city-id="selectCity"
      @reload="load"
    />

    <p v-if="loading" class="mt-10 text-center text-muted" role="status">正在讀取簡報…</p>

    <main v-else class="mt-6">
      <section
        v-if="cards.length === 3"
        aria-labelledby="brief-heading"
      >
        <h2 id="brief-heading" class="text-sm font-bold tracking-[0.2em] text-brand">今日重點</h2>
        <ul class="brief-scroll mt-3 flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible">
          <li
            v-for="(card, index) in cards"
            :key="index"
            class="w-64 shrink-0 rounded-2xl border border-line bg-card px-4 py-3.5 md:w-auto"
          >
            <p v-if="card.category" class="text-xs font-semibold text-brand">{{ categoryLabel(card.category) }}</p>
            <p class="font-serif text-base font-semibold leading-7 text-ink" :class="card.category ? 'mt-1.5' : ''">{{ card.text }}</p>
          </li>
        </ul>
      </section>

      <section id="news" class="mt-7 scroll-mt-6" aria-labelledby="news-heading">
        <h2 id="news-heading" class="sr-only">新聞列表</h2>
        <div v-if="newsError && !isTopicsTab" class="rounded-2xl border border-dashed border-line bg-card px-5 py-10 text-center" role="alert">
          <p>{{ newsError }}</p>
          <button
            type="button"
            class="mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-card px-5 text-sm font-medium text-ink"
            @click="load"
          >
            重新載入
          </button>
        </div>
        <template v-else>
          <CategoryTabs
            :model-value="category"
            :count="activeTabCount"
            @update:model-value="onSelectCategory"
          />

          <div
            v-if="isTopicsTab"
            id="news-list"
            role="tabpanel"
            aria-labelledby="tab-topics"
          >
            <CustomTopics :news="news" :preferred-tab="preferredTopicTab" />
          </div>

          <template v-else>
            <div class="news-toolbar mt-3 flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap gap-2" role="group" aria-label="排序">
                <button
                  type="button"
                  class="inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm"
                  :class="sortMode === 'coverage' ? 'border-brand bg-brand/10 font-semibold text-brand' : 'border-line text-muted hover:text-ink'"
                  :aria-pressed="sortMode === 'coverage'"
                  title="依多家媒體報導數排序"
                  @click="setSortMode('coverage')"
                >
                  熱門
                </button>
                <button
                  type="button"
                  class="inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm"
                  :class="sortMode === 'time' ? 'border-brand bg-brand/10 font-semibold text-brand' : 'border-line text-muted hover:text-ink'"
                  :aria-pressed="sortMode === 'time'"
                  title="依發布時間由新到舊排序"
                  @click="setSortMode('time')"
                >
                  最新
                </button>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <div class="news-search relative flex items-center">
                  <input
                    v-model="searchQuery"
                    type="search"
                    maxlength="24"
                    placeholder="篩選關鍵字…"
                    aria-label="篩選目前分類新聞"
                    class="min-h-10 w-44 rounded-full border border-line bg-card py-1.5 pr-8 pl-3.5 text-sm text-ink placeholder:text-muted sm:w-52"
                  />
                  <button
                    v-if="searchQuery"
                    type="button"
                    class="absolute right-2 inline-flex size-6 cursor-pointer items-center justify-center rounded-full text-xs text-muted hover:bg-surface hover:text-ink"
                    aria-label="清除篩選"
                    @click="clearSearch"
                  >
                    ×
                  </button>
                </div>
                <button
                  v-if="activeQuery && !queryPinned"
                  type="button"
                  class="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-brand/50 bg-brand/10 px-3 text-xs font-semibold text-brand hover:border-brand"
                  @click="pinSearchKeyword"
                >
                  + 追蹤「{{ activeQuery }}」
                </button>

                <div class="flex items-center gap-1 rounded-full border border-line bg-card p-1" role="group" aria-label="版面顯示方式">
                  <button
                    type="button"
                    class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium"
                    :class="viewMode === 'newspaper' ? 'bg-brand text-white dark:text-ink' : 'text-muted hover:text-ink'"
                    :aria-pressed="viewMode === 'newspaper'"
                    title="頭條搭配清單條列顯示"
                    @click="setViewMode('newspaper')"
                  >
                    <svg
                      class="size-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="4" width="18" height="6" rx="1.5" />
                      <path d="M3 14h18M3 19h18" />
                    </svg>
                    清單
                  </button>
                  <button
                    type="button"
                    class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium"
                    :class="viewMode === 'grid' ? 'bg-brand text-white dark:text-ink' : 'text-muted hover:text-ink'"
                    :aria-pressed="viewMode === 'grid'"
                    title="多欄卡片一次瀏覽更多新聞"
                    @click="setViewMode('grid')"
                  >
                    <svg
                      class="size-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="3" width="7" height="7" rx="1.5" />
                      <rect x="14" y="3" width="7" height="7" rx="1.5" />
                      <rect x="3" y="14" width="7" height="7" rx="1.5" />
                      <rect x="14" y="14" width="7" height="7" rx="1.5" />
                    </svg>
                    卡片
                  </button>
                </div>
              </div>
            </div>

            <div
              id="news-list"
              class="mt-4 flex flex-col gap-4"
              role="tabpanel"
              :aria-labelledby="`tab-${category}`"
            >
              <div
                v-if="viewMode === 'grid' && shownNews.length"
                class="news-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                <NewsCard
                  v-for="item in shownNews"
                  :key="item.id"
                  :item="item"
                  variant="grid"
                  :fresh="isFresh(item)"
                />
              </div>

              <template v-else-if="viewMode === 'newspaper'">
                <template v-if="shownPresented.lead">
                  <NewsCard
                    :key="shownPresented.lead.id"
                    :item="shownPresented.lead"
                    :topic-items="topicSiblings(shownPresented.lead)"
                    variant="lead"
                    :fresh="isFresh(shownPresented.lead)"
                  />
                  <div v-if="shownPresented.sides.length" class="flex flex-col gap-3">
                    <NewsCard
                      v-for="item in shownPresented.sides"
                      :key="item.id"
                      :item="item"
                      :topic-items="topicSiblings(item)"
                      variant="side"
                      :fresh="isFresh(item)"
                    />
                  </div>
                </template>
                <ul
                  v-if="shownPresented.blocks.length"
                  class="overflow-hidden rounded-2xl border border-line bg-card"
                >
                  <li
                    v-for="block in shownPresented.blocks"
                    :key="block.item.id"
                    class="border-b border-line last:border-b-0"
                  >
                    <NewsCard :item="block.item" variant="row" :fresh="isFresh(block.item)" />
                  </li>
                </ul>
              </template>

              <p
                v-if="matchedNews.length === 0"
                class="rounded-2xl border border-dashed border-line bg-card px-5 py-10 text-center text-muted"
              >
                {{ emptyNewsLabel }}
              </p>
              <button
                v-else-if="shownHiddenCount > 0"
                type="button"
                class="mx-auto inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-card px-5 text-sm font-medium text-ink hover:border-brand hover:text-brand"
                @click="revealMore"
              >
                看更多
              </button>
            </div>
          </template>
        </template>
      </section>
    </main>

    <Footer />
    <MascotWidget :edition="editionLabel" :weather-reminder="weather?.reminder" />
  </div>
</template>
