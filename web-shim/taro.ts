const memoryStorage = new Map<string, string>();

const Taro = {
  getStorageSync(key: string): string {
    try {
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
        return globalThis.localStorage.getItem(key) ?? '';
      }
    } catch {
      // ignore restricted storage
    }
    return memoryStorage.get(key) ?? '';
  },

  setStorageSync(key: string, data: string): void {
    const val = typeof data === 'string' ? data : JSON.stringify(data);
    try {
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
        globalThis.localStorage.setItem(key, val);
        return;
      }
    } catch {
      // ignore restricted storage
    }
    memoryStorage.set(key, val);
  },

  getSystemInfoSync(): { windowHeight: number; windowWidth: number } {
    const h =
      typeof globalThis !== 'undefined' && typeof (globalThis as { innerHeight?: number }).innerHeight === 'number'
        ? (globalThis as { innerHeight: number }).innerHeight
        : 844;
    const w =
      typeof globalThis !== 'undefined' && typeof (globalThis as { innerWidth?: number }).innerWidth === 'number'
        ? (globalThis as { innerWidth: number }).innerWidth
        : 390;
    return { windowHeight: h, windowWidth: w };
  },

  showToast(_opts: { title: string; icon?: string; duration?: number }): void {},
};

export default Taro;
export { Taro };
