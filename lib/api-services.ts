import type {
  Shipment,
  ShipmentWithDetails,
  CreateShipmentInput,
  UpdateShipmentInput,
  StatusUpdateInput,
  PaymentStatusUpdateInput,
  AddNoteInput,
  SearchInput,
  PaginatedResponse,
  AdminNotification,
  AdminActivity,
} from '@/types';

// ============================================================
// Reusable API service layer for the frontend.
// All calls go through Next.js API routes which validate input,
// check auth, and interact with the database server-side.
// ============================================================

async function apiFetch<T>(
  url: string,
  options?: RequestInit
): Promise<{ data: T | null; error: string | null; status: number }> {
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...options?.headers },
      ...options,
    });

    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        data: null,
        error: body.error || `Request failed (${response.status})`,
        status: response.status,
      };
    }

    return { data: body as T, error: null, status: response.status };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Network error',
      status: 0,
    };
  }
}

// ---- Public: Get shipment by tracking number ----

export async function getShipmentByTrackingNumber(
  trackingNumber: string
): Promise<{ data: ShipmentWithDetails | null; error: string | null }> {
  return apiFetch<ShipmentWithDetails>(
    `/api/shipments/track?number=${encodeURIComponent(trackingNumber)}`
  );
}

// ---- Admin: List all shipments (with optional search) ----

export async function searchShipments(
  input: SearchInput
): Promise<{ data: PaginatedResponse<Shipment> | null; error: string | null }> {
  const params = new URLSearchParams({
    query: input.query,
    page: String(input.page || 1),
    perPage: String(input.perPage || 20),
  });
  return apiFetch<PaginatedResponse<Shipment>>(`/api/shipments?${params}`);
}

// ---- Admin: Get single shipment by ID (with details) ----

export async function getShipmentById(
  id: string
): Promise<{ data: ShipmentWithDetails | null; error: string | null }> {
  return apiFetch<ShipmentWithDetails>(`/api/shipments/${id}`);
}

// ---- Admin: Create shipment ----

export async function createShipment(
  input: CreateShipmentInput
): Promise<{ data: Shipment | null; error: string | null }> {
  return apiFetch<Shipment>('/api/shipments', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

// ---- Admin: Update shipment ----

export async function updateShipment(
  id: string,
  input: UpdateShipmentInput
): Promise<{ data: Shipment | null; error: string | null }> {
  return apiFetch<Shipment>(`/api/shipments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

// ---- Admin: Delete shipment ----

export async function deleteShipment(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await apiFetch<void>(`/api/shipments/${id}`, {
    method: 'DELETE',
  });
  return { error };
}

// ---- Admin: Update shipment status (also adds history entry) ----

export async function updateShipmentStatus(
  id: string,
  input: StatusUpdateInput
): Promise<{ data: Shipment | null; error: string | null }> {
  return apiFetch<Shipment>(`/api/shipments/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

// ---- Admin: Update payment status ----

export async function updatePaymentStatus(
  id: string,
  input: PaymentStatusUpdateInput
): Promise<{ data: Shipment | null; error: string | null }> {
  return apiFetch<Shipment>(`/api/shipments/${id}/payment`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

// ---- Admin: Add shipment note ----

export async function addShipmentNote(
  id: string,
  input: AddNoteInput
): Promise<{ error: string | null }> {
  const { error } = await apiFetch<void>(`/api/shipments/${id}/notes`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return { error };
}

// ---- Admin: Notifications ----

export async function getNotifications(
  unreadOnly = false
): Promise<{ data: AdminNotification[] | null; unread: number; error: string | null }> {
  const res = await apiFetch<{ data: AdminNotification[]; unread: number }>(
    `/api/notifications${unreadOnly ? '?unread=true' : ''}`
  );
  return { data: res.data?.data ?? null, unread: res.data?.unread ?? 0, error: res.error };
}

export async function markNotificationsRead(
  ids: string[] | 'all'
): Promise<{ error: string | null }> {
  const body = ids === 'all' ? { all: true } : { ids };
  const { error } = await apiFetch<void>('/api/notifications', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
  return { error };
}

export async function deleteNotification(id: string): Promise<{ error: string | null }> {
  const { error } = await apiFetch<void>(`/api/notifications?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return { error };
}

// ---- Admin: Activity log ----

export async function getActivity(limit = 30): Promise<{ data: AdminActivity[] | null; error: string | null }> {
  const res = await apiFetch<{ data: AdminActivity[] }>(`/api/activity?limit=${limit}`);
  return { data: res.data?.data ?? null, error: res.error };
}

// ---- Admin: Analytics ----

export interface AnalyticsData {
  total: number;
  statusCounts: Record<string, number>;
  paymentCounts: Record<string, number>;
  priorityCounts: Record<string, number>;
  methodCounts: Record<string, number>;
  monthly: { month: string; created: number; delivered: number }[];
  deliveryPerformance: { onTime: number; delayed: number; pending: number };
}

export async function getAnalytics(): Promise<{ data: AnalyticsData | null; error: string | null }> {
  const res = await apiFetch<AnalyticsData>('/api/analytics');
  return { data: res.data, error: res.error };
}
