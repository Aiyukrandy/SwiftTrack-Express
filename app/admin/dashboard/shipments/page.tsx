'use client';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Package,
  Search,
  Filter,
  Eye,
  Pencil,
  MoreHorizontal,
  Trash2,
  RefreshCw,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowUpDown,
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/admin/ui';
import { ShipmentDetailDialog } from '@/components/admin/shipment-detail-dialog';
import { StatusUpdateDialog } from '@/components/admin/status-update-dialog';
import { useShipments, statusOptions, paymentOptions } from '@/components/admin/use-shipments';
import { deleteShipment } from '@/lib/api-services';
import {
  statusLabels,
  paymentStatusLabels,
  formatDate,
  getStatusColor,
  getPaymentStatusColor,
} from '@/utils/shipment';
import { cn } from '@/lib/utils';
import type { Shipment } from '@/types';

function ShipmentsContent() {
  const searchParams = useSearchParams();
  const {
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
    reload,
  } = useShipments();

  const [selected, setSelected] = useState<Shipment | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Shipment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Open detail from ?id= deep link
  useEffect(() => {
    const id = searchParams.get('id');
    if (id && shipments.length > 0) {
      const found = shipments.find((s) => s.id === id);
      if (found) {
        setSelected(found);
        setDetailOpen(true);
      }
    }
  }, [searchParams, shipments]);

  const openDetail = (s: Shipment) => {
    setSelected(s);
    setDetailOpen(true);
  };
  const openStatus = (s: Shipment) => {
    setSelected(s);
    setStatusOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await deleteShipment(deleteTarget.id);
    if (error) {
      toast.error(error);
    } else {
      toast.success('Shipment deleted');
      removeShipment(deleteTarget.id);
      setDeleteTarget(null);
    }
    setDeleting(false);
  };

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const hasActiveFilters =
    filters.status !== 'all' ||
    filters.paymentStatus !== 'all' ||
    filters.destination ||
    filters.dateFrom ||
    filters.dateTo;

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Shipments</h1>
          <p className="mt-1 text-sm text-muted-foreground">{total} total shipments</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={reload}>
            <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/dashboard/create"><Plus className="mr-1.5 h-4 w-4" /> New Shipment</Link>
          </Button>
        </div>
      </motion.div>

      <Card className="mb-4 overflow-hidden">
        {/* Search + filter toggle */}
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search tracking #, customer, reference..."
              className="pl-9"
              value={filters.q}
              onChange={(e) => updateFilters({ q: e.target.value })}
            />
          </div>
          <Button
            variant={hasActiveFilters ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowFilters((v) => !v)}
          >
            <Filter className="mr-1.5 h-4 w-4" /> Filters
            {hasActiveFilters && <span className="ml-1.5 flex h-1.5 w-1.5 rounded-full bg-primary-foreground" />}
          </Button>
        </div>

        {/* Filters panel */}
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            className="border-t border-border p-4"
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Status</label>
                <Select value={filters.status} onValueChange={(v) => updateFilters({ status: v })}>
                  <SelectTrigger><SelectValue placeholder="All statuses" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    {statusOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Payment Status</label>
                <Select value={filters.paymentStatus} onValueChange={(v) => updateFilters({ paymentStatus: v })}>
                  <SelectTrigger><SelectValue placeholder="All payments" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All payments</SelectItem>
                    {paymentOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Destination</label>
                <Input
                  placeholder="City or country"
                  value={filters.destination}
                  onChange={(e) => updateFilters({ destination: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">From</label>
                  <Input type="date" value={filters.dateFrom} onChange={(e) => updateFilters({ dateFrom: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">To</label>
                  <Input type="date" value={filters.dateTo} onChange={(e) => updateFilters({ dateTo: e.target.value })} />
                </div>
              </div>
            </div>
            {hasActiveFilters && (
              <div className="mt-3 flex justify-end">
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  <X className="mr-1.5 h-3.5 w-3.5" /> Clear filters
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </Card>

      <Card className="overflow-hidden">
        {error ? (
          <ErrorState description={error} onRetry={reload} />
        ) : loading ? (
          <LoadingState label="Loading shipments..." />
        ) : shipments.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No shipments found"
            description={hasActiveFilters ? 'Try adjusting your filters or search terms.' : 'Create your first shipment to get started.'}
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={resetFilters}>Clear filters</Button>
              ) : (
                <Button asChild><Link href="/admin/dashboard/create"><Plus className="mr-1.5 h-4 w-4" /> Create Shipment</Link></Button>
              )
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Tracking Number</th>
                    <th className="px-5 py-3 font-medium">Customer</th>
                    <th className="px-5 py-3 font-medium">Destination</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Payment</th>
                    <th className="px-5 py-3 font-medium">Created</th>
                    <th className="px-5 py-3 font-medium">Est. Delivery</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {shipments.map((s) => {
                    const sc = getStatusColor(s.status);
                    const pc = getPaymentStatusColor(s.payment_status);
                    return (
                      <tr key={s.id} className="transition-colors hover:bg-muted/30">
                        <td className="px-5 py-3">
                          <button onClick={() => openDetail(s)} className="font-mono text-sm font-semibold text-primary hover:underline">
                            {s.tracking_number}
                          </button>
                        </td>
                        <td className="px-5 py-3">
                          <div className="font-medium text-foreground">{s.receiver_name}</div>
                          <div className="text-xs text-muted-foreground">{s.sender_name}</div>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">{s.destination}</td>
                        <td className="px-5 py-3">
                          <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', sc.bg, sc.text)}>
                            {statusLabels[s.status]}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', pc.bg, pc.text)}>
                            {paymentStatusLabels[s.payment_status]}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs text-muted-foreground">{formatDate(s.created_at)}</td>
                        <td className="px-5 py-3 text-xs text-muted-foreground">{formatDate(s.estimated_delivery)}</td>
                        <td className="px-5 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => openDetail(s)}>
                                <Eye className="mr-2 h-4 w-4" /> View / Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openStatus(s)}>
                                <ArrowUpDown className="mr-2 h-4 w-4" /> Update Status
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteTarget(s)}>
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-border lg:hidden">
              {shipments.map((s) => {
                const sc = getStatusColor(s.status);
                const pc = getPaymentStatusColor(s.payment_status);
                return (
                  <div key={s.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <button onClick={() => openDetail(s)} className="font-mono text-sm font-semibold text-primary">
                        {s.tracking_number}
                      </button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openDetail(s)}><Eye className="mr-2 h-4 w-4" /> View / Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openStatus(s)}><ArrowUpDown className="mr-2 h-4 w-4" /> Update Status</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteTarget(s)}><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <p className="mt-1 text-sm text-foreground">{s.receiver_name}</p>
                    <p className="text-xs text-muted-foreground">{s.destination}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', sc.bg, sc.text)}>{statusLabels[s.status]}</span>
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', pc.bg, pc.text)}>{paymentStatusLabels[s.payment_status]}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-border px-5 py-3 text-sm">
              <span className="text-xs text-muted-foreground">
                Showing {((page - 1) * perPage) + 1}-{Math.min(page * perPage, total)} of {total}
              </span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="px-2 text-xs text-muted-foreground">{page} / {totalPages}</span>
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Dialogs */}
      <ShipmentDetailDialog
        shipment={selected}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onUpdated={updateShipmentInList}
      />
      <StatusUpdateDialog
        shipment={selected}
        open={statusOpen}
        onOpenChange={setStatusOpen}
        onUpdated={updateShipmentInList}
      />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete shipment?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete shipment <span className="font-mono font-semibold">{deleteTarget?.tracking_number}</span> and all its history. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function ShipmentsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ShipmentsContent />
    </Suspense>
  );
}
