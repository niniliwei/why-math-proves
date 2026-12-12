import { useEffect, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine';
import { computeRopeTriangle } from '../math/geometry';
import type { SceneProps } from './PrologueFermat';

const ROPE_SPLITS: Array<{ a: number; b: number; c: number; tag: string }> = [
  { a: 4, b: 4, c: 4, tag: '4 - 4 - 4 等边' },
  { a: 2, b: 5, c: 5, tag: '2 - 5 - 5 等腰' },
  { a: 3, b: 4, c: 5, tag: '3 - 4 - 5 经典直角！' },
  { a: 3, b: 3, c: 6, tag: '3 - 3 - 6 拉不成三角形' },
];

export function Act1NileRope({ visualCue, onInteract, onUnlockStamp }: SceneProps) {
  const [a, setA] = useState(4);
  const [b, setB] = useState(4);
  const c = 12 - a - b;
  const tri = computeRopeTriangle(a, b, c);

  useEffect(() => {
    if (visualCue === 'nile-origin') {
      setA(4);
      setB(4);
    } else if (visualCue === 'patterns') {
      setA(2);
      setB(5);
    }
  }, [visualCue]);

  const applySplit = (nextA: number, nextB: number) => {
    onInteract();
    setA(nextA);
    setB(nextB);
    const nextC = 12 - nextA - nextB;
    const nextTri = computeRopeTriangle(nextA, nextB, nextC);
    if (nextTri.isRight) {
      onUnlockStamp('rope');
      soundEngine.playProofComplete();
    } else {
      soundEngine.playTick();
    }
  };

  // Generate knot beads along each of the 3 sides
  const knotDots: Array<{ x: number; y: number; isVertex: boolean }> = [];
  if (tri.valid) {
    const [v0, v1, v2] = tri.vertices;
    const segments = [
      { from: v0, to: v2, count: a },
      { from: v2, to: v1, count: c },
      { from: v1, to: v0, count: b },
    ];
    for (const seg of segments) {
      for (let i = 0; i < seg.count; i++) {
        const t = i / seg.count;
        knotDots.push({
          x: seg.from.x + (seg.to.x - seg.from.x) * t,
          y: seg.from.y + (seg.to.y - seg.from.y) * t,
          isVertex: i === 0,
        });
      }
    }
  }

  // Right angle indicator path at rightVertexIndex
  let rightSquarePath = '';
  if (tri.valid && tri.isRight && tri.rightVertexIndex !== null) {
    const idx = tri.rightVertexIndex;
    const p = tri.vertices[idx];
    const pPrev = tri.vertices[(idx + 2) % 3];
    const pNext = tri.vertices[(idx + 1) % 3];
    const uLen = Math.hypot(pPrev.x - p.x, pPrev.y - p.y);
    const vLen = Math.hypot(pNext.x - p.x, pNext.y - p.y);
    const sz = 18;
    const ux = ((pPrev.x - p.x) / uLen) * sz;
    const uy = ((pPrev.y - p.y) / uLen) * sz;
    const vx = ((pNext.x - p.x) / vLen) * sz;
    const vy = ((pNext.y - p.y) / vLen) * sz;
    rightSquarePath = `M ${(p.x + ux).toFixed(1)} ${(p.y + uy).toFixed(1)} L ${(p.x + ux + vx).toFixed(1)} ${(p.y + uy + vy).toFixed(1)} L ${(p.x + vx).toFixed(1)} ${(p.y + vy).toFixed(1)}`;
  }

  return (
    <div className="scene-body">
      <div className="obs-canvas-panel">
        <svg
          viewBox="0 0 440 300"
          style={{ width: '100%', maxWidth: 500, height: 'auto' }}
          role="img"
          aria-label="12节绳索直角测地实验仪"
        >
          {/* Decorative surveyor compass rings */}
          <circle cx="220" cy="150" r="126" fill="none" stroke="rgba(229,184,105,0.12)" strokeDasharray="3 7" />
          <line x1="30" y1="264" x2="410" y2="264" stroke="rgba(108, 180, 238, 0.25)" strokeWidth="1.5" />
          <text x="220" y="284" textAnchor="middle" fill="rgba(108, 180, 238, 0.72)" fontSize="11.5" letterSpacing="1.6">
            12 节等距绳环 · 无量角器造直角思想实验
          </text>

          {tri.valid ? (
            <g>
              {/* Triangle interior */}
              <polygon
                points={tri.vertices.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                fill={tri.isRight ? 'rgba(79, 209, 165, 0.16)' : 'rgba(229, 184, 105, 0.1)'}
                stroke={tri.isRight ? '#4fd1a5' : '#e5b869'}
                strokeWidth="3.5"
                strokeLinejoin="round"
              />

              {/* Right angle square highlight */}
              {rightSquarePath && (
                <path
                  d={rightSquarePath}
                  fill="none"
                  stroke="#4fd1a5"
                  strokeWidth="2.4"
                />
              )}

              {/* 12 Rope Knots */}
              {knotDots.map((pt, i) => (
                <circle
                  key={i}
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.isVertex ? 6.5 : 4}
                  fill={pt.isVertex ? (tri.isRight ? '#4fd1a5' : '#f5d48f') : '#16233c'}
                  stroke={tri.isRight ? '#4fd1a5' : '#e5b869'}
                  strokeWidth={pt.isVertex ? 2.5 : 1.8}
                />
              ))}

              {/* Side length labels */}
              <text
                x={(tri.vertices[0].x + tri.vertices[2].x) / 2 - 18}
                y={(tri.vertices[0].y + tri.vertices[2].y) / 2 - 4}
                textAnchor="middle"
                fill="#f5d48f"
                fontSize="14"
                fontWeight="700"
                className="mono-num"
              >
                {a} 段
              </text>
              <text
                x={(tri.vertices[0].x + tri.vertices[1].x) / 2}
                y={(tri.vertices[0].y + tri.vertices[1].y) / 2 + 24}
                textAnchor="middle"
                fill="#f5d48f"
                fontSize="14"
                fontWeight="700"
                className="mono-num"
              >
                {b} 段
              </text>
              <text
                x={(tri.vertices[1].x + tri.vertices[2].x) / 2 + 22}
                y={(tri.vertices[1].y + tri.vertices[2].y) / 2 - 4}
                textAnchor="middle"
                fill="#f5d48f"
                fontSize="14"
                fontWeight="700"
                className="mono-num"
              >
                {c} 段
              </text>

              {/* Angle readouts near vertices */}
              {tri.vertices.map((v, idx) => {
                const isNinety = idx === tri.rightVertexIndex;
                const cx = (tri.vertices[0].x + tri.vertices[1].x + tri.vertices[2].x) / 3;
                const cy = (tri.vertices[0].y + tri.vertices[1].y + tri.vertices[2].y) / 3;
                const lx = v.x + (cx - v.x) * 0.28;
                const ly = v.y + (cy - v.y) * 0.28;
                return (
                  <text
                    key={idx}
                    x={lx}
                    y={ly + 4}
                    textAnchor="middle"
                    fill={isNinety ? '#4fd1a5' : '#c4cfe0'}
                    fontSize={isNinety ? 15 : 12}
                    fontWeight={isNinety ? 700 : 500}
                    className="mono-num"
                  >
                    {tri.anglesDeg[idx].toFixed(1)}°
                  </text>
                );
              })}
            </g>
          ) : (
            <g>
              <line x1="70" y1="150" x2="370" y2="150" stroke="#f26b5b" strokeWidth="3.5" strokeDasharray="8 6" />
              <text x="220" y="128" textAnchor="middle" fill="#ff9c90" fontSize="15" fontWeight="600">
                {a} + {b} ≤ {c}（或某边过长）——绳子被拉扁成直线，围不成三角形！
              </text>
              <text x="220" y="182" textAnchor="middle" fill="#94a3b8" fontSize="13">
                这也是你学过的「三角形两边之和必须大于第三边」
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Right Control Panel */}
      <div className="obs-panel" style={{ gap: 14, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="parchment-card" style={{ padding: '12px 15px' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#7c5b22', marginBottom: 4 }}>
              测地思想实验 · 12 节等距绳环（1880 年历史学家猜想，尚无古埃及直接史料）
            </div>
            <p className="parchment-quote" style={{ fontSize: 14 }}>
              没有量角器时，怎样仅靠一根等距打结的绳环在地上拉出精准 90° 直角？试试分配 12 段绳，找出那个神奇比例！
            </p>
          </div>

          <div>
            <div className="control-label">
              <span>左侧边 a</span>
              <span className="mono-num" style={{ color: 'var(--brass-bright)' }}>{a} 段</span>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              value={a}
              className="brass-slider"
              onChange={(e) => {
                const nextA = Number(e.target.value);
                const maxB = Math.max(1, 11 - nextA);
                applySplit(nextA, Math.min(b, maxB));
              }}
            />
          </div>

          <div>
            <div className="control-label">
              <span>底边 b</span>
              <span className="mono-num" style={{ color: 'var(--brass-bright)' }}>{b} 段</span>
            </div>
            <input
              type="range"
              min={1}
              max={Math.min(6, 11 - a)}
              value={b}
              className="brass-slider"
              onChange={(e) => applySplit(a, Number(e.target.value))}
            />
          </div>

          <div className="control-label" style={{ marginBottom: 0 }}>
            <span>剩余第三边 c = 12 - a - b</span>
            <span className="mono-num" style={{ color: 'var(--brass-bright)', fontWeight: 700 }}>
              {c} 段
            </span>
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 6 }}>快捷试拉</div>
            <div className="chip-row">
              {ROPE_SPLITS.map((sp) => (
                <button
                  key={sp.tag}
                  type="button"
                  className={`choice-chip ${a === sp.a && b === sp.b ? (sp.a === 3 && sp.b === 4 ? 'emerald' : 'active') : ''}`}
                  onClick={() => applySplit(sp.a, sp.b)}
                >
                  {sp.tag}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={`callout-box ${tri.isRight ? 'emerald' : tri.valid ? 'brass' : 'coral'}`}>
          {tri.isRight ? (
            <span>
              <strong>90.0° 黄金直角点亮！</strong>这就是著名的 <span className="mono-num">3² + 4² = 5²</span>
              （古巴比伦、古印度和古代中国都留下了明确记载）。
              但早期人们多停留在「这样拉管用」的经验——直到古希腊人追问「<strong>为什么</strong>所有直角三角形都这样」，数学才从实用手艺跃迁成严密科学。
            </span>
          ) : tri.valid ? (
            <span>
              当前三边 <span className="mono-num">{a}-{b}-{c}</span>，最大角为{' '}
              <strong className="mono-num">{Math.max(...tri.anglesDeg).toFixed(1)}°</strong>，还不是 90° 直角。继续微调看看！
            </span>
          ) : (
            <span>三边不满足「任意两边之和大于第三边」，绳环无法撑成三角形。</span>
          )}
        </div>
      </div>
    </div>
  );
}
