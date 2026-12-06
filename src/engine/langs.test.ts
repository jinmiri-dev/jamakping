import { expect, test } from 'vitest'
import { autonym, detectNative, htmlLangOf, isForeign, isLang, langLabel, layoutLangOf, meaningLang, uiLangOf } from './lang'
import { ALL_LANGS, fromBrowserTag, isAnyLang, isLatin, langInfo, scriptPattern } from './langs'

test('목록: 이름표가 겹치지 않고, 글자·자막 이름표가 있다', () => {
  expect(new Set(ALL_LANGS.map((l) => l.code)).size).toBe(ALL_LANGS.length)
  expect(ALL_LANGS.length).toBeGreaterThanOrEqual(40)
  for (const l of ALL_LANGS) {
    expect(l.scripts.length).toBeGreaterThan(0)
    expect(l.tracks.length).toBeGreaterThan(0)
    // 자바스크립트가 아는 글자 이름이어야 한다
    expect(() => scriptPattern(l.code)).not.toThrow()
  }
})
test('목록에 있는 말인지', () => {
  expect(isAnyLang('es')).toBe(true)
  expect(isAnyLang('xx')).toBe(false)
  expect(isAnyLang(null)).toBe(false)
  expect(langInfo('nope').code).toBe('en')
})
test('글자', () => {
  expect(scriptPattern('th').test('สวัสดี')).toBe(true)
  expect(scriptPattern('th').test('hello')).toBe(false)
  expect(scriptPattern('ru').test('привет')).toBe(true)
  expect(isLatin('vi')).toBe(true)
  expect(isLatin('ar')).toBe(false)
})
test('브라우저 말 → 목록의 이름표', () => {
  expect(fromBrowserTag('ko-KR')).toBe('ko')
  expect(fromBrowserTag('zh-TW')).toBe('tw')
  expect(fromBrowserTag('zh-CN')).toBe('zh')
  expect(fromBrowserTag('pt-BR')).toBe('pt')
  expect(fromBrowserTag('nb-NO')).toBe('no')
  expect(fromBrowserTag('xx-YY')).toBeNull()
  expect(detectNative(['xx', 'fr-FR', 'en'])).toBe('fr')
})
test('여섯 말과 그 밖의 말', () => {
  expect(isLang('ko')).toBe(true)
  expect(isLang('es')).toBe(false)
  expect(isForeign('ko')).toBe(false)
  expect(uiLangOf('ja')).toBe('ja')
  expect(uiLangOf('es')).toBe('en')
  expect(layoutLangOf('ja')).toBe('ja')
  expect(layoutLangOf('es')).toBe('en')
  expect(layoutLangOf('th')).toBeNull()
  expect(htmlLangOf('tw')).toBe('zh-Hant')
})
test('말 이름은 보는 사람의 말로', () => {
  expect(langLabel('es', 'ko')).toBe('스페인어')
  expect(langLabel('ko', 'en')).toBe('Korean')
  expect(autonym('ja')).toBe('日本語')
})
test('뜻을 보여 줄 말: 내 말, 같은 말을 배우면 다른 말로', () => {
  expect(meaningLang('ko', 'es')).toBe('ko')
  expect(meaningLang('es', 'ko')).toBe('es')
  expect(meaningLang('ko', 'ko')).toBe('en')
  expect(meaningLang('en', 'en')).toBe('ko')
})
