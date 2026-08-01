'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { updateShipmentStatus } from '@/lib/api-services';
import { statusOptions } from '@/components/admin/use-shipments';
import { statusLabels } from '@/utils/shipment';
import type { Shipment, ShipmentStatus } from '@/types';

interface Props {
  shipment: Shipment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: (id: string, patch: Partial<Shipment>) => void;
}

export function StatusUpdateDialog({ shipment, open, onOpenChange, onUpdated }: Props) {
  const [status, setStatus] = useState<ShipmentStatus>('in_transit');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (shipment && open) {
      setStatus(shipment.status);
      setLocation(shipment.current_location || '');
      setDescription('');
    }
  }, [shipment, open]);

  if (!shipment) return null;

  const handleSubmit = async () => {
    if (!location.trim() || !description.trim()) {
      toast.error('Location and description are required');
      return;
    }
    setSaving(true);
    const { data, error } = await updateShipmentStatus(shipment.id, {
      status,
      location: location.trim(),
      description: description.trim(),
    });
    if (error) {
      toast.error(error);
    } else {
      toast.success(`Status updated to ${statusLabels[status]}`);
      if (data) onUpdated?.(shipment.id, data);
      onOpenChange(false);
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Shipment Status</DialogTitle>
          <DialogDescription className="font-mono">{shipment.tracking_number}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label className="mb-1.5 block text-sm">New Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as ShipmentStatus)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {statusOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1.5 block text-sm">Location</Label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. New York Distribution Center" />
          </div>
          <div>
            <Label className="mb-1.5 block text-sm">Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Package arrived at sorting facility" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? <><Spinner size="sm" className="mr-2" />Updating...</> : 'Update Status'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
