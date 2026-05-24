-- Nexus Platform - Views and RPCs Migration 003
-- Dashboard stats, traceability matrix, and helper RPCs.

-- ==========================================================================
-- 1. Dashboard Stats View
-- ==========================================================================

CREATE OR REPLACE VIEW v_dashboard_stats AS
SELECT
  (SELECT count(*) FROM impacts WHERE status IN ('Open','In Review'))      AS open_impacts,
  (SELECT count(*) FROM impacts WHERE status = 'Approved')                 AS approved_impacts,
  (SELECT count(*) FROM impacts WHERE status = 'Rejected')                 AS rejected_impacts,
  (SELECT count(*) FROM impact_approvals WHERE status = 'Pending')         AS pending_impact_approvals,
  (SELECT count(*) FROM work_tickets WHERE status = 'In Progress')         AS tickets_in_progress,
  (SELECT count(*) FROM work_tickets WHERE status = 'Done')                AS tickets_done,
  (SELECT count(*) FROM work_tickets)                                      AS tickets_total,
  (SELECT count(*) FROM jira_bugs WHERE status IN ('Open','In Progress'))  AS open_defects,
  (SELECT count(*) FROM releases WHERE status = 'In QA')                   AS releases_in_qa,
  (SELECT count(*) FROM releases WHERE status = 'Released')                AS releases_shipped,
  (SELECT count(*) FROM business_call_approvals WHERE status = 'Pending')  AS pending_biz_approvals;

-- ==========================================================================
-- 2. Sprint Progress View
-- ==========================================================================

CREATE OR REPLACE VIEW v_sprint_progress AS
SELECT
  s.id          AS sprint_id,
  s.title       AS sprint_title,
  s.status      AS sprint_status,
  count(t.id)   AS total_tickets,
  count(t.id) FILTER (WHERE t.status = 'Done')          AS done_tickets,
  count(t.id) FILTER (WHERE t.status = 'In Progress')   AS in_progress_tickets
FROM work_sprints s
LEFT JOIN work_tickets t ON t.sprint_id = s.id
GROUP BY s.id, s.title, s.status;

-- ==========================================================================
-- 3. Traceability Matrix View
-- impact -> affected components -> bugs on those components
-- ==========================================================================

CREATE OR REPLACE VIEW v_traceability_matrix AS
SELECT
  i.id              AS impact_id,
  i.title           AS impact_title,
  i.type            AS impact_type,
  i.severity        AS impact_severity,
  i.status          AS impact_status,
  c.id              AS component_id,
  c.name            AS component_name,
  b.id              AS bug_id,
  b.jira_key,
  b.title           AS bug_title,
  b.status          AS bug_status,
  b.priority        AS bug_priority
FROM impacts i
CROSS JOIN LATERAL unnest(i.affected_component_ids) AS cid(val)
JOIN components c ON c.id = cid.val
LEFT JOIN jira_bugs b ON b.affected_component_id = c.id;

-- ==========================================================================
-- 4. Component Health View
-- ==========================================================================

CREATE OR REPLACE VIEW v_component_health AS
SELECT
  c.id,
  c.name,
  c.owner,
  (SELECT count(*) FROM jira_bugs b WHERE b.affected_component_id = c.id
     AND b.status IN ('Open','In Progress'))                     AS open_bugs,
  (SELECT count(*) FROM work_tickets t WHERE t.component_id = c.id
     AND t.status NOT IN ('Done'))                               AS active_tickets,
  (SELECT count(*) FROM releases r WHERE r.component_id = c.id
     AND r.status = 'In QA')                                     AS releases_in_qa,
  (SELECT count(*) FROM documents d WHERE d.linked_component_id = c.id) AS doc_count
FROM components c;

-- ==========================================================================
-- 5. RPC: Approve an impact
-- ==========================================================================

CREATE OR REPLACE FUNCTION rpc_approve_impact(
  p_impact_id text,
  p_team      team_enum,
  p_status    approval_status
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_all_approved boolean;
BEGIN
  UPDATE impact_approvals
    SET status = p_status, decided_at = now(), decided_by = auth.uid()
    WHERE impact_id = p_impact_id AND team = p_team;

  -- Check if all approvals are now Approved
  SELECT bool_and(status = 'Approved') INTO v_all_approved
    FROM impact_approvals WHERE impact_id = p_impact_id;

  IF v_all_approved THEN
    UPDATE impacts SET status = 'Approved' WHERE id = p_impact_id;
  ELSIF p_status = 'Rejected' THEN
    UPDATE impacts SET status = 'Rejected' WHERE id = p_impact_id;
  END IF;
END;
$$;

-- ==========================================================================
-- 6. RPC: Approve a business call stakeholder
-- ==========================================================================

CREATE OR REPLACE FUNCTION rpc_approve_business_call(
  p_call_id     text,
  p_stakeholder stakeholder_enum,
  p_status      approval_status
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_all_approved boolean;
BEGIN
  UPDATE business_call_approvals
    SET status = p_status, decided_at = now(), decided_by = auth.uid()
    WHERE call_id = p_call_id AND stakeholder = p_stakeholder;

  SELECT bool_and(status = 'Approved') INTO v_all_approved
    FROM business_call_approvals WHERE call_id = p_call_id;

  IF v_all_approved THEN
    UPDATE business_calls SET status = 'Approved' WHERE id = p_call_id;
  ELSIF p_status = 'Rejected' THEN
    UPDATE business_calls SET status = 'Rejected' WHERE id = p_call_id;
  END IF;
END;
$$;

-- ==========================================================================
-- 7. RPC: Promote release (all QA checks must be done)
-- ==========================================================================

CREATE OR REPLACE FUNCTION rpc_promote_release(p_release_id text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_all_done boolean;
BEGIN
  SELECT bool_and(done) INTO v_all_done
    FROM release_qa_checklist WHERE release_id = p_release_id;

  IF v_all_done IS TRUE THEN
    UPDATE releases SET status = 'Released' WHERE id = p_release_id;
    RETURN true;
  ELSE
    RETURN false;
  END IF;
END;
$$;
