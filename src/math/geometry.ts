import type { Point2D } from './moserCircle';

export interface RopeTriangle {
  a: number;
  b: number;
  c: number;
  valid: boolean;
  isRight: boolean;
  rightVertexIndex: number | null;
  vertices: [Point2D, Point2D, Point2D];
  anglesDeg: [number, number, number];
}

/**
 * Given three integer side lengths summing to 12 (Egyptian 12-knot rope),
 * computes triangle coordinates on a 440x300 SVG stage and checks for a 90° right angle.
 */
export function computeRopeTriangle(a: number, b: number, c: number): RopeTriangle {
  const valid = a > 0 && b > 0 && c > 0 && a + b > c && a + c > b && b + c > a;
  if (!valid) {
    return {
      a,
      b,
      c,
      valid: false,
      isRight: false,
      rightVertexIndex: null,
      vertices: [
        { x: 90, y: 230 },
        { x: 350, y: 230 },
        { x: 220, y: 230 },
      ],
      anglesDeg: [0, 0, 0],
    };
  }

  // Place side `b` horizontally along the bottom (between V0 and V1),
  // side `a` from V0 to V2, side `c` from V1 to V2.
  const cosV0 = (a * a + b * b - c * c) / (2 * a * b);
  const cosV1 = (b * b + c * c - a * a) / (2 * b * c);
  const cosV2 = (a * a + c * c - b * b) / (2 * a * c);

  const clampCos = (v: number) => Math.max(-1, Math.min(1, v));
  const ang0 = (Math.acos(clampCos(cosV0)) * 180) / Math.PI;
  const ang1 = (Math.acos(clampCos(cosV1)) * 180) / Math.PI;
  const ang2 = (Math.acos(clampCos(cosV2)) * 180) / Math.PI;

  const scale = 54;
  const baseWidth = b * scale;
  const baseStartX = (440 - baseWidth) / 2;
  const baseY = 236;

  const v0: Point2D = { x: baseStartX, y: baseY };
  const v1: Point2D = { x: baseStartX + baseWidth, y: baseY };
  const rad0 = Math.acos(clampCos(cosV0));
  const v2: Point2D = {
    x: v0.x + a * scale * Math.cos(rad0),
    y: v0.y - a * scale * Math.sin(rad0),
  };

  // Re-center vertically inside stage
  const minY = Math.min(v0.y, v1.y, v2.y);
  const maxY = Math.max(v0.y, v1.y, v2.y);
  const shiftY = 150 - (minY + maxY) / 2;
  const minX = Math.min(v0.x, v1.x, v2.x);
  const maxX = Math.max(v0.x, v1.x, v2.x);
  const shiftX = 220 - (minX + maxX) / 2;

  const vertices: [Point2D, Point2D, Point2D] = [
    { x: v0.x + shiftX, y: v0.y + shiftY },
    { x: v1.x + shiftX, y: v1.y + shiftY },
    { x: v2.x + shiftX, y: v2.y + shiftY },
  ];

  const anglesDeg: [number, number, number] = [ang0, ang1, ang2];
  const rightIdx = anglesDeg.findIndex((deg) => Math.abs(deg - 90) < 0.05);

  return {
    a,
    b,
    c,
    valid: true,
    isRight: rightIdx !== -1,
    rightVertexIndex: rightIdx !== -1 ? rightIdx : null,
    vertices,
    anglesDeg,
  };
}

export interface TriangleAngles {
  angleA: number;
  angleB: number;
  angleC: number;
  sum: number;
}

export function computeTriangleAngles(A: Point2D, B: Point2D, C: Point2D): TriangleAngles {
  const angleAt = (p: Point2D, u: Point2D, v: Point2D) => {
    const ux = u.x - p.x;
    const uy = u.y - p.y;
    const vx = v.x - p.x;
    const vy = v.y - p.y;
    const mag = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    if (mag < 1e-6) return 0;
    const cos = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / mag));
    return (Math.acos(cos) * 180) / Math.PI;
  };
  const angleA = angleAt(A, B, C);
  const angleB = angleAt(B, A, C);
  const angleC = angleAt(C, A, B);
  return {
    angleA,
    angleB,
    angleC,
    sum: angleA + angleB + angleC,
  };
}

