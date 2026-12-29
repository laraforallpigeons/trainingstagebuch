import { useEffect, useState, useSyncExternalStore } from 'react'
import { ANKLE, FLOOR, LEN, add, along, blob, joints, limb, turnBy, up, type Joints, type P } from './body'
import { MOTIONS, type Motion } from './motions'

const CYCLE = 3000
const ease = (t: number) => t * t * (3 - 2 * t)

/** 0 = Start, 1 = Ende. Hin, kurz halten, zurück, kurz halten. */
function phase(ms: number): { t: number; back: boolean } {
  const c = (ms % CYCLE) / CYCLE
  if (c < 0.08) return { t: 0, back: false }
  if (c < 0.5) return { t: ease((c - 0.08) / 0.42), back: false }
  if (c < 0.58) return { t: 1, back: true }
  return { t: 1 - ease((c - 0.58) / 0.42), back: true }
}

const query = matchMedia('(prefers-reduced-motion: reduce)')
const useReducedMotion = () => useSyncExternalStore(
  (cb) => { query.addEventListener('change', cb); return () => query.removeEventListener('change', cb) },
  () => query.matches,
)

function Arrow({ from, to }: { from: P; to: P }) {
  const tip = (side: number) => add(along(to, from, 0), {
    x: ((from.x - to.x) * 0.8 - (from.y - to.y) * 0.6 * side) / Math.hypot(from.x - to.x, from.y - to.y) * 13,
    y: ((from.y - to.y) * 0.8 + (from.x - to.x) * 0.6 * side) / Math.hypot(from.x - to.x, from.y - to.y) * 13,
  })
  const a = tip(1), b = tip(-1)
  return <path className="fig-arrow" d={`M${from.x} ${from.y}L${to.x} ${to.y}M${a.x} ${a.y}L${to.x} ${to.y}L${b.x} ${b.y}`} />
}

const Joint = ({ p, r = 3.6 }: { p: P; r?: number }) => <circle cx={p.x} cy={p.y} r={r} className="fig-joint" />

const near = (i: 0 | 1, m: Motion) => (i || m.view !== 'seite' ? 'fig-near' : 'fig-far')

function Foot({ j, i, m }: { j: Joints; i: 0 | 1; m: Motion }) {
  const a = j.ankles[i]
  if (m.view === 'hinten') return <ellipse cx={a.x} cy={a.y} rx={7} ry={9} className="fig-sole" />
  if (m.view === 'vorne') return <path d={limb(a, { x: a.x + (i ? 5 : -5), y: FLOOR - 5.5 }, 6, 6)} />
  const at = (x: number, y: number) => add(a, turnBy({ x, y }, j.feet[i]))
  return <path d={limb(at(-5, ANKLE - 5), at(19, ANKLE - 4), 5, 4)} />
}

function Leg({ j, i, m }: { j: Joints; i: 0 | 1; m: Motion }) {
  return (
    <g className={near(i, m)}>
      {m.view !== 'hinten' && <Foot j={j} i={i} m={m} />}
      <path d={limb(j.knees[i], j.ankles[i], 9.5, 6)} />
      <path d={limb(j.hips[i], j.knees[i], m.view === 'seite' ? 14 : 12.5, 9.5)} />
      {m.legMuscles?.(j, i)}
      {m.view === 'seite' && <Joint p={j.hips[i]} />}
      <Joint p={j.knees[i]} />
      {m.view === 'hinten' ? <Foot j={j} i={i} m={m} /> : <Joint p={j.ankles[i]} r={3} />}
    </g>
  )
}

function Arm({ j, i, m }: { j: Joints; i: 0 | 1; m: Motion }) {
  const shape = (
    <>
      <path d={limb(j.shoulders[i], j.elbows[i], 9, 7)} />
      <path d={limb(j.elbows[i], j.hands[i], 7, 5)} />
      <circle cx={j.hands[i].x} cy={j.hands[i].y} r={6.5} />
    </>
  )
  return (
    <g className={near(i, m)}>
      {/* Heller Rand, damit der Arm sich vom Körper abhebt */}
      <g className="fig-edge">{shape}</g>
      {shape}
      {m.armMuscles?.(j, i)}
      <Joint p={j.shoulders[i]} /><Joint p={j.elbows[i]} />
    </g>
  )
}

const HAIR = {
  /** Kurzer Bob von der Seite, Blick nach rechts */
  seite: 'M13.5 -7C11 -15 5 -18 -1 -18C-12 -18 -18.5 -10 -18.5 0C-18.5 6 -18 10 -19 14C-13 17 -4 16.5 2 13C4 8 3.5 2 5 -3C8 -4 11 -5 13.5 -7Z',
  hinten: 'M0 -18.5C-12 -18.5 -18.5 -10 -18.5 0C-18.5 6 -18.5 10 -19.5 14C-13 18 13 18 19.5 14C18.5 10 18.5 6 18.5 0C18.5 -10 12 -18.5 0 -18.5Z',
  pony: 'M0 -18.5C-12 -18.5 -18.5 -10 -17.5 2C-14 1 -12 -2 -11.5 -4.5C-5 -2.5 6 -2.5 11.5 -4.5C12 -2 14 1 17.5 2C18.5 -10 12 -18.5 0 -18.5Z',
}

