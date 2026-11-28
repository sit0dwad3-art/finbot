import React from 'react';

export type BackfillMode = 'next' | 'current' | 'year' | 'custom';

const MONTHS = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre',
];

// Devuelve "YYYY-MM" de inicio, o null si no se genera nada hoy
export const resolveStartMonth = (mode: BackfillMode, custom: string): string | null => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  if (mode === 'next') return null;
  if (mode === 'current') return `${y}-${m}`;
  if (mode === 'year') return `${y}-01`;
  return custom || `${y}-${m}`;
};

// Cuenta los meses entre start y el mes actual (ambos incluidos)
const countMonths = (start: string | null): number => {
  if (!start) return 0;
  const now = new Date();
  const [sy, sm] = start.split('-').map(Number);
  const diff = (now.getFullYear() - sy) * 12 + (now.getMonth() + 1 - sm) + 1;
  return diff > 0 ? diff : 0;
};

interface Props {
  mode: BackfillMode;
  custom: string;
  onModeChange: (m: BackfillMode) => void;
  onCustomChange: (v: string) => void;
  amount?: number;
}

const OPTIONS: { value: BackfillMode; label: string; hint: string }[] = [
  { value: 'next', label: 'Desde el mes que viene', hint: 'No genera nada ahora' },
  { value: 'current', label: 'Desde este mes', hint: 'Mes actual y siguientes' },
  { value: 'year', label: 'Desde enero de este año', hint: 'Genera los meses atrasados' },
  { value: 'custom', label: 'Desde un mes concreto', hint: 'Elige mes y año de inicio' },
];

const selectStyle: React.CSSProperties = {
  background: '#0a0a0a', border: '1px solid #2d2d4e', color: '#e0e0e0',
  borderRadius: '8px', padding: '7px 10px', fontSize: '13px', outline: 'none', flex: 1,
};

const BackfillSelector: React.FC<Props> = ({
  mode, custom, onModeChange, onCustomChange, amount,
}) => {
  const now = new Date();
  const cy = now.getFullYear();
  const years = Array.from({ length: 6 }, (_, i) => cy - 4 + i);

  const [cYear, cMonth] = custom
    ? custom.split('-').map(Number)
    : [cy, now.getMonth() + 1];

  const setCustom = (y: number, m: number) =>
    onCustomChange(`${y}-${String(m).padStart(2, '0')}`);

  const start = resolveStartMonth(mode, custom);
  const n = countMonths(start);

  return (
    <div
      className="p-3 rounded-xl flex flex-col gap-2"
      style={{ background: '#12121f', border: '1px solid #6c63ff44' }}
    >
      <p className="text-xs font-semibold text-white">¿Desde cuándo lo genero?</p>

      {OPTIONS.map((o) => (
        <label
          key={o.value}
          className="flex items-start gap-2 cursor-pointer p-2 rounded-lg transition-all"
          style={{
            background: mode === o.value ? '#6c63ff22' : 'transparent',
            border: `1px solid ${mode === o.value ? '#6c63ff' : '#2d2d4e'}`,
          }}
        >
          <input
            type="radio"
            checked={mode === o.value}
            onChange={() => {
              onModeChange(o.value);
              if (o.value === 'custom' && !custom) setCustom(cYear, cMonth);
            }}
            style={{ marginTop: '3px' }}
          />
          <span>
            <span className="text-sm text-white block">{o.label}</span>
            <span className="text-xs" style={{ color: '#a0a0b0' }}>{o.hint}</span>
          </span>
        </label>
      ))}

      {mode === 'custom' && (
        <div className="flex gap-2">
          <select
            style={selectStyle}
            value={cMonth}
            onChange={(e) => setCustom(cYear, Number(e.target.value))}
          >
            {MONTHS.map((name, i) => (
              <option key={name} value={i + 1}>{name}</option>
            ))}
          </select>
          <select
            style={selectStyle}
            value={cYear}
            onChange={(e) => setCustom(Number(e.target.value), cMonth)}
          >
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      )}

      {/* Vista previa */}
      <div
        className="text-xs p-2 rounded-lg"
        style={{ background: '#1a1a2e', color: '#a0a0b0' }}
      >
        {n === 0 && 'No se generará nada ahora; empezará el mes que viene.'}
        {n > 0 && (
          <>
            Se crearán <strong style={{ color: '#fff' }}>{n}</strong>{' '}
            {n === 1 ? 'transacción' : 'transacciones'}
            {amount && amount > 0 && (
              <> por un total de{' '}
                <strong style={{ color: '#fff' }}>
                  €{(n * amount).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                </strong>
              </>
            )}
            , desde {MONTHS[Number((start as string).slice(5, 7)) - 1]} {(start as string).slice(0, 4)}.
          </>
        )}
      </div>
    </div>
  );
};

export default BackfillSelector;