import { useState } from 'react';
import { Bot, Globe, Loader2, Users, X } from 'lucide-react';
import {
  TIME_CONTROLS,
  type BotDifficulty,
  type GameMode,
  type Language,
  type PublicLobbyItem,
  type TimeControlId,
} from '../types/chess';

interface NewGameModalProps {
  isOpen: boolean;
  language?: Language;
  currentTimeControl: TimeControlId;
  currentMode: GameMode;
  currentDifficulty: BotDifficulty;
  wsConnected: boolean;
  isSearchingMatch: boolean;
  publicLobbies: PublicLobbyItem[];
  onClose: () => void;
  onStartLocalOrBot: (config: {
    timeControlId: TimeControlId;
    mode: 'bot' | 'local';
    difficulty: BotDifficulty;
    playerColor: 'w' | 'b';
  }) => void;
  onCreateOnlineRoom: (config: {
    timeControlId: TimeControlId;
    preferredColor: 'w' | 'b' | 'random';
    isPublic: boolean;
  }) => void;
  onJoinOnlineRoom: (code: string) => void;
  onFindOnlineMatch: (timeControlId: TimeControlId) => void;
  onCancelMatchmaking: () => void;
  onQuickConnect?: (tc: TimeControlId) => void;
  onlineError?: string | null;
}

