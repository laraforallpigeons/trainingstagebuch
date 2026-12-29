import { useState } from 'react'
import { ExerciseFigure } from '../figure/ExerciseFigure'
import { EXERCISES, exercise } from '../plan'
import { Page } from '../ui'
import { HowTo } from './Training'

export function Exercises() {
  const [id, setId] = useState<string | null>(null)
  if (id) {
    const ex = exercise(id)
    return (
      <Page title={ex.name} onBack={() => setId(null)}>
        <ExerciseFigure id={id} />
        <p className="goal">{ex.min} bis {ex.max} {ex.measure}{ex.perSide && ' pro Seite'}</p>
        <HowTo id={id} />
      </Page>
    )
  }
  return (
    <Page title="Übungen">
      {(['A', 'B'] as const).map((unit) => (
        <section key={unit}>
          <h2>Einheit {unit}</h2>
          <ul className="list">
            {EXERCISES.filter((e) => e.unit === unit).map((e) => (
              <li key={e.id}>
                <button type="button" className="list-main" onClick={() => { setId(e.id); window.scrollTo(0, 0) }}>
                  <b>{e.name}</b><small>{e.muscles}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Page>
  )
}
