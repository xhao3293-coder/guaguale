import React, { useState } from 'react';
import { ArrowRight, Coins, Gift, Minus, Plus } from 'lucide-react';
import {
  FREE_TICKET_DEFINITION,
  MIN_PAID_PRICE,
  PACK_FULL_SIZE,
  TICKET_CATALOG,
} from '../data/ticketCatalog';
import { PlayerStats, TicketDefinition, TicketTypeId } from '../types/ticket';
import { formatCurrency } from '../lib/ticketGenerator';

interface TicketGalleryProps {
  balance: number;
  stats: PlayerStats;
  onBuyPack: (typeId: TicketTypeId, quantity: number) => void;
  onOpenFreeCard: () => void;
  onRefillBalance: () => void;
}

const PRESET_COUNTS = [1, 5, 10, 20] as const;

const TicketPreviewCard: React.FC<{
  item: TicketDefinition;
  balance: number;
  onBuy: (quantity: number) => void;
  onOpenFreeCard: () => void;
}> = ({ item, balance, onBuy, onOpenFreeCard }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [quantity, setQuantity] = useState<number>(1);

  const totalCost = item.price * quantity;
  const isFullBook = quantity === PACK_FULL_SIZE;
  const minGuarantee = isFullBook ? Math.ceil(totalCost * 0.5) : 0;
  const canAfford = balance >= totalCost;
  const cannotAffordSingle = balance < item.price;

  const setClamped = (val: number) => {
    setQuantity(Math.max(1, Math.min(PACK_FULL_SIZE, val)));
  };

  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#15382E] shadow-[0_14px_34px_rgba(0,0,0,0.34)] transition-transform duration-200 hover:-translate-y-0.5">
      {/* Artwork Banner */}
      <div
        className={`relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br ${item.surfaceClass}`}
      >
        {!imgFailed && (
          <img
            src={item.artworkUrl}
            alt={item.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover object-center ${item.imageScaleClass ?? ''} transition-transform duration-500 group-hover:scale-[1.2]`}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/30 to-transparent" />

        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2">
          <div>
            <div className="text-xs text-[#F3DFB1]/90">{item.badgeText}</div>
            <h2 className="font-display mt-0.5 text-2xl font-black text-[#FFF7E2]">
              {item.name}
            </h2>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-[#E9DEC8]/80">最高奖金</div>
            <div className="font-mono-num text-base font-bold text-[#F7D77F]">
              {formatCurrency(item.maxPrize)}
            </div>
          </div>
        </div>
      </div>

      {/* Body Details & Quantity Picker */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#C7C1B2]">
            <span>{item.subtitle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">单价 ¥{item.price}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#E7E2D6]">{item.shortRule}</p>

          {/* Quantity selector */}
          <div className="mt-4 border-t border-white/10 pt-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#B8C7BF]">选择数量（1–20张）</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setClamped(quantity - 1)}
                  disabled={quantity <= 1}
                  aria-label="减少一张"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-black/20 text-[#EFE7D5] transition-colors hover:bg-white/10 disabled:opacity-35"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono-num min-w-[36px] text-center text-sm font-bold text-[#FFF7E2]">
                  {quantity}张
                </span>
                <button
                  type="button"
                  onClick={() => setClamped(quantity + 1)}
                  disabled={quantity >= PACK_FULL_SIZE}
                  aria-label="增加一张"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-black/20 text-[#EFE7D5] transition-colors hover:bg-white/10 disabled:opacity-35"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {PRESET_COUNTS.map((preset) => {
                const active = quantity === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuantity(preset)}
                    className={`whitespace-nowrap rounded-lg py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C] ${
                      active
                        ? 'bg-[#E5B85C] text-[#1D1506] font-bold'
                        : 'bg-black/25 text-[#CBD7D0] hover:bg-white/10'
                    }`}
                  >
                    {preset === 20 ? '整套20张' : `${preset}张`}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 min-h-[18px] text-[11px]">
              {isFullBook ? (
                <span className="text-[#F5D680]">
                  整套保底返奖不低于 {formatCurrency(minGuarantee)}（面额总和一半）
                </span>
              ) : (
                <span className="text-[#9AB1A6]">
                  中奖概率随机 · 选满整套 20 张可享半额保底返奖
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Buy / Free Action Footer */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div>
            <div className="text-[11px] text-[#9FB5AA]">合计应付</div>
            <div className="font-mono-num text-xl font-bold text-[#F5D680]">
              {formatCurrency(totalCost)}
            </div>
          </div>

          {canAfford ? (
            <button
              type="button"
              onClick={() => onBuy(quantity)}
              className="foil-shimmer inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7DE95]"
            >
              <span>{isFullBook ? '拆整套封装' : '购买并拆袋'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : balance < MIN_PAID_PRICE ? (
            <button
              type="button"
              onClick={onOpenFreeCard}
              className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E5B85C]/45 bg-[#E5B85C]/15 px-3.5 py-2 text-xs font-semibold text-[#F7DC98] transition-colors hover:bg-[#E5B85C]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C]"
            >
              <Gift className="h-3.5 w-3.5" />
              <span>刮免费卡赚金币</span>
            </button>
          ) : cannotAffordSingle ? (
            <span className="whitespace-nowrap rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-[#C2B8A6]">
              金币不足 ¥{item.price}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, Math.floor(balance / item.price)))}
              className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E5B85C]/40 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F7DC98] transition-colors hover:bg-white/10"
            >
              <span>改为可买 {Math.max(1, Math.floor(balance / item.price))} 张</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const TicketGallery: React.FC<TicketGalleryProps> = ({
  balance,
  stats,
  onBuyPack,
  onOpenFreeCard,
  onRefillBalance,
}) => {
  const winRate =
    stats.totalScratched > 0
      ? Math.round((stats.totalWins / stats.totalScratched) * 100)
      : 0;

  const isLowBalance = balance < MIN_PAID_PRICE;

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 pb-16 pt-8 sm:px-6">
      {/* Compact Hero + Wallet Bar */}
      <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
        <div className="max-w-xl">
          <h1 className="font-display text-balance text-3xl font-black tracking-tight text-[#FFF7E2] sm:text-[42px] sm:leading-[1.15]">
            挑选心仪刮刮乐，撕开包装碰好运
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#C6D4CC] sm:text-[15px]">
            每种玩法每套共 20 张卡片，可自选数量购买并亲手撕开塑封包装袋；选满整套 20 张享面额一半保底返奖，还有机会刮出超级巨奖。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 md:justify-end">
          <div>
            <div className="text-xs text-[#9EB5A9]">当前金币</div>
            <div className="font-mono-num mt-0.5 text-2xl font-bold text-[#F5D680]">
              {formatCurrency(balance)}
            </div>
          </div>
          {isLowBalance ? (
            <button
              type="button"
              onClick={onOpenFreeCard}
              className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#E5B85C] px-4 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7DE95]"
            >
              <Gift className="h-4 w-4" />
              <span>刮免费体验卡</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRefillBalance}
              className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E5B85C]/45 bg-[#E5B85C]/12 px-4 py-2 text-sm font-semibold text-[#F7DC98] transition-colors hover:bg-[#E5B85C]/22 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C]"
            >
              <Coins className="h-4 w-4" />
              <span>领取体验金 +¥500</span>
            </button>
          )}
        </div>
      </div>

      {/* Prominent Free Scratch Card Entry when coins cannot afford any paid card */}
      {isLowBalance && (
        <div className="animate-float-up mt-7 flex flex-col justify-between gap-4 rounded-2xl border border-[#E5B85C]/50 bg-gradient-to-r from-[#1A513F] via-[#1D5B47] to-[#143D30] p-6 sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-semibold text-[#F5D680]">
              金币不足 ¥{MIN_PAID_PRICE} · 专属免费补给
            </div>
            <h2 className="font-display mt-1 text-2xl font-black text-[#FFF7E2]">
              {FREE_TICKET_DEFINITION.name}
            </h2>
            <p className="mt-1.5 text-sm text-[#D5E3DC]">
              {FREE_TICKET_DEFINITION.shortRule} 奖金范围 {FREE_TICKET_DEFINITION.prizeTiers}。
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenFreeCard}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#E5B85C] px-5 py-2.5 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7DE95]"
            >
              <Gift className="h-4 w-4" />
              <span>免费拆袋刮一张</span>
            </button>
            <button
              type="button"
              onClick={onRefillBalance}
              className="inline-flex min-h-[46px] items-center justify-center whitespace-nowrap rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-[#EFE7D5] transition-colors hover:bg-white/10"
            >
              直接补充 ¥500
            </button>
          </div>
        </div>
      )}

      {/* Four Scratch-Off Ticket Pack Cards */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {TICKET_CATALOG.map((item) => (
          <TicketPreviewCard
            key={item.id}
            item={item}
            balance={balance}
            onBuy={(qty) => onBuyPack(item.id, qty)}
            onOpenFreeCard={onOpenFreeCard}
          />
        ))}
      </div>

      {/* Clean unboxed summary strip */}
      <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-6 sm:grid-cols-4">
        <div>
          <div className="text-xs text-[#9EB5A9]">累计刮开</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-[#F6F1E5]">
            {stats.totalScratched} <span className="text-xs font-normal text-[#9EB5A9]">张</span>
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9EB5A9]">中奖率</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-[#F6F1E5]">
            {winRate}%
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9EB5A9]">累计奖金</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-[#F5D680]">
            {formatCurrency(stats.totalWon)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9EB5A9]">最高单张</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-[#F5D680]">
            {formatCurrency(stats.biggestWin)}
          </div>
        </div>
      </div>
    </div>
  );
};
