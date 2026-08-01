/*
# Enhance shipments schema for full backend — customers, history, notes, enhanced fields

## Overview
This migration upgrades the SwiftTrack Express database to support the full enterprise backend:
- Adds a customers table
- Adds new columns to the existing shipments table (reference_number, receiver_email, receiver_phone, package_description, payment_status, priority_level, barcode, qr_code)
- Migrates the existing shipment_status to the expanded 10-status enum set
- Creates a shipment_history table (replaces tracking_events)
- Creates a shipment_notes table for admin package notes
- Updates RLS policies for all tables

## 1. New Tables

### customers
Stores customer (sender/receiver) contact information.
- `id` (uuid, primary key)
- `full_name` (text, not null)
- `email` (text)
- `phone_number` (text)
- `address` (text)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

### shipment_history
Replaces tracking_events. Each row is a status-change event in a shipment's journey.
- `id` (uuid, primary key)
- `shipment_id` (uuid, FK → shipments.id ON DELETE CASCADE)
- `status` (text) — the shipment status at this event point
- `location` (text) — where the event occurred
- `description` (text) — human-readable description
- `event_time` (timestamptz) — when this event occurred
- `created_at` (timestamptz)

### shipment_notes
Admin-uploaded notes attached to a shipment.
- `id` (uuid, primary key)
- `shipment_id` (uuid, FK → shipments.id ON DELETE CASCADE)
- `note` (text, not null) — the note content
- `created_by` (text) — email of the admin who added the note
- `created_at` (timestamptz)

## 2. Modified Tables

### shipments — new columns added:
- `reference_number` (text, unique) — optional customer reference number
- `receiver_email` (text) — receiver's email for notifications
- `receiver_phone` (text) — receiver's phone number
- `package_description` (text) — description of the package contents
- `payment_status` (text, default 'awaiting_payment') — one of: awaiting_payment, payment_pending, paid, refunded, cancelled
- `priority_level` (text, default 'standard') — one of: low, standard, high, critical
- `barcode` (text) — barcode data string
- `qr_code` (text) — QR code data string

The existing `status` column values are migrated to the new 10-status set:
- pending → shipment_created
- picked_up → package_received
- in_transit → in_transit (unchanged)
- out_for_delivery → out_for_delivery (unchanged)
- delivered → delivered (unchanged)
- delayed → delayed (unchanged)

New statuses available: sorting_facility, customs_clearance, local_distribution_center, returned, cancelled

## 3. Removed Tables
- `tracking_events` is replaced by `shipment_history`. Data is migrated before the old table is dropped.

## 4. Indexes
- Index on `shipments.reference_number`
- Index on `shipments.payment_status`
- Index on `shipments.receiver_name` (for search)
- Index on `shipments.receiver_phone` (for search)
- Index on `shipment_history.shipment_id`
- Index on `shipment_notes.shipment_id`
- Index on `customers.email`

## 5. Security (RLS)
- `customers`: public SELECT, authenticated writes (admin-managed)
- `shipment_history`: public SELECT, authenticated writes
- `shipment_notes`: public SELECT, authenticated writes
- `shipments`: public SELECT (track without login), authenticated writes (admin only)
*/

-- ============================================================
-- 1. Create customers table
-- ============================================================
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text,
  phone_number text,
  address text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customers_email ON customers (email);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_select_customers" ON customers;
CREATE POLICY "public_select_customers"
ON customers FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_customers" ON customers;
CREATE POLICY "auth_insert_customers"
ON customers FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_customers" ON customers;
CREATE POLICY "auth_update_customers"
ON customers FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_customers" ON customers;
CREATE POLICY "auth_delete_customers"
ON customers FOR DELETE
TO authenticated USING (true);

