import {
  CULTIVATION_NAMES,
  DEATH_REASONS_MID,
  DEATH_REASONS_OLD,
  DEATH_REASONS_YOUNG,
  EVENTS,
  ISEKAI_NAMES,
  SYNERGIES,
  TALENTS,
} from './data';
import {
  ALL_FORESHADOW_EVENTS,
  computeForeshadowBoost,
  computeHiddenLineBoost,
} from './foreshadow';
import { hasPerk, LEGACY_STORAGE_KEY, DEFAULT_LEGACY, type LegacyState } from './meta';
import {
  DEATH_REASONS_ELITE,
  TRACK_LABEL,
  TRACK_NODE_TITLES,
  TRACK_PROCEDURAL_POOLS,
} from './trackEvents';
import { resolveEnding } from './endings';
import {
  ChoiceOption,
  Condition,
  CoreStatKey,
  DrawOddsBoost,
  EventTag,
  LifeEvent,
  LifeLogEntry,
  LifeRunSummary,
  LifeTrack,
  MechanicId,
  PersistedProgress,
  RankTier,
  Rarity,
  SimulationState,
  StatDelta,
  Stats,
  Talent,
  TalentEvolution,
  TalentSynergy,
} from './types';

export const BASE_ALLOCATION_POINTS = 25;
export const MAX_STAT_ALLOC = 10;
export const MAX_PLAY_STAT = 18;
export const MAX_TALENT_REROLLS = 3;
export const CORE_STAT_KEYS: CoreStatKey[] = ['CHR', 'INT', 'STR', 'MNY', 'LCK'];
export const ALL_STAT_KEYS: (keyof Stats)[] = ['CHR', 'INT', 'STR', 'MNY', 'MND', 'LCK'];
export const STORAGE_KEY = 'life_restart_bg_v3';

export type RngFn = () => number;

export function hasMechanic(state: Pick<SimulationState, 'selectedTalents'>, id: MechanicId): boolean {
  return state.selectedTalents.some((t) => t.mechanicId === id);
}

export function hasSynergy(state: Pick<SimulationState, 'activeSynergies'>, id: string): boolean {
  return state.activeSynergies.some((s) => s.id === id);
}

// 根据重大人生节点（flags / 修仙 / 异界 / 财富阶层）实时判定当前所处轨道
export function getLifeTrack(
  state: Pick<SimulationState, 'cultivating' | 'isekai' | 'flags' | 'stats' | 'age' | 'selectedTalents'>
): LifeTrack {
  if (state.cultivating) return 'cultivation';
  if (state.isekai) return 'isekai';
  if (
    state.flags.has('million_offer') ||
    state.flags.has('elite_grad') ||
    state.flags.has('boss_early') ||
    state.flags.has('rich_kid') ||
    state.flags.has('rich_spouse') ||
    state.flags.has('rich_grandma') ||
    state.flags.has('got_demo') ||
    state.flags.has('dubai_king') ||
    state.flags.has('tycoon_circle') ||
    hasMechanic(state, 'tianlongren') ||
    hasMechanic(state, 'capital_reaper') ||
    (state.age >= 20 && state.stats.MNY >= 11)
  ) {
    return 'elite';
  }
  if (
    state.flags.has('model_star') ||
    state.flags.has('star') ||
    state.flags.has('viral') ||
    state.flags.has('shaker_pro')
  ) {
    return 'entertainment';
  }
  if (
    state.flags.has('africa_legend') ||
    state.flags.has('polar_hero') ||
    state.flags.has('overseas')
  ) {
    return 'global';
  }
  if (state.flags.has('civil_servant')) return 'civil';
  return 'ordinary';
}

export function getStageLabel(
  age: number,
  cultivating: boolean,
  cultivationLevel: number,
  isekai = false,
  isekaiLevel = 0,
  track: LifeTrack = 'ordinary'
): string {
  if (cultivating && cultivationLevel > 0) {
    return CULTIVATION_NAMES[Math.min(cultivationLevel, CULTIVATION_NAMES.length - 1)];
  }
  if (isekai && isekaiLevel > 0) {
    return ISEKAI_NAMES[Math.min(isekaiLevel, ISEKAI_NAMES.length - 1)];
  }
  if (age === 0) return '降生';
  if (age <= 5) return '幼崽';
  if (age <= 11) return '小学';
  if (age <= 17) return '青春';
  if (track !== 'ordinary') return TRACK_LABEL[track];
  if (age <= 24) return '青年';
  if (age <= 45) return '打拼';
  if (age <= 65) return '中年';
  return '晚年';
}

// 真正生效的元进度爆率加成：重开次数 + 已解锁成就 + 已解锁结局
export function computeDrawOddsBoost(progress?: Pick<PersistedProgress, 'totalLives' | 'unlockedAchievements' | 'unlockedEndings'>): DrawOddsBoost {
  if (!progress) {
    return { rareBonusPct: 0, epicBonusPct: 0, legendBonusPct: 0, sourceNote: '初始爆率' };
  }
  const lives = Math.max(0, progress.totalLives || 0);
  const ach = progress.unlockedAchievements?.length ?? 0;
  const ends = progress.unlockedEndings?.length ?? 0;

  const rareBonusPct = Math.min(12, Math.floor(lives * 1.2 + ends * 0.3));
  const epicBonusPct = Math.min(15, Math.floor(lives * 0.8 + ach * 0.5 + ends * 0.2));
  const legendBonusPct = Math.min(10, Math.floor(ach * 0.35 + ends * 0.15 + Math.floor(lives / 3)));

  const parts: string[] = [];
  if (legendBonusPct > 0) parts.push(`传说+${legendBonusPct}%`);
  if (epicBonusPct > 0) parts.push(`史诗+${epicBonusPct}%`);
  if (rareBonusPct > 0) parts.push(`稀有+${rareBonusPct}%`);

  return {
    rareBonusPct,
    epicBonusPct,
    legendBonusPct,
    sourceNote: parts.length > 0 ? parts.join(' · ') : '完成首局解锁加成',
  };
}

export const RED_TALENT_CHANCE = 0.05; // 开局 5% 概率刷出红色至臻天赋

function rollRarity(rng: RngFn, boost?: DrawOddsBoost): Rarity {
  const legendProb = (12 + (boost?.legendBonusPct ?? 0)) / 100;
  const epicProb = (22 + (boost?.epicBonusPct ?? 0)) / 100;
  const rareProb = (32 + (boost?.rareBonusPct ?? 0)) / 100;
  const r = rng();
  if (r < legendProb) return 3;
  if (r < legendProb + epicProb) return 2;
  if (r < legendProb + epicProb + rareProb) return 1;
  return 0;
}

export function drawTenTalents(
  pool: Talent[] = TALENTS,
  lockedTalent: Talent | null = null,
  rng: RngFn = Math.random,
  oddsBoost?: DrawOddsBoost
): Talent[] {
  const chosen: Talent[] = [];
  const usedIds = new Set<string>();

  if (lockedTalent) {
    chosen.push(lockedTalent);
    usedIds.add(lockedTalent.id);
  }

  // 严格 5% 概率刷出 1 个红色天龙人/最强机制天赋！
  const redPool = pool.filter((t) => t.rarity === 4 && !usedIds.has(t.id));
  const normalPool = pool.filter((t) => t.rarity !== 4);
  if (redPool.length > 0 && chosen.length < 10 && rng() < RED_TALENT_CHANCE) {
    const pickedRed = redPool[Math.floor(rng() * redPool.length)];
    chosen.push(pickedRed);
    usedIds.add(pickedRed.id);
  }

  // 保证每局十连至少 2 个普通/传说机制天赋 + 尽量带出 1 个可进化盲盒天赋
  const mechanics = normalPool.filter((t) => t.isMechanic && !usedIds.has(t.id));
  while (chosen.filter((t) => t.isMechanic).length < 2 && mechanics.length > 0 && chosen.length < 10) {
    const idx = Math.floor(rng() * mechanics.length);
    const picked = mechanics.splice(idx, 1)[0];
    if (!usedIds.has(picked.id)) {
      chosen.push(picked);
      usedIds.add(picked.id);
    }
  }

  const evolvables = normalPool.filter((t) => t.evolvePool && t.evolvePool.length > 0 && !usedIds.has(t.id));
  if (evolvables.length > 0 && chosen.length < 10 && rng() < 0.78) {
    const picked = evolvables[Math.floor(rng() * evolvables.length)];
    chosen.push(picked);
    usedIds.add(picked.id);
  }

  let guard = 0;
  while (chosen.length < 10 && guard < 240) {
    guard++;
    const targetRarity = rollRarity(rng, oddsBoost);
    let candidates = normalPool.filter((t) => !usedIds.has(t.id) && t.rarity === targetRarity);
    if (candidates.length === 0) {
      candidates = normalPool.filter((t) => !usedIds.has(t.id));
    }
    if (candidates.length === 0) break;
    const picked = candidates[Math.floor(rng() * candidates.length)];
    chosen.push(picked);
    usedIds.add(picked.id);
  }

  if (chosen.length > 1) {
    const head = lockedTalent ? [chosen[0]] : [];
    const rest = (lockedTalent ? chosen.slice(1) : chosen).sort(() => rng() - 0.5);
    return [...head, ...rest];
  }
  return chosen;
}

