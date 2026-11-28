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
  const { recurringItems, addRecurringWithBackfill, updateRecurring, deleteRecurring } = useFinanceStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [backfillMode, setBackfillMode] = useState<BackfillMode>('current');
  const [customMonth, setCustomMonth] = useState('');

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
        dayOfMonth: form.dayOfMonth,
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

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)', zIndex: 2000 }}
      onClick={onClose}
    >
      <div
        className="glass-card p-6 w-full max-w-lg fade-in"
        style={{ zIndex: 2001, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-white">🔁 Gastos e Ingresos Fijos</h2>
            <p className="text-xs mt-0.5" style={{ color: '#a0a0b0' }}>
              Se generan automaticamente cada mes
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
              No tienes fijos configurados aun 💡
            </p>
          )}
          {recurringItems.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between p-3 rounded-xl"
              style={{ background: '#1a1a2e', border: '1px solid #2d2d4e' }}
            >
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
                    {r.type === 'ingreso' ? '📈' : '📉'} {r.category} · dia {r.dayOfMonth}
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
                <button
                  onClick={() => startEdit(r)}
                  style={{
                    fontSize: '12px', padding: '3px 7px', borderRadius: '6px',
                    background: '#6c63ff22', color: '#6c63ff',
                    border: 'none', cursor: 'pointer',
                  }}
                >✏️</button>
                <button
                  onClick={() => deleteRecurring(r.id)}
                  style={{
                    fontSize: '12px', padding: '3px 7px', borderRadius: '6px',
                    background: '#ff475722', color: '#ff4757',
                    border: 'none', cursor: 'pointer',
                  }}
                >✕</button>
              </div>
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
              placeholder="Descripcion (ej: Alquiler, Netflix...)"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />

            <div className="flex gap-2">
              <input
                style={{ ...inp, flex: '1' } as React.CSSProperties}
                type="number" min="0.01" step="0.01"
                placeholder="Importe EUR"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              />
              <input
                style={{ ...inp, width: '80px' }}
                type="number" min="1" max="31"
                placeholder="Dia"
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