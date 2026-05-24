-- Nexus Platform - Seed Data
-- Mirrors src/constants.ts seed records exactly (same IDs, same values).
-- Run AFTER all migrations. Uses NULL for created_by (no auth user yet).

-- ==========================================================================
-- Components
-- ==========================================================================

INSERT INTO components (id, name, description, owner, parent_id, tech_stack, dependencies, doc_url) VALUES
  ('cmp-core',   'Nexus Core',        'Shared business services and orchestration layer.',
     'Backend',   NULL,               ARRAY['Node','Postgres','Kafka'],  ARRAY['cmp-pay'], ''),
  ('cmp-pay',    'Payments Gateway',  'Payment routing and reconciliation.',
     'Backend',   'cmp-core',         ARRAY['Java','Redis'],             ARRAY[]::text[],  ''),
  ('cmp-mobile', 'Mobile App',        'Android and iOS experience for Nexus.',
     'FE Android', NULL,              ARRAY['Kotlin','Swift'],           ARRAY['cmp-core'], ''),
  ('cmp-admin',  'Admin Console',     'Operations and admin workflows.',
     'FE Web',    NULL,               ARRAY['React','TypeScript'],       ARRAY['cmp-core'], '');

-- ==========================================================================
-- Proposals + Proposal Impacts
-- ==========================================================================

INSERT INTO proposals (id, title, description, prd_link, created_by_team, created_at) VALUES
  ('prop-1', 'Unified Customer Timeline',
   'Single view of customer interactions and billing.',
   'PRD-001', 'Product', '2026-05-10T10:05:00.000Z');

INSERT INTO proposal_impacts (proposal_id, component_id, dev_approach, em_approved, qa_approved) VALUES
  ('prop-1', 'cmp-core',  'Expose new timeline query API.',   true,  false),
  ('prop-1', 'cmp-admin', 'Create timeline UI widgets.',      true,  true);

-- ==========================================================================
-- Impacts + Impact Approvals
-- ==========================================================================

INSERT INTO impacts (id, title, description, type, severity, raised_by, status,
  affected_component_ids, required_approvals, created_at) VALUES
  ('imp-1', 'Ledger migration risk',
   'Payment ledger migration may impact reconciliation accuracy.',
   'Risk', 'High', 'Backend', 'In Review',
   ARRAY['cmp-pay'],
   ARRAY['Admin/PM','QA Web']::team_enum[],
   '2026-05-11T09:20:00.000Z');

INSERT INTO impact_approvals (impact_id, team, status) VALUES
  ('imp-1', 'Admin/PM', 'Pending'),
  ('imp-1', 'QA Web',   'Pending');

-- ==========================================================================
-- Documents
-- ==========================================================================

INSERT INTO documents (id, title, category, content, last_updated, author_team, tags,
  linked_component_id, figma_url) VALUES
  ('doc-1', 'Gateway Runbook', 'Operations',
   'Steps for monitoring and responding to gateway alerts.',
   '2026-05-12T08:00:00.000Z', 'Backend',
   ARRAY['runbook','payments'], 'cmp-pay', ''),
  ('doc-2', 'Admin Console IA', 'Design',
   'Navigation hierarchy and page layout notes.',
   '2026-05-14T11:30:00.000Z', 'UI/UX',
   ARRAY['ia','ux'], 'cmp-admin', '');

-- ==========================================================================
-- Releases + Docs + QA Checklist
-- ==========================================================================

INSERT INTO releases (id, version, title, description, component_id, status, release_date) VALUES
  ('rel-1', 'v2.4.0', 'Payments Observability',
   'Adds tracing and alerting for payment flows.',
   'cmp-pay', 'In QA', '2026-05-21');

INSERT INTO release_docs (release_id, doc_id) VALUES
  ('rel-1', 'doc-1');

INSERT INTO release_qa_checklist (id, release_id, label, done) VALUES
  ('qa-1', 'rel-1', 'Regression suite passed', true),
  ('qa-2', 'rel-1', 'Smoke test in staging',   false),
  ('qa-3', 'rel-1', 'Rollback plan verified',   false);

-- ==========================================================================
-- Business Calls + Approvals
-- ==========================================================================

INSERT INTO business_calls (id, title, description, component_ids, status, created_at) VALUES
  ('bc-1', 'Gateway Region Expansion',
   'Approve expansion to two additional regions.',
   ARRAY['cmp-pay','cmp-core'], 'Pending', '2026-05-16T14:00:00.000Z');

