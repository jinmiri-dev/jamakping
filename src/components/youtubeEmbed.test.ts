import { expect, test } from 'vitest'
import { command, embedUrl, isContent, PLAYER_ORIGIN, segmentDone } from './youtubeEmbed'

test('임베드 주소: 개인정보 보호 모드, JS 조종, 휴대폰 안에서 재생', () => {
  const u = new URL(embedUrl('vvvvvvvvvvv', 'https://jinmiri-dev.github.io'))
  expect(u.origin).toBe(PLAYER_ORIGIN)
  expect(u.pathname).toBe('/embed/vvvvvvvvvvv')
  expect(Object.fromEntries(u.searchParams)).toMatchObject({ enablejsapi: '1', playsinline: '1', rel: '0', origin: 'https://jinmiri-dev.github.io' })
})

test('명령 메시지 모양', () => {
  expect(JSON.parse(command('seekTo', [12.5, true]))).toEqual({ event: 'command', func: 'seekTo', args: [12.5, true] })
  expect(JSON.parse(command('pauseVideo'))).toEqual({ event: 'command', func: 'pauseVideo', args: [] })
})

test('구간 끝(조금 일찍)에서 멈춘다', () => {
  expect(segmentDone(9.85, 10)).toBe(true)
  expect(segmentDone(9.5, 10)).toBe(false)
  expect(segmentDone(12, 10)).toBe(true)
})

test('시작 전·광고 중에는 플레이어가 알려 준 시각을 영상 시각으로 보지 않는다', () => {
  // 광고가 도는 동안 플레이어 상태는 -1 로 남고, 시각은 광고의 시각이 온다(2026-12-06 실제 플레이어로 확인)
  expect(isContent(-1)).toBe(false)
  expect(isContent(5)).toBe(false)
  expect(isContent(1)).toBe(true)
  expect(isContent(2)).toBe(true)
  expect(isContent(3)).toBe(true)
  expect(isContent(0)).toBe(true)
  // 상태를 한 번도 못 받았으면 예전처럼 시각을 믿는다
  expect(isContent(null)).toBe(true)
})
