import express, { Request, Response } from 'express';
import http from 'http';
import https from 'https';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { NSE_STOCKS, DEFAULT_WATCHLIST, NSE_STOCK_MAP } from './src/data/nseCatalog.ts';

dotenv.config();

const currentDir =
  typeof __dirname !== 'undefined'
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

const PORT = Number(process.env.PORT) || 3000;

// Strict symbol validator (allow standard NSE tickers, hyphens, &, and index carets)
const SYMBOL_REGEX = /^[\^A-Z0-9&-]{1,22}(\.NS|\.BO)?$/;

function normalizeYahooSymbol(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (cleaned === 'NIFTY50' || cleaned === '^NSEI') return '^NSEI';
  if (cleaned === 'BANKNIFTY' || cleaned === '^NSEBANK') return '^NSEBANK';
  if (cleaned === 'SENSEX' || cleaned === '^BSESN') return '^BSESN';
  if (cleaned.startsWith('^') || cleaned.endsWith('.NS') || cleaned.endsWith('.BO')) {
    return cleaned;
  }
  return `${cleaned}.NS`;
}

function toDisplaySymbol(yahooSymbol: string): string {
  if (yahooSymbol === '^NSEI') return '^NSEI';
  if (yahooSymbol === '^NSEBANK') return '^NSEBANK';
  if (yahooSymbol === '^BSESN') return '^BSESN';
  return yahooSymbol.replace(/\.(NS|BO)$/i, '');
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const quoteCache = new Map<string, CacheEntry<QuotePayload>>();
const historyCache = new Map<string, CacheEntry<HistoryPayload>>();
const searchCache = new Map<string, CacheEntry<SearchResult[]>>();

export interface QuotePayload {
  symbol: string;
  yahooSymbol: string;
  name: string;
  sector: string;
  exchange: string;
  currency: string;
  price: number;
  previousClose: number;
  change: number;
  changePct: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  week52High: number;
  week52Low: number;
  marketTime: number;
  marketState: string;
}

export interface CandleBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface HistoryPayload {
  symbol: string;
  yahooSymbol: string;
  name: string;
  range: string;
  interval: string;
  currency: string;
  previousClose: number;
  candles: CandleBar[];
}

export interface SearchResult {
  symbol: string;
  yahooSymbol: string;
  name: string;
  sector: string;
  exchange: string;
}

const ALLOWED_RANGES: Record<string, { yahooRange: string; yahooInterval: string; ttlMs: number }> = {
  '1D': { yahooRange: '1d', yahooInterval: '5m', ttlMs: 25_000 },
  '5D': { yahooRange: '5d', yahooInterval: '15m', ttlMs: 60_000 },
  '1M': { yahooRange: '1mo', yahooInterval: '1h', ttlMs: 120_000 },
  '3M': { yahooRange: '3mo', yahooInterval: '1d', ttlMs: 180_000 },
  '6M': { yahooRange: '6mo', yahooInterval: '1d', ttlMs: 300_000 },
  '1Y': { yahooRange: '1y', yahooInterval: '1d', ttlMs: 300_000 },
  '5Y': { yahooRange: '5y', yahooInterval: '1wk', ttlMs: 600_000 },
};

const FETCH_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'application/json',
};

function httpsGetJson(urlString: string, timeoutMs: number, redirectsLeft = 3): Promise<any> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      urlString,
      {
        headers: FETCH_HEADERS,
      },
      (res) => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400 && res.headers.location && redirectsLeft > 0) {
          res.resume();
          const nextUrl = res.headers.location.startsWith('http')
            ? res.headers.location
            : new URL(res.headers.location, urlString).toString();
          httpsGetJson(nextUrl, timeoutMs, redirectsLeft - 1).then(resolve, reject);
          return;
        }
        if (status < 200 || status >= 300) {
          res.resume();
          reject(new Error(`Yahoo Finance returned ${status}`));
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(err instanceof Error ? err : new Error(String(err)));
          }
        });
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Market data request timed out'));
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

