import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { requireAuth, unauthorizedResponse, serverErrorResponse, badRequestResponse, notFoundResponse } from '@/lib/auth';
import { statusUpdateSchema } from '@/lib/validations';
import { logAdminActivity, createNotification, statusChangeNotification } from '@/lib/admin-events';
import type { Shipment } from '@/types';

/**
 * PATCH /api/shipments/[id]/status
 * Admin-only: Updates the shipment status and adds a history entry.
 * Also triggers the email notification hook for future email integration.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const body = await request.json();
    const parsed = statusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return badRequestResponse(parsed.error.errors[0]?.message || 'Invalid status update');
    }

    const supabase = createAdminClient();

    // Fetch the current shipment to get receiver_email and previous status
    const { data: current, error: fetchError } = await supabase
      .from('shipments')
      .select('id, status, receiver_email, tracking_number, receiver_name')
      .eq('id', params.id)
      .maybeSingle();

    if (fetchError || !current) {
      return notFoundResponse('Shipment not found');
    }

    const previousStatus = current.status;
    const newStatus = parsed.data.status;

    // Update the shipment status and current_location
    const { data: shipment, error: updateError } = await supabase
      .from('shipments')
      .update({
        status: newStatus,
        current_location: parsed.data.location,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .maybeSingle();

    if (updateError || !shipment) {
      return serverErrorResponse('Failed to update status');
    }

    // Add a history entry
    const { error: historyError } = await supabase.from('shipment_history').insert({
      shipment_id: params.id,
      status: newStatus,
      location: parsed.data.location,
      description: parsed.data.description,
      event_time: new Date().toISOString(),
    });

    if (historyError) {
      // Non-fatal — status was updated, history just failed to record
      console.error('Failed to add history entry:', historyError.message);
    }

    // ---- Email notification hook ----
    // When email service is configured, this is where we trigger it.
    // The notification payload is prepared here for future integration.
    if (previousStatus !== newStatus) {
      await logAdminActivity({
        action: 'status_update',
        entity_id: params.id,
        actor_email: user.email ?? 'admin',
        details: `${previousStatus} -> ${newStatus} at ${parsed.data.location}`,
      });
      await createNotification(statusChangeNotification(shipment as Shipment, newStatus));

      if (current.receiver_email) {
        const emailPayload = {
          to: current.receiver_email,
          tracking_number: current.tracking_number,
          receiver_name: current.receiver_name,
          previous_status: previousStatus,
          new_status: newStatus,
          location: parsed.data.location,
          description: parsed.data.description,
          timestamp: new Date().toISOString(),
        };
        // Future: call edge function to send email
        console.log('[Email Notification Hook] Status change detected:', {
          shipment_id: params.id,
          ...emailPayload,
        });
      }
    }

    return Response.json(shipment as Shipment);
  } catch {
    return serverErrorResponse();
  }
}
