import { useEffect, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import {
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Flag,
  Handshake,
  Lightbulb,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RotateCw,
  Send,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ChatMessage, GameMode, GameStatus, MoveRecord, TimeControl } from '../types/chess';

interface MatchSidebarProps {
  moves: MoveRecord[];
  viewPly: number;
  openingName: string;
  timeControl: TimeControl;
  gameMode: GameMode;
  gameStatus: GameStatus;
  isMuted: boolean;
  canTakeback: boolean;
  chatMessages: ChatMessage[];
  drawOfferBy?: Color | null;
  yourOnlineColor?: Color | 'spectator';
  onSelectPly: (ply: number) => void;
  onFlipBoard: () => void;
  onHint: () => void;
  onTakeback: () => void;
  onResign: () => void;
  onOfferDraw: () => void;
  onRespondDraw?: (accept: boolean) => void;
  onNewGame: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onSendChat: (text: string) => void;
}

export function MatchSidebar({
  moves,
  viewPly,
  openingName,
  timeControl,
  gameMode,
  gameStatus,
  isMuted,
  canTakeback,
  chatMessages,
  drawOfferBy,
  yourOnlineColor,
  onSelectPly,
  onFlipBoard,
  onHint,
  onTakeback,
  onResign,
  onOfferDraw,
  onRespondDraw,
  onNewGame,
  onTogglePause,
  onToggleMute,
  onSendChat,
}: MatchSidebarProps) {
  const [chatInput, setChatInput] = useState('');
  const [mobileTab, setMobileTab] = useState<'moves' | 'chat'>('moves');
  const movesEndRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (viewPly === moves.length) {
      movesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [moves.length, viewPly]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [chatMessages.length]);

  const moveRows: Array<{ moveNumber: number; white?: MoveRecord; black?: MoveRecord }> = [];
  for (let i = 0; i < moves.length; i += 2) {
    moveRows.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatInput('');
  };

  const isLive = viewPly === moves.length;
  const showIncomingDraw =
    gameMode === 'online' &&
    gameStatus === 'PLAYING' &&
    drawOfferBy &&
    yourOnlineColor &&
    yourOnlineColor !== 'spectator' &&
    drawOfferBy !== yourOnlineColor;

  return (
    <aside
      className="flex flex-col ios-glass rounded-2xl overflow-hidden h-full lg:max-h-[calc(100vh-36px)]"
      aria-label="Match notation, controls, and chat"
    >
      {/* Match Header */}
      <div className="px-4 py-3 border-b border-black/[0.07] dark:border-white/[0.08] bg-white/30 dark:bg-white/[0.04] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-[#5e625d] dark:text-[#9ea49e]">
            <span className="font-medium text-[#161816] dark:text-[#e6eae5]">{timeControl.label}</span>
            <span aria-hidden="true">·</span>
            <span>
              {gameMode === 'online'
                ? 'Online Match'
                : gameMode === 'bot'
                ? 'vs Engine'
                : 'Pass & Play'}
            </span>
          </div>
          <p className="text-sm font-semibold text-[#161816] dark:text-[#f2f4f0] truncate mt-0.5">
            {openingName}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {gameMode !== 'online' && gameStatus !== 'GAME_OVER' && (
            <button
              type="button"
              onClick={onTogglePause}
              className="p-2 rounded-xl text-[#4a4e49] dark:text-[#b8beb7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
              title={gameStatus === 'PAUSED' ? 'Resume clocks' : 'Pause clocks'}
              aria-label={gameStatus === 'PAUSED' ? 'Resume clocks' : 'Pause clocks'}
            >
              {gameStatus === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-xl text-[#4a4e49] dark:text-[#b8beb7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            title={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Primary Match Controls: New Game & Resign */}
      <div className="px-3.5 py-2.5 border-b border-black/[0.06] dark:border-white/[0.07] grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onNewGame}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>New Game</span>
        </button>
        <button
          type="button"
          onClick={onResign}
          disabled={gameStatus !== 'PLAYING'}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl ios-glass-subtle hover:bg-[#fee2e2]/80 dark:hover:bg-[#7f1d1d]/50 text-[#2b2e2a] dark:text-[#e5e9e4] hover:text-[#b91c1c] dark:hover:text-[#fecaca] disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          <Flag className="w-3.5 h-3.5 shrink-0" />
          <span>Resign</span>
        </button>
      </div>

      {/* Incoming Draw Offer Banner */}
      {showIncomingDraw && onRespondDraw && (
        <div className="px-3.5 py-2 bg-[#81b64c]/18 border-b border-[#81b64c]/30 flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#3a5c1a] dark:text-[#c7eb9f]">
            Opponent offered a draw
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRespondDraw(true)}
              className="p-1.5 rounded-lg bg-[#81b64c] text-[#141a0d] hover:bg-[#95c75f] cursor-pointer"
              title="Accept draw"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRespondDraw(false)}
              className="p-1.5 rounded-lg ios-glass-subtle hover:bg-[#dc2626]/20 text-[#b91c1c] dark:text-[#fca5a5] cursor-pointer"
              title="Decline draw"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="flex lg:hidden border-b border-black/[0.07] dark:border-white/[0.08] p-1 gap-1">
        <button
          type="button"
          onClick={() => setMobileTab('moves')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
            mobileTab === 'moves'
              ? 'bg-white/75 dark:bg-white/12 text-[#161816] dark:text-white shadow-xs'
              : 'text-[#5e625d] dark:text-[#949a93]'
          }`}
        >
          Move History ({moves.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('chat')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
            mobileTab === 'chat'
              ? 'bg-white/75 dark:bg-white/12 text-[#161816] dark:text-white shadow-xs'
              : 'text-[#5e625d] dark:text-[#949a93]'
          }`}
        >
          Chat ({chatMessages.length})
        </button>
      </div>

      {/* Move History Section */}
      <div
        className={`flex-col flex-1 min-h-[200px] lg:min-h-[210px] overflow-hidden ${
          mobileTab === 'moves' ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {!isLive && (
          <div className="px-4 py-1.5 bg-white/40 dark:bg-white/[0.05] border-b border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-xs">
            <span className="text-[#4a4e49] dark:text-[#d4d8d3]">
              Reviewing ply {viewPly} of {moves.length}
            </span>
            <button
              type="button"
              onClick={() => onSelectPly(moves.length)}
              className="text-[#4e7a24] dark:text-[#81b64c] hover:underline font-semibold cursor-pointer"
            >
              Jump to live
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto chess-scroll px-2 py-2">
          {moveRows.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#6e736d] dark:text-[#8d948c] py-8">
              Make a move on the board to begin notation.
            </div>
          ) : (
            <div className="space-y-0.5">
              {moveRows.map((row) => (
                <div
                  key={row.moveNumber}
                  className="grid grid-cols-[36px_1fr_1fr] items-center text-sm rounded-lg odd:bg-black/[0.025] dark:odd:bg-white/[0.03]"
                >
                  <span className="font-mono-tabular text-xs text-[#6e736d] dark:text-[#8d948c] pl-2 py-1 select-none">
                    {row.moveNumber}.
                  </span>

                  {row.white && (
                    <button
                      type="button"
                      onClick={() => onSelectPly(row.white!.ply)}
                      className={`text-left px-2.5 py-1 rounded-lg font-mono-tabular text-[13px] transition-colors cursor-pointer ${
                        viewPly === row.white.ply
                          ? 'bg-[#81b64c]/28 text-[#161816] dark:text-white font-semibold'
                          : 'text-[#282b27] dark:text-[#e5e9e4] hover:bg-black/[0.06] dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      {row.white.san}
                    </button>
                  )}

                  {row.black ? (
                    <button
                      type="button"
                      onClick={() => onSelectPly(row.black!.ply)}
                      className={`text-left px-2.5 py-1 rounded-lg font-mono-tabular text-[13px] transition-colors cursor-pointer ${
                        viewPly === row.black.ply
                          ? 'bg-[#81b64c]/28 text-[#161816] dark:text-white font-semibold'
                          : 'text-[#282b27] dark:text-[#e5e9e4] hover:bg-black/[0.06] dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      {row.black.san}
                    </button>
                  ) : (
                    <span />
                  )}
                </div>
              ))}
              <div ref={movesEndRef} />
            </div>
          )}
        </div>

        {/* Transport & Quick Utility Bar */}
        <div className="px-3 py-2 border-t border-black/[0.06] dark:border-white/[0.07] bg-white/30 dark:bg-black/20 flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onSelectPly(0)}
              disabled={viewPly === 0}
              className="p-1.5 rounded-lg text-[#4a4e49] dark:text-[#b8beb7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="First position"
              aria-label="First position"
            >
              <ChevronFirst className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectPly(Math.max(0, viewPly - 1))}
              disabled={viewPly === 0}
              className="p-1.5 rounded-lg text-[#4a4e49] dark:text-[#b8beb7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Previous move"
              aria-label="Previous move"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectPly(Math.min(moves.length, viewPly + 1))}
              disabled={viewPly === moves.length}
              className="p-1.5 rounded-lg text-[#4a4e49] dark:text-[#b8beb7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Next move"
              aria-label="Next move"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectPly(moves.length)}
              disabled={viewPly === moves.length}
              className="p-1.5 rounded-lg text-[#4a4e49] dark:text-[#b8beb7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Latest move"
              aria-label="Latest move"
            >
              <ChevronLast className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onFlipBoard}
              className="p-1.5 rounded-lg text-[#4a4e49] dark:text-[#b8beb7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
              title="Flip board"
              aria-label="Flip board"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            {gameMode !== 'online' && (
              <>
                <button
                  type="button"
                  onClick={onHint}
                  disabled={gameStatus !== 'PLAYING' || !isLive}
                  className="p-1.5 rounded-lg text-[#4a4e49] dark:text-[#b8beb7] hover:text-[#4e7a24] dark:hover:text-[#81b64c] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  title="Suggest best move"
                  aria-label="Suggest best move"
                >
                  <Lightbulb className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onTakeback}
                  disabled={!canTakeback || gameStatus === 'GAME_OVER'}
                  className="p-1.5 rounded-lg text-[#4a4e49] dark:text-[#b8beb7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  title="Take back move"
                  aria-label="Take back move"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onOfferDraw}
              disabled={gameStatus !== 'PLAYING'}
              className="p-1.5 rounded-lg text-[#4a4e49] dark:text-[#b8beb7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Offer draw"
              aria-label="Offer draw"
            >
              <Handshake className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Match Chat Section */}
      <div
        className={`flex-col border-t border-black/[0.07] dark:border-white/[0.08] bg-white/25 dark:bg-black/20 h-[210px] shrink-0 ${
          mobileTab === 'chat' ? 'flex flex-1 min-h-[250px]' : 'hidden lg:flex'
        }`}
      >
        <div className="px-4 py-2 border-b border-black/[0.06] dark:border-white/[0.07] flex items-center gap-2 text-xs font-semibold text-[#4a4e49] dark:text-[#b8beb7]">
          <MessageSquare className="w-3.5 h-3.5 text-[#4e7a24] dark:text-[#81b64c]" />
          <span>Match Chat</span>
        </div>

        <div className="flex-1 overflow-y-auto chess-scroll px-3.5 py-2.5 space-y-2">
          {chatMessages.map((msg) => (
            <div key={msg.id} className="text-xs leading-relaxed">
              {msg.sender === 'system' ? (
                <p className="text-[#686d67] dark:text-[#8d948c] italic">{msg.text}</p>
              ) : (
                <p className="text-[#222521] dark:text-[#dce0db]">
                  <span
                    className={`font-semibold mr-1.5 ${
                      msg.sender === 'white'
                        ? 'text-[#4e7a24] dark:text-[#81b64c]'
                        : 'text-[#b47417] dark:text-[#e2b659]'
                    }`}
                  >
                    {msg.authorName}:
                  </span>
                  <span>{msg.text}</span>
                </p>
              )}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        <div className="px-3 pt-1.5 flex items-center justify-between gap-1 border-t border-black/[0.06] dark:border-white/[0.07]">
          {['❄️', '👏', '🔥', '👑', '🤔', '⚡', '🤝', 'GG!'].map((sticker) => (
            <button
              key={sticker}
              type="button"
              onClick={() => onSendChat(sticker)}
              className="flex-1 py-1 rounded-lg hover:bg-black/[0.07] dark:hover:bg-white/[0.1] text-xs font-bold transition-transform active:scale-90 cursor-pointer"
              title={`Send ${sticker}`}
              aria-label={`Send reaction ${sticker}`}
            >
              {sticker}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleChatSubmit}
          className="px-3 py-2 flex items-center gap-2"
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Send a message..."
            className="flex-1 ios-glass-subtle focus:border-[#81b64c] rounded-xl px-3 py-1.5 text-xs text-[#161816] dark:text-[#f2f4f0] placeholder-[#7c817b] dark:placeholder-[#7c837c] outline-none transition-colors"
            aria-label="Chat message"
          />
          <button
            type="submit"
            disabled={!chatInput.trim()}
            className="p-1.5 rounded-xl ios-glass-subtle hover:bg-[#81b64c] text-[#282b27] dark:text-[#d8ded7] hover:text-[#141a0d] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            aria-label="Send message"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
}
