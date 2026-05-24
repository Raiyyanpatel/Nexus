# Nexus Platform - Supabase Cloud Backend

## Setup (One-Time)

### Step 1: Create a Supabase Project

1. Go to https://supabase.com and sign up (free tier is fine).
2. Click "New Project", pick a name and region, set a database password.
3. Wait for the project to finish provisioning (~1 min).

### Step 2: Get Your Credentials

1. In the Supabase Dashboard, go to **Settings > API**.
2. Copy these two values:
   - **Project URL** (e.g. `https://abcxyz.supabase.co`)
   - **anon public** key (starts with `eyJhbG...`)
3. Paste them into the `.env` file at the project root:
   ```env
   VITE_SUPABASE_URL=https://abcxyz.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
   ```

### Step 3: Run the Migrations

Go to **SQL Editor** in the Supabase Dashboard and run each file in order:

1. Open `supabase/migrations/001_schema.sql` -- paste and run.
2. Open `supabase/migrations/002_rls_policies.sql` -- paste and run.
3. Open `supabase/migrations/003_views_rpcs.sql` -- paste and run.
4. Open `supabase/seed.sql` -- paste and run.

Alternatively, if you have the Supabase CLI installed:
```bash
npm install -g supabase
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
psql "<connection-string>" -f supabase/seed.sql
```

### Step 4: Start the Frontend

```bash
npm run dev
```

The app reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from `.env`.
If those are missing, it falls back to localStorage mode.

---

## File Structure

```
.env                                   -- Your Supabase credentials (git-ignored)
.env.example                           -- Template showing required vars
src/services/supabaseClient.ts         -- Supabase JS client (auto-created)

supabase/
  config.toml                          -- Project config (for CLI users)
  seed.sql                             -- Seed data (matches constants.ts)
  migrations/
    001_schema.sql                     -- Tables, enums, indexes, constraints
    002_rls_policies.sql               -- Row Level Security policies
    003_views_rpcs.sql                 -- Dashboard views + RPC functions
  functions/
    suggest-impacts/index.ts           -- Edge Function (AI mock)
```

## Where to Find Your Credentials (Cheat Sheet)

| What | Where in Dashboard |
|------|-------------------|
| Project URL | Settings > API > Project URL |
| Anon Key | Settings > API > anon public |
| Service Role Key | Settings > API > service_role (keep secret!) |
| Connection String | Settings > Database > Connection string |
| Project Ref | Settings > General > Reference ID |

## Schema Overview

### Tables

| Table | PK | Description |
|-------|-----|-------------|
| `profiles` | uuid (FK auth.users) | User profile with team + admin flag |
| `components` | text | Business components (cmp-core, etc.) |
| `iterations` | text | Planning cycles |
| `proposals` | text | Product proposals |
| `proposal_impacts` | bigint | Proposal-component impact details |
| `impacts` | text | Impact items with severity/type |
| `impact_approvals` | bigint | Per-team approval entries |
| `documents` | text | Documentation repository |
| `releases` | text | Release tracking |
| `release_docs` | composite | Release-document links |
| `release_qa_checklist` | composite | QA checklist items per release |
| `business_calls` | text | Business call decisions |
| `business_call_approvals` | bigint | Stakeholder approvals |
| `jira_bugs` | text | External bug references |
| `work_epics` | text | Epics |
| `work_sprints` | text | Sprints |
| `work_tickets` | text | Tickets/stories |
| `ticket_comments` | text | Comments on tickets |
| `ticket_subtasks` | text | Subtasks on tickets |
| `members` | text | Team members |
| `notifications` | text | User notifications |

### Views (for dashboard queries)

| View | Purpose |
|------|---------|
| `v_dashboard_stats` | Single-row aggregate: open impacts, tickets, defects |
| `v_sprint_progress` | Per-sprint ticket counts |
| `v_traceability_matrix` | Impact > Component > Bug join |
| `v_component_health` | Per-component bug/ticket/doc counts |

### RPC Functions

| Function | Purpose |
|----------|---------|
| `rpc_approve_impact(impact_id, team, status)` | Approve/reject an impact |
| `rpc_approve_business_call(call_id, stakeholder, status)` | Approve/reject a biz call |
| `rpc_promote_release(release_id)` | Promote if all QA checks pass |

## RLS Policy Summary

| Table | SELECT | INSERT/UPDATE | DELETE |
|-------|--------|---------------|--------|
| Most tables | All authenticated | Owner or Admin | Admin only |
| `members` | All authenticated | Admin only | Admin only |
| `notifications` | Own or Admin | Own or Admin | Admin only |

## Frontend Integration Examples

```typescript
import { supabase } from './services/supabaseClient';

// Only query if Supabase is configured
if (supabase) {
  // Load components
  const { data } = await supabase.from('components').select('*');

  // Load proposals with impacts
  const { data } = await supabase
    .from('proposals')
    .select('*, proposal_impacts(*)');

  // Dashboard stats
  const { data } = await supabase
    .from('v_dashboard_stats')
    .select('*')
    .single();

  // Approve an impact via RPC
  await supabase.rpc('rpc_approve_impact', {
    p_impact_id: 'imp-1',
    p_team: 'Admin/PM',
    p_status: 'Approved',
  });

  // Call edge function
  const { data } = await supabase.functions.invoke('suggest-impacts', {
    body: { prompt: 'Analyze payment gateway changes' },
  });
}
```

## Column Name Mapping (Frontend camelCase -> DB snake_case)

| Frontend | Database |
|----------|----------|
| `prdLink` | `prd_link` |
| `createdBy` | `created_by_team` / `created_by` |
| `createdAt` | `created_at` |
| `authorTeam` | `author_team` |
| `linkedComponentId` | `linked_component_id` |
| `figmaUrl` | `figma_url` |
| `affectedComponentIds` | `affected_component_ids` |
| `requiredApprovals` | `required_approvals` |
| `techStack` | `tech_stack` |
| `parentId` | `parent_id` |
| `docUrl` | `doc_url` |
| `jiraKey` | `jira_key` |
| `componentId` | `component_id` |
| `epicId` | `epic_id` |
| `proposalId` | `proposal_id` |
| `sprintId` | `sprint_id` |
| `startDate` | `start_date` |
| `endDate` | `end_date` |
| `releaseDate` | `release_date` |
| `linkedDocIds` | `release_docs` (join table) |
| `qaChecklist` | `release_qa_checklist` (table) |
| `devApproach` | `dev_approach` |
| `emApproved` | `em_approved` |
| `qaApproved` | `qa_approved` |

## Deploying the Edge Function

In the Dashboard, go to **Edge Functions** and create a new function
named `suggest-impacts`. Paste the contents of
`supabase/functions/suggest-impacts/index.ts`.

Or via CLI:
```bash
supabase functions deploy suggest-impacts
```
