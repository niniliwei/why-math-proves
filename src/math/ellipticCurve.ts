import type { Point2D } from './moserCircle';

/**
 * Exact real elliptic curve y^2 = x^3 + A*x + B used for the Act 5 ECC visual.
 * Chosen so that:
 * 1) 4A^3 + 27B^2 > 0 (smooth single-component curve with classic wave silhouette)
 * 2) Consecutive scalar multiples P, 2P, 3P, 4P, 5P all stay well-separated
 *    inside a clean viewing window and satisfy the exact chord-and-reflection law.
 */
export const ECC_A = -3;
export const ECC_B = 2.5;
export const ECC_BASE_X = 0.8;

export interface EllipticHop {
  k: number; // 1 for P, 2 for 2P, ..., 5 for 5P
  label: string;
  shortLabel: string;
  point: Point2D; // Mathematical (x, y) strictly on y^2 = x^3 + Ax + B
  /** Third intersection on the curve before reflecting across y = 0 (null for k=1) */
  hit: Point2D | null;
  /** Whether the line used to reach this point is a tangent (P+P) or secant ((k-1)P + P) */
  isTangent: boolean;
  /** Slope of the tangent/secant line (null for k=1) */
  slope: number | null;
}

export function evalEllipticRhs(x: number): number {
  return x * x * x + ECC_A * x + ECC_B;
}

/**
 * Finds the unique real root of x^3 + A*x + B = 0 via Newton-Raphson.
 */
export function findEllipticRealRoot(): number {
  let x = -2.0;
  for (let i = 0; i < 30; i++) {
    const f = evalEllipticRhs(x);
    const df = 3 * x * x + ECC_A;
    x -= f / df;
  }
  return x;
}

/**
 * Exact chord-and-tangent elliptic curve addition on y^2 = x^3 + A*x + B.
 */
export function addEllipticPoints(p: Point2D, q: Point2D): {
  sum: Point2D;
  hit: Point2D;
  slope: number;
  isTangent: boolean;
} {
  const isTangent = Math.abs(p.x - q.x) < 1e-9 && Math.abs(p.y - q.y) < 1e-9;
  const slope = isTangent
    ? (3 * p.x * p.x + ECC_A) / (2 * p.y)
    : (q.y - p.y) / (q.x - p.x);
  const rx = slope * slope - p.x - q.x;
  const hitY = p.y + slope * (rx - p.x);
  return {
    sum: { x: rx, y: -hitY },
    hit: { x: rx, y: hitY },
    slope,
    isTangent,
  };
}

/**
 * Computes P, 2P, 3P, 4P, 5P with exact intersection points for the ECC demo.
 */
export function computeEllipticHops(count = 5): EllipticHop[] {
  const basePoint: Point2D = {
    x: ECC_BASE_X,
    y: Math.sqrt(evalEllipticRhs(ECC_BASE_X)),
  };
  const hops: EllipticHop[] = [
    {
      k: 1,
      label: '起点 P',
      shortLabel: 'P',
      point: basePoint,
      hit: null,
      isTangent: false,
      slope: null,
    },
  ];
  for (let k = 2; k <= count; k++) {
    const prev = hops[hops.length - 1].point;
    const { sum, hit, slope, isTangent } = addEllipticPoints(prev, basePoint);
    hops.push({
      k,
      label: k === count ? `公钥 ${k}P` : `${k}P`,
      shortLabel: `${k}P`,
      point: sum,
      hit,
      isTangent,
      slope,
    });
  }
  return hops;
}

export interface EccViewport {
  width: number;
  height: number;
  xMin: number;
  xMax: number;
  yAbsMax: number;
  padX: number;
  padY: number;
}

export const DEFAULT_ECC_VIEWPORT: EccViewport = {
  width: 500,
  height: 255,
  xMin: -2.35,
  xMax: 2.95,
  yAbsMax: 4.15,
  padX: 32,
  padY: 26,
};

export function projectEccPoint(pt: Point2D, vp: EccViewport = DEFAULT_ECC_VIEWPORT): Point2D {
  const usableW = vp.width - vp.padX * 2;
  const usableH = vp.height - vp.padY * 2;
  const sx = vp.padX + ((pt.x - vp.xMin) / (vp.xMax - vp.xMin)) * usableW;
  const sy = vp.height / 2 - (pt.y / vp.yAbsMax) * (usableH / 2);
  return { x: sx, y: sy };
}

/**
 * Generates a single smooth, closed-at-nose SVG path for y^2 = x^3 + Ax + B
 * by sampling densely near the vertical tangent nose (xRoot, 0).
 */
export function buildEllipticCurveSvgPath(
  vp: EccViewport = DEFAULT_ECC_VIEWPORT,
  samples = 140,
): string {
  const xRoot = findEllipticRealRoot();
  const xEnd = vp.xMax;
  const upper: Point2D[] = [];
  const lower: Point2D[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    // Quadratic clustering near xRoot gives crisp curve around vertical tangent
    const x = xRoot + (xEnd - xRoot) * (t * t);
    const rhs = Math.max(0, evalEllipticRhs(x));
    const y = Math.sqrt(rhs);
    if (y > vp.yAbsMax) break;
    upper.push(projectEccPoint({ x, y }, vp));
    if (i > 0) {
      lower.push(projectEccPoint({ x, y: -y }, vp));
    }
  }

  // Trace from bottom-right -> around the nose (xRoot, 0) -> top-right
  const ordered = [...lower.reverse(), ...upper];
  return ordered
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(' ');
}
