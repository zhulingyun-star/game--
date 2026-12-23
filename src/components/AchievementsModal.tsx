import { useState } from 'react';
import { X } from 'lucide-react';
import { ACHIEVEMENTS, EVENTS, RARITY_META, TALENTS } from '../game/data';
import { ENDINGS_100 } from '../game/endings';
import { computeDrawOddsBoost } from '../game/engine';
import { PersistedProgress } from '../game/types';
import { soundFX } from '../utils/audio';

interface AchievementsModalProps {
  open: boolean;
  progress: PersistedProgress;
  onClose: () => void;
}

export function AchievementsModal({ open, progress, onClose }: AchievementsModalProps) {
  const [tab, setTab] = useState<'endings' | 'achievements' | 'history'>('endings');
  if (!open) return null;

  const unlockedEndSet = new Set(progress.unlockedEndings);
  const unlockedAchSet = new Set(progress.unlockedAchievements);
  const odds = computeDrawOddsBoost(progress);

  const eventRate = EVENTS.length
    ? Math.min(100, Math.round((progress.seenEventIdsAll.length / EVENTS.length) * 100))
    : 0;
  const talentRate = TALENTS.length
    ? Math.min(100, Math.round((progress.seenTalentIdsAll.length / TALENTS.length) * 100))
    : 0;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/92 p-2"
      role="dialog"
      aria-modal="true"
      aria-label="图鉴与统计"
    >
      <div className="w-full max-w-[400px] max-h-[96%] flex flex-col border-2 border-[#22c55e] bg-black rounded-[2px] overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b-2 border-[#1d4d31] shrink-0">
          <h2 className="text-[16px] font-bold text-[#4ade80]">图鉴与统计</h2>
          <button
            type="button"
            onClick={() => {
              soundFX.click();
              onClose();
            }}
            aria-label="关闭图鉴"
            className="w-9 h-9 flex items-center justify-center border-2 border-[#1d4d31] text-[#f2fbf5] hover:border-[#4ade80] rounded-[2px]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 元进度统计 + 真实爆率加成 */}
        <div className="grid grid-cols-2 gap-2 px-4 py-3 border-b-2 border-[#1d4d31] shrink-0 tabular-nums">
          <div className="border-2 border-[#1d4d31] px-2.5 py-2">
            <div className="text-[14px] font-bold text-[#f2fbf5]">
              已重开 {progress.totalLives} 次
            </div>
            <div className="text-[12px] font-bold text-[#c084fc]">
              史诗爆率 +{odds.epicBonusPct}%
            </div>
          </div>
          <div className="border-2 border-[#1d4d31] px-2.5 py-2">
            <div className="text-[14px] font-bold text-[#f2fbf5]">
              成就 {progress.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </div>
            <div className="text-[12px] font-bold text-[#facc15]">
              传说爆率 +{odds.legendBonusPct}%
            </div>
          </div>
          <div className="border-2 border-[#1d4d31] px-2.5 py-2">
            <div className="text-[13px] font-medium text-[#93b39f]">事件收集率</div>
            <div className="text-[15px] font-bold text-[#4ade80] font-mono">{eventRate}%</div>
          </div>
          <div className="border-2 border-[#1d4d31] px-2.5 py-2">
            <div className="text-[13px] font-medium text-[#93b39f]">天赋收集率</div>
            <div className="text-[15px] font-bold text-[#38bdf8] font-mono">{talentRate}%</div>
          </div>
        </div>

        {/* 切换标签 */}
        <div className="grid grid-cols-3 border-b-2 border-[#1d4d31] shrink-0" role="tablist">
          {(
            [
              ['endings', `结局 ${progress.unlockedEndings.length}/100`],
              ['achievements', `成就 ${progress.unlockedAchievements.length}/${ACHIEVEMENTS.length}`],
              ['history', `战绩 ${progress.history.length}`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                soundFX.click();
                setTab(id);
              }}
              className={`py-2.5 text-[13px] font-bold whitespace-nowrap tabular-nums transition-colors ${
                tab === id
                  ? 'bg-[#072213] text-[#4ade80] border-b-2 border-[#4ade80]'
                  : 'bg-black text-[#93b39f] hover:text-[#f2fbf5]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 内容列表 */}
        <div className="flex-1 overflow-y-auto game-scroll p-3 flex flex-col gap-2">
          {tab === 'endings' &&
            ENDINGS_100.map((end) => {
              const ok = unlockedEndSet.has(end.id);
              const meta = RARITY_META[end.rarity];
              return (
                <div
                  key={end.id}
                  className={`px-3 py-2 border-2 rounded-[2px] ${
                    ok ? 'border-[#22c55e] bg-[#041209]' : 'border-[#1d4d31] bg-black opacity-80'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`text-[14px] font-bold ${ok ? meta.text : 'text-[#8da397]'}`}>
                      #{String(end.index).padStart(3, '0')} {ok ? end.title : '未解锁结局'}
                    </span>
                    {ok && end.isHidden && (
                      <span className="text-[12px] font-bold text-[#facc15]">隐藏</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#a6bfb1] leading-snug">
                    {ok ? end.desc : '多试试不同属性与社会选择即可解锁'}
                  </p>
                </div>
              );
            })}

          {tab === 'achievements' &&
            ACHIEVEMENTS.map((ach) => {
              const ok = unlockedAchSet.has(ach.id);
              const meta = RARITY_META[ach.rarity];
              return (
                <div
                  key={ach.id}
                  className={`px-3 py-2 border-2 rounded-[2px] ${
                    ok ? 'border-[#22c55e] bg-[#041209]' : 'border-[#1d4d31] bg-black opacity-80'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`text-[14px] font-bold ${ok ? meta.text : 'text-[#8da397]'}`}>
                      {ach.name}
                    </span>
                    <span className="text-[12px] font-bold text-[#93b39f]">
                      {ok ? '已达成' : meta.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#a6bfb1]">{ach.desc}</p>
                </div>
              );
            })}

          {tab === 'history' &&
            (progress.history.length === 0 ? (
              <p className="py-10 text-center text-[14px] text-[#93b39f]">
                还没有完成过人生记录，先走完一局吧。
              </p>
            ) : (
              progress.history.map((run) => (
                <div key={run.id} className="px-3 py-2.5 border-2 border-[#1d4d31] bg-black rounded-[2px]">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[14px] font-bold text-[#f2fbf5]">
                      #{String(run.endingIndex).padStart(3, '0')} {run.endingTitle}
                    </span>
                    <span className="font-mono text-[13px] font-bold text-[#4ade80] tabular-nums">
                      {run.rank} · {run.score}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#93b39f] tabular-nums">
                    享年 {run.age} 岁 · {run.commentTitle}
                  </p>
                </div>
              ))
            ))}
        </div>
      </div>
    </div>
  );
}
