'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  TrendingUp,
  Truck,
  Package,
  CreditCard,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
} from 'recharts';
import { Card } from '@/components/admin/ui';
import { Spinner } from '@/components/ui/spinner';
import { useAnalytics } from '@/components/admin/use-analytics';
import {
  statusLabels,
  paymentStatusLabels,
  priorityLevelLabels,
  shippingMethodLabels,
} from '@/utils/shipment';
import type { ShipmentStatus } from '@/types';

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
const PRIORITY_COLORS: Record<string, string> = {
  low: 'hsl(var(--muted-foreground))',
  standard: 'hsl(var(--primary))',
  high: 'hsl(var(--warning))',
  critical: 'hsl(var(--destructive))',
};

const tooltipStyle = {
  background: 'hsl(var(--popover))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 12,
  fontSize: 12,
};

export default function AnalyticsPage() {
  const { data, loading } = useAnalytics();

  const statusData = useMemo(
    () => Object.entries(data?.statusCounts || {}).map(([k, v]) => ({ name: statusLabels[k as ShipmentStatus] || k, value: v, key: k })),
    [data]
  );
  const paymentData = useMemo(
    () => Object.entries(data?.paymentCounts || {}).map(([k, v]) => ({ name: paymentStatusLabels[k as keyof typeof paymentStatusLabels] || k, value: v, key: k })),
    [data]
  );
  const priorityData = useMemo(
    () => Object.entries(data?.priorityCounts || {}).map(([k, v]) => ({ name: priorityLevelLabels[k as keyof typeof priorityLevelLabels] || k, value: v, key: k })),
    [data]
  );
  const methodData = useMemo(
    () => Object.entries(data?.methodCounts || {}).map(([k, v]) => ({ name: shippingMethodLabels[k as keyof typeof shippingMethodLabels] || k, value: v, key: k })),
    [data]
  );
  const monthlyData = useMemo(
    () => (data?.monthly || []).map((m) => ({ ...m, label: new Date(m.month + '-01').toLocaleDateString('en-US', { month: 'short' }) })),
    [data]
  );
  const perf = data?.deliveryPerformance || { onTime: 0, delayed: 0, pending: 0 };
  const onTimeRate = perf.onTime + perf.delayed > 0 ? Math.round((perf.onTime / (perf.onTime + perf.delayed)) * 100) : 100;

  const radialData = [{ name: 'On-Time Rate', value: onTimeRate, fill: 'hsl(var(--success))' }];

  const kpis = [
    { label: 'Total Shipments', value: data?.total ?? 0, icon: Package, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Delivered', value: data?.statusCounts?.delivered || 0, icon: CheckCircle2, color: 'text-success', bg: 'bg-success/10' },
    { label: 'In Transit', value: ['in_transit', 'sorting_facility', 'customs_clearance', 'local_distribution_center', 'package_received'].reduce((a, k) => a + ((data?.statusCounts?.[k] as number) || 0), 0), icon: Truck, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Paid Shipments', value: data?.paymentCounts?.paid || 0, icon: CreditCard, color: 'text-success', bg: 'bg-success/10' },
    { label: 'On-Time Rate', value: `${onTimeRate}%`, icon: TrendingUp, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Pending Deliveries', value: perf.pending, icon: Clock, color: 'text-warning', bg: 'bg-warning/10' },
  ];

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">Comprehensive insights into your logistics operations</p>
      </motion.div>

      {/* KPI row */}
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.05 }}>
            <Card className="p-4">
              <div className={`mb-2 flex h-9 w-9 items-center justify-center rounded-lg ${kpi.bg}`}>
                <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
              <p className="text-xl font-bold text-foreground">{loading ? <span className="inline-block h-6 w-10 animate-pulse rounded bg-muted" /> : kpi.value}</p>
              <p className="text-xs text-muted-foreground">{kpi.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Monthly volume - full width */}
      <Card className="mb-6">
        <div className="border-b border-border p-5">
          <h2 className="text-base font-semibold text-foreground">Monthly Delivery Volume</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Created vs delivered shipments over the last 12 months</p>
        </div>
        <div className="h-80 p-4">
          {loading ? (
            <div className="flex h-full items-center justify-center"><Spinner /></div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData} margin={{ top: 10, right: 20, bottom: 0, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="created" stroke="hsl(var(--chart-1))" strokeWidth={2.5} dot={{ r: 3 }} name="Created" />
                <Line type="monotone" dataKey="delivered" stroke="hsl(var(--chart-2))" strokeWidth={2.5} dot={{ r: 3 }} name="Delivered" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      {/* Status + Payment */}
      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold text-foreground">Shipments by Status</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Distribution across all shipment statuses</p>
          </div>
          <div className="h-80 p-4">
            {loading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {statusData.map((e) => <Cell key={e.key} fill={STATUS_COLORS[e.key] || 'hsl(var(--primary))'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold text-foreground">Payment Status Overview</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Breakdown of payment statuses</p>
          </div>
          <div className="h-80 p-4">
            {loading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : paymentData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No payment data</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="80%">
                  <PieChart>
                    <Pie data={paymentData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={3}>
                      {paymentData.map((e) => <Cell key={e.key} fill={PAYMENT_COLORS[e.key] || 'hsl(var(--muted-foreground))'} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
                  {paymentData.map((p) => (
                    <span key={p.key} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="h-2 w-2 rounded-full" style={{ background: PAYMENT_COLORS[p.key] || 'hsl(var(--muted-foreground))' }} />
                      {p.name} ({p.value})
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Delivery performance + Priority */}
      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold text-foreground">Delivery Performance</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">On-time delivery rate</p>
          </div>
          <div className="flex h-80 items-center justify-center p-4">
            {loading ? (
              <Spinner />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart innerRadius="40%" outerRadius="90%" data={radialData} startAngle={90} endAngle={90 - (onTimeRate / 100) * 360}>
                  <RadialBar background dataKey="value" cornerRadius={10} />
                  <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground" style={{ fontSize: 28, fontWeight: 700 }}>
                    {onTimeRate}%
                  </text>
                </RadialBarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="border-t border-border px-5 py-3 text-center text-xs text-muted-foreground">
            {perf.onTime} on-time • {perf.delayed} delayed • {perf.pending} pending
          </div>
        </Card>

        <Card>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold text-foreground">Priority Distribution</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Shipments by priority level</p>
          </div>
          <div className="h-80 p-4">
            {loading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {priorityData.map((e) => <Cell key={e.key} fill={PRIORITY_COLORS[e.key] || 'hsl(var(--primary))'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Shipping methods */}
      <Card>
        <div className="border-b border-border p-5">
          <h2 className="text-base font-semibold text-foreground">Shipping Methods</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Shipments grouped by shipping method</p>
        </div>
        <div className="h-80 p-4">
          {loading ? (
            <div className="flex h-full items-center justify-center"><Spinner /></div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={methodData} margin={{ top: 10, right: 20, bottom: 30, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} angle={-15} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="hsl(var(--chart-1))" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </div>
  );
}
