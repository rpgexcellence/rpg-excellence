-- Allow the server-only workplace inspection workflow to append its audit events.
-- Keep history updates/deletes and client roles outside this grant.
grant insert (organization_id, inspection_id, event_type, actor_user_id, reason, before_values, after_values)
  on public.hs_workplace_inspection_history to service_role;
