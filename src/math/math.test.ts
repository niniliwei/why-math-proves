import { describe, expect, it } from 'vitest';
import {
  checkFermat,
  EULER_FERMAT_REFUTATION,
  SIMPSONS_NEAR_MISS,
} from './fermat';
import { computeMoserCircle, expectedMoserRegions } from './moserCircle';
import {
  computeCurvatureTriangleGeometry,
  computeHistoryRailEraIndex,
  computeRopeTriangle,
  computeSphericalTriangleState,
  computeTriangleAngles,
  CURVATURE_GLOBE,
  isSphericalOctant,
} from './geometry';
import {
  buildEllipticCurveSvgPath,
  computeEllipticHops,
  evalEllipticRhs,
} from './ellipticCurve';
import {
  computeAllOctants3DScene,
  computeOctant3DScene,
  dotVec3,
  OCTANT_CORNERS,
} from './octant3d';

describe('Fermat BigInt Engine', () => {
  it('recognizes exact Pythagorean triples for n=2', () => {
    const r345 = checkFermat(3, 4, 5, 2);
    expect(r345.isExact).toBe(true);
    expect(r345.diff).toBe(0n);

    const r51213 = checkFermat(5, 12, 13, 2);
    expect(r51213.isExact).toBe(true);
  });

  it('exposes the Simpsons near-miss with exact BigInt diff and mod-3 proof', () => {
    expect(SIMPSONS_NEAR_MISS.isExact).toBe(false);
    expect(SIMPSONS_NEAR_MISS.diff).toBe(1211886809373872630985912112862690n);
    expect(SIMPSONS_NEAR_MISS.mod3Left).toBe(0);
    expect(SIMPSONS_NEAR_MISS.mod3Right).toBe(1);
    expect(SIMPSONS_NEAR_MISS.mod3Disproves).toBe(true);
  });

  it('verifies Euler factorization of F_5 = 2^32 + 1', () => {
    expect(EULER_FERMAT_REFUTATION.verified).toBe(true);
    expect(EULER_FERMAT_REFUTATION.factorA * EULER_FERMAT_REFUTATION.factorB).toBe(
      4294967297n,
    );
  });
});

describe('Moser Circle Division Planar Face Enumeration', () => {
  it('computes exact region sequence 1, 2, 4, 8, 16, 31 with real geometric faces', () => {
    const expectedSeq = [1, 2, 4, 8, 16, 31];
    expectedSeq.forEach((targetCount, idx) => {
      const n = idx + 1;
      expect(expectedMoserRegions(n)).toBe(targetCount);
      const res = computeMoserCircle(n);
      expect(res.faces.length).toBe(targetCount);
      // Every face must have a real positive area and unique 1..targetCount id
      res.faces.forEach((f, i) => {
        expect(f.id).toBe(i + 1);
        expect(f.area).toBeGreaterThan(20);
        expect(f.svgPath.startsWith('M ')).toBe(true);
      });
    });
  });

  it('guarantees 15 distinct interior chord intersections for n=6 (general position)', () => {
    const res = computeMoserCircle(6);
    expect(res.intersections.length).toBe(15);
    // Ensure no two intersections coincide (general position check)
    for (let i = 0; i < res.intersections.length; i++) {
      for (let j = i + 1; j < res.intersections.length; j++) {
        const d = Math.hypot(
          res.intersections[i].x - res.intersections[j].x,
          res.intersections[i].y - res.intersections[j].y,
        );
        expect(d).toBeGreaterThan(4);
      }
    }
  });
});

