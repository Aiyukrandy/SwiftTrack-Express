/*
# Lock down admin access (step 1 — safe while the previous site version is live)

- Copies every table into the private `backup_20261226` schema (not reachable through the API).
- Adds `admin_users`: being signed in is no longer enough to be an admin.
- Replaces the open write policies with admin-only ones.
- Closes customers, notes, notifications and the activity log to the public.
- No rows are changed or deleted. Public SELECT on shipments and shipment_history is
  left in place because the previous tracking page reads them directly; step 2 closes it.
*/

CREATE SCHEMA IF NOT EXISTS backup_20261226;
REVOKE ALL ON SCHEMA backup_20261226 FROM PUBLIC, anon, authenticated;
CREATE TABLE IF NOT EXISTS backup_20261226.shipments AS TABLE public.shipments;
CREATE TABLE IF NOT EXISTS backup_20261226.shipment_history AS TABLE public.shipment_history;
CREATE TABLE IF NOT EXISTS backup_20261226.shipment_notes AS TABLE public.shipment_notes;
CREATE TABLE IF NOT EXISTS backup_20261226.customers AS TABLE public.customers;
CREATE TABLE IF NOT EXISTS backup_20261226.admin_notifications AS TABLE public.admin_notifications;
CREATE TABLE IF NOT EXISTS backup_20261226.admin_activity AS TABLE public.admin_activity;

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_users FROM anon, authenticated;
GRANT SELECT ON public.admin_users TO authenticated;
DROP POLICY IF EXISTS "read_own_admin_row" ON public.admin_users;
CREATE POLICY "read_own_admin_row" ON public.admin_users
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- Only accounts that already appear in the admin activity log are admins.
INSERT INTO public.admin_users (user_id)
SELECT u.id FROM auth.users u
WHERE EXISTS (SELECT 1 FROM public.admin_activity a WHERE lower(a.actor_email) = lower(u.email))
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())) $$;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

DO $$
DECLARE t text; c text;
BEGIN
  FOREACH t IN ARRAY ARRAY['shipments','shipment_history','shipment_notes','customers','admin_notifications','admin_activity'] LOOP
    FOREACH c IN ARRAY ARRAY['insert','update','delete'] LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'auth_' || c || '_' || t, t);
    END LOOP;
    EXECUTE format('DROP POLICY IF EXISTS "admin_all" ON public.%I', t);
    EXECUTE format('CREATE POLICY "admin_all" ON public.%I FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()))', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['shipment_notes','customers','admin_notifications','admin_activity'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'public_select_' || t, t);
  END LOOP;
END $$;
