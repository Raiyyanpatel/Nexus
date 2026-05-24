-- Nexus Platform - Schema Migration 001
-- All tables, enums, indexes, constraints. TEXT PKs for frontend compat.

-- 1. Enum types

CREATE TYPE team_enum AS ENUM (
  'Admin/PM','Product','UI/UX','Backend',
  'FE Android','FE iOS','FE Web',
  'QA Backend','QA Android','QA iOS','QA Web'
);

CREATE TYPE approval_status AS ENUM ('Pending','Approved','Rejected');
CREATE TYPE impact_type AS ENUM ('Feature','Tech Debt','Risk','Compliance');
CREATE TYPE impact_severity AS ENUM ('Low','Medium','High','Critical');
CREATE TYPE impact_status AS ENUM ('Open','In Review','Approved','Rejected','Mitigated');
CREATE TYPE release_status AS ENUM ('Planned','In QA','Released','Blocked');
CREATE TYPE stakeholder_enum AS ENUM ('Business','Tech','Accounts','Finance','Legal','Compliance');
CREATE TYPE business_call_status AS ENUM ('Pending','Approved','Rejected');
CREATE TYPE jira_bug_status AS ENUM ('Open','In Progress','Resolved','Closed');
CREATE TYPE jira_priority AS ENUM ('P0','P1','P2','P3');
CREATE TYPE work_item_status AS ENUM ('Backlog','Todo','In Progress','Review','Done');
CREATE TYPE work_item_type AS ENUM ('Story','Task','Bug','Spike');
CREATE TYPE iteration_status AS ENUM ('Planned','Active','Completed');
CREATE TYPE epic_status AS ENUM ('Planned','Active','Completed');
CREATE TYPE sprint_status AS ENUM ('Planned','Active','Completed');

-- 2. Profiles (extends auth.users)

CREATE TABLE profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email        text NOT NULL,
  display_name text,
  team         team_enum NOT NULL DEFAULT 'Product',
  role         text NOT NULL DEFAULT 'Member',
  is_admin     boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email,'@',1)));
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Components

