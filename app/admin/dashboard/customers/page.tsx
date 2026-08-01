'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Users,
  Search,
  Mail,
  Phone,
  MapPin,
  Package,
  Pencil,
  X,
  ArrowLeft,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/admin/ui';
import { ShipmentDetailDialog } from '@/components/admin/shipment-detail-dialog';
import { createClient } from '@/lib/supabase-browser';
import { formatDate, getStatusColor, statusLabels } from '@/utils/shipment';
import { cn } from '@/lib/utils';
import type { Shipment, ShipmentStatus } from '@/types';

interface AggregatedCustomer {
  id: string;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  address: string | null;
  shipment_count: number;
  last_shipment: string | null;
  source: 'customers' | 'shipments';
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<AggregatedCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<AggregatedCustomer | null>(null);
  const [detailShipments, setDetailShipments] = useState<Shipment[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ full_name: '', email: '', phone_number: '', address: '' });
  const [saving, setSaving] = useState(false);
  const [shipmentDetail, setShipmentDetail] = useState<Shipment | null>(null);
  const [shipmentDetailOpen, setShipmentDetailOpen] = useState(false);

  const load = async (q: string) => {
    setLoading(true);
    setError(null);
    const url = `/api/customers${q ? `?query=${encodeURIComponent(q)}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) {
      setError('Failed to load customers');
      setCustomers([]);
      setLoading(false);
      return;
    }
    const json = await res.json();
    setCustomers(json.data || []);
    setLoading(false);
  };

  useEffect(() => {
    const t = setTimeout(() => load(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const openDetail = async (c: AggregatedCustomer) => {
    setSelected(c);
    setDetailOpen(true);
    setDetailLoading(true);
    // Fetch shipments for this customer by name/email
    const supabase = createClient();
    let q = supabase.from('shipments').select('*');
    if (c.email) {
      q = q.or(`receiver_email.ilike.%${c.email}%,receiver_name.ilike.%${c.full_name}%,sender_name.ilike.%${c.full_name}%`);
    } else {
      q = q.or(`receiver_name.ilike.%${c.full_name}%,sender_name.ilike.%${c.full_name}%`);
    }
    q = q.order('created_at', { ascending: false }).limit(50);
    const { data } = await q;
    setDetailShipments((data as Shipment[]) || []);
    setDetailLoading(false);
  };

  const openEdit = (c: AggregatedCustomer) => {
    setEditForm({
      full_name: c.full_name,
      email: c.email || '',
      phone_number: c.phone_number || '',
      address: c.address || '',
    });
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!selected) return;
    if (selected.source !== 'customers') {
      toast.info('This customer is derived from shipments. Create a customer record to edit details.');
      return;
    }
    setSaving(true);
    const res = await fetch(`/api/customers?id=${encodeURIComponent(selected.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm),
    });
    if (!res.ok) {
      toast.error('Failed to update customer');
    } else {
      toast.success('Customer updated');
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? { ...c, ...editForm, email: editForm.email || null, phone_number: editForm.phone_number || null, address: editForm.address || null }
            : c
        )
      );
      setEditOpen(false);
    }
    setSaving(false);
  };

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Customers</h1>
        <p className="mt-1 text-sm text-muted-foreground">{customers.length} customers</p>
      </motion.div>

      <Card className="mb-4 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or phone..."
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </Card>

      <Card className="overflow-hidden">
        {error ? (
          <ErrorState description={error} onRetry={() => load(query)} />
        ) : loading ? (
          <LoadingState label="Loading customers..." />
        ) : customers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers found"
            description={query ? 'Try a different search term.' : 'Customers will appear here once shipments are created.'}
          />
        ) : (
          <div className="divide-y divide-border">
            {customers.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/30"
              >
                <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                  {c.full_name[0]?.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium text-foreground">{c.full_name}</p>
                    {c.source === 'shipments' && (
                      <Badge variant="outline" className="text-[10px] text-muted-foreground">from shipments</Badge>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    {c.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {c.email}</span>}
                    {c.phone_number && <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {c.phone_number}</span>}
                    {c.address && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {c.address}</span>}
                  </div>
                </div>
                <div className="flex-none text-right">
                  <p className="text-sm font-semibold text-foreground">{c.shipment_count}</p>
                  <p className="text-[10px] text-muted-foreground">shipments</p>
                </div>
                <div className="flex flex-none gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDetail(c)} aria-label="View">
                    <Package className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(c)} aria-label="Edit">
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Customer detail dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selected?.full_name}</DialogTitle>
            <DialogDescription>
              {selected?.shipment_count} shipment{selected?.shipment_count === 1 ? '' : 's'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 pb-2 text-sm">
            {selected?.email && <div><p className="text-xs text-muted-foreground">Email</p><p className="text-foreground">{selected.email}</p></div>}
            {selected?.phone_number && <div><p className="text-xs text-muted-foreground">Phone</p><p className="text-foreground">{selected.phone_number}</p></div>}
            {selected?.address && <div className="col-span-2"><p className="text-xs text-muted-foreground">Address</p><p className="text-foreground">{selected.address}</p></div>}
          </div>
          <div className="border-t border-border pt-3">
            <p className="mb-2 text-sm font-semibold text-foreground">Shipment History</p>
            {detailLoading ? (
              <LoadingState label="Loading shipments..." />
            ) : detailShipments.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No shipments found</p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {detailShipments.map((s) => {
                  const sc = getStatusColor(s.status);
                  return (
                    <button
                      key={s.id}
                      onClick={() => { setShipmentDetail(s); setShipmentDetailOpen(true); setDetailOpen(false); }}
                      className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted/40"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-sm font-semibold text-primary">{s.tracking_number}</p>
                        <p className="truncate text-xs text-muted-foreground">{s.origin} → {s.destination} • {formatDate(s.created_at)}</p>
                      </div>
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', sc.bg, sc.text)}>
                        {statusLabels[s.status as ShipmentStatus]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Customer</DialogTitle>
            <DialogDescription>{selected?.full_name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="mb-1.5 block text-sm">Full Name</Label>
              <Input value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} />
            </div>
            <div>
              <Label className="mb-1.5 block text-sm">Email</Label>
              <Input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
            </div>
            <div>
              <Label className="mb-1.5 block text-sm">Phone</Label>
              <Input value={editForm.phone_number} onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })} />
            </div>
            <div>
              <Label className="mb-1.5 block text-sm">Address</Label>
              <Input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveEdit} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ShipmentDetailDialog
        shipment={shipmentDetail}
        open={shipmentDetailOpen}
        onOpenChange={setShipmentDetailOpen}
      />
    </div>
  );
}
