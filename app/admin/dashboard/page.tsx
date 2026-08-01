'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Package,
  Truck,
  CheckCircle2,
  CreditCard,
  Clock,
  XCircle,
  ArrowRight,
  ArrowUpRight,
  Plus,
  Activity as ActivityIcon,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/admin/ui';
import { Spinner } from '@/components/ui/spinner';
import { Badge } from '@/components/ui/badge';
import { useAnalytics } from '@/components/admin/use-analytics';
import { createClient } from '@/lib/supabase-browser';
import { getActivity } from '@/lib/api-services';
import { cn } from '@/lib/utils';
import {
  statusLabels,
  paymentStatusLabels,
  formatDateTime,
  getStatusColor,
} from '@/utils/shipment';
import type { Shipment, AdminActivity, ShipmentStatus } from '@/types';

const STATUS_COLORS: Record<string, string> = {
  shipment_created: 'hsl(var(--chart-1))',
  package_received: 'hsl(var(--chart-4))',
  sorting_facility: 'hsl(var(--chart-3))',
  in_transit: 'hsl(var(--chart-1))',
  customs_clearance: 'hsl(199 89% 48%)',
  local_distribution_center: 'hsl(173 80% 40%)',
  out_for_delivery: 'hsl(48 96% 53%)',
  delivered: 'hsl(var(--chart-2))',
  delayed: 'hsl(var(--chart-3))',
  returned: 'hsl(var(--chart-5))',
  cancelled: 'hsl(var(--destructive))',
};

const PAYMENT_COLORS: Record<string, string> = {
  awaiting_payment: 'hsl(var(--muted-foreground))',
  payment_pending: 'hsl(var(--warning))',
  paid: 'hsl(var(--success))',
  refunded: 'hsl(199 89% 48%)',
  cancelled: 'hsl(var(--destructive))',
};

