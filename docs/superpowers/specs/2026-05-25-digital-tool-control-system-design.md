# Digital Tool Control System — Architecture Design

**Date:** 2026-05-25  
**Status:** Approved  
**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Zustand · Prisma · SQLite · NextAuth.js

---

## 1. System Overview

A specialized mini-ERP for manufacturing tool tracking. Runs on the factory floor as a tablet-optimized web app. Tracks every physical cutting/machining tool from goods receipt through active use, resharpening, and eventual scrap — with a full immutable audit trail tied to authenticated user records.

**Three roles:**
| Role | Capabilities |
|------|-------------|
| `ADMIN` | All access including Master Setup |
| `STORE_MANAGER` | Inventory (GRN, Transfer), Reports, Issue |
| `OPERATOR` | Issue tools, record Usage |

---

## 2. Data Model Architecture

**Pattern: Hybrid State + Audit Log**  
`ToolInstance` holds denormalized current state (`status`, `currentLife`, `currentLocationId`) for fast dashboard reads. Every mutation atomically updates the instance row AND inserts a `ToolMovementLog` entry inside a Prisma transaction. The log is the audit trail; the instance row is the operational cache. They cannot drift because all writes go through Prisma transactions.

### 2.1 Enums

```prisma
enum UserRole        { ADMIN  STORE_MANAGER  OPERATOR }
enum ToolStatus      { WAREHOUSE  MAIN_RACK  IN_MACHINE  RESHARPENING  SCRAP }
enum LocationType    { WAREHOUSE  MAIN_RACK  MACHINE_AREA  RESHARPENING_AREA  SCRAP_AREA }
enum MovementAction  {
  GRN_RECEIVED          // → WAREHOUSE
  TRANSFERRED           // → MAIN_RACK
  ISSUED_TO_MACHINE     // → IN_MACHINE
  RETURNED_FROM_MACHINE // → MAIN_RACK
  SENT_FOR_RESHARPEN    // → RESHARPENING
  RESHARPENED           // → MAIN_RACK
  SCRAPPED              // → SCRAP
}
```

### 2.2 Models

#### Auth
- **User** — `id, name, email, password (bcrypt), role: UserRole, createdAt`

#### Master Configuration (Admin-only setup)
- **ToolMaster** — `id, toolCode (unique), toolName, description?, baseLife: Float, reductionPercent: Float (0.0–1.0), maxResharpen: Int, createdAt, updatedAt`
- **PartMaster** — `id, partCode (unique), partName, description?, createdAt, updatedAt`
- **MachineMaster** — `id, machineCode (unique), machineName, description?, isActive: Boolean, createdAt, updatedAt`
- **LocationMaster** — `id, locationCode (unique), locationName, locationType: LocationType, description?, createdAt`
- **PortMapping** — `id, machineId (FK), portNumber: String, partMasterId (FK), isActive: Boolean, @@unique([machineId, portNumber, partMasterId])`
- **PortToolAllowance** — `id, portMappingId (FK), toolMasterId (FK), isPreferred: Boolean (default false), createdAt, @@unique([portMappingId, toolMasterId])`

> `PortMapping` owns the unique [machine + port + part] definition. `PortToolAllowance` is the junction table linking one `PortMapping` to one-or-many approved `ToolMaster` records. `isPreferred` marks the primary alternative for shop-floor UX (pre-selected in the Issue Wizard).

#### Core Instance
- **ToolInstance** — `id, serialNumber (unique), toolMasterId (FK), currentLife: Float, resharpenCount: Int (default 0), status: ToolStatus, currentLocationId (FK, nullable), currentMachineId (FK, nullable), createdAt, updatedAt`

#### Inventory & Process
- **GRN** — `id, grnNumber (unique), toolMasterId (FK), receivedById (FK → User), notes?, receivedAt`
- **GRNItem** — `id, grnId (FK), toolInstanceId (FK, unique)` — one physical tool received only once
- **ToolIssue** — `id, toolInstanceId (FK), machineId (FK), portNumber, partMasterId (FK), issuedById (FK → User), issuedAt, returnedAt?, usageAmount?: Float`
- **ResharpenRecord** — `id, toolInstanceId (FK), resharpenNumber: Int, previousLife: Float, newLife: Float, cost?: Float, performedById (FK → User), performedAt, notes?`

