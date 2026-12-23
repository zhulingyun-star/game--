import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS, TALENTS } from './data';
import { ENDINGS_100 } from './endings';
import {
  applyChoiceOption,
  buildLifeSummary,
  checkOptionRequirement,
  computeDrawOddsBoost,
  computeGoodEventRatio,
  createInitialSimulation,
  detectActiveSynergies,
  drawTenTalents,
  formatDelta,
  resolveTalentEvolutions,
  stepOneYear,
} from './engine';

function makeSeededRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('ENDINGS_100 contains exactly 100 unique endings', () => {
  assert.equal(ENDINGS_100.length, 100);
  const ids = new Set(ENDINGS_100.map((e) => e.id));
  const titles = new Set(ENDINGS_100.map((e) => e.title));
  assert.equal(ids.size, 100);
  assert.equal(titles.size, 100);
});

test('meta-progression draw odds boost increases and caps properly', () => {
  const zero = computeDrawOddsBoost({ totalLives: 0, unlockedAchievements: [], unlockedEndings: [] });
  assert.equal(zero.legendBonusPct, 0);
  const mid = computeDrawOddsBoost({
    totalLives: 6,
    unlockedAchievements: Array(6).fill('a'),
    unlockedEndings: Array(10).fill('e'),
  });
  assert.ok(mid.rareBonusPct > 0);
  assert.ok(mid.epicBonusPct > 0);
  assert.ok(mid.legendBonusPct > 0);
  const huge = computeDrawOddsBoost({
    totalLives: 999,
    unlockedAchievements: Array(50).fill('a'),
    unlockedEndings: Array(100).fill('e'),
  });
  assert.equal(huge.rareBonusPct, 12);
  assert.equal(huge.epicBonusPct, 15);
  assert.equal(huge.legendBonusPct, 10);
});

test('drawTenTalents returns 10 unique talents including >=2 mechanics', () => {
  const rng = makeSeededRng(42);
  const drawn = drawTenTalents(TALENTS, null, rng);
  assert.equal(drawn.length, 10);
  assert.equal(new Set(drawn.map((t) => t.id)).size, 10);
  assert.ok(drawn.filter((t) => t.isMechanic).length >= 2);
});

test('resolveTalentEvolutions transforms blind bag into pool member', () => {
  const bag = TALENTS.find((t) => t.id === 't_blind_bag')!;
  const rng = makeSeededRng(7);
  const { effectiveTalents, evolutions } = resolveTalentEvolutions([bag], TALENTS, rng);
  assert.equal(evolutions.length, 1);
  assert.equal(evolutions[0].fromTalentId, 't_blind_bag');
  assert.ok(bag.evolvePool!.includes(effectiveTalents[0].id));
});

test('rock_bottom blocks at most 3 debuffs and lets 4th debuff through; thorns_happy rebounds on 4th', () => {
  const rock = TALENTS.find((t) => t.id === 't_rock_bottom')!;
  const thorns = TALENTS.find((t) => t.id === 't_thorns_happy')!;
  const synergies = detectActiveSynergies([rock, thorns]);
  assert.ok(synergies.some((s) => s.id === 'syn_flat_god'));

  let state = createInitialSimulation([rock, thorns], { CHR: 5, INT: 5, STR: 5, MNY: 5, LCK: 5 });
  assert.equal(state.rockBlocksRemaining, 3);
  const beforeMnd = state.stats.MND;

  for (let i = 0; i < 3; i++) {
    state.pendingChoice = {
      eventId: `test_loss_${i}`,
      age: 20 + i,
      title: '测试减益',
      prompt: '倒霉事件',
      tag: 'cringe',
      options: [
        { id: 'lose', label: '吃大亏', resultText: '扣属性', delta: { STR: -3, MNY: -2 } },
      ],
    };
    state = applyChoiceOption(state, state.pendingChoice.options[0], makeSeededRng(1 + i));
    assert.equal(state.stats.STR, 5);
    assert.equal(state.stats.MNY, 5);
    assert.equal(state.rockBlocksRemaining, 2 - i);
  }
  assert.equal(state.stats.MND, beforeMnd + 3);

  // 第 4 次减益：谷底石已耗尽，必须真实扣减属性且触发反弹甲
  const mndBefore4th = state.stats.MND;
  state.pendingChoice = {
    eventId: 'test_loss_4',
    age: 24,
    title: '护盾破碎',
    prompt: '第4次倒霉',
    tag: 'cringe',
    options: [
      { id: 'lose', label: '挨打', resultText: '真扣了', delta: { STR: -2, MNY: -1 } },
    ],
  };
  state = applyChoiceOption(state, state.pendingChoice.options[0], makeSeededRng(9));
  assert.equal(state.stats.STR, 3);
  assert.equal(state.stats.MNY, 4);
  assert.ok(state.stats.MND > mndBefore4th);
});

