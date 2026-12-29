import { useEffect, useState } from 'react'
import type { Actions } from '../App'
import { ExerciseFigure } from '../figure/ExerciseFigure'
import { finishDraft, lastLog, loadText, prefill, setsText } from '../logic'
import { LEVELS, exercise } from '../plan'
import type { AppData, Draft, ExerciseLog } from '../types'
import { Choice, Field, Note, Page, Stepper } from '../ui'
import { JokerFields } from './JokerFields'

export function LoadField({ log, onChange }: { log: ExerciseLog; onChange: (l: ExerciseLog) => void }) {
  const ex = exercise(log.id)
  return (
    <Field label={ex.weightLabel} hint={ex.kind === 'hilfe' ? 'weniger ist besser' : undefined}>
      {ex.kind === 'stufe' ? (
        <Choice label={ex.weightLabel} value={log.level} onChange={(level) => onChange({ ...log, level })}
          options={LEVELS.map((text, value) => ({ value, text }))} />
      ) : (
        <Stepper label={ex.weightLabel} unit="kg" step={ex.step} value={log.weight} onChange={(weight) => onChange({ ...log, weight })} />
      )}
    </Field>
  )
}

export function UnassistedField({ log, onChange }: { log: ExerciseLog; onChange: (l: ExerciseLog) => void }) {
  return (
    <Field label="Klimmzüge ohne Hilfe" hint="wenn du magst">
      <Stepper label="Klimmzüge ohne Hilfe" step={1} start={1} max={99} value={log.unassisted}
        onChange={(n) => onChange({ ...log, unassisted: n > 0 ? n : null })} />
    </Field>
  )
}

function RestTimer({ endsAt, onAdd, onStop }: { endsAt: number; onAdd: () => void; onStop: () => void }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000))
  return (
    <div className="rest">
      {left > 0 ? (
        <>
          <span role="timer">Pause <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b></span>
          <button type="button" className="quiet" onClick={onAdd}>+15 Sek.</button>
        </>
      ) : <span role="status">Pause vorbei. Weiter, wenn du magst.</span>}
      <button type="button" className="quiet" onClick={onStop}>{left > 0 ? 'Beenden' : 'Okay'}</button>
    </div>
  )
}

