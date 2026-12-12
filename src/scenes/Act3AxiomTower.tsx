import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/SoundEngine';
import { buildAngleSectorPath, computeTriangleAngles } from '../math/geometry';
import type { Point2D } from '../math/moserCircle';
import type { SceneProps } from './PrologueFermat';

const INITIAL_TRI: [Point2D, Point2D, Point2D] = [
  { x: 205, y: 74 },
  { x: 88, y: 244 },
  { x: 356, y: 244 },
];

export function Act3AxiomTower({ visualCue, onInteract, onUnlockStamp }: SceneProps) {
  const [pts, setPts] = useState<[Point2D, Point2D, Point2D]>(INITIAL_TRI);
  const [step, setStep] = useState(0); // 0..3 axiom proof steps
  const [morphing, setMorphing] = useState(false);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (visualCue === 'euclid-pyramid') {
      setStep(0);
      setMorphing(false);
    } else if (visualCue === 'axiom-layers') {
      setStep(1);
    }
  }, [visualCue]);

  // Continuous infinite-deformation stress test animation
  useEffect(() => {
    if (!morphing) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      setPts([
        { x: 220 + Math.sin(t * 1.35) * 105, y: 84 + Math.cos(t * 1.1) * 30 },
        { x: 94 + Math.cos(t * 0.9) * 32, y: 242 + Math.sin(t * 1.2) * 18 },
        { x: 350 + Math.sin(t * 0.85) * 34, y: 242 - Math.cos(t * 1.05) * 18 },
      ]);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [morphing]);

  const [A, B, C] = pts;
  const angles = computeTriangleAngles(A, B, C);

  // Parallel line through A parallel to BC
  const bcDx = C.x - B.x;
  const bcDy = C.y - B.y;
  const bcLen = Math.hypot(bcDx, bcDy) || 1;
  const ux = bcDx / bcLen;
  const uy = bcDy / bcLen;
  const pLeft: Point2D = { x: A.x - ux * 155, y: A.y - uy * 155 };
  const pRight: Point2D = { x: A.x + ux * 155, y: A.y + uy * 155 };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingIdx === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 440;
    const y = ((e.clientY - rect.top) / rect.height) * 300;
    const clampedX = Math.max(46, Math.min(394, x));
    const clampedY = Math.max(42, Math.min(266, y));

    setPts((prev) => {
      const next: [Point2D, Point2D, Point2D] = [...prev] as [Point2D, Point2D, Point2D];
      next[draggingIdx] = { x: clampedX, y: clampedY };
      // Guard against collinear collapse
      const area2 = Math.abs(
        (next[1].x - next[0].x) * (next[2].y - next[0].y) -
          (next[2].x - next[0].x) * (next[1].y - next[0].y),
      );
      return area2 > 2200 ? next : prev;
    });
  };

  const toggleProofStep = (targetStep: number) => {
    onInteract();
    setStep(targetStep);
    if (targetStep === 3) {
      onUnlockStamp('triangle');
      soundEngine.playProofComplete();
    } else {
      soundEngine.playChime();
    }
  };

  return (
    <div className="scene-body">
      {/* Left Interactive Triangle Proof Canvas */}
      <div className="obs-canvas-panel" style={{ gap: 8 }}>
        <svg
          ref={svgRef}
          viewBox="0 0 440 300"
          style={{ width: '100%', maxWidth: 500, height: 'auto', touchAction: 'none' }}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingIdx(null)}
          onPointerLeave={() => setDraggingIdx(null)}
          role="img"
          aria-label="可拖拽三角形内角和180度公理证明画布"
        >
          {/* Step 1: Parallel line through A */}
          {step >= 1 && (
            <g>
              <line
                x1={pLeft.x}
                y1={pLeft.y}
                x2={pRight.x}
                y2={pRight.y}
                stroke="#e5b869"
                strokeWidth="2.2"
                strokeDasharray="6 4"
              />
              <text
                x={pRight.x - 10}
                y={pRight.y - 10}
                textAnchor="end"
                fill="#e5b869"
                fontSize="11.5"
              >
                辅助平行线 l ∥ BC
              </text>
            </g>
          )}

          {/* Angle sectors */}
          {/* Interior angle A (gold) */}
          <path
            d={buildAngleSectorPath(A, B, C, 30)}
            fill="rgba(229, 184, 105, 0.32)"
            stroke="#e5b869"
            strokeWidth="1.5"
          />
          {/* Interior angle B (emerald) */}
          <path
            d={buildAngleSectorPath(B, A, C, 30)}
            fill="rgba(79, 209, 165, 0.34)"
            stroke="#4fd1a5"
            strokeWidth="1.5"
          />
          {/* Interior angle C (coral) */}
          <path
            d={buildAngleSectorPath(C, A, B, 30)}
            fill="rgba(242, 107, 91, 0.34)"
            stroke="#f26b5b"
            strokeWidth="1.5"
          />

          {/* Step 2: Alternate interior angles at A */}
          {step >= 2 && (
            <g>
              <path
                d={buildAngleSectorPath(A, pLeft, B, 30)}
                fill="rgba(79, 209, 165, 0.44)"
                stroke="#4fd1a5"
                strokeWidth="1.8"
              />
              <path
                d={buildAngleSectorPath(A, C, pRight, 30)}
                fill="rgba(242, 107, 91, 0.44)"
                stroke="#f26b5b"
                strokeWidth="1.8"
              />
            </g>
          )}

          {/* Step 3: 180° Straight-angle halo at A */}
          {step >= 3 && (
            <path
              d={buildAngleSectorPath(A, pLeft, pRight, 38)}
              fill="none"
              stroke="#4fd1a5"
              strokeWidth="2.5"
              strokeDasharray="4 3"
            />
          )}

          {/* Triangle edges */}
          <polygon
            points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`}
            fill="rgba(229, 184, 105, 0.06)"
            stroke="#f5f7fb"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Draggable vertices A, B, C */}
          {[
            { pt: A, label: 'A', color: '#e5b869', ang: angles.angleA, dy: -16 },
            { pt: B, label: 'B', color: '#4fd1a5', ang: angles.angleB, dy: 22 },
            { pt: C, label: 'C', color: '#f26b5b', ang: angles.angleC, dy: 22 },
          ].map((v, idx) => (
            <g
              key={v.label}
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onInteract();
                setMorphing(false);
                setDraggingIdx(idx);
              }}
            >
              <circle cx={v.pt.x} cy={v.pt.y} r="16" fill="transparent" />
              <circle
                cx={v.pt.x}
                cy={v.pt.y}
                r="7.5"
                fill="#0f192d"
                stroke={v.color}
                strokeWidth="2.6"
              />
              <text
                x={v.pt.x}
                y={v.pt.y + v.dy}
                textAnchor="middle"
                fill={v.color}
                fontSize="12.5"
                fontWeight="700"
                className="mono-num"
              >
                {v.label} {v.ang.toFixed(1)}°
              </text>
            </g>
          ))}
        </svg>

        <div className="mono-num" style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
          <span style={{ color: '#e5b869' }}>∠A ({angles.angleA.toFixed(1)}°)</span> +{' '}
          <span style={{ color: '#4fd1a5' }}>∠B ({angles.angleB.toFixed(1)}°)</span> +{' '}
          <span style={{ color: '#f26b5b' }}>∠C ({angles.angleC.toFixed(1)}°)</span> ={' '}
          <strong style={{ color: 'var(--emerald)', fontSize: 16 }}>
            {angles.sum.toFixed(1)}°
          </strong>
        </div>
      </div>

      {/* Right Axiom Building Blocks */}
      <div className="obs-panel" style={{ gap: 12, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12, color: 'var(--brass)', letterSpacing: '0.12em' }}>
            八上「定义与命题」实战：用基本事实（公理）搭起证明链
          </div>

          {[
            {
              s: 1,
              tag: '地基 1 · 平行基本事实（公理）',
              title: '过顶点 A 作底边 BC 的平行线 l',
              desc: '不需要测量角度——只要在平面上，过直线外一点必存在唯一平行线。',
            },
            {
              s: 2,
              tag: '定理 2 · 平行线性质',
              title: '两直线平行，内错角相等',
              desc: '翡翠青 ∠B 和珊瑚红 ∠C 瞬间被“瞬移”到了顶点 A 的左右两侧！',
            },
            {
              s: 3,
              tag: '定义 3 · 平角定义',
              title: '三块角无缝拼成 180° 平角',
              desc: '无论三角形怎么拉扯变形，∠A + ∠B + ∠C 恒等于 180°——一次性锁死无穷多个三角形！',
            },
          ].map((block) => {
            const active = step >= block.s;
            return (
              <button
                key={block.s}
                type="button"
                onClick={() => toggleProofStep(block.s)}
                style={{
                  textAlign: 'left',
                  padding: '11px 14px',
                  borderRadius: 12,
                  border: `1px solid ${active ? 'var(--emerald)' : 'var(--border-subtle)'}`,
                  background: active ? 'rgba(79, 209, 165, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                  transition: 'all 0.22s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: active ? 'var(--emerald)' : 'var(--brass)',
                    }}
                  >
                    {block.tag}
                  </span>
                  <span className="mono-num" style={{ fontSize: 11.5, color: active ? 'var(--emerald)' : 'var(--ink-muted)' }}>
                    {active ? '已点亮 ✓' : '点击拼装'}
                  </span>
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, marginTop: 3, color: 'var(--ink-primary)' }}>
                  {block.title}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 3, lineHeight: 1.5 }}>
                  {block.desc}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className={morphing ? 'btn-ghost-brass' : 'btn-primary-brass'}
            style={{ flex: 1, justifyContent: 'center', padding: '10px 16px', fontSize: 13.5 }}
            onClick={() => {
              onInteract();
              if (step < 3) setStep(3);
              onUnlockStamp('triangle');
              setMorphing((m) => !m);
              soundEngine.playChime();
            }}
          >
            {morphing ? '停止无限变形测试' : '启动「无限变形」压力测试'}
          </button>
          <button
            type="button"
            className="choice-chip"
            onClick={() => {
              onInteract();
              setMorphing(false);
              setPts(INITIAL_TRI);
              setStep(0);
            }}
          >
            重置
          </button>
        </div>
      </div>
    </div>
  );
}
