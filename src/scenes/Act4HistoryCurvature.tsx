import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine';
import {
  computeCurvatureTriangleGeometry,
  computeHistoryRailEraIndex,
  computeSphericalTriangleState,
  CURVATURE_GLOBE,
  isSphericalOctant,
} from '../math/geometry';
import {
  ALL_OCTANTS_DEFAULT_VIEW,
  computeAllOctants3DScene,
  type Octant3DView,
} from '../math/octant3d';
import type { SceneProps } from './PrologueFermat';

const ERAS = [
  {
    year: '约公元前 300 年',
    name: '公理几何',
    hero: '欧几里得',
    summary: '把零散的几何与数论知识系统写成《几何原本》，从 5 条公设与 5 条公理出发，推演出 465 个命题（包含定理与作图题）。',
    impact: '人类第一次拥有了「不会倒塌的逻辑大厦」。',
  },
  {
    year: '9–17 世纪',
    name: '代数的诞生与符号化',
    hero: '花拉子米 / 韦达 / 笛卡尔',
    summary: '9 世纪花拉子米用文字系统总结出移项、合并的通用解方程方法（Algebra）；16–17 世纪韦达与笛卡尔进一步引入字母和未知数 x，让公式彻底摆脱绕口令。',
    impact: '同一个符号公式从此能一次性解开一百万道不同数字的题。',
  },
  {
    year: '17 世纪',
    name: '坐标与微积分',
    hero: '笛卡尔 / 牛顿 / 莱布尼茨',
    summary: '坐标系把「数」和「几何图形」合二为一；微积分让数学第一次看懂「速度与瞬时变化」。',
    impact: '当时精准解释了行星轨道与物体运动，更为数百年后的桥梁力学、天气预报与火箭登月奠定了数学基石。',
  },
  {
    year: '19 世纪',
    name: '非欧几何与抽象结构',
    hero: '罗巴切夫斯基 / 鲍耶 / 高斯 / 黎曼',
    summary: '罗巴切夫斯基与鲍耶率先打破平行公理创立双曲几何，高斯与黎曼进一步揭示弯曲空间的几何规律。',
    impact: '当年看似纯脑洞的弯曲空间几何，几十年后成了爱因斯坦广义相对论描述引力的宇宙语言！',
  },
  {
    year: '20–21 世纪',
    name: '信息、密码与 AI',
    hero: '图灵 / 香农 / 现代数学家',
    summary: '数论变成互联网加密盾牌，信息论定义了比特，线性代数与概率论驱动了人工智能。',
    impact: '数学早已从纸面变成整个现代文明看不见的操作系统。',
  },
];

function AlgebraMilestoneSvg() {
  return (
    <svg
      viewBox="0 0 420 286"
      style={{ width: '100%', maxWidth: 440, height: 'auto' }}
      role="img"
      aria-label="代数的诞生与符号化：从文字叙述、天平移项到现代字母方程"
    >
      <text x="210" y="22" textAnchor="middle" fill="#f5d48f" fontSize="12.5" fontWeight="700">
        跃迁 02 · 从绕口令文字到万能符号方程
      </text>

      {/* Top card: 9th-century rhetorical algebra */}
      <rect
        x="26"
        y="36"
        width="368"
        height="54"
        rx="11"
        fill="rgba(229, 184, 105, 0.08)"
        stroke="rgba(229, 184, 105, 0.35)"
      />
      <text x="42" y="56" fill="#e5b869" fontSize="11" fontWeight="700">
        9 世纪 · 花拉子米（文字解方程）
      </text>
      <text x="42" y="77" fill="#dce4f0" fontSize="12">
        「一个未知数的平方，加上它的十倍，正好等于三十九。」
      </text>

      {/* Arrow down */}
      <line x1="210" y1="92" x2="210" y2="112" stroke="#e5b869" strokeWidth="2" strokeDasharray="3 3" />
      <polygon points="210,116 205,108 215,108" fill="#e5b869" />

      {/* Middle: Golden Balance Scale (Al-jabr = restoration & balancing) */}
      <g>
        <line x1="210" y1="126" x2="210" y2="188" stroke="#e5b869" strokeWidth="3" />
        <polygon points="186,192 234,192 224,184 196,184" fill="rgba(229, 184, 105, 0.45)" stroke="#e5b869" />
        <line x1="102" y1="138" x2="318" y2="138" stroke="#f5d48f" strokeWidth="3" strokeLinecap="round" />
        <circle cx="210" cy="138" r="5" fill="#0f192d" stroke="#f5d48f" strokeWidth="2" />

        {/* Left pan */}
        <line x1="112" y1="138" x2="96" y2="168" stroke="rgba(229,184,105,0.55)" strokeWidth="1.5" />
        <line x1="112" y1="138" x2="128" y2="168" stroke="rgba(229,184,105,0.55)" strokeWidth="1.5" />
        <rect
          x="64"
          y="166"
          width="96"
          height="26"
          rx="8"
          fill="rgba(79, 209, 165, 0.16)"
          stroke="#4fd1a5"
          strokeWidth="1.6"
        />
        <text x="112" y="184" textAnchor="middle" fill="#4fd1a5" fontSize="13.5" fontWeight="700" className="mono-num">
          x² + 10x
        </text>

        {/* Right pan */}
        <line x1="308" y1="138" x2="292" y2="168" stroke="rgba(229,184,105,0.55)" strokeWidth="1.5" />
        <line x1="308" y1="138" x2="324" y2="168" stroke="rgba(229,184,105,0.55)" strokeWidth="1.5" />
        <rect
          x="260"
          y="166"
          width="96"
          height="26"
          rx="8"
          fill="rgba(229, 184, 105, 0.16)"
          stroke="#e5b869"
          strokeWidth="1.6"
        />
        <text x="308" y="184" textAnchor="middle" fill="#f5d48f" fontSize="13.5" fontWeight="700" className="mono-num">
          39
        </text>

        <text x="210" y="120" textAnchor="middle" fill="#9fb0c8" fontSize="10.5">
          移项与对消（Algebra 词源）
        </text>
      </g>

      {/* Arrow down */}
      <line x1="210" y1="196" x2="210" y2="214" stroke="#4fd1a5" strokeWidth="2" strokeDasharray="3 3" />
      <polygon points="210,218 205,210 215,210" fill="#4fd1a5" />

      {/* Bottom card: 16-17th-century symbolic algebra */}
      <rect
        x="26"
        y="222"
        width="368"
        height="54"
        rx="11"
        fill="rgba(79, 209, 165, 0.12)"
        stroke="#4fd1a5"
        strokeWidth="1.6"
      />
      <text x="42" y="242" fill="#4fd1a5" fontSize="11" fontWeight="700">
        16–17 世纪 · 韦达与笛卡尔（字母符号化）
      </text>
      <text x="210" y="264" textAnchor="middle" fill="#ffffff" fontSize="15.5" fontWeight="700" className="mono-num">
        x² + 10x = 39  ⇒  (x + 5)² = 64  ⇒  x = 3
      </text>
    </svg>
  );
}

