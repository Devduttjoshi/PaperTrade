import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType, toDocSafeSymbol } from '../lib/firebase';
import { DEFAULT_WATCHLIST } from '../data/nseCatalog';
import {
  ChartDrawing,
  DrawingPoint,
  FriendLeague,
  Holding,
  PriceAlert,
  StockQuote,
  TradeOrder,
  TraderProfile,
} from '../types/trading';
import { STARTING_TIERS, generateLeagueCode, sanitizeHandle, todayIstKey } from '../utils/format';
import { calculateOrderCharges } from '../utils/taxCalculator';

export const STARTING_CASH = 100000;

export function normalizeStartingTier(amount?: number): number {
  return (STARTING_TIERS as readonly number[]).includes(Number(amount))
    ? Number(amount)
    : STARTING_CASH;
}

function computePortfolioMetrics(
  cash: number,
  holdings: Holding[],
  quotesMap: Record<string, StockQuote>,
  startingCash: number = STARTING_CASH
) {
  let investedValue = 0;
  let topSymbol = '';
  let topVal = -1;

  for (const h of holdings) {
    const ltp = quotesMap[h.symbol]?.price ?? h.avgBuyPrice;
    const val = h.quantity * ltp;
    investedValue += val;
    if (val > topVal) {
      topVal = val;
      topSymbol = h.symbol;
    }
  }

  const base = normalizeStartingTier(startingCash);
  const equity = Number((cash + investedValue).toFixed(2));
  const returnPct = Number((((equity - base) / base) * 100).toFixed(2));
  return { equity, investedValue: Number(investedValue.toFixed(2)), returnPct, topSymbol };
}

