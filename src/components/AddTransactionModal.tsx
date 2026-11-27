import React, { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';
import type { Category, TransactionType } from '../types';

const CATEGORIES: Category[] = [
  'Comida','Vivienda','Transporte','Ocio','Salud',
  'Ropa','Educación','Ahorro','Nómina','Freelance','Subscripciones','Otros',
];

interface Props { onClose: () => void; }

const AddTransactionModal: React.FC<Props> = ({ onClose }) => {
  const addTransaction = useFinanceStore((s) => s.addTransaction);
  const [form, setForm] = useState({
    description: '',
    amount: '',
    category: 'Otros' as Category,
    type: 'gasto' as TransactionType,
    date: new Date().toISOString().slice(0, 10),
  });
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.description.trim()) return setError('Añade una descripción');
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0)
      return setError('Importe inválido');

    addTransaction({
      description: form.description.trim(),
      amount: Number(form.amount),
      category: form.category,
      type: form.type,
      date: form.date,
    });
    onClose();
  };

  const inputStyle = {
    background: '#0a0a0a',
    border: '1px solid #2d2d4e',
    color: '#e0e0e0',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '14px',
    width: '100%',
    outline: 'none',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}>
      <div className="glass-card p-6 w-full max-w-md fade-in"
        onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-white">➕ Nueva Transacción</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Tipo */}
          <div className="flex gap-2">
            {(['gasto', 'ingreso'] as TransactionType[]).map((t) => (
              <button type="button" key={t}
                onClick={() => setForm((f) => ({ ...f, type: t }))}
                className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all"
                style={{
                  background: form.type === t
                    ? (t === 'ingreso' ? '#00d4aa22' : '#ff475722')
                    : '#1a1a2e',
                  border: `1px solid ${form.type === t
                    ? (t === 'ingreso' ? '#00d4aa' : '#ff4757')
                    : '#2d2d4e'}`,
                  color: form.type === t
                    ? (t === 'ingreso' ? '#00d4aa' : '#ff4757')
                    : '#a0a0b0',
                }}>
                {t === 'ingreso' ? '📈 Ingreso' : '📉 Gasto'}
              </button>
            ))}
          </div>

          {/* Descripción */}
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: '#a0a0b0' }}>
              Descripción
            </label>
            <input style={inputStyle} placeholder="Ej: Mercadona, Nómina..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>

          {/* Importe */}
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: '#a0a0b0' }}>
              Importe (€)
            </label>
            <input style={inputStyle} type="number" min="0.01" step="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
          </div>

          {/* Categoría + Fecha */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs font-medium mb-1 block" style={{ color: '#a0a0b0' }}>
                Categoría
              </label>
              <select style={inputStyle}
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as Category }))}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label className="text-xs font-medium mb-1 block" style={{ color: '#a0a0b0' }}>
                Fecha
              </label>
              <input style={inputStyle} type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
            </div>
          </div>

          {error && <p className="text-xs" style={{ color: '#ff4757' }}>⚠️ {error}</p>}

          <button type="submit"
            className="w-full py-3 rounded-xl font-semibold text-white transition-all hover:opacity-90 mt-1"
            style={{ background: 'linear-gradient(135deg, #6c63ff, #00d4aa)' }}>
            Guardar Transacción 💾
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddTransactionModal;