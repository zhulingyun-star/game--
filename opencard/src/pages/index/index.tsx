import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text } from "@tarojs/components";
import { useLoad, useReady, useDidShow, useCardTaro } from "@tarojs/taro";
import {
  extractOpenCardLoadData,
  resolveCardData,
  type CardData,
  type OpenCardLoadData,
} from "@/services/card-data";
import { navigateToMiniProgram } from "@open-dy/vibecoding-sdk-opencard/runtime/opencard";
import "./index.css";

export default function IndexPage() {
  const taroRef = useRef<openCardTaro>();
  const mountedRef = useRef(true);
  const bootstrappedRef = useRef(false);
  const readyRef = useRef(false);
  const preloadedRef = useRef(false);
  const loadDataRef = useRef<OpenCardLoadData>();
  const [cardData, setCardData] = useState<CardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const bootstrapCardData = useCallback(async () => {
    const taro = taroRef.current;
    if (!taro) {
      return;
    }

    const data = await resolveCardData(taro, loadDataRef.current);
    if (!mountedRef.current) {
      return;
    }
    setCardData(data ?? null);
    setIsLoading(false);
  }, []);

  const tryBootstrapCardData = useCallback(() => {
    if (bootstrappedRef.current || !taroRef.current) {
      return;
    }
    bootstrappedRef.current = true;
    void bootstrapCardData();
  }, [bootstrapCardData]);

  useLoad((...args: unknown[]) => {
    const query = args[0] as Record<string, unknown> | undefined;
    const data = args[1] as OpenCardLoadData | undefined;
    loadDataRef.current = extractOpenCardLoadData(query, data);
    tryBootstrapCardData();
  });

  useCardTaro((taro) => {
    taroRef.current = taro;
    tryBootstrapCardData();
  });

  // 卡面就绪后预加载目标小程序，加快整卡点击跳转
  const tryPreloadMiniApp = useCallback(() => {
    const taro = taroRef.current;
    if (!readyRef.current || preloadedRef.current || !taro) {
      return;
    }
    preloadedRef.current = true;
    void taro.preloadMiniApp({ appList: ["tt8952ffef1727981001"] });
  }, []);

  useReady(() => {
    readyRef.current = true;
    tryPreloadMiniApp();
  });

  useDidShow(() => {
    tryPreloadMiniApp();
  });

  // 点击卡面任意位置：跳转到落地页（直接进入天赋十连抽阶段）
  const handleCardTap = useCallback(() => {
    const taro = taroRef.current;
    if (!taro) {
      return;
    }
    void navigateToMiniProgram(taro, {
      path: "pages/index/index?from=card&stage=talent_draw",
    });
  }, []);

  const initialView = cardData?.views?.initial;
  const title = initialView?.title ?? "再来一局人生";
  const subtitle = initialView?.subtitle ?? "十连抽天赋 · 自由分配属性";
  const highlight = initialView?.highlight ?? "点击开启新人生";

  return (
    <View className="widget-root" onClick={handleCardTap}>
      <View
        className="widget-body widget-adaptive"
        __lynx_timing_flag="__lynx_timing_actual_fmp"
      >
        <View className="terminal-card">
          {/* 顶部装饰条 */}
          <View className="terminal-header">
            <View className="terminal-dots">
              <View className="dot dot-red" />
              <View className="dot dot-yellow" />
              <View className="dot dot-green" />
            </View>
            <Text className="terminal-title">life_restart.exe</Text>
          </View>

          {/* 主标题区 */}
          <View className="title-section">
            <Text className="main-title">{title}</Text>
            <Text className="sub-title">{subtitle}</Text>
          </View>

          {/* 特性标签 */}
          <View className="feature-tags">
            <Text className="tag">57天赋</Text>
            <Text className="tag">100结局</Text>
            <Text className="tag">7轨道</Text>
          </View>

          {/* 底部提示 */}
          <View className="action-hint">
            <Text className="hint-text">{isLoading ? "加载中..." : highlight}</Text>
            <View className="blink-cursor" />
          </View>
        </View>
      </View>
    </View>
  );
}
