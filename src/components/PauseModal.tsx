interface PauseModalProps {
  open: boolean;
  onResume: () => void;
  onRestart: () => void;
}

export function PauseModal({ open, onResume, onRestart }: PauseModalProps) {
  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/92 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="已暂停"
    >
      <div className="w-full max-w-[300px] border-2 border-[#22c55e] bg-black p-4 rounded-[2px] flex flex-col gap-2.5">
        <h2 className="text-[20px] font-bold text-[#4ade80] text-center">已暂停</h2>
        <button
          type="button"
          onClick={onResume}
          className="h-12 border-2 border-[#4ade80] bg-[#22c55e] text-black text-[16px] font-bold hover:bg-[#4ade80] rounded-[2px]"
        >
          继续当前人生
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="h-12 border-2 border-[#22c55e] bg-black text-[#f2fbf5] text-[15px] font-bold hover:bg-[#072213] rounded-[2px]"
        >
          重新抽天赋
        </button>
      </div>
    </div>
  );
}
