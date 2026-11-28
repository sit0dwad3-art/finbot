export type TransactionType = 'ingreso' | 'gasto';

export type Category =
  | 'Comida' | 'Vivienda' | 'Transporte' | 'Ocio' | 'Salud'
  | 'Ropa' | 'Educación' | 'Ahorro' | 'Nómina' | 'Freelance'
  | 'Subscripciones' | 'Otros';

export interface Transaction {
  id: string;
  date: string;
  description: string;
  category: Category;
  amount: number;
  type: TransactionType;
  recurringId?: string;
}

export interface RecurringItem {
  id: string;
  description: string;
  amount: number;
  category: Category;
  type: TransactionType;
  dayOfMonth: number;
  active: boolean;
  lastGenerated?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type PeriodMode = 'month' | 'payroll' | 'year';

export interface PeriodConfig {
  mode: PeriodMode;
  payrollDay: number;
  // Rango del segmentador (opcionales para no romper datos ya guardados)
  fromYear?: number;
  fromMonth?: number; // 0-11
  toYear?: number;
  toMonth?: number;   // 0-11
}


// Alias para compatibilidad con ChatMessage si lo usas en otro sitio
export type ChatMessage = Message;