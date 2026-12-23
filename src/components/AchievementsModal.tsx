import { useState } from 'react';
import { ScrollView, Text, View } from '@tarojs/components';
import { ACHIEVEMENTS, EVENTS, RARITY_META, TALENTS } from '../game/data';
import { ENDINGS_100 } from '../game/endings';
import { computeDrawOddsBoost } from '../game/engine';
import { PersistedProgress } from '../game/types';
import { soundFX } from '../utils/audio';
import '../app.css';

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
    <View className="modal-mask">
      <View className="modal-box">
        <View
          className="row-between"
          style={{
            padding: '8px 12px',
            borderBottomWidth: '2px',
            borderBottomStyle: 'solid',
            borderBottomColor: '#1d4d31',
          }}
        >
          <Text style={{ fontSize: '16px', fontWeight: 700, color: '#4ade80' }}>
            图鉴与统计
          </Text>
          <View
            onClick={() => {
              soundFX.click();
              onClose();
            }}
            className="stat-step-btn"
            style={{ width: '34px', height: '34px', borderColor: '#1d4d31' }}
          >
            <Text style={{ fontSize: '16px', fontWeight: 700, color: '#f2fbf5' }}>✕</Text>
          </View>
        </View>

        <View className="codex-stats-grid">
          <View className="codex-stat-cell">
            <Text style={{ fontSize: '14px', fontWeight: 700, color: '#f2fbf5' }}>
              已重开 {progress.totalLives} 次
            </Text>
            <Text style={{ fontSize: '12px', fontWeight: 700, color: '#c084fc' }}>
              史诗爆率 +{odds.epicBonusPct}%
            </Text>
          </View>
          <View className="codex-stat-cell">
            <Text style={{ fontSize: '14px', fontWeight: 700, color: '#f2fbf5' }}>
              成就 {progress.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </Text>
            <Text style={{ fontSize: '12px', fontWeight: 700, color: '#facc15' }}>
              传说爆率 +{odds.legendBonusPct}%
            </Text>
          </View>
          <View className="codex-stat-cell">
            <Text style={{ fontSize: '13px', color: '#93b39f' }}>事件收集率</Text>
            <Text style={{ fontSize: '15px', fontWeight: 700, color: '#4ade80', fontFamily: 'monospace' }}>
              {eventRate}%
            </Text>
          </View>
          <View className="codex-stat-cell">
            <Text style={{ fontSize: '13px', color: '#93b39f' }}>天赋收集率</Text>
            <Text style={{ fontSize: '15px', fontWeight: 700, color: '#38bdf8', fontFamily: 'monospace' }}>
              {talentRate}%
            </Text>
          </View>
        </View>

        <View className="codex-tabs">
          {(
            [
              ['endings', `结局 ${progress.unlockedEndings.length}/100`],
              ['achievements', `成就 ${progress.unlockedAchievements.length}/${ACHIEVEMENTS.length}`],
              ['history', `战绩 ${progress.history.length}`],
            ] as const
          ).map(([id, label]) => {
            const active = tab === id;
            return (
              <View
                key={id}
                onClick={() => {
                  soundFX.click();
                  setTab(id);
                }}
                className={active ? 'codex-tab-active' : 'codex-tab'}
              >
                <Text
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: active ? '#4ade80' : '#93b39f',
                  }}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>

        <ScrollView scrollY className="scroll-area" style={{ padding: '12px' }}>
          <View className="col-stack gap-8">
            {tab === 'endings' &&
              ENDINGS_100.map((end) => {
                const ok = unlockedEndSet.has(end.id);
                const meta = RARITY_META[end.rarity];
                return (
                  <View
                    key={end.id}
                    className={`codex-item ${ok ? 'codex-item-on' : 'codex-item-off'}`}
                  >
                    <View className="row-between">
                      <Text
                        style={{
                          fontSize: '14px',
                          fontWeight: 700,
                          color: ok ? meta.accent : '#8da397',
                        }}
                      >
                        #{String(end.index).padStart(3, '0')} {ok ? end.title : '未解锁结局'}
                      </Text>
                      {ok && end.isHidden && (
                        <Text style={{ fontSize: '12px', fontWeight: 700, color: '#facc15' }}>
                          隐藏
                        </Text>
                      )}
                    </View>
                    <Text style={{ fontSize: '12px', color: '#a6bfb1' }}>
                      {ok ? end.desc : '多试试不同属性与社会选择即可解锁'}
                    </Text>
                  </View>
                );
              })}

            {tab === 'achievements' &&
              ACHIEVEMENTS.map((ach) => {
                const ok = unlockedAchSet.has(ach.id);
                const meta = RARITY_META[ach.rarity];
                return (
                  <View
                    key={ach.id}
                    className={`codex-item ${ok ? 'codex-item-on' : 'codex-item-off'}`}
                  >
                    <View className="row-between">
                      <Text
                        style={{
                          fontSize: '14px',
                          fontWeight: 700,
                          color: ok ? meta.accent : '#8da397',
                        }}
                      >
                        {ach.name}
                      </Text>
                      <Text style={{ fontSize: '12px', fontWeight: 700, color: '#93b39f' }}>
                        {ok ? '已达成' : meta.label}
                      </Text>
                    </View>
                    <Text style={{ fontSize: '12px', color: '#a6bfb1' }}>{ach.desc}</Text>
                  </View>
                );
              })}

            {tab === 'history' &&
              (progress.history.length === 0 ? (
                <Text
                  style={{
                    paddingTop: '40px',
                    paddingBottom: '40px',
                    textAlign: 'center',
                    fontSize: '14px',
                    color: '#93b39f',
                  }}
                >
                  还没有完成过人生记录，先走完一局吧。
                </Text>
              ) : (
                progress.history.map((run) => (
                  <View key={run.id} className="codex-item codex-item-off">
                    <View className="row-between">
                      <Text style={{ fontSize: '14px', fontWeight: 700, color: '#f2fbf5' }}>
                        #{String(run.endingIndex).padStart(3, '0')} {run.endingTitle}
                      </Text>
                      <Text
                        style={{
                          fontFamily: 'monospace',
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#4ade80',
                        }}
                      >
                        {run.rank} · {run.score}
                      </Text>
                    </View>
                    <Text style={{ fontSize: '12px', color: '#93b39f' }}>
                      享年 {run.age} 岁 · {run.commentTitle}
                    </Text>
                  </View>
                ))
              ))}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
