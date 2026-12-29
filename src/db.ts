import type { AppData, Entry } from './types'

/**
 * Alle Daten liegen in IndexedDB auf diesem Gerät. Nichts wird gesendet.
 *
 * Versionen: DATA_VERSION beschreibt den Aufbau der Daten. Ändert er sich, die Zahl erhöhen und
 * in migrate() einen Schritt ergänzen. Er gilt für gespeicherte Daten und für alte Sicherungen.
 */
export const DATA_VERSION = 1
const DB_NAME = 'trainingstagebuch'

type Kv = Omit<AppData, 'entries'>
const DEFAULTS: Kv = {
  settings: { restSeconds: 90, weeklyGoal: 2 },
  draft: null, checkinDraft: null, lastBackup: null, backupSnoozedUntil: null,
  celebrated: [], lastPhrase: null,
}

function migrate(data: { entries: Entry[]; settings?: Partial<AppData['settings']> }, from: number) {
  // Beispiel für später: if (from < 2) data = { ...data, entries: data.entries.map(...) }
  void from
  return data
}

let opening: Promise<IDBDatabase> | null = null
function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('entries', { keyPath: 'id' })
      req.result.createObjectStore('kv')
    }
    req.onsuccess = () => {
      // iOS trennt die Verbindung manchmal im Hintergrund. Dann beim nächsten Zugriff neu öffnen.
      req.result.onclose = () => { opening = null }
      resolve(req.result)
    }
    req.onerror = () => { opening = null; reject(req.error) }
  })
  return opening
}

async function run<T>(mode: IDBTransactionMode, work: (entries: IDBObjectStore, kv: IDBObjectStore) => () => T): Promise<T> {
  const attempt = async () => {
    const db = await open()
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['entries', 'kv'], mode)
      const result = work(tx.objectStore('entries'), tx.objectStore('kv'))
      tx.oncomplete = () => resolve(result())
      tx.onerror = tx.onabort = () => reject(tx.error)
    })
  }
  try {
    return await attempt()
  } catch {
    opening = null
    return attempt()
  }
}

const nothing = () => undefined

export async function load(): Promise<AppData> {
  const raw = await run('readonly', (entries, kv) => {
    const all = entries.getAll()
    const keys = kv.getAllKeys()
    const values = kv.getAll()
    return () => ({
      entries: all.result as Entry[],
      kv: Object.fromEntries(keys.result.map((k, i) => [String(k), values.result[i]])) as Partial<Kv> & { dataVersion?: number },
    })
  })
  const { dataVersion = DATA_VERSION, ...kv } = raw.kv
  const data = migrate({ entries: raw.entries, settings: kv.settings }, dataVersion)
  await run('readwrite', (entries, store) => {
    if (dataVersion < DATA_VERSION) data.entries.forEach((e) => entries.put(e))
    store.put(DATA_VERSION, 'dataVersion')
    return nothing
  })
  return { ...DEFAULTS, ...kv, entries: data.entries, settings: { ...DEFAULTS.settings, ...data.settings } }
}

export const setValue = <K extends keyof Kv>(key: K, value: Kv[K]) =>
  run('readwrite', (_, kv) => { kv.put(value, key); return nothing })

/** Speichert einen Eintrag und löscht im selben Schritt den passenden Zwischenstand. */
export const saveEntry = (entry: Entry, clear?: 'draft' | 'checkinDraft') =>
  run('readwrite', (entries, kv) => {
    entries.put(entry)
    if (clear) kv.put(null, clear)
    return nothing
  })

export const deleteEntry = (id: string) =>
  run('readwrite', (entries) => { entries.delete(id); return nothing })

export const replaceAll = (list: Entry[], settings: AppData['settings']) =>
  run('readwrite', (entries, kv) => {
    entries.clear()
    list.forEach((e) => entries.put(e))
    kv.put(settings, 'settings')
    return nothing
  })

// Sichern und Wiederherstellen

export function backupFile(data: AppData): File {
  const content = {
    app: DB_NAME, version: DATA_VERSION, exportedAt: new Date().toISOString(),
    entries: data.entries, settings: data.settings,
  }
  const day = new Date().toLocaleDateString('sv-SE')
  return new File([JSON.stringify(content, null, 2)], `trainingstagebuch-${day}.json`, { type: 'application/json' })
}

export function parseBackup(text: string): { entries: Entry[]; settings: AppData['settings']; exportedAt: string } {
  let raw
  try { raw = JSON.parse(text) } catch { throw new Error('Diese Datei ist keine Sicherung vom Trainingstagebuch.') }
  const valid = raw?.app === DB_NAME && typeof raw.version === 'number' && Array.isArray(raw.entries) &&
    raw.entries.every((e: Partial<Entry> | null) =>
      typeof e?.id === 'string' && !Number.isNaN(Date.parse(e.date ?? '')) &&
      (e.type === 'kurs' || e.type === 'checkin' || (e.type === 'training' && Array.isArray(e.exercises) && Array.isArray(e.jokers))))
  if (!valid) throw new Error('Diese Datei ist keine Sicherung vom Trainingstagebuch.')
  if (raw.version > DATA_VERSION) throw new Error('Diese Sicherung stammt aus einer neueren App-Version. Bitte erst die App aktualisieren.')
  const data = migrate(raw, raw.version)
  return { entries: data.entries, settings: { ...DEFAULTS.settings, ...data.settings }, exportedAt: raw.exportedAt }
}
