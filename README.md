# Bandesk

Bandesk is an offline-first Kanban workspace for Windows. It combines boards, cards, projects, pages, reports, capacity planning, intake forms, and optional team sync in one desktop app.

The local demo works without an account or a server. When a team server is configured, workspaces synchronize through a PostgreSQL-backed API with WebSocket change notifications.

> **Project status:** active early-stage open source project. The current release is `0.5.0`.

## Highlights

- Offline-first desktop experience with a local SQLite cache and queued changes.
- Boards, lists, cards, labels, members, due dates, priorities, checklists, comments, attachments, templates, recurring cards, and archive/restore.
- Board, table, calendar, and list views with saved filters and sorting.
- Workspace projects, milestones, initiatives, reports, resource management, and capacity planning.
- Public intake forms, an intake queue, delivery summaries, and a requester portal.
- Pages with nested content blocks, files, and independent synchronization.
- Optional AI assistant for summaries, rewriting, subtasks, comments, and page drafts.
- Optional local stdio and HTTPS MCP connections with per-call confirmation.
- Light, dark, and system themes with responsive narrow-screen layouts.

## Screenshots

The repository currently focuses on the desktop application. Screenshots and a hosted demo will be added as the public project page is prepared.

## Requirements

- Windows for the Electron desktop build.
- Node.js 22.12+ and npm.
- Docker Desktop only when running the optional team server locally.

## Run locally

```powershell
npm ci
npm run dev:desktop
```

For a browser preview:

```powershell
npm run dev
```

Then open <http://127.0.0.1:5173>. Browser preview uses IndexedDB; Electron uses SQLite under the Windows app data directory.

## Optional team server

The server uses PostgreSQL and MinIO through Docker Compose.

```powershell
npm run setup
npm run services
npm run dev:server
```

Default local ports:

| Service | Port |
| --- | ---: |
| Bandesk API | 3001 |
| PostgreSQL | 5432 |
| MinIO API | 9000 |
| MinIO console | 9001 |

`npm run setup` preserves an existing `.env` file and creates local development settings when one is missing. For public intake email, configure `PUBLIC_APP_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, and optionally `SMTP_USER` and `SMTP_PASSWORD`.

## Build and test

```powershell
npm run typecheck
npm run build
npm test
npm run test:e2e
```

Create a Windows installer with `npm run dist:win`. Create the separate server package with `npm run dist:server`.

## Architecture

- `src/` contains the React renderer and page-level UI.
- `shared/model.ts` contains the shared action and state model used by client and server.
- `server/` contains the Express API, authentication, synchronization, WebSocket, and object-storage integration.
- `electron/` contains the main process and the restricted preload bridge.
- `tests/` contains API, browser, and desktop verification.

Client changes are written locally first, rendered optimistically, then sent in order when synchronization is available. The server validates authorization, applies accepted actions in a database transaction, and ignores duplicate operation IDs. WebSocket messages are change notifications; the client fetches the authorized snapshot over HTTPS.

## Security notes

Do not commit `.env`, API keys, JWT secrets, SMTP credentials, or production object-storage credentials. The desktop client stores AI and MCP secrets locally using Windows secure storage when available. Production deployments should use HTTPS/WSS, a strong `JWT_SECRET`, private object storage, and restricted CORS origins.

## Contributing

Issues and pull requests are welcome. Before opening a pull request:

1. Keep changes focused and explain the user-visible impact.
2. Run `npm run typecheck` and the relevant test commands.
3. Include screenshots for visual changes and note any migration or environment changes.
4. Never include credentials, personal data, or generated release artifacts in a commit.

Please open an issue first for larger architectural changes so the approach can be discussed before implementation.

## License

Bandesk is released under the [ISC License](https://opensource.org/license/isc-license-txt/). See `package.json` for the project license declaration.

## Acknowledgements

Bandesk is built with React, TypeScript, Vite, Electron, Express, PostgreSQL, MinIO, SQL.js, Lucide, and the DM Sans and Manrope font families.
