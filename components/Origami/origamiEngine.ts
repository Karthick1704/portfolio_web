/**
 * Origami folding engine. Pure maths, no Three.js, so it can be tested in Node.
 *
 * The sheet lives in the local XY plane. Every step starts from a flat state.
 * A figure is compiled in two passes:
 *   1. fold the sheet, cutting its faces along each crease as it appears;
 *   2. replay with the finished crease pattern, recording the paper's
 *      position and stacking order at the start of every step.
 *
 * Simple folds are hinges: paper left of the crease axis rotates about it.
 * Folds where several creases must move together (square base, petal, reverse
 * folds, opening a pocket) form closed loops that no parent-child hinge tree
 * can express, so each has a closed-form solver below.
 */

export type Vec2 = readonly [number, number];
export type Vec3 = [number, number, number];

export type FaceInfo = {
  /** Centroid on the original, unfolded sheet. */
  rest: Vec2;
  /** Centroid in the flat model at the start of the step. */
  pos: Vec2;
  /** Names given by earlier folds through `mark`. */
  tags: ReadonlySet<string>;
};
export type Selector = (face: FaceInfo) => boolean;

export type Fold = {
  /** Two points on the crease. Paper to the LEFT of from -> to moves. */
  creaseAxis: readonly [Vec2, Vec2];
  /** Which layers take part; a key of the figure's `groups`. */
  pivotGroup: string;
  /** Positive folds toward local +z, negative toward -z. */
  targetAngleDeg: number;
  /** Move the whole group, not only the paper left of the axis. */
  whole?: boolean;
  /** Tag the paper that moved, so later steps can select it. */
  mark?: string;
};

export type Solver =
  | { type: "squareBase" }
  | { type: "waterbomb"; cx: number; cy: number; h: number }
  | { type: "bloom"; from: number; to: number }
  | { type: "petal"; side: 1 | -1 }
  | { type: "reverseLeg"; side: 1 | -1; pivotY: number; creaseDeg: number }
  | { type: "reverseHead"; side: 1 | -1; pivotY: number; creaseDeg: number; at: number; headDeg: number }
  | { type: "openPocket"; front: string; openDeg: number; flatten?: boolean }
  | { type: "pullHull"; front: string; flap: string; baseY: number; size: number; openDeg: number };

export type Pose = {
  /** Local direction that points up in the world. */
  up: Vec3;
  /** Local direction that faces the viewer once the model is upright. */
  toward: Vec3;
  yawDeg?: number;
  /** Tip the model back, away from the viewer. */
  leanDeg?: number;
  /** Height above the table. */
  lift?: number;
  /** Size relative to the automatic framing. */
  scale?: number;
};

export type FoldStep = Partial<Fold> & {
  label: string;
  durationMs: number;
  /** Beat before the fold, while its crease line glows. */
  delayMs: number;
  /** Further folds made in the same movement, applied in order. */
  also?: readonly Fold[];
  /** Coupled folds that need more than one hinge. */
  solver?: Solver;
  /** Fold, then open again, leaving only the crease. */
  precrease?: boolean;
  pose?: Pose;
};

export type FigureGeometry = {
  sheet: readonly Vec2[];
  groups: Record<string, Selector>;
  steps: readonly FoldStep[];
};

type Face = { rest: Vec2[]; pos: Vec3[]; births: number[]; tags: Set<string>; offset: number };

export type CompiledStep = {
  /** Corner positions of every face when the step starts. */
  start: Vec3[][];
  /** Per-face stacking offset before and after, measured along the face normal. */
  offset: Float32Array;
  offsetEnd: Float32Array;
  tags: Set<string>[];
  /** Glowing crease segments, in local coordinates. */
  creases: [Vec2, Vec2][];
  center: Vec3;
  radius: number;
};

export type Compiled = {
  rest: Vec2[][];
  /** Step that created each polygon edge; -1 is the sheet's own border, Infinity is never drawn. */
  births: number[][];
  steps: CompiledStep[];
  end: { center: Vec3; radius: number };
  /** Write all corner positions for step `index` at fold amount 0..1. */
  evaluate: (index: number, amount: number, out: Vec3[][]) => void;
};

const EPS = 1e-7;
const RAD = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ───────────── Hand-folding easing ───────────── */

/**
 * How a hand folds paper: a quick lift, slowing as the edge is lined up, then
 * a press that springs back a touch and settles. Flat folds rebound off the
 * layer below (never past 1); folds into free air may overshoot.
 */
export function handFold(t: number, freeAir = false): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const travel = (1 - Math.pow(1 - t, 3.2)) * smooth(0, 0.16, t + 0.02);
  const press = smooth(0.5, 0.8, t);
  const base = lerp(travel * 0.955, 1, press);
  const s = Math.max(0, t - 0.66) / 0.34;
  const spring = 0.05 * Math.exp(-4.2 * s) * Math.sin(s * Math.PI * 2.6) * smooth(0, 0.12, s) * (1 - smooth(0.82, 1, s));
  return freeAir ? base + spring * 1.3 : Math.min(1, base - Math.abs(spring));
}

