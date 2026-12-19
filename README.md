# Mental Load App

Makes the distribution of responsibilities in a family or group visible, and lets people hand them over.

## Concepts

- **Area**: a responsibility someone takes on. Has a weight, no children, an `outcome` (one sentence describing the state that is kept, not activities) and free `notes`.
- **Category**: groups Areas and other Categories. Name and children only, no weight (its weight is the sum below it).
- **Member**: a person. Ownership sits on Areas: who holds it, and optionally a handover in progress.
- Views: *Struktur* (category tree left, areas right, drag and drop), *Zuständigkeiten* (person columns), and one read-only view per person.

## Development

```
npm install
npm run dev      # Vite on http://localhost:5173, proxies /api to the backend
npm test         # unit tests (schema, tree operations, weights)
npm run build    # typecheck + production build into dist/
```

Without the backend the app starts with sample data and shows a warning; changes are then not saved
(use "Daten" → "Als JSON speichern"). Set `ATLAS_API_ORIGIN` to proxy to another backend address.
