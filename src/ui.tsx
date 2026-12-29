import { useEffect, useRef, useState, type ReactNode } from 'react'
import { fmt } from './logic'

const parse = (s: string) => {
  const n = Number(s.trim().replace(',', '.'))
  return s.trim() === '' || !Number.isFinite(n) || n < 0 ? null : n
}

/** Zahlenfeld mit deutscher Kommaschreibweise und Zahlentastatur. */
export function NumberInput({ value, onChange, label, placeholder, max = 999 }: {
  value: number | null; onChange: (n: number | null) => void; label: string; placeholder?: string; max?: number
}) {
  const [text, setText] = useState<string | null>(null)
  return (
    <input
      type="text" inputMode="decimal" autoComplete="off" aria-label={label} placeholder={placeholder}
      value={text ?? (value === null ? '' : fmt(value))}
      onFocus={(e) => { setText(value === null ? '' : fmt(value)); e.target.select() }}
      onChange={(e) => {
        setText(e.target.value)
        const n = parse(e.target.value)
        onChange(n === null ? null : Math.min(max, n))
      }}
      onBlur={() => setText(null)}
    />
  )
}

export function Stepper({ value, onChange, label, step, unit, start = 0, max = 999 }: {
  value: number | null; onChange: (n: number) => void; label: string; step: number; unit?: string
  /** Wert beim ersten Tippen, wenn noch nichts eingetragen ist */
  start?: number; max?: number
}) {
  const move = (dir: number) =>
    onChange(value === null ? start : Math.min(max, Math.max(0, Math.round((value + dir * step) * 100) / 100)))
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`${label} weniger`} onClick={() => move(-1)}>−</button>
      <div className="stepper-value">
        <NumberInput value={value} onChange={(n) => onChange(n ?? 0)} label={label} max={max} placeholder="0" />
        {unit && <span>{unit}</span>}
      </div>
      <button type="button" aria-label={`${label} mehr`} onClick={() => move(1)}>+</button>
    </div>
  )
}

export function Choice<T extends string | number>({ label, options, value, onChange }: {
  label: string; options: { value: T; text: string }[]; value: T | null; onChange: (v: T) => void
}) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.text}</button>
      ))}
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="field">
      <div className="field-label">{label}{hint && <small>{hint}</small>}</div>
      {children}
    </div>
  )
}

export function Note({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  return (
    <Field label="Notiz" hint="wenn du magst">
      <textarea rows={3} aria-label="Notiz" value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}

/** Ganzer Bildschirm mit Kopfzeile und fester Hauptaktion unten. */
export function Page({ title, onBack, backText = 'Zurück', right, footer, children }: {
  title: string; onBack?: () => void; backText?: string; right?: ReactNode; footer?: ReactNode; children: ReactNode
}) {
  return (
    <div className="page">
      <header>
        {onBack ? <button type="button" className="quiet" onClick={onBack}>{backText}</button> : <span />}
        {right}
      </header>
      <main>
        <h1>{title}</h1>
        {children}
      </main>
      {footer && <footer>{footer}</footer>}
    </div>
  )
}

export function Confirm({ title, text, yes, no = 'Abbrechen', onYes, onNo }: {
  title: string; text: string; yes: string; no?: string; onYes: () => void; onNo: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onNo() }}>
      <h2>{title}</h2>
      <p>{text}</p>
      <button type="button" className="primary" onClick={onYes}>{yes}</button>
      <button type="button" className="secondary" onClick={onNo}>{no}</button>
    </dialog>
  )
}