/* ───────────── Geometry helpers ───────────── */

const centroid = (poly: readonly (readonly number[])[]): Vec2 => {
  let x = 0, y = 0;
  for (const p of poly) { x += p[0]; y += p[1]; }
  return [x / poly.length, y / poly.length];
};

const info = (f: { rest: Vec2[]; tags: Set<string> }, pos: readonly (readonly number[])[]): FaceInfo => ({ rest: centroid(f.rest), pos: centroid(pos), tags: f.tags });

const sideOf = (a: Vec2, b: Vec2, p: readonly number[]) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** Cut every selected face that the line a-b crosses. `space` picks folded or unfolded coordinates. */
function cut(faces: Face[], a: Vec2, b: Vec2, pick: Selector, step: number, space: "pos" | "rest" = "pos"): Face[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const out: Face[] = [];
  for (const f of faces) {
    const d = f[space].map(p => sideOf(a, b, p) / len).map(v => (Math.abs(v) < 1e-6 ? 0 : v));
    if (!(d.some(v => v > 0) && d.some(v => v < 0)) || !pick(info(f, f.pos))) { out.push(f); continue; }
    const half = (sign: number): Face => {
      const rest: Vec2[] = [], pos: Vec3[] = [], births: number[] = [];
      const n = d.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, di = d[i] * sign, dj = d[j] * sign;
        if (di >= 0) {
          rest.push(f.rest[i]); pos.push(f.pos[i]);
          // An edge that leaves through a corner lying on the cut becomes part of the crease.
          births.push(di === 0 && dj < 0 ? step : f.births[i]);
        }
        if ((di > 0 && dj < 0) || (di < 0 && dj > 0)) {
          const t = di / (di - dj);
          rest.push([lerp(f.rest[i][0], f.rest[j][0], t), lerp(f.rest[i][1], f.rest[j][1], t)]);
          pos.push([lerp(f.pos[i][0], f.pos[j][0], t), lerp(f.pos[i][1], f.pos[j][1], t), lerp(f.pos[i][2], f.pos[j][2], t)]);
          births.push(di > 0 ? step : f.births[i]);
        }
      }
      return { rest, pos, births, tags: new Set(f.tags), offset: f.offset };
    };
    out.push(half(1), half(-1));
  }
  return out;
}

function rotateAbout(p: Vec3, a: Vec2, b: Vec2, rad: number): Vec3 {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
  const x = p[0] - a[0], y = p[1] - a[1], z = p[2];
  const c = Math.cos(rad), s = Math.sin(rad), dot = (x * ux + y * uy) * (1 - c);
  return [a[0] + x * c + uy * z * s + ux * dot, a[1] + y * c - ux * z * s + uy * dot, z * c + (ux * y - uy * x) * s];
}

/** Position of flat point p inside triangle abc after its corners move to A, B, C. */
function carry(p: readonly number[], a: Vec2, b: Vec2, c: Vec2, A: Vec3, B: Vec3, C: Vec3): Vec3 {
  const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
  const u = ((b[1] - c[1]) * (p[0] - c[0]) + (c[0] - b[0]) * (p[1] - c[1])) / den;
  const v = ((c[1] - a[1]) * (p[0] - c[0]) + (a[0] - c[0]) * (p[1] - c[1])) / den;
  const w = 1 - u - v;
  return [u * A[0] + v * B[0] + w * C[0], u * A[1] + v * B[1] + w * C[1], u * A[2] + v * B[2] + w * C[2]];
}

/* ───────────── Coupled-fold solvers ───────────── */

type Mover = (p: Vec3, rest: Vec2, t: number) => Vec3;
type Solved = {
  /** `hidden` cuts let paper flex there without drawing a crease. */
  cuts: { a: Vec2; b: Vec2; pick: Selector; space?: "pos" | "rest"; hidden?: boolean }[];
  /** Returns the motion for a face, or null if it stays put. */
  motion: (f: FaceInfo) => Mover | null;
  creases: [Vec2, Vec2][];
  /** Fold amount at which layers are almost, but not quite, flat. */
  probe?: number;
};

const R2 = Math.SQRT1_2;
/** Where the kite creases of a petal fold meet the edge of the square base. */
const KITE = 1 - R2;
/** Opening angle at which a pocket's faces and edges are spread equally. */
const EVEN = Math.acos(Math.sqrt(R2));

