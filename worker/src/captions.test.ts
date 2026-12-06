// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { handle } from './index'
import { fakeFetch, json, testEnv } from './testing'

const req = (path: string) => new Request(`https://w.example${path}`, { headers: { origin: 'https://jinmiri-dev.github.io' } })
const now = () => Date.UTC(2026, 11, 5, 10)
const meta = () => json({ items: [{ id: 'vvvvvvvvvvv', snippet: { title: 'Hola', channelTitle: 'Canal' }, status: { embeddable: true } }] })
const es = {
  available_languages: [{ name: 'Spanish', lang: 'es' }],
  transcripts: [
    { text: '[Música]', start: 0, duration: 2 },
    { text: '¿Cómo estás hoy?', start: 2, duration: 3 },
    { text: 'Estoy muy bien, gracias', start: 5, duration: 3 },
  ],
}
/** 줄 수만큼 뜻을 돌려주는 가짜 번역 */
const AI = (word: string) => ({
  run: async (_m: string, input: unknown) => ({
    response: JSON.stringify((JSON.parse((input as { messages: { content: string }[] }).messages[1].content) as string[]).map((_, i) => `${word}${i + 1}`)),
  }),
})

describe('/captions (어느 말이든)', () => {
  test('스페인어 자막 줄에 한국어 뜻을 한 줄씩 붙인다', async () => {
    const f = fakeFetch([['lang=es', () => json(es)], ['/youtube/v3/videos', meta]])
    const r = await handle(req('/captions?lang=es&to=ko&v=vvvvvvvvvvv'), testEnv({ AI: AI('뜻') }), { fetch: f, now })
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({
      videoId: 'vvvvvvvvvvv', lang: 'es', to: 'ko', title: 'Hola', channel: 'Canal', source: 'manual', meaningSource: 'auto',
      lines: [
        { start: 2, end: 5, src: '¿Cómo estás hoy?', meaning: '뜻1' },
        { start: 5, end: 8, src: 'Estoy muy bien, gracias', meaning: '뜻2' },
      ],
    })
  })
  test('뜻의 말이 달라도 원문 자막은 다시 받지 않는다', async () => {
    const f = fakeFetch([['lang=es', () => json(es)], ['/youtube/v3/videos', meta]])
    const env = testEnv({ AI: AI('m') })
    await handle(req('/captions?lang=es&to=ko&v=vvvvvvvvvvv'), env, { fetch: f, now })
    const before = f.calls.filter((u) => u.includes('searchapi')).length
    const r = await handle(req('/captions?lang=es&to=ja&v=vvvvvvvvvvv'), env, { fetch: f, now })
    expect(r.status).toBe(200)
    expect(((await r.json()) as { to: string }).to).toBe('ja')
    expect(f.calls.filter((u) => u.includes('searchapi')).length).toBe(before)
  })
  test('번역을 못 하면 뜻 없이 줄만 돌려준다', async () => {
    const f = fakeFetch([['lang=es', () => json(es)], ['/youtube/v3/videos', meta]])
    const r = await handle(req('/captions?lang=es&to=ko&v=vvvvvvvvvvv'), testEnv(), { fetch: f, now })
    const body = (await r.json()) as { meaningSource: string; lines: { meaning?: string }[] }
    expect(body.meaningSource).toBe('none')
    expect(body.lines.every((l) => l.meaning === undefined)).toBe(true)
  })
  test('목록에 없는 말, 같은 말끼리는 받지 않는다', async () => {
    const f = fakeFetch([])
    expect((await handle(req('/captions?lang=xx&to=ko&v=vvvvvvvvvvv'), testEnv(), { fetch: f, now })).status).toBe(400)
    expect((await handle(req('/captions?lang=es&to=es&v=vvvvvvvvvvv'), testEnv(), { fetch: f, now })).status).toBe(400)
    expect((await handle(req('/captions?lang=es&to=qq&v=vvvvvvvvvvv'), testEnv(), { fetch: f, now })).status).toBe(400)
  })
  test('그 말 글자가 아닌 자막(태국어 영상의 영어 자막)은 연습 줄로 쓰지 않는다', async () => {
    const en = { available_languages: [{ name: 'Thai', lang: 'th' }], transcripts: [{ text: 'hello there', start: 0, duration: 2 }, { text: 'good morning', start: 2, duration: 2 }] }
    const f = fakeFetch([['lang=th', () => json(en)], ['/youtube/v3/videos', meta], ['lrclib', () => json([])]])
    const r = await handle(req('/captions?lang=th&to=ko&v=vvvvvvvvvvv'), testEnv(), { fetch: f, now })
    expect(r.status).toBe(404)
  })
})

describe('/search (어느 말이든)', () => {
  test('목록의 말이면 검색어로 찾는다', async () => {
    const f = fakeFetch([
      ['/youtube/v3/search', () => json({ items: [{ id: { videoId: 'aaaaaaaaaaa' }, snippet: { title: 'Canción', channelTitle: 'C', thumbnails: {} } }] })],
      ['/youtube/v3/videos', () => json({ items: [{ id: 'aaaaaaaaaaa', contentDetails: { duration: 'PT3M' }, status: { embeddable: true } }] })],
    ])
    const r = await handle(req('/search?lang=es&tag=song&q=canciones%20con%20letra'), testEnv(), { fetch: f, now })
    expect(r.status).toBe(200)
    expect(f.calls[0]).toContain('relevanceLanguage=es')
    // 노래는 자막 조건 없이 찾는다
    expect(f.calls[0]).not.toContain('videoCaption')
  })
  test('검색어 표가 없는 말에 태그만 보내면 받지 않는다', async () => {
    const r = await handle(req('/search?lang=es&tag=song'), testEnv(), { fetch: fakeFetch([]), now })
    expect(r.status).toBe(400)
  })
})
