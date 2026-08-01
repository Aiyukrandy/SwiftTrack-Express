import type { ShipmentStatus, ShippingMethod, PaymentStatus, PriorityLevel } from '@/types';

// ============================================================
// Status / method label maps for the expanded 10-status system
// ============================================================

export const statusLabels: Record<ShipmentStatus, string> = {
  shipment_created: 'Shipment Created',
  package_received: 'Package Received',
  sorting_facility: 'Sorting Facility',
  in_transit: 'In Transit',
  customs_clearance: 'Customs Clearance',
  local_distribution_center: 'Local Distribution Center',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  delayed: 'Delayed',
  returned: 'Returned',
  cancelled: 'Cancelled',
};

export const shippingMethodLabels: Record<ShippingMethod, string> = {
  air_freight: 'Air Freight',
  road_freight: 'Road Freight',
  sea_freight: 'Sea Freight',
  express: 'Express Shipping',
  warehousing: 'Warehousing',
  international: 'International Shipping',
};

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  awaiting_payment: 'Awaiting Payment',
  payment_pending: 'Payment Pending',
  paid: 'Paid',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};

export const priorityLevelLabels: Record<PriorityLevel, string> = {
  low: 'Low',
  standard: 'Standard',
  high: 'High',
  critical: 'Critical',
};

// Ordered list of statuses for the progress bar
const statusOrder: ShipmentStatus[] = [
  'shipment_created',
  'package_received',
  'sorting_facility',
  'in_transit',
  'customs_clearance',
  'local_distribution_center',
  'out_for_delivery',
  'delivered',
];

// Calculates delivery progress as a percentage (0–100)
export function getProgressPercent(status: ShipmentStatus): number {
  // Terminal/non-progress statuses
  if (status === 'returned' || status === 'cancelled') return 0;

  if (status === 'delayed') {
    const idx = statusOrder.indexOf('in_transit');
    return Math.round(((idx + 1) / statusOrder.length) * 100);
  }

  const idx = statusOrder.indexOf(status);
  if (idx === -1) return 0;
  return Math.round(((idx + 1) / statusOrder.length) * 100);
}

// Returns tailwind classes for a status badge
export function getStatusColor(status: ShipmentStatus): {
  bg: string;
  text: string;
  border: string;
  dot: string;
} {
  switch (status) {
    case 'delivered':
      return { bg: 'bg-success/10', text: 'text-success', border: 'border-success/20', dot: 'bg-success' };
    case 'delayed':
      return { bg: 'bg-warning/10', text: 'text-warning', border: 'border-warning/20', dot: 'bg-warning' };
    case 'cancelled':
    case 'returned':
      return { bg: 'bg-destructive/10', text: 'text-destructive', border: 'border-destructive/20', dot: 'bg-destructive' };
    case 'out_for_delivery':
    case 'in_transit':
    case 'customs_clearance':
    case 'local_distribution_center':
    case 'sorting_facility':
    case 'package_received':
    case 'shipment_created':
      return { bg: 'bg-primary/10', text: 'text-primary', border: 'border-primary/20', dot: 'bg-primary' };
    default:
      return { bg: 'bg-muted', text: 'text-muted-foreground', border: 'border-border', dot: 'bg-muted-foreground' };
  }
}

// Returns tailwind classes for a payment status badge
export function getPaymentStatusColor(status: PaymentStatus): {
  bg: string;
  text: string;
} {
  switch (status) {
    case 'paid':
      return { bg: 'bg-success/10', text: 'text-success' };
    case 'refunded':
      return { bg: 'bg-muted', text: 'text-muted-foreground' };
    case 'cancelled':
      return { bg: 'bg-destructive/10', text: 'text-destructive' };
    case 'payment_pending':
      return { bg: 'bg-warning/10', text: 'text-warning' };
    default:
      return { bg: 'bg-muted', text: 'text-muted-foreground' };
  }
}

// Returns tailwind classes for a priority badge
export function getPriorityColor(priority: PriorityLevel): {
  bg: string;
  text: string;
} {
  switch (priority) {
    case 'critical':
      return { bg: 'bg-destructive/10', text: 'text-destructive' };
    case 'high':
      return { bg: 'bg-warning/10', text: 'text-warning' };
    case 'low':
      return { bg: 'bg-muted', text: 'text-muted-foreground' };
    default:
      return { bg: 'bg-primary/10', text: 'text-primary' };
  }
}

// Formats an ISO date string into a readable date
export function formatDate(dateString: string | null): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Formats an ISO date string into a readable date and time
export function formatDateTime(dateString: string | null): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// Legacy tracking number generator (used for display placeholders)
export function generateTrackingNumber(): string {
  const year = new Date().getFullYear();
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `STX-${year}-${String(digits).padStart(6, '0')}`;
}
