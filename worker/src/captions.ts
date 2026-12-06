/**
 * GET /captions — 어느 말이든: 그 말(lang)의 자막·가사 줄과, 보는 사람의 말(to)로 옮긴 뜻.
 * 예전 경로(/transcript 다섯 말 → 한국어 뜻, /lyrics 한국어 → 다섯 말 뜻)가 다루지 않는 모든 짝이 여기로 온다.
 * 원문 줄은 영상마다 한 번만 받아 기한 없이 저장한다(뜻의 말이 달라도 같은 원문).
 */
import { isAnyLang } from '../../src/engine/langs'
import { aiTranslate } from './ai'
import { cachedJson, putJson } from './cache'
import type { Deps, Env } from './env'
import { ApiError, json } from './http'
import { tidyLyrics } from './lyrics'
import { LIMITS, quotaHeaders, takeQuota } from './quota'
import { videoMeta } from './songs'
import { findSource, mergeCues, nameOf, practiceLines, type Cue } from './transcript'

export interface CaptionLine {
  start: number
  end: number
  src: string
  meaning?: string
}

/** 한 번에 뜻을 붙이는 줄 수(그보다 긴 영상은 앞부분만 뜻이 붙고, 나머지는 기기 번역이 채운다) */
const MAX_LINES = 600

export async function captions(url: URL, lang: string, env: Env, deps: Deps): Promise<Response> {
  const to = url.searchParams.get('to')
  if (!isAnyLang(to) || to === lang) throw new ApiError('BAD_REQUEST', '뜻의 언어(to)가 잘못됐어요.')
  const v = url.searchParams.get('v') ?? ''
  if (!/^[\w-]{11}$/.test(v)) throw new ApiError('BAD_REQUEST', '영상 id(v)가 잘못됐어요.')
  const key = `cap:v1:${v}:${lang}:${to}`
  const hit = await cachedJson<unknown>(env.KV, key)
  if (hit) return json(hit, { headers: { 'x-cache': 'hit' } })
  const meta = await videoMeta(env, deps, v)
  if (meta && !meta.embeddable) throw new ApiError('EMBED_BLOCKED', '영상 주인이 다른 사이트에서 재생하지 못하게 막아 두었어요.')

  // 원문 줄: 한국어는 /lyrics 가 받아 둔 것을 함께 쓴다. 하루 상한은 새 영상을 받을 때만 쓴다
  const srcKey = lang === 'ko' ? `lyrics-ko:v1:${v}` : `capsrc:v1:${v}:${lang}`
  let src = await cachedJson<{ cues: Cue[]; auto: boolean; via?: 'captions' | 'lyrics' }>(env.KV, srcKey)
  let quota: { ok: boolean; remaining: number; resetSec: number } = { ok: true, remaining: LIMITS.transcript, resetSec: 0 }
  if (!src) {
    quota = await takeQuota(env.KV, 'transcript', LIMITS.transcript, deps.now(), 1, deps.ip)
    if (!quota.ok) throw new ApiError('QUOTA_EXCEEDED', '오늘 새 영상 자막은 다 받았어요.', quota.resetSec)
    const got = await findSource(env, deps, v, lang, meta)
    src = { ...got.src, via: got.via }
    await putJson(env.KV, srcKey, src)
  }
  // [Music]·통째로 다른 말인 조각은 빼고, 자동 자막이면 문장 단위로 합친다
  const kept = practiceLines(src.cues, lang)
  const lines = tidyLyrics(src.auto ? mergeCues(kept, lang) : kept, meta?.channel ?? '')
  if (!lines.length) throw new ApiError('NO_TRACK', `이 영상에는 연습할 ${nameOf(lang)} 줄이 없어요.`)

  // 뜻: 우리 줄을 한 줄씩 그대로 옮긴다(줄과 뜻이 늘 1:1). 못 옮기면 틀린 뜻을 붙이지 않고 비워 두고, 하루 뒤 다시 옮긴다
  let out: CaptionLine[] = lines.map((l) => ({ start: l.start, end: l.end, src: l.text }))
  let meaningSource: 'auto' | 'none' = 'none'
  const part = out.slice(0, MAX_LINES)
  const t = await aiTranslate(env, deps, lang, to, part.map((l) => l.src))
  if (t) {
    out = out.map((l, i) => (t[i] ? { ...l, meaning: t[i] } : l))
    if (t.filter(Boolean).length >= part.length * 0.9) meaningSource = 'auto'
  }
  const body = {
    videoId: v,
    lang,
    to,
    ...(meta ? { title: meta.title, channel: meta.channel } : {}),
    source: src.via === 'lyrics' ? 'lyrics' : src.auto ? 'asr' : 'manual',
    meaningSource,
    lines: out,
  }
  await putJson(env.KV, key, body, meaningSource === 'none' ? 86400 : undefined)
  return json(body, { headers: quotaHeaders(quota) })
}
