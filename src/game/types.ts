export type Rarity = 0 | 1 | 2 | 3 | 4; // 0 普通(灰), 1 稀有(蓝), 2 史诗(紫), 3 传说(金), 4 红色(至臻天龙人 5%概率)

export type ViewMode = 'card' | 'full'; // card = 兴趣卡小窗, full = 兴趣卡落地页全屏

export type StatKey = 'CHR' | 'INT' | 'STR' | 'MNY' | 'MND' | 'LCK';
export type CoreStatKey = 'CHR' | 'INT' | 'STR' | 'MNY' | 'LCK';

export interface Stats {
  CHR: number; // 颜值
  INT: number; // 智力
  STR: number; // 体质
  MNY: number; // 家境
  MND: number; // 快乐
  LCK: number; // 运气
}

export interface StatDelta {
  CHR?: number;
  INT?: number;
  STR?: number;
  MNY?: number;
  MND?: number;
  LCK?: number;
}

export type LifeTrack =
  | 'ordinary'      // 凡人打拼
  | 'elite'         // 精英名流（百万年薪/创业老板/海归/豪门/天龙人）
  | 'civil'         // 体制内（考公上岸/机关单位）
  | 'entertainment' // 顶流名模（网红/演员/模特）
  | 'global'        // 海外出海（非洲/迪拜/南极/跨国闯荡）
  | 'cultivation'   // 修仙线
  | 'isekai';       // 异界线

export interface Condition {
  minAge?: number;
  maxAge?: number;
  minStats?: Partial<Stats>;
  maxStats?: Partial<Stats>;
  hasTalents?: string[];
  hasFlags?: string[];
  notFlags?: string[];
  tracks?: LifeTrack[];
  excludeTracks?: LifeTrack[];
  minCultivation?: number;
  maxCultivation?: number;
  isCultivating?: boolean;
  isIsekai?: boolean;
  minIsekai?: number;
}

export type MechanicId =
  | 'rock_bottom'     // 谷底石：永不获得减益
  | 'thorns_happy'    // 反弹甲：扣属性反加快乐
  | 'undying_once'    // 锁血怪：首次致死原地复活
  | 'lucky_god'       // 欧皇转世：运气判定额外加成，奇遇翻倍
  | 'reverse_jinx'    // 反向毒奶：遇到减益运气 +1
  | 'time_watch'      // 卡顿怀表：每次抉择随机 1 维额外 +1
  | 'poor_rage'       // 穷鬼之怒：家境<=2 每年智力 +1
  | 'cringe_immune'   // 社死免疫：社死不扣快乐反而 +1
  | 'douyin_body'     // 抖音圣体：热梗/网红事件权重暴涨
  | 'gambler_soul'    // 赌狗之魂：运气极端值暴富概率提升
  | 'pretty_bonus'    // 颜控世界：颜值>=8 时正向增益额外快乐 +1
  | 'choice_bonus'    // 省流课代表：每次做抉择快乐额外 +1
  | 'social_master'   // 街头判官：社会抉择额外 +1 运气或快乐
  | 'time_rewind'     // 时光倒流（进化专属）：首次重大损耗或死亡逆转并全维 +1
  // ============ 红色至臻天赋机制（开局 5% 刷出！） ============
  | 'fate_child'      // 气运之子：唯一能让全局好事件概率永久压过坏事件的红色天赋
  | 'tianlongren'     // 天龙人：开局家境+15/颜值+3/运气+3，无视多数社会毒打
  | 'destiny_editor'  // 命运操盘手：坏事件 50% 强行反转为好事件并运气 +2
  | 'immortal_roach'  // 不死小强：每局最多免疫 3 次死亡，复活全维 +1
  | 'capital_reaper'  // 资本收割机：18岁起每岁家境 +1，免疫财务亏损
  | 'dimension_lord'; // 维度主宰：无视电网/车祸等天灾即死，随机减益大幅转为增益

export type SynergyId =
  | 'syn_flat_god'    // 谷底石 + 反弹甲：绝对躺平
  | 'syn_hot_search'  // 社死免疫 + 抖音圣体：热搜常客
  | 'syn_dealer'      // 赌狗之魂 + 欧皇转世：天选庄家
  | 'syn_undead_luck' // 锁血怪 + 反向毒奶：越死越旺
  | 'syn_scholar_rich'// 穷鬼之怒 + 拆字预备役：逆袭双buff
  | 'syn_xian_body';  // 拼夕夕古玉 + 先天修仙圣体：仙界保送

export interface TalentSynergy {
  id: SynergyId;
  name: string;
  desc: string;
  requiredTalents: string[];
}

export interface TalentEvolution {
  fromTalentId: string;
  fromName: string;
  toTalent: Talent;
  note: string;
}

export interface Talent {
  id: string;
  name: string;
  desc: string;
  rarity: Rarity;
  isMechanic?: boolean;
  isRed?: boolean;
  mechanicId?: MechanicId;
  statMod?: Partial<Stats>;
  bonusPoints?: number;
  setFlag?: string;
  evolvePool?: string[];
}

export type StoryPolarity = 'good' | 'bad' | 'mixed' | 'neutral';

export interface ChainNextSpec {
  eventId: string;
  delayYears: [number, number]; // 在未来 [min, max] 年内必触发衔接剧情！
}

export interface ChainQueueItem {
  eventId: string;
  dueAge: number;
}

