import { useEffect, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine';
import { checkFermat, SIMPSONS_NEAR_MISS } from '../math/fermat';
import type { StampId } from '../story/scenes';

export interface SceneProps {
  visualCue: string;
  onInteract: () => void;
  onUnlockStamp: (stamp: StampId) => void;
  freeLabMode?: boolean;
  beatProgress?: number;
  isPlaying?: boolean;
}

const PRESETS = [
  { label: '3² + 4² = 5²', a: 3, b: 4, c: 5, n: 2 },
  { label: '5² + 12² = 13²', a: 5, b: 12, c: 13, n: 2 },
  { label: '试试 n=3 (6, 8, 9)', a: 6, b: 8, c: 9, n: 3 },
  { label: '试试 n=4 (7, 9, 10)', a: 7, b: 9, c: 10, n: 4 },
];

export function PrologueFermat({ visualCue, onInteract, onUnlockStamp }: SceneProps) {
  const [n, setN] = useState(2);
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const [c, setC] = useState(5);
  const [showNearMiss, setShowNearMiss] = useState(false);

  // Sync stage visuals gently with story beats
  useEffect(() => {
    if (visualCue === 'pythagorean-compare') {
      setShowNearMiss(false);
      setN(2);
      setA(3);
      setB(4);
      setC(5);
    } else if (visualCue === 'near-miss') {
      setShowNearMiss(true);
    }
  }, [visualCue]);

  const res = checkFermat(a, b, c, n);

  const handleExponentChange = (nextN: number) => {
    onInteract();
    onUnlockStamp('fermat');
    setShowNearMiss(false);
    setN(nextN);
    const approxC = Math.max(2, Math.round(Math.pow(a ** nextN + b ** nextN, 1 / nextN)));
    setC(approxC);
    if (nextN === 2 && a * a + b * b === approxC * approxC) {
      soundEngine.playChime();
    } else {
      soundEngine.playTick();
    }
  };

  const handlePreset = (p: (typeof PRESETS)[number]) => {
    onInteract();
    onUnlockStamp('fermat');
    setShowNearMiss(false);
    setN(p.n);
    setA(p.a);
    setB(p.b);
    setC(p.c);
    if (p.n === 2) soundEngine.playChime();
    else soundEngine.playTick();
  };

  const handleRevealNearMiss = () => {
    onInteract();
    onUnlockStamp('fermat');
    setShowNearMiss(true);
    soundEngine.playParadoxAlert();
  };

  // Visual triangle scale for n=2 Pythagorean triple
  const maxSide = Math.max(a, b, 1);
  const legW = Math.max(70, (a / maxSide) * 150);
  const legH = Math.max(70, (b / maxSide) * 150);

  return (
    <div className="scene-body">
      {/* Left Visual Canvas */}
      <div className="obs-canvas-panel" style={{ gap: 14 }}>
        {/* 1637 Parchment Book Margin Card */}
        <div
          className="parchment-card"
          style={{
            width: '100%',
            maxWidth: 540,
            transform: visualCue === 'margin-note' ? 'scale(1.01)' : 'scale(1)',
            transition: 'transform 0.45s var(--ease-cinema)',
          }}
        >
          <p className="parchment-quote">
            「不可能把一个立方数分成两个立方数之和，也不可能把一个四次幂分成两个四次幂之和……
            <strong>我发现了这个命题绝妙的证明，可惜这里书页空白太小，写不下。</strong>」
          </p>
          <div className="parchment-meta">
            —— 皮埃尔·德·费马（约 1637 年，学界亦考证或写于 1630 年前后 · 写于丢番图《算术》页边空白）
          </div>
        </div>

        {/* Dynamic Mathematical Display */}
        {showNearMiss ? (
          <div
            style={{
              width: '100%',
              maxWidth: 540,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div className="callout-box coral">
              <div style={{ fontSize: 12, letterSpacing: '0.1em', opacity: 0.85, marginBottom: 4 }}>
                最著名的「辛普森恶作剧假解」（十位计算器会被直接骗倒！）
              </div>
              <div
                className="mono-num"
                style={{ fontSize: 'clamp(17px, 2vw, 23px)', fontWeight: 700, color: '#fff' }}
              >
                3987¹² + 4365¹² <span style={{ color: 'var(--coral)' }}>≠</span> 4472¹²
              </div>
              <div style={{ marginTop: 8, fontSize: 13, color: '#ffd9d4' }}>
                十位计算器算 12 次方根会显示 <span className="mono-num">4472.000000</span>（真实值约{' '}
                <span className="mono-num">4472.000000007059…</span>），看起来完全相等；
                但真实整数差值为：
              </div>
              <div
                className="mono-num"
                style={{
                  marginTop: 6,
                  padding: '6px 10px',
                  borderRadius: 8,
                  background: 'rgba(11, 18, 32, 0.55)',
                  fontSize: 12.5,
                  wordBreak: 'break-all',
                  color: '#ffb4aa',
                }}
              >
                +{SIMPSONS_NEAR_MISS.diff.toString()}
              </div>
            </div>

            <div className="callout-box emerald">
              <strong>三秒逻辑拆穿（根本不用算 12 次方！）：</strong>
              <div style={{ marginTop: 4 }}>
                • <span className="mono-num">3987</span>（各位和 27）和{' '}
                <span className="mono-num">4365</span>（各位和 18）都能被 <strong>3 整除</strong> →
                左边必然是 3 的倍数；
                <br />• <span className="mono-num">4472</span>（各位和 17）<strong>不能被 3 整除</strong> →
                右边绝不是 3 的倍数！
                <br />• <strong>一条简单逻辑，瞬间碾压十亿次蛮力计算。</strong>
              </div>
            </div>
          </div>
        ) : (
          <svg
            viewBox="0 0 460 220"
            style={{ width: '100%', maxWidth: 460, height: 'auto', overflow: 'visible' }}
            role="img"
            aria-label="费马方程与几何可视化"
          >
            {/* Subtle astrolabe halo */}
            <circle
              cx="230"
              cy="112"
              r="96"
              fill="none"
              stroke="rgba(229, 184, 105, 0.16)"
              strokeDasharray="4 6"
            />
            {n === 2 ? (
              <g transform={`translate(${230 - legW / 2}, ${188 - legH})`}>
                {/* Right triangle */}
                <polygon
                  points={`0,${legH} ${legW},${legH} 0,0`}
                  fill={res.isExact ? 'rgba(79, 209, 165, 0.18)' : 'rgba(229, 184, 105, 0.1)'}
                  stroke={res.isExact ? '#4fd1a5' : '#e5b869'}
                  strokeWidth="2.5"
                />
                {/* Right angle square */}
                <path
                  d={`M 0 ${legH - 16} L 16 ${legH - 16} L 16 ${legH}`}
                  fill="none"
                  stroke={res.isExact ? '#4fd1a5' : '#e5b869'}
                  strokeWidth="1.8"
                />
                <text
                  x={-16}
                  y={legH / 2 + 4}
                  textAnchor="end"
                  fill="#f5d48f"
                  fontSize="14"
                  className="mono-num"
                >
                  b={b}
                </text>
                <text
                  x={legW / 2}
                  y={legH + 22}
                  textAnchor="middle"
                  fill="#f5d48f"
                  fontSize="14"
                  className="mono-num"
                >
                  a={a}
                </text>
                <text
                  x={legW / 2 + 16}
                  y={legH / 2 - 8}
                  fill={res.isExact ? '#4fd1a5' : '#f26b5b'}
                  fontSize="14"
                  fontWeight="700"
                  className="mono-num"
                >
                  c={c} {res.isExact ? '✓' : '✗'}
                </text>
              </g>
            ) : (
              <g>
                {/* High-dimension power bars comparing a^n + b^n vs c^n */}
                <text
                  x="230"
                  y="44"
                  textAnchor="middle"
                  fill="#e5b869"
                  fontSize="13"
                  letterSpacing="1.5"
                >
                  当指数 n = {n} 时（三维及以上幂次）
                </text>
                <rect
                  x="60"
                  y="74"
                  width="340"
                  height="32"
                  rx="8"
                  fill="rgba(229, 184, 105, 0.18)"
                  stroke="#e5b869"
                  strokeWidth="1.5"
                />
                <text
                  x="230"
                  y="95"
                  textAnchor="middle"
                  fill="#fff7e6"
                  fontSize="14"
                  className="mono-num"
                >
                  {a}^{n} + {b}^{n} = {res.left.toString()}
                </text>

                <rect
                  x="60"
                  y="126"
                  width="340"
                  height="32"
                  rx="8"
                  fill="rgba(242, 107, 91, 0.16)"
                  stroke="#f26b5b"
                  strokeWidth="1.5"
                />
                <text
                  x="230"
                  y="147"
                  textAnchor="middle"
                  fill="#ffd7d2"
                  fontSize="14"
                  className="mono-num"
                >
                  {c}^{n} = {res.right.toString()}
                </text>

                <text
                  x="230"
                  y="188"
                  textAnchor="middle"
                  fill="#f26b5b"
                  fontSize="13.5"
                  fontWeight="600"
                  className="mono-num"
                >
                  永远差一点点：差值 = {res.diff > 0n ? `+${res.diff}` : res.diff.toString()}
                </text>
              </g>
            )}
          </svg>
        )}
      </div>

      {/* Right Interactive Controls */}
      <div className="obs-panel" style={{ gap: 14, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--brass)', letterSpacing: '0.12em', marginBottom: 6 }}>
              费马指数验算台 · aⁿ + bⁿ ≟ cⁿ
            </div>
            <div className="chip-row">
              {[2, 3, 4, 5].map((exp) => (
                <button
                  key={exp}
                  type="button"
                  className={`choice-chip mono-num ${!showNearMiss && n === exp ? 'active' : ''}`}
                  onClick={() => handleExponentChange(exp)}
                >
                  n = {exp}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <div className="control-label">
                <span>整数 a</span>
                <span className="mono-num" style={{ color: 'var(--brass-bright)' }}>{a}</span>
              </div>
              <input
                type="range"
                min={1}
                max={15}
                value={a}
                className="brass-slider"
                onChange={(e) => {
                  onInteract();
                  onUnlockStamp('fermat');
                  setShowNearMiss(false);
                  const nextA = Number(e.target.value);
                  setA(nextA);
                  setC(Math.max(2, Math.round(Math.pow(nextA ** n + b ** n, 1 / n))));
                }}
              />
            </div>

            <div>
              <div className="control-label">
                <span>整数 b</span>
                <span className="mono-num" style={{ color: 'var(--brass-bright)' }}>{b}</span>
              </div>
              <input
                type="range"
                min={1}
                max={15}
                value={b}
                className="brass-slider"
                onChange={(e) => {
                  onInteract();
                  onUnlockStamp('fermat');
                  setShowNearMiss(false);
                  const nextB = Number(e.target.value);
                  setB(nextB);
                  setC(Math.max(2, Math.round(Math.pow(a ** n + nextB ** n, 1 / n))));
                }}
              />
            </div>

            <div>
              <div className="control-label">
                <span>目标整数 c</span>
                <span className="mono-num" style={{ color: 'var(--brass-bright)' }}>{c}</span>
              </div>
              <input
                type="range"
                min={2}
                max={22}
                value={c}
                className="brass-slider"
                onChange={(e) => {
                  onInteract();
                  onUnlockStamp('fermat');
                  setShowNearMiss(false);
                  setC(Number(e.target.value));
                }}
              />
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 6 }}>快捷预设</div>
            <div className="chip-row">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="choice-chip mono-num"
                  onClick={() => handlePreset(p)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className={`callout-box ${res.isExact && !showNearMiss ? 'emerald' : 'brass'}`}>
            {showNearMiss ? (
              <span>
                这就是为什么不能光靠计算器试数：<strong>10 位精度的近似相等，在逻辑面前一击即破。</strong>
              </span>
            ) : res.isExact ? (
              <span>
                <strong className="mono-num">
                  {a}^{n} + {b}^{n} = {c}^{n} = {res.right.toString()}
                </strong>{' '}
                完美成立！当 n=2 时，勾股数有无穷多组。
              </span>
            ) : (
              <span>
                <strong className="mono-num">
                  {a}^{n} + {b}^{n} = {res.left.toString()} ≠ {res.right.toString()}
                </strong>
                。{n >= 3 ? '这一组不相等。费马断言 n ≥ 3 时永远没有正整数解（直到 1995 年才被彻底证明），但光靠试数永远试不完——怎么才能把「没找到」变成「绝对不存在」？' : '微调一下 c，或者点上面的勾股预设试试！'}
              </span>
            )}
          </div>

          <button
            type="button"
            className="btn-ghost-brass"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleRevealNearMiss}
          >
            {showNearMiss ? '已展开：3987¹² + 4365¹² 假解揭秘' : '揭秘最会骗人的假解：3987¹² + 4365¹² ≟ 4472¹²'}
          </button>
        </div>
      </div>
    </div>
  );
}
