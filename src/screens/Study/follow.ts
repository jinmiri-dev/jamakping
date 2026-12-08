/** 지금 줄을 보이는 영역 가운데로 옮기려면 얼마나 굴려야 하는지(양수면 아래로). 영역보다 긴 줄은 첫머리를 위에 맞춘다 */
export function followDelta({ rowTop, rowHeight, viewTop, viewBottom }: { rowTop: number; rowHeight: number; viewTop: number; viewBottom: number }): number {
  if (rowHeight > viewBottom - viewTop) return Math.round(rowTop - viewTop)
  return Math.round(rowTop + rowHeight / 2 - (viewTop + viewBottom) / 2)
}

/** 화면에 붙어 있는(sticky) 요소가 가리는 만큼 뺀 창의 보이는 영역 */
export function visibleBand(top: Element | null, bottom: Element | null): { viewTop: number; viewBottom: number } {
  const stuck = (el: Element | null) => !!el && getComputedStyle(el).position === 'sticky'
  const viewTop = stuck(top) ? Math.max(0, top!.getBoundingClientRect().bottom) : 0
  const viewBottom = stuck(bottom) ? Math.min(window.innerHeight, bottom!.getBoundingClientRect().top) : window.innerHeight
  return { viewTop, viewBottom }
}
