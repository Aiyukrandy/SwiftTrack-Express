import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { serverErrorResponse, badRequestResponse, notFoundResponse } from '@/lib/auth';
import type { ShipmentWithDetails } from '@/types';

/**
 * GET /api/shipments/track?number=STX-2026-000001
 * Public (no auth): Gets a shipment by tracking number with history.
 * This is the endpoint used by the public tracking page.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const trackingNumber = searchParams.get('number');

    if (!trackingNumber || trackingNumber.trim().length === 0) {
      return badRequestResponse('Tracking number is required');
    }

    // Sanitize: uppercase and trim
    const sanitizedNumber = trackingNumber.trim().toUpperCase();

    const supabase = createClient();

    // Fetch the shipment by tracking number
    const { data: shipment, error: shipmentError } = await supabase
      .from('shipments')
      .select('*')
      .eq('tracking_number', sanitizedNumber)
      .maybeSingle();

    if (shipmentError || !shipment) {
      return notFoundResponse('Tracking number not found');
    }

    // Fetch history entries
    const { data: history, error: historyError } = await supabase
      .from('shipment_history')
      .select('*')
      .eq('shipment_id', shipment.id)
      .order('event_time', { ascending: false });

    if (historyError) {
      return serverErrorResponse('Failed to fetch shipment history');
    }

    const result: ShipmentWithDetails = {
      ...shipment,
      history: history || [],
      notes: [],
    };

    return Response.json(result);
  } catch {
    return serverErrorResponse();
  }
}
