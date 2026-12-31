import { useState } from 'react';
import { ArrowRight, BookOpen, Flame, TrendingUp } from 'lucide-react';
import { AppView } from '../types/trading';
import { STARTING_TIERS, formatTierShort } from '../utils/format';

interface IntroScreenProps {
  selectedStartingCash: number;
  onChangeStartingCash: (amount: number) => void;
  onSelectMode: (mode: AppView, skipFutureIntro: boolean) => void;
}

type ModeId = Extract<AppView, 'game' | 'markets' | 'legendary'>;

interface ModeOption {
  id: ModeId;
  title: string;
  subtitle: string;
  meta: string;
  description: string;
  highlights: string[];
  cta: string;
  accent: string;
  icon: typeof BookOpen;
}

const MODES: ModeOption[] = [
  {
    id: 'game',
    title: 'Academy Mode',
    subtitle: 'Screener Academy',
    meta: '8 Levels · 24 Challenges',
    description:
      'Step through core fundamental ratios — from sales and 3Y profit CAGR to EV/EBITDA, pledging, and Indian tax rules.',
    highlights: [
      'Example NSE company snapshots per level',
      'Progressive stock-comparison challenges with XP',
    ],
    cta: 'Start Game',
    accent: '#089981',
    icon: BookOpen,
  },
  {
    id: 'markets',
    title: 'Seasoned',
    subtitle: 'Live NSE Paper Trading',
    meta: 'Real-Time Quotes · Tax Ledger',
    description:
      'Trade updated NIFTY 50 & Next 50 stocks risk-free with candlesticks, SMA/EMA/RSI/MACD, trendlines, price alerts, and friends leaderboard.',
    highlights: [
      'Market & limit orders with live STT, GST & DP charges',
      'Leaderboard ranked fairly by starting capital tier',
    ],
    cta: 'Enter Terminal',
    accent: '#2962FF',
    icon: TrendingUp,
  },
  {
    id: 'legendary',
    title: 'Legendary',
    subtitle: 'Historical Crash Lab',
    meta: '5 Crashes · Day-by-Day Replay',
    description:
      'Navigate brutal historic market crashes and V-shaped recoveries including 2008 GFC, 2020 COVID, 1992 mania, and 2024 election week.',
    highlights: [
      'Synchronized headline tape & speed controls',
      'Graded post-tax return, alpha & max drawdown score',
    ],
    cta: 'Enter Crash Lab',
    accent: '#F59E0B',
    icon: Flame,
  },
];

export function IntroScreen({
  selectedStartingCash,
  onChangeStartingCash,
  onSelectMode,
}: IntroScreenProps) {
  const [expandedId, setExpandedId] = useState<ModeId>('markets');
  const [dontShowAgain, setDontShowAgain] = useState(true);

  return (
    <div className="min-h-screen bg-[#0E1116] text-[#E5E9F0] flex flex-col justify-center px-6 py-12">
      <div className="max-w-[1040px] w-full mx-auto flex flex-col gap-10">
        {/* Minimal Intro Header */}
        <div className="max-w-xl">
          <div className="text-sm font-bold tracking-tight text-[#2962FF] mb-2">
            DalalDesk
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#E5E9F0] leading-[1.15] [text-wrap:balance]">
            Choose your trading mode
          </h1>
          <p className="text-sm text-[#848E9F] mt-3 leading-relaxed">
            Risk-free Indian NSE simulator with live statutory taxation and tier-based leaderboards. Select a mode below to expand details.
          </p>
        </div>

        {/* Minimalistic Expanding Mode Buttons */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch min-h-[260px]">
          {MODES.map((mode) => {
            const Icon = mode.icon;
            const isExpanded = expandedId === mode.id;

            return (
              <div
                key={mode.id}
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                onClick={() => setExpandedId(mode.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpandedId(mode.id);
                  }
                }}
                style={{
                  borderColor: isExpanded ? mode.accent : undefined,
                  flexGrow: isExpanded ? 2.4 : 1,
                }}
                className={`group border border-[#252C3D] hover:border-[#3A455C] bg-[#131722] rounded-lg p-5 flex flex-col justify-between cursor-pointer overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2962FF] ${
                  isExpanded ? 'md:min-w-[380px]' : 'md:min-w-[160px] bg-[#11151E]'
                }`}
              >
                {/* Compact Header (Always Visible) */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-md flex items-center justify-center shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                      style={{
                        backgroundColor: `${mode.accent}${isExpanded ? '26' : '14'}`,
                        color: mode.accent,
                        transform: isExpanded ? 'scale(1.05)' : 'scale(1)',
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-base font-bold text-[#E5E9F0] leading-tight whitespace-nowrap">
                        {mode.title}
                      </div>
                      <div className="text-xs text-[#848E9F] mt-0.5 truncate">
                        {mode.subtitle}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expandable Body */}
                <div
                  className={`grid transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                    isExpanded
                      ? 'grid-rows-[1fr] opacity-100 mt-5'
                      : 'grid-rows-[0fr] opacity-0 mt-0'
                  }`}
                >
                  <div className="overflow-hidden flex flex-col gap-4">
                    <div className="text-[11px] font-mono text-[#848E9F]">
                      {mode.meta}
                    </div>
                    <p className="text-xs text-[#E5E9F0]/90 leading-relaxed">
                      {mode.description}
                    </p>
                    <ul className="flex flex-col gap-1.5 text-xs text-[#848E9F] border-t border-[#252C3D] pt-3">
                      {mode.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>

                    {mode.id === 'markets' && (
                      <div
                        className="border-t border-[#252C3D] pt-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="text-[11px] text-[#848E9F] mb-2">
                          Starting capital (sets your leaderboard tier)
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {STARTING_TIERS.map((amt) => {
                            const active = selectedStartingCash === amt;
                            return (
                              <button
                                key={amt}
                                type="button"
                                onClick={() => onChangeStartingCash(amt)}
                                className={`py-1.5 text-xs font-mono font-medium rounded border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#2962FF]/20 border-[#2962FF] text-[#E5E9F0]'
                                    : 'bg-[#0E1116] border-[#252C3D] text-[#848E9F] hover:text-[#E5E9F0]'
                                }`}
                              >
                                {formatTierShort(amt)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectMode(mode.id, dontShowAgain);
                      }}
                      style={{ backgroundColor: mode.accent }}
                      className={`mt-1 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-md transition-opacity hover:opacity-90 cursor-pointer ${
                        mode.id === 'legendary' ? 'text-[#0E1116]' : 'text-white'
                      }`}
                    >
                      {mode.cta}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Quiet collapsed affordance */}
                {!isExpanded && (
                  <div className="mt-6 md:mt-auto pt-4 flex items-center justify-between text-[11px] text-[#848E9F] group-hover:text-[#E5E9F0] transition-colors">
                    <span className="font-mono truncate">{mode.meta.split('·')[0].trim()}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 ml-2" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Quiet Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#252C3D] pt-5 text-xs text-[#848E9F]">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="accent-[#2962FF] rounded cursor-pointer"
            />
            <span>Skip intro next time</span>
          </label>
          <span className="font-mono text-[11px]">
            Switch modes anytime from the top bar
          </span>
        </div>
      </div>
    </div>
  );
}
