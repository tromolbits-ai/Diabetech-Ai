import React, { useEffect, useRef, useState } from 'react';
import { Bot, Download, Send, Sparkles, Trash2, User } from 'lucide-react';
import FormattedText from '../components/FormattedText.jsx';
import { clearChatMessages, loadChatMessages, saveChatMessages } from '../services/authStorage.js';
import { answerUserQuestion } from '../services/chatbotEngine.js';

const SUGGESTED_GROUPS = {
  'Dataset & Klinis': [
    'Berapa jumlah data diabetes?',
    'Apa variabel yang paling berkorelasi dengan Outcome?',
    'Bagaimana distribusi Glucose?',
    'Bagaimana pengaruh BMI terhadap diabetes?',
  ],
  'Machine Learning & Evaluasi': [
    'Algoritma mana yang memiliki Recall terbaik?',
    'Jelaskan hasil Confusion Matrix.',
    'Apa fitur terpenting (Feature Importance)?',
    'Bandingkan keempat algoritma ML.',
  ],
  'Prediksi & Simulasi': [
    'Jelaskan hasil prediksi saya.',
    'Simulasi glucose 165 bmi 34 age 45',
    'Apa kesimpulan analisis dataset?',
  ],
};

export default function AIAssistantPage({
  records,
  metadata,
  modelsData,
  predictionHistory,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeGroup, setActiveGroup] = useState('Dataset & Klinis');
  const bottomRef = useRef(null);

  useEffect(() => {
    setMessages(loadChatMessages());
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (customText) => {
    const text = (customText ?? input).trim();
    if (!text || loading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      message: text,
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };
    const nextList = [...messages, userMsg];
    setMessages(nextList);
    saveChatMessages(nextList);
    if (!customText) setInput('');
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

  const handleExportTxt = () => {
    const lines = ['DIABETECH AI Assistant — Transkrip Percakapan\n' + '='.repeat(50) + '\n'];
    messages.forEach((m) => {
      const roleLbl = m.role === 'user' ? 'USER' : 'ASSISTANT';
      lines.push(`[${m.created_at || ''}] ${roleLbl}:\n${m.message}\n\n`);
    });
    const blob = new Blob([lines.join('')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'diabetech_chat_transcript.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Main Chat Window */}
      <div className="flex h-[680px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft dark:border-slate-800 dark:bg-[#0b172a] lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-navy-900 to-navy-800 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 ring-1 ring-cyan-400/40">
              <Bot className="h-5 w-5 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-sm font-bold">DIABETECH AI ASSISTANT</h2>
              <p className="text-[11px] text-cyan-200">
                Terhubung ke 3.000 baris data &amp; 4 Model ML
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!messages.length}
              onClick={handleExportTxt}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/20 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> .txt
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/20"
            >
              <Trash2 className="h-3.5 w-3.5" /> Hapus
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-5 dark:bg-[#07101f]">
          {messages.length === 0 && (
            <div className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0f1f38]">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-600 dark:text-cyan-400">
                <Sparkles className="h-4 w-4" /> Selamat datang di DIABETECH AI Assistant
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Saya menjawab pertanyaan berdasarkan dataset asli <code>data_kel_visdat.csv</code> (3.000 data), seluruh 8 atribut klinis, evaluasi 4 model ML (SVM, Naive Bayes, Decision Tree, Random Forest), serta simulasi risiko langsung seperti <code>simulasi glucose 165 bmi 34 age 45</code>.
              </p>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  m.role === 'user'
                    ? 'bg-cyan-600 text-white'
                    : 'bg-navy-800 text-cyan-300 dark:bg-cyan-500/20'
                }`}
              >
                {m.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 shadow-sm ${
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
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-800 text-cyan-300">
                <Bot className="h-4 w-4" />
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2 border-t border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0b172a]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ketik pertanyaan dataset, 8 atribut, ML, atau 'simulasi glucose 165 bmi 34 age 45'..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-cyan-600 px-4 text-xs font-bold text-white hover:bg-cyan-500 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" /> Kirim
          </button>
        </form>
      </div>

      {/* Suggested Questions Panel */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#0b172a] lg:col-span-4">
        <h3 className="text-sm font-bold text-navy-900 dark:text-white">Suggested Questions</h3>
        <p className="mt-1 text-xs text-slate-500">
          Pilih kategori pertanyaan untuk pengujian cepat:
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {Object.keys(SUGGESTED_GROUPS).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setActiveGroup(g)}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                activeGroup === g
                  ? 'bg-cyan-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          {SUGGESTED_GROUPS[activeGroup].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleSend(q)}
              className="w-full rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-medium text-navy-900 transition hover:border-cyan-400 hover:bg-cyan-50/50 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-cyan-700"
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
