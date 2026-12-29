import { useState } from 'react'
import type { Actions } from '../App'
import { backupDue, nextUnit, unitsThisWeek } from '../logic'
import { EXERCISES } from '../plan'
import type { AppData } from '../types'
import { Confirm, Page } from '../ui'

const installed = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export function Today({ data, actions, onStart, onResume, onCourse, onSettings }: {
  data: AppData; actions: Actions
  onStart: (short: boolean) => void; onResume: () => void; onCourse: () => void; onSettings: () => void
}) {
  const [discard, setDiscard] = useState(false)
  const { draft, settings } = data
  const unit = draft?.unit ?? nextUnit(data.entries)
  const done = unitsThisWeek(data.entries)
  const goal = settings.weeklyGoal
  const names = draft
    ? draft.exercises.map((l) => EXERCISES.find((e) => e.id === l.id)!.name)
    : EXERCISES.filter((e) => e.unit === unit).map((e) => e.name)

  return (
    <Page title="Heute" right={
      <button type="button" className="icon" aria-label="Einstellungen" onClick={onSettings}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" />
        </svg>
      </button>
    }>
      {!installed() && (
        <p className="card soft">Erst installieren, dann eintragen: In Safari auf Teilen tippen, dann auf „Zum Home-Bildschirm“. Safari und die installierte App können getrennte Speicher haben.</p>
      )}

      <section className="card next">
        <p className="muted">{draft ? 'Angefangen' : 'Als Nächstes'}</p>
        <h2>Einheit {unit}</h2>
        <p className="muted">{names.join(', ')}</p>
        <button type="button" className="primary big" onClick={() => (draft ? onResume() : onStart(false))}>
          {draft ? 'Weitermachen' : 'Los geht’s'}
        </button>
        {draft && <button type="button" className="quiet" onClick={() => setDiscard(true)}>Training verwerfen</button>}
      </section>

      {!draft && <button type="button" className="secondary" onClick={() => onStart(true)}>Heute nur kurz<small>2 Übungen, zählt voll</small></button>}
      <button type="button" className="secondary" onClick={onCourse}>Kurs eintragen</button>

      <section className="week" aria-label={`Diese Woche ${done} von ${goal} Einheiten`}>
        <span className="muted">Diese Woche</span>
        <span className="dots">
          {Array.from({ length: goal }, (_, i) => <i key={i} className={i < done ? 'dot on' : 'dot'} />)}
          <i className={done > goal ? 'dot bonus on' : 'dot bonus'} />
        </span>
      </section>

      {backupDue(data) && (
        <section className="card soft">
          <p>Magst du deine Daten mal wieder sichern? Das dauert nur einen Moment.</p>
          <div className="row">
            <button type="button" className="quiet" onClick={onSettings}>Zum Sichern</button>
            <button type="button" className="quiet" onClick={() =>
              actions.set('backupSnoozedUntil', new Date(Date.now() + 7 * 86_400_000).toISOString())}>Später</button>
          </div>
        </section>
      )}

      {discard && (
        <Confirm title="Training verwerfen?" text="Die Eingaben aus diesem angefangenen Training werden gelöscht." yes="Verwerfen" no="Behalten"
          onYes={() => { actions.set('draft', null); setDiscard(false) }} onNo={() => setDiscard(false)} />
      )}
    </Page>
  )
}
