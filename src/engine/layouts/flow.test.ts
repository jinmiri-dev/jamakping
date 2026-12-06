import { describe, expect, test } from 'vitest'
import type { Segment } from '../types'
import { chipOf, flowSteps, guideFlow } from './guide'
import { getLayout } from './index'

const seg = (text: string, reading = text): Segment => ({ text, reading, isWord: true, confident: true })
const pc = getLayout('ja-pc-romaji')
const flick = getLayout('ja-flick')
const keyAt = (g: ReturnType<typeof guideFlow>) => g?.steps[g.nextIndex]?.keyId

describe('guideFlow: 변환하는 말도 다음 키가 끊기지 않는다', () => {
  const koori = seg('凍り', 'こおり')
  const tsuita = seg('ついた')
  const rest = '凍りついた'

  test('PC 일본어: 가나뿐인 낱말도 Enter 로 확정까지 알려 준다', () => {
    expect(flowSteps(pc, tsuita)?.steps.map((s) => s.keyId)).toEqual(['t', 's', 'u', 'i', 't', 'a', 'enter'])
    expect(flowSteps(pc, koori)?.steps.map((s) => s.keyId)).toEqual(['k', 'o', 'o', 'r', 'i', 'space', 'enter'])
  })
  test('ko 를 친 뒤 다음 키는 o', () => {
    const g = guideFlow(pc, [koori, tsuita], 'こ', { raw: 'こ', rest })
    expect(g).toMatchObject({ nextIndex: 2, matches: true })
    expect(keyAt(g)).toBe('o')
  })
  test('읽기를 다 쳤으면 Space(변환)', () => expect(keyAt(guideFlow(pc, [koori, tsuita], 'こおり', { raw: 'こおり', rest }))).toBe('space'))
  test('확정하지 않고 뒤 낱말까지 이어 치면 그 낱말의 키로 넘어간다', () => {
    const g = guideFlow(pc, [koori, tsuita], 'こおりつ', { raw: 'こおりつ', rest })
    expect(g?.seg.text).toBe('ついた')
    expect(keyAt(g)).toBe('i')
    const half = guideFlow(pc, [koori, tsuita], 'こおりt', { raw: 'こおりt', rest })
    expect(half?.seg.text).toBe('ついた')
    expect(keyAt(half)).toBe('s')
  })
  test('한자 낱말을 확정하지 않고 가나 낱말까지 다 쳤으면 Enter 가 아니라 Space(변환) 먼저', () => {
    const g = guideFlow(pc, [koori, tsuita], 'こおりついた', { raw: 'こおりついた', rest })
    expect(g?.seg.text).toBe('ついた')
    expect(keyAt(g)).toBe('space')
    expect(g?.steps.slice(-2).map((s) => s.keyId)).toEqual(['space', 'enter'])
  })
  test('변환한 뒤: 원문과 같으면 Enter, 다르면 Space 로 다음 후보', () => {
    expect(keyAt(guideFlow(pc, [koori, tsuita], '凍り', { raw: '凍り', rest }))).toBe('enter')
    expect(keyAt(guideFlow(pc, [koori, tsuita], rest, { raw: rest, rest }))).toBe('enter')
    expect(keyAt(guideFlow(pc, [koori, tsuita], '氷', { raw: '氷', rest }))).toBe('space')
  })
  test('가나뿐인 낱말을 변환해 버렸어도 Space·Enter 를 알려 준다', () => {
    const g = guideFlow(pc, [tsuita], '着いた', { raw: '着いた', rest: 'ついた' })
    expect(g?.steps.slice(-2).map((s) => s.keyId)).toEqual(['space', 'enter'])
    expect(keyAt(g)).toBe('space')
  })
  test('휴대폰 플릭: 키를 다 치면 후보에서 고를 글을 알려 준다', () => {
    const g = guideFlow(flick, [seg('食べ', 'たべ')], 'たべ', { raw: 'たべ' })
    expect(g?.pick).toBe('食べ')
    expect(g?.nextIndex).toBe(g?.steps.length)
  })
  test('PC 주음: 성조 키까지 누르면 Enter 로 확정', () => {
    const ni: Segment = { text: '你', reading: 'nǐ', zhuyin: 'ㄋㄧˇ', isWord: true, confident: true }
    const g = guideFlow(getLayout('tw-zhuyin-pc'), [ni], 'ㄋㄧˇ', { raw: 'ㄋㄧˇ', pressed: ['s', 'u', '3'] })
    expect(keyAt(g)).toBe('enter')
  })
  test('PC 병음: 누른 키 자리로 따라가고 마지막은 Space', () => {
    const py = getLayout('zh-pinyin')
    const hao: Segment = { text: '你好', reading: 'nǐ hǎo', isWord: true, confident: true }
    expect(keyAt(guideFlow(py, [hao], 'nih', { raw: 'nih', pressed: ['n', 'i', 'h'] }))).toBe('a')
    expect(keyAt(guideFlow(py, [hao], 'nihao', { raw: 'nihao', pressed: ['n', 'i', 'h', 'a', 'o'] }))).toBe('space')
  })
  test('영어처럼 바로 치는 말은 확정 단계가 없다', () => {
    const en = getLayout('en-qwerty')
    expect(flowSteps(en, seg('Hi'))?.steps.map((s) => s.keyId)).toEqual(['shift', 'h', 'i'])
    expect(guideFlow(en, [seg('Hi')], 'H')).toMatchObject({ nextIndex: 2 })
  })
  test('읽기를 모르는 조각은 안내하지 않는다', () => expect(guideFlow(pc, [{ ...koori, confident: false }], '')).toBeNull())
})

describe('chipOf: 키 조각에 적을 글', () => {
  test('PC: Space·Enter·Shift 는 이름으로, 글자 키는 자판 글자로', () => {
    expect(chipOf(pc, { keyId: 'space', text: '변환' })).toEqual({ label: 'Space' })
    expect(chipOf(pc, { keyId: 'enter', text: '확정' })).toEqual({ label: 'Enter' })
    expect(chipOf(pc, { keyId: 'shift', text: '' })).toEqual({ label: 'Shift' })
    expect(chipOf(pc, { keyId: 'k', text: 'k' }).label.toUpperCase()).toBe('K')
  })
  test('한글 자판은 자모와 영문 자리를 함께', () => expect(chipOf(getLayout('ko-dubeolsik'), { keyId: 'r', text: 'ㄱ' })).toEqual({ label: 'ㄱ', sub: 'R' }))
  test('플릭은 밀 방향과 나오는 글자', () => {
    const c = chipOf(flick, { keyId: 'ka', gesture: 'right', text: 'け' })
    expect(c.label.endsWith('→')).toBe(true)
    expect(c.sub).toBe('け')
  })
})
