import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { badRequestResponse, serverErrorResponse } from '@/lib/auth';
import {
  CHAT_MESSAGE_MAX,
  cleanText,
  generateSecret,
  hashToken,
  insertChatMessage,
  toCustomerConversation,
} from '@/lib/chat';

/**
 * POST /api/chat/conversations
 * Public: a customer starts a new live chat conversation.
 * Returns the conversation id and a secret token; the browser keeps the token
 * and must send it with every subsequent request for this conversation.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const name = cleanText(body.name, 100);
    const email = cleanText(body.email, 200) || null;
    const phone = cleanText(body.phone, 40) || null;
    const trackingNumber = cleanText(body.tracking_number, 40).toUpperCase() || null;
    const message = cleanText(body.message, CHAT_MESSAGE_MAX);

    if (!name) return badRequestResponse('Please enter your name');
    if (!email && !phone) return badRequestResponse('Please enter an email or phone number');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return badRequestResponse('Please enter a valid email address');
    }
    if (!message) return badRequestResponse('Please enter a message');

    const token = generateSecret();
    const supabase = createAdminClient();

    const { data: conversation, error } = await supabase
      .from('chat_conversations')
      .insert({
        access_token_hash: hashToken(token),
        channel_key: generateSecret(24),
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        tracking_number: trackingNumber,
        status: 'open',
      })
      .select()
      .single();

    if (error || !conversation) {
      console.error('[chat] create conversation failed', error?.message);
      return serverErrorResponse('Could not start the conversation');
    }

    const first = await insertChatMessage(conversation.id, 'customer', name, message);

    return Response.json(
      {
        token,
        conversation: toCustomerConversation({
          ...conversation,
          customer_last_read_at: first?.created_at ?? null,
        }),
        messages: first ? [first] : [],
      },
      { status: 201 }
    );
  } catch {
    return serverErrorResponse();
  }
}
