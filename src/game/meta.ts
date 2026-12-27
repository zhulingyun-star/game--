/**
 * meta.ts — 元进度扩展：传承遗产 + 死法免疫 + 图鉴收集
 *
 * 设计目标（Roguelike 死亡正循环）：
 * - 死了也赚了：每局死亡按成就/结局/岁数结算传承点
 * - 死法免疫：同一死法死 3 次获得对应免疫天赋
 * - 图鉴收集：结局 / 死法 / 天赋 全收集驱动复玩
 */

import type { PersistedProgress } from './types';

/** 传承点存储 key（独立于引擎主进度，避免结构冲突） */
export const LEGACY_STORAGE_KEY = 'life_restart_legacy_v1';

/** 死法免疫映射：死 3 次解锁对应免疫天赋 */
export interface DeathMastery {
  /** 死法关键词（用于匹配 deathReason） */
  keyword: string;
  /** 死亡次数 */
  count: number;
  /** 是否已解锁免疫 */
  mastered: boolean;
  /** 解锁的免疫天赋 id */
  talentId: string;
  /** 展示名 */
  label: string;
}

export interface LegacyState {
  /** 传承点总数 */
  legacyPoints: number;
  /** 累计获得的传承点（含已消耗） */
  totalEarned: number;
  /** 已解锁的死法免疫 */
  deathMasteries: DeathMastery[];
  /** 已兑换的遗产加成 */
  unlockedPerks: string[];
}

/** 死法图鉴：每种死法对应一个可解锁的免疫天赋 */
export const DEATH_MASTERY_POOL: Array<{
  keyword: string;
  talentId: string;
  label: string;
 免疫描述: string;
}> = [
  { keyword: '车', talentId: 'mastery_traffic', label: '交通安全大师', 免疫描述: '车祸事件自动闪避' },
  { keyword: '病', talentId: 'mastery_health', label: '养生专家', 免疫描述: '疾病事件伤害减半' },
  { keyword: '穷', talentId: 'mastery_poverty', label: '理财达人', 免疫描述: '贫困事件不再致命' },
  { keyword: '气', talentId: 'mastery_calm', label: '心态大师', 免疫描述: '愤怒事件快乐不减' },
  { keyword: '累', talentId: 'mastery_rest', label: '摸鱼宗师', 免疫描述: '过劳事件体质消耗减半' },
  { keyword: '电', talentId: 'mastery_electric', label: '绝缘体质', 免疫描述: '触电事件免疫' },
  { keyword: '水', talentId: 'mastery_swim', label: '浪里白条', 免疫描述: '溺水事件免疫' },
  { keyword: '火', talentId: 'mastery_fire', label: '防火先锋', 免疫描述: '火灾事件免疫' },
];

/** 遗产商店：可用传承点兑换的永久加成 */
export interface LegacyPerk {
  id: string;
  name: string;
  desc: string;
  cost: number;
}

export const LEGACY_PERKS: LegacyPerk[] = [
  { id: 'perk_extra_points', name: '天选开局', desc: '每局属性点 +5', cost: 10 },
  { id: 'perk_fourth_talent', name: '第四天赋槽', desc: '可选天赋数 3 → 4', cost: 30 },
  { id: 'perk_reroll_plus', name: '重抽大师', desc: '天赋重抽次数 +2', cost: 15 },
  { id: 'perk_luck_charm', name: '幸运符', desc: '开局运气 +2', cost: 20 },
  { id: 'perk_hidden_key', name: '异界钥匙', desc: '隐藏线触发概率 ×2', cost: 50 },
];

/** 死法关键词提取（从 deathReason 匹配 mastery 池） */
export function matchDeathKeyword(deathReason: string): string | null {
  if (!deathReason) return null;
  for (const item of DEATH_MASTERY_POOL) {
    if (deathReason.includes(item.keyword)) return item.keyword;
  }
  return null;
}

