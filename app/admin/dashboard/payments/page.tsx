'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  CreditCard,
  Search,
  RefreshCw,
  Filter,
  X,
  History,
  CheckCircle2,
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
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/admin/ui';
import { ShipmentDetailDialog } from '@/components/admin/shipment-detail-dialog';
import { createClient } from '@/lib/supabase-browser';
import { updatePaymentStatus } from '@/lib/api-services';
import {
  paymentStatusLabels,
  getPaymentStatusColor,
  formatDate,
  formatDateTime,
} from '@/utils/shipment';
import { paymentOptions } from '@/components/admin/use-shipments';
import { cn } from '@/lib/utils';
import type { Shipment, PaymentStatus, AdminActivity } from '@/types';

interface Filters {
  q: string;
  paymentStatus: string;
  showUnpaidOnly: boolean;
}

export default function PaymentsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>({ q: '', paymentStatus: 'all', showUnpaidOnly: false });
  const [statusTarget, setStatusTarget] = useState<Shipment | null>(null);
  const [newStatus, setNewStatus] = useState<PaymentStatus>('paid');
  const [statusOpen, setStatusOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<Shipment | null>(null);
  const [paymentHistory, setPaymentHistory] = useState<AdminActivity[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [detailShipment, setDetailShipment] = useState<Shipment | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    let q = supabase.from('shipments').select('*');
    if (filters.q.trim()) {
      const s = filters.q.trim();
      q = q.or(`tracking_number.ilike.%${s}%,receiver_name.ilike.%${s}%,reference_number.ilike.%${s}%`);
    }
    if (filters.paymentStatus !== 'all') {
      q = q.eq('payment_status', filters.paymentStatus);
    } else if (filters.showUnpaidOnly) {
      q = q.in('payment_status', ['awaiting_payment', 'payment_pending']);
    }
    q = q.order('created_at', { ascending: false }).limit(100);
    const { data, error: e } = await q;
    if (e) {
      setError('Failed to load payments');
      setShipments([]);
    } else {
      setShipments((data as Shipment[]) || []);
    }
    setLoading(false);
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const openStatusChange = (s: Shipment) => {
    setStatusTarget(s);
    setNewStatus(s.payment_status);
    setStatusOpen(true);
  };

  const handleSaveStatus = async () => {
    if (!statusTarget) return;
    setSaving(true);
    const { data, error } = await updatePaymentStatus(statusTarget.id, { payment_status: newStatus });
    if (error) {
      toast.error(error);
    } else {
      toast.success(`Payment status updated to ${paymentStatusLabels[newStatus]}`);
      setShipments((prev) => prev.map((s) => (s.id === statusTarget.id ? { ...s, payment_status: newStatus } : s)));
      setStatusOpen(false);
    }
    setSaving(false);
  };

  const openHistory = async (s: Shipment) => {
    setHistoryTarget(s);
    setHistoryOpen(true);
    setHistoryLoading(true);
    const res = await fetch(`/api/activity?limit=100`);
    if (res.ok) {
      const json = await res.json();
      const all = (json.data as AdminActivity[]) || [];
      // Filter to this shipment's payment updates
      setPaymentHistory(all.filter((a) => a.action === 'payment_update' && a.entity_id === s.id));
    }
    setHistoryLoading(false);
  };

  const stats = {
    total: shipments.length,
    unpaid: shipments.filter((s) => s.payment_status === 'awaiting_payment' || s.payment_status === 'payment_pending').length,
    paid: shipments.filter((s) => s.payment_status === 'paid').length,
    refunded: shipments.filter((s) => s.payment_status === 'refunded').length,
  };

  const hasFilters = filters.paymentStatus !== 'all' || filters.showUnpaidOnly || filters.q;

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Payments</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage payment statuses across shipments</p>
        </div>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
        </Button>
      </motion.div>

      {/* Stat summary */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatBox label="Total" value={stats.total} color="text-primary" bg="bg-primary/10" />
        <StatBox label="Unpaid" value={stats.unpaid} color="text-warning" bg="bg-warning/10" />
        <StatBox label="Paid" value={stats.paid} color="text-success" bg="bg-success/10" />
        <StatBox label="Refunded" value={stats.refunded} color="text-muted-foreground" bg="bg-muted" />
      </div>

      {/* Filter bar */}
      <Card className="mb-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search tracking #, customer..." className="pl-9" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
          </div>
          <Select value={filters.paymentStatus} onValueChange={(v) => setFilters({ ...filters, paymentStatus: v })}>
            <SelectTrigger className="sm:w-44"><SelectValue placeholder="All payments" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All payments</SelectItem>
              {paymentOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button
            variant={filters.showUnpaidOnly ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilters({ ...filters, showUnpaidOnly: !filters.showUnpaidOnly, paymentStatus: 'all' })}
          >
            <Filter className="mr-1.5 h-4 w-4" /> Unpaid only
          </Button>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => setFilters({ q: '', paymentStatus: 'all', showUnpaidOnly: false })}>
              <X className="mr-1.5 h-3.5 w-3.5" /> Clear
            </Button>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {error ? (
          <ErrorState description={error} onRetry={load} />
        ) : loading ? (
          <LoadingState label="Loading payments..." />
        ) : shipments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No payments found"
            description={hasFilters ? 'Try adjusting your filters.' : 'Shipments will appear here once created.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Tracking #</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="hidden px-5 py-3 font-medium sm:table-cell">Destination</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="hidden px-5 py-3 font-medium md:table-cell">Created</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shipments.map((s) => {
                  const pc = getPaymentStatusColor(s.payment_status);
                  return (
                    <tr key={s.id} className="transition-colors hover:bg-muted/30">
                      <td className="px-5 py-3">
                        <button onClick={() => { setDetailShipment(s); setDetailOpen(true); }} className="font-mono text-sm font-semibold text-primary hover:underline">
                          {s.tracking_number}
                        </button>
                      </td>
                      <td className="px-5 py-3 text-foreground">{s.receiver_name}</td>
                      <td className="hidden px-5 py-3 text-muted-foreground sm:table-cell">{s.destination}</td>
                      <td className="px-5 py-3 text-muted-foreground">${(s.weight * 12).toFixed(2)}</td>
                      <td className="px-5 py-3">
                        <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', pc.bg, pc.text)}>
                          {paymentStatusLabels[s.payment_status]}
                        </span>
                      </td>
                      <td className="hidden px-5 py-3 text-xs text-muted-foreground md:table-cell">{formatDate(s.created_at)}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openHistory(s)}>
                            <History className="mr-1 h-3.5 w-3.5" /> History
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => openStatusChange(s)}>
                            Change
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Status change dialog */}
      <Dialog open={statusOpen} onOpenChange={setStatusOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Payment Status</DialogTitle>
            <DialogDescription className="font-mono">{statusTarget?.tracking_number}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-muted-foreground">New Payment Status</label>
              <Select value={newStatus} onValueChange={(v) => setNewStatus(v as PaymentStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {paymentOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {newStatus === 'paid' && (
              <div className="flex items-center gap-2 rounded-lg bg-success/10 p-3 text-sm text-success">
                <CheckCircle2 className="h-4 w-4" />
                Marking as paid enables Priority/Express delivery assignment.
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveStatus} disabled={saving}>
              {saving ? 'Saving...' : 'Update Status'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Payment History</DialogTitle>
            <DialogDescription className="font-mono">{historyTarget?.tracking_number}</DialogDescription>
          </DialogHeader>
          {historyLoading ? (
            <LoadingState label="Loading history..." />
          ) : paymentHistory.length === 0 ? (
            <div className="py-8 text-center">
              <History className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No payment changes recorded yet</p>
            </div>
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {paymentHistory.map((a) => (
                <div key={a.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">{a.details || 'Payment updated'}</span>
                    <span className="text-[10px] text-muted-foreground">{formatDateTime(a.created_at)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">by {a.actor_email}</p>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ShipmentDetailDialog shipment={detailShipment} open={detailOpen} onOpenChange={setDetailOpen} />
    </div>
  );
}

function StatBox({ label, value, color, bg }: { label: string; value: number; color: string; bg: string }) {
  return (
    <Card className="p-4">
      <div className={cn('mb-2 flex h-8 w-8 items-center justify-center rounded-lg', bg)}>
        <CreditCard className={cn('h-4 w-4', color)} />
      </div>
      <p className="text-xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </Card>
  );
}
