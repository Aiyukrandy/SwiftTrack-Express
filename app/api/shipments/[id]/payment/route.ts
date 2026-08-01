import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { requireAuth, unauthorizedResponse, serverErrorResponse, badRequestResponse, notFoundResponse } from '@/lib/auth';
import { paymentStatusUpdateSchema } from '@/lib/validations';
import { logAdminActivity, createNotification, paymentChangeNotification } from '@/lib/admin-events';
import type { Shipment } from '@/types';

/**
 * PATCH /api/shipments/[id]/payment
 * Admin-only: Updates the payment status of a shipment.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const body = await request.json();
    const parsed = paymentStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return badRequestResponse(parsed.error.errors[0]?.message || 'Invalid payment status');
    }

    const supabase = createAdminClient();

    const { data: shipment, error } = await supabase
      .from('shipments')
      .update({
        payment_status: parsed.data.payment_status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .maybeSingle();

    if (error || !shipment) {
      return notFoundResponse('Shipment not found');
    }

    await logAdminActivity({
      action: 'payment_update',
      entity_id: params.id,
      actor_email: user.email ?? 'admin',
      details: `payment -> ${parsed.data.payment_status}`,
    });
    await createNotification(paymentChangeNotification(shipment as Shipment, parsed.data.payment_status));

    return Response.json(shipment as Shipment);
  } catch {
    return serverErrorResponse();
  }
}