export default function DashboardPage() {
  const { data: analytics, loading: analyticsLoading } = useAnalytics();
  const [recent, setRecent] = useState<Shipment[]>([]);
  const [activity, setActivity] = useState<AdminActivity[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data: s } = await supabase
        .from('shipments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(6);
      setRecent((s as Shipment[]) || []);
      const { data: a } = await getActivity(8);
      setActivity(a || []);
      setLoadingRecent(false);
    };
    load();
  }, []);

  const stats = useMemo(() => {
    const sc = analytics?.statusCounts || {};
    const pc = analytics?.paymentCounts || {};
    return [
      {
        label: 'Total Shipments',
        value: analytics?.total ?? 0,
        icon: Package,
        color: 'text-primary',
        bg: 'bg-primary/10',
        href: '/admin/dashboard/shipments',
      },
      {
        label: 'Delivered',
        value: sc.delivered || 0,
        icon: CheckCircle2,
        color: 'text-success',
        bg: 'bg-success/10',
        href: '/admin/dashboard/shipments?status=delivered',
      },
      {
        label: 'In Transit',
        value:
          (sc.in_transit || 0) +
          (sc.sorting_facility || 0) +
          (sc.customs_clearance || 0) +
          (sc.local_distribution_center || 0) +
          (sc.package_received || 0),
        icon: Truck,
        color: 'text-primary',
        bg: 'bg-primary/10',
        href: '/admin/dashboard/shipments?status=in_transit',
      },
      {
        label: 'Awaiting Payment',
        value: (pc.awaiting_payment || 0) + (pc.payment_pending || 0),
        icon: CreditCard,
        color: 'text-warning',
        bg: 'bg-warning/10',
        href: '/admin/dashboard/payments',
      },
      {
        label: 'Out For Delivery',
        value: sc.out_for_delivery || 0,
        icon: Clock,
        color: 'text-warning',
        bg: 'bg-warning/10',
        href: '/admin/dashboard/shipments?status=out_for_delivery',
      },
      {
        label: 'Cancelled',
        value: (sc.cancelled || 0) + (sc.returned || 0),
        icon: XCircle,
        color: 'text-destructive',
        bg: 'bg-destructive/10',
        href: '/admin/dashboard/shipments?status=cancelled',
      },
    ];
  }, [analytics]);

  const statusChartData = useMemo(() => {
    const sc = analytics?.statusCounts || {};
    return Object.entries(sc).map(([k, v]) => ({
      name: statusLabels[k as ShipmentStatus] || k,
      value: v,
      key: k,
    }));
  }, [analytics]);

  const paymentChartData = useMemo(() => {
    const pc = analytics?.paymentCounts || {};
    return Object.entries(pc).map(([k, v]) => ({
      name: paymentStatusLabels[k as keyof typeof paymentStatusLabels] || k,
      value: v,
      key: k,
    }));
  }, [analytics]);

  const monthlyData = useMemo(() => {
    return (analytics?.monthly || []).map((m) => ({
      ...m,
      label: new Date(m.month + '-01').toLocaleDateString('en-US', { month: 'short' }),
    }));
  }, [analytics]);

  const perfData = useMemo(() => {
    const p = analytics?.deliveryPerformance || { onTime: 0, delayed: 0, pending: 0 };
    return [
      { name: 'On Time', value: p.onTime, color: 'hsl(var(--success))' },
      { name: 'Delayed', value: p.delayed, color: 'hsl(var(--warning))' },
      { name: 'Pending', value: p.pending, color: 'hsl(var(--primary))' },
    ];
  }, [analytics]);

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Dashboard Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Monitor your logistics operations in real time.
        </p>
      </motion.div>

      {/* Stat cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.06 }}
          >
            <Link href={stat.href}>
              <Card className="group p-5 transition-shadow hover:shadow-card-lg">
                <div className="mb-3 flex items-center justify-between">
                  <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', stat.bg)}>
                    <stat.icon className={cn('h-5 w-5', stat.color)} />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {analyticsLoading ? <span className="inline-block h-7 w-10 animate-pulse rounded bg-muted" /> : stat.value}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="mb-8 grid gap-4 lg:grid-cols-3">
        {/* Monthly volume */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border p-5">
            <div>
              <h2 className="text-base font-semibold text-foreground">Monthly Delivery Volume</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Created vs delivered over the last 12 months</p>
            </div>
          </div>
          <div className="h-72 p-4">
            {analyticsLoading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="gCreated" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gDelivered" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Area type="monotone" dataKey="created" stroke="hsl(var(--chart-1))" strokeWidth={2} fill="url(#gCreated)" name="Created" />
                  <Area type="monotone" dataKey="delivered" stroke="hsl(var(--chart-2))" strokeWidth={2} fill="url(#gDelivered)" name="Delivered" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Payment status */}
        <Card>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold text-foreground">Payment Status</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Overview of all payments</p>
          </div>
          <div className="h-72 p-4">
            {analyticsLoading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : paymentChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No payment data</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={paymentChartData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {paymentChartData.map((entry) => (
                      <Cell key={entry.key} fill={PAYMENT_COLORS[entry.key] || 'hsl(var(--muted-foreground))'} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
              {paymentChartData.map((p) => (
                <span key={p.key} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ background: PAYMENT_COLORS[p.key] || 'hsl(var(--muted-foreground))' }} />
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Charts row 2 */}
      <div className="mb-8 grid gap-4 lg:grid-cols-3">
        {/* Shipments by status */}
        <Card className="lg:col-span-2">
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold text-foreground">Shipments by Status</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Distribution across all shipment statuses</p>
          </div>
          <div className="h-72 p-4">
            {analyticsLoading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusChartData} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {statusChartData.map((entry) => (
                      <Cell key={entry.key} fill={STATUS_COLORS[entry.key] || 'hsl(var(--primary))'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Delivery performance */}
        <Card>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold text-foreground">Delivery Performance</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">On-time vs delayed vs pending</p>
          </div>
          <div className="h-72 p-4">
            {analyticsLoading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={perfData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {perfData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
              {perfData.map((p) => (
                <span key={p.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Recent shipments + activity */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border p-5">
            <h2 className="text-base font-semibold text-foreground">Recent Shipments</h2>
            <Link href="/admin/dashboard/shipments" className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {loadingRecent ? (
            <div className="flex items-center justify-center py-10"><Spinner /></div>
          ) : recent.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No shipments yet</p>
              <Button asChild size="sm" className="mt-3">
                <Link href="/admin/dashboard/create"><Plus className="mr-1.5 h-4 w-4" /> Create Shipment</Link>
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recent.map((s) => {
                const colors = getStatusColor(s.status);
                return (
                  <Link
                    key={s.id}
                    href={`/admin/dashboard/shipments?id=${s.id}`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/40"
                  >
                    <div className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-primary/10">
                      <Package className="h-4 w-4 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-sm font-semibold text-foreground">{s.tracking_number}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {s.receiver_name} • {s.origin} → {s.destination}
                      </p>
                    </div>
                    <span className={cn('hidden rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex', colors.bg, colors.text)}>
                      {statusLabels[s.status as ShipmentStatus]}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold text-foreground">Recent Activity</h2>
          </div>
          {activity.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ActivityIcon className="mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No activity yet</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {activity.map((a) => (
                <div key={a.id} className="flex gap-3 px-5 py-3">
                  <div className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full bg-muted">
                    <ActivityIcon className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-foreground">
                      {a.details || a.action.replace(/_/g, ' ')}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {a.actor_email} • {formatDateTime(a.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
