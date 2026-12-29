import type { ReactNode } from 'react'
import { ANKLE, FLOOR, LEN, add, along, lerp, lerpP, limb, mix, pair, up, type Joints, type P, type Pose } from './body'

export interface Motion {
  view: 'seite' | 'vorne' | 'hinten'
  viewBox: string
  /** Haltung zum Zeitpunkt t: 0 = Start, 1 = Ende */
  pose: (t: number) => Pose
  /** Gehen: t läuft im Kreis statt hin und zurück, Schritt 2 liegt bei 0.5 */
  walk?: boolean
  /** Pfeil neben der Figur, von Start zu Ende */
  arrow: [P, P]
  alt: string
  /** Beanspruchte Muskeln in Rostrot */
  torsoMuscles?: (j: Joints) => ReactNode
  legMuscles?: (j: Joints, i: 0 | 1) => ReactNode
  armMuscles?: (j: Joints, i: 0 | 1) => ReactNode
  /** Geräte hinter der Figur und in den Händen (vor dem Körper, hinter dem nahen Arm) */
  behind?: (j: Joints, t: number) => ReactNode
  held?: (j: Joints) => ReactNode
}

// Bausteine. Bei along() ist negativ = Körpervorderseite, positiv = Rücken.

const muscle = (d: string) => <path d={d} className="fig-muscle" />
/** Muskelstreifen auf einem Körperteil, von Anteil t1 bis t2, seitlich versetzt */
const strip = (a: P, b: P, t1: number, t2: number, off: number, r1: number, r2: number) =>
  muscle(limb(along(a, b, t1, off), along(a, b, t2, off), r1, r2))
const glute = (j: Joints, i: 0 | 1) =>
  muscle(limb(along(j.hips[i], j.knees[i], -0.04, -5.5), along(j.hips[i], j.knees[i], 0.2, -6.5), 8, 5.5))
const abs = (j: Joints) => muscle(limb(along(j.hip, j.chest, 0.14, -8.5), along(j.hip, j.chest, 0.6, -7.5), 5.5, 5))
const shoulderCap = (j: Joints, i: 0 | 1) => strip(j.shoulders[i], j.elbows[i], 0, 0.3, 0, 8, 5.5)
const upperArm = (j: Joints, i: 0 | 1, off: number) => strip(j.shoulders[i], j.elbows[i], 0.35, 0.82, off, 5, 4)

/** Kurzhantel, Mitte bei c. 0 Grad = senkrecht. */
function Dumbbell({ c, angle = 0, length = 44 }: { c: P; angle?: number; length?: number }) {
  const h = length / 2
  return (
    <g transform={`translate(${c.x.toFixed(2)} ${c.y.toFixed(2)}) rotate(${angle})`}>
      <rect x={-3} y={-h + 6} width={6} height={length - 12} className="fig-gear-dark" />
      {[-h, h - 14].map((y) => <rect key={y} x={-13} y={y} width={26} height={14} rx={4} className="fig-gear" />)}
    </g>
  )
}

/** Bank von x1 bis x2, Oberkante bei top */
const Bench = ({ x1, x2, top }: { x1: number; x2: number; top: number }) => (
  <g className="fig-prop">
    <rect x={x1 + 10} y={top + 6} width={7} height={FLOOR - top - 6} />
    <rect x={x2 - 17} y={top + 6} width={7} height={FLOOR - top - 6} />
    <rect x={x1} y={top} width={x2 - x1} height={13} rx={6} className="fig-pad" />
  </g>
)

const ankles = (x: number): Pose['ankles'] => [{ x: x + 8, y: FLOOR - ANKLE }, { x, y: FLOOR - ANKLE }]
const between = (a: Pose, b: Pose) => (t: number) => mix(a, b, t)

const goblet: Motion = {
  view: 'seite',
  viewBox: '36 26 240 256',
  pose: between(
    {
      hip: { x: 145, y: 151.6 }, lean: 2, head: 2, ankles: ankles(146),
      hands: [{ x: 32, y: 10 }, { x: 30, y: 12 }], knees: [-1, -1], elbows: [1, 1],
    },
    {
      hip: { x: 117, y: 222 }, lean: 27, head: 10, ankles: ankles(146),
      hands: [{ x: 35, y: 12 }, { x: 33, y: 14 }], knees: [-1, -1], elbows: [1, 1],
    },
  ),
  arrow: [{ x: 66, y: 120 }, { x: 66, y: 196 }],
  alt: 'Goblet Squat von der Seite. Start: aufrecht stehend, die Kurzhantel senkrecht vor der Brust. Ende: tiefe Hocke, Fersen am Boden, Oberkörper leicht nach vorne geneigt. Beine, Po und Rumpf sind hervorgehoben.',
  legMuscles: (j, i) => <>{glute(j, i)}{strip(j.hips[i], j.knees[i], 0.26, 0.86, 4.5, 7.5, 4)}</>,
  torsoMuscles: abs,
  held: (j) => <Dumbbell c={{ x: (j.hands[0].x + j.hands[1].x) / 2 + 3, y: (j.hands[0].y + j.hands[1].y) / 2 + 7 }} />,
}