export async function ensureTraderAccount(
  user: User,
  initialStartingCash: number = STARTING_CASH
): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const lbPath = `leaderboard/${uid}`;
  const startingCash = normalizeStartingTier(initialStartingCash);

  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return;
    }

    const displayName = sanitizeHandle(user.displayName || user.email?.split('@')[0] || 'Trader') || 'Trader';
    const photoURL = (user.photoURL || '').slice(0, 512);
    const dateKey = todayIstKey();

    const batch = writeBatch(db);
    batch.set(userRef, {
      ownerId: uid,
      displayName,
      photoURL,
      cash: startingCash,
      startingCash,
      realizedPnl: 0,
      totalTrades: 0,
      winningTrades: 0,
      watchlist: DEFAULT_WATCHLIST,
      leagueCodes: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'leaderboard', uid), {
      uid,
      displayName,
      photoURL,
      startingCash,
      equity: startingCash,
      returnPct: 0,
      totalTrades: 0,
      winRate: 0,
      topSymbol: '',
      leagueCodes: [],
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'equityHistory', dateKey), {
      dateKey,
      equity: startingCash,
      cash: startingCash,
      investedValue: 0,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userPath} / ${lbPath}`);
  }
}

export async function updateTraderDisplayName(uid: string, rawName: string): Promise<string> {
  const cleanName = sanitizeHandle(rawName);
  if (!cleanName) throw new Error('Enter a valid trader display name.');

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'leaderboard', uid), {
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return cleanName;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateWatchlist(uid: string, nextWatchlist: string[]): Promise<void> {
  const bounded = [...new Set(nextWatchlist.map((s) => s.trim().toUpperCase()).filter(Boolean))].slice(0, 30);
  try {
    await updateDoc(doc(db, 'users', uid), {
      watchlist: bounded,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function executeMarketOrder(params: {
  uid: string;
  symbol: string;
  companyName: string;
  sector: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  executionPrice: number;
  quotesMap: Record<string, StockQuote>;
  currentHoldings: Holding[];
  fillLimitOrderId?: string;
}): Promise<{ realizedPnl: number; totalValue: number }> {
  const { uid, symbol, companyName, sector, side, quantity, executionPrice, quotesMap, currentHoldings, fillLimitOrderId } = params;
  const qty = Math.floor(quantity);
  const execPrice = Number(executionPrice.toFixed(2));
  if (qty <= 0 || !Number.isFinite(execPrice) || execPrice <= 0) {
    throw new Error('Quantity and execution price must be greater than zero.');
  }

  const holdingDocId = toDocSafeSymbol(symbol);
  const grossTurnover = Number((qty * execPrice).toFixed(2));
  const charges = calculateOrderCharges({
    side,
    price: execPrice,
    quantity: qty,
    segment: 'DELIVERY',
  });
  const totalValue = charges.netCashImpact;

  try {
    const result = await runTransaction(db, async (tx) => {
      const userRef = doc(db, 'users', uid);
      const holdingRef = doc(db, 'users', uid, 'holdings', holdingDocId);
      const lbRef = doc(db, 'leaderboard', uid);

      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) throw new Error('Trader profile not found.');
      const profile = userSnap.data() as TraderProfile;

      const holdingSnap = await tx.get(holdingRef);
      const existingHolding = holdingSnap.exists() ? (holdingSnap.data() as Holding) : null;

      let nextCash = profile.cash;
      let nextRealizedPnl = profile.realizedPnl;
      let nextTotalTrades = profile.totalTrades + 1;
      let nextWinningTrades = profile.winningTrades;
      let tradeRealizedPnl = 0;

      // Build updated holdings list in memory to compute accurate leaderboard equity
      const updatedHoldingsMap = new Map<string, Holding>();
      for (const h of currentHoldings) updatedHoldingsMap.set(h.symbol, { ...h });

      if (side === 'BUY') {
        if (profile.cash < totalValue - 0.001) {
          throw new Error(`Insufficient virtual cash. Need ₹${totalValue.toLocaleString('en-IN')} incl. charges.`);
        }
        nextCash = Number((profile.cash - totalValue).toFixed(2));
        const prevQty = existingHolding?.quantity ?? 0;
        const prevAvg = existingHolding?.avgBuyPrice ?? 0;
        const newQty = prevQty + qty;
        const newAvg = Number(((prevQty * prevAvg + grossTurnover) / newQty).toFixed(2));

        const nextHolding: Holding = {
          symbol,
          companyName: companyName.slice(0, 80),
          sector: (sector || 'Equity').slice(0, 32),
          quantity: newQty,
          avgBuyPrice: newAvg,
        };
        updatedHoldingsMap.set(symbol, nextHolding);

        if (holdingSnap.exists()) {
          tx.update(holdingRef, {
            quantity: newQty,
            avgBuyPrice: newAvg,
            companyName: nextHolding.companyName,
            sector: nextHolding.sector,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(holdingRef, {
            symbol,
            companyName: nextHolding.companyName,
            sector: nextHolding.sector,
            quantity: newQty,
            avgBuyPrice: newAvg,
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        if (!existingHolding || existingHolding.quantity < qty) {
          throw new Error(`Insufficient shares of ${symbol}. Owned: ${existingHolding?.quantity ?? 0}.`);
        }
        nextCash = Number((profile.cash + totalValue).toFixed(2));
        tradeRealizedPnl = Number(((execPrice - existingHolding.avgBuyPrice) * qty - charges.totalCharges).toFixed(2));
        nextRealizedPnl = Number((profile.realizedPnl + tradeRealizedPnl).toFixed(2));
        if (tradeRealizedPnl > 0) {
          nextWinningTrades += 1;
        }
        const remainingQty = existingHolding.quantity - qty;
        if (remainingQty <= 0) {
          tx.delete(holdingRef);
          updatedHoldingsMap.delete(symbol);
        } else {
          tx.update(holdingRef, {
            quantity: remainingQty,
            avgBuyPrice: existingHolding.avgBuyPrice,
            companyName: companyName.slice(0, 80),
            sector: (sector || 'Equity').slice(0, 32),
            updatedAt: serverTimestamp(),
          });
          updatedHoldingsMap.set(symbol, { ...existingHolding, quantity: remainingQty });
        }
      }

      if (fillLimitOrderId) {
        const orderRef = doc(db, 'users', uid, 'orders', fillLimitOrderId);
        tx.update(orderRef, {
          status: 'FILLED',
          price: execPrice,
          realizedPnl: tradeRealizedPnl,
          filledAt: serverTimestamp(),
        });
      } else {
        const newOrderRef = doc(collection(db, 'users', uid, 'orders'));
        tx.set(newOrderRef, {
          symbol,
          companyName: companyName.slice(0, 80),
          side,
          orderType: 'MARKET',
          quantity: qty,
          price: execPrice,
          limitPrice: 0,
          status: 'FILLED',
          realizedPnl: tradeRealizedPnl,
          createdAt: serverTimestamp(),
          filledAt: serverTimestamp(),
        });
      }

      tx.update(userRef, {
        cash: nextCash,
        realizedPnl: nextRealizedPnl,
        totalTrades: nextTotalTrades,
        winningTrades: nextWinningTrades,
        updatedAt: serverTimestamp(),
      });

      const startingCash = normalizeStartingTier(profile.startingCash);
      const metrics = computePortfolioMetrics(
        nextCash,
        [...updatedHoldingsMap.values()],
        quotesMap,
        startingCash
      );
      const winRate = nextTotalTrades > 0 ? Number(((nextWinningTrades / nextTotalTrades) * 100).toFixed(1)) : 0;

      tx.update(lbRef, {
        startingCash,
        equity: metrics.equity,
        returnPct: metrics.returnPct,
        totalTrades: nextTotalTrades,
        winRate,
        topSymbol: metrics.topSymbol,
        updatedAt: serverTimestamp(),
      });

      const dateKey = todayIstKey();
      const eqRef = doc(db, 'users', uid, 'equityHistory', dateKey);
      tx.set(eqRef, {
        dateKey,
        equity: metrics.equity,
        cash: nextCash,
        investedValue: metrics.investedValue,
        updatedAt: serverTimestamp(),
      });

      return { realizedPnl: tradeRealizedPnl, totalValue };
    });

    return result;
  } catch (error) {
    if (error instanceof Error && !error.message.toLowerCase().includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/orders`);
  }
}