/** Flat square to square base: four corners meet while two sides tuck inside. */
function squareBase(): Solved {
  const any: Selector = () => true;
  return {
    cuts: [
      { a: [-1, -1], b: [1, 1], pick: any },
      { a: [1, -1], b: [-1, 1], pick: any },
      { a: [-1, 0], b: [1, 0], pick: any },
      { a: [0, -1], b: [0, 1], pick: any },
    ],
    creases: [[[-0.5, -0.5], [0.5, 0.5]], [[0.5, -0.5], [-0.5, 0.5]], [[-1, 0], [1, 0]]],
    motion: f => {
      const up = f.pos[1] > 0 ? 1 : -1, right = f.pos[0] > 0 ? 1 : -1;
      const sidePanel = Math.abs(f.pos[0]) > Math.abs(f.pos[1]);
      return (p, _r, t) => {
        const phi = t * Math.PI / 2, c = Math.cos(phi), s = Math.sin(phi);
        const ax = Math.abs(p[0]), ay = Math.abs(p[1]);
        let q: Vec3;
        if (!sidePanel) q = [p[0], up * ay * c, ay * s];
        else {
          // Side corner: fixed distance from the centre and from both neighbours.
          const ez = 2 * s / (1 + s * s), ex = (1 - s * s) / (1 + s * s);
          const n = 2 * ay, e = ax - ay;
          q = [right * (n * 0.5 + e * ex), up * n * 0.5 * c, n * 0.5 * s + e * ez];
        }
        // Roll the model so the near corner stays on the table.
        return [q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c];
      };
    },
  };
}

/** Petal fold: lift one flap's tip while its two edges swing in to the centre. */
function petal(side: 1 | -1): Solved {
  const onSide: Selector = f => f.rest[1] * side > 0;
  const k = KITE;
  const m = (x: number, y: number): Vec2 => [x, y * side];
  return {
    cuts: [
      { a: m(0, 1), b: m(k, k), pick: f => onSide(f) && f.rest[0] > 0 && Math.abs(f.rest[0]) < Math.abs(f.rest[1]), space: "rest" },
      { a: m(0, 1), b: m(-k, k), pick: f => onSide(f) && f.rest[0] < 0 && Math.abs(f.rest[0]) < Math.abs(f.rest[1]), space: "rest" },
      { a: m(1, 0), b: m(k, k), pick: f => onSide(f) && f.rest[0] > 0 && Math.abs(f.rest[0]) > Math.abs(f.rest[1]), space: "rest" },
      { a: m(-1, 0), b: m(-k, k), pick: f => onSide(f) && f.rest[0] < 0 && Math.abs(f.rest[0]) > Math.abs(f.rest[1]), space: "rest" },
      { a: m(-k, k), b: m(k, k), pick: f => onSide(f) && Math.abs(f.rest[0]) < Math.abs(f.rest[1]), space: "rest" },
    ],
    creases: [[[-k, -k], [k, -k]], [[0, -1], [k, -k]], [[0, -1], [-k, -k]]],
    motion: f => {
      if (!onSide(f)) return null;
      const sx = f.rest[0] > 0 ? 1 : -1;
      const x = Math.abs(f.rest[0]), y = Math.abs(f.rest[1]);
      const tip: Vec2 = [0, 1], A: Vec2 = [k, k], Q: Vec2 = [0.5, 0.5], E: Vec2 = [1, 0], M: Vec2 = [0, k];
      const inner = x < y;
      const kite = inner && y > k && (1 - k) * x < k * (1 - y); // between the centre line and tip-A
      const edge = inner ? y > k && !kite : (1 - k) * y > k * (1 - x); // swings in with the raw edge
      if (!kite && !edge) return null;
      return (_p, r, t) => {
        const th = t * Math.PI, half = th / 2;
        const tipP: Vec3 = [0, -k - R2 * Math.cos(th), side * R2 * Math.sin(th)];
        const AP: Vec3 = [sx * k, -k, 0];
        const q: Vec2 = [Math.abs(r[0]), Math.abs(r[1])];
        if (kite) return carry(q, tip, A, M, tipP, AP, [0, -k, 0]);
        // Edge point Q keeps its distance to A, to the lifted tip and to the resting corner.
        const reach = k * Math.hypot(2 * k, 2 * R2 * Math.cos(half));
        const alpha = Math.atan2(2 * R2 * Math.cos(half), 2 * k) + Math.acos(Math.min(1, 2 * k * k / reach));
        const along = k * Math.cos(alpha), out = k * Math.sin(alpha);
        const QP: Vec3 = [sx * (k - along), -k - out * Math.cos(half), side * out * Math.sin(half)];
        return inner ? carry(q, tip, A, Q, tipP, AP, QP) : carry(q, Q, A, E, QP, AP, [0, -1, 0]);
      };
    },
  };
}

const legTiming = (t: number) => ({
  spread: smooth(0, 0.3, t) * (1 - smooth(0.52, 1, t)),
  swing: smooth(0.22, 0.58, t),
});
/** How far a reversed tip has turned while its two sides are spread by `beta`; 2 * crease once shut. */
const reversed = (crease: number, beta: number) => 2 * Math.atan2(Math.sin(crease) * Math.cos(beta), Math.cos(crease));

