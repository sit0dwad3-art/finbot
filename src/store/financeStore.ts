import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Transaction, Message } from '../types';

interface UserProfile {
  name: string;
  monthlyIncome: number;
  savingsGoal: number;
  currency: string;
  onboardingDone: boolean;
}

interface FinanceStore {
  // ── Perfil ──────────────────────────────────────
  profile: UserProfile;
  setProfile: (profile: Partial<UserProfile>) => void;
  completeOnboarding: () => void;

  // ── Transacciones ────────────────────────────────
  transactions: Transaction[];
  addTransaction: (t: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  updateTransaction: (id: string, data: Partial<Transaction>) => void;

  // ── Chat ─────────────────────────────────────────
  messages: Message[];
  addMessage: (msg: Omit<Message, 'id' | 'timestamp'>) => void;
  clearMessages: () => void;
  isChatOpen: boolean;
  toggleChat: () => void;

  // ── Modelo ───────────────────────────────────────
  selectedModel: string;
  setSelectedModel: (model: string) => void;
}

export const useFinanceStore = create<FinanceStore>()(
  persist(
    (set) => ({
      // ── Perfil inicial vacío ──────────────────────
      profile: {
        name: '',
        monthlyIncome: 0,
        savingsGoal: 0,
        currency: '€',
        onboardingDone: false,
      },
      setProfile: (data) =>
        set((s) => ({ profile: { ...s.profile, ...data } })),
      completeOnboarding: () =>
        set((s) => ({ profile: { ...s.profile, onboardingDone: true } })),

      // ── Transacciones ─────────────────────────────
      transactions: [],
      addTransaction: (t) =>
        set((s) => ({
          transactions: [
            { ...t, id: crypto.randomUUID() },
            ...s.transactions,
          ],
        })),
      deleteTransaction: (id) =>
        set((s) => ({
          transactions: s.transactions.filter((t) => t.id !== id),
        })),
      updateTransaction: (id, data) =>
        set((s) => ({
          transactions: s.transactions.map((t) =>
            t.id === id ? { ...t, ...data } : t
          ),
        })),

      // ── Chat ──────────────────────────────────────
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

      // ── Modelo ────────────────────────────────────
      selectedModel: 'openai/gpt-oss-20b',
      setSelectedModel: (model) => set({ selectedModel: model }),
    }),
    {
      name: 'finbot-storage',
      partialize: (s) => ({
        profile: s.profile,
        transactions: s.transactions,
        selectedModel: s.selectedModel,
      }),
    }
  )
);