import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { badRequestResponse, serverErrorResponse } from '@/lib/auth';
import {
  CHAT_MESSAGE_MAX,
  cleanText,
  getCustomerConversation,
  insertChatMessage,
  toCustomerConversation,
} from '@/lib/chat';

export const dynamic = 'force-dynamic';

function invalidSession() {
  return Response.json({ error: 'Conversation not found' }, { status: 404 });
}

/**
 * GET /api/chat/session
 * Customer: returns their own conversation + full message history.
 * Requires x-chat-id and x-chat-token headers.
 */
export async function GET(request: NextRequest) {
  try {
    const conversation = await getCustomerConversation(request);
    if (!conversation) return invalidSession();

    const supabase = createAdminClient();
    const { data: messages, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', conversation.id)
      .order('created_at', { ascending: true });

    if (error) return serverErrorResponse('Failed to load messages');

    return Response.json({
      conversation: toCustomerConversation(conversation),
      messages: messages || [],
    });
  } catch {
    return serverErrorResponse();
  }
}

/**
 * POST /api/chat/session
 * Customer: sends a message in their own conversation.
 * A message on a resolved conversation automatically reopens it.
 */
export async function POST(request: NextRequest) {
  try {
    const conversation = await getCustomerConversation(request);
    if (!conversation) return invalidSession();

    const body = await request.json().catch(() => ({}));
    const text = cleanText(body.message, CHAT_MESSAGE_MAX);
    if (!text) return badRequestResponse('Message cannot be empty');

    if (conversation.status === 'resolved') {
      await createAdminClient()
        .from('chat_conversations')
        .update({ status: 'open', resolved_at: null })
        .eq('id', conversation.id);
    }

    const message = await insertChatMessage(
      conversation.id,
      'customer',
      conversation.customer_name,
      text
    );
    if (!message) return serverErrorResponse('Failed to send message');

    return Response.json({ message }, { status: 201 });
  } catch {
    return serverErrorResponse();
  }
}

/**
 * PATCH /api/chat/session
 * Customer: marks all admin messages in their conversation as read.
 */
export async function PATCH(request: NextRequest) {
  try {
    const conversation = await getCustomerConversation(request);
    if (!conversation) return invalidSession();

    const now = new Date().toISOString();
    await createAdminClient()
      .from('chat_conversations')
      .update({ customer_last_read_at: now })
      .eq('id', conversation.id);

    return Response.json({ customer_last_read_at: now });
  } catch {
    return serverErrorResponse();
  }
}
