export type PaidTicketTypeId =
  | 'lucky-numbers'
  | 'fortune-match'
  | 'bonus-multiplier'
  | 'high-low-duel';

export type TicketTypeId = PaidTicketTypeId | 'free-lucky';

export type FoilPalette = 'silver' | 'gold' | 'sapphire-silver' | 'bronze';

export type BrushSizeId = 'small' | 'medium' | 'large';

export type WinTier = 'none' | 'small' | 'big' | 'jackpot' | 'mega';

export interface TicketDefinition {
  id: TicketTypeId;
  name: string;
  subtitle: string;
  shortRule: string;
  detailedRules: string[];
  price: number;
  maxPrize: number;
  prizeTiers: string;
  artworkUrl: string;
  foilPalette: FoilPalette;
  accentHex: string;
  surfaceClass: string;
  badgeText: string;
  imageScaleClass?: string;
  isFree?: boolean;
  packSize: number;
}

export interface NumberSlot {
  id: string;
  value: number;
  prize: number;
  isMatch: boolean;
  isBonusSymbol?: boolean;
}

export interface LuckyNumbersTicketData {
  kind: 'lucky-numbers';
  serialNumber: string;
  winningNumbers: { id: string; value: number }[];
  myNumbers: NumberSlot[];
  totalWin: number;
  isFreeCard?: boolean;
}

export type FortuneSymbolKey =
  | 'ingot'
  | 'fu'
  | 'koi'
  | 'lantern'
  | 'coin'
  | 'envelope'
  | 'ruyi';

export interface FortuneCell {
  id: string;
  symbol: FortuneSymbolKey;
  label: string;
  prize: number;
  isWinningCell: boolean;
}

export interface FortuneMatchTicketData {
  kind: 'fortune-match';
  serialNumber: string;
  cells: FortuneCell[];
  matchedSymbol: FortuneSymbolKey | null;
  matchedLabel: string | null;
  totalWin: number;
}

export interface BonusMultiplierTicketData {
  kind: 'bonus-multiplier';
  serialNumber: string;
  luckyNumber: number;
  multiplier: 1 | 2 | 5 | 10;
  myNumbers: NumberSlot[];
  baseWin: number;
  totalWin: number;
}

export interface DuelRow {
  id: string;
  round: number;
  myScore: number;
  dealerScore: number;
  prize: number;
  isWin: boolean;
}

export interface HighLowDuelTicketData {
  kind: 'high-low-duel';
  serialNumber: string;
  rows: DuelRow[];
  totalWin: number;
}

export type GeneratedTicket =
  | LuckyNumbersTicketData
  | FortuneMatchTicketData
  | BonusMultiplierTicketData
  | HighLowDuelTicketData;

export interface PackCardEntry {
  instanceId: string;
  indexInPack: number;
  ticket: GeneratedTicket;
  revealedZones: Set<string>;
  isSettled: boolean;
  hasScratchStarted: boolean;
}

export interface ActivePack {
  packId: string;
  typeId: TicketTypeId;
  requestedCount: number;
  totalCost: number;
  isFullBook: boolean;
  guaranteedMinWin: number;
  isTornOpen: boolean;
  currentIndex: number;
  cards: PackCardEntry[];
}

export interface ScratchRecord {
  id: string;
  ticketType: TicketTypeId;
  ticketName: string;
  serialNumber: string;
  cost: number;
  winAmount: number;
  summary: string;
  timestamp: number;
}

export interface PlayerStats {
  totalScratched: number;
  totalWins: number;
  totalSpent: number;
  totalWon: number;
  biggestWin: number;
}

export interface PersistedState {
  balance: number;
  stats: PlayerStats;
  history: ScratchRecord[];
  soundEnabled: boolean;
  brushSize: BrushSizeId;
}