// 进入配点页时解析盲盒天赋进化链（如 阴间福袋 ↘ 时光倒流）
export function resolveTalentEvolutions(
  selectedTalents: Talent[],
  pool: Talent[] = TALENTS,
  rng: RngFn = Math.random
): { effectiveTalents: Talent[]; evolutions: TalentEvolution[] } {
  const evolutions: TalentEvolution[] = [];
  const existingIds = new Set(selectedTalents.map((t) => t.id));
  const effectiveTalents: Talent[] = [];

  for (const t of selectedTalents) {
    if (!t.evolvePool || t.evolvePool.length === 0) {
      effectiveTalents.push(t);
      continue;
    }
    const candidates = t.evolvePool
      .map((id) => pool.find((p) => p.id === id))
      .filter((p): p is Talent => Boolean(p) && !existingIds.has(p!.id));
    const fallback = t.evolvePool
      .map((id) => pool.find((p) => p.id === id))
      .filter((p): p is Talent => Boolean(p));
    const pickPool = candidates.length > 0 ? candidates : fallback;
    if (pickPool.length === 0) {
      effectiveTalents.push(t);
      continue;
    }
    const target = pickPool[Math.floor(rng() * pickPool.length)];
    existingIds.add(target.id);
    effectiveTalents.push(target);
    evolutions.push({
      fromTalentId: t.id,
      fromName: t.name,
      toTalent: target,
      note: `${t.name} ↘ ${target.name}`,
    });
  }

  return { effectiveTalents, evolutions };
}

export function detectActiveSynergies(talents: Talent[]): TalentSynergy[] {
  const ids = new Set(talents.map((t) => t.id));
  return SYNERGIES.filter((syn) => syn.requiredTalents.every((reqId) => ids.has(reqId)));
}

export function getTotalAllocationPoints(selectedTalents: Talent[]): number {
  const bonus = selectedTalents.reduce((sum, t) => sum + (t.bonusPoints ?? 0), 0);
  return Math.max(10, BASE_ALLOCATION_POINTS + bonus);
}

export function computeInitialStats(
  allocation: Record<CoreStatKey, number>,
  selectedTalents: Talent[],
  synergies: TalentSynergy[] = []
): Stats {
  const stats: Stats = {
    CHR: allocation.CHR,
    INT: allocation.INT,
    STR: allocation.STR,
    MNY: allocation.MNY,
    LCK: allocation.LCK,
    MND: 5,
  };

  for (const t of selectedTalents) {
    if (!t.statMod) continue;
    for (const k of ALL_STAT_KEYS) {
      const mod = t.statMod[k];
      if (mod) stats[k] += mod;
    }
  }

  // 羁绊：仙界保送 开局运气 +2
  if (synergies.some((s) => s.id === 'syn_xian_body')) {
    stats.LCK += 2;
  }

  for (const k of ALL_STAT_KEYS) {
    stats[k] = Math.max(0, stats[k]);
  }
  return stats;
}

export function createRandomAllocation(
  totalPoints: number,
  rng: RngFn = Math.random
): Record<CoreStatKey, number> {
  const alloc: Record<CoreStatKey, number> = { CHR: 0, INT: 0, STR: 0, MNY: 0, LCK: 0 };
  let left = totalPoints;
  let guard = 0;

  while (left > 0 && guard < 300) {
    guard++;
    const key = CORE_STAT_KEYS[Math.floor(rng() * CORE_STAT_KEYS.length)];
    if (alloc[key] < MAX_STAT_ALLOC) {
      alloc[key] += 1;
      left -= 1;
    }
  }
  return alloc;
}

export function createInitialSimulation(
  selectedTalents: Talent[],
  allocation: Record<CoreStatKey, number>,
  drawRarities: Rarity[] = [],
  evolutions: TalentEvolution[] = []
): SimulationState {
  const activeSynergies = detectActiveSynergies(selectedTalents);
  const stats = computeInitialStats(allocation, selectedTalents, activeSynergies);

  // 遗产加成：幸运符 开局运气 +2
  try {
    const legacy = loadLegacy();
    if (hasPerk(legacy, 'perk_luck_charm')) {
      stats.LCK = Math.min(MAX_PLAY_STAT, stats.LCK + 2);
    }
  } catch {
    // 遗产读取失败不影响开局
  }

  const flags = new Set<string>();
  for (const t of selectedTalents) {
    if (t.setFlag) flags.add(t.setFlag);
  }

  return {
    age: -1,
    stats: { ...stats },
    peakStats: { ...stats },
    minStats: { ...stats },
    selectedTalents: [...selectedTalents],
    evolutions: [...evolutions],
    activeSynergies,
    flags,
    seenEventIds: new Set<string>(),
    seenTexts: new Set<string>(),
    chainQueue: [],
    cultivating: false,
    cultivationLevel: 0,
    isekai: false,
    isekaiLevel: 0,
    ended: false,
    isHiddenEnding: false,
    deathReason: '',
    logs: [],
    pendingChoice: null,
    drawRarities,
    choicesMade: 0,
    lastChoiceAge: -9,
    revivedUsed: false,
    reviveCount: 0,
    rockBlocksRemaining: 3,
    rewindUsed: false,
    badStreak: 0,
    goodStreak: 0,
    maxSwing: 0,
    mechanicTriggers: 0,
    lastMechanicToast: activeSynergies.length > 0
      ? `羁绊激活：${activeSynergies[0].name}`
      : selectedTalents.some((t) => t.rarity === 4)
      ? `红阶降临：${selectedTalents.find((t) => t.rarity === 4)!.name}`
      : null,
    lastToastTone: selectedTalents.some((t) => t.rarity === 4) ? 'red' : 'good',
    lastEventTag: null,
  };
}

export function evaluateCondition(
  cond: Condition | undefined,
  state: SimulationState,
  nextAge: number
): boolean {
  if (!cond) return true;
  if (cond.minAge !== undefined && nextAge < cond.minAge) return false;
  if (cond.maxAge !== undefined && nextAge > cond.maxAge) return false;
  if (cond.isCultivating !== undefined && state.cultivating !== cond.isCultivating) return false;
  if (cond.minCultivation !== undefined && state.cultivationLevel < cond.minCultivation) return false;
  if (cond.maxCultivation !== undefined && state.cultivationLevel > cond.maxCultivation) return false;
  if (cond.isIsekai !== undefined && state.isekai !== cond.isIsekai) return false;
  if (cond.minIsekai !== undefined && state.isekaiLevel < cond.minIsekai) return false;

  if (cond.minStats) {
    for (const [k, v] of Object.entries(cond.minStats)) {
      if (v !== undefined && state.stats[k as keyof Stats] < v) return false;
    }
  }
  if (cond.maxStats) {
    for (const [k, v] of Object.entries(cond.maxStats)) {
      if (v !== undefined && state.stats[k as keyof Stats] > v) return false;
    }
  }

  const talentIds = new Set(state.selectedTalents.map((t) => t.id));
  if (cond.hasTalents && cond.hasTalents.length > 0) {
    if (!cond.hasTalents.some((id) => talentIds.has(id))) return false;
  }
  if (cond.hasFlags && cond.hasFlags.length > 0) {
    if (!cond.hasFlags.every((f) => state.flags.has(f))) return false;
  }
  if (cond.notFlags && cond.notFlags.length > 0) {
    if (cond.notFlags.some((f) => state.flags.has(f))) return false;
  }
  if (cond.tracks || cond.excludeTracks) {
    const track = getLifeTrack({ ...state, age: nextAge });
    if (cond.tracks && cond.tracks.length > 0 && !cond.tracks.includes(track)) return false;
    if (cond.excludeTracks && cond.excludeTracks.length > 0 && cond.excludeTracks.includes(track)) return false;
  }
  return true;
}

export function checkOptionRequirement(
  option: ChoiceOption,
  state: SimulationState
): { unlocked: boolean; reason?: string } {
  if (!option.reqStats) return { unlocked: true };
  for (const [k, v] of Object.entries(option.reqStats)) {
    if (v !== undefined && state.stats[k as keyof Stats] < v) {
      return {
        unlocked: false,
        reason: option.lockedReason ?? '属性不足，暂时无法选择',
      };
    }
  }
  return { unlocked: true };
}

