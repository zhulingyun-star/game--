import { BookOpen, Maximize2, Minimize2, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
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

  return (
    <header
      className={`sticky top-0 z-30 flex items-center justify-between bg-black border-b-2 border-[#1d4d31] shrink-0 ${
        isCard ? 'pl-2.5 pr-[52px] h-9' : 'pl-3 pr-[58px] h-11'
      }`}
    >
      <span
        className={`font-bold tracking-tight text-[#4ade80] whitespace-nowrap shrink-0 ${
          isCard ? 'text-[14px]' : 'text-[16px]'
        }`}
      >
        再来一局
      </span>

      <nav className="flex items-center gap-1" aria-label="快捷工具">
        <button
          type="button"
          onClick={onToggleViewMode}
          aria-label={isCard ? '切换全屏落地页' : '切换兴趣卡小窗'}
          className={`flex items-center gap-1 px-2 border-2 border-[#22c55e] bg-[#072213] text-[#4ade80] font-bold hover:bg-[#0d3820] active:scale-[0.97] transition-colors whitespace-nowrap shrink-0 rounded-[2px] ${
            isCard ? 'h-6 text-[11px]' : 'h-7 text-[12px]'
          }`}
        >
          {isCard ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
          <span>{isCard ? '全屏' : '小窗'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCodex}
          aria-label="打开图鉴"
          className={`flex items-center gap-1 px-1.5 font-bold text-[#f2fbf5] hover:text-[#4ade80] border-2 border-transparent hover:border-[#22c55e] transition-colors whitespace-nowrap shrink-0 tabular-nums ${
            isCard ? 'h-6 text-[12px]' : 'h-8 text-[13px]'
          }`}
        >
          <BookOpen className={isCard ? 'w-3.5 h-3.5 text-[#22c55e]' : 'w-4 h-4 text-[#22c55e]'} />
          <span>{unlockedEndingsCount}/100</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? '开启音效' : '静音'}
          className={`flex items-center justify-center text-[#93b39f] hover:text-[#4ade80] transition-colors shrink-0 ${
            isCard ? 'w-6 h-6' : 'w-8 h-8'
          }`}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {showPause && (
          <button
            type="button"
            onClick={onOpenPause}
            aria-label="暂停"
            className={`flex items-center justify-center text-[#93b39f] hover:text-[#4ade80] transition-colors shrink-0 ${
              isCard ? 'w-6 h-6' : 'w-8 h-8'
            }`}
          >
            <Pause className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onRestart}
          aria-label="重新抽天赋"
          className={`flex items-center justify-center text-[#93b39f] hover:text-[#4ade80] transition-colors shrink-0 ${
            isCard ? 'w-6 h-6' : 'w-8 h-8'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </nav>
    </header>
  );
}
