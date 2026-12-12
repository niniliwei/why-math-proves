import type { Point2D } from './moserCircle';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Octant3DView {
  cx: number;
  cy: number;
  radius: number;
  yawDeg: number; // horizontal rotation around Y axis
  pitchDeg: number; // tilt looking down from above Equator
}

export const DEFAULT_OCTANT_VIEW: Octant3DView = {
  cx: 188,
  cy: 162,
  radius: 88,
  yawDeg: -14,
  pitchDeg: 18,
};

export const ALL_OCTANTS_DEFAULT_VIEW: Octant3DView = {
  cx: 206,
  cy: 140,
  radius: 74,
  yawDeg: -20,
  pitchDeg: 18,
};

/**
 * The three orthogonal unit vectors defining the front-top-right 1/8 spherical octant:
 * - N: North Pole (0, 1, 0)
 * - A: Equator 0° meridian (0, 0, 1)
 * - B: Equator 90°E meridian (1, 0, 0)
 * Every pair is mutually perpendicular (dot product = 0 -> exact 90° spherical angles).
 */
export const OCTANT_CORNERS = {
  N: { x: 0, y: 1, z: 0 } as Vec3,
  A: { x: 0, y: 0, z: 1 } as Vec3,
  B: { x: 1, y: 0, z: 0 } as Vec3,
  O: { x: 0, y: 0, z: 0 } as Vec3,
};

export const OCTANT_EXPLODE_DIR: Vec3 = {
  x: 1 / Math.sqrt(3),
  y: 1 / Math.sqrt(3),
  z: 1 / Math.sqrt(3),
};

export function addVec3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function scaleVec3(v: Vec3, s: number): Vec3 {
  return { x: v.x * s || 0, y: v.y * s || 0, z: v.z * s || 0 };
}

export function dotVec3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function normalizeVec3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

/**
 * Rotates a 3D point into camera space (yaw around Y, then pitch around X)
 * and orthographically projects onto SVG (x right, y down, depth z toward viewer).
 */
export function project3D(
  p: Vec3,
  view: Octant3DView = DEFAULT_OCTANT_VIEW,
): Point2D & { depth: number } {
  const yaw = (view.yawDeg * Math.PI) / 180;
  const pitch = (view.pitchDeg * Math.PI) / 180;

  // Rotate around Y axis (yaw)
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = p.x * cosY + p.z * sinY;
  const y1 = p.y;
  const z1 = -p.x * sinY + p.z * cosY;

  // Rotate around X axis (positive pitch tilts North Pole toward viewer -> looking from above)
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const x2 = x1;
  const y2 = y1 * cosP - z1 * sinP;
  const z2 = y1 * sinP + z1 * cosP;

  return {
    x: view.cx + x2 * view.radius,
    y: view.cy - y2 * view.radius,
    depth: z2,
  };
}

function ptsToPath(pts: Point2D[], close = false): string {
  if (pts.length === 0) return '';
  const body = pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  return close ? `${body} Z` : body;
}

/**
 * Samples a great-circle arc on the unit sphere between orthogonal unit vectors u and v,
 * optionally offset by `offset` (for exploded separation).
 */
export function sampleGreatCircleArc(
  u: Vec3,
  v: Vec3,
  steps = 28,
  offset: Vec3 = { x: 0, y: 0, z: 0 },
): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * (Math.PI / 2);
    const c = Math.cos(t);
    const s = Math.sin(t);
    out.push({
      x: u.x * c + v.x * s + offset.x,
      y: u.y * c + v.y * s + offset.y,
      z: u.z * c + v.z * s + offset.z,
    });
  }
  return out;
}

/**
 * Samples a full circle on the unit sphere (e.g., mid-sphere Equator at y=0,
 * or prime/90° meridians), splitting into front (visible) and back (hidden/dashed) arcs.
 */
export function sampleSphereCirclePaths(
  pointAtAngle: (theta: number) => Vec3,
  view: Octant3DView,
  steps = 96,
): { frontPaths: string[]; backPaths: string[] } {
  const frontPaths: string[] = [];
  const backPaths: string[] = [];
  let curPts: Point2D[] = [];
  let curFront: boolean | null = null;

  const flush = () => {
    if (curPts.length >= 2 && curFront !== null) {
      if (curFront) frontPaths.push(ptsToPath(curPts));
      else backPaths.push(ptsToPath(curPts));
    }
    curPts = [];
  };

  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const p = project3D(pointAtAngle(theta), view);
    const isFront = p.depth >= -0.02;
    if (curFront !== null && isFront !== curFront) {
      curPts.push(p);
      flush();
      curPts.push(p);
    } else {
      curPts.push(p);
    }
    curFront = isFront;
  }
  flush();

  return { frontPaths, backPaths };
}

