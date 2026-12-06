/**
 * 콘텐츠 보안 정책(CSP). GitHub Pages는 응답 헤더를 바꿀 수 없어서 빌드 때 <meta>로 넣는다.
 * 개발 서버(HMR 인라인 스크립트·웹소켓)에는 넣지 않는다.
 */
export interface CspOptions {
  workerOrigin?: string
  /** 방문자 집계(Cloudflare Web Analytics)를 켰을 때만 그 스크립트와 보내는 곳을 허용한다 */
  analytics?: boolean
}

/** 방문자 집계 스크립트와 집계를 보내는 곳(Cloudflare 문서의 CSP 안내 그대로) */
export const ANALYTICS_SCRIPT = 'https://static.cloudflareinsights.com/beacon.min.js'
const ANALYTICS_CONNECT = 'https://cloudflareinsights.com'

/** 토큰은 페이지에 그대로 드러나는 값이지만, html 에 끼워 넣으므로 글자·숫자·-·_ 만 받는다 */
export const analyticsToken = (raw?: string): string | undefined => {
  const token = raw?.trim()
  return token && /^[A-Za-z0-9_-]{8,128}$/.test(token) ? token : undefined
}

export function buildCsp(opts: CspOptions = {}): string {
  const connect = ["'self'", opts.workerOrigin, opts.analytics && ANALYTICS_CONNECT].filter(Boolean).join(' ')
  return [
    "default-src 'self'",
    opts.analytics ? `script-src 'self' ${ANALYTICS_SCRIPT}` : "script-src 'self'",
    // React의 style 속성과 Google Fonts CSS
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    "img-src 'self' data: blob: https://i.ytimg.com",
    // 중계 함수의 목소리(mp3)
    `media-src ${["'self'", 'blob:', opts.workerOrigin].filter(Boolean).join(' ')}`,
    `connect-src ${connect}`,
    'frame-src https://www.youtube-nocookie.com',
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    // 혹시 http 주소가 섞여도 https 로만 부른다
    'upgrade-insecure-requests',
  ].join('; ')
}

export function injectCsp(html: string, opts: CspOptions = {}): string {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${buildCsp(opts)}" />`
  return html.replace(/<head>/i, `<head>\n    ${meta}`)
}

/** 방문자 집계 스크립트를 </body> 앞에 넣는다. 토큰이 없거나 모양이 이상하면 아무것도 넣지 않는다 */
export function injectAnalytics(html: string, rawToken?: string): string {
  const token = analyticsToken(rawToken)
  if (!token) return html
  const tag = `<script type="module" src="${ANALYTICS_SCRIPT}" data-cf-beacon='{"token": "${token}"}'></script>`
  return html.replace(/<\/body>/i, `  ${tag}\n  </body>`)
}
