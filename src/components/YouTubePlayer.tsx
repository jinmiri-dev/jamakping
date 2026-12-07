import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { command, embedUrl, isContent, PLAYER_ORIGIN, segmentDone } from './youtubeEmbed'

export interface PlayerHandle {
  /** 줄 구간만 재생하고 끝에서 멈춘다. 멈추면(또는 다른 구간을 틀면) 풀린다. */
  playSegment(start: number, end: number, rate: number): Promise<void>
  /** 그 시각부터 멈추지 않고 이어 재생(가사 보기) */
  playFrom(start: number): void
  setRate(rate: number): void
  pause(): void
}

/** 영상 (기획안 10장): 지금 줄 구간만 재생. 휴대폰에서는 작게. */
export default function YouTubePlayer({
  videoId,
  title,
  ref,
  onTime,
  onWaiting,
}: {
  videoId: string
  title: string
  ref?: Ref<PlayerHandle>
  onTime?: (t: number) => void
  /** 틀어 달라고 했는데 영상이 아직 안 나온다(광고가 먼저 나올 때). 영상이 나오면 false */
  onWaiting?: (waiting: boolean) => void
}) {
  const onTimeRef = useRef(onTime)
  const onWaitingRef = useRef(onWaiting)
  useEffect(() => {
    onTimeRef.current = onTime
    onWaitingRef.current = onWaiting
  }, [onTime, onWaiting])
  /** 플레이어가 마지막으로 알려 준 상태(-1 시작 전·광고, 1 재생, 2 멈춤, 3 버퍼링). 못 받았으면 null */
  const state = useRef<number | null>(null)
  /** 틀어 달라고 한 뒤인가(멈추면 풀린다) */
  /** 광고가 도는 동안 마지막으로 받은 광고 시각과 그때(광고가 실제로 돌고 있는지 가린다) */
  const adTime = useRef<number | null>(null)
  const adSeen = useRef(0)
  const wanted = useRef(false)
  const waitTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const waiting = useRef(false)
  const setWaiting = (w: boolean) => {
    if (waiting.current === w) return
    waiting.current = w
    onWaitingRef.current?.(w)
  }
  /** 틀었는데 1.5초가 지나도 영상이 안 나오면 기다리는 중이라고 알린다(보통은 0.5초 안에 나온다) */
  const watchStart = () => {
    clearTimeout(waitTimer.current)
    if (!wanted.current || isContent(state.current)) return setWaiting(false)
    waitTimer.current = setTimeout(() => wanted.current && !isContent(state.current) && setWaiting(true), 1500)
  }
  const want = (w: boolean) => {
    wanted.current = w
    watchStart()
  }
  const frame = useRef<HTMLIFrameElement>(null)
  const endAt = useRef<number | null>(null)
  const done = useRef<(() => void) | null>(null)
  const finish = () => {
    done.current?.()
    done.current = null
  }
  // 플레이어가 준비되기 전 명령은 잃어버리므로 모아 두었다가 준비되면 보낸다(영상을 열자마자 첫 줄 듣기)
  const ready = useRef(false)
  const queue = useRef<string[]>([])
  const post = (msg: string) => frame.current?.contentWindow?.postMessage(msg, PLAYER_ORIGIN)
  const send = (msg: string) => (ready.current ? post(msg) : void queue.current.push(msg))

  useImperativeHandle(ref, () => ({
    playSegment(start, end, rate) {
      finish()
      endAt.current = end
      send(command('seekTo', [start, true]))
      send(command('setPlaybackRate', [rate]))
      send(command('playVideo'))
      // 재생 전에 받은 빠르기를 무시하는 경우가 있어 재생 직후 한 번 더
      setTimeout(() => send(command('setPlaybackRate', [rate])), 300)
      want(true)
      return new Promise<void>((resolve) => {
        done.current = resolve
        // 플레이어가 시각을 못 알려 줘도 멈춰 서지 않게 구간 길이만큼 뒤에 푼다.
        // 광고가 도는 동안은 세지 않는다(광고가 끝나야 그 줄이 나온다). 그래도 3분이 지나면 푼다.
        let left = ((end - start) / rate + 3) * 1000
        const began = Date.now()
        const timer = setInterval(() => {
          if (done.current !== resolve) return clearInterval(timer)
          // 광고는 시각이 계속 바뀌어 온다. 아무것도 안 오면 광고가 아니라 재생이 안 되는 것(자동 재생이 막힌 기기)이라 그냥 센다
          const adRunning = !isContent(state.current) && Date.now() - adSeen.current < 2000
          if (!adRunning || Date.now() - began > 180_000) left -= 500
          if (left > 0) return
          clearInterval(timer)
          finish()
        }, 500)
      })
    },
    playFrom(start) {
      finish()
      endAt.current = null
      send(command('seekTo', [start, true]))
      send(command('playVideo'))
      want(true)
    },
    setRate(rate) {
      send(command('setPlaybackRate', [rate]))
    },
    pause() {
      finish()
      endAt.current = null
      send(command('pauseVideo'))
      want(false)
    },
  }))

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== PLAYER_ORIGIN || typeof e.data !== 'string') return
      let data: { event?: string; info?: { currentTime?: number; playerState?: number } }
      try {
        data = JSON.parse(e.data)
      } catch {
        return
      }
      if (!ready.current) {
        ready.current = true
        queue.current.splice(0).forEach(post)
      }
      const ps = data.info?.playerState
      if (typeof ps === 'number' && ps !== state.current) {
        state.current = ps
        watchStart()
      }
      // 광고가 도는 동안 오는 시각은 광고의 시각이다. 영상 시각으로 쓰지 않는다
      const t = data.info?.currentTime
      if (!isContent(state.current)) {
        if (typeof t === 'number' && t !== adTime.current) {
          adTime.current = t
          adSeen.current = Date.now()
        }
        return
      }
      if (typeof t === 'number') onTimeRef.current?.(t)
      if (endAt.current !== null && typeof t === 'number' && segmentDone(t, endAt.current)) {
        endAt.current = null
        send(command('pauseVideo'))
        finish()
      }
    }
    window.addEventListener('message', onMessage)
    // 불러온 직후 플레이어 스크립트가 아직이면 'listening' 을 놓친다. 답이 올 때까지 몇 번 더 알린다
    let tries = 0
    const hello = setInterval(() => {
      if (ready.current || ++tries > 20) clearInterval(hello)
      else post(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }))
    }, 500)
    return () => {
      window.removeEventListener('message', onMessage)
      clearInterval(hello)
      clearTimeout(waitTimer.current)
    }
  }, [])

  return (
    <div className="yt-player">
      <iframe
        ref={frame}
        src={embedUrl(videoId, location.origin)}
        title={`유튜브 영상: ${title}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        // 플레이어가 현재 시각을 알려 주게 한다
        onLoad={() => post(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }))}
      />
    </div>
  )
}