/**
 * Builds a small right-angle square glyph `∟` tangent to the spherical surface at corner C
 * between orthogonal edge directions U and V, translated by `offset`.
 */
function buildCornerRightAnglePath(
  corner: Vec3,
  dirU: Vec3,
  dirV: Vec3,
  offset: Vec3,
  view: Octant3DView,
  size = 0.17,
): string {
  const p1 = addVec3(normalizeVec3(addVec3(corner, scaleVec3(dirU, size))), offset);
  const pMid = addVec3(
    normalizeVec3(addVec3(addVec3(corner, scaleVec3(dirU, size)), scaleVec3(dirV, size))),
    offset,
  );
  const p2 = addVec3(normalizeVec3(addVec3(corner, scaleVec3(dirV, size))), offset);
  return ptsToPath([project3D(p1, view), project3D(pMid, view), project3D(p2, view)]);
}

export interface Octant3DSceneData {
  // Globe mid-sphere Equator & reference meridians (strictly at y = 0 & poles!)
  equatorFront: string[];
  equatorBack: string[];
  meridian0Front: string[];
  meridian0Back: string[];
  meridian90Front: string[];
  meridian90Back: string[];
  // 3 flat quarter-disk cavity planes inside the 7/8 base globe
  cavityFaces: Array<{ id: string; path: string; depth: number }>;
  // Detached 1/8 octant wedge (shifted by explodeAmount along (1,1,1)/sqrt(3))
  wedgeInnerFaces: Array<{ id: string; path: string; depth: number }>;
  wedgeSurfacePath: string;
  wedgeArcNA: string;
  wedgeArcNB: string;
  wedgeArcAB: string;
  // 3D right-angle glyphs `∟` at all 3 corners of the octant
  rightAngleN: string;
  rightAngleA: string;
  rightAngleB: string;
  // Projected 2D coordinates of detached corners & globe reference points
  cornerN: Point2D;
  cornerA: Point2D;
  cornerB: Point2D;
  baseN: Point2D;
  baseA: Point2D;
  baseB: Point2D;
  baseO: Point2D;
  wedgeO: Point2D;
  equatorLabelPt: Point2D;
  centerLabelPt: Point2D;
}

/**
 * Computes the complete 3D Earth Octant scene geometry for any `explodeAmount` in [0, 0.5]
 * and any camera view `(yawDeg, pitchDeg)`.
 */
export function computeOctant3DScene(
  explodeAmount: number,
  view: Octant3DView = DEFAULT_OCTANT_VIEW,
): Octant3DSceneData {
  const e = Math.max(0, Math.min(0.6, explodeAmount));
  const offset = scaleVec3(OCTANT_EXPLODE_DIR, e);
  const { N, A, B, O } = OCTANT_CORNERS;

  // Full reference circles on the base globe:
  // 1) True Mid-Sphere Equator (y = 0)
  const eq = sampleSphereCirclePaths((t) => ({ x: Math.cos(t), y: 0, z: Math.sin(t) }), view);
  // 2) 0° Meridian (x = 0 plane)
  const m0 = sampleSphereCirclePaths((t) => ({ x: 0, y: Math.sin(t), z: Math.cos(t) }), view);
  // 3) 90° Meridian (z = 0 plane)
  const m90 = sampleSphereCirclePaths((t) => ({ x: Math.cos(t), y: Math.sin(t), z: 0 }), view);

  const quarterDisk = (u: Vec3, v: Vec3, off: Vec3, id: string) => {
    const oShift = addVec3(O, off);
    const arc = sampleGreatCircleArc(u, v, 22, off);
    const all3D = [oShift, ...arc];
    const proj = all3D.map((pt) => project3D(pt, view));
    const avgDepth = proj.reduce((acc, p) => acc + p.depth, 0) / proj.length;
    return { id, path: ptsToPath(proj, true), depth: avgDepth };
  };

  // Three inner quarter-disk walls carved into the remaining 7/8 globe
  const zero = { x: 0, y: 0, z: 0 };
  const cavityFaces = [
    quarterDisk(A, B, zero, 'cavity-eq'),
    quarterDisk(N, A, zero, 'cavity-m0'),
    quarterDisk(N, B, zero, 'cavity-m90'),
  ].sort((a, b) => a.depth - b.depth);

  // Three flat orange-slice inner faces on the detached 1/8 wedge
  const wedgeInnerFaces = [
    quarterDisk(A, B, offset, 'wedge-eq'),
    quarterDisk(N, A, offset, 'wedge-m0'),
    quarterDisk(N, B, offset, 'wedge-m90'),
  ].sort((a, b) => a.depth - b.depth);

  // Outer curved spherical triangle surface of the detached 1/8 wedge
  const arcNA3D = sampleGreatCircleArc(N, A, 24, offset);
  const arcAB3D = sampleGreatCircleArc(A, B, 24, offset);
  const arcBN3D = sampleGreatCircleArc(B, N, 24, offset);

  const arcNAProj = arcNA3D.map((p) => project3D(p, view));
  const arcABProj = arcAB3D.map((p) => project3D(p, view));
  const arcBNProj = arcBN3D.map((p) => project3D(p, view));

  const wedgeSurfacePath = ptsToPath([...arcNAProj, ...arcABProj.slice(1), ...arcBNProj.slice(1)], true);

  // 3D right-angle markers strictly on the spherical surface at N, A, B
  const rightAngleN = buildCornerRightAnglePath(N, A, B, offset, view);
  const rightAngleA = buildCornerRightAnglePath(A, N, B, offset, view);
  const rightAngleB = buildCornerRightAnglePath(B, N, A, offset, view);

  // Mid-sphere Equator label anchor on the left-front rim (y = 0, x < 0, z > 0)
  const equatorAnchor3D = normalizeVec3({ x: -0.92, y: 0, z: 0.38 });
  // Center of the curved octant surface for "1/8 · 270°" badge
  const surfaceCenter3D = addVec3(OCTANT_EXPLODE_DIR, offset);

  return {
    equatorFront: eq.frontPaths,
    equatorBack: eq.backPaths,
    meridian0Front: m0.frontPaths,
    meridian0Back: m0.backPaths,
    meridian90Front: m90.frontPaths,
    meridian90Back: m90.backPaths,
    cavityFaces,
    wedgeInnerFaces,
    wedgeSurfacePath,
    wedgeArcNA: ptsToPath(arcNAProj),
    wedgeArcNB: ptsToPath([...arcBNProj].reverse()),
    wedgeArcAB: ptsToPath(arcABProj),
    rightAngleN,
    rightAngleA,
    rightAngleB,
    cornerN: project3D(addVec3(N, offset), view),
    cornerA: project3D(addVec3(A, offset), view),
    cornerB: project3D(addVec3(B, offset), view),
    baseN: project3D(N, view),
    baseA: project3D(A, view),
    baseB: project3D(B, view),
    baseO: project3D(O, view),
    wedgeO: project3D(addVec3(O, offset), view),
    equatorLabelPt: project3D(equatorAnchor3D, view),
    centerLabelPt: project3D(surfaceCenter3D, view),
  };
}

