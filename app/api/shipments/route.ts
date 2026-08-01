import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';
import {
  requireAuth,
  unauthorizedResponse,
  serverErrorResponse,
  badRequestResponse,
} from '@/lib/auth';
import { searchSchema } from '@/lib/validations';
import { logAdminActivity, createNotification } from '@/lib/admin-events';
import type { Shipment, PaginatedResponse } from '@/types';
import { getCoordinates } from '@/lib/geocode';


export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    if (!user) return unauthorizedResponse();

    const { searchParams } = new URL(request.url);

    const query = searchParams.get('query') || '';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const perPage = parseInt(searchParams.get('perPage') || '20', 10);

    const parsed = searchSchema.safeParse({
      query,
      page,
      perPage,
    });

    if (!parsed.success) {
      return badRequestResponse(
        parsed.error.errors[0]?.message || 'Invalid search parameters'
      );
    }


    const supabase = createAdminClient();

    let queryBuilder = supabase
      .from('shipments')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });


    const searchTerm = parsed.data.query.trim();

    if (searchTerm) {
      queryBuilder = queryBuilder.or(
        `tracking_number.ilike.%${searchTerm}%,reference_number.ilike.%${searchTerm}%,receiver_name.ilike.%${searchTerm}%,receiver_phone.ilike.%${searchTerm}%`
      );
    }


    const offset =
      (parsed.data.page - 1) * parsed.data.perPage;


    queryBuilder = queryBuilder.range(
      offset,
      offset + parsed.data.perPage - 1
    );


    const { data, error, count } = await queryBuilder;


    if (error) {
      return serverErrorResponse('Failed to fetch shipments');
    }


    const result: PaginatedResponse<Shipment> = {
      data: (data || []) as Shipment[],
      total: count || 0,
      page: parsed.data.page,
      perPage: parsed.data.perPage,
    };


    return Response.json(result);

  } catch {
    return serverErrorResponse();
  }
}





export async function POST(request: NextRequest) {

  try {

    const user = await requireAuth();

    if (!user) return unauthorizedResponse();


    const body = await request.json();


    const { createShipmentSchema } = await import('@/lib/validations');


    const parsed = createShipmentSchema.safeParse(body);


    if (!parsed.success) {
      return badRequestResponse(
        parsed.error.errors[0]?.message || 'Invalid shipment data'
      );
    }



    const {
      generateTrackingNumber,
      generateBarcode,
      generateQrCode,
    } = await import('@/lib/tracking-number');


    const trackingNumber = await generateTrackingNumber();

    const barcode = generateBarcode(trackingNumber);

    const qrCode = generateQrCode(trackingNumber);



    const supabase = createAdminClient();



    // GET COORDINATES FROM OPENSTREETMAP

const originCoords = await getCoordinates(parsed.data.origin);
const destinationCoords = await getCoordinates(parsed.data.destination);




    if (parsed.data.reference_number) {

      const { data: existing } = await supabase
        .from('shipments')
        .select('id')
        .eq(
          'reference_number',
          parsed.data.reference_number
        )
        .maybeSingle();



      if (existing) {

        return badRequestResponse(
          'Reference number already exists'
        );

      }

    }




    const insertData = {


      tracking_number: trackingNumber,

      reference_number:
        parsed.data.reference_number || null,


      sender_name: parsed.data.sender_name,

      sender_address: parsed.data.sender_address,


      receiver_name: parsed.data.receiver_name,

      recipient_name: parsed.data.receiver_name,


      receiver_email:
        parsed.data.receiver_email || null,


      receiver_phone:
        parsed.data.receiver_phone || null,


      recipient_address:
        parsed.data.destination,


      origin: parsed.data.origin,


      destination:
        parsed.data.destination,


      current_location:
        parsed.data.origin,



      origin_lat: originCoords.lat,

      origin_lng: originCoords.lng,


      destination_lat: destinationCoords.lat,

      destination_lng: destinationCoords.lng,


      current_lat: originCoords.lat,

      current_lng: originCoords.lng,


      progress: 0,


      simulation_interval: 1,


      last_simulation_update: null,



      shipping_method:
        parsed.data.shipping_method,


      weight:
        parsed.data.weight,


      package_description:
        parsed.data.package_description || null,


      status: 'shipment_created',


      payment_status: 'awaiting_payment',



      priority_level:
        parsed.data.priority_level,


      estimated_delivery:
        parsed.data.estimated_delivery || null,


      barcode,

      qr_code: qrCode,

    };





    const { data: shipment, error } =
      await supabase
        .from('shipments')
        .insert(insertData)
        .select()
        .single();



    if (error) {

      console.error(error);

      return serverErrorResponse(
        'Failed to create shipment'
      );

    }





    await supabase
      .from('shipment_history')
      .insert({

        shipment_id: shipment.id,

        status: 'shipment_created',

        location: parsed.data.origin,

        description:
          'Shipment created and registered in system',

        event_time:
          new Date().toISOString(),

      });





    await logAdminActivity({

      action: 'create',

      entity_id: shipment.id,

      actor_email: user.email ?? 'admin',

      details:
        `Created ${shipment.tracking_number} to ${parsed.data.destination}`,

    });





    await createNotification({

      type: 'shipment_created',

      title: 'New shipment created',

      message:
        `Shipment ${shipment.tracking_number} created for ${parsed.data.receiver_name}, heading to ${parsed.data.destination}.`,

      shipment_id: shipment.id,

      tracking_number:
        shipment.tracking_number,

    });





    return Response.json(
      shipment as Shipment,
      { status: 201 }
    );



  } catch (error) {

    console.error(error);


    return Response.json(

      {
        error:
          error instanceof Error
            ? error.message
            : String(error),
      },

      {
        status: 500,
      }

    );

  }

}