/** Inside reverse fold: open the body a little and push a leg up between its layers. */
function reverseLeg(side: 1 | -1, pivotY: number, creaseDeg: number): Solved {
  const phi = creaseDeg * RAD, sp = Math.sin(phi), cp = Math.cos(phi);
  const a: Vec2 = [0, pivotY], b: Vec2 = [side * sp, pivotY - cp];
  const onLeg: Selector = f => f.pos[0] * side > 0;
  const below = (p: readonly number[]) => sideOf(a, b, p) * side < 0;
  return {
    cuts: [{ a, b, pick: onLeg }],
    creases: [[a, [side * sp * 0.15, pivotY - cp * 0.15]]],
    probe: 0.93,
    motion: f => {
      const s = f.rest[1] > 0 ? 1 : -1;
      if (!onLeg(f)) return null; // only this half of the body opens
      const leg = below(f.pos);
      return (p, _r, t) => {
        const { spread, swing } = legTiming(t);
        const beta = spread * 74 * RAD;
        if (!leg) return [p[0] * Math.cos(beta), p[1], s * Math.abs(p[0]) * Math.sin(beta)];
        const along = Math.abs(p[0]) / sp, down = pivotY - p[1] - along * cp, w = reversed(phi, beta) * swing;
        return [
          side * (down * Math.sin(w) + along * sp * Math.cos(beta)),
          pivotY - down * Math.cos(w) - along * cp,
          s * along * sp * Math.sin(beta),
        ];
      };
    },
  };
}

/** The same fold near the tip of the raised neck, to make the head. */
function reverseHead(side: 1 | -1, pivotY: number, creaseDeg: number, at: number, headDeg: number): Solved {
  const w = 2 * creaseDeg * RAD;
  const d: Vec2 = [side * Math.sin(w), -Math.cos(w)];
  const n: Vec2 = [side * d[1], -side * d[0]]; // across the neck, toward its open edge
  const H: Vec2 = [d[0] * at, pivotY + d[1] * at];
  const clear = at * 0.66; // where the neck comes out from between the body's layers
  const J: Vec2 = [d[0] * clear, pivotY + d[1] * clear];
  const ph = headDeg * RAD;
  const l: Vec2 = [d[0] * Math.cos(ph) + n[0] * Math.sin(ph), d[1] * Math.cos(ph) + n[1] * Math.sin(ph)];
  const b: Vec2 = [H[0] + l[0], H[1] + l[1]];
  const neck: Selector = f => f.tags.has(side > 0 ? "neck" : "tail");
  return {
    cuts: [{ a: H, b, pick: neck }, { a: J, b: [J[0] + n[0], J[1] + n[1]], pick: neck, hidden: true }],
    creases: [[H, [H[0] + l[0] * 0.09, H[1] + l[1] * 0.09]]],
    probe: 0.93,
    motion: f => {
      if (!neck(f)) return null;
      const s = f.rest[1] > 0 ? 1 : -1;
      const split = (p: readonly number[]) => {
        const x = p[0], y = p[1] - pivotY;
        return { along: x * d[0] + y * d[1], across: x * n[0] + y * n[1] };
      };
      const c = split(f.pos);
      const head = (c.along - at) * Math.sin(ph) > c.across * Math.cos(ph);
      return (p, _r, t) => {
        const { spread, swing } = legTiming(t);
        const q = split(p);
        // Only the top of the neck opens; lower down it is held shut between the body's layers.
        const flex = smooth(clear, at, q.along);
        const beta = spread * 62 * RAD * (head ? 1 : flex);
        let along = q.along, across = q.across * Math.cos(beta);
        let z = q.across * Math.sin(beta);
        if (head) {
          const onCrease = q.across / Math.sin(ph), beyond = q.along - at - onCrease * Math.cos(ph), turn = reversed(ph, beta) * swing;
          along = at + onCrease * Math.cos(ph) + beyond * Math.cos(turn);
          across = onCrease * Math.sin(ph) * Math.cos(beta) + beyond * Math.sin(turn);
          z = onCrease * Math.sin(ph) * Math.sin(beta);
        }
        return [along * d[0] + across * n[0], pivotY + along * d[1] + across * n[1], s * z];
      };
    },
  };
}

