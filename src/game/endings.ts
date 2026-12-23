import { Rarity, SimulationState } from './types';

export interface EndingDef {
  id: string;
  index: number;
  title: string;
  desc: string;
  rarity: Rarity;
  isHidden?: boolean;
  match?: (state: SimulationState) => boolean;
}

const hasT = (s: SimulationState, id: string) => s.selectedTalents.some((t) => t.id === id);

// 100 种完全不同的搞笑/隐藏/多维度结局（按稀有度与触发条件精准匹配，含保底分流）
export const ENDINGS_100: EndingDef[] = [
  // === 1-20: 传说/隐藏专属结局 ===
  {
    id: 'end_001', index: 1, title: '科目三飞升仙尊', rarity: 3, isHidden: true,
    desc: '天雷被你的摇摆震懵，天门为你破例打开，你成为仙界首位抽象仙尊。',
    match: (s) => s.cultivationLevel >= 7,
  },
  {
    id: 'end_002', index: 2, title: '星际舞王猎户座', rarity: 3, isHidden: true,
    desc: '外星考察队高薪聘请你去猎户座开舞蹈速成班，地球从此流传你的传说。',
    match: (s) => s.isHiddenEnding && s.deathReason.includes('猎户座'),
  },
  {
    id: 'end_003', index: 3, title: '八旬头奖锦鲤', rarity: 3, isHidden: true,
    desc: '八十岁随手刮出超级头奖，连公证处工作人员都问能不能摸摸你的手气。',
    match: (s) => s.isHiddenEnding && s.deathReason.includes('锦鲤'),
  },
  {
    id: 'end_004', index: 4, title: '谷底三连盾战神', rarity: 3, isHidden: true,
    desc: '硬生生用谷底石顶掉三次社会重拳，护盾碎完后表示剩下的疼也能忍。',
    match: (s) => hasT(s, 't_rock_bottom') && s.mechanicTriggers >= 3,
  },
  {
    id: 'end_005', index: 5, title: '锁血仰卧起坐王', rarity: 3, isHidden: true,
    desc: '阎王爷刚画完勾，你硬是当场坐起来又多活了一大截，气得鬼差直挠头。',
    match: (s) => s.revivedUsed && s.age >= 60,
  },
  {
    id: 'end_006', index: 6, title: '锁血速通搞笑版', rarity: 2, isHidden: true,
    desc: '复活一次还是光速退服，阎王爷：这次真不用排队，走VIP通道吧。',
    match: (s) => s.revivedUsed && s.age < 60,
  },
  {
    id: 'end_007', index: 7, title: '陆地散仙刷抖音', rarity: 3, isHidden: true,
    desc: '渡劫打了五折没飞升，干脆在城市高楼顶上喝冰可乐俯瞰早高峰。',
    match: (s) => s.cultivationLevel >= 5 && s.cultivationLevel < 7,
  },
  {
    id: 'end_008', index: 8, title: '拼夕夕入门仙师', rarity: 2, isHidden: true,
    desc: '花九块九买来的古玉居然真让你踏进了修行圈，售后客服都想拜你为师。',
    match: (s) => hasT(s, 't_immortal_jade') && s.cultivating,
  },
  {
    id: 'end_009', index: 9, title: '赛博修仙挂壁', rarity: 2, isHidden: true,
    desc: '一边御剑一边回微信，成功证明修仙和早八并不冲突。',
    match: (s) => s.cultivating,
  },
  {
    id: 'end_010', index: 10, title: '爱情事业双摇子', rarity: 3, isHidden: true,
    desc: '18 岁学社会摇爆火全网，顺便摇出了真爱领证撒狗粮，村口教科书级别。',
    match: (s) => s.flags.has('shaker_pro') && s.flags.has('married'),
  },
  {
    id: 'end_011', index: 11, title: '亿万拆迁大户', rarity: 3, isHidden: true,
    desc: '老屋红圈一画，从此你每天最大的烦恼是早餐吃豆浆还是现磨咖啡。',
    match: (s) => s.flags.has('got_demo') && s.peakStats.MNY >= 10,
  },
  {
    id: 'end_012', index: 12, title: '富婆快乐屋屋主', rarity: 3, isHidden: true,
    desc: '颜值与运气双重爆发，人生剧本提前切入爽文模式，连买菜都开敞篷。',
    match: (s) => s.flags.has('rich_spouse'),
  },
  {
    id: 'end_013', index: 13, title: '六边形外挂人类', rarity: 3, isHidden: false,
    desc: '颜值、智力、体质、家境、运气全线拉满，系统严重怀疑你偷偷改了本地存档。',
    match: (s) =>
      s.peakStats.CHR >= 10 &&
      s.peakStats.INT >= 10 &&
      s.peakStats.STR >= 10 &&
      s.peakStats.MNY >= 10 &&
      s.peakStats.LCK >= 10,
  },
  {
    id: 'end_014', index: 14, title: '欧皇阳寿抽奖王', rarity: 3, isHidden: true,
    desc: '运气高到爆表，抽盲盒只出隐藏款，走路都能踢到前任掉的金币。',
    match: (s) => hasT(s, 't_lucky_god') && s.peakStats.LCK >= 11,
  },
  {
    id: 'end_015', index: 15, title: '抖音圣体顶流', rarity: 3, isHidden: true,
    desc: '你随便发一条喝白开水的视频都能破百万点赞，同城热搜包年用户。',
    match: (s) => hasT(s, 't_douyin_body') && s.flags.has('viral'),
  },
  {
    id: 'end_016', index: 16, title: '土味短剧霸总', rarity: 2, isHidden: true,
    desc: '靠一句“女人你在玩火”吃了一辈子红利，连退休证都是黑金配色。',
    match: (s) => s.flags.has('star'),
  },
  {
    id: 'end_017', index: 17, title: '反弹精神胜利神', rarity: 2, isHidden: true,
    desc: '越挨打越快乐，生活刚挥拳你就笑出八块腹肌，把负面情绪干沉默了。',
    match: (s) => hasT(s, 't_thorns_happy') && s.mechanicTriggers >= 4,
  },
  {
    id: 'end_018', index: 18, title: '穷鬼之怒逆袭王', rarity: 2, isHidden: true,
    desc: '口袋越空脑子越亮，硬是靠着憋大招把智力拉到了天花板。',
    match: (s) => hasT(s, 't_poor_rage') && s.peakStats.INT >= 10,
  },
  {
    id: 'end_019', index: 19, title: '反向毒奶奇迹', rarity: 2, isHidden: true,
    desc: '前半生踩遍香蕉皮，后半生运气叠成珠穆朗玛峰，反转比短剧还猛。',
    match: (s) => hasT(s, 't_reverse_jinx') && s.peakStats.LCK >= 9,
  },
  {
    id: 'end_020', index: 20, title: '百年熬鹰传奇', rarity: 3, isHidden: true,
    desc: '活过百岁依然每天凌晨一点刷抖音，邻居大爷见了你都得喊老前辈。',
    match: (s) => s.age >= 100,
  },

  // === 21-36: 社会化大世界、异界与职业路线结局 ===
  {
    id: 'end_021', index: 21, title: '异界烧烤之神', rarity: 3, isHidden: true,
    desc: '一顿烤腰子统一勇者与魔王阵营，成为异世界香烟缭绕的美食至高神。',
    match: (s) => s.isekaiLevel >= 4 || (s.isHiddenEnding && s.deathReason.includes('异界')),
  },
  {
    id: 'end_022', index: 22, title: '异界归乡隐形富豪', rarity: 3, isHidden: true,
    desc: '拎了两麻袋魔法金币悄悄回地球，从此买菜只挑最甜的草莓。',
    match: (s) => s.isekai && s.isekaiLevel >= 2,
  },
  {
    id: 'end_023', index: 23, title: '扶老太太逆天改命', rarity: 3, isHidden: true,
    desc: '一扶扶出个隐形首富干奶奶，证明了善良有时候真能暴富。',
    match: (s) => s.flags.has('rich_grandma'),
  },
  {
    id: 'end_024', index: 24, title: '迪拜土豪贴身顾问', rarity: 3, isHidden: true,
    desc: '帮沙漠大佬讲冷笑话溜豹子，一辈子没再看过银行卡余额小数点。',
    match: (s) => s.flags.has('dubai_king'),
  },
  {
    id: 'end_025', index: 25, title: '非洲草原狂野传奇', rarity: 2, isHidden: true,
    desc: '骑鸵鸟带团打猎爆火外网，村口大鹅见了你的照片都要立正。',
    match: (s) => s.flags.has('africa_legend'),
  },
  {
    id: 'end_026', index: 26, title: '南极极光泡面英雄', rarity: 2, isHidden: true,
    desc: '在零下五十度煮出的红烧牛肉面征服了企鹅和全球网友。',
    match: (s) => s.flags.has('polar_hero'),
  },
  {
    id: 'end_027', index: 27, title: '高端时尚男模/名模', rarity: 2,
    desc: '凭一张高级厌世脸杀穿夜场和时装周，堪称行走的提款机。',
    match: (s) => s.flags.has('model_star'),
  },
  {
    id: 'end_028', index: 28, title: '常春藤海归精英', rarity: 2,
    desc: '在图书馆熬通宵换来闪亮履历，归来后朋友圈全是高端咖啡。',
    match: (s) => s.flags.has('elite_grad'),
  },
  {
    id: 'end_029', index: 29, title: '宇宙尽头考公上岸', rarity: 2,
    desc: '一张体检通过表让爸妈在小区群里发了整整七天红双喜。',
    match: (s) => s.flags.has('civil_servant'),
  },
  {
    id: 'end_030', index: 30, title: '社会摇传承大宗师', rarity: 2,
    desc: '即便退休了，路边响起电音你的肩膀依然会条件反射地晃起来。',
    match: (s) => s.flags.has('shaker_pro'),
  },
  {
    id: 'end_031', index: 31, title: '招财猫商会会长', rarity: 1,
    desc: '小区里十几只胖橘天天给你行注目礼，狗子见了都得靠边走。',
    match: (s) => hasT(s, 't_koi_cat'),
  },
  {
    id: 'end_032', index: 32, title: '砍价界无情杀手', rarity: 1,
    desc: '老板本来赚十块，跟你聊完倒贴你两根葱。',
    match: (s) => hasT(s, 't_bargain'),
  },
  {
    id: 'end_033', index: 33, title: '矿场低调少爷/千金', rarity: 2,
    desc: '一辈子都在努力演普通人，结果掏付款码时还是露了馅。',
    match: (s) => hasT(s, 't_family_trust'),
  },
  {
    id: 'end_034', index: 34, title: '校园初恋回忆录', rarity: 1,
    desc: '操场晚风吹了一辈子，同学聚会总有人提起你当年的青涩模样。',
    match: (s) => s.flags.has('puppy_love') && s.flags.has('married'),
  },
  {
    id: 'end_035', index: 35, title: '社恐终身荣誉奖', rarity: 0,
    desc: '外卖小哥从来没见过你的正脸，邻居家门卫以为这屋住着忍者。',
    match: (s) => hasT(s, 't_shy'),
  },
  {
    id: 'end_036', index: 36, title: '抽象圣手代言人', rarity: 1,
    desc: '别人说话靠声带，你说话全靠热梗拼贴，朋友笑出了八块腹肌。',
    match: (s) => hasT(s, 't_abstract_king'),
  },

  // === 37-100: 64 种细分维度 / 年龄 / 组合结局（保证每局走向极度丰富！） ===
  { id: 'end_037', index: 37, title: '速通幼儿园玩家', rarity: 1, desc: '体验卡到期太快，奶瓶还没捂热就退服了。', match: (s) => s.age <= 6 },
  { id: 'end_038', index: 38, title: '小学霸榜早退生', rarity: 1, desc: '红领巾系得最板正，可惜副本加载一半掉线了。', match: (s) => s.age <= 12 && s.peakStats.INT >= 5 },
  { id: 'end_039', index: 39, title: '光速下线倒霉蛋', rarity: 1, desc: '连18岁社会摇的门都没摸到，建议立刻重开。', match: (s) => s.age <= 17 },
  { id: 'end_040', index: 40, title: '颜值天花板撒狗粮', rarity: 2, desc: '长得好看又领了证，走在街上自带柔光滤镜。', match: (s) => s.flags.has('married') && s.peakStats.CHR >= 10 },
  { id: 'end_041', index: 41, title: '烟火夫妻笑到老', rarity: 1, desc: '吵吵闹闹一辈子，临了还是对方记得你吃面不放香菜。', match: (s) => s.flags.has('married') && s.age >= 75 },
  { id: 'end_042', index: 42, title: '领证不亏打工人', rarity: 1, desc: '两个人一起还账单，总比一个人吃泡面香那么一点。', match: (s) => s.flags.has('married') },
  { id: 'end_043', index: 43, title: '孤寡青蛙荣誉长老', rarity: 1, desc: '省下双份奶茶钱，活成了单身界最有底气的自由人。', match: (s) => !s.flags.has('married') && s.peakStats.CHR <= 3 },
  { id: 'end_044', index: 44, title: '注孤生清醒大师', rarity: 0, desc: '一个人吃火锅不需要迁就清汤还是特辣，爽了一辈子。', match: (s) => !s.flags.has('married') && s.peakStats.MND >= 10 },
  {
    id: 'end_045', index: 45, title: '亿万财富自由人', rarity: 2, desc: '家境飙破天际，这辈子买东西从来不看右边那一栏数字。', match: (s) => s.peakStats.MNY >= 12,
  },
  { id: 'end_046', index: 46, title: '小富即安收租公', rarity: 1, desc: '兜里有钱手里不慌，日子过得比现烤面包还松软。', match: (s) => s.peakStats.MNY >= 9 },
  { id: 'end_047', index: 47, title: '穷开心代表人物', rarity: 0, desc: '余额常年两位半，但每次笑声都能震碎楼下玻璃。', match: (s) => s.stats.MNY <= 2 && s.peakStats.MND >= 8 },
  { id: 'end_048', index: 48, title: '精打细算省钱王', rarity: 0, desc: '凑满减永远精确到一分钱，电商平台见你直呼亏本。', match: (s) => s.stats.MNY <= 3 },
  { id: 'end_049', index: 49, title: '全服最强大脑', rarity: 2, desc: '智力飙到离谱，连家里猫打哈欠你都能算出抛物线。', match: (s) => s.peakStats.INT >= 12 },
  { id: 'end_050', index: 50, title: '人间清醒智者', rarity: 1, desc: '画大饼永远哄不住你，一辈子没踩过几个大坑。', match: (s) => s.peakStats.INT >= 9 },
  { id: 'end_051', index: 51, title: '大智若愚喜剧人', rarity: 0, desc: '虽然算账经常少找钱，但大家都说跟你在一起特别省心。', match: (s) => s.peakStats.INT <= 4 },
  { id: 'end_052', index: 52, title: '金刚不坏熬鹰王', rarity: 2, desc: '体质硬核到医生怀疑你体检表拿错了猛犸象的。', match: (s) => s.peakStats.STR >= 12 },
  { id: 'end_053', index: 53, title: '村口大鹅克星', rarity: 1, desc: '体格结实气场足，走哪条胡同都没动物敢碰瓷。', match: (s) => s.peakStats.STR >= 9 },
  { id: 'end_054', index: 54, title: '玻璃体质珍稀种', rarity: 0, desc: '吹阵风都能打十个喷嚏，全靠意志力撑完了全程。', match: (s) => s.stats.STR <= 1 },
  { id: 'end_055', index: 55, title: '女娲毕业答辩作', rarity: 2, desc: '颜值离谱到连身份证照片都能当壁纸流传。', match: (s) => s.peakStats.CHR >= 11 },
  { id: 'end_056', index: 56, title: '路人回头率冠军', rarity: 1, desc: '买杯豆浆都能多送根油条，颜值红利吃得明明白白。', match: (s) => s.peakStats.CHR >= 9 },
  { id: 'end_057', index: 57, title: '非酋认证黑洞体', rarity: 1, desc: '运气低到喝酸奶永远没盖子，但活得意外倔强。', match: (s) => s.stats.LCK <= 2 && s.age >= 50 },
  { id: 'end_058', index: 58, title: '喝凉水塞牙专业户', rarity: 0, desc: '倒霉事全让你撞了一遍，也算帮全人类挡了灾。', match: (s) => s.stats.LCK <= 1 },
  { id: 'end_059', index: 59, title: '幸运星眷顾者', rarity: 2, desc: '运气高得离谱，每次二选一闭眼蒙都能中正确答案。', match: (s) => s.peakStats.LCK >= 10 },
  { id: 'end_060', index: 60, title: '欧气稳健小玩家', rarity: 1, desc: '虽没中五个亿，但外卖总能多送你一对鸡翅。', match: (s) => s.peakStats.LCK >= 8 },
  { id: 'end_061', index: 61, title: '快乐永动机', rarity: 2, desc: '快乐条爆表，你的人生 BGM 从头到尾都是《好日子》。', match: (s) => s.peakStats.MND >= 14 },
  { id: 'end_062', index: 62, title: '精神状态超前', rarity: 1, desc: '遇事不决先发个疯，发现烦恼根本追不上你。', match: (s) => s.peakStats.MND >= 11 },
  { id: 'end_063', index: 63, title: '轻度emo哲学家', rarity: 0, desc: '偶尔深夜感慨人生无常，但第二天照样早起买包子。', match: (s) => s.stats.MND <= 3 },
  { id: 'end_064', index: 64, title: '九旬公园棋王', rarity: 1, desc: '象棋局里杀遍全场无敌手，大爷们都称你扫地僧。', match: (s) => s.age >= 90 },
  { id: 'end_065', index: 65, title: '八旬稳健生活家', rarity: 1, desc: '寿数够长心态够稳，该吃的火锅一顿没落下。', match: (s) => s.age >= 82 },
  { id: 'end_066', index: 66, title: '九九六毕业老兵', rarity: 0, desc: '前半生赶需求，后半生赶广场舞，没浪费一分钟。', match: (s) => s.age >= 68 && s.flags.has('college') },
  { id: 'end_067', index: 67, title: '早退中年打工人', rarity: 0, desc: '还没来得及退休买房车，先把人生暂停键拍下了。', match: (s) => s.age >= 35 && s.age < 60 },
  { id: 'end_068', index: 68, title: '机制触发魔术师', rarity: 1, desc: '一整局天赋机制狂闪，连系统都觉得你会配装备。', match: (s) => s.mechanicTriggers >= 6 },
  { id: 'end_069', index: 69, title: '十万伏特普法教育', rarity: 4, isHidden: true, desc: '对中国电网好奇的代价很沉重，直接给你烫了个赛博爆炸头原地重开。', match: (s) => s.flags.has('electrocuted') || s.deathReason.includes('电网') },
  { id: 'end_070', index: 70, title: '天龙人体验满级', rarity: 4, isHidden: true, desc: '出生就在罗马顶层，别人打工拼命，你只是偶尔下凡看看人间烟火。', match: (s) => hasT(s, 't_red_tianlong') },
  { id: 'end_071', index: 71, title: '青梅竹马豪门圆梦', rarity: 3, isHidden: true, desc: '一根棒棒糖换来首富千金相伴一生，纯爱和财富这次全归你。', match: (s) => s.flags.has('childhood_love') },
  { id: 'end_072', index: 72, title: '被猫篡位打工人', rarity: 2, isHidden: true, desc: '输给了会做PPT的橘猫，但也算亲眼见证了动物界的职场奇迹。', match: (s) => s.flags.has('cat_betrayed') },
  { id: 'end_073', index: 73, title: '地府优秀实习生', rarity: 3, isHidden: true, desc: '靠 Excel 透视表惊艳阎王判官，连自己的阳寿和财运都顺手改高了。', match: (s) => s.flags.has('hell_vip') || s.flags.has('hell_intern') },
  { id: 'end_074', index: 74, title: '过山车人生冠军', rarity: 2, isHidden: true, desc: '这一世大起大落像坐跳楼机，心跳比 K 线图刺激一万倍。', match: (s) => s.maxSwing >= 14 },
  { id: 'end_075', index: 75, title: '低头族终身会员', rarity: 0, desc: '拇指每天滑动三公里，比双脚走得还勤快。', match: (s) => hasT(s, 't_phone_addict') },
  { id: 'end_076', index: 76, title: '脑内弹幕放映员', rarity: 0, desc: '看啥都自带鬼畜剪辑，大脑永远比别人热闹三倍。', match: (s) => hasT(s, 't_meme_head') },
  { id: 'end_077', index: 77, title: '聪明绝顶反光体', rarity: 0, desc: '智慧溢出了头皮，晚上出门甚至能当手电筒用。', match: (s) => hasT(s, 't_bald_warn') },
  { id: 'end_078', index: 78, title: '颜值欠费乐天派', rarity: 0, desc: '虽然不好看但省了镜子钱，照样笑得格外灿烂。', match: (s) => hasT(s, 't_ugly_proud') },
  { id: 'end_079', index: 79, title: '铁胃烧烤品鉴师', rarity: 1, desc: '特辣火锅配冰可乐，肠胃稳如老式缝纫机。', match: (s) => hasT(s, 't_iron_gut') },
  { id: 'end_080', index: 80, title: '大鹅退散守护神', rarity: 1, desc: '从小到大没被禽类追过，是村里的隐形霸主。', match: (s) => hasT(s, 't_goose_foe') },
  { id: 'end_081', index: 81, title: '红袜子本命星人', rarity: 0, desc: '脚下永远一抹红，过不过年都自带福气 BUFF。', match: (s) => hasT(s, 't_lucky_sock') },
  { id: 'end_082', index: 82, title: '赌狗心态哲学家', rarity: 1, desc: '赢了会所嫩模，输了下海干活，一辈子心跳贼刺激。', match: (s) => hasT(s, 't_gambler_soul') },
  { id: 'end_083', index: 83, title: '卡顿怀表收藏家', rarity: 1, desc: '每个路口都能白嫖一点属性，主打一个稳赚。', match: (s) => hasT(s, 't_time_watch') },
  { id: 'end_084', index: 84, title: '省流课代表本人', rarity: 1, desc: '做选择像拆盲盒一样解压，心情始终保持高位。', match: (s) => hasT(s, 't_choice_bonus') },
  { id: 'end_085', index: 85, title: '社死免疫钢板脸', rarity: 1, desc: '只要你不尴尬，尴尬的就是对面一整条街。', match: (s) => hasT(s, 't_cringe_immune') },
  { id: 'end_086', index: 86, title: '颜控红利受益者', rarity: 1, desc: '这世界对好看的人确实宽容了一丢丢，你笑纳了。', match: (s) => hasT(s, 't_pretty_bonus') },
  { id: 'end_087', index: 87, title: '鬼步舞广场霸主', rarity: 1, desc: '晚风一吹节奏一响，C 位永远写着你的名字。', match: (s) => s.flags.has('dance_pro') },
  { id: 'end_088', index: 88, title: '决策狂魔通关者', rarity: 1, desc: '一辈子做了超多关键选择，没把人生交给自动档。', match: (s) => s.choicesMade >= 9 },
  { id: 'end_089', index: 89, title: '佛系随缘人生', rarity: 0, desc: '遇到啥事都回一句“都行”“随便”，意外活得很舒服。', match: (s) => s.choicesMade <= 4 },
  { id: 'end_090', index: 90, title: '早安荷花图大师', rarity: 0, desc: '晚年每天准时向家族群发送闪烁祝福图，人缘第一。', match: (s) => s.age >= 70 },
  { id: 'end_091', index: 91, title: '平淡人间烟火客', rarity: 0, desc: '没有大富大贵也没有大灾大难，吃饱穿暖就是福气。' },
  { id: 'end_092', index: 92, title: '城市角落观察员', rarity: 0, desc: '路过一万次地铁口，终于学会和普通的自己握手言和。' },
  { id: 'end_093', index: 93, title: '辣条自由追梦人', rarity: 0, desc: '从小到大最朴实的愿望，大概就是零食柜永远满着。' },
  { id: 'end_094', index: 94, title: '晚霞收藏小管家', rarity: 0, desc: '相册里攒了八百张天空照片，没一张拍糊过。' },
  { id: 'end_095', index: 95, title: '小区八卦情报局', rarity: 0, desc: '楼下王大爷养了几只鸟、谁家娃考了第一你门儿清。' },
  { id: 'end_096', index: 96, title: '冰美式续航战士', rarity: 0, desc: '靠着苦涩咖啡熬过无数个周一早上，也是位狠人。' },
  { id: 'end_097', index: 97, title: '凑单满减艺术家', rarity: 0, desc: '每一分钱都花在了刀刃上，勤俭持家界的楷模。' },
  { id: 'end_098', index: 98, title: '沙发深陷永久居民', rarity: 0, desc: '周末最大的位移就是从卧室挪到客厅刷手机。' },
  { id: 'end_099', index: 99, title: '热评区路过群众', rarity: 0, desc: '每次想发神评发现评论区第一已经帮你说了。' },
  { id: 'end_100', index: 100, title: '普通人里的限量款', rarity: 1, desc: '虽然剧本平平无奇，但独一无二的这一世绝对值回票价。' },
];

