import { CornerDownRight, Minus, Plus, Shuffle } from 'lucide-react';
import { RARITY_META, STAT_META } from '../game/data';
import { CORE_STAT_KEYS, MAX_STAT_ALLOC } from '../game/engine';
import { CoreStatKey, Talent, TalentEvolution, TalentSynergy, ViewMode } from '../game/types';

interface AllocateScreenProps {
  selectedTalents: Talent[];
  evolutions: TalentEvolution[];
  activeSynergies: TalentSynergy[];
  allocation: Record<CoreStatKey, number>;
  totalPoints: number;
  viewMode: ViewMode;
  onChangeStat: (key: CoreStatKey, delta: number) => void;
  onRandomize: () => void;
  onBack: () => void;
  onStart: () => void;
}

export function AllocateScreen({
  selectedTalents,
  evolutions,
  activeSynergies,
  allocation,
  totalPoints,
  viewMode,
  onChangeStat,
  onRandomize,
  onBack,
  onStart,
}: AllocateScreenProps) {
  const isCard = viewMode === 'card';
  const used = CORE_STAT_KEYS.reduce((s, k) => s + allocation[k], 0);
  const remaining = totalPoints - used;

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-black overflow-hidden">
      <main
        className={`flex-1 overflow-y-auto game-scroll flex flex-col ${
          isCard ? 'pl-2.5 pr-[52px] pt-2 pb-2 gap-2' : 'pl-3 pr-[58px] pt-3 pb-3 gap-3.5'
        }`}
      >
        <div className="flex items-baseline justify-between">
          <h1 className={`font-bold text-[#f2fbf5] ${isCard ? 'text-[15px]' : 'text-[20px]'}`}>
            分配五维属性
          </h1>
          <button
            type="button"
            onClick={onBack}
            className={`font-bold text-[#4ade80] hover:underline whitespace-nowrap ${
              isCard ? 'text-[12px]' : 'text-[13px]'
            }`}
          >
            重选天赋
          </button>
        </div>

        {/* 已选天赋 + 盲盒进化箭头 */}
        <section className={`flex flex-col ${isCard ? 'gap-1' : 'gap-2'}`} aria-label="已选天赋与进化">
          {selectedTalents.map((t) => {
            const evo = evolutions.find((e) => e.toTalent.id === t.id);
            const meta = RARITY_META[t.rarity];
            const isRed = t.rarity === 4;
            return (
              <div key={t.id} className="flex flex-col gap-0.5">
                {evo && (
                  <div
                    className={`flex items-center justify-between px-2.5 border-2 border-[#1d4d31] bg-black text-[#93b39f] ${
                      isCard ? 'py-1 text-[11px]' : 'py-1.5 text-[13px]'
                    }`}
                  >
                    <span className="font-bold">{evo.fromName}</span>
                    <span className="text-[#4ade80] flex items-center gap-1 font-bold">
                      <CornerDownRight className="w-3.5 h-3.5" />
                      进化为
                    </span>
                  </div>
                )}
                <div
                  className={`flex items-center justify-between gap-2 px-2.5 rounded-[2px] border-2 ${
                    isCard ? 'py-1' : 'py-2'
                  } ${isRed ? 'border-[#ef4444] bg-[#1f0606]' : 'border-[#22c55e] bg-[#06180d]'}`}
                >
                  <span
                    className={`font-bold whitespace-nowrap ${meta.text} ${
                      isCard ? 'text-[12px]' : 'text-[15px]'
                    }`}
                  >
                    {t.name}
                  </span>
                  <span
                    className={`font-medium text-[#d5e8dc] text-right leading-snug ${
                      isCard ? 'text-[11px]' : 'text-[13px]'
                    }`}
                  >
                    {t.desc}
                  </span>
                </div>
              </div>
            );
          })}

          {activeSynergies.map((syn) => (
            <div
              key={syn.id}
              className={`px-2.5 border-2 border-[#facc15] bg-[#161202] font-bold text-[#facc15] rounded-[2px] ${
                isCard ? 'py-1 text-[11px]' : 'py-2 text-[13px]'
              }`}
            >
              羁绊激活 · {syn.name}：{syn.desc}
            </div>
          ))}
        </section>

        {/* 剩余点数 */}
        <div
          className={`flex items-center justify-between px-3 border-2 border-[#22c55e] bg-black rounded-[2px] ${
            isCard ? 'py-1.5' : 'py-2.5'
          }`}
        >
          <span className={`font-bold text-[#f2fbf5] ${isCard ? 'text-[13px]' : 'text-[15px]'}`}>
            剩余可分配点数
          </span>
          <span
            className={`font-mono font-bold tabular-nums leading-none ${
              isCard ? 'text-[19px]' : 'text-[24px]'
            } ${remaining > 0 ? 'text-[#facc15]' : 'text-[#4ade80]'}`}
          >
            {remaining}
          </span>
        </div>

        {/* 5 项核心属性（双字完整显示） */}
        <section className={`flex flex-col ${isCard ? 'gap-1.5' : 'gap-2.5'}`} aria-label="核心属性加点">
          {CORE_STAT_KEYS.map((key) => {
            const meta = STAT_META[key];
            const val = allocation[key];
            const canSub = val > 0;
            const canAdd = remaining > 0 && val < MAX_STAT_ALLOC;
            const bonusFromTalent = selectedTalents.reduce(
              (sum, t) => sum + (t.statMod?.[key] ?? 0),
              0
            );
            const finalVal = Math.max(0, val + bonusFromTalent);

            return (
              <div
                key={key}
                className={`flex items-center justify-between gap-2 px-3 border-2 border-[#1d4d31] bg-black rounded-[2px] ${
                  isCard ? 'py-1' : 'py-2'
                }`}
              >
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className={`font-bold text-[#f2fbf5] whitespace-nowrap ${isCard ? 'text-[13px]' : 'text-[16px]'}`}>
                    {meta.label}
                  </span>
                  {bonusFromTalent !== 0 && (
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        isCard ? 'text-[11px]' : 'text-[13px]'
                      } ${bonusFromTalent > 0 ? 'text-[#4ade80]' : 'text-[#f87171]'}`}
                    >
                      {bonusFromTalent > 0 ? `+${bonusFromTalent}` : bonusFromTalent} → {finalVal}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onChangeStat(key, -1)}
                    disabled={!canSub}
                    aria-label={`${meta.label}减一`}
                    className={`flex items-center justify-center border-2 border-[#22c55e] bg-black text-[#4ade80] disabled:border-[#1d4d31] disabled:opacity-35 active:scale-95 rounded-[2px] ${
                      isCard ? 'w-7 h-7' : 'w-10 h-10'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                  <span
                    className={`w-7 text-center font-mono font-bold text-[#f2fbf5] tabular-nums ${
                      isCard ? 'text-[16px]' : 'text-[20px]'
                    }`}
                  >
                    {val}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeStat(key, 1)}
                    disabled={!canAdd}
                    aria-label={`${meta.label}加一`}
                    className={`flex items-center justify-center border-2 border-[#22c55e] bg-black text-[#4ade80] disabled:border-[#1d4d31] disabled:opacity-35 active:scale-95 rounded-[2px] ${
                      isCard ? 'w-7 h-7' : 'w-10 h-10'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      </main>

      <div
        className={`shrink-0 w-full bg-black border-t-2 border-[#1d4d31] z-20 ${
          isCard ? 'pl-2.5 pr-[52px] py-1.5' : 'pl-3 pr-[58px] py-2.5'
        }`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRandomize}
            className={`flex items-center justify-center gap-1 border-2 border-[#22c55e] bg-black text-[#f2fbf5] font-bold hover:bg-[#072213] active:scale-[0.98] rounded-[2px] whitespace-nowrap shrink-0 ${
              isCard ? 'h-9 px-3 text-[12px]' : 'h-12 px-4 text-[15px]'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5 text-[#4ade80]" />
            <span>随机分配</span>
          </button>

          <button
            type="button"
            onClick={onStart}
            className={`flex-1 border-2 border-[#4ade80] bg-[#22c55e] text-black font-bold hover:bg-[#4ade80] active:scale-[0.98] rounded-[2px] whitespace-nowrap ${
              isCard ? 'h-9 text-[13px]' : 'h-12 text-[16px]'
            }`}
          >
            开始新人生
          </button>
        </div>
      </div>
    </div>
  );
}
