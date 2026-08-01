'use client';

import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Circle, AlertCircle, MapPin } from 'lucide-react';
import type { TrackingEvent } from '@/types';
import { statusLabels, formatDateTime } from '@/utils/shipment';
import { cn } from '@/lib/utils';

interface TimelineProps {
  events: TrackingEvent[];
  currentStatus: string;
}

// Vertical timeline showing the shipment journey
export function ShipmentTimeline({ events, currentStatus }: TimelineProps) {
  // Sort events newest first for display
  const sorted = [...events].sort(
    (a, b) => new Date(b.event_time).getTime() - new Date(a.event_time).getTime()
  );

  const getIcon = (status: string, isLatest: boolean) => {
    if (status === 'delivered') return <CheckCircle2 className="h-5 w-5" />;
    if (status === 'delayed') return <AlertCircle className="h-5 w-5" />;
    if (isLatest && status !== 'delivered') return <Clock className="h-5 w-5" />;
    return <Circle className="h-4 w-4" />;
  };

  const getColor = (status: string, isLatest: boolean) => {
    if (status === 'delivered') return 'bg-success text-success-foreground border-success';
    if (status === 'delayed') return 'bg-warning text-warning-foreground border-warning';
    if (isLatest) return 'bg-primary text-primary-foreground border-primary';
    return 'bg-muted text-muted-foreground border-border';
  };

  return (
    <div className="relative">
      {/* Vertical line */}
      <div className="absolute left-5 top-2 bottom-2 w-px bg-border" />

      <div className="space-y-6">
        {sorted.map((event, index) => {
          const isLatest = index === 0;
          return (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
              className="relative flex gap-4"
            >
              {/* Icon */}
              <div
                className={cn(
                  'relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border-2',
                  getColor(event.status, isLatest)
                )}
              >
                {getIcon(event.status, isLatest)}
                {isLatest && (
                  <span className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-primary" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 pt-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {statusLabels[event.status as keyof typeof statusLabels] || event.status}
                  </span>
                  {isLatest && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      Latest
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{event.description}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {event.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDateTime(event.event_time)}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
