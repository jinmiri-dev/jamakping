/** 지금 칠 키 안내 (기획안 11.3): 키 순서, 조합 중 글자로 본 다음 키 위치, 한 줄 안내 문구. */
import { KANA_KEYS } from '../ja/kana12'
import { kanaUnits, romajiKeys } from '../ja/romaji'
import type { Segment } from '../types'
import { jamoSeq } from '../ko/keys'
import { keySteps } from './index'
import type { Gesture, KeyStep, Layout } from './types'

const ROW_NAME: Record<string, string> = Object.fromEntries(KANA_KEYS.map(([id, chars]) => [id, id === 'punct' ? '기호' : `${chars[0]}행`]))
const GESTURE: Record<Gesture, string> = { tap: '탭', left: '←', up: '↑', right: '→', down: '↓' }
const SMALL = 'ぁぃぅぇぉっゃゅょゎ'
const isRomaji = (l: Layout) => l.id === 'ja-pc-romaji' || l.id === 'ja-mobile-romaji'

function toHiragana(s: string): string {
  return s.replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
}

/** 글자 n개를 친 뒤의 단계 위치. 다음 글자가 Shift 와 함께면 Shift 단계부터. */
function stepAfterRomaji(steps: KeyStep[], n: number): number {
  let typed = 0
  for (let i = 0; i < steps.length; i++) {
    if (typed === n) return i
    if (steps[i].text.length === 1) typed++
  }
  return steps.length
}

/** 키 n개(Shift 는 세지 않는다)를 친 뒤의 단계 위치 */
function stepAfterKeys(steps: KeyStep[], n: number): number {
  let typed = 0
  for (let i = 0; i < steps.length; i++) {
    if (typed === n) return i
    if (steps[i].keyId !== 'shift') typed++
  }
  return steps.length
}

/** 일본어 밖: 단계의 글자를 이은 것과 지금까지 친(조합 중) 글자를 비교한다 */
function guideOther(layout: Layout, seg: Segment, composing: string): { steps: KeyStep[]; nextIndex: number; matches: boolean } {
  const { steps } = keySteps(layout, seg)
  // 한국어: 조합 중인 글자를 자모로 풀어 견준다(가방을 치는 중의 '갑'은 ㄱㅏㅂ 까지 친 것)
  if (layout.lang === 'ko') {
    const typed = jamoSeq(composing)
    const target = steps.filter((s) => s.keyId !== 'shift').map((s) => s.text)
    let n = 0
    while (n < typed.length && typed[n] === target[n]) n++
    return { steps, nextIndex: stepAfterKeys(steps, n), matches: n === typed.length }
  }
  const pinyin = /pinyin/.test(layout.id)
  const comp = (pinyin ? composing.replace(/[\s']/g, '') : composing).toLowerCase()
  const target = steps.filter((s) => s.text.length === 1).map((s) => s.text).join('').toLowerCase()
  let at = 0
  while (at < comp.length && comp[at] === target[at]) at++
  return { steps, nextIndex: stepAfterRomaji(steps, at), matches: at === comp.length }
}

const KEY_NAME: Record<string, string> = {
  space: 'Space', shift: 'Shift', semicolon: ';', comma: ',', period: '.', slash: '/', minus: '-', quote: "'",
  bracketleft: '[', bracketright: ']', equal: '=', backquote: '`', sym: '123',
}
const keyName = (id: string) => KEY_NAME[id] ?? (/^k\d$/.test(id) ? id.slice(1) : id.length === 1 ? id.toUpperCase() : id)

/** 키 단계 → `Shift+H E L L O` */
function keysText(steps: KeyStep[]): string {
  const out: string[] = []
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].keyId === 'shift' && steps[i + 1]) out.push(`Shift+${keyName(steps[++i].keyId)}`)
    else out.push(keyName(steps[i].keyId))
  }
  return out.join(' ')
}

