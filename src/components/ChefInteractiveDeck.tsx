import React, { useState, useEffect } from 'react';
import {
  Flame,
  CheckCircle2,
  XCircle,
  RotateCw,
  ArrowRight,
  SkipForward,
  Check,
  Trophy,
  Utensils,
  Trash2,
  Zap,
  Award,
} from 'lucide-react';
import type {
  ChefInteractiveChallenge,
  ChefFlashcard,
  SaveOrScrapCard,
} from '../data/udemyCourseStructure';
import { audioNarrator } from '../utils/audioNarrator';

const CHEF_PROGRESS_STORAGE_KEY = 'zerowastz_chef_interactive_xp_v1';

export interface ChefInteractiveProgress {
  xp: number;
  streak: number;
  solvedChallengeIds: string[];
  solvedSosIds: string[];
  flippedCardIds: string[];
  checkedShiftMoves: string[];
}

export function loadChefInteractiveProgress(): ChefInteractiveProgress {
  const empty: ChefInteractiveProgress = {
    xp: 0,
    streak: 0,
    solvedChallengeIds: [],
    solvedSosIds: [],
    flippedCardIds: [],
    checkedShiftMoves: [],
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(CHEF_PROGRESS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      xp: typeof parsed?.xp === 'number' ? parsed.xp : 0,
      streak: typeof parsed?.streak === 'number' ? parsed.streak : 0,
      solvedChallengeIds: Array.isArray(parsed?.solvedChallengeIds) ? parsed.solvedChallengeIds : [],
      solvedSosIds: Array.isArray(parsed?.solvedSosIds) ? parsed.solvedSosIds : [],
      flippedCardIds: Array.isArray(parsed?.flippedCardIds) ? parsed.flippedCardIds : [],
      checkedShiftMoves: Array.isArray(parsed?.checkedShiftMoves) ? parsed.checkedShiftMoves : [],
    };
  } catch {
    return empty;
  }
}

export function saveChefInteractiveProgress(state: ChefInteractiveProgress): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CHEF_PROGRESS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function getChefRankInfo(xp: number): {
  title: string;
  nextRank: string;
  nextThreshold: number;
  progressPct: number;
} {
  if (xp < 150) {
    return {
      title: 'Prep Commis',
      nextRank: 'Chef de Partie',
      nextThreshold: 150,
      progressPct: Math.min(100, Math.round((xp / 150) * 100)),
    };
  }
  if (xp < 450) {
    return {
      title: 'Chef de Partie',
      nextRank: 'Sous Chef',
      nextThreshold: 450,
      progressPct: Math.min(100, Math.round(((xp - 150) / 300) * 100)),
    };
  }
  if (xp < 900) {
    return {
      title: 'Sous Chef',
      nextRank: 'Zero-Waste Head Chef',
      nextThreshold: 900,
      progressPct: Math.min(100, Math.round(((xp - 450) / 450) * 100)),
    };
  }
  return {
    title: 'Zero-Waste Head Chef',
    nextRank: 'Master Rank Unlocked',
    nextThreshold: xp,
    progressPct: 100,
  };
}

interface MidVideoChefChallengeOverlayProps {
  challenge: ChefInteractiveChallenge;
  alreadySolved: boolean;
  onComplete: (isCorrect: boolean, xpEarned: number) => void;
  onResume: () => void;
}

