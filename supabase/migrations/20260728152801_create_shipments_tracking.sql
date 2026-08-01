/*
# Create shipments and tracking_events tables

## Overview
This migration creates the core data model for the SwiftTrack Express shipment tracking application.
It establishes two tables: one for shipment records and one for the timeline events associated with each shipment.

## 1. New Tables

### shipments
Stores the master record for each package/shipment.
- `id` (uuid, primary key)
- `tracking_number` (text, unique, indexed) — the public-facing identifier customers enter to track a package
- `status` (text) — current shipment status: pending, picked_up, in_transit, out_for_delivery, delivered, delayed
- `sender_name` (text) — name of the sender
- `sender_address` (text) — origin address
- `recipient_name` (text) — name of the recipient
- `recipient_address` (text) — destination address
- `origin` (text) — origin city/country label
- `destination` (text) — destination city/country label
- `current_location` (text) — where the package is right now
- `shipping_method` (text) — air_freight, road_freight, sea_freight, express, warehousing, international
- `weight` (numeric) — package weight in kg
- `estimated_delivery` (timestamptz) — expected delivery date/time
- `actual_delivery` (timestamptz, nullable) — actual delivery date/time if delivered
- `created_at` (timestamptz) — record creation timestamp
- `updated_at` (timestamptz) — last update timestamp

### tracking_events
Stores individual timeline events for each shipment (the shipment history).
- `id` (uuid, primary key)
- `shipment_id` (uuid, foreign key → shipments.id ON DELETE CASCADE)
- `status` (text) — status at this event point
- `location` (text) — location where the event occurred
- `description` (text) — human-readable description of the event
- `event_time` (timestamptz) — when this event occurred
- `created_at` (timestamptz) — record creation timestamp

## 2. Indexes
- Unique index on `shipments.tracking_number` for fast lookups
- Index on `tracking_events.shipment_id` for fast event retrieval

## 3. Security (RLS)
- Both tables have RLS enabled.
- SELECT is public (TO anon, authenticated) so anyone can track a shipment by tracking number without logging in.
- INSERT, UPDATE, DELETE are restricted to authenticated users (admin dashboard) only.
- This design supports the public tracking page and the protected admin dashboard.
*/

CREATE TABLE IF NOT EXISTS shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_number text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  sender_name text NOT NULL,
  sender_address text NOT NULL,
  recipient_name text NOT NULL,
  recipient_address text NOT NULL,
  origin text NOT NULL,
  destination text NOT NULL,
  current_location text NOT NULL,
  shipping_method text NOT NULL DEFAULT 'express',
  weight numeric(10,2) NOT NULL DEFAULT 0,
  estimated_delivery timestamptz,
  actual_delivery timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_shipments_tracking_number ON shipments (tracking_number);

CREATE TABLE IF NOT EXISTS tracking_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  status text NOT NULL,
  location text NOT NULL,
  description text NOT NULL,
  event_time timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tracking_events_shipment_id ON tracking_events (shipment_id);

ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracking_events ENABLE ROW LEVEL SECURITY;

-- Shipments: public SELECT (tracking works without login)
DROP POLICY IF EXISTS "public_select_shipments" ON shipments;
CREATE POLICY "public_select_shipments"
ON shipments FOR SELECT
TO anon, authenticated USING (true);

-- Shipments: authenticated-only writes (admin dashboard)
DROP POLICY IF EXISTS "auth_insert_shipments" ON shipments;
CREATE POLICY "auth_insert_shipments"
ON shipments FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_shipments" ON shipments;
CREATE POLICY "auth_update_shipments"
ON shipments FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_shipments" ON shipments;
CREATE POLICY "auth_delete_shipments"
ON shipments FOR DELETE
TO authenticated USING (true);

-- Tracking events: public SELECT
DROP POLICY IF EXISTS "public_select_tracking_events" ON tracking_events;
CREATE POLICY "public_select_tracking_events"
ON tracking_events FOR SELECT
TO anon, authenticated USING (true);

-- Tracking events: authenticated-only writes
DROP POLICY IF EXISTS "auth_insert_tracking_events" ON tracking_events;
CREATE POLICY "auth_insert_tracking_events"
ON tracking_events FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_tracking_events" ON tracking_events;
CREATE POLICY "auth_update_tracking_events"
ON tracking_events FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_tracking_events" ON tracking_events;
CREATE POLICY "auth_delete_tracking_events"
ON tracking_events FOR DELETE
TO authenticated USING (true);
