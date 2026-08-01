'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { createClient } from '@/lib/supabase-browser';
import { updateShipment } from '@/lib/api-services';
import {
  statusLabels,
  paymentStatusLabels,
  priorityLevelLabels,
  shippingMethodLabels,
  getStatusColor,
  getPaymentStatusColor,
  getPriorityColor,
  formatDateTime,
  formatDate,
} from '@/utils/shipment';
import {
  statusOptions,
  paymentOptions,
  priorityOptions,
  shippingMethodOptions,
} from '@/components/admin/use-shipments';
import { cn } from '@/lib/utils';
import type {
  Shipment,
  ShipmentHistoryEntry,
  ShipmentNote,
  ShipmentStatus,
  PaymentStatus,
  PriorityLevel,
  ShippingMethod,
} from '@/types';

interface Props {
  shipment: Shipment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: (id: string, patch: Partial<Shipment>) => void;
}

export function ShipmentDetailDialog({ shipment, open, onOpenChange, onUpdated }: Props) {
  const [tab, setTab] = useState('details');
  const [history, setHistory] = useState<ShipmentHistoryEntry[]>([]);
  const [notes, setNotes] = useState<ShipmentNote[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Partial<Shipment>>({});
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  useEffect(() => {
    if (shipment && open) {
      setTab('details');
      setEditing(false);
      setForm({ ...shipment });
      loadRelated(shipment.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shipment, open]);

  const loadRelated = async (id: string) => {
    setLoadingRelated(true);
    const supabase = createClient();
    const [h, n] = await Promise.all([
      supabase
        .from('shipment_history')
        .select('*')
        .eq('shipment_id', id)
        .order('event_time', { ascending: false }),
      supabase
        .from('shipment_notes')
        .select('*')
        .eq('shipment_id', id)
        .order('created_at', { ascending: false }),
    ]);
    setHistory((h.data as ShipmentHistoryEntry[]) || []);
    setNotes((n.data as ShipmentNote[]) || []);
    setLoadingRelated(false);
  };

  if (!shipment) return null;

  const handleSave = async () => {
    setSaving(true);
    const patch: Record<string, unknown> = { ...form };
    // Only send editable fields
    const allowed: (keyof Shipment)[] = [
      'reference_number',
      'sender_name',
      'sender_address',
      'receiver_name',
      'receiver_email',
      'receiver_phone',
      'recipient_address',
      'origin',
      'destination',
      'current_location',
      'shipping_method',
      'weight',
      'package_description',
      'priority_level',
      'estimated_delivery',
    ];
    const clean: Record<string, unknown> = {};
    for (const k of allowed) {
      if (form[k] !== undefined && form[k] !== shipment[k]) clean[k] = form[k];
    }
    if (clean.estimated_delivery) {
      clean.estimated_delivery = new Date(clean.estimated_delivery as string).toISOString();
    }
    if (Object.keys(clean).length === 0) {
      toast.info('No changes to save');
      setSaving(false);
      setEditing(false);
      return;
    }
    const { data, error } = await updateShipment(shipment.id, clean as Parameters<typeof updateShipment>[1]);
    if (error) {
      toast.error(error);
    } else {
      toast.success('Shipment updated');
      if (data) onUpdated?.(shipment.id, data);
      else onUpdated?.(shipment.id, clean as Partial<Shipment>);
      setEditing(false);
    }
    setSaving(false);
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    setAddingNote(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from('shipment_notes')
      .insert({ shipment_id: shipment.id, note: newNote.trim(), created_by: 'admin' })
      .select()
      .single();
    if (error) {
      toast.error('Failed to add note');
    } else {
      setNotes((prev) => [data as ShipmentNote, ...prev]);
      setNewNote('');
      toast.success('Note added');
    }
    setAddingNote(false);
  };

  const statusColors = getStatusColor(shipment.status);
  const payColors = getPaymentStatusColor(shipment.payment_status);
  const priColors = getPriorityColor(shipment.priority_level);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle className="font-mono text-lg">{shipment.tracking_number}</DialogTitle>
            <Badge variant="outline" className={cn('font-semibold', statusColors.bg, statusColors.text)}>
              {statusLabels[shipment.status]}
            </Badge>
          </div>
          <DialogDescription>
            Created {formatDateTime(shipment.created_at)}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>

          {/* Details tab */}
          <TabsContent value="details" className="mt-4 space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className={cn('font-semibold', payColors.bg, payColors.text)}>
                {paymentStatusLabels[shipment.payment_status]}
              </Badge>
              <Badge variant="outline" className={cn('font-semibold', priColors.bg, priColors.text)}>
                {priorityLevelLabels[shipment.priority_level]} priority
              </Badge>
              <Badge variant="outline" className="font-semibold">
                {shippingMethodLabels[shipment.shipping_method]}
              </Badge>
              <Badge variant="outline" className="font-semibold">
                {shipment.weight} kg
              </Badge>
            </div>

            {!editing ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Tracking Number" value={shipment.tracking_number} mono />
                <Field label="Reference Number" value={shipment.reference_number || '—'} />
                <Field label="Sender" value={shipment.sender_name} />
                <Field label="Sender Address" value={shipment.sender_address} />
                <Field label="Receiver" value={shipment.receiver_name} />
                <Field label="Receiver Email" value={shipment.receiver_email || '—'} />
                <Field label="Receiver Phone" value={shipment.receiver_phone || '—'} />
                <Field label="Delivery Address" value={shipment.recipient_address} />
                <Field label="Origin" value={shipment.origin} />
                <Field label="Destination" value={shipment.destination} />
                <Field label="Current Location" value={shipment.current_location} />
                <Field label="Package Description" value={shipment.package_description || '—'} />
                <Field label="Estimated Delivery" value={formatDate(shipment.estimated_delivery)} />
                <Field label="Actual Delivery" value={formatDate(shipment.actual_delivery)} />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label className="text-xs">Reference Number</Label>
                    <Input value={form.reference_number || ''} onChange={(e) => setForm({ ...form, reference_number: e.target.value || null })} />
                  </div>
                  <div>
                    <Label className="text-xs">Sender Name</Label>
                    <Input value={form.sender_name || ''} onChange={(e) => setForm({ ...form, sender_name: e.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-xs">Sender Address</Label>
                    <Input value={form.sender_address || ''} onChange={(e) => setForm({ ...form, sender_address: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-xs">Receiver Name</Label>
                    <Input value={form.receiver_name || ''} onChange={(e) => setForm({ ...form, receiver_name: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-xs">Receiver Email</Label>
                    <Input value={form.receiver_email || ''} onChange={(e) => setForm({ ...form, receiver_email: e.target.value || null })} />
                  </div>
                  <div>
                    <Label className="text-xs">Receiver Phone</Label>
                    <Input value={form.receiver_phone || ''} onChange={(e) => setForm({ ...form, receiver_phone: e.target.value || null })} />
                  </div>
                  <div>
                    <Label className="text-xs">Delivery Address</Label>
                    <Input value={form.recipient_address || ''} onChange={(e) => setForm({ ...form, recipient_address: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-xs">Origin</Label>
                    <Input value={form.origin || ''} onChange={(e) => setForm({ ...form, origin: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-xs">Destination</Label>
                    <Input value={form.destination || ''} onChange={(e) => setForm({ ...form, destination: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-xs">Current Location</Label>
                    <Input value={form.current_location || ''} onChange={(e) => setForm({ ...form, current_location: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-xs">Shipping Method</Label>
                    <Select value={form.shipping_method} onValueChange={(v) => setForm({ ...form, shipping_method: v as ShippingMethod })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {shippingMethodOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Priority</Label>
                    <Select value={form.priority_level} onValueChange={(v) => setForm({ ...form, priority_level: v as PriorityLevel })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {priorityOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Weight (kg)</Label>
                    <Input type="number" step="0.01" value={form.weight ?? 0} onChange={(e) => setForm({ ...form, weight: parseFloat(e.target.value) })} />
                  </div>
                  <div>
                    <Label className="text-xs">Estimated Delivery</Label>
                    <Input type="date" value={form.estimated_delivery ? form.estimated_delivery.slice(0, 10) : ''} onChange={(e) => setForm({ ...form, estimated_delivery: e.target.value ? new Date(e.target.value).toISOString() : null })} />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-xs">Package Description</Label>
                    <Textarea value={form.package_description || ''} onChange={(e) => setForm({ ...form, package_description: e.target.value || null })} rows={2} />
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              {editing ? (
                <>
                  <Button variant="outline" onClick={() => { setEditing(false); setForm({ ...shipment }); }} disabled={saving}>Cancel</Button>
                  <Button onClick={handleSave} disabled={saving}>
                    {saving ? <><Spinner size="sm" className="mr-2" />Saving...</> : 'Save changes'}
                  </Button>
                </>
              ) : (
                <Button variant="outline" onClick={() => setEditing(true)}>Edit details</Button>
              )}
            </div>
          </TabsContent>

          {/* History tab */}
          <TabsContent value="history" className="mt-4">
            {loadingRelated ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : history.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No history entries yet</p>
            ) : (
              <div className="space-y-3">
                {history.map((h) => {
                  const c = getStatusColor(h.status as ShipmentStatus);
                  return (
                    <div key={h.id} className="flex gap-3 rounded-lg border border-border p-3">
                      <div className={cn('mt-1 h-2.5 w-2.5 flex-none rounded-full', c.dot)} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', c.bg, c.text)}>
                            {statusLabels[h.status as ShipmentStatus] || h.status}
                          </span>
                          <span className="text-[10px] text-muted-foreground">{formatDateTime(h.event_time)}</span>
                        </div>
                        <p className="mt-1 text-sm text-foreground">{h.description}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{h.location}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Notes tab */}
          <TabsContent value="notes" className="mt-4 space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Add a note..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAddNote(); } }}
              />
              <Button onClick={handleAddNote} disabled={addingNote || !newNote.trim()}>
                {addingNote ? <Spinner size="sm" /> : 'Add'}
              </Button>
            </div>
            {loadingRelated ? (
              <div className="flex justify-center py-6"><Spinner /></div>
            ) : notes.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No notes yet</p>
            ) : (
              <div className="space-y-2">
                {notes.map((n) => (
                  <div key={n.id} className="rounded-lg border border-border bg-muted/30 p-3">
                    <p className="text-sm text-foreground">{n.note}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">{n.created_by} • {formatDateTime(n.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={cn('mt-0.5 text-sm text-foreground', mono && 'font-mono')}>{value}</dd>
    </div>
  );
}