const BAR = 44
const klimmzug: Motion = {
  view: 'hinten',
  viewBox: '30 0 260 282',
  pose: (t) => {
    const chest = lerp(BAR + 69, BAR + 10, t)
    const hip = { x: 160, y: chest + LEN.torso }
    return {
      hip, lean: 0, head: 0, shoulderHalf: 20, hipHalf: 10, shinScale: 0.2,
      ankles: pair((i) => ({ x: 160 + (i ? 13 : -13), y: hip.y + 62 })),
      hands: pair((i) => ({ x: i ? 36 : -36, y: BAR - chest })),
      knees: [1, -1], elbows: [-1, 1],
    }
  },
  arrow: [{ x: 258, y: 190 }, { x: 258, y: 120 }],
  alt: 'Unterstützte Klimmzüge von hinten. Start: hängend mit gestreckten Armen, die Knie auf dem Polster. Ende: Kinn über der Stange, Ellbogen gebeugt neben den Rippen. Rücken und Bizeps sind hervorgehoben.',
  behind: (j) => {
    const y = j.ankles[0].y + 5
    return (
      <>
        <g className="fig-prop">
          <rect x={64} y={BAR - 14} width={8} height={FLOOR - BAR + 14} /><rect x={232} y={BAR - 14} width={8} height={FLOOR - BAR + 14} />
          <rect x={68} y={y + 3} width={168} height={6} />
        </g>
        <rect x={64} y={BAR - 3} width={176} height={6} rx={3} className="fig-gear" />
        <rect x={122} y={y} width={76} height={14} rx={7} className="fig-pad" />
      </>
    )
  },
  torsoMuscles: (j) => ([1, -1] as const).map((d) => (
    <g key={d}>{muscle(limb(along(j.hip, j.chest, 0.82, d * 15), along(j.hip, j.chest, 0.34, d * 7), 8.5, 4))}</g>
  )),
  armMuscles: (j, i) => upperArm(j, i, i ? -1 : 1),
}

const PUSH = { toe: { x: 72, y: 247 }, bench: 226, hand: 233 }
const liegestuetz: Motion = {
  view: 'seite',
  viewBox: '36 112 270 170',
  pose: (t) => {
    // Der gerade Körper dreht sich um die Zehen.
    const lean = lerp(56.5, 75.5, t)
    const hip = add(PUSH.toe, up(lean, LEN.thigh + LEN.shin - 0.3))
    const chest = add(hip, up(lean, LEN.torso))
    const hand = { x: PUSH.hand - chest.x, y: PUSH.bench - 6 - chest.y }
    return {
      hip, lean, head: lean + 2, ankles: [PUSH.toe, PUSH.toe], feet: [62, 62],
      hands: [add(hand, { x: 5, y: 0 }), hand], knees: [-1, -1], elbows: [1, 1],
    }
  },
  arrow: [{ x: 150, y: 122 }, { x: 150, y: 162 }],
  alt: 'Liegestütze von der Seite, die Hände erhöht auf einer Bank. Start: Arme gestreckt, der Körper bildet eine gerade Linie. Ende: Brust knapp über der Bank, der Körper bleibt gerade. Brust, Trizeps und Rumpf sind hervorgehoben.',
  behind: () => <Bench x1={206} x2={296} top={PUSH.bench} />,
  torsoMuscles: (j) => <>{abs(j)}{muscle(limb(along(j.hip, j.chest, 0.92, -7), along(j.hip, j.chest, 0.74, -10.5), 6, 6.5))}</>,
  armMuscles: (j, i) => upperArm(j, i, -1.5),
}

