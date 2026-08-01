'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase-browser';
import type { Shipment, ShipmentStatus, PaymentStatus, PriorityLevel, ShippingMethod } from '@/types';

interface ShipmentFilters {
  q: string;
  status: string;
  paymentStatus: string;
  destination: string;
  dateFrom: string;
  dateTo: string;
}

const emptyFilters: ShipmentFilters = {
  q: '',
  status: 'all',
  paymentStatus: 'all',
  destination: '',
  dateFrom: '',
  dateTo: '',
};

export function useShipments() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ShipmentFilters>(() => ({
    q: searchParams.get('q') || '',
    status: searchParams.get('status') || 'all',
    paymentStatus: searchParams.get('paymentStatus') || 'all',
    destination: searchParams.get('destination') || '',
    dateFrom: searchParams.get('dateFrom') || '',
    dateTo: searchParams.get('dateTo') || '',
  }));
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const perPage = 10;

  const load = async (currentFilters: ShipmentFilters, currentPage: number) => {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    let query = supabase.from('shipments').select('*', { count: 'exact' });

    if (currentFilters.q.trim()) {
      const q = currentFilters.q.trim();
      query = query.or(
        `tracking_number.ilike.%${q}%,receiver_name.ilike.%${q}%,sender_name.ilike.%${q}%,reference_number.ilike.%${q}%`
      );
    }
    if (currentFilters.status !== 'all') {
      query = query.eq('status', currentFilters.status);
    }
    if (currentFilters.paymentStatus !== 'all') {
      query = query.eq('payment_status', currentFilters.paymentStatus);
    }
    if (currentFilters.destination.trim()) {
      query = query.ilike('destination', `%${currentFilters.destination.trim()}%`);
    }
    if (currentFilters.dateFrom) {
      query = query.gte('created_at', new Date(currentFilters.dateFrom).toISOString());
    }
    if (currentFilters.dateTo) {
      query = query.lte('created_at', new Date(currentFilters.dateTo + 'T23:59:59').toISOString());
    }

    query = query
      .order('created_at', { ascending: false })
      .range((currentPage - 1) * perPage, currentPage * perPage - 1);

    const { data, error: e, count } = await query;
    if (e) {
      setError('Failed to load shipments');
      setShipments([]);
    } else {
      setShipments((data as Shipment[]) || []);
      setTotal(count || 0);
    }
    setLoading(false);
  };

  useEffect(() => {
    load(filters, page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page]);

  const updateFilters = (patch: Partial<ShipmentFilters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    setPage(1);
    const params = new URLSearchParams();
    if (next.q) params.set('q', next.q);
    if (next.status !== 'all') params.set('status', next.status);
    if (next.paymentStatus !== 'all') params.set('paymentStatus', next.paymentStatus);
    if (next.destination) params.set('destination', next.destination);
    if (next.dateFrom) params.set('dateFrom', next.dateFrom);
    if (next.dateTo) params.set('dateTo', next.dateTo);
    router.replace(`/admin/dashboard/shipments${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const resetFilters = () => {
    setFilters(emptyFilters);
    setPage(1);
    router.replace('/admin/dashboard/shipments');
  };

  const removeShipment = (id: string) => {
    setShipments((prev) => prev.filter((s) => s.id !== id));
    setTotal((t) => Math.max(0, t - 1));
  };

  const updateShipmentInList = (id: string, patch: Partial<Shipment>) => {
    setShipments((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  return {
    shipments,
    loading,
    error,
    filters,
    updateFilters,
    resetFilters,
    page,
    setPage,
    total,
    perPage,
    removeShipment,
    updateShipmentInList,
    reload: () => load(filters, page),
  };
}

export type { ShipmentFilters };

export function useStatusCounts() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    const supabase = createClient();
    supabase
      .from('shipments')
      .select('status')
      .then(({ data }) => {
        const c: Record<string, number> = {};
        for (const r of data || []) c[(r as { status: ShipmentStatus }).status] = (c[(r as { status: ShipmentStatus }).status] || 0) + 1;
        setCounts(c);
      });
  }, []);
  return counts;
}

// Status / payment / priority option lists for selects/filters
export const statusOptions: { value: ShipmentStatus; label: string }[] = [
  { value: 'shipment_created', label: 'Shipment Created' },
  { value: 'package_received', label: 'Package Received' },
  { value: 'sorting_facility', label: 'Sorting Facility' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'customs_clearance', label: 'Customs Clearance' },
  { value: 'local_distribution_center', label: 'Local Distribution Center' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'delayed', label: 'Delayed' },
  { value: 'returned', label: 'Returned' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const paymentOptions: { value: PaymentStatus; label: string }[] = [
  { value: 'awaiting_payment', label: 'Awaiting Payment' },
  { value: 'payment_pending', label: 'Payment Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const priorityOptions: { value: PriorityLevel; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'standard', label: 'Standard' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export const shippingMethodOptions: { value: ShippingMethod; label: string }[] = [
  { value: 'air_freight', label: 'Air Freight' },
  { value: 'road_freight', label: 'Road Freight' },
  { value: 'sea_freight', label: 'Sea Freight' },
  { value: 'express', label: 'Express Shipping' },
  { value: 'warehousing', label: 'Warehousing' },
  { value: 'international', label: 'International Shipping' },
];
