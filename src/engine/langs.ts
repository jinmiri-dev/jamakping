/**
 * 배울 수 있는 말의 목록(유튜브에 자막이 흔한 말). 화면과 중계 서버가 함께 쓴다(순수한 자료뿐, 브라우저 기능을 쓰지 않는다).
 * 영어·일본어·중국어·대만어·몽골어·한국어 여섯은 읽기(후리가나·병음 등)와 누를 키 안내까지 된다(lang.ts 의 Lang).
 * 그 밖의 말은 자막·뜻·타자 채점까지 된다.
 */
export interface LangInfo {
  /** 이 사이트 안에서 쓰는 이름표(주소·저장에 쓴다). zh = 간체, tw = 번체 */
  code: string
  /** 표준 언어 이름표(화면 lang 속성, 언어 이름 표시, 기기 번역) */
  bcp: string
  /** 영어 이름(번역 AI 에게 알려 주는 이름) */
  en: string
  /** 그 말의 글자(유니코드 Script 이름). 자막이 정말 그 말인지 볼 때 쓴다 */
  scripts: string[]
  /** 유튜브 자막 언어 이름표(앞에서부터 찾는다) */
  tracks: string[]
  /** 낱말 사이를 띄우지 않는 말 */
  joined?: true
  /** 오른쪽에서 왼쪽으로 쓰는 말 */
  rtl?: true
  /** 번역 전용 모델(m2m100)의 이름표가 code 와 다를 때 */
  m2m?: string
  /** 첫 화면에 먼저 보이는 말 */
  popular?: true
  /** 그 말로 쓴 제 이름. 브라우저가 이름을 모르는 말에만 적는다(크롬은 몽골어·크메르어 등을 모른다) */
  own?: string
}

const L = (code: string, en: string, scripts: string | string[], extra: Partial<LangInfo> = {}): LangInfo => ({
  code,
  bcp: code,
  en,
  scripts: typeof scripts === 'string' ? [scripts] : scripts,
  tracks: [code],
  ...extra,
})

export const ALL_LANGS: LangInfo[] = [
  L('en', 'English', 'Latin', { tracks: ['en', 'en-US', 'en-GB'], popular: true }),
  L('ja', 'Japanese', ['Hiragana', 'Katakana', 'Han'], { joined: true, popular: true }),
  L('zh', 'Simplified Chinese', 'Han', { bcp: 'zh-Hans', tracks: ['zh-Hans', 'zh-CN', 'zh'], joined: true, popular: true }),
  L('tw', 'Traditional Chinese (Taiwan)', 'Han', { bcp: 'zh-Hant', tracks: ['zh-Hant', 'zh-TW'], joined: true, m2m: 'zh', popular: true }),
  L('ko', 'Korean', 'Hangul', { popular: true }),
  L('es', 'Spanish', 'Latin', { tracks: ['es', 'es-419', 'es-ES', 'es-MX', 'es-US'], popular: true }),
  L('fr', 'French', 'Latin', { tracks: ['fr', 'fr-FR', 'fr-CA'], popular: true }),
  L('de', 'German', 'Latin', { tracks: ['de', 'de-DE'], popular: true }),
  L('it', 'Italian', 'Latin', { popular: true }),
  L('pt', 'Portuguese', 'Latin', { tracks: ['pt', 'pt-BR', 'pt-PT'], popular: true }),
  L('ru', 'Russian', 'Cyrillic', { popular: true }),
  L('vi', 'Vietnamese', 'Latin', { popular: true }),
  L('th', 'Thai', 'Thai', { joined: true, popular: true }),
  L('id', 'Indonesian', 'Latin', { popular: true }),
  L('ar', 'Arabic', 'Arabic', { rtl: true, popular: true }),
  L('hi', 'Hindi', 'Devanagari', { popular: true }),
  L('tr', 'Turkish', 'Latin', { popular: true }),
  L('mn', 'Mongolian (Cyrillic)', 'Cyrillic', { popular: true, own: 'Монгол' }),
  L('nl', 'Dutch', 'Latin', { tracks: ['nl', 'nl-NL'] }),
  L('pl', 'Polish', 'Latin'),
  L('uk', 'Ukrainian', 'Cyrillic'),
  L('sv', 'Swedish', 'Latin'),
  L('da', 'Danish', 'Latin'),
  L('no', 'Norwegian', 'Latin', { bcp: 'nb', tracks: ['no', 'nb'] }),
  L('fi', 'Finnish', 'Latin'),
  L('el', 'Greek', 'Greek'),
  L('he', 'Hebrew', 'Hebrew', { tracks: ['iw', 'he'], rtl: true }),
  L('fa', 'Persian', 'Arabic', { rtl: true }),
  L('ur', 'Urdu', 'Arabic', { rtl: true }),
  L('bn', 'Bengali', 'Bengali'),
  L('ta', 'Tamil', 'Tamil'),
  L('te', 'Telugu', 'Telugu'),
  L('ms', 'Malay', 'Latin'),
  L('fil', 'Filipino', 'Latin', { tracks: ['fil', 'tl'], m2m: 'tl' }),
  L('cs', 'Czech', 'Latin'),
  L('sk', 'Slovak', 'Latin'),
  L('hu', 'Hungarian', 'Latin'),
  L('ro', 'Romanian', 'Latin'),
  L('bg', 'Bulgarian', 'Cyrillic'),
  L('sr', 'Serbian', ['Cyrillic', 'Latin']),
  L('hr', 'Croatian', 'Latin'),
  L('ca', 'Catalan', 'Latin'),
  L('kk', 'Kazakh', 'Cyrillic'),
  L('uz', 'Uzbek', ['Latin', 'Cyrillic']),
  L('ne', 'Nepali', 'Devanagari', { own: 'नेपाली' }),
  L('km', 'Khmer', 'Khmer', { joined: true, own: 'ខ្មែរ' }),
  L('my', 'Burmese', 'Myanmar', { joined: true, own: 'မြန်မာ' }),
  L('lo', 'Lao', 'Lao', { joined: true, own: 'ລາວ' }),
  L('sw', 'Swahili', 'Latin'),
]

const BY_CODE = new Map(ALL_LANGS.map((l) => [l.code, l]))

/** 목록에 있는 말의 이름표(문자열 그대로 쓴다) */
export type AnyLang = string

export const isAnyLang = (s: unknown): s is AnyLang => typeof s === 'string' && BY_CODE.has(s)

/** 그 말의 정보. 목록에 없으면 영어 */
export const langInfo = (code: AnyLang): LangInfo => BY_CODE.get(code) ?? BY_CODE.get('en')!

/** 그 말의 글자를 찾는 식 */
export const scriptPattern = (code: AnyLang, flags = 'u') => new RegExp(`[${langInfo(code).scripts.map((s) => `\\p{Script=${s}}`).join('')}]`, flags)

/** 라틴 글자로 쓰는 말인가 */
export const isLatin = (code: AnyLang) => langInfo(code).scripts[0] === 'Latin'

/** 브라우저 말(`ko-KR`, `zh-TW`, `pt-BR`) → 목록의 이름표. 없으면 null */
export function fromBrowserTag(tag: string): AnyLang | null {
  const t = tag.toLowerCase()
  if (/^zh-(tw|hk|mo|hant)/.test(t)) return 'tw'
  if (t.startsWith('zh')) return 'zh'
  const base = t.split('-')[0]
  const alias: Record<string, string> = { iw: 'he', nb: 'no', nn: 'no', tl: 'fil', in: 'id' }
  const code = alias[base] ?? base
  return BY_CODE.has(code) ? code : null
}