test('grandma fall social choice resolves randomOutcomes and stat locks block low CHR marriage', () => {
  const grandma = EVENTS.find((e) => e.id === 'sw_grandma_fall')!;
  const rng = makeSeededRng(9);
  const base = createInitialSimulation([], { CHR: 1, INT: 5, STR: 5, MNY: 5, LCK: 8 });
  const withChoice = {
    ...base,
    pendingChoice: {
      eventId: grandma.id,
      age: 25,
      title: grandma.choiceTitle!,
      prompt: grandma.text,
      tag: grandma.tag,
      options: grandma.options!,
    },
  };
  const after = applyChoiceOption(withChoice, grandma.options![0], rng);
  assert.equal(after.logs.length, 1);
  assert.ok(after.logs[0].subText && after.logs[0].subText.length > 5);

  const marry = EVENTS.find((e) => e.id === 'e_y_choice_marry')!;
  const check = checkOptionRequirement(marry.options![0], base);
  assert.equal(check.unlocked, false);
  assert.ok(check.reason && check.reason.includes('颜值'));
});

test('full run completes with zero duplicate texts and valid ending inside ENDINGS_100', () => {
  const rng = makeSeededRng(2026);
  const drawn = drawTenTalents(TALENTS, null, rng);
  const { effectiveTalents } = resolveTalentEvolutions(drawn.slice(0, 3), TALENTS, rng);
  let state = createInitialSimulation(effectiveTalents, { CHR: 6, INT: 6, STR: 6, MNY: 4, LCK: 3 });

  let steps = 0;
  while (!state.ended && steps < 180) {
    steps++;
    if (state.pendingChoice) {
      const unlocked = state.pendingChoice.options.find((o) => checkOptionRequirement(o, state).unlocked);
      state = applyChoiceOption(state, unlocked ?? state.pendingChoice.options[0], rng);
    } else {
      state = stepOneYear(state, EVENTS, rng);
    }
  }

  assert.equal(state.ended, true);
  assert.ok(state.logs.length >= 10);
  const texts = state.logs.map((l) => `${l.text}|${l.subText ?? ''}`);
  assert.equal(new Set(texts).size, texts.length, '事件文本不应重复');

  const summary = buildLifeSummary(state, []);
  assert.ok(summary.endingIndex >= 1 && summary.endingIndex <= 100);
  assert.ok(ENDINGS_100.some((e) => e.id === summary.endingId));
  assert.ok(summary.roastComment.length > 6);
});

test('time_rewind mechanic revives once with +1 to all stats', () => {
  const rewind = TALENTS.find((t) => t.id === 't_time_rewind')!;
  let state = createInitialSimulation([rewind], { CHR: 5, INT: 5, STR: 0, MNY: 5, LCK: 5 });
  state.age = 7;
  const rng = () => 0.01;
  state = stepOneYear(state, [], rng);
  assert.equal(state.rewindUsed, true);
  assert.equal(state.ended, false);
  assert.ok(state.stats.STR >= 1);
  assert.ok(state.stats.CHR >= 6);
});

