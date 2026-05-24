-- Nexus Platform - RLS Policies Migration 002
-- Rules:
--   READ:  All authenticated users can read all business data.
--   WRITE: Users can create/update rows they own (created_by = auth.uid()).
--   ADMIN: Users whose profile has is_admin = true get full CRUD.
--   Members table: only writable by admins.

-- Helper: check if the current user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM profiles WHERE id = auth.uid()),
    false
  );
$$;

-- Helper: get the current user's team
CREATE OR REPLACE FUNCTION public.current_team()
RETURNS team_enum LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT team FROM profiles WHERE id = auth.uid();
$$;

-- ==========================================================================
-- Macro: enable RLS + standard read-all / admin-write / owner-write policies
-- We apply this pattern to most tables.
-- ==========================================================================

-- --- profiles ---
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_select ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY profiles_update_own ON profiles FOR UPDATE TO authenticated
  USING (id = auth.uid());
CREATE POLICY profiles_admin ON profiles FOR ALL TO authenticated
  USING (public.is_admin());

-- --- components ---
ALTER TABLE components ENABLE ROW LEVEL SECURITY;
CREATE POLICY components_select ON components FOR SELECT TO authenticated USING (true);
CREATE POLICY components_insert ON components FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY components_update ON components FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY components_delete ON components FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- iterations ---
ALTER TABLE iterations ENABLE ROW LEVEL SECURITY;
CREATE POLICY iterations_select ON iterations FOR SELECT TO authenticated USING (true);
CREATE POLICY iterations_insert ON iterations FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY iterations_update ON iterations FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY iterations_delete ON iterations FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- proposals ---
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY proposals_select ON proposals FOR SELECT TO authenticated USING (true);
CREATE POLICY proposals_insert ON proposals FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY proposals_update ON proposals FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY proposals_delete ON proposals FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- proposal_impacts ---
ALTER TABLE proposal_impacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY pi_select ON proposal_impacts FOR SELECT TO authenticated USING (true);
CREATE POLICY pi_insert ON proposal_impacts FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR EXISTS (
    SELECT 1 FROM proposals WHERE id = proposal_id AND created_by = auth.uid()
  ));
CREATE POLICY pi_update ON proposal_impacts FOR UPDATE TO authenticated
  USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM proposals WHERE id = proposal_id AND created_by = auth.uid()
  ));
CREATE POLICY pi_delete ON proposal_impacts FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- impacts ---
ALTER TABLE impacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY impacts_select ON impacts FOR SELECT TO authenticated USING (true);
CREATE POLICY impacts_insert ON impacts FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY impacts_update ON impacts FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY impacts_delete ON impacts FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- impact_approvals ---
ALTER TABLE impact_approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY ia_select ON impact_approvals FOR SELECT TO authenticated USING (true);
CREATE POLICY ia_insert ON impact_approvals FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR team = public.current_team());
CREATE POLICY ia_update ON impact_approvals FOR UPDATE TO authenticated
  USING (public.is_admin() OR team = public.current_team());
CREATE POLICY ia_delete ON impact_approvals FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- documents ---
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY docs_select ON documents FOR SELECT TO authenticated USING (true);
CREATE POLICY docs_insert ON documents FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY docs_update ON documents FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY docs_delete ON documents FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- releases ---
ALTER TABLE releases ENABLE ROW LEVEL SECURITY;
CREATE POLICY releases_select ON releases FOR SELECT TO authenticated USING (true);
CREATE POLICY releases_insert ON releases FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY releases_update ON releases FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY releases_delete ON releases FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- release_docs ---
ALTER TABLE release_docs ENABLE ROW LEVEL SECURITY;
CREATE POLICY rd_select ON release_docs FOR SELECT TO authenticated USING (true);
CREATE POLICY rd_insert ON release_docs FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR EXISTS (
    SELECT 1 FROM releases WHERE id = release_id AND created_by = auth.uid()
  ));