/** 结算一局死亡：返回本局获得的传承点 + 新解锁的死法免疫 */
export function settleLegacy(
  prev: LegacyState,
  run: {
    age: number;
    score: number;
    rank: string;
    isHiddenEnding: boolean;
    deathReason: string;
    newAchievements: number;
  }
): { next: LegacyState; earnedPoints: number; newMasteries: string[] } {
  // 传承点公式：基础 1 + 岁数/20 + 段位加成 + 隐藏结局 + 新成就
  const rankBonus: Record<string, number> = { SSS: 5, SSR: 4, SR: 3, R: 2, D: 1 };
  let earned = 1;
  earned += Math.floor(run.age / 20);
  earned += rankBonus[run.rank] ?? 1;
  if (run.isHiddenEnding) earned += 3;
  earned += run.newAchievements;

  const next: LegacyState = {
    ...prev,
    legacyPoints: prev.legacyPoints + earned,
    totalEarned: prev.totalEarned + earned,
    deathMasteries: prev.deathMasteries.map((d) => ({ ...d })),
    unlockedPerks: [...prev.unlockedPerks],
  };

  const newMasteries: string[] = [];

  // 死法免疫累积
  const keyword = matchDeathKeyword(run.deathReason);
  if (keyword) {
    const pool = DEATH_MASTERY_POOL.find((p) => p.keyword === keyword);
    if (pool) {
      const existing = next.deathMasteries.find((d) => d.keyword === keyword);
      if (existing) {
        if (!existing.mastered) {
          existing.count += 1;
          if (existing.count >= 3) {
            existing.mastered = true;
            newMasteries.push(pool.label);
          }
        }
      } else {
        next.deathMasteries.push({
          keyword,
          count: 1,
          mastered: false,
          talentId: pool.talentId,
          label: pool.label,
        });
      }
    }
  }

  return { next, earnedPoints: earned, newMasteries };
}

/** 兑换遗产加成 */
export function purchasePerk(prev: LegacyState, perkId: string): LegacyState | null {
  const perk = LEGACY_PERKS.find((p) => p.id === perkId);
  if (!perk) return null;
  if (prev.unlockedPerks.includes(perkId)) return null;
  if (prev.legacyPoints < perk.cost) return null;
  return {
    ...prev,
    legacyPoints: prev.legacyPoints - perk.cost,
    unlockedPerks: [...prev.unlockedPerks, perkId],
  };
}

/** 检查是否拥有某加成 */
export function hasPerk(state: LegacyState, perkId: string): boolean {
  return state.unlockedPerks.includes(perkId);
}

/** 默认遗产状态 */
export const DEFAULT_LEGACY: LegacyState = {
  legacyPoints: 0,
  totalEarned: 0,
  deathMasteries: [],
  unlockedPerks: [],
};

/** 图鉴统计：从 PersistedProgress 提取收集进度 */
export interface CollectionStats {
  endingsUnlocked: number;
  endingsTotal: number;
  achievementsUnlocked: number;
  talentsSeenCount: number;
  talentsTotal: number;
  deathMasteriesCount: number;
  deathMasteriesTotal: number;
  bestScore: number;
  bestAge: number;
  totalLives: number;
}

export function buildCollectionStats(
  progress: PersistedProgress,
  legacy: LegacyState,
  totals: { endings: number; achievements: number; talents: number }
): CollectionStats {
  return {
    endingsUnlocked: progress.unlockedEndings.length,
    endingsTotal: totals.endings,
    achievementsUnlocked: progress.unlockedAchievements.length,
    achievementsTotal: totals.achievements,
    talentsSeenCount: progress.seenTalentIdsAll.length,
    talentsTotal: totals.talents,
    deathMasteriesCount: legacy.deathMasteries.filter((d) => d.mastered).length,
    deathMasteriesTotal: DEATH_MASTERY_POOL.length,
    bestScore: progress.bestScore,
    bestAge: progress.bestAge,
    totalLives: progress.totalLives,
  };
}
