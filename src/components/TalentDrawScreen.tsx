import { Lock, RefreshCw, Shuffle } from 'lucide-react';
import { RARITY_META } from '../game/data';
import { DrawOddsBoost, Talent, ViewMode } from '../game/types';

interface TalentDrawScreenProps {
  talents: Talent[];
  selectedIds: string[];
  lockedTalentId: string | null;
  oddsBoost: DrawOddsBoost;
  viewMode: ViewMode;
  onToggleTalent: (id: string) => void;
  onReroll: () => void;
  onRandomPick: () => void;
  onConfirm: () => void;
}

export function TalentDrawScreen({
  talents,
  selectedIds,
  lockedTalentId,
  oddsBoost,
  viewMode,
  onToggleTalent,
  onReroll,
  onRandomPick,
  onConfirm,
}: TalentDrawScreenProps) {
  const isCard = viewMode === 'card';
  const ready = selectedIds.length === 3;
  const hasBoost = oddsBoost.legendBonusPct > 0 || oddsBoost.epicBonusPct > 0;
  const hasRed = talents.some((t) => t.rarity === 4);

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-black overflow-hidden">
      <main
        className={`flex-1 overflow-y-auto game-scroll ${
          isCard ? 'pl-2.5 pr-[52px] pt-2 pb-2' : 'pl-3 pr-[58px] pt-3 pb-3'
        }`}
      >
        <div className={`flex items-baseline justify-between gap-2 ${isCard ? 'mb-1.5' : 'mb-2.5'}`}>
          <h1 className={`font-bold text-[#f2fbf5] tracking-tight ${isCard ? 'text-[15px]' : 'text-[20px]'}`}>
            十选三 · 抽天赋
          </h1>
          <span
            className={`font-bold tabular-nums whitespace-nowrap ${
              isCard ? 'text-[11px]' : 'text-[13px]'
            } ${hasRed ? 'text-[#ff4d4f]' : 'text-[#4ade80]'}`}
          >
            {hasRed
              ? '红阶降临！'
              : hasBoost
              ? `传说爆率 +${oddsBoost.legendBonusPct}%`
              : `已选 ${selectedIds.length}/3`}
          </span>
        </div>

        {/* 单列 10 条横排天赋：兴趣卡模式高密度排版，落地页舒展清晰 */}
        <div
          className={`flex flex-col ${isCard ? 'gap-1' : 'gap-1.5'}`}
          role="group"
          aria-label="十连天赋池"
        >
          {talents.map((t) => {
            const isSelected = selectedIds.includes(t.id);
            const isLocked = lockedTalentId === t.id;
            const isRed = t.rarity === 4;
            const disabled = !isSelected && selectedIds.length >= 3;
            const meta = RARITY_META[t.rarity];

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onToggleTalent(t.id)}
                disabled={disabled}
                className={`w-full text-left flex flex-col gap-0.5 transition-colors active:scale-[0.99] rounded-[2px] ${
                  isCard ? 'px-2.5 py-1 min-h-[38px]' : 'px-3 py-1.5 min-h-[48px]'
                } ${
                  isSelected
                    ? isRed
                      ? 'border-2 border-[#ff4d4f] bg-[#2a0707]'
                      : 'border-2 border-[#4ade80] bg-[#072213]'
                    : disabled
                    ? 'border-2 border-[#122e1d] bg-black opacity-40 cursor-not-allowed'
                    : isRed
                    ? 'border-2 border-[#ef4444] bg-[#1a0505] hover:border-[#ff7875]'
                    : 'border-2 border-[#1d4d31] bg-black hover:border-[#22c55e]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isLocked && (
                      <Lock className="w-3.5 h-3.5 text-[#facc15] shrink-0" aria-label="上局锁定" />
                    )}
                    <span
                      className={`font-bold whitespace-nowrap ${meta.text} ${
                        isCard ? 'text-[13px]' : 'text-[15px]'
                      }`}
                    >
                      {t.name}
                    </span>
                  </div>
                  <span
                    className={`font-bold whitespace-nowrap shrink-0 ${
                      isCard ? 'text-[10px]' : 'text-[12px]'
                    } ${isRed ? 'text-[#ff7875]' : 'text-[#93b39f]'}`}
                  >
                    {isRed ? '红色' : t.isMechanic ? '机制' : t.evolvePool ? '盲盒' : meta.label}
                  </span>
                </div>
                <span
                  className={`font-medium text-[#d5e8dc] leading-snug ${
                    isCard ? 'text-[11px]' : 'text-[13px]'
                  }`}
                >
                  {t.desc}
                </span>
              </button>
            );
          })}
        </div>
      </main>

      {/* 容器内底部操作栏（严格贴合兴趣卡小窗与落地页底边，不再用 fixed 越界） */}
      <div
        className={`shrink-0 w-full bg-black border-t-2 border-[#1d4d31] z-20 ${
          isCard ? 'pl-2.5 pr-[52px] py-1.5' : 'pl-3 pr-[58px] py-2.5'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onReroll}
            className={`flex items-center justify-center gap-1 border-2 border-[#22c55e] bg-black text-[#f2fbf5] font-bold hover:bg-[#072213] active:scale-[0.98] rounded-[2px] whitespace-nowrap shrink-0 ${
              isCard ? 'h-9 px-2.5 text-[12px]' : 'h-12 px-3 text-[14px]'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#4ade80]" />
            <span>重抽</span>
          </button>

          <button
            type="button"
            onClick={onRandomPick}
            className={`flex items-center justify-center gap-1 border-2 border-[#22c55e] bg-black text-[#f2fbf5] font-bold hover:bg-[#072213] active:scale-[0.98] rounded-[2px] whitespace-nowrap shrink-0 ${
              isCard ? 'h-9 px-2.5 text-[12px]' : 'h-12 px-3 text-[14px]'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5 text-[#4ade80]" />
            <span>随机</span>
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={!ready}
            className={`flex-1 font-bold transition-colors active:scale-[0.98] rounded-[2px] whitespace-nowrap tabular-nums ${
              isCard ? 'h-9 text-[13px]' : 'h-12 text-[15px]'
            } ${
              ready
                ? 'border-2 border-[#4ade80] bg-[#22c55e] text-black hover:bg-[#4ade80]'
                : 'border-2 border-[#1d4d31] bg-black text-[#93b39f] opacity-55 cursor-not-allowed'
            }`}
          >
            {ready ? '确认开局 (3/3)' : `请选 3 个 (${selectedIds.length}/3)`}
          </button>
        </div>
      </div>
    </div>
  );
}
