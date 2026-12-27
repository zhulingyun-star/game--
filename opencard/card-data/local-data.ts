import type { CardData } from './types'

export const localCardData: CardData = {
  contractVersion: '1.0.0',
  displayMode: 'card',
  views: {
    initial: {
      title: '再来一局人生',
      subtitle: '十连抽天赋 · 自由分配属性 · 触发隐藏彩蛋',
      highlight: '点击开启新人生',
    },
    expanded: {
      title: '再来一局人生',
      body: '57个天赋、100种结局、232个事件、7条人生轨道，每一次重开都是全新体验',
      tags: ['人生模拟', '文字冒险', 'Roguelike', '黑色幽默'],
    },
  },
  meta: {
    source: 'local',
  },
}
