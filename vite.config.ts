import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Schreibt nach dem Bauen die Liste aller Dateien in den Service Worker.
// Ändert sich eine Datei, ändert sich der Name des Zwischenspeichers und die App meldet eine neue Version.
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    transformIndexHtml: () => [
      {
        // Verbindungen sind nur zur eigenen Adresse erlaubt. Daten können nicht woanders hin gesendet werden.
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:",
        },
        injectTo: 'head-prepend',
      },
    ],
    closeBundle() {
      const dist = join(import.meta.dirname, 'dist')
      const files = readdirSync(dist, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.startsWith('.'))
        .map((f) => relative(dist, join(f.parentPath, f.name)))
        .sort()
      // Auch eine Änderung am Service Worker selbst ergibt eine neue Version.
      const hash = createHash('sha256').update(readFileSync(join(dist, 'sw.js')))
      files.forEach((f) => hash.update(f).update(readFileSync(join(dist, f))))
      // Die Startseite wird als './' gespeichert, weil manche Server index.html umleiten.
      const sw = readFileSync(join(dist, 'sw.js'), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('/*__FILES__*/', files.map((f) => JSON.stringify(f === 'index.html' ? './' : f)).join(', '))
      writeFileSync(join(dist, 'sw.js'), sw)
    },
  }
}

export default defineConfig({ base: './', plugins: [react(), offline()] })