const STEP = 21
const farmer: Motion = {
  view: 'seite',
  viewBox: '36 26 240 256',
  walk: true,
  pose: (t) => {
    const phase = (i: 0 | 1) => (t + (i ? 0 : 0.5)) % 1
    // Erste Hälfte: Fuß steht am Boden. Zweite Hälfte: Fuß schwingt nach vorne.
    const foot = (i: 0 | 1) => {
      const p = phase(i)
      if (p < 0.5) return { x: lerp(STEP, -STEP, p * 2), lift: 0, tilt: 0 }
      const s = (p - 0.5) * 2
      const swing = Math.sin(Math.PI * s)
      return { x: lerp(-STEP, STEP, s * s * (3 - 2 * s)), lift: swing * 11, tilt: swing * 16 }
    }
    const feet = [foot(0), foot(1)]
    const stand = feet.find((_, i) => phase(i as 0 | 1) < 0.5)!
    const leg = LEN.thigh + LEN.shin - 0.6
    return {
      hip: { x: 150, y: FLOOR - ANKLE - Math.sqrt(leg * leg - stand.x * stand.x) }, lean: 1, head: 1,
      ankles: pair((i) => ({ x: 150 + feet[i].x, y: FLOOR - ANKLE - feet[i].lift })), feet: [feet[0].tilt, feet[1].tilt],
      hands: [{ x: 7, y: 71 }, { x: 0, y: 71.5 }], knees: [-1, -1], elbows: [1, 1],
    }
  },
  arrow: [{ x: 205, y: 100 }, { x: 255, y: 100 }],
  alt: 'Farmer’s Walk von der Seite. Die Figur geht aufrecht mit kleinen Schritten und trägt zwei Kurzhanteln mit gestreckten Armen neben dem Körper. Unterarme, Schultern und Rumpf sind hervorgehoben.',
  behind: (j, t) => (
    <>
      {/* Bodenmarken wandern mit den Füßen nach hinten */}
      <path className="fig-floor" d={Array.from({ length: 9 }, (_, i) => `M${i * STEP * 2 - ((t * 4 * STEP) % (STEP * 2)) - 10} ${FLOOR + 7}h10`).join('')} />
      <Dumbbell c={add(j.hands[0], { x: 2, y: -2 })} angle={90} />
    </>
  ),
  torsoMuscles: (j) => <>{abs(j)}{muscle(limb(along(j.hip, j.chest, 1.08, 2), along(j.hip, j.chest, 0.9, 9), 5, 5))}</>,
  held: (j) => <Dumbbell c={j.hands[1]} angle={90} />,
  armMuscles: (j, i) => <>{shoulderCap(j, i)}{strip(j.elbows[i], j.hands[i], 0.12, 0.7, 0, 5, 3.5)}</>,
}

const THRUST = { chest: { x: 100, y: 206 }, ankle: 226 }
const hipthrust: Motion = {
  view: 'seite',
  viewBox: '22 128 260 154',
  pose: (t) => {
    // Die Schulterblätter bleiben auf der Bankkante, die Hüfte hebt sich.
    const lean = lerp(-56, -90, t)
    const u = up(lean, LEN.torso)
    const hip = { x: THRUST.chest.x - u.x, y: THRUST.chest.y - u.y }
    const onHip = along(hip, THRUST.chest, 0.06, -15)
    const hand = { x: onHip.x - THRUST.chest.x, y: onHip.y - THRUST.chest.y }
    return {
      hip, lean, head: lerp(-38, -66, t), ankles: ankles(THRUST.ankle),
      hands: [hand, hand], knees: [-1, -1], elbows: [1, 1],
    }
  },
  arrow: [{ x: 262, y: 226 }, { x: 262, y: 172 }],
  alt: 'Hip Thrust von der Seite. Die Schulterblätter liegen auf der Bankkante, das gepolsterte Gewicht auf der Hüfte. Start: Hüfte tief, Knie gebeugt. Ende: Hüfte oben, Oberkörper und Oberschenkel bilden eine waagerechte Linie. Po und Beinrückseite sind hervorgehoben.',
  behind: () => <Bench x1={34} x2={112} top={221} />,
  legMuscles: (j, i) => <>{glute(j, i)}{strip(j.hips[i], j.knees[i], 0.34, 0.84, -5, 5.5, 4)}</>,
  held: (j) => {
    const c = along(j.hip, j.chest, 0, -30)
    return (
      <>
        <path d={limb(along(j.hip, j.chest, 0.12, -14), along(j.hip, j.chest, -0.12, -14), 5, 5)} className="fig-pad" />
        <circle cx={c.x} cy={c.y} r={19} className="fig-gear" /><circle cx={c.x} cy={c.y} r={5} className="fig-gear-dark" />
      </>
    )
  },
}

const rudern: Motion = {
  view: 'seite',
  viewBox: '34 92 262 190',
  pose: (t) => {
    const hip = { x: 118, y: 155 }
    const chest = add(hip, up(82, LEN.torso))
    return {
      hip, lean: 82, head: 74,
      ankles: [{ x: 73, y: 211 }, { x: 106, y: FLOOR - ANKLE }], feet: [172, 0],
      hands: [{ x: 196 - chest.x, y: 214 - chest.y }, lerpP({ x: 0, y: 71 }, { x: -46, y: 13 }, t)],
      knees: [-1, -1], elbows: [1, 1],
    }
  },
  arrow: [{ x: 252, y: 222 }, { x: 226, y: 172 }],
  alt: 'Einarmiges Rudern von der Seite. Eine Hand und ein Knie stützen auf der Bank, der andere Fuß steht am Boden, der Oberkörper ist fast waagerecht. Start: der Arm mit der Hantel hängt gerade nach unten. Ende: die Hantel ist neben der Hüfte, der Ellbogen zeigt nach hinten oben. Rücken und Bizeps sind hervorgehoben.',
  behind: () => <Bench x1={56} x2={216} top={220} />,
  torsoMuscles: (j) => muscle(limb(along(j.hip, j.chest, 0.84, 6), along(j.hip, j.chest, 0.34, 6), 8, 5)),
  held: (j) => <Dumbbell c={j.hands[1]} angle={90} length={42} />,
  armMuscles: (j, i) => (i ? upperArm(j, i, 1.5) : null),
}

