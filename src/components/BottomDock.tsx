import { useState } from 'react';
import { ChevronDown, ChevronUp, Trash2, X } from 'lucide-react';
import { Holding, PriceAlert, StockQuote, TradeOrder } from '../types/trading';
import { formatDateTimeIST, formatINR, formatSignedINR, formatSignedPct } from '../utils/format';

type DockTab = 'positions' | 'open_orders' | 'history' | 'alerts';

interface BottomDockProps {
  holdings: Holding[];
  orders: TradeOrder[];
  alerts: PriceAlert[];
  quotesMap: Record<string, StockQuote>;
  signedIn: boolean;
  onSelectSymbol: (symbol: string) => void;
  onCancelOrder: (orderId: string) => void;
  onDeleteAlert: (alertId: string) => void;
}

export function BottomDock({
  holdings,
  orders,
  alerts,
  quotesMap,
  signedIn,
  onSelectSymbol,
  onCancelOrder,
  onDeleteAlert,
}: BottomDockProps) {
  const [activeTab, setActiveTab] = useState<DockTab>('positions');
  const [collapsed, setCollapsed] = useState(false);

  const openOrders = orders.filter((o) => o.status === 'OPEN');
  const recentOrders = orders.slice(0, 30);

  return (
    <div className="border-t border-[#252C3D] bg-[#0E1116] shrink-0">
      {/* Tab Bar */}
      <div className="px-4 h-9 bg-[#131722] border-b border-[#252C3D] flex items-center justify-between gap-4">
        <div className="flex items-center gap-5 overflow-x-auto">
          {(
            [
              ['positions', `Positions (${holdings.length})`],
              ['open_orders', `Open Orders (${openOrders.length})`],
              ['history', `Trade History (${orders.length})`],
              ['alerts', `Alerts (${alerts.length})`],
            ] as Array<[DockTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setCollapsed(false);
              }}
              className={`h-9 relative flex items-center text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === id && !collapsed
                  ? 'text-[#E5E9F0]'
                  : 'text-[#848E9F] hover:text-[#E5E9F0]'
              }`}
            >
              {label}
              {activeTab === id && !collapsed && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2962FF]" />
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="text-[#848E9F] hover:text-[#E5E9F0] p-1 cursor-pointer"
          aria-label={collapsed ? 'Expand bottom dock' : 'Collapse bottom dock'}
        >
          {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Tab Body */}
      {!collapsed && (
        <div className="h-[190px] overflow-auto">
          {!signedIn ? (
            <div className="h-full flex items-center justify-center text-xs text-[#848E9F] px-4">
              Sign in with Google to track live positions, limit orders, executions, and alerts.
            </div>
          ) : activeTab === 'positions' ? (
            holdings.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#848E9F] px-4">
                No open positions yet. Place a buy order from the ticket to build your portfolio.
              </div>
            ) : (
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-[#131722] text-[#848E9F] border-b border-[#252C3D]">
                  <tr>
                    <th className="text-left font-medium px-4 py-2">Symbol</th>
                    <th className="text-right font-medium px-3 py-2">Qty</th>
                    <th className="text-right font-medium px-3 py-2">Avg Price</th>
                    <th className="text-right font-medium px-3 py-2">LTP</th>
                    <th className="text-right font-medium px-3 py-2">Current Value</th>
                    <th className="text-right font-medium px-4 py-2">Unrealized P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252C3D]/50 font-mono tabular-nums">
                  {holdings.map((h) => {
                    const ltp = quotesMap[h.symbol]?.price ?? h.avgBuyPrice;
                    const value = ltp * h.quantity;
                    const pnl = (ltp - h.avgBuyPrice) * h.quantity;
                    const pnlPct = h.avgBuyPrice > 0 ? ((ltp - h.avgBuyPrice) / h.avgBuyPrice) * 100 : 0;
                    return (
                      <tr
                        key={h.symbol}
                        onClick={() => onSelectSymbol(h.symbol)}
                        className="hover:bg-[#171C28] transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-2 text-left">
                          <span className="font-semibold text-[#E5E9F0]">{h.symbol}</span>
                          <span className="ml-2 text-[11px] font-sans text-[#848E9F]">
                            {h.sector}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right text-[#E5E9F0]">{h.quantity}</td>
                        <td className="px-3 py-2 text-right text-[#848E9F]">{formatINR(h.avgBuyPrice)}</td>
                        <td className="px-3 py-2 text-right text-[#E5E9F0]">{formatINR(ltp)}</td>
                        <td className="px-3 py-2 text-right text-[#E5E9F0]">{formatINR(value)}</td>
                        <td
                          className={`px-4 py-2 text-right font-medium ${
                            pnl >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
                          }`}
                        >
                          {formatSignedINR(pnl)} ({formatSignedPct(pnlPct)})
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )
          ) : activeTab === 'open_orders' ? (
            openOrders.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#848E9F] px-4">
                No pending limit orders. Switch the Order Ticket to Limit to queue target entries or exits.
              </div>
            ) : (
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-[#131722] text-[#848E9F] border-b border-[#252C3D]">
                  <tr>
                    <th className="text-left font-medium px-4 py-2">Symbol</th>
                    <th className="text-left font-medium px-3 py-2">Side</th>
                    <th className="text-right font-medium px-3 py-2">Qty</th>
                    <th className="text-right font-medium px-3 py-2">Limit Price</th>
                    <th className="text-right font-medium px-3 py-2">Current LTP</th>
                    <th className="text-right font-medium px-4 py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252C3D]/50 font-mono tabular-nums">
                  {openOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#171C28] transition-colors">
                      <td className="px-4 py-2">
                        <button
                          type="button"
                          onClick={() => onSelectSymbol(o.symbol)}
                          className="font-semibold text-[#E5E9F0] hover:text-[#60A5FA] cursor-pointer"
                        >
                          {o.symbol}
                        </button>
                      </td>
                      <td
                        className={`px-3 py-2 font-sans font-semibold ${
                          o.side === 'BUY' ? 'text-[#089981]' : 'text-[#F23645]'
                        }`}
                      >
                        {o.side}
                      </td>
                      <td className="px-3 py-2 text-right text-[#E5E9F0]">{o.quantity}</td>
                      <td className="px-3 py-2 text-right text-[#F59E0B]">{formatINR(o.limitPrice)}</td>
                      <td className="px-3 py-2 text-right text-[#848E9F]">
                        {quotesMap[o.symbol] ? formatINR(quotesMap[o.symbol].price) : '—'}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => onCancelOrder(o.id)}
                          className="inline-flex items-center gap-1 text-xs font-sans text-[#F23645] hover:underline cursor-pointer"
                        >
                          <X className="w-3 h-3" /> Cancel
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : activeTab === 'history' ? (
            recentOrders.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#848E9F] px-4">
                No executions recorded yet.
              </div>
            ) : (
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-[#131722] text-[#848E9F] border-b border-[#252C3D]">
                  <tr>
                    <th className="text-left font-medium px-4 py-2">Time</th>
                    <th className="text-left font-medium px-3 py-2">Symbol</th>
                    <th className="text-left font-medium px-3 py-2">Side / Type</th>
                    <th className="text-right font-medium px-3 py-2">Qty</th>
                    <th className="text-right font-medium px-3 py-2">Price</th>
                    <th className="text-right font-medium px-3 py-2">Status</th>
                    <th className="text-right font-medium px-4 py-2">Realized P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252C3D]/50 font-mono tabular-nums">
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#171C28] transition-colors">
                      <td className="px-4 py-2 text-[#848E9F] whitespace-nowrap">
                        {formatDateTimeIST(o.filledAt || o.createdAt)}
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => onSelectSymbol(o.symbol)}
                          className="font-semibold text-[#E5E9F0] hover:text-[#60A5FA] cursor-pointer"
                        >
                          {o.symbol}
                        </button>
                      </td>
                      <td className="px-3 py-2 font-sans">
                        <span className={o.side === 'BUY' ? 'text-[#089981]' : 'text-[#F23645]'}>
                          {o.side}
                        </span>
                        <span className="text-[#848E9F]"> · {o.orderType}</span>
                      </td>
                      <td className="px-3 py-2 text-right text-[#E5E9F0]">{o.quantity}</td>
                      <td className="px-3 py-2 text-right text-[#E5E9F0]">
                        {formatINR(o.status === 'FILLED' ? o.price : o.limitPrice)}
                      </td>
                      <td className="px-3 py-2 text-right font-sans text-[#848E9F]">
                        {o.status === 'FILLED'
                          ? 'Filled'
                          : o.status === 'OPEN'
                          ? 'Open'
                          : 'Cancelled'}
                      </td>
                      <td
                        className={`px-4 py-2 text-right ${
                          o.realizedPnl === 0
                            ? 'text-[#848E9F]'
                            : o.realizedPnl > 0
                            ? 'text-[#089981]'
                            : 'text-[#F23645]'
                        }`}
                      >
                        {o.side === 'SELL' && o.status === 'FILLED'
                          ? formatSignedINR(o.realizedPnl)
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : alerts.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#848E9F] px-4">
              No price alerts set. Click Alert in the chart toolbar to add a target level.
            </div>
          ) : (
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 bg-[#131722] text-[#848E9F] border-b border-[#252C3D]">
                <tr>
                  <th className="text-left font-medium px-4 py-2">Symbol</th>
                  <th className="text-left font-medium px-3 py-2">Condition</th>
                  <th className="text-right font-medium px-3 py-2">Target</th>
                  <th className="text-left font-medium px-3 py-2">Status</th>
                  <th className="text-right font-medium px-4 py-2">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252C3D]/50 font-mono tabular-nums">
                {alerts.map((a) => (
                  <tr key={a.id} className="hover:bg-[#171C28]">
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => onSelectSymbol(a.symbol)}
                        className="font-semibold text-[#E5E9F0] hover:text-[#60A5FA] cursor-pointer"
                      >
                        {a.symbol}
                      </button>
                    </td>
                    <td className="px-3 py-2 font-sans text-[#848E9F]">
                      {a.condition === 'above' ? 'Crosses above' : 'Drops below'}
                    </td>
                    <td className="px-3 py-2 text-right text-[#F59E0B]">{formatINR(a.targetPrice)}</td>
                    <td
                      className={`px-3 py-2 font-sans ${
                        a.triggered ? 'text-[#089981]' : 'text-[#848E9F]'
                      }`}
                    >
                      {a.triggered ? 'Triggered' : 'Watching'}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteAlert(a.id)}
                        className="text-[#848E9F] hover:text-[#F23645] p-1 cursor-pointer"
                        aria-label="Delete alert"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
