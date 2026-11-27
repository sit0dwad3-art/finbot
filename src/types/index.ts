export type TransactionType = 'ingreso' | 'gasto';

export type Category =
  | 'Comida'
  | 'Vivienda'
  | 'Transporte'
  | 'Ocio'
  | 'Salud'
  | 'Ropa'
  | 'Educación'
  | 'Ahorro'
  | 'Nómina'
  | 'Freelance'
  | 'Subscripciones'
  | 'Otros';

export interface Transaction {
  id: string;
  date: string;           // ISO string: "2026-11-27"
  description: string;
  category: Category;
  amount: number;         // siempre positivo
  type: TransactionType;
}

export interface KPIData {
  totalIngresos: number;
  totalGastos: number;
  balance: number;
  ahorroPct: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface GroqModel {
  id: string;
  label: string;
  badge: string;
}
// Alias para el store y el chatbot
export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;   // ISO string (el store usa string, no Date)
}
