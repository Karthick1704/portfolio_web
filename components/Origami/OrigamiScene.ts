import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { compileFigure, handFold, type Compiled, type Pose, type Vec2, type Vec3 } from "./origamiEngine";
import type { OrigamiFigure } from "./origamiFigures";

/** Gap between stacked layers, as a fraction of half the sheet. */
const PAPER_GAP = 0.0015;
/** Crease lines float this far off the paper on each side: enough to draw, too little to show through a layer. */
const LINE_GAP = 0.0004;
const HOLD_MS = 2400;
const UNFOLD_MS = 2100;
const CYAN = 0x38bdf8;

export type OrigamiSceneEvents = {
  /** Every frame the fold moves. `progress` runs from 0 to the number of steps. */
  onProgress: (progress: number) => void;
  onStep: (index: number) => void;
  onPlaying: (playing: boolean) => void;
  /** The loop finished a figure and wants the next one. */
  onNext: () => void;
};

export type OrigamiSceneHandle = {
  setFigure: (figure: OrigamiFigure, startFolded?: boolean) => void;
  play: () => void;
  pause: () => void;
  seek: (progress: number) => void;
  setSpeed: (speed: number) => void;
  setLoop: (loop: boolean) => void;
  /** Hold everything still while the guide panel is open. */
  setFrozen: (frozen: boolean) => void;
  dispose: () => void;
};

const smoothstep = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Rotation that stands the model up as a pose asks. */
function poseQuaternion(pose: Pose) {
  const up = new THREE.Vector3(...pose.up), toward = new THREE.Vector3(...pose.toward);
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, toward), up, toward).transpose();
  const turn = (x: number, y: number, deg = 0) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, 0), deg * Math.PI / 180);
  return turn(1, 0, -(pose.leanDeg ?? 0)).multiply(turn(0, 1, pose.yawDeg))
    .multiply(new THREE.Quaternion().setFromRotationMatrix(basis));
}

