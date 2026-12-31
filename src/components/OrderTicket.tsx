import { useState, useEffect, useMemo } from 'react';
import { User } from 'firebase/auth';
import { ChevronDown, ChevronUp, Minus, Plus, Lock } from 'lucide-react';
import { Holding, StockQuote } from '../types/trading';
import { formatINR, formatSignedINR, formatSignedPct } from '../utils/format';
import { calculateOrderCharges, TradeSegment } from '../utils/taxCalculator';

interface OrderTicketProps {
  symbol: string;
  quote: StockQuote | undefined;
  user: User | null;
  cash: number;
  holding: Holding | undefined;
  submitting: boolean;
  onSignIn: () => void;
  onSubmitOrder: (payload: {
    side: 'BUY' | 'SELL';
    orderType: 'MARKET' | 'LIMIT';
    quantity: number;
    limitPrice: number;
  }) => Promise<void>;
}

export function OrderTicket({
  symbol,
  quote,
  user,
  cash,
  holding,
  submitting,
  onSignIn,
  onSubmitOrder,
}: OrderTicketProps) {
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [segment, setSegment] = useState<TradeSegment>('DELIVERY');
  const [showTaxes, setShowTaxes] = useState(false);
  const [qtyInput, setQtyInput] = useState('1');
  const [limitPriceInput, setLimitPriceInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setErrorMsg(null);
    if (quote?.price) {
      setLimitPriceInput(quote.price.toFixed(2));
    }
  }, [symbol]);

  const ltp = quote?.price ?? 0;
  const qty = Math.max(0, Math.floor(Number(qtyInput) || 0));
  const limitPrice = Number(limitPriceInput) || 0;
  const effectivePrice = orderType === 'LIMIT' ? limitPrice : ltp;
  const orderValue = qty * effectivePrice;

  const charges = useMemo(
    () => calculateOrderCharges({ side, price: effectivePrice, quantity: qty, segment }),
    [side, effectivePrice, qty, segment]
  );

  const ownedQty = holding?.quantity ?? 0;
  const maxBuyQty = effectivePrice > 0 ? Math.floor(cash / (effectivePrice * 1.0014)) : 0;

  const isIndex = symbol.startsWith('^');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isIndex) {
      setErrorMsg('Indices are for analysis only. Pick an NSE stock to trade.');
      return;
    }
    if (qty <= 0) {
      setErrorMsg('Enter a quantity of at least 1 share.');
      return;
    }
    if (effectivePrice <= 0) {
      setErrorMsg('Waiting for valid market price.');
      return;
    }
    if (side === 'BUY' && charges.netCashImpact > cash) {
      setErrorMsg(`Insufficient cash incl. taxes (${formatINR(charges.netCashImpact)}). Max: ${maxBuyQty}.`);
      return;
    }
    if (side === 'SELL' && qty > ownedQty) {
      setErrorMsg(`You only own ${ownedQty} share${ownedQty === 1 ? '' : 's'} of ${symbol}.`);
      return;
    }

    try {
      await onSubmitOrder({ side, orderType, quantity: qty, limitPrice: effectivePrice });
      setQtyInput('1');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Order failed.');
    }
  };

  const unrealizedPnl = holding && ltp > 0 ? (ltp - holding.avgBuyPrice) * holding.quantity : 0;
  const unrealizedPct =
    holding && holding.avgBuyPrice > 0 && ltp > 0
      ? ((ltp - holding.avgBuyPrice) / holding.avgBuyPrice) * 100
      : 0;

  return (
    <aside className="w-full lg:w-[296px] shrink-0 bg-[#131722] border-t lg:border-t-0 lg:border-l border-[#252C3D] flex flex-col overflow-y-auto">
      <div className="px-4 py-3 border-b border-[#252C3D] flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold text-[#E5E9F0]">Order Ticket</span>
        <span className="text-[11px] font-mono text-[#848E9F]">{symbol}</span>
      </div>

      <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-3.5 flex-1">
        {/* Buy / Sell Segmented Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#0E1116] border border-[#252C3D] rounded-md">
          <button
            type="button"
            onClick={() => {
              setSide('BUY');
              setErrorMsg(null);
            }}
            className={`py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
              side === 'BUY'
                ? 'bg-[#089981] text-white'
                : 'text-[#848E9F] hover:text-[#E5E9F0]'
            }`}
          >
            Buy
          </button>
          <button
            type="button"
            onClick={() => {
              setSide('SELL');
              setErrorMsg(null);
            }}
            className={`py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
              side === 'SELL'
                ? 'bg-[#F23645] text-white'
                : 'text-[#848E9F] hover:text-[#E5E9F0]'
            }`}
          >
            Sell
          </button>
        </div>

        {/* Product Segment (CNC Delivery vs Intraday preview) */}
        <div className="grid grid-cols-2 gap-1 text-[11px]">
          <button
            type="button"
            onClick={() => setSegment('DELIVERY')}
            className={`py-1.5 rounded border transition-colors cursor-pointer ${
              segment === 'DELIVERY'
                ? 'border-[#2962FF] bg-[#2962FF]/15 text-[#E5E9F0]'
                : 'border-[#252C3D] bg-[#0E1116] text-[#848E9F]'
            }`}
          >
            Delivery (CNC)
          </button>
          <button
            type="button"
            onClick={() => setSegment('INTRADAY')}
            className={`py-1.5 rounded border transition-colors cursor-pointer ${
              segment === 'INTRADAY'
                ? 'border-[#2962FF] bg-[#2962FF]/15 text-[#E5E9F0]'
                : 'border-[#252C3D] bg-[#0E1116] text-[#848E9F]'
            }`}
          >
            Intraday (Tax View)
          </button>
        </div>

        {/* Market / Limit Order Type */}
        <div className="flex items-center gap-4 border-b border-[#252C3D] text-xs font-medium">
          <button
            type="button"
            onClick={() => setOrderType('MARKET')}
            className={`pb-2 relative cursor-pointer transition-colors ${
              orderType === 'MARKET' ? 'text-[#E5E9F0]' : 'text-[#848E9F] hover:text-[#E5E9F0]'
            }`}
          >
            Market
            {orderType === 'MARKET' && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2962FF]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setOrderType('LIMIT');
              if (!limitPriceInput && ltp > 0) setLimitPriceInput(ltp.toFixed(2));
            }}
            className={`pb-2 relative cursor-pointer transition-colors ${
              orderType === 'LIMIT' ? 'text-[#E5E9F0]' : 'text-[#848E9F] hover:text-[#E5E9F0]'
            }`}
          >
            Limit
            {orderType === 'LIMIT' && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2962FF]" />
            )}
          </button>
        </div>

        {/* Quantity Input */}
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <label htmlFor="order-qty" className="text-[#848E9F]">
              Quantity (shares)
            </label>
            <span className="font-mono tabular-nums text-[#848E9F]">
              {side === 'BUY' ? `Max ${maxBuyQty}` : `Owned ${ownedQty}`}
            </span>
          </div>
          <div className="flex items-center bg-[#0E1116] border border-[#252C3D] focus-within:border-[#2962FF] rounded-md">
            <button
              type="button"
              onClick={() => setQtyInput(String(Math.max(1, qty - 1)))}
              className="px-2.5 py-2 text-[#848E9F] hover:text-[#E5E9F0] cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <input
              id="order-qty"
              type="number"
              min="1"
              step="1"
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value)}
              className="w-full min-w-0 bg-transparent text-center font-mono text-sm font-semibold tabular-nums text-[#E5E9F0] focus:outline-none py-1.5"
            />
            <button
              type="button"
              onClick={() => setQtyInput(String(qty + 1))}
              className="px-2.5 py-2 text-[#848E9F] hover:text-[#E5E9F0] cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5 mt-2">
            {side === 'BUY'
              ? [1, 5, 10].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQtyInput(String(preset))}
                    className="py-1 text-[11px] font-mono bg-[#171C28] hover:bg-[#1E2433] border border-[#252C3D] text-[#E5E9F0] rounded cursor-pointer"
                  >
                    {preset}
                  </button>
                ))
              : [25, 50, 75].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setQtyInput(String(Math.max(1, Math.floor((ownedQty * pct) / 100))))}
                    className="py-1 text-[11px] font-mono bg-[#171C28] hover:bg-[#1E2433] border border-[#252C3D] text-[#E5E9F0] rounded cursor-pointer"
                  >
                    {pct}%
                  </button>
                ))}
            <button
              type="button"
              onClick={() =>
                setQtyInput(String(Math.max(1, side === 'BUY' ? maxBuyQty : ownedQty)))
              }
              className="py-1 text-[11px] font-mono bg-[#171C28] hover:bg-[#1E2433] border border-[#252C3D] text-[#E5E9F0] rounded cursor-pointer"
            >
              Max
            </button>
          </div>
        </div>

        {/* Limit Price Input */}
        {orderType === 'LIMIT' && (
          <div>
            <label htmlFor="limit-price" className="block text-[11px] text-[#848E9F] mb-1.5">
              Limit Price (₹)
            </label>
            <input
              id="limit-price"
              type="number"
              step="0.05"
              min="0.05"
              value={limitPriceInput}
              onChange={(e) => setLimitPriceInput(e.target.value)}
              className="w-full bg-[#0E1116] border border-[#252C3D] focus:border-[#2962FF] rounded-md px-3 py-2 font-mono text-sm tabular-nums text-[#E5E9F0] focus:outline-none"
            />
          </div>
        )}

        {/* Order Summary & Expandable Statutory Tax Breakdown */}
        <div className="border-t border-[#252C3D] pt-3 flex flex-col gap-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#848E9F]">Order Value</span>
            <span className="font-mono tabular-nums text-[#E5E9F0]">
              {formatINR(orderValue)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowTaxes((v) => !v)}
            className="flex items-center justify-between text-left cursor-pointer group"
          >
            <span className="text-[#848E9F] group-hover:text-[#E5E9F0] inline-flex items-center gap-1">
              STT + Taxes &amp; Fees
              {showTaxes ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </span>
            <span className="font-mono tabular-nums text-[#F59E0B]">
              {formatINR(charges.totalCharges)}
            </span>
          </button>

          {showTaxes && (
            <div className="bg-[#0E1116] border border-[#252C3D] rounded p-2 text-[11px] font-mono tabular-nums flex flex-col gap-1 mt-0.5">
              <div className="flex justify-between">
                <span className="font-sans text-[#848E9F]">
                  Brokerage {segment === 'DELIVERY' ? '(Zero)' : '(0.03% cap ₹20)'}
                </span>
                <span>{formatINR(charges.brokerage)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans text-[#848E9F]">
                  STT ({segment === 'DELIVERY' ? '0.1%' : side === 'SELL' ? '0.025%' : '0%'})
                </span>
                <span>{formatINR(charges.stt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans text-[#848E9F]">Stamp Duty</span>
                <span>{formatINR(charges.stampDuty)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans text-[#848E9F]">NSE + SEBI Fee</span>
                <span>{formatINR(charges.exchangeCharges + charges.sebiCharges)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans text-[#848E9F]">GST (18%)</span>
                <span>{formatINR(charges.gst)}</span>
              </div>
              {charges.dpCharge > 0 && (
                <div className="flex justify-between">
                  <span className="font-sans text-[#848E9F]">DP Charge (Sell)</span>
                  <span>{formatINR(charges.dpCharge)}</span>
                </div>
              )}
              <div className="pt-1 border-t border-[#252C3D] text-[10px] font-sans text-[#848E9F]">
                {segment === 'DELIVERY'
                  ? 'STCG 20% (≤12m) · LTCG 12.5% (>₹1.25L/FY)'
                  : 'Intraday taxed as business income at slab rate'}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-[#252C3D]/70">
            <span className="text-[#848E9F]">
              {side === 'BUY' ? 'Total Debit' : 'Net Proceeds'}
            </span>
            <span className="font-mono font-semibold tabular-nums text-[#E5E9F0]">
              {formatINR(charges.netCashImpact)}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#848E9F]">Available Cash</span>
            <span className="font-mono tabular-nums text-[#E5E9F0]">
              {user ? formatINR(cash) : '₹1,00,000.00'}
            </span>
          </div>
        </div>

        {errorMsg && (
          <div className="text-xs text-[#F23645] bg-[#F23645]/10 border border-[#F23645]/40 rounded px-2.5 py-2">
            {errorMsg}
          </div>
        )}

        {/* Primary Action */}
        {!user ? (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded-md transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            Sign In to Trade ₹1,00,000
          </button>
        ) : (
          <button
            type="submit"
            disabled={submitting || isIndex || ltp <= 0}
            className={`w-full py-2.5 px-4 text-sm font-semibold text-white rounded-md transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              side === 'BUY'
                ? 'bg-[#089981] hover:bg-[#07826E]'
                : 'bg-[#F23645] hover:bg-[#DC2626]'
            }`}
          >
            {submitting
              ? 'Executing…'
              : `${orderType === 'LIMIT' ? 'Place Limit ' : ''}${side === 'BUY' ? 'Buy' : 'Sell'} ${symbol}`}
          </button>
        )}

        {/* Owned Position Mini-Readout */}
        {user && holding && (
          <div className="mt-auto pt-3 border-t border-[#252C3D] text-xs">
            <div className="text-[11px] font-medium text-[#848E9F] mb-2">
              Your {symbol} Position
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
              <div>
                <div className="text-[10px] font-sans text-[#848E9F]">Qty / Avg</div>
                <div className="text-[#E5E9F0]">
                  {holding.quantity} @ ₹{holding.avgBuyPrice.toFixed(1)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-sans text-[#848E9F]">Unrealized P&amp;L</div>
                <div className={unrealizedPnl >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                  {formatSignedINR(unrealizedPnl)} ({formatSignedPct(unrealizedPct)})
                </div>
              </div>
            </div>
          </div>
        )}
      </form>
    </aside>
  );
}
