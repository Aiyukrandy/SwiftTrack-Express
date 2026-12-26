/**
 * GET /api/simulation — disabled.
 * It advanced every shipment on a timer and wrote statuses such as customs clearance and
 * delivered that no one had recorded, and anyone could call it without signing in.
 * Statuses now change only through the admin status update.
 */
export async function GET() {
  return Response.json({ error: 'Simulated shipment progress is disabled' }, { status: 410 });
}
