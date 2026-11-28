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
import type { PeriodConfig } from './types';

const fmt = (v: number) =>
  `€${v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const MONTHS_SHORT = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const MONTHS_LONG = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre',
];

const parseLocal = (s: string) => new Date(s + 'T00:00:00');

// Suma/resta meses y normaliza el año
function addMonths(y: number, m: number, delta: number) {
  const total = y * 12 + m + delta;
  return { y: Math.floor(total / 12), m: ((total % 12) + 12) % 12 };
}

// ── Resolver el rango activo ─────────────────────────────────────────────
function resolveRange(cfg: PeriodConfig) {
  const now = new Date();
  const cy = now.getFullYear();
  const cm = now.getMonth();

  if (cfg.mode === 'payroll') {
    const day = cfg.payrollDay;
    let start: Date, end: Date;
    if (now.getDate() >= day) {
      start = new Date(cy, cm, day);
      end = new Date(cy, cm + 1, day - 1, 23, 59, 59);
    } else {
      start = new Date(cy, cm - 1, day);
      end = new Date(cy, cm, day - 1, 23, 59, 59);
    }
    const label =
      `${start.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })} → ` +
      `${end.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: '2-digit' })}`;
    return { start, end, label, fy: cy, fm: cm, ty: cy, tm: cm };
  }

  let fy = cfg.fromYear ?? cy;
  let fm = cfg.fromMonth ?? cm;
  let ty = cfg.toYear ?? cy;
  let tm = cfg.toMonth ?? cm;

  // Compatibilidad con el antiguo modo "year"
  if (cfg.mode === 'year') { fy = cy; fm = 0; ty = cy; tm = 11; }

  // Si "Desde" es posterior a "Hasta", se intercambian
  if (fy * 12 + fm > ty * 12 + tm) {
    [fy, ty] = [ty, fy];
    [fm, tm] = [tm, fm];
  }

  const start = new Date(fy, fm, 1);
  const end = new Date(ty, tm + 1, 0, 23, 59, 59);
  const label =
    fy === ty && fm === tm
      ? `${MONTHS_LONG[fm]} ${fy}`
      : `${MONTHS_SHORT[fm]} ${fy} → ${MONTHS_SHORT[tm]} ${ty}`;
  return { start, end, label, fy, fm, ty, tm };
}

const selectStyle: React.CSSProperties = {
  background: '#0a0a0a',
  border: '1px solid #2d2d4e',
  color: '#e0e0e0',
  borderRadius: '8px',
  padding: '5px 8px',
  fontSize: '12px',
  outline: 'none',
};

const App: React.FC = () => {
  const transactions = useFinanceStore((s) => s.transactions);
  const profile = useFinanceStore((s) => s.profile);
  const periodConfig = useFinanceStore((s) => s.periodConfig);
  const setPeriodConfig = useFinanceStore((s) => s.setPeriodConfig);
  const generateRecurring = useFinanceStore((s) => s.generateRecurring);

  const [showModal, setShowModal] = useState(false);
  const [showRecurring, setShowRecurring] = useState(false);

  useEffect(() => {
    generateRecurring();
  }, []);

  if (!profile.onboardingDone) return <Onboarding />;

  const { start, end, label: rangeLabel, fy, fm, ty, tm } = resolveRange(periodConfig);
  const isPayroll = periodConfig.mode === 'payroll';

  const periodTx = transactions.filter((t) => {
    const d = parseLocal(t.date);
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

  const balance = totalIngresos - totalGastos;
  const ahorroPct = totalIngresos > 0 ? ((balance / totalIngresos) * 100).toFixed(1) : '0.0';

  // ── Botones rápidos ──
  const now = new Date();
  const cy = now.getFullYear();
  const cm = now.getMonth();

  const setRange = (a: { y: number; m: number }, b: { y: number; m: number }) =>
    setPeriodConfig({
      mode: 'month',
      fromYear: a.y, fromMonth: a.m,
      toYear: b.y, toMonth: b.m,
    });

  const quick = [
    { label: 'Mes actual', run: () => setRange({ y: cy, m: cm }, { y: cy, m: cm }) },
    { label: `Año ${cy}`, run: () => setRange({ y: cy, m: 0 }, { y: cy, m: 11 }) },
    { label: 'Últimos 3 meses', run: () => setRange(addMonths(cy, cm, -2), { y: cy, m: cm }) },
    { label: 'Últimos 12 meses', run: () => setRange(addMonths(cy, cm, -11), { y: cy, m: cm }) },
  ];

  const years = Array.from({ length: 7 }, (_, i) => cy - 3 + i);

  const chip = (active: boolean): React.CSSProperties => ({
    background: active ? '#6c63ff' : '#1a1a2e',
    color: active ? '#fff' : '#a0a0b0',
    border: `1px solid ${active ? '#6c63ff' : '#2d2d4e'}`,
  });

  return (
    <div style={{ background: '#0a0a0a', minHeight: '100vh', color: '#e0e0e0' }}>
      <Navbar />

      <main className="px-4 sm:px-6 lg:px-8 pt-24 pb-20 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">👋 Hola, {profile.name}</h1>
            <p className="text-sm mt-0.5" style={{ color: '#a0a0b0' }}>
              Resumen de tus finanzas personales
            </p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button
              onClick={() => setShowRecurring(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all hover:opacity-90"
              style={{ background: '#1a1a2e', border: '1px solid #2d2d4e', color: '#a0a0b0' }}
            >
              🔁 Fijos
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-white transition-all hover:opacity-90 hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #6c63ff, #00d4aa)' }}
            >
              ➕ Nueva transacción
            </button>
          </div>
        </div>

        {/* ── Segmentador estilo Power BI ── */}
        <div className="glass-card p-4 mb-6 flex flex-col gap-3">
          {/* Fila 1: modo */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium" style={{ color: '#a0a0b0' }}>Analizar por:</span>
            <button
              onClick={() => setPeriodConfig({ mode: 'month' })}
              className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all"
              style={chip(!isPayroll)}
            >
              📅 Meses / Años
            </button>
            <button
              onClick={() => setPeriodConfig({ mode: 'payroll' })}
              className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all"
              style={chip(isPayroll)}
            >
              💰 Período nómina
            </button>

            <span
              className="text-xs px-2 py-1 rounded-lg ml-auto"
              style={{ background: '#6c63ff22', color: '#6c63ff', border: '1px solid #6c63ff44' }}
            >
              {rangeLabel}
            </span>
          </div>

          {/* Fila 2: segmentador o día de nómina */}
          {!isPayroll ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs" style={{ color: '#a0a0b0' }}>Desde</span>
                <select
                  style={selectStyle}
                  value={fm}
                  onChange={(e) =>
                    setPeriodConfig({ mode: 'month', fromMonth: Number(e.target.value), fromYear: fy, toMonth: tm, toYear: ty })
                  }
                >
                  {MONTHS_LONG.map((n, i) => <option key={n} value={i}>{n}</option>)}
                </select>
                <select
                  style={selectStyle}
                  value={fy}
                  onChange={(e) =>
                    setPeriodConfig({ mode: 'month', fromYear: Number(e.target.value), fromMonth: fm, toMonth: tm, toYear: ty })
                  }
                >
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>

                <span className="text-xs ml-2" style={{ color: '#a0a0b0' }}>Hasta</span>
                <select
                  style={selectStyle}
                  value={tm}
                  onChange={(e) =>
                    setPeriodConfig({ mode: 'month', toMonth: Number(e.target.value), toYear: ty, fromMonth: fm, fromYear: fy })
                  }
                >
                  {MONTHS_LONG.map((n, i) => <option key={n} value={i}>{n}</option>)}
                </select>
                <select
                  style={selectStyle}
                  value={ty}
                  onChange={(e) =>
                    setPeriodConfig({ mode: 'month', toYear: Number(e.target.value), toMonth: tm, fromMonth: fm, fromYear: fy })
                  }
                >
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                {quick.map((q) => (
                  <button
                    key={q.label}
                    onClick={q.run}
                    className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all hover:opacity-90"
                    style={{ background: '#1a1a2e', color: '#a0a0b0', border: '1px solid #2d2d4e' }}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs" style={{ color: '#a0a0b0' }}>Día de cobro:</span>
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
        </div>

        {/* KPI Cards */}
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
            subtitle={`Gastos período: ${fmt(totalGastos)}`}
            icon="🏦"
            trend={Number(ahorroPct) >= 20 ? 'up' : 'neutral'}
            trendValue={Number(ahorroPct) >= 20 ? 'Excelente' : 'Mejorable'}
            glowColor="#ffa502"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <EvolucionChart periodStart={start} periodEnd={end} />
          <GastosChart periodStart={start} periodEnd={end} />
        </div>

        {/* Table */}
        <TransactionTable periodStart={start} periodEnd={end} />
      </main>

      <ChatBot />
      {showModal && <AddTransactionModal onClose={() => setShowModal(false)} />}
      {showRecurring && <RecurringManager onClose={() => setShowRecurring(false)} />}
    </div>
  );
};

export default App;
