import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import type { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import type { ChatMessage } from '@/types';

/**
 * Server-only helpers for the live chat.
 * Customers are anonymous, so each conversation is protected by a random secret
 * token that only the customer's browser holds. We store only its SHA-256 hash.
 */

export const CHAT_MESSAGE_MAX = 2000;

export function generateSecret(bytes = 32) {
  return randomBytes(bytes).toString('base64url');
}

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function customerChannelName(channelKey: string) {
  return `livechat-${channelKey}`;
}

/**
 * Loads the conversation identified by the x-chat-id / x-chat-token headers,
 * returning it only if the token matches. Returns null otherwise.
 */
export async function getCustomerConversation(request: NextRequest) {
  const id = request.headers.get('x-chat-id');
  const token = request.headers.get('x-chat-token');
  if (!id || !token || !/^[0-9a-f-]{36}$/i.test(id)) return null;

  const supabase = createAdminClient();
  const { data } = await supabase
    .from('chat_conversations')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!data || !safeEqual(data.access_token_hash, hashToken(token))) return null;
  return data;
}

/** Strips server-only fields before sending a conversation to the customer. */
export function toCustomerConversation(c: Record<string, any>) {
  return {
    id: c.id,
    customer_name: c.customer_name,
    status: c.status,
    channel_key: c.channel_key,
    admin_last_read_at: c.admin_last_read_at,
    customer_last_read_at: c.customer_last_read_at,
    created_at: c.created_at,
  };
}

/** Strips server-only fields before sending a conversation to the admin. */
export function toAdminConversation(c: Record<string, any>, unreadCount = 0) {
  const { access_token_hash, channel_key, ...rest } = c;
  return { ...rest, unread_count: unreadCount };
}

/**
 * Pushes an event to the customer's private broadcast channel via Supabase Realtime.
 * Failures are non-fatal: the widget also polls as a fallback.
 */
export async function broadcastToCustomer(
  channelKey: string,
  event: 'message' | 'status' | 'read',
  payload: Record<string, unknown> | ChatMessage
) {
  try {
    const supabase = createAdminClient();
    const channel = supabase.channel(customerChannelName(channelKey));
    await channel.httpSend(event, payload);
    await supabase.removeChannel(channel);
  } catch (err) {
    console.error('[chat] broadcast failed', err);
  }
}

/** Inserts a message and updates the conversation's last-message metadata. */
export async function insertChatMessage(
  conversationId: string,
  sender: 'customer' | 'admin',
  senderName: string | null,
  body: string
) {
  const supabase = createAdminClient();
  const now = new Date().toISOString();

  const { data: message, error } = await supabase
    .from('chat_messages')
    .insert({ conversation_id: conversationId, sender, sender_name: senderName, body, created_at: now })
    .select()
    .single();

  if (error || !message) return null;

  const update: Record<string, unknown> = {
    last_message_at: now,
    last_message_preview: body.slice(0, 140),
    last_message_sender: sender,
    updated_at: now,
  };
  // The sender has obviously read everything up to their own message
  if (sender === 'admin') update.admin_last_read_at = now;
  else update.customer_last_read_at = now;

  await supabase.from('chat_conversations').update(update).eq('id', conversationId);
  return message as ChatMessage;
}

export function cleanText(value: unknown, max: number) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}
