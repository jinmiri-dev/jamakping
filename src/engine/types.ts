/** 앱 전체가 함께 쓰는 데이터 모양. */
export type { AnyLang, Lang } from './lang'
import type { AnyLang, Lang } from './lang'

export type LayoutId =
  | 'en-qwerty'
  | 'ja-pc-romaji'
  | 'ja-flick'
  | 'ja-tap'
  | 'ja-mobile-romaji'
  | 'zh-pinyin'
  | 'zh-pinyin-9key'
  | 'tw-zhuyin-pc'
  | 'tw-zhuyin-mobile'
  | 'tw-pinyin'
  | 'mn-cyrillic'
  | 'en-qwerty-mobile'
  | 'zh-pinyin-mobile'
  | 'tw-pinyin-mobile'
  | 'mn-cyrillic-mobile'
  | 'ko-dubeolsik'
  | 'ko-dubeolsik-mobile'

export interface Segment {
  /** 원문 조각 (예: 食べ) */
  text: string
  /** ja: 히라가나, zh/tw: 성조 병음 */
  reading?: string
  zhuyin?: string
  /** 몽골어·한국어: 로마자 */
  romaji?: string
  /** 낱말인가(누르면 뜻을 보여 준다) */
  isWord: boolean
  /** 읽기 확신. false면 키 안내를 숨긴다 */
  confident: boolean
}

export interface Line {
  id: string
  /** 따라 칠 원문 */
  src: string
  /** 뜻(배우는 사람의 말. 이름은 예전 그대로 둔다: 저장해 둔 재료와 맞추려고) */
  ko?: string
  start?: number
  end?: number
  segments: Segment[]
  removed?: string[]
  needsCheck?: ('reading' | 'ko')[]
}

export interface Material {
  id: string
  /** 배울 말 */
  lang: AnyLang
  kind: 'starter' | 'youtube' | 'script'
  title: string
  youtubeId?: string
  koSource: 'given' | 'youtube' | 'auto' | 'none'
  /** 뜻이 어느 말인가(없으면 한국어) */
  meaningLang?: AnyLang
  /** 원문이 어디서 왔나(가사 저장소면 영상과 시간이 조금 어긋날 수 있다) */
  source?: 'manual' | 'asr' | 'lyrics'
  /** 영상과 줄 시간 맞추기(초). 줄 시간에 더한다 */
  timeOffset?: number
  lines: Line[]
  createdAt: number
}

export interface LineResult {
  lineId: string
  firstTryAccuracy: number
  ms: number
  mistakes: number
  at: number
}

export interface Progress {
  materialId: string
  lineIndex: number
  results: LineResult[]
  /** 별표한 줄(줄 id). 마음에 든 줄만 다시 칠 때 쓴다 */
  starred?: string[]
  /** 이어서 하기 순서 */
  updatedAt: number
}

/**
 * 공부법.
 * line: 한 줄 듣고 → 한 줄 치기 / whole: 영상을 끝까지 보고 → 치기 / echo: 듣고 → 치고 → 그 줄 다시 듣기
 */
export const STUDY_MODES = ['line', 'whole', 'echo'] as const
export type StudyMode = (typeof STUDY_MODES)[number]

export interface Settings {
  /** 내 말: 뜻을 이 말로 보여 주고, 화면 글도 이 말로(번역이 없으면 영어) */
  native: AnyLang
  device: 'auto' | 'pc' | 'mobile'
  layout: Partial<Record<Lang, LayoutId>>
  mode: StudyMode
  /** 켜고 끄는 것들: 뜻, 발음(읽기), 누를 키(자판 그림) */
  show: { meaning: boolean; reading: boolean; keys: boolean }
  /** 쉽게 채점: 띄어쓰기·문장부호를 건너뛰고 대소문자도 보지 않는다 */
  easyGrading: boolean
  rate: 1 | 0.75
}

export const DEFAULT_SETTINGS: Settings = {
  native: 'ko',
  device: 'auto',
  layout: {},
  mode: 'line',
  show: { meaning: true, reading: true, keys: true },
  easyGrading: false,
  rate: 1,
}
