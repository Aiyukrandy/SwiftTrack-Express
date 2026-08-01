'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TrackBoxProps {
  variant?: 'hero' | 'page';
  initialValue?: string;
}

// The large shipment tracking input box — used on hero and track page
export function TrackBox({ variant = 'hero', initialValue = '' }: TrackBoxProps) {
  const router = useRouter();
  const [trackingNumber, setTrackingNumber] = useState(initialValue);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = trackingNumber.trim();
    if (!trimmed) return;
    setLoading(true);
    router.push(`/track?number=${encodeURIComponent(trimmed)}`);
  };

  const isHero = variant === 'hero';

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-card-lg sm:flex-row sm:items-center sm:gap-2 sm:p-2 ${
        isHero ? 'w-full max-w-2xl' : 'w-full'
      }`}
    >
      <div className="relative flex-1">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value)}
          placeholder="Enter Tracking Number (e.g. STX-****-*****1)"
          className="h-12 w-full rounded-xl border-0 bg-muted/50 pl-12 pr-4 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          aria-label="Tracking number"
        />
      </div>
      <Button
        type="submit"
        size="lg"
        disabled={loading || !trackingNumber.trim()}
        className="h-12 px-8 text-base font-semibold sm:w-auto"
      >
        {loading ? (
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        ) : (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center"
          >
            Track
          </motion.span>
        )}
        {!loading && <Search className="ml-2 h-5 w-5" />}
      </Button>
    </form>
  );
}
