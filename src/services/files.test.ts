import { expect, test } from 'vitest'
import { youtubeIdFrom } from './files'

test('유튜브 링크에서 영상 id', () => {
  expect(youtubeIdFrom('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s')).toBe('dQw4w9WgXcQ')
  expect(youtubeIdFrom('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  expect(youtubeIdFrom('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  expect(youtubeIdFrom('https://example.com/watch?v=dQw4w9WgXcQ')).toBeUndefined()
  expect(youtubeIdFrom('')).toBeUndefined()
})
