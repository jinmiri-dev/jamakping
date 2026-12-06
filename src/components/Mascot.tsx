/** 자막핑의 얼굴: 키캡. 왼쪽 눈은 재생 세모다. public/favicon.svg 와 같은 그림이고, 색은 로고만의 색이라 그대로 적는다 */
export type Mood = 'wink' | 'idle' | 'ping' | 'oops'

const FACE = '#7a4a21'
const line = { fill: 'none', stroke: FACE, strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/**
 * mood: wink 윙크(로고) · idle 기다리는 얼굴 · ping 한 줄을 다 쳤을 때 · oops 틀렸을 때
 * 꾸밈 그림이라 화면 읽기에는 숨긴다(뜻은 옆의 글이 전한다).
 */
export default function Mascot({ mood = 'wink', className }: { mood?: Mood; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" aria-hidden="true" data-mood={mood}>
      <rect x="1.5" y="2.5" width="25" height="24" rx="6.5" fill="#e6d08e" stroke="#b9994f" />
      <rect x="4.5" y="4" width="19" height="17.5" rx="4.5" fill="#fdf4cf" />
      {mood === 'oops' ? (
        <path d="M8.6 8.6l3.4 2.4-3.4 2.4" {...line} />
      ) : (
        <path d="M8.4 8.3l4.6 2.7-4.6 2.7z" fill="#f08a24" stroke="#f08a24" strokeLinejoin="round" />
      )}
      {mood === 'idle' ? <circle cx="18.3" cy="11" r="1.6" fill={FACE} /> : <path d="M19.8 8.6l-3.4 2.4 3.4 2.4" {...line} />}
      {mood === 'oops' ? (
        <path d="M11.2 17q1.4-1.7 2.8 0t2.8 0" {...line} />
      ) : mood === 'ping' ? (
        <path d="M11 15.3h6a3 3 0 0 1-6 0z" fill={FACE} stroke={FACE} strokeLinejoin="round" />
      ) : (
        <path d="M11 15.6q3 2.9 6 0" {...line} />
      )}
      <ellipse cx="7.6" cy="16.2" rx="1.7" ry="1.1" fill="#f6b39d" />
      <ellipse cx="20.4" cy="16.2" rx="1.7" ry="1.1" fill="#f6b39d" />
    </svg>
  )
}
