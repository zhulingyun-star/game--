import { Text, View } from '@tarojs/components';
import { ViewMode } from '../game/types';
import '../app.css';

interface UtilityBarProps {
  muted: boolean;
  showPause: boolean;
  viewMode: ViewMode;
  unlockedEndingsCount: number;
  onToggleMute: () => void;
  onToggleViewMode: () => void;
  onOpenCodex: () => void;
  onOpenPause: () => void;
  onRestart: () => void;
}

export function UtilityBar({
  muted,
  showPause,
  viewMode,
  unlockedEndingsCount,
  onToggleMute,
  onToggleViewMode,
  onOpenCodex,
  onOpenPause,
  onRestart,
}: UtilityBarProps) {
  const isCard = viewMode === 'card';
  const iconCls = isCard ? 'util-btn-icon util-btn-card' : 'util-btn-icon util-btn-full';
  const mutedTxtCls = isCard ? 'txt-util-muted-card' : 'txt-util-muted-full';

  return (
    <View className={`utility-bar ${isCard ? 'utility-bar-card' : 'utility-bar-full'}`}>
      <Text className={`brand-title ${isCard ? 'brand-title-card' : 'brand-title-full'}`}>
        再来一局
      </Text>

      <View className="nav-row">
        <View
          onClick={onToggleViewMode}
          className={`util-btn-mode ${isCard ? 'util-btn-mode-card' : 'util-btn-mode-full'}`}
        >
          <Text className={isCard ? 'txt-util-mode-card' : 'txt-util-mode-full'}>
            {isCard ? '全屏' : '小窗'}
          </Text>
        </View>

        <View
          onClick={onOpenCodex}
          className={`util-btn-codex ${isCard ? 'util-btn-card' : 'util-btn-full'}`}
        >
          <Text className={isCard ? 'txt-util-light-card' : 'txt-util-light-full'}>
            图鉴 {unlockedEndingsCount}/100
          </Text>
        </View>

        <View onClick={onToggleMute} className={iconCls}>
          <Text
            className={mutedTxtCls}
            style={{ color: muted ? '#698273' : '#4ade80' }}
          >
            {muted ? '静音' : '声效'}
          </Text>
        </View>

        {showPause && (
          <View onClick={onOpenPause} className={iconCls}>
            <Text className={mutedTxtCls}>暂停</Text>
          </View>
        )}

        <View onClick={onRestart} className={iconCls}>
          <Text className={mutedTxtCls}>重开</Text>
        </View>
      </View>
    </View>
  );
}