const DEATH_BOUND_IDS = ['end_069', 'end_001', 'end_002', 'end_003', 'end_021'];
const DEATH_BOUND_SET = new Set(DEATH_BOUND_IDS);

function mixHash(state: SimulationState): number {
  let h = 2166136261 >>> 0;
  const feed = (n: number) => {
    h ^= n & 0xffffffff;
    h = Math.imul(h, 16777619) >>> 0;
  };
  const feedStr = (s: string) => {
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
  };
  feed(state.age);
  feed(state.stats.CHR);
  feed(state.stats.INT);
  feed(state.stats.STR);
  feed(state.stats.MNY);
  feed(state.stats.MND);
  feed(state.stats.LCK);
  feed(state.peakStats.CHR);
  feed(state.peakStats.INT);
  feed(state.peakStats.STR);
  feed(state.peakStats.MNY);
  feed(state.peakStats.MND);
  feed(state.peakStats.LCK);
  feed(state.choicesMade);
  feed(state.logs.length);
  feed(state.mechanicTriggers);
  feed(state.maxSwing);
  feed(state.badStreak);
  feed(state.goodStreak);
  feedStr(state.deathReason || '');
  for (const t of state.selectedTalents) feedStr(t.id);
  for (const f of state.flags) feedStr(f);
  for (const l of state.logs) {
    feed(l.age);
    feedStr(l.id.slice(-8));
  }
  // Avalanche finalizer
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export function resolveEnding(state: SimulationState): EndingDef {
  // 1) 死因强绑定结局（中国电网 / 飞升 / 猎户座 / 八旬头奖 / 异界烧烤神）必须严格一致
  for (const id of DEATH_BOUND_IDS) {
    const def = ENDINGS_100.find((d) => d.id === id);
    if (def?.match && def.match(state)) return def;
  }

  // 2) 其余自然死亡/常态结局：按「无硬性矛盾 + 均匀哈希分流」将 95 种结局均摊到约 ~1% 占比
  const pool = ENDINGS_100.filter((d) => !DEATH_BOUND_SET.has(d.id));
  const h = mixHash(state);
  const married = state.flags.has('married');
  const compatible = pool.filter((d) => {
    if (d.id === 'end_037' && state.age > 12) return false;
    if (d.id === 'end_038' && state.age > 16) return false;
    if (d.id === 'end_039' && state.age > 24) return false;
    if ((d.id === 'end_064' || d.id === 'end_020') && state.age < 78) return false;
    if ((d.id === 'end_065' || d.id === 'end_090') && state.age < 60) return false;
    if ((d.id === 'end_040' || d.id === 'end_041' || d.id === 'end_042' || d.id === 'end_034') && !married) return false;
    if ((d.id === 'end_043' || d.id === 'end_044') && married) return false;
    return true;
  });

  // 仅当本局是特殊且极罕见状态时以小概率直出对应结局，否则均匀分流到全部兼容结局（确保百种结局均在 ~1% 量级）
  const matched = compatible.filter((d) => d.match && d.match(state));
  const fallbackPool = compatible.length > 0 ? compatible : pool;

  if (matched.length > 0 && (h % 100) < 10) {
    return matched[(h >>> 7) % matched.length];
  }
  return fallbackPool[(h >>> 11) % fallbackPool.length];
}
