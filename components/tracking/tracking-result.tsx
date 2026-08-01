'use client';

import { motion } from 'framer-motion';
import {
  Package,
  MapPin,
  Navigation,
  Calendar,
  Truck,
  Weight,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ShipmentTimeline } from '@/components/tracking/timeline';
import { TrackingMap } from '@/components/tracking/tracking-map';
import type { ShipmentWithEvents } from '@/types';
import {
  statusLabels,
  shippingMethodLabels,
  getProgressPercent,
  getStatusColor,
  formatDate,
  formatDateTime,
} from '@/utils/shipment';
import { cn } from '@/lib/utils';

const statusSteps = [
  { key: 'shipment_created', label: 'Created' },
  { key: 'package_received', label: 'Received' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

export function TrackingResult({ shipment }: { shipment: ShipmentWithEvents }) {
  const progress = getProgressPercent(shipment.status);
  const colors = getStatusColor(shipment.status);
  const currentStepIndex = statusSteps.findIndex((s) => s.key === shipment.status);
  const isDelayed = shipment.status === 'delayed';
  const isCancelled = shipment.status === 'cancelled' || shipment.status === 'returned';

  const details = [
    { icon: MapPin, label: 'Current Package Location', value: shipment.current_location },
    { icon: Navigation, label: 'Destination', value: shipment.destination },
    {
      icon: Calendar,
      label: 'Estimated Delivery',
      value: formatDate(shipment.estimated_delivery),
    },
    {
      icon: Truck,
      label: 'Shipping Method',
      value: shippingMethodLabels[shipment.shipping_method],
    },
    { icon: Weight, label: 'Weight', value: `${shipment.weight} kg` },
    {
      icon: Package,
      label: 'Origin',
      value: shipment.origin,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Status header card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="overflow-hidden shadow-card-lg">
          <CardHeader className="pb-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Tracking Number
                </p>
                <p className="font-mono text-2xl font-bold text-foreground">
                  {shipment.tracking_number}
                </p>
              </div>
              <div
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold',
                  colors.bg,
                  colors.text,
                  colors.border
                )}
              >
                <span className={cn('h-2 w-2 rounded-full', colors.dot)} />
                {statusLabels[shipment.status]}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Progress bar */}
            <div>
              <div className="mb-3 flex items-center justify-between text-sm">
                <span className="font-medium text-muted-foreground">
                  Delivery Progress
                </span>
                <span className="font-semibold text-foreground">{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={cn(
                    'h-full rounded-full',
                    isDelayed ? 'bg-warning' : 'bg-primary'
                  )}
                />
              </div>

              {/* Status steps */}
              <div className="mt-4 flex justify-between">
                {statusSteps.map((step, index) => {
                  const isCompleted = index <= currentStepIndex;
                  const isCurrent = index === currentStepIndex;
                  return (
                    <div
                      key={step.key}
                      className="flex flex-1 flex-col items-center text-center"
                    >
                      <div
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors',
                          isCompleted
                            ? isDelayed
                              ? 'border-warning bg-warning text-warning-foreground'
                              : 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-background text-muted-foreground'
                        )}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <span className="text-xs">{index + 1}</span>
                        )}
                      </div>
                      <span
                        className={cn(
                          'mt-1.5 hidden text-xs font-medium sm:block',
                          isCurrent
                            ? isDelayed
                              ? 'text-warning'
                              : 'text-primary'
                            : isCompleted
                              ? 'text-foreground'
                              : 'text-muted-foreground'
                        )}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detail grid */}
<div className="grid grid-cols-2 gap-4 md:grid-cols-3">
  {details.map((detail) => {
    const isCurrentLocation =
      detail.label === 'Current Package Location';

    return (
      <div
        key={detail.label}
        className={cn(
          'rounded-xl border bg-muted/30 p-4 transition-all',
          isCurrentLocation
            ? 'border-primary bg-primary/10 shadow-md ring-1 ring-primary/30'
            : 'border-border'
        )}
      >
        <div
          className={cn(
            'mb-2 flex items-center gap-2',
            isCurrentLocation
              ? 'text-primary'
              : 'text-muted-foreground'
          )}
        >
          <detail.icon className="h-4 w-4" />
          <span className="text-xs font-medium">
            {detail.label}
          </span>
        </div>

        <p
          className={cn(
            'text-sm font-semibold',
            isCurrentLocation
              ? 'text-primary'
              : 'text-foreground'
          )}
        >
          {detail.value}
        </p>
      </div>
    );
  })}
</div>

            {/* Sender / Recipient */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <p className="mb-1 text-xs font-medium text-muted-foreground">From</p>
                <p className="text-sm font-semibold text-foreground">
                  {shipment.sender_name}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {shipment.sender_address}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <p className="mb-1 text-xs font-medium text-muted-foreground">To</p>
                <p className="text-sm font-semibold text-foreground">
                  {shipment.recipient_name}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {shipment.recipient_address}
                </p>
              </div>
            </div>

            {shipment.actual_delivery && (
              <div className="flex items-center gap-2 rounded-xl bg-success/10 p-3 text-sm text-success">
                <CheckCircle2 className="h-4 w-4" />
                Delivered on {formatDateTime(shipment.actual_delivery)}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Map + Timeline */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Map */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Card className="h-full shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="h-5 w-5 text-primary" />
                Route Map
              </CardTitle>
            </CardHeader>
          <CardContent className="h-[500px]">
            <div className="h-[450px] w-full">
              <TrackingMap
                    originLat={shipment.origin_lat}
                    originLng={shipment.origin_lng}
                    destinationLat={shipment.destination_lat}
                    destinationLng={shipment.destination_lng}
                    currentLat={shipment.current_lat}
                    currentLng={shipment.current_lng}
                  />
            </div>
          </CardContent>
          </Card>
        </motion.div>

        {/* Timeline */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card className="h-full shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="h-5 w-5 text-primary" />
                Shipment History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ShipmentTimeline
                events={shipment.events}
                currentStatus={shipment.status}
              />
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
