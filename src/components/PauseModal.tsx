import { Button, Text, View } from '@tarojs/components';

interface PauseModalProps {
  open: boolean;
  onResume: () => void;
  onRestart: () => void;
}

export function PauseModal({ open, onResume, onRestart }: PauseModalProps) {
  if (!open) return null;

  return (
    <View className="modal-mask">
      <View className="pause-box">
        <Text
          style={{
            fontSize: '20px',
            fontWeight: 700,
            color: '#4ade80',
            textAlign: 'center',
          }}
        >
          已暂停
        </Text>
        <Button plain onClick={onResume} className="btn-primary btn-h-full btn-full-width">
          <Text>继续当前人生</Text>
        </Button>
        <Button plain onClick={onRestart} className="btn-secondary btn-h-full btn-full-width">
          <Text>重新抽天赋</Text>
        </Button>
      </View>
    </View>
  );
}
