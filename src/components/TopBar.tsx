import { useState, useRef, useEffect } from 'react';
import { User } from 'firebase/auth';
import { ChevronDown, Compass, LogOut, RotateCcw, User as UserIcon, Check, X } from 'lucide-react';
import { AppView, TraderProfile } from '../types/trading';
import { STARTING_TIERS, formatINR, formatTierShort } from '../utils/format';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  user: User | null;
  profile: TraderProfile | null;
  totalEquity: number;
  activeAlertCount: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenIntro?: () => void;
  onUpdateHandle: (nextName: string) => Promise<void>;
  onResetPortfolio: (nextStartingCash: number) => Promise<void>;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'markets', label: 'Seasoned' },
  { id: 'game', label: 'Game' },
  { id: 'legendary', label: 'Legendary' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'leaderboard', label: 'Leaderboard' },
];

export function TopBar({
  activeView,
  onChangeView,
  user,
  profile,
  totalEquity,
  activeAlertCount,
  onSignIn,
  onSignOut,
  onOpenIntro,
  onUpdateHandle,
  onResetPortfolio,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [draftStartingCash, setDraftStartingCash] = useState<number>(profile?.startingCash ?? 100000);
  const [saving, setSaving] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setEditingName(false);
        setConfirmReset(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSaveName = async () => {
    if (!draftName.trim()) return;
    setSaving(true);
    try {
      await onUpdateHandle(draftName);
      setEditingName(false);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      await onResetPortfolio(draftStartingCash);
      setConfirmReset(false);
      setMenuOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <header className="h-14 px-4 lg:px-6 bg-[#131722] border-b border-[#252C3D] flex items-center justify-between gap-4 lg:gap-8 shrink-0 z-30">
      {/* Zone 1: Single-line Brand Wordmark */}
      <button
        type="button"
        onClick={() => onChangeView('markets')}
        className="text-lg font-bold tracking-tight text-[#E5E9F0] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2962FF] rounded-sm"
      >
        DalalDesk
      </button>

      {/* Zone 2: Clean Single-Line Nav Links */}
      <nav className="flex items-center gap-4 lg:gap-7 overflow-x-auto no-scrollbar">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`relative h-14 flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none ${
                isActive ? 'text-[#E5E9F0]' : 'text-[#848E9F] hover:text-[#E5E9F0]'
              }`}
            >
              {item.label}
              {item.id === 'alerts' && activeAlertCount > 0 && (
                <span className="ml-1.5 text-xs font-mono tabular-nums text-[#F59E0B]">
                  {activeAlertCount}
                </span>
              )}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2962FF]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="relative shrink-0" ref={menuRef}>
        {!user ? (
          <button
            type="button"
            onClick={onSignIn}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#2962FF] hover:bg-[#1E53E5] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2962FF]/70"
          >
            Sign In
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-md border border-[#252C3D] hover:bg-[#1E2433] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2962FF]"
          >
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={profile?.displayName || 'Account'}
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-full object-cover bg-[#1E2433]"
              />
            ) : (
              <span className="w-6 h-6 rounded-full bg-[#2962FF]/20 text-[#2962FF] flex items-center justify-center">
                <UserIcon className="w-3.5 h-3.5" />
              </span>
            )}
            <span className="text-xs font-mono font-semibold tabular-nums text-[#E5E9F0]">
              {formatINR(totalEquity, { decimals: 0 })}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#848E9F]" />
          </button>
        )}

        {user && menuOpen && (
          <div className="absolute right-0 mt-2 w-72 bg-[#171C28] border border-[#252C3D] rounded-md shadow-xl shadow-black/50 p-3 z-50">
            <div className="pb-3 border-b border-[#252C3D]">
              {!editingName ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#E5E9F0] truncate">
                      {profile?.displayName || user.displayName || 'Trader'}
                    </div>
                    <div className="text-xs text-[#848E9F] font-mono tabular-nums mt-0.5">
                      Cash {formatINR(profile?.cash ?? 100000)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profile?.displayName || user.displayName || '');
                      setEditingName(true);
                    }}
                    className="text-xs text-[#2962FF] hover:text-[#6B93FF] font-medium whitespace-nowrap cursor-pointer"
                  >
                    Rename
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    maxLength={32}
                    placeholder="Trader handle"
                    className="flex-1 min-w-0 bg-[#0E1116] border border-[#252C3D] rounded px-2.5 py-1.5 text-xs text-[#E5E9F0] focus:outline-none focus:border-[#2962FF]"
                    autoFocus
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveName}
                    className="p-1.5 bg-[#089981] hover:bg-[#07826E] text-white rounded cursor-pointer"
                    aria-label="Save name"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    className="p-1.5 bg-[#1E2433] hover:bg-[#2A3244] text-[#848E9F] rounded cursor-pointer"
                    aria-label="Cancel rename"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="pt-2 flex flex-col gap-1">
              {onOpenIntro && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenIntro();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 text-xs text-[#E5E9F0] hover:bg-[#1E2433] rounded transition-colors cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-[#2962FF]" />
                  Mode Introduction
                </button>
              )}
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    setDraftStartingCash(profile?.startingCash ?? 100000);
                    setConfirmReset(true);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 text-xs text-[#E5E9F0] hover:bg-[#1E2433] rounded transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#F59E0B]" />
                  Reset portfolio
                </button>
              ) : (
                <div className="p-2.5 bg-[#0E1116] border border-[#F59E0B]/40 rounded">
                  <p className="text-xs text-[#E5E9F0] mb-2">
                    Clears holdings &amp; open orders. Pick starting tier:
                  </p>
                  <div className="grid grid-cols-4 gap-1 mb-2.5">
                    {STARTING_TIERS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setDraftStartingCash(amt)}
                        className={`py-1 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                          draftStartingCash === amt
                            ? 'bg-[#2962FF]/20 border-[#2962FF] text-[#E5E9F0]'
                            : 'bg-[#131722] border-[#252C3D] text-[#848E9F] hover:text-[#E5E9F0]'
                        }`}
                      >
                        {formatTierShort(amt)}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleReset}
                      className="flex-1 py-1.5 text-xs font-medium bg-[#F23645] hover:bg-[#DC2626] text-white rounded cursor-pointer disabled:opacity-50"
                    >
                      Reset to {formatTierShort(draftStartingCash)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 py-1.5 text-xs font-medium bg-[#1E2433] text-[#E5E9F0] rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSignOut();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs text-[#F23645] hover:bg-[#1E2433] rounded transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
