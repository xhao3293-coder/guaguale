import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Gift,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  ActivePack,
  BrushSizeId,
  PackCardEntry,
  TicketDefinition,
  TicketTypeId,
} from '../types/ticket';
import { ScratchSurface } from './ScratchSurface';
import { FortuneIcon } from './FortuneIcons';
import { formatCurrency, formatTwoDigit, getWinTier } from '../lib/ticketGenerator';
import { MIN_PAID_PRICE } from '../data/ticketCatalog';

interface TicketPlayStageProps {
  pack: ActivePack;
  definition: TicketDefinition;
  cardEntry: PackCardEntry;
  brushSize: BrushSizeId;
  balance: number;
  revealAllSignal: number;
  onBrushSizeChange: (size: BrushSizeId) => void;
  onZoneRevealed: (zoneId: string) => void;
  onRevealAll: () => void;
  onRevealWholePack: () => void;
  onSwitchCard: (index: number) => void;
  onBuyAnother: (typeId: TicketTypeId, quantity: number) => void;
  onOpenFreeCard: () => void;
  onBackToGallery: () => void;
  onRefillBalance: () => void;
  allZoneIds: string[];
  onFirstScratch: () => void;
}

const BRUSH_OPTIONS: { id: BrushSizeId; label: string }[] = [
  { id: 'small', label: '细' },
  { id: 'medium', label: '中' },
  { id: 'large', label: '粗' },
];

