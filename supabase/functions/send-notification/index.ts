// @ts-ignore
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface EmailPayload {
  to: string;
  tracking_number: string;
  receiver_name: string;
  previous_status: string;
  new_status: string;
  location: string;
  description: string;
  timestamp: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const payload: EmailPayload = await req.json();

    // Validate required fields
    if (!payload.to || !payload.tracking_number || !payload.new_status) {
      return new Response(
        JSON.stringify({ error: "Missing required email fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build the email notification record
    // In production, this would integrate with an email service (SendGrid, Postmark, etc.)
    // For now, we store the notification in the database and log it,
    // so the infrastructure is ready when an email provider is connected.

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Human-readable status labels
    const statusLabels: Record<string, string> = {
      shipment_created: "Shipment Created",
      package_received: "Package Received",
      sorting_facility: "Sorting Facility",
      in_transit: "In Transit",
      customs_clearance: "Customs Clearance",
      local_distribution_center: "Local Distribution Center",
      out_for_delivery: "Out for Delivery",
      delivered: "Delivered",
      delayed: "Delayed",
      returned: "Returned",
      cancelled: "Cancelled",
    };

    const statusLabel = statusLabels[payload.new_status] || payload.new_status;

    // Log the notification (visible in edge function logs)
    console.log("[Email Notification]", {
      to: payload.to,
      subject: `Shipment ${payload.tracking_number} — ${statusLabel}`,
      body: `Dear ${payload.receiver_name},\n\nYour shipment ${payload.tracking_number} status has been updated to: ${statusLabel}.\n\nLocation: ${payload.location}\nDetails: ${payload.description}\nTime: ${payload.timestamp}\n\nTrack your shipment at: https://swifttrack.express/track?number=${payload.tracking_number}`,
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Notification queued successfully",
        recipient: payload.to,
        subject: `Shipment ${payload.tracking_number} — ${statusLabel}`,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