/**
 * Generates an SVG sector wedge path at `center` between two ray points `p1` and `p2`,
 * always spanning the smaller interior angle (<= 180°).
 */
export function buildAngleSectorPath(
  center: Point2D,
  p1: Point2D,
  p2: Point2D,
  arcRadius: number,
): string {
  const a1 = Math.atan2(p1.y - center.y, p1.x - center.x);
  const a2 = Math.atan2(p2.y - center.y, p2.x - center.x);
  let diff = a2 - a1;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const sweep = diff >= 0 ? 1 : 0;
  const sx = center.x + arcRadius * Math.cos(a1);
  const sy = center.y + arcRadius * Math.sin(a1);
  const ex = center.x + arcRadius * Math.cos(a2);
  const ey = center.y + arcRadius * Math.sin(a2);
  return `M ${center.x.toFixed(1)} ${center.y.toFixed(1)} L ${sx.toFixed(1)} ${sy.toFixed(1)} A ${arcRadius} ${arcRadius} 0 0 ${sweep} ${ex.toFixed(1)} ${ey.toFixed(1)} Z`;
}

/**
 * Computes spherical triangle excess for curvature k in [0, 1].
 * At k = 0: flat Euclidean equilateral triangle (60° + 60° + 60° = 180°).
 * At k = 1: spherical octant triangle (90° + 90° + 90° = 270°).
 */
export function computeSphericalTriangleState(curvature: number) {
  const k = Math.max(0, Math.min(1, curvature));
  // Each vertex angle smoothly rises from 60° to 90° via spherical excess formula
  const vertexAngle = 60 + 30 * k;
  const angleSum = vertexAngle * 3;
  const excess = angleSum - 180;
  return {
    k,
    vertexAngle,
    angleSum,
    excess,
  };
}

export const CURVATURE_GLOBE = {
  cx: 210,
  cy: 156,
  r: 104,
} as const;

/**
 * Returns true ONLY when the curvature slider has reached exact 100% (270° octant,
 * all three interior angles equal to 90°). Prevents premature octant label/chime
 * at 264° or 266°.
 */
export function isSphericalOctant(curvature: number): boolean {
  const clamped = Math.max(0, Math.min(1, curvature));
  return Math.round(clamped * 100) >= 100;
}

/**
 * Maps Beat a4-1 narration progress [0, 1] to the first three math-history milestones:
 * - [0.00, 0.23): 01 公理几何（古希腊欧几里得）
 * - [0.23, 0.56): 02 代数的诞生与符号化（花拉子米 / 韦达 / 笛卡尔）
 * - [0.56, 1.00]: 03 坐标与微积分（笛卡尔 / 牛顿 / 莱布尼茨）
 */
export function computeHistoryRailEraIndex(beatProgress: number): 0 | 1 | 2 {
  if (beatProgress < 0.23) return 0;
  if (beatProgress < 0.56) return 1;
  return 2;
}

export interface CurvatureTriangleGeometry {
  top: Point2D;
  left: Point2D;
  right: Point2D;
  ctrlLeft: Point2D;
  ctrlRight: Point2D;
  ctrlBase: Point2D;
  pathLeft: string;
  pathRight: string;
  pathBase: string;
  fillPath: string;
  isFlat: boolean;
}

