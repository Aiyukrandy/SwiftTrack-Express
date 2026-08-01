import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { requireAuth, unauthorizedResponse, serverErrorResponse, badRequestResponse, notFoundResponse } from '@/lib/auth';
import { addNoteSchema } from '@/lib/validations';
import { logAdminActivity, createNotification } from '@/lib/admin-events';

/**
 * POST /api/shipments/[id]/notes
 * Admin-only: Adds a note to a shipment.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const body = await request.json();
    const parsed = addNoteSchema.safeParse(body);
    if (!parsed.success) {
      return badRequestResponse(parsed.error.errors[0]?.message || 'Invalid note');
    }

    const supabase = createAdminClient();

    // Verify the shipment exists
    const { data: shipment } = await supabase
      .from('shipments')
      .select('id, tracking_number')
      .eq('id', params.id)
      .maybeSingle();

    if (!shipment) {
      return notFoundResponse('Shipment not found');
    }

    const { data: note, error } = await supabase
      .from('shipment_notes')
      .insert({
        shipment_id: params.id,
        note: parsed.data.note,
        created_by: user.email || parsed.data.created_by,
      })
      .select()
      .single();

    if (error) {
      return serverErrorResponse('Failed to add note');
    }

    await logAdminActivity({
      action: 'note_add',
      entity_id: params.id,
      actor_email: user.email || parsed.data.created_by,
      details: `Note added to shipment ${params.id}`,
    });
    await createNotification({
      type: 'note_added',
      title: 'Note added',
      message: `A note was added to shipment ${shipment?.tracking_number ?? params.id}.`,
      shipment_id: params.id,
      tracking_number: shipment?.tracking_number ?? null,
    });

    return Response.json(note, { status: 201 });
  } catch {
    return serverErrorResponse();
  }
}
