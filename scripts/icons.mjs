// Erzeugt aus der gezeichneten Taube das App-Icon in allen Größen (macOS, mit sips). Aufruf: node scripts/icons.mjs
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { PigeonDrawing } = await vite.ssrLoadModule('/src/Pigeon.tsx')
const inner = renderToStaticMarkup(h(PigeonDrawing)).replace(/^<svg[^>]*>|<\/svg>$/g, '')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#e9dfc4"/><path d="M0 404H512V512H0Z" fill="#5f6b2f"/><g transform="translate(78 82) scale(1.95)">${inner}</g></svg>`
const file = join(mkdtempSync(join(tmpdir(), 'icon-')), 'icon.svg')
writeFileSync(file, svg)
for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]])
  execFileSync('sips', ['-s', 'format', 'png', '-z', String(size), String(size), file, '--out', `public/${name}.png`])
await vite.close()
