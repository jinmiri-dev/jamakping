import { expect, test } from 'vitest'
import { LANGS } from '../engine/lang'
import { STUDY_MODES } from '../engine/types'
import { errorKind, SEARCH_TAGS, TEXT } from './index'

/** 값의 모양(키 이름과 종류)을 문자열로 */
function shape(v: unknown): unknown {
  if (typeof v === 'function') return 'fn'
  if (Array.isArray(v)) return v.map(shape)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, shape(x)]))
  return typeof v
}

test('여섯 가지 화면 말에 같은 문구가 모두 있다', () => {
  for (const l of LANGS) expect(shape(TEXT[l]), l).toEqual(shape(TEXT.ko))
})

test('빈 문구가 없다', () => {
  const empty = (v: unknown, path: string): string[] =>
    typeof v === 'string' ? (v.trim() ? [] : [path]) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => empty(x, `${path}.${k}`)) : []
  for (const l of LANGS) expect(empty(TEXT[l], l)).toEqual([])
})

test('공부법·검색 태그 이름과 오류 문구', () => {
  for (const l of LANGS) {
    for (const m of STUDY_MODES) expect(TEXT[l].modes[m].name).toBeTruthy()
    for (const tag of SEARCH_TAGS) expect(TEXT[l].tags[tag]).toBeTruthy()
    expect(TEXT[l].errors[errorKind('NO_TRACK')]).toBeTruthy()
    expect(TEXT[l].errors[errorKind('UPSTREAM_FAILED')]).toBeTruthy()
  }
})
