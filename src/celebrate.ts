import { trainings, weekStart } from './logic'
import { exercise } from './plan'
import type { Entry, ExerciseLog } from './types'

/** Anlässe, bei denen die Taube kommt. Der größte steht oben und gewinnt. */
export const OCCASIONS = {
  klimmzug: { name: 'Erster Klimmzug ohne Hilfe', big: true, confetti: true, phrases: ['Du bist oben! Fast wie fliegen!'] },
  woche: { name: 'Wochenziel erreicht', big: true, confetti: true, phrases: ['Wochenziel geschafft! Ab in die Sauna!', 'Ziel erreicht. Ich bin stolz auf dich!'] },
  mehr: { name: 'Einheit über dem Wochenziel', big: true, confetti: false, phrases: ['Noch eine? Da stellen sich mir die Federn auf!'] },
  rekord: { name: 'Neue Bestleistung', big: false, confetti: false, phrases: ['Neuer Rekord! Ich plustere mich für dich auf!'] },
  einheit: { name: 'Einheit gespeichert', big: false, confetti: false, phrases: ['Hast du super gemacht!', 'Du warst da. Das zählt!', 'Gurr! Stark von dir!'] },
  zurueck: { name: 'Rückkehr nach einer Pause', big: false, confetti: false, phrases: ['Schön, dass du wieder da bist!'] },
} as const
export type Occasion = keyof typeof OCCASIONS
const ORDER = Object.keys(OCCASIONS) as Occasion[]

/** Vergleichswert einer Übung: erst Gewicht (oder weniger Hilfe, oder tiefere Stufe), dann Wiederholungen. */
function score(log: ExerciseLog): number {
  const kind = exercise(log.id).kind
  const load = kind === 'stufe' ? (log.level ?? 0) : kind === 'hilfe' ? -(log.weight ?? 0) : (log.weight ?? 0)
  return load * 1000 + Math.max(...log.sets.map((s) => s.reps))
}

/** Bestleistung gilt erst ab dem zweiten Mal, dass eine Übung eingetragen wird. */
function isRecord(before: Entry[], log: ExerciseLog): boolean {
  const old = trainings(before).flatMap((t) => t.exercises.filter((e) => e.id === log.id))
  const scored = old.filter((e) => e.sets.length > 0)
  if (log.sets.length > 0 && scored.length > 0 && score(log) > Math.max(...scored.map(score))) return true
  const free = old.map((e) => e.unassisted ?? 0).filter((n) => n > 0)
  return free.length > 0 && (log.unassisted ?? 0) > Math.max(...free)
}

export interface Celebration { occasion: Occasion; keys: string[] }

/** Prüft nach dem Speichern, was es zu feiern gibt. Bei mehreren Anlässen nur den größten. */
export function celebrationFor(before: Entry[], entry: Entry, goal: number, done: string[]): Celebration | null {
  if (entry.type === 'checkin') return null
  const found = new Map<Occasion, string>([['einheit', `einheit:${entry.id}`]])

  const week = weekStart(new Date(entry.date))
  const end = new Date(week.getFullYear(), week.getMonth(), week.getDate() + 7)
  const count = 1 + before.filter((e) => e.type !== 'checkin' && new Date(e.date) >= week && new Date(e.date) < end).length
  const weekKey = week.toLocaleDateString('sv-SE')
  if (count === goal) found.set('woche', `woche:${weekKey}`)
  if (count > goal) found.set('mehr', `mehr:${weekKey}:${count}`)

  if (entry.type === 'training') {
    if (entry.exercises.some((e) => isRecord(before, e))) found.set('rekord', `rekord:${entry.id}`)
    const had = trainings(before).some((t) => t.exercises.some((e) => (e.unassisted ?? 0) > 0))
    if (!had && entry.exercises.some((e) => (e.unassisted ?? 0) > 0)) found.set('klimmzug', 'klimmzug')
  }
  const occasion = ORDER.find((o) => found.has(o) && !done.includes(found.get(o)!))
  return occasion ? { occasion, keys: [...found.values()] } : null
}

/** Begrüßung, wenn die letzte Einheit mehr als 10 Tage her ist. */
export function returnCelebration(entries: Entry[], done: string[], now = new Date()): Celebration | null {
  const last = entries.filter((e) => e.type !== 'checkin').sort((a, b) => a.date.localeCompare(b.date)).at(-1)
  if (!last || now.getTime() - new Date(last.date).getTime() <= 10 * 86_400_000) return null
  const key = `zurueck:${last.id}`
  return done.includes(key) ? null : { occasion: 'zurueck', keys: [key] }
}

/** Zufälliger Spruch, nie zweimal hintereinander derselbe (außer es gibt nur einen). */
export function pickPhrase(occasion: Occasion, last: string | null): string {
  const all: readonly string[] = OCCASIONS[occasion].phrases
  const fresh = all.filter((p) => p !== last)
  const from = fresh.length ? fresh : all
  return from[Math.floor(Math.random() * from.length)]
}
