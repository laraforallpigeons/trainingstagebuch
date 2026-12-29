import { JOKERS } from '../plan'
import type { JokerLog } from '../types'
import { Field, Stepper } from '../ui'

export function JokerFields({ jokers, onChange }: { jokers: JokerLog[]; onChange: (j: JokerLog[]) => void }) {
  return (
    <div className="jokers">
      {JOKERS.map((j) => {
        const log = jokers.find((l) => l.id === j.id)
        return (
          <div key={j.id}>
            <button type="button" className="toggle" aria-pressed={!!log} onClick={() => onChange(
              log ? jokers.filter((l) => l !== log) : [...jokers, { id: j.id, values: Object.fromEntries(j.fields.map((f) => [f.key, f.start])) }],
            )}>{j.name}</button>
            {log && j.fields.map((f) => (
              <Field key={f.key} label={f.label}>
                <Stepper label={`${j.name}, ${f.label}`} unit={f.unit} step={f.step} value={log.values[f.key] ?? null} start={f.start}
                  onChange={(n) => onChange(jokers.map((l) => (l === log ? { ...l, values: { ...l.values, [f.key]: n } } : l)))} />
              </Field>
            ))}
          </div>
        )
      })}
    </div>
  )
}