test('red-tier talent spawns near 5% across 4000 rolls', () => {
  const rng = makeSeededRng(1337);
  let redDraws = 0;
  const total = 4000;
  for (let i = 0; i < total; i++) {
    const drawn = drawTenTalents(TALENTS, null, rng);
    if (drawn.some((t) => t.rarity === 4)) redDraws++;
  }
  const rate = redDraws / total;
  assert.ok(rate >= 0.035 && rate <= 0.065, `预期红阶爆率约5%，实际 ${(rate * 100).toFixed(2)}%`);
});

test('computeGoodEventRatio favors bad events outside fate_child and reverses with fate_child', () => {
  const normalLow = createInitialSimulation([], { CHR: 5, INT: 5, STR: 5, MNY: 5, LCK: 2 });
  const normalHigh = createInitialSimulation([], { CHR: 5, INT: 5, STR: 5, MNY: 5, LCK: 10 });
  const fateTalent = TALENTS.find((t) => t.mechanicId === 'fate_child')!;
  const fateState = createInitialSimulation([fateTalent], { CHR: 5, INT: 5, STR: 5, MNY: 5, LCK: 5 });

  assert.ok(computeGoodEventRatio(normalLow) < 0.4);
  assert.ok(computeGoodEventRatio(normalHigh) <= 0.52);
  assert.ok(computeGoodEventRatio(fateState) >= 0.66);
});

test('ch_lost_girl chains to ch_girl_reunion strictly on due age', () => {
  const lostGirl = EVENTS.find((e) => e.id === 'ch_lost_girl')!;
  const base = createInitialSimulation([], { CHR: 5, INT: 5, STR: 5, MNY: 5, LCK: 8 });
  base.age = 18;
  base.pendingChoice = {
    eventId: lostGirl.id,
    age: 18,
    title: lostGirl.choiceTitle!,
    prompt: lostGirl.text,
    tag: lostGirl.tag,
    options: lostGirl.options!,
  };

  // rng()=0 selects first weighted random outcome (saved_heiress -> ch_girl_reunion in 4 years)
  const after = applyChoiceOption(base, lostGirl.options![0], () => 0);
  assert.equal(after.chainQueue.length, 1);
  assert.equal(after.chainQueue[0].eventId, 'ch_girl_reunion');
  assert.equal(after.chainQueue[0].dueAge, 22);

  let cur = after;
  for (let age = 19; age <= 21; age++) {
    cur = stepOneYear(cur, [], () => 0.5);
    assert.equal(cur.pendingChoice, null);
  }
  cur = stepOneYear(cur, EVENTS, () => 0.5);
  assert.ok(cur.pendingChoice);
  assert.equal(cur.pendingChoice!.eventId, 'ch_girl_reunion');
  assert.equal(cur.pendingChoice!.isChain, true);
});

test('China Grid shock death triggers hidden ending, dimension_lord negates, immortal_roach revives 3x', () => {
  const lostGirl = EVENTS.find((e) => e.id === 'ch_lost_girl')!;
  const jokeOpt = lostGirl.options![1];

  const normal = createInitialSimulation([], { CHR: 5, INT: 5, STR: 5, MNY: 5, LCK: 5 });
  normal.age = 19;
  normal.pendingChoice = {
    eventId: lostGirl.id,
    age: 19,
    title: lostGirl.choiceTitle!,
    prompt: lostGirl.text,
    tag: lostGirl.tag,
    options: lostGirl.options!,
  };
  const dead = applyChoiceOption(normal, jokeOpt, () => 0);
  assert.equal(dead.ended, true);
  assert.equal(dead.isHiddenEnding, true);
  assert.equal(dead.lastToastTone, 'shock');
  const sum = buildLifeSummary(dead, []);
  assert.equal(sum.endingId, 'end_069');
  assert.equal(sum.endingTitle, '十万伏特普法教育');

  const dimTalent = TALENTS.find((t) => t.mechanicId === 'dimension_lord')!;
  const dimState = createInitialSimulation([dimTalent], { CHR: 5, INT: 5, STR: 5, MNY: 5, LCK: 5 });
  dimState.age = 19;
  dimState.pendingChoice = { ...normal.pendingChoice };
  const survived = applyChoiceOption(dimState, jokeOpt, () => 0);
  assert.equal(survived.ended, false);
  assert.ok(survived.mechanicTriggers >= 1);

  const roachTalent = TALENTS.find((t) => t.mechanicId === 'immortal_roach')!;
  let roach = createInitialSimulation([roachTalent], { CHR: 5, INT: 5, STR: 0, MNY: 5, LCK: 5 });
  for (let i = 0; i < 3; i++) {
    roach.age = 7 + i;
    roach.stats.STR = 0;
    roach.pendingChoice = null;
    roach = stepOneYear(roach, [], () => 0.01);
    assert.equal(roach.ended, false);
    assert.equal(roach.reviveCount, i + 1);
  }
  roach.age = 11;
  roach.stats.STR = 0;
  roach = stepOneYear(roach, [], () => 0.01);
  assert.equal(roach.ended, true);
});

