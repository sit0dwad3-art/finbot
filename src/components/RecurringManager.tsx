import React, { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';
import type { Category, TransactionType, RecurringItem } from '../types';
import BackfillSelector, { resolveStartMonth } from './BackfillSelector';
import type { BackfillMode } from './BackfillSelector';

const CATEGORIES: Category[] = [
  'Comida', 'Vivienda', 'Transporte', 'Ocio', 'Salud',
  'Ropa', 'Educación', 'Ahorro', 'Nómina', 'Freelance', 'Subscripciones', 'Otros',
];

interface Props {
  onClose: () => void;
}

const emptyForm = {
  description: '',
  amount: '',
  category: 'Otros' as Category,
  type: 'gasto' as TransactionType,
  dayOfMonth: 1,
};

const RecurringManager: React.FC<Props> = ({ onClose }) => {
  const {
    recurringItems, addRecurringWithBackfill, updateRecurring,
    deleteRecurring, deleteRecurringWithTransactions,
  } = useFinanceStore();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [backfillMode, setBackfillMode] = useState<BackfillMode>('current');
  const [customMonth, setCustomMonth] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const inp: React.CSSProperties = {
    background: '#0a0a0a',
    border: '1px solid #2d2d4e',
    color: '#e0e0e0',
    borderRadius: '8px',
    padding: '7px 10px',
    fontSize: '13px',
    width: '100%',
    outline: 'none',
  };

  const fmtAmount = (v: number) =>
    `€${v.toLocaleString('es-ES', { minimumFractionDigits: 2 })}`;

  const startEdit = (r: RecurringItem) => {
    setEditingId(r.id);
    setForm({
      description: r.description,
      amount: String(r.amount),
      category: r.category,
      type: r.type,
      dayOfMonth: r.dayOfMonth,
    });
    setShowForm(true);
  };

  const handleSave = () => {
    if (!form.description.trim()) return setError('Añade descripción');
    if (!form.amount || Number(form.amount) <= 0) return setError('Importe inválido');
    setError('');

    if (editingId) {
      updateRecurring(editingId, {
        description: form.description.trim(),
        amount: Number(form.amount),
        category: form.category,
        type: form.type,
        dayOfMonth: form.dayOfMonth,
      });
    } else {
      if (backfillMode === 'custom' && !customMonth) return setError('Elige el mes de inicio');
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
    }

    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError('');
  };

  const miniBtn = (bg: string, color: string): React.CSSProperties => ({
    fontSize: '12px', padding: '3px 7px', borderRadius: '6px',
    background: bg, color, border: 'none', cursor: 'pointer',
  });

  return (
    <div
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '16px', background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(6px)', zIndex: 2000,
      }}
      onClick={onClose}
    >
      <div
        className="glass-card p-6"
        style={{ width: '100%', maxWidth: '512px', maxHeight: '90vh', overflowY: 'auto', zIndex: 2001 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-white">🔁 Gastos e Ingresos Fijos</h2>
            <p className="text-xs mt-0.5" style={{ color: '#a0a0b0' }}>
              Se generan automáticamente cada mes
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-xl leading-none"
          >✕</button>
        </div>

        {/* Lista de recurrentes */}
        <div className="flex flex-col gap-2 mb-4">
          {recurringItems.length === 0 && !showForm && (
            <p className="text-sm text-center py-6" style={{ color: '#a0a0b0' }}>
              No tienes fijos configurados aún 💡
            </p>
          )}
          {recurringItems.map((r) => (
            <div
              key={r.id}
              className="p-3 rounded-xl"
              style={{ background: '#1a1a2e', border: '1px solid #2d2d4e' }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-5 rounded-full cursor-pointer relative transition-all flex-shrink-0"
                    style={{ background: r.active ? '#6c63ff' : '#2d2d4e' }}
                    onClick={() => updateRecurring(r.id, { active: !r.active })}
                  >
                    <div
                      className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all"
                      style={{ left: r.active ? '14px' : '2px' }}
                    />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{r.description}</p>
                    <p className="text-xs" style={{ color: '#a0a0b0' }}>
                      {r.type === 'ingreso' ? '📈' : '📉'} {r.category} · día {r.dayOfMonth}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="text-sm font-semibold"
                    style={{ color: r.type === 'ingreso' ? '#00d4aa' : '#ff4757' }}
                  >
                    {r.type === 'ingreso' ? '+' : '-'}{fmtAmount(r.amount)}
                  </span>
                  <button style={miniBtn('#6c63ff22', '#6c63ff')} onClick={() => startEdit(r)}>✏️</button>
                  <button
                    style={miniBtn('#ff475722', '#ff4757')}
                    onClick={() => setDeletingId(deletingId === r.id ? null : r.id)}
                  >✕</button>
                </div>
              </div>

              {/* Confirmación de borrado */}
              {deletingId === r.id && (
                <div
                  className="mt-3 p-3 rounded-lg flex flex-col gap-2"
                  style={{ background: '#12121f', border: '1px solid #ff475755' }}
                >
                  <p className="text-xs text-white">¿Cómo quieres borrar "{r.description}"?</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      style={miniBtn('#ffa50222', '#ffa502')}
                      onClick={() => { deleteRecurring(r.id); setDeletingId(null); }}
                    >
                      Solo el fijo (conservar movimientos)
                    </button>
                    <button
                      style={miniBtn('#ff475733', '#ff4757')}
                      onClick={() => { deleteRecurringWithTransactions(r.id); setDeletingId(null); }}
                    >
                      Fijo y sus movimientos
                    </button>
                    <button style={miniBtn('#2d2d4e', '#a0a0b0')} onClick={() => setDeletingId(null)}>
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Formulario */}
        {showForm ? (
          <div
            className="p-4 rounded-xl flex flex-col gap-3"
            style={{ background: '#12121f', border: '1px solid #6c63ff44' }}
          >
            <p className="text-sm font-semibold text-white">
              {editingId ? '✏️ Editar fijo' : '➕ Nuevo fijo'}
            </p>

            <div className="flex gap-2">
              {(['gasto', 'ingreso'] as TransactionType[]).map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setForm((f) => ({ ...f, type: t }))}
                  className="flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all"
                  style={{
                    background: form.type === t
                      ? (t === 'ingreso' ? '#00d4aa22' : '#ff475722') : '#1a1a2e',
                    border: `1px solid ${form.type === t
                      ? (t === 'ingreso' ? '#00d4aa' : '#ff4757') : '#2d2d4e'}`,
                    color: form.type === t
                      ? (t === 'ingreso' ? '#00d4aa' : '#ff4757') : '#a0a0b0',
                  }}
                >
                  {t === 'ingreso' ? '📈 Ingreso' : '📉 Gasto'}
                </button>
              ))}
            </div>

            <input
              style={inp}
              placeholder="Descripción (ej: Alquiler, Netflix...)"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />

            <div className="flex gap-2">
              <input
                style={{ ...inp, flex: '1' }}
                type="number" min="0.01" step="0.01"
                placeholder="Importe €"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              />
              <input
                style={{ ...inp, width: '80px' }}
                type="number" min="1" max="31"
                placeholder="Día"
                value={form.dayOfMonth}
                onChange={(e) => setForm((f) => ({ ...f, dayOfMonth: Number(e.target.value) }))}
              />
            </div>

            <select
              style={inp}
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as Category }))}
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            {!editingId && (
              <BackfillSelector
                mode={backfillMode}
                custom={customMonth}
                onModeChange={setBackfillMode}
                onCustomChange={setCustomMonth}
                amount={Number(form.amount)}
              />
            )}

            {error && (
              <p className="text-xs" style={{ color: '#ff4757' }}>⚠️ {error}</p>
            )}

            <div className="flex gap-2">
              <button
                onClick={handleSave}
                className="flex-1 py-2 rounded-lg text-sm font-semibold text-white"
                style={{ background: 'linear-gradient(135deg, #6c63ff, #00d4aa)' }}
              >
                Guardar 💾
              </button>
              <button
                onClick={handleCancel}
                className="px-4 py-2 rounded-lg text-sm"
                style={{ background: '#1a1a2e', color: '#a0a0b0', border: '1px solid #2d2d4e' }}
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowForm(true)}
            className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all hover:opacity-90"
            style={{ background: '#1a1a2e', border: '1px solid #6c63ff66', color: '#6c63ff' }}
          >
            ➕ Añadir nuevo fijo
          </button>
        )}
      </div>
    </div>
  );
};

export default RecurringManager;
