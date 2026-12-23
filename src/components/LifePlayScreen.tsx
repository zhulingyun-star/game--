import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from '@tarojs/components';
import { RARITY_META, STAT_META } from '../game/data';
import { ALL_STAT_KEYS, checkOptionRequirement, formatDelta } from '../game/engine';
import { ChoiceOption, SimulationState, Stats, ViewMode } from '../game/types';
import '../app.css';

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
  const btnFs = isCard ? 'btn-fs-card' : 'btn-fs-full';
  const stickBottomRef = useRef(true);
  const [scrollTopVal, setScrollTopVal] = useState(0);
  const [showJumpBottom, setShowJumpBottom] = useState(false);

  const prevStatsRef = useRef<Stats>(sim.stats);
  const [deltas, setDeltas] = useState<Partial<Stats>>({});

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
    }
  }, [sim.stats]);

  useEffect(() => {
    if (stickBottomRef.current) {
      setScrollTopVal((n) => (n >= 999999 ? 999998 : 999999 + sim.logs.length));
    }
  }, [sim.logs.length, sim.pendingChoice, sim.ended]);

  const handleScroll = (e: { detail: { scrollTop: number; scrollHeight: number } }) => {
    const top = e?.detail?.scrollTop ?? 0;
    const height = e?.detail?.scrollHeight ?? 0;
    const nearBottom = height <= 0 || height - top < 520;
    stickBottomRef.current = nearBottom;
    setShowJumpBottom(!nearBottom && sim.logs.length > 6);
  };

  const jumpToBottom = () => {
    stickBottomRef.current = true;
    setShowJumpBottom(false);
    setScrollTopVal((n) => (n >= 1000500 ? 1000400 : n + 50));
  };

  const currentStage =
    sim.logs.length > 0 ? sim.logs[sim.logs.length - 1].stageLabel : '降生';

  const toastCls =
    toastTone === 'red' || toastTone === 'shock'
      ? 'toast-shock'
      : toastTone === 'bad'
      ? 'toast-bad'
      : 'toast-good';

  const toastColor =
    toastTone === 'red' || toastTone === 'shock'
      ? '#ff7875'
      : toastTone === 'bad'
      ? '#fbbf24'
      : '#4ade80';

  return (
    <View className="screen-root" style={{ backgroundColor: '#000000' }}>
      <View className={`hud-bar ${isCard ? 'hud-bar-card' : 'hud-bar-full'}`}>
        <View className="hud-grid">
          {ALL_STAT_KEYS.map((k) => {
            const meta = STAT_META[k];
            const val = sim.stats[k];
            const d = deltas[k];
            return (
              <View key={k} className="hud-cell">
                <Text
                  className="hud-label"
                  style={{ fontSize: isCard ? '10px' : '11px', color: '#93b39f' }}
                >
                  {meta.label}
                </Text>
                <Text
                  className="hud-num"
                  style={{
                    fontSize: isCard ? '15px' : '17px',
                    color: val >= 10 ? '#facc15' : val <= 1 ? '#f87171' : '#f2fbf5',
                  }}
                >
                  {val}
                </Text>
                {d !== undefined && d !== 0 && (
                  <Text
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      fontFamily: 'monospace',
                      color: d > 0 ? '#4ade80' : '#f87171',
                    }}
                  >
                    {d > 0 ? `+${d}` : d}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      </View>

      {toastText && (
        <View
          key={toastKey}
          className={`toast-bar ${toastCls}`}
          style={{
            paddingLeft: isCard ? '10px' : '12px',
            paddingRight: isCard ? '52px' : '58px',
            paddingTop: isCard ? '4px' : '6px',
            paddingBottom: isCard ? '4px' : '6px',
          }}
        >
          <Text style={{ fontSize: isCard ? '11px' : '13px', fontWeight: 700, color: toastColor }}>
            {toastText}
          </Text>
        </View>
      )}

      <ScrollView
        scrollY
        scrollTop={scrollTopVal}
        onScroll={handleScroll}
        className={`scroll-area ${isCard ? 'scroll-pad-card' : 'scroll-pad-full'}`}
      >
        <View className={`col-stack ${isCard ? 'gap-8' : 'gap-10'}`}>
          <View className="talents-strip">
            <Text style={{ color: '#4ade80', fontWeight: 700, fontSize: isCard ? '11px' : '13px' }}>
              天赋
            </Text>
            {sim.selectedTalents.map((t) => (
              <Text
                key={t.id}
                style={{
                  color: RARITY_META[t.rarity].accent,
                  fontWeight: 700,
                  fontSize: isCard ? '11px' : '13px',
                }}
              >
                {t.name}
              </Text>
            ))}
            {sim.activeSynergies.map((s) => (
              <Text
                key={s.id}
                style={{ color: '#facc15', fontWeight: 700, fontSize: isCard ? '11px' : '13px' }}
              >
                羁绊[{s.name}]
              </Text>
            ))}
            <Text
              style={{
                marginLeft: 'auto',
                color: '#4ade80',
                fontWeight: 700,
                fontSize: isCard ? '11px' : '13px',
              }}
            >
              {currentStage}
            </Text>
          </View>

          {sim.logs.map((entry) => {
            const meta = RARITY_META[entry.rarity];
            const deltaStr = formatDelta(entry.delta);
            const isHigh = entry.rarity >= 2 || entry.isHiddenEnding || entry.isEnding;
            const mainColor =
              entry.rarity === 4
                ? '#ff4d4f'
                : entry.isHiddenEnding
                ? '#facc15'
                : entry.isEnding
                ? '#f87171'
                : isHigh
                ? meta.accent
                : '#f2fbf5';

            return (
              <View
                key={entry.id}
                className="log-row animate-line-in"
                style={{ gap: isCard ? '8px' : '10px' }}
              >
                <Text
                  className={isCard ? 'log-age-card' : 'log-age-full'}
                  style={{ color: '#4ade80' }}
                >
                  {entry.age}岁
                </Text>

                <View className="log-body">
                  <Text
                    style={{
                      fontSize: isCard ? '13px' : '16px',
                      lineHeight: isCard ? '19px' : '24px',
                      fontWeight: isHigh ? 700 : 500,
                      color: mainColor,
                    }}
                  >
                    {entry.isNode ? '[节点] ' : entry.isChain ? '[后续] ' : ''}
                    {entry.text}
                    {deltaStr ? ` [${deltaStr}]` : ''}
                  </Text>

                  {entry.subText && (
                    <Text
                      className="log-subtext"
                      style={{
                        fontSize: isCard ? '12px' : '15px',
                        lineHeight: isCard ? '17px' : '22px',
                        color: '#cbe4d4',
                      }}
                    >
                      {entry.subText}
                    </Text>
                  )}

                  {entry.mechanicNote && (
                    <Text
                      style={{
                        fontWeight: 700,
                        fontSize: isCard ? '11px' : '13px',
                        color: entry.rarity === 4 ? '#ff7875' : '#4ade80',
                      }}
                    >
                      {entry.mechanicNote}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}

          {sim.pendingChoice && (
            <View
              className={`choice-box animate-line-in ${
                sim.pendingChoice.isChain ? 'choice-box-chain' : 'choice-box-normal'
              }`}
              style={{
                padding: isCard ? '8px' : '12px',
                gap: isCard ? '6px' : '10px',
              }}
            >
              <View className="row-between">
                <Text
                  style={{
                    fontWeight: 700,
                    fontSize: isCard ? '13px' : '16px',
                    color: sim.pendingChoice.isChain ? '#facc15' : '#4ade80',
                  }}
                >
                  {sim.pendingChoice.title}
                </Text>
                <Text
                  style={{
                    fontWeight: 700,
                    fontFamily: 'monospace',
                    fontSize: isCard ? '12px' : '14px',
                    color: '#facc15',
                  }}
                >
                  {sim.pendingChoice.age}岁
                </Text>
              </View>

              <Text
                style={{
                  fontWeight: 500,
                  color: '#f2fbf5',
                  fontSize: isCard ? '13px' : '16px',
                  lineHeight: isCard ? '19px' : '24px',
                }}
              >
                {sim.pendingChoice.prompt}
              </Text>

              <View className={`col-stack ${isCard ? 'gap-6' : 'gap-8'}`}>
                {sim.pendingChoice.options.map((opt) => {
                  const req = checkOptionRequirement(opt, sim);
                  return (
                    <View
                      key={opt.id}
                      onClick={() => {
                        if (req.unlocked) onPickChoice(opt);
                      }}
                      className={`choice-opt ${req.unlocked ? 'choice-opt-ok' : 'choice-opt-locked'}`}
                      style={{
                        paddingLeft: isCard ? '10px' : '12px',
                        paddingRight: isCard ? '10px' : '12px',
                        paddingTop: isCard ? '6px' : '10px',
                        paddingBottom: isCard ? '6px' : '10px',
                      }}
                    >
                      <View className="row-between">
                        <Text
                          style={{
                            fontWeight: 700,
                            fontSize: isCard ? '13px' : '15px',
                            color: req.unlocked ? '#f2fbf5' : '#698273',
                            flex: 1,
                            minWidth: 0,
                          }}
                        >
                          {opt.label}
                        </Text>
                        <Text
                          style={{
                            fontWeight: 700,
                            fontSize: isCard ? '12px' : '14px',
                            color: req.unlocked ? '#4ade80' : '#698273',
                            flexShrink: 0,
                          }}
                        >
                          {req.unlocked ? '▸' : '锁'}
                        </Text>
                      </View>
                      {!req.unlocked && req.reason && (
                        <Text
                          style={{
                            fontSize: isCard ? '11px' : '12px',
                            color: '#8ba395',
                          }}
                        >
                          {req.reason}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {sim.ended && (
            <View className="ended-banner animate-line-in">
              <Text
                style={{
                  fontWeight: 700,
                  color: '#facc15',
                  fontSize: isCard ? '14px' : '16px',
                }}
              >
                {sim.isHiddenEnding ? '隐藏结局已触发' : '本局人生落幕'}
              </Text>
              <Text
                style={{
                  marginTop: '3px',
                  fontWeight: 500,
                  color: '#f2fbf5',
                  fontSize: isCard ? '12px' : '14px',
                }}
              >
                {sim.deathReason}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {showJumpBottom && (
        <View
          onClick={jumpToBottom}
          className="jump-bottom-btn"
          style={{
            paddingTop: isCard ? '6px' : '8px',
            paddingBottom: isCard ? '6px' : '8px',
            paddingLeft: isCard ? '10px' : '12px',
            paddingRight: isCard ? '52px' : '58px',
          }}
        >
          <Text
            style={{
              color: '#4ade80',
              fontWeight: 700,
              fontSize: isCard ? '11px' : '13px',
            }}
          >
            ▾ 正在回看历史记录 · 点此回到最新
          </Text>
        </View>
      )}

      <View className={`footer-bar ${isCard ? 'footer-bar-card' : 'footer-bar-full'}`}>
        {sim.ended ? (
          <View
            onClick={onViewSummary}
            className={`btn-primary btn-full-width ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
          >
            <Text className={`btn-txt-dark ${btnFs}`}>查看毒舌战绩卡</Text>
          </View>
        ) : (
          <View className="row-center">
            <View
              onClick={() => {
                if (!sim.pendingChoice) onNextYear();
              }}
              className={`${
                sim.pendingChoice ? 'btn-primary-disabled' : 'btn-primary'
              } ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
            >
              <Text className={`${sim.pendingChoice ? 'btn-txt-muted' : 'btn-txt-dark'} ${btnFs}`}>
                {sim.pendingChoice ? '请先抉择' : '下一年'}
              </Text>
            </View>

            <View
              onClick={() => {
                if (!sim.pendingChoice) onToggleAuto();
              }}
              className={`${
                sim.pendingChoice
                  ? 'btn-secondary-disabled'
                  : autoPlay
                  ? 'btn-secondary-active'
                  : 'btn-secondary'
              } ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
            >
              <Text
                className={`${
                  sim.pendingChoice
                    ? 'btn-txt-muted'
                    : autoPlay
                    ? 'btn-txt-green'
                    : 'btn-txt-light'
                } ${btnFs}`}
              >
                {autoPlay ? '暂停自动' : '自动播放'}
              </Text>
            </View>

            <View
              onClick={onCycleSpeed}
              className={`btn-secondary ${isCard ? 'btn-h-card' : 'btn-h-full'}`}
            >
              <Text
                className={`btn-txt-green ${btnFs}`}
                style={{ fontFamily: 'monospace' }}
              >
                {speed}x
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