#### Audit Backbone
- **ToolMovementLog** — `id, toolInstanceId (FK), action: MovementAction, fromStatus?: ToolStatus, toStatus: ToolStatus, fromLocationId (FK, nullable), toLocationId (FK, nullable), machineId (FK, nullable), portNumber?, performedById (FK → User), notes?, timestamp`

### 2.3 Key Relationships Summary

```
User ──< GRN, ToolIssue, ResharpenRecord, ToolMovementLog
ToolMaster ──< ToolInstance, GRN, PortToolAllowance
ToolInstance ──< GRNItem(1:1), ToolIssue, ResharpenRecord, ToolMovementLog
PortMapping ──< PortToolAllowance
MachineMaster ──< PortMapping, ToolIssue, ToolInstance(currentMachine)
PartMaster ──< PortMapping, ToolIssue
LocationMaster ──< ToolInstance(currentLocation), ToolMovementLog(from/to)
```

---

## 3. Business Rules

### Tool Life
- `currentLife` starts at `ToolMaster.baseLife` when a `ToolInstance` is created via GRN.
- Usage recording decrements `currentLife` by the `usageAmount` entered by the operator.
- **Alert threshold:** `currentLife / baseLife < 0.20` → dashboard shows proactive warning.

### Resharpening
- Triggered when operator marks a tool as needing resharpen (typically when `currentLife` reaches zero or near-zero).
- **Formula:** `newLife = baseLife − (baseLife × reductionPercent × resharpenCount)`  
  _(where `resharpenCount` is incremented first, then formula applied)_
- After resharpening: `ToolInstance.status → MAIN_RACK`, `resharpenCount` incremented.
- **Scrap trigger:** if `resharpenCount >= maxResharpen` after a resharpen cycle → `status → SCRAP` automatically.

### Issue Validation
When an operator initiates a tool issue:
1. Select **Part** → select **Machine** → select **Port**
2. System fetches `PortMapping` for `[machine, port, part]`
3. System queries `PortToolAllowance` for approved `ToolMaster` IDs (preferred tool pre-selected)
4. Operator selects an available `ToolInstance` of an approved type
5. Validation: `toolInstance.status === MAIN_RACK` AND `toolInstance.currentLife > 0`
6. On confirm: atomic transaction updates `ToolInstance` + inserts `ToolMovementLog`

### Audit Integrity Rule
**Never mutate `ToolInstance` without inserting a `ToolMovementLog` entry in the same transaction.** All status transitions are wrapped in `prisma.$transaction([...])`.

---

## 4. Next.js Folder Structure