export async function placeLimitOrder(params: {
  uid: string;
  symbol: string;
  companyName: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  limitPrice: number;
  availableCash: number;
  ownedQty: number;
}): Promise<void> {
  const { uid, symbol, companyName, side, quantity, limitPrice, availableCash, ownedQty } = params;
  const qty = Math.floor(quantity);
  const price = Number(limitPrice.toFixed(2));
  if (qty <= 0 || price <= 0) {
    throw new Error('Quantity and limit price must be positive.');
  }
  if (side === 'BUY' && qty * price > availableCash) {
    throw new Error('Limit order total exceeds available virtual cash.');
  }
  if (side === 'SELL' && qty > ownedQty) {
    throw new Error(`Limit sell exceeds owned quantity (${ownedQty} shares).`);
  }

  try {
    await addDoc(collection(db, 'users', uid, 'orders'), {
      symbol,
      companyName: companyName.slice(0, 80),
      side,
      orderType: 'LIMIT',
      quantity: qty,
      price: 0,
      limitPrice: price,
      status: 'OPEN',
      realizedPnl: 0,
      createdAt: serverTimestamp(),
      filledAt: null,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/orders`);
  }
}

export async function cancelLimitOrder(uid: string, orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'orders', orderId), {
      status: 'CANCELLED',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/orders/${orderId}`);
  }
}

export async function syncLeaderboardEquity(
  uid: string,
  profile: TraderProfile,
  holdings: Holding[],
  quotesMap: Record<string, StockQuote>
): Promise<{ equity: number; returnPct: number }> {
  const startingCash = normalizeStartingTier(profile.startingCash);
  const metrics = computePortfolioMetrics(profile.cash, holdings, quotesMap, startingCash);
  const winRate = profile.totalTrades > 0 ? Number(((profile.winningTrades / profile.totalTrades) * 100).toFixed(1)) : 0;
  const dateKey = todayIstKey();

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'leaderboard', uid), {
      startingCash,
      equity: metrics.equity,
      returnPct: metrics.returnPct,
      totalTrades: profile.totalTrades,
      winRate,
      topSymbol: metrics.topSymbol,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'equityHistory', dateKey), {
      dateKey,
      equity: metrics.equity,
      cash: profile.cash,
      investedValue: metrics.investedValue,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { equity: metrics.equity, returnPct: metrics.returnPct };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leaderboard/${uid}`);
  }
}

export async function resetPortfolioAccount(
  uid: string,
  currentHoldings: Holding[],
  openOrders: TradeOrder[],
  nextStartingCash: number = STARTING_CASH
): Promise<number> {
  const startingCash = normalizeStartingTier(nextStartingCash);
  try {
    const batch = writeBatch(db);
    for (const h of currentHoldings) {
      batch.delete(doc(db, 'users', uid, 'holdings', toDocSafeSymbol(h.symbol)));
    }
    for (const o of openOrders) {
      if (o.status === 'OPEN') {
        batch.update(doc(db, 'users', uid, 'orders', o.id), { status: 'CANCELLED' });
      }
    }
    batch.update(doc(db, 'users', uid), {
      cash: startingCash,
      startingCash,
      realizedPnl: 0,
      totalTrades: 0,
      winningTrades: 0,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'leaderboard', uid), {
      startingCash,
      equity: startingCash,
      returnPct: 0,
      totalTrades: 0,
      winRate: 0,
      topSymbol: '',
      updatedAt: serverTimestamp(),
    });
    const dateKey = todayIstKey();
    batch.set(doc(db, 'users', uid, 'equityHistory', dateKey), {
      dateKey,
      equity: startingCash,
      cash: startingCash,
      investedValue: 0,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return startingCash;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function saveChartDrawing(params: {
  uid: string;
  symbol: string;
  kind: 'trendline' | 'hline';
  points: DrawingPoint[];
  color: string;
}): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'users', params.uid, 'drawings'), {
      symbol: params.symbol,
      kind: params.kind,
      points: params.points.slice(0, 2).map((p) => ({ time: p.time, price: Number(p.price.toFixed(2)) })),
      color: params.color,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${params.uid}/drawings`);
  }
}

