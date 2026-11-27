import React, { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';
import type { Transaction, Category } from '../types';

const CATEGORIES: Category[] = [
  'Comida','Vivienda','Transporte','Ocio','Salud',
  'Ropa','Educación','Ahorro','Nómina','Freelance','Otros',
];

const fmt = (v: number) =>
  `€${v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const TransactionTable: React.FC = () => {
  const { transactions, deleteTransaction, updateTransaction } = useFinanceStore();
  const [filter, setFilter] = useState<'all' | 'ingreso' | 'gasto'>('all');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<Transaction>>({});

  const filtered = transactions
    .filter((t) => filter === 'all' || t.type === filter)
    .filter((t) =>
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase())
    )
    .slice(0, 20);

  const startEdit = (t: Transaction) => {
    setEditingId(t.id);
    setEditData({ ...t });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditData({});
  };

  const saveEdit = () => {
    if (!editingId || !editData) return;
    updateTransaction(editingId, editData);
    setEditingId(null);
    setEditData({});
  };

  const inputStyle = {
    background: '#0a0a0a',
    border: '1px solid #6c63ff',
    color: '#fff',
    borderRadius: '6px',
    padding: '3px 7px',
    fontSize: '12px',
    outline: 'none',
    width: '100%',
  };

  return (
    <div className="glass-card p-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <h3 className="text-sm font-semibold" style={{ color: '#a0a0b0' }}>
          📋 Transacciones Recientes
        </h3>
        <div className="flex gap-2 flex-wrap">
          <input
            type="text"
            placeholder="Buscar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="text-xs px-3 py-1.5 rounded-lg outline-none"
            style={{ background: '#0a0a0a', border: '1px solid #2d2d4e', color: '#e0e0e0', width: '140px' }}
          />
          {(['all', 'ingreso', 'gasto'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all"
              style={{
                background: filter === f ? '#6c63ff' : '#1a1a2e',
                color: filter === f ? '#fff' : '#a0a0b0',
                border: `1px solid ${filter === f ? '#6c63ff' : '#2d2d4e'}`,
              }}
            >
              {f === 'all' ? 'Todo' : f === 'ingreso' ? '📈 Ingresos' : '📉 Gastos'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: '1px solid #2d2d4e' }}>
              {['Fecha', 'Descripción', 'Categoría', 'Importe', 'Acciones'].map((h) => (
                <th key={h} className="text-left pb-2 pr-4 text-xs font-medium"
                  style={{ color: '#a0a0b0' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((t: Transaction) =>
              editingId === t.id ? (
                // ── Fila en modo edición ──────────────────────────
                <tr key={t.id} style={{ borderBottom: '1px solid #2d2d4e', background: '#1a1a2e' }}>
                  {/* Fecha */}
                  <td className="py-2 pr-3">
                    <input
                      type="date"
                      value={editData.date ?? t.date}
                      onChange={(e) => setEditData((d) => ({ ...d, date: e.target.value }))}
                      style={{ ...inputStyle, width: '120px' }}
                    />
                  </td>
                  {/* Descripción */}
                  <td className="py-2 pr-3">
                    <input
                      type="text"
                      value={editData.description ?? t.description}
                      onChange={(e) => setEditData((d) => ({ ...d, description: e.target.value }))}
                      style={inputStyle}
                    />
                  </td>
                  {/* Categoría */}
                  <td className="py-2 pr-3">
                    <select
                      value={editData.category ?? t.category}
                      onChange={(e) => setEditData((d) => ({ ...d, category: e.target.value as Category }))}
                      style={inputStyle}
                    >
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </td>
                  {/* Importe */}
                  <td className="py-2 pr-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={editData.amount ?? t.amount}
                      onChange={(e) => setEditData((d) => ({ ...d, amount: parseFloat(e.target.value) }))}
                      style={{ ...inputStyle, width: '90px' }}
                    />
                  </td>
                  {/* Botones */}
                  <td className="py-2">
                    <div className="flex gap-1">
                      <button
                        onClick={saveEdit}
                        style={{
                          fontSize: '12px', padding: '3px 8px', borderRadius: '6px',
                          background: '#00d4aa22', border: '1px solid #00d4aa55',
                          color: '#00d4aa', cursor: 'pointer', fontWeight: 700,
                        }}
                      >✓</button>
                      <button
                        onClick={cancelEdit}
                        style={{
                          fontSize: '12px', padding: '3px 8px', borderRadius: '6px',
                          background: '#ff475722', border: '1px solid #ff475744',
                          color: '#ff4757', cursor: 'pointer', fontWeight: 700,
                        }}
                      >✕</button>
                    </div>
                  </td>
                </tr>
              ) : (
                // ── Fila normal ───────────────────────────────────
                <tr key={t.id}
                  className="transition-colors hover:bg-white/5"
                  style={{ borderBottom: '1px solid #1a1a2e' }}>
                  <td className="py-2.5 pr-4 text-xs" style={{ color: '#a0a0b0' }}>
                    {new Date(t.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-white">{t.description}</td>
                  <td className="py-2.5 pr-4">
                    <span className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: '#2d2d4e', color: '#a0a0b0' }}>
                      {t.category}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-semibold"
                    style={{ color: t.type === 'ingreso' ? '#00d4aa' : '#ff4757' }}>
                    {t.type === 'ingreso' ? '+' : '-'}{fmt(t.amount)}
                  </td>
                  <td className="py-2.5">
                    <div className="flex gap-1">
                      <button
                        onClick={() => startEdit(t)}
                        className="text-xs px-2 py-1 rounded-lg transition-all hover:opacity-100 opacity-50"
                        style={{ background: '#6c63ff22', color: '#6c63ff' }}
                        title="Editar"
                      >✏️</button>
                      <button
                        onClick={() => deleteTransaction(t.id)}
                        className="text-xs px-2 py-1 rounded-lg transition-all hover:opacity-100 opacity-40"
                        style={{ background: '#ff475722', color: '#ff4757' }}
                        title="Eliminar"
                      >✕</button>
                    </div>
                  </td>
                </tr>
              )
            )}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-sm" style={{ color: '#a0a0b0' }}>
                  No hay transacciones 🔍
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TransactionTable;