function applyDeltaWithMechanics(
  state: SimulationState,
  rawDelta: StatDelta | undefined,
  tag?: EventTag,
  rng: RngFn = Math.random
): { appliedDelta: StatDelta; mechanicNotes: string[]; invertedToGood: boolean } {
  const applied: StatDelta = {};
  const notes: string[] = [];
  let invertedToGood = false;

  if (!rawDelta) return { appliedDelta: applied, mechanicNotes: notes, invertedToGood };

  // 高位收益递减：属性 >=9 减半、>=11 更难涨、>=13 仅极少突破
  const diminishing: StatDelta = {};
  for (const k of ALL_STAT_KEYS) {
    const d = rawDelta[k];
    if (d === undefined || d <= 0) { diminishing[k] = d; continue; }
    const cur = state.stats[k];
    let adjusted = d;
    if (cur >= 13) adjusted = rng() < 0.25 ? d : 0;
    else if (cur >= 11) adjusted = rng() < 0.5 ? Math.max(1, Math.floor(d / 2)) : 0;
    else if (cur >= 9) adjusted = Math.max(1, Math.floor(d / 2));
    diminishing[k] = adjusted;
  }
  const effDelta = diminishing;

  const rockBottom = hasMechanic(state, 'rock_bottom');
  const thorns = hasMechanic(state, 'thorns_happy');
  const flatGod = hasSynergy(state, 'syn_flat_god');
  const hotSearch = hasSynergy(state, 'syn_hot_search');
  const reverseJinx = hasMechanic(state, 'reverse_jinx');
  const cringeImmune = hasMechanic(state, 'cringe_immune');
  const prettyBonus = hasMechanic(state, 'pretty_bonus') && state.stats.CHR >= 8;
  const tianlong = hasMechanic(state, 'tianlongren');
  const capital = hasMechanic(state, 'capital_reaper');
  const dimensionLord = hasMechanic(state, 'dimension_lord');
  const destinyEditor = hasMechanic(state, 'destiny_editor');
  const fateChild = hasMechanic(state, 'fate_child');

  // 命运操盘手（红阶）：负向事件 50% 强行反转为正向并额外运气 +2！
  const totalRaw = ALL_STAT_KEYS.reduce((s, k) => s + (effDelta[k] ?? 0), 0);
  const working: StatDelta = { ...effDelta };
  if (destinyEditor && totalRaw < 0 && rng() < 0.5) {
    invertedToGood = true;
    for (const k of ALL_STAT_KEYS) {
      if ((working[k] ?? 0) < 0) working[k] = Math.abs(working[k]!);
    }
    working.LCK = (working.LCK ?? 0) + 2;
    state.mechanicTriggers += 1;
    notes.push('命运操盘手：反转厄运 +2运气');
  }

  let blockedNegativeTotal = 0;
  let hadNegative = false;
  let hadPositive = false;
  let swing = 0;

  for (const k of ALL_STAT_KEYS) {
    let d = working[k] ?? 0;
    if (d === 0) continue;

    if (cringeImmune && tag === 'cringe' && k === 'MND' && d < 0) {
      d = 1;
      state.mechanicTriggers += 1;
      notes.push('社死免疫 +1快乐');
    }

    // 气运之子：免疫纯粹的霉运下跌
    if (fateChild && k === 'LCK' && d < 0) {
      d = 0;
      state.mechanicTriggers += 1;
      notes.push('气运之子：免疫掉运气');
    }

    // 资本收割机 / 天龙人：免疫家境罚款与亏损
    if ((capital || tianlong) && k === 'MNY' && d < 0) {
      d = 0;
      state.mechanicTriggers += 1;
      notes.push(tianlong ? '天龙人：免疫罚损' : '资本收割机：资产稳增');
    }

    // 维度主宰：一半负向修正直接翻正
    if (dimensionLord && d < 0 && rng() < 0.5) {
      d = Math.abs(d);
      state.mechanicTriggers += 1;
      notes.push('维度主宰：减益转正');
    }

    if (d < 0) {
      hadNegative = true;
      // 谷底石限次：仅抵挡主动负面减益（绝对值 >= 2），跳过极轻微自然损耗
      if (rockBottom && state.rockBlocksRemaining > 0 && Math.abs(d) >= 2) {
        state.rockBlocksRemaining -= 1;
        blockedNegativeTotal += Math.abs(d);
        state.mechanicTriggers += 1;
        if (state.rockBlocksRemaining === 0) {
          notes.push('谷底石护盾已碎，往后照样挨社会毒打');
        }
        d = 0;
      } else if (thorns && k !== 'MND') {
        const rebound = Math.abs(d);
        state.stats.MND = Math.min(MAX_PLAY_STAT, Math.max(0, state.stats.MND + rebound));
        state.peakStats.MND = Math.max(state.peakStats.MND, state.stats.MND);
        applied.MND = (applied.MND ?? 0) + rebound;
        state.mechanicTriggers += 1;
        notes.push(`反弹甲 +${rebound}快乐`);
      }
    }

    if (d > 0) hadPositive = true;

    if (d !== 0) {
      swing += Math.abs(d);
      const nextVal = Math.max(0, Math.min(MAX_PLAY_STAT, state.stats[k] + d));
      const actualD = nextVal - state.stats[k];
      state.stats[k] = nextVal;
      state.peakStats[k] = Math.max(state.peakStats[k], state.stats[k]);
      state.minStats[k] = Math.min(state.minStats[k], state.stats[k]);
      if (actualD !== 0) applied[k] = (applied[k] ?? 0) + actualD;
    }
  }

  state.maxSwing = Math.max(state.maxSwing, swing);

  if (blockedNegativeTotal > 0) {
    notes.unshift(`谷底石免疫 ${blockedNegativeTotal} 点减益（剩${state.rockBlocksRemaining}次）`);
    if (flatGod) {
      state.stats.MND = Math.min(MAX_PLAY_STAT, state.stats.MND + 1);
      state.peakStats.MND = Math.max(state.peakStats.MND, state.stats.MND);
      applied.MND = (applied.MND ?? 0) + 1;
      state.mechanicTriggers += 1;
      notes.push('绝对躺平 +1快乐');
    }
  }

  if (hotSearch && (tag === 'meme' || tag === 'cringe')) {
    state.stats.MND = Math.min(MAX_PLAY_STAT, state.stats.MND + 1);
    state.stats.LCK = Math.min(MAX_PLAY_STAT, state.stats.LCK + 1);
    state.peakStats.MND = Math.max(state.peakStats.MND, state.stats.MND);
    state.peakStats.LCK = Math.max(state.peakStats.LCK, state.stats.LCK);
    applied.MND = (applied.MND ?? 0) + 1;
    applied.LCK = (applied.LCK ?? 0) + 1;
    state.mechanicTriggers += 1;
    notes.push('热搜常客 +1快乐/运气');
  }

  if (hadNegative && reverseJinx && state.stats.LCK < 12 && rng() < 0.5) {
    state.stats.LCK = Math.min(MAX_PLAY_STAT, state.stats.LCK + 1);
    state.peakStats.LCK = Math.max(state.peakStats.LCK, state.stats.LCK);
    applied.LCK = (applied.LCK ?? 0) + 1;
    state.mechanicTriggers += 1;
    notes.push('反向毒奶 +1运气');
  }

  if (hadPositive && prettyBonus) {
    state.stats.MND = Math.min(MAX_PLAY_STAT, state.stats.MND + 1);
    state.peakStats.MND = Math.max(state.peakStats.MND, state.stats.MND);
    applied.MND = (applied.MND ?? 0) + 1;
    state.mechanicTriggers += 1;
    notes.push('颜控世界 +1快乐');
  }

  return { appliedDelta: applied, mechanicNotes: notes, invertedToGood };
}

function cloneState(state: SimulationState): SimulationState {
  return {
    ...state,
    stats: { ...state.stats },
    peakStats: { ...state.peakStats },
    minStats: { ...state.minStats },
    flags: new Set(state.flags),
    seenEventIds: new Set(state.seenEventIds),
    seenTexts: new Set(state.seenTexts),
    chainQueue: state.chainQueue.map((c) => ({ ...c })),
    logs: [...state.logs],
    pendingChoice: state.pendingChoice ? { ...state.pendingChoice } : null,
  };
}

export function inferPolarity(e: LifeEvent): 'good' | 'bad' | 'mixed' | 'neutral' {
  if (e.polarity) return e.polarity;
  if (!e.delta) return e.isChoice ? 'mixed' : 'neutral';
  let pos = 0;
  let neg = 0;
  for (const v of Object.values(e.delta)) {
    if (typeof v === 'number') {
      if (v > 0) pos += v;
      if (v < 0) neg += Math.abs(v);
    }
  }
  if (neg > pos) return 'bad';
  if (pos > 0 && neg > 0) return 'mixed';
  if (pos > 0) return 'good';
  return 'neutral';
}

