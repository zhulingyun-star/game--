import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Taro from "@tarojs/taro";
import { ScrollView, Text, View, Canvas } from "@tarojs/components";
import { Button } from "@open-dy/vibecoding-sdk-taro/ui/button";
import { CustomNavSpace } from "@/components/custom-nav-space";
import {
  applyChoiceOption,
  buildLifeComment,
  buildLifeSummary,
  computeRankTier,
  createInitialSimulation,
  createRandomAllocation,
  drawTenTalents,
  getTotalAllocationPoints,
  loadLegacy,
  loadProgress,
  MAX_TALENT_REROLLS,
  saveLegacy,
  saveProgress,
  setStorageAdapter,
  stepOneYear,
} from "@/game/engine";
import {
  buildCollectionStats,
  DEFAULT_LEGACY,
  LEGACY_PERKS,
  purchasePerk,
  settleLegacy,
  type LegacyState,
} from "@/game/meta";
import type {
  CoreStatKey,
  SimulationState,
  StatDelta,
  Stats,
  Talent,
} from "@/game/types";

// ==================== 常量 ====================
type Stage = "draw" | "allocate" | "running" | "ending" | "collection";

const MAX_SELECT_TALENTS = 3;
const MAX_STAT_VALUE = 10;
const AUTO_PLAY_INTERVAL_MS = 900;
const BOTTOM_THRESHOLD_PX = 96;
const BOTTOM_SAFE_PADDING = "96rpx";
const AUTO_SLOWDOWN_THRESHOLD = 40;

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value) || !Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
function safeText(text: string | undefined | null, fallback: string): string {
  if (typeof text === "string" && text.trim().length > 0) return text;
  return fallback;
}
function safeAge(age: number | undefined | null): number {
  if (typeof age !== "number" || Number.isNaN(age)) return 0;
  return Math.max(0, Math.floor(age));
}

const RARITY: Record<number, { text: string; border: string; label: string }> = {
  0: { text: "text-neutral-400", border: "border-neutral-600", label: "白" },
  1: { text: "text-sky-400", border: "border-sky-500", label: "蓝" },
  2: { text: "text-purple-400", border: "border-purple-500", label: "紫" },
  3: { text: "text-amber-400", border: "border-amber-500", label: "金" },
  4: { text: "text-red-400", border: "border-red-500", label: "红" },
};
function safeRarity(r: number | undefined | null): 0 | 1 | 2 | 3 | 4 {
  if (r === 1 || r === 2 || r === 3 || r === 4) return r;
  return 0;
}

type StatKey = keyof Stats;
const STAT_LABELS: Record<StatKey, string> = {
  CHR: "颜值", STR: "体质", INT: "智力", MNY: "家境", LCK: "运气", MND: "快乐",
};
const ALLOC_STATS: CoreStatKey[] = ["CHR", "STR", "INT", "MNY", "LCK"];
const BOARD_STATS: StatKey[] = ["CHR", "STR", "INT", "MNY", "LCK", "MND"];
const EMPTY_ALLOC: Record<CoreStatKey, number> = { CHR: 0, INT: 0, STR: 0, MNY: 0, LCK: 0 };

function deltaEntries(delta?: StatDelta): Array<{ label: string; value: number }> {
  if (!delta) return [];
  const out: Array<{ label: string; value: number }> = [];
  BOARD_STATS.forEach((k) => {
    const v = delta[k];
    if (typeof v === "number" && v !== 0) out.push({ label: STAT_LABELS[k], value: v });
  });
  return out;
}

function nextTick(fn: () => void): void {
  setTimeout(fn, 16);
}

interface TimelineScrollDetail {
  scrollTop?: number;
  scrollHeight?: number;
  clientHeight?: number;
}
interface TimelineScrollEvent {
  detail?: TimelineScrollDetail;
}

