import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import { serverErrorResponse, badRequestResponse, notFoundResponse } from '@/lib/auth';
import { publicCoordinate, publicPlace } from '@/lib/public-shipment';
import type { PublicShipment } from '@/types';

export const dynamic = 'force-dynamic';

/**
 * GET /api/shipments/track?number=STX-2026-000001
 * Public: tracking details for one exact tracking number. Tracking numbers are
 * sequential, so names, contact details and street addresses are never returned.
 */
export async function GET(request: NextRequest) {
  try {
    const number = new URL(request.url).searchParams.get('number')?.trim().toUpperCase();
    if (!number) return badRequestResponse('Tracking number is required');

    const supabase = createAdminClient();
    const { data: s, error } = await supabase
      .from('shipments')
      .select(
        'id, tracking_number, status, origin, destination, current_location, origin_lat, origin_lng, destination_lat, destination_lng, current_lat, current_lng, shipping_method, weight, estimated_delivery, actual_delivery'
      )
      .eq('tracking_number', number)
      .maybeSingle();

    if (error) return serverErrorResponse('Failed to look up shipment');
    if (!s) return notFoundResponse('Tracking number not found');

    const { data: history, error: historyError } = await supabase
      .from('shipment_history')
      .select('id, shipment_id, status, location, description, event_time, created_at')
      .eq('shipment_id', s.id)
      .order('event_time', { ascending: false });
    if (historyError) return serverErrorResponse('Failed to fetch shipment history');

    const { id: _id, ...shipment } = s;
    const result: PublicShipment = {
      ...shipment,
      origin: publicPlace(s.origin),
      destination: publicPlace(s.destination),
      current_location: publicPlace(s.current_location),
      origin_lat: publicCoordinate(s.origin_lat),
      origin_lng: publicCoordinate(s.origin_lng),
      destination_lat: publicCoordinate(s.destination_lat),
      destination_lng: publicCoordinate(s.destination_lng),
      current_lat: publicCoordinate(s.current_lat),
      current_lng: publicCoordinate(s.current_lng),
      events: (history || []).map((e) => ({ ...e, location: publicPlace(e.location) })),
    };
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return serverErrorResponse();
  }
}
