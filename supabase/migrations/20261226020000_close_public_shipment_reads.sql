/*
# Close public reads of shipments (step 2)

Run ONLY after the site version that looks shipments up through /api/shipments/track is live.
The previous tracking page reads these tables directly and stops working once this runs.
No rows are changed or deleted.
*/
BEGIN;
DROP POLICY IF EXISTS "public_select_shipments" ON public.shipments;
DROP POLICY IF EXISTS "public_select_shipment_history" ON public.shipment_history;
COMMIT;
