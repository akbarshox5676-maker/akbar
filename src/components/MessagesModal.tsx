import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, Send, Users, X } from 'lucide-react';
import { SOCIAL_FRIENDS } from '../data/chessContent';
import { fetchFirestoreMessages, sendFirestoreMessage } from '../firebase';
import type { DirectMessageItem, Language, PlayerProfile } from '../types/chess';

interface MessagesModalProps {
  isOpen: boolean;
  language: Language;
  currentUser: PlayerProfile;
  clientId: string;
  isOffline: boolean;
  onClose: () => void;
}

export function MessagesModal({
  isOpen,
  language,
  currentUser,
  clientId,
  isOffline,
  onClose,
}: MessagesModalProps) {
  const isUz = language === 'uz';
  const selfUid = currentUser.uid || clientId;
  const selfName = currentUser.nickname || currentUser.name;

  const threads = useMemo(
    () => [
      {
        id: 'club',
        name: isUz ? 'Umumiy Klub Chati' : 'Club Chess Lounge',
        subtitle: isUz ? 'Barcha shaxmatchilar' : 'All online players',
      },
      ...SOCIAL_FRIENDS.map((f) => ({
        id: f.id,
        name: f.title ? `${f.title} ${f.name}` : f.name,
        subtitle: `${f.rating} · ${f.countryName}`,
      })),
    ],
    [isUz]
  );

  const [activeThreadId, setActiveThreadId] = useState<string>('club');
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadMessages = async () => {
    if (isOffline) return;
    try {
      const [apiRes, fbMsgs] = await Promise.all([
        fetch(`/api/messages?userId=${encodeURIComponent(selfUid)}`)
          .then((r) => (r.ok ? r.json() : { messages: [] }))
          .catch(() => ({ messages: [] })),
        fetchFirestoreMessages().catch(() => []),
      ]);
      const map = new Map<string, DirectMessageItem>();
      for (const m of (apiRes.messages as DirectMessageItem[]) ?? []) {
        map.set(m.id, m);
      }
      for (const m of fbMsgs) {
        map.set(m.id, m);
      }
      setMessages(
        Array.from(map.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      );
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    loadMessages();
    const timer = window.setInterval(loadMessages, 6000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, selfUid, isOffline]);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0];

  const threadMessages = useMemo(() => {
    if (activeThreadId === 'club') {
      return messages.filter((m) => m.recipientId === 'club');
    }
    return messages.filter(
      (m) =>
        (m.senderId === selfUid && m.recipientId === activeThreadId) ||
        (m.senderId === activeThreadId && m.recipientId === selfUid)
    );
  }, [activeThreadId, messages, selfUid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length, activeThreadId]);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setDraft('');

    const optimisticId = `local_${Date.now()}`;
    const optimistic: DirectMessageItem = {
      id: optimisticId,
      senderId: selfUid,
      senderName: selfName,
      senderAvatar: currentUser.avatarUrl,
      recipientId: activeThreadId,
      recipientName: activeThread.name,
      text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const [fbSaved, apiRes] = await Promise.all([
        sendFirestoreMessage({
          senderName: selfName,
          senderAvatar: currentUser.avatarUrl,
          recipientId: activeThreadId,
          recipientName: activeThread.name,
          text,
        }).catch(() => null),
        fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderId: selfUid,
            senderName: selfName,
            senderAvatar: currentUser.avatarUrl,
            recipientId: activeThreadId,
            recipientName: activeThread.name,
            text,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      const persisted = fbSaved || (apiRes?.message as DirectMessageItem | undefined);
      if (persisted) {
        setMessages((prev) =>
          prev.map((m) => (m.id === optimisticId ? persisted : m))
        );
      }

      // Direct club friend quick reply if chatting with a club bot friend
      if (activeThreadId !== 'club') {
        const friend = SOCIAL_FRIENDS.find((f) => f.id === activeThreadId);
        if (friend) {
          window.setTimeout(() => {
            const reply: DirectMessageItem = {
              id: `reply_${Date.now()}`,
              senderId: friend.id,
              senderName: friend.title ? `${friend.title} ${friend.name}` : friend.name,
              recipientId: selfUid,
              recipientName: selfName,
              text: isUz
                ? `Salom ${selfName}! Qabul qilindi — Do‘stlar bo‘limidan ${friend.preferredTime.replace('_', ' ')} o‘yinini boshlashimiz mumkin.`
                : `Hi ${selfName}! Ready whenever you want to challenge me from the Friends tab.`,
              createdAt: new Date().toISOString(),
            };
            setMessages((prev) => [...prev, reply]);
          }, 700);
        }
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl ios-glass rounded-3xl overflow-hidden text-[#161816] dark:text-[#f2f4f0] h-[80vh] max-h-[640px] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="px-5 py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#81b64c]/20 text-[#548329] dark:text-[#81b64c] flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">
                {isUz ? 'Xabarlar (Messages)' : 'Messages'}
              </h2>
              <p className="text-xs text-[#5e625d] dark:text-[#9ea49e]">
                {isUz
                  ? 'Klub a’zolari va shaxmatchilar bilan yozishma'
                  : 'Direct & club chat with chess players'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#5e625d] dark:text-[#949a93] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close messages"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-[210px_1fr]">
          {/* Threads list */}
          <div className="border-b sm:border-b-0 sm:border-r border-black/[0.07] dark:border-white/[0.08] p-2.5 space-y-1 overflow-x-auto sm:overflow-y-auto flex sm:flex-col gap-1.5 chess-scroll">
            {threads.map((t) => {
              const active = t.id === activeThreadId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveThreadId(t.id)}
                  className={`px-3 py-2 rounded-xl text-left transition-colors cursor-pointer shrink-0 sm:w-full ${
                    active
                      ? 'bg-[#81b64c]/22 text-[#2d4913] dark:text-[#b2e27d]'
                      : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold truncate">
                    {t.id === 'club' && <Users className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{t.name}</span>
                  </div>
                  <div className="text-[10px] text-[#5e625d] dark:text-[#9ea49e] truncate">
                    {t.subtitle}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Chat Thread */}
          <div className="flex flex-col min-h-0">
            <div className="px-4 py-2.5 border-b border-black/[0.06] dark:border-white/[0.06] text-xs font-bold">
              {activeThread.name}
            </div>

            <div className="flex-1 overflow-y-auto chess-scroll p-4 space-y-2.5">
              {threadMessages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[#5e625d] dark:text-[#9ea49e] text-center">
                  {isUz
                    ? 'Hali xabarlar yo‘q. Birinchi bo‘lib yozing!'
                    : 'No messages yet. Say hello to start chatting!'}
                </div>
              ) : (
                threadMessages.map((msg) => {
                  const isMine = msg.senderId === selfUid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="text-[10px] text-[#5e625d] dark:text-[#9ea49e] mb-0.5 px-1">
                        {msg.senderName} ·{' '}
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                      <div
                        className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                          isMine
                            ? 'bg-[#81b64c] text-[#141a0d] font-medium'
                            : 'ios-glass-subtle'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="p-3 border-t border-black/[0.07] dark:border-white/[0.08] flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={400}
                placeholder={isUz ? 'Xabar yozing...' : 'Write a message...'}
                className="flex-1 px-3.5 py-2.5 rounded-xl ios-glass-subtle text-xs outline-none focus:border-[#81b64c]"
              />
              <button
                type="submit"
                disabled={!draft.trim() || sending}
                className="px-4 py-2.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] disabled:opacity-45 text-[#141a0d] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isUz ? 'Yuborish' : 'Send'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