function otherText(layout: Layout, seg: Segment): string {
  const steps = keySteps(layout, seg).steps
  const han = /\p{Script=Han}/u.test(seg.text)
  if (layout.lang === 'ko') {
    const parts: string[] = []
    for (let i = 0; i < steps.length; i++) {
      const shift = steps[i].keyId === 'shift'
      const s = shift ? steps[++i] : steps[i]
      parts.push(`${shift ? 'Shift+' : ''}${s.text === ' ' ? 'Space' : s.text}`)
    }
    return `${seg.text} → ${parts.join(' ')}`
  }
  if (layout.lang === 'mn') {
    const head = `${seg.text}${seg.romaji ? ` (${seg.romaji})` : ''}`
    if (layout.device === 'mobile') return `${head} → ${[...seg.text].join(' ')}`
    const parts: string[] = []
    for (let i = 0; i < steps.length; i++) {
      const shift = steps[i].keyId === 'shift'
      const s = shift ? steps[++i] : steps[i]
      parts.push(`${s.text}(${shift ? 'Shift+' : ''}${keyName(s.keyId)})`)
    }
    return `${head} → ${parts.join(' ')}`
  }
  if (!han) return `${seg.text} → ${keysText(steps)}`
  if (layout.id.startsWith('tw-zhuyin')) {
    const keys = layout.device === 'pc' ? keysText(steps) : steps.map((s) => (s.keyId === 'space' ? '공백' : s.keyId)).join(' ')
    return `${seg.text} → ${seg.zhuyin} → ${keys} → ${layout.device === 'pc' ? 'Enter로 확정' : `후보에서 ${seg.text} 선택`}`
  }
  const keys = keysText(steps.filter((s) => s.text !== '후보'))
  return `${seg.text} → ${seg.reading} → ${keys} → ${layout.device === 'pc' && layout.id !== 'zh-pinyin-9key' ? 'Space로 후보 선택' : `후보에서 ${seg.text} 선택`}`
}

/** 가나 k글자를 다 친 뒤의 단계 위치. 꾸밈 키(゛゜小)가 뒤따르면 그것까지 쳐야 한 글자다. */
function stepAfterKana(steps: KeyStep[], k: number): number {
  let done = 0
  for (let i = 0; i < steps.length; i++) {
    if (done === k) return i
    if (steps[i].keyId === 'mod' || steps[i + 1]?.keyId !== 'mod') done++
  }
  return steps.length
}

export function guideFor(layout: Layout, seg: Segment, composing: string): { steps: KeyStep[]; nextIndex: number; matches: boolean } {
  try {
    // 입력기가 조합 중에 보여 주는 전각 로마자(Ｎ)·전각 기호도 반각과 같게 본다
    return guideForUnsafe(layout, seg, composing.normalize('NFKC'))
  } catch {
    return { steps: keySteps(layout, seg).steps, nextIndex: 0, matches: true }
  }
}

function guideForUnsafe(layout: Layout, seg: Segment, composing: string): { steps: KeyStep[]; nextIndex: number; matches: boolean } {
  if (layout.lang !== 'ja') return guideOther(layout, seg, composing)
  const { steps } = keySteps(layout, seg)
  const reading = toHiragana(seg.reading ?? seg.text)
  const comp = toHiragana(composing)
  if (!comp) return { steps, nextIndex: 0, matches: true }

  if (/[a-z]/i.test(comp)) {
    const kana = [...comp].filter((c) => /[ぁ-ゖー]/.test(c)).join('')
    const typed = romajiKeys(kana).join('') + comp.slice(kana.length).toLowerCase()
    const target = romajiKeys(reading).join('')
    let at = 0
    while (at < typed.length && typed[at] === target[at]) at++
    return { steps, nextIndex: stepAfterRomaji(steps, at), matches: at === typed.length }
  }

  let k = 0
  while (k < comp.length && comp[k] === reading[k]) k++
  if (k === comp.length) {
    const nextIndex = isRomaji(layout) ? stepAfterRomaji(steps, romajiKeys(reading.slice(0, k)).length) : stepAfterKana(steps, k)
    return { steps, nextIndex, matches: true }
  }
  // 마지막 글자가 꾸밈 키를 기다리는 중: へ → べ, つ → っ
  const want = reading[k]
  const pending = k === comp.length - 1 && (want.normalize('NFD')[0] === comp[k] || (SMALL.includes(want) && 'あいうえおつやゆよわ'[SMALL.indexOf(want)] === comp[k]))
  if (pending && !isRomaji(layout)) {
    const at = stepAfterKana(steps, k)
    const modAt = steps.findIndex((s, i) => i > at && s.keyId === 'mod')
    return { steps, nextIndex: modAt >= 0 ? modAt : at, matches: true }
  }
  return { steps, nextIndex: isRomaji(layout) ? stepAfterRomaji(steps, romajiKeys(reading.slice(0, k)).length) : stepAfterKana(steps, k), matches: false }
}