// 除「气运之子」外，坏事件概率略高于好事件！高运气只改善分布但仍有乐极生悲/反转风险
export function computeGoodEventRatio(state: Pick<SimulationState, 'stats' | 'selectedTalents' | 'goodStreak' | 'badStreak'>): number {
  const fateChild = hasMechanic(state, 'fate_child');
  if (fateChild) {
    return Math.min(0.82, 0.66 + Math.min(10, state.stats.LCK) * 0.014);
  }
  const luck = state.stats.LCK;
  // luck=0 => ~0.26好/0.74坏；luck=5 => ~0.41好/0.59坏；luck=10 => ~0.49好/0.51坏；极高好运仍有盛极必衰！
  let ratio = 0.26 + Math.min(10, Math.max(0, luck)) * 0.025;
  if (luck >= 11) {
    ratio -= Math.min(0.08, (luck - 10) * 0.02); // 盛极必衰
  }
  if (state.goodStreak >= 3) ratio -= 0.14; // 连赢后强制拉大起伏
  if (state.badStreak >= 4) ratio += 0.10;  // 触底反弹一点点惊喜
  return Math.max(0.18, Math.min(0.52, ratio));
}

function enqueueChain(state: SimulationState, spec: { eventId: string; delayYears: [number, number] } | undefined, rng: RngFn): void {
  if (!spec) return;
  if (state.seenEventIds.has(spec.eventId)) return;
  if (state.chainQueue.some((c) => c.eventId === spec.eventId)) return;
  const [minD, maxD] = spec.delayYears;
  const delay = minD + Math.floor(rng() * (Math.max(minD, maxD) - minD + 1));
  state.chainQueue.push({ eventId: spec.eventId, dueAge: state.age + Math.max(1, delay) });
}

function computeDynamicWeight(e: LifeEvent, state: SimulationState): number {
  let w = e.weight ?? 3;
  const pol = inferPolarity(e);
  const goodRatio = computeGoodEventRatio(state);
  if (pol === 'good') w *= goodRatio * 1.45;
  else if (pol === 'bad') w *= (1 - goodRatio) * 2.55;

  if (hasMechanic(state, 'douyin_body') && (e.tag === 'meme' || e.tag === 'cringe' || e.tag === 'absurd')) w *= 2.0;
  if (hasMechanic(state, 'lucky_god') && e.tag === 'luck') w *= 2.1;
  if (state.flags.has('truck_magnet') && e.tag === 'isekai') w *= 3.2;
  if (state.flags.has('overseas_vip') && e.tag === 'world') w *= 2.2;
  if (
    hasMechanic(state, 'gambler_soul') &&
    (state.stats.LCK < 3 || state.stats.LCK >= 8) &&
    e.tag === 'luck'
  ) {
    w *= 2.4;
  }
  if (e.tag === 'absurd') w *= 1.35;
  if (state.cultivating && e.tag === 'cult') w *= 1.6;
  return Math.max(0.2, w);
}

function pickWeightedEvent(events: LifeEvent[], state: SimulationState, rng: RngFn): LifeEvent | null {
  if (events.length === 0) return null;
  const weights = events.map((e) => computeDynamicWeight(e, state));
  const total = weights.reduce((a, b) => a + b, 0);
  let cursor = rng() * total;
  for (let i = 0; i < events.length; i++) {
    cursor -= weights[i];
    if (cursor <= 0) return events[i];
  }
  return events[events.length - 1];
}

function makeUniqueProceduralEvent(state: SimulationState, rng: RngFn): { text: string; delta: StatDelta } {
  const fateChild = hasMechanic(state, 'fate_child');
  const track = getLifeTrack(state);
  const pool = TRACK_PROCEDURAL_POOLS[track];
  for (let attempt = 0; attempt < 50; attempt++) {
    const sub = pool.subjects[Math.floor(rng() * pool.subjects.length)];
    const act = pool.actions[Math.floor(rng() * pool.actions.length)];
    const twi = pool.twists[Math.floor(rng() * pool.twists.length)];
    const text = `${sub}，${act}，${twi}`;
    if (!state.seenTexts.has(text)) {
      const k = ALL_STAT_KEYS[Math.floor(rng() * ALL_STAT_KEYS.length)];
      const good = fateChild ? rng() < 0.72 : rng() < 0.42;
      return { text, delta: { [k]: good ? 1 : -1 } };
    }
  }
  return {
    text: `${state.age}岁这一天，你觉得自己活成了一本独一无二的段子书。`,
    delta: { MND: fateChild ? 1 : -1 },
  };
}

function checkDeathWithRevive(state: SimulationState, rng: RngFn): string | null {
  const age = state.age;
  const track = getLifeTrack(state);
  let candidateReason: string | null = null;

  if (state.cultivating) {
    if (age > 125 && rng() < 0.2) candidateReason = '寿元将尽，含笑坐化云端';
  } else {
    const luckShield = state.stats.LCK >= 8 ? 0.5 : 1;
    if (age <= 12 && state.stats.STR <= 0 && rng() < 0.16 * luckShield) {
      candidateReason = DEATH_REASONS_YOUNG[Math.floor(rng() * DEATH_REASONS_YOUNG.length)];
    } else if (age >= 25 && age < 65 && state.stats.STR <= 0 && rng() < 0.065 * luckShield) {
      candidateReason =
        track === 'elite' && rng() < 0.65
          ? DEATH_REASONS_ELITE[Math.floor(rng() * DEATH_REASONS_ELITE.length)]
          : DEATH_REASONS_MID[Math.floor(rng() * DEATH_REASONS_MID.length)];
    } else if (age >= 70) {
      const strBonus = Math.max(0, state.stats.STR) * 0.9;
      const luckBonus = Math.max(0, state.stats.LCK) * 0.35;
      const prob = Math.max(0.03, (age - 66 - strBonus - luckBonus) * 0.026);
      if (rng() < Math.min(0.75, prob) || age >= 110) {
        candidateReason =
          track === 'elite' && rng() < 0.72
            ? DEATH_REASONS_ELITE[Math.floor(rng() * DEATH_REASONS_ELITE.length)]
            : DEATH_REASONS_OLD[Math.floor(rng() * DEATH_REASONS_OLD.length)];
      }
    }
  }

  if (!candidateReason) return null;

  // 不死小强（红阶）：最多 3 次复活，每次全属性 +1！
  if (hasMechanic(state, 'immortal_roach') && state.reviveCount < 3) {
    state.reviveCount += 1;
    state.revivedUsed = true;
    for (const k of ALL_STAT_KEYS) {
      state.stats[k] = Math.max(1, state.stats[k] + 1);
      state.peakStats[k] = Math.max(state.peakStats[k], state.stats[k]);
    }
    state.stats.STR = Math.max(3, state.stats.STR);
    state.mechanicTriggers += 1;
    state.lastMechanicToast = `不死小强触发（第${state.reviveCount}/3次）：全属性 +1`;
    state.lastToastTone = 'red';
    state.logs.push({
      id: `roach_${age}_${state.logs.length}`,
      age,
      text: `本来要「${candidateReason}」，结果不死小强强行续杯（第${state.reviveCount}/3次），拍拍土继续嗨！`,
      rarity: 4,
      tag: 'absurd',
      mechanicNote: `不死小强续命 ${state.reviveCount}/3 · 全属性 +1`,
      stageLabel: getStageLabel(age, state.cultivating, state.cultivationLevel, state.isekai, state.isekaiLevel),
    });
    return null;
  }

  // 时光倒流（进化专属）
  if (hasMechanic(state, 'time_rewind') && !state.rewindUsed) {
    state.rewindUsed = true;
    for (const k of ALL_STAT_KEYS) {
      state.stats[k] += 1;
      state.peakStats[k] = Math.max(state.peakStats[k], state.stats[k]);
    }
    state.mechanicTriggers += 1;
    state.lastMechanicToast = '时光倒流触发：逆转死局，全属性 +1';
    state.logs.push({
      id: `rewind_${age}_${state.logs.length}`,
      age,
      text: `眼看就要「${candidateReason}」，时光倒流强行把指针拨回，全属性 +1 续命成功。`,
      rarity: 3,
      tag: 'luck',
      mechanicNote: '时光倒流：免死并全属性 +1',
      stageLabel: getStageLabel(age, state.cultivating, state.cultivationLevel, state.isekai, state.isekaiLevel),
    });
    return null;
  }

  // 锁血怪：首次致死原地复活
  if (hasMechanic(state, 'undying_once') && !state.revivedUsed) {
    state.revivedUsed = true;
    state.reviveCount += 1;
    state.stats.STR = Math.max(3, state.stats.STR + 3);
    state.peakStats.STR = Math.max(state.peakStats.STR, state.stats.STR);
    let extraNote = '锁血怪：免疫死亡 体质+3';
    if (hasSynergy(state, 'syn_undead_luck')) {
      state.stats.LCK += 3;
      state.peakStats.LCK = Math.max(state.peakStats.LCK, state.stats.LCK);
      extraNote += ' · 越死越旺 运气+3';
    }
    state.mechanicTriggers += 1;
    state.lastMechanicToast = '锁血怪触发：原地复活续命';
    state.logs.push({
      id: `revive_${age}_${state.logs.length}`,
      age,
      text: `本来要「${candidateReason}」，结果锁血怪硬把血条拉了回来，仰卧起坐继续嗨。`,
      rarity: 3,
      tag: 'meme',
      mechanicNote: extraNote,
      stageLabel: getStageLabel(age, state.cultivating, state.cultivationLevel, state.isekai, state.isekaiLevel),
    });
    return null;
  }

  return candidateReason;
}

