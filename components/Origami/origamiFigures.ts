import type { FaceInfo, FigureGeometry, Pose, Selector } from "./origamiEngine";

/**
 * The five origami figures, as data.
 *
 * Every figure starts as a square sheet in the local XY plane, white side up
 * (+z). Creases are given in the coordinates of the model as it lies flat at
 * the start of that step, and paper to the LEFT of `creaseAxis` moves.
 */
export type OrigamiFigure = FigureGeometry & {
  id: "crane" | "plane" | "boat" | "fox" | "kabuto" | "frog" | "lily";
  /** Paper colours for the two sides; ivory and pale blue when omitted. */
  paper?: { front: number; back: number };
  /** What the finished model does while it rests. */
  finale?: "hop" | "bloom";
  name: string;
  difficulty: "Easy" | "Medium" | "Hard";
  /** The 11-character video ID. While null, the guide panel links to a YouTube search instead of a broken player. */
  youtubeId: string | null;
  youtubeUrl: string;
  youtubeTitle: string;
};

const search = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

const FACE_UP: Pose = { up: [0, 0, 1], toward: [0, -1, 0] };
const FACE_DOWN: Pose = { up: [0, 0, -1], toward: [0, -1, 0] };
const turnOver = (pose: Pose) => ({ label: "Turn the model over", durationMs: 900, delayMs: 160, pose });

const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
const DIAMOND = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

const tagged = (name: string): Selector => f => f.tags.has(name);
const R2 = Math.SQRT1_2;
const tan = (deg: number) => Math.tan(deg * Math.PI / 180);

/* ───────────── 1. Crane ───────────── */

const LEG = tan(11.25); // the legs narrow to the centre line, so their crease halves 22.5 degrees
const KITE = 1 - R2;
const wing = (side: 1 | -1): Selector => f => f.rest[1] * side > KITE && Math.abs(f.rest[0]) < Math.abs(f.rest[1]);