async function fetchYahooJson(pathnameAndQuery: string): Promise<any> {
  const hosts = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com'];
  let lastError: Error | null = null;

  for (const host of hosts) {
    try {
      return await httpsGetJson(`${host}${pathnameAndQuery}`, 8000);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError ?? new Error('Unable to reach market data upstream');
}

function getNseMarketStatus() {
  const now = new Date();
  // Convert to IST (UTC + 5:30)
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(now.getTime() + istOffsetMs);
  const day = istDate.getUTCDay(); // 0=Sun, 6=Sat
  const hours = istDate.getUTCHours();
  const minutes = istDate.getUTCMinutes();
  const minsSinceMidnight = hours * 60 + minutes;

  const isWeekday = day >= 1 && day <= 5;
  const isMarketHours = minsSinceMidnight >= 9 * 60 + 15 && minsSinceMidnight <= 15 * 60 + 30;
  const isPreOpen = minsSinceMidnight >= 9 * 60 && minsSinceMidnight < 9 * 60 + 15;

  const isOpen = isWeekday && isMarketHours;
  const session = isOpen
    ? 'OPEN'
    : isWeekday && isPreOpen
    ? 'PRE_OPEN'
    : 'CLOSED';

  const pad = (n: number) => String(n).padStart(2, '0');
  const istTime = `${pad(hours)}:${pad(minutes)} IST`;

  return {
    isOpen,
    session,
    istTime,
    exchange: 'NSE',
    regularHours: '09:15 – 15:30 IST (Mon–Fri)',
  };
}

async function fetchSingleQuote(rawSymbol: string): Promise<QuotePayload | null> {
  const upper = rawSymbol.trim().toUpperCase();
  if (!SYMBOL_REGEX.test(upper)) return null;

  const yahooSymbol = normalizeYahooSymbol(upper);
  const displaySymbol = toDisplaySymbol(yahooSymbol);
  const cached = quoteCache.get(yahooSymbol);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const encoded = encodeURIComponent(yahooSymbol);
  const json = await fetchYahooJson(`/v8/finance/chart/${encoded}?range=1d&interval=5m&includePrePost=false`);
  const result = json?.chart?.result?.[0];
  if (!result || !result.meta) return null;

  const meta = result.meta;
  const quoteObj = result.indicators?.quote?.[0] || {};
  const closes: Array<number | null> = quoteObj.close || [];
  const opens: Array<number | null> = quoteObj.open || [];
  const highs: Array<number | null> = quoteObj.high || [];
  const lows: Array<number | null> = quoteObj.low || [];
  const volumes: Array<number | null> = quoteObj.volume || [];

  const lastValidClose = [...closes].reverse().find((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const firstValidOpen = opens.find((v): v is number => typeof v === 'number' && Number.isFinite(v));

  const price = Number(meta.regularMarketPrice ?? lastValidClose ?? 0);
  const previousClose = Number(meta.chartPreviousClose ?? meta.previousClose ?? price);
  const change = price - previousClose;
  const changePct = previousClose > 0 ? (change / previousClose) * 100 : 0;

  const validHighs = highs.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const validLows = lows.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const totalVolume = volumes.reduce<number>((sum, v) => sum + (typeof v === 'number' ? v : 0), 0);

  const catalogEntry = NSE_STOCK_MAP.get(displaySymbol);
  const payload: QuotePayload = {
    symbol: displaySymbol,
    yahooSymbol,
    name: catalogEntry?.name || meta.shortName || meta.longName || displaySymbol,
    sector: catalogEntry?.sector || (yahooSymbol.startsWith('^') ? 'Index' : 'Equity'),
    exchange: meta.exchangeName || 'NSE',
    currency: meta.currency || 'INR',
    price,
    previousClose,
    change,
    changePct,
    open: Number(meta.regularMarketOpen ?? firstValidOpen ?? previousClose),
    dayHigh: Number(meta.regularMarketDayHigh ?? (validHighs.length ? Math.max(...validHighs) : price)),
    dayLow: Number(meta.regularMarketDayLow ?? (validLows.length ? Math.min(...validLows) : price)),
    volume: Number(meta.regularMarketVolume ?? totalVolume),
    week52High: Number(meta.fiftyTwoWeekHigh ?? 0),
    week52Low: Number(meta.fiftyTwoWeekLow ?? 0),
    marketTime: Number(meta.regularMarketTime ?? Math.floor(Date.now() / 1000)),
    marketState: getNseMarketStatus().session,
  };

  quoteCache.set(yahooSymbol, { data: payload, expiresAt: Date.now() + 15_000 });
  return payload;
}

async function fetchHistory(rawSymbol: string, rangeKey: string): Promise<HistoryPayload> {
  const upper = rawSymbol.trim().toUpperCase();
  if (!SYMBOL_REGEX.test(upper)) {
    throw new Error('Invalid ticker symbol format');
  }

  const normalizedRangeKey = ALLOWED_RANGES[rangeKey.toUpperCase()] ? rangeKey.toUpperCase() : '3M';
  const cfg = ALLOWED_RANGES[normalizedRangeKey];
  const yahooSymbol = normalizeYahooSymbol(upper);
  const displaySymbol = toDisplaySymbol(yahooSymbol);
  const cacheKey = `${yahooSymbol}:${normalizedRangeKey}`;

  const cached = historyCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const encoded = encodeURIComponent(yahooSymbol);
  const json = await fetchYahooJson(
    `/v8/finance/chart/${encoded}?range=${cfg.yahooRange}&interval=${cfg.yahooInterval}&includePrePost=false`
  );
  const result = json?.chart?.result?.[0];
  if (!result || !result.timestamp) {
    throw new Error(`No historical data returned for ${displaySymbol}`);
  }

  const meta = result.meta || {};
  const timestamps: number[] = result.timestamp || [];
  const q = result.indicators?.quote?.[0] || {};
  const opens: Array<number | null> = q.open || [];
  const highs: Array<number | null> = q.high || [];
  const lows: Array<number | null> = q.low || [];
  const closes: Array<number | null> = q.close || [];
  const volumes: Array<number | null> = q.volume || [];

  const deduped = new Map<number, CandleBar>();
  for (let i = 0; i < timestamps.length; i++) {
    const t = timestamps[i];
    const o = opens[i];
    const h = highs[i];
    const l = lows[i];
    const c = closes[i];
    if (
      typeof t !== 'number' ||
      typeof o !== 'number' ||
      typeof h !== 'number' ||
      typeof l !== 'number' ||
      typeof c !== 'number' ||
      !Number.isFinite(o) ||
      !Number.isFinite(h) ||
      !Number.isFinite(l) ||
      !Number.isFinite(c)
    ) {
      continue;
    }
    // For daily/weekly bars Yahoo sends intraday epoch; normalize to day boundary for clean alignment across comparisons
    const isDailyOrHigher = cfg.yahooInterval === '1d' || cfg.yahooInterval === '1wk';
    const timeKey = isDailyOrHigher ? Math.floor(t / 86400) * 86400 : t;
    deduped.set(timeKey, {
      time: timeKey,
      open: Number(o.toFixed(2)),
      high: Number(h.toFixed(2)),
      low: Number(l.toFixed(2)),
      close: Number(c.toFixed(2)),
      volume: typeof volumes[i] === 'number' && Number.isFinite(volumes[i]) ? Math.round(volumes[i]!) : 0,
    });
  }

  const candles = [...deduped.values()].sort((a, b) => a.time - b.time);
  const catalogEntry = NSE_STOCK_MAP.get(displaySymbol);
  const payload: HistoryPayload = {
    symbol: displaySymbol,
    yahooSymbol,
    name: catalogEntry?.name || meta.shortName || displaySymbol,
    range: normalizedRangeKey,
    interval: cfg.yahooInterval,
    currency: meta.currency || 'INR',
    previousClose: Number(meta.chartPreviousClose ?? meta.previousClose ?? candles[0]?.close ?? 0),
    candles,
  };

  historyCache.set(cacheKey, { data: payload, expiresAt: Date.now() + cfg.ttlMs });
  return payload;
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIdx = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIdx < items.length) {
      const current = nextIdx++;
      results[current] = await worker(items[current]);
    }
  });
  await Promise.all(runners);
  return results;
}

async function createServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'dalaldesk-market-proxy' });
  });

  app.get('/api/market/status', (_req: Request, res: Response) => {
    res.json(getNseMarketStatus());
  });

  app.get('/api/market/universe', (_req: Request, res: Response) => {
    res.json({
      defaultWatchlist: DEFAULT_WATCHLIST,
      stocks: NSE_STOCKS,
    });
  });

  app.get('/api/market/quotes', async (req: Request, res: Response) => {
    const rawSymbols = typeof req.query.symbols === 'string' ? req.query.symbols : DEFAULT_WATCHLIST.join(',');
    const uniqueSymbols = [...new Set(rawSymbols.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))].slice(0, 35);

    if (uniqueSymbols.length === 0) {
      res.status(400).json({ error: 'Provide at least one ticker symbol.' });
      return;
    }

    try {
      const settled = await runWithConcurrency(uniqueSymbols, 6, async (sym) => {
        try {
          return await fetchSingleQuote(sym);
        } catch {
          return null;
        }
      });

      const quotes = settled.filter((q): q is QuotePayload => q !== null);
      if (quotes.length === 0) {
        res.status(502).json({ error: 'Market data feed temporarily unavailable. Please retry in a moment.' });
        return;
      }

      res.json({
        quotes,
        marketStatus: getNseMarketStatus(),
        fetchedAt: Date.now(),
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to fetch market quotes.',
      });
    }
  });

  app.get('/api/market/history', async (req: Request, res: Response) => {
    const symbol = typeof req.query.symbol === 'string' ? req.query.symbol : '';
    const range = typeof req.query.range === 'string' ? req.query.range : '3M';

    if (!symbol) {
      res.status(400).json({ error: 'Missing required symbol query parameter.' });
      return;
    }

    try {
      const history = await fetchHistory(symbol, range);
      res.json(history);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to fetch historical chart data.',
      });
    }
  });

  app.get('/api/market/search', async (req: Request, res: Response) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!rawQ) {
      res.json({ results: NSE_STOCKS.slice(0, 12).map((s) => ({ ...s, yahooSymbol: normalizeYahooSymbol(s.symbol), exchange: 'NSE' })) });
      return;
    }

    const cacheKey = rawQ.toLowerCase();
    const cached = searchCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ results: cached.data });
      return;
    }

    // First match curated NSE list locally
    const localMatches: SearchResult[] = NSE_STOCKS.filter(
      (s) =>
        s.symbol.toLowerCase().includes(cacheKey) ||
        s.name.toLowerCase().includes(cacheKey) ||
        s.sector.toLowerCase().includes(cacheKey)
    ).map((s) => ({
      symbol: s.symbol,
      yahooSymbol: normalizeYahooSymbol(s.symbol),
      name: s.name,
      sector: s.sector,
      exchange: 'NSE',
    }));

    const seen = new Set(localMatches.map((m) => m.symbol));

    // Also query Yahoo search API for additional NSE tickers
    try {
      const encoded = encodeURIComponent(rawQ);
      const json = await fetchYahooJson(`/v1/finance/search?q=${encoded}&quotesCount=12&newsCount=0`);
      const remoteQuotes: any[] = json?.quotes || [];
      for (const item of remoteQuotes) {
        const ySym = String(item.symbol || '').toUpperCase();
        if (!ySym.endsWith('.NS') && ySym !== '^NSEI' && ySym !== '^NSEBANK') continue;
        const displaySym = toDisplaySymbol(ySym);
        if (seen.has(displaySym)) continue;
        seen.add(displaySym);
        localMatches.push({
          symbol: displaySym,
          yahooSymbol: ySym,
          name: item.longname || item.shortname || displaySym,
          sector: item.sector || 'Equity',
          exchange: 'NSE',
        });
      }
    } catch {
      // Fall back smoothly to curated local matches when upstream search is busy
    }

    const finalResults = localMatches.slice(0, 15);
    searchCache.set(cacheKey, { data: finalResults, expiresAt: Date.now() + 120_000 });
    res.json({ results: finalResults });
  });

  // Vite dev middleware vs static production build
  const httpServer = http.createServer(app);
  if (process.env.NODE_ENV !== 'production') {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    // Vite 8 in middlewareMode still emits a WebSocket connect call on port 24678
    // inside /@vite/client even when hmr/ws are disabled. Skip that connect call
    // when HMR is disabled so the browser doesn't throw an unhandled WS rejection.
    if (disableHmr) {
      app.get('/@vite/client', async (_req: Request, res: Response, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result) {
            next();
            return;
          }
          const patched = result.code.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR disabled: skipped WebSocket connect */'
          );
          res.type('application/javascript').send(patched);
        } catch {
          next();
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(currentDir, 'dist');
    const srcAssets = path.resolve(currentDir, 'dist/src/assets');
    if (fs.existsSync(srcAssets)) {
      app.use('/src/assets', express.static(srcAssets));
    }
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`DalalDesk server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start DalalDesk server:', err);
  process.exit(1);
});
