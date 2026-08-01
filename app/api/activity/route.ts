import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { requireAuth, unauthorizedResponse, serverErrorResponse } from '@/lib/auth';

/**
 * GET /api/activity
 * Returns recent admin activity log entries, newest first.
 */
export async function GET(request: NextRequest) {
  const user = await requireAuth();
  if (!user) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(Number(searchParams.get('limit') || '30'), 200);

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('admin_activity')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) return serverErrorResponse('Failed to fetch activity');

    return Response.json({ data: data || [] });
  } catch {
    return serverErrorResponse();
  }
}