function CalculusMilestoneSvg() {
  // Exact parabola y = -0.0045*(x - 190)^2 + 195 in math-up coords -> SVG y
  const curvePts: string[] = [];
  for (let x = 76; x <= 346; x += 6) {
    const dx = x - 190;
    const y = 78 + 0.0055 * dx * dx;
    if (y <= 238) {
      curvePts.push(`${curvePts.length === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`);
    }
  }
  const curvePath = curvePts.join(' ');
  // Point P at x = 258: y = 78 + 0.0055 * 68^2 = 103.43; slope dy/dx = 0.011 * 68 = 0.748
  const px = 258;
  const py = 78 + 0.0055 * (px - 190) ** 2;
  const slope = 0.011 * (px - 190);
  const tx1 = px - 58;
  const ty1 = py - slope * 58;
  const tx2 = px + 62;
  const ty2 = py + slope * 62;

  return (
    <svg
      viewBox="0 0 420 286"
      style={{ width: '100%', maxWidth: 440, height: 'auto' }}
      role="img"
      aria-label="坐标与微积分：笛卡尔坐标系、瞬时切线斜率与面积累加"
    >
      <text x="210" y="22" textAnchor="middle" fill="#f5d48f" fontSize="12.5" fontWeight="700">
        跃迁 03 · 坐标系连接数与形，微积分看懂瞬时变化
      </text>

      {/* Coordinate Grid */}
      {[90, 140, 190, 240, 290, 340].map((x) => (
        <line key={x} x1={x} y1="42" x2={x} y2="244" stroke="rgba(229,184,105,0.08)" />
      ))}
      {[72, 115, 158, 201].map((y) => (
        <line key={y} x1="56" y1={y} x2="368" y2={y} stroke="rgba(229,184,105,0.08)" />
      ))}

      {/* Subtle Riemann strips under curve (integral) */}
      {[110, 130, 150, 170, 190, 210, 230].map((rx) => {
        const midX = rx + 9;
        const topY = 78 + 0.0055 * (midX - 190) ** 2;
        return (
          <rect
            key={rx}
            x={rx}
            y={topY}
            width="17"
            height={236 - topY}
            fill="rgba(79, 209, 165, 0.11)"
            stroke="rgba(79, 209, 165, 0.25)"
            strokeWidth="1"
          />
        );
      })}

      {/* Axes */}
      <line x1="54" y1="236" x2="372" y2="236" stroke="#9fb0c8" strokeWidth="1.6" />
      <polygon points="376,236 368,232 368,240" fill="#9fb0c8" />
      <text x="378" y="240" fill="#9fb0c8" fontSize="11.5" className="mono-num">
        x
      </text>

      <line x1="72" y1="248" x2="72" y2="44" stroke="#9fb0c8" strokeWidth="1.6" />
      <polygon points="72,40 68,48 76,48" fill="#9fb0c8" />
      <text x="64" y="46" textAnchor="end" fill="#9fb0c8" fontSize="11.5" className="mono-num">
        y
      </text>

      {/* Smooth trajectory curve */}
      <path d={curvePath} fill="none" stroke="#f5d48f" strokeWidth="2.8" strokeLinecap="round" />

      {/* Cartesian projection lines from P(x, y) */}
      <line x1={px} y1={py} x2={px} y2="236" stroke="rgba(229,184,105,0.45)" strokeDasharray="4 4" />
      <line x1="72" y1={py} x2={px} y2={py} stroke="rgba(229,184,105,0.45)" strokeDasharray="4 4" />

      {/* Exact tangent line (instantaneous velocity dy/dx) */}
      <line
        x1={tx1}
        y1={ty1}
        x2={tx2}
        y2={ty2}
        stroke="#4fd1a5"
        strokeWidth="2.4"
        strokeDasharray="6 3"
      />
      <circle cx={px} cy={py} r="6.5" fill="#4fd1a5" stroke="#fff" strokeWidth="2" />

      {/* Labels */}
      <text x={px + 12} y={py - 12} fill="#ffffff" fontSize="12" fontWeight="700" className="mono-num">
        P(x, y)
      </text>
      <text x={tx2 + 4} y={ty2 + 12} textAnchor="end" fill="#4fd1a5" fontSize="10.8" fontWeight="700">
        切线斜率 (dy/dx)
      </text>
      <text x="158" y="196" textAnchor="middle" fill="#a7f3d0" fontSize="10.8" fontWeight="600">
        累加面积 (∫)
      </text>
      <text x="190" y="64" textAnchor="middle" fill="#f5d48f" fontSize="11">
        运动轨迹 / 行星轨道方程
      </text>

      <text x="210" y="272" textAnchor="middle" fill="#c4cfe0" fontSize="11">
        几何图形化作坐标方程 → 微分求瞬时速度，积分算累积路程
      </text>
    </svg>
  );
}

