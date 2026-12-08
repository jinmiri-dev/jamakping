import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type CompositionEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useApp } from '../../app/AppState'
import { href } from '../../app/routes'
import KeyboardMap from '../../components/KeyboardMap'
import Mascot from '../../components/Mascot'
import TopBar from '../../components/TopBar'
import YouTubePlayer, { type PlayerHandle } from '../../components/YouTubePlayer'
import { keyboardTrouble, layoutFromComposition, TROUBLE_TEXT } from '../../engine/detect'
import { explainMistake } from '../../engine/judge/explain'
import { composingAhead, judge, significantChars } from '../../engine/judge/judge'
import { judgeKo } from '../../engine/judge/ko'
import { isHangul } from '../../engine/ko/keys'
import { htmlLangOf, isLang, layoutLangOf, type AnyLang } from '../../engine/lang'
import { DEFAULT_LAYOUT, getLayout, keySteps, LAYOUT_LABEL, layoutsFor, mnPcChar } from '../../engine/layouts'
import { chipOf, guideFlow, isTailStep, keyIdOfCode, remainingSeg, stepSpeech } from '../../engine/layouts/guide'
import { perMinute, sessionStats } from '../../engine/stats/speed'
import { STUDY_MODES, type LayoutId, type Line, type LineResult, type Material, type Progress, type Segment } from '../../engine/types'
import { errorKind, type ErrorKind } from '../../i18n'
import { failureCode, workerOrigin } from '../../services/api'
import { dictionaryUrl, lookupForm, wordMeaning } from '../../services/meaning'
import { speak, stopSpeaking } from '../../services/speech'
import { fillLines } from '../../services/translate'
import { openVideo, parseVideoMaterialId } from '../../services/youtube'
import { syncStep } from '../../services/youtubeSync'
import { lineRecorder } from './lineRecorder'
import { followDelta, visibleBand } from './follow'
import { placeIn, starredIndexes, stepIn, toggleStar } from './stars'
import './Study.css'

type Phase = 'setup' | 'watch' | 'type' | 'done'

function useDevice(setting: 'auto' | 'pc' | 'mobile'): 'pc' | 'mobile' {
  const [coarse] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches)
  return setting === 'auto' ? (coarse ? 'mobile' : 'pc') : setting
}

/** 휴대폰 키보드가 올라와 보이는 화면이 크게 줄었는지 */
function useKeyboardUp(): boolean {
  const [shrunk, setShrunk] = useState(false)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    let tallest = vv.height
    const set = () => {
      tallest = Math.max(tallest, vv.height)
      setShrunk(vv.height < tallest - 150)
    }
    set()
    vv.addEventListener('resize', set)
    return () => vv.removeEventListener('resize', set)
  }, [])
  return shrunk
}

/** 키보드에 없어 칠 수 없는 글자 */
const SKIP_CHARS: Partial<Record<LayoutId, RegExp>> = { 'mn-cyrillic': /[!]/ }

/** 조각마다 원문에서 시작 위치 */
function segmentStarts(segs: Segment[]): number[] {
  let at = 0
  return segs.map((s) => {
    const start = at
    at += s.text.length
    return start
  })
}

/** 원문 위에 보이는 발음: 일본어 후리가나, 중국어 병음, 대만어 주음, 몽골어·한국어 로마자, 영어 없음 */
function rubyOf(lang: AnyLang, g: Segment): string | undefined {
  if (lang === 'tw') return g.zhuyin
  if (lang === 'mn' || lang === 'ko') return g.romaji
  if (lang === 'en') return undefined
  return g.reading && g.reading !== g.text ? g.reading : undefined
}

const clock = (ms: number) => {
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function Study({ materialId }: { materialId: string }) {
  const { store, t } = useApp()
  const [loaded, setLoaded] = useState<{ material: Material | null; initial: Progress | null } | undefined>(undefined)
  /** 주소만으로 여는 중(다른 기기에서 받은 주소) */
  const [fetching, setFetching] = useState(false)
  const [failed, setFailed] = useState<ErrorKind | ''>('')
  const [tryNo, setTryNo] = useState(0)
  /** 주소가 가리키는 영상(영상 재료가 아니면 null) */
  const video = useMemo(() => parseVideoMaterialId(materialId), [materialId])
  useEffect(() => {
    let alive = true
    void Promise.all([store.getMaterial(materialId), store.getProgress(materialId)]).then(async ([found, initial]) => {
      if (!alive) return
      let material = found
      // 이 브라우저에 없는 영상: 주소의 영상 번호로 자막과 뜻을 새로 받는다(친구에게 받은 주소, PC 에서 보던 영상을 휴대폰에서)
      if (!material && video && workerOrigin()) {
        setFetching(true)
        try {
          material = await openVideo(store, video.lang, video.videoId, undefined, video.to)
        } catch (e) {
          if (alive) setFailed(errorKind(failureCode(e)))
        }
        if (!alive) return
        setFetching(false)
      }
      setLoaded({ material, initial })
      // 뜻이 빠진 줄(서버 번역 하루 한도로 못 채운 줄)은 크롬·엣지의 기기 번역으로 채운다
      if (!material || material.lines.every((l) => l.ko)) return
      const lines = [...material.lines]
      const n = await fillLines(lines, (l) => !!l.ko, (l) => l.src, (i, ko) => (lines[i] = { ...lines[i], ko }), material.lang, material.meaningLang ?? 'ko')
      if (!n || !alive) return
      const next = { ...material, lines }
      setLoaded((x) => (x && x.material?.id === next.id ? { ...x, material: next } : x))
      await store.saveMaterial(next)
    })
    return () => {
      alive = false
    }
  }, [store, materialId, video, tryNo])

  if (loaded === undefined)
    return (
      <div className="page">
        <TopBar back="#/" />
        <main className="center">
          <Mascot mood="idle" className="mascot mascot-md" />
          <p className="busy" role="status">
            {fetching ? t.openingSlow : t.loading}
          </p>
        </main>
      </div>
    )
  const { material, initial } = loaded
  if (!material || !material.lines.length)
    return (
      <div className="page">
        <TopBar back={video ? href({ name: 'videos', lang: video.lang }) : '#/'} />
        <main className="center">
          <Mascot mood="oops" className="mascot mascot-md" />
          {/* 영상을 받다가 실패했으면 까닭과 다시 할 길을 보여 준다 */}
          {failed || material ? (
            <p className="center-msg" role="alert">
              {failed ? t.errors[failed] : t.errors.noTrack}
            </p>
          ) : (
            <h1 className="display">{t.notFound}</h1>
          )}
          <div className="center-actions">
            {failed && failed !== 'noTrack' && failed !== 'blocked' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setLoaded(undefined)
                  setFailed('')
                  setTryNo((n) => n + 1)
                }}
              >
                {t.retry}
              </button>
            )}
            {video ? (
              <a className="btn" href={href({ name: 'videos', lang: video.lang })}>
                {t.otherVideo}
              </a>
            ) : (
              <a className="btn" href="#/">
                {t.home}
              </a>
            )}
          </div>
        </main>
      </div>
    )
  return <StudyView material={material} initial={initial} />
}

