import { EXERCISES, LEVELS, exercise, type Exercise } from './plan'
import type { AppData, Draft, Entry, ExerciseLog, TrainingEntry, Unit } from './types'

const DAY = 86_400_000
const byDate = (a: Entry, b: Entry) => a.date.localeCompare(b.date)

export const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 })
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

export function trainings(entries: Entry[]): TrainingEntry[] {
  return entries.filter((e): e is TrainingEntry => e.type === 'training').sort(byDate)
}

/** A und B wechseln sich ab, gezählt ab der zuletzt gespeicherten Einheit. */
export function nextUnit(entries: Entry[]): Unit {
  return trainings(entries).at(-1)?.unit === 'A' ? 'B' : 'A'
}

/** Montag 0 Uhr der Woche, in der das Datum liegt. */
export function weekStart(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))
}

/** Einheiten in dieser Woche. Kurze Einheiten und Kurse zählen voll. */
export function unitsThisWeek(entries: Entry[], now = new Date()): number {
  const from = weekStart(now)
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7)
  return entries.filter((e) => e.type !== 'checkin' && new Date(e.date) >= from && new Date(e.date) < to).length
}

/** In den ersten 14 Tagen ab der ersten Einheit 2 Sätze, danach 3. */
export function plannedSets(entries: Entry[], now = new Date()): number {
  const first = trainings(entries)[0]
  return !first || now.getTime() - new Date(first.date).getTime() < 14 * DAY ? 2 : 3
}

export function lastLog(id: string, entries: Entry[]): ExerciseLog | undefined {
  for (const t of trainings(entries).reverse()) {
    const log = t.exercises.find((e) => e.id === id && e.sets.length > 0)
    if (log) return log
  }
}

export function loadText(ex: Exercise, log: ExerciseLog): string {
  if (ex.kind === 'stufe') return LEVELS[log.level ?? 0]
  return ex.kind === 'hilfe' ? `${fmt(log.weight ?? 0)} kg Hilfe` : `${fmt(log.weight ?? 0)} kg`
}

export const setsText = (ex: Exercise, log: ExerciseLog) =>
  `${log.sets.map((s) => s.reps).join(', ')} ${ex.measure}`

const reachedTop = (ex: Exercise, log: ExerciseLog) =>
  log.sets.length >= log.planned && log.sets.every((s) => s.reps >= ex.max)

/** Füllt eine Übung mit den Werten vom letzten Mal vor und steigert, wenn überall das obere Ende geschafft war. */
export function prefill(ex: Exercise, entries: Entry[], sets: number): { log: ExerciseLog; hint: string | null } {
  const last = lastLog(ex.id, entries)
  let weight: number | null = ex.kind === 'stufe' ? null : (last?.weight ?? ex.startWeight)
  let level: number | null = ex.kind === 'stufe' ? (last?.level ?? 0) : null
  let hint: string | null = null
  if (last && reachedTop(ex, last)) {
    if (ex.kind === 'gewicht') {
      weight = (weight ?? 0) + ex.increase
      hint = `Letztes Mal alles geschafft. Vorschlag: ${fmt(weight)} kg.`
    } else if (ex.kind === 'hilfe' && weight! > 0) {
      weight = Math.max(0, weight! - ex.increase)
      hint = `Letztes Mal alles geschafft. Vorschlag: nur noch ${fmt(weight)} kg Hilfe.`
    } else if (ex.kind === 'stufe' && level! < 2) {
      level = level! + 1
      hint = `Letztes Mal alles geschafft. Vorschlag: ${LEVELS[level]}.`
    }
  }
  const repsFor = (i: number) => (hint || !last ? ex.min : (last.sets[i] ?? last.sets.at(-1)!).reps)
  return {
    hint,
    log: {
      id: ex.id, weight, level, planned: sets, unassisted: null,
      sets: Array.from({ length: sets }, (_, i) => ({ reps: repsFor(i), done: false })),
    },
  }
}

export function newDraft(entries: Entry[], short: boolean): Draft {
  const unit = nextUnit(entries)
  const list = EXERCISES.filter((e) => e.unit === unit).slice(0, short ? 2 : 4)
  const sets = plannedSets(entries)
  return {
    unit, short, startedAt: new Date().toISOString(), step: 0, note: '', jokers: [], restEndsAt: null,
    exercises: list.map((e) => prefill(e, entries, sets).log),
  }
}

/** Übernimmt nur, was wirklich abgehakt oder eingetragen wurde. */
export function finishDraft(d: Draft): TrainingEntry {
  return {
    id: newId(), type: 'training', date: new Date().toISOString(), unit: d.unit, short: d.short,
    note: d.note.trim(), jokers: d.jokers,
    exercises: d.exercises
      .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
      .filter((e) => e.sets.length > 0 || e.unassisted !== null),
  }
}

/** Dezente Erinnerung, wenn die letzte Sicherung (oder der erste Eintrag) 4 Wochen her ist. */
export function backupDue(data: AppData, now = new Date()): boolean {
  const since = data.lastBackup ?? [...data.entries].sort(byDate)[0]?.date
  if (!since || (data.backupSnoozedUntil && now.toISOString() < data.backupSnoozedUntil)) return false
  return now.getTime() - new Date(since).getTime() >= 28 * DAY
}

export function entryTitle(e: Entry): string {
  if (e.type === 'training') return `Einheit ${e.unit}${e.short ? ' (kurz)' : ''}`
  return e.type === 'kurs' ? e.name : 'Check-in'
}

export function entrySummary(e: Entry): string {
  const parts: string[] = []
  if (e.type === 'training') e.exercises.forEach((l) => parts.push(exercise(l.id).name))
  if (e.type === 'kurs' && e.minutes) parts.push(`${fmt(e.minutes)} Minuten`)
  if (e.type === 'checkin') {
    if (e.waist !== null) parts.push(`Bauch ${fmt(e.waist)} cm`)
    if (e.hip !== null) parts.push(`Hüfte ${fmt(e.hip)} cm`)
    if (e.arm !== null) parts.push(`Oberarm ${fmt(e.arm)} cm`)
    if (e.weight !== null) parts.push(`${fmt(e.weight)} kg`)
    if (e.energy !== null) parts.push(`Energie ${e.energy}`)
    if (e.mood !== null) parts.push(`Stimmung ${e.mood}`)
  }
  return parts.join(', ')
}
