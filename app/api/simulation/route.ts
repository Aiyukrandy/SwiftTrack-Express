import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";

export async function GET() {
  try {
    const supabase = createAdminClient();

    const { data: shipments, error } = await supabase
      .from("shipments")
      .select("*")
      .neq("status", "delivered");

    if (error) {
      return NextResponse.json(error, { status: 500 });
    }

    const now = Date.now();

    for (const shipment of shipments ?? []) {
      if (
        shipment.current_lat == null ||
        shipment.current_lng == null ||
        shipment.destination_lat == null ||
        shipment.destination_lng == null
      ) {
        continue;
      }

      const last = shipment.last_simulation_update
        ? new Date(shipment.last_simulation_update).getTime()
        : 0;

      const interval =
        (shipment.simulation_interval || 1) * 60 * 60 * 1000;

      if (now - last < interval) {
        continue;
      }

      const currentLat = Number(shipment.current_lat);
      const currentLng = Number(shipment.current_lng);

      const destinationLat = Number(shipment.destination_lat);
      const destinationLng = Number(shipment.destination_lng);

      const nextLat =
        currentLat + (destinationLat - currentLat) * 0.08;

      const nextLng =
        currentLng + (destinationLng - currentLng) * 0.08;

      let progress = shipment.progress ?? 0;

      progress = Math.min(progress + 8, 100);

      let status = shipment.status;

      if (progress >= 100) {
        status = "delivered";
      } else if (progress >= 90) {
        status = "out_for_delivery";
      } else if (progress >= 65) {
        status = "local_distribution_center";
      } else if (progress >= 45) {
        status = "customs_clearance";
      } else if (progress >= 25) {
        status = "in_transit";
      } else if (progress >= 10) {
        status = "package_received";
      }

      await supabase
        .from("shipments")
        .update({
          current_lat: nextLat,
          current_lng: nextLng,
          progress,
          status,
          last_simulation_update: new Date().toISOString(),
        })
        .eq("id", shipment.id);
    }

    return NextResponse.json({
      success: true,
    });
  } catch (err) {
    console.error(err);

    return NextResponse.json(
      {
        error: "Simulation failed",
      },
      {
        status: 500,
      }
    );
  }
}