import React, { useState, useEffect } from 'react';
import JSZip from 'jszip';
import {
  Mic,
  Send,
  Download,
  TrendingUp,
  TrendingDown,
  Wallet,
  MessageSquare,
  CheckCircle2,
  Sparkles,
  RotateCcw,
  Trash2,
  Database,
} from 'lucide-react';

interface Transaction {
  id: string;
  time: string;
  rawInput: string;
  source: 'Voice Note' | 'WhatsApp Chat';
  item: string;
  type: 'income' | 'expense';
  amount: number;
}

const STORAGE_KEY = 'malu_ledger_entries_v1';

export default function App() {
  const [entries, setEntries] = useState<Transaction[]>([]);
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [backendConnected, setBackendConnected] = useState(false);

  useEffect(() => {
    fetch('/api/transactions')
      .then((res) => {
        if (!res.ok) throw new Error('API unavailable');
        return res.json();
      })
      .then((data: Transaction[]) => {
        setEntries(data);
        setBackendConnected(true);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      })
      .catch(() => {
        setBackendConnected(false);
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) setEntries(JSON.parse(saved));
      });
  }, []);

  const totalIncome = entries
    .filter((e) => e.type === 'income')
    .reduce((sum, e) => sum + e.amount, 0);

  const totalExpense = entries
    .filter((e) => e.type === 'expense')
    .reduce((sum, e) => sum + e.amount, 0);

  const netBalance = totalIncome - totalExpense;

  const submitMessage = async (text: string, source: 'Voice Note' | 'WhatsApp Chat') => {
    const trimmed = text.trim();
    if (!trimmed) return;

    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, source }),
      });
      if (!res.ok) throw new Error('Failed to save');
      const created: Transaction = await res.json();
      setEntries((prev) => [created, ...prev]);
      setBackendConnected(true);
    } catch {
      setBackendConnected(false);
    }
  };

  const handleSend = () => {
    if (!input.trim()) return;
    const text = input;
    setInput('');
    submitMessage(text, 'WhatsApp Chat');
  };

  const simulateVoiceNote = () => {
    setIsRecording(true);
    setTimeout(async () => {
      const sampleVoices = [
        'Sold Samsung A32 battery and screen for 32k',
        'Bought soldering flux and screen glue 4500',
        'Received 18k transfer for laptop servicing',
      ];
      const pick = sampleVoices[Math.floor(Math.random() * sampleVoices.length)];
      await submitMessage(pick, 'Voice Note');
      setIsRecording(false);
    }, 900);
  };

  const deleteEntry = async (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
    await fetch(`/api/transactions/${id}`, { method: 'DELETE' }).catch(() => {});
  };

  const resetDemo = async () => {
    const res = await fetch('/api/transactions/reset', { method: 'POST' }).catch(() => null);
    if (res && res.ok) {
      const data: Transaction[] = await res.json();
      setEntries(data);
    }
  };

  const exportZipBundle = async () => {
    const zip = new JSZip();
    const csvHeader = 'Time,Source,Item,Type,Amount (NGN)\n';
    const csvRows = entries
      .map((e) => `"${e.time}","${e.source}","${e.item.replace(/"/g, '""')}",${e.type},${e.amount}`)
      .join('\n');

    const summary = [
      'MALU — WHATSAPP BOOKKEEPING SUMMARY',
      `Generated: ${new Date().toLocaleString()}`,
      `Total Sales (Income): NGN ${totalIncome.toLocaleString()}`,
      `Total Expenses      : NGN ${totalExpense.toLocaleString()}`,
      `Net Cashflow        : NGN ${netBalance.toLocaleString()}`,
    ].join('\n');

    zip.file('malu-ledger.csv', csvHeader + csvRows);
    zip.file('summary.txt', summary);

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `malu-bookkeeping-${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-neutral-100">
      <header className="border-b border-white/10 bg-[#0B0F17]/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <img src="/icon.svg" alt="Malu Logo" className="w-9 h-9 rounded-lg" />
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-white">Malu</span>
              <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 inline-flex items-center gap-1">
                <Database className="w-3 h-3" />
                {backendConnected ? 'SQLite API Live' : 'Offline Mode'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={resetDemo}
              title="Reset database to default sample entries"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 text-sm transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
            <button
              onClick={exportZipBundle}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-medium text-sm transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export .ZIP Ledger
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-emerald-400 text-xs font-medium uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Voice & Chat Bookkeeping for African MSMEs
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
              Speak your sales. Malu balances the books.
            </h1>
          </div>
          <p className="text-sm text-neutral-400 max-w-md">
            Send a quick WhatsApp voice note or chat like <span className="text-neutral-200">"Sold 2 screens for 45k"</span> and watch your SQLite ledger update in real time.
          </p>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center justify-between text-neutral-400 text-sm">
              <span>Total Sales (Inflow)</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="font-mono-num text-2xl font-semibold text-emerald-400 mt-2">
              ₦{totalIncome.toLocaleString()}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center justify-between text-neutral-400 text-sm">
              <span>Total Expenses</span>
              <TrendingDown className="w-4 h-4 text-rose-400" />
            </div>
            <p className="font-mono-num text-2xl font-semibold text-rose-400 mt-2">
              ₦{totalExpense.toLocaleString()}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.03] border border-emerald-500/30">
            <div className="flex items-center justify-between text-neutral-400 text-sm">
              <span>Net Cash Balance</span>
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="font-mono-num text-2xl font-semibold text-white mt-2">
              ₦{netBalance.toLocaleString()}
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 rounded-2xl bg-[#111827] border border-white/10 flex flex-col justify-between overflow-hidden">
            <div className="p-4 border-b border-white/10 bg-emerald-950/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold text-sm">
                  M
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Malu Assistant</p>
                  <p className="text-xs text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Online • WhatsApp Business
                  </p>
                </div>
              </div>
              <MessageSquare className="w-4 h-4 text-neutral-400" />
            </div>

            <div className="p-4 space-y-3 max-h-80 overflow-y-auto text-sm">
              {entries.slice(0, 4).map((entry) => (
                <div key={entry.id} className="space-y-1.5">
                  <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-emerald-600/20 border border-emerald-500/30 px-3.5 py-2 text-neutral-100">
                    <p>{entry.rawInput}</p>
                    <span className="block text-[10px] text-neutral-400 mt-1 text-right">{entry.time}</span>
                  </div>
                  <div className="mr-auto max-w-[85%] rounded-2xl rounded-tl-sm bg-white/5 border border-white/10 px-3.5 py-2 text-neutral-300 text-xs">
                    Logged <span className="text-white font-medium">{entry.item}</span> ({entry.type === 'income' ? '+' : '-'}₦{entry.amount.toLocaleString()})
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 border-t border-white/10 bg-[#0B0F17] flex items-center gap-2">
              <button
                onClick={simulateVoiceNote}
                disabled={isRecording}
                title="Simulate WhatsApp Voice Note"
                className={`p-2.5 rounded-xl border transition cursor-pointer ${
                  isRecording
                    ? 'bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse'
                    : 'bg-white/5 border-white/10 text-emerald-400 hover:bg-emerald-500/10'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder='Type e.g. "Sold charger 4k" or "Bought fuel 6000"'
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={handleSend}
                className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-white">Today's Bookkeeping Ledger</h2>
              <span className="text-xs text-neutral-400">{entries.length} entries in database</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/[0.02] text-neutral-400 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-white/[0.02] group">
                      <td className="px-4 py-3 text-neutral-400 font-mono-num text-xs">{entry.time}</td>
                      <td className="px-4 py-3 font-medium text-neutral-100">{entry.item}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-neutral-300">
                          {entry.source}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono-num font-medium ${
                          entry.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {entry.type === 'income' ? '+' : '-'}₦{entry.amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => deleteEntry(entry.id)}
                          title="Delete entry"
                          className="text-neutral-500 hover:text-rose-400 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
