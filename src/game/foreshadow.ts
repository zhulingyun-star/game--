/**
 * foreshadow.ts — 隐藏线伏笔事件池
 *
 * 设计原则（用户需求）：
 * - 不做常驻 UI，只通过事件触发「感知到另一个世界的存在」
 * - 伏笔本身不改变属性，只在玩家心里种钩子
 * - 配合 meta 的「异界钥匙」加成，提高隐藏线触发概率
 */

import type { LifeEvent } from './types';

/** 修仙线伏笔：低概率神秘提示，不改变属性 */
export const FORESHADOW_CULTIVATION: LifeEvent[] = [
  {
    id: 'foreshadow_cult_1',
    text: '你路过一座破败的道观，门口的老道士盯着你看了很久，欲言又止。',
    subText: '他的眼神仿佛穿透了你的皮囊。',
    rarity: 1,
    tag: 'cult',
    ageRange: [8, 60],
    weight: 2,
    delta: {},
  },
  {
    id: 'foreshadow_cult_2',
    text: '夜里你做了一个梦，梦见自己站在云端，脚下是万家灯火。',
    subText: '醒来时枕边有一片从未见过的叶子。',
    rarity: 1,
    tag: 'cult',
    ageRange: [12, 70],
    weight: 2,
    delta: {},
  },
  {
    id: 'foreshadow_cult_3',
    text: '旧书摊上，一本没有名字的线装书自动翻到了某一页。',
    subText: '那一页画着一个人盘腿坐在莲花上。',
    rarity: 2,
    tag: 'cult',
    ageRange: [15, 65],
    weight: 1,
    delta: {},
  },
  {
    id: 'foreshadow_cult_4',
    text: '你捡到一块温润的玉佩，握在手里时心跳突然变慢了。',
    subText: '仿佛时间在你身上流速变了。',
    rarity: 2,
    tag: 'cult',
    ageRange: [10, 50],
    weight: 1,
    delta: {},
  },
];

/** 异界线伏笔：UFO / 异世界 / 维度裂缝 */
export const FORESHADOW_ISEKAI: LifeEvent[] = [
  {
    id: 'foreshadow_isekai_1',
    text: '夜空中有个光点跟着你走了三条街，然后突然垂直上升消失了。',
    subText: '你揉了揉眼睛，怀疑自己没睡好。',
    rarity: 1,
    tag: 'isekai',
    ageRange: [6, 40],
    weight: 2,
    delta: {},
  },
  {
    id: 'foreshadow_isekai_2',
    text: '你在镜子里看到的自己，似乎比本人慢了半拍。',
    subText: '你凑近看时，一切又恢复正常。',
    rarity: 2,
    tag: 'isekai',
    ageRange: [14, 50],
    weight: 1,
    delta: {},
  },
  {
    id: 'foreshadow_isekai_3',
    text: '手机突然收到一条短信，发件人是一串乱码，内容只有：「坐标已记录。」',
    subText: '你回拨过去，提示是空号。',
    rarity: 2,
    tag: 'isekai',
    ageRange: [16, 45],
    weight: 1,
    delta: {},
  },
  {
    id: 'foreshadow_isekai_4',
    text: '你路过一个巷口，明明只走了三步，却感觉像是穿过了很远的距离。',
    subText: '回头看时，巷口的形状似乎变了。',
    rarity: 3,
    tag: 'isekai',
    ageRange: [18, 55],
    weight: 1,
    delta: {},
  },
];

/** 精英线伏笔：财富/权力的 glimpse */
export const FORESHADOW_ELITE: LifeEvent[] = [
  {
    id: 'foreshadow_elite_1',
    text: '你在商场门口被一辆豪车溅了一身水，车主摇下车窗看了你一眼。',
    subText: '那眼神像是在评估一件商品的价值。',
    rarity: 1,
    tag: 'normal', // 精英线伏笔语义上属于普通世界线
    ageRange: [18, 40],
    weight: 2,
    delta: {},
  },
  {
    id: 'foreshadow_elite_2',
    text: '你无意中听到两个西装革履的人在谈论一个你听不懂的项目。',
    subText: '他们提到的数字让你心跳加速。',
    rarity: 2,
    tag: 'normal', // 精英线伏笔语义上属于普通世界线
    ageRange: [22, 50],
    weight: 1,
    delta: {},
  },
];

/** 全部伏笔池 */
export const ALL_FORESHADOW_EVENTS: LifeEvent[] = [
  ...FORESHADOW_CULTIVATION,
  ...FORESHADOW_ISEKAI,
  ...FORESHADOW_ELITE,
];

/** 根据总游玩局数，计算伏笔触发概率加成（老玩家保底） */
export function computeForeshadowBoost(totalLives: number): number {
  if (totalLives < 3) return 0;
  if (totalLives < 5) return 0.5;
  if (totalLives < 10) return 1.0;
  if (totalLives < 20) return 2.0;
  return 3.0; // 20 局以上 3 倍伏笔概率
}

/** 隐藏线触发概率累进（第 N 局保底机制） */
export function computeHiddenLineBoost(totalLives: number): number {
  if (totalLives < 5) return 0;
  if (totalLives < 10) return 1.0;
  if (totalLives < 15) return 2.0;
  if (totalLives < 20) return 3.0;
  return 5.0; // 20 局以上 5 倍隐藏线概率
}
