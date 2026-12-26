import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import {
  requireAuth,
  unauthorizedResponse,
  serverErrorResponse,
  badRequestResponse,
  notFoundResponse,
} from '@/lib/auth';
import {
  CHAT_MESSAGE_MAX,
  broadcastToCustomer,
  cleanText,
  insertChatMessage,
  toAdminConversation,
} from '@/lib/chat';

export const dynamic = 'force-dynamic';

async function loadConversation(id: string) {
  const { data } = await createAdminClient()
    .from('chat_conversations')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  return data;
}

/**
 * GET /api/admin/chat/[id]
 * Admin-only: returns a conversation with its messages and marks it as read.
 */
export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const conversation = await loadConversation(params.id);
    if (!conversation) return notFoundResponse('Conversation not found');

    const supabase = createAdminClient();
    const { data: messages, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', params.id)
      .order('created_at', { ascending: true });
    if (error) return serverErrorResponse('Failed to load messages');

    const now = new Date().toISOString();
    await supabase
      .from('chat_conversations')
      .update({ admin_last_read_at: now })
      .eq('id', params.id);
    await broadcastToCustomer(conversation.channel_key, 'read', { admin_last_read_at: now });

    return Response.json({
      conversation: toAdminConversation({ ...conversation, admin_last_read_at: now }),
      messages: messages || [],
    });
  } catch {
    return serverErrorResponse();
  }
}

/**
 * POST /api/admin/chat/[id]
 * Admin-only: sends a reply. The customer receives it instantly via Realtime broadcast.
 */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const conversation = await loadConversation(params.id);
    if (!conversation) return notFoundResponse('Conversation not found');

    const body = await request.json().catch(() => ({}));
    const text = cleanText(body.message, CHAT_MESSAGE_MAX);
    if (!text) return badRequestResponse('Message cannot be empty');

    const message = await insertChatMessage(params.id, 'admin', 'SwiftTrack Support', text);
    if (!message) return serverErrorResponse('Failed to send reply');

    await broadcastToCustomer(conversation.channel_key, 'message', message);

    return Response.json({ message }, { status: 201 });
  } catch {
    return serverErrorResponse();
  }
}

/**
 * PATCH /api/admin/chat/[id]
 * Admin-only: resolves or reopens a conversation. Body: { status: 'open' | 'resolved' }
 */
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const body = await request.json().catch(() => ({}));
    if (body.status !== 'open' && body.status !== 'resolved') {
      return badRequestResponse('Status must be "open" or "resolved"');
    }

    const now = new Date().toISOString();
    const { data, error } = await createAdminClient()
      .from('chat_conversations')
      .update({
        status: body.status,
        resolved_at: body.status === 'resolved' ? now : null,
        updated_at: now,
      })
      .eq('id', params.id)
      .select()
      .maybeSingle();

    if (error) return serverErrorResponse('Failed to update conversation');
    if (!data) return notFoundResponse('Conversation not found');

    await broadcastToCustomer(data.channel_key, 'status', { status: data.status });

    return Response.json({ conversation: toAdminConversation(data) });
  } catch {
    return serverErrorResponse();
  }
}
