import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ChevronRight, Lock, Pause, Play } from 'lucide-react';
import { RARITY_META, STAT_META } from '../game/data';
import { ALL_STAT_KEYS, checkOptionRequirement, formatDelta } from '../game/engine';
import { ChoiceOption, SimulationState, Stats, ViewMode } from '../game/types';

interface LifePlayScreenProps {
  sim: SimulationState;
  autoPlay: boolean;
  speed: 1 | 2;
  toastText: string | null;
  toastTone?: 'good' | 'bad' | 'red' | 'shock';
  toastKey: number;
  viewMode: ViewMode;
  onNextYear: () => void;
  onToggleAuto: () => void;
  onCycleSpeed: () => void;
  onPickChoice: (opt: ChoiceOption) => void;
  onViewSummary: () => void;
}

export function LifePlayScreen({
  sim,
  autoPlay,
  speed,
  toastText,
  toastTone = 'good',
  toastKey,
  viewMode,
  onNextYear,
  onToggleAuto,
  onCycleSpeed,
  onPickChoice,
  onViewSummary,
}: LifePlayScreenProps) {
  const isCard = viewMode === 'card';
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stickBottomRef = useRef(true);
  const [showJumpBottom, setShowJumpBottom] = useState(false);

  const prevStatsRef = useRef<Stats>(sim.stats);
  const [deltas, setDeltas] = useState<Partial<Stats>>({});
  const [flashKey, setFlashKey] = useState(0);

  // 属性变动短促浮动反馈（▲/▼）
  useEffect(() => {
    const prev = prevStatsRef.current;
    const diff: Partial<Stats> = {};
    let changed = false;
    for (const k of ALL_STAT_KEYS) {
      const d = sim.stats[k] - prev[k];
      if (d !== 0) {
        diff[k] = d;
        changed = true;
      }
    }
    prevStatsRef.current = { ...sim.stats };
    if (changed) {
      setDeltas(diff);
      setFlashKey((n) => n + 1);
    }
  }, [sim.stats]);

  // 自由拖拽回看：仅当用户本来就停在底部时才自动跟随新岁数，绝不抢滚动条！
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (stickBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [sim.logs.length, sim.pendingChoice, sim.ended]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    stickBottomRef.current = nearBottom;
    setShowJumpBottom(!nearBottom && sim.logs.length > 4);
  };

  const jumpToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickBottomRef.current = true;
    setShowJumpBottom(false);
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  const currentStage =
    sim.logs.length > 0 ? sim.logs[sim.logs.length - 1].stageLabel : '降生';

  const toastStyle =
    toastTone === 'red' || toastTone === 'shock'
      ? 'border-[#ff4d4f] bg-[#240505] text-[#ff7875]'
      : toastTone === 'bad'
      ? 'border-[#f59e0b] bg-[#1f1302] text-[#fbbf24]'
      : 'border-[#4ade80] bg-[#072213] text-[#4ade80]';

  return (
    <div className="flex flex-col flex-1 bg-black min-h-0 overflow-hidden">
      {/* 紧凑吸顶六维（完整双字：颜值 / 智力 / 体质 / 家境 / 快乐 / 运气） */}
      <div
        className={`bg-black border-b-2 border-[#22c55e] shrink-0 ${
          isCard ? 'pl-2 pr-[50px] py-1' : 'pl-2.5 pr-[56px] py-1.5'
        }`}
      >
        <div className="grid grid-cols-6 gap-0.5 text-center" aria-label="六维属性">
          {ALL_STAT_KEYS.map((k) => {
            const meta = STAT_META[k];
            const val = sim.stats[k];
            const d = deltas[k];
            return (
              <div key={k} className="relative flex flex-col items-center justify-center py-0.5">
                <span
                  className={`font-bold text-[#93b39f] leading-tight whitespace-nowrap ${
                    isCard ? 'text-[10px]' : 'text-[11px]'
                  }`}
                >
                  {meta.label}
                </span>
                <span
                  className={`font-mono font-bold leading-tight tabular-nums ${
                    isCard ? 'text-[15px]' : 'text-[17px]'
                  }`}
                  style={{ color: val >= 10 ? '#facc15' : val <= 1 ? '#f87171' : '#f2fbf5' }}
                >
                  {val}
                </span>
                {d !== undefined && d !== 0 && (
                  <span
                    key={`${flashKey}_${k}`}
                    className={`animate-delta-rise absolute -bottom-1 right-0 font-mono text-[10px] font-bold tabular-nums pointer-events-none ${
                      d > 0 ? 'text-[#4ade80]' : 'text-[#f87171]'
                    }`}
                  >
                    {d > 0 ? `▲${d}` : `▼${Math.abs(d)}`}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 机制/羁绊通知条：置于正常文档流 shrink-0，绝不遮挡天赋栏与正文！ */}
      {toastText && (
        <div
          key={toastKey}
          className={`shrink-0 border-b-2 ${toastStyle} ${
            isCard ? 'pl-2.5 pr-[52px] py-1 text-[11px]' : 'pl-3 pr-[58px] py-1.5 text-[13px]'
          } font-bold animate-toast-pop`}
        >
          {toastText}
        </div>
      )}

      {/* 自由上下拖拽回看的时间线容器 */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        data-testid="timeline-scroll"
        className={`flex-1 overflow-y-auto game-scroll flex flex-col touch-pan-y ${
          isCard ? 'pl-2.5 pr-[52px] pt-2 pb-4 gap-2' : 'pl-3 pr-[58px] pt-2.5 pb-6 gap-2.5'
        }`}
      >
        {/* 开局装备的天赋/羁绊一行摘要 */}
        <div
          className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium text-[#93b39f] pb-1.5 border-b border-[#1d4d31] ${
            isCard ? 'text-[11px]' : 'text-[13px]'
          }`}
        >
          <span className="text-[#4ade80] font-bold">天赋</span>
          {sim.selectedTalents.map((t) => (
            <span key={t.id} className={RARITY_META[t.rarity].text + ' font-bold'}>
              {t.name}
            </span>
          ))}
          {sim.activeSynergies.map((s) => (
            <span key={s.id} className="text-[#facc15] font-bold">
              · 羁绊[{s.name}]
            </span>
          ))}
          <span className="ml-auto font-bold text-[#4ade80]">{currentStage}</span>
        </div>

        {/* 单行紧凑事件流（兴趣卡高密度，落地页舒展） */}
        {sim.logs.map((entry) => {
          const meta = RARITY_META[entry.rarity];
          const deltaStr = formatDelta(entry.delta);
          const isHigh = entry.rarity >= 2 || entry.isHiddenEnding || entry.isEnding;

          return (
            <article key={entry.id} className="animate-line-in">
              <div className={`flex items-start ${isCard ? 'gap-2' : 'gap-2.5'}`}>
                <span
                  className={`shrink-0 text-right font-mono font-bold text-[#4ade80] tabular-nums pt-[1px] ${
                    isCard ? 'w-[38px] text-[13px]' : 'w-[46px] text-[15px]'
                  }`}
                >
                  {entry.age}岁
                </span>
                <div className="flex-1 min-w-0">
                  <p
                    className={`font-medium ${
                      isCard ? 'text-[13px] leading-[1.45]' : 'text-[16px] leading-[1.56]'
                    } ${
                      entry.rarity === 4
                        ? 'text-[#ff4d4f] font-bold'
                        : entry.isHiddenEnding
                        ? 'text-[#facc15] font-bold'
                        : entry.isEnding
                        ? 'text-[#f87171] font-bold'
                        : isHigh
                        ? meta.text + ' font-bold'
                        : 'text-[#f2fbf5]'
                    }`}
                  >
                    {entry.isNode && (
                      <span className="mr-1 text-[#4ade80] font-bold">[节点]</span>
                    )}
                    {entry.isChain && (
                      <span className="mr-1 text-[#facc15] font-bold">[后续]</span>
                    )}
                    {entry.text}
                    {deltaStr && (
                      <span
                        className={`ml-1.5 font-mono font-bold text-[#93b39f] tabular-nums ${
                          isCard ? 'text-[11px]' : 'text-[13px]'
                        }`}
                      >
                        [{deltaStr}]
                      </span>
                    )}
                  </p>

                  {entry.subText && (
                    <p
                      className={`mt-0.5 pl-2 border-l-2 border-[#22c55e] font-medium text-[#cbe4d4] ${
                        isCard ? 'text-[12px] leading-[1.42]' : 'text-[15px] leading-[1.52]'
                      }`}
                    >
                      {entry.subText}
                    </p>
                  )}

                  {entry.mechanicNote && (
                    <p
                      className={`mt-0.5 font-bold ${
                        entry.rarity === 4 ? 'text-[#ff7875]' : 'text-[#4ade80]'
                      } ${isCard ? 'text-[11px]' : 'text-[13px]'}`}
                    >
                      {entry.mechanicNote}
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        {/* 关键社会化/整活抉择框 */}
        {sim.pendingChoice && (
          <section
            aria-label="人生关键抉择"
            className={`animate-line-in border-2 rounded-[2px] flex flex-col ${
              sim.pendingChoice.isChain
                ? 'border-[#facc15] bg-[#141002]'
                : 'border-[#4ade80] bg-[#041209]'
            } ${isCard ? 'p-2 gap-1.5' : 'p-3 gap-2.5'}`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2
                className={`font-bold ${
                  sim.pendingChoice.isChain ? 'text-[#facc15]' : 'text-[#4ade80]'
                } ${isCard ? 'text-[13px]' : 'text-[16px]'}`}
              >
                {sim.pendingChoice.title}
              </h2>
              <span
                className={`font-mono font-bold text-[#facc15] tabular-nums shrink-0 ${
                  isCard ? 'text-[12px]' : 'text-[14px]'
                }`}
              >
                {sim.pendingChoice.age}岁
              </span>
            </div>

            <p
              className={`font-medium text-[#f2fbf5] ${
                isCard ? 'text-[13px] leading-[1.42]' : 'text-[16px] leading-[1.55]'
              }`}
            >
              {sim.pendingChoice.prompt}
            </p>

            <div className={`flex flex-col mt-0.5 ${isCard ? 'gap-1.5' : 'gap-2'}`}>
              {sim.pendingChoice.options.map((opt) => {
                const req = checkOptionRequirement(opt, sim);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!req.unlocked}
                    onClick={() => onPickChoice(opt)}
                    className={`w-full text-left rounded-[2px] transition-colors active:scale-[0.99] flex flex-col gap-0.5 ${
                      isCard ? 'px-2.5 py-1.5 min-h-[38px]' : 'px-3 py-2.5 min-h-[46px]'
                    } ${
                      req.unlocked
                        ? 'border-2 border-[#22c55e] bg-black text-[#f2fbf5] hover:bg-[#072213] hover:border-[#4ade80]'
                        : 'border-2 border-[#173623] bg-black text-[#698273] cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-bold ${isCard ? 'text-[13px]' : 'text-[15px]'}`}>
                        {opt.label}
                      </span>
                      {req.unlocked ? (
                        <ChevronRight className="w-4 h-4 text-[#4ade80] shrink-0" />
                      ) : (
                        <Lock className="w-4 h-4 text-[#698273] shrink-0" />
                      )}
                    </div>
                    {!req.unlocked && req.reason && (
                      <span
                        className={`font-medium text-[#8ba395] leading-snug ${
                          isCard ? 'text-[11px]' : 'text-[12px]'
                        }`}
                      >
                        {req.reason}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {sim.ended && (
          <div className="border-2 border-[#facc15] bg-[#141002] p-2.5 text-center rounded-[2px] animate-line-in">
            <p className={`font-bold text-[#facc15] ${isCard ? 'text-[14px]' : 'text-[16px]'}`}>
              {sim.isHiddenEnding ? '隐藏结局已触发' : '本局人生落幕'}
            </p>
            <p className={`mt-0.5 font-medium text-[#f2fbf5] ${isCard ? 'text-[12px]' : 'text-[14px]'}`}>
              {sim.deathReason}
            </p>
          </div>
        )}
      </div>

      {/* 上滑回看时不抢滚动条，安静停在底栏上方且不遮挡正文 */}
      {showJumpBottom && (
        <button
          type="button"
          onClick={jumpToBottom}
          aria-label="回到最新"
          className={`shrink-0 w-full flex items-center justify-center gap-1.5 border-t-2 border-[#4ade80] bg-[#072213] text-[#4ade80] font-bold hover:bg-[#0b331c] active:opacity-85 ${
            isCard ? 'py-1.5 pl-2.5 pr-[52px] text-[11px]' : 'py-2 pl-3 pr-[58px] text-[13px]'
          }`}
        >
          <ArrowDown className="w-3.5 h-3.5" />
          <span>正在回看历史记录 · 点此回到最新</span>
        </button>
      )}

      {/* 底部双播放控制栏（点击下一年 + 自动播放 + 速度档位） */}
      <div
        className={`shrink-0 w-full bg-black border-t-2 border-[#1d4d31] z-20 ${
          isCard ? 'pl-2.5 pr-[52px] py-1.5' : 'pl-3 pr-[58px] py-2.5'
        }`}
      >
        {sim.ended ? (
          <button
            type="button"
            onClick={onViewSummary}
            className={`w-full border-2 border-[#4ade80] bg-[#22c55e] text-black font-bold hover:bg-[#4ade80] active:scale-[0.98] rounded-[2px] ${
              isCard ? 'h-9 text-[14px]' : 'h-12 text-[16px]'
            }`}
          >
            查看毒舌战绩卡
          </button>
        ) : (
          <div className={`flex items-center ${isCard ? 'gap-1.5' : 'gap-2'}`}>
            <button
              type="button"
              onClick={onNextYear}
              disabled={Boolean(sim.pendingChoice)}
              className={`flex-1 border-2 border-[#4ade80] bg-[#22c55e] text-black font-bold hover:bg-[#4ade80] disabled:bg-black disabled:border-[#1d4d31] disabled:text-[#698273] active:scale-[0.98] rounded-[2px] whitespace-nowrap ${
                isCard ? 'h-9 text-[14px]' : 'h-12 text-[16px]'
              }`}
            >
              {sim.pendingChoice ? '请先抉择' : '下一年'}
            </button>

            <button
              type="button"
              onClick={onToggleAuto}
              disabled={Boolean(sim.pendingChoice)}
              className={`flex items-center justify-center gap-1 border-2 font-bold active:scale-[0.98] rounded-[2px] whitespace-nowrap shrink-0 disabled:opacity-45 ${
                isCard ? 'h-9 px-2.5 text-[12px]' : 'h-12 px-3.5 text-[14px]'
              } ${
                autoPlay
                  ? 'border-[#4ade80] bg-[#072213] text-[#4ade80]'
                  : 'border-[#22c55e] bg-black text-[#f2fbf5] hover:bg-[#072213]'
              }`}
            >
              {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-[#4ade80]" />}
              <span>{autoPlay ? '暂停自动' : '自动播放'}</span>
            </button>

            <button
              type="button"
              onClick={onCycleSpeed}
              aria-label="切换播放速度"
              className={`border-2 border-[#22c55e] bg-black text-[#4ade80] font-mono font-bold hover:bg-[#072213] active:scale-[0.98] rounded-[2px] shrink-0 tabular-nums ${
                isCard ? 'h-9 w-9 text-[12px]' : 'h-12 w-12 text-[14px]'
              }`}
            >
              {speed}x
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
