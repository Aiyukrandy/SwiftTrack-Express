import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { requireAuth, unauthorizedResponse, serverErrorResponse } from '@/lib/auth';
import error from 'next/error';

/**
 * GET /api/notifications
 * Lists admin notifications, newest first. Optional ?unread=true filters unread only.
 */
export async function GET(request: NextRequest) {
  const user = await requireAuth();
  if (!user) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get('unread') === 'true';
    const limit = Math.min(
      Number(searchParams.get('limit') || '50'),
      200
    );

    const supabase = createAdminClient();
    let query = supabase
      .from('admin_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (unreadOnly) query = query.eq('is_read', false);

    const { data, error } = await query;
    if (error) return serverErrorResponse('Failed to fetch notifications');

    return Response.json({ data: data || [], unread: (data || []).filter((n) => !n.is_read).length });
  } catch {
    return serverErrorResponse();
  }
}

/**
 * PATCH /api/notifications
 * Marks notifications as read. Body: { ids?: string[], all?: boolean }
 */
export async function PATCH(request: NextRequest) {
  const user = await requireAuth();
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json().catch(() => ({}));
    const ids: string[] | undefined = body.ids;
    const all: boolean = !!body.all;

    const supabase = createAdminClient();
    let query = supabase.from('admin_notifications').update({ is_read: true });
    if (all) {
      query = query.eq('is_read', false);
    } else if (Array.isArray(ids) && ids.length > 0) {
      query = query.in('id', ids);
    } else {
      return Response.json({ error: 'Provide ids array or all=true' }, { status: 400 });
    }

    const { error } = await query;
    if (error) return serverErrorResponse('Failed to update notifications');

    return Response.json({ success: true });
  } catch {
    return serverErrorResponse();
  }
}

/**
 * DELETE /api/notifications?id=...  (single) or body { ids: [...] }
 */
export async function DELETE(request: NextRequest) {
  const user = await requireAuth();
  if (!user) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const singleId = searchParams.get('id');
    const body = await request.json().catch(() => ({}));
    const ids: string[] | undefined = body.ids;

    const supabase = createAdminClient();
    let query = supabase.from('admin_notifications').delete();
    if (singleId) {
      query = query.eq('id', singleId);
    } else if (Array.isArray(ids) && ids.length > 0) {
      query = query.in('id', ids);
    } else {
      return Response.json({ error: 'Provide id query param or ids array' }, { status: 400 });
    }

    const { error } = await query;
    if (error) return serverErrorResponse('Failed to delete notifications');

    return Response.json({ success: true });
  // } catch {
  //   console.error("API ERR", error);
  //   return serverErrorResponse();
  // }
  } catch (error) {
  console.error("NOTIFICATIONS API ERROR");
  console.error(error);

  if (error instanceof Error) {
    return Response.json(
      {
        error: error.message,
        stack: error.stack,
      },
      { status: 500 }
    );
  }

  return Response.json(
    {
      error: String(error),
    },
    { status: 500 }
  );
}
}
