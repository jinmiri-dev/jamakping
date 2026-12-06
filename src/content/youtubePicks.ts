/**
 * 추천 영상. 목록은 youtubePicksData.ts(중계 서버에서 실제로 열리는 걸 확인하고 자막·뜻을 미리 받아 둔 것만).
 * 영상 고르기 화면에서 검색 전에 먼저 보인다. 검색 한도를 쓰지 않는다.
 */
import { isLang, LANGS, type Lang } from '../engine/lang'
import { PICKS } from './youtubePicksData'

export const PICK_KINDS = ['kids', 'song', 'quote', 'news', 'movie', 'vlog'] as const
export type PickKind = (typeof PICK_KINDS)[number]

export interface VideoPick {
  videoId: string
  title: string
  channel: string
  durationSec: number
  kind: PickKind
  /** 원문이 어디서 오나: 영상 자막, 또는 공개 가사 저장소의 시간 가사 */
  src?: 'captions' | 'lyrics'
}

/** 언어마다 실제로 열리는 걸 확인한 영상. 종류 순서대로, 같은 영상은 한 번만 */
const BY_LANG: Record<Lang, VideoPick[]> = Object.fromEntries(
  LANGS.map((l) => {
    const all = PICKS[l]
    const unique = all.filter((v, i) => all.findIndex((x) => x.videoId === v.videoId) === i)
    return [l, PICK_KINDS.flatMap((k) => unique.filter((v) => v.kind === k))]
  }),
) as Record<Lang, VideoPick[]>

/** 그 말의 추천 영상(미리 확인해 둔 말이 아니면 빈 목록) */
export const picksFor = (lang: string): VideoPick[] => (isLang(lang) ? BY_LANG[lang] : [])
export const YOUTUBE_PICKS = BY_LANG
