export interface Point2D {
  x: number;
  y: number;
}

export interface MoserChord {
  fromIndex: number;
  toIndex: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface MoserFace {
  id: number;
  svgPath: string;
  labelPos: Point2D;
  area: number;
}

export interface MoserResult {
  n: number;
  expectedRegions: number;
  points: Point2D[];
  chords: MoserChord[];
  intersections: Point2D[];
  faces: MoserFace[];
}

/**
 * Incremental general-position angles (in degrees) on the circle.
 * Adding point 1..6 keeps every prior point stationary, and guarantees
 * NO 3 chords meet at a single interior point (avoiding the regular-hexagon 30-region trap).
 */
export const MOSER_ANGLES_DEG = [-96, 18, 146, -34, 96, 208] as const;

export function expectedMoserRegions(n: number): number {
  if (n <= 0) return 1;
  const comb = (m: number, k: number) => {
    if (k > m || k < 0) return 0;
    let num = 1;
    let den = 1;
    for (let i = 0; i < k; i++) {
      num *= m - i;
      den *= i + 1;
    }
    return num / den;
  };
  return comb(n, 4) + comb(n, 2) + 1;
}

function segmentIntersection(
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  p4: Point2D,
): { x: number; y: number; t: number; u: number } | null {
  const dx1 = p2.x - p1.x;
  const dy1 = p2.y - p1.y;
  const dx2 = p4.x - p3.x;
  const dy2 = p4.y - p3.y;
  const denom = dx1 * dy2 - dy1 * dx2;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((p3.x - p1.x) * dy2 - (p3.y - p1.y) * dx2) / denom;
  const u = ((p3.x - p1.x) * dy1 - (p3.y - p1.y) * dx1) / denom;
  if (t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6) {
    return { x: p1.x + t * dx1, y: p1.y + t * dy1, t, u };
  }
  return null;
}

function normalizeAngle(rad: number): number {
  let a = rad % (2 * Math.PI);
  if (a < 0) a += 2 * Math.PI;
  return a;
}

interface HalfEdge {
  id: number;
  from: number;
  to: number;
  twin: number;
  kind: 'chord' | 'arc-ccw' | 'arc-cw';
  departAngle: number;
}

/**
 * Exact planar face enumeration inside a circle of radius `radius` centered at (cx, cy).
 * Uses standard mathematical coordinates (y up) during topology extraction,
 * then maps to SVG coordinates (y down) for clean rendering.
 */
export function computeMoserCircle(
  nInput: number,
  cx = 220,
  cy = 220,
  radius = 175,
): MoserResult {
  const n = Math.max(1, Math.min(6, Math.floor(nInput)));
  const expected = expectedMoserRegions(n);

  // Use standard math coords (unit circle scaled by radius), sorted CCW by angle in [0, 2*PI)
  const rawAngles = MOSER_ANGLES_DEG.slice(0, n).map((deg, origIdx) => ({
    origIdx,
    rad: normalizeAngle((deg * Math.PI) / 180),
  }));
  const sortedBoundary = [...rawAngles].sort((a, b) => a.rad - b.rad);

  const mathPoints: Point2D[] = sortedBoundary.map((b) => ({
    x: radius * Math.cos(b.rad),
    y: radius * Math.sin(b.rad),
  }));

  const toSvg = (p: Point2D): Point2D => ({
    x: cx + p.x,
    y: cy + p.y, // Note: keeping (x, y) -> (cx+x, cy+y) preserves angle ordering visually in SVG!
  });

  // Order points by original insertion order for rendering dot badges 1..n
  const displayPoints: Point2D[] = rawAngles.map((b) =>
    toSvg({ x: radius * Math.cos(b.rad), y: radius * Math.sin(b.rad) }),
  );

  // Full chord list
  const chords: MoserChord[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const p1 = toSvg(mathPoints[i]);
      const p2 = toSvg(mathPoints[j]);
      chords.push({
        fromIndex: i,
        toIndex: j,
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
      });
    }
  }

  // Special case n = 1: single full-disk face
  if (n === 1) {
    const fullDiskPath = `M ${cx - radius} ${cy} A ${radius} ${radius} 0 1 0 ${cx + radius} ${cy} A ${radius} ${radius} 0 1 0 ${cx - radius} ${cy} Z`;
    return {
      n,
      expectedRegions: 1,
      points: displayPoints,
      chords: [],
      intersections: [],
      faces: [
        {
          id: 1,
          svgPath: fullDiskPath,
          labelPos: { x: cx, y: cy },
          area: Math.PI * radius * radius,
        },
      ],
    };
  }

