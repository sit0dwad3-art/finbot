import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useFinanceStore } from '../store/financeStore';
import { CATEGORY_COLORS } from '../data/mockData';
import type { PeriodMode } from '../types';

const fmt = (v: number) => `€${v.toLocaleString('es-ES', { minimumFractionDigits: 0 })}`;

const CustomTooltip = ({ active, payload, label }: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card p-3 text-sm">
      <p className="font-semibold text-white mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: {fmt(p.value)}</p>
      ))}
    </div>
  );
};

interface ChartProps {
  periodStart: Date;
  periodEnd: Date;
  mode?: PeriodMode;
}

type MonthlyData = Record<string, { month: string; ingresos: number; gastos: number }>;
type CategoryData = Record<string, number>;

// ── Line Chart ──────────────────────────────────────────────────────────────
export const EvolucionChart: React.FC<ChartProps> = ({ periodStart, periodEnd }) => {
  const transactions = useFinanceStore((s) => s.transactions);

  const filtered = transactions.filter((t) => {
    const d = new Date(t.date);
    return d >= periodStart && d <= periodEnd;
  });

  const grouped = filtered.reduce<MonthlyData>((acc, t) => {
    const key = t.date.slice(0, 7);
    if (!acc[key]) acc[key] = { month: key, ingresos: 0, gastos: 0 };
    if (t.type === 'ingreso') acc[key].ingresos += t.amount;
    else acc[key].gastos += t.amount;
    return acc;
  }, {});

  const data = Object.values(grouped)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((d) => ({
      ...d,
      month: d.month.slice(5) + '/' + d.month.slice(2, 4),
    }));

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold mb-4" style={{ color: '#a0a0b0' }}>
        📅 Evolución del Período
      </h3>
      {data.length === 0 ? (
        <div className="flex items-center justify-center h-52 text-sm" style={{ color: '#a0a0b0' }}>
          Sin datos en este período 📭
        </div>
      ) : (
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
      )}
    </div>
  );
};

// ── Pie Chart ───────────────────────────────────────────────────────────────
export const GastosChart: React.FC<ChartProps> = ({ periodStart, periodEnd }) => {
  const transactions = useFinanceStore((s) => s.transactions);

  const filtered = transactions.filter((t) => {
    const d = new Date(t.date);
    return t.type === 'gasto' && d >= periodStart && d <= periodEnd;
  });

  const byCategory = filtered.reduce<CategoryData>((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {});

  const data = Object.entries(byCategory)
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold mb-4" style={{ color: '#a0a0b0' }}>
        🍩 Gastos por Categoría
      </h3>
      {data.length === 0 ? (
        <div className="flex items-center justify-center h-52 text-sm" style={{ color: '#a0a0b0' }}>
          Sin gastos en este período 🎉
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
              paddingAngle={3} dataKey="value">
              {data.map((entry) => (
                <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || '#a4b0be'} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => [fmt(value as number), '']} />
            <Legend formatter={(value: string) => (
              <span style={{ color: '#a0a0b0', fontSize: 11 }}>{value}</span>
            )} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};