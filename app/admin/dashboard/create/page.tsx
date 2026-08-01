'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Package,
  User,
  MapPin,
  CreditCard,
  Truck,
  Save,
  ArrowLeft,
  QrCode,
  Barcode,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/admin/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Badge } from '@/components/ui/badge';
import { createShipment } from '@/lib/api-services';
import { generateQrSvg } from '@/lib/qr';
import {
  shippingMethodOptions,
  priorityOptions,
} from '@/components/admin/use-shipments';
import { generateBarcode } from '@/lib/shipment-codes';
import { cn } from '@/lib/utils';
import type { ShippingMethod, PriorityLevel, Shipment } from '@/types';

interface FormState {
  reference_number: string;
  sender_name: string;
  sender_address: string;
  receiver_name: string;
  receiver_email: string;
  receiver_phone: string;
  recipient_address: string;
  origin: string;
  destination: string;
  shipping_method: ShippingMethod;
  weight: string;
  package_description: string;
  priority_level: PriorityLevel;
  estimated_delivery: string;
}

const emptyForm: FormState = {
  reference_number: '',
  sender_name: '',
  sender_address: '',
  receiver_name: '',
  receiver_email: '',
  receiver_phone: '',
  recipient_address: '',
  origin: '',
  destination: '',
  shipping_method: 'express',
  weight: '',
  package_description: '',
  priority_level: 'standard',
  estimated_delivery: '',
};

export default function CreateShipmentPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<Shipment | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const validate = (): string | null => {
    if (!form.sender_name.trim()) return 'Sender name is required';
    if (!form.sender_address.trim()) return 'Sender address is required';
    if (!form.receiver_name.trim()) return 'Receiver name is required';
    if (!form.origin.trim()) return 'Origin is required';
    if (!form.destination.trim()) return 'Destination is required';
    if (!form.recipient_address.trim()) return 'Delivery address is required';
    const w = parseFloat(form.weight);
    if (!form.weight || isNaN(w) || w <= 0) return 'Weight must be a positive number';
    if (form.receiver_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.receiver_email))
      return 'Receiver email is invalid';
    return null;
  };

  const handleSubmit = async () => {
    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }
    setSaving(true);