test('formatDelta displays normal 2-character Chinese stat labels', () => {
  const txt = formatDelta({ CHR: 1, INT: -2, STR: 3, MNY: 4, MND: -1, LCK: 2 });
  assert.equal(txt, '颜值+1 智力-2 体质+3 家境+4 快乐-1 运气+2');
});

test('million-dollar offer transitions to elite track, chains business forum, and blocks claw machine', () => {
  const offer = EVENTS.find((e) => e.id === 'node_million_offer')!;
  const claw = EVENTS.find((e) => e.id === 'sw_ev_27')!;
  const landlord = EVENTS.find((e) => e.id === 'bad_ev_01')!;
  assert.ok(offer && claw && landlord);

  let state = createInitialSimulation([], { CHR: 6, INT: 8, STR: 6, MNY: 5, LCK: 5 });
  state.age = 24;
  state.pendingChoice = {
    eventId: offer.id,
    age: 24,
    title: offer.choiceTitle!,
    prompt: offer.text,
    tag: offer.tag,
    options: offer.options!,
  };

  state = applyChoiceOption(state, offer.options![0], () => 0);
  assert.ok(state.flags.has('million_offer'));
  assert.ok(state.chainQueue.some((c) => c.eventId === 'el_business_forum'));
  assert.equal(state.logs[state.logs.length - 1].isNode, true);
  assert.equal(state.logs[state.logs.length - 1].stageLabel, '名流');

  // Once on elite track, claw machine and cheap landlord deposit events must NEVER fire
  for (let i = 0; i < 15; i++) {
    state.age = 25 + i;
    state.pendingChoice = null;
    state = stepOneYear(state, [claw, landlord], () => 0.5);
    const last = state.logs[state.logs.length - 1];
    assert.ok(!last.text.includes('抓娃娃机'), '精英名流线不应刷出抓娃娃机');
    assert.ok(!last.text.includes('房东拿放大镜'), '精英名流线不应刷出出租屋押金');
  }
});

test('mid/late life (age >= 35) maintains frequent interactive choices across long lives', () => {
  let longLivesWithLateChoices = 0;
  for (let seed = 100; seed < 120; seed++) {
    const rng = makeSeededRng(seed);
    const drawn = drawTenTalents(TALENTS, null, rng);
    const { effectiveTalents } = resolveTalentEvolutions(drawn.slice(0, 3), TALENTS, rng);
    let state = createInitialSimulation(effectiveTalents, { CHR: 5, INT: 6, STR: 8, MNY: 3, LCK: 3 });
    let lateChoiceCount = 0;
    let steps = 0;
    while (!state.ended && steps < 180) {
      steps++;
      if (state.pendingChoice) {
        if (state.pendingChoice.age >= 35) lateChoiceCount++;
        const unlocked = state.pendingChoice.options.find((o) => checkOptionRequirement(o, state).unlocked);
        state = applyChoiceOption(state, unlocked ?? state.pendingChoice.options[0], rng);
      } else {
        state = stepOneYear(state, EVENTS, rng);
      }
    }
    if (state.age >= 50 && lateChoiceCount >= 3) longLivesWithLateChoices++;
  }
  assert.ok(longLivesWithLateChoices >= 5, `预期长寿局中晚年至少3次抉择，实际达标局数 ${longLivesWithLateChoices}`);
});

