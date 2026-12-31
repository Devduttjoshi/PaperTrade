import { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { AreaSeries, ColorType, createChart } from 'lightweight-charts';
import { Download, ArrowUpRight, Lock, BellPlus } from 'lucide-react';
import { EquitySnapshot, Holding, StockQuote, TradeOrder, TraderProfile } from '../types/trading';
import { STARTING_CASH } from '../services/tradingService';
import { calculateOrderCharges, estimateCapitalGainsTax, TaxRegimeSlab } from '../utils/taxCalculator';
import { directionArrow, formatDateTimeIST, formatINR, formatSignedINR, formatSignedPct } from '../utils/format';

interface PortfolioViewProps {
  user: User | null;
  profile: TraderProfile | null;
  holdings: Holding[];
  orders: TradeOrder[];
  equityHistory: EquitySnapshot[];
  quotesMap: Record<string, StockQuote>;
  onSignIn: () => void;
  onTradeSymbol: (symbol: string) => void;
  onOpenAlerts?: () => void;
}

const SECTOR_COLORS = [
  '#2962FF',
  '#089981',
  '#F59E0B',
  '#A78BFA',
  '#38BDF8',
  '#F23645',
  '#64748B',
];

export function PortfolioView({
  user,
  profile,
  holdings,
  orders,
  equityHistory,
  quotesMap,
  onSignIn,
  onTradeSymbol,
  onOpenAlerts,
}: PortfolioViewProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const [slabRate, setSlabRate] = useState<TaxRegimeSlab>(20);

  const startingCash = profile?.startingCash ?? STARTING_CASH;

  const metrics = useMemo(() => {
    const cash = profile?.cash ?? startingCash;
    let investedValue = 0;
    let costBasis = 0;
    const sectorTotals = new Map<string, number>();

    for (const h of holdings) {
      const ltp = quotesMap[h.symbol]?.price ?? h.avgBuyPrice;
      const val = ltp * h.quantity;
      investedValue += val;
      costBasis += h.avgBuyPrice * h.quantity;
      sectorTotals.set(h.sector, (sectorTotals.get(h.sector) ?? 0) + val);
    }

    const totalEquity = cash + investedValue;
    const unrealizedPnl = investedValue - costBasis;
    const totalReturn = totalEquity - startingCash;
    const totalReturnPct = startingCash > 0 ? (totalReturn / startingCash) * 100 : 0;

    // Aggregate statutory charges across filled orders
    let totalStt = 0;
    let totalStamp = 0;
    let totalExchSebi = 0;
    let totalGst = 0;
    let totalDp = 0;
    let totalCharges = 0;

    for (const o of orders) {
      if (o.status !== 'FILLED') continue;
      const c = calculateOrderCharges({
        side: o.side,
        price: o.price,
        quantity: o.quantity,
        segment: 'DELIVERY',
      });
      totalStt += c.stt;
      totalStamp += c.stampDuty;
      totalExchSebi += c.exchangeCharges + c.sebiCharges;
      totalGst += c.gst;
      totalDp += c.dpCharge;
      totalCharges += c.totalCharges;
    }

    const taxEst = estimateCapitalGainsTax({
      shortTermGain: profile?.realizedPnl ?? 0,
      chargesPaid: totalCharges,
      slabRate,
    });

    const sectors = [...sectorTotals.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, val], i) => ({
        name,
        value: val,
        pct: totalEquity > 0 ? (val / totalEquity) * 100 : 0,
        color: SECTOR_COLORS[i % SECTOR_COLORS.length],
      }));

    if (cash > 0) {
      sectors.push({
        name: 'Cash (INR)',
        value: cash,
        pct: totalEquity > 0 ? (cash / totalEquity) * 100 : 100,
        color: '#2A3244',
      });
    }

    return {
      cash,
      investedValue,
      totalEquity,
      unrealizedPnl,
      realizedPnl: profile?.realizedPnl ?? 0,
      totalReturn,
      totalReturnPct,
      sectors,
      totalStt,
      totalStamp,
      totalExchSebi,
      totalGst,
      totalDp,
      totalCharges,
      taxEst,
    };
  }, [profile, startingCash, holdings, orders, quotesMap, slabRate]);

  // Equity curve chart
  useEffect(() => {
    if (!user || !chartContainerRef.current) return;
    const container = chartContainerRef.current;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: '#131722' },
        textColor: '#848E9F',
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#1D2332' },
        horzLines: { color: '#1D2332' },
      },
      rightPriceScale: { borderColor: '#252C3D' },
      timeScale: { borderColor: '#252C3D' },
    });

    const isPositive = metrics.totalEquity >= startingCash;
    const area = chart.addSeries(AreaSeries, {
      lineColor: isPositive ? '#089981' : '#F23645',
      topColor: isPositive ? 'rgba(8, 153, 129, 0.28)' : 'rgba(242, 54, 69, 0.28)',
      bottomColor: isPositive ? 'rgba(8, 153, 129, 0.02)' : 'rgba(242, 54, 69, 0.02)',
      lineWidth: 2,
    });

    const sorted = [...equityHistory].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    const points =
      sorted.length > 0
        ? sorted.map((s) => ({ time: s.dateKey, value: s.equity }))
        : [{ time: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }), value: startingCash }];

    const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    if (points[points.length - 1].time === todayStr) {
      points[points.length - 1] = { time: todayStr, value: Number(metrics.totalEquity.toFixed(2)) };
    } else {
      points.push({ time: todayStr, value: Number(metrics.totalEquity.toFixed(2)) });
    }

    area.setData(points);
    chart.timeScale().fitContent();

    const ro = new ResizeObserver(() => {
      chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [user, equityHistory, metrics.totalEquity, startingCash]);

  const exportCsv = () => {
    const header = ['Timestamp', 'Symbol', 'Side', 'OrderType', 'Quantity', 'Price', 'EstChargesINR', 'Status', 'RealizedPnL'];
    const rows = orders.map((o) => {
      const ch = o.status === 'FILLED' ? calculateOrderCharges({ side: o.side, price: o.price, quantity: o.quantity, segment: 'DELIVERY' }).totalCharges : 0;
      return [
        formatDateTimeIST(o.filledAt || o.createdAt),
        o.symbol,
        o.side,
        o.orderType,
        String(o.quantity),
        String(o.status === 'FILLED' ? o.price : o.limitPrice),
        String(ch),
        o.status,
        String(o.realizedPnl),
      ];
    });
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dalaldesk-trades-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-[#0E1116]">
        <div className="max-w-md w-full border border-[#252C3D] bg-[#131722] rounded-lg p-8 text-center">
          <div className="w-10 h-10 mx-auto mb-4 rounded-md bg-[#2962FF]/15 text-[#2962FF] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-semibold text-[#E5E9F0] mb-2">
            Start with ₹50K to ₹10L virtual cash
          </h1>
          <p className="text-sm text-[#848E9F] mb-6">
            Sign in with Google to track real-time NSE holdings, STCG/LTCG tax estimates, statutory charges, equity curve history, and CSV exports.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-5 py-2.5 text-sm font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded-md transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto bg-[#0E1116]">
      <div className="max-w-[1320px] mx-auto px-4 lg:px-6 py-6 flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#E5E9F0]">Portfolio &amp; Tax Ledger</h1>
            <p className="text-xs text-[#848E9F] mt-0.5">
              {profile?.displayName || user.displayName} · Starting capital {formatINR(startingCash)} · {profile?.totalTrades ?? 0} total trades
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenAlerts && (
              <button
                type="button"
                onClick={onOpenAlerts}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#131722] hover:bg-[#1E2433] border border-[#252C3D] text-[#E5E9F0] rounded-md transition-colors cursor-pointer"
              >
                <BellPlus className="w-3.5 h-3.5 text-[#F59E0B]" />
                Manage Alerts
              </button>
            )}
            <button
              type="button"
              onClick={exportCsv}
              disabled={orders.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#131722] hover:bg-[#1E2433] border border-[#252C3D] text-[#E5E9F0] rounded-md transition-colors cursor-pointer disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 border border-[#252C3D] bg-[#131722] rounded-md divide-y lg:divide-y-0 lg:divide-x divide-[#252C3D]">
          <div className="p-4">
            <div className="text-xs text-[#848E9F]">Total Equity</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#E5E9F0] mt-1">
              {formatINR(metrics.totalEquity)}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-[#848E9F]">Available Cash</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#E5E9F0] mt-1">
              {formatINR(metrics.cash)}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-[#848E9F]">Invested Value</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#E5E9F0] mt-1">
              {formatINR(metrics.investedValue)}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-[#848E9F]">Total Return</div>
            <div
              className={`font-mono text-lg font-bold tabular-nums mt-1 ${
                metrics.totalReturn >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
              }`}
            >
              {directionArrow(metrics.totalReturn)} {formatSignedPct(metrics.totalReturnPct)}
            </div>
            <div className="font-mono text-[11px] tabular-nums text-[#848E9F]">
              {formatSignedINR(metrics.totalReturn)}
            </div>
          </div>
          <div className="p-4 col-span-2 lg:col-span-1">
            <div className="text-xs text-[#848E9F]">Realized P&amp;L</div>
            <div
              className={`font-mono text-lg font-bold tabular-nums mt-1 ${
                metrics.realizedPnl >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
              }`}
            >
              {formatSignedINR(metrics.realizedPnl)}
            </div>
          </div>
        </div>

        {/* Equity Curve + Allocation Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 border border-[#252C3D] bg-[#131722] rounded-md flex flex-col">
            <div className="px-4 py-3 border-b border-[#252C3D] flex items-center justify-between">
              <span className="text-sm font-semibold text-[#E5E9F0]">Equity Curve</span>
              <span className="text-xs font-mono text-[#848E9F]">Mark-to-Market (INR)</span>
            </div>
            <div ref={chartContainerRef} className="h-[240px] w-full" />
          </div>

          <div className="border border-[#252C3D] bg-[#131722] rounded-md flex flex-col">
            <div className="px-4 py-3 border-b border-[#252C3D]">
              <span className="text-sm font-semibold text-[#E5E9F0]">Allocation</span>
            </div>
            <div className="p-4 flex flex-col gap-4 flex-1">
              <div className="h-3 w-full rounded overflow-hidden flex bg-[#0E1116]">
                {metrics.sectors.map((s) => (
                  <div
                    key={s.name}
                    style={{ width: `${Math.max(1, s.pct)}%`, backgroundColor: s.color }}
                    title={`${s.name}: ${s.pct.toFixed(1)}%`}
                  />
                ))}
              </div>
              <div className="flex flex-col gap-2.5 overflow-y-auto">
                {metrics.sectors.map((s) => (
                  <div key={s.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="text-[#E5E9F0] truncate">{s.name}</span>
                    </div>
                    <div className="font-mono tabular-nums text-right shrink-0 ml-2">
                      <span className="text-[#E5E9F0]">{s.pct.toFixed(1)}%</span>
                      <span className="text-[#848E9F] ml-2">{formatINR(s.value, { compact: true })}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Indian Equity Taxation & Statutory Charges Summary */}
        <div className="border border-[#252C3D] bg-[#131722] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#252C3D] flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-sm font-semibold text-[#E5E9F0]">
                Indian Tax &amp; Statutory Charges Summary
              </span>
              <span className="ml-2 text-[11px] text-[#848E9F]">
                FY 2025–26 / 2026–27 Norms · Sec 111A &amp; 112A
              </span>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#848E9F]">
              Intraday Slab:
              <select
                value={slabRate}
                onChange={(e) => setSlabRate(Number(e.target.value) as TaxRegimeSlab)}
                className="bg-[#0E1116] border border-[#252C3D] rounded px-2 py-1 text-xs font-mono text-[#E5E9F0]"
              >
                {[0, 10, 15, 20, 30].map((r) => (
                  <option key={r} value={r}>
                    {r}%
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="p-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-xs font-mono tabular-nums">
            <div>
              <div className="text-[11px] font-sans text-[#848E9F]">STT (0.1% B/S)</div>
              <div className="text-sm text-[#E5E9F0] mt-0.5">{formatINR(metrics.totalStt)}</div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-[#848E9F]">Stamp Duty (0.015% B)</div>
              <div className="text-sm text-[#E5E9F0] mt-0.5">{formatINR(metrics.totalStamp)}</div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-[#848E9F]">NSE + SEBI + GST</div>
              <div className="text-sm text-[#E5E9F0] mt-0.5">
                {formatINR(metrics.totalExchSebi + metrics.totalGst)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-[#848E9F]">DP Charges (₹15.93/sell)</div>
              <div className="text-sm text-[#E5E9F0] mt-0.5">{formatINR(metrics.totalDp)}</div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-[#848E9F]">Est. STCG Tax (20%)</div>
              <div className="text-sm text-[#F59E0B] mt-0.5">{formatINR(metrics.taxEst.stcgTax)}</div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-[#848E9F]">Post-Tax Realized P&amp;L</div>
              <div
                className={`text-sm font-semibold mt-0.5 ${
                  metrics.taxEst.postTaxNetProfit >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
                }`}
              >
                {formatSignedINR(metrics.taxEst.postTaxNetProfit)}
              </div>
            </div>
          </div>
          <div className="px-4 py-2.5 bg-[#0E1116] border-t border-[#252C3D] text-[11px] text-[#848E9F]">
            Reminder: Delivery gains held ≤ 12 months attract <strong className="text-[#E5E9F0]">20% STCG</strong> (Sec 111A). Holding &gt; 12 months qualifies for <strong className="text-[#E5E9F0]">12.5% LTCG</strong> above ₹1,25,000/FY exemption (Sec 112A). Intraday profits are taxed at your {slabRate}% slab rate.
          </div>
        </div>

        {/* Holdings Table */}
        <div className="border border-[#252C3D] bg-[#131722] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#252C3D] flex items-center justify-between">
            <span className="text-sm font-semibold text-[#E5E9F0]">Holdings ({holdings.length})</span>
            <span
              className={`text-xs font-mono tabular-nums ${
                metrics.unrealizedPnl >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
              }`}
            >
              Unrealized {formatSignedINR(metrics.unrealizedPnl)}
            </span>
          </div>
          {holdings.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[#848E9F] mb-3">
                You don&apos;t hold any stocks yet. Your full {formatINR(startingCash, { decimals: 0 })} is ready to deploy.
              </p>
              <button
                type="button"
                onClick={() => onTradeSymbol('RELIANCE')}
                className="px-4 py-2 text-xs font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded cursor-pointer"
              >
                Open Seasoned Terminal
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-[#171C28] text-[#848E9F] border-b border-[#252C3D]">
                  <tr>
                    <th className="text-left font-medium px-4 py-2.5">Symbol</th>
                    <th className="text-left font-medium px-3 py-2.5">Sector</th>
                    <th className="text-right font-medium px-3 py-2.5">Qty</th>
                    <th className="text-right font-medium px-3 py-2.5">Avg Buy</th>
                    <th className="text-right font-medium px-3 py-2.5">Live LTP</th>
                    <th className="text-right font-medium px-3 py-2.5">Market Value</th>
                    <th className="text-right font-medium px-3 py-2.5">Unrealized P&amp;L</th>
                    <th className="text-right font-medium px-4 py-2.5">Trade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252C3D]/60 font-mono tabular-nums">
                  {holdings.map((h) => {
                    const ltp = quotesMap[h.symbol]?.price ?? h.avgBuyPrice;
                    const value = ltp * h.quantity;
                    const pnl = (ltp - h.avgBuyPrice) * h.quantity;
                    const pnlPct = h.avgBuyPrice > 0 ? ((ltp - h.avgBuyPrice) / h.avgBuyPrice) * 100 : 0;
                    return (
                      <tr key={h.symbol} className="hover:bg-[#171C28] transition-colors">
                        <td className="px-4 py-2.5 text-left">
                          <div className="font-semibold text-[#E5E9F0]">{h.symbol}</div>
                          <div className="text-[11px] font-sans text-[#848E9F] truncate max-w-[180px]">
                            {h.companyName}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-sans text-[#848E9F]">{h.sector}</td>
                        <td className="px-3 py-2.5 text-right text-[#E5E9F0]">{h.quantity}</td>
                        <td className="px-3 py-2.5 text-right text-[#848E9F]">{formatINR(h.avgBuyPrice)}</td>
                        <td className="px-3 py-2.5 text-right text-[#E5E9F0]">{formatINR(ltp)}</td>
                        <td className="px-3 py-2.5 text-right text-[#E5E9F0]">{formatINR(value)}</td>
                        <td
                          className={`px-3 py-2.5 text-right font-semibold ${
                            pnl >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
                          }`}
                        >
                          {formatSignedINR(pnl)} ({formatSignedPct(pnlPct)})
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => onTradeSymbol(h.symbol)}
                            className="inline-flex items-center gap-1 text-xs font-sans text-[#2962FF] hover:text-[#6B93FF] cursor-pointer"
                          >
                            Chart <ArrowUpRight className="w-3 h-3" />
                          </button>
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