function ModernMathMilestoneSvg() {
  return (
    <svg
      viewBox="0 0 420 286"
      style={{ width: '100%', maxWidth: 440, height: 'auto' }}
      role="img"
      aria-label="信息、密码与 AI：支撑现代文明的三大数学引擎"
    >
      <text x="210" y="22" textAnchor="middle" fill="#f5d48f" fontSize="12.5" fontWeight="700">
        跃迁 05 · 现代文明看不见的数学操作系统
      </text>

      {/* Connecting spokes */}
      <line x1="210" y1="154" x2="108" y2="92" stroke="rgba(229,184,105,0.45)" strokeWidth="1.8" strokeDasharray="4 4" />
      <line x1="210" y1="154" x2="312" y2="92" stroke="rgba(79,209,165,0.45)" strokeWidth="1.8" strokeDasharray="4 4" />
      <line x1="210" y1="154" x2="210" y2="232" stroke="rgba(108,180,238,0.5)" strokeWidth="1.8" strokeDasharray="4 4" />

      {/* Center Core */}
      <circle cx="210" cy="154" r="44" fill="rgba(22, 35, 60, 0.92)" stroke="#e5b869" strokeWidth="2.2" />
      <text x="210" y="150" textAnchor="middle" fill="#f5d48f" fontSize="12.5" fontWeight="700">
        现代数学
      </text>
      <text x="210" y="167" textAnchor="middle" fill="#c4cfe0" fontSize="10.5">
        底层操作系统
      </text>

      {/* Node 1: Information Theory */}
      <rect
        x="24"
        y="46"
        width="156"
        height="72"
        rx="12"
        fill="rgba(229, 184, 105, 0.1)"
        stroke="#e5b869"
        strokeWidth="1.6"
      />
      <text x="102" y="68" textAnchor="middle" fill="#f5d48f" fontSize="12.5" fontWeight="700">
        信息论 · 比特通信
      </text>
      <text x="102" y="88" textAnchor="middle" fill="#ffffff" fontSize="12" className="mono-num">
        0101 1001 · H(X)
      </text>
      <text x="102" y="106" textAnchor="middle" fill="#9fb0c8" fontSize="10">
        Wi-Fi / 5G / 压缩编码
      </text>

      {/* Node 2: Cryptography */}
      <rect
        x="240"
        y="46"
        width="156"
        height="72"
        rx="12"
        fill="rgba(79, 209, 165, 0.1)"
        stroke="#4fd1a5"
        strokeWidth="1.6"
      />
      <text x="318" y="68" textAnchor="middle" fill="#4fd1a5" fontSize="12.5" fontWeight="700">
        数论 · 互联网加密
      </text>
      <text x="318" y="88" textAnchor="middle" fill="#ffffff" fontSize="12" className="mono-num">
        RSA / 椭圆曲线 ECC
      </text>
      <text x="318" y="106" textAnchor="middle" fill="#9fb0c8" fontSize="10">
        安全支付 / HTTPS 护盾
      </text>

      {/* Node 3: AI & Linear Algebra / Probability */}
      <rect
        x="76"
        y="206"
        width="268"
        height="68"
        rx="12"
        fill="rgba(108, 180, 238, 0.12)"
        stroke="#6cb4ee"
        strokeWidth="1.6"
      />
      <text x="210" y="228" textAnchor="middle" fill="#8fd0ff" fontSize="12.5" fontWeight="700">
        线性代数与概率论 · 人工智能引擎
      </text>
      <text x="210" y="247" textAnchor="middle" fill="#ffffff" fontSize="12" className="mono-num">
        y = σ(W · x + b) · P(next | context)
      </text>
      <text x="210" y="264" textAnchor="middle" fill="#9fb0c8" fontSize="10">
        大模型推理、图像识别与科学计算
      </text>
    </svg>
  );
}

