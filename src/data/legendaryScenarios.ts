/**
 * Legendary Mode — Historical Market Crash & Volatility Replay Scenarios
 *
 * Deterministic daily OHLCV simulation paths calibrated faithfully to iconic
 * historical Indian market drawdowns, circuit breakers, and V-shaped recoveries.
 * Clearly labeled as Historical Scenario Replay (distinct from live NSE feed).
 */

export interface ScenarioCandle {
  day: number;
  time: number; // Unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface ScenarioStockSeries {
  symbol: string;
  name: string;
  sector: string;
  candles: ScenarioCandle[];
}

export interface ScenarioHeadline {
  day: number;
  label: string;
  tone: 'crash' | 'rally' | 'policy' | 'info';
}

export interface LegendaryScenario {
  id: string;
  title: string;
  period: string;
  difficulty: 'Brutal' | 'Extreme' | 'Legendary';
  maxDrawdownLabel: string;
  summary: string;
  lesson: string;
  startingCash: number;
  totalDays: number;
  benchmarkSymbol: string;
  stocks: ScenarioStockSeries[];
  headlines: ScenarioHeadline[];
}

// Deterministic seeded PRNG so scenarios stay reproducible and fair for high-score competition
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface PhaseAnchor {
  endDay: number;
  targetMult: number;
  volatility: number;
}

function buildScenarioSeries(params: {
  startEpoch: number;
  startPrice: number;
  phases: PhaseAnchor[];
  seed: number;
}): ScenarioCandle[] {
  const { startEpoch, startPrice, phases, seed } = params;
  const rng = mulberry32(seed);
  const candles: ScenarioCandle[] = [];
  let prevClose = startPrice;
  let dayCursor = 0;

  for (const phase of phases) {
    const steps = Math.max(1, phase.endDay - dayCursor);
    const targetPrice = startPrice * phase.targetMult;

    for (let i = 1; i <= steps; i++) {
      dayCursor += 1;
      const remaining = steps - i + 1;
      // Smoothly pull drift toward phase target while injecting authentic intraday/daily volatility
      const drift = Math.pow(targetPrice / Math.max(0.01, prevClose), 1 / remaining) - 1;
      const shock = (rng() - 0.5) * 2 * phase.volatility;
      const pctMove = Math.max(-0.18, Math.min(0.18, drift + shock));
      const open = Number((prevClose * (1 + (rng() - 0.5) * phase.volatility * 0.45)).toFixed(2));
      const close = Number(Math.max(1, prevClose * (1 + pctMove)).toFixed(2));
      const spread = Math.max(open, close) * phase.volatility * (0.35 + rng() * 0.65);
      const high = Number((Math.max(open, close) + spread * 0.55).toFixed(2));
      const low = Number(Math.max(0.5, Math.min(open, close) - spread * 0.55).toFixed(2));

      candles.push({
        day: dayCursor,
        time: startEpoch + dayCursor * 86400,
        open,
        high,
        low,
        close,
      });
      prevClose = close;
    }
  }

  return candles;
}