export interface OctantBlock3D {
  id: string;
  sx: -1 | 1;
  sy: -1 | 1;
  sz: -1 | 1;
  isHero: boolean;
  depth: number;
  offset: Vec3;
  surfacePath: string;
  innerFaces: Array<{ id: 'eq' | 'mx' | 'mz'; path: string; depth: number }>;
  arcPZ: string;
  arcPX: string;
  arcXZ: string;
  centerPt: Point2D;
}

export interface AllOctants3DSceneData {
  blocks: OctantBlock3D[];
  heroCornerN: Point2D;
  heroCornerA: Point2D;
  heroCornerB: Point2D;
  heroRightAngleN: string;
  heroRightAngleA: string;
  heroRightAngleB: string;
  heroLabelPt: Point2D;
  equatorLabelPt: Point2D;
}

function cameraDirToWorld(cx: number, cy: number, cz: number, view: Octant3DView): Vec3 {
  const yaw = (view.yawDeg * Math.PI) / 180;
  const pitch = (view.pitchDeg * Math.PI) / 180;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const y1 = cy * cosP + cz * sinP;
  const z1 = -cy * sinP + cz * cosP;
  const x1 = cx;

  return {
    x: x1 * cosY - z1 * sinY,
    y: y1,
    z: x1 * sinY + z1 * cosY,
  };
}

function worldDirDepth(v: Vec3, view: Octant3DView): number {
  const yaw = (view.yawDeg * Math.PI) / 180;
  const pitch = (view.pitchDeg * Math.PI) / 180;
  const z1 = -v.x * Math.sin(yaw) + v.z * Math.cos(yaw);
  return v.y * Math.sin(pitch) + z1 * Math.cos(pitch);
}

