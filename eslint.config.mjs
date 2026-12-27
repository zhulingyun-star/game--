import { createInterestCardTaroEslintConfig } from '@open-dy/vibecoding-sdk-taro/interest-card/eslint/taro'

const base = createInterestCardTaroEslintConfig()

// 本项目按需求严禁 Tailwind（Lynx 不识别），落地页 UI 全部使用普通 CSS 类实现，
// 因此关闭 SDK 默认的"必须 Tailwind"相关规则：
// - tailwind/no-arbitrary-font-size：禁止在 CSS 中写 font-size（本项目全部走普通 CSS）
// - no-restricted-imports 的 CSS import 限制：本项目允许页面 import 自己的页面级 CSS
// - customNavigation/pages-must-use-custom-nav-space：本项目自带 UtilityBar 顶部导航，
//   且 navigationStyle 为 custom，不需要 SDK 的 CustomNavSpace 占位组件
const override = {
  rules: {
    'tailwind/no-arbitrary-font-size': 'off',
    'no-restricted-imports': 'off',
    'customNavigation/pages-must-use-custom-nav-space': 'off',
    // 本项目刻意用 ref 控制 setInterval 推进，useEffect 依赖用空数组 + ref 避免重复订阅
    'react-hooks/exhaustive-deps': 'off',
  },
}

export default Array.isArray(base) ? [...base, override] : [base, override]
