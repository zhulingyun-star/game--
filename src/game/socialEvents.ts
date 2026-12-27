import { LifeEvent } from './types';

// 高度社会化、世界观庞大且无厘头的随机事件与多分支抉择池
// 文案原则：毒舌拉满、2026抖音新梗、抽象文学、黑色幽默
// 梗来源（2026）：
//   奶蛙=AI渲染畸变的变异奶龙二创
//   来杯好茶摇一摇=崩铁×茶百道《将军的茶》
//   中国人能飞=揽佬说唱副歌
//   我是爷们=《我是特种兵》何晨光互殴嘶吼
//   我的刀盾=What the dog doing 空耳
//   大狗叫=海南口音"戴口罩"空耳
//   老吴=猫叫"嗷呜"空耳
//   白菜对我笑=葡萄牙语歌《MALVADO DE VAPO》空耳
//   康神开播了=无畏契约EDG郑永康(ZmjjKK) kskbl
//   忘情牛肉面=马健涛2019伤感歌被对口型翻红
//   正太扭腰=TF四代张奕然跳Whiplash
//   冰冰冰=橘右京秒杀BGM空耳
//   闪身步=安徽花鼓灯非遗舞步，引申为快速撤离
//   野生狗奶=粤西特供恶搞包装，保质期永久
//   牛来=大连母子五年做的低成本动画电影
//   灭霸=AI二创"灭建国"校园整活
//   你的胆子真是肥嘟嘟的=外卖骑手怼商家抢单
//   复仇者联盟=复联5官宣体造句接龙

