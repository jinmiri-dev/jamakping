import { act, cleanup, render } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import YouTubePlayer, { type PlayerHandle } from './YouTubePlayer'
import { PLAYER_ORIGIN } from './youtubeEmbed'

/** 플레이어가 보내는 알림을 흉내 낸다 */
const tell = (info: { playerState?: number; currentTime?: number }) =>
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { origin: PLAYER_ORIGIN, data: JSON.stringify({ event: 'infoDelivery', info }) }))
  })

function setup() {
  const ref = createRef<PlayerHandle>()
  const onTime = vi.fn()
  const onWaiting = vi.fn()
  const { container } = render(<YouTubePlayer ref={ref} videoId="vvvvvvvvvvv" title="영상" onTime={onTime} onWaiting={onWaiting} />)
  const sent: { func: string; args: unknown[] }[] = []
  const frame = container.querySelector('iframe')!
  vi.spyOn(frame.contentWindow!, 'postMessage').mockImplementation(((msg: string) => {
    const m = JSON.parse(msg) as { event: string; func: string; args: unknown[] }
    if (m.event === 'command') sent.push({ func: m.func, args: m.args })
  }) as typeof window.postMessage)
  return { player: ref, onTime, onWaiting, sent }
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('광고가 도는 동안: 광고 시각을 영상 시각으로 쓰지 않고, 광고를 멈추지 않고, 줄이 끝났다고 하지 않는다', async () => {
  const { player, onTime, onWaiting, sent } = setup()
  tell({ playerState: -1, currentTime: 0 })
  let done = false
  void player.current!.playSegment(13.25, 17.25, 1).then(() => (done = true))

  // 2026-12-06 실제 플레이어에서 본 차례: 상태는 -1 로 남고, 광고의 시각이 0 부터 올라온다
  tell({ playerState: 3, currentTime: 13.25 })
  tell({ playerState: -1, currentTime: 13.25 })
  onTime.mockClear()
  sent.length = 0
  for (const t of [0.2, 6.3, 13.3, 17.3, 25]) tell({ currentTime: t })
  expect(onTime).not.toHaveBeenCalled()
  expect(sent.map((c) => c.func)).not.toContain('pauseVideo')

  // 1.5초가 지나도 영상이 안 나오면 기다리는 중이라고 알린다
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(onWaiting).toHaveBeenLastCalledWith(true)

  // 줄 길이(4초)+3초가 한참 지나도 광고 중에는 끝났다고 하지 않는다(광고의 시각은 계속 온다)
  for (let s = 0; s < 30; s++) {
    tell({ currentTime: 27 + s })
    await act(() => vi.advanceTimersByTimeAsync(1000))
  }
  expect(done).toBe(false)

  // 광고가 끝나면 영상이 그 줄에서 나온다
  tell({ playerState: 3, currentTime: 13.25 })
  expect(onWaiting).toHaveBeenLastCalledWith(false)
  tell({ playerState: 1, currentTime: 13.3 })
  expect(onTime).toHaveBeenLastCalledWith(13.3)
  tell({ currentTime: 17.1 })
  expect(sent.map((c) => c.func)).toContain('pauseVideo')
  await act(() => vi.advanceTimersByTimeAsync(0))
  expect(done).toBe(true)
})

test('광고가 없을 때: 바로 나오면 기다린다는 안내를 띄우지 않는다', async () => {
  const { player, onWaiting } = setup()
  tell({ playerState: -1, currentTime: 0 })
  void player.current!.playSegment(1, 3, 1)
  tell({ playerState: 3, currentTime: 1 })
  tell({ playerState: 1, currentTime: 1.1 })
  await act(() => vi.advanceTimersByTimeAsync(3000))
  expect(onWaiting).not.toHaveBeenCalledWith(true)
})

test('플레이어가 시각을 못 알려 줘도 구간 길이만큼 뒤에는 풀린다', async () => {
  const { player } = setup()
  let done = false
  void player.current!.playSegment(1, 3, 1).then(() => (done = true))
  await act(() => vi.advanceTimersByTimeAsync(4000))
  expect(done).toBe(false)
  await act(() => vi.advanceTimersByTimeAsync(1500))
  expect(done).toBe(true)
})

test('틀었는데 아무 소식이 없을 때(자동 재생이 막힌 기기): 광고로 보지 않고 구간 길이만큼 뒤에 풀린다', async () => {
  const { player } = setup()
  tell({ playerState: -1, currentTime: 0 })
  let done = false
  void player.current!.playSegment(1, 3, 1).then(() => (done = true))
  await act(() => vi.advanceTimersByTimeAsync(4000))
  expect(done).toBe(false)
  // 구간 길이(2초)+3초, 거기에 광고인지 지켜보는 2초를 더해도 8초 안에는 풀린다
  await act(() => vi.advanceTimersByTimeAsync(4000))
  expect(done).toBe(true)
})

test('멈추면 기다린다는 안내도 내린다', async () => {
  const { player, onWaiting } = setup()
  tell({ playerState: -1, currentTime: 0 })
  player.current!.playFrom(0)
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(onWaiting).toHaveBeenLastCalledWith(true)
  act(() => player.current!.pause())
  expect(onWaiting).toHaveBeenLastCalledWith(false)
})
