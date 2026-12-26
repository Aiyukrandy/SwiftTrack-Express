-- Puts back rows that were deleted after the backup. Rows that still exist are not touched,
-- so newer edits are kept. To revert an edited row, copy it from backup_20261226 by id.
BEGIN;
INSERT INTO public.shipments           SELECT * FROM backup_20261226.shipments           ON CONFLICT DO NOTHING;
INSERT INTO public.customers           SELECT * FROM backup_20261226.customers           ON CONFLICT DO NOTHING;
INSERT INTO public.shipment_history    SELECT * FROM backup_20261226.shipment_history    ON CONFLICT DO NOTHING;
INSERT INTO public.shipment_notes      SELECT * FROM backup_20261226.shipment_notes      ON CONFLICT DO NOTHING;
INSERT INTO public.admin_notifications SELECT * FROM backup_20261226.admin_notifications ON CONFLICT DO NOTHING;
INSERT INTO public.admin_activity      SELECT * FROM backup_20261226.admin_activity      ON CONFLICT DO NOTHING;
COMMIT;
