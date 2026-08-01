import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { requireAuth, unauthorizedResponse, serverErrorResponse, badRequestResponse, notFoundResponse } from '@/lib/auth';
import { logAdminActivity, createNotification } from '@/lib/admin-events';
import { updateShipmentSchema } from '@/lib/validations';
import type { Shipment, ShipmentWithDetails } from '@/types';

/**
 * GET /api/shipments/[id]
 * Admin-only: Gets a single shipment with full details (history + notes).
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const supabase = createAdminClient();

    const { data: shipment, error } = await supabase
      .from('shipments')
      .select('*')
      .eq('id', params.id)
      .maybeSingle();

    if (error || !shipment) {
      return notFoundResponse('Shipment not found');
    }

    // Fetch history and notes in parallel
    const [historyResult, notesResult] = await Promise.all([
      supabase
        .from('shipment_history')
        .select('*')
        .eq('shipment_id', params.id)
        .order('event_time', { ascending: false }),
      supabase
        .from('shipment_notes')
        .select('*')
        .eq('shipment_id', params.id)
        .order('created_at', { ascending: false }),
    ]);

    const result: ShipmentWithDetails = {
      ...(shipment as Shipment),
      history: (historyResult.data || []) as ShipmentWithDetails['history'],
      notes: (notesResult.data || []) as ShipmentWithDetails['notes'],
    };

    return Response.json(result);
  } catch {
    return serverErrorResponse();
  }
}

/**
 * PUT /api/shipments/[id]
 * Admin-only: Updates shipment fields.
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const body = await request.json();
    const parsed = updateShipmentSchema.safeParse(body);
    if (!parsed.success) {
      return badRequestResponse(parsed.error.errors[0]?.message || 'Invalid update data');
    }

    const supabase = createAdminClient();

    // Check reference_number uniqueness if being updated
    if (parsed.data.reference_number) {
      const { data: existing } = await supabase
        .from('shipments')
        .select('id')
        .eq('reference_number', parsed.data.reference_number)
        .neq('id', params.id)
        .maybeSingle();
      if (existing) {
        return badRequestResponse('Reference number already exists');
      }
    }

    // Sync recipient_name with receiver_name if receiver_name is updated
    const updateData: Record<string, unknown> = { ...parsed.data, updated_at: new Date().toISOString() };
    if (parsed.data.receiver_name) {
      updateData.recipient_name = parsed.data.receiver_name;
    }
    if (parsed.data.destination) {
      updateData.recipient_address = parsed.data.destination;
    }

    const { data: shipment, error } = await supabase
      .from('shipments')
      .update(updateData)
      .eq('id', params.id)
      .select()
      .maybeSingle();

    if (error || !shipment) {
      return notFoundResponse('Shipment not found');
    }

    return Response.json(shipment as Shipment);
  } catch {
    return serverErrorResponse();
  }
}

/**
 * DELETE /api/shipments/[id]
 * Admin-only: Deletes a shipment (cascades to history and notes).
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const supabase = createAdminClient();

    const { error, count } = await supabase
      .from('shipments')
      .delete({ count: 'exact' })
      .eq('id', params.id);

    if (error) {
      return serverErrorResponse('Failed to delete shipment');
    }

    if (count === 0) {
      return notFoundResponse('Shipment not found');
    }

    await logAdminActivity({
      action: 'delete',
      entity_id: params.id,
      actor_email: user.email ?? 'admin',
      details: `Deleted shipment ${params.id}`,
    });
    await createNotification({
      type: 'shipment_deleted',
      title: 'Shipment deleted',
      message: `Shipment record ${params.id} was removed from the system.`,
      shipment_id: null,
      tracking_number: null,
    });

    return Response.json({ success: true });
  } catch {
    return serverErrorResponse();
  }
}
