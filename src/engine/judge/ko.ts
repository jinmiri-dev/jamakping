/**
 * 한글 판정: 마지막 글자가 아직 조합 중일 수 있다.
 * '가방'을 치는 동안 입력칸에는 ㄱ → 가 → 갑 → 가바 → 가방 이 차례로 보이는데, '갑'은 틀린 글자가 아니라 치는 중이다.
 * 그래서 마지막 글자가 앞으로 칠 글자들의 자모 앞부분이면 틀림으로 보지 않고 '조합 중'으로 둔다.
 * (아이폰처럼 조합 이벤트를 보내지 않는 키보드에서도 똑같이 판정된다.)
 */
import { isHangul, jamoSeq } from '../ko/keys'
import { judge } from './judge'

const IGNORABLE = /[\p{P}\p{S}\s]/u

export interface KoJudge {
  okUpTo: number
  wrongAt?: number
  done: boolean
  /** 조합 중인 마지막 글자(없으면 빈 글) */
  pending: string
  /** 조합 중인 글자를 뺀, 확정된 부분 */
  settled: string
}

export function judgeKo(expected: string, typed: string, opts: { strict: boolean; skip?: RegExp }): KoJudge {
  const r = judge(expected, typed, opts)
  if (r.wrongAt === undefined) return { ...r, pending: '', settled: typed }
  const chars = [...typed]
  const last = chars[chars.length - 1]
  if (!last || !isHangul(last)) return { ...r, pending: '', settled: typed }
  const head = chars.slice(0, -1).join('')
  const h = judge(expected, head, opts)
  if (h.wrongAt !== undefined || h.done) return { ...r, pending: '', settled: typed }
  // 다음에 칠 글자 둘(쉽게 채점이면 띄어쓰기·문장부호는 건너뛴다)
  let rest = [...expected.slice(h.okUpTo)]
  if (!opts.strict) rest = rest.filter((c) => !IGNORABLE.test(c))
  if (!rest.length || !isHangul(rest[0])) return { ...r, pending: '', settled: typed }
  const want = jamoSeq(rest[0] + (rest[1] && isHangul(rest[1]) ? rest[1] : ''))
  const got = jamoSeq(last)
  if (!got.every((j, i) => want[i] === j)) return { ...r, pending: '', settled: typed }
  return { okUpTo: h.okUpTo, done: false, pending: last, settled: head }
}
