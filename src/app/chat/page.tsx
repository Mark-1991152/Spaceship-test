'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, BarChart2 } from 'lucide-react';
import DynamicChart from '@/components/charts/DynamicChart';
import ForecastChart from '@/components/charts/ForecastChart';
import ExplainPanel from '@/components/chat/ExplainPanel';
import { ChatMessage } from '@/types';

const SUGGESTED_QUERIES = [
  'Which carrier has the highest delay rate?',
  'Show delayed orders by week for the last 3 months',
  'How is delivery performance broken down by region?',
  'Predict demand for CRAYON for the next 4 months',
  'What is the delivery time distribution?',
  'Show me the top delayed routes',
];

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '0',
      role: 'assistant',
      content:
        "Hello! I'm your logistics analytics assistant. Ask me anything about your orders, delivery performance, carrier metrics, or demand forecasts. I'll pull from live data every time — no guessing.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(text?: string) {
    const messageText = text ?? input.trim();
    if (!messageText || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages
        .filter((m) => m.id !== '0')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: messageText, history }),
      });

      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.answer ?? 'Sorry, something went wrong.',
        queryResult: data.queryResult,
        forecastResult: data.forecastResult,
        toolUsed: data.toolUsed,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'Something went wrong. Please try again.',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] max-w-4xl mx-auto">
      <div className="flex-1 overflow-y-auto space-y-6 pb-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                msg.role === 'assistant'
                  ? 'bg-indigo-500/20 text-indigo-400'
                  : 'bg-white/10 text-gray-400'
              }`}
            >
              {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
            </div>

            <div
              className={`flex-1 max-w-[85%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-2`}
            >
              <div
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-indigo-500/20 text-indigo-100 rounded-tr-sm'
                    : 'bg-white/5 text-gray-200 rounded-tl-sm border border-white/10'
                }`}
              >
                {msg.content}
              </div>

              {msg.toolUsed && (
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <BarChart2 size={11} />
                  {msg.toolUsed === 'run_forecast' ? 'Forecasting tool' : 'Analytics query'}
                </span>
              )}

              {msg.queryResult &&
                msg.queryResult.chartType !== 'table' &&
                msg.queryResult.data?.length > 0 && (
                  <div className="w-full bg-white/5 border border-white/10 rounded-xl p-4">
                    <p className="text-xs text-gray-400 mb-3">{msg.queryResult.label}</p>
                    <DynamicChart result={msg.queryResult} />
                  </div>
                )}

              {msg.forecastResult && (
                <div className="w-full bg-white/5 border border-white/10 rounded-xl p-4">
                  <p className="text-xs text-gray-400 mb-1">
                    {msg.forecastResult.category} Demand Forecast
                  </p>
                  <p className="text-xs text-amber-400 mb-3">
                    Inventory recommendation:{' '}
                    <strong>{msg.forecastResult.inventoryRecommendation.toLocaleString()} units</strong>
                  </p>
                  <ForecastChart result={msg.forecastResult} />
                </div>
              )}

              {msg.role === 'assistant' && (msg.queryResult || msg.forecastResult) && (
                <ExplainPanel
                  queryResult={msg.queryResult}
                  forecastResult={msg.forecastResult}
                  toolUsed={msg.toolUsed}
                />
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Bot size={16} />
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-indigo-400" />
              <span className="text-sm text-gray-400">Querying data...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {messages.length <= 2 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {SUGGESTED_QUERIES.map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              className="text-xs text-gray-400 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full px-3 py-1.5 transition"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-3 pt-4 border-t border-white/10">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Ask anything about your logistics data..."
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-indigo-500/50 focus:bg-white/8 transition"
        />
        <button
          onClick={() => sendMessage()}
          disabled={!input.trim() || loading}
          className="bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl px-4 py-3 transition flex items-center gap-2"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
