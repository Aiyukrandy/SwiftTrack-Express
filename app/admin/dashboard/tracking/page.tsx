'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Activity,
  RefreshCw,
  ArrowUpDown,
  Flame,
  Package,
  Search,
} from 'lucide-react';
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
import { StatusUpdateDialog } from '@/components/admin/status-update-dialog';
import { ShipmentDetailDialog } from '@/components/admin/shipment-detail-dialog';
import { createClient } from '@/lib/supabase-browser';
import { updateShipment } from '@/lib/api-services';
import {
  statusLabels,
  priorityLevelLabels,
  getStatusColor,
  getPriorityColor,
  formatDate,
} from '@/utils/shipment';
import { priorityOptions } from '@/components/admin/use-shipments';
import { cn } from '@/lib/utils';
import type { Shipment, PriorityLevel } from '@/types';

// Priority ordering for the delivery queue: higher priority first, then most recent.
const PRIORITY_RANK: Record<PriorityLevel, number> = { critical: 0, high: 1, standard: 2, low: 3 };

export default function TrackingUpdatesPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<Shipment | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [detailShipment, setDetailShipment] = useState<Shipment | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'queue' | 'all'>('queue');
  const [updatingPriority, setUpdatingPriority] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    let q = supabase
      .from('shipments')
      .select('*')
      .not('status', 'in', '("delivered","cancelled","returned")');
    if (view === 'queue') {
      // Delivery queue: prioritize paid + active shipments
      q = q.eq('payment_status', 'paid');
    }
    if (priorityFilter !== 'all') {
      q = q.eq('priority_level', priorityFilter);
    }
    if (query.trim()) {
      const s = query.trim();
      q = q.or(`tracking_number.ilike.%${s}%,receiver_name.ilike.%${s}%`);
    }
    const { data, error: e } = await q.order('created_at', { ascending: false }).limit(100);
    if (e) {
      setError('Failed to load shipments');
      setShipments([]);
    } else {
      const rows = (data as Shipment[]) || [];
      // Sort by priority rank for the queue view
      rows.sort((a, b) => PRIORITY_RANK[a.priority_level] - PRIORITY_RANK[b.priority_level]);
      setShipments(rows);
    }
    setLoading(false);
  }, [view, priorityFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePriorityChange = async (shipment: Shipment, newPriority: PriorityLevel) => {
    if (shipment.priority_level === newPriority) return;
    // Priority logic: paid shipments can be marked priority; enforce for non-paid.
    if (!['paid', 'refunded'].includes(shipment.payment_status) && (newPriority === 'high' || newPriority === 'critical')) {
      toast.error('Only paid shipments can be marked as Priority or Critical');
      return;
    }
    setUpdatingPriority(shipment.id);
    const { error } = await updateShipment(shipment.id, { priority_level: newPriority });
    if (error) {
      toast.error(error);
    } else {
      toast.success(`Priority set to ${priorityLevelLabels[newPriority]}`);
      setShipments((prev) =>
        prev
          .map((s) => (s.id === shipment.id ? { ...s, priority_level: newPriority } : s))
          .sort((a, b) => PRIORITY_RANK[a.priority_level] - PRIORITY_RANK[b.priority_level])
      );
    }
    setUpdatingPriority(null);
  };

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Tracking Updates</h1>
          <p className="mt-1 text-sm text-muted-foreground">Update shipment statuses and organize the delivery queue by priority</p>
        </div>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
        </Button>
      </motion.div>

      {/* View toggle */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-lg border border-border bg-card p-1">
          <button
            onClick={() => setView('queue')}
            className={cn('flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors', view === 'queue' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
          >
            <Flame className="h-4 w-4" /> Delivery Queue
          </button>
          <button
            onClick={() => setView('all')}
            className={cn('flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors', view === 'all' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
          >
            <Package className="h-4 w-4" /> All Active
          </button>
        </div>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search tracking # or customer..." className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="sm:w-40"><SelectValue placeholder="All priorities" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            {priorityOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {view === 'queue' && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4">
          <Flame className="mt-0.5 h-5 w-5 flex-none text-warning" />
          <div>
            <p className="text-sm font-semibold text-foreground">Delivery Queue</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Shipments are ordered by priority. Only paid shipments appear here. Use the priority dropdown to reorder the queue — Priority and Critical levels require payment to be marked as Paid.
            </p>
          </div>
        </div>
      )}

      <Card className="overflow-hidden">
        {error ? (
          <ErrorState description={error} onRetry={load} />
        ) : loading ? (
          <LoadingState label="Loading shipments..." />
        ) : shipments.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No shipments to update"
            description={view === 'queue' ? 'No paid, active shipments in the delivery queue.' : 'No active shipments found.'}
          />
        ) : (
          <div className="divide-y divide-border">
            {shipments.map((s, idx) => {
              const sc = getStatusColor(s.status);
              const pc = getPriorityColor(s.priority_level);
              return (
                <div key={s.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3 sm:flex-1">
                    {view === 'queue' && (
                      <div className={cn('flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-bold', idx < 3 ? 'bg-warning/20 text-warning' : 'bg-muted text-muted-foreground')}>
                        {idx + 1}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <button onClick={() => { setDetailShipment(s); setDetailOpen(true); }} className="font-mono text-sm font-semibold text-primary hover:underline">
                        {s.tracking_number}
                      </button>
                      <p className="truncate text-xs text-muted-foreground">{s.receiver_name} • {s.origin} → {s.destination}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', sc.bg, sc.text)}>
                      {statusLabels[s.status]}
                    </span>
                    <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', pc.bg, pc.text)}>
                      {priorityLevelLabels[s.priority_level]}
                    </span>
                    <Select
                      value={s.priority_level}
                      onValueChange={(v) => handlePriorityChange(s, v as PriorityLevel)}
                      disabled={updatingPriority === s.id}
                    >
                      <SelectTrigger className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {priorityOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button variant="outline" size="sm" onClick={() => { setStatusTarget(s); setStatusOpen(true); }}>
                      <ArrowUpDown className="mr-1.5 h-3.5 w-3.5" /> Update Status
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <StatusUpdateDialog
        shipment={statusTarget}
        open={statusOpen}
        onOpenChange={setStatusOpen}
        onUpdated={(id, patch) => setShipments((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))}
      />
      <ShipmentDetailDialog shipment={detailShipment} open={detailOpen} onOpenChange={setDetailOpen} />
    </div>
  );
}