function modMark(s: KeyStep): string {
  if (s.taps === 2) return '゜'
  return SMALL.includes(toHiragana(s.text)) ? '小' : '゛'
}

/** 한 줄 안내: `食べ → たべ → た(た행 탭) べ(は행 → + ゛) → 후보에서 食べ 선택` */
export function guideText(layout: Layout, seg: Segment): string {
  if (layout.lang !== 'ja') {
    try {
      return otherText(layout, seg)
    } catch {
      return seg.text
    }
  }
  const reading = seg.reading ?? seg.text
  const head = seg.text !== reading ? `${seg.text} → ${reading}` : reading
  let body: string
  try {
    body = bodyText(layout, seg, reading)
  } catch {
    return head // 안내할 수 없는 글자가 있으면 읽기까지만 보여 준다
  }
  const tail = seg.text === reading ? '' : layout.device === 'pc' ? ' → Space로 변환, Enter로 확정' : ` → 후보에서 ${seg.text} 선택`
  return `${head} → ${body}${tail}`
}

function bodyText(layout: Layout, seg: Segment, reading: string): string {
  let body: string
  if (isRomaji(layout)) body = romajiKeys(reading).map((c) => c.toUpperCase()).join(' ')
  else {
    const tapMode = layout.id === 'ja-tap'
    body = kanaUnits(reading)
      .map((u) => {
        const parts = keySteps(layout, { ...seg, text: u, reading: u }).steps.map((s) =>
          s.keyId === 'mod' ? modMark(s) : `${ROW_NAME[s.keyId]} ${tapMode ? `${s.taps}번` : GESTURE[s.gesture ?? 'tap']}`,
        )
        return `${u}(${parts.join(' + ')})`
      })
      .join(' ')
  }
  return body
}

/** 화면 읽기용: "다음: は 키를 오른쪽으로" */
export function stepSpeech(layout: Layout, step: KeyStep | undefined): string {
  if (!step) return ''
  const key = layout.rows.flat().find((k) => k.id === step.keyId)?.label ?? step.keyId
  const how: Record<Gesture, string> = { tap: '누르기', left: '왼쪽으로', up: '위로', right: '오른쪽으로', down: '아래로' }
  if (step.taps && step.taps > 1) return `다음: ${key} 키를 ${step.taps}번`
  return `다음: ${key} 키${step.gesture && step.gesture !== 'tap' ? `를 ${how[step.gesture]}` : ''}`
}

/**
 * 조각 안에서 앞 글자 몇 개를 이미 확정했을 때 남은 부분. 중국어·대만어는 한 글자에 한 음절이라
 * 남은 글자의 병음·주음만 남긴다(早上에서 早를 확정하면 shang 부터 안내). 일본어처럼 읽기가 글자와
 * 따로 노는 조각은 그대로 둔다.
 */
export function remainingSeg(seg: Segment, done: number): Segment {
  if (done <= 0 || !seg.reading || seg.text === seg.reading) return seg
  const chars = [...seg.text]
  const syl = seg.reading.split(' ')
  if (syl.length !== chars.length || done >= chars.length) return seg
  const zy = seg.zhuyin?.split(' ')
  return {
    ...seg,
    text: chars.slice(done).join(''),
    reading: syl.slice(done).join(' '),
    ...(zy && zy.length === chars.length ? { zhuyin: zy.slice(done).join(' ') } : {}),
  }
}

/** KeyboardEvent.code → 이 배열의 키 id (실제로 누른 자리) */
export function keyIdOfCode(code: string): string | null {
  const letter = code.match(/^Key([A-Z])$/)
  if (letter) return letter[1].toLowerCase()
  const digit = code.match(/^Digit(\d)$/)
  if (digit) return digit[1]
  const map: Record<string, string> = {
    Space: 'space', Minus: 'minus', Equal: 'equal', Comma: 'comma', Period: 'period', Slash: 'slash',
    Semicolon: 'semicolon', Quote: 'quote', BracketLeft: 'bracketleft', BracketRight: 'bracketright', Backquote: 'backquote',
  }
  return map[code] ?? null
}

