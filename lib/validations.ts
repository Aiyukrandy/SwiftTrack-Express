import { z } from 'zod';

// ============================================================
// Zod validation schemas for all API inputs
// Every field is validated and sanitized before reaching the database.
// ============================================================

// Sanitization helper: trims and limits string length to prevent abuse
const sanitizedString = (maxLen: number = 500) =>
  z
    .string()
    .trim()
    .max(maxLen, `Must be at most ${maxLen} characters`)
    .transform((val) => val.replace(/\0/g, '')); // strip null bytes

// ---- Enums ----

export const shipmentStatusSchema = z.enum([
  'shipment_created',
  'package_received',
  'sorting_facility',
  'in_transit',
  'customs_clearance',
  'local_distribution_center',
  'out_for_delivery',
  'delivered',
  'delayed',
  'returned',
  'cancelled',
]);

export const paymentStatusSchema = z.enum([
  'awaiting_payment',
  'payment_pending',
  'paid',
  'refunded',
  'cancelled',
]);

export const priorityLevelSchema = z.enum(['low', 'standard', 'high', 'critical']);

export const shippingMethodSchema = z.enum([
  'air_freight',
  'road_freight',
  'sea_freight',
  'express',
  'warehousing',
  'international',
]);

// ---- Create Shipment ----

export const createShipmentSchema = z.object({
  reference_number: sanitizedString(100).optional().nullable(),
  sender_name: sanitizedString(200),
  sender_address: sanitizedString(500),
  receiver_name: sanitizedString(200),
  receiver_email: z.string().trim().email('Invalid email').max(255).optional().nullable(),
  receiver_phone: sanitizedString(50).optional().nullable(),
  origin: sanitizedString(200),
  destination: sanitizedString(200),
  shipping_method: shippingMethodSchema,
  weight: z.number().positive('Weight must be positive').max(100000, 'Weight too large'),
  package_description: sanitizedString(1000).optional().nullable(),
  priority_level: priorityLevelSchema.optional().default('standard'),
  estimated_delivery: z.string().datetime().optional().nullable(),
  origin_lat: z.number().optional(),
origin_lng: z.number().optional(),
destination_lat: z.number().optional(),
destination_lng: z.number().optional(),
current_lat: z.number().optional(),
current_lng: z.number().optional(),
progress: z.number().optional(),
simulation_interval: z.number().optional(),
});

export type CreateShipmentSchema = z.infer<typeof createShipmentSchema>;

// ---- Update Shipment ----

export const updateShipmentSchema = z.object({
  reference_number: sanitizedString(100).optional().nullable(),
  sender_name: sanitizedString(200).optional(),
  sender_address: sanitizedString(500).optional(),
  receiver_name: sanitizedString(200).optional(),
  receiver_email: z.string().trim().email('Invalid email').max(255).optional().nullable(),
  receiver_phone: sanitizedString(50).optional().nullable(),
  recipient_address: sanitizedString(500).optional(),
  origin: sanitizedString(200).optional(),
  destination: sanitizedString(200).optional(),
  current_location: sanitizedString(200).optional(),
  shipping_method: shippingMethodSchema.optional(),
  weight: z.number().positive('Weight must be positive').max(100000).optional(),
  package_description: sanitizedString(1000).optional().nullable(),
  priority_level: priorityLevelSchema.optional(),
  estimated_delivery: z.string().datetime().optional().nullable(),
});

export type UpdateShipmentSchema = z.infer<typeof updateShipmentSchema>;

// ---- Status Update ----

export const statusUpdateSchema = z.object({
  status: shipmentStatusSchema,
  location: sanitizedString(200),
  description: sanitizedString(500),
});

export type StatusUpdateSchema = z.infer<typeof statusUpdateSchema>;

// ---- Payment Status Update ----

export const paymentStatusUpdateSchema = z.object({
  payment_status: paymentStatusSchema,
});

export type PaymentStatusUpdateSchema = z.infer<typeof paymentStatusUpdateSchema>;

// ---- Add Note ----

export const addNoteSchema = z.object({
  note: sanitizedString(2000),
  created_by: sanitizedString(200).optional().default('admin'),
});

export type AddNoteSchema = z.infer<typeof addNoteSchema>;

// ---- Search ----

export const searchSchema = z.object({
  query: sanitizedString(200),
  page: z.number().int().min(1).optional().default(1),
  perPage: z.number().int().min(1).max(100).optional().default(20),
});

export type SearchSchema = z.infer<typeof searchSchema>;

// ---- Contact Form ----

export const contactFormSchema = z.object({
  name: sanitizedString(200),
  email: z.string().trim().email('Invalid email').max(255),
  phone: sanitizedString(50),
  subject: sanitizedString(200),
  message: sanitizedString(5000),
});

export type ContactFormSchema = z.infer<typeof contactFormSchema>;

// ---- Admin Login ----

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Invalid email').max(255),
  password: z.string().min(6, 'Password must be at least 6 characters').max(200),
});

export type AdminLoginSchema = z.infer<typeof adminLoginSchema>;
