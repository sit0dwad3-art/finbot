import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useFinanceStore } from '../store/financeStore';
import { CATEGORY_COLORS } from '../data/mockData';

// ── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (v: number) => `€${v.toLocaleString('es-ES', { minimumFractionDigits: 0 })}`;

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card p-3 text-sm">
      <p className="font-semibold text-white mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {fmt(p.value)}
        </p>
      ))}
    </div>
  );
};

// ── Line Chart ────────────────────────────────────────────────────────────────
export const EvolucionChart: React.FC = () => {
  const transactions = useFinanceStore((s) => s.transactions);

  const monthly = transactions.reduce((acc, t) => {
    const month = t.date.slice(0, 7);
    if (!acc[month]) acc[month] = { month, ingresos: 0, gastos: 0 };
    if (t.type === 'ingreso') acc[month].ingresos += t.amount;
    else acc[month].gastos += t.amount;
    return acc;
  }, {} as Record<string, { month: string; ingresos: number; gastos: number }>);

  const data = Object.values(monthly)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((d) => ({ ...d, month: d.month.slice(5) + '/' + d.month.slice(2, 4) }));

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold mb-4" style={{ color: '#a0a0b0' }}>
        📅 Evolución Mensual
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2d2d4e" />
          <XAxis dataKey="month" stroke="#a0a0b0" tick={{ fontSize: 11 }} />
          <YAxis stroke="#a0a0b0" tick={{ fontSize: 11 }} tickFormatter={fmt} />
          <Tooltip content={<CustomTooltip />} />
          <Line type="monotone" dataKey="ingresos" name="Ingresos"
            stroke="#00d4aa" strokeWidth={2} dot={{ fill: '#00d4aa', r: 4 }} />
          <Line type="monotone" dataKey="gastos" name="Gastos"
            stroke="#ff4757" strokeWidth={2} dot={{ fill: '#ff4757', r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

// ── Pie Chart ─────────────────────────────────────────────────────────────────
export const GastosChart: React.FC = () => {
  const transactions = useFinanceStore((s) => s.transactions);

  const byCategory = transactions
    .filter((t) => t.type === 'gasto')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const data = Object.entries(byCategory)
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold mb-4" style={{ color: '#a0a0b0' }}>
        🍩 Gastos por Categoría
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
            paddingAngle={3} dataKey="value">
            {data.map((entry) => (
              <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || '#a4b0be'} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => [fmt(value as number), '']} />
          <Legend
            formatter={(value) => <span style={{ color: '#a0a0b0', fontSize: 11 }}>{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};