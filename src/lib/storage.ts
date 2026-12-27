import Taro from '@tarojs/taro'
import { setStorageAdapter } from '@/game/engine'

// Taro storage 适配器注入
setStorageAdapter({
  get(key: string): string | null {
    try {
      return Taro.getStorageSync(key) || null
    } catch {
      return null
    }
  },
  set(key: string, value: string): void {
    try {
      Taro.setStorageSync(key, value)
    } catch {
      // ignore
    }
  },
})
