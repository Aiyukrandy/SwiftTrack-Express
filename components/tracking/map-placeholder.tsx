'use client';

import { motion } from 'framer-motion';
import { MapPin, Navigation, Plane, Truck, Ship } from 'lucide-react';
import type { ShippingMethod } from '@/types';

interface MapPlaceholderProps {
  origin: string;
  destination: string;
  currentLocation: string;
  shippingMethod: ShippingMethod;
}

// Stylized map placeholder showing origin → current → destination route
export function MapPlaceholder({
  origin,
  destination,
  currentLocation,
  shippingMethod,
}: MapPlaceholderProps) {
  const TransportIcon =
    shippingMethod === 'air_freight'
      ? Plane
      : shippingMethod === 'sea_freight'
        ? Ship
        : Truck;

  return (
    <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-border bg-navy sm:h-80">
      {/* Grid pattern background */}
      <div className="absolute inset-0 grid-pattern opacity-40" />

      {/* Stylized world map dots */}
      <div className="absolute inset-0 flex items-center justify-center opacity-20">
        <svg width="100%" height="100%" viewBox="0 0 400 200" fill="none">
          {Array.from({ length: 80 }).map((_, i) => {
            const x = (i % 20) * 20 + 10;
            const y = Math.floor(i / 20) * 50 + 25;
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="1.5"
                fill="white"
                opacity={Math.random() * 0.6 + 0.2}
              />
            );
          })}
        </svg>
      </div>

      {/* Route line */}
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        <motion.path
          d="M 15% 70% Q 50% 20% 85% 50%"
          stroke="hsl(214 92% 53%)"
          strokeWidth="2"
          strokeDasharray="6 4"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, ease: 'easeInOut' }}
        />
      </svg>

      {/* Origin point */}
      <div className="absolute left-[12%] top-[68%] -translate-x-1/2 -translate-y-1/2">
        <div className="flex flex-col items-center">
          <div className="h-3 w-3 rounded-full border-2 border-white bg-success" />
          <span className="mt-1 max-w-[80px] truncate rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            {origin}
          </span>
        </div>
      </div>

      {/* Current location — animated */}
      <motion.div
        className="absolute left-[50%] top-[28%] -translate-x-1/2 -translate-y-1/2"
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <div className="flex flex-col items-center">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow">
            <TransportIcon className="h-4 w-4" />
            <span className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-primary" />
          </div>
          <span className="mt-1 max-w-[120px] truncate rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-white">
            {currentLocation}
          </span>
        </div>
      </motion.div>

      {/* Destination point */}
      <div className="absolute left-[84%] top-[48%] -translate-x-1/2 -translate-y-1/2">
        <div className="flex flex-col items-center">
          <div className="flex h-3 w-3 items-center justify-center rounded-full border-2 border-white bg-primary">
            <Navigation className="h-2 w-2 text-white" />
          </div>
          <span className="mt-1 max-w-[80px] truncate rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            {destination}
          </span>
        </div>
      </div>

      {/* Label */}
      <div className="absolute bottom-3 left-3 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
        <MapPin className="mr-1.5 inline h-3.5 w-3.5" />
        Live Route Tracking
      </div>
    </div>
  );
}