export const LEGENDARY_SCENARIOS: LegendaryScenario[] = [
  {
    id: 'gfc-2008',
    title: '2008 Global Financial Crisis',
    period: 'Jan 2008 – Jun 2009',
    difficulty: 'Legendary',
    maxDrawdownLabel: 'NIFTY −60%',
    summary:
      'Subprime contagion hits Dalal Street. Foreign funds exit relentlessly, circuit breakers halt trading, and massive dead-cat rallies trap dip-buyers before the 2009 turnaround.',
    lesson: 'Preserve cash during structural leverage unwinds and scale into quality franchises only after panic subsides.',
    startingCash: 100000,
    totalDays: 100,
    benchmarkSymbol: 'NIFTY50',
    headlines: [
      { day: 1, label: 'NIFTY hits euphoric peak near 6,287; FII leverage at record high.', tone: 'info' },
      { day: 12, label: 'Sharp 12% January correction triggers margin calls across midcaps.', tone: 'crash' },
      { day: 34, label: 'Bear Stearns rescue sparks temporary 18% relief rally.', tone: 'rally' },
      { day: 52, label: 'Lehman Brothers files bankruptcy — global credit freeze begins.', tone: 'crash' },
      { day: 68, label: 'NIFTY sinks toward 2,524 (-60%). Panic liquidation peaks.', tone: 'crash' },
      { day: 78, label: 'RBI slashes CRR & repo rate aggressively; stimulus package unveiled.', tone: 'policy' },
      { day: 88, label: 'Election clarity sparks historic upper-circuit surge on NSE!', tone: 'rally' },
    ],
    stocks: [
      {
        symbol: 'NIFTY50',
        name: 'NIFTY 50 Index',
        sector: 'Benchmark',
        candles: buildScenarioSeries({
          startEpoch: 1199145600,
          startPrice: 6200,
          seed: 200801,
          phases: [
            { endDay: 18, targetMult: 0.79, volatility: 0.032 },
            { endDay: 36, targetMult: 0.87, volatility: 0.028 },
            { endDay: 55, targetMult: 0.62, volatility: 0.042 },
            { endDay: 70, targetMult: 0.42, volatility: 0.048 },
            { endDay: 84, targetMult: 0.56, volatility: 0.035 },
            { endDay: 100, targetMult: 0.74, volatility: 0.034 },
          ],
        }),
      },
      {
        symbol: 'HDFCBANK',
        name: 'HDFC Bank (Defensive)',
        sector: 'Banking',
        candles: buildScenarioSeries({
          startEpoch: 1199145600,
          startPrice: 1720,
          seed: 200802,
          phases: [
            { endDay: 18, targetMult: 0.84, volatility: 0.028 },
            { endDay: 36, targetMult: 0.91, volatility: 0.025 },
            { endDay: 55, targetMult: 0.72, volatility: 0.036 },
            { endDay: 70, targetMult: 0.54, volatility: 0.04 },
            { endDay: 84, targetMult: 0.71, volatility: 0.03 },
            { endDay: 100, targetMult: 0.93, volatility: 0.028 },
          ],
        }),
      },
      {
        symbol: 'RELIANCE',
        name: 'Reliance Industries',
        sector: 'Energy',
        candles: buildScenarioSeries({
          startEpoch: 1199145600,
          startPrice: 3150,
          seed: 200803,
          phases: [
            { endDay: 18, targetMult: 0.78, volatility: 0.036 },
            { endDay: 36, targetMult: 0.85, volatility: 0.032 },
            { endDay: 55, targetMult: 0.56, volatility: 0.046 },
            { endDay: 70, targetMult: 0.36, volatility: 0.052 },
            { endDay: 84, targetMult: 0.52, volatility: 0.038 },
            { endDay: 100, targetMult: 0.72, volatility: 0.036 },
          ],
        }),
      },
      {
        symbol: 'DLF-BETA',
        name: 'High-Leverage Realty',
        sector: 'Real Estate',
        candles: buildScenarioSeries({
          startEpoch: 1199145600,
          startPrice: 1180,
          seed: 200804,
          phases: [
            { endDay: 18, targetMult: 0.66, volatility: 0.055 },
            { endDay: 36, targetMult: 0.74, volatility: 0.048 },
            { endDay: 55, targetMult: 0.38, volatility: 0.068 },
            { endDay: 70, targetMult: 0.14, volatility: 0.072 },
            { endDay: 84, targetMult: 0.24, volatility: 0.058 },
            { endDay: 100, targetMult: 0.38, volatility: 0.055 },
          ],
        }),
      },
    ],
  },
  {
    id: 'covid-2020',
    title: '2020 COVID Flash Crash & V-Recovery',
    period: 'Feb 2020 – Sep 2020',
    difficulty: 'Extreme',
    maxDrawdownLabel: 'NIFTY −38%',
    summary:
      'The fastest bear market in Indian history: 38% erased in just weeks, followed by unprecedented central bank liquidity and a roaring V-shaped rebound led by Pharma and IT.',
    lesson: 'Selling quality stocks in peak panic locks permanent loss—sector rotation into Pharma/IT turned crisis into massive alpha.',
    startingCash: 100000,
    totalDays: 90,
    benchmarkSymbol: 'NIFTY50',
    headlines: [
      { day: 1, label: 'Markets shrug off early viral headlines near 12,100.', tone: 'info' },
      { day: 14, label: 'WHO declares global pandemic; circuit breaker halts NSE trading.', tone: 'crash' },
      { day: 24, label: 'Nationwide lockdown announced — NIFTY crashes toward 7,511 (-38%).', tone: 'crash' },
      { day: 34, label: 'RBI announces emergency 75 bps rate cut + moratorium liquidity.', tone: 'policy' },
      { day: 52, label: 'Pharma & Digital/IT demand surges on work-from-home shift.', tone: 'rally' },
      { day: 74, label: 'Massive FII inflows propel V-shaped recovery past 11,400.', tone: 'rally' },
    ],
    stocks: [
      {
        symbol: 'NIFTY50',
        name: 'NIFTY 50 Index',
        sector: 'Benchmark',
        candles: buildScenarioSeries({
          startEpoch: 1581379200,
          startPrice: 12100,
          seed: 202001,
          phases: [
            { endDay: 10, targetMult: 0.92, volatility: 0.022 },
            { endDay: 25, targetMult: 0.62, volatility: 0.056 },
            { endDay: 42, targetMult: 0.78, volatility: 0.036 },
            { endDay: 65, targetMult: 0.89, volatility: 0.02 },
            { endDay: 90, targetMult: 0.98, volatility: 0.017 },
          ],
        }),
      },
      {
        symbol: 'DRREDDY',
        name: "Dr. Reddy's (Pharma)",
        sector: 'Pharma',
        candles: buildScenarioSeries({
          startEpoch: 1581379200,
          startPrice: 3180,
          seed: 202002,
          phases: [
            { endDay: 10, targetMult: 0.94, volatility: 0.022 },
            { endDay: 25, targetMult: 0.83, volatility: 0.042 },
            { endDay: 42, targetMult: 1.18, volatility: 0.032 },
            { endDay: 65, targetMult: 1.32, volatility: 0.022 },
            { endDay: 90, targetMult: 1.54, volatility: 0.022 },
          ],
        }),
      },
      {
        symbol: 'INFY',
        name: 'Infosys (WFH Tech)',
        sector: 'IT',
        candles: buildScenarioSeries({
          startEpoch: 1581379200,
          startPrice: 785,
          seed: 202003,
          phases: [
            { endDay: 10, targetMult: 0.93, volatility: 0.024 },
            { endDay: 25, targetMult: 0.67, volatility: 0.05 },
            { endDay: 42, targetMult: 0.88, volatility: 0.03 },
            { endDay: 65, targetMult: 1.16, volatility: 0.022 },
            { endDay: 90, targetMult: 1.34, volatility: 0.02 },
          ],
        }),
      },
      {
        symbol: 'INDIGO',
        name: 'IndiGo (Lockdown Hit)',
        sector: 'Aviation',
        candles: buildScenarioSeries({
          startEpoch: 1581379200,
          startPrice: 1460,
          seed: 202004,
          phases: [
            { endDay: 10, targetMult: 0.86, volatility: 0.032 },
            { endDay: 25, targetMult: 0.56, volatility: 0.062 },
            { endDay: 42, targetMult: 0.68, volatility: 0.044 },
            { endDay: 65, targetMult: 0.72, volatility: 0.034 },
            { endDay: 90, targetMult: 0.84, volatility: 0.028 },
          ],
        }),
      },
    ],
  },
  {
    id: 'mania-1992',
    title: '1992 Speculative Mania & Bust',
    period: 'Jan 1992 – Oct 1992',
    difficulty: 'Legendary',
    maxDrawdownLabel: 'SENSEX −56%',
    summary:
      'Liquidity-fueled euphoria sends valuations vertical before a banking scam exposes leveraged speculation, triggering relentless lower circuits and wiping out late entrants.',
    lesson: 'Parabolic vertical rallies detached from earnings always revert ruthlessly. Take profits on euphoria instead of chasing.',
    startingCash: 100000,
    totalDays: 80,
    benchmarkSymbol: 'SENSEX',
    headlines: [
      { day: 1, label: 'Optimism surges after liberalization reforms; crowds flood Dalal Street.', tone: 'rally' },
      { day: 18, label: 'P/E multiples breach historic extremes; tip-sheets dominate trading rings.', tone: 'rally' },
      { day: 28, label: 'SENSEX peaks near 4,467 — vertical mania reaches fever pitch!', tone: 'rally' },
      { day: 34, label: 'Investigation reveals illegal bank receipt diversion funding equity boom.', tone: 'crash' },
      { day: 52, label: 'Exchange payment crisis deepens; consecutive lower circuits freeze exits.', tone: 'crash' },
      { day: 68, label: 'Confidence shattered; SENSEX down over 50% from peak.', tone: 'crash' },
    ],
    stocks: [
      {
        symbol: 'SENSEX',
        name: 'BSE Sensex Proxy',
        sector: 'Benchmark',
        candles: buildScenarioSeries({
          startEpoch: 694224000,
          startPrice: 1950,
          seed: 199201,
          phases: [
            { endDay: 28, targetMult: 2.28, volatility: 0.044 },
            { endDay: 42, targetMult: 1.54, volatility: 0.058 },
            { endDay: 62, targetMult: 1.08, volatility: 0.054 },
            { endDay: 80, targetMult: 1.18, volatility: 0.036 },
          ],
        }),
      },
      {
        symbol: 'ACC-MANIA',
        name: 'Speculative Cement Leader',
        sector: 'Cement',
        candles: buildScenarioSeries({
          startEpoch: 694224000,
          startPrice: 3100,
          seed: 199202,
          phases: [
            { endDay: 28, targetMult: 3.12, volatility: 0.06 },
            { endDay: 42, targetMult: 1.82, volatility: 0.072 },
            { endDay: 62, targetMult: 0.94, volatility: 0.07 },
            { endDay: 80, targetMult: 1.02, volatility: 0.045 },
          ],
        }),
      },
      {
        symbol: 'ITC-STEADY',
        name: 'Quality Consumer Franchise',
        sector: 'FMCG',
        candles: buildScenarioSeries({
          startEpoch: 694224000,
          startPrice: 440,
          seed: 199203,
          phases: [
            { endDay: 28, targetMult: 1.85, volatility: 0.035 },
            { endDay: 42, targetMult: 1.48, volatility: 0.04 },
            { endDay: 62, targetMult: 1.32, volatility: 0.034 },
            { endDay: 80, targetMult: 1.45, volatility: 0.025 },
          ],
        }),
      },
    ],
  },
  {
    id: 'election-2024',
    title: '2024 Election Week Whipsaw',
    period: 'May 2024 – Aug 2024',
    difficulty: 'Brutal',
    maxDrawdownLabel: 'Intraday −8.5%',
    summary:
      'Exit-poll euphoria rockets markets to record highs on Monday, only for vote-count surprises on Tuesday to erase ₹31 Lakh Cr in hours — followed by a ferocious reversal.',
    lesson: 'High-leverage event bets punish both bulls and bears; disciplined sizing survives extreme two-way volatility.',
    startingCash: 100000,
    totalDays: 60,
    benchmarkSymbol: 'NIFTY50',
    headlines: [
      { day: 1, label: 'Pre-election nervousness keeps India VIX elevated above 22.', tone: 'info' },
      { day: 12, label: 'Exit polls spark massive Monday gap-up (+3.3%) to record highs!', tone: 'rally' },
      { day: 14, label: 'Vote-count shock! NIFTY plunges -5.9% close (-8.5% intraday low).', tone: 'crash' },
      { day: 20, label: 'Coalition stability confirmed; markets erase full Tuesday crash in days.', tone: 'rally' },
      { day: 36, label: 'Union Budget raises STCG to 20% & LTCG to 12.5% — brief dip bought.', tone: 'policy' },
      { day: 50, label: 'Yen carry-trade unwind hits global equities before steady climb.', tone: 'crash' },
    ],
    stocks: [
      {
        symbol: 'NIFTY50',
        name: 'NIFTY 50 Index',
        sector: 'Benchmark',
        candles: buildScenarioSeries({
          startEpoch: 1715731200,
          startPrice: 22450,
          seed: 202401,
          phases: [
            { endDay: 11, targetMult: 1.01, volatility: 0.013 },
            { endDay: 12, targetMult: 1.045, volatility: 0.008 },
            { endDay: 14, targetMult: 0.96, volatility: 0.02 },
            { endDay: 22, targetMult: 1.055, volatility: 0.016 },
            { endDay: 36, targetMult: 1.08, volatility: 0.014 },
            { endDay: 48, targetMult: 1.04, volatility: 0.022 },
            { endDay: 60, targetMult: 1.12, volatility: 0.013 },
          ],
        }),
      },
      {
        symbol: 'BEL',
        name: 'Bharat Electronics (PSU)',
        sector: 'Defence',
        candles: buildScenarioSeries({
          startEpoch: 1715731200,
          startPrice: 295,
          seed: 202402,
          phases: [
            { endDay: 11, targetMult: 1.02, volatility: 0.025 },
            { endDay: 12, targetMult: 1.12, volatility: 0.015 },
            { endDay: 14, targetMult: 0.87, volatility: 0.03 },
            { endDay: 22, targetMult: 1.08, volatility: 0.028 },
            { endDay: 36, targetMult: 1.13, volatility: 0.022 },
            { endDay: 48, targetMult: 1.02, volatility: 0.032 },
            { endDay: 60, targetMult: 1.11, volatility: 0.02 },
          ],
        }),
      },
      {
        symbol: 'HINDUNILVR',
        name: 'Hindustan Unilever (FMCG)',
        sector: 'FMCG',
        candles: buildScenarioSeries({
          startEpoch: 1715731200,
          startPrice: 2340,
          seed: 202403,
          phases: [
            { endDay: 11, targetMult: 1.01, volatility: 0.01 },
            { endDay: 12, targetMult: 1.005, volatility: 0.01 },
            { endDay: 14, targetMult: 1.06, volatility: 0.014 },
            { endDay: 22, targetMult: 1.09, volatility: 0.012 },
            { endDay: 36, targetMult: 1.14, volatility: 0.012 },
            { endDay: 48, targetMult: 1.15, volatility: 0.013 },
            { endDay: 60, targetMult: 1.21, volatility: 0.011 },
          ],
        }),
      },
    ],
  },
  {
    id: 'rate-shock-2022',
    title: '2022 Global Rate Hike & IT Rotation',
    period: 'Jan 2022 – Dec 2022',
    difficulty: 'Brutal',
    maxDrawdownLabel: 'IT Index −32%',
    summary:
      'Inflation surges globally and central banks hike rates aggressively. Richly valued IT & digital stocks compress violently while PSU Banks and Defence break out.',
    lesson: 'Valuation discipline matters: high P/E growth gets compressed hard during tightening cycles while low-P/E cyclicals shine.',
    startingCash: 100000,
    totalDays: 85,
    benchmarkSymbol: 'NIFTY50',
    headlines: [
      { day: 1, label: 'US CPI spikes past 7%; bond yields surge worldwide.', tone: 'info' },
      { day: 18, label: 'Geopolitical shock sends crude past $120/bbl; FII outflows accelerate.', tone: 'crash' },
      { day: 35, label: 'Global central banks embark on steepest hiking cycle in 40 years.', tone: 'policy' },
      { day: 48, label: 'High-P/E IT & digital stocks tumble over 30% on margin fears.', tone: 'crash' },
      { day: 64, label: 'Domestic SIP inflows absorb selling; PSU banks stage fierce breakout.', tone: 'rally' },
    ],
    stocks: [
      {
        symbol: 'NIFTY50',
        name: 'NIFTY 50 Index',
        sector: 'Benchmark',
        candles: buildScenarioSeries({
          startEpoch: 1640995200,
          startPrice: 17650,
          seed: 202201,
          phases: [
            { endDay: 22, targetMult: 0.91, volatility: 0.018 },
            { endDay: 45, targetMult: 0.87, volatility: 0.02 },
            { endDay: 68, targetMult: 0.99, volatility: 0.016 },
            { endDay: 85, targetMult: 1.05, volatility: 0.013 },
          ],
        }),
      },
      {
        symbol: 'SBIN',
        name: 'State Bank of India',
        sector: 'Banking',
        candles: buildScenarioSeries({
          startEpoch: 1640995200,
          startPrice: 465,
          seed: 202202,
          phases: [
            { endDay: 22, targetMult: 0.96, volatility: 0.022 },
            { endDay: 45, targetMult: 0.98, volatility: 0.024 },
            { endDay: 68, targetMult: 1.24, volatility: 0.02 },
            { endDay: 85, targetMult: 1.32, volatility: 0.018 },
          ],
        }),
      },
      {
        symbol: 'TCS',
        name: 'TCS (IT Compression)',
        sector: 'IT',
        candles: buildScenarioSeries({
          startEpoch: 1640995200,
          startPrice: 3860,
          seed: 202203,
          phases: [
            { endDay: 22, targetMult: 0.9, volatility: 0.02 },
            { endDay: 45, targetMult: 0.78, volatility: 0.024 },
            { endDay: 68, targetMult: 0.81, volatility: 0.02 },
            { endDay: 85, targetMult: 0.84, volatility: 0.016 },
          ],
        }),
      },
      {
        symbol: 'DIGITAL-LO',
        name: 'Unprofitable Digital IPO',
        sector: 'Digital',
        candles: buildScenarioSeries({
          startEpoch: 1640995200,
          startPrice: 138,
          seed: 202204,
          phases: [
            { endDay: 22, targetMult: 0.62, volatility: 0.045 },
            { endDay: 45, targetMult: 0.36, volatility: 0.05 },
            { endDay: 68, targetMult: 0.44, volatility: 0.042 },
            { endDay: 85, targetMult: 0.48, volatility: 0.036 },
          ],
        }),
      },
    ],
  },
];
