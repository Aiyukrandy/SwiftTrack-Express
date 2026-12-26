'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCheck, Headset, Loader2, MessageCircle, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { createClient } from '@/lib/supabase-browser';
import { cn } from '@/lib/utils';
import type { ChatMessage, CustomerChatConversation } from '@/types';

const STORAGE_KEY = 'swifttrack-live-chat';

interface StoredSession {
  id: string;
  token: string;
}

function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.id && parsed?.token ? parsed : null;
  } catch {
    return null;
  }
}

function formatTime(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function mergeMessages(prev: ChatMessage[], incoming: ChatMessage[]) {
  const map = new Map(prev.map((m) => [m.id, m]));
  incoming.forEach((m) => map.set(m.id, m));
  return Array.from(map.values()).sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

/**
 * Floating customer → admin live chat. Each conversation is tied to a secret
 * token kept in this browser's localStorage, so customers only ever see their own chat.
 */
export function LiveChatWidget() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [conversation, setConversation] = useState<CustomerChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lastReadAt, setLastReadAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const scrollRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  openRef.current = open;

  const headers = useMemo(
    () =>
      session
        ? { 'Content-Type': 'application/json', 'x-chat-id': session.id, 'x-chat-token': session.token }
        : undefined,
    [session]
  );

  // Restore an existing conversation from this browser
  useEffect(() => {
    setSession(loadSession());
  }, []);

  const refresh = useCallback(async () => {
    if (!headers) return;
    const res = await fetch('/api/chat/session', { headers, cache: 'no-store' });
    if (res.status === 404) {
      // Token no longer valid — start fresh
      localStorage.removeItem(STORAGE_KEY);
      setSession(null);
      setConversation(null);
      setMessages([]);
      return;
    }
    if (!res.ok) return;
    const data = await res.json();
    setConversation(data.conversation);
    setMessages((prev) => mergeMessages(prev, data.messages));
    setLastReadAt((prev) => prev ?? data.conversation.customer_last_read_at);
  }, [headers]);

  useEffect(() => {
    if (!session) return;
    setLoading(true);
    refresh().finally(() => setLoading(false));
  }, [session, refresh]);

  // Realtime: admin replies are broadcast on this conversation's private channel
  useEffect(() => {
    if (!conversation?.channel_key) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`livechat-${conversation.channel_key}`)
      .on('broadcast', { event: 'message' }, ({ payload }) => {
        setMessages((prev) => mergeMessages(prev, [payload as ChatMessage]));
      })
      .on('broadcast', { event: 'status' }, ({ payload }) => {
        setConversation((c) => (c ? { ...c, status: (payload as any).status } : c));
      })
      .on('broadcast', { event: 'read' }, ({ payload }) => {
        setConversation((c) => (c ? { ...c, admin_last_read_at: (payload as any).admin_last_read_at } : c));
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversation?.channel_key]);

  // Polling fallback in case the realtime socket is blocked or drops
  useEffect(() => {
    if (!session) return;
    const t = setInterval(refresh, open ? 8000 : 25000);
    return () => clearInterval(t);
  }, [session, open, refresh]);

  const unreadCount = useMemo(
    () =>
      messages.filter(
        (m) => m.sender === 'admin' && (!lastReadAt || new Date(m.created_at) > new Date(lastReadAt))
      ).length,
    [messages, lastReadAt]
  );

  // Mark as read while the window is open
  useEffect(() => {
    if (!open || !headers || unreadCount === 0) return;
    setLastReadAt(new Date().toISOString());
    fetch('/api/chat/session', { method: 'PATCH', headers }).catch(() => {});
  }, [open, headers, unreadCount]);

  // Keep scrolled to the latest message
  useEffect(() => {
    if (open) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, open]);

  const startConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      const trackingNumber =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('number') || undefined
          : undefined;
      const res = await fetch('/api/chat/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, tracking_number: trackingNumber }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start chat');
      const stored = { id: data.conversation.id, token: data.token };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
      setConversation(data.conversation);
      setMessages(data.messages);
      setLastReadAt(new Date().toISOString());
      setSession(stored);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start chat');
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || !headers) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/chat/session', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send');
      setDraft('');
      setMessages((prev) => mergeMessages(prev, [data.message]));
      setConversation((c) => (c ? { ...c, status: 'open' } : c));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  const startNew = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setConversation(null);
    setMessages([]);
    setLastReadAt(null);
    setForm((f) => ({ ...f, message: '' }));
  };

  const adminSeenAt = conversation?.admin_last_read_at ? new Date(conversation.admin_last_read_at) : null;
  const lastCustomerMsg = [...messages].reverse().find((m) => m.sender === 'customer');

  return (
    <>
      {/* Floating launcher */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            onClick={() => setOpen(true)}
            aria-label="Open live chat"
            className="fixed bottom-5 right-5 z-[1100] flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            <MessageCircle className="h-6 w-6" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white ring-2 ring-background">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-label="Live chat"
            className="fixed inset-x-0 bottom-0 z-[1100] flex h-[85vh] flex-col overflow-hidden rounded-t-2xl border border-border bg-background shadow-card-lg sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[560px] sm:max-h-[calc(100vh-2.5rem)] sm:w-[380px] sm:rounded-2xl"
          >
            {/* Header */}
            <div className="flex items-center gap-3 bg-navy px-4 py-3 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary">
                <Headset className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">SwiftTrack Support</p>
                <p className="flex items-center gap-1.5 text-xs text-white/70">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  {conversation?.status === 'resolved' ? 'Conversation resolved' : 'We typically reply in minutes'}
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!session ? (
              /* Start conversation form */
              <form onSubmit={startConversation} className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
                <div className="rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground">
                  👋 Hi there! Tell us who you are and how we can help — a member of our team will reply right here.
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground" htmlFor="chat-name">Name *</label>
                  <Input
                    id="chat-name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your full name"
                    maxLength={100}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground" htmlFor="chat-email">Email</label>
                  <Input
                    id="chat-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    maxLength={200}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground" htmlFor="chat-phone">Phone</label>
                  <Input
                    id="chat-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+1 555 000 0000"
                    maxLength={40}
                  />
                  <p className="text-[11px] text-muted-foreground">Provide an email or phone so we can follow up.</p>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground" htmlFor="chat-message">Message *</label>
                  <Textarea
                    id="chat-message"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="How can we help you today?"
                    rows={3}
                    maxLength={2000}
                    required
                  />
                </div>
                {error && <p className="text-xs text-destructive">{error}</p>}
                <Button type="submit" disabled={sending} className="mt-auto w-full">
                  {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                  Start chat
                </Button>
              </form>
            ) : (
              <>
                {/* Messages */}
                <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-muted/30 p-4">
                  {loading && messages.length === 0 && (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    </div>
                  )}
                  {messages.map((m) => {
                    const mine = m.sender === 'customer';
                    const isUnread =
                      !mine && lastReadAt != null && new Date(m.created_at) > new Date(lastReadAt);
                    return (
                      <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
                        {!mine && (
                          <span className="mb-1 text-[11px] font-medium text-muted-foreground">
                            {m.sender_name || 'Support'}
                          </span>
                        )}
                        <div
                          className={cn(
                            'max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm',
                            mine
                              ? 'rounded-br-md bg-primary text-primary-foreground'
                              : 'rounded-bl-md border border-border bg-background text-foreground',
                            isUnread && 'ring-2 ring-primary/40'
                          )}
                        >
                          {m.body}
                        </div>
                        <span className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                          {formatTime(m.created_at)}
                          {mine &&
                            m.id === lastCustomerMsg?.id &&
                            adminSeenAt &&
                            adminSeenAt >= new Date(m.created_at) && (
                              <>
                                <CheckCheck className="h-3 w-3 text-primary" /> Seen
                              </>
                            )}
                        </span>
                      </div>
                    );
                  })}
                  {conversation?.status === 'resolved' && (
                    <div className="rounded-xl border border-border bg-background p-3 text-center text-xs text-muted-foreground">
                      This conversation was marked as resolved. Send a message to reopen it, or{' '}
                      <button onClick={startNew} className="font-medium text-primary hover:underline">
                        start a new chat
                      </button>
                      .
                    </div>
                  )}
                </div>

                {/* Composer */}
                <form onSubmit={sendMessage} className="border-t border-border bg-background p-3">
                  {error && <p className="mb-2 text-xs text-destructive">{error}</p>}
                  <div className="flex items-end gap-2">
                    <Textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          sendMessage();
                        }
                      }}
                      placeholder="Type your message..."
                      rows={1}
                      maxLength={2000}
                      className="max-h-28 min-h-[40px] resize-none"
                    />
                    <Button type="submit" size="icon" disabled={sending || !draft.trim()} aria-label="Send message">
                      {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
