import assert from 'node:assert/strict'
import test from 'node:test'
import { formatEdition, formatStaleAge, formatUpdatedTime, isDataStale, isFreshItem } from '../../src/utils/format.js'

test('版次跟著台北時間的小時走', () => {
  assert.equal(formatEdition('2026-11-24T05:00:00+08:00'), '晨間版')
  assert.equal(formatEdition('2026-11-24T07:10:00+08:00'), '晨間版')
  assert.equal(formatEdition('2026-11-24T10:59:00+08:00'), '晨間版')
  assert.equal(formatEdition('2026-11-24T11:00:00+08:00'), '午間版')
  assert.equal(formatEdition('2026-11-24T12:10:00+08:00'), '午間版')
  assert.equal(formatEdition('2026-11-24T16:59:00+08:00'), '午間版')
  assert.equal(formatEdition('2026-11-24T17:00:00+08:00'), '晚間版')
  assert.equal(formatEdition('2026-11-24T18:10:00+08:00'), '晚間版')
  assert.equal(formatEdition('2026-11-24T04:59:00+08:00'), '晚間版')
})

test('只有比上一份更新還晚出現的事件算新', () => {
  const previous = '2026-11-24T07:10:00+08:00'
  assert.equal(isFreshItem('2026-11-24T12:10:00+08:00', previous), true)
  assert.equal(isFreshItem('2026-11-24T04:10:00Z', previous), true)
  assert.equal(isFreshItem('2026-11-23T23:10:00Z', previous), false)
  assert.equal(isFreshItem(previous, previous), false)
  assert.equal(isFreshItem('2026-11-24T12:10:00+08:00', ''), false)
  assert.equal(isFreshItem('', previous), false)
  assert.equal(isFreshItem(undefined, undefined), false)
})

test('抓取時間以台北時區顯示，並正確判斷是否超過 8 小時過期', () => {
  const now = new Date('2026-11-30T12:00:00+08:00')
  assert.equal(formatUpdatedTime('2026-11-29T23:15:00Z', now), '今天 07:15')
  assert.equal(formatUpdatedTime('2026-11-29T13:23:00Z', now), '11/29 21:23')
  assert.equal(formatUpdatedTime('', now), '')

  assert.equal(isDataStale('2026-11-30T07:15:00+08:00', 8, now), false)
  assert.equal(isDataStale('2026-11-30T04:00:00+08:00', 8, now), false)
  assert.equal(isDataStale('2026-11-30T03:59:00+08:00', 8, now), true)
  assert.equal(isDataStale('2026-11-29T21:23:00+08:00', 8, now), true)
  assert.equal(formatStaleAge('2026-11-29T21:23:00+08:00', now), '約 14 小時')
  assert.equal(formatStaleAge('2026-11-28T10:00:00+08:00', now), '超過 2 天')
})
