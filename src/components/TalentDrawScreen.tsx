import { ScrollView, Text, View } from '@tarojs/components';
import { RARITY_META } from '../game/data';
import { DrawOddsBoost, Talent, ViewMode } from '../game/types';
import '../app.css';

interface TalentDrawScreenProps {
  talents: Talent[];
  selectedIds: string[];
  lockedTalentId: string | null;
  oddsBoost: DrawOddsBoost;
  rerollsLeft: number;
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
  rerollsLeft,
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
  const canReroll = rerollsLeft > 0;
  const btnFs = isCard ? 'btn-fs-card' : 'btn-fs-full';

  return (
    <View className="screen-root" style={{ backgroundColor: '#000000' }}>
      <ScrollView
        scrollY
        className={`scroll-area ${isCard ? 'scroll-pad-card' : 'scroll-pad-full'}`}
      >
        <View className="section-head">
          <Text
            className={isCard ? 'h1-card' : 'h1-full'}
            style={{ color: '#f2fbf5', fontWeight: 700 }}
          >
            十选三 · 抽天赋
          </Text>
          <Text
            className={isCard ? 'sub-badge-card' : 'sub-badge-full'}
            style={{ color: hasRed ? '#ff4d4f' : '#4ade80', fontWeight: 700 }}
          >
            {hasRed
              ? '红阶降临！'
              : hasBoost
              ? `传说爆率 +${oddsBoost.legendBonusPct}%`
              : `已选 ${selectedIds.length}/3`}
          </Text>
        </View>

        <View className={`col-stack ${isCard ? 'gap-4' : 'gap-6'}`}>
          {talents.map((t) => {
            const isSelected = selectedIds.includes(t.id);
            const isLocked = lockedTalentId === t.id;
            const isRed = t.rarity === 4;
            const disabled = !isSelected && selectedIds.length >= 3;
            const meta = RARITY_META[t.rarity];

            const cardStateCls = isSelected
              ? isRed
                ? 'talent-red-selected'
                : 'talent-selected'
              : disabled
              ? 'talent-disabled'
              : isRed
              ? 'talent-red'
              : 'talent-normal';

            return (
              <View
                key={t.id}
                onClick={() => {
                  if (!disabled) onToggleTalent(t.id);
                }}
                className={`talent-item ${isCard ? 'talent-item-card' : 'talent-item-full'} ${cardStateCls}`}
              >
                <View className="row-between">
                  <View className="row-center">
                    {isLocked && (
                      <Text
                        className={isCard ? 'talent-name-card' : 'talent-name-full'}
                        style={{ color: '#facc15', fontWeight: 700 }}
                      >
                        [锁]
                      </Text>
                    )}
                    <Text
                      className={isCard ? 'talent-name-card' : 'talent-name-full'}
                      style={{ color: meta.accent, fontWeight: 700 }}
                    >
                      {t.name}
                    </Text>
                  </View>
                  <Text
                    className={isCard ? 'sub-badge-card' : 'sub-badge-full'}
                    style={{ color: isRed ? '#ff7875' : '#93b39f', fontWeight: 700 }}
                  >
                    {isRed ? '红色' : t.isMechanic ? '机制' : t.evolvePool ? '盲盒' : meta.label}
                  </Text>
                </View>
                <Text
                  className={isCard ? 'talent-desc-card' : 'talent-desc-full'}
                  style={{ color: '#d5e8dc' }}
                >
                  {t.desc}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View className={`footer-bar ${isCard ? 'footer-bar-card' : 'footer-bar-full'}`}>
        <View className="row-center">
          <View
            onClick={() => {
              if (canReroll) onReroll();
            }}
            className={`${
              canReroll ? 'btn-secondary' : 'btn-secondary-disabled'
            } ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
          >
            <Text className={`${canReroll ? 'btn-txt-light' : 'btn-txt-muted'} ${btnFs}`}>
              {canReroll ? `重抽 (${rerollsLeft})` : '重抽 (0)'}
            </Text>
          </View>

          <View
            onClick={onRandomPick}
            className={`btn-secondary ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
          >
            <Text className={`btn-txt-light ${btnFs}`}>随机</Text>
          </View>

          <View
            onClick={() => {
              if (ready) onConfirm();
            }}
            className={`${
              ready ? 'btn-primary' : 'btn-primary-disabled'
            } ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
          >
            <Text className={`${ready ? 'btn-txt-dark' : 'btn-txt-muted'} ${btnFs}`}>
              {ready ? '确认开局 (3/3)' : `请选 3 个 (${selectedIds.length}/3)`}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
