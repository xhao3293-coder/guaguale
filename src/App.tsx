import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, Sparkles, RotateCcw, X, Gift } from 'lucide-react';
import {
  ActivePack,
  BrushSizeId,
  GeneratedTicket,
  PersistedState,
  ScratchRecord,
  TicketTypeId,
  WinTier,
} from './types/ticket';
import { getTicketDefinition, MIN_PAID_PRICE } from './data/ticketCatalog';
import { formatCurrency, generateTicketPack, getWinTier } from './lib/ticketGenerator';
import { loadPersistedState, savePersistedState } from './lib/storage';
import { audioEngine } from './lib/audioEngine';
import { TicketGallery } from './components/TicketGallery';
import { TicketPlayStage } from './components/TicketPlayStage';
import { PackTearOverlay } from './components/PackTearOverlay';
import { HistoryView } from './components/HistoryView';
import { RulesView } from './components/RulesView';
import { WinEffectOverlay } from './components/WinEffectOverlay';

type AppView = 'gallery' | 'tear' | 'play' | 'history' | 'rules';

function getAllZoneIds(ticket: GeneratedTicket): string[] {
  if (ticket.kind === 'lucky-numbers') {
    return [...ticket.winningNumbers.map((w) => w.id), ...ticket.myNumbers.map((m) => m.id)];
  }
  if (ticket.kind === 'fortune-match') {
    return ticket.cells.map((c) => c.id);
  }
  if (ticket.kind === 'bonus-multiplier') {
    return ['lucky', 'mult', ...ticket.myNumbers.map((m) => m.id)];
  }
  return ticket.rows.flatMap((r) => [`${r.id}-my`, `${r.id}-dealer`, `${r.id}-prize`]);
}

