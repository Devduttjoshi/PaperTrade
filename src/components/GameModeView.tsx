import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Lock,
  RotateCcw,
  Target,
  Unlock,
  XCircle,
} from 'lucide-react';
import { SCREENER_LEVELS, ScreenerLevel } from '../data/screenerLevels';

interface GameProgress {
  xp: number;
  streak: number;
  bestStreak: number;
  completedChallenges: string[];
  completedLevels: number[];
  sandboxUnlocked: boolean;
}

const STORAGE_KEY = 'dalaldesk_screener_academy_v1';

const DEFAULT_PROGRESS: GameProgress = {
  xp: 0,
  streak: 0,
  bestStreak: 0,
  completedChallenges: [],
  completedLevels: [],
  sandboxUnlocked: false,
};

function loadProgress(): GameProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      xp: Number(parsed.xp) || 0,
      streak: Number(parsed.streak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      completedChallenges: Array.isArray(parsed.completedChallenges) ? parsed.completedChallenges : [],
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      sandboxUnlocked: Boolean(parsed.sandboxUnlocked),
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function GameModeView() {
  const [progress, setProgress] = useState<GameProgress>(loadProgress);
  const [selectedLevelId, setSelectedLevelId] = useState<number>(1);
  const [levelTab, setLevelTab] = useState<'learn' | 'play'>('learn');
  const [challengeIdx, setChallengeIdx] = useState<number>(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues
    }
  }, [progress]);

  const currentLevel: ScreenerLevel = useMemo(
    () => SCREENER_LEVELS.find((l) => l.id === selectedLevelId) ?? SCREENER_LEVELS[0],
    [selectedLevelId]
  );

  const isLevelUnlocked = (levelId: number): boolean => {
    if (progress.sandboxUnlocked || levelId === 1) return true;
    return progress.completedLevels.includes(levelId - 1);
  };

  const challenge = currentLevel.challenges[challengeIdx] ?? currentLevel.challenges[0];
  const isAnswered = pickedOption !== null;
  const isCorrect = isAnswered && pickedOption === challenge.correctIndex;

  const totalChallenges = useMemo(
    () => SCREENER_LEVELS.reduce((acc, lvl) => acc + lvl.challenges.length, 0),
    []
  );

  const rankTitle =
    progress.xp >= 1200
      ? 'Fund Manager'
      : progress.xp >= 750
      ? 'Equity Analyst'
      : progress.xp >= 350
      ? 'Value Scout'
      : 'Apprentice';

  const handleSelectLevel = (levelId: number) => {
    if (!isLevelUnlocked(levelId)) return;
    setSelectedLevelId(levelId);
    setChallengeIdx(0);
    setPickedOption(null);
    setShowHint(false);
    setLevelTab('learn');
  };

  const handleAnswer = (optIdx: number) => {
    if (pickedOption !== null) return;
    setPickedOption(optIdx);

    const correct = optIdx === challenge.correctIndex;
    setProgress((prev) => {
      const alreadyDone = prev.completedChallenges.includes(challenge.id);
      const nextStreak = correct ? prev.streak + 1 : 0;
      const nextBestStreak = Math.max(prev.bestStreak, nextStreak);
      const nextCompletedChallenges =
        correct && !alreadyDone
          ? [...prev.completedChallenges, challenge.id]
          : prev.completedChallenges;

      const allLevelDone = currentLevel.challenges.every((c) =>
        nextCompletedChallenges.includes(c.id)
      );
      const nextCompletedLevels =
        allLevelDone && !prev.completedLevels.includes(currentLevel.id)
          ? [...prev.completedLevels, currentLevel.id]
          : prev.completedLevels;

      const xpGain = correct && !alreadyDone ? Math.round(currentLevel.xpReward / currentLevel.challenges.length) + (nextStreak >= 3 ? 15 : 0) : 0;

      return {
        ...prev,
        xp: prev.xp + xpGain,
        streak: nextStreak,
        bestStreak: nextBestStreak,
        completedChallenges: nextCompletedChallenges,
        completedLevels: nextCompletedLevels,
      };
    });
  };

  const handleNextChallenge = () => {
    if (challengeIdx < currentLevel.challenges.length - 1) {
      setChallengeIdx((i) => i + 1);
      setPickedOption(null);
      setShowHint(false);
    } else if (currentLevel.id < SCREENER_LEVELS.length) {
      const nextLvl = currentLevel.id + 1;
      setSelectedLevelId(nextLvl);
      setChallengeIdx(0);
      setPickedOption(null);
      setShowHint(false);
      setLevelTab('learn');
    }
  };

  const handleResetProgress = () => {
    setProgress(DEFAULT_PROGRESS);
    setSelectedLevelId(1);
    setChallengeIdx(0);
    setPickedOption(null);
    setShowHint(false);
    setLevelTab('learn');
  };

  return (
    <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden bg-[#0E1116]">
      {/* Left Roadmap Rail */}
      <aside className="w-full lg:w-[276px] shrink-0 bg-[#131722] border-b lg:border-b-0 lg:border-r border-[#252C3D] flex flex-col min-h-0">
        <div className="p-4 border-b border-[#252C3D]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#E5E9F0]">Screener Academy</span>
            <span className="text-[11px] font-mono text-[#F59E0B]">{rankTitle}</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
            <div>
              <div className="text-[10px] font-sans text-[#848E9F]">XP</div>
              <div className="text-[#E5E9F0] font-semibold">{progress.xp}</div>
            </div>
            <div>
              <div className="text-[10px] font-sans text-[#848E9F]">Solved</div>
              <div className="text-[#E5E9F0] font-semibold">
                {progress.completedChallenges.length}/{totalChallenges}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-sans text-[#848E9F]">Best Streak</div>
              <div className="text-[#089981] font-semibold">{progress.bestStreak}</div>
            </div>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-[#0E1116] overflow-hidden">
            <div
              className="h-full bg-[#2962FF] transition-all duration-300"
              style={{ width: `${Math.min(100, (progress.completedChallenges.length / totalChallenges) * 100)}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() =>
                setProgress((prev) => ({ ...prev, sandboxUnlocked: !prev.sandboxUnlocked }))
              }
              className="inline-flex items-center gap-1 text-[#848E9F] hover:text-[#E5E9F0] cursor-pointer"
            >
              {progress.sandboxUnlocked ? (
                <>
                  <Unlock className="w-3 h-3 text-[#089981]" /> All levels unlocked
                </>
              ) : (
                <>
                  <Unlock className="w-3 h-3" /> Unlock all levels
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleResetProgress}
              className="inline-flex items-center gap-1 text-[#848E9F] hover:text-[#F23645] cursor-pointer"
              title="Reset game progress"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        </div>

        {/* Levels List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#252C3D]/60 max-h-[240px] lg:max-h-none">
          {SCREENER_LEVELS.map((lvl) => {
            const unlocked = isLevelUnlocked(lvl.id);
            const completed = progress.completedLevels.includes(lvl.id);
            const solvedCount = lvl.challenges.filter((c) =>
              progress.completedChallenges.includes(c.id)
            ).length;
            const active = lvl.id === selectedLevelId;

            return (
              <button
                key={lvl.id}
                type="button"
                disabled={!unlocked}
                onClick={() => handleSelectLevel(lvl.id)}
                className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                  active
                    ? 'bg-[#1E2433]'
                    : unlocked
                    ? 'hover:bg-[#171C28] cursor-pointer'
                    : 'opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {completed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#089981]" />
                  ) : unlocked ? (
                    <span className="w-4 h-4 rounded-full border border-[#2962FF] text-[10px] font-mono text-[#60A5FA] flex items-center justify-center">
                      {lvl.id}
                    </span>
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#848E9F]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#E5E9F0] truncate">
                    {lvl.title}
                  </div>
                  <div className="text-[11px] text-[#848E9F] mt-0.5 flex items-center gap-1.5 font-mono tabular-nums">
                    <span className="font-sans">{lvl.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {solvedCount}/{lvl.challenges.length}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#F59E0B]">{lvl.xpReward} XP</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Level Content */}
      <section className="flex-1 overflow-y-auto min-w-0">
        <div className="max-w-[1040px] mx-auto px-4 lg:px-8 py-6 flex flex-col gap-6">
          {/* Level Header */}
          <div className="border-b border-[#252C3D] pb-5">
            <div className="text-xs text-[#848E9F] flex items-center gap-2 mb-1.5">
              <span>Level {currentLevel.id} of {SCREENER_LEVELS.length}</span>
              <span aria-hidden="true">·</span>
              <span>{currentLevel.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#F59E0B]">{currentLevel.xpReward} XP</span>
            </div>
            <h1 className="text-2xl font-bold text-[#E5E9F0] tracking-tight">
              {currentLevel.title}
            </h1>
            <p className="text-sm text-[#848E9F] mt-2 max-w-3xl leading-relaxed">
              {currentLevel.summary}
            </p>

            {/* Sub-Tabs */}
            <div className="mt-5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLevelTab('learn')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  levelTab === 'learn'
                    ? 'bg-[#2962FF] text-white'
                    : 'bg-[#131722] border border-[#252C3D] text-[#848E9F] hover:text-[#E5E9F0]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Parameters &amp; Example Stocks
              </button>
              <button
                type="button"
                onClick={() => setLevelTab('play')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  levelTab === 'play'
                    ? 'bg-[#2962FF] text-white'
                    : 'bg-[#131722] border border-[#252C3D] text-[#848E9F] hover:text-[#E5E9F0]'
                }`}
              >
                <Target className="w-3.5 h-3.5" />
                Play Challenges ({currentLevel.challenges.length})
              </button>
            </div>
          </div>

          {levelTab === 'learn' ? (
            <div className="flex flex-col gap-6">
              {/* Parameters Guide */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {currentLevel.parameters.map((param) => (
                  <div
                    key={param.name}
                    className="border border-[#252C3D] bg-[#131722] rounded-md p-4 flex flex-col gap-2"
                  >
                    <h2 className="text-sm font-semibold text-[#E5E9F0]">{param.name}</h2>
                    <div className="font-mono text-[11px] text-[#60A5FA]">{param.formula}</div>
                    <div className="text-[11px] text-[#089981]">
                      Target: {param.idealRange}
                    </div>
                    <p className="text-xs text-[#848E9F] leading-relaxed mt-1">{param.meaning}</p>
                  </div>
                ))}
              </div>

              {/* Example NSE Stocks Screener Table */}
              <div className="border border-[#252C3D] bg-[#131722] rounded-md overflow-hidden">
                <div className="px-4 py-3 border-b border-[#252C3D] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#E5E9F0]">
                    Example NSE Stock Profiles
                  </span>
                  <span className="text-[11px] text-[#848E9F]">
                    Educational snapshot of key fundamental ratios
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-[#171C28] text-[#848E9F] border-b border-[#252C3D]">
                      <tr>
                        <th className="text-left font-medium px-4 py-2.5">Company</th>
                        {currentLevel.exampleColumns.map((col) => (
                          <th key={col} className="text-right font-medium px-3 py-2.5 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                        <th className="text-left font-medium px-4 py-2.5">Takeaway</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#252C3D]/60 font-mono tabular-nums">
                      {currentLevel.examples.map((ex) => (
                        <tr key={ex.symbol} className="hover:bg-[#171C28]">
                          <td className="px-4 py-3 text-left">
                            <div className="font-semibold text-[#E5E9F0]">{ex.symbol}</div>
                            <div className="text-[11px] font-sans text-[#848E9F]">
                              {ex.name} · {ex.sector}
                            </div>
                          </td>
                          {currentLevel.exampleColumns.map((col) => (
                            <td key={col} className="px-3 py-3 text-right text-[#E5E9F0] whitespace-nowrap">
                              {ex.metrics[col] ?? '—'}
                            </td>
                          ))}
                          <td className="px-4 py-3 text-left font-sans text-[#848E9F] max-w-[260px]">
                            {ex.note}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setLevelTab('play')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#089981] hover:bg-[#07826E] text-white rounded-md transition-colors cursor-pointer"
                >
                  Start Level {currentLevel.id} Challenges
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* Challenge Arena */
            <div className="flex flex-col gap-5">
              {/* Challenge step pills */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5">
                  {currentLevel.challenges.map((c, idx) => {
                    const done = progress.completedChallenges.includes(c.id);
                    const isCurr = idx === challengeIdx;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setChallengeIdx(idx);
                          setPickedOption(null);
                          setShowHint(false);
                        }}
                        className={`px-3 py-1 text-xs font-mono rounded border transition-colors cursor-pointer ${
                          isCurr
                            ? 'bg-[#2962FF] border-[#2962FF] text-white'
                            : done
                            ? 'bg-[#089981]/15 border-[#089981]/40 text-[#089981]'
                            : 'bg-[#131722] border-[#252C3D] text-[#848E9F]'
                        }`}
                      >
                        Q{idx + 1}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs text-[#F59E0B] hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {showHint ? 'Hide hint' : 'Need a hint?'}
                </button>
              </div>

              <div className="border border-[#252C3D] bg-[#131722] rounded-md p-5">
                <h2 className="text-base font-semibold text-[#E5E9F0] leading-snug">
                  {challenge.prompt}
                </h2>
                {showHint && (
                  <p className="mt-2.5 text-xs text-[#F59E0B] bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded px-3 py-2">
                    Hint: {challenge.hint}
                  </p>
                )}

                <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                  {challenge.options.map((opt, idx) => {
                    const selected = pickedOption === idx;
                    const rightOpt = idx === challenge.correctIndex;

                    let borderStyle = 'border-[#252C3D] hover:border-[#2962FF]';
                    if (isAnswered) {
                      if (rightOpt) borderStyle = 'border-[#089981] bg-[#089981]/10';
                      else if (selected) borderStyle = 'border-[#F23645] bg-[#F23645]/10';
                      else borderStyle = 'border-[#252C3D]/60 opacity-65';
                    }

                    return (
                      <button
                        key={opt.symbol}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleAnswer(idx)}
                        className={`text-left border rounded-md p-4 bg-[#0E1116] flex flex-col gap-3 transition-colors ${borderStyle} ${
                          isAnswered ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-mono text-xs font-bold text-[#E5E9F0]">
                              {opt.symbol}
                            </div>
                            <div className="text-xs text-[#848E9F] mt-0.5 truncate">
                              {opt.name}
                            </div>
                          </div>
                          {isAnswered && rightOpt && (
                            <CheckCircle2 className="w-4 h-4 text-[#089981] shrink-0" />
                          )}
                          {isAnswered && selected && !rightOpt && (
                            <XCircle className="w-4 h-4 text-[#F23645] shrink-0" />
                          )}
                        </div>

                        <div className="border-t border-[#252C3D] pt-2.5 flex flex-col gap-1.5 text-xs">
                          {Object.entries(opt.metrics).map(([k, v]) => (
                            <div key={k} className="flex items-center justify-between gap-2">
                              <span className="text-[#848E9F]">{k}</span>
                              <span className="font-mono tabular-nums font-medium text-[#E5E9F0]">
                                {v}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="mt-auto pt-2 text-[11px] text-[#848E9F] border-t border-[#252C3D]/50">
                          {opt.note}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div
                    className={`mt-5 p-4 rounded-md border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isCorrect
                        ? 'bg-[#089981]/10 border-[#089981]/40'
                        : 'bg-[#F23645]/10 border-[#F23645]/40'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {isCorrect ? (
                        <Award className="w-5 h-5 text-[#089981] shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-[#F23645] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="text-sm font-semibold text-[#E5E9F0]">
                          {isCorrect ? 'Correct analysis!' : 'Not quite — review the signal below'}
                        </div>
                        <p className="text-xs text-[#E5E9F0]/90 mt-1 leading-relaxed">
                          {challenge.explanation}
                        </p>
                      </div>
                    </div>

                    {!(currentLevel.id === SCREENER_LEVELS.length && challengeIdx === currentLevel.challenges.length - 1) && (
                      <button
                        type="button"
                        onClick={handleNextChallenge}
                        className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded cursor-pointer"
                      >
                        {challengeIdx < currentLevel.challenges.length - 1
                          ? 'Next Question'
                          : `Unlock Level ${currentLevel.id + 1}`}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
