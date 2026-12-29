import { useRef, useState } from 'react'
import type { Actions } from '../App'
import { backupFile, parseBackup } from '../db'
import { fmtDate } from '../logic'
import type { AppData } from '../types'
import { Confirm, Field, Page, Stepper } from '../ui'

export function SettingsScreen({ data, actions, onClose }: { data: AppData; actions: Actions; onClose: () => void }) {
  const { settings } = data
  const picker = useRef<HTMLInputElement>(null)
  const [pigeon, setPigeon] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [found, setFound] = useState<ReturnType<typeof parseBackup> | null>(null)

  async function backup() {
    const file = backupFile(data)
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] })
      } else {
        const url = URL.createObjectURL(file)
        const a = Object.assign(document.createElement('a'), { href: url, download: file.name })
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 10_000)
      }
      actions.set('lastBackup', new Date().toISOString())
      setMessage('Gesichert.')
    } catch (e) {
      // Teilen-Menü geschlossen: alles bleibt, wie es war.
      setMessage((e as Error).name === 'AbortError' ? null : 'Das Sichern hat nicht geklappt. Bitte versuch es noch einmal.')
    }
  }

  return (
    <Page title="Einstellungen" onBack={onClose}>
      <section className="card">
        <h2>Daten sichern</h2>
        <p>Deine Daten liegen nur auf diesem iPhone. Wird die App vom iPhone gelöscht, sind sie ohne Sicherung weg.</p>
        <p className="muted">{data.lastBackup ? `Letzte Sicherung: ${fmtDate(data.lastBackup)}` : 'Noch keine Sicherung.'}</p>
        <button type="button" className="primary" onClick={backup}>Sichern</button>
        <button type="button" className="secondary" onClick={() => picker.current?.click()}>Wiederherstellen</button>
        <input ref={picker} type="file" accept=".json,application/json" hidden onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          try { setFound(parseBackup(await file.text())); setMessage(null) } catch (err) { setMessage((err as Error).message) }
        }} />
        {message && <p role="status">{message}</p>}
      </section>

      <Field label="Pause zwischen Sätzen">
        <Stepper label="Pause" unit="Sek." step={15} max={600} value={settings.restSeconds}
          onChange={(n) => actions.set('settings', { ...settings, restSeconds: Math.round(n) })} />
      </Field>
      <Field label="Wochenziel">
        <Stepper label="Wochenziel" step={1} max={7} value={settings.weeklyGoal}
          onChange={(n) => actions.set('settings', { ...settings, weeklyGoal: Math.max(1, Math.round(n)) })} />
      </Field>

      <Field label="Taube" hint={pigeon ?? 'jedes Tippen zeigt den nächsten Auftritt'}>
        <button type="button" className="secondary" onClick={() => setPigeon(actions.testPigeon())}>Taube testen</button>
      </Field>

      {found && (
        <Confirm title="Daten ersetzen?" yes="Ersetzen"
          text={`Die Sicherung vom ${fmtDate(found.exportedAt)} enthält ${found.entries.length} ${found.entries.length === 1 ? 'Eintrag' : 'Einträge'}. Deine jetzigen Daten in der App (${data.entries.length}) werden damit überschrieben.`}
          onNo={() => setFound(null)}
          onYes={async () => {
            const ok = await actions.restore(found.entries, found.settings)
            setFound(null)
            if (ok) setMessage('Wiederhergestellt.')
          }} />
      )}
    </Page>
  )
}
