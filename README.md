# Nexus Platform

A full-stack product engineering workflow hub built with **React + Vite + Tailwind** on the frontend and **Supabase** (Postgres + Auth + Edge Functions) on the backend.

Nexus centralizes impact tracking, release management, work planning, documentation, and stakeholder approvals into a single platform for cross-functional engineering teams.

---

## What Is Nexus?

Nexus is a **product operations dashboard** designed for teams that ship software. Think of it as a unified control plane where Product Managers, Engineers, QA, and Design all coordinate in one place.

### The Problem It Solves

In a typical engineering org, information is scattered:
- PRDs live in Confluence
- Bugs are in Jira
- Releases are tracked in spreadsheets
- Stakeholder approvals happen over email
- Nobody knows which component is affected by which change

Nexus brings all of this together with **traceability** -- every impact links to a component, every component links to bugs, every release links to documents, and every decision links to approvals.

---

## What the App Contains

### Frontend (React + Vite + Tailwind)

The frontend is a single-page app with 10 tab-based pages:

| Tab | File | What It Does |
|-----|------|-------------|
| **Dashboard** | `Dashboard.tsx` | Metrics overview: open impacts, sprint progress, defect counts, release status. Charts via Recharts. |
| **Work Management** | `WorkManagement.tsx` | Epics, sprints, and tickets. Kanban board view, ticket modals with comments and subtasks. |
| **Impact Mapping** | `ImpactMapping.tsx` | Raise impacts (Feature, Tech Debt, Risk, Compliance) against components. Multi-team approval workflow. AI suggestion button. |
| **Components Registry** | `ComponentsRegistry.tsx` | Hierarchical tree of business components (Nexus Core, Payments Gateway, Mobile App, Admin Console) with tech stacks and dependencies. |
| **Release Log** | `ReleaseLog.tsx` | Track releases per component. QA checklist (all items must pass before promoting to Released). |
| **Doc Repository** | `DocRepository.tsx` | Create and edit documents linked to components. Runbooks, design docs, architecture notes. |
| **Business Calls** | `BusinessCalls.tsx` | Stakeholder approval workflows (Business, Tech, Accounts, Finance, Legal, Compliance must all sign off). |
| **Bug Tracker** | `BugTracker.tsx` | Link Jira bugs to affected components with priority and status. |
| **Traceability** | `TraceabilityDashboard.tsx` | The key differentiator: a matrix view showing Impact -> Component -> Bug relationships. |
| **Admin Panel** | `AdminPanel.tsx` | Manage team members. Only visible when logged in as Admin/PM. |

### Key Frontend Patterns

- **Team Switcher**: The app has 11 teams (Admin/PM, Product, UI/UX, Backend, FE Android, FE iOS, FE Web, QA Backend, QA Android, QA iOS, QA Web). Switching teams changes what you can do.
- **Approval Workflows**: Impacts and business calls require sign-offs from specific teams/stakeholders before they advance.
- **localStorage Fallback**: If Supabase credentials are missing, the app works entirely offline using browser storage with seed data.

---

## What We Built for the Backend

### Overview

We designed and deployed a complete **Supabase Cloud backend** that mirrors every frontend data model. The frontend currently uses localStorage -- the backend is ready to replace it.

### Architecture

```
Browser (React + Vite)
    |
    |-- supabaseClient.ts --> Supabase Cloud
    |                            |
    |                            |-- Postgres (22 tables)
    |                            |-- Row Level Security (RLS)
    |                            |-- Auth (email/password)
    |                            |-- Edge Functions (AI mock)
    |                            |-- Views (dashboard stats)
    |                            |-- RPCs (approval logic)
    |
    |-- localStorage (fallback if no Supabase)
```

### What Each Migration Does

#### 001_schema.sql -- Database Structure

Created **13 enum types** and **22 tables**:

