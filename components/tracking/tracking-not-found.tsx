'use client';

import { motion } from 'framer-motion';
import { SearchX, Headset, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export function TrackingNotFound({ trackingNumber }: { trackingNumber: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-12 text-center shadow-card"
    >
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-warning/10">
        <SearchX className="h-10 w-10 text-warning" />
      </div>

      <h2 className="text-2xl font-bold text-foreground">
        Tracking Number Not Found
      </h2>

      <p className="mt-3 max-w-md text-muted-foreground">
        We couldn&apos;t find a shipment with tracking number{' '}
        <span className="font-mono font-semibold text-foreground">
          {trackingNumber}
        </span>
        . Please verify your tracking number or contact support.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild variant="outline">
          <Link href="/track">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Try Another Number
          </Link>
        </Button>
        <Button asChild>
          <Link href="/contact">
            <Headset className="mr-2 h-4 w-4" />
            Contact Support
          </Link>
        </Button>
      </div>

      <div className="mt-8 rounded-xl bg-muted/50 p-4 text-left">
        <p className="text-xs font-medium text-muted-foreground">
          Sample tracking numbers you can try:
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {['STX-2026-000001', 'STX-2026-000002', 'STX-2026-000003'].map((num) => (
            <Link
              key={num}
              href={`/track?number=${num}`}
              className="rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs font-medium text-primary transition-colors hover:bg-primary/5"
            >
              {num}
            </Link>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