const crane: OrigamiFigure = {
  id: "crane",
  name: "Paper Crane",
  difficulty: "Hard",
  youtubeId: null, // TODO: replace with verified YouTube ID
  youtubeUrl: search("origami paper crane step by step tutorial"),
  youtubeTitle: "How to fold a paper crane",
  sheet: DIAMOND,
  groups: {
    front: f => f.rest[1] > 0,
    back: f => f.rest[1] < 0,
    wingFront: wing(1),
    wingBack: wing(-1),
  },
  steps: [
    { label: "Crease one diagonal and unfold", creaseAxis: [[-1, 0], [1, 0]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1500, delayMs: 380, precrease: true, pose: FACE_UP },
    { label: "Crease the other diagonal and unfold", creaseAxis: [[0, 1], [0, -1]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1500, delayMs: 280, precrease: true },
    { label: "Bring all four corners together", solver: { type: "squareBase" }, durationMs: 2100, delayMs: 420 },
    { label: "Petal-fold the front flap up", solver: { type: "petal", side: 1 }, durationMs: 1900, delayMs: 420 },
    turnOver(FACE_DOWN),
    { label: "Petal-fold the other flap up", solver: { type: "petal", side: -1 }, durationMs: 1900, delayMs: 360 },
    {
      label: "Narrow both legs to the centre", creaseAxis: [[0, -1], [-LEG * 1.2, 0.2]], pivotGroup: "back", targetAngleDeg: -180, durationMs: 1300, delayMs: 360,
      also: [{ creaseAxis: [[LEG * 1.2, 0.2], [0, -1]], pivotGroup: "back", targetAngleDeg: -180 }],
    },
    turnOver(FACE_UP),
    {
      label: "Narrow the legs on this side too", creaseAxis: [[0, -1], [-LEG * 1.2, 0.2]], pivotGroup: "front", targetAngleDeg: 180, durationMs: 1300, delayMs: 360,
      also: [{ creaseAxis: [[LEG * 1.2, 0.2], [0, -1]], pivotGroup: "front", targetAngleDeg: 180 }],
    },
    { label: "Reverse-fold one leg up for the neck", solver: { type: "reverseLeg", side: 1, pivotY: -0.33, creaseDeg: 70 }, durationMs: 2100, delayMs: 420 },
    { label: "Reverse-fold the other up for the tail", solver: { type: "reverseLeg", side: -1, pivotY: -0.33, creaseDeg: 66 }, durationMs: 2100, delayMs: 360 },
    { label: "Reverse-fold the tip into a head", solver: { type: "reverseHead", side: 1, pivotY: -0.33, creaseDeg: 70, at: 0.47, headDeg: 38 }, durationMs: 1500, delayMs: 360 },
    {
      label: "Fold the wings down", creaseAxis: [[-0.3, -0.03], [0.3, -0.03]], pivotGroup: "wingFront", targetAngleDeg: 74, durationMs: 1900, delayMs: 420,
      also: [{ creaseAxis: [[-0.3, -0.03], [0.3, -0.03]], pivotGroup: "wingBack", targetAngleDeg: -74 }],
      pose: { up: [0, 1, 0], toward: [0, 0, 1], yawDeg: -32, lift: 0.04 },
    },
  ],
};

/* ───────────── 2. Dart aeroplane ───────────── */

const SLANT = tan(22.5) * 2;
const KEEL = tan(11.25) * 2.2;

const plane: OrigamiFigure = {
  id: "plane",
  name: "Dart Airplane",
  difficulty: "Easy",
  youtubeId: null, // TODO: replace with verified YouTube ID
  youtubeUrl: search("classic dart paper airplane step by step tutorial"),
  youtubeTitle: "How to fold a classic dart",
  sheet: SQUARE,
  groups: {
    rightHalf: f => f.rest[0] > 0,
    leftHalf: f => f.rest[0] < 0,
    rightWing: tagged("rightWing"),
    leftWing: tagged("leftWing"),
  },
  steps: [
    { label: "Crease the centre line and unfold", creaseAxis: [[0, 1], [0, -1]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1500, delayMs: 380, precrease: true, pose: FACE_UP },
    {
      label: "Fold both top corners to the centre", creaseAxis: [[-1, 0], [0, 1]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1200, delayMs: 380,
      also: [{ creaseAxis: [[0, 1], [1, 0]], pivotGroup: "all", targetAngleDeg: 180 }],
    },
    {
      label: "Fold the slanted edges in again", creaseAxis: [[-SLANT, -1], [0, 1]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1200, delayMs: 360,
      also: [{ creaseAxis: [[0, 1], [SLANT, -1]], pivotGroup: "all", targetAngleDeg: 180 }],
    },
    { label: "Fold the plane in half", creaseAxis: [[0, 1], [0, -1.3]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1300, delayMs: 360 },
    { label: "Fold the first wing down", creaseAxis: [[-KEEL, -1.2], [0, 1]], pivotGroup: "rightHalf", targetAngleDeg: 180, mark: "rightWing", durationMs: 1200, delayMs: 360 },
    turnOver(FACE_DOWN),
    { label: "Fold the second wing to match", creaseAxis: [[-KEEL, -1.2], [0, 1]], pivotGroup: "leftHalf", targetAngleDeg: -180, mark: "leftWing", durationMs: 1200, delayMs: 360 },
    {
      label: "Level the wings, ready to fly", creaseAxis: [[-KEEL, -1.2], [0, 1]], pivotGroup: "rightWing", targetAngleDeg: -97, whole: true, durationMs: 1800, delayMs: 380,
      also: [{ creaseAxis: [[-KEEL, -1.2], [0, 1]], pivotGroup: "leftWing", targetAngleDeg: 97, whole: true }],
      pose: { up: [-1, 0, 0], toward: [0, 1, 0], yawDeg: -52, lift: 0.34 },
    },
  ],
};

/* ───────────── 3. Boat ───────────── */

// A paper boat needs a longer sheet than a square gives, so the sides are hemmed first.
const W = 0.7;
/** Distance from the centre line once the side hems are folded in. */
const hemmed = (f: FaceInfo) => { const x = Math.abs(f.rest[0]); return x > W ? 2 * W - x : x; };
/** True for paper that ends up on the front panel of the hat, including rim corners wrapped round from the back. */
const hatFront: Selector = f => {
  const top = f.rest[1] > 0, y = Math.abs(f.rest[1]), x = hemmed(f);
  const wrapped = y > W && x > 2 * W - y;
  const corner = y < W && x > y;
  return top ? !wrapped : corner || wrapped;
};
const MID = W * R2;

const boat: OrigamiFigure = {
  id: "boat",
  name: "Origami Boat",
  difficulty: "Medium",
  youtubeId: null, // TODO: replace with verified YouTube ID
  youtubeUrl: search("classic origami paper boat step by step tutorial"),
  youtubeTitle: "How to fold a paper boat",
  sheet: SQUARE,
  groups: {
    topHalf: f => f.rest[1] > 0,
    bottomHalf: f => f.rest[1] < 0,
    frontRim: tagged("frontRim"),
    backRim: tagged("backRim"),
    hatFront,
    hatBack: f => !hatFront(f),
    bow: f => f.rest[0] < 0,
    stern: f => f.rest[0] > 0,
  },
  steps: [
    {
      label: "Hem both sides to make a rectangle", creaseAxis: [[-W, -1], [-W, 1]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1100, delayMs: 380, pose: FACE_UP,
      also: [{ creaseAxis: [[W, 1], [W, -1]], pivotGroup: "all", targetAngleDeg: 180 }],
    },
    { label: "Fold in half, top to bottom", creaseAxis: [[-W, 0], [W, 0]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1300, delayMs: 360 },
    {
      label: "Fold the corners to the centre", creaseAxis: [[-W, -W], [0, 0]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1200, delayMs: 360,
      also: [{ creaseAxis: [[0, 0], [W, -W]], pivotGroup: "all", targetAngleDeg: 180 }],
    },
    { label: "Fold the front rim up", creaseAxis: [[W, -W], [-W, -W]], pivotGroup: "topHalf", targetAngleDeg: 180, mark: "frontRim", durationMs: 1000, delayMs: 340 },
    {
      label: "Wrap its corners behind", creaseAxis: [[-W, -W], [0, 0]], pivotGroup: "frontRim", targetAngleDeg: -180, durationMs: 900, delayMs: 260,
      also: [{ creaseAxis: [[0, 0], [W, -W]], pivotGroup: "frontRim", targetAngleDeg: -180 }],
    },
    turnOver(FACE_DOWN),
    { label: "Fold the other rim up", creaseAxis: [[W, -W], [-W, -W]], pivotGroup: "bottomHalf", targetAngleDeg: -180, mark: "backRim", durationMs: 1000, delayMs: 320 },
    {
      label: "Wrap these corners round too", creaseAxis: [[-W, -W], [0, 0]], pivotGroup: "backRim", targetAngleDeg: 180, durationMs: 900, delayMs: 260,
      also: [{ creaseAxis: [[0, 0], [W, -W]], pivotGroup: "backRim", targetAngleDeg: 180 }],
    },
    { label: "Open the hat and flatten to a diamond", solver: { type: "openPocket", front: "hatFront", openDeg: 45, flatten: true }, durationMs: 1900, delayMs: 380, pose: FACE_UP },
    { label: "Fold the near corner up", creaseAxis: [[0.6, -MID], [-0.6, -MID]], pivotGroup: "bow", targetAngleDeg: 180, mark: "flap", durationMs: 1100, delayMs: 340 },
    turnOver(FACE_DOWN),
    { label: "Fold the far corner up", creaseAxis: [[0.6, -MID], [-0.6, -MID]], pivotGroup: "stern", targetAngleDeg: -180, mark: "flap", durationMs: 1100, delayMs: 320 },
    { label: "Open again into a smaller diamond", solver: { type: "openPocket", front: "bow", openDeg: 45, flatten: true }, durationMs: 1900, delayMs: 380, pose: FACE_UP },
    { label: "Pull the two tips apart: a boat", solver: { type: "pullHull", front: "hatBack", flap: "flap", baseY: -W / 2, size: W / 2, openDeg: 126 }, durationMs: 2300, delayMs: 440, pose: { up: [0, 1, 0], toward: [0, 0, 1], yawDeg: -30 } },
  ],
};

/* ───────────── 4. Fox head ───────────── */

/** Ear creases rise 35 degrees from the chin, to where they meet the sheet's edge. */
const EAR = 35;
const ear = (() => { const t = tan(EAR); return [-1 / (1 + t), t / (1 + t)] as const; })();

const fox: OrigamiFigure = {
  id: "fox",
  name: "Fox Head",
  difficulty: "Easy",
  youtubeId: null, // TODO: replace with verified YouTube ID
  youtubeUrl: search("easy origami fox face step by step tutorial"),
  youtubeTitle: "How to fold a fox head",
  sheet: DIAMOND,
  groups: {
    head: f => !f.tags.has("ear"),
    snout: tagged("snout"),
    ears: tagged("ear"),
  },
  steps: [
    { label: "Fold the diamond in half", creaseAxis: [[1, 0], [-1, 0]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1300, delayMs: 380, pose: FACE_UP },
    {
      label: "Fold the side corners up for ears", creaseAxis: [[0, 0], ear], pivotGroup: "all", targetAngleDeg: 180, mark: "ear", durationMs: 1300, delayMs: 360,
      also: [{ creaseAxis: [[-ear[0], ear[1]], [0, 0]], pivotGroup: "all", targetAngleDeg: 180, mark: "ear" }],
    },
    { label: "Fold the top point down between them", creaseAxis: [[-0.6, 0.56], [0.6, 0.56]], pivotGroup: "head", targetAngleDeg: 180, durationMs: 1200, delayMs: 360 },
    turnOver(FACE_DOWN),
    { label: "Fold the chin up for the snout", creaseAxis: [[0.6, 0.1], [-0.6, 0.1]], pivotGroup: "all", targetAngleDeg: -180, mark: "snout", durationMs: 1100, delayMs: 360 },
    { label: "Tuck the tip down for a nose", creaseAxis: [[-0.3, 0.145], [0.3, 0.145]], pivotGroup: "snout", targetAngleDeg: -180, durationMs: 1000, delayMs: 320 },
    {
      label: "Shape the face and perk the ears", creaseAxis: [[-0.9, 0.56], [0.9, 0.56]], pivotGroup: "ears", targetAngleDeg: -14, durationMs: 1700, delayMs: 380,
      also: [
        { creaseAxis: [[0, 1], [0, 0]], pivotGroup: "all", targetAngleDeg: 15 },
        { creaseAxis: [[0, 0], [0, 1]], pivotGroup: "all", targetAngleDeg: 15 },
      ],
      pose: { up: [0, 1, 0], toward: [0, 0, -1], yawDeg: -16, leanDeg: 24, scale: 0.84 },
    },
  ],
};

/* ───────────── 5. Kabuto ───────────── */

const isSide: Selector = f => Math.abs(f.rest[0]) > Math.abs(f.rest[1]);
// Starts at the folded corner: anywhere else would cut through a closed edge.
const horn = { base: [0, -0.5], tip: [0.2034, -0.0432] } as const;

const kabuto: OrigamiFigure = {
  id: "kabuto",
  name: "Kabuto Helmet",
  difficulty: "Medium",
  youtubeId: null, // TODO: replace with verified YouTube ID
  youtubeUrl: search("origami kabuto samurai helmet step by step tutorial"),
  youtubeTitle: "How to fold a kabuto",
  sheet: DIAMOND,
  groups: {
    sides: isSide,
    leftPoint: f => f.tags.has("point") && f.rest[0] < 0,
    rightPoint: f => f.tags.has("point") && f.rest[0] > 0,
    frontSheet: f => f.rest[1] > 0 && !isSide(f),
    backSheet: f => f.rest[1] < 0 && !isSide(f),
    helmetFront: f => !(f.rest[1] < 0 && !isSide(f)),
  },
  steps: [
    { label: "Fold the top corner to the bottom", creaseAxis: [[-1, 0], [1, 0]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1300, delayMs: 380, pose: FACE_UP },
    {
      label: "Bring both side corners down", creaseAxis: [[-0.5, -0.5], [0, 0]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1300, delayMs: 360,
      also: [{ creaseAxis: [[0, 0], [0.5, -0.5]], pivotGroup: "all", targetAngleDeg: 180 }],
    },
    { label: "Fold the loose points back up", creaseAxis: [[0.5, -0.5], [-0.5, -0.5]], pivotGroup: "sides", targetAngleDeg: 180, mark: "point", durationMs: 1200, delayMs: 360 },
    {
      label: "Fold the tips outward as horns", creaseAxis: [[-horn.tip[0], horn.tip[1]], horn.base], pivotGroup: "leftPoint", targetAngleDeg: 180, durationMs: 1200, delayMs: 360,
      also: [{ creaseAxis: [horn.base, horn.tip], pivotGroup: "rightPoint", targetAngleDeg: 180 }],
    },
    { label: "Fold the front layer up", creaseAxis: [[0.5, -0.6], [-0.5, -0.6]], pivotGroup: "frontSheet", targetAngleDeg: 180, durationMs: 1100, delayMs: 340 },
    { label: "Fold the brim over once more", creaseAxis: [[0.5, -0.5], [-0.5, -0.5]], pivotGroup: "frontSheet", targetAngleDeg: 180, durationMs: 1000, delayMs: 320 },
    turnOver(FACE_DOWN),
    { label: "Fold the back layer up", creaseAxis: [[0.5, -0.5], [-0.5, -0.5]], pivotGroup: "backSheet", targetAngleDeg: -180, durationMs: 1100, delayMs: 320 },
    turnOver(FACE_UP),
    { label: "Open the helmet", solver: { type: "openPocket", front: "helmetFront", openDeg: 30 }, durationMs: 2000, delayMs: 400, pose: { up: [0, 1, 0], toward: [0, 0, 1], yawDeg: -10 } },
  ],
};

/* ───────────── 6. Jumping frog ───────────── */

// Front legs: each corner goes up to the point of the head, then kicks back out past the body.
const HIP: readonly [number, number] = [-0.5, 0];
const notLeg: Selector = f => !f.tags.has("rightLeg") && !f.tags.has("leftLeg");

const frog: OrigamiFigure = {
  id: "frog",
  name: "Jumping Frog",
  difficulty: "Medium",
  youtubeId: null, // TODO: replace with verified YouTube ID
  youtubeUrl: search("origami jumping frog step by step tutorial"),
  youtubeTitle: "How to fold a jumping frog",
  paper: { front: 0xdcefd2, back: 0xa9d8a4 },
  finale: "hop",
  sheet: SQUARE,
  groups: {
    head: f => f.rest[1] > 0.5,
    rightLeg: tagged("rightLeg"),
    leftLeg: tagged("leftLeg"),
    body: notLeg,
    spring: tagged("spring"),
  },
  steps: [
    { label: "Fold the square in half", creaseAxis: [[0, 1], [0, -1]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1300, delayMs: 380, pose: FACE_UP },
    { label: "Collapse the top into a triangle", solver: { type: "waterbomb", cx: -0.5, cy: 0.5, h: 0.5 }, durationMs: 2000, delayMs: 420 },
    {
      label: "Fold both front corners up to the point", creaseAxis: [[-0.25, 0.25], HIP], pivotGroup: "head", targetAngleDeg: 180, mark: "rightLeg", durationMs: 1300, delayMs: 360,
      also: [{ creaseAxis: [HIP, [-0.75, 0.25]], pivotGroup: "head", targetAngleDeg: 180, mark: "leftLeg" }],
    },
    {
      label: "Kick the tips out to make front legs", creaseAxis: [HIP, [-0.3, 0.3464]], pivotGroup: "rightLeg", targetAngleDeg: 180, durationMs: 1200, delayMs: 340,
      also: [{ creaseAxis: [[-0.7, 0.3464], HIP], pivotGroup: "leftLeg", targetAngleDeg: 180 }],
    },
    {
      label: "Fold the sides in behind the legs", creaseAxis: [[-0.24, 1], [-0.24, -1.2]], pivotGroup: "body", targetAngleDeg: 180, durationMs: 1200, delayMs: 360,
      also: [{ creaseAxis: [[-0.76, -1.2], [-0.76, 1]], pivotGroup: "body", targetAngleDeg: 180 }],
    },
    { label: "Fold the bottom up", creaseAxis: [[0.2, -0.5], [-1.2, -0.5]], pivotGroup: "all", targetAngleDeg: 180, mark: "spring", durationMs: 1200, delayMs: 340 },
    { label: "Fold half of it back to make the spring", creaseAxis: [[-1.2, -0.25], [0.2, -0.25]], pivotGroup: "spring", targetAngleDeg: 180, durationMs: 1200, delayMs: 340 },
    turnOver(FACE_DOWN),
    {
      label: "Bend the feet so it can stand", creaseAxis: [[-0.15, 1], [-0.15, -0.2]], pivotGroup: "all", targetAngleDeg: 50, durationMs: 1600, delayMs: 380,
      also: [
        { creaseAxis: [[-0.85, -0.2], [-0.85, 1]], pivotGroup: "all", targetAngleDeg: 50 },
        { creaseAxis: [[-0.24, -0.37], [-0.36, -0.5]], pivotGroup: "all", targetAngleDeg: 55 },
        { creaseAxis: [[-0.64, -0.5], [-0.76, -0.37]], pivotGroup: "all", targetAngleDeg: 55 },
      ],
      pose: { up: [0, 0, -1], toward: [0, -1, 0], yawDeg: -34, scale: 0.9 },
    },
  ],
};

/* ───────────── 7. Lily ───────────── */

const lily: OrigamiFigure = {
  id: "lily",
  name: "Lily Bloom",
  difficulty: "Medium",
  youtubeId: null, // TODO: replace with verified YouTube ID
  youtubeUrl: search("easy origami lily flower step by step tutorial"),
  youtubeTitle: "How to fold an origami lily",
  paper: { front: 0xfbd3df, back: 0xee96b4 },
  finale: "bloom",
  sheet: SQUARE,
  groups: {},
  steps: [
    { label: "Crease one diagonal and unfold", creaseAxis: [[-1, -1], [1, 1]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1500, delayMs: 380, precrease: true, pose: FACE_UP },
    { label: "Crease the other diagonal and unfold", creaseAxis: [[1, -1], [-1, 1]], pivotGroup: "all", targetAngleDeg: 180, durationMs: 1500, delayMs: 280, precrease: true },
    { label: "Crease it in half and unfold", creaseAxis: [[1, 0], [-1, 0]], pivotGroup: "all", targetAngleDeg: -180, durationMs: 1500, delayMs: 300, precrease: true },
    { label: "Crease the other half and unfold", creaseAxis: [[0, 1], [0, -1]], pivotGroup: "all", targetAngleDeg: -180, durationMs: 1500, delayMs: 280, precrease: true },
    { label: "Gather the creases into a bud", solver: { type: "bloom", from: 0, to: 74 }, durationMs: 2300, delayMs: 420, pose: { up: [0, 0, 1], toward: [0, -1, 0], yawDeg: 18, leanDeg: -6, scale: 0.8 } },
    { label: "Ease the four petals open", solver: { type: "bloom", from: 74, to: 47 }, durationMs: 2200, delayMs: 500 },
  ],
};

export const origamiFigures: readonly OrigamiFigure[] = [crane, plane, boat, fox, kabuto, frog, lily];
