import { useState } from 'react';
import Groq from 'groq-sdk';
import { useFinanceStore } from '../store/financeStore';
import type { Transaction, RecurringItem } from '../types';

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true,
});

// ── Helpers ────────────────────────────────────────────────
const MONTHS = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const r0 = (n: number) => Math.round(n);
const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const label = (k: string) => `${MONTHS[Number(k.slice(5, 7)) - 1]}'${k.slice(2, 4)}`;

interface MonthAgg { i: number; g: number }

function aggregate(tx: Transaction[]) {
  const byMonth: Record<string, MonthAgg> = {};
  const byMonthCat: Record<string, Record<string, number>> = {};
  tx.forEach((t) => {
    const k = t.date.slice(0, 7);
    if (!byMonth[k]) byMonth[k] = { i: 0, g: 0 };
    if (t.type === 'ingreso') byMonth[k].i += t.amount;
    else {
      byMonth[k].g += t.amount;
      if (!byMonthCat[k]) byMonthCat[k] = {};
      byMonthCat[k][t.category] = (byMonthCat[k][t.category] || 0) + t.amount;
    }
  });
  return { byMonth, byMonthCat };
}

// Anomalías calculadas en código: mes actual vs. media de meses anteriores
function detectAnomalies(
  byMonthCat: Record<string, Record<string, number>>,
  cur: string
): string[] {
  const prev = Object.keys(byMonthCat).filter((k) => k < cur);
  if (prev.length < 2) return [];
  const out: string[] = [];
  const cats = new Set<string>();
  Object.values(byMonthCat).forEach((c) => Object.keys(c).forEach((x) => cats.add(x)));
  cats.forEach((cat) => {
    const avg = prev.reduce((s, k) => s + (byMonthCat[k]?.[cat] || 0), 0) / prev.length;
    const now = byMonthCat[cur]?.[cat] || 0;
    if (avg >= 20 && now > avg * 1.3 && now - avg > 20) {
      out.push(`${cat}: €${r0(now)} vs media €${r0(avg)} (+${r0((now / avg - 1) * 100)}%)`);
    }
  });
  return out;
}

function buildContext(
  tx: Transaction[],
  recurring: RecurringItem[],
  profile: { name: string; monthlyIncome: number; savingsGoal: number }
): string {
  const now = new Date();
  const cur = keyOf(now);
  const { byMonth, byMonthCat } = aggregate(tx);
  const months = Object.keys(byMonth).sort();

  const monthLines = months
    .map((k) => `${label(k)}: ing ${r0(byMonth[k].i)}, gas ${r0(byMonth[k].g)}, saldo ${r0(byMonth[k].i - byMonth[k].g)}`)
    .join('\n');

  const catLines = Object.keys(byMonthCat)
    .sort()
    .map((k) => {
      const cats = Object.entries(byMonthCat[k])
        .sort((a, b) => b[1] - a[1])
        .map(([c, v]) => `${c} ${r0(v)}`)
        .join(', ');
      return `${label(k)}: ${cats}`;
    })
    .join('\n');

  const totalSaldo = months.reduce((s, k) => s + byMonth[k].i - byMonth[k].g, 0);
  const anomalies = detectAnomalies(byMonthCat, cur);

  const fixed = recurring
    .filter((r) => r.active)
    .map((r) => `${r.description} ${r.type === 'ingreso' ? '+' : '-'}${r.amount} (día ${r.dayOfMonth})`)
    .join('; ');

  const last = [...tx]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10)
    .map((t) => `${t.date}|${t.description}|${t.category}|${t.type === 'gasto' ? '-' : '+'}${t.amount}`)
    .join('\n');

  return `HOY: ${now.toISOString().slice(0, 10)} (mes actual ${label(cur)}, incompleto)
PERFIL: ${profile.name || 'usuario'}, ingreso mensual neto €${profile.monthlyIncome}, objetivo ahorro mensual €${profile.savingsGoal}
SALDO ACUMULADO TOTAL: €${r0(totalSaldo)}

RESUMEN MENSUAL (€):
${monthLines || 'sin datos'}

GASTOS POR CATEGORÍA Y MES (€):
${catLines || 'sin datos'}

FIJOS ACTIVOS: ${fixed || 'ninguno'}

ANOMALÍAS DETECTADAS (mes actual vs media anterior): ${anomalies.length ? anomalies.join('; ') : 'ninguna'}

ÚLTIMOS 10 MOVIMIENTOS (fecha|desc|cat|importe):
${last || 'ninguno'}`;
}

const SYSTEM = `Eres FinBot, analista de finanzas personales. Tono cercano y con humor ligero, emojis con moderación. Español.
REGLAS:
- Usa SOLO los datos del contexto. Los totales ya están calculados: no los recalcules ni inventes cifras.
- Si la pregunta no indica periodo y es ambigua (mes, año, rango), PREGUNTA antes de responder.
- El mes actual está incompleto: no lo compares como si estuviera cerrado.
- Para proyecciones y escenarios hipotéticos, explica tus supuestos y da 2-3 opciones con pros y contras.
- Inversión: ofrece escenarios educativos, no asesoramiento personalizado. Menciona siempre el riesgo.
- Formato: usa listas cortas con viñetas y **negrita** para las cifras clave. Evita las tablas salvo que el usuario las pida. Máximo 5 viñetas.
- Datos de mercado (oro, bitcoin...): usa únicamente la sección "MERCADO" si existe. Si no existe, di que no tienes datos en tiempo real. Nunca inventes precios.
- Sé breve: máximo ~150 palabras salvo que pidan detalle.`;

