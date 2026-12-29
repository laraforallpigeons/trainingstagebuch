import { useState } from 'react'
import { fmt, loadText, setsText, trainings, unitsThisWeek } from '../logic'
import { EXERCISES, LEVELS, exercise } from '../plan'
import type { CheckinEntry, Entry } from '../types'
import { Choice } from '../ui'
import { Chart, type Series } from './Chart'

const checkins = (entries: Entry[]) =>
  entries.filter((e): e is CheckinEntry => e.type === 'checkin').sort((a, b) => a.date.localeCompare(b.date))

type Key = 'waist' | 'hip' | 'arm' | 'weight' | 'energy' | 'mood'
const series = (entries: Entry[], key: Key, name: string, unit?: string): Series => ({
  name, unit, points: checkins(entries).filter((c) => c[key] !== null).map((c) => ({ date: c.date, value: c[key]! })),
})

export function Numbers({ entries }: { entries: Entry[] }) {
  const waist = series(entries, 'waist', 'Bauch').points
  const change = waist.length > 1 ? Math.round((waist.at(-1)!.value - waist[0].value) * 10) / 10 : null
  const free = Math.max(0, ...trainings(entries).flatMap((t) => t.exercises.map((e) => e.unassisted ?? 0)))
  const tiles = [
    { label: 'Einheiten gesamt', value: String(entries.filter((e) => e.type !== 'checkin').length) },
    { label: 'Diese Woche', value: String(unitsThisWeek(entries)) },
    {
      label: 'Bauchumfang', value: waist.length ? `${fmt(waist.at(-1)!.value)} cm` : 'noch offen',
      note: change === null ? undefined : change === 0 ? 'wie am Anfang' : `${fmt(Math.abs(change))} cm ${change < 0 ? 'weniger' : 'mehr'} als am Anfang`,
    },
    { label: 'Klimmzüge ohne Hilfe', value: free ? String(free) : 'kommt noch', note: free ? 'Bestwert' : undefined },
  ]
  return (
    <dl className="tiles">
      {tiles.map((t) => (
        <div key={t.label}><dt>{t.label}</dt><dd className={/^\d/.test(t.value) ? '' : 'open'}>{t.value}</dd>{t.note && <small>{t.note}</small>}</div>
      ))}
    </dl>
  )
}

function Strength({ entries }: { entries: Entry[] }) {
  const done = trainings(entries)
  const [id, setId] = useState(() => done.at(-1)?.exercises.find((e) => e.sets.length)?.id ?? 'goblet')
  const ex = exercise(id)
  const points = done.flatMap((t) => t.exercises.filter((e) => e.id === id && e.sets.length > 0).map((log) => ({
    date: t.date, value: ex.kind === 'stufe' ? (log.level ?? 0) : (log.weight ?? 0), text: `${loadText(ex, log)}, ${setsText(ex, log)}`,
  })))
  return (
    <>
      <select aria-label="Übung" value={id} onChange={(e) => setId(e.target.value)}>
        {EXERCISES.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
      </select>
      <p className="muted">{ex.weightLabel}{ex.kind !== 'stufe' && ' in kg'}{ex.kind === 'hilfe' && ', weniger ist besser'}</p>
      <Chart key={id} label={`${ex.name}, ${ex.weightLabel}`} series={[{ name: ex.weightLabel, unit: 'kg', points }]}
        {...(ex.kind === 'stufe' && { ticks: [0, 1, 2], tickText: (n: number) => ['hoch', 'leicht', 'Boden'][n] ?? LEVELS[n] })} />
    </>
  )
}

const BODY = [
  { value: 'waist', text: 'Bauch', unit: 'cm' }, { value: 'hip', text: 'Hüfte', unit: 'cm' },
  { value: 'arm', text: 'Oberarm', unit: 'cm' }, { value: 'weight', text: 'Gewicht', unit: 'kg' },
] as const

function Body({ entries }: { entries: Entry[] }) {
  const [key, setKey] = useState<(typeof BODY)[number]['value']>('waist')
  const b = BODY.find((x) => x.value === key)!
  return (
    <>
      <select aria-label="Messwert" value={key} onChange={(e) => setKey(e.target.value as typeof key)}>
        {BODY.map((x) => <option key={x.value} value={x.value}>{{ waist: 'Bauchumfang', hip: 'Hüftumfang', arm: 'Oberarmumfang', weight: 'Körpergewicht' }[x.value]}</option>)}
      </select>
      <p className="muted">in {b.unit}</p>
      <Chart key={key} label={b.text} series={[series(entries, key, b.text, b.unit)]} />
    </>
  )
}

export function Charts({ entries }: { entries: Entry[] }) {
  const [tab, setTab] = useState<'kraft' | 'koerper' | 'gefuehl'>('kraft')
  return (
    <section className="card">
      <Choice label="Diagramm" value={tab} onChange={setTab} options={[
        { value: 'kraft', text: 'Kraft' }, { value: 'koerper', text: 'Körper' }, { value: 'gefuehl', text: 'Energie und Stimmung' },
      ]} />
      {tab === 'kraft' && <Strength entries={entries} />}
      {tab === 'koerper' && <Body entries={entries} />}
      {tab === 'gefuehl' && (
        <Chart label="Energie und Stimmung von 1 bis 5" ticks={[1, 2, 3, 4, 5]}
          series={[series(entries, 'energy', 'Energie'), series(entries, 'mood', 'Stimmung')]} />
      )}
    </section>
  )
}
