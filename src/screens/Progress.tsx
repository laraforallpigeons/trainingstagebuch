import { useState } from 'react'
import type { Actions } from '../App'
import { entrySummary, entryTitle, fmtDate } from '../logic'
import { exercise } from '../plan'
import type { AppData, Entry, ExerciseLog, TrainingEntry } from '../types'
import { Confirm, Field, Note, Page, Stepper } from '../ui'
import { CheckinFields } from './Checkin'
import { CourseFields } from './Course'
import { JokerFields } from './JokerFields'
import { Charts, Numbers } from './Stats'
import { LoadField, UnassistedField } from './Training'

export function Progress({ data, actions }: { data: AppData; actions: Actions }) {
  const [open, setOpen] = useState<Entry | null>(null)
  if (open) return <EditEntry entry={open} actions={actions} onClose={() => setOpen(null)} />
  const entries = [...data.entries].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Page title="Fortschritt">
      <Numbers entries={data.entries} />
      {entries.length > 0 && <Charts entries={data.entries} />}
      <h2>Alle Einträge</h2>
      {entries.length === 0 && <p className="muted">Hier erscheint dein erster Eintrag, sobald du etwas gespeichert hast.</p>}
      <ul className="list">
        {entries.map((e) => (
          <li key={e.id}>
            <button type="button" className="list-main" onClick={() => setOpen(e)}>
              <small>{fmtDate(e.date)}</small>
              <b>{entryTitle(e)}</b>
              <small>{entrySummary(e)}</small>
            </button>
          </li>
        ))}
      </ul>
    </Page>
  )
}

function TrainingFields({ entry, onChange }: { entry: TrainingEntry; onChange: (e: TrainingEntry) => void }) {
  const setLog = (log: ExerciseLog) => onChange({ ...entry, exercises: entry.exercises.map((e) => (e.id === log.id ? log : e)) })
  return (
    <>
      {entry.exercises.map((log) => {
        const ex = exercise(log.id)
        return (
          <section key={log.id} className="card">
            <h2>{ex.name}</h2>
            <LoadField log={log} onChange={setLog} />
            {log.sets.map((s, i) => (
              <Field key={i} label={`Satz ${i + 1}`}>
                <Stepper label={`${ex.name}, Satz ${i + 1}`} unit={ex.measure} step={ex.measure === 'm' ? 5 : 1} value={s.reps}
                  onChange={(n) => setLog({ ...log, sets: log.sets.map((x, j) => (j === i ? { ...x, reps: Math.round(n) } : x)) })} />
              </Field>
            ))}
            {ex.kind === 'hilfe' && <UnassistedField log={log} onChange={setLog} />}
          </section>
        )
      })}
      <details open={entry.jokers.length > 0}>
        <summary>Joker</summary>
        <JokerFields jokers={entry.jokers} onChange={(jokers) => onChange({ ...entry, jokers })} />
      </details>
      <Note value={entry.note} onChange={(note) => onChange({ ...entry, note })} />
    </>
  )
}

const dayOf = (iso: string) => new Date(iso).toLocaleDateString('sv-SE')
const today = () => new Date().toLocaleDateString('sv-SE')

function EditEntry({ entry, actions, onClose }: { entry: Entry; actions: Actions; onClose: () => void }) {
  const [value, setValue] = useState(entry)
  const [asking, setAsking] = useState(false)
  return (
    <Page title={entryTitle(entry)} onBack={onClose}
      right={<button type="button" className="quiet" onClick={() => setAsking(true)}>Löschen</button>}>
      <Field label="Datum">
        <input type="date" aria-label="Datum" max={today()} value={dayOf(value.date)} onChange={(e) => {
          if (!e.target.value) return
          const [y, m, d] = e.target.value.split('-').map(Number)
          const date = new Date(value.date)
          date.setFullYear(y, m - 1, d)
          setValue({ ...value, date: date.toISOString() })
        }} />
      </Field>
      {value.type === 'training' && <TrainingFields entry={value} onChange={setValue} />}
      {value.type === 'kurs' && <CourseFields entry={value} onChange={setValue} />}
      {value.type === 'checkin' && <CheckinFields entry={value} onChange={setValue} />}
      <button type="button" className="primary big" onClick={async () => { if (await actions.save(value)) onClose() }}>Änderungen speichern</button>
      {asking && (
        <Confirm title="Eintrag löschen?" text={`${entryTitle(entry)} vom ${fmtDate(entry.date)} wird gelöscht. Das lässt sich nicht rückgängig machen.`}
          yes="Löschen" no="Behalten" onNo={() => setAsking(false)}
          onYes={async () => { setAsking(false); if (await actions.remove(entry.id)) onClose() }} />
      )}
    </Page>
  )
}