export interface ChoiceOutcome {
  weight: number;
  text: string;
  polarity?: StoryPolarity;
  delta?: StatDelta;
  setFlags?: string[];
  clearFlags?: string[];
  chainNext?: ChainNextSpec;
  startCultivation?: boolean;
  cultivationStep?: number;
  startIsekai?: boolean;
  isekaiStep?: number;
  endLife?: boolean;
  isHiddenEnding?: boolean;
  isShockDeath?: boolean;
  deathReason?: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
  resultText: string;
  polarity?: StoryPolarity;
  delta?: StatDelta;
  reqStats?: Partial<Stats>;
  lockedReason?: string;
  setFlags?: string[];
  clearFlags?: string[];
  chainNext?: ChainNextSpec;
  startCultivation?: boolean;
  cultivationStep?: number;
  startIsekai?: boolean;
  isekaiStep?: number;
  endLife?: boolean;
  isHiddenEnding?: boolean;
  isShockDeath?: boolean;
  deathReason?: string;
  randomOutcomes?: ChoiceOutcome[];
  luckGamble?: {
    threshold: number;
    winText: string;
    winDelta: StatDelta;
    loseText: string;
    loseDelta: StatDelta;
    winFlags?: string[];
    loseFlags?: string[];
    winChain?: ChainNextSpec;
    loseChain?: ChainNextSpec;
  };
}

export type EventTag = 'normal' | 'meme' | 'cringe' | 'luck' | 'love' | 'social' | 'world' | 'cult' | 'isekai' | 'absurd';

export interface LifeEvent {
  id: string;
  text: string;
  subText?: string;
  rarity?: Rarity;
  tag?: EventTag;
  polarity?: StoryPolarity; // 默认会根据 delta 推导，明确标注更精准
  ageRange?: [number, number];
  condition?: Condition;
  weight?: number;
  chainOnly?: boolean; // 只能通过前置剧情 chainNext 衔接触发，保证前后严丝合缝！
  chainNext?: ChainNextSpec;
  delta?: StatDelta;
  setFlags?: string[];
  clearFlags?: string[];
  startCultivation?: boolean;
  cultivationStep?: number;
  startIsekai?: boolean;
  isekaiStep?: number;
  endLife?: boolean;
  isHiddenEnding?: boolean;
  isShockDeath?: boolean;
  deathReason?: string;
  isChoice?: boolean;
  choiceTitle?: string;
  options?: ChoiceOption[];
}

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  rarity: Rarity;
}

export interface LifeLogEntry {
  id: string;
  age: number;
  text: string;
  subText?: string;
  rarity: Rarity;
  tag?: EventTag;
  polarity?: StoryPolarity;
  delta?: StatDelta;
  mechanicNote?: string;
  choicePicked?: string;
  isEnding?: boolean;
  isHiddenEnding?: boolean;
  isChain?: boolean;
  isCultivation?: boolean;
  isIsekai?: boolean;
  isNode?: boolean;
  stageLabel: string;
}

export type GamePhase =
  | 'TALENT_DRAW'
  | 'ALLOCATE'
  | 'SIMULATING'
  | 'SUMMARY';

export interface ActiveChoice {
  eventId: string;
  age: number;
  title: string;
  prompt: string;
  tag?: EventTag;
  isChain?: boolean;
  options: ChoiceOption[];
}

export interface DrawOddsBoost {
  rareBonusPct: number;
  epicBonusPct: number;
  legendBonusPct: number;
  sourceNote: string;
}

export interface SimulationState {
  age: number;
  stats: Stats;
  peakStats: Stats;
  minStats: Stats;
  selectedTalents: Talent[];
  evolutions: TalentEvolution[];
  activeSynergies: TalentSynergy[];
  flags: Set<string>;
  seenEventIds: Set<string>;
  seenTexts: Set<string>;
  chainQueue: ChainQueueItem[]; // 后续衔接剧情队列
  cultivating: boolean;
  cultivationLevel: number;
  isekai: boolean;
  isekaiLevel: number;
  ended: boolean;
  isHiddenEnding: boolean;
  deathReason: string;
  logs: LifeLogEntry[];
  pendingChoice: ActiveChoice | null;
  drawRarities: Rarity[];
  choicesMade: number;
  lastChoiceAge: number;
  revivedUsed: boolean;
  reviveCount: number; // 不死小强支持最多 3 次免死
  rockBlocksRemaining: number; // 谷底石护盾剩余次数（每局最多 3 次）
  rewindUsed: boolean;
  badStreak: number;
  goodStreak: number;
  maxSwing: number; // 最大单次属性震荡（用于大起大落评价/结局）
  mechanicTriggers: number;
  lastMechanicToast: string | null;
  lastToastTone?: 'good' | 'bad' | 'red' | 'shock';
  lastEventTag: EventTag | null;
}

export type RankTier = 'SSS' | 'SSR' | 'SR' | 'R' | 'D';

export interface LifeRunSummary {
  id: string;
  finishedAt: number;
  age: number;
  score: number;
  rank: RankTier;
  rankLabel: string;
  commentTitle: string;
  roastComment: string;
  deathReason: string;
  endingId: string;
  endingIndex: number;
  endingTitle: string;
  endingDesc: string;
  isHiddenEnding: boolean;
  peakStats: Stats;
  finalStats: Stats;
  talents: { id: string; name: string; rarity: Rarity; isMechanic?: boolean }[];
  synergyNames: string[];
  evolutionNotes: string[];
  cultivationLevel: number;
  isekaiLevel: number;
  mechanicTriggers: number;
  newAchievementIds: string[];
  eventCount: number;
}

export interface PersistedProgress {
  totalLives: number;
  bestScore: number;
  bestAge: number;
  unlockedAchievements: string[];
  unlockedEndings: string[];
  seenEventIdsAll: string[];
  seenTalentIdsAll: string[];
  lockedTalentId: string | null;
  history: LifeRunSummary[];
  muted: boolean;
}
