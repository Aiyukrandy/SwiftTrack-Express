'use client';

import { useEffect, useState, useCallback } from 'react';
import { getAnalytics, type AnalyticsData } from '@/lib/api-services';

export function useAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data: d, error: e } = await getAnalytics();
    if (e) setError(e);
    setData(d);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
