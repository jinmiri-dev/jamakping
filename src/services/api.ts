/** 중계 함수(Cloudflare Worker) 부르기. 주소는 빌드 때 VITE_WORKER_ORIGIN. 오류는 코드로 바꿔 화면이 안내한다. */
import type { AnyLang, Foreign } from '../engine/lang'

export type FailureCode =
  | 'NOT_CONNECTED' | 'OFFLINE' | 'BAD_REQUEST' | 'NO_TRACK' | 'EMBED_BLOCKED' | 'QUOTA_EXCEEDED' | 'UPSTREAM_FAILED' | 'NOT_CONFIGURED' | 'FORBIDDEN' | 'NOT_FOUND'

export class ApiFailure extends Error {
  code: FailureCode
  retryAfter?: number
  constructor(code: FailureCode, message: string, retryAfter?: number) {
    super(message)
    this.code = code
    this.retryAfter = retryAfter
  }
}

export interface VideoItem {
  videoId: string
  title: string
  channel: string
  durationSec: number
  thumbnail: string
  embeddable: boolean
}
/** 외국어 영상: 원문 줄과 한국어 뜻 */
export interface TranscriptResult {
  videoId: string
  lang: Foreign
  /** 영상 제목·채널(링크로 연 영상의 제목) */
  title?: string
  channel?: string
  source: 'manual' | 'asr' | 'lyrics'
  koSource: 'youtube' | 'auto' | 'none'
  lines: { start: number; end: number; src: string; ko?: string }[]
}
/** 어느 말이든: 원문 줄과 뜻(to) */
export interface CaptionsResult {
  videoId: string
  lang: AnyLang
  to: AnyLang
  title?: string
  channel?: string
  source: 'manual' | 'asr' | 'lyrics'
  meaningSource: 'auto' | 'none'
  lines: { start: number; end: number; src: string; meaning?: string }[]
}
/** 한국어 영상: 한국어 줄과 배우는 사람 말(to)로 옮긴 뜻 */
export interface LyricsResult {
  videoId: string
  to: Foreign
  source: 'manual' | 'asr' | 'lyrics'
  meaningSource: 'youtube' | 'auto' | 'none'
  lines: { start: number; end: number; ko: string; meaning?: string }[]
}

export function workerOrigin(): string | null {
  const o = (import.meta.env.VITE_WORKER_ORIGIN as string | undefined)?.trim().replace(/\/+$/, '')
  return o || null
}

function url(path: string, params: Record<string, string | undefined>): string {
  const base = workerOrigin()
  if (!base) throw new ApiFailure('NOT_CONNECTED', '중계 서버가 아직 연결되지 않았어요.')
  const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]))
  return `${base}${path}?${q}`
}

async function get<T>(path: string, params: Record<string, string | undefined>): Promise<T> {
  const u = url(path, params)
  let res: Response
  try {
    res = await fetch(u)
  } catch {
    throw new ApiFailure('OFFLINE', '인터넷 연결을 확인해 주세요.')
  }
  if (res.ok) return (await res.json()) as T
  const body = (await res.json().catch(() => null)) as { error?: { code: FailureCode; message: string; retryAfter?: number } } | null
  throw new ApiFailure(body?.error?.code ?? 'UPSTREAM_FAILED', body?.error?.message ?? '잠시 문제가 생겼어요.', body?.error?.retryAfter)
}

/** lang 은 찾을 영상의 말(검색 결과를 그 말 쪽으로 기울인다). 태그만 보내는 것은 서버가 검색어를 아는 다섯 말에서만, 그 밖에는 검색어(q)를 함께 보낸다 */
export const searchVideos = (lang: AnyLang, p: { q?: string; tag?: string; pageToken?: string }) =>
  get<{ items: VideoItem[]; nextPageToken?: string }>('/search', { lang, ...p })
export const getTranscript = (lang: Foreign, v: string) => get<TranscriptResult>('/transcript', { lang, v })
export const getLyrics = (to: Foreign, v: string) => get<LyricsResult>('/lyrics', { lang: to, v })
/** 어느 말이든: 그 말 자막(가사) 줄과 to 로 옮긴 뜻 */
export const getCaptions = (lang: AnyLang, to: AnyLang, v: string) => get<CaptionsResult>('/captions', { lang, to, v })
export const ttsUrl = (lang: Foreign, voice: 'female' | 'male', text: string, rate: 1 | 0.75) =>
  url('/tts', { lang, voice, text, ...(rate === 0.75 ? { rate: '0.75' } : {}) })

export const failureCode = (e: unknown): FailureCode => (e instanceof ApiFailure ? e.code : 'UPSTREAM_FAILED')

/** 낱말 짝 [원문 낱말, 한국어 뜻] (줄마다). 중계 서버가 없거나 실패하면 빈 목록 */
export type WordPair = [src: string, ko: string]
export async function getGloss(lang: Foreign, lines: { src: string; ko: string }[]): Promise<WordPair[][]> {
  if (!workerOrigin() || !lines.length) return lines.map(() => [])
  try {
    const res = await fetch(url('/gloss', { lang }), { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ lines }) })
    if (!res.ok) return lines.map(() => [])
    const body = (await res.json()) as { items?: WordPair[][] }
    return lines.map((_, i) => body.items?.[i] ?? [])
  } catch {
    return lines.map(() => [])
  }
}