// ── Mercado (plus): solo se consulta si el mensaje lo pide ─────────────
const MARKET_RE = /bitcoin|btc|cripto|\boro\b|plata|mercado|bolsa|inversi/i;
let marketCache: { t: number; text: string } | null = null;

type CgRow = Record<string, { eur?: number; eur_24h_change?: number }>;

async function fetchMarket(): Promise<string> {
  if (marketCache && Date.now() - marketCache.t < 5 * 60 * 1000) return marketCache.text;
  try {
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,pax-gold&vs_currencies=eur&include_24hr_change=true'
    );
    if (!res.ok) return '';
    const j = (await res.json()) as CgRow;
    const fmtRow = (name: string, id: string) => {
      const p = j[id]?.eur;
      const c = j[id]?.eur_24h_change;
      return p ? `${name}: €${r0(p)} (${c !== undefined ? c.toFixed(1) : '?'}% 24h)` : '';
    };
    const text = [fmtRow('Bitcoin', 'bitcoin'), fmtRow('Oro (PAXG, referencia por onza)', 'pax-gold')]
      .filter(Boolean)
      .join('; ');
    marketCache = { t: Date.now(), text };
    return text;
  } catch {
    return '';
  }
}

// ── Respuestas locales (0 tokens) ──────────────────────────────────────
function localAnswer(q: string, tx: Transaction[]): string | null {
  const s = q.toLowerCase();
  const cur = keyOf(new Date());
  const { byMonth, byMonthCat } = aggregate(tx);
  const m = byMonth[cur] || { i: 0, g: 0 };
  const money = (n: number) => `€${n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  if (s.includes('cuánto he gastado este mes'))
    return `📉 En ${label(cur)} llevas gastado ${money(m.g)} (ingresos: ${money(m.i)}, balance: ${money(m.i - m.g)}).`;
  if (s.includes('ingresos del mes'))
    return `📈 Tus ingresos de ${label(cur)} son ${money(m.i)}.`;
  if (s.includes('categoría gasto más') || s.includes('categoria gasto mas')) {
    const top = Object.entries(byMonthCat[cur] || {}).sort((a, b) => b[1] - a[1])[0];
    return top
      ? `🏆 En ${label(cur)} gastas más en ${top[0]}: ${money(top[1])}.`
      : `Aún no hay gastos registrados en ${label(cur)}.`;
  }
  return null;
}

// ── Hook ───────────────────────────────────────────────────────────────
export const useGroq = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [lastTokens, setLastTokens] = useState(0);
  const [sessionTokens, setSessionTokens] = useState(0);
  const { addMessage } = useFinanceStore();

  const sendMessage = async (userMessage: string) => {
    const st = useFinanceStore.getState();

    // Historial previo (últimos 6, sin mensajes de error)
    const history = st.messages
      .filter((m) => !m.content.startsWith('❌') && !m.content.startsWith('💥'))
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    addMessage({ role: 'user', content: userMessage });

    const local = localAnswer(userMessage, st.transactions);
    if (local) {
      addMessage({ role: 'assistant', content: local });
      return;
    }

    setIsLoading(true);
    try {
      const market = MARKET_RE.test(userMessage) ? await fetchMarket() : '';
      const context =
        buildContext(st.transactions, st.recurringItems, st.profile) +
        (market ? `\n\nMERCADO (tiempo real, CoinGecko): ${market}` : '');

      const completion = await groq.chat.completions.create({
        model: st.selectedModel,
        messages: [
          { role: 'system', content: `${SYSTEM}\n\n${context}` },
          ...history,
          { role: 'user', content: userMessage },
        ],
        temperature: 0.5,
        max_tokens: 800,
        ...({ reasoning_effort: 'low' } as object),
      });

      const reply = completion.choices[0]?.message?.content?.trim() || 'No pude procesar eso 😅';
      addMessage({ role: 'assistant', content: reply });

      const used = completion.usage?.total_tokens ?? 0;
      setLastTokens(used);
      setSessionTokens((s) => s + used);
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      if (status === 429) {
        addMessage({
          role: 'assistant',
          content: '⏳ Has llegado al límite del plan gratuito de Groq. Espera un minuto o prueba con el modelo 20B.',
        });
      } else if (err instanceof Error) {
        console.error('❌ Error Groq:', err.message);
        addMessage({ role: 'assistant', content: `❌ Error: ${err.message}` });
      } else {
        addMessage({ role: 'assistant', content: '💥 Error desconocido. Revisa la consola (F12).' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return { sendMessage, isLoading, lastTokens, sessionTokens };
};
