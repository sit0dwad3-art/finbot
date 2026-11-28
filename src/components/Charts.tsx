import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useFinanceStore } from '../store/financeStore';
import { CATEGORY_COLORS } from '../data/mockData';
import type { PeriodMode } from '../types';

const fmt = (v: number) => `€${v.toLocaleString('es-ES', { minimumFractionDigits: 0 })}`;

const MONTHS_SHORT = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const parseLocal = (s: string) => new Date(s + 'T00:00:00');

const CustomTooltip = ({ active, payload, label }: {
  active?: boolean;
  payload?: { name: string; value: number | null; color: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card p-3 text-sm">
      <p className="font-semibold text-white mb-1">{label}</p>
      {payload
        .filter((p) => p.value !== null && p.value !== undefined)
        .map((p) => (
          <p key={p.name} style={{ color: p.color }}>{p.name}: {fmt(p.value as number)}</p>
        ))}
    </div>
  );
};

interface ChartProps {
  periodStart: Date;
  periodEnd: Date;
  mode?: PeriodMode;
}

type CategoryData = Record<string, number>;

interface Row {
  month: string;
  ingresos: number;
  gastos: number;
  saldo: number | null;
}

// ── Line Chart ──────────────────────────────────────────────────────────────
export const EvolucionChart: React.FC<ChartProps> = ({ periodStart, periodEnd }) => {
  const transactions = useFinanceStore((s) => s.transactions);

  const showYear = periodStart.getFullYear() !== periodEnd.getFullYear();
  const today = new Date();

  const rows: Row[] = [];
  let y = periodStart.getFullYear();
  let m = periodStart.getMonth();
  const endY = periodEnd.getFullYear();
  const endM = periodEnd.getMonth();

  while (y < endY || (y === endY && m <= endM)) {
    const key = `${y}-${String(m + 1).padStart(2, '0')}`;
    const monthStart = new Date(y, m, 1);
    const monthEnd = new Date(y, m + 1, 0, 23, 59, 59);
    // El saldo real llega como máximo hasta hoy
    const cutoff = monthEnd > today ? today : monthEnd;

    let ingresos = 0;
    let gastos = 0;
    let acumulado = 0;

    transactions.forEach((t) => {
      const d = parseLocal(t.date);
      const signed = t.type === 'ingreso' ? t.amount : -t.amount;

      // Saldo real: acumulado de TODO el histórico hasta el corte
      if (d <= cutoff) acumulado += signed;

      // Ingresos y gastos del mes, dentro del rango activo
      if (t.date.startsWith(key) && d >= periodStart && d <= periodEnd) {
        if (t.type === 'ingreso') ingresos += t.amount;
        else gastos += t.amount;
      }
    });

    const yy = String(y).slice(2);
    rows.push({
      month: showYear ? `${MONTHS_SHORT[m]} ${yy}` : MONTHS_SHORT[m],
      ingresos,
      gastos,
      saldo: monthStart > today ? null : acumulado,
    });

    m += 1;
    if (m > 11) { m = 0; y += 1; }
  }

  const hasData = rows.some((r) => r.ingresos > 0 || r.gastos > 0);

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold mb-4" style={{ color: '#a0a0b0' }}>
        📅 Evolución del Período
      </h3>
      {!hasData ? (
        <div className="flex items-center justify-center h-52 text-sm" style={{ color: '#a0a0b0' }}>
          Sin datos en este período 📭
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2d2d4e" />
            <XAxis dataKey="month" stroke="#a0a0b0" tick={{ fontSize: 11 }} />
            <YAxis stroke="#a0a0b0" tick={{ fontSize: 11 }} tickFormatter={fmt} />
            <Tooltip content={<CustomTooltip />} />
            <Legend formatter={(value: string) => (
              <span style={{ color: '#a0a0b0', fontSize: 11 }}>{value}</span>
            )} />
            <Line type="monotone" dataKey="ingresos" name="Ingresos"
              stroke="#00d4aa" strokeWidth={2} dot={{ fill: '#00d4aa', r: 4 }} />
            <Line type="monotone" dataKey="gastos" name="Gastos"
              stroke="#ff4757" strokeWidth={2} dot={{ fill: '#ff4757', r: 4 }} />
            <Line type="monotone" dataKey="saldo" name="Saldo real"
              stroke="#6c63ff" strokeWidth={2} strokeDasharray="6 4"
              dot={{ fill: '#6c63ff', r: 3 }} connectNulls={false} />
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
    const d = parseLocal(t.date);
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
        <ResponsiveContainer width="100%" height={240}>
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
