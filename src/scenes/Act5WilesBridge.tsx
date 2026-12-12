import { useEffect, useMemo, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine';
import {
  buildEllipticCurveSvgPath,
  computeEllipticHops,
  DEFAULT_ECC_VIEWPORT,
  projectEccPoint,
} from '../math/ellipticCurve';
import type { SceneProps } from './PrologueFermat';

type BridgeStep = 0 | 1 | 2 | 3 | 4;

const BRIDGE_STEPS: Array<{
  step: BridgeStep;
  pill: string;
  tone: 'brass' | 'coral' | 'emerald';
  title: string;
  body: string;
  points?: string[];
}> = [
  {
    step: 0,
    pill: '总览',
    tone: 'brass',
    title: '不懂「椭圆曲线 / 模形式」也能看懂：为什么能用「右岸」反证「左岸」？',
    body: '',
    points: [
      '① 先用生活打个比方：就像「只要学校里真有这个人（左岸），教务处档案室（右岸）就一定查得到他的登记表」。',
      '② 为什么要跑到右岸去查？在左岸直接算 aⁿ+bⁿ=cⁿ 有无穷多组数，一辈子翻不完；而右岸（模形式）是规律极严密的「超级档案室」，一眼就能查清底细。',
      '③ 怀尔斯大桥锁死了「左岸真有 ⇒ 右岸必有对应双胞胎」；只要证明「右岸绝对查无此双胞胎」，就能直接反推「左岸根本不可能存在这个反例」！',
    ],
  },
  {
    step: 1,
    pill: '1 假想反例',
    tone: 'coral',
    title: '第 1 步 · 先故意假设左岸「真有此人」：费马反例变身怪兽曲线',
    body: '不用管椭圆曲线的具体定义，只需知道它像「给方程拍证件照」：先假设费马错了，真有一组正整数满足 aⁿ + bⁿ = cⁿ，把它代进公式，就会在左岸拍出一张极其畸形的「怪兽曲线」。',
  },
  {
    step: 2,
    pill: '2 过桥铁律',
    tone: 'brass',
    title: '第 2 步 · 怀尔斯大桥锁死规则：「左岸真有 ⇒ 右岸必有档案」',
    body: '怀尔斯苦战 7 年修通的跨海大桥，把两个看似无关的世界绑定在一起：只要左岸真存在这种曲线，就一定能在右岸规矩极严密的「对称波纹档案室（模形式）」里查到它的双胞胎！',
  },
  {
    step: 3,
    pill: '3 撞上矛盾',
    tone: 'coral',
    title: '第 3 步 · 右岸查无此档！大桥说「必有」 vs 里贝特说「绝没有」',
    body: '数学家里贝特早就把右岸的规矩摸透了：这条「怪兽曲线」长得太古怪，右岸的对称档案室里绝对不可能存在它的双胞胎！前一句说「必有」，后一句说「绝无」——逻辑当场打架！',
  },
  {
    step: 4,
    pill: '4 反证封真',
    tone: 'emerald',
    title: '第 4 步 · 查无此档 ⇒ 反推左岸查无此人！费马大定理封真 ✓',
    body: '既然「左岸真有反例 ⇒ 右岸必有档案」，而我们已确定「右岸绝无此档案」，那就只能反推出唯一真相：左岸从一开始就不可能存在任何费马反例！这就是用右岸反证左岸的威力。',
  },
];

const ECC_STEP_CAPTIONS: Array<{ title: string; body: string; tone: 'brass' | 'emerald' }> = [
  {
    tone: 'brass',
    title: '起点 P · 欢迎来到「曲线弹球密码机」',
    body: '这条金色曲线叫椭圆曲线（y² = x³ − 3x + 2.5），上下完全对称。先约定好一个公开起点 P（就落在曲线上），下面我们要按固定规则连续「弹跳」k 次——这个秘密次数 k 就是私钥！',
  },
  {
    tone: 'brass',
    title: '第 1 跳（P → 2P）：画切线找交点 → 照镜子上下翻转',
    body: '规则只有两步：① 在起点 P 画一条切线，找到直线撞上曲线的另一个交点（虚圈）；② 像照镜子一样，沿中间横轴竖直翻转到对称位置，就精准落在曲线上的新点 2P！',
  },
  {
    tone: 'brass',
    title: '第 2 跳（2P → 3P）：连起当前点与 P → 再撞曲线 → 再翻转',
    body: '把 2P 和起点 P 连成直线，延长后撞上曲线的第 3 个交点（右上虚圈），再沿横轴照镜子翻下来，就精准弹到了右下角曲线上的 3P！',
  },
  {
    tone: 'brass',
    title: '第 3 跳（3P → 4P）：点开始在曲线上下左右「捉迷藏」',
    body: '继续把 3P 和起点 P 连成直线，直线穿过曲线上的第 3 个交点（虚圈），再竖直翻到上半边，落到 4P。你看，才跳了 3 次，落点就已经毫无规律感了！',
  },
  {
    tone: 'emerald',
    title: '第 4 跳（4P → 公钥 5P ✓）：正向一秒算完，逆推难如登天！',
    body: '你偷偷记住「一共跳了 5 次」（私钥），只把起点 P 和终点 5P 公开（公钥）。顺着规则跳几亿次电脑一瞬间就能算完，但外人只看 P 和 5P，根本猜不出刚才跳了多少次——这就是 1985 年诞生的 ECC 加密原理（注：尚未被证明绝对不可破，大规模量子计算机理论上可攻破）。',
  },
];

const ECC_LABEL_OFFSETS: Record<number, { dx: number; dy: number }> = {
  1: { dx: 0, dy: -15 },
  2: { dx: 0, dy: 20 },
  3: { dx: 0, dy: 20 },
  4: { dx: -24, dy: -11 },
  5: { dx: 0, dy: -15 },
};

const ECC_HIT_LABEL_OFFSETS: Record<number, { dx: number; dy: number }> = {
  2: { dx: 0, dy: -13 },
  3: { dx: -26, dy: 4 },
  4: { dx: -26, dy: 5 },
  5: { dx: -26, dy: 4 },
};

export function Act5WilesBridge({ visualCue, onInteract, onUnlockStamp }: SceneProps) {
  const [bridgeStep, setBridgeStep] = useState<BridgeStep>(0);
  const [autoPlayBridge, setAutoPlayBridge] = useState(false);
  const [showEcc, setShowEcc] = useState(false);
  const [eccStep, setEccStep] = useState(1); // 1..5

  const eccCurvePath = useMemo(() => buildEllipticCurveSvgPath(DEFAULT_ECC_VIEWPORT), []);
  const eccHops = useMemo(() => computeEllipticHops(5), []);
  const projectedHops = useMemo(
    () =>
      eccHops.map((h) => ({
        ...h,
        svgPt: projectEccPoint(h.point, DEFAULT_ECC_VIEWPORT),
        svgHit: h.hit ? projectEccPoint(h.hit, DEFAULT_ECC_VIEWPORT) : null,
      })),
    [eccHops],
  );

  useEffect(() => {
    if (visualCue === 'mathematician-4jobs' || visualCue === 'wiles-story') {
      setAutoPlayBridge(false);
      setBridgeStep(0);
      setShowEcc(false);
    }
  }, [visualCue]);

  // Generous slow auto-play (4.5s per step) when user explicitly toggles it
  useEffect(() => {
    if (!autoPlayBridge || showEcc) return;
    if (bridgeStep >= 4) {
      setAutoPlayBridge(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = (bridgeStep + 1) as BridgeStep;
      setBridgeStep(next);
      if (next === 3) soundEngine.playParadoxAlert();
      else if (next === 4) soundEngine.playProofComplete();
      else soundEngine.playTick();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [autoPlayBridge, bridgeStep, showEcc]);

  const goToBridgeStep = (next: BridgeStep) => {
    onInteract();
    onUnlockStamp('wiles');
    setShowEcc(false);
    setAutoPlayBridge(false);
    setBridgeStep(next);
    if (next === 3) soundEngine.playParadoxAlert();
    else if (next === 4) soundEngine.playProofComplete();
    else soundEngine.playTick();
  };

  const advanceBridgeStep = () => {
    const next: BridgeStep = bridgeStep >= 4 ? 1 : ((bridgeStep + 1) as BridgeStep);
    goToBridgeStep(next);
  };

  const startSlowAutoPlay = () => {
    onInteract();
    onUnlockStamp('wiles');
    setShowEcc(false);
    if (autoPlayBridge) {
      setAutoPlayBridge(false);
      return;
    }
    setBridgeStep(1);
    setAutoPlayBridge(true);
    soundEngine.playTick();
  };

  const currentBridgeInfo = BRIDGE_STEPS[bridgeStep];
  const currentEccInfo = ECC_STEP_CAPTIONS[eccStep - 1];

  // Current ECC hop geometry for the active step (eccStep >= 2)
  const activeEccHop = eccStep >= 2 ? projectedHops[eccStep - 1] : null;
  const prevEccHop = eccStep >= 2 ? projectedHops[eccStep - 2] : null;
  const baseEccHop = projectedHops[0];

  // Extended straight secant/tangent line through the active hop's points
  const activeLineEndpoints = useMemo(() => {
    if (!activeEccHop || !prevEccHop || !activeEccHop.svgHit) return null;
    const pts = activeEccHop.isTangent
      ? [baseEccHop.svgPt, activeEccHop.svgHit]
      : [prevEccHop.svgPt, baseEccHop.svgPt, activeEccHop.svgHit];
    // Sort along the line direction by x (fallback y) so line spans all involved points smoothly
    const sorted = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
    const pStart = sorted[0];
    const pEnd = sorted[sorted.length - 1];
    const dx = pEnd.x - pStart.x;
    const dy = pEnd.y - pStart.y;
    const len = Math.hypot(dx, dy) || 1;
    const ext = 20;
    return {
      x1: pStart.x - (dx / len) * ext,
      y1: pStart.y - (dy / len) * ext,
      x2: pEnd.x + (dx / len) * ext,
      y2: pEnd.y + (dy / len) * ext,
    };
  }, [activeEccHop, prevEccHop, baseEccHop]);

  const axisY = DEFAULT_ECC_VIEWPORT.height / 2;

  const bridgeButtonLabel = (() => {
    if (showEcc || bridgeStep === 0) return '启动反证法：第 1/4 步 · 放出假想反例';
    if (bridgeStep === 1) return '下一步（第 2/4 步）：走上怀尔斯跨海大桥 →';
    if (bridgeStep === 2) return '下一步（第 3/4 步）：撞上里贝特逻辑矛盾 ⚡';
    if (bridgeStep === 3) return '下一步（第 4/4 步）：反证闭环，费马封真 ✓';
    return '重新分步演示反证法（从第 1 步开始）';
  })();

  const eccButtonLabel = (() => {
    if (!showEcc) return '点开现实彩蛋：椭圆曲线如何变成加密锁？（ECC）';
    if (eccStep < projectedHops.length) {
      return `再弹跳一步：${eccStep === 1 ? 'P' : `${eccStep}P`} → ${eccStep + 1}P（${eccStep}/${projectedHops.length}）`;
    }
    return '返回怀尔斯跨海大桥';
  })();

  return (
    <div className="scene-body">
      {/* Left Interactive Bridge OR Exact ECC Pinball Demo */}
      <div className="obs-canvas-panel" style={{ gap: 10, justifyContent: 'space-between' }}>
        {/* Compact Stepper Pills at Top */}
        {!showEcc ? (
          <div
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {([1, 2, 3, 4] as BridgeStep[]).map((st) => {
                const active = bridgeStep === st;
                const done = bridgeStep > st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => goToBridgeStep(st)}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 999,
                      fontSize: 11.5,
                      fontWeight: active ? 700 : 500,
                      border: `1px solid ${
                        active
                          ? st === 3
                            ? '#f26b5b'
                            : st === 4
                              ? '#4fd1a5'
                              : '#e5b869'
                          : done
                            ? 'rgba(79, 209, 165, 0.35)'
                            : 'var(--border-subtle)'
                      }`,
                      background: active
                        ? st === 3
                          ? 'rgba(242, 107, 91, 0.2)'
                          : st === 4
                            ? 'rgba(79, 209, 165, 0.2)'
                            : 'rgba(229, 184, 105, 0.2)'
                        : 'rgba(255,255,255,0.03)',
                      color: active ? '#fff' : done ? '#4fd1a5' : 'var(--ink-muted)',
                      cursor: 'pointer',
                    }}
                  >
                    {BRIDGE_STEPS[st].pill}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={startSlowAutoPlay}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 11.5,
                border: `1px solid ${autoPlayBridge ? '#4fd1a5' : 'var(--border-subtle)'}`,
                background: autoPlayBridge ? 'rgba(79, 209, 165, 0.16)' : 'rgba(255,255,255,0.04)',
                color: autoPlayBridge ? '#4fd1a5' : 'var(--ink-secondary)',
                cursor: 'pointer',
              }}
            >
              {autoPlayBridge ? '⏸ 暂停慢播' : '▶ 自动慢播'}
            </button>
          </div>
        ) : (
          <div
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {projectedHops.map((h) => {
                const active = eccStep === h.k;
                const reached = eccStep > h.k;
                return (
                  <button
                    key={h.k}
                    type="button"
                    onClick={() => {
                      onInteract();
                      onUnlockStamp('wiles');
                      setEccStep(h.k);
                      soundEngine.playTick();
                    }}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 999,
                      fontSize: 11.5,
                      fontWeight: active ? 700 : 500,
                      border: `1px solid ${
                        active
                          ? '#4fd1a5'
                          : reached
                            ? 'rgba(229, 184, 105, 0.4)'
                            : 'var(--border-subtle)'
                      }`,
                      background: active ? 'rgba(79, 209, 165, 0.2)' : 'rgba(255,255,255,0.03)',
                      color: active ? '#fff' : reached ? '#f5d48f' : 'var(--ink-muted)',
                      cursor: 'pointer',
                    }}
                  >
                    {h.k === 1 ? '起点 P' : `跳到 ${h.shortLabel}`}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                onInteract();
                setShowEcc(false);
                soundEngine.playTick();
              }}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 11.5,
                border: '1px solid var(--border-subtle)',
                background: 'rgba(255,255,255,0.04)',
                color: 'var(--ink-secondary)',
                cursor: 'pointer',
              }}
            >
              返回大桥
            </button>
          </div>
        )}

        {/* Main Visual SVG */}
        {!showEcc ? (
          <svg
            viewBox="0 0 500 236"
            style={{ width: '100%', maxWidth: 530, height: 'auto', flexShrink: 1 }}
            role="img"
            aria-label="怀尔斯跨海大桥分步反证法示意图"
          >
            {/* Sea horizon */}
            <rect x="0" y="178" width="500" height="58" fill="rgba(16, 40, 74, 0.48)" rx="12" />
            <line
              x1="18"
              y1="178"
              x2="482"
              y2="178"
              stroke="rgba(108, 180, 238, 0.25)"
              strokeDasharray="6 6"
            />

            {/* Bridge Header */}
            <text x="250" y="21" textAnchor="middle" fill="#f5d48f" fontSize="13" fontWeight="700">
              怀尔斯跨海大桥：像「本人 ↔ 唯一档案」的必经之桥
            </text>
            <text x="250" y="38" textAnchor="middle" fill="#9fb0c8" fontSize="10.6">
              逻辑链：左岸真有 ⇒ 右岸必有档案；若右岸绝无档案 ⇒ 反推左岸绝不存在！
            </text>

            {/* Left Continent: Elliptic Curves */}
            <rect
              x="14"
              y="72"
              width="150"
              height="118"
              rx="14"
              fill={
                bridgeStep === 1
                  ? 'rgba(242, 107, 91, 0.14)'
                  : 'rgba(229, 184, 105, 0.12)'
              }
              stroke={bridgeStep === 1 ? '#f26b5b' : '#e5b869'}
              strokeWidth={bridgeStep === 1 ? 2.4 : 1.8}
            />
            <text x="89" y="94" textAnchor="middle" fill="#f5d48f" fontSize="13" fontWeight="700">
              左岸 · 椭圆曲线
            </text>
            <text x="89" y="111" textAnchor="middle" fill="#dce6f5" fontSize="10.3">
              难直接查清的方程世界
            </text>
            {/* Mini authentic elliptic curve icon inside left continent */}
            <path
              d="M 118 148 C 96 144, 78 146, 68 141 C 61 138, 61 128, 68 125 C 78 120, 96 122, 118 118"
              fill="none"
              stroke="rgba(245, 212, 143, 0.85)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <text
              x="89"
              y="174"
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="10"
            >
              费马反例 → 怪兽曲线
            </text>

            {/* Right Continent: Modular Forms */}
            <rect
              x="336"
              y="72"
              width="150"
              height="118"
              rx="14"
              fill="rgba(79, 209, 165, 0.12)"
              stroke="#4fd1a5"
              strokeWidth="1.8"
            />
            <text x="411" y="94" textAnchor="middle" fill="#4fd1a5" fontSize="13" fontWeight="700">
              右岸 · 模形式
            </text>
            <text x="411" y="111" textAnchor="middle" fill="#dce6f5" fontSize="10.3">
              规矩极严的「档案室」
            </text>
            {/* Mini symmetric modular wave icon inside right continent */}
            <path
              d="M 362 135 Q 374 118 386 135 T 410 135 T 434 135 T 458 135"
              fill="none"
              stroke="#4fd1a5"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 362 143 Q 374 160 386 143 T 410 143 T 434 143 T 458 143"
              fill="none"
              stroke="rgba(79, 209, 165, 0.5)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <text x="411" y="174" textAnchor="middle" fill="#94a3b8" fontSize="10">
              一眼查清有没有对应双胞胎
            </text>

            {/* Golden Modularity Bridge */}
            <line
              x1="196"
              y1="138"
              x2="196"
              y2="188"
              stroke="rgba(229, 184, 105, 0.45)"
              strokeWidth="3"
            />
            <line
              x1="304"
              y1="138"
              x2="304"
              y2="188"
              stroke="rgba(229, 184, 105, 0.45)"
              strokeWidth="3"
            />
            <path
              d="M 164 130 Q 250 76 336 130"
              fill="none"
              stroke={bridgeStep === 2 ? '#ffe099' : '#e5b869'}
              strokeWidth={bridgeStep === 2 ? 5 : 4}
            />
            <line
              x1="164"
              y1="138"
              x2="336"
              y2="138"
              stroke="#f5d48f"
              strokeWidth="2.8"
            />

            {/* Step 1: Counterexample spawns on Left Continent */}
            {bridgeStep === 1 && (
              <g>
                <circle
                  cx="134"
                  cy="132"
                  r="20"
                  fill="rgba(242, 107, 91, 0.32)"
                  stroke="#ff8a7a"
                  strokeWidth="2.5"
                />
                <text x="134" y="130" textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="700">
                  假想
                </text>
                <text x="134" y="142" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">
                  反例
                </text>
                <rect
                  x="110"
                  y="194"
                  width="280"
                  height="30"
                  rx="8"
                  fill="rgba(242, 107, 91, 0.16)"
                  stroke="rgba(242, 107, 91, 0.6)"
                />
                <text x="250" y="213" textAnchor="middle" fill="#ffb8ae" fontSize="11.5" fontWeight="600">
                  若 aⁿ+bⁿ=cⁿ 有解 → 左岸冒出「弗雷怪兽曲线」
                </text>
              </g>
            )}

            {/* Step 2: Forced onto the bridge */}
            {bridgeStep === 2 && (
              <g>
                <line
                  x1="196"
                  y1="126"
                  x2="288"
                  y2="126"
                  stroke="#ffe099"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
                <polygon points="292,126 283,121 283,131" fill="#ffe099" />
                <circle
                  cx="244"
                  cy="126"
                  r="18"
                  fill="rgba(242, 107, 91, 0.38)"
                  stroke="#ff8a7a"
                  strokeWidth="2.5"
                />
                <text x="244" y="130" textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="700">
                  怪兽
                </text>
                <rect
                  x="104"
                  y="194"
                  width="292"
                  height="30"
                  rx="8"
                  fill="rgba(229, 184, 105, 0.16)"
                  stroke="rgba(229, 184, 105, 0.6)"
                />
                <text x="250" y="213" textAnchor="middle" fill="#ffe099" fontSize="11.5" fontWeight="600">
                  怀尔斯大桥铁律：怪兽曲线必须过桥找到右岸双胞胎！
                </text>
              </g>
            )}

            {/* Step 3: Hits Ribet's Theorem Security Gate -> Contradiction! */}
            {bridgeStep === 3 && (
              <g>
                {/* Crimson barrier at right entrance */}
                <line
                  x1="318"
                  y1="80"
                  x2="318"
                  y2="168"
                  stroke="#f26b5b"
                  strokeWidth="4.5"
                  strokeDasharray="7 4"
                />
                <rect
                  x="278"
                  y="54"
                  width="80"
                  height="20"
                  rx="6"
                  fill="rgba(242, 107, 91, 0.9)"
                />
                <text x="318" y="68" textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="700">
                  里贝特安检门
                </text>

                <circle
                  cx="292"
                  cy="126"
                  r="19"
                  fill="rgba(242, 107, 91, 0.55)"
                  stroke="#ffb4aa"
                  strokeWidth="2.6"
                />
                <text x="292" y="130" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">
                  矛盾!
                </text>

                <rect
                  x="56"
                  y="192"
                  width="388"
                  height="34"
                  rx="9"
                  fill="rgba(242, 107, 91, 0.2)"
                  stroke="#f26b5b"
                  strokeWidth="1.6"
                />
                <text x="250" y="213" textAnchor="middle" fill="#ffd2cc" fontSize="11.5" fontWeight="700">
                  ⚡ 逻辑警报：大桥说「必有双胞胎」 vs 里贝特定理说「绝对没有」！
                </text>
              </g>
            )}

            {/* Step 4: Sealed Proof */}
            {bridgeStep === 4 && (
              <g>
                <g opacity="0.28">
                  <circle cx="250" cy="126" r="16" fill="none" stroke="#f26b5b" strokeWidth="2" />
                  <line x1="238" y1="114" x2="262" y2="138" stroke="#f26b5b" strokeWidth="2.4" />
                  <line x1="262" y1="114" x2="238" y2="138" stroke="#f26b5b" strokeWidth="2.4" />
                </g>
                <rect
                  x="76"
                  y="188"
                  width="348"
                  height="40"
                  rx="10"
                  fill="rgba(79, 209, 165, 0.2)"
                  stroke="#4fd1a5"
                  strokeWidth="2"
                />
                <text x="250" y="206" textAnchor="middle" fill="#4fd1a5" fontSize="12.5" fontWeight="700">
                  ✓ 反证闭环 · 费马大定理永久封真
                </text>
                <text x="250" y="222" textAnchor="middle" fill="#d6fff0" fontSize="10.8">
                  既然假设「存在反例」必然矛盾，反例从一开始就不可能存在！
                </text>
              </g>
            )}

            {/* Step 0: Calm overview badge */}
            {bridgeStep === 0 && (
              <g>
                <rect
                  x="110"
                  y="194"
                  width="280"
                  height="30"
                  rx="8"
                  fill="rgba(229, 184, 105, 0.1)"
                  stroke="rgba(229, 184, 105, 0.35)"
                />
                <text x="250" y="213" textAnchor="middle" fill="#e6ecf5" fontSize="11.5">
                  点击上方步骤或右侧按钮，一步一步走完反证法
                </text>
              </g>
            )}
          </svg>
        ) : (
          <svg
            viewBox={`0 0 ${DEFAULT_ECC_VIEWPORT.width} ${DEFAULT_ECC_VIEWPORT.height}`}
            style={{ width: '100%', maxWidth: 530, height: 'auto', flexShrink: 1 }}
            role="img"
            aria-label="真实椭圆曲线 y² = x³ - 3x + 2.5 上的切线与对称翻转加密演示"
          >
            {/* Subtle top legend */}
            <text x="16" y="17" fill="#f5d48f" fontSize="11" fontWeight="700" className="mono-num">
              y² = x³ − 3x + 2.5
            </text>
            <text x="484" y="17" textAnchor="end" fill="#9fb0c8" fontSize="10.5">
              ┄ 连线找交点 · ↕ 沿横轴照镜子翻转
            </text>

            {/* Horizontal symmetry mirror axis (y = 0) */}
            <line
              x1="18"
              y1={axisY}
              x2="482"
              y2={axisY}
              stroke="rgba(148, 163, 184, 0.35)"
              strokeWidth="1.2"
              strokeDasharray="6 5"
            />
            <text x="482" y={axisY - 5} textAnchor="end" fill="#8494ad" fontSize="9.8">
              对称轴（照镜子线）
            </text>

            {/* Mathematically exact smooth elliptic curve */}
            <path
              d={eccCurvePath}
              fill="none"
              stroke="rgba(229, 184, 105, 0.85)"
              strokeWidth="2.6"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Active hop geometry: straight tangent/secant line + vertical mirror flip */}
            {activeEccHop && activeEccHop.svgHit && activeLineEndpoints && (
              <g>
                {/* Straight tangent / secant line through the exact points */}
                <line
                  x1={activeLineEndpoints.x1}
                  y1={activeLineEndpoints.y1}
                  x2={activeLineEndpoints.x2}
                  y2={activeLineEndpoints.y2}
                  stroke="rgba(255, 196, 107, 0.78)"
                  strokeWidth="1.9"
                  strokeDasharray="5 4"
                />

                {/* Vertical reflection mirror line from hit -> kP across y=0 */}
                <line
                  x1={activeEccHop.svgHit.x}
                  y1={activeEccHop.svgHit.y}
                  x2={activeEccHop.svgPt.x}
                  y2={activeEccHop.svgPt.y}
                  stroke="#4fd1a5"
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                />
                {/* Arrowhead pointing at target point kP */}
                {(() => {
                  const dir = activeEccHop.svgPt.y > activeEccHop.svgHit.y ? 1 : -1;
                  const tipY = activeEccHop.svgPt.y - dir * 10;
                  const baseY = tipY - dir * 7;
                  const x = activeEccHop.svgPt.x;
                  return (
                    <polygon
                      points={`${x},${tipY} ${x - 4.5},${baseY} ${x + 4.5},${baseY}`}
                      fill="#4fd1a5"
                    />
                  );
                })()}

                {/* 3rd intersection point strictly ON the curve (hollow ring) */}
                <circle
                  cx={activeEccHop.svgHit.x}
                  cy={activeEccHop.svgHit.y}
                  r="6"
                  fill="#0f192d"
                  stroke="#ff9c7a"
                  strokeWidth="2.2"
                  strokeDasharray="3 2"
                />
                <text
                  x={activeEccHop.svgHit.x + (ECC_HIT_LABEL_OFFSETS[activeEccHop.k]?.dx ?? 0)}
                  y={activeEccHop.svgHit.y + (ECC_HIT_LABEL_OFFSETS[activeEccHop.k]?.dy ?? -12)}
                  textAnchor="middle"
                  fill="#ffb49a"
                  fontSize="10.2"
                  fontWeight="600"
                >
                  交点
                </text>
              </g>
            )}

            {/* All visited points strictly ON the curve */}
            {projectedHops.slice(0, eccStep).map((hop) => {
              const isCurrent = hop.k === eccStep;
              const isBase = hop.k === 1;
              const offset = ECC_LABEL_OFFSETS[hop.k] ?? { dx: 0, dy: -14 };
              return (
                <g key={hop.k}>
                  {isCurrent && (
                    <circle
                      cx={hop.svgPt.x}
                      cy={hop.svgPt.y}
                      r="12"
                      fill="rgba(79, 209, 165, 0.22)"
                    />
                  )}
                  <circle
                    cx={hop.svgPt.x}
                    cy={hop.svgPt.y}
                    r={isCurrent ? 6.8 : 5.2}
                    fill={isCurrent ? '#4fd1a5' : isBase ? '#f5d48f' : '#16233c'}
                    stroke={isCurrent ? '#ffffff' : isBase ? '#f5d48f' : '#4fd1a5'}
                    strokeWidth="2.1"
                  />
                  <text
                    x={hop.svgPt.x + offset.dx}
                    y={hop.svgPt.y + offset.dy}
                    textAnchor="middle"
                    fill={isCurrent ? '#ffffff' : isBase ? '#ffe099' : '#c4cfe0'}
                    fontSize={isCurrent ? '12' : '11'}
                    fontWeight={isCurrent || isBase ? '700' : '600'}
                    className="mono-num"
                  >
                    {hop.label}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {/* Dedicated HTML Explanation Card (wraps cleanly on every screen, zero SVG clipping) */}
        <div
          className={`callout-box ${!showEcc ? currentBridgeInfo.tone : currentEccInfo.tone}`}
          style={{ width: '100%', padding: '9px 12px', fontSize: 12.2, lineHeight: 1.52 }}
        >
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {!showEcc ? currentBridgeInfo.title : currentEccInfo.title}
          </div>
          {!showEcc && currentBridgeInfo.points ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {currentBridgeInfo.points.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : (
            <div>{!showEcc ? currentBridgeInfo.body : currentEccInfo.body}</div>
          )}
        </div>
      </div>

      {/* Right Mathematician 4 Jobs + Controls */}
      <div className="obs-panel" style={{ gap: 12, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12, color: 'var(--brass)', letterSpacing: '0.12em' }}>
            数学家的四项真正工作
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {[
              { k: '01 发现图案', d: '在纷繁现象里提出深刻猜想' },
              { k: '02 猎杀反例', d: '戳破貌似成立的直觉假象' },
              { k: '03 建造桥梁', d: '打通看似毫无关系的数学大陆' },
              { k: '04 铸造工具', d: '为百年后的科技提前造好地基' },
            ].map((job) => (
              <div
                key={job.k}
                style={{
                  padding: '9px 11px',
                  borderRadius: 10,
                  border: '1px solid var(--border-subtle)',
                  background: 'rgba(255,255,255,0.03)',
                }}
              >
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--brass-bright)' }}>
                  {job.k}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 3 }}>
                  {job.d}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
            <button
              type="button"
              className="btn-primary-brass"
              style={{ justifyContent: 'center', padding: '11px 16px' }}
              onClick={advanceBridgeStep}
            >
              {bridgeButtonLabel}
            </button>

            <button
              type="button"
              className="btn-ghost-brass"
              style={{ justifyContent: 'center' }}
              onClick={() => {
                onInteract();
                onUnlockStamp('wiles');
                setAutoPlayBridge(false);
                if (!showEcc) {
                  setShowEcc(true);
                  setEccStep(1);
                  soundEngine.playChime();
                } else if (eccStep < projectedHops.length) {
                  setEccStep((s) => s + 1);
                  soundEngine.playTick();
                } else {
                  setShowEcc(false);
                }
              }}
            >
              {eccButtonLabel}
            </button>
          </div>
        </div>

        <div className="callout-box emerald">
          <strong>三百五十余年的意义：</strong>
          证明费马大定理本身不是为了拿到一个「无解」的冷冰冰答案，而是在攻克它的路上，催生了现代数论的重大工具，修通了连接椭圆曲线与模形式的宏伟桥梁——而「椭圆曲线」这片纯数学土壤，也早在 1985 年就走进了现代密码学（并不依赖费马大定理）。
        </div>
      </div>
    </div>
  );
}
