import { Text, View } from '@tarojs/components';
import '../app.css';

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
        <View onClick={onResume} className="btn-primary btn-h-full btn-full-width">
          <Text className="btn-txt-dark btn-fs-full">继续当前人生</Text>
        </View>
        <View onClick={onRestart} className="btn-secondary btn-h-full btn-full-width">
          <Text className="btn-txt-light btn-fs-full">重新抽天赋</Text>
        </View>
      </View>
    </View>
  );
}
