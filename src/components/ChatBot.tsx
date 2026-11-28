import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useFinanceStore } from '../store/financeStore';
import financeloco from '../assets/financeloco.png';
import { useGroq } from '../hooks/useGroq';
import { GROQ_MODELS } from '../data/mockData';

const QUICK_QUESTIONS = [
  '💸 ¿Cuánto he gastado este mes?',
  '📈 ¿Cuáles son mis ingresos del mes?',
  '📊 Análisis financiero del mes',
  '💡 Dame ideas para ahorrar',
  '🏆 ¿En qué categoría gasto más?',
];

// ── Estilos del Markdown (fuera del componente: no se recrean) ──
const mdStyles = `
  .fb-md { font-size: 13px; line-height: 1.5; }
  .fb-md > *:first-child { margin-top: 0; }
  .fb-md > *:last-child { margin-bottom: 0; }
  .fb-md p { margin: 0 0 8px; }
  .fb-md h1, .fb-md h2, .fb-md h3, .fb-md h4 {
    font-size: 13px; font-weight: 700; color: #fff; margin: 10px 0 6px;
  }
  .fb-md strong { color: #fff; }
  .fb-md ul, .fb-md ol { margin: 0 0 8px; padding-left: 18px; }
  .fb-md ul { list-style: disc; }
  .fb-md ol { list-style: decimal; }
  .fb-md li { margin-bottom: 3px; }
  .fb-md hr { border: none; border-top: 1px solid #2d2d4e; margin: 8px 0; }
  .fb-md code {
    background: #0a0a0a; padding: 1px 5px; border-radius: 4px; font-size: 12px;
  }
  .fb-md .tbl { overflow-x: auto; margin: 0 0 8px; }
  .fb-md table { border-collapse: collapse; width: 100%; font-size: 11.5px; }
  .fb-md th, .fb-md td {
    border: 1px solid #2d2d4e; padding: 4px 6px; text-align: left; vertical-align: top;
  }
  .fb-md th { background: #12121f; color: #a0a0b0; font-weight: 600; }
  .fb-md tr:nth-child(even) td { background: #16162a; }
`;

