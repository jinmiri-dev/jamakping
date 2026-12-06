/**
 * 말. 배울 말과 내 말(뜻을 보는 말)은 langs.ts 의 목록에서 자유롭게 고른다.
 * 그 가운데 아래 여섯(Lang)은 읽기(후리가나·병음 등)와 누를 키 안내, 화면 글 번역까지 갖춘 말이다.
 */
import { fromBrowserTag, isAnyLang, isLatin, langInfo, type AnyLang } from './langs'

export { ALL_LANGS, isAnyLang, isLatin, langInfo, scriptPattern, type AnyLang, type LangInfo } from './langs'

export const LANGS = ['en', 'ja', 'zh', 'tw', 'mn', 'ko'] as const
export type Lang = (typeof LANGS)[number]

/** 중계 서버가 처음부터 알던 다섯(추천 영상과 서버 목소리·낱말 짝이 있다) */
export const FOREIGN = ['en', 'ja', 'zh', 'tw', 'mn'] as const
export type Foreign = (typeof FOREIGN)[number]

export const isLang = (s: unknown): s is Lang => LANGS.includes(s as Lang)
export const isForeign = (s: unknown): s is Foreign => FOREIGN.includes(s as Foreign)

/** 화면 lang 속성에 쓰는 이름표 */
export const htmlLangOf = (code: AnyLang) => langInfo(code).bcp

/** 화면 글이 번역돼 있는 말이면 그 말, 아니면 영어 */
export const uiLangOf = (native: AnyLang): Lang => (isLang(native) ? native : 'en')

/** 자판 그림을 보여 줄 수 있는 말: 여섯은 제 자판, 라틴 글자 말은 영문 자판(악센트 없는 글자만), 그 밖은 없음 */
export const layoutLangOf = (code: AnyLang): Lang | null => (isLang(code) ? code : isLatin(code) ? 'en' : null)

const displayNames = new Map<string, Intl.DisplayNames | null>()
function namesIn(bcp: string): Intl.DisplayNames | null {
  if (!displayNames.has(bcp)) {
    let made: Intl.DisplayNames | null = null
    try {
      // 브라우저가 모르는 말이면 기기 말로 대신 답하므로(몽골어 화면에 한국어 이름) 만들지 않는다
      made = Intl.DisplayNames.supportedLocalesOf([bcp]).length ? new Intl.DisplayNames([bcp], { type: 'language' }) : null
    } catch {
      made = null
    }
    displayNames.set(bcp, made)
  }
  return displayNames.get(bcp)!
}
const tidy = (s: string) => s.replace(/\s*\(/, ' (').replace(/^\p{Ll}/u, (c) => c.toUpperCase())

/** 말 이름을 보는 사람의 말로(스페인어 / Spanish). 브라우저가 모르면 영어 이름 */
export function langLabel(code: AnyLang, viewer: AnyLang): string {
  const info = langInfo(code)
  try {
    const name = namesIn(langInfo(viewer).bcp)?.of(info.bcp)
    if (name && name !== info.bcp) return tidy(name)
  } catch {
    /* 아래 영어 이름으로 */
  }
  return info.en
}

/** 그 말로 쓴 제 이름(Español, 日本語) */
export const autonym = (code: AnyLang) => langInfo(code).own ?? langLabel(code, code)

/** 브라우저 말로 처음 '내 말'을 고른다 */
export function detectNative(tags: readonly string[]): AnyLang {
  for (const raw of tags) {
    const code = fromBrowserTag(raw)
    if (code) return code
  }
  return 'en'
}

/** 뜻을 보여 줄 말: 내 말. 내 말과 배울 말이 같으면 영어(영어를 배우면 한국어)로 */
export function meaningLang(native: AnyLang, target: AnyLang): AnyLang {
  if (isAnyLang(native) && native !== target) return native
  return target === 'en' ? 'ko' : 'en'
}
