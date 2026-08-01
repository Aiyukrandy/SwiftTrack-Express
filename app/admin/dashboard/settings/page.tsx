'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Settings as SettingsIcon,
  User,
  Bell,
  Shield,
  Palette,
  LogOut,
  Save,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/admin/ui';
import { useAuth } from '@/components/providers/auth-provider';
import { ThemeToggle } from '@/components/theme-toggle';
import { formatDateTime } from '@/utils/shipment';

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const [name, setName] = useState('Administrator');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [statusAlerts, setStatusAlerts] = useState(true);
  const [paymentAlerts, setPaymentAlerts] = useState(true);
  const [deliveryAlerts, setDeliveryAlerts] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    setSaving(true);
    // Preferences are stored locally; a real backend would persist these.
    setTimeout(() => {
      localStorage.setItem(
        'swifttrack_admin_prefs',
        JSON.stringify({ name, emailNotifications, statusAlerts, paymentAlerts, deliveryAlerts })
      );
      toast.success('Settings saved');
      setSaving(false);
    }, 500);
  };

  const handleLogout = async () => {
    await signOut();
    window.location.href = '/admin/login';
  };

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage your account and notification preferences</p>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Profile */}
          <SettingsSection icon={User} title="Profile">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block text-sm">Display Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label className="mb-1.5 block text-sm">Email</Label>
                <Input value={user?.email || ''} disabled />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <Badge variant="outline" className="bg-primary/10 text-primary">Administrator</Badge>
              <span className="text-xs text-muted-foreground">Full access to all dashboard features</span>
            </div>
          </SettingsSection>

          {/* Notifications */}
          <SettingsSection icon={Bell} title="Notification Preferences">
            <div className="space-y-4">
              <ToggleRow
                label="Email notifications"
                description="Receive email alerts for important events"
                checked={emailNotifications}
                onChange={setEmailNotifications}
              />
              <ToggleRow
                label="Shipment status alerts"
                description="Get notified when a shipment status changes"
                checked={statusAlerts}
                onChange={setStatusAlerts}
              />
              <ToggleRow
                label="Payment alerts"
                description="Get notified about payment status changes"
                checked={paymentAlerts}
                onChange={setPaymentAlerts}
              />
              <ToggleRow
                label="Delivery completion alerts"
                description="Get notified when shipments are delivered"
                checked={deliveryAlerts}
                onChange={setDeliveryAlerts}
              />
            </div>
          </SettingsSection>

          {/* Appearance */}
          <SettingsSection icon={Palette} title="Appearance">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">Theme</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Switch between light and dark mode</p>
              </div>
              <ThemeToggle />
            </div>
          </SettingsSection>

          {/* Security */}
          <SettingsSection icon={Shield} title="Security">
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="text-sm font-medium text-foreground">Session protection</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Admin routes are protected by authentication middleware</p>
                </div>
                <Badge variant="outline" className="bg-success/10 text-success">Active</Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="text-sm font-medium text-foreground">Row-level security</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Database writes require authenticated access</p>
                </div>
                <Badge variant="outline" className="bg-success/10 text-success">Enabled</Badge>
              </div>
            </div>
          </SettingsSection>

          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : <><Save className="mr-2 h-4 w-4" />Save Settings</>}
            </Button>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card className="p-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                {user?.email?.[0]?.toUpperCase() || 'A'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{name}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            <div className="space-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
              <div className="flex justify-between"><span>Role</span><span className="font-medium text-foreground">Administrator</span></div>
              <div className="flex justify-between"><span>Session</span><span className="font-medium text-success">Active</span></div>
            </div>
          </Card>

          <Card className="p-5">
            <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" /> Sign out
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

function SettingsSection({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
      </div>
      {children}
    </Card>
  );
}

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