export const TicketPlayStage: React.FC<TicketPlayStageProps> = ({
  pack,
  definition,
  cardEntry,
  brushSize,
  balance,
  revealAllSignal,
  onBrushSizeChange,
  onZoneRevealed,
  onRevealAll,
  onRevealWholePack,
  onSwitchCard,
  onBuyAnother,
  onOpenFreeCard,
  onBackToGallery,
  allZoneIds,
  onFirstScratch,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const { ticket, instanceId: ticketInstanceId, revealedZones, isSettled, hasScratchStarted } = cardEntry;

  const progressPct = useMemo(() => {
    if (allZoneIds.length === 0) return 0;
    const count = allZoneIds.filter((id) => revealedZones.has(id)).length;
    return Math.round((count / allZoneIds.length) * 100);
  }, [allZoneIds, revealedZones]);

  const packStats = useMemo(() => {
    const settledCount = pack.cards.filter((c) => c.isSettled).length;
    const wonSoFar = pack.cards.reduce((sum, c) => sum + (c.isSettled ? c.ticket.totalWin : 0), 0);
    const winningCardsSoFar = pack.cards.filter((c) => c.isSettled && c.ticket.totalWin > 0).length;
    const remainingCount = pack.cards.length - settledCount;
    const allPackDone = remainingCount === 0;
    return { settledCount, wonSoFar, winningCardsSoFar, remainingCount, allPackDone };
  }, [pack.cards]);

  const zoneHintMap = useMemo(() => {
    const hints: Record<string, string> = {};
    if (ticket.kind === 'lucky-numbers') {
      ticket.winningNumbers.forEach((w) => {
        hints[w.id] = '中奖号';
      });
      ticket.myNumbers.forEach((m) => {
        hints[m.id] = '刮开';
      });
    } else if (ticket.kind === 'bonus-multiplier') {
      hints['lucky'] = '幸运号';
      hints['mult'] = '翻倍';
      ticket.myNumbers.forEach((m) => {
        hints[m.id] = '刮开';
      });
    } else if (ticket.kind === 'high-low-duel') {
      ticket.rows.forEach((r) => {
        hints[`${r.id}-my`] = '我';
        hints[`${r.id}-dealer`] = '庄';
        hints[`${r.id}-prize`] = '奖金';
      });
    } else {
      ticket.cells.forEach((c) => {
        hints[c.id] = '福气';
      });
    }
    return hints;
  }, [ticket]);

  const luckyWinningRevealedValues = useMemo(() => {
    const s = new Set<number>();
    if (ticket.kind === 'lucky-numbers') {
      ticket.winningNumbers.forEach((w) => {
        if (revealedZones.has(w.id)) s.add(w.value);
      });
    } else if (ticket.kind === 'bonus-multiplier') {
      if (revealedZones.has('lucky')) s.add(ticket.luckyNumber);
    }
    return s;
  }, [ticket, revealedZones]);

  const fortuneMatchRevealed = useMemo(() => {
    if (ticket.kind !== 'fortune-match' || !ticket.matchedSymbol) return false;
    const winningIds = ticket.cells.filter((c) => c.isWinningCell).map((c) => c.id);
    return winningIds.length === 3 && winningIds.every((id) => revealedZones.has(id));
  }, [ticket, revealedZones]);

  const winTier = getWinTier(ticket.totalWin, definition.price);
  const hasMultiple = pack.cards.length > 1;
  const canAffordSamePack = !definition.isFree && balance >= pack.totalCost;
  const nextUnscratchedIdx = useMemo(() => {
    const after = pack.cards.findIndex((c, i) => i > pack.currentIndex && !c.isSettled);
    if (after !== -1) return after;
    return pack.cards.findIndex((c) => !c.isSettled);
  }, [pack.cards, pack.currentIndex]);

  const isLowBalance = balance < MIN_PAID_PRICE;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-56px)] w-full max-w-[440px] flex-col justify-between px-3 pb-4 pt-2.5 sm:px-4 sm:pb-6 sm:pt-4">
      {/* UPPER ZONE: Slim mobile controls, pack switcher, and compact status/result readout */}
      <div className="flex flex-col gap-2.5">
        {/* Top micro toolbar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToGallery}
            className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-sm font-medium text-[#E8DFCE] transition-colors hover:bg-white/5 hover:text-[#F5D280]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>大厅</span>
          </button>

          <div className="font-mono-num text-sm font-bold text-[#F5D680]">
            金币 {formatCurrency(balance)}
          </div>

          <div className="flex items-center gap-0.5 rounded-lg bg-black/30 p-0.5">
            {BRUSH_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onBrushSizeChange(opt.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  brushSize === opt.id
                    ? 'bg-[#E5B85C] text-[#1D1506]'
                    : 'text-[#C6C0B4] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Multi-card pack switcher (compact for phone screen) */}
        {hasMultiple && (
          <div className="rounded-xl border border-white/10 bg-[#14372D]/95 px-2.5 py-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="truncate text-[#EFE7D5]">
                <span className="font-mono-num font-bold text-[#F6D57C]">
                  {pack.currentIndex + 1}/{pack.cards.length}
                </span>
                <span className="mx-1.5 text-white/25">·</span>
                <span className="text-[#C7D4CD]">
                  本包已中{' '}
                  <span className="font-mono-num font-bold text-[#F6D57C]">
                    {formatCurrency(packStats.wonSoFar)}
                  </span>
                </span>
                {pack.isFullBook && (
                  <span className="ml-1 text-[10px] text-[#9EB8AA]">
                    (保底{formatCurrency(pack.guaranteedMinWin)})
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSwitchCard(pack.currentIndex - 1)}
                  disabled={pack.currentIndex <= 0}
                  aria-label="上一张"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-black/20 text-[#EFE7D5] disabled:opacity-35"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchCard(pack.currentIndex + 1)}
                  disabled={pack.currentIndex >= pack.cards.length - 1}
                  aria-label="下一张"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-black/20 text-[#EFE7D5] disabled:opacity-35"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2 flex gap-1 overflow-x-auto pb-0.5">
              {pack.cards.map((c, idx) => {
                const isCurrent = idx === pack.currentIndex;
                const isWon = c.isSettled && c.ticket.totalWin > 0;
                const isMega = isWon && getWinTier(c.ticket.totalWin, definition.price) === 'mega';
                return (
                  <button
                    key={c.instanceId}
                    type="button"
                    onClick={() => onSwitchCard(idx)}
                    className={`font-mono-num flex h-6 min-w-[26px] shrink-0 items-center justify-center rounded border px-1 text-[11px] font-bold transition-colors ${
                      isCurrent
                        ? 'border-[#F7DE95] bg-[#E5B85C] text-[#1D1506]'
                        : isMega
                          ? 'border-[#F7DE95] bg-[#A81D24] text-[#FFE084]'
                          : isWon
                            ? 'border-[#E5B85C]/60 bg-[#E5B85C]/20 text-[#F7DC98]'
                            : c.isSettled
                              ? 'border-white/10 bg-black/30 text-[#7E968A]'
                              : 'border-white/15 bg-white/5 text-[#DCE4DF]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Compact result readout right above the ticket */}
        <div className="rounded-xl border border-white/10 bg-[#14372D]/85 px-3.5 py-2.5 text-center">
          {!isSettled ? (
            <div className="flex items-center justify-between gap-3">
              <div className="text-left">
                <div className="text-[11px] text-[#C8D4CD]">{definition.name}</div>
                <div className="text-xs font-medium text-[#FFF6E0]">
                  {hasScratchStarted ? '继续滑动刮开剩余涂层' : '手指滑动下方涂层刮奖'}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-black/35">
                  <div
                    className="h-full rounded-full bg-[#E5B85C] transition-all duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="font-mono-num min-w-[34px] text-right text-xs font-bold text-[#F6D57C]">
                  {progressPct}%
                </span>
              </div>
            </div>
          ) : ticket.totalWin > 0 ? (
            <div className="animate-float-up flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F6D57C]">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>
                  {winTier === 'mega'
                    ? '超级巨奖！'
                    : winTier === 'jackpot'
                      ? '头奖级大奖！'
                      : '恭喜中奖'}
                </span>
              </div>
              <div className="font-mono-num text-2xl font-black leading-none text-[#FFE084]">
                +{formatCurrency(ticket.totalWin)}
              </div>
            </div>
          ) : (
            <div className="animate-float-up flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#BAC8C0]">开奖结果</span>
              <span className="font-display text-sm font-bold text-[#F3EFE6]">
                差一点点，未中奖
              </span>
            </div>
          )}

          {hasMultiple && packStats.allPackDone && (
            <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-[#DCE6DF]">
              <span>
                整包总结：中 {packStats.winningCardsSoFar}/{pack.cards.length} 张
              </span>
              <span className="font-mono-num font-bold text-[#FFE084]">
                总返 {formatCurrency(packStats.wonSoFar)}（
                {Math.round((packStats.wonSoFar / Math.max(1, pack.totalCost)) * 100)}%）
              </span>
            </div>
          )}
        </div>
      </div>

      {/* MIDDLE-TO-LOWER ZONE: Scratch-Off Card positioned ergonomically in the middle-lower half of the screen */}
      <div className="mt-auto flex flex-col gap-3 pt-4">
        <div
          key={ticketInstanceId}
          className={`ticket-perf-edges animate-ticket-enter mx-auto w-full rounded-2xl shadow-[0_18px_46px_rgba(0,0,0,0.55)] ${
            isSettled && (winTier === 'big' || winTier === 'jackpot' || winTier === 'mega')
              ? 'animate-win-shake'
              : ''
          }`}
        >
          <div className="paper-grain overflow-hidden rounded-2xl bg-[#FBF7EE] text-[#221D17]">
            {/* Compact Ticket Artwork Header */}
            <div
              className={`relative h-[96px] w-full overflow-hidden bg-gradient-to-br ${definition.surfaceClass} sm:h-[108px]`}
            >
              {!imgFailed && (
                <img
                  src={definition.artworkUrl}
                  alt={definition.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className={`h-full w-full object-cover object-center ${definition.imageScaleClass ?? ''}`}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/38 to-black/18" />

              <div className="relative z-10 flex h-full flex-col justify-between px-3.5 py-2.5 text-[#FFF8EB]">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-mono-num tracking-wide text-[#F4DDA1]/90">
                    NO. {ticket.serialNumber}
                  </span>
                  <span className="font-mono-num font-bold text-[#F6D57C]">
                    {definition.isFree
                      ? `免费 · 最高${formatCurrency(definition.maxPrize)}`
                      : `¥${definition.price} · 最高${formatCurrency(definition.maxPrize)}`}
                  </span>
                </div>

                <div>
                  <h1 className="font-display text-xl font-black leading-tight tracking-wide text-[#FFF7E2] sm:text-2xl">
                    {definition.name}
                  </h1>
                  <p className="mt-0.5 truncate text-[11px] text-[#F5EAD3]/90">
                    {definition.shortRule}
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Scratch Arena — sized cleanly so the whole ticket sits in the lower-middle viewport */}
            <div className="relative p-3 sm:p-3.5">
              <ScratchSurface
                resetKey={ticketInstanceId}
                palette={definition.foilPalette}
                brushSize={brushSize}
                zoneIds={allZoneIds}
                revealedZones={revealedZones}
                onZoneRevealed={onZoneRevealed}
                onFirstScratch={onFirstScratch}
                revealAllSignal={revealAllSignal}
                disabled={isSettled}
                zoneHintMap={zoneHintMap}
              >
                {/* 1. Classic Lucky Numbers (and Free Lucky Card variant) */}
                {ticket.kind === 'lucky-numbers' && (
                  <div className="flex flex-col gap-2.5">
                    {/* Winning Numbers Box */}
                    <div className="rounded-xl border border-[#D8C7A8] bg-[#F3E9D4]/80 p-2.5">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-display text-xs font-bold text-[#8E1C22]">
                          中奖号码
                        </span>
                        <span className="text-[10px] text-[#735E45]">任意匹配即中奖</span>
                      </div>
                      <div
                        className={`grid gap-2.5 ${
                          ticket.winningNumbers.length === 1
                            ? 'mx-auto max-w-[140px] grid-cols-1'
                            : 'grid-cols-2'
                        }`}
                      >
                        {ticket.winningNumbers.map((winNum) => {
                          const revealed = revealedZones.has(winNum.id);
                          const hasMatchedSlot =
                            revealed &&
                            ticket.myNumbers.some(
                              (m) => revealedZones.has(m.id) && m.value === winNum.value
                            );
                          return (
                            <div
                              key={winNum.id}
                              data-scratch-zone={winNum.id}
                              className={`flex h-[54px] items-center justify-center rounded-lg border-2 transition-colors duration-200 ${
                                hasMatchedSlot
                                  ? 'border-[#C58E17] bg-[#FFF2C6]'
                                  : 'border-[#C9B38C] bg-[#FFFDF8]'
                              }`}
                            >
                              <span
                                className={`font-mono-num text-[28px] font-bold leading-none ${
                                  hasMatchedSlot ? 'text-[#9F1A20]' : 'text-[#2C221A]'
                                }`}
                              >
                                {formatTwoDigit(winNum.value)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* My Numbers Grid — 5×2 classic layout on both mobile and desktop */}
                    <div className="rounded-xl border border-[#D8C7A8] bg-[#FFFDF9] p-2.5">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-display text-xs font-bold text-[#2E251C]">
                          我的号码
                        </span>
                        <span className="text-[10px] text-[#735E45]">数字与对应金额</span>
                      </div>
                      <div
                        className={`grid gap-1.5 ${
                          ticket.isFreeCard ? 'grid-cols-3 gap-2' : 'grid-cols-5'
                        }`}
                      >
                        {ticket.myNumbers.map((slot) => {
                          const revealed = revealedZones.has(slot.id);
                          const isLiveMatch =
                            revealed && slot.isMatch && luckyWinningRevealedValues.has(slot.value);
                          return (
                            <div
                              key={slot.id}
                              data-scratch-zone={slot.id}
                              className={`relative flex h-[62px] flex-col items-center justify-center rounded-lg border transition-colors duration-200 ${
                                isLiveMatch
                                  ? 'border-2 border-[#C88F19] bg-[#FFF0BA]'
                                  : 'border-[#DFD2BA] bg-[#FAF6EC]'
                              }`}
                            >
                              {isLiveMatch && (
                                <span className="absolute right-0.5 top-0.5 text-[9px] font-bold leading-none text-[#A61B22]">
                                  中
                                </span>
                              )}
                              <span
                                className={`font-mono-num text-[19px] font-bold leading-none ${
                                  isLiveMatch ? 'text-[#A61B22]' : 'text-[#2B231C]'
                                }`}
                              >
                                {formatTwoDigit(slot.value)}
                              </span>
                              <span
                                className={`font-mono-num mt-1 text-[10px] font-semibold leading-none tracking-tight ${
                                  isLiveMatch ? 'text-[#8C5B00]' : 'text-[#76634C]'
                                }`}
                              >
                                {formatCurrency(slot.prize)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Fortune Match 3x3 */}
                {ticket.kind === 'fortune-match' && (
                  <div className="rounded-xl border border-[#D8C194] bg-[#F8EFE0] p-2.5">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="font-display text-xs font-bold text-[#8E1C22]">
                        九宫祥瑞区
                      </span>
                      <span className="text-[10px] text-[#755F43]">3个相同图案即中奖</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {ticket.cells.map((cell) => {
                        const isLiveWin = fortuneMatchRevealed && cell.isWinningCell;
                        return (
                          <div
                            key={cell.id}
                            data-scratch-zone={cell.id}
                            className={`relative flex h-[80px] flex-col items-center justify-center rounded-lg border transition-colors duration-200 ${
                              isLiveWin
                                ? 'border-2 border-[#C88F19] bg-[#FFF0B8]'
                                : 'border-[#DEC9A2] bg-[#FFFDF8]'
                            }`}
                          >
                            {isLiveWin && (
                              <span className="absolute right-1 top-0.5 text-[9px] font-bold text-[#A61B22]">
                                三同
                              </span>
                            )}
                            <FortuneIcon symbol={cell.symbol} className="h-9 w-9" />
                            <span className="mt-0.5 text-[11px] font-semibold leading-none text-[#3C2D1F]">
                              {cell.label}
                            </span>
                            <span
                              className={`font-mono-num mt-0.5 text-[10px] font-bold leading-none ${
                                isLiveWin ? 'text-[#9F1A20]' : 'text-[#846945]'
                              }`}
                            >
                              {formatCurrency(cell.prize)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. Bonus Multiplier */}
                {ticket.kind === 'bonus-multiplier' && (
                  <div className="flex flex-col gap-2.5">
                    <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#C6D2E3] bg-[#EEF3FA] p-2.5">
                      <div>
                        <div className="mb-1 text-[11px] font-semibold text-[#234170]">幸运号码</div>
                        <div
                          data-scratch-zone="lucky"
                          className="flex h-[54px] items-center justify-center rounded-lg border-2 border-[#A2B6D4] bg-white"
                        >
                          <span className="font-mono-num text-[28px] font-bold text-[#14305E]">
                            {formatTwoDigit(ticket.luckyNumber)}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 text-[11px] font-semibold text-[#8A5B06]">翻倍倍数</div>
                        <div
                          data-scratch-zone="mult"
                          className={`flex h-[54px] items-center justify-center rounded-lg border-2 ${
                            revealedZones.has('mult') && ticket.multiplier >= 5
                              ? 'border-[#C88F19] bg-[#FFF2C4]'
                              : 'border-[#D9BE7D] bg-[#FFFDF5]'
                          }`}
                        >
                          <span
                            className={`font-mono-num text-[28px] font-black ${
                              ticket.multiplier >= 5 ? 'text-[#A81D24]' : 'text-[#8A5B06]'
                            }`}
                          >
                            {ticket.multiplier}X
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#C6D2E3] bg-[#FAFCFF] p-2.5">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-display text-xs font-bold text-[#16305B]">
                          刮奖号码区
                        </span>
                        <span className="text-[10px] text-[#4C6282]">对中或刮出「福」即赢</span>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {ticket.myNumbers.map((slot) => {
                          const revealed = revealedZones.has(slot.id);
                          const isLiveWin =
                            revealed &&
                            slot.isMatch &&
                            (slot.isBonusSymbol || luckyWinningRevealedValues.has(slot.value));
                          return (
                            <div
                              key={slot.id}
                              data-scratch-zone={slot.id}
                              className={`relative flex h-[62px] flex-col items-center justify-center rounded-lg border transition-colors duration-200 ${
                                isLiveWin
                                  ? 'border-2 border-[#C88F19] bg-[#FFF0BA]'
                                  : 'border-[#D2DCEA] bg-white'
                              }`}
                            >
                              {slot.isBonusSymbol ? (
                                <span className="font-display text-[22px] font-black leading-none text-[#B91C24]">
                                  福
                                </span>
                              ) : (
                                <span
                                  className={`font-mono-num text-[21px] font-bold leading-none ${
                                    isLiveWin ? 'text-[#A81D24]' : 'text-[#1E2E4A]'
                                  }`}
                                >
                                  {formatTwoDigit(slot.value)}
                                </span>
                              )}
                              <span
                                className={`font-mono-num mt-1 text-[10px] font-semibold leading-none ${
                                  isLiveWin ? 'text-[#8C5B00]' : 'text-[#5C7090]'
                                }`}
                              >
                                {formatCurrency(slot.prize)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. High-Low Duel */}
                {ticket.kind === 'high-low-duel' && (
                  <div className="rounded-xl border border-[#B5CEBE] bg-[#EEF5F0] p-2.5">
                    <div className="mb-1.5 grid grid-cols-[40px_1fr_1fr_1fr] items-center gap-1.5 text-center text-[10px] font-semibold text-[#21523E]">
                      <span>局</span>
                      <span>我方点数</span>
                      <span>庄家点数</span>
                      <span>奖金</span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {ticket.rows.map((row) => {
                        const myRev = revealedZones.has(`${row.id}-my`);
                        const dealerRev = revealedZones.has(`${row.id}-dealer`);
                        const prizeRev = revealedZones.has(`${row.id}-prize`);
                        const isLiveWin = myRev && dealerRev && row.isWin;
                        return (
                          <div
                            key={row.id}
                            className={`grid grid-cols-[40px_1fr_1fr_1fr] items-center gap-1.5 rounded-lg p-0.5 transition-colors ${
                              isLiveWin ? 'bg-[#FFF0B8]' : ''
                            }`}
                          >
                            <span className="font-mono-num text-center text-[11px] font-bold text-[#2D5E48]">
                              {row.round}
                            </span>
                            <div
                              data-scratch-zone={`${row.id}-my`}
                              className={`flex h-[36px] items-center justify-center rounded-md border ${
                                isLiveWin
                                  ? 'border-2 border-[#C88F19] bg-white'
                                  : 'border-[#B9CFC1] bg-white'
                              }`}
                            >
                              <span
                                className={`font-mono-num text-base font-bold ${
                                  isLiveWin ? 'text-[#A61B22]' : 'text-[#18382B]'
                                }`}
                              >
                                {row.myScore}
                              </span>
                            </div>
                            <div
                              data-scratch-zone={`${row.id}-dealer`}
                              className="flex h-[36px] items-center justify-center rounded-md border border-[#B9CFC1] bg-white"
                            >
                              <span className="font-mono-num text-base font-bold text-[#52695E]">
                                {row.dealerScore}
                              </span>
                            </div>
                            <div
                              data-scratch-zone={`${row.id}-prize`}
                              className={`flex h-[36px] items-center justify-center rounded-md border ${
                                isLiveWin && prizeRev
                                  ? 'border-2 border-[#C88F19] bg-[#FFF4CF]'
                                  : 'border-[#B9CFC1] bg-white'
                              }`}
                            >
                              <span
                                className={`font-mono-num text-xs font-bold ${
                                  isLiveWin ? 'text-[#9F1A20]' : 'text-[#3C5C4E]'
                                }`}
                              >
                                {formatCurrency(row.prize)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </ScratchSurface>

              {/* Micro Ticket Footer */}
              <div className="mt-2.5 flex items-center justify-between border-t border-dashed border-[#CDBB9E] pt-2 text-[10px] text-[#7D6950]">
                <span>虚拟娱乐模拟</span>
                <span className="font-mono-num">{ticket.serialNumber}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Thumb Action Row */}
        <div className="flex items-center gap-2.5">
          {!isSettled ? (
            <>
              <button
                type="button"
                onClick={onRevealAll}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78]"
              >
                <Wand2 className="h-4 w-4" />
                <span>一键刮开</span>
              </button>
              {hasMultiple && !packStats.allPackDone && (
                <button
                  type="button"
                  onClick={onRevealWholePack}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#E5B85C]/45 bg-[#E5B85C]/12 px-4 py-2 text-xs font-semibold text-[#F7DC98] transition-colors hover:bg-[#E5B85C]/22"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  <span>刮开整包</span>
                </button>
              )}
            </>
          ) : hasMultiple && nextUnscratchedIdx !== -1 ? (
            <>
              <button
                type="button"
                onClick={() => onSwitchCard(nextUnscratchedIdx)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78]"
              >
                <span>下一张（第 {nextUnscratchedIdx + 1} 张）</span>
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onRevealWholePack}
                className="inline-flex min-h-[44px] items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#E5B85C]/45 bg-[#E5B85C]/12 px-3.5 py-2 text-xs font-semibold text-[#F7DC98] transition-colors hover:bg-[#E5B85C]/22"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>刮开剩余</span>
              </button>
            </>
          ) : definition.isFree ? (
            isLowBalance ? (
              <button
                type="button"
                onClick={onOpenFreeCard}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78]"
              >
                <Gift className="h-4 w-4" />
                <span>再刮免费卡</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onBackToGallery}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78]"
              >
                金币够了！返回选票
              </button>
            )
          ) : canAffordSamePack ? (
            <button
              type="button"
              onClick={() => onBuyAnother(definition.id, pack.requestedCount)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>
                再来{pack.isFullBook ? '整套20张' : `${pack.requestedCount}张`}（
                {formatCurrency(pack.totalCost)}）
              </span>
            </button>
          ) : isLowBalance ? (
            <button
              type="button"
              onClick={onOpenFreeCard}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78]"
            >
              <Gift className="h-4 w-4" />
              <span>金币不足，去刮免费卡</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onBackToGallery}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78]"
            >
              返回选票大厅
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