// ==================== 组件 ====================
export default function Index() {
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [stage, setStage] = useState<Stage>("draw");
  const [sim, setSim] = useState<SimulationState | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const autoPlayRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [scrollAnchor, setScrollAnchor] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const isAtBottomRef = useRef(true);

  const [drawnTalents, setDrawnTalents] = useState<Talent[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [rerollCount, setRerollCount] = useState(0);
  const [allocation, setAllocation] = useState<Record<CoreStatKey, number>>({ ...EMPTY_ALLOC });
  const [remainingPoints, setRemainingPoints] = useState(0);
  const [confirmedTalents, setConfirmedTalents] = useState<Talent[]>([]);

  // 元进度状态
  const [legacy, setLegacy] = useState<LegacyState>({ ...DEFAULT_LEGACY });
  const [showCollection, setShowCollection] = useState(false);
  const [legacyResult, setLegacyResult] = useState<{ earned: number; newMasteries: string[] } | null>(null);

  // 初始化 storage 适配器
  useEffect(() => {
    try {
      setStorageAdapter({
        get: (k: string) => {
          try { return Taro.getStorageSync(k) || null; } catch { return null; }
        },
        set: (k: string, v: string) => {
          try { Taro.setStorageSync(k, v); } catch { /* ignore */ }
        },
      });
      setLegacy(loadLegacy());
    } catch (err) {
      console.error("[防呆] storage 初始化失败", err);
    }
  }, []);

  const stopAutoPlay = useCallback(() => {
    setIsAutoPlaying(false);
    if (autoPlayRef.current) {
      clearInterval(autoPlayRef.current);
      autoPlayRef.current = null;
    }
  }, []);

  const safeDrawTalents = useCallback((): Talent[] => {
    try {
      const result = drawTenTalents();
      if (Array.isArray(result) && result.length > 0) return result;
      return drawTenTalents();
    } catch (err) {
      console.error("[防呆] 抽卡异常", err);
      return [];
    }
  }, []);

  useEffect(() => {
    setDrawnTalents(safeDrawTalents());
  }, [safeDrawTalents]);

  const handleTalentToggle = useCallback(
    (talentId: string) => {
      if (!selectedIds.has(talentId) && selectedIds.size >= MAX_SELECT_TALENTS) return;
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(talentId)) next.delete(talentId);
        else if (next.size < MAX_SELECT_TALENTS) next.add(talentId);
        return next;
      });
    },
    [selectedIds],
  );

  const handleReroll = useCallback(() => {
    if (rerollCount >= MAX_TALENT_REROLLS) return;
    setDrawnTalents(safeDrawTalents());
    setSelectedIds(new Set());
    setRerollCount((c) => c + 1);
  }, [rerollCount, safeDrawTalents]);

  const handleTalentConfirm = useCallback(() => {
    if (selectedIds.size !== MAX_SELECT_TALENTS) return;
    const selected = drawnTalents.filter((t) => selectedIds.has(t.id));
    if (selected.length !== MAX_SELECT_TALENTS) {
      setSelectedIds(new Set());
      return;
    }
    setConfirmedTalents(selected);
    let total = getTotalAllocationPoints(selected);
    // 遗产加成：天选开局 +5 点
    try {
      const lg = loadLegacy();
      if (lg.unlockedPerks.includes("perk_extra_points")) total += 5;
    } catch { /* ignore */ }
    setRemainingPoints(Math.max(0, total));
    setAllocation({ ...EMPTY_ALLOC });
    setStage("allocate");
  }, [drawnTalents, selectedIds]);

  const handleAllocateChange = useCallback(
    (key: CoreStatKey, delta: number) => {
      const current = allocation[key] ?? 0;
      const next = clamp(current + delta, 0, MAX_STAT_VALUE);
      const actualDelta = next - current;
      if (actualDelta === 0) return;
      if (actualDelta > 0 && remainingPoints < actualDelta) return;
      setAllocation((prev) => ({ ...prev, [key]: next }));
      setRemainingPoints((p) => Math.max(0, p - actualDelta));
    },
    [allocation, remainingPoints],
  );

  const handleAutoAllocate = useCallback(() => {
    try {
      let total = getTotalAllocationPoints(confirmedTalents);
      try {
        const lg = loadLegacy();
        if (lg.unlockedPerks.includes("perk_extra_points")) total += 5;
      } catch { /* ignore */ }
      const auto = createRandomAllocation(total);
      setAllocation({
        CHR: clamp(auto.CHR ?? 0, 0, MAX_STAT_VALUE),
        INT: clamp(auto.INT ?? 0, 0, MAX_STAT_VALUE),
        STR: clamp(auto.STR ?? 0, 0, MAX_STAT_VALUE),
        MNY: clamp(auto.MNY ?? 0, 0, MAX_STAT_VALUE),
        LCK: clamp(auto.LCK ?? 0, 0, MAX_STAT_VALUE),
      });
      setRemainingPoints(0);
    } catch (err) {
      console.error("[防呆] 随机分配异常", err);
    }
  }, [confirmedTalents]);

  const handleAllocateConfirm = useCallback(() => {
    if (busy || remainingPoints > 0) return;
    setBusy(true);
    try {
      const state = createInitialSimulation(confirmedTalents, allocation);
      setSim(state);
      setStage("running");
      setScrollAnchor("log-0");
      isAtBottomRef.current = true;
    } catch (err) {
      console.error("[防呆] 创建模拟异常", err);
    } finally {
      setBusy(false);
    }
  }, [busy, remainingPoints, confirmedTalents, allocation]);

  const advanceOneYear = useCallback(() => {
    setSim((prev) => {
      if (!prev) return prev;
      if (prev.ended) {
        stopAutoPlay();
        return prev;
      }
      if (prev.pendingChoice) return prev;
      try {
        const next = stepOneYear(prev);
        // 新事件产生时无条件滚动到最新（用户明确诉求）
        setScrollAnchor("");
        nextTick(() => {
          if (mountedRef.current) {
            setScrollAnchor(`log-${Math.max(0, next.logs.length - 1)}`);
          }
        });
        isAtBottomRef.current = true;
        if (next.ended) stopAutoPlay();
        return next;
      } catch (err) {
        console.error("[防呆] 推进年度异常", err);
        stopAutoPlay();
        return prev;
      }
    });
  }, [stopAutoPlay]);

  const handleChoice = useCallback(
    (optionIndex: number) => {
      setSim((prev) => {
        if (!prev || !prev.pendingChoice) return prev;
        const option = prev.pendingChoice.options[optionIndex];
        if (!option) return prev;
        try {
          const next = applyChoiceOption(prev, option);
          // 抉择选项产生时无条件滚动到最新（用户明确诉求）
          setScrollAnchor("");
          nextTick(() => {
            if (mountedRef.current) {
              setScrollAnchor(`log-${Math.max(0, next.logs.length - 1)}`);
            }
          });
          isAtBottomRef.current = true;
          if (next.ended) stopAutoPlay();
          return next;
        } catch (err) {
          console.error("[防呆] 应用抉择异常", err);
          return prev;
        }
      });
    },
    [stopAutoPlay],
  );

  const handleTimelineScroll = useCallback((e: TimelineScrollEvent) => {
    const detail = e?.detail || {};
    const scrollTop = typeof detail.scrollTop === "number" ? detail.scrollTop : 0;
    const scrollHeight = typeof detail.scrollHeight === "number" ? detail.scrollHeight : 0;
    const clientHeight = typeof detail.clientHeight === "number" ? detail.clientHeight : 0;
    const nearBottom = scrollHeight - (scrollTop + clientHeight) < BOTTOM_THRESHOLD_PX;
    isAtBottomRef.current = nearBottom;
  }, []);

  const logsLength = sim?.logs?.length ?? 0;
  useEffect(() => {
    // logs 变化时无条件滚动到最新（用户明确诉求：任何新内容都自动复位）
    if (stage === "running" && logsLength > 0) {
      setScrollAnchor("");
      nextTick(() => {
        if (mountedRef.current) {
          setScrollAnchor(`log-${logsLength - 1}`);
        }
      });
      isAtBottomRef.current = true;
    }
  }, [logsLength, stage]);

  const handleBackToLatest = useCallback(() => {
    setScrollAnchor("");
    nextTick(() => {
      if (mountedRef.current) {
        setScrollAnchor(`log-${Math.max(0, logsLength - 1)}`);
      }
    });
    isAtBottomRef.current = true;
  }, [logsLength]);

  const autoInterval =
    logsLength > AUTO_SLOWDOWN_THRESHOLD ? AUTO_PLAY_INTERVAL_MS * 2 : AUTO_PLAY_INTERVAL_MS;
  useEffect(() => {
    if (isAutoPlaying && stage === "running" && sim && !sim.ended && !sim.pendingChoice) {
      autoPlayRef.current = setInterval(advanceOneYear, autoInterval);
    }
    return () => {
      if (autoPlayRef.current) {
        clearInterval(autoPlayRef.current);
        autoPlayRef.current = null;
      }
    };
  }, [isAutoPlaying, stage, sim, advanceOneYear, autoInterval]);

  // 结局结算：保存进度 + 传承（修复循环依赖：用 ref 读取 legacy，不放入依赖）
  const legacyRef = useRef(legacy);
  useEffect(() => {
    legacyRef.current = legacy;
  }, [legacy]);

  // 修复问题1：先计算 endingSummary，再结算传承（确保 score/rank 正确）
  const endingSummary = useMemo(() => {
    if (!sim) return null;
    try {
      // 修复问题2：传入真实已解锁结局列表
      const progress = loadProgress();
      const previouslyUnlocked = progress.unlockedEndings || [];
      const summary = buildLifeSummary(sim, previouslyUnlocked);
      const score = summary?.score ?? 0;
      const { rank, label } = computeRankTier(score);
      const { title, comment } = buildLifeComment(sim, rank);
      return { score, rank, rankLabel: label, title, comment };
    } catch (err) {
      console.error("[防呆] 生成结算异常", err);
      return null;
    }
  }, [sim]);

  useEffect(() => {
    if (sim?.ended && stage === "running" && endingSummary) {
      stopAutoPlay();
      setStage("ending");
      // 结算传承（使用 ref 避免循环依赖，且用真实 score/rank）
      try {
        const progress = loadProgress();
        const currentLegacy = legacyRef.current;
        const newAchievements = 0; // TODO: 从引擎获取新成就数
        const result = settleLegacy(currentLegacy, {
          age: safeAge(sim.age),
          score: endingSummary.score,
          rank: endingSummary.rank,
          isHiddenEnding: sim.isHiddenEnding,
          deathReason: sim.deathReason,
          newAchievements,
        });
        setLegacy(result.next);
        setLegacyResult({ earned: result.earnedPoints, newMasteries: result.newMasteries });
        saveLegacy(result.next);
        // 更新主进度
        progress.totalLives += 1;
        saveProgress(progress);
      } catch (err) {
        console.error("[防呆] 传承结算异常", err);
      }
    }
  }, [sim?.ended, stage, stopAutoPlay, sim, endingSummary]);

  const handleRestart = useCallback(() => {
    stopAutoPlay();
    setBusy(false);
    setSim(null);
    setDrawnTalents(safeDrawTalents());
    setSelectedIds(new Set());
    setRerollCount(0);
    setStage("draw");
    isAtBottomRef.current = true;
    setLegacyResult(null);
  }, [safeDrawTalents, stopAutoPlay]);

  // 截图分享（canvas 方案）
  const handleScreenshotShare = useCallback(() => {
    if (!sim || !endingSummary) return;
    try {
      // 修复问题4：函数组件用 Taro.createSelectorQuery 直接查询（抖音小程序支持）
      const query = Taro.createSelectorQuery();
      query.select("#ending-canvas")
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res?.[0]?.node) {
            Taro.showToast({ title: "截图失败：未找到画布", icon: "none" });
            return;
          }
          const canvas = res[0].node;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            Taro.showToast({ title: "截图失败：无法获取画布上下文", icon: "none" });
            return;
          }
          const dpr = Taro.getSystemInfoSync().pixelRatio || 2;
          canvas.width = 600 * dpr;
          canvas.height = 800 * dpr;
          ctx.scale(dpr, dpr);

          // 绘制背景
          ctx.fillStyle = "#000000";
          ctx.fillRect(0, 0, 600, 800);

          // 绘制标题
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 32px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("人生终结", 300, 80);

          // 岁数和死因
          ctx.font = "20px sans-serif";
          ctx.fillStyle = "#a3a3a3";
          ctx.fillText(`${safeAge(sim.age)}岁 · ${safeText(sim.deathReason, "寿终正寝")}`, 300, 120);

          // 段位
          if (endingSummary) {
            ctx.fillStyle = "#fbbf24";
            ctx.font = "bold 24px sans-serif";
            ctx.fillText(`${endingSummary.rankLabel} · ${endingSummary.score}分`, 300, 170);
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 22px sans-serif";
            ctx.fillText(endingSummary.title, 300, 210);
            ctx.fillStyle = "#a3a3a3";
            ctx.font = "16px sans-serif";
            // 分行绘制评论
            const comment = endingSummary.comment;
            const maxWidth = 520;
            const lineHeight = 24;
            let y = 250;
            for (let i = 0; i < comment.length; i += 20) {
              const line = comment.substring(i, i + 20);
              ctx.fillText(line, 300, y);
              y += lineHeight;
            }
          }

          // 属性
          ctx.fillStyle = "#22c55e";
          ctx.font = "bold 18px sans-serif";
          ctx.fillText("最终属性", 300, 420);
          ctx.font = "16px sans-serif";
          let statY = 460;
          BOARD_STATS.forEach((k) => {
            const v = clamp(sim.stats?.[k] ?? 0, 0, 999);
            ctx.fillStyle = "#a3a3a3";
            ctx.textAlign = "left";
            ctx.fillText(STAT_LABELS[k], 200, statY);
            ctx.fillStyle = "#22c55e";
            ctx.textAlign = "right";
            ctx.fillText(String(v), 400, statY);
            statY += 30;
          });

          // 导出图片
          Taro.canvasToTempFilePath({
            canvas,
            success: (res2) => {
              Taro.saveImageToPhotosAlbum({
                filePath: res2.tempFilePath,
                success: () => {
                  Taro.showToast({ title: "已保存到相册", icon: "success" });
                },
                fail: () => {
                  Taro.showToast({ title: "保存失败", icon: "none" });
                },
              });
            },
            fail: () => {
              Taro.showToast({ title: "生成图片失败", icon: "none" });
            },
          });
        });
    } catch (err) {
      console.error("[防呆] 截图异常", err);
      Taro.showToast({ title: "截图功能异常", icon: "none" });
    }
  }, [sim, endingSummary]);

  // 复制战绩文案
  const handleShareResult = useCallback(() => {
    if (!sim) return;
    try {
      const text = endingSummary
        ? `我这一生：${safeAge(sim.age)}岁 · ${safeText(sim.deathReason, "寿终正寝")} | ${endingSummary.rankLabel} ${endingSummary.score}分 | ${endingSummary.title}`
        : `我这一生：${safeAge(sim.age)}岁`;
      Taro.setClipboardData({
        data: text,
        success: () => Taro.showToast({ title: "战绩已复制", icon: "success", duration: 1500 }),
        fail: () => Taro.showToast({ title: "复制失败", icon: "none", duration: 1500 }),
      });
    } catch (err) {
      console.error("[防呆] 复制战绩异常", err);
    }
  }, [sim, endingSummary]);

  // 图鉴统计
  const collectionStats = useMemo(() => {
    try {
      const progress = loadProgress();
      return buildCollectionStats(progress, legacy, {
        endings: 60, // TODO: 从引擎获取真实结局数
        achievements: 30,
        talents: 222,
      });
    } catch {
      return null;
    }
  }, [legacy]);

  // 购买遗产
  const handlePurchasePerk = useCallback((perkId: string) => {
    const next = purchasePerk(legacy, perkId);
    if (next) {
      setLegacy(next);
      saveLegacy(next);
      Taro.showToast({ title: "兑换成功", icon: "success" });
    } else {
      Taro.showToast({ title: "传承点不足", icon: "none" });
    }
  }, [legacy]);

  // 页面骨架
  const shellStyle = { height: "100vh", overflow: "hidden" } as const;
  const bottomBarStyle = { paddingBottom: BOTTOM_SAFE_PADDING } as const;

  // ========== 图鉴面板 ==========
  if (showCollection) {
    return (
      <View className="flex flex-col bg-black" style={shellStyle}>
        <CustomNavSpace />
        <View className="flex items-center justify-between border-b border-neutral-800 px-5 py-3">
          <Text className="block text-lg font-bold text-white">人生图鉴</Text>
          <View
            className="rounded border border-neutral-600 px-3 py-1"
            onClick={() => setShowCollection(false)}
          >
            <Text className="block text-sm text-neutral-300">返回</Text>
          </View>
        </View>
        <ScrollView className="flex-1 px-5 py-4" scrollY style={{ minHeight: 0 }}>
          {collectionStats ? (
            <>
              <View className="mb-4 rounded-lg border border-neutral-700 p-4">
                <Text className="mb-3 block text-center text-sm font-bold text-neutral-400">
                  收集进度
                </Text>
                <View className="mb-2 flex flex-row justify-between">
                  <Text className="text-sm text-neutral-500">结局</Text>
                  <Text className="text-sm font-bold text-green-500">
                    {collectionStats.endingsUnlocked}/{collectionStats.endingsTotal}
                  </Text>
                </View>
                <View className="mb-2 flex flex-row justify-between">
                  <Text className="text-sm text-neutral-500">成就</Text>
                  <Text className="text-sm font-bold text-green-500">
                    {collectionStats.achievementsUnlocked}/{collectionStats.achievementsTotal}
                  </Text>
                </View>
                <View className="mb-2 flex flex-row justify-between">
                  <Text className="text-sm text-neutral-500">天赋</Text>
                  <Text className="text-sm font-bold text-green-500">
                    {collectionStats.talentsSeenCount}/{collectionStats.talentsTotal}
                  </Text>
                </View>
                <View className="mb-2 flex flex-row justify-between">
                  <Text className="text-sm text-neutral-500">死法免疫</Text>
                  <Text className="text-sm font-bold text-green-500">
                    {collectionStats.deathMasteriesCount}/{collectionStats.deathMasteriesTotal}
                  </Text>
                </View>
                <View className="flex flex-row justify-between">
                  <Text className="text-sm text-neutral-500">总游玩</Text>
                  <Text className="text-sm font-bold text-green-500">
                    {collectionStats.totalLives} 局
                  </Text>
                </View>
              </View>

              {/* 遗产商店 */}
              <View className="mb-4 rounded-lg border border-amber-500 p-4">
                <Text className="mb-3 block text-center text-sm font-bold text-amber-400">
                  传承商店 · {legacy.legacyPoints} 点
                </Text>
                {LEGACY_PERKS.map((perk) => {
                  const owned = legacy.unlockedPerks.includes(perk.id);
                  const affordable = legacy.legacyPoints >= perk.cost;
                  return (
                    <View
                      key={perk.id}
                      className={`mb-2 flex flex-row items-center justify-between rounded border p-2.5 ${
                        owned ? "border-green-600" : "border-neutral-700"
                      }`}
                    >
                      <View className="min-w-0 flex-1">
                        <Text className="block text-sm font-bold text-white">{perk.name}</Text>
                        <Text className="block text-xs text-neutral-500">{perk.desc}</Text>
                      </View>
                      {owned ? (
                        <Text className="ml-2 text-xs text-green-500">已拥有</Text>
                      ) : (
                        <View
                          className={`ml-2 rounded border px-2.5 py-1 ${
                            affordable ? "border-amber-500" : "border-neutral-700"
                          }`}
                          onClick={() => handlePurchasePerk(perk.id)}
                        >
                          <Text className={`text-xs ${affordable ? "text-amber-400" : "text-neutral-600"}`}>
                            {perk.cost}点
                          </Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              {/* 死法免疫 */}
              {legacy.deathMasteries.length > 0 ? (
                <View className="mb-4 rounded-lg border border-neutral-700 p-4">
                  <Text className="mb-3 block text-center text-sm font-bold text-neutral-400">
                    死法免疫
                  </Text>
                  {legacy.deathMasteries.map((dm) => (
                    <View key={dm.keyword} className="mb-2 flex flex-row items-center justify-between">
                      <Text className="text-sm text-neutral-300">{dm.label}</Text>
                      <Text className={`text-xs ${dm.mastered ? "text-green-500" : "text-neutral-500"}`}>
                        {dm.mastered ? "已免疫" : `${dm.count}/3`}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </>
          ) : (
            <View className="flex items-center justify-center py-12">
              <Text className="text-sm text-neutral-500">加载中...</Text>
            </View>
          )}
          <View className="h-4" />
        </ScrollView>
      </View>
    );
  }

  // ========== 抽卡页 ==========
  if (stage === "draw") {
    const canConfirm = selectedIds.size === MAX_SELECT_TALENTS;
    const rerollLeft = Math.max(0, MAX_TALENT_REROLLS - rerollCount);
    // 遗产加成：重抽大师 +2
    let maxRerolls = MAX_TALENT_REROLLS;
    try {
      const lg = loadLegacy();
      if (lg.unlockedPerks.includes("perk_reroll_plus")) maxRerolls += 2;
    } catch { /* ignore */ }
    const actualRerollLeft = Math.max(0, maxRerolls - rerollCount);

    return (
      <View className="flex flex-col bg-black" style={shellStyle}>
        <CustomNavSpace />
        <View className="flex items-center justify-between border-b border-neutral-800 px-5 py-3">
          <Text className="block text-lg font-bold text-white">十连抽 · 选 {MAX_SELECT_TALENTS} 个天赋</Text>
          <View className="flex items-center gap-2">
            <View
              className="rounded border border-neutral-600 px-2 py-0.5"
              onClick={() => setShowCollection(true)}
            >
              <Text className="block text-xs text-neutral-400">图鉴</Text>
            </View>
            <View className="flex items-center gap-1.5">
              {Array.from({ length: MAX_SELECT_TALENTS }).map((_, i) => (
                <View
                  key={i}
                  className={`h-1.5 w-5 rounded-full ${i < selectedIds.size ? "bg-green-500" : "bg-neutral-800"}`}
                />
              ))}
            </View>
          </View>
        </View>
        {drawnTalents.length === 0 ? (
          <View className="flex flex-1 flex-col items-center justify-center px-8" style={{ minHeight: 0 }}>
            <Text className="mb-6 block text-sm text-neutral-500">卡池加载失败，请重试</Text>
            <View
              className="flex h-11 w-full items-center justify-center rounded-md border border-green-500"
              onClick={handleRestart}
            >
              <Text className="block text-sm font-bold text-green-500">重新开始</Text>
            </View>
          </View>
        ) : (
          <ScrollView className="flex-1 px-5 py-3" scrollY style={{ minHeight: 0 }}>
            {drawnTalents.map((talent) => {
              const r = safeRarity(talent.rarity);
              const style = RARITY[r];
              const selected = selectedIds.has(talent.id);
              return (
                <View
                  key={talent.id}
                  className={`mb-3 rounded-lg border p-3 ${
                    selected ? "border-green-500 bg-neutral-900" : "border-neutral-700 bg-black"
                  }`}
                  onClick={() => handleTalentToggle(talent.id)}
                >
                  <View className="mb-1 flex items-center justify-between">
                    <Text className="block text-base font-semibold text-white">
                      {safeText(talent.name, "神秘天赋")}
                    </Text>
                    <View className={`rounded border px-1.5 py-0.5 ${style.border}`}>
                      <Text className={`block text-xs font-medium ${style.text}`}>
                        {style.label}
                      </Text>
                    </View>
                  </View>
                  <Text className="block text-sm leading-6 text-neutral-400">
                    {safeText(talent.desc, "加载中……")}
                  </Text>
                  {selected ? (
                    <View className="mt-1.5 flex items-center gap-1">
                      <View className="flex h-4 w-4 items-center justify-center rounded-sm border border-green-500 bg-green-500">
                        <Text className="block text-xs font-bold text-black">✓</Text>
                      </View>
                      <Text className="block text-xs text-green-500">已选中</Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
            <View className="h-2" />
          </ScrollView>
        )}
        <View className="shrink-0 border-t border-neutral-700 bg-black px-5 pt-3" style={bottomBarStyle}>
          <View className="flex gap-3">
            <Button
              className="h-11 flex-1 rounded-md border border-neutral-600 bg-transparent text-sm text-neutral-300"
              onClick={handleReroll}
              disabled={actualRerollLeft <= 0}
            >
              换一批 ({actualRerollLeft})
            </Button>
            <Button
              className={`h-11 flex-1 rounded-md text-sm font-bold ${
                canConfirm
                  ? "border border-green-500 bg-green-500 text-black"
                  : "border border-neutral-700 bg-neutral-900 text-neutral-600"
              }`}
              onClick={handleTalentConfirm}
              disabled={!canConfirm}
            >
              确认进入
            </Button>
          </View>
        </View>
      </View>
    );
  }

  // ========== 属性分配页 ==========
  if (stage === "allocate") {
    const canStart = remainingPoints === 0 && !busy;
    return (
      <View className="flex flex-col bg-black" style={shellStyle}>
        <CustomNavSpace />
        <View className="flex items-center justify-between border-b border-neutral-800 px-5 py-3">
          <Text className="block text-lg font-bold text-white">属性分配</Text>
          <View className="rounded border border-neutral-600 px-2 py-0.5">
            <Text className="block text-sm font-bold text-green-500">剩 {remainingPoints} 点</Text>
          </View>
        </View>
        <ScrollView className="flex-1 px-5 py-3" scrollY style={{ minHeight: 0 }}>
          {ALLOC_STATS.map((key) => {
            const value = clamp(allocation[key] ?? 0, 0, MAX_STAT_VALUE);
            const minusDisabled = value <= 0;
            const plusDisabled = value >= MAX_STAT_VALUE || remainingPoints <= 0;
            return (
              <View
                key={key}
                className="mb-3 flex items-center justify-between rounded-lg border border-neutral-700 px-3 py-2.5"
              >
                <Text className="block text-base font-medium text-white">{STAT_LABELS[key]}</Text>
                <View className="flex items-center gap-3">
                  <View
                    className={`flex h-9 w-14 items-center justify-center rounded-md border ${
                      minusDisabled ? "border-neutral-800" : "border-neutral-600"
                    }`}
                    onClick={() => handleAllocateChange(key, -1)}
                  >
                    <Text className={`block text-lg font-bold ${minusDisabled ? "text-neutral-800" : "text-neutral-300"}`}>−</Text>
                  </View>
                  <Text className="block w-8 text-center text-xl font-bold tabular-nums text-white">{value}</Text>
                  <View
                    className={`flex h-9 w-14 items-center justify-center rounded-md border ${
                      plusDisabled ? "border-neutral-800" : "border-green-600"
                    }`}
                    onClick={() => handleAllocateChange(key, 1)}
                  >
                    <Text className={`block text-lg font-bold ${plusDisabled ? "text-neutral-800" : "text-green-500"}`}>+</Text>
                  </View>
                </View>
              </View>
            );
          })}
          <View
            className="mb-2 flex items-center justify-center rounded-md border border-neutral-700 py-2.5"
            onClick={handleAutoAllocate}
          >
            <Text className="block text-sm text-green-500">随机分配</Text>
          </View>
          <View className="h-2" />
        </ScrollView>
        <View className="shrink-0 border-t border-neutral-700 bg-black px-5 pt-3" style={bottomBarStyle}>
          <View className="flex gap-3">
            <Button
              className="h-11 flex-1 rounded-md border border-neutral-600 bg-transparent text-sm text-neutral-300"
              onClick={() => setStage("draw")}
              disabled={busy}
            >
              重选天赋
            </Button>
            <Button
              className={`h-11 flex-1 rounded-md text-sm font-bold ${
                canStart
                  ? "border border-green-500 bg-green-500 text-black"
                  : "border border-neutral-700 bg-neutral-900 text-neutral-600"
              }`}
              onClick={handleAllocateConfirm}
              disabled={!canStart}
            >
              开始人生
            </Button>
          </View>
        </View>
      </View>
    );
  }

  // ========== 推演页 ==========
  if (stage === "running") {
    if (!sim) {
      return (
        <View className="flex flex-col bg-black" style={shellStyle}>
          <CustomNavSpace />
          <View className="flex flex-1 flex-col items-center justify-center px-8">
            <Text className="mb-6 block text-base text-neutral-400">人生数据丢失了</Text>
            <Button
              className="h-11 w-full rounded-md border border-green-500 bg-green-500 text-base font-bold text-black"
              onClick={handleRestart}
            >
              重新开始
            </Button>
          </View>
        </View>
      );
    }
    const logs = Array.isArray(sim.logs) ? sim.logs : [];
    const lastLog = logs.length > 0 ? logs[logs.length - 1] : null;
    const lastDelta: StatDelta | undefined = lastLog?.delta;
    const logDeltas = logs.map((log) => deltaEntries(log.delta));

    // Build 状态条数据
    const activeSynergies = sim.activeSynergies || [];
    const activeMechanics = sim.selectedTalents.filter((t) => t.mechanicId);

    return (
      <View className="flex flex-col bg-black" style={shellStyle}>
        <CustomNavSpace />
        {/* 工具栏 */}
        <View className="flex items-center justify-between border-b border-neutral-800 px-5 py-2.5">
          <Text className="block text-base font-bold text-white">再来一局</Text>
          <View className="flex items-center gap-2">
            <View
              className="rounded border border-neutral-600 px-2 py-1"
              onClick={() => setShowCollection(true)}
            >
              <Text className="block text-xs text-neutral-400">图鉴</Text>
            </View>
            <View className="rounded border border-neutral-600 px-2 py-1">
              <Text className="block text-xs text-neutral-400">
                {safeAge(sim.age)}岁 · {lastLog ? safeText(lastLog.stageLabel, "出生") : "出生"}
              </Text>
            </View>
            <View className="rounded border border-neutral-600 px-2 py-1" onClick={handleRestart}>
              <Text className="block text-xs text-neutral-300">重开</Text>
            </View>
          </View>
        </View>
        {/* 六维看板 */}
        <View className="flex border-b border-neutral-800 px-1">
          {BOARD_STATS.map((k, i) => {
            const v = clamp(sim.stats?.[k] ?? 0, 0, 99999);
            const d = lastDelta?.[k];
            return (
              <View
                key={k}
                className={`min-w-0 flex-1 items-center overflow-hidden py-2 ${
                  i < BOARD_STATS.length - 1 ? "border-r border-neutral-800" : ""
                }`}
              >
                <Text className="block text-xs text-neutral-500">{STAT_LABELS[k]}</Text>
                <View className="flex items-baseline gap-0.5">
                  <Text className="block text-base font-bold tabular-nums text-white">{v}</Text>
                  {typeof d === "number" && d !== 0 ? (
                    <Text className={`block text-xs font-bold tabular-nums ${d > 0 ? "text-green-500" : "text-red-500"}`}>
                      {d > 0 ? `+${d}` : d}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        {/* Build 状态条：常驻显示已激活羁绊 */}
        {activeSynergies.length > 0 || activeMechanics.length > 0 ? (
          <View className="flex flex-row flex-wrap gap-1.5 border-b border-neutral-800 px-3 py-2">
            {activeSynergies.map((syn) => (
              <View key={syn.id} className="rounded border border-amber-500 bg-amber-950 px-2 py-0.5">
                <Text className="block text-xs text-amber-400">{syn.name}</Text>
              </View>
            ))}
            {activeMechanics.map((t) => (
              <View key={t.id} className="rounded border border-green-600 bg-green-950 px-2 py-0.5">
                <Text className="block text-xs text-green-400">{t.name}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* 时间线 */}
        <ScrollView
          className="flex-1 px-5"
          style={{ minHeight: 0 }}
          scrollY
          scrollIntoView={scrollAnchor}
          scrollWithAnimation
          onScroll={handleTimelineScroll}
        >
          {logs.map((log, index) => {
            const deltas = logDeltas[index] || [];
            const age = safeAge(log.age);
            const isChoiceCard = log.isChoice || log.isEnding || log.isHiddenEnding;
            if (isChoiceCard) {
              return (
                <View
                  key={log.id || `${log.age}-${index}`}
                  id={`log-${index}`}
                  className={`my-3 rounded-lg border p-3 ${
                    log.isEnding || log.isHiddenEnding ? "border-amber-500" : "border-green-500"
                  } bg-black`}
                >
                  <Text className="block text-sm font-bold text-green-500">{age}岁</Text>
                  <Text className="mt-1 block text-sm leading-6 text-neutral-200">
                    {safeText(log.text, "……")}
                  </Text>
                  {log.subText ? (
                    <Text className="mt-0.5 block text-xs leading-5 text-neutral-500">{log.subText}</Text>
                  ) : null}
                </View>
              );
            }
            return (
              <View
                key={log.id || `${log.age}-${index}`}
                id={`log-${index}`}
                className="border-b border-neutral-800 py-2.5"
              >
                <View className="flex flex-row">
                  <Text className="block w-12 shrink-0 text-sm font-bold tabular-nums text-green-500">
                    {age}岁
                  </Text>
                  <View className="min-w-0 flex-1">
                    <Text className="block text-sm leading-6 text-neutral-200">
                      {safeText(log.text, "……")}
                      {deltas.length > 0 ? (
                        <Text className="text-xs">
                          {"  ["}
                          {deltas.map((d, i) => (
                            <Text key={d.label} className={d.value > 0 ? "text-green-500" : "text-red-500"}>
                              {d.value > 0 ? `+${d.value}` : `${d.value}`} {d.label}
                              {i < deltas.length - 1 ? ", " : ""}
                            </Text>
                          ))}
                          {"]"}
                        </Text>
                      ) : null}
                    </Text>
                    {log.subText ? (
                      <Text className="block text-xs leading-5 text-neutral-500">{log.subText}</Text>
                    ) : null}
                    {log.mechanicNote ? (
                      <Text className="block text-xs leading-5 text-green-500">{log.mechanicNote}</Text>
                    ) : null}
                  </View>
                </View>
              </View>
            );
          })}
          <View className="h-3" />
        </ScrollView>

        {/* 底部固定区 */}
        {sim.pendingChoice ? (
          <View className="shrink-0 border-t-2 border-green-500 bg-black px-5 pt-3" style={bottomBarStyle}>
            <Text className="mb-3 block text-center text-base font-bold text-white">
              {safeText(sim.pendingChoice.prompt, "做出你的选择")}
            </Text>
            <ScrollView style={{ maxHeight: "40vh" }} scrollY>
              {(sim.pendingChoice.options || []).map((option, idx, arr) => (
                <View key={option.id || idx} className={idx < arr.length - 1 ? "mb-2.5" : ""}>
                  <Button
                    className="h-11 w-full rounded-md border border-green-500 bg-transparent text-sm font-medium text-green-500"
                    onClick={() => handleChoice(idx)}
                  >
                    {safeText(option.label, `选项 ${idx + 1}`)}
                  </Button>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : (
          <View className="shrink-0 border-t border-neutral-700 bg-black px-5 pt-3" style={bottomBarStyle}>
            <View className="flex gap-3">
              <Button
                className="h-11 flex-1 rounded-md border border-neutral-600 bg-transparent text-sm text-neutral-300"
                onClick={() => setIsAutoPlaying((p) => !p)}
              >
                {isAutoPlaying ? "暂停" : "自动播放"}
              </Button>
              <Button
                className="h-11 flex-1 rounded-md border border-green-500 bg-green-500 text-sm font-bold text-black"
                onClick={advanceOneYear}
              >
                下一年
              </Button>
            </View>
          </View>
        )}
      </View>
    );
  }

  // ========== 结算页 ==========
  return (
    <View className="flex flex-col bg-black" style={shellStyle}>
      <CustomNavSpace />
      <ScrollView className="flex-1" style={{ minHeight: 0 }} scrollY>
        <View className="flex flex-col items-center px-5 pb-4 pt-8">
          <Text className="block text-3xl font-bold text-white">人生终结</Text>
          <Text className="mt-1 block text-base text-neutral-400">
            {safeAge(sim?.age)}岁 · {safeText(sim?.deathReason, "寿终正寝")}
          </Text>
          {endingSummary ? (
            <View className="mt-3 rounded-md border border-amber-500 px-3 py-1">
              <Text className="block text-sm font-bold text-amber-400">
                {endingSummary.rankLabel} · {endingSummary.score} 分
              </Text>
            </View>
          ) : null}
        </View>

        {/* 传承结算横幅 */}
        {legacyResult ? (
          <View className="mx-5 mb-4 rounded-lg border border-amber-500 bg-amber-950 p-3">
            <Text className="block text-center text-sm font-bold text-amber-400">
              传承 +{legacyResult.earned} 点
            </Text>
            {legacyResult.newMasteries.length > 0 ? (
              <Text className="mt-1 block text-center text-xs text-green-400">
                新解锁死法免疫：{legacyResult.newMasteries.join("、")}
              </Text>
            ) : null}
          </View>
        ) : null}

        {endingSummary ? (
          <View className="mx-5 mb-4 rounded-lg border border-neutral-700 p-4">
            <Text className="mb-1 block text-base font-bold text-white">{endingSummary.title}</Text>
            <Text className="block text-sm leading-6 text-neutral-400">{endingSummary.comment}</Text>
          </View>
        ) : null}

        {sim ? (
          <View className="mx-5 mb-4 rounded-lg border border-neutral-700 p-4">
            <Text className="mb-3 block text-center text-xs font-bold tracking-wider text-neutral-400">
              最终属性
            </Text>
            {BOARD_STATS.map((k, idx) => {
              const v = clamp(sim.stats?.[k] ?? 0, 0, 999);
              const isLast = idx === BOARD_STATS.length - 1;
              return (
                <View
                  key={k}
                  className={`flex items-center justify-between py-2 ${isLast ? "" : "border-b border-neutral-800"}`}
                >
                  <Text className="block text-sm text-neutral-500">{STAT_LABELS[k]}</Text>
                  <Text className="block text-base font-bold tabular-nums text-green-500">{v}</Text>
                </View>
              );
            })}
          </View>
        ) : (
          <View className="flex items-center justify-center py-12">
            <Text className="block text-sm text-neutral-500">暂无人生记录</Text>
          </View>
        )}

        {/* 下局预告钩子 */}
        {sim && endingSummary ? (
          <View className="mx-5 mb-4 rounded-lg border border-neutral-700 p-3">
            <Text className="block text-center text-xs text-neutral-500">
              {sim.stats.MNY <= 2
                ? "这局穷死了？下局试试带【富二代】+【资本收割机】开局躺赢"
                : sim.stats.STR <= 2
                ? "这局体弱早逝？下局试试【锁血怪】+【不死小强】硬抗到底"
                : sim.isHiddenEnding
                ? "你发现了隐藏结局！下局试试触发其他隐藏线"
                : "下局试试不同的天赋组合，解锁更多结局"}
            </Text>
          </View>
        ) : null}

        {/* 隐藏的 canvas 用于截图（修复问题3：显式声明 type="2d"） */}
        <View style={{ position: "absolute", left: -9999, top: -9999 }}>
          <Canvas id="ending-canvas" type="2d" style={{ width: "600px", height: "800px" }} />
        </View>

        <View className="h-3" />
      </ScrollView>
      {/* 结局三按钮 */}
      <View className="shrink-0 border-t border-neutral-700 bg-black px-5 pt-3" style={bottomBarStyle}>
        <View className="flex gap-2">
          <Button
            className="h-11 flex-1 rounded-md border border-neutral-600 bg-transparent text-xs text-neutral-300"
            onClick={handleScreenshotShare}
            disabled={!sim}
          >
            截图分享
          </Button>
          <Button
            className="h-11 flex-1 rounded-md border border-neutral-600 bg-transparent text-xs text-neutral-300"
            onClick={handleShareResult}
            disabled={!sim}
          >
            复制文案
          </Button>
          <Button
            className="h-11 flex-1 rounded-md border border-green-500 bg-green-500 text-xs font-bold text-black"
            onClick={handleRestart}
          >
            再来一局
          </Button>
        </View>
      </View>
    </View>
  );
}
