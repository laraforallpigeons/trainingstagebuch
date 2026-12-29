// Zeichnet alle Übungsgrafiken in fünf Phasen auf eine Seite (pruefbogen.html), hell und dunkel.
import { readFileSync, writeFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { Figure } = await vite.ssrLoadModule('/src/figure/ExerciseFigure.tsx')
const { MOTIONS } = await vite.ssrLoadModule('/src/figure/motions.tsx')
// Prüft, dass Gliedmaßen immer gleich lang sind und Hände und Füße ihr Ziel erreichen
const { joints, LEN } = await vite.ssrLoadModule('/src/figure/body.ts')
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
for (const [id, m] of Object.entries(MOTIONS)) for (let t = 0; t <= 1; t += 0.05) {
  const p = m.pose(t), j = joints(p)
  for (const i of [0, 1]) {
    const arm = p.straightArms ? null : [dist(j.shoulders[i], j.elbows[i]) - LEN.upperArm, dist(j.elbows[i], j.hands[i]) - LEN.forearm]
    const leg = [dist(j.hips[i], j.knees[i]) - LEN.thigh, dist(j.knees[i], j.ankles[i]) - LEN.shin * (p.shinScale ?? 1)]
    for (const d of [...(arm ?? []), ...leg]) if (Math.abs(d) > 0.6) console.log('Länge weicht ab:', id, 't', t.toFixed(2), 'Seite', i, d.toFixed(1))
    if (p.straightArms && dist(j.shoulders[i], j.hands[i]) > 73) console.log('Arm zu lang:', id, t.toFixed(2), i, dist(j.shoulders[i], j.hands[i]).toFixed(1))
  }
}
const css = readFileSync('src/styles.css', 'utf8')
const dark = css.match(/@media \(prefers-color-scheme: dark\) \{\s*:root \{([^}]*)\}/)[1]
const { exercise } = await vite.ssrLoadModule('/src/plan.ts')
const rows = Object.entries(MOTIONS).map(([id, motion]) => `<h2>${exercise(id).name}</h2>` +
  [0, 0.25, 0.5, 0.75, 1].map((t) => renderToStaticMarkup(h(Figure, { motion, t }))).join('')).join('')
writeFileSync('pruefbogen.html', `<!doctype html><meta charset="utf-8"><style>${css.replace(/@media \(prefers-color-scheme: dark\)/, '@media not all')}
.b{display:grid;grid-template-columns:repeat(5,1fr);background:var(--surface)} .b{color:var(--text)} .b h2{grid-column:1/-1;padding:16px 16px 0} .b svg{width:100%;height:auto} .d{${dark}}</style>
<div class="b">${rows}</div><div class="b d">${rows}</div>`)
await vite.close()
