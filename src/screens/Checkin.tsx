import type { Actions } from '../App'
import { fmt, fmtDate, newId } from '../logic'
import type { AppData, CheckinEntry } from '../types'
import { Choice, Field, Note, NumberInput, Page } from '../ui'

const MEASURES = [
  { key: 'waist', label: 'Bauchumfang', unit: 'cm' },
  { key: 'hip', label: 'Hüftumfang', unit: 'cm' },
  { key: 'arm', label: 'Oberarmumfang', unit: 'cm' },
  { key: 'weight', label: 'Körpergewicht', unit: 'kg' },
] as const
const SCALE = [1, 2, 3, 4, 5].map((value) => ({ value, text: String(value) }))

export function CheckinFields({ entry, onChange, previous = [] }: {
  entry: CheckinEntry; onChange: (e: CheckinEntry) => void; previous?: CheckinEntry[]
}) {
  return (
    <>
      {MEASURES.map(({ key, label, unit }) => {
        const last = previous.find((p) => p[key] !== null)?.[key]
        return (
          <Field key={key} label={label} hint={last != null ? `zuletzt ${fmt(last)} ${unit}` : undefined}>
            <div className="measure">
              <NumberInput label={`${label} in ${unit}`} value={entry[key]} onChange={(n) => onChange({ ...entry, [key]: n })} />
              <span>{unit}</span>
            </div>
          </Field>
        )
      })}
      <Field label="Energie" hint="1 wenig, 5 viel">
        <Choice label="Energie" options={SCALE} value={entry.energy} onChange={(v) => onChange({ ...entry, energy: v === entry.energy ? null : v })} />
      </Field>
      <Field label="Stimmung" hint="1 mies, 5 prima">
        <Choice label="Stimmung" options={SCALE} value={entry.mood} onChange={(v) => onChange({ ...entry, mood: v === entry.mood ? null : v })} />
      </Field>
      <Note value={entry.note} onChange={(note) => onChange({ ...entry, note })} />
    </>
  )
}

const fresh = (): CheckinEntry => ({
  id: newId(), type: 'checkin', date: '', note: '', weight: null, waist: null, hip: null, arm: null, energy: null, mood: null,
})

export function Checkin({ data, actions, onClose }: { data: AppData; actions: Actions; onClose: () => void }) {
  const entry = data.checkinDraft ?? fresh()
  const previous = data.entries.filter((e) => e.type === 'checkin').sort((a, b) => b.date.localeCompare(a.date))
  const empty = !entry.note.trim() && [entry.weight, entry.waist, entry.hip, entry.arm, entry.energy, entry.mood].every((v) => v === null)
  return (
    <Page title="Check-in">
      <p className="muted">Etwa einmal pro Woche reicht. Miss immer zur gleichen Tageszeit. Alles ist freiwillig.</p>
      {previous[0] && <p className="muted">Zuletzt: {fmtDate(previous[0].date)}</p>}
      <CheckinFields entry={entry} previous={previous} onChange={(e) => actions.set('checkinDraft', e)} />
      <button type="button" className="primary big" disabled={empty} onClick={async () => {
        if (await actions.save({ ...entry, note: entry.note.trim(), date: new Date().toISOString() }, 'checkinDraft')) onClose()
      }}>Speichern</button>
    </Page>
  )
}
