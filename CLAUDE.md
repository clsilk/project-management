# MDI App — {{APP_NAME}}

## Project Overview

{{Brief description of the application's purpose for MDI employees. What problem does it solve? Who uses it?}}

## Tech Stack

- **Frontend**: React 18 + TypeScript 5.6 + Vite 6 + Fluent UI React v9 (Microsoft design system)
- **Backend**: Express 4 + TypeScript (via tsx) + PostgreSQL (pg driver)
- **Database**: PostgreSQL (shared company DB in prod; `embedded-postgres` in dev — zero setup)
- **Icons**: @fluentui/react-icons (use `16Regular` size for table/inline, `24Regular` for standalone buttons)
- **Styling**: Fluent UI `tokens` for all colors/spacing — no raw CSS color values, no Tailwind
- **Auth**: Microsoft Entra ID (M365) via MSAL — SSO for browser and Teams
- **Hosting**: VM behind NGINX reverse proxy
- **Deployment Target**: Web browser + Microsoft Teams (embedded tab)

## Architecture

### Infrastructure
- Applications are hosted on a shared Virtual Machine
- NGINX reverse proxy routes traffic to each app by path prefix (e.g., `/timesheet`, `/{{app-slug}}`)
- All MDI apps share a common PostgreSQL database instance
- Authentication flows through Microsoft Entra ID (M365) — users are already signed in via their company accounts
- Apps must work both standalone in a browser and embedded as Microsoft Teams tabs

### Auth Flow
The template supports three auth modes transparently:

**Dev mode** (`MODE=dev`, no `VITE_CLIENT_ID` set):
- No token acquisition — backend returns a hardcoded dev user
- MsalProvider is skipped entirely
- Everything works without Entra configuration

**Teams tab** (production, running inside Teams):
1. `app.initialize()` from `@microsoft/teams-js` succeeds → `inTeams = true`
2. `authentication.getAuthToken()` acquires an SSO token silently (user is already signed in)
3. Token sent as `Authorization: Bearer <token>` to all API requests
4. Backend validates token via `jsonwebtoken` + JWKS against Entra's signing keys
5. User identity (oid, email, displayName, roles) extracted from token claims

**Browser** (production, standalone):
1. `app.initialize()` fails (not in Teams) → `inTeams = false`
2. MSAL popup login → `acquireTokenSilent()` for subsequent requests
3. Token sent as `Authorization: Bearer <token>` to all API requests
4. Backend validates token via same JWKS path as Teams

### Auth Configuration
Set in `.env` (copy from `.env.template`):
- `VITE_CLIENT_ID` / `CLIENT_ID` — Entra app registration client ID
- `VITE_TENANT_ID` / `TENANT_ID` — Entra tenant ID
- `VITE_REDIRECT_URI` — MSAL redirect URI (defaults to `window.location.origin`)

When `VITE_CLIENT_ID` is empty (dev mode), all auth is bypassed.

### Database
- PostgreSQL shared instance in production — each app uses its own schema or table prefix
- **Dev mode**: Uses `embedded-postgres` (pinned version — all releases use beta/alpha tags) — a real PostgreSQL instance that downloads and runs locally with zero setup. No Docker or external Postgres install required. All versions of this package are beta/alpha releases — pin to a specific version in `api/package.json` (do not use `^` ranges).
- Connection via `pg` (node-postgres) with connection pooling
- Migrations are sequential SQL files, run on server startup
- All queries use parameterized statements (no SQL injection)
- Foreign keys enabled; use `LEFT JOIN` for optional relationships

### Dev vs Prod Database Mode
Controlled by the `MODE` environment variable:
- `MODE=dev` → Embedded PostgreSQL starts automatically on port 5433, data persisted to `api/data/pgdata/`
- `MODE=prod` (or unset) → Connects to external PostgreSQL via `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`

The `npm run dev` script sets `MODE=dev` automatically. Use `npm run dev:prod-db` to develop against the real database.

## Development

```bash
npm run dev          # Start both frontend (5173) and API (3001) with embedded Postgres
npm run dev:web      # Frontend only
npm run dev:api      # API only with embedded Postgres (MODE=dev)
npm run dev:prod-db  # API only against external Postgres (for testing prod DB)
npm run build        # Production build
npm run install:all  # Install root + api dependencies
```

On first `npm run dev`, the embedded PostgreSQL binary is downloaded automatically (~50MB). Subsequent runs start in seconds. Dev data is persisted to `api/data/pgdata/` and survives restarts. The embedded Postgres runs on port 5433 to avoid conflicts with any system-installed PostgreSQL on the default port 5432.

Dev servers are also configured in `.claude/launch.json` for Claude Preview MCP.

**Vite proxies** `/api` requests to `http://localhost:3001` in development.

## Project Structure

```
mdi-{{app-slug}}/
├── api/                          # Express backend
│   ├── src/
│   │   ├── db/migrations/        # Sequential SQL migration files (001-NNN)
│   │   ├── middleware/auth.ts     # Entra token validation + requireRole()
│   │   ├── routes/               # Express route handlers (feature-based files)
│   │   ├── services/
│   │   │   ├── database.ts       # PostgreSQL connection pool + migration runner
│   │   │   └── ...               # App-specific business logic services
│   │   └── index.ts              # Express app entry point
│   └── data/                     # Local dev data (if needed)
├── src/                          # React frontend
│   ├── config/authConfig.ts      # MSAL + Entra ID configuration
│   ├── components/               # Feature-based component folders
│   │   ├── layout/               # AppShell (header, nav, theme toggle)
│   │   └── ...                   # Feature folders (e.g., dashboard/, settings/)
│   ├── hooks/                    # Custom React hooks
│   │   ├── useAuth.ts            # Auth context — loads user via token
│   │   ├── useTeams.ts           # Teams context detection + theme sync
│   │   └── useTheme.ts           # Light/dark theme management
│   ├── services/
│   │   ├── apiClient.ts          # Fetch wrapper: api.get<T>(), api.post<T>(), etc.
│   │   └── tokenService.ts       # Unified token acquisition (Teams SSO / MSAL)
│   ├── theme/mdiBrandTheme.ts    # MDI green brand color palette (shared across all apps)
│   ├── types/index.ts            # All TypeScript interfaces
│   ├── utils/                    # Utility modules
│   └── App.tsx                   # React Router route definitions
├── teams-manifest/               # Teams app manifest template
│   └── manifest.json             # Fill in {{placeholders}} for your app
├── public/                       # Static assets (mdi-logo.svg, etc.)
├── .env.template                 # Copy to .env and set Entra credentials
└── .claude/launch.json           # Dev server config for Claude Preview
```

## Key Architecture Patterns

### Routing
- React Router v6 with descriptive URL patterns
- {{Describe app-specific routing patterns}}

### API Client
`src/services/apiClient.ts` — typed fetch wrapper. All API calls go through `api.get<T>()`, `api.post<T>()`, etc. Base URL is `/api`. Authorization header is attached automatically via `tokenService.ts` (Teams SSO or MSAL, depending on context).

### Auth System (Entra ID + Teams)
- `useTeams()` hook detects Teams context on startup (`inTeams`, `teamsTheme`)
- `tokenService.getToken(inTeams)` handles token acquisition for both Teams SSO and MSAL browser
- `useAuth()` hook provides: `currentUser`, `isAuthenticated`, `hasRole()`
- `requireRole('Admin')` middleware guards backend routes
- Backend validates JWTs via `jsonwebtoken` + `jwks-rsa` in production, uses stub user in dev mode
- `apiClient.ts` automatically attaches Bearer tokens to all API requests

### State Management
- React Context for global state: Auth, Theme, {{app-specific contexts}}
- Local `useState` + `useCallback` for component state
- `useEffect` with dependency arrays for data fetching
- No Redux or external state library

### Database Migrations
Sequential SQL files in `api/src/db/migrations/` (001-NNN). Run automatically on server startup via `database.ts`. Add new migrations with the next number prefix.

## Conventions

### Component Patterns
- Fluent UI components exclusively — `Card`, `Table`, `Dialog`, `Badge`, `Button`, `Input`, `Select`, `Tab`/`TabList`, `Tooltip`, `Switch`, etc.
- Use `tokens` from Fluent UI for all dynamic colors (e.g., `tokens.colorPaletteRedForeground1`)
- Feature components are self-contained in their folders
- Expandable/collapsible sections use `ChevronDown16Regular`/`ChevronRight16Regular` icons

### API Patterns
- Express routes grouped by feature in separate files
- All admin routes guarded by `requireRole('Admin')` (or appropriate role)
- PostgreSQL queries use parameterized statements (`$1`, `$2`, etc.)
- `LEFT JOIN` pattern for optional relationships

### File Naming
- Components: `PascalCase.tsx` (e.g., `DashboardPage.tsx`)
- Hooks: `camelCase.ts` with `use` prefix (e.g., `useAuth.ts`)
- Utils/services: `camelCase.ts` (e.g., `apiClient.ts`, `dateUtils.ts`)
- Routes (backend): `kebab-case.ts` (e.g., `admin-settings.ts`)
- Migrations: `NNN_snake_case.sql` (e.g., `001_initial_schema.sql`)

### Styling Rules
- Use Fluent UI `tokens` for ALL colors — never raw hex/rgb in component styles
- Use `var(--colorXxx)` CSS variables in global CSS (sourced from Fluent theme)
- No Tailwind, no CSS-in-JS libraries beyond Fluent's makeStyles if needed
- MDI brand theme (green palette from `#7db341`) is shared across all apps
- Light/dark mode support via `useTheme()` — stored in localStorage

## Database

PostgreSQL on the shared company VM. Tables for this app:

{{List key tables and their columns}}

## Common Tasks

### Adding a new API endpoint
1. Add route in the appropriate `api/src/routes/*.ts` file
2. Use parameterized queries via `pool.query(sql, [params])`
3. Guard with `requireRole()` if admin-only
4. Restart API server to pick up changes (tsx watch should auto-reload)

### Adding a new frontend page
1. Create component in `src/components/<feature>/`
2. Add route in `src/App.tsx`
3. Add navigation link in `src/components/layout/AppShell.tsx` if needed

### Adding a database migration
1. Create `api/src/db/migrations/NNN_description.sql` (next number in sequence)
2. Migrations run automatically on API startup
3. Re-test after schema changes

### Teams Integration
Teams integration is built into the template — no per-app setup needed beyond configuring the manifest.
- `useTeams()` auto-detects Teams context on startup via `app.initialize()` (3s timeout for non-Teams)
- Theme syncs automatically — Teams sends `'default'`, `'dark'`, or `'contrast'`, mapped to Fluent UI themes
- SSO tokens acquired silently via `authentication.getAuthToken()` — no login popup in Teams
- Theme toggle is hidden when Teams controls the theme
- To register your app as a Teams tab:
  1. Fill in `teams-manifest/manifest.json` placeholders
  2. Add `color.png` (192x192) and `outline.png` (32x32) icons
  3. Zip the manifest directory and upload via Teams Admin Center or Developer Portal

### NGINX Configuration
Each app is served behind NGINX at a path prefix:
```nginx
location /{{app-slug}}/ {
    proxy_pass http://localhost:{{PORT}}/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```
