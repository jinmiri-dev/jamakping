import { expect, test } from 'vitest'
import { buildCsp, injectAnalytics, injectCsp } from './csp.ts'

const csp = buildCsp()
const directive = (name: string) => csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(name + ' '))

test('스크립트는 우리 사이트 것만 실행한다(인라인·eval 금지)', () => {
  expect(directive('script-src')).toBe("script-src 'self'")
})

test('플러그인·base 바꿔치기·폼 전송을 막는다', () => {
  expect(directive('object-src')).toBe("object-src 'none'")
  expect(directive('base-uri')).toBe("base-uri 'self'")
  expect(directive('form-action')).toBe("form-action 'none'")
})

test('글꼴은 Google Fonts만, 영상 틀은 유튜브 개인정보 보호 모드만 허용한다', () => {
  expect(directive('font-src')).toContain('https://fonts.gstatic.com')
  expect(directive('frame-src')).toBe('frame-src https://www.youtube-nocookie.com')
})

test('Worker 주소를 주면 connect-src에만 더한다', () => {
  const withWorker = buildCsp({ workerOrigin: 'https://language-grade1.example.workers.dev' })
  expect(withWorker).toContain("connect-src 'self' https://language-grade1.example.workers.dev")
  expect(withWorker).not.toContain("script-src 'self' https://language-grade1")
})

test('빌드 결과 html의 head 맨 앞에 meta로 넣는다', () => {
  const html = injectCsp('<html><head><meta charset="UTF-8" /></head></html>')
  expect(html).toMatch(/<head>\s*<meta http-equiv="Content-Security-Policy" content="default-src 'self';/)
})

test('중계 함수 목소리(mp3)를 재생할 수 있게 media-src 에도 Worker 주소', () => {
  const csp = buildCsp({ workerOrigin: 'https://language-grade1.x.workers.dev' })
  expect(csp).toContain("media-src 'self' blob: https://language-grade1.x.workers.dev")
})

test('방문자 집계를 켜면 그 스크립트 하나와 보내는 곳만 더 허용한다', () => {
  const on = buildCsp({ analytics: true })
  expect(on).toContain("script-src 'self' https://static.cloudflareinsights.com/beacon.min.js;")
  expect(on).toContain("connect-src 'self' https://cloudflareinsights.com")
  expect(buildCsp()).not.toContain('cloudflareinsights')
})

test('집계 스크립트는 토큰이 있을 때만 body 끝에 넣는다', () => {
  const html = '<html><head></head><body><div id="root"></div></body></html>'
  expect(injectAnalytics(html)).toBe(html)
  expect(injectAnalytics(html, '  ')).toBe(html)
  const out = injectAnalytics(html, 'abc123def456abc123def456abc123de')
  expect(out).toContain(`data-cf-beacon='{"token": "abc123def456abc123def456abc123de"}'></script>`)
  expect(out.indexOf('beacon.min.js')).toBeLessThan(out.indexOf('</body>'))
})

test('모양이 이상한 토큰은 html 에 끼워 넣지 않는다', () => {
  const html = '<html><head></head><body></body></html>'
  expect(injectAnalytics(html, `x"}'></script><script>alert(1)</script>`)).toBe(html)
})