export const MidVideoChefChallengeOverlay: React.FC<MidVideoChefChallengeOverlayProps> = ({
  challenge,
  alreadySolved,
  onComplete,
  onResume,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState<boolean>(false);

  useEffect(() => {
    setSelectedIdx(null);
    setSubmitted(false);
  }, [challenge.id]);

  const isCorrect = selectedIdx === challenge.correctIndex;

  const handleChooseOption = (idx: number) => {
    if (submitted) return;
    setSelectedIdx(idx);
    setSubmitted(true);
    const right = idx === challenge.correctIndex;
    audioNarrator.playSound(right ? 'correct' : 'wrong');
    onComplete(right, right && !alreadySolved ? challenge.xpReward : 0);
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className="absolute inset-0 z-30 bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-4 sm:p-6 text-white space-y-4 my-auto">
        {/* Clean unboxed metadata header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <Zap className="w-4 h-4 shrink-0" />
            <span>{challenge.badgeLabel}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-slate-300 font-normal">Mid-Video Chef Challenge</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-emerald-400">+{challenge.xpReward} XP</span>
          </div>
          {!submitted && (
            <button
              type="button"
              onClick={onResume}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Skip</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Scenario & Prompt */}
        <div className="space-y-1.5">
          <p className="text-xs text-slate-400">{challenge.scenarioContext}</p>
          <h3 className="text-sm sm:text-lg font-bold text-white leading-snug">
            {challenge.prompt}
          </h3>
        </div>

        {/* Interactive Options */}
        <div className="space-y-2">
          {challenge.options.map((opt, idx) => {
            const isPicked = selectedIdx === idx;
            const isRightAnswer = idx === challenge.correctIndex;
            let rowStyle =
              'bg-slate-800/80 border-slate-700 text-slate-100 hover:bg-slate-800 hover:border-emerald-400/70';

            if (submitted) {
              if (isRightAnswer) {
                rowStyle = 'bg-emerald-950/90 border-emerald-500 text-emerald-50';
              } else if (isPicked && !isRightAnswer) {
                rowStyle = 'bg-red-950/80 border-red-500 text-red-100';
              } else {
                rowStyle = 'bg-slate-900/50 border-slate-800 text-slate-500';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={submitted}
                onClick={() => handleChooseOption(idx)}
                className={`w-full text-left px-4 py-3 rounded-lg border transition-colors text-xs sm:text-sm font-medium flex items-start gap-3 min-h-[44px] cursor-pointer disabled:cursor-default ${rowStyle}`}
              >
                <span className="font-mono tabular-nums text-xs font-bold mt-0.5 shrink-0 w-5 text-slate-400">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span className="flex-1 leading-snug">{opt}</span>
                {submitted && isRightAnswer && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                )}
                {submitted && isPicked && !isRightAnswer && (
                  <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Instant Chef Verdict & Resume Button */}
        {submitted && (
          <div className="pt-2 space-y-3 border-t border-slate-800">
            <div
              className={`p-3 rounded-lg border text-xs sm:text-sm leading-relaxed flex items-start gap-2.5 ${
                isCorrect
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-100'
                  : 'bg-amber-950/60 border-amber-500/40 text-amber-100'
              }`}
            >
              {isCorrect ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Utensils className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-bold block mb-0.5">
                  {isCorrect ? 'Correct Call' : 'Pass Correction'}
                  {isCorrect && !alreadySolved ? ` · +${challenge.xpReward} XP Earned` : ''}
                </span>
                <span>
                  {isCorrect ? challenge.chefFeedbackRight : challenge.chefFeedbackWrong}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={onResume}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Keep Rolling</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface ChefInteractivePlayPanelProps {
  lectureId: string;
  lectureTitle: string;
  chefHook: string;
  challenges: ChefInteractiveChallenge[];
  flashcards: ChefFlashcard[];
  saveOrScrapDeck: SaveOrScrapCard[];
  tonightShiftMoves: string[];
  progress: ChefInteractiveProgress;
  onUpdateProgress: (updater: (prev: ChefInteractiveProgress) => ChefInteractiveProgress) => void;
  onLaunchChallengeInPlayer: (challenge: ChefInteractiveChallenge) => void;
}

export const ChefInteractivePlayPanel: React.FC<ChefInteractivePlayPanelProps> = ({
  lectureId,
  lectureTitle,
  chefHook,
  challenges,
  flashcards,
  saveOrScrapDeck,
  tonightShiftMoves,
  progress,
  onUpdateProgress,
  onLaunchChallengeInPlayer,
}) => {
  // Save or Scrap game state per lecture
  const [sosIdx, setSosIdx] = useState<number>(0);
  const [sosResults, setSosResults] = useState<Record<string, { picked: 'bank' | 'scrap'; right: boolean }>>({});
  const [flippedIds, setFlippedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setSosIdx(0);
    setSosResults({});
    setFlippedIds(new Set());
  }, [lectureId]);

  const rank = getChefRankInfo(progress.xp);
  const currentSos = saveOrScrapDeck[sosIdx] || saveOrScrapDeck[0];
  const currentSosAnswer = currentSos ? sosResults[currentSos.id] : undefined;
  const allSosDone =
    saveOrScrapDeck.length > 0 && saveOrScrapDeck.every((c) => Boolean(sosResults[c.id]));
  const sosCorrectCount = saveOrScrapDeck.filter((c) => sosResults[c.id]?.right).length;

  const handleSosCall = (choice: 'bank' | 'scrap') => {
    if (!currentSos || currentSosAnswer) return;
    const isRight = choice === currentSos.correctCall;
    audioNarrator.playSound(isRight ? 'correct' : 'wrong');
    setSosResults((prev) => ({
      ...prev,
      [currentSos.id]: { picked: choice, right: isRight },
    }));

    if (isRight) {
      onUpdateProgress((prev) => {
        if (prev.solvedSosIds.includes(currentSos.id)) return prev;
        return {
          ...prev,
          xp: prev.xp + 15,
          streak: prev.streak + 1,
          solvedSosIds: [...prev.solvedSosIds, currentSos.id],
        };
      });
    } else {
      onUpdateProgress((prev) => ({ ...prev, streak: 0 }));
    }
  };

  const handleFlipCard = (cardId: string) => {
    audioNarrator.playSound('click');
    setFlippedIds((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
    onUpdateProgress((prev) => {
      if (prev.flippedCardIds.includes(cardId)) return prev;
      return {
        ...prev,
        xp: prev.xp + 10,
        flippedCardIds: [...prev.flippedCardIds, cardId],
      };
    });
  };

  const handleToggleShiftMove = (moveKey: string) => {
    audioNarrator.playSound('click');
    onUpdateProgress((prev) => {
      const exists = prev.checkedShiftMoves.includes(moveKey);
      if (exists) {
        return {
          ...prev,
          checkedShiftMoves: prev.checkedShiftMoves.filter((k) => k !== moveKey),
        };
      }
      audioNarrator.playSound('correct');
      return {
        ...prev,
        xp: prev.xp + 10,
        checkedShiftMoves: [...prev.checkedShiftMoves, moveKey],
      };
    });
  };

  const primaryChallenge = challenges[0];
  const primaryChallengeDone = primaryChallenge
    ? progress.solvedChallengeIds.includes(primaryChallenge.id)
    : false;

  return (
    <div className="space-y-8 max-w-4xl">
      {/* 1. Chef Rank & Kitchen Momentum Strip (Zero-pill clean typography) */}
      <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-emerald-700">{rank.title}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums font-bold text-slate-900">{progress.xp} Kitchen XP</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-700 font-semibold">
              <Flame className="w-3.5 h-3.5" />
              {progress.streak} Streak
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900">
            Interactive Line Drills — {lectureTitle}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">{chefHook}</p>
        </div>

        <div className="sm:w-52 shrink-0 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono tabular-nums">
            <span>Next: {rank.nextRank}</span>
            <span>{rank.progressPct}%</span>
          </div>
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-300"
              style={{ width: `${rank.progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. Quick-Launch Mid-Video Chef's Call */}
      {primaryChallenge && (
        <div className="p-5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-900">{primaryChallenge.badgeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">+{primaryChallenge.xpReward} XP</span>
              <span aria-hidden="true">·</span>
              <span className={primaryChallengeDone ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                {primaryChallengeDone ? 'Completed' : 'Ready to Play'}
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-900 leading-snug">
              {primaryChallenge.prompt}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onLaunchChallengeInPlayer(primaryChallenge)}
            className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>{primaryChallengeDone ? 'Replay Challenge' : 'Play Chef Call'}</span>
          </button>
        </div>
      )}

      {/* 3. Rapid-Fire Game: Save It or Scrap It? */}
      {currentSos && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm sm:text-base font-bold text-slate-900">
                Save It or Scrap It? (30-Second Prep Drill)
              </h4>
              <p className="text-xs text-slate-500">
                Make the instant call on real prep-line items from this lesson (+15 XP each).
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
              Card {sosIdx + 1} of {saveOrScrapDeck.length}
            </span>
          </div>

          <div className="p-5 sm:p-6 rounded-xl border border-slate-200 bg-white space-y-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 block">
                On Your Prep Table Right Now
              </span>
              <h5 className="text-base sm:text-lg font-bold text-slate-900">
                {currentSos.itemName}
              </h5>
              <p className="text-sm text-slate-600 leading-relaxed">
                {currentSos.kitchenSituation}
              </p>
            </div>

            {!currentSosAnswer ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleSosCall('bank')}
                  className="px-4 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px]"
                >
                  <Utensils className="w-4 h-4" />
                  <span>Bank It (Upcycle)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSosCall('scrap')}
                  className="px-4 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px]"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Scrap / Compost</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div
                  className={`p-3.5 rounded-lg border text-xs sm:text-sm leading-relaxed flex items-start gap-2.5 ${
                    currentSosAnswer.right
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  {currentSosAnswer.right ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="font-bold block mb-0.5">
                      {currentSosAnswer.right ? 'Right Call! (+15 XP)' : 'Check Kitchen Safety & Yield'}
                    </span>
                    <span>{currentSos.chefVerdict}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  {allSosDone ? (
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                      <Trophy className="w-4 h-4 text-amber-600" />
                      <span className="font-mono tabular-nums">
                        Round Complete: {sosCorrectCount}/{saveOrScrapDeck.length} Correct
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">Ready for the next prep item</span>
                  )}

                  {sosIdx < saveOrScrapDeck.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setSosIdx((i) => i + 1)}
                      className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Next Card</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSosIdx(0);
                        setSosResults({});
                      }}
                      className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Play Again</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. Tap-to-Flip Kitchen Rule Flashcards */}
      {flashcards.length > 0 && (
        <section className="space-y-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-slate-900">
              Tap-to-Flip Kitchen Cards
            </h4>
            <p className="text-xs text-slate-500">
              Tap any card to reveal the exact formula, spec, or chef shortcut (+10 XP per card).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {flashcards.map((card) => {
              const isFlipped = flippedIds.has(card.id);
              const isMastered = progress.flippedCardIds.includes(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleFlipCard(card.id)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between min-h-[168px] ${
                    isFlipped
                      ? 'bg-slate-900 text-white border-slate-800 shadow-sm'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className={isFlipped ? 'text-emerald-400' : 'text-emerald-700'}>
                        {card.frontTag}
                      </span>
                      <span className={isFlipped ? 'text-slate-400' : 'text-slate-400'}>
                        {isFlipped ? 'Answer' : isMastered ? 'Reviewed' : 'Tap to flip'}
                      </span>
                    </div>

                    {!isFlipped ? (
                      <p className="text-sm font-bold leading-snug text-slate-900">
                        {card.frontPrompt}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-sm font-bold leading-snug text-white">
                          {card.backAnswer}
                        </p>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Tip: {card.proTip}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 mt-3 border-t border-current/10 flex items-center justify-between text-[11px] opacity-75">
                    <span>{isFlipped ? 'Tap to see question' : 'Reveal chef spec'}</span>
                    <RotateCw className="w-3 h-3" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. Tonight's Shift Moves (3-Tap Action Checklist) */}
      {tonightShiftMoves.length > 0 && (
        <section className="space-y-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-slate-900">
              Tonight&apos;s 60-Second Shift Moves
            </h4>
            <p className="text-xs text-slate-500">
              Check off each action as you apply this micro-lesson in your kitchen (+10 XP each).
            </p>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
            {tonightShiftMoves.map((move, idx) => {
              const moveKey = `${lectureId}-move-${idx}`;
              const checked = progress.checkedShiftMoves.includes(moveKey);
              return (
                <button
                  key={moveKey}
                  type="button"
                  onClick={() => handleToggleShiftMove(moveKey)}
                  className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                    checked ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center shrink-0 border transition-colors ${
                      checked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-3" />
                  </span>
                  <span
                    className={`text-xs sm:text-sm leading-relaxed flex-1 ${
                      checked ? 'text-emerald-950 font-semibold line-through decoration-emerald-500/60' : 'text-slate-800'
                    }`}
                  >
                    {move}
                  </span>
                  {checked && (
                    <Award className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
