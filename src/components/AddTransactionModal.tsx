import React, { useState, useRef } from 'react';
import { useFinanceStore } from '../store/financeStore';
import type { Category, TransactionType } from '../types';
import BackfillSelector, { resolveStartMonth } from './BackfillSelector';
import type { BackfillMode } from './BackfillSelector';

const CATEGORIES: Category[] = [
  'Comida','Vivienda','Transporte','Ocio','Salud',
  'Ropa','Educación','Ahorro','Nómina','Freelance','Subscripciones','Otros',
];

interface Props {
  onClose: () => void;
}

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const AddTransactionModal: React.FC<Props> = ({ onClose }) => {
  const { addTransaction, addRecurringWithBackfill } = useFinanceStore();
  const [form, setForm] = useState({
    description: '',
    amount: '',
    category: 'Otros' as Category,
    type: 'gasto' as TransactionType,
    date: todayLocal(),
    isRecurring: false,
    dayOfMonth: new Date().getDate(),
  });
  const [backfillMode, setBackfillMode] = useState<BackfillMode>('current');
  const [customMonth, setCustomMonth] = useState('');
  const [error, setError] = useState('');
  const [addedCount, setAddedCount] = useState(0);
  const [lastAdded, setLastAdded] = useState('');
  const descRef = useRef<HTMLInputElement>(null);

  const save = (keepOpen: boolean) => {
    setError('');
    if (!form.description.trim()) return setError('Añade una descripción');
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0)
      return setError('Importe inválido');
    if (form.isRecurring && backfillMode === 'custom' && !customMonth)
      return setError('Elige el mes de inicio');

    if (form.isRecurring) {
      addRecurringWithBackfill(
        {
          description: form.description.trim(),
          amount: Number(form.amount),
          category: form.category,
          type: form.type,
          dayOfMonth: Math.min(Math.max(form.dayOfMonth, 1), 31),
          active: true,
        },
        resolveStartMonth(backfillMode, customMonth)
      );
    } else {
      addTransaction({
        description: form.description.trim(),
        amount: Number(form.amount),
        category: form.category,
        type: form.type,
        date: form.date,
      });
    }

    if (!keepOpen) return onClose();

    setAddedCount((c) => c + 1);
    setLastAdded(`${form.description.trim()} (${form.type === 'ingreso' ? '+' : '-'}€${form.amount})`);
    setForm((f) => ({ ...f, description: '', amount: '' }));
    setTimeout(() => descRef.current?.focus(), 0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    save(true); // Enter = guardar y añadir otra
  };

  const inp: React.CSSProperties = {
    background: '#0a0a0a',
    border: '1px solid #2d2d4e',
    color: '#e0e0e0',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '14px',
    width: '100%',
    outline: 'none',
  };

  const overlay: React.CSSProperties = {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    background: 'rgba(0,0,0,0.75)',
    backdropFilter: 'blur(6px)',
    zIndex: 2000,
  };

  const panel: React.CSSProperties = {
    width: '100%',
    maxWidth: '448px',
    maxHeight: '90vh',
    overflowY: 'auto',
    zIndex: 2001,
  };

  return (
    <div style={overlay} onClick={onClose}>
      <div className="glass-card p-6" style={panel} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-white">➕ Nueva Transacción</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl leading-none">✕</button>
        </div>

        {addedCount > 0 && (
          <div
            className="text-xs p-2 rounded-lg mb-4"
            style={{ background: '#00d4aa22', color: '#00d4aa', border: '1px solid #00d4aa55' }}
          >
            ✅ {addedCount} {addedCount === 1 ? 'añadida' : 'añadidas'} · última: {lastAdded}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Tipo */}
          <div className="flex gap-2">
            {(['gasto', 'ingreso'] as TransactionType[]).map((t) => (
              <button type="button" key={t}
                onClick={() => setForm((f) => ({ ...f, type: t }))}
                className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all"
                style={{
                  background: form.type === t
                    ? (t === 'ingreso' ? '#00d4aa22' : '#ff475722') : '#1a1a2e',
                  border: `1px solid ${form.type === t
                    ? (t === 'ingreso' ? '#00d4aa' : '#ff4757') : '#2d2d4e'}`,
                  color: form.type === t
                    ? (t === 'ingreso' ? '#00d4aa' : '#ff4757') : '#a0a0b0',
                }}>
                {t === 'ingreso' ? '📈 Ingreso' : '📉 Gasto'}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: '#a0a0b0' }}>Descripción</label>
            <input ref={descRef} autoFocus style={inp} placeholder="Ej: Alquiler, Nómina..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>

          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: '#a0a0b0' }}>Importe (€)</label>
            <input style={inp} type="number" min="0.01" step="0.01" placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs font-medium mb-1 block" style={{ color: '#a0a0b0' }}>Categoría</label>
              <select style={inp} value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as Category }))}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            {!form.isRecurring && (
              <div className="flex-1">
                <label className="text-xs font-medium mb-1 block" style={{ color: '#a0a0b0' }}>Fecha</label>
                <input style={inp} type="date" value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
              </div>
            )}
          </div>

          {/* Toggle recurrente */}
          <div
            className="flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all"
            style={{
              background: form.isRecurring ? '#6c63ff15' : '#1a1a2e',
              border: `1px solid ${form.isRecurring ? '#6c63ff66' : '#2d2d4e'}`,
            }}
            onClick={() => setForm((f) => ({ ...f, isRecurring: !f.isRecurring }))}
          >
            <div>
              <p className="text-sm font-medium text-white">🔁 Fijo mensual</p>
              <p className="text-xs mt-0.5" style={{ color: '#a0a0b0' }}>
                Se generará automáticamente cada mes
              </p>
            </div>
            <div
              className="w-10 h-6 rounded-full transition-all relative flex-shrink-0"
              style={{ background: form.isRecurring ? '#6c63ff' : '#2d2d4e' }}
            >
              <div
                className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all"
                style={{ left: form.isRecurring ? '22px' : '4px' }}
              />
            </div>
          </div>

          {form.isRecurring && (
            <>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: '#a0a0b0' }}>
                  ¿Qué día del mes se genera? (ej: 1 alquiler, 27 nómina)
                </label>
                <input style={inp} type="number" min="1" max="31"
                  value={form.dayOfMonth}
                  onChange={(e) => setForm((f) => ({ ...f, dayOfMonth: Number(e.target.value) }))} />
              </div>

              <BackfillSelector
                mode={backfillMode}
                custom={customMonth}
                onModeChange={setBackfillMode}
                onCustomChange={setCustomMonth}
                amount={Number(form.amount)}
              />
            </>
          )}

          {error && <p className="text-xs" style={{ color: '#ff4757' }}>⚠️ {error}</p>}

          <div className="flex gap-2 mt-1">
            <button type="submit"
              className="flex-1 py-3 rounded-xl font-semibold text-white transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #6c63ff, #00d4aa)' }}>
              Guardar y añadir otra ➕
            </button>
            <button type="button" onClick={() => save(false)}
              className="px-4 py-3 rounded-xl text-sm font-semibold transition-all hover:opacity-90"
              style={{ background: '#1a1a2e', color: '#e0e0e0', border: '1px solid #2d2d4e' }}>
              Guardar y cerrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddTransactionModal;
