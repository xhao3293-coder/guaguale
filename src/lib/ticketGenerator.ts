import {
  ActivePack,
  BonusMultiplierTicketData,
  DuelRow,
  FortuneCell,
  FortuneMatchTicketData,
  FortuneSymbolKey,
  GeneratedTicket,
  HighLowDuelTicketData,
  LuckyNumbersTicketData,
  NumberSlot,
  PackCardEntry,
  TicketTypeId,
  WinTier,
} from '../types/ticket';
import { getTicketDefinition, PACK_FULL_SIZE } from '../data/ticketCatalog';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeSerial(prefix: string): string {
  const year = new Date().getFullYear();
  const partA = randInt(1000, 9999);
  const partB = randInt(1000, 9999);
  return `${prefix}-${year}-${partA}${partB}`;
}

function pickUniqueNumbers(
  count: number,
  min: number,
  max: number,
  exclude: Set<number> = new Set()
): number[] {
  const pool: number[] = [];
  for (let n = min; n <= max; n++) {
    if (!exclude.has(n)) pool.push(n);
  }
  return shuffle(pool).slice(0, count);
}

/** Format 2-digit lottery number e.g. 07 */
export function formatTwoDigit(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/** Format RMB currency with tabular commas */
export function formatCurrency(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN')}`;
}

const DECOY_PRIZES_10 = [10, 20, 30, 50, 100, 200, 500, 1000, 5000, 10000] as const;

function buildLuckyNumbers(forcedMatchPlan?: number[]): LuckyNumbersTicketData {
  const winNums = pickUniqueNumbers(2, 1, 49);
  const winSet = new Set(winNums);

  let matchPlan: number[] = [];
  if (forcedMatchPlan !== undefined) {
    matchPlan = forcedMatchPlan;
  } else {
    // Truly random win odds with occasional ultra-high mega jackpot
    const roll = Math.random();
    if (roll < 0.018) {
      // Mega rare huge win!
      matchPlan = [pick([5000, 10000])];
    } else if (roll < 0.045) {
      matchPlan = [pick([500, 1000])];
    } else if (roll < 0.11) {
      matchPlan = Math.random() < 0.45 ? [50, 50] : [pick([100, 200])];
    } else if (roll < 0.25) {
      matchPlan = pick([[20], [30], [50], [10, 20]]);
    } else if (roll < 0.42) {
      matchPlan = pick([[10], [10, 10]]);
    }
  }

  const losingCount = 10 - matchPlan.length;
  const losingNumbers = pickUniqueNumbers(losingCount, 1, 49, winSet);

  const slots: NumberSlot[] = [];
  matchPlan.forEach((prize, idx) => {
    slots.push({
      id: `match-${idx}`,
      value: pick(winNums),
      prize,
      isMatch: true,
    });
  });
  losingNumbers.forEach((val, idx) => {
    slots.push({
      id: `miss-${idx}`,
      value: val,
      prize: pick(DECOY_PRIZES_10),
      isMatch: false,
    });
  });

  const shuffledSlots = shuffle(slots).map((slot, index) => ({
    ...slot,
    id: `my-${index}`,
  }));

  const totalWin = shuffledSlots.reduce((acc, s) => acc + (s.isMatch ? s.prize : 0), 0);
  return {
    kind: 'lucky-numbers',
    serialNumber: makeSerial('LN'),
    winningNumbers: winNums.map((value, idx) => ({ id: `win-${idx}`, value })),
    myNumbers: shuffledSlots,
    totalWin,
  };
}

/** Free relief scratch card: medium win probability (~58%), modest low prizes (¥5–¥30) */
export function generateFreeLuckyTicket(): LuckyNumbersTicketData {
  const winNum = randInt(1, 30);
  const roll = Math.random();
  let matchPrize = 0;

  if (roll < 0.58) {
    // Medium win chance, capped modest rewards
    const prizeRoll = Math.random();
    if (prizeRoll < 0.08) matchPrize = 30;
    else if (prizeRoll < 0.25) matchPrize = 20;
    else if (prizeRoll < 0.55) matchPrize = 10;
    else matchPrize = 5;
  }

  const decoyPrizes = [5, 10, 15, 20, 30] as const;
  const losingCount = matchPrize > 0 ? 5 : 6;
  const losingNums = pickUniqueNumbers(losingCount, 1, 30, new Set([winNum]));

  const slots: NumberSlot[] = [];
  if (matchPrize > 0) {
    slots.push({
      id: 'free-win',
      value: winNum,
      prize: matchPrize,
      isMatch: true,
    });
  }
  losingNums.forEach((val, idx) => {
    slots.push({
      id: `free-miss-${idx}`,
      value: val,
      prize: pick(decoyPrizes),
      isMatch: false,
    });
  });

  const shuffled = shuffle(slots).map((s, idx) => ({ ...s, id: `my-${idx}` }));
  return {
    kind: 'lucky-numbers',
    serialNumber: makeSerial('FR'),
    winningNumbers: [{ id: 'win-0', value: winNum }],
    myNumbers: shuffled,
    totalWin: matchPrize,
    isFreeCard: true,
  };
}

const FORTUNE_SYMBOLS: {
  key: FortuneSymbolKey;
  label: string;
  prize: number;
  weight: number;
}[] = [
  { key: 'fu', label: '福字', prize: 25000, weight: 0.02 },
  { key: 'ruyi', label: '如意', prize: 2000, weight: 0.04 },
  { key: 'koi', label: '锦鲤', prize: 500, weight: 0.09 },
  { key: 'ingot', label: '元宝', prize: 200, weight: 0.16 },
  { key: 'envelope', label: '红包', prize: 100, weight: 0.22 },
  { key: 'lantern', label: '灯笼', prize: 50, weight: 0.24 },
  { key: 'coin', label: '铜钱', prize: 20, weight: 0.23 },
];

function pickWeightedFortuneSymbol() {
  const total = FORTUNE_SYMBOLS.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * total;
  for (const sym of FORTUNE_SYMBOLS) {
    r -= sym.weight;
    if (r <= 0) return sym;
  }
  return FORTUNE_SYMBOLS[FORTUNE_SYMBOLS.length - 1];
}

function buildFortuneMatch(forcedSymbolKey?: FortuneSymbolKey | 'none'): FortuneMatchTicketData {
  const isWin =
    forcedSymbolKey === undefined
      ? Math.random() < 0.4
      : forcedSymbolKey !== 'none';

  let cells: FortuneCell[] = [];
  let matchedSymbol: FortuneSymbolKey | null = null;
  let matchedLabel: string | null = null;
  let totalWin = 0;

  if (isWin) {
    const target =
      forcedSymbolKey && forcedSymbolKey !== 'none'
        ? FORTUNE_SYMBOLS.find((s) => s.key === forcedSymbolKey) ?? FORTUNE_SYMBOLS[3]
        : pickWeightedFortuneSymbol();
    matchedSymbol = target.key;
    matchedLabel = target.label;
    totalWin = target.prize;

    const chosen: typeof FORTUNE_SYMBOLS[number][] = [target, target, target];
    const others = FORTUNE_SYMBOLS.filter((s) => s.key !== target.key);
    const counts = new Map<FortuneSymbolKey, number>();

    while (chosen.length < 9) {
      const candidate = pick(others);
      const c = counts.get(candidate.key) ?? 0;
      if (c < 2) {
        chosen.push(candidate);
        counts.set(candidate.key, c + 1);
      }
    }

    cells = shuffle(chosen).map((item, idx) => ({
      id: `fc-${idx}`,
      symbol: item.key,
      label: item.label,
      prize: item.prize,
      isWinningCell: item.key === target.key,
    }));
  } else {
    const chosen: typeof FORTUNE_SYMBOLS[number][] = [];
    const counts = new Map<FortuneSymbolKey, number>();
    const nearMisses = shuffle([...FORTUNE_SYMBOLS]).slice(0, 3);
    nearMisses.forEach((s) => {
      chosen.push(s, s);
      counts.set(s.key, 2);
    });
    while (chosen.length < 9) {
      const candidate = pick(FORTUNE_SYMBOLS);
      const c = counts.get(candidate.key) ?? 0;
      if (c < 2) {
        chosen.push(candidate);
        counts.set(candidate.key, c + 1);
      }
    }
    cells = shuffle(chosen).map((item, idx) => ({
      id: `fc-${idx}`,
      symbol: item.key,
      label: item.label,
      prize: item.prize,
      isWinningCell: false,
    }));
  }

  return {
    kind: 'fortune-match',
    serialNumber: makeSerial('FM'),
    cells,
    matchedSymbol,
    matchedLabel,
    totalWin,
  };
}

const DECOY_PRIZES_30 = [20, 30, 50, 100, 200, 500, 1000, 5000] as const;

function buildBonusMultiplier(
  forced?: { multiplier: 1 | 2 | 5 | 10; matchDefs: { prize: number; bonusSymbol: boolean }[] }
): BonusMultiplierTicketData {
  const luckyNumber = randInt(1, 36);
  let multiplier: 1 | 2 | 5 | 10;
  let matchDefs: { prize: number; bonusSymbol: boolean }[] = [];

  if (forced) {
    multiplier = forced.multiplier;
    matchDefs = forced.matchDefs;
  } else {
    const multRoll = Math.random();
    multiplier =
      multRoll < 0.08 ? 10 : multRoll < 0.26 ? 5 : multRoll < 0.62 ? 2 : 1;

    const roll = Math.random();
    if (roll < 0.02) {
      // Mega rare ultra-high multiplier win!
      multiplier = 10;
      matchDefs = [{ prize: pick([1000, 5000]), bonusSymbol: true }];
    } else if (roll < 0.06) {
      matchDefs = [{ prize: pick([100, 200]), bonusSymbol: Math.random() < 0.4 }];
    } else if (roll < 0.42) {
      matchDefs =
        multiplier === 10
          ? [{ prize: pick([20, 30, 50]), bonusSymbol: Math.random() < 0.35 }]
          : Math.random() < 0.35
            ? [
                { prize: 20, bonusSymbol: false },
                { prize: 30, bonusSymbol: Math.random() < 0.25 },
              ]
            : [{ prize: pick([20, 30, 50]), bonusSymbol: Math.random() < 0.3 }];
    }
  }

  const losingCount = 8 - matchDefs.length;
  const losingNums = pickUniqueNumbers(losingCount, 1, 36, new Set([luckyNumber]));

  const slots: NumberSlot[] = [];
  matchDefs.forEach((def, idx) => {
    slots.push({
      id: `bm-win-${idx}`,
      value: luckyNumber,
      prize: def.prize,
      isMatch: true,
      isBonusSymbol: def.bonusSymbol,
    });
  });

  losingNums.forEach((val, idx) => {
    slots.push({
      id: `bm-miss-${idx}`,
      value: val,
      prize: pick(DECOY_PRIZES_30),
      isMatch: false,
    });
  });

  const shuffled = shuffle(slots).map((s, idx) => ({ ...s, id: `bm-${idx}` }));
  const baseWin = shuffled.reduce((sum, s) => sum + (s.isMatch ? s.prize : 0), 0);
  return {
    kind: 'bonus-multiplier',
    serialNumber: makeSerial('BM'),
    luckyNumber,
    multiplier,
    myNumbers: shuffled,
    baseWin,
    totalWin: baseWin * multiplier,
  };
}

const DECOY_PRIZES_50 = [50, 100, 200, 500, 1000, 5000, 10000] as const;

function buildHighLowDuel(forcedPrizes?: number[]): HighLowDuelTicketData {
  let winPrizes: number[] = [];
  if (forcedPrizes !== undefined) {
    winPrizes = forcedPrizes;
  } else {
    const roll = Math.random();
    if (roll < 0.02) {
      // Mega rare huge win!
      winPrizes = [pick([10000, 50000])];
    } else if (roll < 0.06) {
      winPrizes = [pick([1000, 2000])];
    } else if (roll < 0.42) {
      const count = Math.random() < 0.14 ? 3 : Math.random() < 0.4 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        winPrizes.push(Math.random() < 0.22 ? pick([200, 500]) : pick([50, 100]));
      }
    }
  }

  const winIndices = shuffle([0, 1, 2, 3, 4, 5]).slice(0, Math.min(6, winPrizes.length));
  const winMap = new Map<number, number>();
  winIndices.forEach((idx, i) => {
    winMap.set(idx, winPrizes[i]);
  });

  const rows: DuelRow[] = [];
  for (let i = 0; i < 6; i++) {
    const prize = winMap.get(i);
    if (prize !== undefined) {
      const dealerScore = randInt(2, 10);
      const myScore = randInt(dealerScore + 1, 13);
      rows.push({
        id: `duel-${i}`,
        round: i + 1,
        myScore,
        dealerScore,
        prize,
        isWin: true,
      });
    } else {
      const isTie = Math.random() < 0.18;
      const dealerScore = randInt(4, 13);
      const myScore = isTie ? dealerScore : randInt(1, dealerScore - 1);
      rows.push({
        id: `duel-${i}`,
        round: i + 1,
        myScore,
        dealerScore,
        prize: pick(DECOY_PRIZES_50),
        isWin: false,
      });
    }
  }

  const totalWin = rows.reduce((sum, r) => sum + (r.isWin ? r.prize : 0), 0);
  return {
    kind: 'high-low-duel',
    serialNumber: makeSerial('HD'),
    rows,
    totalWin,
  };
}