**Enum Types** (enforce valid values at the database level):
- `team_enum` -- 11 teams matching the frontend Team enum
- `approval_status` -- Pending, Approved, Rejected
- `impact_type` -- Feature, Tech Debt, Risk, Compliance
- `impact_severity` -- Low, Medium, High, Critical
- `impact_status` -- Open, In Review, Approved, Rejected, Mitigated
- `release_status` -- Planned, In QA, Released, Blocked
- `stakeholder_enum` -- Business, Tech, Accounts, Finance, Legal, Compliance
- `business_call_status`, `jira_bug_status`, `jira_priority`, `work_item_status`, `work_item_type`, `epic_status`, `sprint_status`

**Core Tables**:
- `profiles` -- Extends Supabase auth.users with team, role, is_admin
- `components` -- Business components with parent-child hierarchy
- `proposals` -- Product proposals with PRD links
- `proposal_impacts` -- Which components a proposal affects (junction table)
- `impacts` -- Raised concerns (risk, tech debt, etc.) with severity
- `impact_approvals` -- Per-team approval tracking for each impact
- `documents` -- Documentation linked to components
- `releases` -- Version releases per component
- `release_docs` -- Which docs belong to which release
- `release_qa_checklist` -- QA checklist items per release
- `business_calls` -- Decisions requiring stakeholder buy-in
- `business_call_approvals` -- Per-stakeholder approval tracking
- `jira_bugs` -- External bug references linked to components
- `work_epics` -- High-level work streams
- `work_sprints` -- Time-boxed iterations
- `work_tickets` -- Stories, tasks, bugs, spikes
- `ticket_comments` -- Discussion threads on tickets
- `ticket_subtasks` -- Checklist items within a ticket
- `members` -- Team member directory
- `notifications` -- In-app notifications
- `iterations` -- Planning iterations

**Key Design Decisions**:
- All primary keys are **TEXT** (not UUID) to match existing frontend IDs like `cmp-core`, `prop-1`, `imp-1`
- Every mutable table has an auto-updating `updated_at` trigger
- A trigger auto-creates a `profiles` row when a user signs up via Supabase Auth

#### 002_rls_policies.sql -- Security

Row Level Security ensures users can only access data they should:

| Rule | Who | What They Can Do |
|------|-----|-----------------|
| **Read** | All authenticated users | Read all business data (SELECT on every table) |
| **Write** | Record owner (`created_by = auth.uid()`) | Create and update their own records |
| **Admin** | Users with `is_admin = true` | Full CRUD on all tables |
| **Members** | Admin only | Only admins can add/edit/remove team members |
| **Notifications** | Own user or admin | Users only see their own notifications |
| **Impact Approvals** | Own team | Can only approve/reject for your own team |

Two helper functions power the policies:
- `is_admin()` -- checks if current user has admin flag
- `current_team()` -- returns the current user's team enum

#### 003_views_rpcs.sql -- Business Logic

**Views** (pre-computed queries the frontend can call like tables):

| View | Returns |
|------|---------|
| `v_dashboard_stats` | Single row with counts: open impacts, tickets in progress, done tickets, open defects, releases in QA, pending approvals |
| `v_sprint_progress` | Per-sprint breakdown: total tickets, done, in-progress |
| `v_traceability_matrix` | Joins impacts -> components -> bugs for the traceability dashboard |
| `v_component_health` | Per-component: open bugs, active tickets, releases in QA, doc count |

**RPCs** (server-side functions with business logic):

| Function | What It Does |
|----------|-------------|
| `rpc_approve_impact(impact_id, team, status)` | Records an approval/rejection. If all teams approve, auto-sets impact to "Approved". If any team rejects, auto-sets to "Rejected". |
| `rpc_approve_business_call(call_id, stakeholder, status)` | Same cascade logic for business call stakeholder approvals. |
| `rpc_promote_release(release_id)` | Checks if all QA checklist items are done. If yes, promotes release to "Released". If not, returns false. |

#### seed.sql -- Demo Data

Inserted the exact same records as the frontend's `constants.ts`:

