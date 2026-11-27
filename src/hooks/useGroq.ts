import { useState } from 'react';
import Groq from 'groq-sdk';
import { useFinanceStore } from '../store/financeStore';
import type { Transaction } from '../types';

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true,
});

const buildSystemPrompt = (transactions: Transaction[]): string => {
  const total = transactions.reduce(
    (acc, t) => {
      if (t.type === 'ingreso') acc.ingresos += t.amount;
      else acc.gastos += t.amount;
      return acc;
    },
    { ingresos: 0, gastos: 0 }
  );

  const resumen = JSON.stringify(
    transactions.slice(0, 30).map((t) => ({
      fecha: t.date,
      desc: t.description,
      categoria: t.category,
      importe: `${t.type === 'gasto' ? '-' : '+'}€${t.amount}`,
    })),
    null,
    2
  );

  return `Eres FinBot 🤖💰, un experto analista en finanzas personales con un tono humorístico, cercano y directo.
Hablas en español, usas emojis con moderación y siempre das consejos prácticos y accionables.
Cuando el usuario pregunte algo aburrido, lo haces divertido. Cuando algo es grave financieramente, lo dices con humor pero siendo claro.

DATOS FINANCIEROS ACTUALES DEL USUARIO:
- Total ingresos: €${total.ingresos.toFixed(2)}
- Total gastos: €${total.gastos.toFixed(2)}
- Balance: €${(total.ingresos - total.gastos).toFixed(2)}

ÚLTIMAS TRANSACCIONES:
${resumen}

Responde siempre en español. Sé conciso pero útil. Máximo 3-4 párrafos por respuesta.`;
};

export const useGroq = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { transactions, addMessage, selectedModel } = useFinanceStore();

  const sendMessage = async (userMessage: string) => {
    addMessage({ role: 'user', content: userMessage });
    setIsLoading(true);

    try {
      console.log('🤖 Usando modelo:', selectedModel);

      const completion = await groq.chat.completions.create({
        model: selectedModel,
        messages: [
          { role: 'system', content: buildSystemPrompt(transactions) },
          { role: 'user',   content: userMessage },
        ],
        temperature: 0.7,
        max_tokens: 500,
      });

      const reply = completion.choices[0]?.message?.content ?? 'No pude procesar eso 😅';
      addMessage({ role: 'assistant', content: reply });

    } catch (err: unknown) {
      // Log detallado del error real
      if (err instanceof Error) {
        console.error('❌ Error Groq:', err.message);
        addMessage({
          role: 'assistant',
          content: `❌ Error: ${err.message}`,
        });
      } else {
        console.error('❌ Error desconocido:', err);
        addMessage({
          role: 'assistant',
          content: '💥 Error desconocido. Revisa la consola (F12).',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return { sendMessage, isLoading };
};