export async function deleteChartDrawing(uid: string, drawingId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'drawings', drawingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/drawings/${drawingId}`);
  }
}

export async function clearSymbolDrawings(uid: string, drawings: ChartDrawing[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const d of drawings) {
      batch.delete(doc(db, 'users', uid, 'drawings', d.id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/drawings`);
  }
}

export async function createPriceAlert(params: {
  uid: string;
  symbol: string;
  condition: 'above' | 'below';
  targetPrice: number;
  note?: string;
}): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'users', params.uid, 'alerts'), {
      symbol: params.symbol,
      condition: params.condition,
      targetPrice: Number(params.targetPrice.toFixed(2)),
      triggered: false,
      note: (params.note || '').trim().slice(0, 120),
      createdAt: serverTimestamp(),
      triggeredAt: null,
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${params.uid}/alerts`);
  }
}

export async function triggerPriceAlert(uid: string, alertId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'alerts', alertId), {
      triggered: true,
      triggeredAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/alerts/${alertId}`);
  }
}

export async function rearmPriceAlert(uid: string, alert: PriceAlert): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'alerts', alert.id), {
      targetPrice: alert.targetPrice,
      condition: alert.condition,
      note: alert.note || '',
      triggered: false,
      triggeredAt: null,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/alerts/${alert.id}`);
  }
}

export async function removePriceAlert(uid: string, alertId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'alerts', alertId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/alerts/${alertId}`);
  }
}

export async function createFriendLeague(uid: string, name: string, currentCodes: string[]): Promise<FriendLeague> {
  const cleanName = name.trim().slice(0, 40);
  if (cleanName.length < 2) throw new Error('League name must be at least 2 characters.');
  if (currentCodes.length >= 15) throw new Error('Maximum of 15 leagues reached.');

  const code = generateLeagueCode();
  const nextCodes = [...new Set([...currentCodes, code])].slice(0, 15);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'leagues', code), {
      code,
      name: cleanName,
      createdBy: uid,
      memberCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid), {
      leagueCodes: nextCodes,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'leaderboard', uid), {
      leagueCodes: nextCodes,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { code, name: cleanName, createdBy: uid, memberCount: 1 };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `leagues/${code}`);
  }
}

export async function joinFriendLeague(uid: string, rawCode: string, currentCodes: string[]): Promise<FriendLeague> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) throw new Error('Enter a valid 6-character league invite code.');
  if (currentCodes.includes(code)) throw new Error(`You are already in league ${code}.`);
  if (currentCodes.length >= 15) throw new Error('Maximum of 15 leagues reached.');

  try {
    const leagueRef = doc(db, 'leagues', code);
    const snap = await getDoc(leagueRef);
    if (!snap.exists()) {
      throw new Error(`League code "${code}" was not found.`);
    }
    const leagueData = snap.data() as FriendLeague;
    const nextCodes = [...new Set([...currentCodes, code])].slice(0, 15);

    const batch = writeBatch(db);
    batch.update(leagueRef, {
      memberCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid), {
      leagueCodes: nextCodes,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'leaderboard', uid), {
      leagueCodes: nextCodes,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ...leagueData, memberCount: leagueData.memberCount + 1 };
  } catch (error) {
    if (error instanceof Error && (error.message.includes('not found') || error.message.includes('already in'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `leagues/${code}`);
  }
}

export async function fetchMyLeagues(codes: string[]): Promise<FriendLeague[]> {
  if (codes.length === 0) return [];
  try {
    const snaps = await Promise.all(
      codes.slice(0, 15).map((code) => getDoc(doc(db, 'leagues', code)).catch(() => null))
    );
    return snaps
      .filter((s): s is NonNullable<typeof s> => s !== null && s.exists())
      .map((s) => s.data() as FriendLeague);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'leagues');
  }
}

export async function fetchUserDrawingsOnce(uid: string): Promise<ChartDrawing[]> {
  try {
    const q = query(collection(db, 'users', uid, 'drawings'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChartDrawing, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/drawings`);
  }
}
