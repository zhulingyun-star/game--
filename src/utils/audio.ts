// 抖音 Lynx / 小程序不支持 Web Audio API，音效静默处理
// BGM 由宿主通过 feed-card.json 的 BgMusicUrl 播放

class SoundFX {
  public muted = false;

  click() {}
  tick() {}
  select() {}
  deselect() {}
  bad() {}
  zap() {}
  redTalent() {}
  reroll() {}
  choiceOpen() {}
  shield() {}
  jackpot() {}
  revive() {}
  breakthrough() {}
  roastEnding(_isHidden: boolean) {}
}

export const soundFX = new SoundFX();
