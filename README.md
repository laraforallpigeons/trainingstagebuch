# Trainingstagebuch

Persönliche Web-App für Krafttraining, gebaut mit Vite, React und TypeScript. Alle Einträge bleiben auf dem Gerät (IndexedDB). Die App sendet keine Daten.

| Befehl | Zweck |
|---|---|
| `npm install` | einmalig nach dem Herunterladen |
| `npm run dev` | App beim Entwickeln ansehen |
| `npm run pruefen` | Trainingslogik, Sicherung und Taube prüfen |
| `node scripts/pruefbogen.mjs` | alle Übungsgrafiken auf einer Seite (pruefbogen.html) |
| `npm run veroeffentlichen` | prüfen, bauen und als neue Version veröffentlichen |

**Wichtig:** Den Namen des Repositorys und des Kontos nicht ändern. Sonst ändert sich die Adresse, und die gespeicherten Daten in der installierten App sind nicht mehr erreichbar.

Ändert sich der Aufbau der Daten, in `src/db.ts` die `DATA_VERSION` erhöhen und in `migrate()` einen Schritt ergänzen.
