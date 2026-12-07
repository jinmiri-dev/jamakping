import { useEffect, useState, type FormEvent } from 'react'
import { useApp } from '../../app/AppState'
import { href } from '../../app/routes'
import TopBar from '../../components/TopBar'
import { tagQuery } from '../../content/tagQueries'
import { PICK_KINDS, picksFor } from '../../content/youtubePicks'
import { ALL_LANGS, autonym, htmlLangOf, isAnyLang, isForeign, langLabel, meaningLang, type AnyLang } from '../../engine/lang'
import type { Material } from '../../engine/types'
import { errorKind, SEARCH_TAGS, type SearchTag } from '../../i18n'
import { failureCode, searchVideos, workerOrigin, type VideoItem } from '../../services/api'
import { youtubeIdFrom } from '../../services/files'
import { openVideo, thumbOf } from '../../services/youtube'
import './Videos.css'

interface Card {
  videoId: string
  title: string
  channel: string
  durationSec: number
  thumbnail: string
}

const time = (sec: number) => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = String(sec % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/**
 * 그 말의 영상 찾기. 예전 중계 서버는 다섯 말만 알아서, 다른 말을 모른다고 하면 검색어만으로 한 번 더 찾는다.
 */
async function findVideos(lang: AnyLang, p: { q?: string; tag?: SearchTag }): Promise<VideoItem[]> {
  const q = p.q ?? (p.tag ? tagQuery(lang, p.tag) : null) ?? undefined
  const params: { q?: string; tag?: string } = {}
  if (q) params.q = q
  if (p.tag) params.tag = p.tag
  try {
    return (await searchVideos(lang, params)).items
  } catch (e) {
    if (failureCode(e) !== 'BAD_REQUEST' || isForeign(lang) || !q) throw e
    return (await searchVideos('en', { q })).items
  }
}

type View = 'picks' | 'recent' | 'results'

/** 영상 고르기: 추천 영상, 최근 본 영상, 검색(검색어·태그), 링크 붙여넣기 */
export default function Videos({ lang }: { lang: AnyLang }) {
  const { store, settings, t } = useApp()
  /** 뜻을 보여 줄 말 */
  const to = meaningLang(settings.native, lang)
  const picks = picksFor(lang).map((p) => ({ ...p, thumbnail: thumbOf(p.videoId) }))
  const [query, setQuery] = useState('')
  const [view, setView] = useState<View>(picks.length ? 'picks' : 'results')
  const [tag, setTag] = useState<SearchTag | null>(null)
  const [items, setItems] = useState<Card[]>([])
  const [recent, setRecent] = useState<Material[]>([])
  const [busy, setBusy] = useState('')
  const [opening, setOpening] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    void store.listMaterials(lang).then((list) => alive && setRecent(list.filter((m) => m.youtubeId)))
    return () => {
      alive = false
    }
  }, [store, lang])

  async function search(p: { q?: string; tag?: SearchTag }) {
    setError('')
    setView('results')
    setTag(p.tag ?? null)
    setItems([])
    setBusy(t.searching)
    try {
      setItems((await findVideos(lang, p)).filter((v) => v.embeddable))
    } catch (e) {
      setError(t.errors[errorKind(failureCode(e))])
    } finally {
      setBusy('')
    }
  }

  // 추천 영상을 미리 골라 두지 않은 말은 노래부터 찾아 보여 준다(서버가 한 시간 동안 기억해 한도를 거의 쓰지 않는다)
  useEffect(() => {
    if (!picks.length && workerOrigin()) void search({ tag: 'song' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang])

  async function open(videoId: string, meta?: { title: string; channel: string }) {
    if (opening) return
    setError('')
    setOpening(videoId)
    setBusy(t.opening)
    // 처음 여는 영상은 자막을 받고 뜻을 옮기느라 오래 걸린다(한 번 준비하면 다음부터 바로)
    const slow = setTimeout(() => setBusy(t.openingSlow), 4000)
    try {
      const m = await openVideo(store, lang, videoId, meta, to)
      window.location.assign(href({ name: 'study', materialId: m.id }))
    } catch (e) {
      setError(t.errors[errorKind(failureCode(e))])
    } finally {
      clearTimeout(slow)
      setOpening('')
      setBusy('')
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    const id = youtubeIdFrom(q)
    if (id) void open(id)
    else void search({ q })
  }

  const card = (v: Card) => (
    <li key={v.videoId}>
      <button type="button" className="video-card" onClick={() => void open(v.videoId, v)} disabled={!!opening} data-opening={opening === v.videoId || undefined}>
        <span className="video-thumb">
          <img src={v.thumbnail} alt="" loading="lazy" />
          <span className="video-play" aria-hidden="true" />
          {v.durationSec > 0 && <span className="video-time">{time(v.durationSec)}</span>}
        </span>
        <b className="video-title" lang={htmlLangOf(lang)}>
          {v.title}
        </b>
        {v.channel && <span className="video-channel">{v.channel}</span>}
      </button>
    </li>
  )

  const recentCards: Card[] = recent.map((m) => ({ videoId: m.youtubeId!, title: m.title, channel: '', durationSec: 0, thumbnail: thumbOf(m.youtubeId!) }))

  return (
    <div className="page">
      <TopBar back="#/" />
      <main className="wrap videos">
        <div className="videos-head">
          <h1>{t.videosTitle(langLabel(lang, settings.native))}</h1>
          {/* 배울 말 바꾸기: 목록의 모든 말 */}
          <label className="videos-lang">
            <span>{t.learnLang}</span>
            {/* 목록에 있는 말일 때만 옮겨 간다(화면에서 온 값을 주소에 그대로 쓰지 않는다) */}
            <select value={lang} onChange={(e) => isAnyLang(e.target.value) && window.location.assign(href({ name: 'videos', lang: e.target.value }))}>
              {ALL_LANGS.filter((l) => l.code !== settings.native || l.code === lang).map((l) => (
                <option key={l.code} value={l.code}>
                  {autonym(l.code)} · {langLabel(l.code, settings.native)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <form className="videos-search" role="search" onSubmit={submit}>
          <svg className="videos-search-icon" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input aria-label={t.searchPlaceholder} placeholder={t.searchPlaceholder} value={query} onChange={(e) => setQuery(e.target.value)} lang={htmlLangOf(lang)} disabled={!workerOrigin()} />
          <button type="submit" className="btn btn-primary" disabled={!workerOrigin()}>
            {t.search}
          </button>
        </form>

        <div className="videos-chips" role="group">
          {picks.length > 0 && (
            <button type="button" className="chip" aria-pressed={view === 'picks'} onClick={() => setView('picks')}>
              {t.tabPicks}
            </button>
          )}
          <button type="button" className="chip" aria-pressed={view === 'recent'} onClick={() => setView('recent')}>
            {t.tabRecent}
            {recent.length > 0 && <span className="chip-count">{recent.length}</span>}
          </button>
          <span className="chip-sep" aria-hidden="true" />
          {workerOrigin() &&
            SEARCH_TAGS.map((id) => (
              <button key={id} type="button" className="chip" aria-pressed={view === 'results' && tag === id} onClick={() => void search({ tag: id })}>
                {t.tags[id]}
              </button>
            ))}
        </div>

        {!workerOrigin() && <p className="notice">{t.errors.notConnected}</p>}
        {error && (
          <p className="notice videos-status" role="alert">
            {error}
          </p>
        )}
        {busy && (
          <p className="notice videos-status" role="status">
            {busy}
          </p>
        )}

        {view === 'picks' &&
          PICK_KINDS.filter((k) => picks.some((p) => p.kind === k)).map((k) => (
            <section key={k} className="video-group" aria-label={t.kinds[k]}>
              <h2>{t.kinds[k]}</h2>
              <ul className="video-grid">{picks.filter((p) => p.kind === k).map(card)}</ul>
            </section>
          ))}
        {view === 'recent' && (recentCards.length ? <ul className="video-grid">{recentCards.map(card)}</ul> : <p className="videos-empty">{t.recentEmpty}</p>)}
        {view === 'results' && (items.length ? <ul className="video-grid">{items.map(card)}</ul> : !busy && !error && <p className="videos-empty">{t.noResults}</p>)}
      </main>
    </div>
  )
}