export function stepOneYear(
  prev: SimulationState,
  eventPool: LifeEvent[] = EVENTS,
  rng: RngFn = Math.random
): SimulationState {
  if (prev.ended || prev.pendingChoice) return prev;

  const state = cloneState(prev);
  const nextAge = state.age + 1;
  state.age = nextAge;
  state.lastMechanicToast = null;
  state.lastToastTone = 'good';

  let passiveNote = '';
  // 资本收割机：18岁起每3年家境+1（削弱后期被动白嫖）
  if (hasMechanic(state, 'capital_reaper') && nextAge >= 18 && nextAge % 3 === 0 && state.stats.MNY < MAX_PLAY_STAT) {
    state.stats.MNY = Math.min(MAX_PLAY_STAT, state.stats.MNY + 1);
    state.peakStats.MNY = Math.max(state.peakStats.MNY, state.stats.MNY);
    passiveNote = '资本收割机 +1家境';
    state.mechanicTriggers += 1;
    state.lastMechanicToast = passiveNote;
    state.lastToastTone = 'red';
  } else if (hasMechanic(state, 'poor_rage') && state.stats.MNY <= 2 && nextAge >= 12 && state.stats.INT < MAX_PLAY_STAT) {
    state.stats.INT = Math.min(MAX_PLAY_STAT, state.stats.INT + 1);
    state.peakStats.INT = Math.max(state.peakStats.INT, state.stats.INT);
    if (hasSynergy(state, 'syn_scholar_rich')) {
      state.stats.MNY = Math.min(MAX_PLAY_STAT, state.stats.MNY + 1);
      state.peakStats.MNY = Math.max(state.peakStats.MNY, state.stats.MNY);
      passiveNote = '寒门逆袭 +1智力/家境';
    } else {
      passiveNote = '穷鬼之怒 +1智力';
    }
    state.mechanicTriggers += 1;
    state.lastMechanicToast = passiveNote;
  }

  // 优先检查连续剧情队列：让前几年埋下的伏笔严丝合缝衔接！
  let picked: LifeEvent | null = null;
  let isChainEvent = false;
  const dueIdx = state.chainQueue.findIndex((item) => item.dueAge <= nextAge);
  if (dueIdx >= 0) {
    const dueItem = state.chainQueue.splice(dueIdx, 1)[0];
    const found = eventPool.find((e) => e.id === dueItem.eventId && !state.seenEventIds.has(e.id));
    if (found) {
      picked = found;
      isChainEvent = true;
    }
  }

  // 伏笔事件注入：低概率让玩家感知到隐藏线的存在（不改变属性，只种钩子）
  // 老玩家保底：局数越多，伏笔概率越高
  const progress = loadProgress();
  const legacy = loadLegacy();
  const foreshadowBoost = computeForeshadowBoost(progress.totalLives);
  const hiddenKeyBoost = hasPerk(legacy, 'perk_hidden_key') ? 2.0 : 1.0;
  const foreshadowChance = 0.03 + foreshadowBoost * 0.02; // 3% ~ 9%
  if (!picked && rng() < foreshadowChance) {
    const foreshadowPool = ALL_FORESHADOW_EVENTS.filter((e) => {
      if (state.seenEventIds.has(e.id)) return false;
      if (state.seenTexts.has(e.text)) return false;
      if (e.ageRange && (nextAge < e.ageRange[0] || nextAge > e.ageRange[1])) return false;
      // 修仙伏笔只在非修仙线出现，异界伏笔只在非异界线出现
      if (e.tag === 'cult' && state.cultivating) return false;
      if (e.tag === 'isekai' && state.isekai) return false;
      return true;
    });
    if (foreshadowPool.length > 0) {
      const pickedForeshadow = foreshadowPool[Math.floor(rng() * foreshadowPool.length)];
      if (pickedForeshadow) {
        picked = pickedForeshadow;
      }
    }
  }

  if (!picked) {
    // 防止晚年事件池枯竭时极少数隐藏终局权重膨胀：按年龄跨度精确控制单局触发率在 ~1% 左右
    // 隐藏线保底：老玩家概率累进（5局 1%→10局 3%→20局 8%）
    const hiddenBoost = computeHiddenLineBoost(progress.totalLives) * hiddenKeyBoost;
    const RARE_EVENT_GATES: Record<string, number> = {
      e_cult_trigger: 0.008 * (1 + hiddenBoost),
      e_cult_jade_direct: 0.03 * (1 + hiddenBoost),
      ch_talking_plant: 0.008 * (1 + hiddenBoost),
      e_m_choice_ufo: 0.004 * (1 + hiddenBoost),
      sw_isekai_truck: 0.025 * (1 + hiddenBoost),
      e_o_jackpot: 0.011 * (1 + hiddenBoost),
      ch_lost_girl: 0.22,
      ch_power_box: 0.22,
    };
    const eligible = eventPool.filter((e) => {
      if (e.chainOnly) return false;
      if (state.seenEventIds.has(e.id)) return false;
      if (state.seenTexts.has(e.text)) return false;
      if (e.ageRange && (nextAge < e.ageRange[0] || nextAge > e.ageRange[1])) return false;
      const gate = RARE_EVENT_GATES[e.id];
      if (gate !== undefined && rng() > gate) return false;
      return evaluateCondition(e.condition, state, nextAge);
    });

    // 降低抉择触发频率：距上次选择 >= 5 年才必触发；>= 4 年以 60% 概率触发；>= 3 年以 25% 概率触发
    // 同时排除已见过的抉择文本，避免重复
    const choiceCandidates = eligible.filter((e) => {
      if (!e.isChoice || !e.options || e.options.length === 0) return false;
      if (state.seenTexts.has(e.text)) return false;
      return true;
    });
    const yearsSinceChoice = nextAge - state.lastChoiceAge;
    const mustChoice = yearsSinceChoice >= 5;
    const highProbChoice = yearsSinceChoice >= 4 && rng() < 0.6;
    const lowProbChoice = yearsSinceChoice >= 3 && rng() < 0.25;
    const wantChoice =
      choiceCandidates.length > 0 &&
      (mustChoice || highProbChoice || lowProbChoice);

    picked = wantChoice
      ? pickWeightedEvent(choiceCandidates, state, rng)
      : pickWeightedEvent(eligible.filter((e) => !e.isChoice), state, rng) ?? pickWeightedEvent(eligible, state, rng);
  }

  const stageLabel = getStageLabel(
    nextAge,
    state.cultivating,
    state.cultivationLevel,
    state.isekai,
    state.isekaiLevel,
    getLifeTrack(state)
  );

  if (picked) {
    state.seenEventIds.add(picked.id);
    state.lastEventTag = picked.tag ?? 'normal';

    if (picked.isChoice && picked.options && picked.options.length > 0) {
      state.lastChoiceAge = nextAge;
      state.pendingChoice = {
        eventId: picked.id,
        age: nextAge,
        title: isChainEvent ? `【后续衔接】${picked.choiceTitle ?? '剧情反转'}` : (picked.choiceTitle ?? '人生岔路口'),
        prompt: picked.text,
        tag: picked.tag,
        isChain: isChainEvent,
        options: picked.options,
      };
      return state;
    }

    state.seenTexts.add(picked.text);
    const pol = inferPolarity(picked);
    const { appliedDelta, mechanicNotes, invertedToGood } = applyDeltaWithMechanics(state, picked.delta, picked.tag, rng);
    if (picked.setFlags) picked.setFlags.forEach((f) => state.flags.add(f));
    if (picked.clearFlags) picked.clearFlags.forEach((f) => state.flags.delete(f));
    if (picked.chainNext) enqueueChain(state, picked.chainNext, rng);
    if (picked.startCultivation) state.cultivating = true;
    if (picked.cultivationStep !== undefined) {
      state.cultivationLevel = Math.max(state.cultivationLevel, picked.cultivationStep);
    }
    if (picked.startIsekai) state.isekai = true;
    if (picked.isekaiStep !== undefined) {
      state.isekaiLevel = Math.max(state.isekaiLevel, picked.isekaiStep);
    }

    const allNotes = [passiveNote, ...mechanicNotes].filter(Boolean);
    if (allNotes.length > 0) {
      state.lastMechanicToast = allNotes[0];
    }

    // 除气运之子外，成年期每年有轻微现实磨损，让坏结果略多于好结果但不过早暴毙！
    const fateChild = hasMechanic(state, 'fate_child');
    const currentNet = Object.values(appliedDelta).reduce((s, v) => s + (typeof v === 'number' ? v : 0), 0);
    if (nextAge >= 16 && currentNet >= 0 && !fateChild && !picked.endLife && !picked.cultivationStep && !picked.isekaiStep && rng() < 0.62) {
      const drainPool: (keyof Stats)[] = ['MNY', 'MND', 'LCK', 'CHR', 'MND', 'MNY', 'STR'];
      const drainKey = drainPool[Math.floor(rng() * drainPool.length)];
      const drainAmt = currentNet >= 3 ? -2 : -1;
      const drainRes = applyDeltaWithMechanics(state, { [drainKey]: drainAmt }, 'normal', rng);
      for (const [k, v] of Object.entries(drainRes.appliedDelta)) {
        appliedDelta[k as keyof Stats] = (appliedDelta[k as keyof Stats] ?? 0) + (v ?? 0);
      }
      if (drainRes.mechanicNotes.length > 0) {
        allNotes.push(...drainRes.mechanicNotes);
        state.lastMechanicToast = drainRes.mechanicNotes[0];
      }
    }

    // 连续倒霉/顺遂计数器
    const netDelta = Object.values(appliedDelta).reduce((s, v) => s + (typeof v === 'number' ? v : 0), 0);
    if (netDelta < 0 || (pol === 'bad' && !invertedToGood)) {
      state.badStreak += 1;
      state.goodStreak = 0;
      if (!state.lastMechanicToast) {
        state.lastToastTone = 'bad';
      }
    } else if (netDelta > 0) {
      state.goodStreak += 1;
      state.badStreak = 0;
    }

    state.logs.push({
      id: `log_${nextAge}_${picked.id}_${state.logs.length}`,
      age: nextAge,
      text: picked.text,
      subText: picked.subText,
      rarity: picked.rarity ?? 0,
      tag: picked.tag,
      polarity: invertedToGood ? 'good' : pol,
      delta: Object.keys(appliedDelta).length > 0 ? appliedDelta : undefined,
      mechanicNote: allNotes.length > 0 ? allNotes.join(' · ') : undefined,
      isEnding: Boolean(picked.endLife),
      isHiddenEnding: Boolean(picked.isHiddenEnding),
      isChain: isChainEvent,
      isCultivation: Boolean(picked.cultivationStep || picked.startCultivation || state.cultivating),
      isIsekai: Boolean(picked.isekaiStep || picked.startIsekai || state.isekai),
      stageLabel: getStageLabel(
        nextAge,
        state.cultivating,
        state.cultivationLevel,
        state.isekai,
        state.isekaiLevel,
        getLifeTrack(state)
      ),
    });

    if (picked.endLife) {
      state.ended = true;
      state.isHiddenEnding = Boolean(picked.isHiddenEnding);
      state.deathReason = picked.deathReason ?? '本局人生圆满落幕';
      return state;
    }
  } else {
    const proc = makeUniqueProceduralEvent(state, rng);
    state.seenTexts.add(proc.text);
    const { appliedDelta, mechanicNotes } = applyDeltaWithMechanics(state, proc.delta, 'normal', rng);
    const allNotes = [passiveNote, ...mechanicNotes].filter(Boolean);
    state.logs.push({
      id: `log_${nextAge}_proc_${state.logs.length}`,
      age: nextAge,
      text: proc.text,
      rarity: 0,
      tag: 'normal',
      delta: appliedDelta,
      mechanicNote: allNotes.length > 0 ? allNotes.join(' · ') : undefined,
      stageLabel,
    });
  }

  const death = checkDeathWithRevive(state, rng);
  if (death) {
    state.ended = true;
    state.deathReason = death;
    state.logs.push({
      id: `log_${nextAge}_end_${state.logs.length}`,
      age: nextAge,
      text: `终章：${death}。`,
      rarity: state.age >= 90 ? 2 : 1,
      isEnding: true,
      stageLabel: getStageLabel(nextAge, state.cultivating, state.cultivationLevel, state.isekai, state.isekaiLevel),
    });
  }

  return state;
}

