'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { motion } from 'framer-motion';
import { SiteLayout } from '@/components/site-layout';
import { TrackBox } from '@/components/track-box';
import { TrackingResult } from '@/components/tracking/tracking-result';
import { TrackingNotFound } from '@/components/tracking/tracking-not-found';
import { TrackingResultSkeleton } from '@/components/skeletons';
import { Spinner } from '@/components/ui/spinner';
import { createClient } from '@/lib/supabase-browser';
import type { ShipmentWithEvents } from '@/types';

function TrackContent() {
  const searchParams = useSearchParams();
  const trackingNumber = searchParams.get('number') || '';

  const [shipment, setShipment] = useState<ShipmentWithEvents | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!trackingNumber) {
      setSearched(false);
      setShipment(null);
      setNotFound(false);
      return;
    }

    const fetchShipment = async () => {
      setLoading(true);
      setSearched(true);
      setNotFound(false);
      setShipment(null);

      const supabase = createClient();

      // Fetch the shipment by tracking number
      const { data: shipmentData, error: shipmentError } = await supabase
        .from('shipments')
        .select('*')
        .eq('tracking_number', trackingNumber.trim().toUpperCase())
        .maybeSingle();

      if (shipmentError || !shipmentData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      // Fetch shipment history (replaces the old tracking_events table)
      const { data: historyData, error: historyError } = await supabase
        .from('shipment_history')
        .select('*')
        .eq('shipment_id', shipmentData.id)
        .order('event_time', { ascending: false });

      if (historyError) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setShipment({
        ...shipmentData,
        events: historyData || [],
      });
      setLoading(false);
    };

    fetchShipment();
  }, [trackingNumber]);

  return (
    <SiteLayout>
      {/* Page header */}
      <section className="border-b border-border bg-muted/30 py-12 lg:py-16">
        <div className="container mx-auto px-4 lg:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-3xl text-center"
          >
            <span className="mb-3 inline-block rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              Track Your Shipment
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Shipment Tracking
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
              Enter your tracking number to see real-time status, location, and
              delivery estimates for your package.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mx-auto mt-8 max-w-2xl"
          >
            <TrackBox variant="page" initialValue={trackingNumber} />
          </motion.div>
        </div>
      </section>

      {/* Results */}
      <section className="py-12 lg:py-16">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="mx-auto max-w-5xl">
            {!searched && !loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-16 text-center"
              >
                <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                  <Spinner size="lg" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">
                  Enter a tracking number to begin
                </h2>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                  Your shipment details, timeline, and route map will appear here.
                </p>
              </motion.div>
            )}

            {loading && <TrackingResultSkeleton />}

            {!loading && notFound && (
              <TrackingNotFound trackingNumber={trackingNumber} />
            )}

            {!loading && shipment && <TrackingResult shipment={shipment} />}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <SiteLayout>
          <div className="flex min-h-[60vh] items-center justify-center">
            <Spinner size="lg" />
          </div>
        </SiteLayout>
      }
    >
      <TrackContent />
    </Suspense>
  );
}
