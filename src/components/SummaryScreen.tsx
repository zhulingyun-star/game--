import { ScrollView, Text, View } from '@tarojs/components';
import { RARITY_META, STAT_META } from '../game/data';
import { ALL_STAT_KEYS } from '../game/engine';
import { LifeRunSummary, ViewMode } from '../game/types';
import '../app.css';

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
  const btnFs = isCard ? 'btn-fs-card' : 'btn-fs-full';
  const endCode = `#${String(summary.endingIndex).padStart(3, '0')}`;

  return (
    <View className="screen-root" style={{ backgroundColor: '#000000' }}>
      <ScrollView
        scrollY
        className={`scroll-area ${isCard ? 'scroll-pad-card' : 'scroll-pad-full'}`}
      >
        <View className={`col-stack ${isCard ? 'gap-8' : 'gap-12'}`}>
          <View
            className="summary-card"
            style={{
              padding: isCard ? '10px' : '14px',
              gap: isCard ? '8px' : '12px',
            }}
          >
            <View className="summary-top-row">
              <Text
                style={{
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  fontSize: isCard ? '12px' : '14px',
                  color: summary.isHiddenEnding ? '#facc15' : '#38bdf8',
                }}
              >
                {endCode} · {summary.isHiddenEnding ? '隐藏结局' : '普通结局'}
              </Text>
              <Text
                style={{
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  fontSize: isCard ? '13px' : '16px',
                  color: '#4ade80',
                }}
              >
                {summary.rank} · {summary.score}
              </Text>
            </View>

            <View className="col-stack gap-4">
              <Text
                style={{
                  fontWeight: 700,
                  color: '#f2fbf5',
                  fontSize: isCard ? '20px' : '26px',
                  lineHeight: isCard ? '24px' : '32px',
                }}
              >
                {summary.endingTitle}
              </Text>
              <Text
                style={{
                  fontWeight: 500,
                  color: '#b8d4c2',
                  fontSize: isCard ? '12px' : '15px',
                  lineHeight: isCard ? '18px' : '22px',
                }}
              >
                {summary.endingDesc}
              </Text>
            </View>

            <View
              className="roast-box"
              style={{ padding: isCard ? '8px' : '12px' }}
            >
              <Text
                style={{
                  fontWeight: 700,
                  color: '#4ade80',
                  fontSize: isCard ? '12px' : '15px',
                }}
              >
                锐评：{summary.commentTitle}
              </Text>
              <Text
                style={{
                  fontWeight: 500,
                  color: '#f2fbf5',
                  fontSize: isCard ? '12px' : '14px',
                  lineHeight: isCard ? '18px' : '21px',
                }}
              >
                {summary.roastComment}
              </Text>
            </View>

            <View className="hud-grid">
              {ALL_STAT_KEYS.map((k) => (
                <View key={k} className="hud-cell">
                  <Text
                    style={{
                      fontWeight: 700,
                      color: '#93b39f',
                      fontSize: isCard ? '10px' : '12px',
                    }}
                  >
                    {STAT_META[k].label}
                  </Text>
                  <Text
                    style={{
                      fontWeight: 700,
                      fontFamily: 'monospace',
                      color: '#4ade80',
                      fontSize: isCard ? '14px' : '18px',
                    }}
                  >
                    {summary.peakStats[k]}
                  </Text>
                </View>
              ))}
            </View>

            <View
              className="row-between"
              style={{
                paddingTop: '6px',
                borderTopWidth: '1px',
                borderTopStyle: 'solid',
                borderTopColor: '#1d4d31',
              }}
            >
              <Text style={{ fontWeight: 700, color: '#93b39f', fontSize: isCard ? '11px' : '13px' }}>
                享年 {summary.age} 岁
              </Text>
              <Text style={{ fontWeight: 700, color: '#93b39f', fontSize: isCard ? '11px' : '13px' }}>
                机制触发 {summary.mechanicTriggers} 次
              </Text>
              <Text style={{ fontWeight: 700, color: '#93b39f', fontSize: isCard ? '11px' : '13px' }}>
                图鉴 {unlockedEndingsCount}/100
              </Text>
            </View>

            {(summary.synergyNames.length > 0 || summary.newAchievementIds.length > 0) && (
              <View className="row-wrap">
                {summary.synergyNames.length > 0 && (
                  <Text style={{ fontWeight: 700, color: '#facc15', fontSize: isCard ? '11px' : '13px' }}>
                    羁绊：{summary.synergyNames.join(' / ')}
                  </Text>
                )}
                {summary.newAchievementIds.length > 0 && (
                  <Text style={{ fontWeight: 700, color: '#facc15', fontSize: isCard ? '11px' : '13px' }}>
                    新解锁成就 {summary.newAchievementIds.length} 项
                  </Text>
                )}
              </View>
            )}

            <Text style={{ fontWeight: 500, color: '#93b39f', fontSize: isCard ? '11px' : '13px' }}>
              落幕：{summary.deathReason}
            </Text>
          </View>

          <View
            onClick={onOpenCodex}
            className={`btn-secondary btn-full-width ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
          >
            <Text className={`btn-txt-light ${btnFs}`}>查看 100 结局图鉴</Text>
          </View>

          <View className="col-stack gap-6">
            <Text style={{ fontWeight: 700, color: '#f2fbf5', fontSize: isCard ? '12px' : '14px' }}>
              选 1 个天赋锁定，下辈子必出
            </Text>
            {summary.talents.map((t) => {
              const isLocked = lockedTalentId === t.id;
              const meta = RARITY_META[t.rarity];
              return (
                <View
                  key={t.id}
                  onClick={() => onLockTalent(t.id)}
                  className={`lock-item ${isLocked ? 'lock-item-on' : 'lock-item-off'}`}
                  style={{
                    minHeight: isCard ? '36px' : '44px',
                    paddingTop: isCard ? '6px' : '8px',
                    paddingBottom: isCard ? '6px' : '8px',
                  }}
                >
                  <Text
                    style={{
                      fontWeight: 700,
                      color: meta.accent,
                      fontSize: isCard ? '13px' : '15px',
                    }}
                  >
                    {t.name}
                  </Text>
                  <Text
                    style={{
                      fontWeight: 700,
                      color: isLocked ? '#facc15' : '#93b39f',
                      fontSize: isCard ? '11px' : '13px',
                    }}
                  >
                    {isLocked ? '[已锁定]' : '点击锁定'}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View className={`footer-bar ${isCard ? 'footer-bar-card' : 'footer-bar-full'}`}>
        <View
          onClick={onRestart}
          className={`btn-primary btn-full-width ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
        >
          <Text className={`btn-txt-dark ${btnFs}`}>再来一局</Text>
        </View>
      </View>
    </View>
  );
}
