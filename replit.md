# replit.md

## Overview

This is a **Website Security Strength Analyzer** — a full-stack web application that lets users submit a URL, run automated security checks against it (SSL, headers, open ports, etc.), and view a detailed report with scores, findings, and recommendations. Users can browse scan history, view individual reports, and download PDF summaries.

The app follows a monorepo structure with a React frontend, Express backend, PostgreSQL database, and shared schema/types between client and server.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Directory Structure

- **`client/`** — React SPA (Vite-bundled)
- **`server/`** — Express API server
- **`shared/`** — Shared types, schemas, and route definitions used by both client and server
- **`migrations/`** — Drizzle-generated database migrations
- **`script/`** — Build tooling (esbuild for server, Vite for client)

### Frontend (client/)

- **Framework:** React 18 with TypeScript
- **Routing:** Wouter (lightweight client-side router)
- **State/Data fetching:** TanStack React Query for server state management
- **UI Components:** shadcn/ui (new-york style) built on Radix UI primitives
- **Styling:** Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Fonts:** IBM Plex Sans, Fraunces (serif), IBM Plex Mono — loaded via Google Fonts and CSS variables
- **Key pages:**
  - `/` — New Scan form (enter URL, start analysis)
  - `/scans` — Scan history list
  - `/scans/:id` — Individual scan report with checks, findings, PDF download
- **API interaction:** Custom hooks in `client/src/hooks/use-scans.ts` using fetch with `credentials: "include"`. Zod validation on API responses.
- **Path aliases:** `@/` maps to `client/src/`, `@shared/` maps to `shared/`

### Backend (server/)

- **Framework:** Express 5 on Node.js, TypeScript (run via `tsx`)
- **Entry point:** `server/index.ts` creates HTTP server, registers routes, serves static files in production or uses Vite dev middleware in development
- **API routes (`server/routes.ts`):** RESTful JSON API under `/api/`
  - `GET /api/scans` — List recent scans
  - `GET /api/scans/:id` — Get scan summary (checks + findings + computed score/level)
  - `POST /api/scans` — Create and run a new scan
  - `GET /api/scans/:id/report.pdf` — Download PDF report
- **Security analyzer (`server/security/analyzer.ts`):** Performs actual security checks against target URLs — SSL/TLS validation, HTTP header inspection, port scanning using Node.js `tls`, `dns`, `net` modules
- **PDF generation (`server/security/pdf.ts`):** Uses `pdfkit` to generate A4 PDF reports from scan data
- **Storage layer (`server/storage.ts`):** `DatabaseStorage` class implementing `IStorage` interface — abstracts all DB operations. Uses Drizzle ORM queries.
- **Dev/prod serving:** In development, Vite dev server is used as middleware with HMR. In production, pre-built static files are served from `dist/public/`.

### Database

- **Database:** PostgreSQL (required via `DATABASE_URL` environment variable)
- **ORM:** Drizzle ORM with `drizzle-zod` for automatic Zod schema generation
- **Schema (`shared/schema.ts`):** Three tables:
  - `scans` — id, target_url, created_at
  - `scan_checks` — id, scan_id, key, title, passed, score, details
  - `scan_findings` — id, scan_id, severity (info/low/medium/high), title, description, recommendation
- **Schema push:** `npm run db:push` uses `drizzle-kit push` to sync schema to database
- **Connection:** `pg.Pool` in `server/db.ts`

### Shared Layer (shared/)

- **`shared/schema.ts`** — Drizzle table definitions + TypeScript types + Zod insert schemas
- **`shared/routes.ts`** — API contract definitions with Zod schemas for inputs/outputs, used by both client and server for type-safe API calls

### Build System

- **Dev:** `npm run dev` — runs `tsx server/index.ts` with Vite dev middleware
- **Build:** `npm run build` — runs `script/build.ts` which does Vite build for client and esbuild for server (bundles select dependencies to reduce cold start)
- **Production:** `npm start` — runs `node dist/index.cjs`

## External Dependencies

### Required Services
- **PostgreSQL** — Primary database. Connection string via `DATABASE_URL` environment variable. Uses `connect-pg-simple` for session storage and `pg` Pool for connections.

### Key npm Packages
- **drizzle-orm / drizzle-kit** — Database ORM and migration tooling
- **express** (v5) — HTTP server framework
- **pdfkit** — Server-side PDF generation
- **zod** — Runtime schema validation (shared between client and server)
- **@tanstack/react-query** — Client-side async state management
- **shadcn/ui + Radix UI** — Component library foundation
- **wouter** — Client-side routing
- **Vite** — Frontend bundler and dev server
- **esbuild** — Server bundler for production builds

### Replit-Specific Plugins
- `@replit/vite-plugin-runtime-error-modal` — Runtime error overlay
- `@replit/vite-plugin-cartographer` — Dev tooling (dev only)
- `@replit/vite-plugin-dev-banner` — Dev banner (dev only)

### Optional/Referenced (in build allowlist)
- `@google/generative-ai`, `openai` — AI integration (referenced in build config but not actively used in visible code)
- `stripe` — Payment processing (referenced but not actively used)
- `passport`, `passport-local` — Authentication (referenced but not actively used)
- `nodemailer` — Email sending (referenced but not actively used)