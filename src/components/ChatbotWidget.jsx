import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, Trash2, User, X } from 'lucide-react';
import { clearChatMessages, loadChatMessages, saveChatMessages } from '../services/authStorage.js';
import { answerUserQuestion } from '../services/chatbotEngine.js';
import FormattedText from './FormattedText.jsx';

const SUGGESTED_QUESTIONS = [
  'Berapa jumlah data diabetes?',
  'Apa variabel yang paling berkorelasi dengan Outcome?',
  'Bandingkan keempat algoritma ML.',
  'Simulasi glucose 165 bmi 34 age 45',
  'Jelaskan confusion matrix.',
  'Jelaskan hasil prediksi saya.',
];

export default function ChatbotWidget({
  open,
  onToggle,
  records,
  metadata,
  modelsData,
  predictionHistory,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    setMessages(loadChatMessages());
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  const handleSend = async (textToSend) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading || !records || !metadata) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      message: text,
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };
    const nextList = [...messages, userMsg];
    setMessages(nextList);
    saveChatMessages(nextList);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const reply = await answerUserQuestion(text, {
        records,
        metadata,
        modelsData,
        predictionHistory,
      });
      const botMsg = {
        id: `b-${Date.now()}`,
        role: 'assistant',
        intent: reply.intent,
        message: reply.message,
        created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
      };
      const updated = [...nextList, botMsg];
      setMessages(updated);
      saveChatMessages(updated);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    clearChatMessages();
    setMessages([]);
  };

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        aria-label="Toggle DIABETECH AI Assistant"
        className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full bg-gradient-to-r from-navy-900 via-navy-800 to-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-cyan-500/25 transition-all duration-200 hover:scale-105 hover:shadow-cyan-500/40"
      >
        <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-cyan-400/20">
          {open ? <X className="h-4 w-4 text-cyan-300" /> : <Bot className="h-4 w-4 text-cyan-300" />}
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-navy-900 bg-emerald-400" />
        </div>
        <span className="hidden sm:inline">DIABETECH AI</span>
      </button>

      {open && (
        <div className="no-print fixed bottom-20 right-5 z-50 flex h-[540px] w-[calc(100vw-2.5rem)] max-w-[410px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-fade-up dark:border-slate-700 dark:bg-[#0b172a]">
          <div className="flex items-center justify-between bg-gradient-to-r from-navy-900 to-navy-800 px-4 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 ring-1 ring-cyan-400/40">
                <Bot className="h-5 w-5 text-cyan-300" />
              </div>
              <div>
                <h4 className="text-sm font-bold tracking-wide">DIABETECH AI ASSISTANT</h4>
                <p className="flex items-center gap-1.5 text-[11px] text-cyan-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Terhubung ke Dataset &amp; 4 Model ML
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                title="Clear Chat"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onToggle}
                title="Close"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4 dark:bg-[#07101f]">
            {messages.length === 0 && (
              <div className="rounded-2xl border border-cyan-100 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f1f38]">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                  <Sparkles className="h-4 w-4" />
                  Asisten Analitik Penelitian Diabetes
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Tanyakan statistik 3.000 data, evaluasi 4 model ML, atau simulasi langsung lewat chat seperti{' '}
                  <code className="text-cyan-700 dark:text-cyan-300">simulasi glucose 165 bmi 34 age 45</code>.
                </p>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex items-start gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    m.role === 'user'
                      ? 'bg-cyan-600 text-white'
                      : 'bg-navy-800 text-cyan-300 dark:bg-cyan-500/20'
                  }`}
                >
                  {m.role === 'user' ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                </div>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                    m.role === 'user'
                      ? 'rounded-tr-sm bg-gradient-to-br from-navy-800 to-navy-900 text-white'
                      : 'rounded-tl-sm border border-slate-200/80 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#0f1f38] dark:text-slate-200'
                  }`}
                >
                  {m.role === 'user' ? (
                    <p className="text-xs leading-relaxed">{m.message}</p>
                  ) : (
                    <div className="text-xs">
                      <FormattedText text={m.message} />
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-800 text-cyan-300">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0f1f38]">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-500 [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-500 [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-500" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-slate-200/80 bg-white px-3 py-2 dark:border-slate-800 dark:bg-[#0b172a]">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="shrink-0 rounded-full border border-cyan-200 bg-cyan-50/70 px-2.5 py-1 text-[11px] font-medium text-cyan-800 transition hover:bg-cyan-100 dark:border-cyan-800/70 dark:bg-cyan-950/50 dark:text-cyan-300 dark:hover:bg-cyan-900/60"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="mt-1.5 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanya dataset, ML, atau 'simulasi glucose ...'..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-cyan-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-600 text-white transition hover:bg-cyan-500 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
