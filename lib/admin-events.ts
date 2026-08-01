import { createAdminClient } from '@/lib/supabase-admin';
import type {
  AdminActionType,
  AdminNotification,
  NotificationType,
  Shipment,
} from '@/types';

/**
 * Records an entry in the admin activity audit log.
 * Best-effort: failures are logged but never throw, so callers don't have to
 * wrap this in try/catch for the primary operation to succeed.
 */
export async function logAdminActivity(input: {
  action: AdminActionType;
  entity_type?: string;
  entity_id?: string | null;
  actor_email?: string;
  details?: string | null;
}): Promise<void> {
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from('admin_activity').insert({
      action: input.action,
      entity_type: input.entity_type ?? 'shipment',
      entity_id: input.entity_id ?? null,
      actor_email: input.actor_email ?? 'admin',
      details: input.details ?? null,
    });
    if (error) console.error('[admin_activity] insert failed:', error.message);
  } catch (err) {
    console.error('[admin_activity] unexpected error:', err);
  }
}

/**
 * Creates a notification record for the admin notification center.
 * Best-effort, like logAdminActivity.
 */
export async function createNotification(input: {
  type: NotificationType;
  title: string;
  message: string;
  shipment_id?: string | null;
  tracking_number?: string | null;
}): Promise<AdminNotification | null> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('admin_notifications')
      .insert({
        type: input.type,
        title: input.title,
        message: input.message,
        shipment_id: input.shipment_id ?? null,
        tracking_number: input.tracking_number ?? null,
      })
      .select()
      .single();
    if (error) {
      console.error('[admin_notifications] insert failed:', error.message);
      return null;
    }
    return data as AdminNotification;
  } catch (err) {
    console.error('[admin_notifications] unexpected error:', err);
    return null;
  }
}

// Convenience: standard notification payload for a shipment status change.
export function statusChangeNotification(shipment: Shipment, newStatus: string) {
  const isDelivery = newStatus === 'delivered';
  return {
    type: (isDelivery ? 'delivery_completed' : 'status_updated') as NotificationType,
    title: isDelivery ? 'Delivery completed' : 'Shipment status updated',
    message: isDelivery
      ? `Shipment ${shipment.tracking_number} has been delivered.`
      : `Shipment ${shipment.tracking_number} status changed to ${newStatus.replace(/_/g, ' ')}.`,
    shipment_id: shipment.id,
    tracking_number: shipment.tracking_number,
  };
}

// Convenience: notification payload for a payment status change.
export function paymentChangeNotification(
  shipment: Shipment,
  newPaymentStatus: string
) {
  const isPaid = newPaymentStatus === 'paid';
  return {
    type: (isPaid ? 'payment_received' : 'payment_updated') as NotificationType,
    title: isPaid ? 'Payment received' : 'Payment status updated',
    message: isPaid
      ? `Payment received for shipment ${shipment.tracking_number}.`
      : `Shipment ${shipment.tracking_number} payment status set to ${newPaymentStatus.replace(/_/g, ' ')}.`,
    shipment_id: shipment.id,
    tracking_number: shipment.tracking_number,
  };
}