const w = parseFloat(form.weight);
    const { data, error } = await createShipment({
      reference_number: form.reference_number.trim() || undefined,
      sender_name: form.sender_name.trim(),
      sender_address: form.sender_address.trim(),
      receiver_name: form.receiver_name.trim(),
      receiver_email: form.receiver_email.trim() || undefined,
      receiver_phone: form.receiver_phone.trim() || undefined,
      origin: form.origin.trim(),
      destination: form.destination.trim(),

shipping_method: form.shipping_method,
      weight: w,
      package_description: form.package_description.trim() || undefined,
      priority_level: form.priority_level,
      estimated_delivery: form.estimated_delivery
        ? new Date(form.estimated_delivery).toISOString()
        : undefined,
    });
    setSaving(false);
    if (error || !data) {
      toast.error(error || 'Failed to create shipment');
      return;
    }
    // For display: fill in recipient_address which the API derives from destination if not set
    setCreated({ ...data, recipient_address: data.recipient_address || form.recipient_address } as Shipment);
    toast.success('Shipment created successfully');
  };

  const handleReset = () => {
    setForm(emptyForm);
    setCreated(null);
  };

  if (created) {
    return <SuccessView shipment={created} onNew={handleReset} onView={() => router.push(`/admin/dashboard/shipments?id=${created.id}`)} />;
  }

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Create Shipment</h1>
          <p className="mt-1 text-sm text-muted-foreground">Tracking number, QR code, and barcode are generated automatically.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard/shipments')}>
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to shipments
        </Button>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Sender Information */}
          <SectionCard icon={User} title="Sender Information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Sender Name" required>
                <Input value={form.sender_name} onChange={(e) => set('sender_name', e.target.value)} placeholder="John Smith" />
              </Field>
              <Field label="Reference Number">
                <Input value={form.reference_number} onChange={(e) => set('reference_number', e.target.value)} placeholder="PO-2026-001" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Sender Address" required>
                  <Textarea value={form.sender_address} onChange={(e) => set('sender_address', e.target.value)} placeholder="123 Main St, New York, NY 10001" rows={2} />
                </Field>
              </div>
            </div>
          </SectionCard>

          {/* Receiver Information */}
          <SectionCard icon={MapPin} title="Receiver Information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Receiver Name" required>
                <Input value={form.receiver_name} onChange={(e) => set('receiver_name', e.target.value)} placeholder="Jane Doe" />
              </Field>
              <Field label="Receiver Phone">
                <Input value={form.receiver_phone} onChange={(e) => set('receiver_phone', e.target.value)} placeholder="+1 555 0100" />
              </Field>
              <Field label="Receiver Email">
                <Input type="email" value={form.receiver_email} onChange={(e) => set('receiver_email', e.target.value)} placeholder="jane@example.com" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Delivery Address" required>
                  <Textarea value={form.recipient_address} onChange={(e) => set('recipient_address', e.target.value)} placeholder="456 Oak Ave, Los Angeles, CA 90001" rows={2} />
                </Field>
              </div>
            </div>
          </SectionCard>

          {/* Package Details */}
          <SectionCard icon={Package} title="Package Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Weight (kg)" required>
                <Input type="number" step="0.01" min="0" value={form.weight} onChange={(e) => set('weight', e.target.value)} placeholder="2.5" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Package Description">
                  <Textarea value={form.package_description} onChange={(e) => set('package_description', e.target.value)} placeholder="Electronics, fragile" rows={2} />
                </Field>
              </div>
            </div>
          </SectionCard>

          {/* Shipping Information */}
          <SectionCard icon={Truck} title="Shipping Information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Origin" required>
                <Input value={form.origin} onChange={(e) => set('origin', e.target.value)} placeholder="New York, USA" />
              </Field>
              <Field label="Destination" required>
                <Input value={form.destination} onChange={(e) => set('destination', e.target.value)} placeholder="Los Angeles, USA" />
              </Field>
              <Field label="Shipping Method">
                <Select value={form.shipping_method} onValueChange={(v) => set('shipping_method', v as ShippingMethod)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {shippingMethodOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Estimated Delivery">
                <Input type="date" value={form.estimated_delivery} onChange={(e) => set('estimated_delivery', e.target.value)} />
              </Field>
            </div>
          </SectionCard>

          {/* Payment Information */}
          <SectionCard icon={CreditCard} title="Payment Information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Priority Level">
                <Select value={form.priority_level} onValueChange={(v) => set('priority_level', v as PriorityLevel)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {priorityOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <div className="flex items-end">
                <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">Payment starts as &ldquo;Awaiting Payment&rdquo;</p>
                  <p className="mt-0.5">You can change it later in the Payments section. Paid shipments can be marked Priority or Express.</p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Sticky summary */}
        <div>
          <div className="sticky top-24 space-y-4">
            <Card className="p-5">
              <h3 className="text-sm font-semibold text-foreground">Auto-Generated</h3>
              <p className="mt-1 text-xs text-muted-foreground">On submit, the system will create:</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex items-center gap-2 text-foreground">
                  <Sparkles className="h-4 w-4 text-primary" /> Unique tracking number
                </li>
                <li className="flex items-center gap-2 text-foreground">
                  <QrCode className="h-4 w-4 text-primary" /> QR code (scannable)
                </li>
                <li className="flex items-center gap-2 text-foreground">
                  <Barcode className="h-4 w-4 text-primary" /> Barcode
                </li>
              </ul>
            </Card>
            <Button className="w-full" size="lg" onClick={handleSubmit} disabled={saving}>
              {saving ? <><Spinner size="sm" className="mr-2" />Creating...</> : <><Save className="mr-2 h-4 w-4" />Create Shipment</>}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SuccessView({ shipment, onNew, onView }: { shipment: Shipment; onNew: () => void; onView: () => void }) {
  const qrSvg = generateQrSvg(shipment.qr_code || `/track?number=${shipment.tracking_number}`);
  const barcode = shipment.barcode || generateBarcode(shipment.tracking_number);

  // Render barcode as CSS bars from the barcode string digits
  const barcodeBars = barcode.split('').map((d, i) => parseInt(d, 10));

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="mx-auto max-w-2xl"
    >
      <Card className="overflow-hidden">
        <div className="bg-success/10 px-6 py-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-success">
            <Package className="h-6 w-6 text-success-foreground" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Shipment Created</h2>
          <p className="mt-1 text-sm text-muted-foreground">Your shipment has been registered successfully.</p>
        </div>

        <div className="p-6">
          <div className="mb-5 rounded-xl border border-border bg-muted/30 p-4 text-center">
            <p className="text-xs font-medium text-muted-foreground">Tracking Number</p>
            <p className="mt-1 font-mono text-2xl font-bold text-primary">{shipment.tracking_number}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* QR Code */}
            <div className="flex flex-col items-center rounded-xl border border-border p-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <QrCode className="h-3.5 w-3.5" /> QR Code
              </p>
              <div className="rounded-lg bg-white p-2" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <p className="mt-2 text-[10px] text-muted-foreground">Scan to track</p>
            </div>

            {/* Barcode */}
            <div className="flex flex-col items-center rounded-xl border border-border p-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Barcode className="h-3.5 w-3.5" /> Barcode
              </p>
              <div className="flex h-[100px] items-end gap-[2px] rounded-lg bg-white p-2">
                {barcodeBars.map((w, i) => (
                  <div
                    key={i}
                    className={cn('bg-black', i % 2 === 0 ? 'opacity-100' : 'opacity-70')}
                    style={{ width: `${Math.max(1, w * 0.6)}px`, height: '100%' }}
                  />
                ))}
              </div>
              <p className="mt-2 font-mono text-[10px] text-muted-foreground">{shipment.tracking_number}</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <Info label="Receiver" value={shipment.receiver_name} />
            <Info label="Destination" value={shipment.destination} />
            <Info label="Priority" value={shipment.priority_level} />
            <Info label="Method" value={shipment.shipping_method.replace(/_/g, ' ')} />
          </div>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button className="flex-1" onClick={onView}>View Shipment</Button>
            <Button variant="outline" className="flex-1" onClick={onNew}>Create Another</Button>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium capitalize text-foreground">{value}</p>
    </div>
  );
}

function SectionCard({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
      </div>
      {children}
    </Card>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <Label className="mb-1.5 block text-sm">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}