CREATE POLICY rd_delete ON release_docs FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- release_qa_checklist ---
ALTER TABLE release_qa_checklist ENABLE ROW LEVEL SECURITY;
CREATE POLICY qa_select ON release_qa_checklist FOR SELECT TO authenticated USING (true);
CREATE POLICY qa_upsert ON release_qa_checklist FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR EXISTS (
    SELECT 1 FROM releases WHERE id = release_id AND created_by = auth.uid()
  ));
CREATE POLICY qa_update ON release_qa_checklist FOR UPDATE TO authenticated
  USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM releases WHERE id = release_id AND created_by = auth.uid()
  ));
CREATE POLICY qa_delete ON release_qa_checklist FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- business_calls ---
ALTER TABLE business_calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY bc_select ON business_calls FOR SELECT TO authenticated USING (true);
CREATE POLICY bc_insert ON business_calls FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY bc_update ON business_calls FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY bc_delete ON business_calls FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- business_call_approvals ---
ALTER TABLE business_call_approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY bca_select ON business_call_approvals FOR SELECT TO authenticated USING (true);
CREATE POLICY bca_insert ON business_call_approvals FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());
CREATE POLICY bca_update ON business_call_approvals FOR UPDATE TO authenticated
  USING (public.is_admin());
CREATE POLICY bca_delete ON business_call_approvals FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- jira_bugs ---
ALTER TABLE jira_bugs ENABLE ROW LEVEL SECURITY;
CREATE POLICY bugs_select ON jira_bugs FOR SELECT TO authenticated USING (true);
CREATE POLICY bugs_insert ON jira_bugs FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY bugs_update ON jira_bugs FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY bugs_delete ON jira_bugs FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- work_epics ---
ALTER TABLE work_epics ENABLE ROW LEVEL SECURITY;
CREATE POLICY epics_select ON work_epics FOR SELECT TO authenticated USING (true);
CREATE POLICY epics_insert ON work_epics FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY epics_update ON work_epics FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY epics_delete ON work_epics FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- work_sprints ---
ALTER TABLE work_sprints ENABLE ROW LEVEL SECURITY;
CREATE POLICY sprints_select ON work_sprints FOR SELECT TO authenticated USING (true);
CREATE POLICY sprints_insert ON work_sprints FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY sprints_update ON work_sprints FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY sprints_delete ON work_sprints FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- work_tickets ---
ALTER TABLE work_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY tickets_select ON work_tickets FOR SELECT TO authenticated USING (true);
CREATE POLICY tickets_insert ON work_tickets FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY tickets_update ON work_tickets FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY tickets_delete ON work_tickets FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- ticket_comments ---
ALTER TABLE ticket_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY tc_select ON ticket_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY tc_insert ON ticket_comments FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY tc_update ON ticket_comments FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY tc_delete ON ticket_comments FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- ticket_subtasks ---
ALTER TABLE ticket_subtasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY tsk_select ON ticket_subtasks FOR SELECT TO authenticated USING (true);
CREATE POLICY tsk_insert ON ticket_subtasks FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR created_by = auth.uid());
CREATE POLICY tsk_update ON ticket_subtasks FOR UPDATE TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());
CREATE POLICY tsk_delete ON ticket_subtasks FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- members (admin-only write) ---
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
CREATE POLICY members_select ON members FOR SELECT TO authenticated USING (true);
CREATE POLICY members_insert ON members FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());
CREATE POLICY members_update ON members FOR UPDATE TO authenticated
  USING (public.is_admin());
CREATE POLICY members_delete ON members FOR DELETE TO authenticated
  USING (public.is_admin());

-- --- notifications ---
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY notif_select ON notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY notif_insert ON notifications FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR user_id = auth.uid());
CREATE POLICY notif_update ON notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY notif_delete ON notifications FOR DELETE TO authenticated
  USING (public.is_admin());
