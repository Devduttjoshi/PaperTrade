import { useState, useEffect, useRef } from 'react';
import { Search, Star, X, RefreshCw } from 'lucide-react';
import { INDEX_SYMBOLS, NSE_STOCK_MAP } from '../data/nseCatalog';
import { MarketStatus, SearchStockItem, StockQuote } from '../types/trading';
import { searchSymbols } from '../services/marketApi';
import { directionArrow, formatINR, formatSignedPct } from '../utils/format';

interface WatchlistRailProps {
  watchlist: string[];
  activeSymbol: string;
  quotesMap: Record<string, StockQuote>;
  flashes: Record<string, 'up' | 'down' | undefined>;
  loadingQuotes: boolean;
  marketStatus: MarketStatus | null;
  onSelectSymbol: (symbol: string) => void;
  onToggleWatchlist: (symbol: string) => void;
  onRefreshQuotes: () => void;
}

export function WatchlistRail({
  watchlist,
  activeSymbol,
  quotesMap,
  flashes,
  loadingQuotes,
  marketStatus,
  onSelectSymbol,
  onToggleWatchlist,
  onRefreshQuotes,
}: WatchlistRailProps) {
  const [queryText, setQueryText] = useState('');
  const [searchResults, setSearchResults] = useState<SearchStockItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function closeOnOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', closeOnOutside);
    return () => document.removeEventListener('mousedown', closeOnOutside);
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchSymbols(queryText);
        setSearchResults(res);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [queryText, dropdownOpen]);

  return (
    <aside className="w-full lg:w-[252px] shrink-0 bg-[#131722] border-b lg:border-b-0 lg:border-r border-[#252C3D] flex flex-col min-h-0">
      {/* Live Market Indices Strip */}
      <div className="grid grid-cols-2 border-b border-[#252C3D] shrink-0">
        {INDEX_SYMBOLS.map((sym, idx) => {
          const q = quotesMap[sym];
          const label = sym === '^NSEI' ? 'NIFTY 50' : 'BANKNIFTY';
          const up = (q?.changePct ?? 0) >= 0;
          const isSelected = activeSymbol === sym;
          return (
            <button
              key={sym}
              type="button"
              onClick={() => onSelectSymbol(sym)}
              className={`px-3 py-2 text-left transition-colors cursor-pointer ${
                idx === 0 ? 'border-r border-[#252C3D]' : ''
              } ${isSelected ? 'bg-[#1E2433]' : 'hover:bg-[#171C28]'}`}
            >
              <div className="text-[11px] font-medium text-[#848E9F] tracking-wide truncate">
                {label}
              </div>
              <div className="font-mono text-xs font-semibold tabular-nums text-[#E5E9F0] mt-0.5">
                {q ? q.price.toLocaleString('en-IN', { maximumFractionDigits: 1 }) : '—'}
              </div>
              <div
                className={`font-mono text-[11px] tabular-nums ${
                  !q ? 'text-[#848E9F]' : up ? 'text-[#089981]' : 'text-[#F23645]'
                }`}
              >
                {q ? `${directionArrow(q.changePct)} ${formatSignedPct(q.changePct)}` : 'Loading'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Symbol Search Input */}
      <div className="p-2.5 border-b border-[#252C3D] relative shrink-0" ref={boxRef}>
        <div className="flex items-center gap-2 bg-[#0E1116] border border-[#252C3D] focus-within:border-[#2962FF] rounded px-2.5 py-1.5">
          <Search className="w-3.5 h-3.5 text-[#848E9F] shrink-0" />
          <input
            type="text"
            value={queryText}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              setQueryText(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder="Search NSE symbol..."
            className="w-full min-w-0 bg-transparent text-xs text-[#E5E9F0] placeholder:text-[#848E9F] focus:outline-none"
          />
          {queryText && (
            <button
              type="button"
              onClick={() => setQueryText('')}
              className="text-[#848E9F] hover:text-[#E5E9F0] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {dropdownOpen && (
          <div className="absolute left-2.5 right-2.5 top-[46px] max-h-72 overflow-y-auto bg-[#171C28] border border-[#252C3D] rounded-md shadow-xl shadow-black/50 z-40">
            {searching ? (
              <div className="p-3 text-xs text-[#848E9F]">Searching NSE stocks…</div>
            ) : searchResults.length === 0 ? (
              <div className="p-3 text-xs text-[#848E9F]">No matching NSE tickers found.</div>
            ) : (
              searchResults.map((item) => {
                const inList = watchlist.includes(item.symbol);
                return (
                  <div
                    key={item.symbol}
                    className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#252C3D]/50 last:border-b-0 hover:bg-[#1E2433] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSymbol(item.symbol);
                        setDropdownOpen(false);
                        setQueryText('');
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-[#E5E9F0] font-mono">
                        {item.symbol}
                      </div>
                      <div className="text-[11px] text-[#848E9F] truncate">
                        {item.name} · {item.sector}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleWatchlist(item.symbol)}
                      className={`p-1 rounded transition-colors cursor-pointer ${
                        inList ? 'text-[#F59E0B]' : 'text-[#848E9F] hover:text-[#E5E9F0]'
                      }`}
                      title={inList ? 'Remove from watchlist' : 'Add to watchlist'}
                    >
                      <Star className={`w-3.5 h-3.5 ${inList ? 'fill-[#F59E0B]' : ''}`} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Watchlist Header */}
      <div className="px-3 py-2 flex items-center justify-between border-b border-[#252C3D]/70 shrink-0">
        <div className="text-[11px] font-medium text-[#848E9F] flex items-center gap-1.5">
          <span>Watchlist</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{watchlist.length}</span>
          {marketStatus && (
            <>
              <span aria-hidden="true">·</span>
              <span className={marketStatus.isOpen ? 'text-[#089981]' : 'text-[#848E9F]'}>
                {marketStatus.isOpen ? 'Open' : 'Closed'}
              </span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onRefreshQuotes}
          disabled={loadingQuotes}
          className="text-[#848E9F] hover:text-[#E5E9F0] transition-colors cursor-pointer disabled:opacity-50"
          title="Refresh live quotes"
          aria-label="Refresh live quotes"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingQuotes ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Watchlist Rows */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#252C3D]/50 max-h-[260px] lg:max-h-none">
        {watchlist.map((sym) => {
          const q = quotesMap[sym];
          const meta = NSE_STOCK_MAP.get(sym);
          const isSelected = activeSymbol === sym;
          const up = (q?.changePct ?? 0) >= 0;
          const flashClass =
            flashes[sym] === 'up'
              ? 'animate-flash-up'
              : flashes[sym] === 'down'
              ? 'animate-flash-down'
              : '';

          return (
            <div
              key={sym}
              className={`group flex items-center justify-between gap-2 px-3 py-2 transition-colors ${flashClass} ${
                isSelected ? 'bg-[#1E2433]' : 'hover:bg-[#171C28]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectSymbol(sym)}
                className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold font-mono text-[#E5E9F0] truncate">
                    {sym}
                  </div>
                  <div className="text-[11px] text-[#848E9F] truncate">
                    {q?.sector || meta?.sector || 'NSE'}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono font-semibold tabular-nums text-[#E5E9F0]">
                    {q ? formatINR(q.price, { decimals: 2 }) : '—'}
                  </div>
                  <div
                    className={`text-[11px] font-mono tabular-nums ${
                      !q ? 'text-[#848E9F]' : up ? 'text-[#089981]' : 'text-[#F23645]'
                    }`}
                  >
                    {q ? `${directionArrow(q.changePct)} ${formatSignedPct(q.changePct)}` : '…'}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onToggleWatchlist(sym)}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 text-[#848E9F] hover:text-[#F23645] transition-opacity cursor-pointer"
                title="Remove from watchlist"
                aria-label={`Remove ${sym}`}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
