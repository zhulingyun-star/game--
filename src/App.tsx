import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { AllocateScreen } from './components/AllocateScreen';
import { LifePlayScreen } from './components/LifePlayScreen';
import { PauseModal } from './components/PauseModal';
import { SummaryScreen } from './components/SummaryScreen';
import { TalentDrawScreen } from './components/TalentDrawScreen';
import { UtilityBar } from './components/UtilityBar';
import { EVENTS, TALENTS } from './game/data';
import {
  applyChoiceOption,
  buildLifeSummary,
  computeDrawOddsBoost,
  CORE_STAT_KEYS,
  createInitialSimulation,
  createRandomAllocation,
  detectActiveSynergies,
  drawTenTalents,
  getTotalAllocationPoints,
  loadProgress,
  MAX_STAT_ALLOC,
  resolveTalentEvolutions,
  saveProgress,
  stepOneYear,
} from './game/engine';
import {
  ChoiceOption,
  CoreStatKey,
  GamePhase,
  LifeRunSummary,
  PersistedProgress,
  SimulationState,
  Talent,
  TalentEvolution,
  ViewMode,
} from './game/types';
import { soundFX } from './utils/audio';

export default function App() {
  const [progress, setProgress] = useState<PersistedProgress>(() => {
    const p = loadProgress();
    soundFX.muted = p.muted;
    return p;
  });

  const oddsBoost = useMemo(() => computeDrawOddsBoost(progress), [progress]);

  const lockedTalent = useMemo(
    () => TALENTS.find((t) => t.id === progress.lockedTalentId) ?? null,
    [progress.lockedTalentId]
  );

  // 无首页，直接进入十连抽天赋！
  const [phase, setPhase] = useState<GamePhase>('TALENT_DRAW');
  const [drawnTalents, setDrawnTalents] = useState<Talent[]>(() =>
    drawTenTalents(TALENTS, lockedTalent, Math.random, oddsBoost)
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    lockedTalent ? [lockedTalent.id] : []
  );

  // 进入配点页后的有效天赋（包含盲盒进化结果，如 阴间福袋 ↘ 时光倒流）
  const [effectiveTalents, setEffectiveTalents] = useState<Talent[]>([]);
  const [evolutions, setEvolutions] = useState<TalentEvolution[]>([]);
  const [allocation, setAllocation] = useState<Record<CoreStatKey, number>>({
    CHR: 5,
    INT: 5,
    STR: 5,
    MNY: 5,
    LCK: 5,
  });

  const [sim, setSim] = useState<SimulationState | null>(null);
  const [summary, setSummary] = useState<LifeRunSummary | null>(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const [speed, setSpeed] = useState<1 | 2>(1);

  const [toastText, setToastText] = useState<string | null>(null);
  const [toastKey, setToastKey] = useState(0);

  const [codexOpen, setCodexOpen] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.innerHeight <= 580 ? 'card' : 'full'
  );

  const anyModalOpen = codexOpen || pauseOpen;

  const persistProgress = useCallback((next: PersistedProgress) => {
    setProgress(next);
    saveProgress(next);
  }, []);

  // 记录见到过的天赋（用于计算真实爆率与收集率）
  const recordSeenTalents = useCallback(
    (talents: Talent[]) => {
      setProgress((prev) => {
        const set = new Set(prev.seenTalentIdsAll);
        let changed = false;
        for (const t of talents) {
          if (!set.has(t.id)) {
            set.add(t.id);
            changed = true;
          }
        }
        if (!changed) return prev;
        const next = { ...prev, seenTalentIdsAll: Array.from(set) };
        saveProgress(next);
        return next;
      });
    },
    []
  );

  useEffect(() => {
    recordSeenTalents(drawnTalents);
  }, [drawnTalents, recordSeenTalents]);

  // 同步 body 状态方便辅助检查
  useEffect(() => {
    document.body.dataset.state =
      phase === 'SUMMARY' ? 'gameover' : pauseOpen ? 'paused' : 'playing';
  }, [phase, pauseOpen]);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    setToastKey((n) => n + 1);
  }, []);

  const totalPoints = useMemo(
    () => getTotalAllocationPoints(effectiveTalents),
    [effectiveTalents]
  );
  const activeSynergies = useMemo(
    () => detectActiveSynergies(effectiveTalents),
    [effectiveTalents]
  );

  // 结束一局时自动结算并写入持久化（结局图鉴 / 成就 / 事件收集率 / 历史）
  const finalizeSummary = useCallback(
    (endedState: SimulationState) => {
      const built = buildLifeSummary(endedState, progress.unlockedAchievements);
      setSummary(built);
      soundFX.roastEnding(built.isHiddenEnding);

      const nextAch = Array.from(
        new Set([...progress.unlockedAchievements, ...built.newAchievementIds])
      );
      const nextEndings = Array.from(
        new Set([...progress.unlockedEndings, built.endingId])
      );
      const nextEvents = Array.from(
        new Set([...progress.seenEventIdsAll, ...Array.from(endedState.seenEventIds)])
      );
      const nextTalents = Array.from(
        new Set([...progress.seenTalentIdsAll, ...endedState.selectedTalents.map((t) => t.id)])
      );

      persistProgress({
        ...progress,
        totalLives: progress.totalLives + 1,
        bestScore: Math.max(progress.bestScore, built.score),
        bestAge: Math.max(progress.bestAge, built.age),
        unlockedAchievements: nextAch,
        unlockedEndings: nextEndings,
        seenEventIdsAll: nextEvents,
        seenTalentIdsAll: nextTalents,
        history: [built, ...progress.history].slice(0, 20),
      });
    },
    [progress, persistProgress]
  );

  const handleToggleViewMode = useCallback(() => {
    soundFX.click();
    setViewMode((prev) => {
      const next: ViewMode = prev === 'card' ? 'full' : 'card';
      if (typeof document !== 'undefined') {
        try {
          if (next === 'full' && !document.fullscreenElement) {
            document.documentElement.requestFullscreen?.().catch(() => {});
          } else if (next === 'card' && document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
        } catch {
          // 某些内嵌浏览器环境禁用 Fullscreen API，仅切换应用内小窗/全屏布局即可
        }
      }
      return next;
    });
  }, []);

  const handleReroll = useCallback(() => {
    const next = drawTenTalents(TALENTS, lockedTalent, Math.random, oddsBoost);
    if (next.some((t) => t.rarity === 4)) soundFX.redTalent();
    else soundFX.reroll();
    setDrawnTalents(next);
    setSelectedIds(lockedTalent ? [lockedTalent.id] : []);
  }, [lockedTalent, oddsBoost]);

  const handleToggleTalent = useCallback((id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        soundFX.deselect();
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 3) return prev;
      const target = drawnTalents.find((t) => t.id === id);
      if (target?.rarity === 4) soundFX.redTalent();
      else soundFX.select();
      return [...prev, id];
    });
  }, [drawnTalents]);

  const handleRandomPick = useCallback(() => {
    soundFX.reroll();
    const locked = lockedTalent && drawnTalents.some((t) => t.id === lockedTalent.id) ? [lockedTalent.id] : [];
    const rest = drawnTalents
      .filter((t) => !locked.includes(t.id))
      .sort(() => Math.random() - 0.5)
      .slice(0, 3 - locked.length)
      .map((t) => t.id);
    setSelectedIds([...locked, ...rest]);
  }, [drawnTalents, lockedTalent]);

  const handleConfirmTalents = useCallback(() => {
    if (selectedIds.length !== 3) return;
    soundFX.breakthrough();
    const picked = drawnTalents.filter((t) => selectedIds.includes(t.id));
    const { effectiveTalents: eff, evolutions: evos } = resolveTalentEvolutions(picked, TALENTS);
    setEffectiveTalents(eff);
    setEvolutions(evos);
    recordSeenTalents(eff);
    const pts = getTotalAllocationPoints(eff);
    setAllocation(createRandomAllocation(pts));
    setPhase('ALLOCATE');
  }, [selectedIds, drawnTalents, recordSeenTalents]);

  const handleChangeStat = useCallback(
    (key: CoreStatKey, delta: number) => {
      setAllocation((prev) => {
        const used = CORE_STAT_KEYS.reduce((s, k) => s + prev[k], 0);
        const rem = totalPoints - used;
        const nextVal = prev[key] + delta;
        if (nextVal < 0 || nextVal > MAX_STAT_ALLOC) return prev;
        if (delta > 0 && rem <= 0) return prev;
        soundFX.tick();
        return { ...prev, [key]: nextVal };
      });
    },
    [totalPoints]
  );

  const handleStartLife = useCallback(() => {
    soundFX.breakthrough();
    const init = createInitialSimulation(
      effectiveTalents,
      allocation,
      drawnTalents.map((t) => t.rarity),
      evolutions
    );
    const first = stepOneYear(init, EVENTS);
    setSim(first);
    setSummary(null);
    setAutoPlay(false);
    setPauseOpen(false);
    if (first.lastMechanicToast) showToast(first.lastMechanicToast);
    else setToastText(null);
    setPhase('SIMULATING');
  }, [effectiveTalents, allocation, drawnTalents, evolutions, showToast]);

  const simRef = useRef(sim);
  simRef.current = sim;

  const handleStepYear = useCallback(() => {
    const prev = simRef.current;
    if (!prev || prev.ended || prev.pendingChoice) return;
    const next = stepOneYear(prev, EVENTS);
    simRef.current = next;
    setSim(next);
    if (next.pendingChoice) {
      setAutoPlay(false);
      soundFX.choiceOpen();
    } else if (next.lastToastTone === 'shock') {
      soundFX.zap();
    } else if (next.rewindUsed !== prev.rewindUsed || next.reviveCount > prev.reviveCount) {
      soundFX.revive();
    } else if (next.lastMechanicToast && next.lastMechanicToast.includes('免疫')) {
      soundFX.shield();
    } else if (next.lastToastTone === 'bad') {
      soundFX.bad();
    } else {
      soundFX.tick();
    }
    if (next.lastMechanicToast) showToast(next.lastMechanicToast);
    else setToastText(null);
    if (next.ended) {
      setAutoPlay(false);
    }
  }, [showToast]);

  const handlePickChoice = useCallback(
    (opt: ChoiceOption) => {
      const prev = simRef.current;
      if (!prev || !prev.pendingChoice) return;
      const next = applyChoiceOption(prev, opt);
      simRef.current = next;
      setSim(next);
      if (next.lastToastTone === 'shock') {
        soundFX.zap();
      } else if (next.lastMechanicToast?.includes('大奖') || next.isHiddenEnding) {
        soundFX.jackpot();
      } else if (next.lastMechanicToast?.includes('免疫')) {
        soundFX.shield();
      } else if (next.lastToastTone === 'bad') {
        soundFX.bad();
      } else {
        soundFX.select();
      }
      if (next.lastMechanicToast) showToast(next.lastMechanicToast);
      else setToastText(null);
      if (next.ended) {
        setAutoPlay(false);
      }
    },
    [showToast]
  );

  const handleViewSummary = useCallback(() => {
    if (!sim || !sim.ended) return;
    soundFX.click();
    finalizeSummary(sim);
    setPhase('SUMMARY');
  }, [sim, finalizeSummary]);

  const handleRestartToDraw = useCallback(() => {
    setAutoPlay(false);
    setPauseOpen(false);
    setSim(null);
    setSummary(null);
    setToastText(null);
    const nextLocked = TALENTS.find((t) => t.id === progress.lockedTalentId) ?? null;
    const nextDrawn = drawTenTalents(TALENTS, nextLocked, Math.random, oddsBoost);
    setDrawnTalents(nextDrawn);
    setSelectedIds(nextLocked ? [nextLocked.id] : []);
    setPhase('TALENT_DRAW');
    if (nextDrawn.some((t) => t.rarity === 4)) soundFX.redTalent();
    else soundFX.reroll();
  }, [progress.lockedTalentId, oddsBoost]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !progress.muted;
    soundFX.muted = nextMuted;
    if (!nextMuted) soundFX.click();
    persistProgress({ ...progress, muted: nextMuted });
  }, [progress, persistProgress]);

  const handleLockTalent = useCallback(
    (id: string) => {
      soundFX.select();
      const nextLock = progress.lockedTalentId === id ? null : id;
      persistProgress({ ...progress, lockedTalentId: nextLock });
    },
    [progress, persistProgress]
  );

  // 自动播放节奏：1x = 1.15s/年（舒适看字约 3-5 分钟一局），2x = 0.52s/年
  useEffect(() => {
    if (phase !== 'SIMULATING' || !autoPlay || anyModalOpen) return;
    const ms = speed === 2 ? 520 : 1150;
    const timer = window.setInterval(() => {
      const cur = simRef.current;
      if (!cur || cur.ended || cur.pendingChoice) {
        setAutoPlay(false);
        return;
      }
      handleStepYear();
    }, ms);
    return () => window.clearInterval(timer);
  }, [phase, autoPlay, speed, anyModalOpen, handleStepYear]);

  // 键盘快捷操作
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && anyModalOpen) {
        setCodexOpen(false);
        setPauseOpen(false);
        return;
      }
      if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
        return;
      }
      if (anyModalOpen) return;

      if (phase === 'SIMULATING' && sim) {
        if (e.key === ' ') {
          e.preventDefault();
          if (sim.ended) handleViewSummary();
          else if (!sim.pendingChoice) handleStepYear();
        } else if (e.key.toLowerCase() === 'p') {
          setAutoPlay(false);
          setPauseOpen(true);
        } else if (sim.pendingChoice && ['1', '2', '3'].includes(e.key)) {
          const opt = sim.pendingChoice.options[Number(e.key) - 1];
          if (opt) handlePickChoice(opt);
        }
      } else if (phase === 'SUMMARY' && e.key.toLowerCase() === 'r') {
        handleRestartToDraw();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    phase,
    sim,
    anyModalOpen,
    handleToggleMute,
    handleStepYear,
    handlePickChoice,
    handleViewSummary,
    handleRestartToDraw,
  ]);

  const isCard = viewMode === 'card';

  return (
    <div
      className={`min-h-screen w-full bg-black text-[#f2fbf5] flex justify-center ${
        isCard ? 'items-center p-2' : ''
      }`}
    >
      {/* 双模式容器：兴趣卡局部小窗（紧凑高密度，可一键全屏） vs 落地页完整全屏版 */}
      <div
        data-view-mode={viewMode}
        className={`relative w-full max-w-[430px] bg-black flex flex-col overflow-hidden ${
          isCard
            ? 'h-[450px] max-h-[86dvh] border-2 border-[#22c55e] rounded-[2px]'
            : 'h-[100dvh] sm:border-x-2 sm:border-[#122e1d]'
        }`}
      >
        <UtilityBar
          muted={progress.muted}
          showPause={phase === 'SIMULATING'}
          viewMode={viewMode}
          unlockedEndingsCount={progress.unlockedEndings.length}
          onToggleMute={handleToggleMute}
          onToggleViewMode={handleToggleViewMode}
          onOpenCodex={() => {
            soundFX.click();
            setAutoPlay(false);
            setCodexOpen(true);
          }}
          onOpenPause={() => {
            soundFX.click();
            setAutoPlay(false);
            setPauseOpen(true);
          }}
          onRestart={handleRestartToDraw}
        />

        {/* 右侧抖音点赞/评论/转发安全区极淡分割线（紧贴容器内部，不溢出小窗） */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 bottom-0 z-10 border-r border-dashed border-[#122e1d]/70 ${
            isCard ? 'right-[44px]' : 'right-[50px]'
          }`}
        />

        {phase === 'TALENT_DRAW' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <TalentDrawScreen
              talents={drawnTalents}
              selectedIds={selectedIds}
              lockedTalentId={progress.lockedTalentId}
              oddsBoost={oddsBoost}
              viewMode={viewMode}
              onToggleTalent={handleToggleTalent}
              onReroll={handleReroll}
              onRandomPick={handleRandomPick}
              onConfirm={handleConfirmTalents}
            />
          </div>
        )}

        {phase === 'ALLOCATE' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <AllocateScreen
              selectedTalents={effectiveTalents}
              evolutions={evolutions}
              activeSynergies={activeSynergies}
              allocation={allocation}
              totalPoints={totalPoints}
              viewMode={viewMode}
              onChangeStat={handleChangeStat}
              onRandomize={() => {
                soundFX.reroll();
                setAllocation(createRandomAllocation(totalPoints));
              }}
              onBack={() => {
                soundFX.click();
                setPhase('TALENT_DRAW');
              }}
              onStart={handleStartLife}
            />
          </div>
        )}

        {phase === 'SIMULATING' && sim && (
          <LifePlayScreen
            sim={sim}
            autoPlay={autoPlay}
            speed={speed}
            toastText={toastText}
            toastTone={sim.lastToastTone}
            toastKey={toastKey}
            viewMode={viewMode}
            onNextYear={handleStepYear}
            onToggleAuto={() => {
              if (!sim.pendingChoice && !sim.ended) {
                soundFX.click();
                setAutoPlay((v) => !v);
              }
            }}
            onCycleSpeed={() => {
              soundFX.click();
              setSpeed((s) => (s === 1 ? 2 : 1));
            }}
            onPickChoice={handlePickChoice}
            onViewSummary={handleViewSummary}
          />
        )}

        {phase === 'SUMMARY' && summary && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <SummaryScreen
              summary={summary}
              lockedTalentId={progress.lockedTalentId}
              unlockedEndingsCount={progress.unlockedEndings.length}
              viewMode={viewMode}
              onLockTalent={handleLockTalent}
              onOpenCodex={() => {
                soundFX.click();
                setCodexOpen(true);
              }}
              onRestart={handleRestartToDraw}
            />
          </div>
        )}

        <AchievementsModal
          open={codexOpen}
          progress={progress}
          onClose={() => setCodexOpen(false)}
        />
        <PauseModal
          open={pauseOpen}
          onResume={() => {
            soundFX.click();
            setPauseOpen(false);
          }}
          onRestart={handleRestartToDraw}
        />
      </div>
    </div>
  );
}
