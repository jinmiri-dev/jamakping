import { describe, expect, it } from 'vitest'
import { followDelta } from './follow'

describe('지금 줄 따라가기', () => {
  it('보이는 영역 가운데로 옮길 만큼 움직인다', () => {
    // 보이는 영역 200~600(가운데 400), 줄 700~740(가운데 720) → 320 내려간다
    expect(followDelta({ rowTop: 700, rowHeight: 40, viewTop: 200, viewBottom: 600 })).toBe(320)
  })

  it('줄이 위로 지나가 있으면 거꾸로 올라간다', () => {
    expect(followDelta({ rowTop: 100, rowHeight: 40, viewTop: 200, viewBottom: 600 })).toBe(-280)
  })

  it('이미 가운데면 움직이지 않는다', () => {
    expect(followDelta({ rowTop: 380, rowHeight: 40, viewTop: 200, viewBottom: 600 })).toBe(0)
  })

  it('줄이 보이는 영역보다 길면 줄의 첫머리를 영역 위에 맞춘다', () => {
    expect(followDelta({ rowTop: 500, rowHeight: 300, viewTop: 200, viewBottom: 400 })).toBe(300)
  })
})