/** Pocket with a right-angled top at the origin, opened front to back like a hat. */
function openPocket(front: Selector, openDeg: number, flatten: boolean): Solved {
  return {
    cuts: [{ a: [0, 1], b: [0, -1], pick: () => true }],
    creases: [[[0, 0], [0, -0.5]]],
    motion: f => {
      const s = front(f) ? 1 : -1, sx = f.pos[0] > 0 ? 1 : -1;
      return (p, _r, t) => {
        // Side edges close as the faces open, keeping each panel's 45 degree corner:
        // cos(beta) * cos(gamma) = cos(45). Going fully flat, drive whichever angle moves slower.
        let beta = t * openDeg * RAD, cg: number, sg: number;
        if (flatten && t > 0.5) {
          const gamma = 2 * (1 - t) * EVEN;
          cg = Math.cos(gamma); sg = Math.sin(gamma); beta = Math.acos(Math.min(1, R2 / cg));
        } else {
          if (flatten) beta = 2 * t * EVEN;
          cg = Math.min(1, R2 / Math.cos(beta)); sg = Math.sqrt(1 - cg * cg);
        }
        const edge = Math.abs(p[0]) / R2, mid = -p[1] - Math.abs(p[0]);
        const q: Vec3 = [sx * edge * sg, -mid * Math.cos(beta) - edge * cg, s * mid * Math.sin(beta)];
        if (!flatten) return q;
        // Turn with the paper so it is face-on again once flat.
        const r = t * Math.PI / 2;
        return [q[0] * Math.cos(r) + q[2] * Math.sin(r), q[1], q[2] * Math.cos(r) - q[0] * Math.sin(r)];
      };
    },
  };
}

/** Classic last move of a paper boat: pull the two outer tips apart and the hull opens. */
function pullHull(front: Selector, flap: string, baseY: number, size: number, openDeg: number): Solved {
  const notFlap: Selector = f => !f.tags.has(flap);
  return {
    cuts: [{ a: [1, baseY], b: [-1, baseY], pick: notFlap }],
    creases: [[[-size, baseY], [size, baseY]]],
    motion: f => {
      const s = front(f) ? 1 : -1, sx = f.pos[0] > 0 ? 1 : -1;
      const isFlap = f.tags.has(flap);
      if (!isFlap && f.pos[1] > baseY) return null; // the sail stays still
      const M: Vec2 = [size, baseY], L: Vec2 = [0, 0], F: Vec2 = [0, baseY * 2];
      return (p, _r, t) => {
        const al = t * openDeg * RAD;
        const q: Vec2 = [Math.abs(p[0]), p[1]];
        const y = baseY - (baseY - q[1]) * Math.cos(al), z = s * (baseY - q[1]) * Math.sin(al);
        if (!isFlap) return [p[0], y, z];
        // The tip keeps its distance to the hull corner and to the rim's midpoint.
        const mu = Math.atan2(1, Math.cos(al)), reach = size * Math.SQRT2;
        const LP: Vec3 = [sx * (size - reach * Math.cos(mu)), baseY + reach * Math.sin(mu), 0];
        const FP: Vec3 = [0, baseY - size * Math.cos(al), s * size * Math.sin(al)];
        return carry(q, M, L, F, [sx * size, baseY, 0], LP, FP);
      };
    },
  };
}

/**
 * Waterbomb base on a square patch of half-width h centred at (cx, cy): the top
 * quarter swings down over the bottom one while both sides tuck in between.
 * The paper below the patch stays on the table.
 */
function waterbomb(cx: number, cy: number, h: number): Solved {
  const inPatch: Selector = f => f.pos[1] > cy - h;
  const O: Vec2 = [cx, cy], O3: Vec3 = [cx, cy, 0];
  return {
    cuts: [
      // First separate the patch from the paper below it; this edge is not a crease.
      { a: [cx - h, cy - h], b: [cx + h, cy - h], pick: () => true, hidden: true },
      { a: [cx - h, cy - h], b: [cx + h, cy + h], pick: inPatch },
      { a: [cx + h, cy - h], b: [cx - h, cy + h], pick: inPatch },
      { a: [cx - h, cy], b: [cx + h, cy], pick: inPatch },
    ],
    creases: [[[cx - h / 2, cy - h / 2], [cx + h / 2, cy + h / 2]], [[cx + h / 2, cy - h / 2], [cx - h / 2, cy + h / 2]], [[cx - h, cy], [cx + h, cy]]],
    motion: f => {
      const x = f.pos[0] - cx, y = f.pos[1] - cy;
      if (y < -Math.abs(x)) return null;
      const sx = x > 0 ? 1 : -1, side = Math.abs(x) > Math.abs(y), upper = y > 0;
      return (p, _r, t) => {
        const th = t * Math.PI, c = Math.cos(th), s = Math.sin(th);
        if (!side) return [p[0], cy + (p[1] - cy) * c, (p[1] - cy) * s];
        // The side's middle point keeps its distance to the centre and to both corners.
        const cot = th < 1e-6 ? 1e6 : 1 / Math.tan(th / 2), d = 2 * h / (2 + cot * cot);
        const P: Vec3 = [cx + sx * (h - d), cy - d, d * cot];
        const corner: Vec2 = [cx + sx * h, upper ? cy + h : cy - h];
        const moved: Vec3 = upper ? [cx + sx * h, cy + h * c, h * s] : [cx + sx * h, cy - h, 0];
        return carry(p, O, corner, [cx + sx * h, cy], O3, moved, P);
      };
    },
  };
}

