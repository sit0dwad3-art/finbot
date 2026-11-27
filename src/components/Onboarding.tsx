import React, { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';

const steps = [
  { key: 'name',          label: '¿Cómo te llamas?',                    placeholder: 'Tu nombre',         type: 'text',   emoji: '👋' },
  { key: 'monthlyIncome', label: '¿Cuál es tu ingreso mensual neto?',   placeholder: 'Ej: 2800',          type: 'number', emoji: '💰' },
  { key: 'savingsGoal',   label: '¿Cuánto quieres ahorrar al mes?',     placeholder: 'Ej: 400',           type: 'number', emoji: '🎯' },
];

const Onboarding: React.FC = () => {
  const { setProfile, completeOnboarding } = useFinanceStore();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ name: '', monthlyIncome: '', savingsGoal: '' });
  const [animating, setAnimating] = useState(false);

  const current = steps[step];
  const isLast = step === steps.length - 1;
  const value = values[current.key as keyof typeof values];

  const next = () => {
    if (!value.trim()) return;
    if (isLast) {
      setProfile({
        name: values.name,
        monthlyIncome: parseFloat(values.monthlyIncome),
        savingsGoal: parseFloat(values.savingsGoal),
      });
      completeOnboarding();
      return;
    }
    setAnimating(true);
    setTimeout(() => {
      setStep((s) => s + 1);
      setAnimating(false);
    }, 300);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') next();
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0a0a0a',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: '32px',
    }}>
      {/* Logo */}
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '56px', marginBottom: '8px' }}>🤖💰</div>
        <h1 style={{ margin: 0, fontSize: '28px', fontWeight: 800,
          background: 'linear-gradient(135deg, #6c63ff, #00d4aa)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          FinBot IA
        </h1>
        <p style={{ margin: '4px 0 0', color: '#a0a0b0', fontSize: '14px' }}>
          Tu asistente de finanzas personales
        </p>
      </div>

      {/* Card */}
      <div style={{
        width: '100%', maxWidth: '420px',
        background: '#12121f',
        border: '1px solid #2d2d4e',
        borderRadius: '20px',
        padding: '40px 36px',
        boxShadow: '0 0 60px rgba(108,99,255,0.15)',
        opacity: animating ? 0 : 1,
        transform: animating ? 'translateY(10px)' : 'translateY(0)',
        transition: 'all 0.3s ease',
      }}>
        {/* Progreso */}
        <div style={{ display: 'flex', gap: '6px', marginBottom: '32px' }}>
          {steps.map((_, i) => (
            <div key={i} style={{
              flex: 1, height: '3px', borderRadius: '2px',
              background: i <= step
                ? 'linear-gradient(90deg, #6c63ff, #00d4aa)'
                : '#2d2d4e',
              transition: 'background 0.4s',
            }} />
          ))}
        </div>

        <p style={{ fontSize: '13px', color: '#6c63ff', margin: '0 0 8px', fontWeight: 600 }}>
          Paso {step + 1} de {steps.length}
        </p>
        <h2 style={{ margin: '0 0 24px', fontSize: '20px', color: '#fff', fontWeight: 700 }}>
          {current.emoji} {current.label}
        </h2>

        <input
          autoFocus
          type={current.type}
          placeholder={current.placeholder}
          value={value}
          onChange={(e) => setValues((v) => ({ ...v, [current.key]: e.target.value }))}
          onKeyDown={handleKey}
          style={{
            width: '100%', fontSize: '16px', padding: '14px 16px',
            borderRadius: '12px', background: '#0a0a0a',
            border: '1px solid #2d2d4e', color: '#fff', outline: 'none',
            boxSizing: 'border-box',
            transition: 'border-color 0.2s',
          }}
          onFocus={(e) => e.target.style.borderColor = '#6c63ff'}
          onBlur={(e) => e.target.style.borderColor = '#2d2d4e'}
        />

        <button
          onClick={next}
          disabled={!value.trim()}
          style={{
            width: '100%', marginTop: '16px', padding: '14px',
            borderRadius: '12px', border: 'none', cursor: 'pointer',
            fontSize: '15px', fontWeight: 700, color: '#fff',
            background: value.trim()
              ? 'linear-gradient(135deg, #6c63ff, #00d4aa)'
              : '#2d2d4e',
            transition: 'all 0.3s',
          }}
        >
          {isLast ? '🚀 Empezar con FinBot' : 'Continuar →'}
        </button>
      </div>

      <p style={{ color: '#3d3d5e', fontSize: '12px' }}>
        🔒 Tus datos se guardan solo en este dispositivo
      </p>
    </div>
  );
};

export default Onboarding;