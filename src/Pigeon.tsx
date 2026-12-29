import { useEffect, useRef } from 'react'
import { OCCASIONS, type Occasion } from './celebrate'

/** Stadttaube von der Seite, Blick nach rechts. Farben sind fest, sie sieht hell und dunkel gleich aus. */
export function PigeonDrawing() {
  return (
    <svg viewBox="0 0 200 172" aria-hidden="true" className="pigeon">
      <defs>
        <linearGradient id="taube-hals" x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#6d7b8d" /><stop offset="0.3" stopColor="#3f8f78" />
          <stop offset="0.62" stopColor="#7d5a9c" /><stop offset="1" stopColor="#8e98a6" />
        </linearGradient>
      </defs>
      {(['hinten', 'vorne'] as const).map((side, i) => (
        <g key={side} className={`pigeon-leg ${side}`} transform={`translate(${i * 14} 0)`}>
          <path d="M84 126V161M84 161L99 165M84 161L96 158M84 161L76 165" stroke={i ? '#c9574d' : '#a8443c'} strokeWidth="4.5" strokeLinecap="round" fill="none" />
        </g>
      ))}
      {/* Schwanz mit dunkler Endbinde */}
      <path d="M46 92L7 108Q2 113 8 118L52 116Z" fill="#8a94a3" />
      <path d="M19 103L7 108Q2 113 8 118L19 117.4Z" fill="#3d4450" />
      <path d="M36 100C46 78 78 66 108 68C134 70 152 86 148 106C143 128 112 138 82 132C58 127 42 116 36 100Z" fill="#a4adba" />
      <g className="pigeon-head">
        <path d="M104 78C116 66 122 52 124 34C126 20 156 20 158 36C158 56 166 80 146 106C132 118 106 104 104 78Z" fill="url(#taube-hals)" />
        <path d="M123.500 38C122 14 158 12 159 34C159 42 152 46 141 46C130 46 124 45 123.500 38Z" fill="#6d7b8d" />
        <path d="M157 29.500L173 35.500Q174 39 170 38.500L157 38Z" fill="#454b56" />
        <ellipse cx="158.500" cy="30" rx="4.200" ry="3" fill="#f1efe9" />
        <circle cx="146" cy="30" r="5" fill="#e8862e" /><circle cx="146.500" cy="30" r="2.500" fill="#1e1d18" /><circle cx="147.500" cy="29" r="0.800" fill="#fff" />
      </g>
      <g className="pigeon-wing">
        <path d="M118 82C104 70 74 72 54 88C42 97 28 104 18 108C40 120 82 124 104 112C118 104 124 92 118 82Z" fill="#bfc6d0" />
        {/* Zwei dunkle Flügelbinden */}
        <path d="M82 79C76 92 74 104 77 118" stroke="#3d4450" strokeWidth="6.500" strokeLinecap="round" fill="none" />
        <path d="M64 86C59 96 57 106 59 116" stroke="#3d4450" strokeWidth="6.500" strokeLinecap="round" fill="none" />
        <path d="M18 108C30 103 40 98 47 93C44 101 43 108 44 115.500C34 113.500 25 111 18 108Z" fill="#5a6270" />
      </g>
    </svg>
  )
}

const COLORS = ['var(--olive)', 'var(--rust)', 'var(--gold)']

export function PigeonVisit({ occasion, phrase, onDone }: { occasion: Occasion; phrase: string; onDone: () => void }) {
  const { big, confetti } = OCCASIONS[occasion]
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const t = setTimeout(() => done.current(), 4400)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className={`visit ${big ? 'big' : 'small'}`} onClick={big ? onDone : undefined}>
      {confetti && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % 3], animationDelay: `${1.1 + (i % 7) * 0.13}s`, animationDuration: `${1.9 + (i % 5) * 0.22}s` }} />
          ))}
        </div>
      )}
      <button type="button" className="visit-card" onClick={onDone} aria-label={`${phrase} Tippen schließt.`}>
        <span className="bubble">{phrase}</span>
        <span className="walk"><PigeonDrawing /></span>
      </button>
      <span className="sr" role="status">{phrase}</span>
    </div>
  )
}
