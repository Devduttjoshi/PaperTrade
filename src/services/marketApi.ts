import { MarketStatus, SearchStockItem, StockHistory, StockQuote, TimeframeKey } from '../types/trading';

export interface QuotesResponse {
  quotes: StockQuote[];
  marketStatus: MarketStatus;
  fetchedAt: number;
}

export async function fetchQuotes(symbols: string[]): Promise<QuotesResponse> {
  const qs = encodeURIComponent(symbols.join(','));
  const res = await fetch(`/api/market/quotes?symbols=${qs}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Market quote request failed (${res.status})`);
  }
  return data as QuotesResponse;
}

export async function fetchHistory(symbol: string, range: TimeframeKey): Promise<StockHistory> {
  const qs = `symbol=${encodeURIComponent(symbol)}&range=${encodeURIComponent(range)}`;
  const res = await fetch(`/api/market/history?${qs}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Historical chart request failed (${res.status})`);
  }
  return data as StockHistory;
}

export async function searchSymbols(queryText: string): Promise<SearchStockItem[]> {
  const res = await fetch(`/api/market/search?q=${encodeURIComponent(queryText)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Symbol search failed (${res.status})`);
  }
  return (data.results || []) as SearchStockItem[];
}
