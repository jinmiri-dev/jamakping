import { beforeEach, expect, test, vi } from 'vitest'
import { memoryStore } from './storage'
import { openVideo, parseVideoMaterialId, videoMaterialId } from './youtube'
import * as api from './api'

vi.mock('./api', async (orig) => ({ ...(await orig<typeof import('./api')>()), getTranscript: vi.fn(), getLyrics: vi.fn() }))
vi.mock('./segmenter', () => ({ loadSegmenter: async () => (src: string) => [{ text: src, reading: src, isWord: true, confident: true }] }))

beforeEach(() => {
  vi.mocked(api.getTranscript).mockReset()
  vi.mocked(api.getLyrics).mockReset()
})

const transcript: api.TranscriptResult = {
  videoId: 'vvvvvvvvvvv', lang: 'ja', source: 'manual', koSource: 'auto',
  lines: [
    { start: 1, end: 3, src: '[拍手] こんにちは', ko: '안녕하세요' },
    { start: 4, end: 6, src: '♪～' },
    { start: 7, end: 9, src: 'またね', ko: '또 봐' },
  ],
}

test('자막 → 재료: 소리 표시 정리, 시간, 자동 번역 표시', async () => {
  vi.mocked(api.getTranscript).mockResolvedValue(transcript)
  const store = memoryStore()
  const m = await openVideo(store, 'ja', 'vvvvvvvvvvv', { title: '영상', channel: 'Ch' })
  expect(m).toMatchObject({ id: videoMaterialId('ja', 'vvvvvvvvvvv'), kind: 'youtube', youtubeId: 'vvvvvvvvvvv', koSource: 'auto', title: '영상' })
  expect(m.lines.map((l) => [l.src, l.ko, l.start, l.end])).toEqual([['こんにちは', '안녕하세요', 1, 3], ['またね', '또 봐', 7, 9]])
  expect(await store.getMaterial(m.id)).not.toBeNull()
})

test('한 번 연 영상은 다시 자막을 받지 않는다(한도 안 씀)', async () => {
  vi.mocked(api.getTranscript).mockResolvedValue(transcript)
  const store = memoryStore()
  await openVideo(store, 'ja', 'vvvvvvvvvvv')
  await openVideo(store, 'ja', 'vvvvvvvvvvv')
  expect(api.getTranscript).toHaveBeenCalledTimes(1)
})

test('한국어 영상은 가사·자막을 배우는 사람의 말 뜻과 함께 받는다', async () => {
  vi.mocked(api.getLyrics).mockResolvedValue({ videoId: 'vvvvvvvvvvv', lang: 'en', source: 'lyrics', meaningSource: 'auto', lines: [{ start: 1, end: 3, ko: '안녕하세요', meaning: 'Hello' }] } as never)
  const store = memoryStore()
  const m = await openVideo(store, 'ko', 'vvvvvvvvvvv', { title: '노래' }, 'en')
  expect(m).toMatchObject({ id: videoMaterialId('ko', 'vvvvvvvvvvv', 'en'), lang: 'ko', meaningLang: 'en', youtubeId: 'vvvvvvvvvvv' })
  expect(m.lines.map((l) => [l.src, l.ko])).toEqual([['안녕하세요', 'Hello']])
  expect(api.getLyrics).toHaveBeenCalledWith('en', 'vvvvvvvvvvv')
  expect(api.getTranscript).not.toHaveBeenCalled()
  // 뜻을 보는 말이 다르면 다른 재료
  expect(videoMaterialId('ko', 'vvvvvvvvvvv', 'ja')).not.toBe(m.id)
})

test('재료 id 에서 영상과 말 짝을 되찾는다(다른 기기에서 주소만으로 열 때)', () => {
  expect(parseVideoMaterialId(videoMaterialId('ja', 'vvvvvvvvvvv'))).toEqual({ lang: 'ja', to: 'ko', videoId: 'vvvvvvvvvvv' })
  expect(parseVideoMaterialId(videoMaterialId('ko', 'vvvvvvvvvvv', 'en'))).toEqual({ lang: 'ko', to: 'en', videoId: 'vvvvvvvvvvv' })
  expect(parseVideoMaterialId(videoMaterialId('de', 'a-b_c123XYZ', 'ko'))).toEqual({ lang: 'de', to: 'ko', videoId: 'a-b_c123XYZ' })
  // 영상 재료가 아니거나 모양이 틀리면 null
  expect(parseVideoMaterialId('en-AAAAAAAAAAA')).toBeNull()
  expect(parseVideoMaterialId('xx-yvvvvvvvvvvv')).toBeNull()
  expect(parseVideoMaterialId('ja-yshort')).toBeNull()
  expect(parseVideoMaterialId('sample-1')).toBeNull()
})
