import { BookOpen, Lock, RotateCcw } from 'lucide-react';
import { RARITY_META, STAT_META } from '../game/data';
import { ALL_STAT_KEYS } from '../game/engine';
import { LifeRunSummary, ViewMode } from '../game/types';

interface SummaryScreenProps {
  summary: LifeRunSummary;
  lockedTalentId: string | null;
  unlockedEndingsCount: number;
  viewMode: ViewMode;
  onLockTalent: (id: string) => void;
  onOpenCodex: () => void;
  onRestart: () => void;
}

export function SummaryScreen({
  summary,
  lockedTalentId,
  unlockedEndingsCount,
  viewMode,
  onLockTalent,
  onOpenCodex,
  onRestart,
}: SummaryScreenProps) {
  const isCard = viewMode === 'card';
  const endCode = `#${String(summary.endingIndex).padStart(3, '0')}`;

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-black overflow-hidden">
      <main
        className={`flex-1 overflow-y-auto game-scroll flex flex-col ${
          isCard ? 'pl-2.5 pr-[52px] pt-2 pb-3 gap-2' : 'pl-3 pr-[58px] pt-3 pb-4 gap-3.5'
        }`}
      >
        {/* 主角：竖版黑底粗绿框毒舌战绩卡（纯玩家视角，无下载/复制冗余按钮） */}
        <section
          aria-label="毒舌战绩卡"
          className={`border-2 border-[#4ade80] bg-black rounded-[2px] flex flex-col ${
            isCard ? 'p-2.5 gap-2' : 'p-4 gap-3'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b-2 border-[#1d4d31]">
            <span
              className={`font-mono font-bold tabular-nums ${
                isCard ? 'text-[12px]' : 'text-[14px]'
              } ${summary.isHiddenEnding ? 'text-[#facc15]' : 'text-[#38bdf8]'}`}
            >
              {endCode} · {summary.isHiddenEnding ? '隐藏结局' : '普通结局'}
            </span>
            <span
              className={`font-mono font-bold text-[#4ade80] tabular-nums ${
                isCard ? 'text-[13px]' : 'text-[16px]'
              }`}
            >
              {summary.rank} · {summary.score}
            </span>
          </div>

          <div>
            <h1
              className={`font-bold text-[#f2fbf5] leading-tight tracking-tight ${
                isCard ? 'text-[20px]' : 'text-[26px]'
              }`}
            >
              {summary.endingTitle}
            </h1>
            <p
              className={`mt-1 leading-[1.48] font-medium text-[#b8d4c2] ${
                isCard ? 'text-[12px]' : 'text-[15px]'
              }`}
            >
              {summary.endingDesc}
            </p>
          </div>

          <div
            className={`border-2 border-[#22c55e] bg-[#072213] rounded-[2px] ${
              isCard ? 'p-2' : 'p-3'
            }`}
          >
            <p className={`font-bold text-[#4ade80] ${isCard ? 'text-[12px]' : 'text-[15px]'}`}>
              锐评：{summary.commentTitle}
            </p>
            <p
              className={`mt-0.5 leading-[1.48] font-medium text-[#f2fbf5] ${
                isCard ? 'text-[12px]' : 'text-[14px]'
              }`}
            >
              {summary.roastComment}
            </p>
          </div>

          {/* 完整双字六维峰值 */}
          <div className="grid grid-cols-6 gap-1 text-center pt-0.5">
            {ALL_STAT_KEYS.map((k) => (
              <div key={k} className="flex flex-col items-center">
                <span
                  className={`font-bold text-[#93b39f] whitespace-nowrap ${
                    isCard ? 'text-[10px]' : 'text-[12px]'
                  }`}
                >
                  {STAT_META[k].label}
                </span>
                <span
                  className={`font-mono font-bold text-[#4ade80] tabular-nums ${
                    isCard ? 'text-[14px]' : 'text-[18px]'
                  }`}
                >
                  {summary.peakStats[k]}
                </span>
              </div>
            ))}
          </div>

          <div
            className={`flex items-center justify-between font-bold text-[#93b39f] pt-1.5 border-t border-[#1d4d31] tabular-nums ${
              isCard ? 'text-[11px]' : 'text-[13px]'
            }`}
          >
            <span>享年 {summary.age} 岁</span>
            <span>机制触发 {summary.mechanicTriggers} 次</span>
            <span>图鉴 {unlockedEndingsCount}/100</span>
          </div>

          {(summary.synergyNames.length > 0 || summary.newAchievementIds.length > 0) && (
            <div
              className={`flex flex-wrap gap-x-3 gap-y-0.5 font-bold text-[#facc15] ${
                isCard ? 'text-[11px]' : 'text-[13px]'
              }`}
            >
              {summary.synergyNames.length > 0 && (
                <span>羁绊：{summary.synergyNames.join(' / ')}</span>
              )}
              {summary.newAchievementIds.length > 0 && (
                <span>新解锁成就 {summary.newAchievementIds.length} 项</span>
              )}
            </div>
          )}

          <p className={`font-medium text-[#93b39f] ${isCard ? 'text-[11px]' : 'text-[13px]'}`}>
            落幕：{summary.deathReason}
          </p>
        </section>

        {/* 仅保留图鉴入口 */}
        <button
          type="button"
          onClick={onOpenCodex}
          className={`flex items-center justify-center gap-1.5 w-full border-2 border-[#22c55e] bg-black text-[#f2fbf5] font-bold hover:bg-[#072213] active:scale-[0.98] rounded-[2px] ${
            isCard ? 'h-9 text-[13px]' : 'h-11 text-[14px]'
          }`}
        >
          <BookOpen className="w-4 h-4 text-[#4ade80]" />
          <span>查看 100 结局图鉴</span>
        </button>

        {/* 锁定 1 个天赋带入下辈子 */}
        <section aria-label="锁定天赋传承" className="flex flex-col gap-1.5">
          <h2 className={`font-bold text-[#f2fbf5] ${isCard ? 'text-[12px]' : 'text-[14px]'}`}>
            选 1 个天赋锁定，下辈子必出
          </h2>
          {summary.talents.map((t) => {
            const isLocked = lockedTalentId === t.id;
            const meta = RARITY_META[t.rarity];
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onLockTalent(t.id)}
                className={`w-full flex items-center justify-between px-3 rounded-[2px] transition-colors ${
                  isCard ? 'py-1.5 min-h-[36px]' : 'py-2.5 min-h-[44px]'
                } ${
                  isLocked
                    ? 'border-2 border-[#facc15] bg-[#161202]'
                    : 'border-2 border-[#1d4d31] bg-black hover:border-[#22c55e]'
                }`}
              >
                <span className={`font-bold ${meta.text} ${isCard ? 'text-[13px]' : 'text-[15px]'}`}>
                  {t.name}
                </span>
                <span
                  className={`flex items-center gap-1 font-bold ${
                    isCard ? 'text-[11px]' : 'text-[13px]'
                  } ${isLocked ? 'text-[#facc15]' : 'text-[#93b39f]'}`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isLocked ? '已锁定' : '点击锁定'}</span>
                </span>
              </button>
            );
          })}
        </section>
      </main>

      <div
        className={`shrink-0 w-full bg-black border-t-2 border-[#1d4d31] z-20 ${
          isCard ? 'pl-2.5 pr-[52px] py-1.5' : 'pl-3 pr-[58px] py-2.5'
        }`}
      >
        <button
          type="button"
          onClick={onRestart}
          className={`w-full flex items-center justify-center gap-2 border-2 border-[#4ade80] bg-[#22c55e] text-black font-bold hover:bg-[#4ade80] active:scale-[0.98] rounded-[2px] ${
            isCard ? 'h-9 text-[14px]' : 'h-12 text-[16px]'
          }`}
        >
          <RotateCcw className="w-4 h-4 stroke-[2.5]" />
          <span>再来一局</span>
        </button>
      </div>
    </div>
  );
}