  // Build vertices: 0..n-1 are sorted boundary vertices, n.. are interior chord intersections
  const vertices: Point2D[] = [...mathPoints];
  const chordKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const chordSplits = new Map<string, Array<{ vId: number; t: number }>>();

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      chordSplits.set(chordKey(i, j), [
        { vId: i, t: 0 },
        { vId: j, t: 1 },
      ]);
    }
  }

  const interiorIntersections: Point2D[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        for (let l = k + 1; l < n; l++) {
          // Since boundary vertices are sorted CCW: i < j < k < l,
          // chords (i, k) and (j, l) always cross strictly inside the circle.
          const hit = segmentIntersection(
            mathPoints[i],
            mathPoints[k],
            mathPoints[j],
            mathPoints[l],
          );
          if (!hit) continue;
          const vId = vertices.length;
          vertices.push({ x: hit.x, y: hit.y });
          interiorIntersections.push(toSvg({ x: hit.x, y: hit.y }));
          chordSplits.get(chordKey(i, k))!.push({ vId, t: hit.t });
          chordSplits.get(chordKey(j, l))!.push({ vId, t: hit.u });
        }
      }
    }
  }

  const halfEdges: HalfEdge[] = [];
  const outgoing: number[][] = Array.from({ length: vertices.length }, () => []);

  const addUndirectedEdge = (
    u: number,
    v: number,
    kindUV: 'chord' | 'arc-ccw',
    departUV: number,
    departVU: number,
  ) => {
    const idUV = halfEdges.length;
    const idVU = idUV + 1;
    halfEdges.push({
      id: idUV,
      from: u,
      to: v,
      twin: idVU,
      kind: kindUV,
      departAngle: normalizeAngle(departUV),
    });
    halfEdges.push({
      id: idVU,
      from: v,
      to: u,
      twin: idUV,
      kind: kindUV === 'arc-ccw' ? 'arc-cw' : 'chord',
      departAngle: normalizeAngle(departVU),
    });
    outgoing[u].push(idUV);
    outgoing[v].push(idVU);
  };

  // Add subdivided chord edges
  for (const [, splits] of chordSplits) {
    splits.sort((a, b) => a.t - b.t);
    for (let s = 0; s < splits.length - 1; s++) {
      const u = splits[s].vId;
      const v = splits[s + 1].vId;
      const dx = vertices[v].x - vertices[u].x;
      const dy = vertices[v].y - vertices[u].y;
      addUndirectedEdge(
        u,
        v,
        'chord',
        Math.atan2(dy, dx),
        Math.atan2(-dy, -dx),
      );
    }
  }

  // Add boundary circle arcs between consecutive CCW boundary vertices
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const angleU = sortedBoundary[i].rad;
    const angleV = sortedBoundary[next].rad;
    // CCW tangent at U is angleU + PI/2; CW tangent at V is angleV - PI/2
    addUndirectedEdge(
      i,
      next,
      'arc-ccw',
      angleU + Math.PI / 2,
      angleV - Math.PI / 2,
    );
  }

  // Sort outgoing half-edges at each vertex in increasing CCW departure angle
  for (let v = 0; v < vertices.length; v++) {
    outgoing[v].sort((e1, e2) => halfEdges[e1].departAngle - halfEdges[e2].departAngle);
  }

  // Face traversal: to keep the interior face on the LEFT of each directed half-edge u -> v,
  // from v we pick the outgoing edge immediately CLOCKWISE of twin(v -> u) (index - 1 in CCW order).
  const visited = new Uint8Array(halfEdges.length);
  const rawFaces: Array<{ edges: HalfEdge[]; samples: Point2D[]; area: number }> = [];

  for (let startId = 0; startId < halfEdges.length; startId++) {
    if (visited[startId]) continue;
    const cycle: HalfEdge[] = [];
    let curr = startId;
    let guard = 0;
    while (!visited[curr] && guard < halfEdges.length + 5) {
      visited[curr] = 1;
      const he = halfEdges[curr];
      cycle.push(he);
      const list = outgoing[he.to];
      const twinPos = list.indexOf(he.twin);
      const nextPos = (twinPos - 1 + list.length) % list.length;
      curr = list[nextPos];
      guard++;
    }

    // Skip the single exterior face (whose edges are exclusively 'arc-cw')
    const isExterior = cycle.every((e) => e.kind === 'arc-cw');
    if (isExterior) continue;

    // Sample points along the face boundary (including arc midpoints) for accurate area & centroid
    const samples: Point2D[] = [];
    for (const e of cycle) {
      samples.push(vertices[e.from]);
      if (e.kind === 'arc-ccw') {
        const a1 = sortedBoundary[e.from].rad;
        let a2 = sortedBoundary[e.to].rad;
        if (a2 <= a1) a2 += 2 * Math.PI;
        const steps = 6;
        for (let s = 1; s < steps; s++) {
          const a = a1 + ((a2 - a1) * s) / steps;
          samples.push({ x: radius * Math.cos(a), y: radius * Math.sin(a) });
        }
      }
    }

    // Shoelace signed area (should be > 0 for interior CCW faces)
    let signedArea2 = 0;
    for (let i = 0; i < samples.length; i++) {
      const p1 = samples[i];
      const p2 = samples[(i + 1) % samples.length];
      signedArea2 += p1.x * p2.y - p2.x * p1.y;
    }
    const area = signedArea2 / 2;
    if (area > 1) {
      rawFaces.push({ edges: cycle, samples, area });
    }
  }

  // Compute SVG path & interior centroid for each face, then sort top-to-bottom / left-to-right
  const computedFaces: MoserFace[] = rawFaces.map((f) => {
    const first = toSvg(vertices[f.edges[0].from]);
    const commands: string[] = [`M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`];

    for (const e of f.edges) {
      const dst = toSvg(vertices[e.to]);
      if (e.kind === 'arc-ccw') {
        const a1 = sortedBoundary[e.from].rad;
        let a2 = sortedBoundary[e.to].rad;
        if (a2 <= a1) a2 += 2 * Math.PI;
        const largeArc = a2 - a1 > Math.PI ? 1 : 0;
        // In SVG (y down), increasing angle rad goes clockwise visually -> sweepFlag = 1
        commands.push(
          `A ${radius} ${radius} 0 ${largeArc} 1 ${dst.x.toFixed(2)} ${dst.y.toFixed(2)}`,
        );
      } else {
        commands.push(`L ${dst.x.toFixed(2)} ${dst.y.toFixed(2)}`);
      }
    }
    commands.push('Z');

    // Polygon centroid from dense boundary samples (convex faces guarantee centroid is strictly inside!)
    let cxSum = 0;
    let cySum = 0;
    let aSum = 0;
    for (let i = 0; i < f.samples.length; i++) {
      const p1 = f.samples[i];
      const p2 = f.samples[(i + 1) % f.samples.length];
      const cross = p1.x * p2.y - p2.x * p1.y;
      aSum += cross;
      cxSum += (p1.x + p2.x) * cross;
      cySum += (p1.y + p2.y) * cross;
    }
    const denom = 3 * aSum;
    const centroidMath =
      Math.abs(denom) > 1e-6
        ? { x: cxSum / denom, y: cySum / denom }
        : {
            x: f.samples.reduce((acc, p) => acc + p.x, 0) / f.samples.length,
            y: f.samples.reduce((acc, p) => acc + p.y, 0) / f.samples.length,
          };

    return {
      id: 0,
      svgPath: commands.join(' '),
      labelPos: toSvg(centroidMath),
      area: f.area,
    };
  });

  // Sort faces naturally from center outward / spiral angle so counting 1..31 looks visually satisfying!
  computedFaces.sort((f1, f2) => {
    const d1 = Math.hypot(f1.labelPos.x - cx, f1.labelPos.y - cy);
    const d2 = Math.hypot(f2.labelPos.x - cx, f2.labelPos.y - cy);
    const ring1 = Math.floor(d1 / 42);
    const ring2 = Math.floor(d2 / 42);
    if (ring1 !== ring2) return ring1 - ring2;
    const ang1 = Math.atan2(f1.labelPos.y - cy, f1.labelPos.x - cx);
    const ang2 = Math.atan2(f2.labelPos.y - cy, f2.labelPos.x - cx);
    return ang1 - ang2;
  });

  computedFaces.forEach((f, idx) => {
    f.id = idx + 1;
  });

  return {
    n,
    expectedRegions: expected,
    points: displayPoints,
    chords,
    intersections: interiorIntersections,
    faces: computedFaces,
  };
}
