/*
# Add notifications and admin_activity tables for the admin dashboard

## Overview
This migration adds two tables to support the admin dashboard's notification center
and audit trail of admin actions. Both tables track events derived from shipment
operations so the dashboard can surface a live activity feed and a notification center.

## 1. New Tables

### admin_notifications
A notification center record for each notable shipment event.
- `id` (uuid, primary key)
- `type` (text) — one of: shipment_created, payment_received, status_updated, delivery_completed, payment_updated, shipment_deleted, note_added
- `title` (text) — short human-readable title shown in the notification list
- `message` (text) — longer description of the event
- `shipment_id` (uuid, nullable, FK -> shipments.id ON DELETE CASCADE) — the related shipment if any
- `tracking_number` (text, nullable) — denormalized tracking number so notifications survive references
- `is_read` (boolean, default false) — whether the admin has marked the notification read
- `created_at` (timestamptz) — when the notification was generated
An index on created_at (desc) powers the recent-notifications feed.

### admin_activity
An audit log of admin actions on shipments.
- `id` (uuid, primary key)
- `action` (text) — the action performed: create, update, delete, status_update, payment_update, note_add, priority_change
- `entity_type` (text) — the kind of entity touched (shipment, customer)
- `entity_id` (uuid, nullable) — the id of the touched entity
- `actor_email` (text) — the admin who performed the action
- `details` (text, nullable) — free-text summary of what changed
- `created_at` (timestamptz) — when the action happened
An index on created_at (desc) powers the activity feed.

## 2. Security (RLS)
- `admin_notifications`: public SELECT (so the anon-key admin client can list), authenticated writes.
- `admin_activity`: public SELECT, authenticated writes.

## 3. Important notes
- These tables are append-mostly logs; they are NOT user-owned data, so SELECT is
  intentionally open (TO anon, authenticated) consistent with the existing shipment
  read model used by the admin dashboard.
- Writes are restricted to authenticated admin users.
*/

CREATE TABLE IF NOT EXISTS admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  shipment_id uuid REFERENCES shipments(id) ON DELETE CASCADE,
  tracking_number text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_notifications_created_at ON admin_notifications (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_is_read ON admin_notifications (is_read);

ALTER TABLE admin_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_select_admin_notifications" ON admin_notifications;
CREATE POLICY "public_select_admin_notifications"
ON admin_notifications FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_admin_notifications" ON admin_notifications;
CREATE POLICY "auth_insert_admin_notifications"
ON admin_notifications FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_admin_notifications" ON admin_notifications;
CREATE POLICY "auth_update_admin_notifications"
ON admin_notifications FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_admin_notifications" ON admin_notifications;
CREATE POLICY "auth_delete_admin_notifications"
ON admin_notifications FOR DELETE
TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS admin_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  entity_type text NOT NULL DEFAULT 'shipment',
  entity_id uuid,
  actor_email text NOT NULL DEFAULT 'system',
  details text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_activity_created_at ON admin_activity (created_at DESC);

ALTER TABLE admin_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_select_admin_activity" ON admin_activity;
CREATE POLICY "public_select_admin_activity"
ON admin_activity FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_admin_activity" ON admin_activity;
CREATE POLICY "auth_insert_admin_activity"
ON admin_activity FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_admin_activity" ON admin_activity;
CREATE POLICY "auth_update_admin_activity"
ON admin_activity FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_admin_activity" ON admin_activity;
CREATE POLICY "auth_delete_admin_activity"
ON admin_activity FOR DELETE
TO authenticated USING (true);
