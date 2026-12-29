import type { Unit } from './types'

export interface Exercise {
  id: string; name: string; unit: Unit
  min: number; max: number; measure: 'Wdh.' | 'm'
  perSide?: boolean
  kind: 'gewicht' | 'hilfe' | 'stufe'
  weightLabel: string
  /** Vorsichtiger Startwert beim allerersten Mal */
  startWeight: number
  /** Schrittweite der Plus- und Minus-Knöpfe */
  step: number
  /** So viel mehr (oder bei Klimmzügen weniger Hilfe) schlägt die App vor */
  increase: number
  muscles: string; how: string; watch?: string; cue?: string; mistake: string
}

export const LEVELS = ['hoch erhöht', 'leicht erhöht', 'am Boden']

export const EXERCISES: Exercise[] = [
  {
    id: 'goblet', name: 'Goblet Squat', unit: 'A', min: 8, max: 12, measure: 'Wdh.', kind: 'gewicht',
    weightLabel: 'Gewicht', startWeight: 8, step: 1, increase: 2,
    muscles: 'Beine, Po, Rumpf',
    how: 'Kurzhantel senkrecht vor der Brust halten, Füße etwa schulterbreit, Zehen leicht nach außen. Tief absenken, dann hochdrücken.',
    watch: 'Knie folgen den Zehen, Rücken neutral, Fersen am Boden.',
    mistake: 'Knie fallen nach innen, Fersen heben ab.',
  },
  {
    id: 'klimmzug', name: 'Unterstützte Klimmzüge', unit: 'A', min: 6, max: 8, measure: 'Wdh.', kind: 'hilfe',
    weightLabel: 'Unterstützung', startWeight: 30, step: 2.5, increase: 2.5,
    muscles: 'Rücken, Bizeps',
    how: 'Knie oder Füße auf das Polster. Erst Schulterblätter nach unten ziehen, dann Ellbogen Richtung Rippen, bis das Kinn über der Stange ist. Langsam ablassen.',
    mistake: 'Schwung holen, Schultern zu den Ohren ziehen.',
  },
  {
    id: 'liegestuetz', name: 'Liegestütze', unit: 'A', min: 8, max: 12, measure: 'Wdh.', kind: 'stufe',
    weightLabel: 'Höhe der Hände', startWeight: 0, step: 1, increase: 1,
    muscles: 'Brust, Trizeps, Rumpf',
    how: 'Hände etwas breiter als die Schultern, zum Einstieg erhöht auf einer Bank. Brust zur Bank senken, dann hochdrücken.',
    watch: 'Körper bildet eine Linie, Ellbogen ca. 45 Grad zum Körper.',
    mistake: 'Hüfte hängt durch, Ellbogen stehen seitlich ab.',
  },
  {
    id: 'farmer', name: 'Farmer’s Walk', unit: 'A', min: 30, max: 40, measure: 'm', kind: 'gewicht',
    weightLabel: 'Gewicht pro Hand', startWeight: 10, step: 1, increase: 2,
    muscles: 'Griffkraft, Rumpf, Schultergürtel',
    how: 'Zwei schwere Kurzhanteln seitlich tragen und mit kleinen Schritten gehen.',
    watch: 'Aufrecht bleiben, Schultern tief, ruhig atmen.',
    mistake: 'Zur Seite kippen, Schultern hochziehen.',
  },
  {
    id: 'hipthrust', name: 'Hip Thrust', unit: 'B', min: 10, max: 12, measure: 'Wdh.', kind: 'gewicht',
    weightLabel: 'Gewicht', startWeight: 20, step: 2.5, increase: 5,
    muscles: 'Po, Beinrückseite',
    how: 'Schulterblätter auf der Bankkante, Gewicht gepolstert auf der Hüfte, Füße hüftbreit. Hüfte strecken, oben kurz halten, langsam senken.',
    watch: 'Oben bilden Oberkörper und Oberschenkel eine Linie, Schienbeine etwa senkrecht.',
    mistake: 'Hohlkreuz am höchsten Punkt.',
  },
  {
    id: 'rudern', name: 'Einarmiges Rudern', unit: 'B', min: 8, max: 10, measure: 'Wdh.', perSide: true, kind: 'gewicht',
    weightLabel: 'Gewicht', startWeight: 8, step: 1, increase: 2,
    muscles: 'Rücken, Bizeps',
    how: 'Eine Hand und das Knie derselben Seite auf die Bank, der andere Fuß steht am Boden. Hantel mit gestrecktem Arm hängen lassen, dann nah am Körper Richtung Hüfte ziehen.',
    watch: 'Oberkörper fast waagerecht wie eine Tischplatte.',
    cue: 'Wie einen Rasenmäher anziehen.',
    mistake: 'Schwung holen, Brustkorb zur Seite aufdrehen.',
  },
  {
    id: 'schulter', name: 'Schulterdrücken im Stehen', unit: 'B', min: 8, max: 12, measure: 'Wdh.', kind: 'gewicht',
    weightLabel: 'Gewicht pro Hand', startWeight: 4, step: 1, increase: 1,
    muscles: 'Schultern, Trizeps',
    how: 'Hanteln neben den Schultern, Handflächen nach vorne. Gerade nach oben drücken, langsam zurück auf Schulterhöhe.',
    watch: 'Bauch und Po anspannen, Ellbogen leicht vor dem Körper.',
    cue: 'Wie etwas in ein hohes Regal stellen.',
    mistake: 'Nach hinten lehnen, Hohlkreuz.',
  },
  {
    id: 'holzhacker', name: 'Holzhacker am Kabel', unit: 'B', min: 8, max: 10, measure: 'Wdh.', perSide: true, kind: 'gewicht',
    weightLabel: 'Gewicht', startWeight: 10, step: 2.5, increase: 2.5,
    muscles: 'Rumpfrotation, seitlicher Bauch',
    how: 'Kabel über Kopfhöhe einstellen, seitlich zum Turm stehen. Griff mit beiden Händen fassen und schräg zur gegenüberliegenden Hüfte ziehen, langsam zurück.',
    watch: 'Arme fast gestreckt, Drehung aus Brustkorb und Hüfte, die Ferse auf der Turmseite darf mitdrehen.',
    cue: 'Wie eine Axt schräg nach unten führen.',
    mistake: 'Nur mit den Armen ziehen.',
  },
]

export const exercise = (id: string) => EXERCISES.find((e) => e.id === id)!

export interface JokerField { key: string; label: string; unit: string; step: number; start: number }
const kg = { key: 'kg', label: 'Gewicht', unit: 'kg' }
const reps = { key: 'wdh', label: 'Wiederholungen', unit: 'Wdh.', step: 1, start: 10 }
const minutes = { key: 'min', label: 'Dauer', unit: 'Min.', step: 1, start: 10 }

export const JOKERS: { id: string; name: string; fields: JokerField[] }[] = [
  { id: 'curls', name: 'Bizepscurls', fields: [{ ...kg, step: 1, start: 5 }, reps] },
  { id: 'trizeps', name: 'Trizepsdrücken am Kabel', fields: [{ ...kg, step: 2.5, start: 10 }, reps] },
  { id: 'plank', name: 'Plank', fields: [{ key: 'sek', label: 'Dauer', unit: 'Sek.', step: 5, start: 30 }] },
  { id: 'ruder', name: 'Rudergerät', fields: [minutes] },
  { id: 'laufband', name: 'Laufband mit Steigung', fields: [minutes, { key: 'steigung', label: 'Steigung', unit: '%', step: 1, start: 5 }] },
]
