import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Transaction, Message, RecurringItem, PeriodConfig } from '../types';

interface UserProfile {
  name: string;
  monthlyIncome: number;
  savingsGoal: number;
  currency: string;
  onboardingDone: boolean;
}

interface FinanceStore {
  profile: UserProfile;
  setProfile: (profile: Partial<UserProfile>) => void;
  completeOnboarding: () => void;

  transactions: Transaction[];
  addTransaction: (t: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  updateTransaction: (id: string, data: Partial<Transaction>) => void;

  recurringItems: RecurringItem[];
  addRecurring: (item: Omit<RecurringItem, 'id'>) => void;
  addRecurringWithBackfill: (
    item: Omit<RecurringItem, 'id' | 'lastGenerated'>,
    startMonth: string | null
  ) => void;
  updateRecurring: (id: string, data: Partial<RecurringItem>) => void;
  deleteRecurring: (id: string) => void;
  deleteRecurringWithTransactions: (id: string) => void;
  generateRecurring: () => void;

  periodConfig: PeriodConfig;
  setPeriodConfig: (cfg: Partial<PeriodConfig>) => void;

  messages: Message[];
  addMessage: (msg: Omit<Message, 'id' | 'timestamp'>) => void;
  clearMessages: () => void;
  isChatOpen: boolean;
  toggleChat: () => void;

  selectedModel: string;
  setSelectedModel: (model: string) => void;
}

// ── Helpers ────────────────────────────────────────────────────────────────
const pad = (n: number) => String(n).padStart(2, '0');
const monthKey = (y: number, m: number) => `${y}-${pad(m + 1)}`;

// Lista de meses [año, mes0-11] desde "YYYY-MM" hasta "YYYY-MM" (ambos incluidos)
function monthsBetween(from: string, to: string): [number, number][] {
  const [fy, fm] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  const out: [number, number][] = [];
  let y = fy;
  let m = fm - 1;
  while (y < ty || (y === ty && m <= tm - 1)) {
    out.push([y, m]);
    m += 1;
    if (m > 11) { m = 0; y += 1; }
  }
  return out;
}

function nextMonth(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
}

function buildTx(r: RecurringItem, y: number, m: number): Transaction {
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const day = Math.min(r.dayOfMonth, daysInMonth);
  return {
    id: crypto.randomUUID(),
    description: r.description,
    amount: r.amount,
    category: r.category,
    type: r.type,
    date: `${monthKey(y, m)}-${pad(day)}`,
    recurringId: r.id,
  };
}

const currentMonthKey = () => {
  const now = new Date();
  return monthKey(now.getFullYear(), now.getMonth());
};

export const useFinanceStore = create<FinanceStore>()(
  persist(
    (set, get) => ({
      profile: {
        name: '', monthlyIncome: 0, savingsGoal: 0,
        currency: '€', onboardingDone: false,
      },
      setProfile: (data) =>
        set((s) => ({ profile: { ...s.profile, ...data } })),
      completeOnboarding: () =>
        set((s) => ({ profile: { ...s.profile, onboardingDone: true } })),

      transactions: [],
      addTransaction: (t) =>
        set((s) => ({
          transactions: [{ ...t, id: crypto.randomUUID() }, ...s.transactions],
        })),
      deleteTransaction: (id) =>
        set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) })),
      updateTransaction: (id, data) =>
        set((s) => ({
          transactions: s.transactions.map((t) =>
            t.id === id ? { ...t, ...data } : t
          ),
        })),

      recurringItems: [],
      addRecurring: (item) =>
        set((s) => ({
          recurringItems: [...s.recurringItems, { ...item, id: crypto.randomUUID() }],
        })),

      // Crea el fijo y, si startMonth no es null, genera desde ese mes hasta hoy
      addRecurringWithBackfill: (item, startMonth) => {
        const cur = currentMonthKey();
        const rec: RecurringItem = {
          ...item,
          id: crypto.randomUUID(),
          lastGenerated: cur, // a partir de aquí solo se genera el mes siguiente
        };

        const newTx: Transaction[] = [];
        if (startMonth && startMonth <= cur) {
          monthsBetween(startMonth, cur).forEach(([y, m]) => {
            newTx.push(buildTx(rec, y, m));
          });
        }

        set((s) => ({
          recurringItems: [...s.recurringItems, rec],
          transactions: [...newTx, ...s.transactions],
        }));
      },

      updateRecurring: (id, data) =>
        set((s) => ({
          recurringItems: s.recurringItems.map((r) =>
            r.id === id ? { ...r, ...data } : r
          ),
        })),
      deleteRecurring: (id) =>
        set((s) => ({
          recurringItems: s.recurringItems.filter((r) => r.id !== id),
        })),
        deleteRecurringWithTransactions: (id) =>
        set((s) => ({
          recurringItems: s.recurringItems.filter((r) => r.id !== id),
          transactions: s.transactions.filter((t) => t.recurringId !== id),
        })),


      // Recupera meses pendientes desde lastGenerated hasta el mes actual
      generateRecurring: () => {
        const { recurringItems, transactions } = get();
        const cur = currentMonthKey();
        const toAdd: Transaction[] = [];
        const processed = new Set<string>();

        recurringItems
          .filter((r) => r.active && r.lastGenerated !== cur)
          .forEach((r) => {
            const from = r.lastGenerated ? nextMonth(r.lastGenerated) : cur;
            if (from > cur) return;

            monthsBetween(from, cur).forEach(([y, m]) => {
              const key = monthKey(y, m);
              const exists = transactions.some(
                (t) => t.recurringId === r.id && t.date.startsWith(key)
              );
              if (!exists) toAdd.push(buildTx(r, y, m));
            });
            processed.add(r.id);
          });

        if (processed.size > 0) {
          set((s) => ({
            transactions: [...toAdd, ...s.transactions],
            recurringItems: s.recurringItems.map((r) =>
              processed.has(r.id) ? { ...r, lastGenerated: cur } : r
            ),
          }));
        }
      },

      periodConfig: { mode: 'month', payrollDay: 27 },
      setPeriodConfig: (cfg) =>
        set((s) => ({ periodConfig: { ...s.periodConfig, ...cfg } })),

      messages: [],
      addMessage: (msg) =>
        set((s) => ({
          messages: [
            ...s.messages,
            { ...msg, id: crypto.randomUUID(), timestamp: new Date().toISOString() },
          ],
        })),
      clearMessages: () => set({ messages: [] }),
      isChatOpen: false,
      toggleChat: () => set((s) => ({ isChatOpen: !s.isChatOpen })),

      selectedModel: 'openai/gpt-oss-20b',
      setSelectedModel: (model) => set({ selectedModel: model }),
    }),
    {
      name: 'finbot-storage',
      partialize: (s) => ({
        profile: s.profile,
        transactions: s.transactions,
        recurringItems: s.recurringItems,
        periodConfig: s.periodConfig,
        selectedModel: s.selectedModel,
      }),
    }
  )
);