/**
 * 실제로 누른 키(자리)로 다음 키 찾기: 입력기가 조합 글자를 어떻게 보여 주든(전각·숨김) 사람이 친 순서대로 따라간다.
 * Shift 단계는 건너뛰며 맞춘다. 틀린 키를 누르면 그 자리에 머문다.
 */
export function guideByKeys(steps: KeyStep[], pressed: string[]): { nextIndex: number; matches: boolean } {
  let i = 0
  for (const key of pressed) {
    while (i < steps.length && steps[i].keyId === 'shift') i++
    if (i < steps.length && steps[i].keyId === key) i++
    else return { nextIndex: i, matches: false }
  }
  return { nextIndex: i, matches: true }
}

// ── 끊기지 않는 안내 ─────────────────────────────
// 입력기로 치는 말(일본어·중국어·대만어)은 읽기를 다 친 뒤에도 변환(Space)·확정(Enter)이 남고,
// 사람은 낱말 하나에서 멈추지 않고 뒤 낱말까지 이어 친다. 그 흐름을 그대로 따라간다.

const TAIL = new Set(['변환', '후보', '확정'])
const HAN = /\p{Script=Han}/u
const CONVERTED = /[\p{Script=Han}ァ-ヶ]/u
const ARROW: Record<Gesture, string> = { tap: '', left: '←', up: '↑', right: '→', down: '↓' }

/**
 * 화면에 보일 키 순서: keySteps 에 더해, 입력기로 치는 조각이면 확정(Enter)까지.
 * 휴대폰은 키를 다 친 뒤 후보에서 고를 글(pick)을 알려 준다.
 */
export function flowSteps(layout: Layout, seg: Segment): { steps: KeyStep[]; pick?: string } | null {
  const k = keySteps(layout, seg)
  if (!k.confident || !k.steps.length) return null
  const steps = [...k.steps]
  const ime = layout.lang === 'ja' ? /[\u0080-\u{10ffff}]/u.test(seg.text) : (layout.lang === 'zh' || layout.lang === 'tw') && HAN.test(seg.text)
  if (!ime) return { steps }
  if (layout.device === 'pc') {
    if ((layout.id === 'ja-pc-romaji' || layout.id === 'tw-zhuyin-pc') && steps[steps.length - 1].keyId !== 'enter') steps.push({ keyId: 'enter', text: '확정' })
    return { steps }
  }
  return layout.lang !== 'ja' || k.convert ? { steps, pick: seg.text } : { steps }
}

export interface GuideFlow {
  /** 지금 안내하는 조각(확정하지 않고 이어 치는 중이면 뒤 조각) */
  seg: Segment
  steps: KeyStep[]
  nextIndex: number
  matches: boolean
  /** 키를 다 친 뒤 후보에서 고를 글(휴대폰) */
  pick?: string
}

/**
 * 지금 누를 키.
 * segs: 지금 조각부터 줄 끝까지. composing: 지금 조각에서 친 글(확정한 앞부분 + 조합 중).
 * raw: 입력기가 보여 주는 조합 글 그대로. rest: 줄에서 아직 확정하지 않은 원문. pressed: 조합 중에 누른 키 자리.
 */