const both = (x: number, y: number): Pose['hands'] => [{ x: -x, y }, { x, y }]
const schulter: Motion = {
  view: 'vorne',
  viewBox: '30 -6 260 288',
  pose: (t) => ({
    hip: { x: 160, y: 152.3 }, lean: 0, head: 0, shoulderHalf: 21, hipHalf: 10,
    ankles: [{ x: 143, y: FLOOR - ANKLE }, { x: 177, y: FLOOR - ANKLE }],
    hands: both(lerp(44, 29, t) + 10 * Math.sin(Math.PI * t), lerp(-5, -71, t)), knees: [1, -1], elbows: [-1, 1],
  }),
  arrow: [{ x: 256, y: 92 }, { x: 256, y: 26 }],
  alt: 'Schulterdrücken im Stehen von vorne. Start: die Hanteln auf Schulterhöhe neben den Schultern. Ende: die Arme sind fast gestreckt über dem Kopf. Schultern und Trizeps sind hervorgehoben.',
  held: (j) => <>{j.hands.map((h, i) => <Dumbbell key={i} c={h} angle={90} length={40} />)}</>,
  armMuscles: (j, i) => <>{shoulderCap(j, i)}{upperArm(j, i, 0)}</>,
}

const PULLEY = { x: 58, y: 24 }
const holzhacker: Motion = {
  view: 'vorne',
  viewBox: '26 4 262 278',
  pose: (t) => {
    // Die Hände ziehen in einem Bogen vor dem Körper von oben links nach unten rechts.
    const a = { x: -45, y: -44 }, b = { x: 35, y: 57 }, c = { x: 0, y: 48 }
    const hand = lerpP(lerpP(a, c, t), lerpP(c, b, t), t)
    return {
      hip: { x: lerp(176, 183, t), y: lerp(153, 157, t) }, lean: lerp(-4, 9, t), head: lerp(-4, 6, t),
      shoulderHalf: 13 + 7 * Math.sin(Math.PI * t) - 4 * t, hipHalf: 10 - 2 * t, turn: lerp(-1, 1, t),
      ankles: [{ x: lerp(153, 157, t), y: FLOOR - ANKLE - 7 * t }, { x: 202, y: FLOOR - ANKLE }],
      hands: [hand, hand], straightArms: true, knees: [-1, -1], elbows: [-1, 1],
    }
  },
  arrow: [{ x: 236, y: 60 }, { x: 272, y: 112 }],
  alt: 'Holzhacker am Kabel von vorne, der Kabelturm steht links im Bild. Start: beide Hände oben auf der Turmseite. Ende: die Hände an der gegenüberliegenden Hüfte, der Oberkörper ist gedreht, das Kabel ist als Linie sichtbar. Rumpf und seitlicher Bauch sind hervorgehoben.',
  behind: () => (
    <g className="fig-prop">
      <rect x={38} y={12} width={12} height={FLOOR - 12} /><rect x={32} y={FLOOR - 8} width={44} height={8} rx={3} />
      <rect x={44} y={PULLEY.y - 3} width={14} height={6} />
    </g>
  ),
  torsoMuscles: (j) => ([1, -1] as const).map((d) => (
    <g key={d}>{muscle(limb(along(j.hip, j.chest, 0.5, d * 9), along(j.hip, j.chest, 0.08, d * 11), 5, 6))}</g>
  )),
  held: (j) => (
    <>
      <path d={`M${PULLEY.x} ${PULLEY.y}L${j.hands[0].x} ${j.hands[0].y}`} className="fig-cable" />
      <circle cx={PULLEY.x} cy={PULLEY.y} r={7} className="fig-gear" /><circle cx={PULLEY.x} cy={PULLEY.y} r={2.5} className="fig-gear-dark" />
      <path d={limb(add(j.hands[0], { x: -12, y: 8 }), add(j.hands[0], { x: 12, y: -8 }), 4, 4)} className="fig-gear" />
    </>
  ),
}

export const MOTIONS: Record<string, Motion | undefined> = {
  goblet, klimmzug, liegestuetz, farmer, hipthrust, rudern, schulter, holzhacker,
}