function noiseTexture() {
  const size = 256, canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!, img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) { img.data[i] = img.data[i + 1] = img.data[i + 2] = 200 + Math.random() * 55; img.data[i + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  // A few long fibres, as in washi.
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * size, y = Math.random() * size, a = Math.random() * Math.PI, l = 8 + Math.random() * 26;
    ctx.strokeStyle = `rgba(150,150,150,${0.1 + Math.random() * 0.2})`;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5 - 3, x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

function gridTexture() {
  const size = 1024, canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  for (let i = 0; i <= 64; i++) {
    const major = i % 4 === 0, p = (i / 64) * size;
    ctx.strokeStyle = `rgba(56,189,248,${major ? 0.3 : 0.11})`;
    ctx.lineWidth = major ? 1.5 : 1;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
  }
  const fade = ctx.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size * 0.5);
  fade.addColorStop(0, "rgba(0,0,0,1)"); fade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = fade; ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** One figure's paper: a single mesh buffer rewritten as it folds. */
class Paper {
  readonly compiled: Compiled;
  readonly geometry = new THREE.BufferGeometry();
  readonly lines = new THREE.BufferGeometry();
  private readonly corners: Vec3[][];
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  private readonly edge: Float32Array;
  /** face, corner, next corner, birth step; sorted by birth so a draw range reveals creases in order. */
  private readonly edges: [number, number, number, number][];
  private readonly first: number[] = [];

  constructor(readonly figure: OrigamiFigure) {
    this.compiled = compileFigure(figure);
    const { rest, births } = this.compiled;
    this.corners = rest.map(p => p.map(() => [0, 0, 0] as Vec3));
    const index: number[] = [], uv: number[] = [];
    let n = 0;
    for (const poly of rest) {
      this.first.push(n);
      for (const p of poly) uv.push(p[0] * 0.5 + 0.5, p[1] * 0.5 + 0.5);
      for (let i = 1; i < poly.length - 1; i++) index.push(n, n + i, n + i + 1);
      n += poly.length;
    }
    this.pos = new Float32Array(n * 3);
    this.nor = new Float32Array(n * 3);
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    this.geometry.setIndex(index);
    this.edges = births.flatMap((b, f) => b.map((birth, c): [number, number, number, number] => [f, c, (c + 1) % b.length, birth])).filter(e => e[3] !== Infinity).sort((a, b) => a[3] - b[3]);
    this.edge = new Float32Array(this.edges.length * 12);
    this.lines.setAttribute("position", new THREE.BufferAttribute(this.edge, 3).setUsage(THREE.DynamicDrawUsage));
  }

  /** Fold to `amount` of step `index` and return the lowest point along `down`, relative to `center`. */
  update(index: number, amount: number, up: THREE.Vector3, center: THREE.Vector3) {
    const { compiled, corners, pos, nor, edge } = this;
    const step = compiled.steps[index];
    compiled.evaluate(index, amount, corners);
    const restack = smoothstep((amount - 0.15) / 0.5);
    let low = Infinity;
    for (let f = 0; f < corners.length; f++) {
      const poly = corners[f];
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
      }
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const off = lerp(step.offset[f], step.offsetEnd[f], restack) * PAPER_GAP;
      for (let i = 0, k = this.first[f] * 3; i < poly.length; i++, k += 3) {
        pos[k] = poly[i][0] + nx * off; pos[k + 1] = poly[i][1] + ny * off; pos[k + 2] = poly[i][2] + nz * off;
        nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
        low = Math.min(low, (pos[k] - center.x) * up.x + (pos[k + 1] - center.y) * up.y + (pos[k + 2] - center.z) * up.z);
      }
    }
    let shown = 0;
    for (let e = 0; e < this.edges.length; e++) {
      const [f, a, b, birth] = this.edges[e];
      if (birth < index || (birth === index && amount > 0.04)) shown = e + 1; else break;
      const i = (this.first[f] + a) * 3, j = (this.first[f] + b) * 3, k = e * 12;
      for (let c = 0; c < 3; c++) {
        const g = nor[i + c] * LINE_GAP;
        edge[k + c] = pos[i + c] + g; edge[k + 3 + c] = pos[j + c] + g;
        edge[k + 6 + c] = pos[i + c] - g; edge[k + 9 + c] = pos[j + c] - g;
      }
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
    this.lines.attributes.position.needsUpdate = true;
    this.lines.setDrawRange(0, shown * 4);
    return low;
  }

  dispose() { this.geometry.dispose(); this.lines.dispose(); }
}

/** Dashed ribbon along each crease; real quads, because WebGL lines are always one pixel wide. */
function dashGeometry(creases: [Vec2, Vec2][], width: number) {
  const v: number[] = [];
  const DASH = 0.055, GAP = 0.035;
  for (const [a, b] of creases) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const px = -uy * width / 2, py = ux * width / 2;
    for (let t = 0; t < len; t += DASH + GAP) {
      const e = Math.min(len, t + DASH);
      const x0 = a[0] + ux * t, y0 = a[1] + uy * t, x1 = a[0] + ux * e, y1 = a[1] + uy * e;
      v.push(x0 + px, y0 + py, 0, x0 - px, y0 - py, 0, x1 - px, y1 - py, 0, x0 + px, y0 + py, 0, x1 - px, y1 - py, 0, x1 + px, y1 + py, 0);
    }
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
}

export function createOrigamiScene(container: HTMLElement, events: OrigamiSceneEvents, reducedMotion: boolean): OrigamiSceneHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const dom = renderer.domElement;
  dom.setAttribute("aria-hidden", "true");
  container.appendChild(dom);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 30);
  camera.position.set(0, 3.05, 4.1);
  const controls = new OrbitControls(camera, dom);
  controls.target.set(0, 0.36, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.rotateSpeed = 0.75;
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = 1.5;
  dom.style.touchAction = "pan-y"; // sideways drags orbit; vertical swipes still scroll the page

  /* Light */
  scene.add(new THREE.HemisphereLight(0xe6eef8, 0x121a24, 1.15));
  const key = new THREE.DirectionalLight(0xfff6e8, 2.5);
  key.position.set(2.6, 4.6, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera;
  sc.left = sc.bottom = -1.9; sc.right = sc.top = 1.9; sc.near = 1; sc.far = 10;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(CYAN, 1.5);
  rim.position.set(-3, 1.8, -3.4);
  // Soft light from the viewer's side, so the near faces stay readable from any angle.
  const fill = new THREE.DirectionalLight(0xdbe7f5, 0.95);
  scene.add(key, rim, fill);

  /* Blueprint floor */
  const gridMap = gridTexture();
  const floorGeo = new THREE.PlaneGeometry(6.4, 6.4);
  const gridMat = new THREE.MeshBasicMaterial({ map: gridMap, transparent: true, depthWrite: false, toneMapped: false });
  const shadowMat = new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.5, depthWrite: false });
  const grid = new THREE.Mesh(floorGeo, gridMat), ground = new THREE.Mesh(floorGeo, shadowMat);
  grid.rotation.x = ground.rotation.x = -Math.PI / 2;
  grid.position.y = -0.03; ground.position.y = -0.02;
  ground.receiveShadow = true;
  grid.renderOrder = -2; ground.renderOrder = -1;
  scene.add(grid, ground);

  /* Paper: one geometry, drawn once per side so each side has its own tint */
  const grain = noiseTexture();
  const paperMat = (color: number, side: THREE.Side) => new THREE.MeshStandardMaterial({
    color, side, roughness: 0.86, metalness: 0, bumpMap: grain, bumpScale: 0.16, shadowSide: THREE.DoubleSide,
  });
  const frontMat = paperMat(0xf4f1ea, THREE.FrontSide), backMat = paperMat(0xe2e8f0, THREE.BackSide);
  const lineMat = new THREE.LineBasicMaterial({ color: 0x6b7c90, transparent: true, opacity: 0.55 });
  const empty = new THREE.BufferGeometry();
  const front = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(empty, frontMat);
  const back = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(empty, backMat);
  const outline = new THREE.LineSegments(empty, lineMat);
  front.castShadow = front.receiveShadow = back.receiveShadow = true;
  front.frustumCulled = back.frustumCulled = outline.frustumCulled = false;

  const dashMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const glowMat = new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const dashes = new THREE.Mesh(empty, dashMat), glow = new THREE.Mesh(empty, glowMat);
  dashes.renderOrder = 3; glow.renderOrder = 2;
  dashes.frustumCulled = glow.frustumCulled = false;

  const model = new THREE.Group(); // re-centred paper
  model.add(front, back, outline, glow, dashes);
  const stand = new THREE.Group(); // pose, scale and height above the table
  stand.add(model);
  scene.add(stand);

  /* Playback state */
  const cache = new Map<string, Paper>();
  let paper: Paper | null = null;
  let poses: { q: THREE.Quaternion; lift: number; scale: number }[] = [];
  let progress = 0, steps = 1, shownStep = -1, drawn = -1;
  let playing = false, frozen = false, loop = true, speed = 1;
  let mode: "fold" | "hold" | "unfold" = "fold", held = 0, afterUnfold: "next" | "replay" = "next";
  let entrance = 1;

  const setPlaying = (p: boolean) => { if (p !== playing) { playing = p; events.onPlaying(p); } };

  const showCreases = (index: number) => {
    dashes.geometry.dispose(); glow.geometry.dispose();
    const c = paper!.compiled.steps[index].creases;
    const w = 0.011 + paper!.compiled.steps[index].radius * 0.004;
    dashes.geometry = dashGeometry(c, w);
    glow.geometry = dashGeometry(c, w * 4.2);
  };

  const q = new THREE.Quaternion(), up = new THREE.Vector3(), center = new THREE.Vector3(), inverse = new THREE.Quaternion();
  const scaleFor = (radius: number) => Math.min(2.1, Math.max(0.92, 1.02 / Math.pow(radius, 1.14)));

  /** Put the whole model in the state for `progress`. */
  const draw = (time: number) => {
    if (!paper) return;
    const { figure, compiled } = paper;
    const index = Math.min(steps - 1, Math.floor(progress)), step = figure.steps[index];
    const local = progress >= steps ? 1 : progress - index;
    const wait = step.delayMs / (step.delayMs + step.durationMs);
    const x = Math.min(1, Math.max(0, (local - wait) / (1 - wait)));
    const last = index === steps - 1;
    const turn = !step.creaseAxis && !step.solver;
    let amount = turn || step.precrease ? smoothstep(x) : step.solver ? lerp(handFold(x, last), smoothstep(x), 0.45) : handFold(x, last);
    const resting = !playing || mode === "hold";
    // Finished paper breathes a little; a paused fold keeps its exact angle.
    const idle = last && x === 1 && !reducedMotion;
    // A bloom slowly closes and reopens; `time` is zero while the guide freezes the model.
    if (idle && figure.finale === "bloom") amount -= (1 - Math.cos(time * 1.2)) * 0.11;
    else if (idle) amount += Math.sin(time * 1.5) * 0.012;

    if (index !== shownStep) { shownStep = index; showCreases(index); events.onStep(index); }

    const a = compiled.steps[index], b = last ? compiled.end : compiled.steps[index + 1];
    const mix = Math.min(1, Math.max(0, amount));
    center.set(lerp(a.center[0], b.center[0], mix), lerp(a.center[1], b.center[1], mix), lerp(a.center[2], b.center[2], mix));
    q.slerpQuaternions(poses[index].q, poses[index + 1].q, mix);
    up.set(0, 1, 0).applyQuaternion(inverse.copy(q).invert());
    const low = paper.update(index, amount, up, center);

    const pop = smoothstep(entrance);
    const scale = lerp(scaleFor(a.radius) * poses[index].scale, scaleFor(b.radius) * poses[index + 1].scale, mix) * lerp(0.86, 1, pop);
    model.position.copy(center).negate();
    stand.quaternion.copy(q);
    stand.scale.setScalar(scale);
    stand.position.y = -low * scale + lerp(poses[index].lift, poses[index + 1].lift, mix);
    if (resting && !reducedMotion) {
      stand.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), Math.sin(time * 1.1) * 0.006);
      stand.position.y += (Math.sin(time * 1.5) + 1) * 0.005 * (1 + poses[index + 1].lift * 10 * mix);
    }

    if (idle && figure.finale === "hop") {
      const beat = (time % 2.4) / 0.62;
      if (beat < 1) { // one quick spring off the table, nose up then down
        stand.position.y += Math.sin(beat * Math.PI) * 0.42;
        stand.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), -Math.sin(beat * Math.PI * 2) * 0.16);
      }
    }

    const lit = step.precrease ? 1 - smoothstep(x * 3) : 1 - smoothstep(amount * 2.4);
    const on = (local >= wait ? 1 : smoothstep(local / wait * 1.6)) * lit * (0.82 + 0.18 * Math.sin(time * 9));
    dashMat.opacity = on; glowMat.opacity = on * 0.26;
    dashes.visible = glow.visible = on > 0.01;
  };

  const advance = (ms: number) => {
    if (!paper || !playing || frozen) return;
    if (mode === "unfold") {
      progress = Math.max(0, progress - steps * ms * speed / UNFOLD_MS);
      if (progress === 0) { mode = "fold"; if (afterUnfold === "next") events.onNext(); }
      return;
    }
    if (mode === "hold") {
      held += ms;
      if (held >= HOLD_MS) { mode = "unfold"; afterUnfold = "next"; }
      return;
    }
    let left = ms * speed;
    while (left > 0 && progress < steps) {
      const index = Math.min(steps - 1, Math.floor(progress + 1e-9)), s = paper.figure.steps[index];
      const total = s.delayMs + s.durationMs, need = (index + 1 - progress) * total;
      if (left < need) { progress += left / total; left = 0; } else { progress = index + 1; left -= need; }
    }
    if (progress >= steps) {
      if (loop) { mode = "hold"; held = 0; } else setPlaying(false);
    }
  };

  /* Size and visibility */
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    // Keep the full sheet in view on narrow cards.
    camera.fov = Math.min(44, Math.max(29, 29 * 1.42 / camera.aspect));
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  let visible = true;
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  io.observe(container);

  let raf = 0, last = performance.now();
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const ms = Math.min(60, now - last);
    last = now;
    if (!visible || document.hidden) return;
    entrance = Math.min(1, entrance + ms / 420);
    advance(ms);
    draw(frozen ? 0 : now / 1000);
    if (progress !== drawn) { drawn = progress; events.onProgress(progress); }
    controls.update();
    fill.position.copy(camera.position);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return {
    setFigure(figure, startFolded = false) {
      let p = cache.get(figure.id);
      if (!p) { p = new Paper(figure); cache.set(figure.id, p); }
      paper = p;
      frontMat.color.setHex(figure.paper?.front ?? 0xf4f1ea);
      backMat.color.setHex(figure.paper?.back ?? 0xe2e8f0);
      // Coloured paper glows a little so steep petals do not turn muddy in shadow.
      for (const m of [frontMat, backMat]) m.emissive.copy(m.color).multiplyScalar(figure.paper ? 0.1 : 0);
      front.geometry = back.geometry = p.geometry;
      outline.geometry = p.lines;
      steps = figure.steps.length;
      let pose = figure.steps[0].pose ?? { up: [0, 0, 1], toward: [0, -1, 0] } satisfies Pose;
      const stance = (p: Pose) => ({ q: poseQuaternion(p), lift: p.lift ?? 0, scale: p.scale ?? 1 });
      poses = [stance(pose)];
      for (const s of figure.steps) { pose = s.pose ?? pose; poses.push(stance(pose)); }
      progress = startFolded ? steps : 0;
      mode = "fold"; shownStep = -1; drawn = -1;
      entrance = reducedMotion ? 1 : 0;
    },
    play() {
      if (!playing && progress >= steps) { mode = "unfold"; afterUnfold = "replay"; } // play again from a flat sheet
      setPlaying(true);
    },
    pause() { setPlaying(false); },
    seek(to) { progress = Math.min(steps, Math.max(0, to)); mode = "fold"; setPlaying(false); },
    setSpeed(s) { speed = s; },
    setLoop(l) { loop = l; if (!l && mode === "hold") { mode = "fold"; setPlaying(false); } },
    setFrozen(f) { frozen = f; },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      controls.dispose();
      cache.forEach(p => p.dispose());
      [floorGeo, empty, dashes.geometry, glow.geometry].forEach(g => g.dispose());
      [gridMat, shadowMat, frontMat, backMat, lineMat, dashMat, glowMat].forEach(m => m.dispose());
      gridMap.dispose(); grain.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      dom.remove();
    },
  };
}
