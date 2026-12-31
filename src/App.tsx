import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testFirestoreConnection } from './lib/firebase';
import { DEFAULT_WATCHLIST, INDEX_SYMBOLS, NSE_STOCK_MAP } from './data/nseCatalog';
import {
  AppView,
  ChartDrawing,
  ChartStyle,
  DrawingPoint,
  EquitySnapshot,
  FriendLeague,
  Holding,
  IndicatorConfig,
  LeaderboardEntry,
  MarketStatus,
  PriceAlert,
  StockHistory,
  StockQuote,
  TimeframeKey,
  ToastNotice,
  TradeOrder,
  TraderProfile,
} from './types/trading';
import { fetchHistory, fetchQuotes } from './services/marketApi';
import {
  STARTING_CASH,
  cancelLimitOrder,
  clearSymbolDrawings,
  createFriendLeague,
  createPriceAlert,
  deleteChartDrawing,
  ensureTraderAccount,
  executeMarketOrder,
  fetchMyLeagues,
  joinFriendLeague,
  normalizeStartingTier,
  placeLimitOrder,
  rearmPriceAlert,
  removePriceAlert,
  resetPortfolioAccount,
  saveChartDrawing,
  syncLeaderboardEquity,
  triggerPriceAlert,
  updateTraderDisplayName,
  updateWatchlist,
} from './services/tradingService';
import { TopBar } from './components/TopBar';
import { WatchlistRail } from './components/WatchlistRail';
import { ChartWorkspace } from './components/ChartWorkspace';
import { OrderTicket } from './components/OrderTicket';
import { BottomDock } from './components/BottomDock';
import { PortfolioView } from './components/PortfolioView';
import { LeaderboardView } from './components/LeaderboardView';
import { AlertsView } from './components/AlertsView';
import { GameModeView } from './components/GameModeView';
import { LegendaryModeView } from './components/LegendaryModeView';
import { IntroScreen } from './components/IntroScreen';
import { ToastStack } from './components/ToastStack';
import { ErrorBoundary } from './components/ErrorBoundary';
import { formatINR, formatSignedINR } from './utils/format';

const INTRO_STORAGE_KEY = 'dalaldesk_intro_seen_v1';
const STARTING_CASH_STORAGE_KEY = 'dalaldesk_starting_cash_v1';