```
D:\TCS\
├── prisma/
│   ├── schema.prisma
│   └── seed.ts                      ← 3 seeded users + sample master data
│
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── layout.tsx               ← centered card layout
│   ├── (protected)/
│   │   ├── layout.tsx               ← AppShell: sidebar + header
│   │   ├── dashboard/page.tsx       ← all roles
│   │   ├── master/                  ← ADMIN only
│   │   │   ├── tools/page.tsx
│   │   │   ├── parts/page.tsx
│   │   │   ├── machines/page.tsx
│   │   │   ├── locations/page.tsx
│   │   │   └── port-mappings/page.tsx
│   │   ├── inventory/               ← ADMIN + STORE_MANAGER
│   │   │   ├── grn/page.tsx
│   │   │   └── transfer/page.tsx
│   │   ├── issue/page.tsx           ← OPERATOR + STORE_MANAGER
│   │   ├── usage/page.tsx           ← OPERATOR
│   │   └── reports/                 ← ADMIN + STORE_MANAGER
│   │       ├── movement/page.tsx
│   │       ├── analytics/page.tsx
│   │       ├── scrap/page.tsx
│   │       └── resharpen-cost/page.tsx
│   └── api/
│       ├── auth/[...nextauth]/route.ts
│       ├── tools/route.ts + [id]/route.ts
│       ├── parts/route.ts
│       ├── machines/route.ts
│       ├── locations/route.ts
│       ├── port-mappings/route.ts
│       ├── inventory/grn/route.ts
│       ├── inventory/transfer/route.ts
│       ├── issue/route.ts
│       ├── usage/route.ts
│       └── reports/[type]/route.ts
│
├── components/
│   ├── ui/                          ← shadcn/ui (auto-generated, never edit)
│   ├── layout/
│   │   ├── AppSidebar.tsx           ← role-aware nav links
│   │   ├── AppHeader.tsx
│   │   └── RoleGuard.tsx            ← client-side role check wrapper
│   ├── master/
│   │   ├── ToolMasterForm.tsx
│   │   ├── PortMappingMatrix.tsx    ← grid: machine × port × part
│   │   └── AllowanceEditor.tsx      ← multi-select approved tools per port + isPreferred toggle
│   ├── inventory/
│   │   ├── GRNForm.tsx
│   │   └── TransferForm.tsx
│   ├── issue/
│   │   └── IssueWizard.tsx          ← multi-step: Part → Port → ValidateTool → Confirm
│   ├── usage/
│   │   └── UsageForm.tsx
│   └── shared/
│       ├── StatusBadge.tsx          ← color-coded ToolStatus pill
│       ├── DataTable.tsx            ← reusable enterprise table (shadcn Table + sorting)
│       ├── LifeBar.tsx              ← % progress bar, turns red < 20%
│       └── ConfirmDialog.tsx
│
├── lib/
│   ├── prisma.ts                    ← singleton PrismaClient
│   ├── auth.ts                      ← NextAuth config, authorize(), session callbacks (role in JWT)
│   ├── tool-life.ts                 ← pure functions: calcResharpenLife(), isScrap(), isLowLife()
│   └── validations/
│       ├── tool.ts                  ← Zod schemas: ToolMaster, ToolInstance
│       ├── grn.ts
│       └── issue.ts
│
├── store/
│   └── useAppStore.ts               ← Zustand: mobileSidebarOpen, activeFilters, modal state
│
├── types/
│   └── index.ts                     ← re-export Prisma types + extend with SessionUser, etc.
│
└── middleware.ts                    ← NextAuth route protection; /master/* → ADMIN redirect
```

---

## 5. Authentication & Authorization

- **Provider:** NextAuth.js Credentials provider
- **Storage:** User records in SQLite (Prisma), passwords hashed with bcrypt
- **Session:** JWT strategy — `role` field embedded in token via `callbacks.jwt` and surfaced in `callbacks.session`
- **Edge enforcement:** `middleware.ts` intercepts all `(protected)` routes; `/master/*` redirects non-ADMIN to `/dashboard`
- **UI layer:** `RoleGuard` component hides nav items and CTAs not applicable to the current role

---

## 6. Global UI State (Zustand)

`store/useAppStore.ts` manages ephemeral UI state only:
- `mobileSidebarOpen: boolean` + `toggleSidebar()`
- `activeFilters: Record<string, string>` for data tables
- `confirmDialog: { open, title, onConfirm } | null`

All persistent state (tool status, inventory counts, movement history) lives exclusively in SQLite via Prisma API routes. Zustand never caches server data.

---

## 7. Key Design Invariants

1. Every `ToolInstance` status transition happens inside `prisma.$transaction` — atomically updates instance + inserts log entry.
2. `PortToolAllowance.isPreferred` is validated: at most one `isPreferred = true` per `portMappingId` (enforced at application layer in the `AllowanceEditor`).
3. `tool-life.ts` functions are pure and side-effect-free — they take numbers in, return numbers out, making them trivially testable.
4. `components/ui/` is never hand-edited — all shadcn components are added via CLI only.
5. API routes validate all input with Zod before touching Prisma.