function StudyView({ material, initial }: { material: Material; initial: Progress | null }) {
  const { store, settings, setSettings, ui, t } = useApp()
  const device = useDevice(settings.device)
  const keyboardUp = useKeyboardUp()
  const lang = material.lang
  const to = material.meaningLang ?? 'ko'
  const htmlLang = htmlLangOf(lang)
  const toHtmlLang = htmlLangOf(to)
  /** 읽기·실수 풀이까지 갖춘 여섯 말이면 그 말 */
  const rich = isLang(lang) ? lang : null
  /** 자판 그림을 보여 줄 말(라틴 글자 말은 영문 자판, 그 밖의 말은 없음) */
  const kbLang = layoutLangOf(lang)
  const mode = settings.mode
  const total = material.lines.length

  // 다 친 영상을 다시 열면 처음부터
  const finished = !!initial && initial.lineIndex >= total
  const [phase, setPhase] = useState<Phase>('setup')
  const [idx, setIdx] = useState(finished ? 0 : (initial?.lineIndex ?? 0))
  const [results, setResults] = useState<LineResult[]>(finished ? [] : (initial?.results ?? []))
  /** 별표한 줄(줄 id) */
  const [starred, setStarred] = useState<string[]>(initial?.starred ?? [])
  /** 별표한 줄만 치는 중: 그 줄들의 차례와, 끝나면 돌려놓을 전체 진행 */
  const [review, setReview] = useState<{ only: number[]; keep: { idx: number; results: LineResult[] } } | null>(null)
  const only = review?.only ?? null
  const [value, setValue] = useState('')
  /** 채점하는 글(한국어 밖에서는 입력기가 확정한 글자만) */
  const [committed, setCommitted] = useState('')
  const [composing, setComposing] = useState('')
  /** 입력기로 조합하는 동안 실제로 누른 키 자리 */
  const [pressed, setPressed] = useState<string[]>([])
  const [lineDone, setLineDone] = useState(false)
  /** 같은 줄을 다시 시작할 때(처음부터·공부법 바꾸기)도 줄 시작 동작을 다시 하게 */
  const [round, setRound] = useState(0)
  const [watchIdx, setWatchIdx] = useState(-1)
  /** 듣는 화면에 온 까닭: 끝까지 듣고 치기(whole) 또는 마음에 드는 줄 고르기(pick) */
  const [watchFor, setWatchFor] = useState<'whole' | 'pick'>('whole')
  /** 줄 목록이 지금 나오는 줄을 따라 움직이는지(사람이 직접 굴리면 멈춘다) */
  const [follow, setFollow] = useState(true)
  /** 듣는 화면에서 영상이 끝까지 나왔다 */
  const [watchEnded, setWatchEnded] = useState(false)
  /** 시작 화면에서 '마음에 드는 줄만 치기'를 골랐는지(별표한 줄이 있으면 처음부터 골라 둔다) */
  const [pickChosen, setPickChosen] = useState(() => !!initial?.starred?.length)
  const [kbNote, setKbNote] = useState('')
  const [word, setWord] = useState<{ at: number; text: string; reading?: string; meaning: string | null | undefined } | null>(null)
  const [inputFocused, setInputFocused] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  /** 틀었는데 영상이 아직 안 나온다(광고가 먼저 나올 때) */
  const [videoWait, setVideoWait] = useState(false)
  // 영상과 줄 시간 맞추기(가사 저장소의 가사는 뮤직비디오와 조금 어긋날 수 있다). 재료에 저장해 다음에도 쓴다
  const [offset, setOffset] = useState(material.timeOffset ?? 0)

  const composingRef = useRef(false)
  const doneRef = useRef(false)
  const idxRef = useRef(idx)
  idxRef.current = idx
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const watchForRef = useRef(watchFor)
  watchForRef.current = watchFor
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const rowRef = useRef<HTMLDivElement>(null)
  const watchRef = useRef<HTMLOListElement>(null)
  const keysRef = useRef<HTMLDivElement>(null)
  const player = useRef<PlayerHandle>(null)
  const lastVideoT = useRef(0)

  const line = material.lines[Math.min(idx, total - 1)]
  const saved = kbLang ? settings.layout[kbLang] : undefined
  const layoutId: LayoutId | null = !kbLang ? null : saved && getLayout(saved).lang === kbLang && getLayout(saved).device === device ? saved : DEFAULT_LAYOUT[kbLang][device]
  const layout = layoutId ? getLayout(layoutId) : null
  const strict = !settings.easyGrading
  const skip = layoutId ? SKIP_CHARS[layoutId] : undefined
  const recorder = useMemo(
    () => lineRecorder(line.src, strict, skip),
    // 같은 줄을 다시 시작해도 새 기록으로
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [line, strict, skip, round],
  )
  const kbUp = device === 'mobile' && inputFocused && keyboardUp

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  /** 줄 하나 듣기: 영상의 그 구간. 다 들으면 풀린다. */
  const listen = useCallback(
    async (l: Line = line) => {
      if (l.start !== undefined && player.current) {
        await player.current.playSegment(l.start + offset, (l.end ?? l.start + 5) + offset, settings.rate)
        return
      }
      await speak(l.src, { lang, voice: 'female', rate: settings.rate })
    },
    [line, lang, offset, settings.rate],
  )

  // 마지막으로 저장한 진행(별표만 바꿀 때 이어 하기 자리를 건드리지 않게)
  const lastSaved = useRef({ lineIndex: initial?.lineIndex ?? 0, results: initial?.results ?? [] })
  const starredRef = useRef(starred)
  starredRef.current = starred
  const persist = useCallback(
    (lineIndex: number, list: LineResult[], stars: string[] = starredRef.current) => {
      lastSaved.current = { lineIndex, results: list }
      void store.saveProgress({ materialId: material.id, lineIndex, results: list, ...(stars.length ? { starred: stars } : {}), updatedAt: Date.now() })
    },
    [store, material.id],
  )
  /** 별표를 붙이거나 뗀다 */
  const star = (id: string) => {
    // 화면이 다시 그려지기 전에 연달아 눌러도 앞의 별표를 잃지 않게 가장 최근 값에서 바꾼다
    const next = toggleStar(starredRef.current, id)
    starredRef.current = next
    setStarred(next)
    persist(lastSaved.current.lineIndex, lastSaved.current.results, next)
  }
  const starOrder = useMemo(() => starredIndexes(material.lines, starred), [material, starred])

  const goTo = useCallback(
    (n: number) => {
      if (n >= total) {
        player.current?.pause()
        setPhase('done')
        return
      }
      setIdx(Math.max(0, n))
    },
    [total],
  )

  // 줄을 시작할 때: 입력을 비우고, 듣고 치는 공부법이면 그 줄을 들려준다
  useEffect(() => {
    if (phase !== 'type') return
    setValue('')
    setCommitted('')
    setComposing('')
    setPressed([])
    setLineDone(false)
    setWord(null)
    doneRef.current = false
    stopSpeaking()
    if (mode !== 'whole' || review) void listen()
    inputRef.current?.focus({ preventScroll: true })
    if (device === 'mobile') rowRef.current?.scrollIntoView?.({ block: 'center' })
    // PC 라도 창이 좁거나 낮으면 지금 줄이 영상 뒤나 화면 아래로 갈 수 있다. 다 보일 때는 움직이지 않는다
    else rowRef.current?.scrollIntoView?.({ block: 'nearest' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, phase, round])

  // 긴 줄이 여러 줄로 넘어가면 입력칸도 같이 늘어난다
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value, idx, phase])

  // 영상 시각: 듣는 동안은 지금 나오는 줄을 따라가고, 치는 동안은 지금 줄 끝에서 멈춘다(진행 막대를 끌면 그 줄로)
  const onVideoTime = (time: number) => {
    const prevT = lastVideoT.current
    lastVideoT.current = time
    const at = time - offset
    if (phaseRef.current === 'watch') {
      const last = material.lines[total - 1]
      if (at >= (last.end ?? Infinity) - 0.2) {
        player.current?.pause()
        setWatchEnded(true)
        // 줄을 고르러 왔거나 별표한 줄이 있으면 전체를 칠지 그 줄만 칠지 고르게 둔다(단추는 화면에 늘 보인다)
        if (watchForRef.current === 'pick' || starredRef.current.length) return
        setRound((r) => r + 1)
        setPhase('type')
        return
      }
      setWatchEnded(false)
      setWatchIdx(material.lines.findLastIndex((l) => l.start !== undefined && l.start <= at))
      return
    }
    if (phaseRef.current !== 'type') return
    const step = syncStep(material.lines, idxRef.current, prevT - offset, at)
    if (step.pause) player.current?.pause()
    if (step.goTo !== undefined) setIdx(step.goTo)
  }
  // 줄 목록이 지금 나오는 줄을 따라간다: 지금 줄을 보이는 영역 가운데로.
  // 목록이 따로 굴러가는 상자면(넓은 화면) 목록만, 아니면(좁은 화면) 위에 붙은 영상과 아래에 붙은 단추를 뺀 창 가운데로
  useEffect(() => {
    if (phase !== 'watch' || watchIdx < 0 || !follow) return
    const list = watchRef.current
    const row = list?.children[watchIdx]
    if (!list || !row) return
    const r = row.getBoundingClientRect()
    if (list.scrollHeight > list.clientHeight + 1) {
      const box = list.getBoundingClientRect()
      list.scrollBy?.({ top: followDelta({ rowTop: r.top, rowHeight: r.height, viewTop: box.top, viewBottom: box.bottom }), behavior: 'smooth' })
      return
    }
    const band = visibleBand(document.querySelector('.yt-player'), list.parentElement?.querySelector('.watch-go') ?? null)
    window.scrollBy?.({ top: followDelta({ rowTop: r.top, rowHeight: r.height, ...band }), behavior: 'smooth' })
  }, [phase, watchIdx, follow])
  // 듣는 동안 사람이 직접 굴리면 따라가기를 멈춘다(우리가 굴리는 것은 wheel·touchmove 를 내지 않는다)
  useEffect(() => {
    if (phase !== 'watch' || !follow) return
    const stop = () => setFollow(false)
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchmove', stop, { passive: true })
    return () => {
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchmove', stop)
    }
  }, [phase, follow])

  // ── 판정 ──────────────────────────────────────
  const ko = lang === 'ko' ? judgeKo(line.src, committed, { strict, skip }) : null
  const res = ko ?? judge(line.src, committed, { strict, skip })
  const starts = segmentStarts(line.segments)
  const segIndex = res.done ? -1 : Math.max(0, starts.findLastIndex((s) => s <= res.okUpTo))
  const seg = segIndex >= 0 ? line.segments[segIndex] : null
  const inSeg = seg ? res.okUpTo - starts[segIndex] : 0
  /** 지금 조합 중인 글자(한국어는 입력칸의 마지막 글자, 그 밖은 입력기가 알려 준 글자) */
  const pendingText = ko ? ko.pending : composing
  const shownUpTo = res.wrongAt === undefined && !ko ? res.okUpTo + composingAhead(line.src, res.okUpTo, composing) : res.okUpTo
  const wrongText = (() => {
    if (res.wrongAt === undefined) return ''
    if (res.wrongAt >= line.src.length) return t.extraTyped
    // 한국어 화면에서 외국어를 칠 때는 왜 틀렸는지(입력기가 꺼짐, 작은 っ 등)까지 짚어 준다
    if (ui === 'ko' && rich && rich !== 'ko') {
      const strip = (s: string) => significantChars(s, strict, skip).join('')
      const why = explainMistake(rich, strip(line.src), strip(committed))
      return why ? `${why.replace(/[.!?]$/, '')}. ${t.fixAndRetry}` : t.fixAndRetry
    }
    const typed = [...committed].pop() ?? ''
    return lang === 'ko' && /[a-z]/i.test(typed) && isHangul(line.src[res.wrongAt] ?? '') ? t.switchToKorean : t.fixAndRetry
  })()

  // ── 누를 키 안내 ──────────────────────────────
  const plainSeg = !!seg && seg.text === (seg.reading ?? seg.text)
  const segComposing = seg && plainSeg ? seg.text.slice(0, inSeg) + pendingText : composing
  const guideSeg = seg && !plainSeg ? remainingSeg(seg, [...seg.text.slice(0, inSeg)].length) : seg
  // 확정하지 않고 뒤 낱말까지 이어 쳐도, 변환(Space)·확정(Enter)을 누를 때도 끊기지 않게 따라간다
  const guide =
    layout && layout.verified && guideSeg && !res.done
      ? guideFlow(layout, [guideSeg, ...line.segments.slice(segIndex + 1)], segComposing, { raw: composing, rest: line.src.slice(res.okUpTo), pressed })
      : null
  const nextStep = guide?.steps[guide.nextIndex]
  const guideAt = guide ? `${guide.seg.text}:${guide.nextIndex}` : ''
  // 키 조각이 길면 지금 누를 키가 가운데 오게
  useEffect(() => {
    const el = keysRef.current
    const cur = el?.querySelector<HTMLElement>('[data-state="now"]')
    if (el && cur) el.scrollLeft = Math.max(0, cur.offsetLeft - el.clientWidth / 2)
  }, [guideAt, idx])

  // ── 기록: 타수(1분에 누른 키)와 정확도 ─────────
  const keysOf = useMemo(
    () =>
      Object.fromEntries(
        material.lines.map((l) => [
          l.id,
          l.segments.reduce((n, g) => {
            const steps = layout ? keySteps(layout, g) : null
            return n + (steps?.confident && steps.steps.length ? steps.steps.length : [...g.text].length)
          }, 0),
        ]),
      ),
    [material, layout],
  )
  const stats = sessionStats(results, keysOf)
  const doneMs = results.reduce((a, r) => a + r.ms, 0)
  const liveMs = !lineDone && recorder.startedAt ? Math.max(0, now - recorder.startedAt) : 0
  const liveKeys = !lineDone && line.src.length ? keysOf[line.id] * (res.okUpTo / line.src.length) : 0
  const speedNow = liveMs > 1500 ? perMinute(results.filter((r) => r.lineId !== line.id).reduce((a, r) => a + keysOf[r.lineId], 0) + liveKeys, results.filter((r) => r.lineId !== line.id).reduce((a, r) => a + r.ms, 0) + liveMs) : stats.cpm

  function finishLine(at: number) {
    if (doneRef.current) return
    doneRef.current = true
    const r = recorder.result(line.id, at)
    const nextResults = [...results.filter((x) => x.lineId !== line.id), r]
    setResults(nextResults)
    setLineDone(true)
    // 별표한 줄만 칠 때는 전체 진행(이어 하기 자리)을 건드리지 않는다
    if (!review) persist(idx + 1, nextResults)
    // 공부법에 따라: 그 줄을 한 번 더 듣고 넘어가거나(echo), 바로 다음 줄로. 그 사이 Enter 를 누르면 바로 넘어간다
    const doneAt = idx
    void (async () => {
      if (mode === 'echo') await listen()
      else await wait(450)
      if (idxRef.current === doneAt && phaseRef.current === 'type' && doneRef.current) goTo(stepIn(only, doneAt, 1, total))
    })()
  }

  /** 입력칸의 글을 채점한다. stillComposing: 입력기가 아직 글자를 조합하는 중(한국어의 마지막 글자) */
  function commit(v: string, stillComposing: boolean) {
    if (doneRef.current) return
    const at = Date.now()
    setCommitted(v)
    if (lang === 'ko') {
      const r = judgeKo(line.src, v, { strict, skip })
      recorder.onCommit(r.settled, at)
      // 마지막 글자를 조합하는 중에 줄을 바꾸면 그 글자가 다음 줄로 딸려 갈 수 있어, 조합이 끝난 뒤에 넘어간다
      if (r.done && !stillComposing) finishLine(at)
      return
    }
    recorder.onCommit(v, at)
    if (judge(line.src, v, { strict, skip }).done) finishLine(at)
  }

  const onChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const v = e.target.value.replace(/[\r\n]+/g, '')
    setValue(v)
    const isComposing = composingRef.current || (e.nativeEvent as InputEvent).isComposing
    if (lang === 'ko') commit(v, isComposing)
    else if (!isComposing) commit(v, false)
  }
  const onCompositionStart = () => {
    composingRef.current = true
  }
  const onCompositionUpdate = (e: CompositionEvent<HTMLTextAreaElement>) => {
    setComposing(e.data)
    autoKeyboard(e.data)
  }
  const onCompositionEnd = (e: CompositionEvent<HTMLTextAreaElement>) => {
    composingRef.current = false
    setComposing('')
    setPressed([])
    commit(e.currentTarget.value.replace(/[\r\n]+/g, ''), false)
  }
  /** 입력기가 보내는 글자로 실제 자판을 알아보고 맞춘다(주음↔병음, 로마자↔플릭 등). 한국어 화면에서 외국어를 칠 때만 */
  function autoKeyboard(data: string) {
    if (!rich || rich === 'ko' || ui !== 'ko') return
    if (keyboardTrouble(rich, { key: '', composing: data }) === 'korean-ime') {
      setKbNote(TROUBLE_TEXT['korean-ime'](rich, device))
      return
    }
    const id = layoutFromComposition(rich, device, data)
    if (id && id !== layoutId && layoutsFor(rich, device).some((l) => l.id === id)) {
      setSettings({ layout: { ...settings.layout, [rich]: id } })
      setKbNote(`치는 모양을 보고 자판을 '${LAYOUT_LABEL[id].name}'(으)로 맞췄어요.`)
    } else if (kbNote && !/맞췄어요/.test(kbNote)) setKbNote('')
  }
  const onKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.key === 'Process') {
      if (e.code === 'Backspace') setPressed((p) => p.slice(0, -1))
      else {
        const id = keyIdOfCode(e.code)
        if (id) setPressed((p) => [...p, id])
      }
      return
    }
    // 줄바꿈은 넣지 않는다(다음 줄로 가기는 아래 단축키가 맡는다)
    if (e.key === 'Enter') e.preventDefault()
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return
    // 몽골어(PC): 몽골어 자판을 깔지 않았어도 자판 그림 자리대로 누르면 그 몽골 글자가 들어간다
    if (lang === 'mn' && device === 'pc') {
      const id = keyIdOfCode(e.code)
      const ch = id ? mnPcChar(id, e.shiftKey) : null
      if (ch) {
        e.preventDefault()
        const el = e.currentTarget
        const from = el.selectionStart ?? el.value.length
        const end = el.selectionEnd ?? from
        const v = el.value.slice(0, from) + ch + el.value.slice(end)
        el.value = v // 아주 빠르게 이어 눌러도 다음 키가 바뀐 값을 보게
        setValue(v)
        commit(v, false)
        requestAnimationFrame(() => el.setSelectionRange(from + ch.length, from + ch.length))
        if (kbNote) setKbNote('')
        return
      }
    }
    if (!rich || rich === 'ko' || ui !== 'ko') return
    const trouble = keyboardTrouble(rich, { key: e.key, code: e.code }, [...line.src.slice(res.okUpTo)][0])
    if (trouble) setKbNote(TROUBLE_TEXT[trouble](rich, device))
    else if (kbNote && !/맞췄어요/.test(kbNote)) setKbNote('')
  }

  // 단축키: Enter 다음 줄(다 친 뒤), Esc 다시 듣기, Ctrl+←/→ 이전·다음 줄
  useEffect(() => {
    if (phase !== 'type') return
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return
      if (e.key === 'Enter' && lineDone) {
        e.preventDefault()
        goTo(stepIn(only, idx, 1, total))
      } else if (e.key === 'Escape') {
        e.preventDefault()
        if (word) setWord(null)
        else void listen()
      } else if (e.ctrlKey && e.key === 'ArrowLeft') goTo(stepIn(only, idx, -1, total))
      else if (e.ctrlKey && e.key === 'ArrowRight') goTo(stepIn(only, idx, 1, total))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, lineDone, idx, goTo, listen, word, only, total])

  /** 낱말을 누르면 뜻을 찾아 보여 준다 */
  function openWord(g: Segment, at: number) {
    // 같은 낱말을 다시 누르면 닫는다
    if (word?.at === at) return setWord(null)
    const reading = rubyOf(lang, g)
    setWord({ at, text: g.text, ...(reading ? { reading } : {}), meaning: undefined })
    void wordMeaning({ target: lang, to, word: g.text, line }).then((meaning) => setWord((w) => (w && w.at === at && w.text === g.text ? { ...w, meaning } : w)))
  }

  /** 별표한 줄만 친다. 전체 진행은 따로 두었다가 끝나면 돌려놓는다 */
  function startReview() {
    if (!starOrder.length) return
    player.current?.pause()
    stopSpeaking()
    setReview({ only: starOrder, keep: review?.keep ?? { idx, results } })
    setResults([])
    setIdx(starOrder[0])
    setRound((r) => r + 1)
    setWatchIdx(-1)
    setPhase('type')
  }
  function start(from: number) {
    setReview(null)
    if (from === 0) {
      setResults([])
      persist(0, [])
    }
    setIdx(from)
    setRound((r) => r + 1)
    setWatchIdx(-1)
    if (mode === 'whole') {
      setWatchFor('whole')
      setFollow(true)
      setPhase('watch')
      player.current?.playFrom((material.lines[0].start ?? 0) + offset)
    } else setPhase('type')
  }
  /** 치기 전에 영상을 보며 마음에 드는 줄만 고른다. 이어 하기 자리는 건드리지 않는다 */
  function startPick() {
    setWatchFor('pick')
    setFollow(true)
    setWatchIdx(-1)
    setPhase('watch')
    player.current?.playFrom((material.lines[0].start ?? 0) + offset)
  }
  function openSetup() {
    player.current?.pause()
    stopSpeaking()
    if (review) {
      setIdx(review.keep.idx)
      setResults(review.keep.results)
      setReview(null)
    }
    setPhase('setup')
  }
  function nudge(by: number) {
    const next = Math.round((offset + by) * 10) / 10
    setOffset(next)
    void store.saveMaterial({ ...material, timeOffset: next })
  }

  // ── 그리기 ────────────────────────────────────
  const toggles = (
    <div className="opts" role="group" aria-label={t.options}>
      {(
        [
          ['meaning', t.optMeaning, material.lines.some((l) => l.ko)],
          ['reading', t.optReading, !!rich && rich !== 'en'],
          ['keys', t.optKeys, !!layout],
        ] as const
      )
        .filter(([, , usable]) => usable)
        .map(([key, label]) => (
          <button key={key} type="button" className="chip" aria-pressed={settings.show[key]} onClick={() => setSettings({ show: { ...settings.show, [key]: !settings.show[key] } })}>
            {label}
          </button>
        ))}
      <button type="button" className="chip" aria-pressed={settings.easyGrading} onClick={() => setSettings({ easyGrading: !settings.easyGrading })}>
        {t.optEasy}
      </button>
      <button type="button" className="chip" aria-pressed={settings.rate === 0.75} onClick={() => setSettings({ rate: settings.rate === 1 ? 0.75 : 1 })}>
        {t.optSlow}
      </button>
    </div>
  )

  const keyboardPick = kbLang && layoutId && layoutsFor(kbLang, device).length > 1 && settings.show.keys && (
    <label className="kbd-pick">
      <span>{t.keyboard}</span>
      <select value={layoutId} onChange={(e) => setSettings({ layout: { ...settings.layout, [kbLang]: e.target.value as LayoutId } })}>
        {layoutsFor(kbLang, device).map((l) => (
          <option key={l.id} value={l.id}>
            {LAYOUT_LABEL[l.id].name}
          </option>
        ))}
      </select>
    </label>
  )

  const setup = (
    <section className="setup" aria-label={t.modeQuestion}>
      <h1 lang={htmlLang}>{material.title}</h1>
      <h2>{t.modeQuestion}</h2>
      <div className="modes" role="radiogroup" aria-label={t.modeQuestion}>
        {STUDY_MODES.map((m, i) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={!pickChosen && mode === m}
            className="mode"
            onClick={() => {
              setPickChosen(false)
              setSettings({ mode: m })
            }}
          >
            <span className="mode-no" aria-hidden="true">
              {i + 1}
            </span>
            <b>{t.modes[m].name}</b>
            <span className="mode-desc">{t.modes[m].desc}</span>
          </button>
        ))}
        {material.youtubeId && (
          <button type="button" role="radio" aria-checked={pickChosen} className="mode mode-pick" onClick={() => setPickChosen(true)}>
            <span className="mode-no" aria-hidden="true">
              ☆
            </span>
            <b>{t.pickTitle}</b>
            <span className="mode-desc">{t.pickDesc}</span>
          </button>
        )}
      </div>
      <h2>{t.options}</h2>
      {toggles}
      {keyboardPick}
      <div className="setup-go">
        {pickChosen && starOrder.length > 0 ? (
          <>
            <button type="button" className="btn btn-primary star-go" onClick={startReview}>
              {t.starOnly(starOrder.length)}
            </button>
            <button type="button" className="btn" onClick={startPick}>
              ☆ {t.pickAgain}
            </button>
          </>
        ) : pickChosen ? (
          <button type="button" className="btn btn-primary" onClick={startPick}>
            ☆ {t.pickStart}
          </button>
        ) : idx > 0 && idx < total ? (
          <>
            <button type="button" className="btn btn-primary" onClick={() => start(idx)}>
              ▶ {t.resumeFrom(idx + 1)}
            </button>
            <button type="button" className="btn" onClick={() => start(0)}>
              {t.restart}
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => start(0)}>
            ▶ {t.start}
          </button>
        )}
        {!material.youtubeId && starOrder.length > 0 && (
          <button type="button" className="btn star-go" onClick={startReview}>
            {t.starOnly(starOrder.length)}
          </button>
        )}
      </div>
    </section>
  )

  const waitNote = videoWait && (
    <p className="notice video-wait" role="status">
      {t.adWait}
    </p>
  )

  const picking = watchFor === 'pick'
  const nowLine = watchIdx >= 0 ? material.lines[watchIdx] : undefined
  const nowStarred = !!nowLine && starred.includes(nowLine.id)
  const watch = (
    <section className="watch" aria-label={picking ? t.pickTitle : t.modes.whole.name}>
      <button type="button" className="watch-back" onClick={openSetup}>
        ← {t.backToSetup}
      </button>
      <p className="watch-lead">{picking ? t.pickLead : `${t.watchLead} ${t.starHint}`}</p>
      {waitNote}
      <div className="watch-go">
        {picking && watchEnded && (
          // 좁은 화면에서는 이 줄이 화면 아래에 붙어 있으므로 끝났다는 안내도 여기에 둔다
          <p className="pick-end" role="status">
            {starOrder.length ? t.pickEnded(starOrder.length) : t.pickEndedNone}
          </p>
        )}
        {!follow && watchIdx >= 0 && (
          <button type="button" className="btn follow-now" onClick={() => setFollow(true)}>
            ↓ {t.followNow}
          </button>
        )}
        {picking ? (
          <button type="button" className={`btn star-now${watchEnded && starOrder.length ? '' : ' btn-primary'}`} aria-pressed={nowStarred} disabled={!nowLine} onClick={() => nowLine && star(nowLine.id)}>
            {nowStarred ? '★' : '☆'} {t.starNow}
          </button>
        ) : (
          <>
            <button type="button" className="btn" onClick={() => player.current?.playFrom((material.lines[0].start ?? 0) + offset)}>
              ▶ {t.watchPlay}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                player.current?.pause()
                setRound((r) => r + 1)
                setPhase('type')
              }}
            >
              {t.watchDone}
            </button>
          </>
        )}
        {starOrder.length > 0 && (
          <button type="button" className={`btn star-go${picking && watchEnded ? ' btn-primary' : ''}`} onClick={startReview}>
            {t.starOnly(starOrder.length)}
          </button>
        )}
      </div>
      <ol className="watch-list" ref={watchRef}>
        {material.lines.map((l, i) => (
          <li key={l.id} data-now={i === watchIdx || undefined}>
            <button
              type="button"
              onClick={() => {
                if (l.start === undefined) return
                setFollow(true)
                player.current?.playFrom(l.start + offset)
              }}
            >
              <span lang={htmlLang}>{l.src}</span>
              {settings.show.meaning && l.ko && <small lang={toHtmlLang}>{l.ko}</small>}
            </button>
            <button type="button" className="watch-star" aria-pressed={starred.includes(l.id)} aria-label={t.starLine} title={t.starLine} onClick={() => star(l.id)}>
              {starred.includes(l.id) ? '★' : '☆'}
            </button>
          </li>
        ))}
      </ol>
    </section>
  )

  function renderSeg(g: Segment, si: number) {
    const chars = [...g.text].map((ch, ci) => {
      const at = starts[si] + ci
      const state = res.done || at < res.okUpTo ? 'done' : at === res.wrongAt ? 'wrong' : at < shownUpTo ? 'done' : at === shownUpTo ? 'now' : 'rest'
      return (
        <span key={ci} className={`ch ch-${state}`}>
          {ch}
        </span>
      )
    })
    const ruby = settings.show.reading ? rubyOf(lang, g) : undefined
    const body = ruby ? (
      <ruby>
        {chars}
        <rt>{ruby}</rt>
      </ruby>
    ) : (
      chars
    )
    return g.isWord ? (
      // 눌러도 입력칸에서 손이 떠나지 않게(휴대폰 키보드가 내려가지 않게) 포커스는 옮기지 않는다
      <button key={si} type="button" className="word" aria-pressed={word?.at === si} onMouseDown={(e) => e.preventDefault()} onClick={() => openWord(g, si)}>
        {body}
      </button>
    ) : (
      <span key={si}>{body}</span>
    )
  }

  const dict = word ? dictionaryUrl(lang, to, word.text) : null
  const wordCard = word && (
    <div className="word-card" role="status">
      <div className="word-head">
        <b lang={htmlLang}>{lookupForm(lang, word.text)}</b>
        {word.reading && <span lang={htmlLang}>{word.reading}</span>}
        <button type="button" className="word-x" aria-label={t.close} onMouseDown={(e) => e.preventDefault()} onClick={() => setWord(null)}>
          ×
        </button>
      </div>
      <p className="word-meaning" lang={toHtmlLang}>
        {word.meaning === undefined ? t.lookingUp : (word.meaning ?? t.noMeaning)}
      </p>
      <div className="word-actions">
        <button type="button" className="btn btn-small" onMouseDown={(e) => e.preventDefault()} onClick={() => void speak(lookupForm(lang, word.text), { lang, voice: 'female', rate: 1 })}>
          ♪ {t.hear}
        </button>
        {dict && (
          <a className="btn btn-small" href={dict} target="_blank" rel="noopener noreferrer">
            {t.dictionary} ↗
          </a>
        )}
      </div>
    </div>
  )

  const guideOn = settings.show.keys && !!layout && !!guide && !lineDone
  const guideRuby = guide ? rubyOf(lang, guide.seg) : undefined
  const keyChips = guideOn && guide && layout && (
    <div className="keys" ref={keysRef} data-off={!guide.matches || undefined}>
      <span className="keys-tag">{t.nextKey}</span>
      <span className="keys-word" lang={htmlLang}>
        {guide.seg.text.trim() || '␣'}
        {guideRuby && <small>{guideRuby}</small>}
      </span>
      <span className="keys-list" aria-hidden="true">
        {guide.steps.map((s, i) => {
          const c = chipOf(layout, s)
          const note = isTailStep(s) ? (s.text === '확정' ? t.thenConfirm : t.thenConvert) : c.sub
          return (
            <span key={i} className="key-chip" data-state={i < guide.nextIndex ? 'done' : i === guide.nextIndex ? 'now' : 'rest'} data-tail={isTailStep(s) || undefined}>
              {c.label}
              {note && <small>{note}</small>}
            </span>
          )
        })}
        {guide.pick && (
          <span className="key-chip" data-tail data-state={guide.nextIndex >= guide.steps.length ? 'now' : 'rest'}>
            {t.thenPick(guide.pick)}
          </span>
        )}
      </span>
    </div>
  )
  // 영문 자판 그림으로는 자리를 알려 줄 수 없는 글자(악센트 등)
  const keyNote = settings.show.keys && !!layout && !rich && !lineDone && !!seg && seg.isWord && !seg.confident && <p className="keys keys-note">{t.keyVaries}</p>
  // 앞뒤로 보여 줄 줄: 별표한 줄만 칠 때는 그 줄들 가운데서
  const before = only ? only.filter((i) => i < idx).slice(-2) : [idx - 2, idx - 1].filter((i) => i >= 0)
  const after = only ? only.filter((i) => i > idx).slice(0, 3) : [idx + 1, idx + 2, idx + 3].filter((i) => i < total)
  const sheet = (
    <section className="sheet" aria-label={material.title}>
      {!kbUp &&
        before.map((i) => (
          <p key={material.lines[i].id} className="row row-done" lang={htmlLang}>
            {material.lines[i].src}
          </p>
        ))}
      {waitNote}
      <div className="row row-now" ref={rowRef} data-done={lineDone || undefined} data-wrong={res.wrongAt !== undefined || undefined}>
        <button type="button" className="row-play" aria-label={t.listen} title={t.listen} onMouseDown={(e) => e.preventDefault()} onClick={() => void listen()}>
          ▶
        </button>
        <button type="button" className="row-star" aria-pressed={starred.includes(line.id)} aria-label={t.starLine} title={t.starLine} onMouseDown={(e) => e.preventDefault()} onClick={() => star(line.id)}>
          {starred.includes(line.id) ? '★' : '☆'}
        </button>
        {keyChips}
        {keyNote}
        <p className="src" lang={htmlLang}>
          {line.segments.map(renderSeg)}
        </p>
        <textarea
          ref={inputRef}
          className="typed"
          rows={1}
          aria-label={t.typeHere}
          placeholder={t.typeHere}
          lang={htmlLang}
          value={value}
          onChange={onChange}
          onCompositionStart={onCompositionStart}
          onCompositionUpdate={onCompositionUpdate}
          onCompositionEnd={onCompositionEnd}
          onKeyDown={onKeyDown}
          onFocus={() => setInputFocused(true)}
          onBlur={() => setInputFocused(false)}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="next"
          readOnly={lineDone}
        />
        {settings.show.meaning && line.ko && (
          <p className="meaning" lang={toHtmlLang}>
            {line.ko}
          </p>
        )}
        <p className="judge" aria-live="polite">
          {lineDone ? (
            <span className="judge-ok">
              <Mascot mood="ping" className="mascot mascot-sm ping-pop" />
              <b className="display">{t.ping}</b> {t.correct} <small>{t.nextHint}</small>
            </span>
          ) : ko?.done ? (
            <span className="judge-ok">
              <Mascot mood="ping" className="mascot mascot-sm ping-pop" />
              <b className="display">{t.ping}</b> {t.correct} <small>{t.nextHint}</small>
            </span>
          ) : wrongText ? (
            <span className="judge-wrong">
              <Mascot mood="oops" className="mascot mascot-sm" />
              {wrongText}
            </span>
          ) : null}
        </p>
        {wordCard}
      </div>
      {!kbUp &&
        after.map((i) => (
          <button key={material.lines[i].id} type="button" className="row row-next" lang={htmlLang} onClick={() => goTo(i)}>
            {material.lines[i].src}
          </button>
        ))}
    </section>
  )

  // 자판 그림: PC 는 영상 옆·원문 위(입력기 후보 창이 가리지 않는 자리), 휴대폰은 원문 아래
  // 한 줄을 다 친 뒤에도 그림은 그대로 둔다(사라지면 영상 자리가 바뀌어 줄마다 화면이 흔들린다)
  const mapOn = settings.show.keys && !!layout && layout.verified && !kbUp && (guideOn || lineDone)
  const guidePanel = mapOn && layout && (
    <section className="guide" aria-label={t.nextKey}>
      <p className="sr-only" aria-live="polite">
        {ui === 'ko' && guideOn ? stepSpeech(layout, nextStep) : ''}
      </p>
      <KeyboardMap layout={layout} next={guideOn ? nextStep : undefined} then={guideOn && guide ? guide.steps[guide.nextIndex + 1] : undefined} small={device === 'mobile'} />
    </section>
  )

  const place = placeIn(only, idx, total)
  const placeAt = Math.min(place.at + (lineDone && (!only || only.includes(idx)) ? 1 : 0), place.of)
  const hud = (
    <div className="hud" role="group" aria-label={t.progress}>
      <span className="hud-item">
        <small>{t.progress}</small>
        <b>
          {placeAt}
          <em>/ {place.of}</em>
        </b>
      </span>
      <span className="hud-item">
        <small>{t.speed}</small>
        <b>
          {speedNow}
          <em>{t.speedUnit}</em>
        </b>
      </span>
      <span className="hud-item">
        <small>{t.accuracy}</small>
        <b>
          {results.length ? stats.accuracy : '–'}
          <em>%</em>
        </b>
      </span>
      <span className="hud-bar" aria-hidden="true">
        <span style={{ width: `${(placeAt / place.of) * 100}%` }} />
      </span>
    </div>
  )

  const controls = (
    <div className="controls" role="group">
      <button type="button" className="btn btn-small" onClick={() => void listen()}>
        ↻ {t.listen} {device === 'pc' && <span className="kbd">Esc</span>}
      </button>
      <button type="button" className="btn btn-small" disabled={stepIn(only, idx, -1, total) === idx} onClick={() => goTo(stepIn(only, idx, -1, total))}>
        ← {t.prev}
      </button>
      <button type="button" className="btn btn-small" onClick={() => goTo(stepIn(only, idx, 1, total))}>
        {t.next} →
      </button>
    </div>
  )

  const side = (
    <div className="side-panel">
      {controls}
      <button type="button" className="mode-now" onClick={openSetup}>
        <small>{t.changeMode}</small>
        <b>{review ? t.starOnlyName : t.modes[mode].name}</b>
        <span aria-hidden="true">›</span>
      </button>
      {toggles}
      {keyboardPick}
      {material.source === 'lyrics' && (
        <div className="sync" role="group" aria-label={t.sync}>
          <span>
            {t.sync}
            {offset !== 0 && ` ${offset > 0 ? '+' : ''}${offset}s`}
          </span>
          <button type="button" className="btn btn-small" onClick={() => nudge(-0.5)}>
            {t.syncEarlier}
          </button>
          <button type="button" className="btn btn-small" onClick={() => nudge(0.5)}>
            {t.syncLater}
          </button>
        </div>
      )}
    </div>
  )

  const done = (
    <section className="result" aria-label={review ? t.starDoneTitle : t.resultTitle}>
      <Mascot mood="ping" className="mascot mascot-lg ping-pop" />
      <p className="result-ping display" aria-hidden="true">
        {t.ping}
      </p>
      <h1 className="display">{review ? t.starDoneTitle : t.resultTitle}</h1>
      <p className="result-title" lang={htmlLang}>
        {material.title}
      </p>
      <dl className="result-stats">
        <div>
          <dt>{t.progress}</dt>
          <dd>
            {results.length}
            <em>/ {review ? review.only.length : total}</em>
          </dd>
        </div>
        <div>
          <dt>{t.speed}</dt>
          <dd>
            {results.length ? stats.cpm : '–'}
            <em>{t.speedUnit}</em>
          </dd>
        </div>
        <div>
          <dt>{t.accuracy}</dt>
          <dd>
            {results.length ? stats.accuracy : '–'}
            <em>%</em>
          </dd>
        </div>
        <div>
          <dt>{t.resultTime}</dt>
          <dd>{clock(doneMs)}</dd>
        </div>
      </dl>
      <div className="setup-go">
        {review && starOrder.length > 0 ? (
          // 별표한 줄만 쳤을 때: 그 줄들을 한 번 더 치는 것이 먼저, 공부법은 따로 고른다
          <>
            <button type="button" className="btn btn-primary star-go" onClick={startReview}>
              {t.starOnly(starOrder.length)}
            </button>
            <button type="button" className="btn" onClick={openSetup}>
              {t.backToSetup}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-primary" onClick={openSetup}>
              {t.again}
            </button>
            {starOrder.length > 0 && (
              <button type="button" className="btn star-go" onClick={startReview}>
                {t.starOnly(starOrder.length)}
              </button>
            )}
          </>
        )}
        <a className="btn" href={href({ name: 'videos', lang })}>
          {t.otherVideo}
        </a>
      </div>
    </section>
  )

  return (
    <div className={`page study study-${device}${kbUp ? ' kb-up' : ''}`} data-phase={phase}>
      <TopBar
        back={href({ name: 'videos', lang })}
        title={
          <span className="study-title" lang={htmlLang}>
            {material.title}
          </span>
        }
      />
      <main className="wrap study-grid">
        <aside className="study-side">
          {material.youtubeId && <YouTubePlayer ref={player} videoId={material.youtubeId} title={material.title} onTime={onVideoTime} onWaiting={setVideoWait} />}
          {phase === 'type' && guidePanel}
          {phase === 'type' && side}
        </aside>
        <div className="study-main">
          {phase === 'setup' && setup}
          {phase === 'watch' && watch}
          {phase === 'type' && (
            <>
              {hud}
              {sheet}
              {kbNote && (
                <p className="notice kb-note" role="status">
                  {kbNote}
                  <button type="button" className="word-x" aria-label={t.close} onClick={() => setKbNote('')}>
                    ×
                  </button>
                </p>
              )}
            </>
          )}
          {phase === 'done' && done}
        </div>
      </main>
    </div>
  )
}
