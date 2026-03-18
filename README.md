# MDI Internal App Template

Starter template for building MDI internal web applications. Provides a consistent foundation with shared branding, theming, authentication, and project structure that all MDI apps follow.

## Architecture

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 + TypeScript + Vite + Fluent UI React v9 |
| **Backend** | Express 4 + TypeScript |
| **Database** | PostgreSQL (shared instance in prod; `embedded-postgres` in dev) |
| **Auth** | Microsoft Entra ID (M365 SSO) |
| **Hosting** | VM behind NGINX reverse proxy |
| **Targets** | Web browser + Microsoft Teams tabs |

## What's Included

### `CLAUDE.md`
A fill-in-the-blank template for documenting new apps. Covers tech stack, architecture, conventions, and common tasks. Copy this into your new app and replace the `{{placeholders}}`.

### `mdi-app-template/`
A runnable project scaffold with all common components wired up:

- **MDI Brand Theme** — Green color palette (`#7db341`) with light/dark mode
- **AppShell** — Branded header bar, tab navigation, theme toggle, role-based admin button
- **Teams Integration** — Auto-detects Teams context, SSO token acquisition, theme sync (dark/light/high-contrast)
- **Auth System** — MSAL for browser, Teams SSO for tabs, stub user in dev mode — all transparent
- **API Client** — Typed fetch wrapper with automatic Bearer token attachment
- **Database Service** — PostgreSQL connection pool with automatic migration runner. In dev mode (`MODE=dev`), an embedded PostgreSQL instance starts automatically on port 5433 — no Docker or external install needed
- **Auth Middleware** — JWT validation via JWKS in production, stub user in dev mode, `requireRole()` guard
- **Teams Manifest** — Template `manifest.json` with placeholders for Teams app registration
- **Health Endpoint** — `/api/health` for monitoring

## Quick Start

```bash
# Clone and install
git clone https://github.com/MDI-Wes/MDI-Internal-App-Template.git
cd MDI-Internal-App-Template/mdi-app-template
npm run install:all

# Run development servers (frontend on :5173, API on :3001, embedded PostgreSQL on :5433)
# First run downloads the Postgres binary (~50MB) — subsequent starts are fast
npm run dev
```

### Dev Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Frontend + API with embedded Postgres |
| `npm run dev:web` | Frontend only |
| `npm run dev:api` | API only with embedded Postgres |
| `npm run dev:prod-db` | API only against external Postgres |

## Creating a New App

1. Copy `mdi-app-template/` and rename it (e.g., `mdi-inventory/`)
2. Copy `CLAUDE.md` into the new directory and fill in the placeholders
3. Update `package.json` name fields
4. Update the app title in `index.html` and `AppShell.tsx`
5. Add your database migrations in `api/src/db/migrations/`
6. Add your routes, components, and business logic
7. Copy `.env.template` to `.env` and set your Entra app registration credentials
8. Fill in `teams-manifest/manifest.json` placeholders for Teams tab registration

## Project Structure

```
mdi-app-template/
├── src/                          # React frontend
│   ├── config/authConfig.ts      # MSAL + Entra ID configuration
│   ├── components/
│   │   ├── layout/AppShell.tsx   # Header, nav, theme toggle
│   │   └── home/HomePage.tsx     # Starter home page
│   ├── hooks/
│   │   ├── useAuth.ts            # Auth context (token + user loading)
│   │   ├── useTeams.ts           # Teams context detection + theme sync
│   │   └── useTheme.ts           # Light/dark/high-contrast theme
│   ├── services/
│   │   ├── apiClient.ts          # Typed API client with auto Bearer tokens
│   │   └── tokenService.ts       # Unified token: Teams SSO or MSAL
│   ├── theme/mdiBrandTheme.ts    # MDI brand colors
│   ├── types/index.ts            # Shared TypeScript interfaces
│   ├── App.tsx                   # Route definitions
│   ├── main.tsx                  # Entry point (Teams + MSAL + theme wiring)
│   └── index.css                 # Global styles
├── api/                          # Express backend
│   └── src/
│       ├── middleware/auth.ts     # JWT validation (prod) / stub user (dev)
│       ├── routes/               # API route handlers
│       ├── services/database.ts  # PostgreSQL pool + migrations
│       └── index.ts              # Express entry point
├── teams-manifest/               # Teams app manifest template
│   └── manifest.json
├── .env.template                 # Auth config template
└── public/                       # Static assets (MDI logo)
```

## Conventions

- **Components**: Fluent UI exclusively — no raw CSS colors, no Tailwind
- **Theming**: Use `tokens` from Fluent UI for all dynamic colors
- **Icons**: `@fluentui/react-icons` — `16Regular` inline, `24Regular` standalone
- **State**: React Context + hooks — no Redux
- **API**: Typed fetch wrapper, parameterized SQL queries
- **Files**: Components `PascalCase.tsx`, hooks `useCamelCase.ts`, routes `kebab-case.ts`, migrations `NNN_snake_case.sql`

## Apps Built on This Template

- [MDI Timesheet](https://github.com/MDI-Wes/MDI-Timesheet) — Weekly timesheet, expense, and compensation tracking
