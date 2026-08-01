/*
# Fix shipments status column default value

1. Modified Tables
   - `shipments`: Changed default value for `status` column from 'pending' to 'shipment_created'
     to match the application's TypeScript ShipmentStatus type system.

2. Important Notes
   - The application code always explicitly sets status='shipment_created' on insert,
     so this is a safety net ensuring the DB default matches the valid enum values.
   - No data migration needed — existing rows already have valid status values.
*/

ALTER TABLE shipments ALTER COLUMN status SET DEFAULT 'shipment_created';
