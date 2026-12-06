import { expect, test } from 'vitest'
import { href, parseRoute, type Route } from './routes'

test('빈 해시와 #/ 는 홈', () => {
  expect(parseRoute('')).toEqual({ name: 'home' })
  expect(parseRoute('#/')).toEqual({ name: 'home' })
})
test('영상 고르기', () => {
  expect(parseRoute('#/videos/ja')).toEqual({ name: 'videos', lang: 'ja' })
  expect(parseRoute('#/videos/ko/')).toEqual({ name: 'videos', lang: 'ko' })
  expect(parseRoute('#/videos/xx')).toEqual({ name: 'not-found' })
})
test('따라 치기', () => {
  expect(parseRoute('#/study/ja-yAbCdEfGhIjK')).toEqual({ name: 'study', materialId: 'ja-yAbCdEfGhIjK' })
  expect(parseRoute('#/study/ko-en-y_-_________')).toEqual({ name: 'study', materialId: 'ko-en-y_-_________' })
})
test('모르는 경로', () => expect(parseRoute('#/nope')).toEqual({ name: 'not-found' }))

test('예전 주소는 가까운 새 화면으로', () => {
  expect(parseRoute('#/materials?lang=tw&tab=youtube')).toEqual({ name: 'videos', lang: 'tw' })
  expect(parseRoute('#/materials?lang=xx')).toEqual({ name: 'home' })
  expect(parseRoute('#/learn/en/v/abcdefghijk')).toEqual({ name: 'videos', lang: 'ko' })
  expect(parseRoute('#/settings')).toEqual({ name: 'home' })
})

test('주소 만들기는 읽기와 짝이 맞는다', () => {
  const routes: Route[] = [{ name: 'home' }, { name: 'videos', lang: 'mn' }, { name: 'study', materialId: 'en-yAbCdEfGhIjK' }]
  for (const r of routes) expect(parseRoute(href(r))).toEqual(r)
})