describe('Egyptian Rope & Triangle Geometry', () => {
  it('detects 3-4-5 right triangle among 12-knot splits', () => {
    const right = computeRopeTriangle(3, 4, 5);
    expect(right.valid).toBe(true);
    expect(right.isRight).toBe(true);
    expect(right.rightVertexIndex).toBe(0);

    const eq = computeRopeTriangle(4, 4, 4);
    expect(eq.valid).toBe(true);
    expect(eq.isRight).toBe(false);

    const deg = computeRopeTriangle(2, 4, 6);
    expect(deg.valid).toBe(false);
  });

  it('always sums Euclidean triangle interior angles to 180 degrees', () => {
    const res = computeTriangleAngles(
      { x: 180, y: 60 },
      { x: 80, y: 240 },
      { x: 340, y: 240 },
    );
    expect(res.sum).toBeCloseTo(180, 6);
  });

  it('interpolates spherical triangle sum cleanly from 180° to 270°', () => {
    expect(computeSphericalTriangleState(0).angleSum).toBeCloseTo(180, 6);
    expect(computeSphericalTriangleState(1).angleSum).toBeCloseTo(270, 6);
    expect(computeSphericalTriangleState(0.5).angleSum).toBeCloseTo(225, 6);
  });

  it('draws strictly straight equilateral edges at curvature=0 and bows outward at curvature=1', () => {
    const flat = computeCurvatureTriangleGeometry(0);
    expect(flat.isFlat).toBe(true);
    expect(flat.pathLeft).not.toContain('Q ');
    expect(flat.pathRight).not.toContain('Q ');
    expect(flat.pathBase).not.toContain('Q ');
    // Exact equilateral 60-60-60 angles at k=0
    const ang = computeTriangleAngles(flat.top, flat.left, flat.right);
    expect(ang.angleA).toBeCloseTo(60, 4);
    expect(ang.angleB).toBeCloseTo(60, 4);
    expect(ang.angleC).toBeCloseTo(60, 4);
    // Control points sit strictly on edge midpoints at k=0
    expect(flat.ctrlLeft.x).toBeCloseTo((flat.top.x + flat.left.x) / 2, 6);
    expect(flat.ctrlLeft.y).toBeCloseTo((flat.top.y + flat.left.y) / 2, 6);

    const curved = computeCurvatureTriangleGeometry(1);
    expect(curved.isFlat).toBe(false);
    expect(curved.pathLeft).toContain('Q ');
    expect(curved.ctrlBase.y).toBeGreaterThan(curved.left.y);

    // All three vertices lie strictly on the celestial sphere circumference
    for (const pt of [curved.top, curved.left, curved.right]) {
      const dist = Math.hypot(pt.x - CURVATURE_GLOBE.cx, pt.y - CURVATURE_GLOBE.cy);
      expect(dist).toBeCloseTo(CURVATURE_GLOBE.r, 5);
    }
  });

  it('triggers spherical octant strictly at 270° (100%) and maps a4-1 history rail progress', () => {
    expect(isSphericalOctant(0.92)).toBe(false);
    expect(isSphericalOctant(0.93)).toBe(false); // 264°
    expect(isSphericalOctant(0.95)).toBe(false); // 266°
    expect(isSphericalOctant(0.99)).toBe(false); // 269°
    expect(isSphericalOctant(1)).toBe(true); // 270°

    expect(computeHistoryRailEraIndex(0)).toBe(0);
    expect(computeHistoryRailEraIndex(0.22)).toBe(0);
    expect(computeHistoryRailEraIndex(0.25)).toBe(1);
    expect(computeHistoryRailEraIndex(0.55)).toBe(1);
    expect(computeHistoryRailEraIndex(0.6)).toBe(2);
    expect(computeHistoryRailEraIndex(1)).toBe(2);
  });
});

describe('Elliptic Curve Cryptography Exact Geometry', () => {
  it('places every hop point kP and intermediate intersection strictly on y^2 = x^3 - 3x + 2.5', () => {
    const hops = computeEllipticHops(5);
    expect(hops.length).toBe(5);
    const base = hops[0].point;

    for (let i = 0; i < hops.length; i++) {
      const { point, hit, slope, isTangent } = hops[i];
      // Every point lies strictly on the elliptic curve
      expect(point.y * point.y).toBeCloseTo(evalEllipticRhs(point.x), 9);

      if (i > 0) {
        expect(hit).not.toBeNull();
        expect(slope).not.toBeNull();
        // Third intersection lies strictly on the curve
        expect(hit!.y * hit!.y).toBeCloseTo(evalEllipticRhs(hit!.x), 9);
        // Vertical reflection across y = 0
        expect(point.x).toBeCloseTo(hit!.x, 9);
        expect(point.y).toBeCloseTo(-hit!.y, 9);
        // Collinearity check with previous point and base point P
        const prev = hops[i - 1].point;
        if (!isTangent) {
          const expectedHitY = prev.y + slope! * (hit!.x - prev.x);
          expect(hit!.y).toBeCloseTo(expectedHitY, 9);
          const expectedBaseY = prev.y + slope! * (base.x - prev.x);
          expect(base.y).toBeCloseTo(expectedBaseY, 9);
        }
      }
    }

    const svgPath = buildEllipticCurveSvgPath();
    expect(svgPath.startsWith('M ')).toBe(true);
    expect(svgPath.split(' L ').length).toBeGreaterThan(100);
  });
});

