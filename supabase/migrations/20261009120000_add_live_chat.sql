/*
# Add live chat (customer ↔ admin)

## Overview
Adds the tables used by the website's live chat widget and the admin
"Live Chat" dashboard section. Existing shipment tables are NOT touched.

## 1. New Tables

### chat_conversations
One row per customer conversation.
- `id` (uuid, primary key)
- `access_token_hash` (text) — SHA-256 hash of the secret token held only by the
  customer's browser. The raw token is never stored.
- `channel_key` (text, unique) — unguessable Realtime broadcast channel key used to
  push admin replies to the customer instantly.
- `customer_name`, `customer_email`, `customer_phone` (text)
- `tracking_number` (text, nullable) — tracking number the customer was viewing, if any
- `status` (text) — 'open' | 'resolved'
- `last_message_at`, `last_message_preview`, `last_message_sender`
- `admin_last_read_at`, `customer_last_read_at` (timestamptz) — used for unread counts
- `resolved_at`, `created_at`, `updated_at`

### chat_messages
- `id` (uuid, primary key)
- `conversation_id` (uuid, FK → chat_conversations.id ON DELETE CASCADE)
- `sender` (text) — 'customer' | 'admin'
- `sender_name` (text)
- `body` (text)
- `created_at` (timestamptz)

## 2. Security (RLS)
- RLS is enabled on both tables.
- There are NO policies for the `anon` role, so customers cannot read any chat
  data directly from Supabase. Customers only reach their own conversation through
  the site's API routes, which verify the conversation's secret token server-side.
- Authenticated users (admin dashboard) can SELECT, which also enables
  Supabase Realtime `postgres_changes` for the admin inbox. Writes go through the
  server API using the service role.

## 3. Realtime
Both tables are added to the `supabase_realtime` publication.
*/

CREATE TABLE IF NOT EXISTS chat_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  access_token_hash text NOT NULL,
  channel_key text NOT NULL UNIQUE,
  customer_name text NOT NULL,
  customer_email text,
  customer_phone text,
  tracking_number text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  last_message_preview text,
  last_message_sender text,
  admin_last_read_at timestamptz,
  customer_last_read_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chat_conversations_last_message_at ON chat_conversations (last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_status ON chat_conversations (status);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  sender text NOT NULL CHECK (sender IN ('customer', 'admin')),
  sender_name text,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation ON chat_messages (conversation_id, created_at);

ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auth_select_chat_conversations" ON chat_conversations;
CREATE POLICY "auth_select_chat_conversations"
ON chat_conversations FOR SELECT
TO authenticated USING (true);

DROP POLICY IF EXISTS "auth_select_chat_messages" ON chat_messages;
CREATE POLICY "auth_select_chat_messages"
ON chat_messages FOR SELECT
TO authenticated USING (true);

-- Enable Supabase Realtime for the admin inbox
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'chat_conversations'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE chat_conversations;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'chat_messages'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
    END IF;
  END IF;
END $$;