function EarthOctant3DSvg({
  exploded,
  onToggleExplode,
  onBackTo2D,
}: {
  exploded: boolean;
  onToggleExplode: () => void;
  onBackTo2D: () => void;
}) {
  const [explodeVal, setExplodeVal] = useState(0);
  const [yawDeg, setYawDeg] = useState(ALL_OCTANTS_DEFAULT_VIEW.yawDeg);
  const [pitchDeg, setPitchDeg] = useState(ALL_OCTANTS_DEFAULT_VIEW.pitchDeg);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const explodeValRef = useRef(0);

  // Smooth cubic ease-out animation between assembled (0) and 8-block separation (0.46)
  useEffect(() => {
    const target = exploded ? 0.46 : 0;
    const startVal = explodeValRef.current;
    const startTime = performance.now();
    const duration = 620;
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - (1 - t) ** 3;
      const next = startVal + (target - startVal) * eased;
      explodeValRef.current = next;
      setExplodeVal(next);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [exploded]);

  const view: Octant3DView = {
    ...ALL_OCTANTS_DEFAULT_VIEW,
    yawDeg,
    pitchDeg,
  };
  const scene = computeAllOctants3DScene(explodeVal, view);

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 450 }}>
      {/* Top compact bar: drag hint + explode/assemble 8 blocks + back to 2D */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 6,
          marginBottom: 2,
          padding: '0 2px',
        }}
      >
        <span style={{ fontSize: 11.2, color: '#4fd1a5', fontWeight: 700 }}>
          {exploded
            ? '3D 地球八分仪（已分离 8 块 · 可拖拽旋转）'
            : '3D 地球八分仪（完整球体 · 可拖拽旋转）'}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            data-testid="toggle-octant-explode-btn"
            onClick={onToggleExplode}
            style={{
              padding: '4px 10px',
              borderRadius: 999,
              fontSize: 11.5,
              fontWeight: 600,
              border: '1px solid rgba(79, 209, 165, 0.55)',
              background: exploded ? 'rgba(79, 209, 165, 0.18)' : 'rgba(229, 184, 105, 0.18)',
              color: exploded ? '#a7f3d0' : '#ffe099',
              cursor: 'pointer',
            }}
          >
            {exploded ? '↺ 合回完整球体' : '✦ 分离成 8 块'}
          </button>
          <button
            type="button"
            data-testid="exit-3d-octant-btn"
            onClick={onBackTo2D}
            style={{
              padding: '4px 9px',
              borderRadius: 999,
              fontSize: 11.2,
              fontWeight: 500,
              border: '1px solid rgba(255, 255, 255, 0.2)',
              background: 'rgba(255, 255, 255, 0.06)',
              color: '#dbe4f0',
              cursor: 'pointer',
            }}
          >
            ← 返回曲率滑块
          </button>
        </div>
      </div>

      <svg
        viewBox="0 0 420 274"
        style={{
          width: '100%',
          height: 'auto',
          cursor: 'grab',
          touchAction: 'none',
          userSelect: 'none',
        }}
        role="img"
        aria-label="3D 地球八分仪：可由完整球体拆解为 8 个独立八分球块，展示正中赤道、北极点与三个 90 度直角"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = { x: e.clientX, y: e.clientY, yaw: yawDeg, pitch: pitchDeg };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          setYawDeg(Math.max(-78, Math.min(12, dragRef.current.yaw + dx * 0.42)));
          setPitchDeg(Math.max(-12, Math.min(46, dragRef.current.pitch + dy * 0.35)));
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
      >
        <defs>
          <linearGradient id="octantSurfaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(79, 209, 165, 0.62)" />
            <stop offset="100%" stopColor="rgba(229, 184, 105, 0.38)" />
          </linearGradient>
        </defs>

        {/* All 8 spherical octants sorted strictly back-to-front (painter's algorithm) */}
        {scene.blocks.map((block) => (
          <g key={block.id} data-testid={`octant-block-${block.id}`}>
            {/* Outer spherical shell of this 1/8 block */}
            <path
              d={block.surfacePath}
              fill={
                block.isHero
                  ? 'url(#octantSurfaceGrad)'
                  : block.sy > 0
                    ? 'rgba(38, 72, 122, 0.9)'
                    : 'rgba(20, 40, 74, 0.94)'
              }
              stroke={block.isHero ? 'rgba(255, 224, 153, 0.72)' : 'rgba(148, 184, 224, 0.32)'}
              strokeWidth={block.isHero ? 1.4 : 0.9}
            />

            {/* Visible internal planar cut cross-sections when separated */}
            {block.innerFaces.map((f) => (
              <path
                key={f.id}
                d={f.path}
                fill={
                  f.id === 'eq'
                    ? block.isHero
                      ? 'rgba(229, 184, 105, 0.34)'
                      : 'rgba(229, 184, 105, 0.22)'
                    : block.isHero
                      ? 'rgba(79, 209, 165, 0.24)'
                      : 'rgba(56, 98, 152, 0.56)'
                }
                stroke={block.isHero ? 'rgba(245, 212, 143, 0.75)' : 'rgba(148, 184, 224, 0.45)'}
                strokeWidth={block.isHero ? 1.2 : 0.9}
              />
            ))}

            {/* Boundary meridian & mid-sphere Equator arcs */}
            <path
              d={block.arcPZ}
              fill="none"
              stroke={block.isHero ? '#ffe099' : 'rgba(203, 213, 225, 0.34)'}
              strokeWidth={block.isHero ? 2.4 : 1.0}
              strokeLinecap="round"
            />
            <path
              d={block.arcPX}
              fill="none"
              stroke={block.isHero ? '#ffe099' : 'rgba(203, 213, 225, 0.34)'}
              strokeWidth={block.isHero ? 2.4 : 1.0}
              strokeLinecap="round"
            />
            <path
              d={block.arcXZ}
              fill="none"
              stroke={block.isHero ? '#4fd1a5' : 'rgba(229, 184, 105, 0.65)'}
              strokeWidth={block.isHero ? 2.8 : 1.5}
              strokeDasharray={block.isHero || explodeVal > 0.04 ? undefined : '4 3'}
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Hero 1/8 octant 90° right-angle markers & labels */}
        <path d={scene.heroRightAngleN} fill="none" stroke="#ffffff" strokeWidth="1.8" />
        <path d={scene.heroRightAngleA} fill="none" stroke="#ffffff" strokeWidth="1.8" />
        <path d={scene.heroRightAngleB} fill="none" stroke="#ffffff" strokeWidth="1.8" />

        <circle cx={scene.heroCornerN.x} cy={scene.heroCornerN.y} r="4.8" fill="#0f192d" stroke="#4fd1a5" strokeWidth="2.1" />
        <text
          x={scene.heroCornerN.x + 8}
          y={scene.heroCornerN.y - 8}
          fill="#4fd1a5"
          stroke="#0b1220"
          strokeWidth="3"
          paintOrder="stroke"
          fontSize="11.2"
          fontWeight="700"
        >
          北极点 90°
        </text>

        <circle cx={scene.heroCornerA.x} cy={scene.heroCornerA.y} r="4.8" fill="#0f192d" stroke="#4fd1a5" strokeWidth="2.1" />
        <text
          x={scene.heroCornerA.x - 8}
          y={scene.heroCornerA.y + 21}
          textAnchor="middle"
          fill="#4fd1a5"
          stroke="#0b1220"
          strokeWidth="3.2"
          paintOrder="stroke"
          fontSize="10.8"
          fontWeight="700"
        >
          赤道 90°
        </text>

        <circle cx={scene.heroCornerB.x} cy={scene.heroCornerB.y} r="4.8" fill="#0f192d" stroke="#4fd1a5" strokeWidth="2.1" />
        <text
          x={scene.heroCornerB.x + 8}
          y={scene.heroCornerB.y + 16}
          textAnchor="start"
          fill="#4fd1a5"
          stroke="#0b1220"
          strokeWidth="3.2"
          paintOrder="stroke"
          fontSize="10.8"
          fontWeight="700"
        >
          赤道 90°
        </text>

        {/* Mid-sphere Equator callout */}
        <text
          x={scene.equatorLabelPt.x - 8}
          y={scene.equatorLabelPt.y + 4}
          textAnchor="end"
          fill="#f5d48f"
          stroke="#0b1220"
          strokeWidth="3"
          paintOrder="stroke"
          fontSize="10.8"
          fontWeight="700"
        >
          赤道（球体正中）
        </text>
        <circle cx={scene.equatorLabelPt.x} cy={scene.equatorLabelPt.y} r="2.8" fill="#f5d48f" />

        {/* Hero surface readout */}
        <text
          x={scene.heroLabelPt.x}
          y={scene.heroLabelPt.y - 2}
          textAnchor="middle"
          fill="#ffffff"
          fontSize="15.5"
          fontWeight="700"
          className="mono-num"
        >
          270°
        </text>
        <text
          x={scene.heroLabelPt.x}
          y={scene.heroLabelPt.y + 12}
          textAnchor="middle"
          fill="#d6fff0"
          fontSize="9.5"
          fontWeight="600"
        >
          1/8 八分块
        </text>
      </svg>
    </div>
  );
}

