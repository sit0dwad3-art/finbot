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
  updateRecurring: (id: string, data: Partial<RecurringItem>) => void;
  deleteRecurring: (id: string) => void;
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

      generateRecurring: () => {
        const { recurringItems, transactions } = get();
        const now = new Date();
        const currentMonth = now.toISOString().slice(0, 7);

        const toAdd: Transaction[] = [];

        recurringItems
          .filter((r) => r.active && r.lastGenerated !== currentMonth)
          .forEach((r) => {
            const alreadyExists = transactions.some(
              (t) => t.recurringId === r.id && t.date.startsWith(currentMonth)
            );
            if (!alreadyExists) {
              const daysInMonth = new Date(
                now.getFullYear(), now.getMonth() + 1, 0
              ).getDate();
              const safeDay = Math.min(r.dayOfMonth, daysInMonth);
              const date = `${currentMonth}-${String(safeDay).padStart(2, '0')}`;
              toAdd.push({
                id: crypto.randomUUID(),
                description: r.description,
                amount: r.amount,
                category: r.category,
                type: r.type,
                date,
                recurringId: r.id,
              });
            }
          });

        if (toAdd.length > 0) {
          set((s) => ({
            transactions: [...toAdd, ...s.transactions],
            recurringItems: s.recurringItems.map((r) =>
              toAdd.some((t) => t.recurringId === r.id)
                ? { ...r, lastGenerated: currentMonth }
                : r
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