-- Only if public tracking fails after step 2: lets the public key read shipments again.
-- This reopens the customer-data exposure, so treat it as a short stopgap.
BEGIN;
DROP POLICY IF EXISTS "public_select_shipments" ON public.shipments;
CREATE POLICY "public_select_shipments" ON public.shipments FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_select_shipment_history" ON public.shipment_history;
CREATE POLICY "public_select_shipment_history" ON public.shipment_history FOR SELECT TO anon, authenticated USING (true);
COMMIT;
