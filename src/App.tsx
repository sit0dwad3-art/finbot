import React, { useState, useEffect } from 'react';
import Onboarding from './components/Onboarding';
import { useFinanceStore } from './store/financeStore';
import Navbar from './components/Navbar';
import KPICard from './components/KPICard';
import { EvolucionChart, GastosChart } from './components/Charts';
import TransactionTable from './components/TransactionTable';
import ChatBot from './components/ChatBot';
import AddTransactionModal from './components/AddTransactionModal';
import RecurringManager from './components/RecurringManager';
import type { PeriodMode } from './types';

const fmt = (v: number) =>
  `€${v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ── Helpers de período ────────────────────────────────────────────────────
function getPeriodRange(mode: PeriodMode, payrollDay: number): { start: Date; end: Date } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  if (mode === 'year') {
    return { start: new Date(y, 0, 1), end: new Date(y, 11, 31, 23, 59, 59) };
  }
  if (mode === 'month') {
    return { start: new Date(y, m, 1), end: new Date(y, m + 1, 0, 23, 59, 59) };
  }
  // payroll: del día X del mes pasado al día X-1 del mes actual
  const day = payrollDay;
  let start: Date, end: Date;
  if (now.getDate() >= day) {
    start = new Date(y, m, day);
    end   = new Date(y, m + 1, day - 1, 23, 59, 59);
  } else {
    start = new Date(y, m - 1, day);
    end   = new Date(y, m, day - 1, 23, 59, 59);
  }
  return { start, end };
}

const PERIOD_LABELS: Record<PeriodMode, string> = {
  month:   '📅 Mes natural',
  payroll: '💰 Período nómina',
  year:    '📆 Año completo',
};

const App: React.FC = () => {
  const transactions    = useFinanceStore((s) => s.transactions);
  const profile         = useFinanceStore((s) => s.profile);
  const periodConfig    = useFinanceStore((s) => s.periodConfig);
  const setPeriodConfig = useFinanceStore((s) => s.setPeriodConfig);
  const generateRecurring = useFinanceStore((s) => s.generateRecurring);

  const [showModal, setShowModal]         = useState(false);
  const [showRecurring, setShowRecurring] = useState(false);

  // Genera recurrentes al montar la app (una vez por mes)
  useEffect(() => {
    generateRecurring();
  }, []);

  // ── Onboarding guard ────────────────────────────────────
  if (!profile.onboardingDone) return <Onboarding />;

  // ── Filtrar por período ─────────────────────────────────
  const { start, end } = getPeriodRange(periodConfig.mode, periodConfig.payrollDay);
  const periodTx = transactions.filter((t) => {
    const d = new Date(t.date);
    return d >= start && d <= end;
  });

  const { totalIngresos, totalGastos } = periodTx.reduce(
    (acc, t) => {
      if (t.type === 'ingreso') acc.totalIngresos += t.amount;
      else acc.totalGastos += t.amount;
      return acc;
    },
    { totalIngresos: 0, totalGastos: 0 }
  );

  const balance   = totalIngresos - totalGastos;
  const ahorroPct = totalIngresos > 0
    ? ((balance / totalIngresos) * 100).toFixed(1)
    : '0.0';

  const mesGastos = periodTx
    .filter((t) => t.type === 'gasto')
    .reduce((s, t) => s + t.amount, 0);

  // Etiqueta del rango activo
  const rangeLabel = `${start.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })} → ${end.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: '2-digit' })}`;

  return (
    <div style={{ background: '#0a0a0a', minHeight: '100vh', color: '#e0e0e0' }}>
      <Navbar />

      <main className="px-4 sm:px-6 lg:px-8 pt-24 pb-20 max-w-7xl mx-auto">

        {/* ── Header ── */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">👋 Hola, {profile.name}</h1>
            <p className="text-sm mt-0.5" style={{ color: '#a0a0b0' }}>
              Resumen de tus finanzas personales
            </p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            {/* Botón recurrentes */}
            <button
              onClick={() => setShowRecurring(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all hover:opacity-90"
              style={{ background: '#1a1a2e', border: '1px solid #2d2d4e', color: '#a0a0b0' }}
            >
              🔁 Fijos
            </button>
            {/* Botón nueva transacción */}
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-white transition-all hover:opacity-90 hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #6c63ff, #00d4aa)' }}
            >
              ➕ Nueva transacción
            </button>
          </div>
        </div>

        {/* ── Selector de período ── */}
        <div className="glass-card p-4 mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium" style={{ color: '#a0a0b0' }}>Analizar por:</span>
            <div className="flex gap-2 flex-wrap">
              {(['month', 'payroll', 'year'] as PeriodMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setPeriodConfig({ mode: m })}
                  className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all"
                  style={{
                    background: periodConfig.mode === m ? '#6c63ff' : '#1a1a2e',
                    color: periodConfig.mode === m ? '#fff' : '#a0a0b0',
                    border: `1px solid ${periodConfig.mode === m ? '#6c63ff' : '#2d2d4e'}`,
                  }}
                >
                  {PERIOD_LABELS[m]}
                </button>
              ))}
            </div>

            {/* Día de nómina (solo si modo payroll) */}
            {periodConfig.mode === 'payroll' && (
              <div className="flex items-center gap-2 ml-auto">
                <span className="text-xs" style={{ color: '#a0a0b0' }}>Día cobro:</span>
                <input
                  type="number" min="1" max="31"
                  value={periodConfig.payrollDay}
                  onChange={(e) => setPeriodConfig({ payrollDay: Number(e.target.value) })}
                  style={{
                    width: '60px', background: '#0a0a0a', border: '1px solid #6c63ff',
                    color: '#fff', borderRadius: '6px', padding: '4px 8px',
                    fontSize: '12px', outline: 'none', textAlign: 'center',
                  }}
                />
              </div>
            )}

            {/* Rango activo */}
            <span
              className="text-xs px-2 py-1 rounded-lg ml-auto"
              style={{ background: '#6c63ff22', color: '#6c63ff', border: '1px solid #6c63ff44' }}
            >
              {rangeLabel}
            </span>
          </div>
        </div>

        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KPICard
            title="Total Ingresos"
            value={fmt(totalIngresos)}
            subtitle={rangeLabel}
            icon="📈"
            trend="up"
            trendValue={`+${fmt(totalIngresos)}`}
            glowColor="#00d4aa"
          />
          <KPICard
            title="Total Gastos"
            value={fmt(totalGastos)}
            subtitle={rangeLabel}
            icon="📉"
            trend="down"
            trendValue={`-${fmt(totalGastos)}`}
            glowColor="#ff4757"
          />
          <KPICard
            title="Balance"
            value={fmt(balance)}
            subtitle="Ingresos - Gastos"
            icon="💰"
            trend={balance >= 0 ? 'up' : 'down'}
            trendValue={balance >= 0 ? 'Positivo' : 'Negativo'}
            glowColor="#6c63ff"
          />
          <KPICard
            title="Tasa de Ahorro"
            value={`${ahorroPct}%`}
            subtitle={`Gastos período: ${fmt(mesGastos)}`}
            icon="🏦"
            trend={Number(ahorroPct) >= 20 ? 'up' : 'neutral'}
            trendValue={Number(ahorroPct) >= 20 ? 'Excelente' : 'Mejorable'}
            glowColor="#ffa502"
          />
        </div>

        {/* ── Charts ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <EvolucionChart periodStart={start} periodEnd={end} mode={periodConfig.mode} />
          <GastosChart periodStart={start} periodEnd={end} />
        </div>

        {/* ── Table ── */}
        <TransactionTable periodStart={start} periodEnd={end} />
      </main>

      <ChatBot />
      {showModal    && <AddTransactionModal onClose={() => setShowModal(false)} />}
      {showRecurring && <RecurringManager   onClose={() => setShowRecurring(false)} />}
    </div>
  );
};

export default App;