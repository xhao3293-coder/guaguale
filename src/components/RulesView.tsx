import React from 'react';
import { FREE_TICKET_DEFINITION, TICKET_CATALOG } from '../data/ticketCatalog';
import { TicketTypeId } from '../types/ticket';
import { formatCurrency } from '../lib/ticketGenerator';

interface RulesViewProps {
  onSelectTicket: (typeId: TicketTypeId) => void;
}

export const RulesView: React.FC<RulesViewProps> = ({ onSelectTicket }) => {
  const allDefs = [...TICKET_CATALOG, FREE_TICKET_DEFINITION];

  return (
    <div className="mx-auto w-full max-w-[920px] px-4 pb-16 pt-8 sm:px-6">
      <div className="border-b border-white/10 pb-6">
        <h1 className="font-display text-3xl font-black text-[#FFF7E2]">玩法说明</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#BACBC2]">
          每种付费刮刮乐每套共 20 张卡片，可自选数量购买并亲手撕开包装袋；一次买满整套 20 张保底返奖不低于面额总和的一半。当金币不足购买任何卡片时，可免费领取公益体验卡。
        </p>
      </div>

      <div className="mt-6 flex flex-col divide-y divide-white/10">
        {allDefs.map((item, idx) => (
          <section key={item.id} className="grid grid-cols-1 gap-6 py-7 md:grid-cols-[240px_1fr]">
            <div>
              <div className="text-xs text-[#A6BAAF]">
                0{idx + 1}. 面值 ¥{item.price}
              </div>
              <h2 className="font-display mt-1 text-2xl font-bold text-[#FFF6E0]">
                {item.name}
              </h2>
              <div className="font-mono-num mt-1.5 text-sm font-semibold text-[#F5D680]">
                最高奖金 {formatCurrency(item.maxPrize)}
              </div>
              <button
                type="button"
                onClick={() => onSelectTicket(item.id)}
                className="mt-4 inline-flex min-h-[36px] items-center rounded-lg border border-[#E5B85C]/45 px-3.5 py-1.5 text-xs font-semibold text-[#F7DC98] transition-colors hover:bg-[#E5B85C]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C]"
              >
                去刮这一款
              </button>
            </div>
            <div className="flex flex-col justify-center">
              <ul className="flex flex-col gap-2 text-sm leading-relaxed text-[#D8E1DB]">
                {item.detailedRules.map((rule, rIdx) => (
                  <li key={rIdx} className="flex gap-2.5">
                    <span className="font-mono-num text-[#E5B85C]">{rIdx + 1}.</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
