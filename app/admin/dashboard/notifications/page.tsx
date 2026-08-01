'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Bell,
  Package,
  CreditCard,
  Activity,
  ShieldCheck,
  Trash2,
  CheckCheck,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/admin/ui';
import { getNotifications, markNotificationsRead, deleteNotification } from '@/lib/api-services';
import { formatDateTime } from '@/utils/shipment';
import { cn } from '@/lib/utils';
import type { AdminNotification, NotificationType } from '@/types';

const iconMap: Record<NotificationType, typeof Bell> = {
  shipment_created: Package,
  payment_received: CreditCard,
  status_updated: Activity,
  delivery_completed: ShieldCheck,
  payment_updated: CreditCard,
  shipment_deleted: Package,
  note_added: Bell,
};

const typeLabels: Record<NotificationType, string> = {
  shipment_created: 'New Shipment',
  payment_received: 'Payment Received',
  status_updated: 'Status Updated',
  delivery_completed: 'Delivery Completed',
  payment_updated: 'Payment Updated',
  shipment_deleted: 'Shipment Deleted',
  note_added: 'Note Added',
};

const typeColors: Record<NotificationType, { bg: string; text: string }> = {
  shipment_created: { bg: 'bg-primary/10', text: 'text-primary' },
  payment_received: { bg: 'bg-success/10', text: 'text-success' },
  status_updated: { bg: 'bg-primary/10', text: 'text-primary' },
  delivery_completed: { bg: 'bg-success/10', text: 'text-success' },
  payment_updated: { bg: 'bg-warning/10', text: 'text-warning' },
  shipment_deleted: { bg: 'bg-destructive/10', text: 'text-destructive' },
  note_added: { bg: 'bg-muted', text: 'text-muted-foreground' },
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: e } = await getNotifications(false);
    if (e) {
      setError('Failed to load notifications');
      setNotifications([]);
    } else {
      setNotifications(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = filter === 'unread' ? notifications.filter((n) => !n.is_read) : filter === 'all' ? notifications : notifications.filter((n) => n.type === filter);

  const handleMarkAllRead = async () => {
    const { error } = await markNotificationsRead('all');
    if (error) {
      toast.error(error);
    } else {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success('All notifications marked as read');
    }
  };

  const handleMarkOneRead = async (id: string) => {
    const { error } = await markNotificationsRead([id]);
    if (error) {
      toast.error(error);
    } else {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await deleteNotification(id);
    if (error) {
      toast.error(error);
    } else {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      toast.success('Notification deleted');
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const typeCounts: Record<string, number> = {};
  for (const n of notifications) typeCounts[n.type] = (typeCounts[n.type] || 0) + 1;

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Notifications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {notifications.length} total • {unreadCount} unread
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
            <CheckCheck className="mr-1.5 h-4 w-4" /> Mark all read
          </Button>
        )}
      </motion.div>

      {/* Filter bar */}
      <Card className="mb-4 p-4">
        <div className="flex items-center gap-3">
          <Filter className="h-4 w-4 flex-none text-muted-foreground" />
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-full sm:w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All notifications</SelectItem>
              <SelectItem value="unread">Unread only</SelectItem>
              {Object.entries(typeCounts).map(([t, c]) => (
                <SelectItem key={t} value={t}>{typeLabels[t as NotificationType]} ({c})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {error ? (
          <ErrorState description={error} onRetry={load} />
        ) : loading ? (
          <LoadingState label="Loading notifications..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications'}
            description={filter === 'unread' ? 'You are all caught up.' : 'Notifications about your shipments will appear here.'}
          />
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((n) => {
              const Icon = iconMap[n.type] || Bell;
              const c = typeColors[n.type] || { bg: 'bg-muted', text: 'text-muted-foreground' };
              return (
                <motion.div
                  key={n.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={cn('flex gap-3 p-4 transition-colors hover:bg-muted/30', !n.is_read && 'bg-primary/5')}
                >
                  <div className={cn('mt-0.5 flex h-10 w-10 flex-none items-center justify-center rounded-xl', c.bg)}>
                    <Icon className={cn('h-5 w-5', c.text)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{n.title}</p>
                      <Badge variant="outline" className={cn('text-[10px]', c.bg, c.text)}>{typeLabels[n.type]}</Badge>
                      {!n.is_read && <span className="h-2 w-2 rounded-full bg-primary" />}
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">{n.message}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">{formatDateTime(n.created_at)}</p>
                  </div>
                  <div className="flex flex-none gap-1">
                    {!n.is_read && (
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleMarkOneRead(n.id)} aria-label="Mark read">
                        <CheckCheck className="h-4 w-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(n.id)} aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
