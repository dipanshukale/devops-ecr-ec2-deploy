# DeployTrack

A deployment-tracking dashboard built with React, Vite, and a Node.js/Express API.

# Project structure

```text
deploytrack/
├── backend/
│   ├── src/
│   │   └── index.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── package.json
└── package-lock.json
```

The root package uses npm workspaces to manage both apps together. Frontend and backend dependencies and scripts are defined in their respective folders.

## Requirements

- Node.js 18 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). Both commands below start the frontend and backend together; the frontend's Vite dev server proxies `/api` requests to the backend on port `4000`.

```bash
npm run dev --workspace=frontend
```

To run only the API server, use `npm run dev --workspace=backend`.

## Production

```bash
npm run build
npm start
```

The frontend build is written to `frontend/dist`. The backend serves the built app and API from port `4000`. Set `PORT` to change the backend port.

## API

- `GET /api/projects` — workspace projects
- `GET /api/deployments` — deployment history; supports `status`, `environment`, `projectId`, and `search` query parameters
- `GET /api/stats` — deployment overview metrics
- `POST /api/deployments` — start an in-memory deployment with `{ "projectId": "prj_01", "environment": "Production", "branch": "main" }`

Demo deployments are stored in memory and reset when the API server restarts. A newly triggered demo deployment changes from building to ready after a short delay.
