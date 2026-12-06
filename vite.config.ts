/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { analyticsToken, injectAnalytics, injectCsp } from './build/csp.ts'

/**
 * 사이트가 올라가는 곳. 저장소 이름이나 도메인을 바꾸면 여기 두 줄만 고친다
 * (주소 표시·검색용 meta·사이트맵이 모두 이 값을 쓴다).
 */
const ORIGIN = 'https://jinmiri-dev.github.io'
const BASE = '/chiikawa-language-typing/'
const SITE_URL = ORIGIN + BASE

/**
 * 배포용 빌드에만 CSP meta를 넣는다(개발 서버는 HMR 때문에 제외).
 * 방문자 집계(Cloudflare Web Analytics)는 CF_WEB_ANALYTICS_TOKEN 이 있을 때만 넣는다.
 */
function cspPlugin(): Plugin {
  const token = analyticsToken(process.env.CF_WEB_ANALYTICS_TOKEN)
  return {
    name: 'language-grade1-csp',
    apply: 'build',
    transformIndexHtml: (html) => injectAnalytics(injectCsp(html, { workerOrigin: process.env.VITE_WORKER_ORIGIN, analytics: !!token }), token),
  }
}

/** 검색에 뜨게: 대표 주소·공유 미리보기 주소를 실제 주소로 채우고, 빌드 때 사이트맵을 만든다 */
function seoPlugin(): Plugin {
  return {
    name: 'jamakping-seo',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', SITE_URL),
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}</loc></url>\n</urlset>\n`,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: BASE,
  plugins: [react(), cspPlugin(), seoPlugin()],
  test: {
    environment: 'jsdom',
    // 로컬 .env 의 중계 서버 주소가 시험에 새어 들지 않게(시험은 필요할 때 stubEnv 로 넣는다)
    env: { VITE_WORKER_ORIGIN: '' },
  },
})
