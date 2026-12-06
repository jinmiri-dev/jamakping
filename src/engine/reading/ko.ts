/** 한국어: 어절마다 나누고 로마자 발음을 붙인다(외국인 학습자가 읽는 법을 보게). */
import { romanize } from '../ko/hangul'
import type { Segment } from '../types'

export function buildKoSegments(text: string): Segment[] {
  return [...new Intl.Segmenter('ko', { granularity: 'word' }).segment(text)].map(({ segment, isWordLike }) => {
    const hangul = /[가-힣]/.test(segment)
    return {
      text: segment,
      reading: segment,
      ...(isWordLike && hangul ? { romaji: romanize(segment) } : {}),
      isWord: !!isWordLike,
      confident: true,
    }
  })
}
