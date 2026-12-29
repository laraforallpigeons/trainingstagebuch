import { useState } from 'react'
import { fmt } from '../logic'

export interface Series { name: string; unit?: string; points: { date: string; value: number; text?: string }[] }

const W = 340, H = 210, L = 40, R = 14, T = 14, B = 28
const day = (iso: string, long = false) =>
  new Date(iso).toLocaleDateString('de-DE', long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'numeric' })

/** Runde Achsenwerte, die alle Daten einschließen. */
function scale(values: number[]): number[] {
  let lo = Math.min(...values), hi = Math.max(...values)
  if (hi - lo < 1) { lo = Math.max(0, lo - 1); hi += 1 }
  const raw = (hi - lo) / 3, pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)!
  const ticks = []
  for (let v = Math.floor(lo / step) * step; ; v += step) {
    ticks.push(Math.round(v * 100) / 100)
    if (v >= hi - 1e-9) return ticks
  }
}

/** Liniendiagramm über die Zeit. Tippen oder Wischen zeigt die Werte des nächsten Tages, ohne Tippen den neuesten. */
export function Chart({ label, series, ticks, tickText = fmt }: {
  label: string; series: Series[]; ticks?: number[]; tickText?: (n: number) => string
}) {
  const [picked, setPicked] = useState<number | null>(null)
  const all = series.flatMap((s) => s.points)
  if (all.length === 0) return <p className="muted">Hier erscheint eine Linie, sobald du etwas eingetragen hast.</p>

  const dates = [...new Set(all.map((p) => p.date))].sort()
  const times = dates.map((d) => new Date(d).getTime())
  const t0 = times[0], span = times.at(-1)! - t0
  const x = (d: string) => (span ? L + 8 + ((new Date(d).getTime() - t0) / span) * (W - L - R - 16) : (L + W - R) / 2)
  const axis = ticks ?? scale(all.map((p) => p.value))
  const lo = axis[0], hi = axis.at(-1)!
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B)
  const index = Math.min(picked ?? dates.length - 1, dates.length - 1)
  const current = dates[index]

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const at = ((e.clientX - box.left) / box.width) * W
    setPicked(dates.reduce((best, d, i) => (Math.abs(x(d) - at) < Math.abs(x(dates[best]) - at) ? i : best), 0))
  }
  const valueText = (s: Series, date: string) => {
    const p = s.points.find((q) => q.date === date)
    return p ? (p.text ?? `${fmt(p.value)}${s.unit ? ` ${s.unit}` : ''}`) : null
  }

  return (
    <div className="chart">
      <div className="chart-now" aria-live="polite">
        <small>{day(current, true)}</small>
        {series.map((s, i) => {
          const text = valueText(s, current)
          return text && (
            <span key={s.name}>{series.length > 1 && <><i className={`key s${i}`} />{s.name} </>}<b>{text}</b></span>
          )
        })}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}. ${dates.length} Einträge, alle Werte stehen darunter in der Tabelle.`}
        onPointerDown={pick} onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) pick(e) }}>
        {axis.map((v) => (
          <g key={v}>
            <path className="grid" d={`M${L} ${y(v)}H${W - R}`} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end">{tickText(v)}</text>
          </g>
        ))}
        <text x={span ? L + 8 : x(current)} y={H - 6} textAnchor={span ? 'start' : 'middle'}>{day(dates[0])}</text>
        {span > 0 && <text x={W - R} y={H - 6} textAnchor="end">{day(dates.at(-1)!)}</text>}
        <path className="cross" d={`M${x(current)} ${T}V${H - B}`} />
        {series.map((s, i) => (
          <g key={s.name} className={`s${i}`}>
            <path className="line" d={s.points.map((p, k) => `${k ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(p.value).toFixed(1)}`).join('')} />
            {s.points.map((p) => {
              const r = p.date === current ? 6 : 4
              // Zweite Reihe mit eckigen Punkten, damit sie nicht nur an der Farbe erkennbar ist.
              return i === 0
                ? <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={r} />
                : <rect key={p.date} x={x(p.date) - r} y={y(p.value) - r} width={r * 2} height={r * 2} rx={1.5} />
            })}
          </g>
        ))}
      </svg>
      <details>
        <summary>Werte als Tabelle</summary>
        <table>
          <thead><tr><th>Datum</th>{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead>
          <tbody>
            {[...dates].reverse().map((d) => (
              <tr key={d}><td>{day(d, true)}</td>{series.map((s) => <td key={s.name}>{valueText(s, d) ?? ''}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
