import { CandleBar } from '../types/trading';

export interface LinePoint {
  time: number;
  value: number;
}

export function calcSMA(candles: CandleBar[], period: number): LinePoint[] {
  const out: LinePoint[] = [];
  if (candles.length < period) return out;
  let sum = 0;
  for (let i = 0; i < candles.length; i++) {
    sum += candles[i].close;
    if (i >= period) sum -= candles[i - period].close;
    if (i >= period - 1) {
      out.push({ time: candles[i].time, value: Number((sum / period).toFixed(2)) });
    }
  }
  return out;
}

export function calcEMA(candles: CandleBar[], period: number): LinePoint[] {
  const out: LinePoint[] = [];
  if (candles.length < period) return out;
  const k = 2 / (period + 1);
  let ema = candles.slice(0, period).reduce((acc, c) => acc + c.close, 0) / period;
  out.push({ time: candles[period - 1].time, value: Number(ema.toFixed(2)) });
  for (let i = period; i < candles.length; i++) {
    ema = candles[i].close * k + ema * (1 - k);
    out.push({ time: candles[i].time, value: Number(ema.toFixed(2)) });
  }
  return out;
}

export function calcRSI(candles: CandleBar[], period = 14): LinePoint[] {
  const out: LinePoint[] = [];
  if (candles.length <= period) return out;

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff >= 0) gainSum += diff;
    else lossSum += Math.abs(diff);
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;

  const firstRsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  out.push({ time: candles[period].time, value: Number(firstRsi.toFixed(2)) });

  for (let i = period + 1; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    const rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    out.push({ time: candles[i].time, value: Number(rsi.toFixed(2)) });
  }
  return out;
}

export interface MacdResult {
  macd: LinePoint[];
  signal: LinePoint[];
  histogram: Array<{ time: number; value: number; color: string }>;
}

export function calcMACD(candles: CandleBar[], fast = 12, slow = 26, signalPeriod = 9): MacdResult {
  const emaFast = calcEMA(candles, fast);
  const emaSlow = calcEMA(candles, slow);
  const fastMap = new Map(emaFast.map((p) => [p.time, p.value]));

  const macd: LinePoint[] = [];
  for (const s of emaSlow) {
    const f = fastMap.get(s.time);
    if (f !== undefined) {
      macd.push({ time: s.time, value: Number((f - s.value).toFixed(3)) });
    }
  }

  const signal: LinePoint[] = [];
  const histogram: Array<{ time: number; value: number; color: string }> = [];
  if (macd.length >= signalPeriod) {
    const k = 2 / (signalPeriod + 1);
    let ema = macd.slice(0, signalPeriod).reduce((acc, p) => acc + p.value, 0) / signalPeriod;
    for (let i = signalPeriod - 1; i < macd.length; i++) {
      if (i > signalPeriod - 1) {
        ema = macd[i].value * k + ema * (1 - k);
      }
      const sigVal = Number(ema.toFixed(3));
      const histVal = Number((macd[i].value - sigVal).toFixed(3));
      signal.push({ time: macd[i].time, value: sigVal });
      histogram.push({
        time: macd[i].time,
        value: histVal,
        color: histVal >= 0 ? 'rgba(8, 153, 129, 0.72)' : 'rgba(242, 54, 69, 0.72)',
      });
    }
  }

  return { macd, signal, histogram };
}

export function normalizeToPctChange(candles: CandleBar[]): LinePoint[] {
  if (candles.length === 0) return [];
  const base = candles[0].close || 1;
  return candles.map((c) => ({
    time: c.time,
    value: Number((((c.close - base) / base) * 100).toFixed(2)),
  }));
}
