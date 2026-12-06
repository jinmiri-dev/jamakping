import { useEffect, useState } from 'react'
import { useApp } from '../../app/AppState'
import { href } from '../../app/routes'
import Mascot from '../../components/Mascot'
import TopBar from '../../components/TopBar'
import { ALL_LANGS, autonym, htmlLangOf, langLabel, type Lang } from '../../engine/lang'
import type { Material, Progress } from '../../engine/types'
import { thumbOf } from '../../services/youtube'
import './Home.css'

/** 맛보기에 쓰는 한 줄: 한국어 화면은 영어를, 그 밖의 화면은 한국어를 따라 친다 */
const DEMO: Record<Lang, { lang: string; src: string; meaning: string }> = {
  ko: { lang: 'en', src: 'How was your day?', meaning: '오늘 하루 어땠어요?' },
  en: { lang: 'ko', src: '오늘 하루 어땠어요?', meaning: 'How was your day?' },
  ja: { lang: 'ko', src: '오늘 하루 어땠어요?', meaning: '今日はどんな一日でしたか？' },
  zh: { lang: 'ko', src: '오늘 하루 어땠어요?', meaning: '今天过得怎么样？' },
  tw: { lang: 'ko', src: '오늘 하루 어땠어요?', meaning: '今天過得怎麼樣？' },
  mn: { lang: 'ko', src: '오늘 하루 어땠어요?', meaning: 'Өнөөдөр ямар өдөр байв?' },
}

/** 맛보기: 영상 아래에서 자막 한 줄이 한 글자씩 쳐진다(꾸밈이라 화면 읽기에는 숨긴다) */
function Demo({ ui }: { ui: Lang }) {
  const { t } = useApp()
  const d = DEMO[ui]
  const chars = [...d.src]
  const [n, setN] = useState(Math.ceil(chars.length * 0.55))
  useEffect(() => {
    if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setN((v) => (v >= chars.length + 6 ? 0 : v + 1)), 220)
    return () => clearInterval(timer)
  }, [chars.length])
  const typed = Math.min(n, chars.length)
  const done = typed === chars.length
  return (
    <div className="demo" aria-hidden="true">
      <div className="demo-video">
        <span className="demo-play" />
        <span className="demo-caption" lang={d.lang}>
          {d.src}
        </span>
        <span className="demo-bar">
          <span style={{ width: `${Math.round((typed / chars.length) * 100)}%` }} />
        </span>
      </div>
      <div className="demo-type">
        <p className="demo-src" lang={d.lang}>
          <span className="demo-done">{chars.slice(0, typed).join('')}</span>
          <span className="demo-caret" />
          <span>{chars.slice(typed).join('')}</span>
        </p>
        <p className="demo-meaning">{d.meaning}</p>
        <span className="demo-mascot">
          {done && <b className="demo-ping display ping-pop">{t.ping}</b>}
          <Mascot mood={done ? 'ping' : 'idle'} className="mascot" />
        </span>
      </div>
    </div>
  )
}

/** 이어서 하기: 마지막으로 치던 영상 */
function Continue() {
  const { store, settings, t } = useApp()
  const [last, setLast] = useState<{ material: Material; progress: Progress } | null>(null)
  useEffect(() => {
    let alive = true
    void (async () => {
      for (const p of await store.listProgress()) {
        const m = await store.getMaterial(p.materialId)
        if (m?.youtubeId && p.lineIndex < m.lines.length) {
          if (alive) setLast({ material: m, progress: p })
          return
        }
      }
    })()
    return () => {
      alive = false
    }
  }, [store])
  if (!last) return null
  const { material: m, progress: p } = last
  return (
    <section className="continue" aria-label={t.continueTitle}>
      <a className="continue-card" href={href({ name: 'study', materialId: m.id })}>
        <img src={thumbOf(m.youtubeId!)} alt="" loading="lazy" />
        <span className="continue-text">
          <small>{t.continueTitle}</small>
          <b lang={htmlLangOf(m.lang)}>{m.title}</b>
          <span>
            {langLabel(m.lang, settings.native)} · {t.linesOf(p.lineIndex, m.lines.length)}
          </span>
        </span>
        <span className="continue-go" aria-hidden="true">
          ▶
        </span>
      </a>
    </section>
  )
}

/** 배울 말 고르기: 많이 배우는 말을 먼저 보여 주고, 나머지는 '더 보기'로 편다 */
function LangPicker() {
  const { settings, t } = useApp()
  const [all, setAll] = useState(false)
  const mine = settings.native
  const langs = ALL_LANGS.filter((l) => l.code !== mine && (all || l.popular))
  return (
    <>
      <h2 className="display">{t.chooseLang}</h2>
      <nav className="lang-cards" aria-label={t.chooseLang}>
        {langs.map((l) => (
          <a key={l.code} className="lang-card" href={href({ name: 'videos', lang: l.code })}>
            <span className="lang-name" lang={l.bcp}>
              {autonym(l.code)}
            </span>
            <span className="lang-where">{langLabel(l.code, mine)}</span>
          </a>
        ))}
        <button type="button" className="lang-card lang-more" aria-expanded={all} onClick={() => setAll((v) => !v)}>
          <span className="lang-name" aria-hidden={all || undefined}>
            {all ? '−' : `+${ALL_LANGS.filter((l) => l.code !== mine && !l.popular).length}`}
          </span>
          <span className="lang-where">{all ? t.fewerLangs : t.moreLangs}</span>
        </button>
      </nav>
    </>
  )
}

export default function Home() {
  const { ui, t } = useApp()
  return (
    <div className="page">
      <TopBar />
      <main className="wrap home">
        <section className="hero">
          <div className="hero-copy">
            <h1 className="display">
              {t.heroTitle[0]}
              <br />
              <em>{t.heroTitle[1]}</em>
            </h1>
            <p className="hero-lead">{t.heroLead}</p>
            <Continue />
            <LangPicker />
          </div>
          <Demo ui={ui} />
        </section>
        <ol className="steps">
          {t.steps.map(([title, body], i) => (
            <li key={title}>
              <span className="step-no">{i + 1}</span>
              <b className="display">{title}</b>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </main>
      <footer className="wrap home-footer">
        <span>{t.footer}</span>
        <span>개발자: 진미리</span>
      </footer>
    </div>
  )
}
