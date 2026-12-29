import { useCallback, useEffect, useRef, useState } from 'react'
import { OCCASIONS, celebrationFor, pickPhrase, returnCelebration, type Celebration, type Occasion } from './celebrate'
import * as db from './db'
import { newDraft } from './logic'
import { PigeonVisit } from './Pigeon'
import { Checkin } from './screens/Checkin'
import { Course } from './screens/Course'
import { Exercises } from './screens/Exercises'
import { Progress } from './screens/Progress'
import { SettingsScreen } from './screens/Settings'
import { Today } from './screens/Today'
import { Training } from './screens/Training'
import type { AppData, Entry } from './types'
import { useUpdate } from './update'

type Tab = 'heute' | 'checkin' | 'fortschritt' | 'uebungen'
type Screen = Tab | 'training' | 'kurs' | 'einstellungen'

const TABS: { id: Tab; text: string; icon: string }[] = [
  { id: 'heute', text: 'Heute', icon: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z' },
  { id: 'checkin', text: 'Check-in', icon: 'M5 4h14v16H5zM8.5 12.5l2.5 2.5 4.5-5.5' },
  { id: 'fortschritt', text: 'Fortschritt', icon: 'M4 19h16M6 15l4-5 4 3 5-7' },
  { id: 'uebungen', text: 'Übungen', icon: 'M3 12h18M6 7v10M18 7v10M9 9v6M15 9v6' },
]

export interface Actions {
  /** Ändert Einstellungen oder Zwischenstände und speichert sie sofort. */
  set: <K extends keyof Omit<AppData, 'entries'>>(key: K, value: AppData[K]) => void
  save: (entry: Entry, clear?: 'draft' | 'checkinDraft') => Promise<boolean>
  remove: (id: string) => Promise<boolean>
  /** Zeigt die Taube zur Probe, ohne etwas als gefeiert zu merken. Gibt den Namen des Anlasses zurück. */
  testPigeon: () => string
  restore: (entries: Entry[], settings: AppData['settings']) => Promise<boolean>
}

export default function App() {
  const [data, setData] = useState<AppData | null>(null)
  const [screen, setScreen] = useState<Screen>('heute')
  const [problem, setProblem] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [visit, setVisit] = useState<{ occasion: Occasion; phrase: string; id: number } | null>(null)
  const testIndex = useRef(0)
  const update = useUpdate()

  useEffect(() => {
    db.load().then(setData).catch(() => setProblem('Der Speicher lässt sich gerade nicht öffnen. Bitte schließ die App einmal ganz und öffne sie neu.'))
    navigator.storage?.persist?.().catch(() => {})
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [screen])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(t)
  }, [toast])

  /** Führt das Speichern aus und sagt ruhig Bescheid, falls es nicht klappt. */
  const attempt = useCallback(async (work: Promise<unknown>) => {
    try {
      await work
      setProblem(null)
      return true
    } catch {
      setProblem('Das Speichern hat gerade nicht geklappt. Deine Eingaben sind noch da. Bitte versuch es gleich noch einmal.')
      return false
    }
  }, [])

  const celebrate = useCallback((c: Celebration | null, celebrated: string[], last: string | null) => {
    if (!c) return
    const phrase = pickPhrase(c.occasion, last)
    const all = [...celebrated, ...c.keys]
    setVisit({ occasion: c.occasion, phrase, id: Date.now() })
    setData((d) => d && { ...d, celebrated: all, lastPhrase: phrase })
    void attempt(Promise.all([db.setValue('celebrated', all), db.setValue('lastPhrase', phrase)]))
  }, [attempt])

  // Willkommen nach längerer Pause: beim Öffnen und wenn die App aus dem Hintergrund zurückkommt.
  useEffect(() => {
    if (!data) return
    const greet = () => {
      if (document.visibilityState === 'visible') celebrate(returnCelebration(data.entries, data.celebrated), data.celebrated, data.lastPhrase)
    }
    greet()
    document.addEventListener('visibilitychange', greet)
    return () => document.removeEventListener('visibilitychange', greet)
  }, [data, celebrate])

  if (!data) return problem ? <p className="banner">{problem}</p> : null

  const actions: Actions = {
    set(key, value) {
      setData((d) => d && { ...d, [key]: value })
      void attempt(db.setValue(key, value))
    },
    async save(entry, clear) {
      const ok = await attempt(db.saveEntry(entry, clear))
      if (ok) {
        const isNew = !data.entries.some((e) => e.id === entry.id)
        const party = isNew ? celebrationFor(data.entries, entry, data.settings.weeklyGoal, data.celebrated) : null
        setData((d) => d && {
          ...d, entries: [...d.entries.filter((e) => e.id !== entry.id), entry], ...(clear && { [clear]: null }),
        })
        if (party) celebrate(party, data.celebrated, data.lastPhrase)
        else setToast('Gespeichert')
      }
      return ok
    },
    async remove(id) {
      const ok = await attempt(db.deleteEntry(id))
      if (ok) setData((d) => d && { ...d, entries: d.entries.filter((e) => e.id !== id) })
      return ok
    },
    testPigeon() {
      const names = Object.keys(OCCASIONS) as Occasion[]
      const occasion = names[testIndex.current++ % names.length]
      setVisit((v) => ({ occasion, phrase: pickPhrase(occasion, v?.phrase ?? null), id: Date.now() }))
      return OCCASIONS[occasion].name
    },
    async restore(entries, settings) {
      const ok = await attempt(db.replaceAll(entries, settings))
      if (ok) setData((d) => d && { ...d, entries, settings })
      return ok
    },
  }

  const home = () => setScreen('heute')
  const start = (short: boolean) => {
    actions.set('draft', newDraft(data.entries, short))
    setScreen('training')
  }

  return (
    <>
      {problem && <p className="banner" role="status">{problem}</p>}
      {update && <button type="button" className="banner" onClick={update}>Neue Version verfügbar, tippen zum Aktualisieren</button>}

      {screen === 'heute' && (
        <Today data={data} actions={actions} onStart={start} onResume={() => setScreen('training')}
          onCourse={() => setScreen('kurs')} onSettings={() => setScreen('einstellungen')} />
      )}
      {screen === 'training' && data.draft && <Training data={data} draft={data.draft} actions={actions} onClose={home} />}
      {screen === 'kurs' && <Course actions={actions} onClose={home} />}
      {screen === 'checkin' && <Checkin data={data} actions={actions} onClose={home} />}
      {screen === 'fortschritt' && <Progress data={data} actions={actions} />}
      {screen === 'uebungen' && <Exercises />}
      {screen === 'einstellungen' && <SettingsScreen data={data} actions={actions} onClose={home} />}

      {visit && <PigeonVisit key={visit.id} occasion={visit.occasion} phrase={visit.phrase} onDone={() => setVisit(null)} />}
      {toast && <p className="toast" role="status">{toast}</p>}
      {TABS.some((t) => t.id === screen) && (
        <nav>
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-current={t.id === screen ? 'page' : undefined} onClick={() => setScreen(t.id)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.icon} /></svg>
              {t.text}
            </button>
          ))}
        </nav>
      )}
    </>
  )
}