-- ============================================================
-- 2. Add new columns to shipments
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'reference_number') THEN
    ALTER TABLE shipments ADD COLUMN reference_number text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'receiver_email') THEN
    ALTER TABLE shipments ADD COLUMN receiver_email text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'receiver_phone') THEN
    ALTER TABLE shipments ADD COLUMN receiver_phone text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'package_description') THEN
    ALTER TABLE shipments ADD COLUMN package_description text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'payment_status') THEN
    ALTER TABLE shipments ADD COLUMN payment_status text NOT NULL DEFAULT 'awaiting_payment';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'priority_level') THEN
    ALTER TABLE shipments ADD COLUMN priority_level text NOT NULL DEFAULT 'standard';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'barcode') THEN
    ALTER TABLE shipments ADD COLUMN barcode text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'qr_code') THEN
    ALTER TABLE shipments ADD COLUMN qr_code text;
  END IF;
  -- Rename sender_name → sender_name stays; add receiver_name as alias for recipient_name if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'receiver_name') THEN
    ALTER TABLE shipments ADD COLUMN receiver_name text;
    UPDATE shipments SET receiver_name = recipient_name WHERE receiver_name IS NULL;
  END IF;
END $$;

-- Add a unique constraint on reference_number (only non-null values)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uniq_shipments_reference_number') THEN
    ALTER TABLE shipments ADD CONSTRAINT uniq_shipments_reference_number UNIQUE (reference_number);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_shipments_reference_number ON shipments (reference_number);
CREATE INDEX IF NOT EXISTS idx_shipments_payment_status ON shipments (payment_status);
CREATE INDEX IF NOT EXISTS idx_shipments_receiver_name ON shipments (receiver_name);
CREATE INDEX IF NOT EXISTS idx_shipments_receiver_phone ON shipments (receiver_phone);

-- ============================================================
-- 3. Migrate old status values to new 10-status set
-- ============================================================
UPDATE shipments SET status = 'shipment_created' WHERE status = 'pending';
UPDATE shipments SET status = 'package_received' WHERE status = 'picked_up';
-- in_transit, out_for_delivery, delivered, delayed stay the same

-- ============================================================
-- 4. Create shipment_history table (replaces tracking_events)
-- ============================================================
CREATE TABLE IF NOT EXISTS shipment_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  status text NOT NULL,
  location text NOT NULL,
  description text NOT NULL,
  event_time timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shipment_history_shipment_id ON shipment_history (shipment_id);

ALTER TABLE shipment_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_select_shipment_history" ON shipment_history;
CREATE POLICY "public_select_shipment_history"
ON shipment_history FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_shipment_history" ON shipment_history;
CREATE POLICY "auth_insert_shipment_history"
ON shipment_history FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_shipment_history" ON shipment_history;
CREATE POLICY "auth_update_shipment_history"
ON shipment_history FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_shipment_history" ON shipment_history;
CREATE POLICY "auth_delete_shipment_history"
ON shipment_history FOR DELETE
TO authenticated USING (true);

-- ============================================================
-- 5. Create shipment_notes table
-- ============================================================
CREATE TABLE IF NOT EXISTS shipment_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  note text NOT NULL,
  created_by text NOT NULL DEFAULT 'admin',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shipment_notes_shipment_id ON shipment_notes (shipment_id);

ALTER TABLE shipment_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_select_shipment_notes" ON shipment_notes;
CREATE POLICY "public_select_shipment_notes"
ON shipment_notes FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_shipment_notes" ON shipment_notes;
CREATE POLICY "auth_insert_shipment_notes"
ON shipment_notes FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_shipment_notes" ON shipment_notes;
CREATE POLICY "auth_update_shipment_notes"
ON shipment_notes FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_shipment_notes" ON shipment_notes;
CREATE POLICY "auth_delete_shipment_notes"
ON shipment_notes FOR DELETE
TO authenticated USING (true);

-- ============================================================
-- 6. Migrate tracking_events data to shipment_history, then drop tracking_events
-- ============================================================
INSERT INTO shipment_history (shipment_id, status, location, description, event_time, created_at)
SELECT shipment_id, status, location, description, event_time, created_at
FROM tracking_events
ON CONFLICT DO NOTHING;

DROP TABLE IF EXISTS tracking_events;
