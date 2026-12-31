import { useState } from 'react';
import { User } from 'firebase/auth';
import { BellPlus, RotateCcw, Trash2, ArrowUpRight, Lock } from 'lucide-react';
import { NSE_STOCKS } from '../data/nseCatalog';
import { PriceAlert, StockQuote } from '../types/trading';
import { formatDateTimeIST, formatINR } from '../utils/format';

interface AlertsViewProps {
  user: User | null;
  alerts: PriceAlert[];
  quotesMap: Record<string, StockQuote>;
  defaultSymbol: string;
  onSignIn: () => void;
  onCreateAlert: (symbol: string, condition: 'above' | 'below', targetPrice: number, note: string) => Promise<void>;
  onRearmAlert: (alert: PriceAlert) => Promise<void>;
  onDeleteAlert: (alertId: string) => Promise<void>;
  onOpenChart: (symbol: string) => void;
}

export function AlertsView({
  user,
  alerts,
  quotesMap,
  defaultSymbol,
  onSignIn,
  onCreateAlert,
  onRearmAlert,
  onDeleteAlert,
  onOpenChart,
}: AlertsViewProps) {
  const [symbol, setSymbol] = useState(defaultSymbol.startsWith('^') ? 'RELIANCE' : defaultSymbol);
  const [condition, setCondition] = useState<'above' | 'below'>('above');
  const [targetPrice, setTargetPrice] = useState(() => {
    const p = quotesMap[defaultSymbol]?.price;
    return p ? p.toFixed(2) : '';
  });
  const [note, setNote] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'triggered'>('all');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const visibleAlerts = alerts.filter((a) => {
    if (filter === 'active') return !a.triggered;
    if (filter === 'triggered') return a.triggered;
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const price = Number(targetPrice);
    if (!Number.isFinite(price) || price <= 0) {
      setErrorMsg('Enter a valid positive target price in ₹.');
      return;
    }
    setCreating(true);
    try {
      await onCreateAlert(symbol, condition, price, note);
      setNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create alert.');
    } finally {
      setCreating(false);
    }
  };

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-[#0E1116]">
        <div className="max-w-md w-full border border-[#252C3D] bg-[#131722] rounded-lg p-8 text-center">
          <div className="w-10 h-10 mx-auto mb-4 rounded-md bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center">
            <BellPlus className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-semibold text-[#E5E9F0] mb-2">
            Real-Time Price Alerts
          </h1>
          <p className="text-sm text-[#848E9F] mb-6">
            Sign in to save NSE target price alerts that render as dashed lines directly on your charts and notify you when triggered.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded-md transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto bg-[#0E1116]">
      <div className="max-w-[1100px] mx-auto px-4 lg:px-6 py-6 flex flex-col gap-6">
        <div>
          <h1 className="text-xl font-bold text-[#E5E9F0]">Price Alerts</h1>
          <p className="text-xs text-[#848E9F] mt-0.5">
            Alerts draw automatically on your stock chart and trigger when live NSE quotes cross your level.
          </p>
        </div>

        {/* Create Alert Form */}
        <form
          onSubmit={handleSubmit}
          className="border border-[#252C3D] bg-[#131722] rounded-md p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-3">
            <label className="block text-xs text-[#848E9F] mb-1.5">NSE Symbol</label>
            <select
              value={symbol}
              onChange={(e) => {
                const next = e.target.value;
                setSymbol(next);
                if (quotesMap[next]?.price) {
                  setTargetPrice(quotesMap[next].price.toFixed(2));
                }
              }}
              className="w-full bg-[#0E1116] border border-[#252C3D] focus:border-[#2962FF] rounded px-3 py-2 text-xs font-mono text-[#E5E9F0] focus:outline-none"
            >
              {NSE_STOCKS.filter((s) => !s.isIndex).map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  {s.symbol} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs text-[#848E9F] mb-1.5">Condition</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as 'above' | 'below')}
              className="w-full bg-[#0E1116] border border-[#252C3D] focus:border-[#2962FF] rounded px-3 py-2 text-xs text-[#E5E9F0] focus:outline-none"
            >
              <option value="above">Crosses Above (≥)</option>
              <option value="below">Drops Below (≤)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs text-[#848E9F] mb-1.5">
              Target (₹)
            </label>
            <input
              type="number"
              step="0.05"
              min="0.05"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder="e.g., 1450"
              required
              className="w-full bg-[#0E1116] border border-[#252C3D] focus:border-[#2962FF] rounded px-3 py-2 text-xs font-mono tabular-nums text-[#E5E9F0] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs text-[#848E9F] mb-1.5">Note (optional)</label>
            <input
              type="text"
              maxLength={120}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Breakout above resistance"
              className="w-full bg-[#0E1116] border border-[#252C3D] focus:border-[#2962FF] rounded px-3 py-2 text-xs text-[#E5E9F0] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={creating}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold bg-[#F59E0B] hover:bg-[#D97706] text-[#0E1116] rounded transition-colors cursor-pointer disabled:opacity-50"
            >
              <BellPlus className="w-3.5 h-3.5" />
              Create Alert
            </button>
          </div>
          {errorMsg && <div className="md:col-span-12 text-xs text-[#F23645]">{errorMsg}</div>}
        </form>

        {/* Filter Bar */}
        <div className="flex items-center gap-1.5">
          {(['all', 'active', 'triggered'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-[#2962FF] text-white'
                  : 'bg-[#131722] border border-[#252C3D] text-[#848E9F] hover:text-[#E5E9F0]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Alerts Table */}
        <div className="border border-[#252C3D] bg-[#131722] rounded-md overflow-hidden">
          {visibleAlerts.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#848E9F]">
              No {filter === 'all' ? '' : filter} price alerts configured yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-[#171C28] text-[#848E9F] border-b border-[#252C3D]">
                  <tr>
                    <th className="text-left font-medium px-4 py-2.5">Symbol</th>
                    <th className="text-left font-medium px-3 py-2.5">Condition</th>
                    <th className="text-right font-medium px-3 py-2.5">Target Price</th>
                    <th className="text-right font-medium px-3 py-2.5">Live LTP</th>
                    <th className="text-left font-medium px-3 py-2.5">Note</th>
                    <th className="text-left font-medium px-3 py-2.5">Status</th>
                    <th className="text-right font-medium px-4 py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252C3D]/60 font-mono tabular-nums">
                  {visibleAlerts.map((a) => {
                    const ltp = quotesMap[a.symbol]?.price;
                    return (
                      <tr key={a.id} className="hover:bg-[#171C28]">
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => onOpenChart(a.symbol)}
                            className="inline-flex items-center gap-1 font-semibold text-[#E5E9F0] hover:text-[#60A5FA] cursor-pointer"
                          >
                            {a.symbol}
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </td>
                        <td className="px-3 py-3 font-sans text-[#848E9F]">
                          {a.condition === 'above' ? 'Crosses above' : 'Drops below'}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-[#F59E0B]">
                          {formatINR(a.targetPrice)}
                        </td>
                        <td className="px-3 py-3 text-right text-[#E5E9F0]">
                          {ltp ? formatINR(ltp) : '—'}
                        </td>
                        <td className="px-3 py-3 font-sans text-[#848E9F] max-w-[200px] truncate">
                          {a.note || '—'}
                        </td>
                        <td className="px-3 py-3 font-sans">
                          {a.triggered ? (
                            <span className="text-[#089981]">
                              Triggered · {formatDateTimeIST(a.triggeredAt)}
                            </span>
                          ) : (
                            <span className="text-[#848E9F]">Watching</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            {a.triggered && (
                              <button
                                type="button"
                                onClick={() => onRearmAlert(a)}
                                className="text-[#2962FF] hover:text-[#6B93FF] p-1 cursor-pointer"
                                title="Re-arm alert"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteAlert(a.id)}
                              className="text-[#848E9F] hover:text-[#F23645] p-1 cursor-pointer"
                              title="Delete alert"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