function convexHull2D(points: Point2D[]): Point2D[] {
  if (points.length <= 3) return points;
  const sorted = [...points].sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  const cross = (o: Point2D, a: Point2D, b: Point2D) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Point2D[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Point2D[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

/**
 * Computes all 8 spherical octants of the Earth sphere for both assembled (explodeAmount = 0)
 * and 8-way exploded separation (explodeAmount > 0), sorted back-to-front for 3D SVG rendering.
 */
export function computeAllOctants3DScene(
  explodeAmount: number,
  view: Octant3DView = ALL_OCTANTS_DEFAULT_VIEW,
): AllOctants3DSceneData {
  const e = Math.max(0, Math.min(0.55, explodeAmount));
  const signs: Array<-1 | 1> = [-1, 1];

  // Sample horizon limb points in camera space once per frame
  const limbWorldDirs: Vec3[] = [];
  const limbSteps = 72;
  for (let i = 0; i < limbSteps; i++) {
    const theta = (i / limbSteps) * Math.PI * 2;
    limbWorldDirs.push(cameraDirToWorld(Math.cos(theta), Math.sin(theta), 0, view));
  }

  const blocks: OctantBlock3D[] = [];

  for (const sx of signs) {
    for (const sy of signs) {
      for (const sz of signs) {
        const dir = normalizeVec3({ x: sx, y: sy, z: sz });
        const offset = scaleVec3(dir, e);
        const P: Vec3 = { x: 0, y: sy, z: 0 };
        const X: Vec3 = { x: sx, y: 0, z: 0 };
        const Z: Vec3 = { x: 0, y: 0, z: sz };
        const O: Vec3 = { x: 0, y: 0, z: 0 };

        const arcPZ3D = sampleGreatCircleArc(P, Z, 16, offset);
        const arcPX3D = sampleGreatCircleArc(P, X, 16, offset);
        const arcXZ3D = sampleGreatCircleArc(X, Z, 16, offset);

        const arcPZProj = arcPZ3D.map((p) => project3D(p, view));
        const arcPXProj = arcPX3D.map((p) => project3D(p, view));
        const arcXZProj = arcXZ3D.map((p) => project3D(p, view));

        const limbInOctant = limbWorldDirs
          .filter((d) => d.x * sx >= -0.005 && d.y * sy >= -0.005 && d.z * sz >= -0.005)
          .map((d) => project3D(addVec3(d, offset), view));

        const hull = convexHull2D([...arcPZProj, ...arcPXProj, ...arcXZProj, ...limbInOctant]);
        const surfacePath = ptsToPath(hull, true);

        const buildFlatFace = (
          id: 'eq' | 'mx' | 'mz',
          u: Vec3,
          v: Vec3,
          outwardNormal: Vec3,
        ) => {
          const nDepth = worldDirDepth(outwardNormal, view);
          if (e <= 0.004 || nDepth <= 0.01) return null;
          const arc = sampleGreatCircleArc(u, v, 16, offset);
          const proj = [addVec3(O, offset), ...arc].map((pt) => project3D(pt, view));
          const avgDepth = proj.reduce((acc, p) => acc + p.depth, 0) / proj.length;
          return { id, path: ptsToPath(proj, true), depth: avgDepth };
        };

        const innerFaces = [
          buildFlatFace('eq', X, Z, { x: 0, y: -sy, z: 0 }),
          buildFlatFace('mx', P, Z, { x: -sx, y: 0, z: 0 }),
          buildFlatFace('mz', P, X, { x: 0, y: 0, z: -sz }),
        ]
          .filter((f): f is NonNullable<typeof f> => f !== null)
          .sort((a, b) => a.depth - b.depth);

        const centroid = addVec3(scaleVec3(dir, 0.52), offset);
        const depth = project3D(centroid, view).depth;

        blocks.push({
          id: `oct-${sx > 0 ? 'p' : 'm'}${sy > 0 ? 'p' : 'm'}${sz > 0 ? 'p' : 'm'}`,
          sx,
          sy,
          sz,
          isHero: sx === 1 && sy === 1 && sz === 1,
          depth,
          offset,
          surfacePath,
          innerFaces,
          arcPZ: ptsToPath(arcPZProj),
          arcPX: ptsToPath(arcPXProj),
          arcXZ: ptsToPath(arcXZProj),
          centerPt: project3D(addVec3(dir, offset), view),
        });
      }
    }
  }

  blocks.sort((a, b) => a.depth - b.depth);

  const hero = blocks.find((b) => b.isHero)!;
  const heroOffset = hero.offset;
  const { N, A, B } = OCTANT_CORNERS;
  const eqAnchorLeft = addVec3(
    normalizeVec3({ x: -0.94, y: 0, z: 0.34 }),
    scaleVec3(normalizeVec3({ x: -1, y: 1, z: 1 }), e),
  );

  return {
    blocks,
    heroCornerN: project3D(addVec3(N, heroOffset), view),
    heroCornerA: project3D(addVec3(A, heroOffset), view),
    heroCornerB: project3D(addVec3(B, heroOffset), view),
    heroRightAngleN: buildCornerRightAnglePath(N, A, B, heroOffset, view),
    heroRightAngleA: buildCornerRightAnglePath(A, N, B, heroOffset, view),
    heroRightAngleB: buildCornerRightAnglePath(B, N, A, heroOffset, view),
    heroLabelPt: project3D(addVec3(OCTANT_EXPLODE_DIR, heroOffset), view),
    equatorLabelPt: project3D(eqAnchorLeft, view),
  };
}