describe('3D Exploded Earth Octant Geometry', () => {
  it('defines three mutually orthogonal 90° corners with mid-sphere Equator and valid exploded separation', () => {
    const { N, A, B } = OCTANT_CORNERS;
    expect(dotVec3(N, A)).toBeCloseTo(0, 9);
    expect(dotVec3(N, B)).toBeCloseTo(0, 9);
    expect(dotVec3(A, B)).toBeCloseTo(0, 9);
    // Equator corners sit strictly at y = 0 (exact mid-sphere)
    expect(A.y).toBe(0);
    expect(B.y).toBe(0);
    expect(N.y).toBe(1);

    const assembled = computeOctant3DScene(0);
    expect(assembled.cornerN.x).toBeCloseTo(assembled.baseN.x, 4);
    expect(assembled.cornerN.y).toBeCloseTo(assembled.baseN.y, 4);
    expect(assembled.equatorFront.length).toBeGreaterThan(0);

    const exploded = computeOctant3DScene(0.42);
    const shiftDist = Math.hypot(
      exploded.cornerN.x - exploded.baseN.x,
      exploded.cornerN.y - exploded.baseN.y,
    );
    expect(shiftDist).toBeGreaterThan(15);
    expect(exploded.wedgeSurfacePath.startsWith('M ')).toBe(true);
    expect(exploded.cavityFaces.length).toBe(3);
    expect(exploded.wedgeInnerFaces.length).toBe(3);
  });

  it('splits the entire sphere into 8 distinct, depth-sorted octants along each diagonal', () => {
    const assembled = computeAllOctants3DScene(0);
    expect(assembled.blocks.length).toBe(8);
    expect(assembled.blocks.filter((b) => b.isHero).length).toBe(1);
    for (const block of assembled.blocks) {
      expect(block.offset).toEqual({ x: 0, y: 0, z: 0 });
      expect(block.innerFaces.length).toBe(0);
      expect(block.surfacePath.startsWith('M ')).toBe(true);
      expect(block.surfacePath.endsWith(' Z')).toBe(true);
    }
    // Depth sorted back-to-front
    for (let i = 1; i < assembled.blocks.length; i++) {
      expect(assembled.blocks[i].depth).toBeGreaterThanOrEqual(assembled.blocks[i - 1].depth);
    }

    const exploded = computeAllOctants3DScene(0.46);
    expect(exploded.blocks.length).toBe(8);
    const ids = new Set(exploded.blocks.map((b) => b.id));
    expect(ids.size).toBe(8);

    for (let i = 0; i < exploded.blocks.length; i++) {
      const b = exploded.blocks[i];
      // Offset points strictly along (sx, sy, sz) / sqrt(3)
      expect(Math.sign(b.offset.x)).toBe(b.sx);
      expect(Math.sign(b.offset.y)).toBe(b.sy);
      expect(Math.sign(b.offset.z)).toBe(b.sz);
      expect(Math.hypot(b.offset.x, b.offset.y, b.offset.z)).toBeCloseTo(0.46, 5);
      expect(b.surfacePath.startsWith('M ')).toBe(true);
      // Every pair of blocks separates cleanly in 3D
      for (let j = i + 1; j < exploded.blocks.length; j++) {
        const o = exploded.blocks[j];
        const dist = Math.hypot(
          b.offset.x - o.offset.x,
          b.offset.y - o.offset.y,
          b.offset.z - o.offset.z,
        );
        expect(dist).toBeGreaterThan(0.5);
      }
    }
    // Back-to-front painter's sort preserved after explosion
    for (let i = 1; i < exploded.blocks.length; i++) {
      expect(exploded.blocks[i].depth).toBeGreaterThanOrEqual(exploded.blocks[i - 1].depth);
    }
  });
});
