import { useEffect, useMemo, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine';
import { computeMoserCircle } from '../math/moserCircle';
import { EULER_FERMAT_REFUTATION } from '../math/fermat';
import type { SceneProps } from './PrologueFermat';

const REGION_PALETTE = [
  'rgba(229, 184, 105, 0.16)',
  'rgba(79, 209, 165, 0.15)',
  'rgba(108, 180, 238, 0.16)',
  'rgba(245, 212, 143, 0.12)',
];

export function Act2CircleParadox({ visualCue, onInteract, onUnlockStamp }: SceneProps) {
  const [n, setN] = useState(1);
  const [guess, setGuess] = useState<number | null>(null);
  const [revealed6, setRevealed6] = useState(false);
  const [showEuler, setShowEuler] = useState(false);

  useEffect(() => {
    if (visualCue === 'moser-intro') {
      setN(3);
      setRevealed6(false);
      setGuess(null);
      setShowEuler(false);
    } else if (visualCue === 'moser-interactive') {
      if (n < 4) setN(5);
    } else if (visualCue === 'moser-euler') {
      setN(6);
      setRevealed6(true);
      setShowEuler(true);
    }
  }, [visualCue]);

  const moser = useMemo(() => computeMoserCircle(n, 220, 215, 174), [n]);

  const handleSetPoints = (targetN: number) => {
    onInteract();
    if (targetN === 6 && !revealed6) {
      // Prompt guess first if coming from <=5
      setN(5);
      soundEngine.playTick();
      return;
    }
    setN(targetN);
    soundEngine.playTick();
  };

  const handlePredictAndReveal = (choice: number) => {
    onInteract();
    onUnlockStamp('moser');
    setGuess(choice);
    setRevealed6(true);
    setN(6);
    if (choice === 31) {
      soundEngine.playProofComplete();
    } else {
      soundEngine.playParadoxAlert();
    }
  };

  return (
    <div className="scene-body">
      {/* Left Real Planar-Face Circle Canvas */}
      <div className="obs-canvas-panel" style={{ gap: 6 }}>
        <svg
          viewBox="0 0 440 430"
          style={{ width: '100%', maxWidth: 420, height: 'auto' }}
          role="img"
          aria-label={`莫泽圆分割实验：${n}个点分成${moser.faces.length}块区域`}
        >
          {/* Outer circle aura */}
          <circle
            cx="220"
            cy="215"
            r="186"
            fill="none"
            stroke={n === 6 ? 'rgba(242, 107, 91, 0.36)' : 'rgba(229, 184, 105, 0.18)'}
            strokeDasharray="4 6"
          />

          {/* Real geometrically enumerated regions! */}
          {moser.faces.map((face, idx) => (
            <g key={`${n}-${face.id}`}>
              <path
                d={face.svgPath}
                fill={
                  n === 6 && face.id === 31
                    ? 'rgba(242, 107, 91, 0.34)'
                    : REGION_PALETTE[idx % REGION_PALETTE.length]
                }
                stroke="rgba(229, 184, 105, 0.48)"
                strokeWidth={n === 6 ? 1.15 : 1.6}
              />
              <text
                x={face.labelPos.x}
                y={face.labelPos.y + 3.5}
                textAnchor="middle"
                fill={n === 6 && face.id === 31 ? '#ffd7d2' : '#f5f7fb'}
                fontSize={n >= 6 ? 9.5 : n === 5 ? 11.5 : 14}
                fontWeight={n === 6 && face.id === 31 ? 700 : 600}
                className="mono-num"
                style={{ pointerEvents: 'none' }}
              >
                {face.id}
              </text>
            </g>
          ))}

          {/* Outer circle rim */}
          <circle
            cx="220"
            cy="215"
            r="174"
            fill="none"
            stroke={n === 6 ? '#f26b5b' : '#e5b869'}
            strokeWidth="2.8"
          />

          {/* Interior intersection sparks */}
          {moser.intersections.map((pt, i) => (
            <circle
              key={`int-${i}`}
              cx={pt.x}
              cy={pt.y}
              r={2.1}
              fill="#f5d48f"
              opacity={0.75}
            />
          ))}

          {/* Boundary points 1..n */}
          {moser.points.map((pt, i) => (
            <g key={`pt-${i}`}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={10.5}
                fill={i === 5 ? '#f26b5b' : '#0f192d'}
                stroke={i === 5 ? '#ffd7d2' : '#f5d48f'}
                strokeWidth="2.2"
              />
              <text
                x={pt.x}
                y={pt.y + 4}
                textAnchor="middle"
                fill={i === 5 ? '#fff' : '#f5d48f'}
                fontSize="11"
                fontWeight="700"
                className="mono-num"
              >
                {i + 1}
              </text>
            </g>
          ))}
        </svg>

        <div className="mono-num" style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
          圆周点数 <strong style={{ color: 'var(--brass-bright)' }}>{n}</strong> · 真实切出区域：
          <strong
            style={{
              fontSize: 17,
              color: n === 6 ? 'var(--coral)' : 'var(--emerald)',
              marginLeft: 4,
            }}
          >
            {moser.faces.length} 块
          </strong>
        </div>
      </div>

      {/* Right Discovery Panel */}
      <div className="obs-panel" style={{ gap: 14, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12, color: 'var(--brass)', letterSpacing: '0.12em' }}>
            莫泽圆分割实验室 · 序列观察表
          </div>

          {/* Sequence cards 1..6 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(6, 1fr)',
              gap: 6,
            }}
          >
            {[1, 2, 3, 4, 5, 6].map((k) => {
              const vals = [1, 2, 4, 8, 16, 31];
              const isHidden6 = k === 6 && !revealed6;
              const isActive = n === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleSetPoints(k)}
                  style={{
                    padding: '8px 4px',
                    borderRadius: 10,
                    border: `1px solid ${
                      k === 6 && revealed6
                        ? 'var(--coral)'
                        : isActive
                          ? 'var(--brass)'
                          : 'var(--border-subtle)'
                    }`,
                    background:
                      k === 6 && revealed6
                        ? 'rgba(242, 107, 91, 0.16)'
                        : isActive
                          ? 'rgba(229, 184, 105, 0.16)'
                          : 'rgba(255,255,255,0.03)',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{k} 点</div>
                  <div
                    className="mono-num"
                    style={{
                      fontSize: 18,
                      fontWeight: 700,
                      color:
                        k === 6 && revealed6
                          ? '#ff9c90'
                          : isHidden6
                            ? 'var(--brass)'
                            : 'var(--ink-primary)',
                    }}
                  >
                    {isHidden6 ? '?' : vals[k - 1]}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Step buttons before revealing 6 */}
          {!revealed6 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {n < 5 ? (
                <button
                  type="button"
                  className="btn-primary-brass"
                  style={{ justifyContent: 'center' }}
                  onClick={() => handleSetPoints(n + 1)}
                >
                  加第 {n + 1} 个点（当前 {moser.faces.length} 块）
                </button>
              ) : (
                <div className="callout-box brass">
                  <div style={{ fontWeight: 700, marginBottom: 8 }}>
                    前 5 个点完美翻倍：1 → 2 → 4 → 8 → 16！
                    <br />
                    你猜第 6 个点落下，圆最多会被分成几块？
                  </div>
                  <div className="chip-row">
                    {[32, 31, 30].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className="btn-primary-brass mono-num"
                        style={{ padding: '8px 18px', fontSize: 14 }}
                        onClick={() => handlePredictAndReveal(opt)}
                      >
                        我猜 {opt} 块！
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="callout-box coral">
              <strong>
                {guess === 31
                  ? '哇，你没上当！确实不是 32，而是 31 块！'
                  : '直觉翻车现场！不是 32，左图每一块都编了号，整整齐齐只有 31 块！'}
              </strong>
              <div style={{ marginTop: 6, fontSize: 13 }}>
                真实公式是四次多项式{' '}
                <span className="mono-num">C(n,4) + C(n,2) + 1</span>，恰好在前 5 项和{' '}
                <span className="mono-num">2^(n-1)</span> 完全重合，直到第 6 项才突然分道扬镳！
              </div>
            </div>
          )}

          {/* Euler Fermat prime bonus card */}
          <div>
            <button
              type="button"
              className="choice-chip"
              onClick={() => {
                onInteract();
                setShowEuler((v) => !v);
                soundEngine.playTick();
              }}
            >
              {showEuler ? '收起彩蛋：费马自己也翻过车' : '点开彩蛋：连大数学家费马自己也猜错过！'}
            </button>

            {showEuler && (
              <div className="parchment-card" style={{ marginTop: 8, padding: '12px 14px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#9a3412', marginBottom: 4 }}>
                  1640 年费马猜想 → 1732 年欧拉反例击碎
                </div>
                <p className="parchment-quote" style={{ fontSize: 13.5 }}>
                  费马验算 <span className="mono-num">2^(2ⁿ) + 1</span> 的前 5 项（
                  <span className="mono-num">3, 5, 17, 257, 65537</span>）全是素数，便猜它永远是素数。
                  九十二年后欧拉直接劈开第 6 项：
                  <strong className="mono-num">
                    {' '}
                    {EULER_FERMAT_REFUTATION.value.toString()} ={' '}
                    {EULER_FERMAT_REFUTATION.factorA.toString()} ×{' '}
                    {EULER_FERMAT_REFUTATION.factorB.toString()}
                  </strong>
                  ！
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="callout-box emerald">
          <strong>核心顿悟：</strong>试对 100 万次依然只能叫「猜想」，只要藏着 1 个反例就会瞬间崩塌。
          <strong>只有严密的逻辑证明，才能在前提公理成立时跨过无穷，给出牢不可破的确定性。</strong>
        </div>
      </div>
    </div>
  );
}
