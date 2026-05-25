# Digital Tool Control System (DTCS)

A full-stack web application for managing the complete lifecycle of cutting tools on a manufacturing shop floor — from goods receipt and inventory tracking to machine issuance, resharpening, and eventual scrapping.

---

## Overview

DTCS provides a centralized platform for tool stores and machine shop operators to track every tool instance in real time. It enforces role-based access control, maintains a full audit trail of every movement, and surfaces usage and resharpening data to support informed maintenance decisions.

---

## Features

- **Role-based access control** — Three distinct roles: Admin, Store Manager, and Operator, each with appropriate permissions.
- **Goods Receipt (GRN)** — Log incoming tool batches and register individual tool instances against a GRN.
- **Inventory management** — Track each tool instance's location (warehouse, main rack, machine, resharpening area, or scrap).
- **Tool issuance** — Issue tools to specific machine ports for defined parts; record return and usage amount.
- **Resharpening workflow** — Track resharpening cycles, life reduction, and accumulated costs per tool instance.
- **Movement audit log** — Every status transition is persisted with actor, timestamp, source, and destination.
- **Master configuration** — Manage tool types, machines, parts, port mappings, and port-level tool allowances.
- **Reports** — View historical usage and movement data per tool, machine, or date range.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Database | SQLite (via libSQL / Turso) |
| ORM | Prisma 7 |
| Authentication | NextAuth v4 with Prisma adapter |
| UI Components | Base UI, shadcn/ui |
| Styling | Tailwind CSS v4 |
| State management | Zustand |
| Validation | Zod |
| Notifications | Sonner |
| Date utilities | date-fns |

---

## Prerequisites

- Node.js 20 or later
- npm (or Bun)

---

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd digital-tool-control-system
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example environment file and fill in the required values:

```bash
cp .env.example .env
```

Key variables:

| Variable | Description |
|---|---|
| `DATABASE_URL` | libSQL / SQLite connection string |
| `NEXTAUTH_SECRET` | Secret used to sign session tokens |
| `NEXTAUTH_URL` | Base URL of the application (e.g. `http://localhost:3000`) |

### 4. Push the database schema

```bash
npm run db:push
```

### 5. Seed the database (optional)

```bash
npm run db:seed
```

### 6. Start the development server

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000).

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run db:push` | Push the Prisma schema to the database |
| `npm run db:seed` | Seed the database with initial data |
| `npm run db:studio` | Open Prisma Studio |

---

## Project Structure

```
.
├── app/
│   ├── (auth)/          # Login and registration routes
│   ├── (protected)/     # Authenticated application routes
│   │   ├── dashboard/   # Overview and key metrics
│   │   ├── inventory/   # Tool instance inventory
│   │   ├── issue/       # Tool issuance and returns
│   │   ├── master/      # Master data configuration
│   │   ├── reports/     # Usage and movement reports
│   │   └── usage/       # Usage recording
│   └── api/             # API route handlers
├── components/          # Shared UI components
├── lib/                 # Server utilities, auth config, and helpers
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── seed.ts          # Database seed script
├── store/               # Zustand state stores
└── types/               # Shared TypeScript type definitions
```

---

## Data Model Summary

```
ToolMaster        — Defines tool type, base life, resharpening limits
ToolInstance      — A physical tool unit linked to a ToolMaster
GRN / GRNItem     — Goods Receipt Note for incoming tool batches
ToolIssue         — Records issuance to a machine port and subsequent return
ResharpenRecord   — Tracks each resharpening cycle and life restoration
ToolMovementLog   — Append-only audit log of every status/location change
MachineMaster     — Machine registry
PartMaster        — Part registry
PortMapping       — Maps machine ports to parts
PortToolAllowance — Specifies which tool types are permitted per port
```

---

## User Roles

| Role | Capabilities |
|---|---|
| **Admin** | Full access — master data, user management, all operations |
| **Store Manager** | GRN, inventory management, issue/return, resharpening |
| **Operator** | View assigned tools, record usage |

---

## License

This project is private and proprietary.
