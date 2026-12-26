// ============================================================
// Core domain types for SwiftTrack Express
// ============================================================

// ---- Enums ----

export type ShipmentStatus =
  | 'shipment_created'
  | 'package_received'
  | 'sorting_facility'
  | 'in_transit'
  | 'customs_clearance'
  | 'local_distribution_center'
  | 'out_for_delivery'
  | 'delivered'
  | 'delayed'
  | 'returned'
  | 'cancelled';

export type PaymentStatus =
  | 'awaiting_payment'
  | 'payment_pending'
  | 'paid'
  | 'refunded'
  | 'cancelled';

export type PriorityLevel = 'low' | 'standard' | 'high' | 'critical';

export type ShippingMethod =
  | 'air_freight'
  | 'road_freight'
  | 'sea_freight'
  | 'express'
  | 'warehousing'
  | 'international';

export type AdminRole = 'admin' | 'super_admin';

// ---- Admin ----

export interface Admin {
  id: string;
  full_name: string;
  email: string;
  role: AdminRole;
  created_at: string;
  updated_at: string;
}

// ---- Customer ----

export interface Customer {
  id: string;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

// ---- Shipment ----

export interface Shipment {
  id: string;
  tracking_number: string;
  reference_number: string | null;
  sender_name: string;
  sender_address: string;
  receiver_name: string;
  receiver_email: string | null;
  receiver_phone: string | null;
  recipient_name: string;
  recipient_address: string;
  origin: string;
  destination: string;
  current_location: string;
  origin_lat: number | null;
  origin_lng: number | null;

  destination_lat: number | null;
  destination_lng: number | null;

  current_lat: number | null;
  current_lng: number | null;

  progress: number;
  simulation_interval: number;
  last_simulation_update: string | null;
  shipping_method: ShippingMethod;
  weight: number;
  package_description: string | null;
  status: ShipmentStatus;
  payment_status: PaymentStatus;
  priority_level: PriorityLevel;
  estimated_delivery: string | null;
  actual_delivery: string | null;
  barcode: string | null;
  qr_code: string | null;
  created_at: string;
  updated_at: string;
}

// ---- Shipment History ----

export interface ShipmentHistoryEntry {
  id: string;
  shipment_id: string;
  status: ShipmentStatus;
  location: string;
  description: string;
  event_time: string;
  created_at: string;
}

// ---- Shipment Notes ----

export interface ShipmentNote {
  id: string;
  shipment_id: string;
  note: string;
  created_by: string;
  created_at: string;
}

// ---- Admin Notifications ----

export type NotificationType =
  | 'shipment_created'
  | 'payment_received'
  | 'status_updated'
  | 'delivery_completed'
  | 'payment_updated'
  | 'shipment_deleted'
  | 'note_added';

export interface AdminNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  shipment_id: string | null;
  tracking_number: string | null;
  is_read: boolean;
  created_at: string;
}

// ---- Admin Activity Log ----

export type AdminActionType =
  | 'create'
  | 'update'
  | 'delete'
  | 'status_update'
  | 'payment_update'
  | 'note_add'
  | 'priority_change';

export interface AdminActivity {
  id: string;
  action: AdminActionType;
  entity_type: string;
  entity_id: string | null;
  actor_email: string;
  details: string | null;
  created_at: string;
}

// ---- Composite (shipment with related data) ----

export interface ShipmentWithDetails extends Shipment {
  history: ShipmentHistoryEntry[];
  notes: ShipmentNote[];
}

// Legacy alias for backward compatibility with tracking components
export type TrackingEvent = ShipmentHistoryEntry;

export interface ShipmentWithEvents extends Shipment {
  events: ShipmentHistoryEntry[];
}

// What the public tracking page receives: no names, contact details or street addresses
export type PublicShipment = Pick<
  Shipment,
  | 'tracking_number'
  | 'status'
  | 'origin'
  | 'destination'
  | 'current_location'
  | 'origin_lat'
  | 'origin_lng'
  | 'destination_lat'
  | 'destination_lng'
  | 'current_lat'
  | 'current_lng'
  | 'shipping_method'
  | 'weight'
  | 'estimated_delivery'
  | 'actual_delivery'
> & { events: ShipmentHistoryEntry[] };

// ---- UI / Misc ----

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  features: string[];
  startingPrice: string;
  transitTime: string;
}

export interface PricingPlan {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  popular?: boolean;
  cta: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface StatItem {
  label: string;
  value: string;
  suffix?: string;
  icon: string;
}

export interface CountUpProps {
  end: number;
  suffix?: string;
  duration?: number;
  decimals?: number;
}

export interface ContactFormValues {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export interface User {
  id: string;
  email: string;
}

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

// ---- API Response Types ----

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  status: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
}

// ---- DTOs (Data Transfer Objects for API input) ----

export interface CreateShipmentInput {
  reference_number?: string;
  sender_name: string;
  sender_address: string;
  receiver_name: string;
  receiver_email?: string;
  receiver_phone?: string;

  origin: string;
  destination: string;

  origin_lat?: number;
  origin_lng?: number;

  destination_lat?: number;
  destination_lng?: number;

  current_lat?: number;
  current_lng?: number;

  progress?: number;

  shipping_method: ShippingMethod;
  weight: number;
  package_description?: string;
  priority_level?: PriorityLevel;
  estimated_delivery?: string;
}

export interface UpdateShipmentInput {
  reference_number?: string;
  sender_name?: string;
  sender_address?: string;
  receiver_name?: string;
  receiver_email?: string;
  receiver_phone?: string;
  recipient_address?: string;
  origin?: string;
  destination?: string;
  current_location?: string;
  shipping_method?: ShippingMethod;
  weight?: number;
  package_description?: string;
  priority_level?: PriorityLevel;
  estimated_delivery?: string;
}

export interface StatusUpdateInput {
  status: ShipmentStatus;
  location: string;
  description: string;
}

export interface PaymentStatusUpdateInput {
  payment_status: PaymentStatus;
}

export interface AddNoteInput {
  note: string;
  created_by?: string;
}

export interface SearchInput {
  query: string;
  page?: number;
  perPage?: number;
}

// ---- Live Chat ----

export type ChatConversationStatus = 'open' | 'resolved';
export type ChatSender = 'customer' | 'admin';

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender: ChatSender;
  sender_name: string | null;
  body: string;
  created_at: string;
}

// Shape returned to the customer widget (never includes secrets of other conversations)
export interface CustomerChatConversation {
  id: string;
  customer_name: string;
  status: ChatConversationStatus;
  channel_key: string;
  admin_last_read_at: string | null;
  customer_last_read_at: string | null;
  created_at: string;
}

// Shape used in the admin inbox
export interface AdminChatConversation {
  id: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  tracking_number: string | null;
  status: ChatConversationStatus;
  last_message_at: string;
  last_message_preview: string | null;
  last_message_sender: ChatSender | null;
  admin_last_read_at: string | null;
  customer_last_read_at: string | null;
  resolved_at: string | null;
  created_at: string;
  unread_count: number;
}
