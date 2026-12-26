import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { requireAuth, unauthorizedResponse, serverErrorResponse } from '@/lib/auth';
import { toAdminConversation } from '@/lib/chat';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/chat?status=open|resolved|all
 * Admin-only: lists live chat conversations with per-conversation unread counts.
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const status = new URL(request.url).searchParams.get('status') || 'all';
    const supabase = createAdminClient();

    let query = supabase
      .from('chat_conversations')
      .select('*')
      .order('last_message_at', { ascending: false })
      .limit(200);
    if (status === 'open' || status === 'resolved') query = query.eq('status', status);

    const { data: conversations, error } = await query;
    if (error) return serverErrorResponse('Failed to load conversations');

    // Unread = customer messages newer than the admin's last read time
    const ids = (conversations || []).map((c) => c.id);
    const unread: Record<string, number> = {};
    if (ids.length) {
      const { data: msgs } = await supabase
        .from('chat_messages')
        .select('conversation_id, created_at')
        .in('conversation_id', ids)
        .eq('sender', 'customer');
      const lastRead = new Map(
        (conversations || []).map((c) => [c.id, c.admin_last_read_at as string | null])
      );
      for (const m of msgs || []) {
        const read = lastRead.get(m.conversation_id);
        if (!read || new Date(m.created_at) > new Date(read)) {
          unread[m.conversation_id] = (unread[m.conversation_id] || 0) + 1;
        }
      }
    }

    const data = (conversations || []).map((c) => toAdminConversation(c, unread[c.id] || 0));
    const totalUnread = data.filter((c) => c.unread_count > 0).length;

    return Response.json({ data, unread_conversations: totalUnread });
  } catch {
    return serverErrorResponse();
  }
}
