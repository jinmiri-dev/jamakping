import { expect, test } from 'vitest'
import { getLayout, keySteps } from '../layouts'
import { guideText } from '../layouts/guide'
import { buildKoSegments } from '../reading/ko'
import { isHangul, jamoOf, jamoSeq, keyOfJamo } from './keys'

test('글자를 누르는 순서로 푼다', () => {
  expect(jamoOf('한')).toEqual(['ㅎ', 'ㅏ', 'ㄴ'])
  expect(jamoOf('과')).toEqual(['ㄱ', 'ㅗ', 'ㅏ'])
  expect(jamoOf('닭')).toEqual(['ㄷ', 'ㅏ', 'ㄹ', 'ㄱ'])
  expect(jamoOf('까')).toEqual(['ㄲ', 'ㅏ'])
  expect(jamoOf('a')).toEqual(['a'])
  expect(jamoSeq('의사')).toEqual(['ㅇ', 'ㅡ', 'ㅣ', 'ㅅ', 'ㅏ'])
})

test('자모 → 키 자리, 쌍자음은 Shift', () => {
  expect(keyOfJamo('ㅎ')).toEqual({ keyId: 'g', shift: false })
  expect(keyOfJamo('ㄲ')).toEqual({ keyId: 'r', shift: true })
  expect(keyOfJamo('ㅖ')).toEqual({ keyId: 'p', shift: true })
  expect(keyOfJamo('!')).toBeNull()
  expect(isHangul('한')).toBe(true)
  expect(isHangul('ㅏ')).toBe(true)
  expect(isHangul('k')).toBe(false)
})

test('두벌식 자판: 누를 키가 모두 자판 그림 안에 있다', () => {
  for (const id of ['ko-dubeolsik', 'ko-dubeolsik-mobile'] as const) {
    const layout = getLayout(id)
    const keyIds = new Set(layout.rows.flat().map((k) => k.id))
    for (const g of buildKoSegments('안녕하세요, 저는 학생이에요! 꽃이 예뻐요.')) {
      const r = keySteps(layout, g)
      expect(r.confident, g.text).toBe(true)
      for (const s of r.steps) expect(keyIds.has(s.keyId), `${id} ${g.text} ${s.keyId}`).toBe(true)
    }
  }
})

test('누를 키: 한글은 자모 순서로, 쌍자음은 Shift 와 함께', () => {
  const layout = getLayout('ko-dubeolsik')
  const [word] = buildKoSegments('꽃')
  expect(keySteps(layout, word).steps.map((s) => s.keyId)).toEqual(['shift', 'r', 'h', 'c'])
  expect(guideText(layout, word)).toContain('ㄲ')
})
