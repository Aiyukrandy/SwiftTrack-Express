import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { requireAuth, unauthorizedResponse, serverErrorResponse, badRequestResponse, notFoundResponse } from '@/lib/auth';

/**
 * GET /api/customers?query=...
 * Lists customers. Derives the list from shipments' sender/receiver info plus the
 * customers table. Supports a free-text search query.
 */
export async function GET(request: NextRequest) {
  const user = await requireAuth();
  if (!user) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('query') || '').trim();

    const supabase = createAdminClient();
    let dbQuery = supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false });

    if (query) {
      dbQuery = dbQuery.or(`full_name.ilike.%${query}%,email.ilike.%${query}%,phone_number.ilike.%${query}%`);
    }

    const { data: customers, error } = await dbQuery;
    if (error) return serverErrorResponse('Failed to fetch customers');

    // Also aggregate customer-like records from shipments (senders) so the admin
    // sees everyone who has interacted with the system even if not in customers table.
    const { data: shipments } = await supabase
      .from('shipments')
      .select('sender_name, receiver_name, receiver_email, receiver_phone, destination, created_at');

    type AggregatedCustomer = {
      id: string;
      full_name: string;
      email: string | null;
      phone_number: string | null;
      address: string | null;
      shipment_count: number;
      last_shipment: string | null;
      source: 'customers' | 'shipments';
    };

    const map = new Map<string, AggregatedCustomer>();

    for (const c of customers || []) {
      const key = (c.email || c.full_name || c.id).toLowerCase();
      map.set(key, {
        id: c.id,
        full_name: c.full_name,
        email: c.email,
        phone_number: c.phone_number,
        address: c.address,
        shipment_count: 0,
        last_shipment: null,
        source: 'customers',
      });
    }

    for (const s of shipments || []) {
      const name = s.receiver_name || s.sender_name;
      if (!name) continue;
      const key = (s.receiver_email || name).toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.shipment_count += 1;
        if (!existing.last_shipment || s.created_at > existing.last_shipment) {
          existing.last_shipment = s.created_at;
        }
        if (!existing.email && s.receiver_email) existing.email = s.receiver_email;
        if (!existing.phone_number && s.receiver_phone) existing.phone_number = s.receiver_phone;
        if (!existing.address) existing.address = s.destination;
      } else {
        map.set(key, {
          id: key,
          full_name: name,
          email: s.receiver_email || null,
          phone_number: s.receiver_phone || null,
          address: s.destination || null,
          shipment_count: 1,
          last_shipment: s.created_at,
          source: 'shipments',
        });
      }
    }

    let aggregated = Array.from(map.values());
    if (query) {
      const q = query.toLowerCase();
      aggregated = aggregated.filter(
        (c) =>
          c.full_name.toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q) ||
          (c.phone_number || '').toLowerCase().includes(q)
      );
    }
    aggregated.sort((a, b) => b.shipment_count - a.shipment_count);

    return Response.json({ data: aggregated });
  } catch {
    return serverErrorResponse();
  }
}

/**
 * POST /api/customers
 * Creates a customer record.
 */
export async function POST(request: NextRequest) {
  const user = await requireAuth();
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json().catch(() => ({}));
    const { full_name, email, phone_number, address } = body;
    if (!full_name || typeof full_name !== 'string') {
      return badRequestResponse('full_name is required');
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('customers')
      .insert({
        full_name: full_name.trim(),
        email: email?.trim() || null,
        phone_number: phone_number?.trim() || null,
        address: address?.trim() || null,
      })
      .select()
      .single();

    if (error) return serverErrorResponse('Failed to create customer');
    return Response.json(data, { status: 201 });
  } catch {
    return serverErrorResponse();
  }
}

/**
 * PUT /api/customers?id=...
 * Updates a customer record.
 */
export async function PUT(request: NextRequest) {
  const user = await requireAuth();
  if (!user) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return badRequestResponse('id query param is required');

    const body = await request.json().catch(() => ({}));
    const update: Record<string, string | null> = {};
    if (typeof body.full_name === 'string') update.full_name = body.full_name.trim();
    if (body.email !== undefined) update.email = body.email?.trim() || null;
    if (body.phone_number !== undefined) update.phone_number = body.phone_number?.trim() || null;
    if (body.address !== undefined) update.address = body.address?.trim() || null;
    update.updated_at = new Date().toISOString();

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('customers')
      .update(update)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) return serverErrorResponse('Failed to update customer');
    if (!data) return notFoundResponse('Customer not found');
    return Response.json(data);
  // } catch {
  //   return serverErrorResponse();
  // }
  }
  catch (error) {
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
