export type Unit = 'A' | 'B'

export interface SetLog { reps: number; done: boolean }

export interface ExerciseLog {
  id: string
  /** Gewicht in kg, bei Klimmzügen die Unterstützung in kg, bei Liegestützen null */
  weight: number | null
  /** Nur Liegestütze: 0 hoch erhöht, 1 leicht erhöht, 2 am Boden */
  level: number | null
  sets: SetLog[]
  /** Wie viele Sätze geplant waren. Nötig für den Gewichtsvorschlag. */
  planned: number
  /** Nur Klimmzüge: Klimmzüge ohne Hilfe, null = nicht eingetragen */
  unassisted: number | null
}

export interface JokerLog { id: string; values: Record<string, number | null> }

interface Base { id: string; /** ISO-Zeitpunkt */ date: string; note: string }
export interface TrainingEntry extends Base {
  type: 'training'; unit: Unit; short: boolean; exercises: ExerciseLog[]; jokers: JokerLog[]
}
export interface CourseEntry extends Base { type: 'kurs'; name: string; minutes: number | null }
export interface CheckinEntry extends Base {
  type: 'checkin'
  weight: number | null; waist: number | null; hip: number | null; arm: number | null
  energy: number | null; mood: number | null
}
export type Entry = TrainingEntry | CourseEntry | CheckinEntry

export interface Settings { restSeconds: number; weeklyGoal: number }

/** Laufendes Training, wird nach jedem Tippen gespeichert. */
export interface Draft {
  unit: Unit; short: boolean; startedAt: string
  /** 0 = Aufwärmen, 1..n = Übungen, n+1 = Abschluss */
  step: number
  exercises: ExerciseLog[]; jokers: JokerLog[]; note: string
  /** Ende der laufenden Pause in ms, null = keine Pause */
  restEndsAt: number | null
}

export interface AppData {
  entries: Entry[]
  settings: Settings
  draft: Draft | null
  checkinDraft: CheckinEntry | null
  lastBackup: string | null
  backupSnoozedUntil: string | null
  /** Schon gefeierte Anlässe, damit jeder nur einmal gefeiert wird */
  celebrated: string[]
  /** Zuletzt gezeigter Taubenspruch */
  lastPhrase: string | null
}
