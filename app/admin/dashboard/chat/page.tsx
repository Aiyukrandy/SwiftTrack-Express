'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquare,
  Package,
  Phone,
  RotateCcw,
  Search,
  Send,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/admin/ui';
import { createClient } from '@/lib/supabase-browser';
import { cn } from '@/lib/utils';
import { formatDateTime } from '@/utils/shipment';
import type { AdminChatConversation, ChatMessage } from '@/types';

type Filter = 'open' | 'resolved' | 'all';

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export default function LiveChatPage() {
  const [filter, setFilter] = useState<Filter>('open');
  const [query, setQuery] = useState('');
  const [conversations, setConversations] = useState<AdminChatConversation[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [active, setActive] = useState<AdminChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  const loadList = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/chat?status=${filter}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load conversations');
      setConversations(data.data);
      setListError(null);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Failed to load conversations');
    } finally {
      setListLoading(false);
    }
  }, [filter]);

  const loadThread = useCallback(async (id: string, showSpinner = false) => {
    if (showSpinner) setThreadLoading(true);
    try {
      const res = await fetch(`/api/admin/chat/${id}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load conversation');
      if (activeIdRef.current !== id) return;
      setActive(data.conversation);
      setMessages(data.messages);
      // Opening a conversation marks it read
      setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, unread_count: 0 } : c)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load conversation');
    } finally {
      setThreadLoading(false);
    }
  }, []);

  useEffect(() => {
    setListLoading(true);
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (!activeId) {
      setActive(null);
      setMessages([]);
      return;
    }
    loadThread(activeId, true);
  }, [activeId, loadThread]);

  // Realtime: new messages / conversation changes (RLS allows authenticated admins)
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel('admin-live-chat')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        const msg = payload.new as ChatMessage;
        if (msg.conversation_id === activeIdRef.current) {
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
          if (msg.sender === 'customer') loadThread(msg.conversation_id);
        }
        loadList();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_conversations' }, () => {
        loadList();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadList, loadThread]);

  // Polling fallback in case Realtime is unavailable
  useEffect(() => {
    const t = setInterval(() => {
      loadList();
      if (activeIdRef.current) loadThread(activeIdRef.current);
    }, 10000);
    return () => clearInterval(t);
  }, [loadList, loadThread]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, activeId]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) =>
      [c.customer_name, c.customer_email, c.customer_phone, c.tracking_number, c.last_message_preview]
        .filter(Boolean)
        .some((v) => (v as string).toLowerCase().includes(q))
    );
  }, [conversations, query]);

  const sendReply = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = reply.trim();
    if (!text || !activeId) return;
    setSending(true);
    try {
      const res = await fetch(`/api/admin/chat/${activeId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send reply');
      setReply('');
      setMessages((prev) => (prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]));
      loadList();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send reply');
    } finally {
      setSending(false);
    }
  };

  const setStatus = async (status: 'open' | 'resolved') => {
    if (!activeId) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/chat/${activeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update conversation');
      setActive((a) => (a ? { ...a, ...data.conversation, unread_count: 0 } : a));
      toast.success(status === 'resolved' ? 'Conversation resolved' : 'Conversation reopened');
      loadList();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update conversation');
    } finally {
      setUpdating(false);
    }
  };

  const filters: { key: Filter; label: string }[] = [
    { key: 'open', label: 'Open' },
    { key: 'resolved', label: 'Resolved' },
    { key: 'all', label: 'All' },
  ];

  return (
    <div>
      <PageHeader title="Live Chat" description="Reply to customer conversations in real time." />

      <Card className="grid h-[calc(100vh-14rem)] min-h-[520px] overflow-hidden lg:grid-cols-[340px_1fr]">
        {/* Conversation list */}
        <div className={cn('flex min-h-0 flex-col border-border lg:border-r', activeId && 'hidden lg:flex')}>
          <div className="space-y-3 border-b border-border p-3">
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              {filters.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={cn(
                    'flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                    filter === f.key ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email, tracking #"
                className="h-9 pl-9"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {listLoading ? (
              <LoadingState label="Loading conversations..." />
            ) : listError ? (
              <ErrorState description={listError} onRetry={loadList} />
            ) : visible.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No conversations"
                description={filter === 'open' ? 'New customer chats will appear here.' : 'Nothing to show for this filter.'}
              />
            ) : (
              visible.map((c) => {
                const unread = c.unread_count > 0;
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveId(c.id)}
                    className={cn(
                      'flex w-full gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-muted/50',
                      activeId === c.id && 'bg-primary/5',
                      unread && 'bg-primary/[0.07]'
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-9 w-9 flex-none items-center justify-center rounded-full text-sm font-bold',
                        unread ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {c.customer_name[0]?.toUpperCase() || '?'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className={cn('truncate text-sm', unread ? 'font-bold text-foreground' : 'font-medium text-foreground')}>
                          {c.customer_name}
                        </p>
                        <span className="ml-auto flex-none text-[10px] text-muted-foreground">{timeAgo(c.last_message_at)}</span>
                      </div>
                      <p className={cn('mt-0.5 truncate text-xs', unread ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                        {c.last_message_sender === 'admin' && 'You: '}
                        {c.last_message_preview}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        {c.status === 'resolved' && (
                          <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">Resolved</span>
                        )}
                        {c.tracking_number && (
                          <span className="truncate font-mono text-[10px] text-muted-foreground">{c.tracking_number}</span>
                        )}
                        {unread && (
                          <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
                            {c.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Thread */}
        <div className={cn('flex min-h-0 flex-col', !activeId && 'hidden lg:flex')}>
          {!activeId ? (
            <div className="flex flex-1 items-center justify-center">
              <EmptyState icon={MessageSquare} title="Select a conversation" description="Choose a chat from the list to view and reply." />
            </div>
          ) : threadLoading && !active ? (
            <LoadingState label="Loading conversation..." />
          ) : active ? (
            <>
              <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
                <button
                  onClick={() => setActiveId(null)}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted lg:hidden"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{active.customer_name}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    {active.customer_email && (
                      <a href={`mailto:${active.customer_email}`} className="flex items-center gap-1 hover:text-primary">
                        <Mail className="h-3 w-3" /> {active.customer_email}
                      </a>
                    )}
                    {active.customer_phone && (
                      <a href={`tel:${active.customer_phone}`} className="flex items-center gap-1 hover:text-primary">
                        <Phone className="h-3 w-3" /> {active.customer_phone}
                      </a>
                    )}
                    {active.tracking_number && (
                      <Link
                        href={`/admin/dashboard/shipments?q=${encodeURIComponent(active.tracking_number)}`}
                        className="flex items-center gap-1 font-mono hover:text-primary"
                      >
                        <Package className="h-3 w-3" /> {active.tracking_number}
                      </Link>
                    )}
                  </div>
                </div>
                {active.status === 'open' ? (
                  <Button size="sm" variant="outline" disabled={updating} onClick={() => setStatus('resolved')}>
                    {updating ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-1.5 h-4 w-4" />}
                    Resolve
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" disabled={updating} onClick={() => setStatus('open')}>
                    {updating ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <RotateCcw className="mr-1.5 h-4 w-4" />}
                    Reopen
                  </Button>
                )}
              </div>

              <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-muted/30 p-4">
                {messages.map((m) => {
                  const mine = m.sender === 'admin';
                  return (
                    <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
                      <div
                        className={cn(
                          'max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm',
                          mine
                            ? 'rounded-br-md bg-primary text-primary-foreground'
                            : 'rounded-bl-md border border-border bg-background text-foreground'
                        )}
                      >
                        {m.body}
                      </div>
                      <span className="mt-1 text-[10px] text-muted-foreground">
                        {mine ? 'You' : m.sender_name} · {formatDateTime(m.created_at)}
                      </span>
                    </div>
                  );
                })}
                {active.status === 'resolved' && (
                  <p className="text-center text-xs text-muted-foreground">
                    Resolved {active.resolved_at ? formatDateTime(active.resolved_at) : ''}. The customer can still message to reopen it.
                  </p>
                )}
              </div>

              <form onSubmit={sendReply} className="border-t border-border p-3">
                <div className="flex items-end gap-2">
                  <Textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendReply();
                      }
                    }}
                    placeholder="Type a reply... (Enter to send, Shift+Enter for new line)"
                    rows={2}
                    maxLength={2000}
                    className="max-h-32 resize-none"
                  />
                  <Button type="submit" disabled={sending || !reply.trim()}>
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    <span className="ml-1.5 hidden sm:inline">Send</span>
                  </Button>
                </div>
              </form>
            </>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
