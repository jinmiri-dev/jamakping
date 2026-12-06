import { expect, test } from 'vitest'
import { judgeKo } from './ko'

const strict = { strict: true }

test('치는 중인 글자는 틀림이 아니다(갑 → 가방)', () => {
  // 가방을 치는 동안 입력칸에 보이는 차례
  for (const typed of ['ㄱ', '가', '갑', '가바']) {
    const r = judgeKo('가방', typed, strict)
    expect(r.wrongAt, typed).toBeUndefined()
    expect(r.done, typed).toBe(false)
  }
  expect(judgeKo('가방', '갑', strict)).toMatchObject({ okUpTo: 0, pending: '갑', settled: '' })
  expect(judgeKo('가방', '가바', strict)).toMatchObject({ okUpTo: 1, pending: '바', settled: '가' })
  expect(judgeKo('가방', '가방', strict)).toMatchObject({ done: true, pending: '' })
})

test('다른 글자를 치면 틀림', () => {
  expect(judgeKo('가방', '나', strict).wrongAt).toBe(0)
  expect(judgeKo('가방', '가나', strict).wrongAt).toBe(1)
  // 영문으로 친 경우(한/영 전환을 잊음)
  expect(judgeKo('가방', 'r', strict).wrongAt).toBe(0)
})

test('쉽게 채점: 띄어쓰기를 건너뛰고 이어 쳐도 치는 중으로 본다', () => {
  expect(judgeKo('저는 학생', '저느', { strict: false }).wrongAt).toBeUndefined()
  expect(judgeKo('나 학생', '낳', { strict: false })).toMatchObject({ pending: '낳' })
  expect(judgeKo('저는 학생', '저는학생', { strict: false }).done).toBe(true)
})

test('한글이 아닌 부분은 보통 판정과 같다', () => {
  expect(judgeKo('OK 좋아', 'OK ', strict)).toMatchObject({ okUpTo: 3, pending: '' })
  expect(judgeKo('OK 좋아', 'OX', strict).wrongAt).toBe(1)
})