/**
 * Four-petal bloom: eight creases around the centre of a square, folded with
 * fourfold symmetry. `from` and `to` are the petal spines' angles above the table.
 */
function bloom(from: number, to: number): Solved {
  const any: Selector = () => true;
  return {
    cuts: [
      { a: [-1, -1], b: [1, 1], pick: any },
      { a: [1, -1], b: [-1, 1], pick: any },
      { a: [-1, 0], b: [1, 0], pick: any },
      { a: [0, -1], b: [0, 1], pick: any },
    ],
    creases: [[[-1, -1], [1, 1]], [[-1, 1], [1, -1]], [[-1, 0], [1, 0]], [[0, -1], [0, 1]]],
    motion: f => {
      const sx = f.rest[0] > 0 ? 1 : -1, sy = f.rest[1] > 0 ? 1 : -1;
      const alongX = Math.abs(f.rest[0]) > Math.abs(f.rest[1]);
      const M: Vec2 = alongX ? [sx, 0] : [0, sy], C: Vec2 = [sx, sy];
      return (_p, r, t) => {
        const a = (from + (to - from) * t) * RAD;
        // Keep the 45 degrees between a petal spine (a) and the fold beside it (b).
        const A = R2 * Math.cos(a), B = Math.sin(a);
        const b = Math.atan2(B, A) - Math.acos(Math.min(1, R2 / Math.hypot(A, B)));
        const M3: Vec3 = [M[0] * Math.cos(b), M[1] * Math.cos(b), Math.sin(b)];
        const C3: Vec3 = [sx * Math.cos(a), sy * Math.cos(a), Math.SQRT2 * Math.sin(a)];
        return carry(r, [0, 0], M, C, [0, 0, 0], M3, C3);
      };
    },
  };
}

function solve(s: Solver, groups: Record<string, Selector>): Solved {
  switch (s.type) {
    case "squareBase": return squareBase();
    case "waterbomb": return waterbomb(s.cx, s.cy, s.h);
    case "bloom": return bloom(s.from, s.to);
    case "petal": return petal(s.side);
    case "reverseLeg": return reverseLeg(s.side, s.pivotY, s.creaseDeg);
    case "reverseHead": return reverseHead(s.side, s.pivotY, s.creaseDeg, s.at, s.headDeg);
    case "openPocket": return openPocket(groups[s.front], s.openDeg, !!s.flatten);
    case "pullHull": return pullHull(groups[s.front], s.flap, s.baseY, s.size, s.openDeg);
  }
}

/* ───────────── Stacking order ───────────── */

/** Shared area of two convex polygons: its centroid, or null if they barely touch. */
function overlap(a: Vec3[], b: Vec3[]): Vec2 | null {
  const area2 = (q: readonly (readonly number[])[]) => q.reduce((sum, p, i) => { const r = q[(i + 1) % q.length]; return sum + p[0] * r[1] - r[0] * p[1]; }, 0);
  const ccw = area2(b) > 0 ? b : [...b].reverse();
  let out: Vec2[] = a.map(p => [p[0], p[1]]);
  for (let i = 0; i < ccw.length && out.length; i++) {
    const u: Vec2 = [ccw[i][0], ccw[i][1]], w = ccw[(i + 1) % ccw.length], v: Vec2 = [w[0], w[1]];
    const next: Vec2[] = [];
    for (let j = 0; j < out.length; j++) {
      const p = out[j], q = out[(j + 1) % out.length], dp = sideOf(u, v, p), dq = sideOf(u, v, q);
      if (dp >= 0) next.push(p);
      if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const t = dp / (dp - dq); next.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]); }
    }
    out = next;
  }
  if (out.length < 3 || Math.abs(area2(out)) < 4e-5) return null;
  return centroid(out);
}

type Plane = { n: Vec3; d: number };
const planeOf = (poly: Vec3[]): Plane => {
  // Newell's method copes with any convex polygon.
  const n: Vec3 = [0, 0, 0], c: Vec3 = [0, 0, 0];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]);
    c[0] += p[0] / poly.length; c[1] += p[1] / poly.length; c[2] += p[2] / poly.length;
  }
  const len = Math.hypot(...n) || 1;
  n[0] /= len; n[1] /= len; n[2] /= len;
  return { n, d: n[0] * c[0] + n[1] * c[1] + n[2] * c[2] };
};

/** Pairs of faces that share part of an edge on the unfolded sheet. */
function neighbours(rest: Vec2[][]): [number, number][] {
  const out: [number, number][] = [];
  const touch = (p: Vec2[], q: Vec2[]) => p.some((a, i) => {
    const b = p[(i + 1) % p.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const along = (v: Vec2) => ((v[0] - a[0]) * (b[0] - a[0]) + (v[1] - a[1]) * (b[1] - a[1])) / len;
    return q.some((c, j) => {
      const d = q[(j + 1) % q.length];
      if (Math.abs(sideOf(a, b, c)) / len > 1e-5 || Math.abs(sideOf(a, b, d)) / len > 1e-5) return false;
      const s = along(c), t = along(d);
      return Math.min(len, Math.max(s, t)) - Math.max(0, Math.min(s, t)) > 1e-4;
    });
  });
  for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) if (touch(rest[i], rest[j])) out.push([i, j]);
  return out;
}

