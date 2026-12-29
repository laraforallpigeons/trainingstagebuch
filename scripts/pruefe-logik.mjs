// Prüft Wechsel, Wochenzählung, Satzzahl, Vorschläge und Sicherung. Aufruf: npm run pruefen
import assert from 'node:assert/strict'
import { createServer } from 'vite'
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const L = await vite.ssrLoadModule('/src/logic.ts')
const { exercise } = await vite.ssrLoadModule('/src/plan.ts')
const { backupFile, parseBackup } = await vite.ssrLoadModule('/src/db.ts')
const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).toISOString()
const log = (id, over) => ({ id, weight: 8, level: null, planned: 2, unassisted: null, sets: [12, 12].map((reps) => ({ reps, done: true })), ...over })
const train = (date, unit, exercises = [], over) => ({ id: date + unit, type: 'training', date, unit, short: false, note: '', jokers: [], exercises, ...over })
const course = (date) => ({ id: 'k' + date, type: 'kurs', date, name: 'Yoga', minutes: 60, note: '' })

assert.equal(L.nextUnit([]), 'A')
assert.equal(L.nextUnit([train(at(2026, 12, 1), 'A'), course(at(2026, 12, 2))]), 'B')
assert.equal(L.nextUnit([train(at(2026, 12, 3), 'B'), train(at(2026, 12, 1), 'A')]), 'A')

// Woche Mo 28.12. bis So 3.1., über den Jahreswechsel
const week = [train(at(2026, 12, 27, 23), 'A'), train(at(2026, 12, 28, 0), 'B'), course(at(2027, 1, 3, 23)), train(at(2027, 1, 4, 0), 'A')]
assert.equal(L.unitsThisWeek(week, new Date(2026, 11, 31)), 2)
assert.equal(L.unitsThisWeek(week, new Date(2027, 0, 3, 23, 30)), 2)

const first = [train(at(2026, 12, 1), 'A')]
assert.equal(L.plannedSets([]), 2)
assert.equal(L.plannedSets(first, new Date(2026, 11, 14, 12)), 2)
assert.equal(L.plannedSets(first, new Date(2026, 11, 15, 12)), 3)

const suggest = (id, over, sets = 2) => L.prefill(exercise(id), [train(at(2026, 12, 1), 'A', [log(id, over)])], sets)
assert.equal(suggest('goblet').log.weight, 10)
assert.equal(suggest('goblet').log.sets[0].reps, 8)
const same = suggest('goblet', { sets: [{ reps: 12, done: true }, { reps: 10, done: true }] }, 3)
assert.equal(same.log.weight, 8); assert.equal(same.hint, null)
assert.deepEqual(same.log.sets.map((s) => s.reps), [12, 10, 10])
assert.equal(suggest('goblet', { sets: [{ reps: 12, done: true }] }).hint, null) // nicht alle Sätze gemacht
assert.equal(suggest('klimmzug', { weight: 30 }).log.weight, 27.5)
assert.equal(suggest('klimmzug', { weight: 0 }).hint, null)
assert.equal(suggest('liegestuetz', { weight: null, level: 0 }).log.level, 1)
assert.equal(suggest('liegestuetz', { weight: null, level: 2 }).log.level, 2)

const short = L.newDraft([], true)
assert.deepEqual(short.exercises.map((e) => e.id), ['goblet', 'klimmzug'])
short.exercises[0].sets[0].done = true
const done = L.finishDraft(short)
assert.equal(done.exercises.length, 1); assert.equal(done.exercises[0].sets.length, 1); assert.equal(done.exercises[0].planned, 2)

const data = { entries: first, settings: { restSeconds: 60, weeklyGoal: 3 }, draft: null, checkinDraft: null, lastBackup: null, backupSnoozedUntil: null }
assert.equal(L.backupDue(data, new Date(2026, 11, 28)), false)
assert.equal(L.backupDue(data, new Date(2026, 11, 30)), true)
assert.equal(L.backupDue({ ...data, lastBackup: at(2026, 12, 20) }, new Date(2026, 11, 30)), false)
const back = parseBackup(await backupFile(data).text())
assert.deepEqual(back.entries, first); assert.equal(back.settings.weeklyGoal, 3)
for (const bad of ['quatsch', 'null', '{}', '{"app":"trainingstagebuch","version":1,"entries":[null]}']) assert.throws(() => parseBackup(bad), /keine Sicherung/)
assert.throws(() => parseBackup('{"app":"trainingstagebuch","version":99,"entries":[]}'), /neueren/)
// Taube
const C = await vite.ssrLoadModule('/src/celebrate.ts')
const now = at(2026, 12, 30), old = at(2026, 12, 1)
const cel = (before, entry, done = [], goal = 2) => C.celebrationFor(before, entry, goal, done)?.occasion ?? null
const g = (date, over) => train(date, 'A', [log('goblet', over)])
assert.equal(cel([], g(now)), 'einheit') // erstes Mal ist keine Bestleistung
assert.equal(cel([g(old)], g(now, { weight: 10 })), 'rekord')
assert.equal(cel([g(old)], g(now)), 'einheit')
assert.equal(cel([g(old)], g(now, { weight: 6 })), 'einheit')
assert.equal(cel([g(old)], g(now, { sets: [{ reps: 13, done: true }] })), 'rekord')
const k = (date, over) => train(date, 'A', [log('klimmzug', over)])
assert.equal(cel([k(old, { weight: 30 })], k(now, { weight: 25 })), 'rekord') // weniger Hilfe
assert.equal(cel([k(old, { weight: 30 })], k(now, { weight: 35 })), 'einheit')
assert.equal(cel([course(at(2026, 12, 28))], g(now)), 'woche')
assert.equal(cel([g(at(2026, 12, 28))], course(now)), 'woche') // Kurs zählt
assert.equal(cel([g(at(2026, 12, 28))], g(now, { weight: 20 })), 'woche') // größter Anlass gewinnt
assert.equal(cel([g(at(2026, 12, 28))], course(now), ['woche:2026-12-28']), 'einheit') // nur einmal pro Woche
assert.equal(cel([course(at(2026, 12, 28)), course(at(2026, 12, 29))], g(now)), 'mehr')
assert.equal(cel([course(at(2026, 12, 28))], k(now, { unassisted: 1 })), 'klimmzug')
assert.equal(cel([k(old, { unassisted: 1 })], k(now, { unassisted: 2, sets: [] })), 'rekord')
assert.equal(cel([], { id: 'c', type: 'checkin', date: now }), null)
const later = (d) => C.returnCelebration([g(old)], [], new Date(2026, 11, d, 12))?.occasion ?? null
assert.equal(later(11), null); assert.equal(later(12), 'zurueck')
assert.equal(C.returnCelebration([g(old)], ['zurueck:' + g(old).id], new Date(2026, 11, 20)), null)
let lastP = null
for (let i = 0; i < 200; i++) { const p = C.pickPhrase('einheit', lastP); assert.notEqual(p, lastP); lastP = p }
console.log('Alles in Ordnung')
await vite.close()
