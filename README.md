# Mental Load App

Makes the distribution of responsibilities in a family or group visible, and lets people hand them over.

## Concepts

- **Area**: a responsibility someone takes on. Has a weight, no children, an `outcome` (one sentence describing the state that is kept, not activities) and free `notes`.
- **Category**: groups Areas and other Categories. Name and children only, no weight (its weight is the sum below it).
- **Member**: a person. Ownership sits on Areas: who holds it, and optionally a handover in progress. A handover only goes to people who do not hold the area yet. While it runs, the weight already counts for the receivers, not for the current owners.
- Views: *Struktur* (category tree left; right the sub categories and areas of the selected level as cards, mixed and in the order they were arranged, marked by a folder or target icon, each with its weight and its share of the selected category as bar and percentage; an up-arrow button next to the category name leads one level up to the parent category; selecting a sub category card also expands it and its parents in the tree; drag and drop, the drop indicator in the tree is indented to the level the item lands on), *Zuständigkeiten* (person columns; dragging an area that has an owner to another person asks whether to start a handover or assign directly), *Übergaben* (list of all handovers in progress; shown as cards with the category path above the area name; opening one allows completing or cancelling it; starting, completing and cancelling a handover close the dialog), and one read-only view per person (areas being handed over are listed separately, both the outgoing and the incoming ones).
- **Dialogs**: confirmations and error messages are modals of the app (`ui/shared/MessageDialog.tsx`), not browser popups. Escape closes the topmost one. The drop-down menus (*Daten*, the *⋯* menu of a category) close on a click outside of them.
- **Undo / Redo**: the ↶ ↷ buttons in the header or Ctrl/⌘+Z and Ctrl/⌘+Shift+Z (not in text fields or while a dialog is open). It covers every change to the project, including loading a JSON file or the sample data. The last 100 steps are kept in memory, per browser tab, and are gone after a reload.
- **Theme**: chosen in the header: *System* (follows the operating system), *Hell*, *Dunkel*, *Sand*, *Wald*, *Ozean*, *Kontrast*. It is stored in the browser (`localStorage`), so every device has its own, and it is not part of the project data. A new theme needs an entry in `frontend/src/theme/theme.ts` and a `:root[data-theme="…"]` block in `frontend/src/styles.css`.

## Structure

```
frontend/   React app (Vite, TypeScript)
backend/    Node server: GET/PUT /api, serves the built frontend
infra/      Terraform for Google Cloud and the GitHub Actions variables
docs/       deployment documentation
Dockerfile  one image with backend and built frontend
```

## Development

Requires Node 22.18 or newer.

### Frontend

```
cd frontend
npm install
npm run dev      # Vite on http://localhost:5173, proxies /api to the backend
npm test         # unit tests (schema, tree operations, weights, history, autosave)
npm run build    # typecheck + production build into dist/
```

Without the backend the app starts with sample data and shows a warning; changes are then not saved
(use "Daten" → "Als JSON speichern"). Set `API_ORIGIN` to proxy to another backend address.

### Backend

`backend/` is a small Node server with two endpoints, `GET /api` and `PUT /api`, that stores the project as one
JSON text. It also serves the built frontend when `STATIC_DIR` is set. Without `PROJECT_BUCKET` it stores in a
local file, `backend/data/project.json` when started from `backend/`.

```
cd backend
npm install
npm run dev      # http://localhost:8080, the address the Vite proxy expects
npm test
npm run build    # compiles to dist/, start with npm start
```

All settings are environment variables, see [docs/deployment.md](docs/deployment.md#settings-of-the-backend).

### Docker

```
docker build -t mental-load-app .
docker run --rm -p 8080:8080 -v mental-load-data:/app/data mental-load-app
```

## Deployment

Pushes to `main` run the tests and deploy to Google Cloud Run through GitHub Actions. The data lives in a Cloud
Storage bucket. The Google Cloud resources are defined in `infra/` (Terraform or OpenTofu).
Setup and operations: [docs/deployment.md](docs/deployment.md).