export function generateTicket(typeId: TicketTypeId): GeneratedTicket {
  switch (typeId) {
    case 'free-lucky':
      return generateFreeLuckyTicket();
    case 'lucky-numbers':
      return buildLuckyNumbers();
    case 'fortune-match':
      return buildFortuneMatch();
    case 'bonus-multiplier':
      return buildBonusMultiplier();
    case 'high-low-duel':
      return buildHighLowDuel();
  }
}

/** Build a guaranteed winning filler ticket for full 20-card packs to meet >= 50% face value return */
function buildGuaranteedBoosterTicket(typeId: TicketTypeId, needed: number): GeneratedTicket {
  if (typeId === 'lucky-numbers') {
    if (needed >= 100) return buildLuckyNumbers([100]);
    if (needed >= 50) return buildLuckyNumbers([50]);
    if (needed >= 30) return buildLuckyNumbers([30]);
    return buildLuckyNumbers([pick([20, 30])]);
  }
  if (typeId === 'fortune-match') {
    if (needed >= 200) return buildFortuneMatch('ingot');
    if (needed >= 100) return buildFortuneMatch('envelope');
    if (needed >= 50) return buildFortuneMatch('lantern');
    return buildFortuneMatch(pick(['lantern', 'envelope']));
  }
  if (typeId === 'bonus-multiplier') {
    if (needed >= 200) {
      return buildBonusMultiplier({
        multiplier: 5,
        matchDefs: [{ prize: 50, bonusSymbol: Math.random() < 0.4 }],
      });
    }
    if (needed >= 100) {
      return buildBonusMultiplier({
        multiplier: 2,
        matchDefs: [{ prize: 50, bonusSymbol: false }],
      });
    }
    return buildBonusMultiplier({
      multiplier: 2,
      matchDefs: [{ prize: 30, bonusSymbol: Math.random() < 0.4 }],
    });
  }
  if (typeId === 'high-low-duel') {
    if (needed >= 500) return buildHighLowDuel([500]);
    if (needed >= 200) return buildHighLowDuel([200]);
    if (needed >= 100) return buildHighLowDuel([100]);
    return buildHighLowDuel([pick([100, 200])]);
  }
  return generateFreeLuckyTicket();
}

