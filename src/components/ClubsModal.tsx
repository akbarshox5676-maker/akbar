import { useEffect, useState } from 'react';
import { MessageSquare, Plus, Send, Shield, Users, X } from 'lucide-react';
import type { ClubItem, Language, PlayerProfile } from '../types/chess';
import { CountryFlag } from './CountryFlag';

interface ClubsModalProps {
  isOpen: boolean;
  player: PlayerProfile;
  clientId: string;
  language: Language;
  isOffline: boolean;
  onClose: () => void;
}

export function ClubsModal({
  isOpen,
  player,
  clientId,
  language,
  isOffline,
  onClose,
}: ClubsModalProps) {
  const isUz = language === 'uz';
  const userKey = player.uid || clientId;
  const [clubs, setClubs] = useState<ClubItem[]>([]);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [chatText, setChatText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || isOffline) return;
    let active = true;
    setLoading(true);
    fetch(`/api/clubs?userId=${encodeURIComponent(userKey)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { clubs?: ClubItem[] } | null) => {
        if (!active || !data?.clubs) return;
        setClubs(data.clubs);
        if (!selectedClubId && data.clubs[0]) {
          setSelectedClubId(data.clubs[0].id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, isOffline, selectedClubId, userKey]);

  if (!isOpen) return null;

  const selectedClub = clubs.find((c) => c.id === selectedClubId) ?? clubs[0] ?? null;

  const handleJoinToggle = async (clubId: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(clubId)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userKey }),
      });
      const data = (await res.json()) as { clubs?: ClubItem[]; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not update membership.');
        return;
      }
      if (data.clubs) setClubs(data.clubs);
    } catch {
      setError(isUz ? 'Tarmoq xatosi' : 'Network error');
    }
  };

  const handleCreateClub = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newName.trim().length < 3) {
      setError(isUz ? 'Klub nomi kamida 3 ta harf bo‘lsin' : 'Enter at least 3 characters.');
      return;
    }
    try {
      const res = await fetch('/api/clubs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userKey,
          name: newName.trim(),
          description: newDesc.trim(),
          authorName: player.nickname || player.name,
          country: player.country,
          rating: player.rating,
        }),
      });
      const data = (await res.json()) as {
        clubs?: ClubItem[];
        clubId?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Failed to create club.');
        return;
      }
      if (data.clubs) setClubs(data.clubs);
      if (data.clubId) setSelectedClubId(data.clubId);
      setNewName('');
      setNewDesc('');
      setShowCreate(false);
    } catch {
      setError(isUz ? 'Tarmoq xatosi' : 'Network error');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClub || !chatText.trim()) return;
    const text = chatText.trim();
    setChatText('');
    try {
      const res = await fetch(`/api/clubs/${encodeURIComponent(selectedClub.id)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userKey,
          authorName: player.nickname || player.name,
          text,
        }),
      });
      const data = (await res.json()) as { clubs?: ClubItem[] };
      if (data.clubs) setClubs(data.clubs);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Chess Clubs"
    >
      <div className="w-full max-w-[820px] max-h-[90vh] overflow-y-auto chess-scroll rounded-3xl ios-glass p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#38bdf8]/20 text-[#0284c7] dark:text-[#7dd3fc] flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">
                {isUz ? 'Shaxmat Klublari' : 'Chess Clubs'}
              </h2>
              <p className="text-xs text-[#5e625d] dark:text-[#9cb1c7]">
                {isUz
                  ? 'Jamoaga qo‘shiling yoki o‘z klubingizni oching'
                  : 'Join a team or launch your own chess club'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isOffline && (
              <button
                type="button"
                onClick={() => setShowCreate((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isUz ? 'Klub ochish' : 'New Club'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl ios-glass-subtle hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              aria-label="Close Clubs"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="px-3.5 py-2 rounded-xl bg-[#dc2626]/15 text-xs font-medium text-[#b91c1c] dark:text-[#fca5a5]">
            {error}
          </div>
        )}

        {showCreate && (
          <form onSubmit={handleCreateClub} className="rounded-2xl ios-glass-subtle p-4 space-y-2.5">
            <div className="text-xs font-bold">
              {isUz ? 'Yangi klub yaratish' : 'Create a New Club'}
            </div>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={isUz ? 'Klub nomi (masalan: Toshkent Shaxmatchilari)' : 'Club name'}
              maxLength={48}
              className="w-full px-3 py-2 rounded-xl ios-glass-subtle text-xs outline-none focus:border-[#81b64c]"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder={isUz ? 'Qisqacha ma’lumot' : 'Short description'}
              maxLength={140}
              className="w-full px-3 py-2 rounded-xl ios-glass-subtle text-xs outline-none focus:border-[#81b64c]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-3 py-1.5 rounded-xl ios-glass-subtle text-xs font-semibold cursor-pointer"
              >
                {isUz ? 'Bekor qilish' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-[#81b64c] text-[#141a0d] text-xs font-bold cursor-pointer"
              >
                {isUz ? 'Yaratish' : 'Create'}
              </button>
            </div>
          </form>
        )}

        {isOffline ? (
          <div className="rounded-2xl ios-glass-subtle p-6 text-center text-xs text-[#5e625d] dark:text-[#9cb1c7]">
            {isUz
              ? 'Klublar va chat onlayn rejimda ishlaydi.'
              : 'Clubs and club chat are available when online.'}
          </div>
        ) : loading && clubs.length === 0 ? (
          <div className="rounded-2xl ios-glass-subtle p-6 text-center text-xs">
            {isUz ? 'Yuklanmoqda...' : 'Loading clubs...'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[270px_1fr] gap-4 items-start">
            {/* Club List */}
            <div className="space-y-2">
              {clubs.map((club) => {
                const active = selectedClub?.id === club.id;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => setSelectedClubId(club.id)}
                    className={`w-full text-left p-3.5 rounded-2xl transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#38bdf8]/16 border-[#38bdf8]/60'
                        : 'ios-glass-subtle hover:bg-white/60 dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm truncate">{club.name}</span>
                      <CountryFlag code={club.country} label={club.country} />
                    </div>
                    <div className="text-[11px] text-[#5e625d] dark:text-[#9cb1c7] font-mono-tabular mt-1 flex items-center gap-2">
                      <span>[{club.tag}]</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {club.membersCount}
                      </span>
                      <span>·</span>
                      <span>{club.avgRating}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Club Detail + Chat */}
            {selectedClub && (
              <div className="rounded-2xl ios-glass-subtle p-4 flex flex-col gap-3 min-h-[300px]">
                <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold">{selectedClub.name}</h3>
                    <p className="text-xs text-[#5e625d] dark:text-[#9cb1c7] mt-0.5">
                      {isUz ? selectedClub.descriptionUz : selectedClub.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleJoinToggle(selectedClub.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap ${
                      selectedClub.joined
                        ? 'bg-black/[0.08] dark:bg-white/[0.12] hover:bg-[#dc2626]/20'
                        : 'bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d]'
                    }`}
                  >
                    {selectedClub.joined
                      ? isUz
                        ? 'A’zosiz'
                        : 'Joined'
                      : isUz
                      ? 'Qo‘shilish'
                      : 'Join Club'}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5e625d] dark:text-[#9cb1c7]">
                  <MessageSquare className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>{isUz ? 'Klub chati' : 'Club Lounge'}</span>
                </div>

                <div className="flex-1 max-h-[210px] overflow-y-auto chess-scroll space-y-2 pr-1">
                  {selectedClub.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="text-xs rounded-xl bg-white/55 dark:bg-white/[0.06] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#5e625d] dark:text-[#9cb1c7]">
                        <span className="font-bold text-[#161816] dark:text-white">
                          {msg.authorName}
                        </span>
                        <span className="font-mono-tabular">{msg.timestamp}</span>
                      </div>
                      <p className="mt-0.5">{msg.text}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendMessage} className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder={isUz ? 'Klubga xabar yozing...' : 'Write to your club...'}
                    className="flex-1 px-3 py-2 rounded-xl ios-glass-subtle text-xs outline-none focus:border-[#38bdf8]"
                  />
                  <button
                    type="submit"
                    disabled={!chatText.trim()}
                    className="p-2 rounded-xl bg-[#38bdf8] hover:bg-[#0ea5e9] disabled:opacity-40 text-[#06121f] cursor-pointer"
                    aria-label="Send club message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
