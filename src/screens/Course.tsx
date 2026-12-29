import { useState } from 'react'
import type { Actions } from '../App'
import { newId } from '../logic'
import type { CourseEntry } from '../types'
import { Field, Note, Page, Stepper } from '../ui'

export function CourseFields({ entry, onChange }: { entry: CourseEntry; onChange: (e: CourseEntry) => void }) {
  return (
    <>
      <Field label="Name">
        <input type="text" aria-label="Name" placeholder="z. B. Yoga" value={entry.name} onChange={(e) => onChange({ ...entry, name: e.target.value })} />
      </Field>
      <Field label="Dauer">
        <Stepper label="Dauer" unit="Min." step={5} start={60} value={entry.minutes} onChange={(minutes) => onChange({ ...entry, minutes })} />
      </Field>
      <Note value={entry.note} onChange={(note) => onChange({ ...entry, note })} />
    </>
  )
}

// Auch der Kurs wird sofort zwischengespeichert, falls die App zwischendurch zugeht.
const KEY = 'kurs-entwurf'
const fresh = (): CourseEntry => ({ id: newId(), type: 'kurs', date: '', name: '', minutes: 60, note: '' })
function stored(): CourseEntry {
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return fresh() }
}

export function Course({ actions, onClose }: { actions: Actions; onClose: () => void }) {
  const [entry, setEntry] = useState(stored)
  return (
    <Page title="Kurs eintragen" onBack={onClose} footer={
      <button type="button" className="primary big" onClick={async () => {
        const ok = await actions.save({ ...entry, name: entry.name.trim() || 'Kurs', note: entry.note.trim(), date: new Date().toISOString() })
        if (ok) { localStorage.removeItem(KEY); onClose() }
      }}>Speichern</button>
    }>
      <CourseFields entry={entry} onChange={(e) => { setEntry(e); localStorage.setItem(KEY, JSON.stringify(e)) }} />
    </Page>
  )
}
