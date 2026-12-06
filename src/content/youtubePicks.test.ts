import { expect, test } from 'vitest'
import { LANGS } from '../engine/lang'
import { YOUTUBE_PICKS } from './youtubePicks'

// 몽골어·한국어는 시간 가사·자막을 확인한 영상만 둔다
const MIN: Record<string, number> = { mn: 7, ko: 15 }

test('언어마다 추천 영상, 같은 영상 없음, 15분 안쪽, 원문 출처 표시', () => {
  for (const l of LANGS) {
    const list = YOUTUBE_PICKS[l]
    expect(list.length, l).toBeGreaterThanOrEqual(MIN[l] ?? 30)
    expect(new Set(list.map((v) => v.videoId)).size, l).toBe(list.length)
    for (const v of list) {
      expect(v.videoId, v.title).toMatch(/^[\w-]{11}$/)
      expect(v.durationSec, v.title).toBeLessThanOrEqual(900)
      expect(['captions', 'lyrics'], v.title).toContain(v.src)
    }
  }
})