function TerminalApp() {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return localStorage.getItem(INTRO_STORAGE_KEY) !== 'true';
    } catch {
      return true;
    }
  });
  const [selectedStartingCash, setSelectedStartingCash] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STARTING_CASH_STORAGE_KEY));
      return normalizeStartingTier(saved);
    } catch {
      return STARTING_CASH;
    }
  });
  const selectedStartingCashRef = useRef(selectedStartingCash);
  selectedStartingCashRef.current = selectedStartingCash;

  const handleChangeStartingCash = useCallback((amount: number) => {
    const tier = normalizeStartingTier(amount);
    setSelectedStartingCash(tier);
    try {
      localStorage.setItem(STARTING_CASH_STORAGE_KEY, String(tier));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const [activeView, setActiveView] = useState<AppView>('markets');
  const [activeSymbol, setActiveSymbol] = useState<string>('RELIANCE');
  const [timeframe, setTimeframe] = useState<TimeframeKey>('3M');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('candlestick');
  const [compareSymbol, setCompareSymbol] = useState<string | null>(null);
  const [indicators, setIndicators] = useState<IndicatorConfig>({
    sma20: true,
    sma50: false,
    sma200: false,
    ema12: false,
    ema26: false,
    volume: true,
    rsi: false,
    macd: false,
  });

  // Auth & Firebase State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [orders, setOrders] = useState<TradeOrder[]>([]);
  const [drawings, setDrawings] = useState<ChartDrawing[]>([]);
  const [guestDrawings, setGuestDrawings] = useState<ChartDrawing[]>([]);
  const [guestWatchlist, setGuestWatchlist] = useState<string[]>(DEFAULT_WATCHLIST);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [equityHistory, setEquityHistory] = useState<EquitySnapshot[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leagues, setLeagues] = useState<FriendLeague[]>([]);

  // Market Data State
  const [quotesMap, setQuotesMap] = useState<Record<string, StockQuote>>({});
  const [flashes, setFlashes] = useState<Record<string, 'up' | 'down' | undefined>>({});
  const [marketStatus, setMarketStatus] = useState<MarketStatus | null>(null);
  const [loadingQuotes, setLoadingQuotes] = useState(false);

  const [history, setHistory] = useState<StockHistory | null>(null);
  const [compareHistory, setCompareHistory] = useState<StockHistory | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [syncingRank, setSyncingRank] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const prevQuotesRef = useRef<Record<string, number>>({});
  const triggeredAlertsRef = useRef<Set<string>>(new Set());
  const fillingOrdersRef = useRef<Set<string>>(new Set());

  const pushToast = useCallback((kind: ToastNotice['kind'], title: string, detail?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-4), { id, kind, title, detail }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Boot connection check
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureTraderAccount(nextUser, selectedStartingCashRef.current);
        } catch (err) {
          pushToast('error', 'Account setup issue', err instanceof Error ? err.message : undefined);
        }
      } else {
        setProfile(null);
        setHoldings([]);
        setOrders([]);
        setDrawings([]);
        setAlerts([]);
        setEquityHistory([]);
        setLeaderboard([]);
        setLeagues([]);
      }
    });
    return unsub;
  }, [pushToast]);

  // Firestore real-time subscriptions gated on auth
  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) setProfile(snap.data() as TraderProfile);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const unsubHoldings = onSnapshot(
      query(collection(db, 'users', uid, 'holdings'), limit(100)),
      (snap) => {
        setHoldings(snap.docs.map((d) => d.data() as Holding));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/holdings`)
    );

    const unsubOrders = onSnapshot(
      query(collection(db, 'users', uid, 'orders'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setOrders(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<TradeOrder, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/orders`)
    );

    const unsubDrawings = onSnapshot(
      query(collection(db, 'users', uid, 'drawings'), limit(100)),
      (snap) => {
        setDrawings(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChartDrawing, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/drawings`)
    );

    const unsubAlerts = onSnapshot(
      query(collection(db, 'users', uid, 'alerts'), limit(100)),
      (snap) => {
        setAlerts(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PriceAlert, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/alerts`)
    );

    const unsubEquity = onSnapshot(
      query(collection(db, 'users', uid, 'equityHistory'), limit(120)),
      (snap) => {
        setEquityHistory(snap.docs.map((d) => d.data() as EquitySnapshot));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/equityHistory`)
    );

    setLeaderboardLoading(true);
    const unsubLeaderboard = onSnapshot(
      query(collection(db, 'leaderboard'), orderBy('equity', 'desc'), limit(50)),
      (snap) => {
        setLeaderboard(snap.docs.map((d) => d.data() as LeaderboardEntry));
        setLeaderboardLoading(false);
      },
      (err) => {
        setLeaderboardLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'leaderboard');
      }
    );

    return () => {
      unsubProfile();
      unsubHoldings();
      unsubOrders();
      unsubDrawings();
      unsubAlerts();
      unsubEquity();
      unsubLeaderboard();
    };
  }, [authReady, uid]);

  // Fetch user's friend leagues whenever leagueCodes changes
  const leagueCodesKey = (profile?.leagueCodes ?? []).join(',');
  useEffect(() => {
    if (!uid || !leagueCodesKey) {
      setLeagues([]);
      return;
    }
    let cancelled = false;
    fetchMyLeagues(leagueCodesKey.split(',')).then((res) => {
      if (!cancelled) setLeagues(res);
    });
    return () => {
      cancelled = true;
    };
  }, [uid, leagueCodesKey]);

  // Effective watchlist & drawings (Firestore when signed in, local session when browsing)
  const effectiveWatchlist = user && profile?.watchlist?.length ? profile.watchlist : guestWatchlist;
  const effectiveDrawings = user ? drawings : guestDrawings;

  // Build deduplicated symbol list for quote polling
  const trackedSymbols = useMemo(() => {
    const set = new Set<string>([
      ...INDEX_SYMBOLS,
      ...effectiveWatchlist,
      activeSymbol,
      ...holdings.map((h) => h.symbol),
      ...orders.filter((o) => o.status === 'OPEN').map((o) => o.symbol),
      ...alerts.filter((a) => !a.triggered).map((a) => a.symbol),
    ]);
    return [...set].slice(0, 35);
  }, [effectiveWatchlist, activeSymbol, holdings, orders, alerts]);

  const trackedSymbolsKey = trackedSymbols.join(',');

  const loadQuotes = useCallback(async () => {
    const symbols = trackedSymbolsKey.split(',').filter(Boolean);
    if (symbols.length === 0) return;

    setLoadingQuotes(true);
    try {
      const res = await fetchQuotes(symbols);
      setMarketStatus(res.marketStatus);

      const nextFlashes: Record<string, 'up' | 'down' | undefined> = {};
      setQuotesMap((prev) => {
        const next = { ...prev };
        for (const q of res.quotes) {
          const prevPrice = prevQuotesRef.current[q.symbol];
          if (typeof prevPrice === 'number' && prevPrice !== q.price) {
            nextFlashes[q.symbol] = q.price > prevPrice ? 'up' : 'down';
          }
          prevQuotesRef.current[q.symbol] = q.price;
          next[q.symbol] = q;
        }
        return next;
      });

      if (Object.keys(nextFlashes).length > 0) {
        setFlashes(nextFlashes);
        setTimeout(() => setFlashes({}), 700);
      }
    } catch {
      // Quiet retry on next tick; manual refresh also available
    } finally {
      setLoadingQuotes(false);
    }
  }, [trackedSymbolsKey]);

  // Initial & periodic live quote refreshes (pauses when tab is hidden)
  useEffect(() => {
    loadQuotes();
    const intervalMs = marketStatus?.isOpen ? 20_000 : 60_000;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadQuotes();
      }
    }, intervalMs);
    return () => clearInterval(timer);
  }, [loadQuotes, marketStatus?.isOpen]);

  // Load historical chart bars
  const loadChartHistory = useCallback(async () => {
    setLoadingHistory(true);
    setHistoryError(null);
    try {
      const data = await fetchHistory(activeSymbol, timeframe);
      setHistory(data);
    } catch (err) {
      setHistory(null);
      setHistoryError(err instanceof Error ? err.message : 'Unable to reach market data upstream.');
    } finally {
      setLoadingHistory(false);
    }
  }, [activeSymbol, timeframe]);

  useEffect(() => {
    loadChartHistory();
  }, [loadChartHistory]);

  // Load comparison ticker history
  useEffect(() => {
    if (!compareSymbol || compareSymbol === activeSymbol) {
      setCompareHistory(null);
      return;
    }
    let cancelled = false;
    fetchHistory(compareSymbol, timeframe)
      .then((res) => {
        if (!cancelled) setCompareHistory(res);
      })
      .catch(() => {
        if (!cancelled) setCompareHistory(null);
      });
    return () => {
      cancelled = true;
    };
  }, [compareSymbol, activeSymbol, timeframe]);

  // Evaluate Price Alerts on incoming quotes
  useEffect(() => {
    if (!uid || alerts.length === 0) return;

    for (const alert of alerts) {
      if (alert.triggered || triggeredAlertsRef.current.has(alert.id)) continue;
      const ltp = quotesMap[alert.symbol]?.price;
      if (!ltp) continue;

      const hit =
        (alert.condition === 'above' && ltp >= alert.targetPrice) ||
        (alert.condition === 'below' && ltp <= alert.targetPrice);

      if (hit) {
        triggeredAlertsRef.current.add(alert.id);
        triggerPriceAlert(uid, alert.id)
          .then(() => {
            pushToast(
              'alert',
              `Price Alert: ${alert.symbol}`,
              `Hit ${formatINR(ltp)} (${alert.condition === 'above' ? '≥' : '≤'} ${formatINR(alert.targetPrice)})`
            );
          })
          .catch(() => {
            triggeredAlertsRef.current.delete(alert.id);
          });
      }
    }
  }, [uid, alerts, quotesMap, pushToast]);

  // Evaluate Open Limit Orders on incoming quotes
  useEffect(() => {
    if (!uid || !profile || orders.length === 0) return;

    const openLimitOrders = orders.filter((o) => o.status === 'OPEN' && o.orderType === 'LIMIT');
    for (const order of openLimitOrders) {
      if (fillingOrdersRef.current.has(order.id)) continue;
      const q = quotesMap[order.symbol];
      if (!q) continue;

      const shouldFill =
        (order.side === 'BUY' && q.price <= order.limitPrice) ||
        (order.side === 'SELL' && q.price >= order.limitPrice);

      if (shouldFill) {
        fillingOrdersRef.current.add(order.id);
        executeMarketOrder({
          uid,
          symbol: order.symbol,
          companyName: order.companyName,
          sector: q.sector || NSE_STOCK_MAP.get(order.symbol)?.sector || 'Equity',
          side: order.side,
          quantity: order.quantity,
          executionPrice: q.price,
          quotesMap,
          currentHoldings: holdings,
          fillLimitOrderId: order.id,
        })
          .then((res) => {
            pushToast(
              'success',
              `Limit ${order.side} Filled: ${order.symbol}`,
              `${order.quantity} sh @ ${formatINR(q.price)}${
                order.side === 'SELL' ? ` · P&L ${formatSignedINR(res.realizedPnl)}` : ''
              }`
            );
          })
          .catch(() => {
            // Leave order open if funds/shares insufficient at fill time
          })
          .finally(() => {
            setTimeout(() => fillingOrdersRef.current.delete(order.id), 3000);
          });
      }
    }
  }, [uid, profile, orders, holdings, quotesMap, pushToast]);

  // Computed live equity
  const totalEquity = useMemo(() => {
    const cash = profile?.cash ?? selectedStartingCash;
    const invested = holdings.reduce(
      (sum, h) => sum + h.quantity * (quotesMap[h.symbol]?.price ?? h.avgBuyPrice),
      0
    );
    return cash + invested;
  }, [profile, holdings, quotesMap, selectedStartingCash]);

  const activeAlertCount = useMemo(
    () => alerts.filter((a) => !a.triggered).length,
    [alerts]
  );

  // Handlers
  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast(
        'success',
        'Signed in to DalalDesk',
        `Trading with ${formatINR(selectedStartingCashRef.current, { decimals: 0 })} virtual cash tier.`
      );
    } catch (err) {
      pushToast('error', 'Sign-in cancelled', err instanceof Error ? err.message : undefined);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    pushToast('info', 'Signed out');
  };

  const handleToggleWatchlist = async (sym: string) => {
    const current = effectiveWatchlist;
    const next = current.includes(sym) ? current.filter((s) => s !== sym) : [sym, ...current].slice(0, 30);
    if (uid) {
      await updateWatchlist(uid, next);
    } else {
      setGuestWatchlist(next);
    }
  };

  const handleSubmitOrder = async (payload: {
    side: 'BUY' | 'SELL';
    orderType: 'MARKET' | 'LIMIT';
    quantity: number;
    limitPrice: number;
  }) => {
    if (!uid || !profile) return;
    const q = quotesMap[activeSymbol];
    const meta = NSE_STOCK_MAP.get(activeSymbol);
    const companyName = q?.name || meta?.name || activeSymbol;
    const sector = q?.sector || meta?.sector || 'Equity';
    const ownedQty = holdings.find((h) => h.symbol === activeSymbol)?.quantity ?? 0;

    setSubmittingOrder(true);
    try {
      if (payload.orderType === 'LIMIT') {
        await placeLimitOrder({
          uid,
          symbol: activeSymbol,
          companyName,
          side: payload.side,
          quantity: payload.quantity,
          limitPrice: payload.limitPrice,
          availableCash: profile.cash,
          ownedQty,
        });
        pushToast(
          'info',
          `Limit ${payload.side} Placed`,
          `${payload.quantity} ${activeSymbol} @ ${formatINR(payload.limitPrice)}`
        );
      } else {
        if (!q?.price) throw new Error('Live quote unavailable for execution.');
        const res = await executeMarketOrder({
          uid,
          symbol: activeSymbol,
          companyName,
          sector,
          side: payload.side,
          quantity: payload.quantity,
          executionPrice: q.price,
          quotesMap,
          currentHoldings: holdings,
        });
        pushToast(
          'success',
          `${payload.side === 'BUY' ? 'Bought' : 'Sold'} ${payload.quantity} ${activeSymbol}`,
          `@ ${formatINR(q.price)} · Value ${formatINR(res.totalValue)}${
            payload.side === 'SELL' ? ` · P&L ${formatSignedINR(res.realizedPnl)}` : ''
          }`
        );
      }
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleAddDrawing = async (kind: 'trendline' | 'hline', points: DrawingPoint[], color: string) => {
    if (uid) {
      await saveChartDrawing({ uid, symbol: activeSymbol, kind, points, color });
      pushToast('info', `${kind === 'trendline' ? 'Trendline' : 'Horizontal line'} saved`);
    } else {
      setGuestDrawings((prev) => [
        ...prev,
        { id: `local-${Date.now()}`, symbol: activeSymbol, kind, points, color },
      ]);
    }
  };

  const handleDeleteDrawing = async (drawingId: string) => {
    if (uid) {
      await deleteChartDrawing(uid, drawingId);
    } else {
      setGuestDrawings((prev) => prev.filter((d) => d.id !== drawingId));
    }
  };

  const handleClearDrawings = async () => {
    const forSym = effectiveDrawings.filter((d) => d.symbol === activeSymbol);
    if (forSym.length === 0) return;
    if (uid) {
      await clearSymbolDrawings(uid, forSym);
    } else {
      setGuestDrawings((prev) => prev.filter((d) => d.symbol !== activeSymbol));
    }
    pushToast('info', `Cleared drawings on ${activeSymbol}`);
  };

  const handleQuickAlert = async (targetPrice: number, condition: 'above' | 'below') => {
    if (!uid) {
      pushToast('info', 'Sign in to save price alerts');
      return;
    }
    await createPriceAlert({ uid, symbol: activeSymbol, condition, targetPrice });
    pushToast('alert', `Alert set on ${activeSymbol}`, `${condition === 'above' ? '≥' : '≤'} ${formatINR(targetPrice)}`);
  };

  const handleSyncRank = async () => {
    if (!uid || !profile) return;
    setSyncingRank(true);
    try {
      const res = await syncLeaderboardEquity(uid, profile, holdings, quotesMap);
      pushToast('success', 'Rank synced', `Equity ${formatINR(res.equity)}`);
    } finally {
      setSyncingRank(false);
    }
  };

  const handleSelectAndOpenMarkets = (sym: string) => {
    setActiveSymbol(sym);
    setActiveView('markets');
  };

  const handleSelectIntroMode = (mode: AppView, skipFutureIntro: boolean) => {
    setActiveView(mode);
    setShowIntro(false);
    if (skipFutureIntro) {
      try {
        localStorage.setItem(INTRO_STORAGE_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
    }
  };

  if (showIntro) {
    return (
      <>
        <IntroScreen
          selectedStartingCash={selectedStartingCash}
          onChangeStartingCash={handleChangeStartingCash}
          onSelectMode={handleSelectIntroMode}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#0E1116] text-[#E5E9F0] lg:overflow-hidden">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        user={user}
        profile={profile}
        totalEquity={totalEquity}
        activeAlertCount={activeAlertCount}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onOpenIntro={() => setShowIntro(true)}
        onUpdateHandle={async (name) => {
          if (!uid) return;
          const updated = await updateTraderDisplayName(uid, name);
          pushToast('success', 'Display name updated', updated);
        }}
        onResetPortfolio={async (nextStartingCash) => {
          if (!uid) return;
          const tier = await resetPortfolioAccount(uid, holdings, orders, nextStartingCash);
          handleChangeStartingCash(tier);
          pushToast('info', 'Portfolio reset', `Virtual cash restored to ${formatINR(tier)}`);
        }}
      />

      {activeView === 'markets' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
            <WatchlistRail
              watchlist={effectiveWatchlist}
              activeSymbol={activeSymbol}
              quotesMap={quotesMap}
              flashes={flashes}
              loadingQuotes={loadingQuotes}
              marketStatus={marketStatus}
              onSelectSymbol={setActiveSymbol}
              onToggleWatchlist={handleToggleWatchlist}
              onRefreshQuotes={loadQuotes}
            />

            <ChartWorkspace
              symbol={activeSymbol}
              quote={quotesMap[activeSymbol]}
              history={history}
              compareHistory={compareHistory}
              compareSymbol={compareSymbol}
              timeframe={timeframe}
              chartStyle={chartStyle}
              indicators={indicators}
              drawings={effectiveDrawings}
              alerts={alerts}
              isWatchlisted={effectiveWatchlist.includes(activeSymbol)}
              loadingHistory={loadingHistory}
              historyError={historyError}
              onChangeTimeframe={setTimeframe}
              onChangeChartStyle={setChartStyle}
              onToggleIndicator={(key) =>
                setIndicators((prev) => ({ ...prev, [key]: !prev[key] }))
              }
              onChangeCompareSymbol={setCompareSymbol}
              onToggleWatchlist={handleToggleWatchlist}
              onRetryHistory={loadChartHistory}
              onAddDrawing={handleAddDrawing}
              onDeleteDrawing={handleDeleteDrawing}
              onClearDrawings={handleClearDrawings}
              onQuickAlert={handleQuickAlert}
            />

            <OrderTicket
              symbol={activeSymbol}
              quote={quotesMap[activeSymbol]}
              user={user}
              cash={profile?.cash ?? selectedStartingCash}
              holding={holdings.find((h) => h.symbol === activeSymbol)}
              submitting={submittingOrder}
              onSignIn={handleSignIn}
              onSubmitOrder={handleSubmitOrder}
            />
          </div>

          <BottomDock
            holdings={holdings}
            orders={orders}
            alerts={alerts}
            quotesMap={quotesMap}
            signedIn={Boolean(user)}
            onSelectSymbol={setActiveSymbol}
            onCancelOrder={async (orderId) => {
              if (!uid) return;
              await cancelLimitOrder(uid, orderId);
              pushToast('info', 'Limit order cancelled');
            }}
            onDeleteAlert={async (alertId) => {
              if (!uid) return;
              await removePriceAlert(uid, alertId);
              pushToast('info', 'Price alert removed');
            }}
          />
        </div>
      )}

      {activeView === 'game' && <GameModeView />}

      {activeView === 'legendary' && <LegendaryModeView />}

      {activeView === 'portfolio' && (
        <PortfolioView
          user={user}
          profile={profile}
          holdings={holdings}
          orders={orders}
          equityHistory={equityHistory}
          quotesMap={quotesMap}
          onSignIn={handleSignIn}
          onTradeSymbol={handleSelectAndOpenMarkets}
          onOpenAlerts={() => setActiveView('alerts')}
        />
      )}

      {activeView === 'leaderboard' && (
        <LeaderboardView
          user={user}
          profile={profile}
          entries={leaderboard}
          leagues={leagues}
          loading={leaderboardLoading}
          syncing={syncingRank}
          onSignIn={handleSignIn}
          onSyncMyRank={handleSyncRank}
          onCreateLeague={async (name) => {
            if (!uid || !profile) throw new Error('Sign in required.');
            const lg = await createFriendLeague(uid, name, profile.leagueCodes);
            setLeagues((prev) => [...prev, lg]);
            pushToast('success', `League "${lg.name}" created`, `Invite code: ${lg.code}`);
            return lg;
          }}
          onJoinLeague={async (code) => {
            if (!uid || !profile) throw new Error('Sign in required.');
            const lg = await joinFriendLeague(uid, code, profile.leagueCodes);
            setLeagues((prev) => (prev.some((x) => x.code === lg.code) ? prev : [...prev, lg]));
            pushToast('success', `Joined "${lg.name}"`, `Code: ${lg.code}`);
            return lg;
          }}
        />
      )}

      {activeView === 'alerts' && (
        <AlertsView
          user={user}
          alerts={alerts}
          quotesMap={quotesMap}
          defaultSymbol={activeSymbol}
          onSignIn={handleSignIn}
          onCreateAlert={async (symbol, condition, targetPrice, note) => {
            if (!uid) return;
            await createPriceAlert({ uid, symbol, condition, targetPrice, note });
            pushToast('alert', `Alert set on ${symbol}`, `${condition === 'above' ? '≥' : '≤'} ${formatINR(targetPrice)}`);
          }}
          onRearmAlert={async (alert) => {
            if (!uid) return;
            triggeredAlertsRef.current.delete(alert.id);
            await rearmPriceAlert(uid, alert);
            pushToast('info', `Alert re-armed on ${alert.symbol}`);
          }}
          onDeleteAlert={async (alertId) => {
            if (!uid) return;
            await removePriceAlert(uid, alertId);
            pushToast('info', 'Price alert removed');
          }}
          onOpenChart={handleSelectAndOpenMarkets}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TerminalApp />
    </ErrorBoundary>
  );
}
