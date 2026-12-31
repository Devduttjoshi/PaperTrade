import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  createChart,
  type UTCTimestamp,
} from 'lightweight-charts';
import {
  ArrowLeft,
  Flame,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Trophy,
} from 'lucide-react';
import { LEGENDARY_SCENARIOS, LegendaryScenario } from '../data/legendaryScenarios';
import { calculateOrderCharges, estimateCapitalGainsTax } from '../utils/taxCalculator';
import { directionArrow, formatINR, formatSignedINR, formatSignedPct } from '../utils/format';

interface ScenarioScore {
  bestReturnPct: number;
  bestAlphaPct: number;
  grade: 'S' | 'A' | 'B' | 'C';
}

const SCORE_KEY = 'dalaldesk_legendary_scores_v1';

function loadScores(): Record<string, ScenarioScore> {
  try {
    const raw = localStorage.getItem(SCORE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function computeGrade(postTaxReturnPct: number, alphaPct: number, maxDrawdownPct: number): 'S' | 'A' | 'B' | 'C' {
  if (postTaxReturnPct >= 15 || (alphaPct >= 25 && maxDrawdownPct < 20)) return 'S';
  if (postTaxReturnPct >= 0 || alphaPct >= 12) return 'A';
  if (alphaPct >= -2) return 'B';
  return 'C';
}

export function LegendaryModeView() {
  const [scores, setScores] = useState<Record<string, ScenarioScore>>(loadScores);
  const [activeScenario, setActiveScenario] = useState<LegendaryScenario | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string>('');
  const [day, setDay] = useState<number>(10);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [cash, setCash] = useState<number>(100000);
  const [holdings, setHoldings] = useState<Record<string, { qty: number; avgPrice: number }>>({});
  const [totalChargesPaid, setTotalChargesPaid] = useState<number>(0);
  const [realizedStcg, setRealizedStcg] = useState<number>(0);
  const [peakEquity, setPeakEquity] = useState<number>(100000);
  const [maxDrawdownPct, setMaxDrawdownPct] = useState<number>(0);
  const [tradeQty, setTradeQty] = useState<string>('10');
  const [tradeFeedback, setTradeFeedback] = useState<string | null>(null);

  const chartRef = useRef<HTMLDivElement>(null);

  const startScenario = (sc: LegendaryScenario) => {
    setActiveScenario(sc);
    const defaultStock = sc.stocks.find((s) => s.symbol !== sc.benchmarkSymbol)?.symbol ?? sc.stocks[0].symbol;
    setSelectedSymbol(defaultStock);
    setDay(10);
    setPlaying(false);
    setSpeed(1);
    setCash(sc.startingCash);
    setHoldings({});
    setTotalChargesPaid(0);
    setRealizedStcg(0);
    setPeakEquity(sc.startingCash);
    setMaxDrawdownPct(0);
    setTradeQty('10');
    setTradeFeedback(null);
  };

  // Replay timer loop
  useEffect(() => {
    if (!playing || !activeScenario) return;
    if (day >= activeScenario.totalDays) {
      setPlaying(false);
      return;
    }
    const ms = Math.max(140, Math.round(720 / speed));
    const t = setInterval(() => {
      setDay((d) => {
        if (d + 1 >= activeScenario.totalDays) {
          setPlaying(false);
          return activeScenario.totalDays;
        }
        return d + 1;
      });
    }, ms);
    return () => clearInterval(t);
  }, [playing, speed, day, activeScenario]);

  const activeStockSeries = useMemo(() => {
    if (!activeScenario) return null;
    return activeScenario.stocks.find((s) => s.symbol === selectedSymbol) ?? activeScenario.stocks[0];
  }, [activeScenario, selectedSymbol]);

  const currentPrices = useMemo(() => {
    const map: Record<string, number> = {};
    if (!activeScenario) return map;
    for (const s of activeScenario.stocks) {
      const idx = Math.min(day - 1, s.candles.length - 1);
      map[s.symbol] = s.candles[Math.max(0, idx)].close;
    }
    return map;
  }, [activeScenario, day]);

  const investedValue = useMemo(() => {
    return Object.entries(holdings).reduce(
      (sum, [sym, pos]) => sum + pos.qty * (currentPrices[sym] ?? pos.avgPrice),
      0
    );
  }, [holdings, currentPrices]);

  const equity = cash + investedValue;
  const startingCash = activeScenario?.startingCash ?? 100000;
  const taxEstimate = useMemo(
    () =>
      estimateCapitalGainsTax({
        shortTermGain: realizedStcg,
        chargesPaid: totalChargesPaid,
      }),
    [realizedStcg, totalChargesPaid]
  );

  const postTaxEquity = equity - taxEstimate.totalEstimatedTax;
  const rawReturnPct = ((equity - startingCash) / startingCash) * 100;
  const postTaxReturnPct = ((postTaxEquity - startingCash) / startingCash) * 100;

  const benchmarkReturnPct = useMemo(() => {
    if (!activeScenario) return 0;
    const bench = activeScenario.stocks.find((s) => s.symbol === activeScenario.benchmarkSymbol);
    if (!bench) return 0;
    const startP = bench.candles[9]?.close ?? bench.candles[0].close;
    const currP = bench.candles[Math.min(day - 1, bench.candles.length - 1)].close;
    return ((currP - startP) / startP) * 100;
  }, [activeScenario, day]);

  const alphaPct = postTaxReturnPct - benchmarkReturnPct;
  const finished = Boolean(activeScenario && day >= activeScenario.totalDays);

  // Track peak equity & max drawdown
  useEffect(() => {
    if (!activeScenario) return;
    if (equity > peakEquity) {
      setPeakEquity(equity);
    } else if (peakEquity > 0) {
      const dd = ((peakEquity - equity) / peakEquity) * 100;
      if (dd > maxDrawdownPct) setMaxDrawdownPct(dd);
    }
  }, [equity, peakEquity, maxDrawdownPct, activeScenario]);

  // Persist high score when scenario ends
  useEffect(() => {
    if (!finished || !activeScenario) return;
    const grade = computeGrade(postTaxReturnPct, alphaPct, maxDrawdownPct);
    setScores((prev) => {
      const existing = prev[activeScenario.id];
      if (existing && existing.bestReturnPct >= postTaxReturnPct) return prev;
      const next = {
        ...prev,
        [activeScenario.id]: {
          bestReturnPct: Number(postTaxReturnPct.toFixed(2)),
          bestAlphaPct: Number(alphaPct.toFixed(2)),
          grade,
        },
      };
      try {
        localStorage.setItem(SCORE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, [finished, activeScenario, postTaxReturnPct, alphaPct, maxDrawdownPct]);

  // Render replay candlestick chart
  useEffect(() => {
    if (!activeScenario || !activeStockSeries || !chartRef.current) return;
    const container = chartRef.current;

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
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: '#252C3D' },
      timeScale: { borderColor: '#252C3D' },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#089981',
      downColor: '#F23645',
      borderUpColor: '#089981',
      borderDownColor: '#F23645',
      wickUpColor: '#089981',
      wickDownColor: '#F23645',
    });

    const visibleBars = activeStockSeries.candles.slice(0, day).map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

    candleSeries.setData(visibleBars);
    chart.timeScale().fitContent();

    const ro = new ResizeObserver(() => {
      chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [activeScenario, activeStockSeries, day]);

  const executeReplayTrade = (side: 'BUY' | 'SELL', customQty?: number) => {
    if (!activeScenario || !activeStockSeries || finished) return;
    if (activeStockSeries.symbol === activeScenario.benchmarkSymbol) {
      setTradeFeedback('Pick an individual stock to trade — benchmark is for comparison.');
      return;
    }

    const price = currentPrices[activeStockSeries.symbol] ?? 0;
    const qty = Math.floor(customQty ?? (Number(tradeQty) || 0));
    if (qty <= 0 || price <= 0) {
      setTradeFeedback('Enter a valid share quantity.');
      return;
    }

    const charges = calculateOrderCharges({
      side,
      price,
      quantity: qty,
      segment: 'DELIVERY',
    });

    if (side === 'BUY') {
      if (charges.netCashImpact > cash) {
        setTradeFeedback(`Insufficient cash (need ${formatINR(charges.netCashImpact)} incl. STT/fees).`);
        return;
      }
      setCash((c) => Number((c - charges.netCashImpact).toFixed(2)));
      setTotalChargesPaid((p) => Number((p + charges.totalCharges).toFixed(2)));
      setHoldings((prev) => {
        const curr = prev[activeStockSeries.symbol] ?? { qty: 0, avgPrice: 0 };
        const nextQty = curr.qty + qty;
        const nextAvg = (curr.qty * curr.avgPrice + qty * price) / nextQty;
        return { ...prev, [activeStockSeries.symbol]: { qty: nextQty, avgPrice: nextAvg } };
      });
      setTradeFeedback(`Bought ${qty} ${activeStockSeries.symbol} @ ${formatINR(price)} (Charges ${formatINR(charges.totalCharges)})`);
    } else {
      const curr = holdings[activeStockSeries.symbol];
      if (!curr || curr.qty < qty) {
        setTradeFeedback(`Owned quantity is ${curr?.qty ?? 0} shares.`);
        return;
      }
      const grossGain = (price - curr.avgPrice) * qty;
      setCash((c) => Number((c + charges.netCashImpact).toFixed(2)));
      setTotalChargesPaid((p) => Number((p + charges.totalCharges).toFixed(2)));
      setRealizedStcg((g) => Number((g + grossGain).toFixed(2)));
      setHoldings((prev) => {
        const nextQty = curr.qty - qty;
        const copy = { ...prev };
        if (nextQty <= 0) delete copy[activeStockSeries.symbol];
        else copy[activeStockSeries.symbol] = { qty: nextQty, avgPrice: curr.avgPrice };
        return copy;
      });
      setTradeFeedback(`Sold ${qty} ${activeStockSeries.symbol} @ ${formatINR(price)} (P&L ${formatSignedINR(grossGain)} · Fees ${formatINR(charges.totalCharges)})`);
    }
  };

  if (!activeScenario) {
    return (
      <main className="flex-1 overflow-y-auto bg-[#0E1116]">
        <div className="max-w-[1200px] mx-auto px-4 lg:px-6 py-8 flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#252C3D] pb-5">
            <div>
              <div className="text-xs text-[#F59E0B] font-medium mb-1">
                Historical Replay Simulation
              </div>
              <h1 className="text-2xl font-bold text-[#E5E9F0] tracking-tight">
                Legendary Mode — Crash Lab
              </h1>
              <p className="text-sm text-[#848E9F] mt-1.5 max-w-2xl">
                Step through historic Indian market crashes, circuit breakers, and violent recoveries with ₹1,00,000 virtual cash. Indian STT, stamp duty, GST, and 20% STCG estimates apply.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {LEGENDARY_SCENARIOS.map((sc) => {
              const best = scores[sc.id];
              return (
                <div
                  key={sc.id}
                  className="border border-[#252C3D] bg-[#131722] rounded-md p-5 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs text-[#848E9F] font-mono">{sc.period}</span>
                    <span className="text-xs font-mono text-[#F23645]">{sc.maxDrawdownLabel}</span>
                  </div>
                  <h2 className="text-base font-semibold text-[#E5E9F0]">{sc.title}</h2>
                  <p className="text-xs text-[#848E9F] leading-relaxed">{sc.summary}</p>
                  <div className="text-[11px] text-[#60A5FA] pt-2 border-t border-[#252C3D]/70">
                    Lesson: {sc.lesson}
                  </div>

                  {best && (
                    <div className="flex items-center justify-between text-xs font-mono bg-[#0E1116] border border-[#252C3D] rounded px-3 py-2">
                      <span className="text-[#848E9F] font-sans">Best Run</span>
                      <span className={best.bestReturnPct >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                        Grade {best.grade} · {formatSignedPct(best.bestReturnPct)}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => startScenario(sc)}
                    className="mt-auto w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded-md transition-colors cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    Enter Scenario ({sc.difficulty})
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    );
  }

  const activeHeadline = [...activeScenario.headlines]
    .reverse()
    .find((h) => h.day <= day);
  const currPrice = activeStockSeries ? currentPrices[activeStockSeries.symbol] ?? 0 : 0;
  const ownedPos = activeStockSeries ? holdings[activeStockSeries.symbol] : undefined;
  const maxBuyQty = currPrice > 0 ? Math.floor(cash / (currPrice * 1.002)) : 0;
  const finalGrade = computeGrade(postTaxReturnPct, alphaPct, maxDrawdownPct);

  return (
    <main className="flex-1 flex flex-col min-h-0 bg-[#0E1116]">
      {/* Scenario Header & Playback Controls */}
      <div className="px-4 py-2.5 bg-[#131722] border-b border-[#252C3D] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setActiveScenario(null);
            }}
            className="p-1.5 rounded hover:bg-[#1E2433] text-[#848E9F] hover:text-[#E5E9F0] cursor-pointer"
            aria-label="Back to scenarios"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#E5E9F0] truncate">
                {activeScenario.title}
              </span>
              <span className="text-[11px] font-mono text-[#F59E0B] whitespace-nowrap">
                Day {day}/{activeScenario.totalDays}
              </span>
            </div>
            <div className="text-[11px] text-[#848E9F]">
              Historical Replay · {activeScenario.period} · Not live market data
            </div>
          </div>
        </div>

        {/* Replay Toolbar */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={finished}
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded cursor-pointer disabled:opacity-40"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            disabled={finished}
            onClick={() => setDay((d) => Math.min(activeScenario.totalDays, d + 1))}
            className="px-2.5 py-1.5 text-xs font-mono bg-[#0E1116] hover:bg-[#1E2433] border border-[#252C3D] text-[#E5E9F0] rounded cursor-pointer disabled:opacity-40"
          >
            +1D
          </button>
          <button
            type="button"
            disabled={finished}
            onClick={() => setDay((d) => Math.min(activeScenario.totalDays, d + 5))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono bg-[#0E1116] hover:bg-[#1E2433] border border-[#252C3D] text-[#E5E9F0] rounded cursor-pointer disabled:opacity-40"
          >
            <SkipForward className="w-3 h-3" /> +5D
          </button>
          <div className="flex items-center bg-[#0E1116] border border-[#252C3D] rounded p-0.5">
            {[1, 2, 4].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`px-2 py-1 text-[11px] font-mono rounded-sm cursor-pointer ${
                  speed === s ? 'bg-[#1E2433] text-[#E5E9F0]' : 'text-[#848E9F]'
                }`}
              >
                {s}×
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => startScenario(activeScenario)}
            className="p-1.5 bg-[#0E1116] hover:bg-[#1E2433] border border-[#252C3D] text-[#848E9F] hover:text-[#E5E9F0] rounded cursor-pointer"
            title="Restart scenario"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Headline Tape */}
      {activeHeadline && (
        <div
          className={`px-4 py-2 text-xs border-b border-[#252C3D] flex items-center justify-between gap-4 shrink-0 ${
            activeHeadline.tone === 'crash'
              ? 'bg-[#F23645]/10 text-[#FCA5A5]'
              : activeHeadline.tone === 'rally'
              ? 'bg-[#089981]/10 text-[#6EE7B7]'
              : activeHeadline.tone === 'policy'
              ? 'bg-[#F59E0B]/10 text-[#FCD34D]'
              : 'bg-[#171C28] text-[#E5E9F0]'
          }`}
        >
          <span>
            <strong className="font-mono mr-2">Day {activeHeadline.day}</strong>
            {activeHeadline.label}
          </span>
          <span className="font-mono text-[11px] tabular-nums shrink-0 text-[#848E9F]">
            Benchmark {directionArrow(benchmarkReturnPct)} {formatSignedPct(benchmarkReturnPct)}
          </span>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left Stock Switcher */}
        <aside className="w-full lg:w-[230px] shrink-0 bg-[#131722] border-b lg:border-b-0 lg:border-r border-[#252C3D] overflow-y-auto divide-y divide-[#252C3D]/60">
          {activeScenario.stocks.map((st) => {
            const p = currentPrices[st.symbol] ?? st.candles[0].close;
            const startP = st.candles[9]?.close ?? st.candles[0].close;
            const chgPct = ((p - startP) / startP) * 100;
            const active = st.symbol === activeStockSeries?.symbol;
            return (
              <button
                key={st.symbol}
                type="button"
                onClick={() => setSelectedSymbol(st.symbol)}
                className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active ? 'bg-[#1E2433]' : 'hover:bg-[#171C28]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-mono font-semibold text-[#E5E9F0] truncate">
                    {st.symbol}
                  </div>
                  <div className="text-[11px] text-[#848E9F] truncate">{st.sector}</div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-xs text-[#E5E9F0]">{formatINR(p, { decimals: 1 })}</div>
                  <div
                    className={`text-[11px] ${
                      chgPct >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
                    }`}
                  >
                    {formatSignedPct(chgPct)}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Center Replay Chart */}
        <section className="flex-1 min-w-0 flex flex-col bg-[#131722] relative min-h-[340px]">
          <div className="px-4 py-2 border-b border-[#252C3D] flex items-center justify-between text-xs shrink-0">
            <span className="font-semibold text-[#E5E9F0]">
              {activeStockSeries?.name} ({activeStockSeries?.symbol})
            </span>
            <span className="font-mono font-bold tabular-nums text-[#E5E9F0]">
              {formatINR(currPrice)}
            </span>
          </div>
          <div ref={chartRef} className="flex-1 w-full min-h-[300px]" />

          {/* End-of-Scenario Scorecard Overlay */}
          {finished && (
            <div className="absolute inset-0 bg-[#0E1116]/85 backdrop-blur-sm z-30 flex items-center justify-center p-6">
              <div className="max-w-md w-full border border-[#252C3D] bg-[#131722] rounded-lg p-6 text-center">
                <Trophy className="w-8 h-8 text-[#F59E0B] mx-auto mb-2" />
                <div className="text-xs text-[#848E9F]">Scenario Complete</div>
                <h2 className="text-xl font-bold text-[#E5E9F0] mt-1">
                  Grade {finalGrade}
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs font-mono tabular-nums text-left bg-[#0E1116] border border-[#252C3D] rounded p-3">
                  <div>
                    <div className="text-[#848E9F] font-sans">Pre-Tax Return</div>
                    <div className={rawReturnPct >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                      {formatSignedPct(rawReturnPct)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#848E9F] font-sans">Post-Tax Return</div>
                    <div className={postTaxReturnPct >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                      {formatSignedPct(postTaxReturnPct)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#848E9F] font-sans">Benchmark</div>
                    <div className={benchmarkReturnPct >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                      {formatSignedPct(benchmarkReturnPct)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#848E9F] font-sans">Alpha vs Index</div>
                    <div className={alphaPct >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                      {formatSignedPct(alphaPct)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#848E9F] font-sans">Max Drawdown</div>
                    <div className="text-[#F23645]">−{maxDrawdownPct.toFixed(2)}%</div>
                  </div>
                  <div>
                    <div className="text-[#848E9F] font-sans">Taxes + Fees</div>
                    <div className="text-[#F59E0B]">
                      {formatINR(totalChargesPaid + taxEstimate.totalEstimatedTax)}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#848E9F] mt-4">{activeScenario.lesson}</p>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => startScenario(activeScenario)}
                    className="py-2 text-xs font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded cursor-pointer"
                  >
                    Replay Scenario
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveScenario(null)}
                    className="py-2 text-xs font-medium bg-[#1E2433] hover:bg-[#2A3244] text-[#E5E9F0] rounded cursor-pointer"
                  >
                    All Scenarios
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right Replay Trading & Scorecard Rail */}
        <aside className="w-full lg:w-[290px] shrink-0 bg-[#131722] border-t lg:border-t-0 lg:border-l border-[#252C3D] p-4 flex flex-col gap-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-xs border-b border-[#252C3D] pb-3">
            <div>
              <div className="text-[10px] font-sans text-[#848E9F]">Post-Tax Equity</div>
              <div className="text-sm font-bold text-[#E5E9F0]">{formatINR(postTaxEquity, { decimals: 0 })}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-sans text-[#848E9F]">Alpha vs Index</div>
              <div className={`text-sm font-bold ${alphaPct >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}`}>
                {formatSignedPct(alphaPct)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-sans text-[#848E9F]">Cash Available</div>
              <div className="text-[#E5E9F0]">{formatINR(cash, { decimals: 0 })}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-sans text-[#848E9F]">Max Drawdown</div>
              <div className="text-[#F23645]">−{maxDrawdownPct.toFixed(1)}%</div>
            </div>
          </div>

          {/* Instant Execution Controls */}
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="text-[#848E9F]">Quantity ({activeStockSeries?.symbol})</span>
              <span className="font-mono text-[#848E9F]">
                Max Buy {maxBuyQty} · Own {ownedPos?.qty ?? 0}
              </span>
            </div>
            <input
              type="number"
              min="1"
              step="1"
              value={tradeQty}
              onChange={(e) => setTradeQty(e.target.value)}
              className="w-full bg-[#0E1116] border border-[#252C3D] focus:border-[#2962FF] rounded px-3 py-2 font-mono text-sm text-[#E5E9F0] focus:outline-none"
            />
            <div className="grid grid-cols-4 gap-1 mt-2">
              {[25, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setTradeQty(String(Math.max(1, Math.floor((maxBuyQty * pct) / 100))))}
                  className="py-1 text-[10px] font-mono bg-[#0E1116] hover:bg-[#1E2433] border border-[#252C3D] text-[#E5E9F0] rounded cursor-pointer"
                >
                  {pct}%
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                type="button"
                disabled={finished || activeStockSeries?.symbol === activeScenario.benchmarkSymbol}
                onClick={() => executeReplayTrade('BUY')}
                className="py-2 text-xs font-semibold bg-[#089981] hover:bg-[#07826E] text-white rounded cursor-pointer disabled:opacity-40"
              >
                Buy
              </button>
              <button
                type="button"
                disabled={finished || !ownedPos || ownedPos.qty <= 0}
                onClick={() => executeReplayTrade('SELL')}
                className="py-2 text-xs font-semibold bg-[#F23645] hover:bg-[#DC2626] text-white rounded cursor-pointer disabled:opacity-40"
              >
                Sell
              </button>
            </div>
            {ownedPos && ownedPos.qty > 0 && (
              <button
                type="button"
                disabled={finished}
                onClick={() => executeReplayTrade('SELL', ownedPos.qty)}
                className="w-full mt-2 py-1.5 text-xs bg-[#171C28] hover:bg-[#1E2433] border border-[#252C3D] text-[#F23645] rounded cursor-pointer"
              >
                Sell All {ownedPos.qty} {activeStockSeries?.symbol}
              </button>
            )}
          </div>

          {tradeFeedback && (
            <div className="text-[11px] font-mono text-[#E5E9F0] bg-[#0E1116] border border-[#252C3D] rounded px-2.5 py-2">
              {tradeFeedback}
            </div>
          )}

          {/* Statutory Taxes & Charges Readout */}
          <div className="mt-auto border-t border-[#252C3D] pt-3 text-xs flex flex-col gap-1.5 font-mono tabular-nums">
            <div className="text-[11px] font-sans font-medium text-[#848E9F] mb-0.5">
              Taxes &amp; Statutory Charges
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-[#848E9F]">STT + Stamp + GST + DP</span>
              <span className="text-[#E5E9F0]">{formatINR(totalChargesPaid)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-sans text-[#848E9F]">Est. STCG Tax (20%)</span>
              <span className="text-[#F59E0B]">{formatINR(taxEstimate.stcgTax)}</span>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-[#252C3D]/60">
              <span className="font-sans text-[#848E9F]">Realized Gross P&amp;L</span>
              <span className={realizedStcg >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                {formatSignedINR(realizedStcg)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
