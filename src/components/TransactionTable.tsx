import React, { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';
import { CATEGORY_COLORS } from '../data/mockData';
import type { Category, Transaction } from '../types';

const CATEGORIES: Category[] = [
  'Comida', 'Vivienda', 'Transporte', 'Ocio', 'Salud',
  'Ropa', 'Educación', 'Ahorro', 'Nómina', 'Freelance', 'Subscripciones', 'Otros',
];

interface Props {
  periodStart?: Date;
  periodEnd?: Date;
}

const parseLocal = (s: string) => new Date(s + 'T00:00:00');
const fmt = (v: number) =>
  `€${v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const labelMY = (key: string) => `${key.slice(5, 7)}'${key.slice(2, 4)}`;

type TypeFilter = 'todos' | 'ingreso' | 'gasto';

interface Group {
  key: string;
  items: Transaction[];
  ingresos: number;
  gastos: number;
}

const TransactionTable: React.FC<Props> = ({ periodStart, periodEnd }) => {
  const transactions = useFinanceStore((s) => s.transactions);
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction);
  const updateTransaction = useFinanceStore((s) => s.updateTransaction);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('todos');
  const [defaultOpen, setDefaultOpen] = useState(true);
  const [toggled, setToggled] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState({
    date: '',
    description: '',
    amount: '',
    category: 'Otros' as Category,
  });

  const isOpen = (key: string) => (toggled.has(key) ? !defaultOpen : defaultOpen);

  const toggle = (key: string) =>
    setToggled((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const setAll = (open: boolean) => {
    setDefaultOpen(open);
    setToggled(new Set());
  };

  // ── Filtrado ──
  const q = search.trim().toLowerCase();
  const filtered = transactions.filter((t) => {
    if (periodStart && periodEnd) {
      const d = parseLocal(t.date);
      if (d < periodStart || d > periodEnd) return false;
    }
    if (typeFilter !== 'todos' && t.type !== typeFilter) return false;
    if (q && !(t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)))
      return false;
    return true;
  });

  // ── Agrupado por mes (más reciente primero) ──
  const map = new Map<string, Group>();
  filtered.forEach((t) => {
    const key = t.date.slice(0, 7);
    if (!map.has(key)) map.set(key, { key, items: [], ingresos: 0, gastos: 0 });
    const g = map.get(key) as Group;
    g.items.push(t);
    if (t.type === 'ingreso') g.ingresos += t.amount;
    else g.gastos += t.amount;
  });
  const groups: Group[] = Array.from(map.values()).sort((a, b) => b.key.localeCompare(a.key));
  groups.forEach((g) => g.items.sort((a, b) => b.date.localeCompare(a.date)));

  // ── Edición ──
  const startEdit = (t: Transaction) => {
    setEditingId(t.id);
    setEdit({
      date: t.date,
      description: t.description,
      amount: String(t.amount),
      category: t.category,
    });
  };
  const saveEdit = (id: string) => {
    if (!edit.description.trim() || !(Number(edit.amount) > 0) || !edit.date) return;
    updateTransaction(id, {
      date: edit.date,
      description: edit.description.trim(),
      amount: Number(edit.amount),
      category: edit.category,
    });
    setEditingId(null);
  };

  const th: React.CSSProperties = {
    textAlign: 'left', padding: '8px 10px', fontSize: '11px',
    color: '#a0a0b0', fontWeight: 600, borderBottom: '1px solid #2d2d4e',
  };
  const td: React.CSSProperties = { padding: '8px 10px', fontSize: '13px' };
  const inp: React.CSSProperties = {
    background: '#0a0a0a', border: '1px solid #6c63ff', color: '#fff',
    borderRadius: '6px', padding: '4px 8px', fontSize: '12px', outline: 'none', width: '100%',
  };
  const miniBtn = (bg: string, color: string): React.CSSProperties => ({
    fontSize: '12px', padding: '3px 7px', borderRadius: '6px',
    background: bg, color, border: 'none', cursor: 'pointer',
  });
  const chip = (active: boolean): React.CSSProperties => ({
    background: active ? '#6c63ff' : '#1a1a2e',
    color: active ? '#fff' : '#a0a0b0',
    border: `1px solid ${active ? '#6c63ff' : '#2d2d4e'}`,
    fontSize: '12px', padding: '5px 10px', borderRadius: '8px', cursor: 'pointer',
  });

  return (
    <div className="glass-card p-5">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="text-sm font-semibold" style={{ color: '#a0a0b0' }}>
          📋 Detalle de Movimientos ({filtered.length})
        </h3>
        <div className="flex flex-wrap gap-2 items-center">
          <input
            placeholder="🔍 Buscar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...inp, border: '1px solid #2d2d4e', width: '160px', padding: '6px 10px' }}
          />
          {(['todos', 'ingreso', 'gasto'] as TypeFilter[]).map((f) => (
            <button key={f} style={chip(typeFilter === f)} onClick={() => setTypeFilter(f)}>
              {f === 'todos' ? 'Todos' : f === 'ingreso' ? '📈 Ingresos' : '📉 Gastos'}
            </button>
          ))}
          <button style={chip(false)} onClick={() => setAll(true)}>＋ Expandir</button>
          <button style={chip(false)} onClick={() => setAll(false)}>－ Contraer</button>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-10 text-sm" style={{ color: '#a0a0b0' }}>
          Sin movimientos en este período 📭
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
            <thead>
              <tr>
                <th style={th}>MM'YY</th>
                <th style={th}>Categoría</th>
                <th style={th}>Descripción</th>
                <th style={{ ...th, textAlign: 'right' }}>Importe</th>
                <th style={{ ...th, textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => {
                const open = isOpen(g.key);
                const bal = g.ingresos - g.gastos;
                return (
                  <React.Fragment key={g.key}>
                    {/* Fila de grupo */}
                    <tr
                      onClick={() => toggle(g.key)}
                      style={{ background: '#1a1a2e', cursor: 'pointer', borderBottom: '1px solid #2d2d4e' }}
                    >
                      <td style={{ ...td, color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}>
                        <span style={{ color: '#6c63ff', marginRight: '8px' }}>{open ? '－' : '＋'}</span>
                        {labelMY(g.key)}
                      </td>
                      <td colSpan={2} style={{ ...td, color: '#a0a0b0', fontSize: '12px' }}>
                        {g.items.length} mov. ·{' '}
                        <span style={{ color: '#00d4aa' }}>+{fmt(g.ingresos)}</span>{' · '}
                        <span style={{ color: '#ff4757' }}>-{fmt(g.gastos)}</span>
                      </td>
                      <td style={{
                        ...td, textAlign: 'right', fontWeight: 700,
                        color: bal >= 0 ? '#00d4aa' : '#ff4757',
                      }}>
                        {bal >= 0 ? '+' : '-'}{fmt(Math.abs(bal))}
                      </td>
                      <td style={td}></td>
                    </tr>

                    {/* Filas de detalle */}
                    {open && g.items.map((t) => {
                      const isEditing = editingId === t.id;
                      return (
                        <tr key={t.id} style={{ borderBottom: '1px solid #1f1f33' }}>
                          <td style={{ ...td, color: '#a0a0b0' }} title={t.date}>
                            {isEditing ? (
                              <input
                                type="date"
                                style={{ ...inp, width: '130px' }}
                                value={edit.date}
                                onChange={(e) => setEdit((f) => ({ ...f, date: e.target.value }))}
                              />
                            ) : (
                              labelMY(g.key)
                            )}
                          </td>
                          <td style={td}>
                            {isEditing ? (
                              <select
                                style={inp}
                                value={edit.category}
                                onChange={(e) => setEdit((f) => ({ ...f, category: e.target.value as Category }))}
                              >
                                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                              </select>
                            ) : (
                              <span
                                style={{
                                  fontSize: '11px', padding: '2px 8px', borderRadius: '999px',
                                  background: (CATEGORY_COLORS[t.category] || '#a4b0be') + '33',
                                  color: CATEGORY_COLORS[t.category] || '#a4b0be',
                                }}
                              >
                                {t.category}
                              </span>
                            )}
                          </td>
                          <td style={{ ...td, color: '#e0e0e0' }}>
                            {isEditing ? (
                              <input
                                style={inp}
                                value={edit.description}
                                onChange={(e) => setEdit((f) => ({ ...f, description: e.target.value }))}
                              />
                            ) : (
                              <>{t.recurringId ? '🔁 ' : ''}{t.description}</>
                            )}
                          </td>
                          <td style={{
                            ...td, textAlign: 'right', fontWeight: 600,
                            color: t.type === 'ingreso' ? '#00d4aa' : '#ff4757',
                          }}>
                            {isEditing ? (
                              <input
                                style={{ ...inp, width: '90px', textAlign: 'right' }}
                                type="number" min="0.01" step="0.01"
                                value={edit.amount}
                                onChange={(e) => setEdit((f) => ({ ...f, amount: e.target.value }))}
                              />
                            ) : (
                              <>{t.type === 'ingreso' ? '+' : '-'}{fmt(t.amount)}</>
                            )}
                          </td>
                          <td style={{ ...td, textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {isEditing ? (
                              <>
                                <button style={miniBtn('#00d4aa22', '#00d4aa')} onClick={() => saveEdit(t.id)}>✔</button>{' '}
                                <button style={miniBtn('#2d2d4e', '#a0a0b0')} onClick={() => setEditingId(null)}>✕</button>
                              </>
                            ) : (
                              <>
                                <button style={miniBtn('#6c63ff22', '#6c63ff')} onClick={() => startEdit(t)}>✏️</button>{' '}
                                <button style={miniBtn('#ff475722', '#ff4757')} onClick={() => deleteTransaction(t.id)}>🗑</button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TransactionTable;