export function NewGameModal({
  isOpen,
  language = 'uz',
  currentTimeControl,
  currentMode,
  currentDifficulty,
  wsConnected,
  isSearchingMatch,
  publicLobbies,
  onClose,
  onStartLocalOrBot,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onFindOnlineMatch,
  onCancelMatchmaking,
  onQuickConnect,
  onlineError = null,
}: NewGameModalProps) {
  const isUz = language === 'uz';
  const [timeControlId, setTimeControlId] = useState<TimeControlId>(currentTimeControl);
  const [mode, setMode] = useState<GameMode>(currentMode);
  const [difficulty, setDifficulty] = useState<BotDifficulty>(currentDifficulty);
  const [sideChoice, setSideChoice] = useState<'w' | 'b' | 'random'>('w');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [isPublicRoom, setIsPublicRoom] = useState(true);

  if (!isOpen) return null;

  const handleStartOffline = () => {
    const resolvedColor: 'w' | 'b' =
      sideChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : sideChoice;
    onStartLocalOrBot({
      timeControlId,
      mode: mode === 'local' ? 'local' : 'bot',
      difficulty,
      playerColor: resolvedColor,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg ios-glass rounded-t-3xl sm:rounded-3xl overflow-hidden text-[#161816] dark:text-[#f2f4f0] max-h-[90vh] flex flex-col pb-safe"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-game-title"
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-2.5 flex justify-center shrink-0" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25" />
        </div>

        <div className="px-5 py-3.5 sm:py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between shrink-0">
          <h2 id="new-game-title" className="text-lg font-semibold">
            {isUz ? "Shaxmat o'ynash" : 'Play Chess'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#5e625d] dark:text-[#949a93] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto chess-scroll">
          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl ios-glass-subtle">
            <button
              type="button"
              onClick={() => setMode('online')}
              className={`min-h-[44px] py-2 px-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                mode === 'online'
                  ? 'bg-white dark:bg-white/15 text-[#161816] dark:text-white shadow-xs'
                  : 'text-[#5e625d] dark:text-[#9ea49e]'
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-[#548329] dark:text-[#81b64c] shrink-0" />
              <span>{isUz ? 'Onlayn' : 'Online'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('bot')}
              className={`min-h-[44px] py-2 px-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                mode === 'bot'
                  ? 'bg-white dark:bg-white/15 text-[#161816] dark:text-white shadow-xs'
                  : 'text-[#5e625d] dark:text-[#9ea49e]'
              }`}
            >
              <Bot className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
              <span>{isUz ? 'Bot bilan' : 'Vs Bot'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('local')}
              className={`min-h-[44px] py-2 px-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                mode === 'local'
                  ? 'bg-white dark:bg-white/15 text-[#161816] dark:text-white shadow-xs'
                  : 'text-[#5e625d] dark:text-[#9ea49e]'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>{isUz ? '2 kishi' : 'Pass & Play'}</span>
            </button>
          </div>

          {/* Time Control */}
          <div>
            <label className="block text-xs font-medium text-[#5e625d] dark:text-[#9ea49e] mb-2">
              Time Control
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TIME_CONTROLS.map((tc) => (
                <button
                  key={tc.id}
                  type="button"
                  onClick={() => setTimeControlId(tc.id)}
                  className={`px-3.5 py-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                    timeControlId === tc.id
                      ? 'bg-[#81b64c]/20 border-[#81b64c] text-[#161816] dark:text-[#f2f4f0]'
                      : 'ios-glass-subtle hover:bg-white/60 dark:hover:bg-white/[0.1]'
                  }`}
                >
                  <div className="text-sm font-semibold">{tc.label}</div>
                  <div className="text-xs font-mono-tabular text-[#5e625d] dark:text-[#949a93] mt-0.5">
                    {tc.category} · {tc.shortLabel}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Online Multiplayer Options */}
          {mode === 'online' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs px-1">
                <span className="text-[#5e625d] dark:text-[#9ea49e]">Server Connection</span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      wsConnected ? 'bg-[#81b64c]' : 'bg-[#f59e0b]'
                    }`}
                  />
                  <span>{wsConnected ? 'Live WebSocket Ready' : 'Connecting...'}</span>
                </span>
              </div>

              {onlineError && (
                <div className="px-3 py-2 rounded-xl bg-[#dc2626]/15 border border-[#dc2626]/40 text-xs font-medium text-[#b91c1c] dark:text-[#fca5a5]">
                  {onlineError}
                </div>
              )}

              {/* Quick Matchmaking */}
              {isSearchingMatch ? (
                <div className="p-3.5 rounded-2xl ios-glass-subtle flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs font-semibold">
                    <Loader2 className="w-4 h-4 animate-spin text-[#81b64c]" />
                    <span>Searching for an online opponent...</span>
                  </div>
                  <button
                    type="button"
                    onClick={onCancelMatchmaking}
                    className="px-3 py-1.5 rounded-xl ios-glass-subtle text-xs font-semibold hover:bg-white/70 dark:hover:bg-white/15 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!wsConnected}
                  onClick={() =>
                    onQuickConnect ? onQuickConnect(timeControlId) : onFindOnlineMatch(timeControlId)
                  }
                  className="w-full py-2.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isUz ? "O'ynash" : 'Play Online'} ({TIME_CONTROLS.find((t) => t.id === timeControlId)?.label})
                </button>
              )}

              {/* Create Room or Join Room */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                <div className="p-3 rounded-2xl ios-glass-subtle space-y-2.5">
                  <div className="text-xs font-semibold">Create Invite Room</div>
                  <label className="flex items-center gap-2 text-xs text-[#5e625d] dark:text-[#9ea49e] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPublicRoom}
                      onChange={(e) => setIsPublicRoom(e.target.checked)}
                      className="accent-[#81b64c]"
                    />
                    <span>List in open lobby</span>
                  </label>
                  <button
                    type="button"
                    disabled={!wsConnected}
                    onClick={() =>
                      onCreateOnlineRoom({
                        timeControlId,
                        preferredColor: sideChoice,
                        isPublic: isPublicRoom,
                      })
                    }
                    className="w-full py-2 rounded-xl bg-white/75 dark:bg-white/12 hover:bg-white dark:hover:bg-white/20 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
                  >
                    Create Room Code
                  </button>
                </div>

                <div className="p-3 rounded-2xl ios-glass-subtle space-y-2.5">
                  <div className="text-xs font-semibold">
                    {isUz ? 'Xona kodi yoki havola bilan kirish' : 'Join by Room Code or Link'}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const raw = roomCodeInput.trim();
                      if (!raw) return;
                      const match = raw.match(/[?&]room=([a-zA-Z0-9_-]+)/i);
                      const cleaned = (match?.[1] ?? raw).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
                      if (cleaned) onJoinOnlineRoom(cleaned);
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value)}
                      placeholder={isUz ? 'K7M4P2 yoki link' : 'K7M4P2 or URL'}
                      maxLength={240}
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white/70 dark:bg-black/25 border border-black/10 dark:border-white/12 text-xs font-mono-tabular uppercase outline-none focus:border-[#81b64c]"
                    />
                    <button
                      type="submit"
                      disabled={!wsConnected || !roomCodeInput.trim()}
                      className="px-3 py-1.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      {isUz ? 'Kirish' : 'Join'}
                    </button>
                  </form>
                </div>
              </div>

              {/* Open Public Rooms */}
              {publicLobbies.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                  <div className="text-xs font-semibold text-[#5e625d] dark:text-[#9ea49e]">
                    Open Rooms Waiting for Opponent
                  </div>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto chess-scroll">
                    {publicLobbies.map((room) => (
                      <div
                        key={room.code}
                        className="flex items-center justify-between px-3 py-2 rounded-xl ios-glass-subtle text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold">{room.hostName}</span>
                          <span className="text-[#5e625d] dark:text-[#949a93] font-mono-tabular ml-1.5">
                            · {room.hostRating} ·{' '}
                            {TIME_CONTROLS.find((t) => t.id === room.timeControlId)?.shortLabel}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onJoinOnlineRoom(room.code)}
                          className="px-3 py-1 rounded-lg bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] font-bold cursor-pointer"
                        >
                          Join {room.code}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bot Settings */}
          {mode === 'bot' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5e625d] dark:text-[#9ea49e] mb-2">
                  Engine Strength
                </label>
                <div className="flex flex-col gap-1.5">
                  {(
                    [
                      { id: 'casual', label: 'Casual · 850' },
                      { id: 'club', label: 'Club · 1450' },
                      { id: 'master', label: 'Master · 2140' },
                    ] as const
                  ).map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setDifficulty(lvl.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-medium text-left border transition-colors cursor-pointer ${
                        difficulty === lvl.id
                          ? 'bg-[#81b64c]/20 border-[#81b64c]'
                          : 'ios-glass-subtle'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5e625d] dark:text-[#9ea49e] mb-2">
                  Play As
                </label>
                <div className="flex flex-col gap-1.5">
                  {(
                    [
                      { id: 'w', label: 'White' },
                      { id: 'b', label: 'Black' },
                      { id: 'random', label: 'Random Side' },
                    ] as const
                  ).map((side) => (
                    <button
                      key={side.id}
                      type="button"
                      onClick={() => setSideChoice(side.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-medium text-left border transition-colors cursor-pointer ${
                        sideChoice === side.id
                          ? 'bg-[#81b64c]/20 border-[#81b64c]'
                          : 'ios-glass-subtle'
                      }`}
                    >
                      {side.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-black/[0.07] dark:border-white/[0.08] bg-white/35 dark:bg-black/25 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#4a4e49] dark:text-[#b8beb7] hover:text-[#161816] dark:hover:text-white rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
          {mode !== 'online' && (
            <button
              type="button"
              onClick={handleStartOffline}
              className="px-5 py-2.5 text-xs font-bold bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] rounded-xl transition-colors cursor-pointer"
            >
              Start Match
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
