/**
 * Körperbau der Figur. Alle Übungen nutzen dieselben Maße.
 * Eine Pose nennt nur Hüfte, Oberkörperneigung, Hände und Fußgelenke. Knie und Ellbogen werden
 * daraus berechnet. So bleiben Gliedmaßen immer gleich lang und Füße und Hände an ihrem Platz.
 */
export interface P { x: number; y: number }
export type Pair = [P, P]

export const FLOOR = 270
export const ANKLE = 9
export const LEN = { torso: 68, neck: 13, head: 15, upperArm: 38, forearm: 35, thigh: 56, shin: 54 }

export interface Pose {
  hip: P
  /** Neigung des Oberkörpers in Grad, 0 = aufrecht, positiv = nach rechts */
  lean: number
  /** Neigung des Kopfes in Grad */
  head: number
  /** Halbe Breite von Schultern und Hüfte. 0 in der Seitenansicht. */
  shoulderHalf?: number
  hipHalf?: number
  /** Index 0 = hintere (ferne) Seite, 1 = vordere (nahe) Seite */
  ankles: Pair
  /** Hände relativ zur Schultermitte */
  hands: Pair
  /** Drehung der Füße in Grad (nur Seitenansicht), 0 = flach am Boden, 90 = Zehen nach unten */
  feet?: [number, number]
  /** Verkürzt den Unterschenkel, wenn er zur Kamera zeigt (Knien, Ansicht von hinten) */
  shinScale?: number
  /** Arme bleiben gestreckt und wirken kürzer, wenn sie zur Kamera zeigen */
  straightArms?: boolean
  /** Kopf dreht sich zur Seite: -1 links, 1 rechts (nur Vorderansicht) */
  turn?: number
  /** Richtung, in die das Gelenk knickt: 1 oder -1 */
  knees: [number, number]
  elbows: [number, number]
}

export interface Joints {
  neck: P; head: P; chest: P; hip: P
  shoulders: Pair; elbows: Pair; hands: Pair; hips: Pair; knees: Pair; ankles: Pair
  lean: number
  headAngle: number
  turn: number
  feet: [number, number]
}

export const add = (a: P, b: P): P => ({ x: a.x + b.x, y: a.y + b.y })
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const lerpP = (a: P, b: P, t: number): P => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) })
export const pair = (f: (i: 0 | 1) => P): Pair => [f(0), f(1)]
/** Punkt in Richtung "oben", um deg Grad geneigt */
export const up = (deg: number, len: number): P => ({
  x: Math.sin((deg * Math.PI) / 180) * len, y: -Math.cos((deg * Math.PI) / 180) * len,
})

export function mix(a: Pose, b: Pose, t: number): Pose {
  return {
    ...a,
    hip: lerpP(a.hip, b.hip, t), lean: lerp(a.lean, b.lean, t), head: lerp(a.head, b.head, t),
    shoulderHalf: lerp(a.shoulderHalf ?? 0, b.shoulderHalf ?? 0, t), hipHalf: lerp(a.hipHalf ?? 0, b.hipHalf ?? 0, t),
    turn: lerp(a.turn ?? 0, b.turn ?? 0, t),
    ankles: pair((i) => lerpP(a.ankles[i], b.ankles[i], t)), hands: pair((i) => lerpP(a.hands[i], b.hands[i], t)),
  }
}

/** Mittleres Gelenk zwischen a und b bei festen Längen. */
function bend(a: P, b: P, l1: number, l2: number, side: number): P {
  const dx = b.x - a.x, dy = b.y - a.y
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01) || 0.01
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side
  return { x: a.x + (dx * along - dy * off) / d, y: a.y + (dy * along + dx * off) / d }
}

export function joints(p: Pose): Joints {
  const chest = add(p.hip, up(p.lean, LEN.torso))
  const neck = add(chest, up(p.lean, 4))
  const sh = p.shoulderHalf ?? 0, hh = p.hipHalf ?? 0
  const shoulders = pair((i) => ({ x: chest.x + (i ? sh : -sh), y: chest.y }))
  const hips = pair((i) => ({ x: p.hip.x + (i ? hh : -hh), y: p.hip.y }))
  const hands = pair((i) => add(chest, p.hands[i]))
  return {
    lean: p.lean, headAngle: p.head, turn: p.turn ?? 0, feet: p.feet ?? [0, 0], hip: p.hip, chest, neck, shoulders, hips, hands, ankles: p.ankles,
    head: add(chest, up(p.head, LEN.neck + LEN.head)),
    elbows: pair((i) => {
      const reach = Math.hypot(hands[i].x - shoulders[i].x, hands[i].y - shoulders[i].y)
      const k = p.straightArms ? Math.min(1, (reach * 1.015) / (LEN.upperArm + LEN.forearm)) : 1
      return bend(shoulders[i], hands[i], LEN.upperArm * k, LEN.forearm * k, p.elbows[i])
    }),
    knees: pair((i) => bend(hips[i], p.ankles[i], LEN.thigh, LEN.shin * (p.shinScale ?? 1), p.knees[i])),
  }
}

/** Rundes Körperteil zwischen zwei Punkten, das sich von Radius r1 zu r2 verjüngt. */
export function limb(a: P, b: P, r1: number, r2: number): string {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01
  const base = Math.atan2(dy, dx), open = Math.acos(Math.max(-1, Math.min(1, (r1 - r2) / d)))
  const at = (c: P, r: number, w: number) => `${(c.x + Math.cos(w) * r).toFixed(2)} ${(c.y + Math.sin(w) * r).toFixed(2)}`
  return `M${at(a, r1, base + open)}A${r1} ${r1} 0 ${open < Math.PI / 2 ? 1 : 0} 1 ${at(a, r1, base - open)}` +
    `L${at(b, r2, base - open)}A${r2} ${r2} 0 0 1 ${at(b, r2, base + open)}Z`
}

/** Punkt auf der Strecke a nach b, seitlich um off verschoben (positiv = links der Laufrichtung a nach b). */
export function along(a: P, b: P, t: number, off = 0): P {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 0.01
  return { x: lerp(a.x, b.x, t) + ((b.y - a.y) / d) * off, y: lerp(a.y, b.y, t) - ((b.x - a.x) / d) * off }
}

/** Weiche geschlossene Form durch mehrere Punkte. */
export function blob(points: P[]): string {
  const mid = (a: P, b: P) => `${((a.x + b.x) / 2).toFixed(2)} ${((a.y + b.y) / 2).toFixed(2)}`
  const n = points.length
  return `M${mid(points[n - 1], points[0])}` +
    points.map((p, i) => `Q${p.x.toFixed(2)} ${p.y.toFixed(2)} ${mid(p, points[(i + 1) % n])}`).join('') + 'Z'
}

/** Dreht einen Versatz um deg Grad im Uhrzeigersinn. */
export function turnBy(p: P, deg: number): P {
  const r = (deg * Math.PI) / 180
  return { x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r) }
}
