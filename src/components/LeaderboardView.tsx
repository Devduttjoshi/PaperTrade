import { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { Copy, Check, Plus, RefreshCw, Trophy, Users, Lock, ArrowRight } from 'lucide-react';
import { FriendLeague, LeaderboardEntry, TraderProfile } from '../types/trading';
import { STARTING_CASH } from '../services/tradingService';
import {
  STARTING_TIERS,
  directionArrow,
  formatINR,
  formatSignedINR,
  formatSignedPct,
  formatTierShort,
} from '../utils/format';

interface LeaderboardViewProps {
  user: User | null;
  profile: TraderProfile | null;
  entries: LeaderboardEntry[];
  leagues: FriendLeague[];
  loading: boolean;
  syncing: boolean;
  onSignIn: () => void;
  onSyncMyRank: () => Promise<void>;
  onCreateLeague: (name: string) => Promise<FriendLeague>;
  onJoinLeague: (code: string) => Promise<FriendLeague>;
}

export function LeaderboardView({
  user,
  profile,
  entries,
  leagues,
  loading,
  syncing,
  onSignIn,
  onSyncMyRank,
  onCreateLeague,
  onJoinLeague,
}: LeaderboardViewProps) {
  const [selectedScope, setSelectedScope] = useState<'GLOBAL' | string>('GLOBAL');
  const [selectedTier, setSelectedTier] = useState<'ALL' | number>('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [leagueName, setLeagueName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const scopedEntries = useMemo(() => {
    return selectedScope === 'GLOBAL'
      ? entries
      : entries.filter((e) => Array.isArray(e.leagueCodes) && e.leagueCodes.includes(selectedScope));
  }, [entries, selectedScope]);

  const tierCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const tier of STARTING_TIERS) counts[tier] = 0;
    for (const e of scopedEntries) {
      const base = e.startingCash ?? STARTING_CASH;
      counts[base] = (counts[base] ?? 0) + 1;
    }
    return counts;
  }, [scopedEntries]);

  const visibleEntries = useMemo(() => {
    const filtered =
      selectedTier === 'ALL'
        ? scopedEntries
        : scopedEntries.filter((e) => (e.startingCash ?? STARTING_CASH) === selectedTier);
    return [...filtered].sort((a, b) => {
      if (selectedTier === 'ALL') {
        if (b.returnPct !== a.returnPct) return b.returnPct - a.returnPct;
        return b.equity - a.equity;
      }
      return b.equity - a.equity;
    });
  }, [scopedEntries, selectedTier]);

  const myRank = useMemo(() => {
    if (!user) return null;
    const idx = visibleEntries.findIndex((e) => e.uid === user.uid);
    return idx >= 0 ? idx + 1 : null;
  }, [visibleEntries, user]);

  const activeLeague = leagues.find((l) => l.code === selectedScope) ?? null;

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1600);
  };

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const created = await onCreateLeague(leagueName);
      setLeagueName('');
      setShowCreate(false);
      setSelectedScope(created.code);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create league.');
    } finally {
      setSubmitting(false);
    }
  };

  const submitJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const joined = await onJoinLeague(joinCode);
      setJoinCode('');
      setShowJoin(false);
      setSelectedScope(joined.code);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to join league.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-[#0E1116]">
        <div className="max-w-md w-full border border-[#252C3D] bg-[#131722] rounded-lg p-8 text-center">
          <div className="w-10 h-10 mx-auto mb-4 rounded-md bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center">
            <Trophy className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-semibold text-[#E5E9F0] mb-2">
            Compete on the Live Leaderboard
          </h1>
          <p className="text-sm text-[#848E9F] mb-6">
            Sign in with Google to view live trader rankings by starting capital tier (₹50K–₹10L) and create private friend leagues.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded-md transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto bg-[#0E1116]">
      <div className="max-w-[1200px] mx-auto px-4 lg:px-6 py-6 flex flex-col gap-5">
        {/* Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#E5E9F0]">Leaderboard</h1>
            <p className="text-xs text-[#848E9F] mt-0.5">
              {selectedTier === 'ALL'
                ? 'Ranked by return % across all tiers'
                : `Ranked by equity in ${formatTierShort(selectedTier)} tier`}
              {' · '}
              {visibleEntries.length} trader{visibleEntries.length === 1 ? '' : 's'}
              {myRank ? ` · Your rank #${myRank}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setShowJoin((v) => !v);
                setShowCreate(false);
                setFormError(null);
              }}
              className="px-3 py-2 text-xs font-medium bg-[#131722] hover:bg-[#1E2433] border border-[#252C3D] text-[#E5E9F0] rounded-md transition-colors cursor-pointer"
            >
              Join League
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreate((v) => !v);
                setShowJoin(false);
                setFormError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#131722] hover:bg-[#1E2433] border border-[#252C3D] text-[#E5E9F0] rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create League
            </button>
            <button
              type="button"
              disabled={syncing}
              onClick={onSyncMyRank}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded-md transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              Sync My Rank
            </button>
          </div>
        </div>

        {/* Create / Join League Inline Panels */}
        {(showCreate || showJoin) && (
          <div className="border border-[#252C3D] bg-[#131722] rounded-md p-4">
            {showCreate ? (
              <form onSubmit={submitCreate} className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-xs text-[#848E9F] mb-1.5">
                    Friend League Name
                  </label>
                  <input
                    type="text"
                    value={leagueName}
                    onChange={(e) => setLeagueName(e.target.value)}
                    maxLength={40}
                    placeholder="e.g., Mumbai Traders Club"
                    className="w-full bg-[#0E1116] border border-[#252C3D] focus:border-[#2962FF] rounded px-3 py-2 text-sm text-[#E5E9F0] focus:outline-none"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold bg-[#089981] hover:bg-[#07826E] text-white rounded cursor-pointer disabled:opacity-50"
                >
                  Create &amp; Get Code
                </button>
              </form>
            ) : (
              <form onSubmit={submitJoin} className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-xs text-[#848E9F] mb-1.5">
                    6-Character Invite Code
                  </label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    maxLength={6}
                    placeholder="e.g., NIFTY7"
                    className="w-full bg-[#0E1116] border border-[#252C3D] focus:border-[#2962FF] rounded px-3 py-2 font-mono text-sm uppercase tracking-widest text-[#E5E9F0] focus:outline-none"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded cursor-pointer disabled:opacity-50"
                >
                  Join <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
            {formError && <p className="text-xs text-[#F23645] mt-2">{formError}</p>}
          </div>
        )}

        {/* Scope Selector Tabs (Global + Friend Leagues) */}
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[#252C3D] pb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedScope('GLOBAL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                selectedScope === 'GLOBAL'
                  ? 'bg-[#2962FF] text-white'
                  : 'bg-[#131722] text-[#848E9F] hover:text-[#E5E9F0] border border-[#252C3D]'
              }`}
            >
              All Traders
            </button>
            {leagues.map((lg) => (
              <button
                key={lg.code}
                type="button"
                onClick={() => setSelectedScope(lg.code)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  selectedScope === lg.code
                    ? 'bg-[#2962FF] text-white'
                    : 'bg-[#131722] text-[#848E9F] hover:text-[#E5E9F0] border border-[#252C3D]'
                }`}
              >
                <Users className="w-3 h-3" />
                {lg.name}
              </button>
            ))}
          </div>

          {activeLeague && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#848E9F]">Invite code:</span>
              <span className="font-mono font-semibold text-[#F59E0B] tracking-wider">
                {activeLeague.code}
              </span>
              <button
                type="button"
                onClick={() => handleCopyCode(activeLeague.code)}
                className="inline-flex items-center gap-1 text-xs text-[#2962FF] hover:text-[#6B93FF] cursor-pointer"
              >
                {copiedCode === activeLeague.code ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#089981]" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Starting Capital Tier Tabs */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-[#848E9F] mr-1">Starting Capital:</span>
            <button
              type="button"
              onClick={() => setSelectedTier('ALL')}
              className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                selectedTier === 'ALL'
                  ? 'bg-[#2962FF]/15 border-[#2962FF] text-[#E5E9F0]'
                  : 'bg-[#131722] border-[#252C3D] text-[#848E9F] hover:text-[#E5E9F0]'
              }`}
            >
              All Tiers
              <span className="ml-1.5 font-mono tabular-nums text-[11px] text-[#848E9F]">
                {scopedEntries.length}
              </span>
            </button>
            {STARTING_TIERS.map((tier) => {
              const active = selectedTier === tier;
              const isMyTier = (profile?.startingCash ?? STARTING_CASH) === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSelectedTier(tier)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2962FF]/15 border-[#2962FF] text-[#E5E9F0]'
                      : 'bg-[#131722] border-[#252C3D] text-[#848E9F] hover:text-[#E5E9F0]'
                  }`}
                >
                  {formatTierShort(tier)}
                  {isMyTier && <span className="ml-1 text-[10px] font-sans text-[#60A5FA]">•</span>}
                  <span className="ml-1.5 tabular-nums text-[11px] text-[#848E9F]">
                    {tierCounts[tier] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rankings Table */}
        <div className="border border-[#252C3D] bg-[#131722] rounded-md overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-xs text-[#848E9F]">
              Loading live rankings…
            </div>
          ) : visibleEntries.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#848E9F]">
              {selectedTier === 'ALL'
                ? 'No traders in this league yet. Share the invite code above to compete with friends!'
                : `No traders in the ${formatTierShort(selectedTier)} starting capital tier yet.`}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-[#171C28] text-[#848E9F] border-b border-[#252C3D]">
                  <tr>
                    <th className="text-left font-medium px-4 py-2.5 w-16">Rank</th>
                    <th className="text-left font-medium px-3 py-2.5">Trader</th>
                    <th className="text-right font-medium px-3 py-2.5">Starting</th>
                    <th className="text-right font-medium px-3 py-2.5">Total Equity</th>
                    <th className="text-right font-medium px-3 py-2.5">Net P&amp;L</th>
                    <th className="text-right font-medium px-3 py-2.5">Return</th>
                    <th className="text-right font-medium px-3 py-2.5">Win Rate</th>
                    <th className="text-right font-medium px-3 py-2.5">Trades</th>
                    <th className="text-right font-medium px-4 py-2.5">Top Holding</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252C3D]/60 font-mono tabular-nums">
                  {visibleEntries.map((entry, idx) => {
                    const rank = idx + 1;
                    const isMe = entry.uid === user.uid;
                    const baseCash = entry.startingCash ?? STARTING_CASH;
                    const netPnl = entry.equity - baseCash;
                    return (
                      <tr
                        key={entry.uid}
                        className={`transition-colors ${
                          isMe ? 'bg-[#2962FF]/10' : 'hover:bg-[#171C28]'
                        }`}
                      >
                        <td className="px-4 py-3 font-semibold text-[#E5E9F0]">
                          <span className={rank <= 3 ? 'text-[#F59E0B]' : 'text-[#848E9F]'}>
                            #{rank}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-sans">
                          <div className="flex items-center gap-2.5">
                            {entry.photoURL ? (
                              <img
                                src={entry.photoURL}
                                alt={entry.displayName}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-full object-cover bg-[#1E2433] shrink-0"
                              />
                            ) : (
                              <span className="w-7 h-7 rounded-full bg-[#1E2433] text-[#E5E9F0] text-xs font-semibold flex items-center justify-center shrink-0">
                                {entry.displayName.slice(0, 1).toUpperCase()}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#E5E9F0] truncate">
                                {entry.displayName}
                                {isMe && (
                                  <span className="ml-1.5 text-[11px] font-normal text-[#60A5FA]">
                                    (You)
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right text-[#848E9F]">
                          {formatTierShort(baseCash)}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-[#E5E9F0]">
                          {formatINR(entry.equity)}
                        </td>
                        <td
                          className={`px-3 py-3 text-right ${
                            netPnl >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
                          }`}
                        >
                          {formatSignedINR(netPnl)}
                        </td>
                        <td
                          className={`px-3 py-3 text-right font-semibold ${
                            entry.returnPct >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
                          }`}
                        >
                          {directionArrow(entry.returnPct)} {formatSignedPct(entry.returnPct)}
                        </td>
                        <td className="px-3 py-3 text-right text-[#E5E9F0]">
                          {entry.winRate.toFixed(1)}%
                        </td>
                        <td className="px-3 py-3 text-right text-[#848E9F]">{entry.totalTrades}</td>
                        <td className="px-4 py-3 text-right text-[#E5E9F0]">
                          {entry.topSymbol || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Shareable leagues tip */}
        {profile && leagues.length === 0 && (
          <p className="text-xs text-[#848E9F]">
            Tip: Click <strong className="text-[#E5E9F0]">Create League</strong> to generate a private 6-character code and share it with friends so you can compare returns head-to-head.
          </p>
        )}
      </div>
    </main>
  );
}