export const SOCIAL_WORLD_EVENTS: LifeEvent[] = [
  { id: 'sw_ev_01', text: '你出生时嚎的那一嗓子，被全产房评为年度最佳干饭人式啼哭，护士当场想给你点个关注。', tag: 'normal', ageRange: [0, 0], delta: { MND: 1 } },
  { id: 'sw_ev_02', text: '抓周你一把抓住计算器，全家沉默三秒后连夜给你报了奥数班，你的童年还没开始就结束了。', tag: 'normal', ageRange: [1, 1], delta: { INT: 2, MND: -1 } },
  { id: 'sw_ev_03', text: '幼儿园文艺汇演你演一棵树，全程站着不动，老师夸你演技松弛感拉满，其实你是睡着了。', tag: 'cringe', ageRange: [4, 6], delta: { MND: 2 } },
  { id: 'sw_ev_04', text: '你把同桌的辣条骗过来说帮你尝尝咸淡，一口气炫完，从此荣获"辣条品鉴带师"称号并被全班拉黑。', tag: 'cringe', ageRange: [7, 12], delta: { MND: 2, CHR: -1 } },
  { id: 'sw_ev_05', text: '你在作业本上画满了抽象小人，老师叫你家长，你妈看了说"这孩子有点东西"，反手给你报了美术班。', tag: 'luck', ageRange: [7, 12], delta: { INT: 1, MND: 2 } },
  { id: 'sw_ev_06', text: '体育课跑八百米，你跑到一半开始思考人生意义，最后被体育老师拎小鸡一样拎过终点。', tag: 'cringe', ageRange: [10, 16], delta: { STR: -1, MND: 1 } },
  { id: 'sw_ev_07', text: '你给暗恋对象写了三页情书，结果塞错了书包，塞进了班主任的教案里。', tag: 'cringe', ageRange: [13, 18], delta: { MND: -3, CHR: -1 } },
  { id: 'sw_ev_08', text: '你在教室后排偷吃自热火锅，烟雾报警器响了，你一战成名，人送外号"火锅侠"。', tag: 'cringe', ageRange: [13, 18], delta: { MND: 2, INT: -1 } },
  { id: 'sw_ev_09', text: '高考前夜你刷短视频刷到凌晨四点，第二天考场上下笔如有神——写的是弹幕。', tag: 'meme', ageRange: [18, 18], delta: { INT: -2, MND: 2 } },
  { id: 'sw_ev_10', text: '大学宿舍你靠代取快递、代占座、代喊到，攒下人生第一桶金，堪称"宿舍窝囊废赛道"头号玩家。', tag: 'luck', ageRange: [18, 22], delta: { MNY: 2, MND: 1 } },
  { id: 'sw_ev_11', text: '你参加社团招新，一顿 social 猛如虎，结果加错了三个老乡群，群里天天有人发砍一刀。', tag: 'social', ageRange: [18, 22], delta: { MND: -1, INT: 1 } },
  { id: 'sw_ev_12', text: '期末周你左手咖啡右手枸杞，硬生生把图书馆坐穿，最后考的还没蒙的多，主打一个感动自己。', tag: 'meme', ageRange: [18, 25], delta: { INT: 1, MND: -2 } },
  { id: 'sw_ev_13', text: '你简历上写"精通各类办公软件"，入职第一天被问会不会修打印机，你说会，然后把打印机拆了。', tag: 'cringe', ageRange: [22, 28], delta: { MNY: -1, MND: 2 } },
  { id: 'sw_ev_14', text: '你在公司年会上抽中特等奖——和老板共进午餐，你含泪吃完，感觉像上了一天班。', tag: 'cringe', ageRange: [22, 35], delta: { MND: -2, MNY: 1 } },
  { id: 'sw_ev_15', text: '你跟风搞副业摆摊卖烤肠，三天亏了五百，但你拍的摆摊 vlog 火了，靠流量把本钱赚回来了。', tag: 'luck', ageRange: [22, 35], delta: { MNY: 2, MND: 2 } },
  { id: 'sw_ev_16', text: '你研究"搞钱"三年，加入 47 个搞钱群，最后发现群里除了你全是卖课的。', tag: 'meme', ageRange: [25, 40], delta: { INT: 1, MNY: -2 } },
  { id: 'sw_ev_17', text: '你在相亲角被大爷大妈围观，你的资料被当场评级为"还行，就是有点抽象"，你骄傲了一整天。', tag: 'social', ageRange: [26, 40], delta: { CHR: 1, MND: 1 } },
  { id: 'sw_ev_18', text: '你狠心办了健身卡，一年去了两次：一次办卡，一次退卡，教练都记住你了。', tag: 'cringe', ageRange: [22, 45], delta: { STR: -1, MNY: -1 } },
  { id: 'sw_ev_19', text: '你深夜 emo 发了条朋友圈又秒删，结果被手快的同事截图发到公司群，你喜提"emo 哥"称号。', tag: 'cringe', ageRange: [22, 40], delta: { MND: -2 } },
  { id: 'sw_ev_20', text: '你把"躺平"挂在嘴边，实际每天偷偷卷到凌晨，同事都以为你是天赋型选手，你笑而不语。', tag: 'meme', ageRange: [25, 45], delta: { INT: 2, MND: -1 } },
  { id: 'sw_ev_21', text: '你家楼下新开了家螺蛳粉店，你连吃一个月，邻居以为你在家养了只很臭的电子宠物。', tag: 'meme', ageRange: [20, 60], delta: { MND: 2, CHR: -1 } },
  { id: 'sw_ev_22', text: '你跟风买了"多巴胺穿搭"，穿出门被小区保安问是不是婚庆公司的，你说是，一天接了三单。', tag: 'luck', ageRange: [20, 40], delta: { MNY: 2, CHR: 1 } },
  { id: 'sw_ev_23', text: '你教爸妈用智能手机，教到第七天他们学会的第一件事是给你发"相亲相爱一家人"表情包。', tag: 'normal', ageRange: [25, 50], delta: { MND: 2 } },
  { id: 'sw_ev_24', text: '你陪领导钓鱼，坐了一天一条没钓到，领导说"你这人挺稳"，年底你莫名其妙升了职。', tag: 'luck', ageRange: [28, 50], delta: { MNY: 2, MND: -1 } },
  { id: 'sw_ev_25', text: '你在家长群里回了个"收到"，结果手滑发成"收到个锤子"，你连夜退群转学。', tag: 'cringe', ageRange: [30, 50], delta: { MND: -3 } },
  { id: 'sw_ev_26', text: '你中年血脉觉醒，开始研究钓鱼盘串喝茶，朋友圈从深夜 emo 变成清晨鸡汤，老伙计都说你悟了。', tag: 'normal', ageRange: [40, 60], delta: { MND: 2, INT: 1 } },
  { id: 'sw_ev_27', text: '你跳广场舞 C 位出道，一段"正太扭腰"震惊全场，隔壁小区大爷专程来拜师。', tag: 'luck', ageRange: [50, 75], delta: { MND: 3, STR: 1 } },
  { id: 'sw_ev_28', text: '你在老年大学报了智能手机剪辑课，作业被老师当范本展示，你成了全班最靓的"银发博主"。', tag: 'luck', ageRange: [55, 80], delta: { MND: 2, INT: 1 } },
  { id: 'sw_ev_29', text: '你的旧手机号尾号是顺子，被号贩子开价五千收走，你感慨自己这辈子最值钱的居然是个号码。', tag: 'luck', ageRange: [20, 65], condition: { excludeTracks: ['elite', 'cultivation', 'isekai'] }, delta: { MNY: 2, LCK: 2 } },
  { id: 'sw_ev_30', text: '你在理发店说了句"随便修修"，剪完照镜子那一刻，你深刻理解了什么叫"重头再来"。', tag: 'cringe', ageRange: [14, 65], condition: { excludeTracks: ['cultivation', 'isekai'] }, delta: { CHR: -2, MND: -1 } },

  // ============ 2026 抖音新梗 · 毒舌浓度拉满 ============
  { id: 'sw_dyy_001', text: '你随手把自家猫 P 成了奶蛙，发到网上一夜爆火，评论区全在喊"这蛙有点东西"，你却只担心它告你侵权。', tag: 'luck', ageRange: [16, 45], delta: { MND: 3, MNY: 2, LCK: 2 } },
  { id: 'sw_dyy_002', text: '你在奶茶店门口大喊"来杯好茶摇一摇"，店员面无表情地递给你一杯，说"先生，我们这是咖啡店"。', tag: 'cringe', ageRange: [16, 40], delta: { MND: 2, MNY: -1 } },
  { id: 'sw_dyy_003', text: '你试图翻个后空翻证明"中国人能飞"，结果把自己摔进了花坛，被路人拍下来配文"这就是中国人能飞"。', tag: 'cringe', ageRange: [14, 40], delta: { STR: -2, MND: 2, CHR: -1 } },
  { id: 'sw_dyy_004', text: '你在 KTV 嘶吼"我是爷们"，隔壁包厢的大哥推门进来跟你合唱，你们当场结拜，他成了你异父异母的亲兄弟。', tag: 'luck', ageRange: [18, 50], delta: { MND: 3, CHR: 2, STR: 1 } },
  { id: 'sw_dyy_005', text: '你看到一只狗在沙发上疯狂打滚，脱口而出"我的刀盾"，你妈问你刀在哪盾在哪，你解释不清。', tag: 'meme', ageRange: [10, 60], delta: { MND: 2, INT: -1 } },
  { id: 'sw_dyy_006', text: '你在电梯里打了个喷嚏，旁边小孩大喊"大狗叫"，全电梯的人都笑了，你成了那部电梯的传说。', tag: 'cringe', ageRange: [16, 55], delta: { MND: -1, CHR: -1 } },
  { id: 'sw_dyy_007', text: '你家猫半夜发疯嚎叫，你迷迷糊糊喊了声"老吴别闹"，猫愣住了，你也愣住了，从此它真以为自己叫老吴。', tag: 'meme', ageRange: [18, 60], delta: { MND: 2, INT: 1 } },
  { id: 'sw_dyy_008', text: '你在菜市场对着一颗白菜发呆，嘴里念叨"白菜对我笑"，摊主吓得把白菜送你了，说"快拿走别吓我"。', tag: 'luck', ageRange: [20, 65], delta: { MND: 2, MNY: 1, LCK: 1 } },
  { id: 'sw_dyy_009', text: '你凌晨三点在群里喊"康神开播了"，结果没人理你，第二天你发现群里只有三个人，另外两个是你的小号。', tag: 'cringe', ageRange: [18, 35], delta: { MND: -1, INT: -1 } },
  { id: 'sw_dyy_010', text: '你在面馆深情演唱"忘情牛肉面"，老板感动得给你免单，但你发现忘情的是你，面还是要自己吃。', tag: 'meme', ageRange: [20, 55], delta: { MND: 2, MNY: 1 } },
  { id: 'sw_dyy_011', text: '你在家苦练"正太扭腰"，被邻居小孩围观，小孩说"叔叔你扭得像根面条"，你当场破防。', tag: 'cringe', ageRange: [18, 45], delta: { MND: -2, STR: -1, CHR: -1 } },
  { id: 'sw_dyy_012', text: '你打游戏连杀三人，室友在旁配音"冰冰冰"，你觉得自己是电竞之神，下一秒就被对面反杀。', tag: 'meme', ageRange: [14, 35], delta: { MND: 2, INT: -1 } },
  { id: 'sw_dyy_013', text: '你在公司年会上表演"闪身步"，腰胯一拧、身子一侧，领导看呆了，以为你要辞职，当场给你加薪挽留。', tag: 'luck', ageRange: [25, 50], delta: { MNY: 3, MND: 2, CHR: 1 } },
  { id: 'sw_dyy_014', text: '你网购了一箱"野生狗奶"整蛊室友，室友喝完问保质期，你说"永久"，室友连夜搬出了宿舍。', tag: 'cringe', ageRange: [18, 35], delta: { MND: 2, MNY: -2, CHR: -1 } },
  { id: 'sw_dyy_015', text: '你看了《牛来》之后大受震撼，决定自己拍一部电影，剧本写了三年，开机第一天摄影机没电了。', tag: 'meme', ageRange: [20, 50], delta: { INT: 1, MNY: -3, MND: 2 } },
  { id: 'sw_dyy_016', text: '你管你爸叫"灭建国"，管你妈叫"灭桂芬"，他们追着你打了三条街，你边跑边喊"我只是一个很笨的痛痛呀"。', tag: 'cringe', ageRange: [14, 35], delta: { STR: -1, MND: -2 } },
  { id: 'sw_dyy_017', text: '你在电梯里对陌生人说"你的胆子真是肥嘟嘟的"，对方愣了三秒，然后给你递了张名片，说"有前途"。', tag: 'luck', ageRange: [20, 50], delta: { MND: 2, CHR: 2, LCK: 1 } },
  { id: 'sw_dyy_018', text: '你在朋友圈官宣"我将在复仇者联盟5中回归"，被你妈评论"回哪？回家吃饭"，你默默删了动态。', tag: 'meme', ageRange: [16, 45], delta: { MND: 1, INT: -1 } },
  { id: 'sw_dyy_019', text: '你把"牛来"纹在了手臂上，结果纹身师手一抖纹成了"牛来面试"，你从此逢人就被问"今天面试了吗"。', tag: 'cringe', ageRange: [18, 40], delta: { MND: -1, CHR: -2, MNY: -1 } },
  { id: 'sw_dyy_020', text: '你在地铁上外放"来杯好茶摇一摇"，全车厢开始摇，列车员以为发生了共振，紧急停车检查。', tag: 'luck', ageRange: [16, 50], delta: { MND: 3, CHR: 1, LCK: 2 } },
];
