import React from 'react';
import { Trash2 } from 'lucide-react';
import { PlayerStats, ScratchRecord } from '../types/ticket';
import { formatCurrency } from '../lib/ticketGenerator';

interface HistoryViewProps {
  stats: PlayerStats;
  history: ScratchRecord[];
  onClearHistory: () => void;
  onGoPlay: () => void;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  stats,
  history,
  onClearHistory,
  onGoPlay,
}) => {
  const net = stats.totalWon - stats.totalSpent;
  const winRate =
    stats.totalScratched > 0
      ? Math.round((stats.totalWins / stats.totalScratched) * 100)
      : 0;

  return (
    <div className="mx-auto w-full max-w-[960px] px-4 pb-16 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-display text-3xl font-black text-[#FFF7E2]">刮奖记录</h1>
          <p className="mt-2 text-sm text-[#BACBC2]">
            所有数据仅保存在您的当前浏览器中，用于记录娱乐战绩。
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#D6D0C4] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>清空记录</span>
          </button>
        )}
      </div>

      {/* Stat row */}
      <div className="grid grid-cols-2 gap-6 border-b border-white/10 py-6 sm:grid-cols-5">
        <div>
          <div className="text-xs text-[#9EB5A9]">刮开总数</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-[#F7F2E7]">
            {stats.totalScratched}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9EB5A9]">中奖次数</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-[#F7F2E7]">
            {stats.totalWins}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9EB5A9]">中奖率</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-[#F7F2E7]">
            {winRate}%
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9EB5A9]">最高单张</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-[#F5D680]">
            {formatCurrency(stats.biggestWin)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9EB5A9]">净盈亏</div>
          <div
            className={`font-mono-num mt-1 text-xl font-bold ${
              net > 0 ? 'text-[#F5D680]' : net < 0 ? 'text-[#E3A09C]' : 'text-[#F7F2E7]'
            }`}
          >
            {net > 0 ? '+' : ''}
            {formatCurrency(net)}
          </div>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="py-20 text-center">
          <div className="font-display text-xl font-bold text-[#ECE4D2]">暂时还没有刮奖记录</div>
          <p className="mt-2 text-sm text-[#A9BCB2]">去选票大厅挑一张刮刮乐试试手气吧。</p>
          <button
            type="button"
            onClick={onGoPlay}
            className="mt-6 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#E5B85C] px-6 py-2 text-sm font-bold text-[#1D1506] transition-colors hover:bg-[#F2CB78]"
          >
            前往选票大厅
          </button>
        </div>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[580px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#9EB5A9]">
                <th className="py-3 font-medium">卡片类型</th>
                <th className="py-3 font-medium">票号</th>
                <th className="py-3 font-medium">结果摘要</th>
                <th className="py-3 text-right font-medium">面值</th>
                <th className="py-3 text-right font-medium">奖金</th>
                <th className="py-3 text-right font-medium">时间</th>
              </tr>
            </thead>
            <tbody>
              {history.map((rec) => (
                <tr key={rec.id} className="border-b border-white/5 transition-colors hover:bg-white/[0.03]">
                  <td className="py-3.5 font-medium text-[#F5EFE2]">{rec.ticketName}</td>
                  <td className="font-mono-num py-3.5 text-xs text-[#A5B8AE]">
                    {rec.serialNumber}
                  </td>
                  <td className="py-3.5 text-xs text-[#CBD7D0]">{rec.summary}</td>
                  <td className="font-mono-num py-3.5 text-right text-[#CBD7D0]">
                    ¥{rec.cost}
                  </td>
                  <td
                    className={`font-mono-num py-3.5 text-right font-bold ${
                      rec.winAmount > 0 ? 'text-[#F6D57C]' : 'text-[#8FA59A]'
                    }`}
                  >
                    {rec.winAmount > 0 ? `+${formatCurrency(rec.winAmount)}` : '未中奖'}
                  </td>
                  <td className="font-mono-num py-3.5 text-right text-xs text-[#96ACA0]">
                    {formatTime(rec.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
