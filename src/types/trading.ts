export type AppView = 'markets' | 'game' | 'legendary' | 'portfolio' | 'leaderboard' | 'alerts';

export type TimeframeKey = '1D' | '5D' | '1M' | '3M' | '6M' | '1Y' | '5Y';
export type ChartStyle = 'candlestick' | 'area';
export type DrawingTool = 'cursor' | 'trendline' | 'hline';

export interface MarketStatus {
  isOpen: boolean;
  session: 'OPEN' | 'PRE_OPEN' | 'CLOSED';
  istTime: string;
  exchange: string;
  regularHours: string;
}

export interface StockQuote {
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

export interface StockHistory {
  symbol: string;
  yahooSymbol: string;
  name: string;
  range: TimeframeKey;
  interval: string;
  currency: string;
  previousClose: number;
  candles: CandleBar[];
}

export interface SearchStockItem {
  symbol: string;
  yahooSymbol: string;
  name: string;
  sector: string;
  exchange: string;
}

export interface IndicatorConfig {
  sma20: boolean;
  sma50: boolean;
  sma200: boolean;
  ema12: boolean;
  ema26: boolean;
  volume: boolean;
  rsi: boolean;
  macd: boolean;
}

export interface DrawingPoint {
  time: number;
  price: number;
}

export interface ChartDrawing {
  id: string;
  symbol: string;
  kind: 'trendline' | 'hline';
  points: DrawingPoint[];
  color: string;
  createdAt?: unknown;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: 'above' | 'below';
  targetPrice: number;
  triggered: boolean;
  note?: string;
  createdAt?: unknown;
  triggeredAt?: unknown;
}

export interface Holding {
  symbol: string;
  companyName: string;
  sector: string;
  quantity: number;
  avgBuyPrice: number;
  updatedAt?: unknown;
}

export interface TradeOrder {
  id: string;
  symbol: string;
  companyName: string;
  side: 'BUY' | 'SELL';
  orderType: 'MARKET' | 'LIMIT';
  quantity: number;
  price: number;
  limitPrice: number;
  status: 'FILLED' | 'OPEN' | 'CANCELLED';
  realizedPnl: number;
  createdAt?: unknown;
  filledAt?: unknown;
}

export interface EquitySnapshot {
  dateKey: string;
  equity: number;
  cash: number;
  investedValue: number;
  updatedAt?: unknown;
}

export interface TraderProfile {
  ownerId: string;
  displayName: string;
  photoURL: string;
  cash: number;
  startingCash: number;
  realizedPnl: number;
  totalTrades: number;
  winningTrades: number;
  watchlist: string[];
  leagueCodes: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  photoURL: string;
  startingCash?: number;
  equity: number;
  returnPct: number;
  totalTrades: number;
  winRate: number;
  topSymbol: string;
  leagueCodes: string[];
  updatedAt?: unknown;
}

export interface FriendLeague {
  code: string;
  name: string;
  createdBy: string;
  memberCount: number;
  createdAt?: unknown;
}

export interface ToastNotice {
  id: string;
  kind: 'success' | 'error' | 'alert' | 'info';
  title: string;
  detail?: string;
}