function Head({ j, m }: { j: Joints; m: Motion }) {
  const place = `translate(${j.head.x.toFixed(2)} ${j.head.y.toFixed(2)}) rotate(${j.headAngle.toFixed(2)})`
  const nose = up(96, LEN.head)
  return (
    <>
      {m.view === 'vorne' && <path className="fig-hair" d={HAIR.hinten} transform={place} />}
      <path d={limb(j.chest, j.head, 6.5, 6.5)} />
      <g transform={place}>
        {m.view === 'seite' && <><circle r={LEN.head} /><circle cx={nose.x} cy={nose.y} r={3} /><path className="fig-hair" d={HAIR.seite} /></>}
        {m.view === 'vorne' && (
          <>
            <ellipse cx={j.turn * 2.5} cy={0.5} rx={12.5} ry={14.5} />
            <circle cx={j.turn * 9} cy={3} r={2.2} className="fig-joint" />
            <path className="fig-hair" d={HAIR.pony} />
          </>
        )}
        {m.view === 'hinten' && <path className="fig-hair" d={HAIR.hinten} />}
      </g>
    </>
  )
}

function Torso({ j, m }: { j: Joints; m: Motion }) {
  if (m.view === 'seite') {
    const mid = along(j.hip, j.chest, 0.45)
    const bust = along(j.hip, j.chest, 0.71, -11)
    return (
      <>
        {/* Leichte Brust */}
        <path d={limb(along(j.hip, j.chest, 0.92, -5), bust, 8, 8.5)} />
        <path d={limb(bust, along(j.hip, j.chest, 0.5, -5), 8.5, 8)} />
        <path d={limb(along(j.hip, j.chest, 0.86), mid, 16, 13)} />
        <path d={limb(j.hip, mid, 15, 13)} />
        {m.torsoMuscles?.(j)}
      </>
    )
  }
  const sh = Math.abs(j.shoulders[1].x - j.chest.x), hh = Math.abs(j.hips[1].x - j.hip.x)
  const side = (dir: 1 | -1) => [[1.16, 7], [1.12, sh + 3], [0.88, sh + 7], [0.42, Math.min(16, sh + 2)], [0.12, hh + 11], [-0.18, hh + 11], [-0.2, 5]]
    .map(([t, off]) => along(j.hip, j.chest, t, -off * dir))
  return (
    <>
      <path d={blob([...side(1), ...side(-1).reverse()])} />
      {m.torsoMuscles?.(j)}
      {m.view === 'vorne' && ([1, -1] as const).map((dir) => {
        const at = (t: number, off: number) => along(j.hip, j.chest, t, -(off * dir * Math.min(1, sh / 20) + j.turn * 3))
        const a = at(0.62, 3), b = at(0.52, 10), c = at(0.68, 17)
        return <path key={dir} className="fig-line" d={`M${a.x} ${a.y}Q${b.x} ${b.y} ${c.x} ${c.y}`} />
      })}
    </>
  )
}

export function Figure({ motion: m, t, back = false, arrow = true }: { motion: Motion; t: number; back?: boolean; arrow?: boolean }) {
  const j = joints(m.pose(t))
  const [from, to] = back ? [m.arrow[1], m.arrow[0]] : m.arrow
  const side = m.view === 'seite'
  return (
    <svg viewBox={m.viewBox} aria-hidden="true">
      <path d={`M-300 ${FLOOR + 1.5}H700`} className="fig-floor" />
      {m.behind?.(j, t)}
      {side && <Arm j={j} i={0} m={m} />}
      <Leg j={j} i={0} m={m} />
      {!side && <Leg j={j} i={1} m={m} />}
      <g className="fig-near">
        <Head j={j} m={m} />
        <Torso j={j} m={m} />
      </g>
      {side && <Leg j={j} i={1} m={m} />}
      {m.held?.(j)}
      {!side && <Arm j={j} i={0} m={m} />}
      <Arm j={j} i={1} m={m} />
      {arrow && <Arrow from={from} to={to} />}
    </svg>
  )
}

/** Grafik einer Übung: läuft in Schleife, Tippen pausiert. Bei reduzierter Bewegung stehen Start und Ende nebeneinander. */
export function ExerciseFigure({ id }: { id: string }) {
  const motion = MOTIONS[id]
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const [ms, setMs] = useState(0)

  useEffect(() => {
    if (!motion || reduced || paused) return
    let frame = 0, before = 0
    const tick = (now: number) => {
      // Höchstens 100 ms pro Bild, damit nach dem Zurückkehren in die App nichts springt.
      const passed = before ? Math.min(100, now - before) : 0
      setMs((v) => (v + passed) % CYCLE)
      before = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [motion, reduced, paused])

  if (!motion) return null
  if (reduced) {
    return (
      <div className="figure pair" role="img" aria-label={motion.alt}>
        <figure><Figure motion={motion} t={0} /><figcaption><small>{motion.walk ? 'Schritt 1' : 'Start'}</small></figcaption></figure>
        <figure><Figure motion={motion} t={motion.walk ? 0.5 : 1} arrow={false} /><figcaption><small>{motion.walk ? 'Schritt 2' : 'Ende'}</small></figcaption></figure>
      </div>
    )
  }
  const { t, back } = motion.walk ? { t: ms / CYCLE, back: false } : phase(ms)
  return (
    <button type="button" className="figure" aria-pressed={paused} aria-label={`${motion.alt} Tippen pausiert.`} onClick={() => setPaused(!paused)}>
      <Figure motion={motion} t={t} back={back} />
      {paused && <span className="paused">Pausiert</span>}
    </button>
  )
}
