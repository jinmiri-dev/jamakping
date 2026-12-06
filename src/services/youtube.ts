/** 유튜브 영상 → 연습 재료. 한 번 연 영상은 저장해 두어 다시 열 때 자막 한도를 쓰지 않는다. */
import { buildDraftMaterial } from '../engine/import/material'
import { cleanCues } from '../engine/import/parse'
import { isAnyLang, isForeign, meaningLang, type AnyLang } from '../engine/lang'
import type { Material } from '../engine/types'
import { getCaptions, getLyrics, getTranscript } from './api'
import { loadSegmenter } from './segmenter'
import type { Store } from './storage'

/**
 * 영상 재료 id(같은 영상·같은 말 짝은 같은 재료).
 * 예전부터 있던 짝은 예전 id 그대로: 외국어 다섯 + 한국어 뜻은 `<lang>-y<id>`, 한국어 + 그 다섯 뜻은 `ko-<to>-y<id>`.
 * 그 밖의 짝도 `<lang>-<to>-y<id>`.
 */
export function videoMaterialId(lang: AnyLang, videoId: string, to: AnyLang = 'ko'): string {
  if (isForeign(lang) && to === 'ko') return `${lang}-y${videoId}`
  return `${lang}-${to}-y${videoId}`
}

/** 재료 id → 영상과 말 짝(`videoMaterialId` 의 반대). 영상 재료가 아니면 null. 다른 기기에서 주소만으로 열 때 쓴다. */
export function parseVideoMaterialId(id: string): { lang: AnyLang; to: AnyLang; videoId: string } | null {
  const m = id.match(/^([a-z]+)(?:-([a-z]+))?-y([\w-]{11})$/)
  if (!m || !isAnyLang(m[1])) return null
  const to = m[2] ?? 'ko'
  return isAnyLang(to) ? { lang: m[1], to, videoId: m[3] } : null
}

export interface VideoMeta {
  title: string
  channel?: string
}

/** lang: 배울 말, to: 뜻을 보여 줄 말(내 말) */
export async function openVideo(store: Store, lang: AnyLang, videoId: string, meta?: VideoMeta, to: AnyLang = 'ko'): Promise<Material> {
  const native = meaningLang(to, lang)
  const id = videoMaterialId(lang, videoId, native)
  const existing = await store.getMaterial(id)
  if (existing) return existing

  const fallbackTitle = `YouTube ${videoId}`
  let material: Material
  if (lang === 'ko' && isForeign(native)) {
    const t = await getLyrics(native, videoId)
    const segment = await loadSegmenter(lang).catch(() => null)
    const lines = cleanCues(t.lines.map((l) => ({ start: l.start, end: l.end, src: l.ko, ...(l.meaning ? { ko: l.meaning } : {}) })))
    const draft = buildDraftMaterial({ id, lang, title: meta?.title ?? fallbackTitle, lines, segment, youtubeId: videoId })
    material = { ...draft, kind: 'youtube', koSource: t.meaningSource, meaningLang: native, source: t.source }
  } else if (isForeign(lang) && native === 'ko') {
    const t = await getTranscript(lang, videoId)
    const segment = await loadSegmenter(lang).catch(() => null)
    const draft = buildDraftMaterial({ id, lang, title: meta?.title ?? t.title ?? fallbackTitle, lines: cleanCues(t.lines), segment, youtubeId: videoId })
    material = { ...draft, kind: 'youtube', koSource: t.koSource, meaningLang: 'ko', source: t.source }
  } else {
    // 그 밖의 모든 짝(스페인어 → 한국어, 일본어 → 영어 …)
    const t = await getCaptions(lang, native, videoId)
    const segment = await loadSegmenter(lang).catch(() => null)
    const lines = cleanCues(t.lines.map((l) => ({ start: l.start, end: l.end, src: l.src, ...(l.meaning ? { ko: l.meaning } : {}) })))
    const draft = buildDraftMaterial({ id, lang, title: meta?.title ?? t.title ?? fallbackTitle, lines, segment, youtubeId: videoId })
    material = { ...draft, kind: 'youtube', koSource: t.meaningSource, meaningLang: native, source: t.source }
  }
  await store.saveMaterial(material)
  return material
}

export const thumbOf = (videoId: string) => `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`
