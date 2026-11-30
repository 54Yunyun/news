import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_FONT_ID,
  DEFAULT_FONT_SIZE,
  DEFAULT_VIEW_MODE,
  FONT_SIZE_STORAGE_KEY,
  FONT_STORAGE_KEY,
  VIEW_MODE_STORAGE_KEY,
  parseMascotLines,
  readSavedFont,
  readSavedFontSize,
  readSavedMascot,
  readSavedViewMode,
  safeMascotImage,
  saveFont,
  saveFontSize,
  saveMascot,
  saveViewMode,
} from '../../src/utils/preferences.js'

// 建立記憶體儲存供測試使用
// initial: 初始鍵值
// 回傳: 模擬 localStorage
const makeStorage = (initial = {}) => {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)) },
  }
}

test('字體沒有紀錄時預設俐落黑體，切換與不合法值都能正確處理', () => {
  const storage = makeStorage()
  assert.equal(readSavedFont(storage), DEFAULT_FONT_ID)
  assert.equal(saveFont('serif', storage), true)
  assert.equal(storage.getItem(FONT_STORAGE_KEY), 'serif')
  assert.equal(readSavedFont(storage), 'serif')
  assert.equal(saveFont('invalid', storage), false)
  assert.equal(readSavedFont(makeStorage({ [FONT_STORAGE_KEY]: 'invalid' })), DEFAULT_FONT_ID)
})

test('版面顯示方式沒有紀錄時預設報紙版，可記憶卡片版', () => {
  const storage = makeStorage()
  assert.equal(readSavedViewMode(storage), DEFAULT_VIEW_MODE)
  assert.equal(saveViewMode('grid', storage), true)
  assert.equal(storage.getItem(VIEW_MODE_STORAGE_KEY), 'grid')
  assert.equal(readSavedViewMode(storage), 'grid')
  assert.equal(saveViewMode('unknown', storage), false)
})

test('文字大小沒有紀錄時預設標準，切換與非法值都能正確處理', () => {
  const storage = makeStorage()
  assert.equal(readSavedFontSize(storage), DEFAULT_FONT_SIZE)
  assert.equal(saveFontSize('lg', storage), true)
  assert.equal(storage.getItem(FONT_SIZE_STORAGE_KEY), 'lg')
  assert.equal(readSavedFontSize(storage), 'lg')
  assert.equal(saveFontSize('huge', storage), false)
  assert.equal(readSavedFontSize(makeStorage({ [FONT_SIZE_STORAGE_KEY]: 'huge' })), DEFAULT_FONT_SIZE)
})

test('看板娘預設關閉，並過濾危險圖片協定與解析多行台詞', () => {
  const storage = makeStorage()
  const initial = readSavedMascot(storage)
  assert.equal(initial.enabled, false)
  assert.equal(initial.position, 'right')

  assert.equal(safeMascotImage('https://example.com/a.png'), 'https://example.com/a.png')
  assert.equal(safeMascotImage('data:image/png;base64,iVBORw0KGgo='), 'data:image/png;base64,iVBORw0KGgo=')
  assert.equal(safeMascotImage('javascript:alert(1)'), '')
  assert.equal(safeMascotImage('data:image/svg+xml;base64,PHN2Zz4='), '')

  assert.deepEqual(parseMascotLines('早安\n\n  記得帶傘  \r\n晚安'), ['早安', '記得帶傘', '晚安'])

  assert.equal(saveMascot({
    enabled: true,
    name: '順順',
    image: 'https://example.com/sunsun.png',
    position: 'left',
    linesText: '早安\n今天也要加油',
    minimized: true,
  }, storage), true)

  const loaded = readSavedMascot(storage)
  assert.equal(loaded.enabled, true)
  assert.equal(loaded.name, '順順')
  assert.equal(loaded.position, 'left')
  assert.equal(loaded.minimized, true)
  assert.equal(loaded.image, 'https://example.com/sunsun.png')
})