/**
 * Computes exact SVG vertices and edge paths for the Euclidean <-> Spherical
 * triangle canvas (viewBox 420x300, celestial globe centered at (210, 156), r=104).
 *
 * All three vertices form an exact inscribed equilateral triangle sitting strictly
 * on the sphere circumference (top at North Pole (210, 52), bottom-left and
 * bottom-right symmetrically at +150° / +30° on the circle).
 * - At curvature = 0: strictly straight line edges (60°-60°-60° = 180°).
 * - As curvature rises 0 -> 1: each edge bows smoothly outward along its exact
 *   outward unit normal by 15° * k, opening every corner from 60° to 90° (270°).
 */
export function computeCurvatureTriangleGeometry(curvature: number): CurvatureTriangleGeometry {
  const k = Math.max(0, Math.min(1, curvature));
  const { cx, cy, r } = CURVATURE_GLOBE;

  const halfBase = (r * Math.sqrt(3)) / 2;
  const top: Point2D = { x: cx, y: cy - r };
  const left: Point2D = { x: cx - halfBase, y: cy + r / 2 };
  const right: Point2D = { x: cx + halfBase, y: cy + r / 2 };

  const centroid: Point2D = { x: cx, y: cy };

  // For a quadratic Bézier M A Q C B with C = mid + normal * bulge,
  // tangent deflection at each endpoint is atan(2 * bulge / L).
  // Deflecting each side outward by 15° * k opens every 60° corner to 90° at k = 1.
  const tanDeflection = Math.tan(((15 * k) * Math.PI) / 180);

  const outwardCtrl = (a: Point2D, b: Point2D): Point2D => {
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (k <= 1e-6) return mid;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    let nx = -dy / len;
    let ny = dx / len;
    const toMidX = mid.x - centroid.x;
    const toMidY = mid.y - centroid.y;
    if (nx * toMidX + ny * toMidY < 0) {
      nx = -nx;
      ny = -ny;
    }
    const bulge = (len / 2) * tanDeflection;
    return { x: mid.x + nx * bulge, y: mid.y + ny * bulge };
  };

  const ctrlLeft = outwardCtrl(top, left);
  const ctrlRight = outwardCtrl(top, right);
  const ctrlBase = outwardCtrl(left, right);

  const f = (n: number) => n.toFixed(2);
  const isFlat = k <= 1e-6;

  const pathLeft = isFlat
    ? `M ${f(top.x)} ${f(top.y)} L ${f(left.x)} ${f(left.y)}`
    : `M ${f(top.x)} ${f(top.y)} Q ${f(ctrlLeft.x)} ${f(ctrlLeft.y)} ${f(left.x)} ${f(left.y)}`;

  const pathRight = isFlat
    ? `M ${f(top.x)} ${f(top.y)} L ${f(right.x)} ${f(right.y)}`
    : `M ${f(top.x)} ${f(top.y)} Q ${f(ctrlRight.x)} ${f(ctrlRight.y)} ${f(right.x)} ${f(right.y)}`;

  const pathBase = isFlat
    ? `M ${f(left.x)} ${f(left.y)} L ${f(right.x)} ${f(right.y)}`
    : `M ${f(left.x)} ${f(left.y)} Q ${f(ctrlBase.x)} ${f(ctrlBase.y)} ${f(right.x)} ${f(right.y)}`;

  const fillPath = isFlat
    ? `M ${f(top.x)} ${f(top.y)} L ${f(left.x)} ${f(left.y)} L ${f(right.x)} ${f(right.y)} Z`
    : `M ${f(top.x)} ${f(top.y)} Q ${f(ctrlLeft.x)} ${f(ctrlLeft.y)} ${f(left.x)} ${f(left.y)} Q ${f(ctrlBase.x)} ${f(ctrlBase.y)} ${f(right.x)} ${f(right.y)} Q ${f(ctrlRight.x)} ${f(ctrlRight.y)} ${f(top.x)} ${f(top.y)} Z`;

  return {
    top,
    left,
    right,
    ctrlLeft,
    ctrlRight,
    ctrlBase,
    pathLeft,
    pathRight,
    pathBase,
    fillPath,
    isFlat,
  };
}