function summarizeTicket(ticket: GeneratedTicket): string {
  if (ticket.totalWin <= 0) return '未中奖';
  if (ticket.kind === 'lucky-numbers') {
    const hits = ticket.myNumbers.filter((m) => m.isMatch).length;
    return ticket.isFreeCard ? `免费卡命中 · 赚得体验金` : `命中 ${hits} 个幸运号码`;
  }
  if (ticket.kind === 'fortune-match') {
    return ticket.matchedLabel ? `集齐 3 个「${ticket.matchedLabel}」` : '图案三同中奖';
  }
  if (ticket.kind === 'bonus-multiplier') {
    const hits = ticket.myNumbers.filter((m) => m.isMatch).length;
    return ticket.multiplier > 1
      ? `命中 ${hits} 处 · ${ticket.multiplier}X 翻倍`
      : `命中 ${hits} 处`;
  }
  const wins = ticket.rows.filter((r) => r.isWin).length;
  return `胜出 ${wins} 局点数对决`;
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [view, setView] = useState<AppView>('gallery');
  const [activePack, setActivePack] = useState<ActivePack | null>(null);
  const [revealAllSignal, setRevealAllSignal] = useState(0);

  // Celebration overlay & fireworks state
  const [fxTier, setFxTier] = useState<WinTier>('none');
  const [fxKey, setFxKey] = useState(0);
  const [winBanner, setWinBanner] = useState<{
    open: boolean;
    tier: Exclude<WinTier, 'none'>;
    amount: number;
    ticketName: string;
    summary: string;
    subtitle?: string;
    typeId: TicketTypeId;
    quantity: number;
  } | null>(null);

  // Subtle toast message
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const popCounterRef = useRef(0);
  const dingedKeysRef = useRef<Set<string>>(new Set());
  const settledIdsRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  useEffect(() => {
    audioEngine.setEnabled(state.soundEnabled);
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const currentCardEntry = activePack ? activePack.cards[activePack.currentIndex] ?? null : null;
  const activeDefinition = getTicketDefinition(activePack?.typeId ?? 'lucky-numbers');
  const allZoneIds = useMemo(() => {
    return currentCardEntry ? getAllZoneIds(currentCardEntry.ticket) : [];
  }, [currentCardEntry]);

  const handleToggleSound = () => {
    setState((prev) => {
      const next = !prev.soundEnabled;
      audioEngine.setEnabled(next);
      if (next) audioEngine.playButtonClick();
      return { ...prev, soundEnabled: next };
    });
  };

  const handleBrushSizeChange = (brushSize: BrushSizeId) => {
    audioEngine.playButtonClick();
    setState((prev) => ({ ...prev, brushSize }));
  };

  const handleRefillBalance = useCallback(() => {
    audioEngine.playMatchDing();
    setState((prev) => ({
      ...prev,
      balance: prev.balance + 500,
    }));
    showToast('已领取免费体验金 +¥500');
  }, [showToast]);

  const handleBuyPack = useCallback(
    (typeId: TicketTypeId, quantity: number) => {
      const def = getTicketDefinition(typeId);
      const totalCost = def.isFree ? 0 : def.price * quantity;
      if (!def.isFree && state.balance < totalCost) {
        showToast(
          state.balance < MIN_PAID_PRICE
            ? '金币不足，已可免费刮公益体验卡！'
            : `金币不足 ${formatCurrency(totalCost)}，请调少购买数量`
        );
        return;
      }

      audioEngine.stopScratch();
      audioEngine.stopTear();
      audioEngine.playTicketDeal();

      const freshPack = generateTicketPack(typeId, quantity);
      dingedKeysRef.current = new Set();

      if (!def.isFree) {
        setState((prev) => ({
          ...prev,
          balance: Math.max(0, prev.balance - freshPack.totalCost),
        }));
      }

      setActivePack(freshPack);
      setRevealAllSignal(0);
      setWinBanner(null);
      setView('tear');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [state.balance, showToast]
  );

  const handleOpenFreeCard = useCallback(() => {
    handleBuyPack('free-lucky', 1);
  }, [handleBuyPack]);

  const handleTearComplete = useCallback(() => {
    setActivePack((prev) => (prev ? { ...prev, isTornOpen: true } : prev));
    setView('play');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const settleCardEntry = useCallback(
    (pack: ActivePack, cardIndex: number, silent = false) => {
      const entry = pack.cards[cardIndex];
      if (!entry || settledIdsRef.current.has(entry.instanceId)) return;
      settledIdsRef.current.add(entry.instanceId);

      const def = getTicketDefinition(pack.typeId);
      const winAmount = entry.ticket.totalWin;
      const tier = getWinTier(winAmount, def.price);
      const summary = summarizeTicket(entry.ticket);

      const record: ScratchRecord = {
        id: entry.instanceId,
        ticketType: pack.typeId,
        ticketName: def.name,
        serialNumber: entry.ticket.serialNumber,
        cost: def.price,
        winAmount,
        summary,
        timestamp: Date.now(),
      };

      setState((prev) => ({
        ...prev,
        balance: prev.balance + winAmount,
        stats: {
          totalScratched: prev.stats.totalScratched + 1,
          totalWins: prev.stats.totalWins + (winAmount > 0 ? 1 : 0),
          totalSpent: prev.stats.totalSpent + def.price,
          totalWon: prev.stats.totalWon + winAmount,
          biggestWin: Math.max(prev.stats.biggestWin, winAmount),
        },
        history: [record, ...prev.history].slice(0, 40),
      }));

      if (silent) return;

      if (tier === 'none') {
        audioEngine.playNoWin();
      } else {
        audioEngine.playWinFanfare(tier);
        setFxTier(tier);
        setFxKey((k) => k + 1);
        if (tier === 'big' || tier === 'jackpot' || tier === 'mega') {
          setWinBanner({
            open: true,
            tier,
            amount: winAmount,
            ticketName: def.name,
            summary,
            typeId: pack.typeId,
            quantity: pack.requestedCount,
          });
        } else {
          showToast(`恭喜中奖 +${formatCurrency(winAmount)}`);
        }
      }
    },
    [showToast]
  );

  const checkLiveMatchSound = useCallback(
    (cardId: string, ticket: GeneratedTicket, revealed: Set<string>) => {
      if (ticket.kind === 'lucky-numbers') {
        const winValues = new Set(
          ticket.winningNumbers.filter((w) => revealed.has(w.id)).map((w) => w.value)
        );
        ticket.myNumbers.forEach((slot) => {
          const key = `${cardId}-${slot.id}`;
          if (
            slot.isMatch &&
            revealed.has(slot.id) &&
            winValues.has(slot.value) &&
            !dingedKeysRef.current.has(key)
          ) {
            dingedKeysRef.current.add(key);
            audioEngine.playMatchDing();
          }
        });
      } else if (ticket.kind === 'fortune-match' && ticket.matchedSymbol) {
        const winIds = ticket.cells.filter((c) => c.isWinningCell).map((c) => c.id);
        const key = `${cardId}-fortune-3`;
        if (
          winIds.length === 3 &&
          winIds.every((id) => revealed.has(id)) &&
          !dingedKeysRef.current.has(key)
        ) {
          dingedKeysRef.current.add(key);
          audioEngine.playMatchDing();
        }
      } else if (ticket.kind === 'bonus-multiplier') {
        const luckyRev = revealed.has('lucky');
        ticket.myNumbers.forEach((slot) => {
          const key = `${cardId}-${slot.id}`;
          if (
            slot.isMatch &&
            revealed.has(slot.id) &&
            (slot.isBonusSymbol || luckyRev) &&
            !dingedKeysRef.current.has(key)
          ) {
            dingedKeysRef.current.add(key);
            audioEngine.playMatchDing();
          }
        });
      } else if (ticket.kind === 'high-low-duel') {
        ticket.rows.forEach((row) => {
          const key = `${cardId}-${row.id}`;
          if (
            row.isWin &&
            revealed.has(`${row.id}-my`) &&
            revealed.has(`${row.id}-dealer`) &&
            !dingedKeysRef.current.has(key)
          ) {
            dingedKeysRef.current.add(key);
            audioEngine.playMatchDing();
          }
        });
      }
    },
    []
  );

  const handleZoneRevealed = useCallback(
    (zoneId: string) => {
      setActivePack((prev) => {
        if (!prev) return prev;
        const idx = prev.currentIndex;
        const entry = prev.cards[idx];
        if (!entry || entry.revealedZones.has(zoneId)) return prev;

        const nextRevealed = new Set(entry.revealedZones);
        nextRevealed.add(zoneId);
        const zoneList = getAllZoneIds(entry.ticket);
        const isDoneNow = zoneList.every((id) => nextRevealed.has(id));

        const updatedCards = prev.cards.map((c, i) =>
          i === idx
            ? {
                ...c,
                revealedZones: nextRevealed,
                isSettled: c.isSettled || isDoneNow,
                hasScratchStarted: true,
              }
            : c
        );
        const nextPack = { ...prev, cards: updatedCards };

        if (!isDoneNow) {
          popCounterRef.current += 1;
          audioEngine.playRevealPop(popCounterRef.current);
          checkLiveMatchSound(entry.instanceId, entry.ticket, nextRevealed);
        } else {
          // Schedule settlement cleanly outside updater
          window.setTimeout(() => settleCardEntry(nextPack, idx, false), 0);
        }
        return nextPack;
      });
    },
    [checkLiveMatchSound, settleCardEntry]
  );

  const handleFirstScratch = useCallback(() => {
    setActivePack((prev) => {
      if (!prev) return prev;
      const idx = prev.currentIndex;
      if (prev.cards[idx]?.hasScratchStarted) return prev;
      const updatedCards = prev.cards.map((c, i) =>
        i === idx ? { ...c, hasScratchStarted: true } : c
      );
      return { ...prev, cards: updatedCards };
    });
  }, []);

  const handleRevealAll = useCallback(() => {
    if (!currentCardEntry || currentCardEntry.isSettled) return;
    handleFirstScratch();
    setRevealAllSignal((s) => s + 1);
  }, [currentCardEntry, handleFirstScratch]);

  const handleRevealWholePack = useCallback(() => {
    if (!activePack) return;
    audioEngine.stopScratch();
    const def = getTicketDefinition(activePack.typeId);

    const updatedCards = activePack.cards.map((entry) => {
      const allIds = getAllZoneIds(entry.ticket);
      return {
        ...entry,
        revealedZones: new Set(allIds),
        isSettled: true,
        hasScratchStarted: true,
      };
    });
    const nextPack = { ...activePack, cards: updatedCards };
    setActivePack(nextPack);

    let totalNewlyWon = 0;
    let newlySettled = 0;
    let newlyWins = 0;
    let newlySpent = 0;
    let maxWinInBatch = 0;
    const newRecords: ScratchRecord[] = [];

    nextPack.cards.forEach((entry) => {
      if (!settledIdsRef.current.has(entry.instanceId)) {
        settledIdsRef.current.add(entry.instanceId);
        const w = entry.ticket.totalWin;
        totalNewlyWon += w;
        newlySettled += 1;
        if (w > 0) newlyWins += 1;
        newlySpent += def.price;
        if (w > maxWinInBatch) maxWinInBatch = w;
        newRecords.push({
          id: entry.instanceId,
          ticketType: nextPack.typeId,
          ticketName: def.name,
          serialNumber: entry.ticket.serialNumber,
          cost: def.price,
          winAmount: w,
          summary: summarizeTicket(entry.ticket),
          timestamp: Date.now(),
        });
      }
    });

    const grandPackTotal = nextPack.cards.reduce((s, c) => s + c.ticket.totalWin, 0);

    if (newRecords.length > 0) {
      setState((prev) => ({
        ...prev,
        balance: prev.balance + totalNewlyWon,
        stats: {
          totalScratched: prev.stats.totalScratched + newlySettled,
          totalWins: prev.stats.totalWins + newlyWins,
          totalSpent: prev.stats.totalSpent + newlySpent,
          totalWon: prev.stats.totalWon + totalNewlyWon,
          biggestWin: Math.max(prev.stats.biggestWin, maxWinInBatch),
        },
        history: [...newRecords, ...prev.history].slice(0, 40),
      }));
    }

    const bestTier = getWinTier(maxWinInBatch > 0 ? maxWinInBatch : grandPackTotal, def.price);
    if (grandPackTotal <= 0) {
      audioEngine.playNoWin();
      showToast('本包卡片已全部刮开，可惜未中奖');
    } else {
      const celebrateTier = bestTier === 'none' ? 'small' : bestTier;
      audioEngine.playWinFanfare(celebrateTier);
      setFxTier(celebrateTier);
      setFxKey((k) => k + 1);
      setWinBanner({
        open: true,
        tier: celebrateTier,
        amount: grandPackTotal,
        ticketName: `${def.name} · ${nextPack.isFullBook ? '整套20张' : `${nextPack.cards.length}张`}`,
        subtitle:
          maxWinInBatch >= def.price * 80
            ? `包含单张超级巨奖 ${formatCurrency(maxWinInBatch)}！`
            : nextPack.isFullBook
              ? `总面额 ${formatCurrency(nextPack.totalCost)} · 返奖率 ${Math.round(
                  (grandPackTotal / nextPack.totalCost) * 100
                )}%`
              : `共刮开 ${nextPack.cards.length} 张卡片`,
        summary: nextPack.isFullBook
          ? `整套保底 ≥ ${formatCurrency(nextPack.guaranteedMinWin)}，累计奖金已全部入账！`
          : '本包累计奖金已全部自动存入金币钱包。',
        typeId: nextPack.typeId,
        quantity: nextPack.requestedCount,
      });
    }
  }, [activePack, showToast]);

  const handleSwitchCard = useCallback((index: number) => {
    audioEngine.stopScratch();
    audioEngine.playTicketDeal();
    setActivePack((prev) => {
      if (!prev) return prev;
      const clamped = Math.max(0, Math.min(prev.cards.length - 1, index));
      return { ...prev, currentIndex: clamped };
    });
    setRevealAllSignal(0);
  }, []);

  const handleClearHistory = () => {
    audioEngine.playButtonClick();
    setState((prev) => ({
      ...prev,
      stats: {
        totalScratched: 0,
        totalWins: 0,
        totalSpent: 0,
        totalWon: 0,
        biggestWin: 0,
      },
      history: [],
    }));
    showToast('刮奖记录已清空');
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0D2720]/94 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between gap-3 px-3.5 sm:gap-8 sm:px-6">
          <button
            type="button"
            onClick={() => {
              audioEngine.stopScratch();
              audioEngine.stopTear();
              audioEngine.playButtonClick();
              setView('gallery');
            }}
            className="font-display shrink-0 whitespace-nowrap text-lg font-black tracking-wide text-[#F6D782] sm:text-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C]"
          >
            好运刮刮乐
          </button>

          <nav className="flex items-center gap-4 text-xs font-medium sm:gap-8 sm:text-sm">
            <button
              type="button"
              onClick={() => {
                audioEngine.stopScratch();
                audioEngine.stopTear();
                audioEngine.playButtonClick();
                setView('gallery');
              }}
              className={`shrink-0 whitespace-nowrap pb-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C] ${
                view === 'gallery' || view === 'tear' || view === 'play'
                  ? 'border-b-2 border-[#E5B85C] text-[#FFF7E2]'
                  : 'text-[#B5C6BD] hover:text-[#FFF7E2]'
              }`}
            >
              大厅
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.stopScratch();
                audioEngine.stopTear();
                audioEngine.playButtonClick();
                setView('history');
              }}
              className={`shrink-0 whitespace-nowrap pb-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C] ${
                view === 'history'
                  ? 'border-b-2 border-[#E5B85C] text-[#FFF7E2]'
                  : 'text-[#B5C6BD] hover:text-[#FFF7E2]'
              }`}
            >
              记录
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.stopScratch();
                audioEngine.stopTear();
                audioEngine.playButtonClick();
                setView('rules');
              }}
              className={`shrink-0 whitespace-nowrap pb-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C] ${
                view === 'rules'
                  ? 'border-b-2 border-[#E5B85C] text-[#FFF7E2]'
                  : 'text-[#B5C6BD] hover:text-[#FFF7E2]'
              }`}
            >
              玩法
            </button>
          </nav>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={state.soundEnabled ? '关闭音效' : '开启音效'}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-[#EFE7D5] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C]"
          >
            {state.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#F5D680]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#98ABA1]" />
            )}
            <span className="hidden sm:inline">{state.soundEnabled ? '音效开' : '静音'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'gallery' && (
          <TicketGallery
            balance={state.balance}
            stats={state.stats}
            onBuyPack={handleBuyPack}
            onOpenFreeCard={handleOpenFreeCard}
            onRefillBalance={handleRefillBalance}
          />
        )}

        {view === 'tear' && activePack && (
          <PackTearOverlay
            pack={activePack}
            definition={activeDefinition}
            onTearComplete={handleTearComplete}
            onCancelBack={() => {
              // Refund unused unopened pack cost if user backs out before tearing open!
              if (!activePack.isTornOpen && activePack.totalCost > 0) {
                setState((prev) => ({
                  ...prev,
                  balance: prev.balance + activePack.totalCost,
                }));
                showToast(`已取消并退回 ${formatCurrency(activePack.totalCost)}`);
              }
              setActivePack(null);
              setView('gallery');
            }}
          />
        )}

        {view === 'play' && activePack && currentCardEntry && (
          <TicketPlayStage
            pack={activePack}
            definition={activeDefinition}
            cardEntry={currentCardEntry}
            brushSize={state.brushSize}
            balance={state.balance}
            revealAllSignal={revealAllSignal}
            allZoneIds={allZoneIds}
            onFirstScratch={handleFirstScratch}
            onBrushSizeChange={handleBrushSizeChange}
            onZoneRevealed={handleZoneRevealed}
            onRevealAll={handleRevealAll}
            onRevealWholePack={handleRevealWholePack}
            onSwitchCard={handleSwitchCard}
            onBuyAnother={handleBuyPack}
            onOpenFreeCard={handleOpenFreeCard}
            onBackToGallery={() => {
              audioEngine.stopScratch();
              audioEngine.playButtonClick();
              setView('gallery');
            }}
            onRefillBalance={handleRefillBalance}
          />
        )}

        {view === 'history' && (
          <HistoryView
            stats={state.stats}
            history={state.history}
            onClearHistory={handleClearHistory}
            onGoPlay={() => setView('gallery')}
          />
        )}

        {view === 'rules' && <RulesView onSelectTicket={(id) => handleBuyPack(id, 1)} />}
      </main>

      {/* Quiet Footer */}
      {view !== 'play' && view !== 'tear' && (
        <footer className="border-t border-white/10 py-5 text-center text-xs text-[#8FA69B]">
          <div className="mx-auto max-w-[1160px] px-4">
            好运刮刮乐 · 仅作休闲娱乐模拟体验，所有金额均为虚拟体验金
          </div>
        </footer>
      )}

      {/* Fireworks / Gold Coin Canvas Overlay */}
      <WinEffectOverlay tier={fxTier} triggerKey={fxKey} />

      {/* Big / Jackpot / Mega Celebration Modal */}
      {winBanner?.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/62 p-4 backdrop-blur-[2px]"
          onClick={() => setWinBanner(null)}
        >
          <div
            className={`animate-match-pop relative w-full max-w-[420px] overflow-hidden rounded-2xl border-2 p-7 text-center shadow-[0_30px_90px_rgba(0,0,0,0.72)] ${
              winBanner.tier === 'mega'
                ? 'border-[#FFE38A] bg-gradient-to-b from-[#9B1820] via-[#660F15] to-[#2F0609]'
                : 'border-[#E5B85C] bg-gradient-to-b from-[#6F1318] via-[#4C0E12] to-[#2C090C]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setWinBanner(null)}
              aria-label="关闭弹窗"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-[#E8D5A8]/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E5B85C]/25 text-[#FFE392]">
              <Sparkles className="h-7 w-7" />
            </div>

            <div className="mt-3 text-xs font-bold tracking-widest text-[#FFE08A]">
              {winBanner.tier === 'mega'
                ? '超级巨奖 · 天降鸿运'
                : winBanner.tier === 'jackpot'
                  ? '头奖时刻 · 超级大奖'
                  : '喜中大奖'}
            </div>
            <h2 className="font-display mt-1 text-2xl font-black text-[#FFF7E2]">
              {winBanner.ticketName}
            </h2>
            {winBanner.subtitle && (
              <div className="mt-1 text-xs font-semibold text-[#F7DC92]">
                {winBanner.subtitle}
              </div>
            )}
            <div className="font-mono-num mt-4 text-5xl font-black tracking-tight text-[#FFE084] drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
              +{formatCurrency(winBanner.amount)}
            </div>
            <p className="mt-2.5 text-sm text-[#F1DFC2]">{winBanner.summary}</p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => setWinBanner(null)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-[#F5D680]/40 bg-white/10 px-4 py-2 text-sm font-semibold text-[#FFF4D6] transition-colors hover:bg-white/15"
              >
                查看结果
              </button>
              {winBanner.typeId === 'free-lucky' && state.balance < MIN_PAID_PRICE ? (
                <button
                  type="button"
                  onClick={() => {
                    setWinBanner(null);
                    handleOpenFreeCard();
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78]"
                >
                  <Gift className="h-4 w-4" />
                  <span>再刮免费卡</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const typeId = winBanner.typeId;
                    const qty = winBanner.quantity;
                    setWinBanner(null);
                    if (typeId === 'free-lucky' || state.balance < getTicketDefinition(typeId).price * qty) {
                      setView('gallery');
                    } else {
                      handleBuyPack(typeId, qty);
                    }
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>再来一包</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="animate-float-up pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-xl border border-[#E5B85C]/40 bg-[#14372D]/95 px-5 py-2.5 text-sm font-medium text-[#FFF4D4] shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