INSERT INTO business_call_approvals (call_id, stakeholder, status) VALUES
  ('bc-1', 'Business',   'Approved'),
  ('bc-1', 'Tech',       'Pending'),
  ('bc-1', 'Accounts',   'Pending'),
  ('bc-1', 'Finance',    'Pending'),
  ('bc-1', 'Legal',      'Pending'),
  ('bc-1', 'Compliance', 'Pending');

-- ==========================================================================
-- Jira Bugs
-- ==========================================================================

INSERT INTO jira_bugs (id, jira_key, title, url, status, priority, affected_component_id) VALUES
  ('bug-1', 'NEX-1423', 'Payment retry loop on timeout',
   'https://jira/internal/NEX-1423', 'Open', 'P1', 'cmp-pay'),
  ('bug-2', 'NEX-1441', 'Admin console search lag',
   'https://jira/internal/NEX-1441', 'In Progress', 'P2', 'cmp-admin');

-- ==========================================================================
-- Epics
-- ==========================================================================

INSERT INTO work_epics (id, title, description, progress, owner, status) VALUES
  ('epic-1', 'Timeline Experience',
   'Deliver unified customer timeline across products.', 0.6, 'Product', 'Active'),
  ('epic-2', 'Payments Reliability',
   'Reduce payment latency and retries.', 0.35, 'Backend', 'Active');

-- ==========================================================================
-- Sprints
-- ==========================================================================

INSERT INTO work_sprints (id, title, goal, status, start_date, end_date) VALUES
  ('spr-1', 'Sprint 24.5', 'Timeline API and admin UI updates.',
   'Active', '2026-05-13', '2026-05-27'),
  ('spr-2', 'Sprint 24.6', 'Reliability cleanup and QA automation.',
   'Planned', '2026-05-28', '2026-06-10');

-- ==========================================================================
-- Tickets
-- ==========================================================================

INSERT INTO work_tickets (id, title, description, status, type, priority,
  component_id, epic_id, proposal_id, sprint_id, assignee, created_at) VALUES
  ('tic-1', 'Expose timeline query endpoints',
   'Create APIs for timeline data with caching.',
   'In Progress', 'Story', 'P1', 'cmp-core', 'epic-1', 'prop-1', 'spr-1',
   'A. Rivera', '2026-05-17T09:30:00.000Z'),
  ('tic-2', 'Admin timeline widget',
   'Build timeline widgets for admin console.',
   'Todo', 'Task', 'P2', 'cmp-admin', 'epic-1', NULL, 'spr-1',
   'K. Patel', '2026-05-19T10:10:00.000Z');

-- ==========================================================================
-- Ticket Comments
-- ==========================================================================

INSERT INTO ticket_comments (id, ticket_id, author, message, created_at) VALUES
  ('com-1', 'tic-1', 'N. Chen', 'Need to confirm payload contract.',
   '2026-05-18T12:00:00.000Z');

-- ==========================================================================
-- Ticket Subtasks
-- ==========================================================================

INSERT INTO ticket_subtasks (id, ticket_id, title, status, assignee, created_at) VALUES
  ('sub-1', 'tic-1', 'Add cache invalidation hooks', 'Todo',
   'A. Rivera', '2026-05-18T12:05:00.000Z');

-- ==========================================================================
-- Members
-- ==========================================================================

INSERT INTO members (id, name, team, role, active) VALUES
  ('mem-1', 'K. Patel',  'FE Web',   'Engineer',        true),
  ('mem-2', 'A. Rivera', 'Backend',  'Engineer',        true),
  ('mem-3', 'M. Lewis',  'Product',  'Product Manager', true),
  ('mem-4', 'S. Okafor', 'QA Web',   'QA Lead',         true);

-- ==========================================================================
-- Notifications (no user_id since no auth users exist at seed time)
-- ==========================================================================

INSERT INTO notifications (id, title, body, read, created_at) VALUES
  ('not-1', 'Release pending QA',
   'Payments Observability needs QA checklist updates.',
   false, '2026-05-21T10:30:00.000Z'),
  ('not-2', 'New business call',
   'Gateway Region Expansion requires approvals.',
   false, '2026-05-16T14:00:00.000Z');