export function applyChoiceOption(
  prev: SimulationState,
  option: ChoiceOption,
  rng: RngFn = Math.random
): SimulationState {
  if (!prev.pendingChoice) return prev;
  const check = checkOptionRequirement(option, prev);
  if (!check.unlocked) return prev;

  const prevTrack = getLifeTrack(prev);
  const { age, prompt, tag, isChain } = prev.pendingChoice;
  const state = cloneState(prev);
  state.pendingChoice = null;
  state.choicesMade += 1;
  state.lastMechanicToast = null;
  state.lastToastTone = 'good';

  let outcomeText = option.resultText;
  let deltaToApply: StatDelta = { ...(option.delta ?? {}) };
  let flagsToSet = option.setFlags ? [...option.setFlags] : [];
  let flagsToClear = option.clearFlags ? [...option.clearFlags] : [];
  let pendingChain = option.chainNext;
  let startCult = Boolean(option.startCultivation);
  let cultStep = option.cultivationStep;
  let startIsekai = Boolean(option.startIsekai);
  let isekaiStep = option.isekaiStep;
  let endLife = Boolean(option.endLife);
  let isHiddenEnding = Boolean(option.isHiddenEnding);
  let isShockDeath = Boolean(option.isShockDeath);
  let deathReason = option.deathReason;

  // 多结果社会化反转（如：扶老太太 / 迷路小女孩 / 配电箱）
  if (option.randomOutcomes && option.randomOutcomes.length > 0) {
    const fateChild = hasMechanic(state, 'fate_child');
    const luckBoost = fateChild ? 18 : Math.max(-2, state.stats.LCK - 5) * 1.5;
    const weighted = option.randomOutcomes.map((o) => {
      let w = o.weight;
      if (o.polarity === 'good' && luckBoost > 0) w += luckBoost;
      if (o.polarity === 'bad' && luckBoost < 0) w += Math.abs(luckBoost);
      if (fateChild && o.polarity === 'bad') w = Math.max(2, w * 0.35);
      return { o, w: Math.max(1, w) };
    });
    const totalW = weighted.reduce((sum, x) => sum + x.w, 0);
    let cursor = rng() * totalW;
    let chosen = weighted[0].o;
    for (const item of weighted) {
      cursor -= item.w;
      if (cursor <= 0) {
        chosen = item.o;
        break;
      }
    }
    outcomeText = chosen.text;
    deltaToApply = { ...(chosen.delta ?? {}) };
    if (chosen.setFlags) flagsToSet = [...flagsToSet, ...chosen.setFlags];
    if (chosen.clearFlags) flagsToClear = [...flagsToClear, ...chosen.clearFlags];
    if (chosen.chainNext) pendingChain = chosen.chainNext;
    if (chosen.startCultivation) startCult = true;
    if (chosen.cultivationStep !== undefined) cultStep = chosen.cultivationStep;
    if (chosen.startIsekai) startIsekai = true;
    if (chosen.isekaiStep !== undefined) isekaiStep = chosen.isekaiStep;
    if (chosen.endLife) endLife = true;
    if (chosen.isHiddenEnding) isHiddenEnding = true;
    if (chosen.isShockDeath) isShockDeath = true;
    if (chosen.deathReason) deathReason = chosen.deathReason;
  }

  // 运气豪赌判定（无气运之子时稍微严苛，更有起伏）
  let jackpotWon = false;
  if (option.luckGamble) {
    const bonus = hasMechanic(state, 'lucky_god') ? 2 : 0;
    const fateBoost = hasMechanic(state, 'fate_child') ? 4 : 0;
    const dealerBoost = hasSynergy(state, 'syn_dealer') ? 2 : 0;
    const gamblerBoost =
      hasMechanic(state, 'gambler_soul') && (state.stats.LCK < 3 || state.stats.LCK >= 8) ? 2 : 0;
    const roll = state.stats.LCK + bonus + fateBoost + dealerBoost + gamblerBoost + (rng() * 3.2 - 1.3);
    if (roll >= option.luckGamble.threshold) {
      jackpotWon = true;
      outcomeText = option.luckGamble.winText;
      deltaToApply = { ...option.luckGamble.winDelta };
      if (option.luckGamble.winFlags) flagsToSet = [...flagsToSet, ...option.luckGamble.winFlags];
      if (option.luckGamble.winChain) pendingChain = option.luckGamble.winChain;
    } else {
      outcomeText = option.luckGamble.loseText;
      deltaToApply = { ...option.luckGamble.loseDelta };
      if (option.luckGamble.loseFlags) flagsToSet = [...flagsToSet, ...option.luckGamble.loseFlags];
      if (option.luckGamble.loseChain) pendingChain = option.luckGamble.loseChain;
    }
  }

  const extraNotes: string[] = [];

  // 维度主宰 / 不死小强 抵御中国电网等即死杀局！
  if (endLife && isShockDeath) {
    if (hasMechanic(state, 'dimension_lord')) {
      endLife = false;
      isHiddenEnding = false;
      isShockDeath = false;
      deltaToApply = { STR: 2, LCK: 2, MND: 3 };
      outcomeText = '十万伏特劈下来瞬间被你吸收转化，维度主宰反手充了个满电！';
      state.mechanicTriggers += 1;
      extraNotes.push('维度主宰：免疫即死杀局');
      state.lastToastTone = 'red';
    } else if (hasMechanic(state, 'immortal_roach') && state.reviveCount < 3) {
      state.reviveCount += 1;
      state.revivedUsed = true;
      endLife = false;
      isHiddenEnding = false;
      isShockDeath = false;
      deltaToApply = { CHR: 1, INT: 1, STR: 2, MNY: 1, MND: 1, LCK: 1 };
      outcomeText = `虽然当场被电成爆炸头，但不死小强（第${state.reviveCount}/3次）抖抖灰爬起来继续浪！`;
      state.mechanicTriggers += 1;
      extraNotes.push(`不死小强：电击复活 ${state.reviveCount}/3`);
      state.lastToastTone = 'red';
    } else {
      state.lastToastTone = 'shock';
    }
  }

  if (hasMechanic(state, 'choice_bonus')) {
    deltaToApply.MND = (deltaToApply.MND ?? 0) + 1;
    state.mechanicTriggers += 1;
    extraNotes.push('省流课代表 +1快乐');
  }
  if (hasMechanic(state, 'social_master') && (tag === 'social' || tag === 'absurd')) {
    deltaToApply.LCK = (deltaToApply.LCK ?? 0) + 1;
    state.mechanicTriggers += 1;
    extraNotes.push('街头判官 +1运气');
  }
  if (hasMechanic(state, 'time_watch') && rng() < 0.5) {
    const rk = ALL_STAT_KEYS[Math.floor(rng() * ALL_STAT_KEYS.length)];
    deltaToApply[rk] = (deltaToApply[rk] ?? 0) + 1;
    state.mechanicTriggers += 1;
    const names: Record<string, string> = {
      CHR: '颜值', INT: '智力', STR: '体质', MNY: '家境', MND: '快乐', LCK: '运气',
    };
    extraNotes.push(`卡顿怀表 +1${names[rk]}`);
  }

  const { appliedDelta, mechanicNotes } = applyDeltaWithMechanics(state, deltaToApply, tag, rng);
  flagsToSet.forEach((f) => state.flags.add(f));
  flagsToClear.forEach((f) => state.flags.delete(f));
  if (pendingChain) enqueueChain(state, pendingChain, rng);
  if (startCult) state.cultivating = true;
  if (cultStep !== undefined) state.cultivationLevel = Math.max(state.cultivationLevel, cultStep);
  if (startIsekai) state.isekai = true;
  if (isekaiStep !== undefined) state.isekaiLevel = Math.max(state.isekaiLevel, isekaiStep);

  const netDelta = Object.values(appliedDelta).reduce((s, v) => s + (typeof v === 'number' ? v : 0), 0);
  if (netDelta < 0) {
    state.badStreak += 1;
    state.goodStreak = 0;
  } else if (netDelta > 0) {
    state.goodStreak += 1;
    state.badStreak = 0;
  }

  const allNotes = [...mechanicNotes, ...extraNotes].filter(Boolean);
  if (allNotes.length > 0) {
    state.lastMechanicToast = allNotes[0];
  } else if (isShockDeath && endLife) {
    state.lastMechanicToast = '警告：触发十万伏特普法教育';
    state.lastToastTone = 'shock';
  } else if (jackpotWon) {
    state.lastMechanicToast = '欧气爆棚，直接拿下大奖';
    state.lastToastTone = 'good';
  } else if (netDelta <= -3) {
    state.lastMechanicToast = '惨遭社会毒打，运气与心态下滑';
    state.lastToastTone = 'bad';
  }

  const nextTrack = getLifeTrack(state);
  const trackChanged = nextTrack !== prevTrack && age >= 18 && nextTrack !== 'ordinary';
  if (trackChanged && TRACK_NODE_TITLES[nextTrack]) {
    state.lastMechanicToast = TRACK_NODE_TITLES[nextTrack]!;
    state.lastToastTone = 'good';
  }

  state.seenTexts.add(`${prompt} ${outcomeText}`);
  state.logs.push({
    id: `log_${age}_c_${option.id}_${state.logs.length}`,
    age,
    text: prompt,
    subText: `${option.label}：${outcomeText}`,
    rarity: isShockDeath && endLife ? 4 : isHiddenEnding || jackpotWon || startCult || startIsekai || trackChanged ? 3 : 2,
    tag,
    delta: Object.keys(appliedDelta).length > 0 ? appliedDelta : undefined,
    mechanicNote: allNotes.length > 0 ? allNotes.join(' · ') : trackChanged ? TRACK_NODE_TITLES[nextTrack] : undefined,
    choicePicked: option.label,
    isEnding: endLife,
    isHiddenEnding,
    isChain,
    isNode: trackChanged,
    isCultivation: Boolean(startCult || cultStep || state.cultivating),
    isIsekai: Boolean(startIsekai || isekaiStep || state.isekai),
    stageLabel: getStageLabel(age, state.cultivating, state.cultivationLevel, state.isekai, state.isekaiLevel, nextTrack),
  });

  if (endLife) {
    state.ended = true;
    state.isHiddenEnding = isHiddenEnding;
    state.deathReason = deathReason ?? '本局人生在离谱岔路上落幕';
  }

  return state;
}