CREATE TABLE components (
  id           text PRIMARY KEY,
  name         text NOT NULL,
  description  text NOT NULL DEFAULT '',
  owner        team_enum,
  parent_id    text REFERENCES components(id) ON DELETE SET NULL,
  tech_stack   text[] NOT NULL DEFAULT '{}',
  dependencies text[] NOT NULL DEFAULT '{}',
  doc_url      text DEFAULT '',
  created_by   uuid REFERENCES profiles(id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_components_owner ON components(owner);

-- 4. Iterations

CREATE TABLE iterations (
  id          text PRIMARY KEY,
  title       text NOT NULL,
  description text NOT NULL DEFAULT '',
  status      iteration_status NOT NULL DEFAULT 'Planned',
  impacts     text[] NOT NULL DEFAULT '{}',
  proposals   text[] NOT NULL DEFAULT '{}',
  created_by  uuid REFERENCES profiles(id),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- 5. Proposals + proposal_impacts

CREATE TABLE proposals (
  id              text PRIMARY KEY,
  title           text NOT NULL,
  description     text NOT NULL DEFAULT '',
  prd_link        text DEFAULT '',
  created_by_team team_enum NOT NULL,
  created_by      uuid REFERENCES profiles(id),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE proposal_impacts (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  proposal_id  text NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  component_id text NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  dev_approach text NOT NULL DEFAULT '',
  em_approved  boolean NOT NULL DEFAULT false,
  qa_approved  boolean NOT NULL DEFAULT false,
  UNIQUE(proposal_id, component_id)
);
CREATE INDEX idx_pi_proposal ON proposal_impacts(proposal_id);

-- 6. Impacts + impact_approvals

CREATE TABLE impacts (
  id                     text PRIMARY KEY,
  title                  text NOT NULL,
  description            text NOT NULL DEFAULT '',
  type                   impact_type NOT NULL,
  severity               impact_severity NOT NULL DEFAULT 'Medium',
  raised_by              team_enum NOT NULL,
  status                 impact_status NOT NULL DEFAULT 'Open',
  affected_component_ids text[] NOT NULL DEFAULT '{}',
  required_approvals     team_enum[] NOT NULL DEFAULT '{}',
  created_by             uuid REFERENCES profiles(id),
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_impacts_status ON impacts(status);

CREATE TABLE impact_approvals (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  impact_id  text NOT NULL REFERENCES impacts(id) ON DELETE CASCADE,
  team       team_enum NOT NULL,
  status     approval_status NOT NULL DEFAULT 'Pending',
  decided_at timestamptz,
  decided_by uuid REFERENCES profiles(id),
  UNIQUE(impact_id, team)
);
CREATE INDEX idx_ia_impact ON impact_approvals(impact_id);

-- 7. Documents

CREATE TABLE documents (
  id                  text PRIMARY KEY,
  title               text NOT NULL,
  category            text NOT NULL DEFAULT '',
  content             text NOT NULL DEFAULT '',
  last_updated        timestamptz NOT NULL DEFAULT now(),
  author_team         team_enum NOT NULL,
  tags                text[] NOT NULL DEFAULT '{}',
  linked_component_id text REFERENCES components(id) ON DELETE SET NULL,
  figma_url           text DEFAULT '',
  created_by          uuid REFERENCES profiles(id),
  created_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_docs_component ON documents(linked_component_id);

-- 8. Releases + release_docs + qa_checklist

CREATE TABLE releases (
  id           text PRIMARY KEY,
  version      text NOT NULL,
  title        text NOT NULL,
  description  text NOT NULL DEFAULT '',
  component_id text NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  status       release_status NOT NULL DEFAULT 'Planned',
  release_date date,
  created_by   uuid REFERENCES profiles(id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_releases_status ON releases(status);

CREATE TABLE release_docs (
  release_id text NOT NULL REFERENCES releases(id) ON DELETE CASCADE,
  doc_id     text NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  PRIMARY KEY (release_id, doc_id)
);

CREATE TABLE release_qa_checklist (
  id         text NOT NULL,
  release_id text NOT NULL REFERENCES releases(id) ON DELETE CASCADE,
  label      text NOT NULL,
  done       boolean NOT NULL DEFAULT false,
  PRIMARY KEY (release_id, id)
);

-- 9. Business Calls + approvals

CREATE TABLE business_calls (
  id            text PRIMARY KEY,
  title         text NOT NULL,
  description   text NOT NULL DEFAULT '',
  component_ids text[] NOT NULL DEFAULT '{}',
  status        business_call_status NOT NULL DEFAULT 'Pending',
  created_by    uuid REFERENCES profiles(id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE business_call_approvals (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  call_id     text NOT NULL REFERENCES business_calls(id) ON DELETE CASCADE,
  stakeholder stakeholder_enum NOT NULL,
  status      approval_status NOT NULL DEFAULT 'Pending',
  decided_at  timestamptz,
  decided_by  uuid REFERENCES profiles(id),
  UNIQUE(call_id, stakeholder)
);
CREATE INDEX idx_bca_call ON business_call_approvals(call_id);

-- 10. Jira Bugs

CREATE TABLE jira_bugs (
  id                    text PRIMARY KEY,
  jira_key              text NOT NULL,
  title                 text NOT NULL,
  url                   text DEFAULT '',
  status                jira_bug_status NOT NULL DEFAULT 'Open',
  priority              jira_priority NOT NULL DEFAULT 'P2',
  affected_component_id text NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  created_by            uuid REFERENCES profiles(id),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_bugs_component ON jira_bugs(affected_component_id);

-- 11. Work Management

CREATE TABLE work_epics (
  id          text PRIMARY KEY,
  title       text NOT NULL,
  description text NOT NULL DEFAULT '',
  progress    real NOT NULL DEFAULT 0.0 CHECK (progress >= 0 AND progress <= 1),
  owner       team_enum NOT NULL,
  status      epic_status NOT NULL DEFAULT 'Planned',
  created_by  uuid REFERENCES profiles(id),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE work_sprints (
  id         text PRIMARY KEY,
  title      text NOT NULL,
  goal       text NOT NULL DEFAULT '',
  status     sprint_status NOT NULL DEFAULT 'Planned',
  start_date date,
  end_date   date,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE work_tickets (
  id           text PRIMARY KEY,
  title        text NOT NULL,
  description  text NOT NULL DEFAULT '',
  status       work_item_status NOT NULL DEFAULT 'Backlog',
  type         work_item_type NOT NULL DEFAULT 'Task',
  priority     jira_priority NOT NULL DEFAULT 'P2',
  component_id text NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  epic_id      text NOT NULL REFERENCES work_epics(id) ON DELETE CASCADE,
  proposal_id  text REFERENCES proposals(id) ON DELETE SET NULL,
  sprint_id    text REFERENCES work_sprints(id) ON DELETE SET NULL,
  assignee     text,
  created_by   uuid REFERENCES profiles(id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_tickets_epic ON work_tickets(epic_id);
CREATE INDEX idx_tickets_sprint ON work_tickets(sprint_id);
CREATE INDEX idx_tickets_status ON work_tickets(status);

CREATE TABLE ticket_comments (
  id         text PRIMARY KEY,
  ticket_id  text NOT NULL REFERENCES work_tickets(id) ON DELETE CASCADE,
  author     text NOT NULL,
  message    text NOT NULL DEFAULT '',
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_tc_ticket ON ticket_comments(ticket_id);

CREATE TABLE ticket_subtasks (
  id         text PRIMARY KEY,
  ticket_id  text NOT NULL REFERENCES work_tickets(id) ON DELETE CASCADE,
  title      text NOT NULL,
  status     work_item_status NOT NULL DEFAULT 'Backlog',
  assignee   text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ts_ticket ON ticket_subtasks(ticket_id);

-- 12. Members

CREATE TABLE members (
  id         text PRIMARY KEY,
  name       text NOT NULL,
  team       team_enum NOT NULL,
  role       text NOT NULL DEFAULT 'Member',
  active     boolean NOT NULL DEFAULT true,
  user_id    uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_members_team ON members(team);

-- 13. Notifications

CREATE TABLE notifications (
  id         text PRIMARY KEY,
  title      text NOT NULL,
  body       text NOT NULL DEFAULT '',
  read       boolean NOT NULL DEFAULT false,
  user_id    uuid REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_notif_user ON notifications(user_id);

-- 14. Auto-update updated_at trigger

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DO $$
DECLARE tbl text;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'profiles','components','iterations','proposals','impacts',
    'documents','releases','business_calls','jira_bugs',
    'work_epics','work_sprints','work_tickets','members'
  ])
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      tbl, tbl);
  END LOOP;
END;
$$;
