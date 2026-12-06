/**
 * 낱말 뜻: 줄에서 누른 낱말의 뜻을 찾는다.
 * 1) 중계 서버의 낱말 짝(그 줄의 원문 낱말 ↔ 한국어 뜻, 서버가 아는 다섯 말을 한국어로 배울 때만)
 * 2) 브라우저에 들어 있는 번역기(크롬·엣지, 기기 안에서 무료)
 * 둘 다 안 되면 null. 그때는 사전 링크로 안내한다.
 */
import { htmlLangOf, isForeign, type AnyLang } from '../engine/lang'
import { stripParticle } from '../engine/ko/hangul'
import { getGloss, type WordPair } from './api'
import { translateOnDevice } from './translate'

/** 사전에서 찾을 꼴: 한국어는 조사를 뗀다(친구가 → 친구) */
export const lookupForm = (target: AnyLang, word: string) => (target === 'ko' ? stripParticle(word) : word)

const pairCache = new Map<string, Promise<WordPair[]>>()

/** 한 줄의 낱말 짝(한 번 받은 줄은 다시 묻지 않는다) */
function linePairs(target: AnyLang, src: string, meaning: string | undefined): Promise<WordPair[]> {
  if (!isForeign(target) || !meaning) return Promise.resolve([])
  const key = `${target}|${src}`
  let p = pairCache.get(key)
  if (!p) {
    p = getGloss(target, [{ src, ko: meaning }]).then((r) => r[0] ?? [])
    pairCache.set(key, p)
    // 못 받은 줄은 다음에 다시 물어본다
    void p.then((pairs) => !pairs.length && pairCache.delete(key))
  }
  return p
}

/** 먼저 답이 나온 쪽을 쓴다. 모두 못 찾으면 null */
const firstFound = (ps: Promise<string | null>[]) =>
  new Promise<string | null>((resolve) => {
    let left = ps.length
    const miss = () => --left === 0 && resolve(null)
    for (const p of ps) p.then((v) => (v ? resolve(v) : miss()), miss)
  })
const within = <T,>(p: Promise<T>, ms: number, otherwise: T) => Promise.race([p, new Promise<T>((r) => setTimeout(() => r(otherwise), ms))])

export function wordMeaning(o: { target: AnyLang; to: AnyLang; word: string; line: { src: string; ko?: string } }): Promise<string | null> {
  // 낱말 짝은 한국어 뜻으로만 만든다. 서버가 바쁘면 오래 걸리므로 기기 번역과 함께 묻고 기다리는 시간을 정해 둔다
  const fromPairs =
    o.to === 'ko'
      ? within(linePairs(o.target, o.line.src, o.line.ko), 6000, []).then((pairs) => {
          const hit = pairs.find(([s]) => s === o.word) ?? pairs.find(([s]) => s.includes(o.word) || o.word.includes(s))
          return hit ? hit[1] : null
        })
      : Promise.resolve(null)
  return firstFound([fromPairs, translateOnDevice(o.target, o.to, lookupForm(o.target, o.word))])
}

const NAVER: Record<string, string> = {
  en: 'https://en.dict.naver.com/#/search?query=',
  ja: 'https://ja.dict.naver.com/#/search?query=',
  zh: 'https://zh.dict.naver.com/#/search?query=',
  tw: 'https://zh.dict.naver.com/#/search?query=',
  mn: 'https://dict.naver.com/mnkodict/#/search?query=',
}
/** 한국어기초사전(국립국어원): 한국어 낱말 뜻을 배우는 사람의 말로 보여 준다 */
const KRDICT: Record<string, string> = {
  en: 'eng', ja: 'jpn', zh: 'chn', tw: 'chn', mn: 'mon', fr: 'fra', es: 'spa', ar: 'ara', vi: 'vie', th: 'tha', id: 'ind', ru: 'rus',
}
/** 구글 번역의 말 이름표 */
const GOOGLE: Record<string, string> = { zh: 'zh-CN', tw: 'zh-TW', he: 'iw', fil: 'tl', no: 'no' }
const google = (l: AnyLang) => GOOGLE[l] ?? htmlLangOf(l)

/** 사전 주소. target: 배우는 말, to: 뜻을 볼 말 */
export function dictionaryUrl(target: AnyLang, to: AnyLang, word: string): string | null {
  const q = encodeURIComponent(lookupForm(target, word))
  if (target === 'ko') {
    const code = KRDICT[to]
    if (code) return `https://krdict.korean.go.kr/${code}/dicMarinerSearch/search?nation=${code}&mainSearchWord=${q}`
  }
  // 네이버 사전은 한국어로 뜻을 볼 때만
  if (to === 'ko' && NAVER[target]) return NAVER[target] + q
  // 그 밖의 모든 짝: 구글 번역
  return `https://translate.google.com/?sl=${google(target)}&tl=${google(to)}&text=${q}&op=translate`
}