| Data | Records | IDs |
|------|---------|-----|
| Components | 4 | cmp-core, cmp-pay, cmp-mobile, cmp-admin |
| Proposals | 1 | prop-1 (Unified Customer Timeline) |
| Impacts | 1 | imp-1 (Ledger migration risk) |
| Documents | 2 | doc-1 (Gateway Runbook), doc-2 (Admin Console IA) |
| Releases | 1 | rel-1 (v2.4.0 Payments Observability) |
| Business Calls | 1 | bc-1 (Gateway Region Expansion) |
| Jira Bugs | 2 | bug-1 (Payment retry loop), bug-2 (Admin search lag) |
| Epics | 2 | epic-1, epic-2 |
| Sprints | 2 | spr-1, spr-2 |
| Tickets | 2 | tic-1, tic-2 |
| Members | 4 | K. Patel, A. Rivera, M. Lewis, S. Okafor |
| Notifications | 2 | Release pending QA, New business call |

### Edge Function -- AI Impact Suggestions

`supabase/functions/suggest-impacts/index.ts` is a Deno edge function that:
1. Authenticates the request via Supabase Auth
2. Accepts a prompt string
3. Returns mock AI suggestions (same as the frontend `geminiService.ts`)
4. Has a TODO placeholder for real Gemini/OpenAI integration

---

## Project File Structure

```
nexus_implementation/
|-- .env                           # Supabase credentials (git-ignored)
|-- .env.example                   # Template for credentials
|-- .gitignore                     # Ignores .env, node_modules, dist
|-- index.html                     # Vite entry point
|-- package.json                   # Dependencies (React, Supabase, Recharts, Lucide)
|-- vite.config.ts                 # Vite bundler config
|-- tsconfig.json                  # TypeScript config (excludes edge functions)
|-- tailwind.config.cjs            # Tailwind theme + custom animations
|
|-- src/
|   |-- index.tsx                  # App mount point
|   |-- index.css                  # Tailwind imports + custom styles
|   |-- App.tsx                    # Shell: sidebar, header, tabs, team switcher
|   |-- types.ts                   # All TypeScript interfaces and enums
|   |-- constants.ts               # Seed data + approval rules
|   |
|   |-- services/
|   |   |-- storage.ts             # localStorage read/write
|   |   |-- supabaseClient.ts      # Supabase JS client (new)
|   |   |-- geminiService.ts       # AI suggestion stub
|   |
|   |-- ui/
|   |   |-- ToastHost.tsx          # Toast notifications
|   |   |-- Modal.tsx              # Reusable modal
|   |
|   |-- components/
|       |-- Dashboard.tsx
|       |-- WorkManagement.tsx
|       |-- ImpactMapping.tsx
|       |-- ComponentsRegistry.tsx
|       |-- ReleaseLog.tsx
|       |-- DocRepository.tsx
|       |-- BusinessCalls.tsx
|       |-- BugTracker.tsx
|       |-- TraceabilityDashboard.tsx
|       |-- AdminPanel.tsx
|
|-- supabase/
    |-- config.toml                # Supabase project config
    |-- seed.sql                   # Demo data inserts
    |-- README.md                  # Backend setup guide
    |
    |-- migrations/
    |   |-- 001_schema.sql         # Tables, enums, indexes
    |   |-- 002_rls_policies.sql   # Row Level Security
    |   |-- 003_views_rpcs.sql     # Views + RPC functions
    |
    |-- functions/
        |-- suggest-impacts/
            |-- index.ts           # Edge function (Deno)
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend Framework | React 18 + TypeScript |
| Bundler | Vite 5 |
| Styling | Tailwind CSS 3 |
| Charts | Recharts |
| Icons | Lucide React |
| Database | PostgreSQL 15 (via Supabase) |
| Auth | Supabase Auth (email/password) |
| API | Supabase auto-generated REST + RPC |
| Edge Functions | Deno (Supabase Edge) |
| Hosting | Supabase Cloud (backend) |

## Scripts

```bash
npm install          # Install frontend dependencies
npm run dev          # Start Vite dev server (localhost:5173)
npm run build        # Production build
npm run preview      # Preview production build
```
