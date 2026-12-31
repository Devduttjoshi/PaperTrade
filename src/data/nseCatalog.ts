export interface NseStockMeta {
  symbol: string;
  name: string;
  sector: string;
  tier?: 'NIFTY 50' | 'NEXT 50' | 'MIDCAP' | 'INDEX';
  isIndex?: boolean;
}

/**
 * Updated Indian NSE Stock Universe (reflecting 2025–2026 index reviews,
 * including BSE, INDIGO, MAXHEALTH, ETERNAL, JIOFIN, TRENT, BEL, HAL, etc.).
 * Note: Wipro moved to Nifty Next 50 in Sept 2026 review.
 */
export const NSE_STOCKS: NseStockMeta[] = [
  // Energy & Utilities
  { symbol: 'RELIANCE', name: 'Reliance Industries Ltd', sector: 'Energy', tier: 'NIFTY 50' },
  { symbol: 'NTPC', name: 'NTPC Ltd', sector: 'Energy', tier: 'NIFTY 50' },
  { symbol: 'ONGC', name: 'Oil & Natural Gas Corp', sector: 'Energy', tier: 'NIFTY 50' },
  { symbol: 'POWERGRID', name: 'Power Grid Corp of India', sector: 'Energy', tier: 'NIFTY 50' },
  { symbol: 'COALINDIA', name: 'Coal India Ltd', sector: 'Energy', tier: 'NIFTY 50' },

  // Banking & Financial Services
  { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', sector: 'Banking', tier: 'NIFTY 50' },
  { symbol: 'ICICIBANK', name: 'ICICI Bank Ltd', sector: 'Banking', tier: 'NIFTY 50' },
  { symbol: 'SBIN', name: 'State Bank of India', sector: 'Banking', tier: 'NIFTY 50' },
  { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', sector: 'Banking', tier: 'NIFTY 50' },
  { symbol: 'AXISBANK', name: 'Axis Bank Ltd', sector: 'Banking', tier: 'NIFTY 50' },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance Ltd', sector: 'Finance', tier: 'NIFTY 50' },
  { symbol: 'BAJAJFINSV', name: 'Bajaj Finserv Ltd', sector: 'Finance', tier: 'NIFTY 50' },
  { symbol: 'SHRIRAMFIN', name: 'Shriram Finance Ltd', sector: 'Finance', tier: 'NIFTY 50' },
  { symbol: 'JIOFIN', name: 'Jio Financial Services Ltd', sector: 'Finance', tier: 'NIFTY 50' },
  { symbol: 'BSE', name: 'BSE Ltd (Added Sept 2026)', sector: 'Finance', tier: 'NIFTY 50' },
  { symbol: 'SBILIFE', name: 'SBI Life Insurance Co', sector: 'Finance', tier: 'NIFTY 50' },
  { symbol: 'HDFCLIFE', name: 'HDFC Life Insurance Co', sector: 'Finance', tier: 'NIFTY 50' },

  // Information Technology
  { symbol: 'TCS', name: 'Tata Consultancy Services', sector: 'IT', tier: 'NIFTY 50' },
  { symbol: 'INFY', name: 'Infosys Ltd', sector: 'IT', tier: 'NIFTY 50' },
  { symbol: 'HCLTECH', name: 'HCL Technologies Ltd', sector: 'IT', tier: 'NIFTY 50' },
  { symbol: 'TECHM', name: 'Tech Mahindra Ltd', sector: 'IT', tier: 'NIFTY 50' },
  { symbol: 'LTIM', name: 'LTIMindtree Ltd', sector: 'IT', tier: 'NEXT 50' },
  { symbol: 'WIPRO', name: 'Wipro Ltd (Next 50)', sector: 'IT', tier: 'NEXT 50' },

  // Healthcare & Pharma
  { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical Ind', sector: 'Pharma', tier: 'NIFTY 50' },
  { symbol: 'DRREDDY', name: "Dr. Reddy's Laboratories", sector: 'Pharma', tier: 'NIFTY 50' },
  { symbol: 'CIPLA', name: 'Cipla Ltd', sector: 'Pharma', tier: 'NIFTY 50' },
  { symbol: 'APOLLOHOSP', name: 'Apollo Hospitals Ent', sector: 'Healthcare', tier: 'NIFTY 50' },
  { symbol: 'MAXHEALTH', name: 'Max Healthcare Institute', sector: 'Healthcare', tier: 'NIFTY 50' },

  // Consumer, Retail & Digital
  { symbol: 'ITC', name: 'ITC Ltd', sector: 'FMCG', tier: 'NIFTY 50' },
  { symbol: 'HINDUNILVR', name: 'Hindustan Unilever Ltd', sector: 'FMCG', tier: 'NIFTY 50' },
  { symbol: 'NESTLEIND', name: 'Nestlé India Ltd', sector: 'FMCG', tier: 'NIFTY 50' },
  { symbol: 'TATACONSUM', name: 'Tata Consumer Products', sector: 'FMCG', tier: 'NIFTY 50' },
  { symbol: 'VBL', name: 'Varun Beverages Ltd', sector: 'FMCG', tier: 'NEXT 50' },
  { symbol: 'TITAN', name: 'Titan Company Ltd', sector: 'Consumer', tier: 'NIFTY 50' },
  { symbol: 'TRENT', name: 'Trent Ltd', sector: 'Consumer', tier: 'NIFTY 50' },
  { symbol: 'ASIANPAINT', name: 'Asian Paints Ltd', sector: 'Consumer', tier: 'NIFTY 50' },
  { symbol: 'ETERNAL', name: 'Eternal Ltd (formerly Zomato)', sector: 'Digital', tier: 'NIFTY 50' },
  { symbol: 'SWIGGY', name: 'Swiggy Ltd', sector: 'Digital', tier: 'NEXT 50' },
  { symbol: 'DMART', name: 'Avenue Supermarts (DMart)', sector: 'Consumer', tier: 'NEXT 50' },

  // Auto & Aviation
  { symbol: 'MARUTI', name: 'Maruti Suzuki India Ltd', sector: 'Auto', tier: 'NIFTY 50' },
  { symbol: 'M&M', name: 'Mahindra & Mahindra Ltd', sector: 'Auto', tier: 'NIFTY 50' },
  { symbol: 'BAJAJ-AUTO', name: 'Bajaj Auto Ltd', sector: 'Auto', tier: 'NIFTY 50' },
  { symbol: 'EICHERMOT', name: 'Eicher Motors Ltd', sector: 'Auto', tier: 'NIFTY 50' },
  { symbol: 'INDIGO', name: 'InterGlobe Aviation (IndiGo)', sector: 'Aviation', tier: 'NIFTY 50' },

  // Telecom, Infra, Defence & Materials
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel Ltd', sector: 'Telecom', tier: 'NIFTY 50' },
  { symbol: 'LT', name: 'Larsen & Toubro Ltd', sector: 'Infra', tier: 'NIFTY 50' },
  { symbol: 'ADANIENT', name: 'Adani Enterprises Ltd', sector: 'Infra', tier: 'NIFTY 50' },
  { symbol: 'ADANIPORTS', name: 'Adani Ports & SEZ Ltd', sector: 'Infra', tier: 'NIFTY 50' },
  { symbol: 'ULTRACEMCO', name: 'UltraTech Cement Ltd', sector: 'Cement', tier: 'NIFTY 50' },
  { symbol: 'GRASIM', name: 'Grasim Industries Ltd', sector: 'Cement', tier: 'NIFTY 50' },
  { symbol: 'BEL', name: 'Bharat Electronics Ltd', sector: 'Defence', tier: 'NIFTY 50' },
  { symbol: 'HAL', name: 'Hindustan Aeronautics Ltd', sector: 'Defence', tier: 'NEXT 50' },
  { symbol: 'DIXON', name: 'Dixon Technologies Ltd', sector: 'Electronics', tier: 'MIDCAP' },
  { symbol: 'TATASTEEL', name: 'Tata Steel Ltd', sector: 'Metals', tier: 'NIFTY 50' },
  { symbol: 'HINDALCO', name: 'Hindalco Industries Ltd', sector: 'Metals', tier: 'NIFTY 50' },
  { symbol: 'JSWSTEEL', name: 'JSW Steel Ltd', sector: 'Metals', tier: 'NIFTY 50' },

  // Indices
  { symbol: '^NSEI', name: 'NIFTY 50 Index', sector: 'Index', tier: 'INDEX', isIndex: true },
  { symbol: '^NSEBANK', name: 'NIFTY Bank Index', sector: 'Index', tier: 'INDEX', isIndex: true },
];

export const NSE_STOCK_MAP = new Map<string, NseStockMeta>(
  NSE_STOCKS.map((s) => [s.symbol, s])
);

export const DEFAULT_WATCHLIST: string[] = [
  'RELIANCE',
  'TCS',
  'HDFCBANK',
  'INFY',
  'ICICIBANK',
  'BSE',
  'ETERNAL',
  'TRENT',
  'INDIGO',
  'BEL',
  'SUNPHARMA',
  'MAXHEALTH',
];

export const INDEX_SYMBOLS: string[] = ['^NSEI', '^NSEBANK'];