const ChatBot: React.FC = () => {
  const { isChatOpen, toggleChat, messages, clearMessages, selectedModel, setSelectedModel } =
    useFinanceStore();
  const { sendMessage, isLoading, lastTokens, sessionTokens } = useGroq();
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  // ── Drag del panel ────────────────────────────────────────
  const panelRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ mx: 0, my: 0, ox: 0, oy: 0 });

  const onDragStart = (e: React.MouseEvent) => {
    setDragging(true);
    dragStart.current = { mx: e.clientX, my: e.clientY, ox: offset.x, oy: offset.y };
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      setOffset({
        x: dragStart.current.ox + (e.clientX - dragStart.current.mx),
        y: dragStart.current.oy + (e.clientY - dragStart.current.my),
      });
    };
    const onUp = () => setDragging(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [dragging]);

  // ── Auto scroll mensajes ──────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || isLoading) return;
    setInput('');
    await sendMessage(msg);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: '12px',
        pointerEvents: 'none',
      }}
    >
      <style>{mdStyles}</style>

      {/* ── Panel del chat ── */}
      {isChatOpen && (
        <div
          ref={panelRef}
          style={{
            pointerEvents: 'auto',
            width: '360px',
            height: '520px',
            display: 'flex',
            flexDirection: 'column',
            background: '#12121f',
            border: '1px solid #2d2d4e',
            borderRadius: '16px',
            boxShadow: '0 8px 40px rgba(108,99,255,0.2)',
            transform: `translate(${offset.x}px, ${offset.y}px)`,
            userSelect: dragging ? 'none' : 'auto',
            transition: dragging ? 'none' : 'box-shadow 0.3s',
          }}
        >
          {/* Header */}
          <div
            onMouseDown={onDragStart}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              borderBottom: '1px solid #2d2d4e',
              cursor: 'grab',
              borderRadius: '16px 16px 0 0',
              background: 'rgba(108,99,255,0.08)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img
                src={financeloco}
                alt="FinBot"
                style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
              />
              <div>
                <p style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#fff' }}>
                  FinBot IA
                </p>
                <p style={{ margin: 0, fontSize: '11px', color: '#00d4aa' }}>● Online</p>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                onMouseDown={(e) => e.stopPropagation()}
                style={{
                  fontSize: '11px', padding: '3px 6px', borderRadius: '6px',
                  background: '#0a0a0a', border: '1px solid #2d2d4e',
                  color: '#a0a0b0', outline: 'none', cursor: 'pointer',
                }}
              >
                {GROQ_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>{m.badge} {m.label}</option>
                ))}
              </select>
              <button
                onClick={clearMessages}
                title="Limpiar chat"
                style={{
                  fontSize: '12px', padding: '3px 7px', borderRadius: '6px',
                  background: '#2d2d4e', border: 'none', color: '#a0a0b0', cursor: 'pointer',
                }}
              >🗑️</button>
              <button
                onClick={toggleChat}
                style={{
                  fontSize: '14px', padding: '3px 8px', borderRadius: '6px',
                  background: '#ff475722', border: '1px solid #ff475744',
                  color: '#ff4757', cursor: 'pointer', fontWeight: 700,
                }}
              >✕</button>
            </div>
          </div>

          {/* Mensajes */}
          <div style={{
            flex: 1, overflowY: 'auto', padding: '12px 16px',
            display: 'flex', flexDirection: 'column', gap: '10px',
          }}>
            {messages.length === 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                <img
                  src={financeloco}
                  alt="FinBot"
                  style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover',
                    boxShadow: '0 0 20px rgba(108,99,255,0.4)' }}
                />
                <p style={{ fontSize: '13px', color: '#a0a0b0', textAlign: 'center', margin: 0 }}>
                  👋 ¡Hola! Soy <strong style={{ color: '#6c63ff' }}>FinBot</strong>.<br />
                  Tu experto en finanzas personales 💰
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
                  {QUICK_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      style={{
                        fontSize: '12px', textAlign: 'left', padding: '8px 12px',
                        borderRadius: '8px', background: '#1a1a2e',
                        border: '1px solid #2d2d4e', color: '#e0e0e0', cursor: 'pointer',
                      }}
                    >{q}</button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  alignItems: 'flex-end',
                  gap: '6px',
                }}
              >
                {msg.role === 'assistant' && (
                  <img
                    src={financeloco}
                    alt="bot"
                    style={{ width: '22px', height: '22px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                  />
                )}
                <div style={{
                  fontSize: '13px', padding: '10px 14px',
                  borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  maxWidth: '88%',
                  minWidth: 0,
                  background: msg.role === 'user'
                    ? 'linear-gradient(135deg, #6c63ff, #5a52e0)'
                    : '#1a1a2e',
                  color: '#e0e0e0',
                  border: msg.role === 'assistant' ? '1px solid #2d2d4e' : 'none',
                  lineHeight: '1.5',
                  whiteSpace: msg.role === 'user' ? 'pre-wrap' : 'normal',
                  wordBreak: 'break-word',
                }}>
                  {msg.role === 'assistant' ? (
                    <div className="fb-md">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          table: ({ children }) => (
                            <div className="tbl"><table>{children}</table></div>
                          ),
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'flex-end', gap: '6px' }}>
                <img
                  src={financeloco}
                  alt="bot"
                  style={{ width: '22px', height: '22px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{
                  fontSize: '13px', padding: '10px 14px',
                  borderRadius: '16px 16px 16px 4px',
                  background: '#1a1a2e', border: '1px solid #2d2d4e', color: '#6c63ff',
                }}>
                  FinBot está pensando... 🧠
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{ padding: '12px 16px', borderTop: '1px solid #2d2d4e', display: 'flex', gap: '8px' }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Pregunta sobre tus finanzas..."
              style={{
                flex: 1, fontSize: '13px', padding: '9px 12px',
                borderRadius: '10px', background: '#0a0a0a',
                border: '1px solid #2d2d4e', color: '#e0e0e0', outline: 'none',
              }}
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              style={{
                padding: '9px 14px', borderRadius: '10px', border: 'none',
                background: 'linear-gradient(135deg, #6c63ff, #00d4aa)',
                color: '#fff', cursor: 'pointer', fontSize: '14px',
                opacity: isLoading || !input.trim() ? 0.4 : 1,
                transition: 'opacity 0.2s',
              }}
            >➤</button>
          </div>

          {/* Contador de tokens */}
          <div style={{ padding: '0 16px 8px', fontSize: '10px', color: '#6b6b80', textAlign: 'right' }}>
            🔢 Último: {lastTokens} tokens · Sesión: {sessionTokens}
          </div>
        </div>
      )}

      {/* ── FAB fijo ── */}
      <button
        onClick={toggleChat}
        style={{
          pointerEvents: 'auto',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          border: isChatOpen ? '2px solid #ff475766' : '2px solid #6c63ff66',
          cursor: 'pointer',
          background: isChatOpen ? '#1a0a0a' : '#12121f',
          boxShadow: isChatOpen
            ? '0 0 16px rgba(255,71,87,0.3)'
            : '0 0 24px rgba(108,99,255,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.3s ease',
          flexShrink: 0,
          padding: 0,
          overflow: 'hidden',
        }}
        title={isChatOpen ? 'Cerrar FinBot' : 'Abrir FinBot IA'}
      >
        {isChatOpen ? (
          <span style={{ fontSize: '18px', fontWeight: 700, color: '#ff4757' }}>✕</span>
        ) : (
          <img
            src={financeloco}
            alt="FinBot"
            style={{ width: '56px', height: '56px', objectFit: 'cover' }}
          />
        )}
      </button>
    </div>
  );
};

export default ChatBot;