export function computeRankTier(score: number): { rank: RankTier; label: string } {
  if (score >= 172) return { rank: 'SSS', label: '稀世爽文天花板' };
  if (score >= 139) return { rank: 'SSR', label: '人间爽文' };
  if (score >= 114) return { rank: 'SR', label: '勉强没亏' };
  if (score >= 82) return { rank: 'R', label: '纯纯喜剧人' };
  return { rank: 'D', label: '建议速重开' };
}

export function buildLifeComment(state: SimulationState, rank: RankTier): { title: string; comment: string } {
  // 优先匹配真正导致落幕的结局，保证「锐评」与「结局标题」严丝合缝！
  if (state.flags.has('electrocuted') || state.deathReason.includes('电网')) {
    return {
      title: '十万伏特普法典型',
      comment: '嘴贱玩梗或者手欠摸箱，中国电网零帧起手给你烫了个赛博爆炸头，下局记得管住嘴和手。',
    };
  }
  if (state.cultivationLevel >= 7) {
    return {
      title: '仙界抽象第一人',
      comment: '别人渡劫九死一生，你靠一段科目三把天雷震鼓掌了，天道都不知道该怎么写你档案。',
    };
  }
  if (state.isekaiLevel >= 4 || (state.isHiddenEnding && state.deathReason.includes('异界'))) {
    return {
      title: '异界烧烤之神',
      comment: '大运撞出来的不是终点，是你的餐饮帝国起点。连魔王都得排队加双份孜然。',
    };
  }
  if (state.isHiddenEnding && state.deathReason.includes('猎户座')) {
    return {
      title: '星际舞王',
      comment: '外星人连夜包机请你去猎户座开舞蹈培训班，地球舞池从此少了位传奇。',
    };
  }
  if (state.isHiddenEnding && state.deathReason.includes('锦鲤')) {
    return {
      title: '八旬头奖锦鲤',
      comment: '八十岁随手一刮直接笑醒中头奖，这辈子晚年运气好到公证处都想蹭福气。',
    };
  }
  if (state.flags.has('childhood_love')) {
    return {
      title: '青梅竹马人生赢家',
      comment: '当年随手递出一根棒棒糖，几年后千金直接连人带集团一起打包回来，这波纯赚！',
    };
  }
  if (hasMechanic(state, 'tianlongren') || hasMechanic(state, 'dimension_lord')) {
    return {
      title: '红阶开挂体验卡',
      comment: '5% 爆率的天选红阶天赋让你自带免死金牌与剧本修改器，普通人还在挨打你已经杀疯了。',
    };
  }
  if (state.flags.has('cat_betrayed')) {
    return {
      title: '被猫篡位打工人',
      comment: '辛辛苦苦养的流浪橘猫居然学会做 PPT 抢了你的工位，人类尊严在这一刻碎了一地。',
    };
  }
  if (state.flags.has('hell_intern') || state.flags.has('hell_vip')) {
    return {
      title: '地府优秀实习生',
      comment: '加班加到负十八楼帮判官修 Excel 表格，阳寿和财运都让你用透视表偷偷改好了。',
    };
  }
  if (state.flags.has('rich_grandma')) {
    return {
      title: '道德赢家天花板',
      comment: '别人扶老太太怕破产，你一扶扶出个隐形首富干奶奶，建议直接印进教科书。',
    };
  }
  if (state.flags.has('tycoon_circle') || state.flags.has('million_offer')) {
    return {
      title: '高端牌桌操盘手',
      comment: '跨过百万年薪那道门槛后，你的日常就从抓娃娃变成了在商务论坛和大佬碰杯博弈。',
    };
  }
  if (state.flags.has('dubai_king')) {
    return {
      title: '迪拜沙雕顾问',
      comment: '去一趟沙漠回来朋友圈全是豹子，这波出境闯荡赢麻了。',
    };
  }
  if (state.flags.has('africa_legend')) {
    return {
      title: '赤道狂野猛人',
      comment: '骑鸵鸟、卖电风扇、非洲打猎，你的简历写出来猎头以为你在编玄幻小说。',
    };
  }
  if (state.flags.has('model_star')) {
    return {
      title: '行走的颜艺提款机',
      comment: '老天追着赏颜值饭吃，这辈子最大的烦恼是晚上去哪家秀场压轴。',
    };
  }
  if (hasMechanic(state, 'rock_bottom') && state.mechanicTriggers >= 3) {
    return {
      title: '谷底永恒战神',
      comment: `整局免疫了 ${state.mechanicTriggers} 次减益！主打一个只要躺得够平，生活就割不到我。`,
    };
  }
  if (state.peakStats.LCK >= 10) {
    return {
      title: '阳寿抽奖挂逼',
      comment: '运气高到系统都想查你后台，这辈子走路大概都能踢到金块。',
    };
  }
  if (state.peakStats.CHR <= 3 && !state.flags.has('married')) {
    return {
      title: '专注单身贵族',
      comment: '虽然相亲软件对你不太友好，但你一个人省下了双份奶茶钱，赢在清醒。',
    };
  }
  if (rank === 'D' || state.age < 15) {
    return {
      title: '速通型选手',
      comment: '人生体验卡用得太快了，建议立刻锁个强力天赋再来复仇。',
    };
  }
  if (rank === 'SSS' || rank === 'SSR') {
    return {
      title: '全服羡慕模板',
      comment: '六维拉得比拉面还长，社会整活与爽点齐飞，这局值得截图发群。',
    };
  }
  return {
    title: '人间清醒整活王',
    comment: '虽说槽点满满，但每一年都活出了自己的味道，再来一局试试新剧本！',
  };
}

