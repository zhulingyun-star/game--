import { Button, ScrollView, Text, View } from '@tarojs/components';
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
    <View className="screen-root">
      <ScrollView
        scrollY
        className={`scroll-area ${isCard ? 'scroll-pad-card' : 'scroll-pad-full'}`}
      >
        <View className={`col-stack ${isCard ? 'gap-8' : 'gap-12'}`}>
          <View className="row-between">
            <Text className={isCard ? 'h1-card' : 'h1-full'}>分配五维属性</Text>
            <Button
              plain
              onClick={onBack}
              className="util-btn-icon"
              style={{ color: '#4ade80', fontSize: isCard ? '12px' : '13px' }}
            >
              <Text>重选天赋</Text>
            </Button>
          </View>

          <View className={`col-stack ${isCard ? 'gap-4' : 'gap-8'}`}>
            {selectedTalents.map((t) => {
              const evo = evolutions.find((e) => e.toTalent.id === t.id);
              const meta = RARITY_META[t.rarity];
              const isRed = t.rarity === 4;
              return (
                <View key={t.id} className="col-stack gap-4">
                  {evo && (
                    <View
                      className="evo-banner"
                      style={{
                        paddingTop: isCard ? '4px' : '6px',
                        paddingBottom: isCard ? '4px' : '6px',
                        fontSize: isCard ? '11px' : '13px',
                      }}
                    >
                      <Text style={{ fontWeight: 700 }}>{evo.fromName}</Text>
                      <Text style={{ color: '#4ade80', fontWeight: 700 }}>
                        ↘ 进化为
                      </Text>
                    </View>
                  )}
                  <View
                    className={`talent-item ${isCard ? 'talent-item-card' : 'talent-item-full'}`}
                    style={{
                      borderColor: isRed ? '#ef4444' : '#22c55e',
                      backgroundColor: isRed ? '#1f0606' : '#06180d',
                    }}
                  >
                    <Text
                      className={isCard ? 'talent-name-card' : 'talent-name-full'}
                      style={{ color: meta.accent }}
                    >
                      {t.name}
                    </Text>
                    <Text className={isCard ? 'talent-desc-card' : 'talent-desc-full'}>
                      {t.desc}
                    </Text>
                  </View>
                </View>
              );
            })}

            {activeSynergies.map((syn) => (
              <View
                key={syn.id}
                className="synergy-banner"
                style={{ fontSize: isCard ? '11px' : '13px' }}
              >
                <Text>
                  羁绊激活 · {syn.name}：{syn.desc}
                </Text>
              </View>
            ))}
          </View>

          <View
            className="points-box"
            style={{
              paddingTop: isCard ? '6px' : '10px',
              paddingBottom: isCard ? '6px' : '10px',
            }}
          >
            <Text style={{ fontWeight: 700, fontSize: isCard ? '13px' : '15px', color: '#f2fbf5' }}>
              剩余可分配点数
            </Text>
            <Text
              style={{
                fontWeight: 700,
                fontFamily: 'monospace',
                fontSize: isCard ? '19px' : '24px',
                color: remaining > 0 ? '#facc15' : '#4ade80',
              }}
            >
              {remaining}
            </Text>
          </View>

          <View className={`col-stack ${isCard ? 'gap-6' : 'gap-10'}`}>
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
                <View
                  key={key}
                  className="stat-row-box"
                  style={{
                    paddingTop: isCard ? '5px' : '8px',
                    paddingBottom: isCard ? '5px' : '8px',
                  }}
                >
                  <View className="row-center">
                    <Text
                      style={{
                        fontWeight: 700,
                        color: '#f2fbf5',
                        fontSize: isCard ? '13px' : '16px',
                      }}
                    >
                      {meta.label}
                    </Text>
                    {bonusFromTalent !== 0 && (
                      <Text
                        style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          fontSize: isCard ? '11px' : '13px',
                          color: bonusFromTalent > 0 ? '#4ade80' : '#f87171',
                        }}
                      >
                        {bonusFromTalent > 0 ? `+${bonusFromTalent}` : bonusFromTalent} → {finalVal}
                      </Text>
                    )}
                  </View>

                  <View className="row-center">
                    <Button
                      plain
                      onClick={() => onChangeStat(key, -1)}
                      disabled={!canSub}
                      className={`${canSub ? 'stat-step-btn' : 'stat-step-btn-disabled'} ${
                        isCard ? 'step-card' : 'step-full'
                      }`}
                    >
                      <Text>-</Text>
                    </Button>
                    <Text
                      className="stat-val-num"
                      style={{ fontSize: isCard ? '16px' : '20px', fontFamily: 'monospace' }}
                    >
                      {val}
                    </Text>
                    <Button
                      plain
                      onClick={() => onChangeStat(key, 1)}
                      disabled={!canAdd}
                      className={`${canAdd ? 'stat-step-btn' : 'stat-step-btn-disabled'} ${
                        isCard ? 'step-card' : 'step-full'
                      }`}
                    >
                      <Text>+</Text>
                    </Button>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View className={`footer-bar ${isCard ? 'footer-bar-card' : 'footer-bar-full'}`}>
        <View className="row-center">
          <Button
            plain
            onClick={onRandomize}
            className={`btn-secondary ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
          >
            <Text>随机分配</Text>
          </Button>
          <Button
            plain
            onClick={onStart}
            className={`btn-primary ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
          >
            <Text>开始新人生</Text>
          </Button>
        </View>
      </View>
    </View>
  );
}