/**
 * Read the layer order from an almost-closed fold, then number the layers from
 * the middle out. Joined faces that lie unfolded are one panel and share a layer.
 */
function stack(nearly: Vec3[][], flat: Vec3[][], prev: Float32Array, joined: [number, number][]): Float32Array {
  const TINY = 2e-5;
  const planes = nearly.map((poly, i) => { const pl = planeOf(poly); return { n: pl.n, d: pl.d + prev[i] * TINY }; });
  const n = flat.length;
  const facing = flat.map(poly => Math.sign(planeOf(poly).n[2]) || 1);
  const panel = Int32Array.from({ length: n }, (_, i) => i);
  const root = (i: number): number => (panel[i] === i ? i : (panel[i] = root(panel[i])));
  for (const [i, j] of joined) if (facing[i] === facing[j]) panel[root(i)] = root(j);
  const above: number[][] = Array.from({ length: n }, () => []);
  const indeg = new Int32Array(n);
  const heightAt = (pl: Plane, p: Vec2) => (pl.d - pl.n[0] * p[0] - pl.n[1] * p[1]) / pl.n[2];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const pi = root(i), pj = root(j);
    if (pi === pj) continue;
    const c = overlap(flat[i], flat[j]);
    if (!c || Math.abs(planes[i].n[2]) < 0.2 || Math.abs(planes[j].n[2]) < 0.2) continue;
    const dz = heightAt(planes[j], c) - heightAt(planes[i], c);
    if (Math.abs(dz) < TINY * 0.2) continue;
    const [low, high] = dz > 0 ? [pi, pj] : [pj, pi];
    above[low].push(high); indeg[high]++;
  }
  const level = new Int32Array(n);
  const queue: number[] = [];
  const done = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (!indeg[i]) queue.push(i);
  for (let seen = 0; seen < n; ) {
    if (!queue.length) { // defensive: break a cycle rather than hang
      const k = level.findIndex((_, i) => !done[i]);
      queue.push(k); indeg[k] = 0;
    }
    const i = queue.shift()!;
    if (done[i]) continue;
    done[i] = 1; seen++;
    for (const j of above[i]) { level[j] = Math.max(level[j], level[i] + 1); if (--indeg[j] === 0) queue.push(j); }
  }
  const top = Math.max(...level);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = (level[root(i)] - top / 2) * facing[i];
  return out;
}

/* ───────────── Compiler ───────────── */

const bounds = (state: Vec3[][]) => {
  const lo: Vec3 = [Infinity, Infinity, Infinity], hi: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const poly of state) for (const p of poly) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  const center: Vec3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  let radius = 0;
  for (const poly of state) for (const p of poly) radius = Math.max(radius, Math.hypot(p[0] - center[0], p[1] - center[1], p[2] - center[2]));
  return { center, radius };
};

const foldsOf = (s: FoldStep): Fold[] => [
  ...(s.creaseAxis && s.pivotGroup && s.targetAngleDeg !== undefined
    ? [{ creaseAxis: s.creaseAxis, pivotGroup: s.pivotGroup, targetAngleDeg: s.targetAngleDeg, whole: s.whole, mark: s.mark }] : []),
  ...(s.also ?? []),
];

/** Portion of a crease axis that actually lies on paper. */
function onPaper(faces: { pos: Vec3[] }[], a: Vec2, b: Vec2): [Vec2, Vec2] | null {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
  let lo = Infinity, hi = -Infinity;
  for (const f of faces) for (const p of f.pos) {
    if (Math.abs(sideOf(a, b, p)) / len > 1e-5) continue;
    const t = (p[0] - a[0]) * ux + (p[1] - a[1]) * uy;
    lo = Math.min(lo, t); hi = Math.max(hi, t);
  }
  return hi - lo > 0.01 ? [[a[0] + ux * lo, a[1] + uy * lo], [a[0] + ux * hi, a[1] + uy * hi]] : null;
}

