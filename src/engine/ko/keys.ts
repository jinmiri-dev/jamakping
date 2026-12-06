/**
 * 한글 두벌식: 글자를 누르는 순서(자모)로 풀고, 자모를 키 자리로 바꾼다.
 * 겹모음(ㅘ = ㅗ + ㅏ)과 겹받침(ㄳ = ㄱ + ㅅ)은 두 번에 나눠 치고, 쌍자음과 ㅒ·ㅖ 는 Shift 와 함께 친다.
 */

/** 영문 키 자리 → 두벌식 자모 */
export const DUBEOL: Record<string, string> = {
  q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ',
  a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
  z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ',
}
/** Shift 와 함께 치는 자모 → 그 키의 기본 자모 */
const SHIFTED: Record<string, string> = { ㅃ: 'ㅂ', ㅉ: 'ㅈ', ㄸ: 'ㄷ', ㄲ: 'ㄱ', ㅆ: 'ㅅ', ㅒ: 'ㅐ', ㅖ: 'ㅔ' }
const KEY_OF: Record<string, string> = Object.fromEntries(Object.entries(DUBEOL).map(([k, v]) => [v, k]))

const BASE = 0xac00
const INITIALS = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ']
const VOWELS: string[][] = [
  ['ㅏ'], ['ㅐ'], ['ㅑ'], ['ㅒ'], ['ㅓ'], ['ㅔ'], ['ㅕ'], ['ㅖ'], ['ㅗ'], ['ㅗ', 'ㅏ'], ['ㅗ', 'ㅐ'], ['ㅗ', 'ㅣ'], ['ㅛ'],
  ['ㅜ'], ['ㅜ', 'ㅓ'], ['ㅜ', 'ㅔ'], ['ㅜ', 'ㅣ'], ['ㅠ'], ['ㅡ'], ['ㅡ', 'ㅣ'], ['ㅣ'],
]
const FINALS: string[][] = [
  [], ['ㄱ'], ['ㄲ'], ['ㄱ', 'ㅅ'], ['ㄴ'], ['ㄴ', 'ㅈ'], ['ㄴ', 'ㅎ'], ['ㄷ'], ['ㄹ'], ['ㄹ', 'ㄱ'], ['ㄹ', 'ㅁ'], ['ㄹ', 'ㅂ'], ['ㄹ', 'ㅅ'],
  ['ㄹ', 'ㅌ'], ['ㄹ', 'ㅍ'], ['ㄹ', 'ㅎ'], ['ㅁ'], ['ㅂ'], ['ㅂ', 'ㅅ'], ['ㅅ'], ['ㅆ'], ['ㅇ'], ['ㅈ'], ['ㅊ'], ['ㅋ'], ['ㅌ'], ['ㅍ'], ['ㅎ'],
]
/** 낱자로 따로 적힌 겹자모(ㅘ, ㄳ) */
const COMPOUND: Record<string, string[]> = {
  ㅘ: ['ㅗ', 'ㅏ'], ㅙ: ['ㅗ', 'ㅐ'], ㅚ: ['ㅗ', 'ㅣ'], ㅝ: ['ㅜ', 'ㅓ'], ㅞ: ['ㅜ', 'ㅔ'], ㅟ: ['ㅜ', 'ㅣ'], ㅢ: ['ㅡ', 'ㅣ'],
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['ㄴ', 'ㅎ'], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'], ㄼ: ['ㄹ', 'ㅂ'], ㄽ: ['ㄹ', 'ㅅ'],
  ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['ㄹ', 'ㅎ'], ㅄ: ['ㅂ', 'ㅅ'],
}

const isSyllable = (c: string) => c >= '가' && c <= '힣'
export const isHangul = (c: string) => isSyllable(c) || (c >= 'ㄱ' && c <= 'ㅣ')

/** 글자 하나를 누르는 자모 순서로(한글이 아니면 그대로) */
export function jamoOf(ch: string): string[] {
  if (isSyllable(ch)) {
    const i = ch.charCodeAt(0) - BASE
    return [INITIALS[Math.floor(i / 588)], ...VOWELS[Math.floor((i % 588) / 28)], ...FINALS[i % 28]]
  }
  return COMPOUND[ch] ?? [ch]
}

/** 글 전체를 누르는 순서로 */
export const jamoSeq = (text: string): string[] => [...text].flatMap(jamoOf)

/** 자모 → 키 자리와 Shift 여부. 두벌식에 없는 글자면 null */
export function keyOfJamo(jamo: string): { keyId: string; shift: boolean } | null {
  const base = SHIFTED[jamo]
  const keyId = KEY_OF[base ?? jamo]
  return keyId ? { keyId, shift: !!base } : null
}
