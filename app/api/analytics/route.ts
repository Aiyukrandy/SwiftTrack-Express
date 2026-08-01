import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { requireAuth, unauthorizedResponse, serverErrorResponse } from '@/lib/auth';

/**
 * GET /api/analytics
 * Aggregated analytics for the dashboard + analytics page.
 * Returns: statusCounts, paymentCounts, priorityCounts, monthlyVolume, methodCounts,
 * deliveryPerformance (on-time vs delayed vs pending).
 */
export async function GET(_request: NextRequest) {
  const user = await requireAuth();
  if (!user) return unauthorizedResponse();

  try {
    const supabase = createAdminClient();
    const { data: shipments, error } = await supabase
      .from('shipments')
      .select('status, payment_status, priority_level, shipping_method, created_at, estimated_delivery, actual_delivery');

    if (error) return serverErrorResponse('Failed to fetch analytics');

    const rows = shipments || [];

    const statusCounts: Record<string, number> = {};
    const paymentCounts: Record<string, number> = {};
    const priorityCounts: Record<string, number> = {};
    const methodCounts: Record<string, number> = {};

    // Monthly delivery volume keyed by YYYY-MM
    const monthlyVolume: Record<string, { created: number; delivered: number }> = {};
    const now = new Date();
    // Seed last 12 months so the chart shows a continuous timeline
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyVolume[key] = { created: 0, delivered: 0 };
    }

    let onTime = 0;
    let delayed = 0;
    let pending = 0;

    for (const s of rows) {
      statusCounts[s.status] = (statusCounts[s.status] || 0) + 1;
      paymentCounts[s.payment_status] = (paymentCounts[s.payment_status] || 0) + 1;
      priorityCounts[s.priority_level] = (priorityCounts[s.priority_level] || 0) + 1;
      methodCounts[s.shipping_method] = (methodCounts[s.shipping_method] || 0) + 1;

      const created = new Date(s.created_at);
      const cKey = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyVolume[cKey]) monthlyVolume[cKey].created += 1;

      if (s.status === 'delivered') {
        const dKey = s.actual_delivery
          ? `${new Date(s.actual_delivery).getFullYear()}-${String(new Date(s.actual_delivery).getMonth() + 1).padStart(2, '0')}`
          : cKey;
        if (monthlyVolume[dKey]) monthlyVolume[dKey].delivered += 1;

        if (s.estimated_delivery) {
          if (s.actual_delivery && new Date(s.actual_delivery) <= new Date(s.estimated_delivery)) {
            onTime += 1;
          } else if (s.actual_delivery) {
            delayed += 1;
          } else {
            pending += 1;
          }
        } else {
          onTime += 1;
        }
      } else if (['in_transit', 'out_for_delivery', 'sorting_facility', 'customs_clearance', 'local_distribution_center', 'package_received', 'shipment_created'].includes(s.status)) {
        pending += 1;
      }
    }

    const monthly = Object.entries(monthlyVolume).map(([month, v]) => ({
      month,
      created: v.created,
      delivered: v.delivered,
    }));

    return Response.json({
      total: rows.length,
      statusCounts,
      paymentCounts,
      priorityCounts,
      methodCounts,
      monthly,
      deliveryPerformance: { onTime, delayed, pending },
    });
  } catch {
    return serverErrorResponse();
  }
}