export function compileFigure(fig: FigureGeometry): Compiled {
  const any: Selector = () => true;
  const group = (name: string): Selector => {
    if (name === "all") return any;
    const g = fig.groups[name];
    if (!g) throw new Error(`Unknown pivotGroup "${name}"`);
    return g;
  };

  /** Bind a step to concrete faces: who moves, and how. */
  const bind = (step: FoldStep, faces: Face[]): ((i: number, c: number, t: number) => Vec3) => {
    const infos = faces.map(f => info(f, f.pos));
    const solved = step.solver ? solve(step.solver, { ...fig.groups, all: any }) : null;
    const movers = solved ? infos.map(solved.motion) : null;
    const folds = foldsOf(step).map(fold => {
      const pick = group(fold.pivotGroup), [a, b] = fold.creaseAxis;
      return { a, b, rad: fold.targetAngleDeg * RAD, moves: infos.map(f => pick(f) && (!!fold.whole || sideOf(a, b, f.pos) > 0)) };
    });
    return (i, c, t) => {
      let p = faces[i].pos[c];
      for (const f of folds) if (f.moves[i]) p = rotateAbout(p, f.a, f.b, f.rad * t);
      const m = movers?.[i];
      return m ? m(p, faces[i].rest[c], t) : p;
    };
  };

  let joined: [number, number][] = [];
  const run = (faces: Face[], record?: CompiledStep[], movers?: ((i: number, c: number, t: number) => Vec3)[]): Face[] => {
    fig.steps.forEach((step, k) => {
      const folds = foldsOf(step);
      for (const f of folds) if (!f.whole) faces = cut(faces, f.creaseAxis[0], f.creaseAxis[1], group(f.pivotGroup), k);
      const solved = step.solver ? solve(step.solver, { ...fig.groups, all: any }) : null;
      for (const c of solved?.cuts ?? []) faces = cut(faces, c.a, c.b, c.pick, c.hidden ? Infinity : k, c.space);

      const move = bind(step, faces);
      const at = (t: number) => faces.map((f, i) => f.pos.map((_, c) => move(i, c, t)));
      const moved = folds.map(f => faces.map(face => { const q = info(face, face.pos); return group(f.pivotGroup)(q) && (!!f.whole || sideOf(f.creaseAxis[0], f.creaseAxis[1], q.pos) > 0); }));
      const end = step.precrease ? faces.map(f => f.pos) : at(1);

      if (record && movers) {
        const offset = Float32Array.from(faces, f => f.offset);
        const isFlat = end.every(poly => poly.every(p => Math.abs(p[2]) < 1e-5));
        const still = step.precrease || (!folds.length && !solved);
        const offsetEnd = still || !isFlat ? offset.slice() : stack(at(solved?.probe ?? 0.968), end, offset, joined);
        const box = bounds(faces.map(f => f.pos));
        const creases = [
          ...folds.map(f => onPaper(faces.filter(face => group(f.pivotGroup)(info(face, face.pos))), f.creaseAxis[0], f.creaseAxis[1])),
          ...(solved?.creases ?? []),
        ].filter((c): c is [Vec2, Vec2] => !!c);
        record.push({ start: faces.map(f => f.pos), offset, offsetEnd, tags: faces.map(f => new Set(f.tags)), creases, ...box });
        movers.push(move);
        faces = faces.map((f, i) => ({ ...f, offset: offsetEnd[i] }));
      }

      faces = faces.map((f, i) => {
        const tags = new Set(f.tags);
        folds.forEach((fold, n) => { if (fold.mark && moved[n][i]) tags.add(fold.mark); });
        if (step.solver?.type === "reverseLeg") {
          const s = step.solver, q = centroid(f.pos), phi = s.creaseDeg * RAD;
          if (q[0] * s.side > 0 && sideOf([0, s.pivotY], [s.side * Math.sin(phi), s.pivotY - Math.cos(phi)], q) * s.side < 0) tags.add(s.side > 0 ? "neck" : "tail");
        }
        return { ...f, tags, pos: end[i].map(p => p.map(v => (Math.abs(v) < EPS ? 0 : v)) as Vec3) };
      });
    });
    return faces;
  };

  const sheet = (): Face => ({ rest: fig.sheet.map(p => [p[0], p[1]] as Vec2), pos: fig.sheet.map(p => [p[0], p[1], 0] as Vec3), births: fig.sheet.map(() => -1), tags: new Set(), offset: 0 });
  const pattern = run([sheet()]).map(f => ({ ...f, pos: f.rest.map(p => [p[0], p[1], 0] as Vec3), tags: new Set<string>() }));

  joined = neighbours(pattern.map(f => f.rest));

  const steps: CompiledStep[] = [];
  const movers: ((i: number, c: number, t: number) => Vec3)[] = [];
  const last = run(pattern, steps, movers);

  return {
    rest: pattern.map(f => f.rest),
    births: pattern.map(f => f.births),
    steps,
    end: bounds(last.map(f => f.pos)),
    evaluate(index, amount, out) {
      const step = fig.steps[index], move = movers[index];
      // A pre-crease closes most of the way, then opens flat again.
      const t = step.precrease ? Math.sin(clamp01(amount) * Math.PI) * 0.94 : amount;
      for (let i = 0; i < out.length; i++) for (let c = 0; c < out[i].length; c++) {
        const p = move(i, c, t), q = out[i][c];
        q[0] = p[0]; q[1] = p[1]; q[2] = p[2];
      }
    },
  };
}
