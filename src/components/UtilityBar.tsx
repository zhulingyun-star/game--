import { Button, Text, View } from '@tarojs/components';
import { ViewMode } from '../game/types';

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

  return (
    <View className={`utility-bar ${isCard ? 'utility-bar-card' : 'utility-bar-full'}`}>
      <Text className={`brand-title ${isCard ? 'brand-title-card' : 'brand-title-full'}`}>
        再来一局
      </Text>

      <View className="nav-row">
        <Button
          plain
          onClick={onToggleViewMode}
          className={`util-btn-mode ${isCard ? 'util-btn-mode-card' : 'util-btn-mode-full'}`}
        >
          <Text>{isCard ? '全屏' : '小窗'}</Text>
        </Button>

        <Button
          plain
          onClick={onOpenCodex}
          className={`util-btn-codex ${isCard ? 'util-btn-card' : 'util-btn-full'}`}
        >
          <Text>图鉴 {unlockedEndingsCount}/100</Text>
        </Button>

        <Button plain onClick={onToggleMute} className={iconCls}>
          <Text style={{ color: muted ? '#698273' : '#4ade80' }}>
            {muted ? '静音' : '声效'}
          </Text>
        </Button>

        {showPause && (
          <Button plain onClick={onOpenPause} className={iconCls}>
            <Text>暂停</Text>
          </Button>
        )}

        <Button plain onClick={onRestart} className={iconCls}>
          <Text>重开</Text>
        </Button>
      </View>
    </View>
  );
}
