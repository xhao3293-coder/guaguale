import { TicketDefinition, TicketTypeId } from '../types/ticket';

export const PACK_FULL_SIZE = 20;

export const TICKET_CATALOG: TicketDefinition[] = [
  {
    id: 'lucky-numbers',
    name: '经典幸运数字',
    subtitle: '中奖号码对碰赢奖',
    shortRule: '刮开「中奖号码」与「我的号码」，任意号码相同即赢得下方对应奖金。',
    detailedRules: [
      '一整套共 20 张卡片，支持自选 1–20 张购买；买满一整套保底返奖不低于面额总和的一半（¥100）。',
      '上方设有 2 个「中奖号码」，下方设有 10 个「我的号码」及对应奖金。',
      '滑动刮开银色涂层，只要任意数字与「中奖号码」一致，即可赢得该数字下方奖金。',
      '偶尔会出现超级巨奖卡片，单张最高可中 ¥10,000。',
    ],
    price: 10,
    maxPrize: 10000,
    prizeTiers: '¥10 – ¥10,000',
    artworkUrl: '/src/assets/images/ticket_lucky_numbers_1798713732666.jpg',
    foilPalette: 'silver',
    accentHex: '#C5282F',
    surfaceClass: 'from-[#8F1920] via-[#A91E26] to-[#6D1117]',
    badgeText: '经典热门 · 20张/套',
    imageScaleClass: 'scale-[1.18]',
    packSize: PACK_FULL_SIZE,
  },
  {
    id: 'fortune-match',
    name: '财神三同',
    subtitle: '九宫格图案连三赢奖',
    shortRule: '刮开 9 个祥瑞格子，任意出现 3 个相同图案即可赢得该图案对应奖金。',
    detailedRules: [
      '一整套共 20 张卡片，买满一整套保底返奖不低于面额总和的一半（¥200）。',
      '卡片包含 3×3 共 9 个刮奖格，隐藏元宝、福字、锦鲤、红包等吉祥图案。',
      '每当 3 个相同的祥瑞图案同时被揭开时自动高亮判定中奖。',
      '偶尔会出现「福字」三同巨奖卡片，单张最高可获 ¥25,000。',
    ],
    price: 20,
    maxPrize: 25000,
    prizeTiers: '¥20 – ¥25,000',
    artworkUrl: '/src/assets/images/ticket_fortune_match_1798713733900.jpg',
    foilPalette: 'gold',
    accentHex: '#D49A2A',
    surfaceClass: 'from-[#7E1619] via-[#9B1D20] to-[#5B0E11]',
    badgeText: '吉祥连连 · 20张/套',
    imageScaleClass: 'scale-[1.03]',
    packSize: PACK_FULL_SIZE,
  },
  {
    id: 'bonus-multiplier',
    name: '福运翻倍',
    subtitle: '幸运对碰叠加最高十倍',
    shortRule: '对中「幸运号码」或刮出「福」字即中奖，总奖金再乘以「翻倍倍数」。',
    detailedRules: [
      '一整套共 20 张卡片，买满一整套保底返奖不低于面额总和的一半（¥300）。',
      '上方包含 1 个「幸运号码」与 1 个「翻倍区」（1X / 2X / 5X / 10X）。',
      '下方刮出与「幸运号码」一致的数字或特别符号「福」即可赢得奖金并乘以倍数。',
      '偶尔叠加 10X 高额底奖，单张最高可赢 ¥50,000。',
    ],
    price: 30,
    maxPrize: 50000,
    prizeTiers: '¥30 – ¥50,000',
    artworkUrl: '/src/assets/images/ticket_bonus_multiplier_1798713732716.jpg',
    foilPalette: 'sapphire-silver',
    accentHex: '#3563A8',
    surfaceClass: 'from-[#102344] via-[#17325E] to-[#0B1933]',
    badgeText: '十倍惊喜 · 20张/套',
    imageScaleClass: 'scale-[1.24]',
    packSize: PACK_FULL_SIZE,
  },
  {
    id: 'high-low-duel',
    name: '双龙争霸',
    subtitle: '六局点数对决胜出赢奖',
    shortRule: '逐局比拼「我的点数」与「庄家点数」，只要大于对方即可赢得该局奖金。',
    detailedRules: [
      '一整套共 20 张卡片，买满一整套保底返奖不低于面额总和的一半（¥500）。',
      '共设 6 局独立对决，「我的点数」严格大于「庄家点数」即赢得该局奖金。',
      '点数相同为平局不中奖；多局获胜奖金累加计算。',
      '偶尔出现多局暴击巨奖卡片，单张最高累计可赢 ¥100,000。',
    ],
    price: 50,
    maxPrize: 100000,
    prizeTiers: '¥50 – ¥100,000',
    artworkUrl: '/src/assets/images/ticket_high_low_duel_1798713734289.jpg',
    foilPalette: 'bronze',
    accentHex: '#1B7B58',
    surfaceClass: 'from-[#0F3F2E] via-[#14533C] to-[#092B1F]',
    badgeText: '高额头奖 · 20张/套',
    imageScaleClass: 'scale-[1.04]',
    packSize: PACK_FULL_SIZE,
  },
];

export const FREE_TICKET_DEFINITION: TicketDefinition = {
  id: 'free-lucky',
  name: '公益幸运体验卡',
  subtitle: '金币不足专属免费刮卡',
  shortRule: '当金币不足以购买普通刮刮乐时可免费领取，中奖概率中等，奖金小巧实用。',
  detailedRules: [
    '当账户金币少于最低票价（¥10）时开放领取，无需消耗任何金币。',
    '刮开 1 个「中奖号码」和 6 个「我的号码」，匹配即得下方奖金。',
    '中奖概率中等（约 58%），单张最高奖金为 ¥30，帮您轻松攒回启动金。',
  ],
  price: 0,
  maxPrize: 30,
  prizeTiers: '¥5 – ¥30',
  artworkUrl: '/src/assets/images/ticket_lucky_numbers_1798713732666.jpg',
  foilPalette: 'silver',
  accentHex: '#257A5B',
  surfaceClass: 'from-[#164A39] via-[#1E624C] to-[#0E3327]',
  badgeText: '免费救济卡',
  imageScaleClass: 'scale-[1.18]',
  isFree: true,
  packSize: 1,
};

export const MIN_PAID_PRICE = Math.min(...TICKET_CATALOG.map((t) => t.price));

export function getTicketDefinition(id: TicketTypeId): TicketDefinition {
  if (id === 'free-lucky') return FREE_TICKET_DEFINITION;
  return TICKET_CATALOG.find((t) => t.id === id) ?? TICKET_CATALOG[0];
}
