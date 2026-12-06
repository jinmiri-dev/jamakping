import { isAnyLang, type AnyLang } from '../engine/lang'

/** 화면 셋: 언어 고르기(홈) → 영상 고르기 → 따라 치기 */
export type Route =
  | { name: 'home' }
  | { name: 'videos'; lang: AnyLang }
  | { name: 'study'; materialId: string }
  | { name: 'not-found' }

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, '')
  const [pathPart, query = ''] = raw.split('?')
  const path = pathPart.replace(/\/+$/, '') || '/'
  if (path === '/') return { name: 'home' }

  const videos = path.match(/^\/videos\/(\w+)$/)
  if (videos) return isAnyLang(videos[1]) ? { name: 'videos', lang: videos[1] } : { name: 'not-found' }

  const study = path.match(/^\/study\/([\w-]+)$/)
  if (study) return { name: 'study', materialId: study[1] }

  // 예전 주소로 들어와도 길을 잃지 않게: 재료 고르기 → 영상 고르기, 한국어 배우기 → 한국어 영상
  if (path === '/materials') {
    const lang = new URLSearchParams(query).get('lang')
    return isAnyLang(lang) ? { name: 'videos', lang } : { name: 'home' }
  }
  if (path === '/learn' || path.startsWith('/learn/')) return { name: 'videos', lang: 'ko' }
  if (/^\/(settings|guide|friend)$/.test(path)) return { name: 'home' }
  return { name: 'not-found' }
}

/** 라우트 → `#/...` 주소 */
export function href(r: Route): string {
  switch (r.name) {
    case 'home':
      return '#/'
    case 'videos':
      return `#/videos/${r.lang}`
    case 'study':
      return `#/study/${r.materialId}`
    default:
      return '#/not-found'
  }
}