export function Training({ data, draft, actions, onClose }: {
  data: AppData; draft: Draft; actions: Actions; onClose: () => void
}) {
  const [saving, setSaving] = useState(false)
  const change = (part: Partial<Draft>) => actions.set('draft', { ...draft, ...part })
  const last = draft.exercises.length + 1
  const go = (step: number) => { change({ step }); window.scrollTo(0, 0) }
  const setLog = (log: ExerciseLog, part: Partial<Draft> = {}) =>
    change({ ...part, exercises: draft.exercises.map((e) => (e.id === log.id ? log : e)) })

  const dots = (
    <span className="steps" aria-label={`Schritt ${draft.step + 1} von ${last + 1}`}>
      {Array.from({ length: last + 1 }, (_, i) => <i key={i} className={i === draft.step ? 'on' : ''} />)}
    </span>
  )
  const back = draft.step === 0
    ? { onBack: onClose, backText: 'Schließen' }
    : { onBack: () => go(draft.step - 1) }

  if (draft.step === 0) {
    return (
      <Page title="Aufwärmen" {...back} right={dots}
        footer={<button type="button" className="primary big" onClick={() => go(1)}>Weiter</button>}>
        <p className="lead">5 Minuten Rad oder Rudergerät. Ganz locker.</p>
      </Page>
    )
  }

  if (draft.step === last) {
    const result = finishDraft(draft)
    const empty = result.exercises.length === 0 && draft.jokers.length === 0
    return (
      <Page title="Geschafft" {...back} right={dots} footer={
        <button type="button" className="primary big" disabled={saving || empty} onClick={async () => {
          setSaving(true)
          if (await actions.save(result, 'draft')) onClose()
          else setSaving(false)
        }}>Speichern</button>
      }>
        <ul className="list">
          {draft.exercises.map((log, i) => {
            const ex = exercise(log.id)
            const done = log.sets.filter((s) => s.done)
            const parts = [
              done.length > 0 && `${loadText(ex, log)}, ${setsText(ex, { ...log, sets: done })}`,
              log.unassisted !== null && `${log.unassisted} ohne Hilfe`,
            ].filter(Boolean)
            return (
              <li key={log.id}>
                <button type="button" className="list-main" onClick={() => go(i + 1)}>
                  <b>{ex.name}</b>
                  <small>{parts.join(', ') || 'nicht abgehakt'}</small>
                </button>
                {done.length === 0 && (
                  <button type="button" className="quiet" onClick={() => setLog({ ...log, sets: log.sets.map((s) => ({ ...s, done: true })) })}>Doch gemacht</button>
                )}
              </li>
            )
          })}
        </ul>
        {empty && <p className="muted">Hak mindestens eine Übung ab, dann kannst du speichern.</p>}
        <details>
          <summary>Joker dazu? Etwa 10 Minuten</summary>
          <JokerFields jokers={draft.jokers} onChange={(jokers) => change({ jokers })} />
        </details>
        <Note value={draft.note} onChange={(note) => change({ note })} />
      </Page>
    )
  }

  const log = draft.exercises[draft.step - 1]
  const ex = exercise(log.id)
  const before = lastLog(ex.id, data.entries)
  const { hint } = prefill(ex, data.entries, log.sets.length)
  const doneCount = log.sets.filter((s) => s.done).length

  return (
    <Page title={ex.name} {...back} right={dots} footer={
      <>
        {draft.restEndsAt && (
          <RestTimer endsAt={draft.restEndsAt} onStop={() => change({ restEndsAt: null })}
            onAdd={() => change({ restEndsAt: draft.restEndsAt! + 15_000 })} />
        )}
        <button type="button" className={doneCount === log.sets.length ? 'primary big' : 'secondary'} onClick={() => go(draft.step + 1)}>
          {doneCount === 0 ? 'Überspringen' : 'Weiter'}
        </button>
      </>
    }>
      <ExerciseFigure id={ex.id} key={ex.id} />
      <p className="goal">{ex.min} bis {ex.max} {ex.measure}{ex.perSide && ' pro Seite'}</p>
      <p className="muted center">
        {before ? `Letztes Mal: ${loadText(ex, before)}, ${setsText(ex, before)}` : 'Fang leicht an. Am Satzende sollten noch etwa 2 saubere Wiederholungen möglich sein.'}
      </p>
      {hint && <p className="hint">{hint}</p>}

      <LoadField log={log} onChange={setLog} />

      <ol className="sets">
        {log.sets.map((s, i) => {
          const put = (next: typeof s, part?: Partial<Draft>) =>
            setLog({ ...log, sets: log.sets.map((x, j) => (j === i ? next : x)) }, part)
          return (
            <li key={i} className={s.done ? 'done' : ''}>
              <span>Satz {i + 1}</span>
              <Stepper label={`Satz ${i + 1}, ${ex.measure === 'm' ? 'Meter' : 'Wiederholungen'}`} unit={ex.measure}
                step={ex.measure === 'm' ? 5 : 1} value={s.reps} onChange={(n) => put({ ...s, reps: Math.round(n) })} />
              <button type="button" className="check" aria-pressed={s.done} aria-label={`Satz ${i + 1} abhaken`}
                onClick={() => put({ ...s, done: !s.done },
                  { restEndsAt: s.done ? null : Date.now() + data.settings.restSeconds * 1000 })}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7" /></svg>
              </button>
            </li>
          )
        })}
      </ol>

      {ex.kind === 'hilfe' && <UnassistedField log={log} onChange={setLog} />}

      <details>
        <summary>So geht’s</summary>
        <HowTo id={ex.id} />
      </details>
    </Page>
  )
}

export function HowTo({ id }: { id: string }) {
  const ex = exercise(id)
  return (
    <dl className="howto">
      <dt>Ausführung</dt><dd>{ex.how}</dd>
      {ex.watch && <><dt>Achte auf</dt><dd>{ex.watch}</dd></>}
      {ex.cue && <><dt>Merksatz</dt><dd>{ex.cue}</dd></>}
      <dt>Typischer Fehler</dt><dd>{ex.mistake}</dd>
      <dt>Beansprucht</dt><dd>{ex.muscles}</dd>
    </dl>
  )
}
