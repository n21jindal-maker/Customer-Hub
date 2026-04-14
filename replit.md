# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains a full-stack CRM (Customer Relationship Management) web application.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui

## Artifacts

- **CRM** (`artifacts/crm`): Full-stack CRM web app at `/`
- **API Server** (`artifacts/api-server`): Express 5 REST API at `/api`

## CRM Features

- Dashboard with summary stats, deal pipeline visualization, recent activity feed
- Contacts management (list, search, create, edit, delete, detail view)
- Companies management (list, search, create, edit, delete, detail view)
- Deals management (list, filter by stage, create, edit, delete, detail view)
- Activity logging (calls, emails, meetings, notes) on contacts and deals
- Cross-linked data (contacts → companies, deals → contacts/companies)

## Database Schema

- `companies` — company records
- `contacts` — contact records with optional company FK
- `deals` — deal records with optional contact/company FKs
- `activities` — activity log with optional contact/deal/company FKs

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
