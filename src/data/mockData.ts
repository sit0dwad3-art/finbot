import type { Transaction } from '../types';

// ── Transacciones iniciales (vacío — el usuario las añade) ──
export const mockTransactions: Transaction[] = [];

// ── Modelos Groq disponibles ─────────────────────────────────
export const GROQ_MODELS = [
  { id: 'openai/gpt-oss-20b',  label: 'GPT-OSS 20B',  badge: '⚡' },
  { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B', badge: '🧠' },
];

// ── Colores por categoría para los gráficos ──────────────────
export const CATEGORY_COLORS: Record<string, string> = {
  Comida:       '#ff6b6b',
  Vivienda:     '#6c63ff',
  Transporte:   '#ffa502',
  Ocio:         '#ff4757',
  Salud:        '#2ed573',
  Ropa:         '#ff6348',
  Educación:    '#1e90ff',
  Ahorro:       '#00d4aa',
  Nómina:       '#00d4aa',
  Freelance:    '#7bed9f',
  Subscripciones:'#ffa502',
  Otros:        '#a4b0be',
};

