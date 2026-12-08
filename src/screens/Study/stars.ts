/** 별표한 줄: 영상을 한 번 보며 마음에 든 줄에 별표를 해 두고, 그 줄만 다시 친다 */

/** 별표를 붙이거나 뗀다 */
export const toggleStar = (starred: string[], id: string): string[] => (starred.includes(id) ? starred.filter((x) => x !== id) : [...starred, id])

/** 별표한 줄이 재료의 몇 번째 줄인지(영상에 나오는 순서) */
export const starredIndexes = (lines: { id: string }[], starred: string[]): number[] => lines.flatMap((l, i) => (starred.includes(l.id) ? [i] : []))

/**
 * 다음(1)·이전(-1) 줄. only 가 있으면 그 줄들 사이에서만 옮긴다.
 * 다음이 없으면 total(끝), 이전이 없으면 그 자리.
 */
export function stepIn(only: number[] | null, idx: number, dir: 1 | -1, total: number): number {
  if (!only) return dir > 0 ? idx + 1 : Math.max(0, idx - 1)
  if (dir > 0) return only.find((i) => i > idx) ?? total
  return only.findLast((i) => i < idx) ?? idx
}

/** 진행 표시: 지금 줄 앞에 몇 줄이 있고(at) 모두 몇 줄인지(of) */
export const placeIn = (only: number[] | null, idx: number, total: number): { at: number; of: number } =>
  only ? { at: only.filter((i) => i < idx).length, of: only.length } : { at: Math.min(idx, total), of: total }
