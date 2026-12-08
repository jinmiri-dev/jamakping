import { expect, test } from 'vitest'
import { placeIn, starredIndexes, stepIn, toggleStar } from './stars'

const lines = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }))

test('별표: 누르면 붙고 다시 누르면 떨어진다', () => {
  expect(toggleStar([], 'b')).toEqual(['b'])
  expect(toggleStar(['b', 'd'], 'b')).toEqual(['d'])
  expect(toggleStar(['d'], 'b')).toEqual(['d', 'b'])
})

test('별표한 줄의 차례: 누른 순서가 아니라 영상에 나오는 순서, 재료에 없는 줄은 뺀다', () => {
  expect(starredIndexes(lines, ['d', 'a'])).toEqual([0, 3])
  expect(starredIndexes(lines, ['zzz', 'c'])).toEqual([2])
  expect(starredIndexes(lines, [])).toEqual([])
})

test('전체를 칠 때: 다음은 바로 뒤 줄, 이전은 바로 앞 줄(첫 줄에서는 그대로)', () => {
  expect(stepIn(null, 2, 1, 5)).toBe(3)
  expect(stepIn(null, 4, 1, 5)).toBe(5)
  expect(stepIn(null, 2, -1, 5)).toBe(1)
  expect(stepIn(null, 0, -1, 5)).toBe(0)
})

test('별표한 줄만 칠 때: 다음 별표 줄로 건너뛰고, 마지막 별표 줄 다음은 끝(줄 수)', () => {
  const only = [0, 3, 4]
  expect(stepIn(only, 0, 1, 5)).toBe(3)
  expect(stepIn(only, 3, 1, 5)).toBe(4)
  expect(stepIn(only, 4, 1, 5)).toBe(5)
  expect(stepIn(only, 4, -1, 5)).toBe(3)
  expect(stepIn(only, 0, -1, 5)).toBe(0)
  // 영상을 끌어 별표가 없는 줄에 가 있어도 앞뒤 별표 줄을 찾는다
  expect(stepIn(only, 1, 1, 5)).toBe(3)
  expect(stepIn(only, 2, -1, 5)).toBe(0)
})

test('진행 표시: 별표한 줄 가운데 몇 번째인지', () => {
  expect(placeIn(null, 2, 5)).toEqual({ at: 2, of: 5 })
  expect(placeIn([0, 3, 4], 0, 5)).toEqual({ at: 0, of: 3 })
  expect(placeIn([0, 3, 4], 3, 5)).toEqual({ at: 1, of: 3 })
  expect(placeIn([0, 3, 4], 5, 5)).toEqual({ at: 3, of: 3 })
})