export function checkUnlockedAchievements(
  state: SimulationState,
  score: number
): string[] {
  const out = new Set<string>();
  out.add('a_first');
  if (hasMechanic(state, 'rock_bottom') && state.mechanicTriggers > 0) out.add('a_rock_win');
  if (state.revivedUsed || state.rewindUsed) out.add('a_revive');
  if (state.peakStats.LCK >= 10) out.add('a_luck_god');
  if (state.peakStats.MNY >= 10) out.add('a_rich');
  if (state.peakStats.CHR >= 10) out.add('a_chr');
  if (state.peakStats.INT >= 10) out.add('a_int');
  if (state.peakStats.STR >= 10) out.add('a_str');
  if (state.peakStats.MND >= 12) out.add('a_mnd');
  if (state.cultivating || state.cultivationLevel >= 1) out.add('a_cult');
  if (state.cultivationLevel >= 7) out.add('a_ascend');
  if (state.isekai || state.isekaiLevel >= 1) out.add('a_isekai');
  if (state.deathReason.includes('猎户座')) out.add('a_ufo');
  if (state.isHiddenEnding) out.add('a_hidden');
  if (state.flags.has('overseas') || state.flags.has('africa_legend') || state.flags.has('dubai_king') || state.flags.has('polar_hero')) {
    out.add('a_world');
  }
  if (state.flags.has('model_star') || state.flags.has('star')) out.add('a_model');
  if (state.age >= 80) out.add('a_age_80');
  if (state.age >= 100) out.add('a_age_100');
  if (state.flags.has('married')) out.add('a_married');
  if (score >= 190) out.add('a_sss');
  return Array.from(out);
}

export function buildLifeSummary(
  state: SimulationState,
  previouslyUnlocked: string[]
): LifeRunSummary {
  const cultBonus = state.cultivationLevel * 7;
  const isekaiBonus = state.isekaiLevel * 10;
  const hiddenBonus = state.isHiddenEnding ? 22 : 0;
  // 综合评分公式：55% 终值 + 45% 峰值
  const finalScore = Math.round(
    state.stats.CHR * 2 +
      state.stats.INT * 2 +
      state.stats.STR * 2 +
      state.stats.MNY * 2 +
      state.stats.LCK * 2.5 +
      state.stats.MND * 1.2 +
      Math.floor(state.age * 0.45) +
      cultBonus +
      isekaiBonus +
      hiddenBonus
  );
  const peakScore = Math.round(
    state.peakStats.CHR * 2 +
      state.peakStats.INT * 2 +
      state.peakStats.STR * 2 +
      state.peakStats.MNY * 2 +
      state.peakStats.LCK * 2.5 +
      state.peakStats.MND * 1.2 +
      Math.floor(state.age * 0.45) +
      cultBonus +
      isekaiBonus +
      hiddenBonus
  );
  const score = Math.round(finalScore * 0.55 + peakScore * 0.45);

  const { rank, label } = computeRankTier(score);
  const { title, comment } = buildLifeComment(state, rank);
  const resolved = resolveEnding(state);
  const eligible = checkUnlockedAchievements(state, score);
  const prevSet = new Set(previouslyUnlocked);
  const newAchievementIds = eligible.filter((id) => !prevSet.has(id));

  return {
    id: `run_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    finishedAt: Date.now(),
    age: Math.max(0, state.age),
    score,
    rank,
    rankLabel: label,
    commentTitle: title,
    roastComment: comment,
    deathReason: state.deathReason || '安然下线，下局再战',
    endingId: resolved.id,
    endingIndex: resolved.index,
    endingTitle: resolved.title,
    endingDesc: resolved.desc,
    isHiddenEnding: Boolean(state.isHiddenEnding || resolved.isHidden),
    peakStats: { ...state.peakStats },
    finalStats: { ...state.stats },
    talents: state.selectedTalents.map((t) => ({
      id: t.id,
      name: t.name,
      rarity: t.rarity,
      isMechanic: t.isMechanic,
    })),
    synergyNames: state.activeSynergies.map((s) => s.name),
    evolutionNotes: state.evolutions.map((e) => e.note),
    cultivationLevel: state.cultivationLevel,
    isekaiLevel: state.isekaiLevel,
    mechanicTriggers: state.mechanicTriggers,
    newAchievementIds,
    eventCount: state.logs.length,
  };
}

export const DEFAULT_PROGRESS: PersistedProgress = {
  totalLives: 0,
  bestScore: 0,
  bestAge: 0,
  unlockedAchievements: [],
  unlockedEndings: [],
  seenEventIdsAll: [],
  seenTalentIdsAll: [],
  lockedTalentId: null,
  history: [],
  muted: false,
};

// 存储适配器：由前端注入 Taro storage 实现，引擎保持纯 TS
export interface StorageAdapter {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

let _storage: StorageAdapter | null = null;

export function setStorageAdapter(adapter: StorageAdapter): void {
  _storage = adapter;
}

export function loadProgress(): PersistedProgress {
  if (!_storage) return { ...DEFAULT_PROGRESS };
  try {
    const raw = _storage.get(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    return {
      totalLives: typeof parsed.totalLives === 'number' ? parsed.totalLives : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      bestAge: typeof parsed.bestAge === 'number' ? parsed.bestAge : 0,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
      seenEventIdsAll: Array.isArray(parsed.seenEventIdsAll) ? parsed.seenEventIdsAll : [],
      seenTalentIdsAll: Array.isArray(parsed.seenTalentIdsAll) ? parsed.seenTalentIdsAll : [],
      lockedTalentId: typeof parsed.lockedTalentId === 'string' ? parsed.lockedTalentId : null,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 20) : [],
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: PersistedProgress): void {
  if (!_storage) return;
  try {
    _storage.set(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage limits
  }
}

/** 读取遗产状态（传承点/死法免疫/加成） */
export function loadLegacy(): LegacyState {
  if (!_storage) return { ...DEFAULT_LEGACY };
  try {
    const raw = _storage.get(LEGACY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LEGACY };
    const parsed = JSON.parse(raw) as Partial<LegacyState>;
    return {
      legacyPoints: typeof parsed.legacyPoints === 'number' ? parsed.legacyPoints : 0,
      totalEarned: typeof parsed.totalEarned === 'number' ? parsed.totalEarned : 0,
      deathMasteries: Array.isArray(parsed.deathMasteries) ? parsed.deathMasteries : [],
      unlockedPerks: Array.isArray(parsed.unlockedPerks) ? parsed.unlockedPerks : [],
    };
  } catch {
    return { ...DEFAULT_LEGACY };
  }
}

export function saveLegacy(legacy: LegacyState): void {
  if (!_storage) return;
  try {
    _storage.set(LEGACY_STORAGE_KEY, JSON.stringify(legacy));
  } catch {
    // ignore
  }
}

export function formatDelta(delta?: StatDelta): string {
  if (!delta) return '';
  const labels: Record<string, string> = {
    CHR: '颜值',
    INT: '智力',
    STR: '体质',
    MNY: '家境',
    MND: '快乐',
    LCK: '运气',
  };
  return Object.entries(delta)
    .filter(([k, v]) => k in labels && typeof v === 'number' && v !== 0)
    .map(([k, v]) => `${labels[k]}${(v as number) > 0 ? `+${v}` : v}`)
    .join(' ');
}
