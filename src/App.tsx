import React, { useState } from 'react';
import Onboarding from './components/Onboarding';
import { useFinanceStore } from './store/financeStore';
import Navbar from './components/Navbar';
import KPICard from './components/KPICard';
import { EvolucionChart, GastosChart } from './components/Charts';
import TransactionTable from './components/TransactionTable';
import ChatBot from './components/ChatBot';
import AddTransactionModal from './components/AddTransactionModal';

const fmt = (v: number) =>
  `€${v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const App: React.FC = () => {
  const transactions = useFinanceStore((s) => s.transactions);
  const profile      = useFinanceStore((s) => s.profile);
  const [showModal, setShowModal] = useState(false);

  // ── Onboarding guard ──────────────────────────────────────
  if (!profile.onboardingDone) {
    return <Onboarding />;
  }

  // ── KPI calculations ──────────────────────────────────────
  const { totalIngresos, totalGastos } = transactions.reduce(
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

  // ── KPI del mes actual ────────────────────────────────────
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthTx = transactions.filter((t) => t.date.startsWith(currentMonth));
  const mesGastos = monthTx
    .filter((t) => t.type === 'gasto')
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div style={{ background: '#0a0a0a', minHeight: '100vh', color: '#e0e0e0' }}>
      <Navbar />

      <main className="px-4 sm:px-6 lg:px-8 pt-24 pb-20 max-w-7xl mx-auto">

        {/* Page title + Add button */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">
              👋 Hola, {profile.name}
            </h1>
            <p className="text-sm mt-0.5" style={{ color: '#a0a0b0' }}>
              Resumen de tus finanzas personales
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-white transition-all hover:opacity-90 hover:scale-105"
            style={{ background: 'linear-gradient(135deg, #6c63ff, #00d4aa)' }}
          >
            ➕ Nueva transacción
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KPICard
            title="Total Ingresos"
            value={fmt(totalIngresos)}
            subtitle="Todos los períodos"
            icon="📈"
            trend="up"
            trendValue="+12%"
            glowColor="#00d4aa"
          />
          <KPICard
            title="Total Gastos"
            value={fmt(totalGastos)}
            subtitle="Todos los períodos"
            icon="📉"
            trend="down"
            trendValue="-5%"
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
            subtitle={`Gastos este mes: ${fmt(mesGastos)}`}
            icon="🏦"
            trend={Number(ahorroPct) >= 20 ? 'up' : 'neutral'}
            trendValue={Number(ahorroPct) >= 20 ? 'Excelente' : 'Mejorable'}
            glowColor="#ffa502"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <EvolucionChart />
          <GastosChart />
        </div>

        {/* Table */}
        <TransactionTable />
      </main>

      <ChatBot />
      {showModal && <AddTransactionModal onClose={() => setShowModal(false)} />}
    </div>
  );
};

export default App;