/**
 * Generates a pack of 1..20 cards.
 * When count === 20 (a complete set/book), the total payout across the 20 cards
 * is guaranteed to reach at least 50% of the total face value (totalCost * 0.5).
 */
export function generateTicketPack(typeId: TicketTypeId, count: number): ActivePack {
  const def = getTicketDefinition(typeId);
  const clampedCount = def.isFree ? 1 : Math.max(1, Math.min(PACK_FULL_SIZE, Math.round(count)));
  const isFullBook = !def.isFree && clampedCount === PACK_FULL_SIZE;
  const totalCost = def.price * clampedCount;
  const guaranteedMinWin = isFullBook ? Math.ceil(totalCost * 0.5) : 0;

  let tickets: GeneratedTicket[] = Array.from({ length: clampedCount }, () =>
    generateTicket(typeId)
  );

  // Occasionally ensure an exciting huge win shows up in full packs too (~28% chance)
  if (isFullBook && tickets.every((t) => t.totalWin < def.price * 20) && Math.random() < 0.28) {
    const luckyIdx = randInt(0, clampedCount - 1);
    if (typeId === 'lucky-numbers') tickets[luckyIdx] = buildLuckyNumbers([pick([500, 1000, 5000])]);
    else if (typeId === 'fortune-match') tickets[luckyIdx] = buildFortuneMatch(pick(['koi', 'ruyi']));
    else if (typeId === 'bonus-multiplier') {
      tickets[luckyIdx] = buildBonusMultiplier({
        multiplier: 10,
        matchDefs: [{ prize: pick([100, 200, 500]), bonusSymbol: true }],
      });
    } else if (typeId === 'high-low-duel') {
      tickets[luckyIdx] = buildHighLowDuel([pick([1000, 2000, 5000])]);
    }
  }

  // Enforce the exact >= 50% book return guarantee using genuine winning cards
  if (isFullBook) {
    let totalWin = tickets.reduce((s, t) => s + t.totalWin, 0);
    let attempts = 0;
    while (totalWin < guaranteedMinWin && attempts < 20) {
      attempts++;
      const deficit = guaranteedMinWin - totalWin;
      // Pick a losing card to upgrade into a real winning card
      const losingIndices = tickets
        .map((t, i) => (t.totalWin === 0 ? i : -1))
        .filter((i) => i >= 0);
      const replaceIdx =
        losingIndices.length > 0
          ? pick(losingIndices)
          : tickets.reduce((minI, cur, i, arr) => (cur.totalWin < arr[minI].totalWin ? i : minI), 0);

      const previousWin = tickets[replaceIdx].totalWin;
      const booster = buildGuaranteedBoosterTicket(typeId, Math.max(deficit, def.price * 2));
      if (booster.totalWin > previousWin) {
        tickets[replaceIdx] = booster;
        totalWin = totalWin - previousWin + booster.totalWin;
      }
    }
    // Final shuffle so guaranteed winners are randomly distributed across the 20-card book!
    tickets = shuffle(tickets);
  }

  const packId = `pack-${typeId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const cards: PackCardEntry[] = tickets.map((ticket, index) => ({
    instanceId: `${packId}-card-${index}`,
    indexInPack: index,
    ticket,
    revealedZones: new Set<string>(),
    isSettled: false,
    hasScratchStarted: false,
  }));

  return {
    packId,
    typeId,
    requestedCount: clampedCount,
    totalCost,
    isFullBook,
    guaranteedMinWin,
    isTornOpen: false,
    currentIndex: 0,
    cards,
  };
}

export function getWinTier(winAmount: number, cost: number): WinTier {
  if (winAmount <= 0) return 'none';
  if (cost <= 0) {
    // Free card never triggers mega fireworks
    return winAmount >= 20 ? 'big' : 'small';
  }
  const ratio = winAmount / cost;
  if (ratio >= 80 || winAmount >= 5000) return 'mega';
  if (ratio >= 20 || winAmount >= 1000) return 'jackpot';
  if (ratio >= 5 || winAmount >= 200) return 'big';
  return 'small';
}
