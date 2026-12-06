import { expect, test } from 'vitest'
import { judge } from '../engine/judge/judge'
import { tagQuery } from './tagQueries'

test('서버가 검색어를 아는 다섯 말은 태그만 보낸다', () => {
  expect(tagQuery('ja', 'song')).toBeNull()
  expect(tagQuery('en', 'news')).toBeNull()
})
test('그 밖의 말은 그 말의 검색어, 없으면 영어 이름을 붙여', () => {
  expect(tagQuery('ko', 'song')).toBe('한국 노래 가사')
  expect(tagQuery('es', 'kids')).toBe('canciones infantiles')
  expect(tagQuery('sv', 'song')).toBe('Swedish songs with lyrics')
})

// 라틴 글자 말의 악센트: 쉽게 채점은 보지 않고, 그대로 채점은 본다
test('쉽게 채점은 라틴 글자의 악센트를 보지 않는다', () => {
  expect(judge('¿Cómo estás?', 'como estas', { strict: false }).done).toBe(true)
  expect(judge('Tiếng Việt', 'tieng viet', { strict: false }).done).toBe(true)
  expect(judge('Łódź', 'lodz', { strict: false }).done).toBe(true)
})
test('그대로 채점은 악센트까지 본다', () => expect(judge('Cómo', 'Como', { strict: true }).done).toBe(false))
test('한글·가나는 그대로 둔다', () => {
  expect(judge('가', '가', { strict: false }).done).toBe(true)
  expect(judge('が', 'か', { strict: false }).done).toBe(false)
})
