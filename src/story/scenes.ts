export const GITHUB_REPO_URL = 'https://github.com/niniliwei/why-math-proves';

export type ActId =
  | 'prologue'
  | 'act1'
  | 'act2'
  | 'act3'
  | 'act4'
  | 'act5'
  | 'epilogue';

export type StampId = 'fermat' | 'rope' | 'moser' | 'triangle' | 'curvature' | 'wiles';

export interface StoryBeat {
  id: string;
  actId: ActId;
  title: string;
  subtitle: string;
  narration: string;
  visualCue: string;
  fallbackDurationSec: number;
  isExploreStop?: boolean;
  explorePrompt?: string;
}

export interface ActDefinition {
  id: ActId;
  index: number;
  shortLabel: string;
  numeral: string;
  title: string;
  subtitle: string;
  stampId?: StampId;
  stampLabel?: string;
  beats: StoryBeat[];
}

export const ACTS: ActDefinition[] = [
  {
    id: 'prologue',
    index: 0,
    shortLabel: '序幕 · 费马之问',
    numeral: '00',
    title: '那道写在书页空白处的三百五十余年之问',
    subtitle: '从八年级上册「定义与命题」与一道看似简单的方程出发',
    stampId: 'fermat',
    stampLabel: '费马验算印记',
    beats: [
      {
        id: 'p-1',
        actId: 'prologue',
        title: '书页空白处的挑衅',
        subtitle: '约 1637 年（亦有学者考证写于 1630 年前后），费马在《算术》页边写下了一句困扰数学界三百五十余年的话。',
        narration:
          '欢迎来到星穹数学剧场。故事要从大约一六三七年前后说起。法国一位叫费马的法官，在翻看古希腊数学家丢番图的《算术》时，在书页空白处随手写下了一句困扰数学界三百五十多年的话：我发现了这个命题绝妙的证明，可惜这里空白太小，写不下。',
        visualCue: 'margin-note',
        fallbackDurationSec: 11,
      },
      {
        id: 'p-2',
        actId: 'prologue',
        title: '勾股定理的神秘双胞胎',
        subtitle: '当指数 n = 2 时，a² + b² = c² 有无穷多组正整数解；可只要 n ≥ 3，竟一组正整数解都找不到！',
        narration:
          '他说的命题看起来简单极了。我们都知道勾股定理，a 的平方加 b 的平方等于 c 的平方，像三四五、五十二、十三，这样的正整数组有无穷多组。可费马断言：只要把平方换成三次方、四次方，或者任何更大的整数次方，就再也找不到任何一组正整数解了。',
        visualCue: 'pythagorean-compare',
        fallbackDurationSec: 12,
      },
      {
        id: 'p-3',
        actId: 'prologue',
        title: '计算器也会被骗？',
        subtitle: '3987¹² + 4365¹² 在十位计算器上看起来等于 4472¹²，可它其实是个彻头彻尾的假解！',
        narration:
          '你可能会好奇：数学家拿计算机算几亿组不就行了吗？看右边这组著名的恶作剧数字：三千九百八十七的十二次方，加上四千三百六十五的十二次方，普通十位计算器算出来几乎完全等于四千四百七十二的十二次方。可只需要一条小学学过的整除规律，三秒就能拆穿它。',
        visualCue: 'near-miss',
        fallbackDurationSec: 13,
      },
      {
        id: 'p-4',
        actId: 'prologue',
        title: '亲手试一试费马验算台',
        subtitle: '试着拨动指数和数字，再点「揭秘假解」，看看逻辑如何三秒碾压蛮算。',
        narration:
          '暂停一下，你可以亲手拨动屏幕上的指数和数字，再点一下揭秘最会骗人的假解。玩完后，点击继续放映，我们一起去寻找答案：为什么数学家一定要证明这个、证明那个？',
        visualCue: 'interactive-fermat',
        fallbackDurationSec: 9,
        isExploreStop: true,
        explorePrompt: '动手试试切换指数 n，或者点击「揭秘最会骗人的假解」，玩完点「继续放映」',
      },
    ],
  },
  {
    id: 'act1',
    index: 1,
    shortLabel: '一 · 数学的诞生',
    numeral: '01',
    title: '从尼罗河到「看不见的图案」',
    subtitle: '数学最初不是为了考试，而是人类解读宇宙秩序的语言',
    stampId: 'rope',
    stampLabel: '12 节测地绳实验',
    beats: [
      {
        id: 'a1-1',
        actId: 'act1',
        title: '几何就是「测地术」',
        subtitle: '古希腊历史学家希罗多德曾记载尼罗河泛滥后重新丈量土地的传说；两河流域、古印度与古代中国也各自独立萌芽了几何智慧。',
        narration:
          '要理解证明，得先问一个更根本的问题：数学这门学科，最初为什么会出现？其实它不是为了出卷子考学生，而是为了解决现实难题。古希腊历史学家希罗多德曾记载过一个著名传说：尼罗河每年泛滥冲毁田界，人们为了重新丈量土地推动了几何发展；与此同时，古巴比伦、古印度和古代中国，也因为治水、建筑和天文，独立萌芽出各自的几何智慧。英语里的几何 Geometry，字面意思正是丈量大地。',
        visualCue: 'nile-origin',
        fallbackDurationSec: 15,
      },
      {
        id: 'a1-2',
        actId: 'act1',
        title: '抽象出「看不见的图案」',
        subtitle: '三只羊、三颗星、三块石头外表迥异，剥去外壳，留下的共同结构就是数学。',
        narration:
          '慢慢地，人类发现了一件神奇的事：三只羊、三颗星星、三根木头，外表完全不同，但它们共享着同一种数量关系；金字塔的底座、屋顶的斜梁、太阳的投影，也藏着同一种形状规律。把具体物体的外壳剥掉，只留下背后永恒的图案与关系，这就是数学。',
        visualCue: 'patterns',
        fallbackDurationSec: 12,
      },
      {
        id: 'a1-3',
        actId: 'act1',
        title: '亲手拉一根 12 节测地绳',
        subtitle: '历史学家曾猜想用 12 节等距绳环就能拉出直角——虽然只是后世推测，但背后的 3-4-5 几何原理千真万确！',
        narration:
          '十九世纪有历史学家提出过一个著名猜想：如果手里没有量角器，只要一根打了十二个等距结的绳圈，就能在地上拉出精准的直角。虽然现存古埃及史料里并没有这种做法的直接证据，但它背后的三四五直角规律千真万确。现在交给你：试着调整三边的段数，看看哪一组神秘数字，能让角落瞬间亮起精准的九十度直角。',
        visualCue: 'interactive-rope',
        fallbackDurationSec: 10,
        isExploreStop: true,
        explorePrompt: '调整 12 节绳索三边比例，找出能点亮 90° 黄金直角的组合',
      },
    ],
  },
  {
    id: 'act2',
    index: 2,
    shortLabel: '二 · 直觉会骗人',
    numeral: '02',
    title: '为什么不能只靠「试一试」？',
    subtitle: '试对一百万次只是猜想，一个反例就能让规律瞬间塌方',
    stampId: 'moser',
    stampLabel: '31 块反例猎手',
    beats: [
      {
        id: 'a2-1',
        actId: 'act2',
        title: '一个让绝大多数人都上当的实验',
        subtitle: '在圆周上逐个加点并两两连线，看看圆最多被切成了多少块。',
        narration:
          '现在来到最核心的疑问：如果一个规律我们试了一百次、甚至一万次全都对，为什么数学家还是不肯承认它是定理？接下来这个圆分割实验，几乎能让绝大多数人都瞬间掉进直觉的陷阱。',
        visualCue: 'moser-intro',
        fallbackDurationSec: 10,
      },
      {
        id: 'a2-2',
        actId: 'act2',
        title: '1 → 2 → 4 → 8 → 16 ……',
        subtitle: '前五个点完美翻倍，看起来铁板钉钉！你敢猜第 6 个点会切出几块吗？',
        narration:
          '看画布上的圆：一个点是一块，两个点分成两块，三个点四块，四个点八块，五个点刚好十六块。一、二、四、八、十六，每次翻一倍，这规律看起来简直天衣无缝。暂停一下，请先亲手点满前五个点，再大胆猜一猜：第六个点落下，圆会被切成几块？',
        visualCue: 'moser-interactive',
        fallbackDurationSec: 13,
        isExploreStop: true,
        explorePrompt: '点击「加一个点」到第 5 个点，再预测并揭晓第 6 个点的真实块数！',
      },
      {
        id: 'a2-3',
        actId: 'act2',
        title: '不是 32，是 31！',
        subtitle: '连大数学家费马自己也曾猜错：2^(2^n)+1 在前五项全是素数，第 6 项却被欧拉一刀劈开！',
        narration:
          '看到了吗？不管怎么仔细数，第六个点落下后，圆里整整齐齐只有三十一块，根本不是三十二！其实连费马自己都翻过车：他试了前五个费马数全是素数，便以为永远都是素数，结果九十多年后，欧拉把第六个数拆成了六百四十一乘以六百七十万零四百一十七。',
        visualCue: 'moser-euler',
        fallbackDurationSec: 14,
      },
      {
        id: 'a2-4',
        actId: 'act2',
        title: '跨过无穷的唯一桥梁',
        subtitle: '枚举只能触碰有限个例子；只有证明，才能在前提成立时替人类一眼望穿无穷远。',
        narration:
          '这就是为什么数学家从不轻信「试了好多都对」。自然数有无穷多个，图形有无穷多种，人类就算算到宇宙终结也试不完。试对一百万次，依然只能叫猜想；唯有严密的证明，才能在前提公理成立时一次性锁死无穷多个可能，给出牢不可破的确定性。',
        visualCue: 'moser-takeaway',
        fallbackDurationSec: 12,
      },
    ],
  },
  {
    id: 'act3',
    index: 3,
    shortLabel: '三 · 公理与证明',
    numeral: '03',
    title: '定义、公理与不会倒塌的大厦',
    subtitle: '直连八年级上册「定义与命题」中的基本事实（公理）：如何用几块地基砖锁死无穷真理',
    stampId: 'triangle',
    stampLabel: '公理大厦工程师',
    beats: [
      {
        id: 'a3-1',
        actId: 'act3',
        title: '如果每句话都要问「为什么」？',
        subtitle: '追问 A 要靠 B，追问 B 要靠 C……两千三百年前，欧几里得打破了这个死循环。',
        narration:
          '这时你一定会想到一个绝妙的反问：既然每件事都要证明，证明 A 要靠 B，证明 B 要靠 C，一直往前追问岂不是死循环？两千三百年前，古希腊的欧几里得给出了人类历史上最天才的建筑方案，这正是你八年级上册「定义与命题」一章里正在预习的定义、基本事实与证明。',
        visualCue: 'euclid-pyramid',
        fallbackDurationSec: 13,
      },
      {
        id: 'a3-2',
        actId: 'act3',
        title: '定义是词典，公理是约定地基，定理是大楼',
        subtitle: '先用「定义」统一语言，再选几条共同约定的前提作为「公理（课本中也叫基本事实）」，用逻辑一步步盖出整座大厦。',
        narration:
          '欧几里得把数学建造成了一座逻辑大厦。最底层是定义，用来把概念说清楚，避免大家鸡同鸭讲；地基是极少数作为出发前提的公理，在初中课本里也常叫作基本事实，比如两点确定一条直线。古人曾把它们视为不证自明的真理，而现代数学更把公理看作共同约定的起点规则。站在地基之上，每推导出一条定理，就多铺一层坚固的楼板。',
        visualCue: 'axiom-layers',
        fallbackDurationSec: 15,
      },
      {
        id: 'a3-3',
        actId: 'act3',
        title: '亲手搭起三角形内角和 180° 证明链',
        subtitle: '拖拽任意三角形，再依次点亮右侧 3 块逻辑积木，启动「无限变形测试」感受证明的威力！',
        narration:
          '现在轮到你当一次几何建筑师。左边这个三角形可以随意拖拽变形，请你依次点亮右边的三块逻辑积木，用平行公理和内错角把三个角搬到一条直线上，再点一下无限变形测试，亲眼看看证明如何一次性锁死宇宙里无穷多个三角形。',
        visualCue: 'interactive-triangle',
        fallbackDurationSec: 12,
        isExploreStop: true,
        explorePrompt: '拖拽三角形顶点，依次点亮 3 块公理积木，并点击「无限变形测试」',
      },
    ],
  },
  {
    id: 'act4',
    index: 4,
    shortLabel: '四 · 五次跃迁',
    numeral: '04',
    title: '五次跃迁：从丈量土地到描绘宇宙',
    subtitle: '数学史不是孤立的公式表，而是人类不断升级思维操作系统的壮丽航程',
    stampId: 'curvature',
    stampLabel: '时空弯曲探索者',
    beats: [
      {
        id: 'a4-1',
        actId: 'act4',
        title: '两千五百年的思维进化星轨',
        subtitle: '从古希腊公理几何、代数系统化与符号化，到笛卡尔坐标系与微积分，数学一次次打通不同大陆。',
        narration:
          '拥有了公理与证明之后，数学开始以惊人的速度进化。古希腊把经验变成严密的几何；九世纪花拉子米用文字系统总结出解方程的通用方法，后来韦达和笛卡尔引入字母和未知数 x，彻底解放了代数计算；十七世纪，笛卡尔把数和形连成坐标系，牛顿和莱布尼茨发明微积分，人类第一次精准算出了物体变速运动与行星轨道，也为数百年后的航天探索埋下了基石。',
        visualCue: 'history-rail',
        fallbackDurationSec: 16,
      },
      {
        id: 'a4-2',
        actId: 'act4',
        title: '如果改掉一条公理，世界会怎样？',
        subtitle: '十九世纪，罗巴切夫斯基、鲍耶、高斯与黎曼先后突破平行公理，几十年后竟为爱因斯坦相对论铺好了路！',
        narration:
          '最令人震撼的一次飞跃发生在十九世纪。罗巴切夫斯基、鲍耶、高斯和黎曼等数学家先后追问：欧几里得的平行公理，如果改掉它会怎样？当时许多人觉得这纯属异想天开。可几十年后，爱因斯坦发现，宇宙时空本身就是弯曲的，那套曾经被当成纯想象的非欧几何与黎曼几何，竟然正是描述引力与宇宙的真实语言。',
        visualCue: 'non-euclidean',
        fallbackDurationSec: 16,
      },
      {
        id: 'a4-3',
        actId: 'act4',
        title: '亲手把空间「弯」起来',
        subtitle: '点击不同历史星标，再拖动空间曲率滑块，亲眼看三角形内角和从 180° 涨到 270°！',
        narration:
          '试试看吧！你可以点击星轨上的任意一座里程碑，然后慢慢向右拖动空间曲率滑块，把一张平坦的纸弯成地球表面，亲眼看一看：当公理所在的舞台变了，三角形的内角和真的会优雅地超过一百八十度。',
        visualCue: 'interactive-curvature',
        fallbackDurationSec: 11,
        isExploreStop: true,
        explorePrompt: '点击 5 个历史星标，并拖动「空间曲率」滑块观察球面三角形内角和变化',
      },
    ],
  },
  {
    id: 'act5',
    index: 5,
    shortLabel: '五 · 数学家的工作',
    numeral: '05',
    title: '数学家每天到底在做什么？',
    subtitle: '回到费马大定理：他们不是计算机器，而是跨大陆的思想造桥人',
    stampId: 'wiles',
    stampLabel: '跨海大桥见证者',
    beats: [
      {
        id: 'a5-1',
        actId: 'act5',
        title: '数学家的四项真正工作',
        subtitle: '不是天天算加减乘除，而是：发现图案、猎杀反例、建造桥梁、为未来铸造工具。',
        narration:
          '现在我们可以彻底回答你最初的疑问了：数学家每天到底在忙什么？他们可不是天天在纸上做超长乘除法的计算器。他们真正做的只有四件事：在混沌里发现图案、用反例击碎假规律、在不同数学世界之间建造桥梁，并且为几百年后的世界提前铸造工具。',
        visualCue: 'mathematician-4jobs',
        fallbackDurationSec: 14,
      },
      {
        id: 'a5-2',
        actId: 'act5',
        title: '阁楼里的七年造桥人：安德鲁·怀尔斯',
        subtitle: '他没有去暴力算 aⁿ + bⁿ = cⁿ，而是打通了「椭圆曲线」与「模形式」两片数学大陆！',
        narration:
          '回到开头那道跨越三百五十多年的费马大定理。英国数学家安德鲁·怀尔斯十岁在图书馆读到它，就着了迷。长大后他在阁楼里秘密研究了七年，之后又与学生理查德·泰勒合作修补了一处关键漏洞，最终在一九九五年正式发表。他没有去傻傻地算数字，而是修通了一座连接椭圆曲线大陆与模形式大陆的超级跨海大桥。',
        visualCue: 'wiles-story',
        fallbackDurationSec: 15,
      },
      {
        id: 'a5-3',
        actId: 'act5',
        title: '启动反证法大桥 + 揭开现代加密彩蛋',
        subtitle: '点击放出「假想反例」，看它如何撞碎在逻辑桥梁上——再点开彩蛋，看看同一片「椭圆曲线」大陆如何走进现代密码学！',
        narration:
          '请亲自按下「假设存在反例」按钮，看看反证法如何一举封印费马大定理。别忘了再点开旁边的现实彩蛋：怀尔斯借力的那片椭圆曲线数学大陆，其实早在证明发表前十年的一九八五年，就被密码学家用来发明了椭圆曲线加密，今天正默默保护着许多安全聊天与网络支付。',
        visualCue: 'interactive-wiles',
        fallbackDurationSec: 11,
        isExploreStop: true,
        explorePrompt: '点击「放出假想反例」见证反证法闭环，并点开「椭圆曲线加密」彩蛋',
      },
    ],
  },
  {
    id: 'epilogue',
    index: 6,
    shortLabel: '终幕 · 写给未来的你',
    numeral: '06',
    title: '证明，是人类给宇宙写下的永恒情书',
    subtitle: '致正在翻开八年级上册「定义与命题」的你',
    beats: [
      {
        id: 'e-1',
        actId: 'epilogue',
        title: '跨越时空的确定性',
        subtitle: '物理告诉我们宇宙此刻的样子；数学证明告诉我们，只要公理成立，一万年以后它依然必然如此。',
        narration:
          '物理实验告诉我们，这个世界此时此刻是什么样子；而数学的证明告诉我们，只要地基公理成立，无论在银河系的哪个角落，无论过去一万年还是一亿年，它都依然必然如此。这正是数学独一无二的浪漫。',
        visualCue: 'love-letter',
        fallbackDurationSec: 12,
      },
      {
        id: 'e-2',
        actId: 'epilogue',
        title: '送给正在预习「定义与命题」的你',
        subtitle: '学证明不是为了背诵「因为、所以」的格式，而是拥有一双不被直觉轻易骗倒、敢追问「真的永远成立吗」的眼睛。',
        narration:
          '所以，当你明天再次翻开八年级数学课本，读到定义、命题与基本事实时，别把它们当成冷冰冰的格式。那是人类花了两千多年才打磨出来的超能力：让你不被直觉轻易骗倒，敢于追问「真的永远成立吗」。下面是你的数学家探索护照，随时可以进入自由实验室，把喜欢的实验再玩一遍。',
        visualCue: 'passport',
        fallbackDurationSec: 15,
        isExploreStop: true,
        explorePrompt: '全部七幕放映完成！可点击任意印章进入「自由实验室」反复体验',
      },
    ],
  },
];

export interface FlatBeat extends StoryBeat {
  globalIndex: number;
  actIndex: number;
  beatInAct: number;
  totalBeatsInAct: number;
}

export const FLAT_BEATS: FlatBeat[] = ACTS.flatMap((act) =>
  act.beats.map((beat, beatIdx) => ({
    ...beat,
    globalIndex: 0,
    actIndex: act.index,
    beatInAct: beatIdx,
    totalBeatsInAct: act.beats.length,
  })),
).map((b, idx) => ({ ...b, globalIndex: idx }));

export function getActFirstBeatIndex(actIndex: number): number {
  const idx = FLAT_BEATS.findIndex((b) => b.actIndex === actIndex);
  return idx >= 0 ? idx : 0;
}