export function Act4HistoryCurvature({
  visualCue,
  onInteract,
  onUnlockStamp,
  beatProgress = 0,
  isPlaying = false,
}: SceneProps) {
  const [selectedEra, setSelectedEra] = useState(0);
  const [curvature, setCurvature] = useState(0); // 0..1
  const [show3dOctant, setShow3dOctant] = useState(false);
  const [octantExploded, setOctantExploded] = useState(false);

  // 1. Reset initial visual state when entering a new beat's visualCue
  useEffect(() => {
    if (visualCue === 'history-rail') {
      setSelectedEra(0);
      setCurvature(0);
      setShow3dOctant(false);
      setOctantExploded(false);
    } else if (visualCue === 'non-euclidean') {
      // Enter 04 Non-Euclidean defaulting to 180° flat Euclidean plane with drag-slider prompt
      setSelectedEra(3);
      setCurvature(0);
      setShow3dOctant(false);
      setOctantExploded(false);
    }
  }, [visualCue]);

  // 2. While Beat a4-1 ('history-rail') is actively playing, auto-advance milestones 01 -> 02 -> 03
  useEffect(() => {
    if (visualCue === 'history-rail' && isPlaying) {
      const nextEra = computeHistoryRailEraIndex(beatProgress);
      setSelectedEra((prev) => (prev === nextEra ? prev : nextEra));
    }
  }, [visualCue, isPlaying, beatProgress]);

  const effectiveCurvature = selectedEra === 3 ? curvature : 0;
  const sphere = computeSphericalTriangleState(effectiveCurvature);
  const octantReached = selectedEra === 3 && isSphericalOctant(effectiveCurvature);
  const era = ERAS[selectedEra];
  const showCurvatureCanvas = selectedEra === 0 || selectedEra === 3;

  const { cx, cy, r: R } = CURVATURE_GLOBE;
  const { top, left, right, pathLeft, pathRight, pathBase, fillPath } =
    computeCurvatureTriangleGeometry(effectiveCurvature);

  const canvasCaption = (() => {
    if (selectedEra === 1) {
      return {
        tone: 'brass' as const,
        text: '从文字绕口令到字母公式：学会用 x 代表未知数后，一类题不再靠死背，一条公式就能解一百万道题。',
      };
    }
    if (selectedEra === 2) {
      return {
        tone: 'brass' as const,
        text: '笛卡尔用坐标把图形翻译成方程，牛顿与莱布尼茨用微积分算出每一瞬间的速度与轨道。',
      };
    }
    if (selectedEra === 4) {
      return {
        tone: 'brass' as const,
        text: '你手机里的每一条加密消息、每一次 AI 对话，背后都在飞速运转着数论、信息论与线性代数。',
      };
    }
    if (selectedEra === 0) {
      return {
        tone: 'brass' as const,
        text: '在平直纸面（欧氏平面）上，三角形的三条边严格笔直，内角和永远锁死 180°；想体验把空间弯成球面，可点击右侧「04 非欧几何与抽象结构」。',
      };
    }
    if (octantReached && show3dOctant) {
      return {
        tone: 'emerald' as const,
        text: '什么是「球面 1/8 块（地球八分块）」？把地球沿正中赤道横切一刀、再从北极竖切十字分成 8 瓣：每一瓣都是三个 90° 直角围成的 1/8 球面，内角和正好 90° × 3 = 270°！',
      };
    }
    if (octantReached) {
      return {
        tone: 'emerald' as const,
        text: '已弯到 270°（地球 1/8 球面，三个角皆成 90°）！点击下方「✦ 进入 3D 地球八分仪」可以把完整球体拆成 8 块看个明白。',
      };
    }
    if (effectiveCurvature > 0.05) {
      return {
        tone: 'brass' as const,
        text: `三个顶点紧贴在球面上，空间越弯、三角形的三条边越向外鼓，内角和已超出平面 +${sphere.excess.toFixed(0)}°。试着把滑块拖到最右（270°）！`,
      };
    }
    return {
      tone: 'brass' as const,
      text: '当前是 180° 欧氏平面（三条边严格笔直）。请向右拖动下方「空间曲率实验」滑块，把纸面弯成地球球面！',
    };
  })();

  return (
    <div className="scene-body">
      {/* Left Interactive Canvas: Synchronized Milestone Visual OR Curvature Globe / 3D Exploded Octant */}
      <div className="obs-canvas-panel" style={{ gap: 6, justifyContent: 'space-between' }}>
        {showCurvatureCanvas ? (
          octantReached && show3dOctant ? (
            <EarthOctant3DSvg
              exploded={octantExploded}
              onToggleExplode={() => {
                onInteract();
                setOctantExploded((v) => !v);
                soundEngine.playTick();
              }}
              onBackTo2D={() => {
                onInteract();
                setShow3dOctant(false);
                setOctantExploded(false);
                soundEngine.playTick();
              }}
            />
          ) : (
            <svg
              viewBox="0 0 420 286"
              style={{ width: '100%', maxWidth: 440, height: 'auto' }}
              role="img"
              aria-label={`空间曲率实验：当前三角形内角和为 ${sphere.angleSum.toFixed(0)} 度`}
            >
              <defs>
                <radialGradient id="globeGlow" cx="38%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="rgba(108, 180, 238, 0.26)" />
                  <stop offset="70%" stopColor="rgba(22, 35, 60, 0.55)" />
                  <stop offset="100%" stopColor="rgba(11, 18, 32, 0.88)" />
                </radialGradient>
              </defs>

              {/* Flat paper grid fades out as curvature rises */}
              <g opacity={1 - effectiveCurvature * 0.85}>
                <rect
                  x="56"
                  y="24"
                  width="308"
                  height="242"
                  rx="12"
                  fill="rgba(229, 184, 105, 0.04)"
                  stroke="rgba(229, 184, 105, 0.28)"
                  strokeDasharray="5 5"
                />
                {[86, 145, 204].map((y) => (
                  <line key={y} x1="56" y1={y} x2="364" y2={y} stroke="rgba(229,184,105,0.08)" />
                ))}
                {[132, 210, 288].map((x) => (
                  <line key={x} x1={x} y1="24" x2={x} y2="266" stroke="rgba(229,184,105,0.08)" />
                ))}
              </g>

              {/* Brass Celestial Sphere with TRUE mid-sphere Equator at y = cy (no pole/equator labels until 270°) */}
              <g opacity={effectiveCurvature}>
                <circle cx={cx} cy={cy} r={R} fill="url(#globeGlow)" stroke="#e5b869" strokeWidth="1.8" />
                {/* True mid-sphere Equator ring strictly across center cy */}
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx={R}
                  ry={22}
                  fill="none"
                  stroke="rgba(229, 184, 105, 0.34)"
                  strokeDasharray="5 4"
                />
                {/* Upper & lower symmetric latitude guides */}
                <ellipse
                  cx={cx}
                  cy={cy - R * 0.48}
                  rx={R * 0.88}
                  ry={15}
                  fill="none"
                  stroke="rgba(229, 184, 105, 0.16)"
                />
                <ellipse
                  cx={cx}
                  cy={cy + R * 0.48}
                  rx={R * 0.88}
                  ry={15}
                  fill="none"
                  stroke="rgba(229, 184, 105, 0.16)"
                />
                {/* Meridians converging strictly at top & bottom poles */}
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx={48}
                  ry={R}
                  fill="none"
                  stroke="rgba(229, 184, 105, 0.2)"
                />
                <line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="rgba(229, 184, 105, 0.18)" />
              </g>

              {/* Straight (k=0) / Curved Geodesic (k>0) Triangle */}
              <path
                d={fillPath}
                fill={effectiveCurvature > 0.05 ? 'rgba(79, 209, 165, 0.18)' : 'rgba(229, 184, 105, 0.14)'}
              />
              <path d={pathLeft} fill="none" stroke="#f5d48f" strokeWidth="3" strokeLinecap="round" />
              <path d={pathRight} fill="none" stroke="#f5d48f" strokeWidth="3" strokeLinecap="round" />
              <path d={pathBase} fill="none" stroke="#f5d48f" strokeWidth="3" strokeLinecap="round" />

              {/* Vertices & live angles */}
              {[
                { pt: top, dx: 0, dy: -16, label: `${sphere.vertexAngle.toFixed(0)}°` },
                { pt: left, dx: -16, dy: 22, label: `${sphere.vertexAngle.toFixed(0)}°` },
                { pt: right, dx: 16, dy: 22, label: `${sphere.vertexAngle.toFixed(0)}°` },
              ].map((v, i) => (
                <g key={i}>
                  <circle cx={v.pt.x} cy={v.pt.y} r="5.8" fill="#0f192d" stroke="#4fd1a5" strokeWidth="2.4" />
                  <text
                    x={v.pt.x + v.dx}
                    y={v.pt.y + v.dy}
                    textAnchor="middle"
                    fill="#4fd1a5"
                    fontSize="13.5"
                    fontWeight="700"
                    className="mono-num"
                  >
                    {v.label}
                  </text>
                </g>
              ))}

              {/* Center readout */}
              <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                fill="#fff"
                fontSize="22"
                fontWeight="700"
                className="mono-num"
              >
                {sphere.angleSum.toFixed(0)}°
              </text>
              <text
                x={cx}
                y={cy + 23}
                textAnchor="middle"
                fill={effectiveCurvature > 0.05 ? '#86efac' : '#e5b869'}
                fontSize="10.5"
                fontWeight="500"
              >
                {effectiveCurvature < 0.01
                  ? '欧氏平面（平行公理成立）'
                  : octantReached
                    ? '地球 1/8 球面（三个角皆成 90°！）'
                    : `弯曲空间（超出平面 +${sphere.excess.toFixed(0)}°）`}
              </text>
            </svg>
          )
        ) : selectedEra === 1 ? (
          <AlgebraMilestoneSvg />
        ) : selectedEra === 2 ? (
          <CalculusMilestoneSvg />
        ) : (
          <ModernMathMilestoneSvg />
        )}

        {/* Contextual Plain-Language Explanation Card (including Earth 1/8 spherical octant!) */}
        <div
          className={`callout-box ${canvasCaption.tone}`}
          style={{
            width: '100%',
            maxWidth: 460,
            padding: '8px 12px',
            fontSize: 12.2,
            lineHeight: 1.52,
          }}
        >
          {canvasCaption.text}
        </div>

        {/* Curvature slider only appears under milestone 04 (Non-Euclidean Geometry) */}
        {selectedEra === 3 && (
          <div style={{ width: '100%', maxWidth: 460 }}>
            {!show3dOctant && effectiveCurvature < 0.05 && (
              <div
                data-testid="slider-drag-prompt"
                style={{
                  marginBottom: 6,
                  padding: '5px 10px',
                  borderRadius: 8,
                  border: '1px solid rgba(79, 209, 165, 0.55)',
                  background: 'rgba(79, 209, 165, 0.14)',
                  color: '#a7f3d0',
                  fontSize: 12,
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                ▸ 向右拖动下方滑块：把 180° 欧氏平面弯成 270° 地球球面
              </div>
            )}

            {octantReached && !show3dOctant && (
              <div style={{ marginBottom: 6, display: 'flex', justifyContent: 'center' }}>
                <button
                  type="button"
                  data-testid="enter-3d-octant-btn"
                  className="choice-chip emerald"
                  style={{
                    padding: '6px 14px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    onInteract();
                    setShow3dOctant(true);
                    setOctantExploded(false);
                    soundEngine.playTick();
                  }}
                >
                  ✦ 进入 3D 地球八分仪（点击拆成 8 块）
                </button>
              </div>
            )}

            <div className="control-label" style={{ marginBottom: 4 }}>
              <span>空间曲率实验：平直纸面 ↔ 地球球面</span>
              <span className="mono-num" style={{ color: 'var(--emerald)', fontWeight: 700 }}>
                内角和 {sphere.angleSum.toFixed(0)}°
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(curvature * 100)}
              className="brass-slider"
              onChange={(e) => {
                onInteract();
                onUnlockStamp('curvature');
                const val = Number(e.target.value) / 100;
                const wasOctant = isSphericalOctant(curvature);
                const nowOctant = isSphericalOctant(val);
                setCurvature(val);
                if (!nowOctant) {
                  setShow3dOctant(false);
                  setOctantExploded(false);
                }
                // Play celebration chime ONCE strictly upon reaching 270° (100%)
                if (!wasOctant && nowOctant) {
                  soundEngine.playChime();
                }
              }}
            />
          </div>
        )}
      </div>

      {/* Right 5 Great Leaps Star-Rail */}
      <div className="obs-panel" style={{ gap: 12, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12, color: 'var(--brass)', letterSpacing: '0.12em' }}>
            数学史五次思维跃迁（随旁白联动，也可点击切换）
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {ERAS.map((item, idx) => {
              const active = idx === selectedEra;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    onInteract();
                    onUnlockStamp('curvature');
                    setSelectedEra(idx);
                    if (idx === 3) {
                      setCurvature(0);
                      setShow3dOctant(false);
                      setOctantExploded(false);
                    }
                    if (idx === 0) {
                      setCurvature(0);
                      setShow3dOctant(false);
                      setOctantExploded(false);
                    }
                    soundEngine.playTick();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 12px',
                    borderRadius: 10,
                    border: `1px solid ${active ? 'var(--brass)' : 'var(--border-subtle)'}`,
                    background: active ? 'rgba(229, 184, 105, 0.14)' : 'rgba(255,255,255,0.025)',
                    textAlign: 'left',
                    transition: 'all 0.18s',
                  }}
                >
                  <div>
                    <span className="mono-num" style={{ fontSize: 11.5, color: 'var(--brass)', marginRight: 8 }}>
                      0{idx + 1}
                    </span>
                    <strong style={{ fontSize: 13.5, color: active ? '#fff' : 'var(--ink-secondary)' }}>
                      {item.name}
                    </strong>
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{item.year}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="parchment-card" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#7c5b22', marginBottom: 4 }}>
            {era.year} · 代表人物：{era.hero}
          </div>
          <p className="parchment-quote" style={{ fontSize: 14 }}>
            {era.summary}
          </p>
          <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: '#0f5132' }}>
            文明回响：{era.impact}
          </div>
        </div>
      </div>
    </div>
  );
}
