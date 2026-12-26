import { createClient } from '@/lib/supabase-server';
import { createAdminClient } from '@/lib/supabase-admin';
import type { Admin } from '@/types';

/**
 * Checks whether the current request has an authenticated Supabase session.
 * Returns the user object if authenticated, or null if not.
 * Use this in API route handlers to protect endpoints.
 */
export async function getAuthenticatedUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/**
 * Requires a signed-in admin. Being signed in is not enough: the account must be
 * listed in admin_users, because anyone can register a Supabase account.
 * Returns null otherwise (the caller should respond with 401).
 */
export async function requireAuth() {
  const user = await getAuthenticatedUser();
  if (!user) return null;

  const { data, error } = await createAdminClient()
    .from('admin_users')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error || !data) return null;

  return user;
}

/**
 * Returns the admin profile for the authenticated user, if one exists.
 * Currently the admin record lives in Supabase Auth; this returns
 * a normalized Admin object derived from the auth user.
 */
export async function getAdminProfile(): Promise<Admin | null> {
  const user = await getAuthenticatedUser();
  if (!user) return null;

  return {
    id: user.id,
    full_name: user.user_metadata?.full_name || 'Administrator',
    email: user.email ?? '',
    role: (user.user_metadata?.role as Admin['role']) || 'admin',
    created_at: user.created_at ?? new Date().toISOString(),
    updated_at: user.updated_at ?? new Date().toISOString(),
  };
}

/**
 * Sends a 401 JSON response.
 */
export function unauthorizedResponse() {
  return Response.json(
    { error: 'Authentication required' },
    { status: 401 }
  );
}

/**
 * Sends a 403 JSON response.
 */
export function forbiddenResponse(message = 'Insufficient permissions') {
  return Response.json({ error: message }, { status: 403 });
}

/**
 * Sends a 404 JSON response.
 */
export function notFoundResponse(message = 'Resource not found') {
  return Response.json({ error: message }, { status: 404 });
}

/**
 * Sends a 500 JSON response.
 */
export function serverErrorResponse(message = 'Internal server error') {
  return Response.json({ error: message }, { status: 500 });
}

/**
 * Sends a 400 JSON response for validation errors.
 */
export function badRequestResponse(message: string) {
  return Response.json({ error: message }, { status: 400 });
}