export function guideFlow(layout: Layout, segs: Segment[], composing: string, o: { raw?: string; rest?: string; pressed?: string[] } = {}): GuideFlow | null {
  if (!segs.length) return null
  const first = flowSteps(layout, segs[0])
  if (!first) return null
  type Flow = NonNullable<ReturnType<typeof flowSteps>>
  const out = (seg: Segment, f: Flow, nextIndex: number, matches: boolean): GuideFlow => ({ seg, steps: f.steps, nextIndex, matches, ...(f.pick ? { pick: f.pick } : {}) })
  const comp = composing.normalize('NFKC')
  const raw = (o.raw ?? composing).normalize('NFKC')
  if (!comp && !raw) return out(segs[0], first, 0, true)

  if (layout.lang === 'ja') {
    // 변환한 뒤(조합 글이 한자·가타카나로 바뀜): 원문과 같으면 Enter 로 확정, 다르면 Space 로 다음 후보
    if (CONVERTED.test(raw)) {
      if (layout.device !== 'pc') return out(segs[0], first, first.steps.length, true)
      let steps = first.steps
      let spaceAt = steps.findIndex((s) => s.keyId === 'space' && s.text === '변환')
      if (spaceAt < 0) {
        const enterAt = steps.findIndex((s) => s.text === '확정')
        spaceAt = enterAt < 0 ? steps.length : enterAt
        steps = [...steps.slice(0, spaceAt), { keyId: 'space', text: '변환' }, { keyId: 'enter', text: '확정' }]
      }
      const tidy = (s: string) => s.normalize('NFKC').replace(/\s/g, '')
      const right = !!o.rest && tidy(o.rest).startsWith(tidy(raw))
      return { seg: segs[0], steps, nextIndex: right ? spaceAt + 1 : spaceAt, matches: true }
    }
    // 아직 가나: 확정하지 않고 뒤 낱말까지 이어 치면 그 낱말로 넘어가 계속 알려 준다
    let left = toHiragana(comp)
    /** 지나온 낱말 가운데 한자로 바꿔야 하는 것이 있다(그러면 가나뿐인 낱말 끝에서도 Enter 가 아니라 Space 먼저) */
    let owesConvert = false
    const converts = (steps: KeyStep[]) => steps.some((s) => s.text === '변환')
    for (let i = 0; i < segs.length; i++) {
      const f = i === 0 ? first : flowSteps(layout, segs[i])
      if (!f) break
      const reading = toHiragana((segs[i].reading ?? segs[i].text).normalize('NFKC'))
      const canGoOn = i + 1 < segs.length && !!flowSteps(layout, segs[i + 1])
      if (canGoOn && left.length > reading.length && left.startsWith(reading)) {
        left = left.slice(reading.length)
        owesConvert ||= converts(f.steps)
        continue
      }
      const g = guideFor(layout, segs[i], left)
      const enterAt = f.steps.findIndex((s) => s.text === '확정')
      if (owesConvert && enterAt >= 0 && !converts(f.steps)) {
        const steps = [...f.steps.slice(0, enterAt), { keyId: 'space', text: '변환' }, ...f.steps.slice(enterAt)]
        return { seg: segs[i], steps, nextIndex: g.nextIndex, matches: g.matches }
      }
      return out(segs[i], f, g.nextIndex, g.matches)
    }
    return out(segs[0], first, 0, true)
  }

  // PC 병음·주음은 키가 하나로 정해져 있어, 누른 키 자리로 따라가는 쪽이 입력기 표시보다 정확하다
  if (layout.device === 'pc' && (layout.lang === 'zh' || layout.lang === 'tw') && raw && o.pressed?.length) {
    const b = guideByKeys(first.steps, o.pressed)
    return out(segs[0], first, b.nextIndex, b.matches)
  }
  const g = guideFor(layout, segs[0], comp)
  return out(segs[0], first, g.nextIndex, g.matches)
}

/** 변환·확정처럼 글자를 치는 키가 아닌 단계인가 */
export const isTailStep = (s: KeyStep) => TAIL.has(s.text)

/** 키 조각에 적을 글: 자판에 적힌 글자. PC 에서 영문 자리와 다르면 영문 자리(sub), 휴대폰은 그 키로 나오는 글자(sub) */
export function chipOf(layout: Layout, step: KeyStep): { label: string; sub?: string } {
  const pc = layout.device === 'pc'
  if (step.keyId === 'shift') return { label: 'Shift' }
  if (pc && step.keyId === 'space') return { label: 'Space' }
  if (pc && step.keyId === 'enter') return { label: 'Enter' }
  const def = layout.rows.flat().find((k) => k.id === step.keyId)
  let label = def?.label ?? (step.text.trim() || keyName(step.keyId))
  if (step.gesture && step.gesture !== 'tap') label += ARROW[step.gesture]
  if (step.taps && step.taps > 1) label += `×${step.taps}`
  if (pc) {
    const latin = keyName(step.keyId)
    return def && latin.length === 1 && latin.toUpperCase() !== def.label.toUpperCase() ? { label, sub: latin } : { label }
  }
  const made = step.text.trim()
  return made && !TAIL.has(made) && made !== (def?.label ?? made) ? { label, sub: made } : { label }
}
