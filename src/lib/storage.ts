import { PersistedState } from '../types/ticket';

const STORAGE_KEY = 'lucky_scratch_simulator_v1';

export const DEFAULT_STATE: PersistedState = {
  balance: 1000,
  stats: {
    totalScratched: 0,
    totalWins: 0,
    totalSpent: 0,
    totalWon: 0,
    biggestWin: 0,
  },
  history: [],
  soundEnabled: true,
  brushSize: 'medium',
};

export function loadPersistedState(): PersistedState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      balance: typeof parsed.balance === 'number' && Number.isFinite(parsed.balance) ? Math.max(0, parsed.balance) : DEFAULT_STATE.balance,
      stats: {
        totalScratched: parsed.stats?.totalScratched ?? 0,
        totalWins: parsed.stats?.totalWins ?? 0,
        totalSpent: parsed.stats?.totalSpent ?? 0,
        totalWon: parsed.stats?.totalWon ?? 0,
        biggestWin: parsed.stats?.biggestWin ?? 0,
      },
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 40) : [],
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      brushSize:
        parsed.brushSize === 'small' || parsed.brushSize === 'medium' || parsed.brushSize === 'large'
          ? parsed.brushSize
          : 'medium',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function savePersistedState(state: PersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota / privacy mode errors
  }
}
