/* eslint-disable */
// Purrsor (MIT, © 2026 Leolty) https://github.com/Leolty/purrsor @cad959ba27cc8e372008ab83360f9e87d3210be6, docs/page/cat.js. See ./LICENSE. Changed here: Silhouette is exported, a cat can prefer one side of the pointer (`prefers`), and a resting cat does not get up for a tiny step.
// The cat of the app, for a browser. A translation of Sources/CatKit, part by part; the tests compare the two.
// Lengths are in cat units, angles in degrees. On the screen, y points down.
import { data } from './data.js';

// MARK: Math

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const saturate = x => clamp(x, 0, 1);
const ease = t => { const x = saturate(t); return x * x * (3 - 2 * x); };
const ramp = (a, b, x) => ease((x - a) / (b - a));
const wave = turns => Math.sin(turns * TAU);
const fract = x => x - Math.floor(x);
const radians = d => d * Math.PI / 180, degrees = r => r * 180 / Math.PI;
const wrap = a => { const r = (a + 180) % 360; return (r < 0 ? r + 360 : r) - 180; };
const settle = (dt, rate) => 1 - Math.exp(-dt * rate);

const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const scale = (a, k) => a.map(x => x * k);
const mixed = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const size = a => Math.sqrt(dot(a, a));
const apart = (a, b) => size(sub(a, b));
const unit = a => scale(a, 1 / size(a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Matrices are three columns.
const times = (m, v) => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
const product = (a, b) => b.map(c => times(a, c));

function rotation(yaw, pitch, roll) {
  const cy = Math.cos(radians(yaw)), sy = Math.sin(radians(yaw)), cp = Math.cos(radians(pitch)), sp = Math.sin(radians(pitch)), cr = Math.cos(radians(roll)), sr = Math.sin(radians(roll));
  return product(product([[cy, sy, 0], [-sy, cy, 0], [0, 0, 1]], [[cp, 0, sp], [0, 1, 0], [-sp, 0, cp]]), [[1, 0, 0], [0, cr, sr], [0, -sr, cr]]);
}

/** Exact for critical damping and sub-stepped otherwise, so it is stable at any frame rate. */
class Spring {
  constructor(x = 0, v = 0) { this.x = x; this.v = v; }
  step(target, omega, dt, zeta = 1) {
    if (!(dt > 0)) return;
    if (zeta >= 0.999) {
      const d = this.x - target, k = (this.v + omega * d) * dt, e = Math.exp(-omega * dt);
      this.x = target + (d + k) * e;
      this.v = (this.v - omega * k) * e;
    } else {
      const n = Math.max(1, Math.ceil(dt * omega * 6)), h = dt / n;
      for (let i = 0; i < n; i++) { this.v += (-omega * omega * (this.x - target) - 2 * zeta * omega * this.v) * h; this.x += this.v * h; }
    }
  }
  snap(x) { this.x = x; this.v = 0; }
}

class Spring2 {
  constructor(p = [0, 0]) { this.x = new Spring(p[0]); this.y = new Spring(p[1]); }
  get position() { return [this.x.x, this.y.x]; }
  get velocity() { return [this.x.v, this.y.v]; }
  step(t, omega, dt) { this.x.step(t[0], omega, dt); this.y.step(t[1], omega, dt); }
  snap(p) { this.x.snap(p[0]); this.y.snap(p[1]); }
  /** Moves there at once, at the speed that takes. */
  goto(p, dt) { const v = scale(sub(p, this.position), 1 / dt); this.snap(p); this.x.v = v[0]; this.y.v = v[1]; }
  stop() { this.x.v = 0; this.y.v = 0; }
}

// MARK: Poses

const C = Object.fromEntries(data.channels.map((name, i) => [name, i]));
export const clips = data.clips;
const swats = { left: 'frontLeft', right: 'frontRight', both: null };

/** A moment of an animation, from 0 to 1. */
export function pose(pet, clip, u) {
  const { steps, still, moving } = data.moves[pet.moves][clip], at = saturate(u) * steps, i = Math.min(steps - 1, Math.floor(at)), t = at - i, p = still.slice();
  for (const c in moving) p[c] = lerp(moving[c][i], moving[c][i + 1], t);
  return p;
}

/** Where a paw is when it hits the pointer: on the ground in front, and with the arm stretched up beside the head. */
function reachOf(pet, swat) {
  const paw = p => {
    const at = c => [p[C[c + 'F']], p[C[c + 'L']], p[C[c + 'U']] + pet.build.leg[2]];
    return swats[swat] ? at(swats[swat]) : scale(add(at('frontLeft'), at('frontRight')), 0.5);
  };
  return { low: paw(pose(pet, swat, 0.5)), high: paw(raised(pet, swat)) };
}

function raised(pet, swat) {
  const p = pose(pet, swat, 0.27), up = p[C.chestU] + 0.92;
  if (swat !== 'right') { p[C.frontLeftF] = 0.5; p[C.frontLeftL] = 0.70; p[C.frontLeftU] = up; }
  if (swat !== 'left') { p[C.frontRightF] = 0.5; p[C.frontRightL] = -0.70; p[C.frontRightU] = up; }
  p[C.headPitch] += 8;
  return p;
}

/** How far a half raised arm goes around the head instead of past its cheek. */
const detour = up => scale([0.55, 0, 0.15], 4 * up * (1 - up));

/** A swat at something that is `up` above the ground, from 0 to 1. */
function swatting(pet, swat, u, up) {
  if (!(up > 0)) return pose(pet, swat, u);
  const p = mixed(pose(pet, swat, u), tap(pet, swat, u), up), more = scale(detour(up), ramp(0.2, 0.4, u) * (1 - ramp(0.62, 0.9, u)));
  for (const [paw, other] of [['frontLeft', 'right'], ['frontRight', 'left']]) if (swat !== other) { p[C[paw + 'F']] += more[0]; p[C[paw + 'U']] += more[2]; }
  return p;
}

/** The same with the arm all the way up. */
function tap(pet, swat, u) {
  const up = raised(pet, swat), over = up.slice();
  for (const c of [C.frontLeftU, C.frontRightU]) if (up[c] > 0.6) over[c] += 0.28;
  if (u < 0.3) return mixed(pose(pet, swat, u), over, ramp(0, 0.2, u));
  if (u < 0.62) return mixed(over, up, ramp(0.30, 0.42, u));
  return mixed(up, pose(pet, swat, 1), ramp(0.62, 1, u));
}

// MARK: Bones

/** Both front paws on something that is being dragged. `pull` stretches it out, `up` is 1 when it hangs from it. */
function hold(pet, u, pull, up, steps) {
  const low = pose(pet, 'stretch', u), change = (p, changes, t = 1) => { for (const [name, v] of Object.entries(changes)) p[C[name]] += v * t; };
  change(low, {
    frontLeftF: 0.34, frontRightF: 0.34, chestF: 0.20, chestU: -0.05, chestR: -0.05, headF: 0.27, headU: -0.05, headPitch: 6, earSpread: 18,
    pelvisF: -0.30, pelvisU: -0.33, pelvisR: -0.05, hindLeftF: -1.02, hindRightF: -0.80, hindLeftL: 0.08, hindRightL: -0.10, tailRoot: 16, tailTip: -26, tailU: 0.06,
  }, pull);
  const high = low.slice(), chest = 0.92 + 0.12 * pull;
  Object.entries({
    chestF: 0.16, chestU: chest, headF: 0.24, headU: chest + 0.38, headPitch: 14, pelvisF: -0.20 - 0.06 * pull, pelvisU: 0.60,
    frontLeftF: 0.42, frontRightF: 0.42, frontLeftL: 0.60, frontRightL: -0.60, frontLeftU: chest + 1.0, frontRightU: chest + 1.0,
    hindLeftF: -0.30 - 0.75 * pull, hindRightF: -0.26 - 0.35 * pull, tailRoot: 150 + 20 * pull, tailTip: 100 + 40 * pull,
  }).forEach(([name, v]) => { high[C[name]] = v; });
  const p = mixed(low, high, up);
  for (const [foot, delay] of [[C.hindLeftF, 0], [C.hindRightF, 0.5]]) {
    p[foot] += 0.20 * steps.size * wave(steps.phase + delay + 0.25);
    p[foot + 2] += 0.14 * steps.size * Math.max(0, -wave(steps.phase + delay));
  }
  return p;
}

/** Where the paws are that hold something. */
const grip = (pet, p) => { const { leg, limb } = pet.build, at = i => [p[i], p[i + 1], p[i + 2] + leg[2]]; return add(mixed(at(C.frontLeftF), at(C.frontRightF), 0.5), [limb[3], 0, 0]); };

/** Jumps at the pointer. From -1 to 0 it ducks, and from 0 to 1 it is in the air. */
function lunging(pet, u, height) {
  const stands = pose(pet, 'idle', 0), changed = changes => { const p = stands.slice(); for (const [name, v] of Object.entries(changes)) p[C[name]] += v; return p; };
  const ducks = changed({ pelvisF: 0.02, pelvisU: -0.27, chestF: -0.06, chestU: -0.30, headF: 0.02, headU: -0.46, headPitch: 5, hindLeftF: 0.20, hindRightF: 0.12, frontLeftF: 0.02, frontRightF: 0.12, tailRoot: 38, tailTip: 60 });
  if (u < 0) return mixed(stands, ducks, ease(Math.min(1, (u + 1) * 1.6)));
  const takesOff = changed({ pelvisF: 0.02, pelvisU: -0.10, chestF: 0.12, chestU: 0.26, headF: 0.12, headU: 0.22, headPitch: 8, frontLeftF: 0.42, frontRightF: 0.30, frontLeftU: 0.62, frontRightU: 0.50, hindLeftF: -0.42, hindRightF: -0.30, tailRoot: 30, tailTip: 60, earSpread: 14 });
  const flies = changed({ pelvisF: -0.14, pelvisU: 0.02, chestF: 0.20, chestU: 0.06, headF: 0.26, headU: -0.04, headPitch: 6, frontLeftF: 0.76, frontRightF: 0.68, frontLeftU: 0.50, frontRightU: 0.42, hindLeftF: -0.66, hindRightF: -0.56, hindLeftU: 0.26, hindRightU: 0.36, tailRoot: 40, tailTip: 84, earSpread: 18 });
  const lands = changed({ pelvisF: 0.02, pelvisU: 0.12, chestF: 0.08, chestU: -0.16, headF: 0.14, headU: -0.30, headPitch: -4, frontLeftF: 0.40, frontRightF: 0.48, hindLeftF: 0.10, hindRightF: 0.20, hindLeftU: 0.34, hindRightU: 0.26, tailRoot: -14, tailTip: 10, earSpread: 10 });
  const p = u < 0.55 ? mixed(mixed(ducks, takesOff, ramp(0, 0.28, u)), flies, ease(ramp(0.22, 0.55, u))) : mixed(flies, lands, ease(ramp(0.6, 1, u)));
  p[C.shiftU] += height * 4 * u * (1 - u);
  return p;
}

/** Digs its paws in to stop after that. */
function skidding(pet) {
  const p = pose(pet, 'idle', 0);
  Object.entries({ pelvisF: 0.10, pelvisU: -0.19, chestF: -0.13, chestU: 0.01, headF: -0.15, headU: 0.02, headPitch: 9, earSpread: 12, frontLeftF: 0.17, frontRightF: 0.24, hindLeftF: 0.36, hindRightF: 0.46, tailRoot: -20, tailTip: -26 }).forEach(([name, v]) => { p[C[name]] += v; });
  return p;
}

const segments = 12;

function skeleton(p, build) {
  const whole = rotation(p[C.yaw], p[C.pitch], p[C.roll]), pivot = p[C.pivot], shift = [p[C.shiftF], p[C.shiftL], p[C.shiftU] + pivot];
  const place = v => add(times(whole, [v[0], v[1], v[2] - pivot]), shift);
  const pel = [p[C.pelvisF], p[C.pelvisL], p[C.pelvisU]], che = [p[C.chestF], p[C.chestL], p[C.chestU]], hed = [p[C.headF], p[C.headL], p[C.headU]];
  const turn = rotation(p[C.headYaw], p[C.headPitch], p[C.headRoll]);
  const pelvis = place(pel), chest = place(che), middle = scale(add(pel, che), 0.5);
  middle[2] -= p[C.ball] > 0.5 ? 0 : build.belly[0];
  const spine = sub(chest, pelvis), left = times(whole, [0, 1, 0]), forward = size(spine) > 1e-5 ? unit(spine) : times(whole, [1, 0, 0]);

  const leg = (channel, root, ahead, s, bend) => {
    const side = s * build.limb[0], bone = build.limb[2], i = C[channel], lift = p[i + 2], free = lift > 0.4 || lift < -0.1;
    const hip = add(root, [ahead, side, -build.limb[1]]), foot = [p[i], p[i + 1], lift + build.leg[2] + 0.006];
    const half = apart(foot, hip) / 2, out = Math.sqrt(Math.max(0, bone * bone - half * half));
    const knee = add(scale(add(hip, foot), 0.5), [bend * 0.9 * out, (side > 0 ? 0.25 : -0.25) * out, 0]);
    const shin = sub(foot, knee), along = free ? scale(shin, 1 / Math.max(1e-5, size(shin))) : [1, 0, 0];
    return [hip, knee, foot, add(foot, scale(along, free ? 0.04 : build.limb[3]))].map(place);
  };

  let q = add(pel, [p[C.tailF], 0, p[C.tailU]]);
  const tail = [place(q)];
  for (let i = 0; i < segments; i++) {
    const t = i / (segments - 1), a = radians(lerp(p[C.tailRoot], p[C.tailTip], t)), b = radians(lerp(p[C.tailSide], p[C.tailCurl], t)), step = p[C.tailLength] * build.tailLength / segments;
    q = add(q, [Math.cos(a) * Math.cos(b) * step, Math.sin(b) * step, Math.sin(a) * Math.cos(b) * step]);
    tail.push(place(q));
  }

  const e = radians(p[C.earSpread]), rise = sub(build.earTip, build.earRoot);
  return {
    pelvis, chest, mid: place(middle), head: place(hed), headTop: place(add(hed, times(turn, [0, 0, 0.5]))),
    headBasis: product(whole, turn), bodyBasis: [forward, left, cross(forward, left)],
    legs: [leg('frontLeftF', che, 0, 1, -1), leg('frontRightF', che, 0, -1, -1), leg('hindLeftF', pel, -0.02, 1, 1), leg('hindRightF', pel, -0.02, -1, 1)],
    tail,
    ears: [1, -1].map(side => {
      const r = build.earRoot, mirror = v => [v[0], v[1] * side, v[2]];
      return [mirror(r), mirror([r[0] + rise[0] - 0.42 * Math.sin(e), r[1] + rise[1] + 0.30 * Math.sin(e), r[2] + rise[2] * p[C.earScale] * Math.cos(e)])];
    }),
  };
}

const tailRadius = (b, t) => lerp(b.tail[0], b.tail[1], Math.pow(t, b.tail[2])) + b.tail[3] * Math.sin(Math.PI * Math.pow(t, 1.4));

// The viewer looks down on the cat a little.
const ce = Math.cos(radians(22)), se = Math.sin(radians(22));
const camera = heading => { const c = Math.cos(radians(heading)), s = Math.sin(radians(heading)); return [[c, -s * se, s * ce], [s, c * se, -c * ce], [0, ce, se]]; };
const ground = v => [v[0], v[2] * ce - v[1] * se, v[1] * ce + v[2] * se];
const zenith = ground([0, 0, 1]), sun = unit(ground([-0.24, 0.05, 1]));

/** The numbers the shader draws a frame from. A frame is { pose, heading, pet, spinner }. `density` is pixels per cat unit, `origin` the point under the cat. */
export function uniforms(frame, density, origin) {
  const { pet, pose: p } = frame, { build, look } = pet, S = data.slots, s = skeleton(p, build), m = camera(frame.heading), hips = p[C.pelvisR] * build.girth, chest = p[C.chestR] * build.girth;
  const u = new Float32Array(400);
  const put = (slot, v, w) => { u.set(v, slot * 4); if (w !== undefined) u[slot * 4 + 3] = w; };
  const at = (slot, v, r) => put(slot, times(m, v), r);
  // A sphere around joints that are already in place.
  const sphere = (from, to) => {
    const lo = [1e3, 1e3, 1e3], hi = [-1e3, -1e3, -1e3];
    for (let i = from; i < to; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], u[i * 4 + k] - u[i * 4 + 3]); hi[k] = Math.max(hi[k], u[i * 4 + k] + u[i * 4 + 3]); }
    const c = scale(add(lo, hi), 0.5);
    let r = 0;
    for (let i = from; i < to; i++) r = Math.max(r, Math.hypot(u[i * 4] - c[0], u[i * 4 + 1] - c[1], u[i * 4 + 2] - c[2]) + u[i * 4 + 3]);
    return [...c, r];
  };
  put(S.view, [origin[0], origin[1], 1 / density]);
  put(S.face, [p[C.eyes], p[C.mouth], p[C.happy], p[C.dizzy]]);
  put(S.style, [look.outline, 0.26, frame.spinner ?? -1, p[C.ball]]);
  put(S.up, zenith);
  put(S.light, sun);
  at(S.spine, s.pelvis, hips);
  at(S.spine + 1, s.mid, (hips + chest) / 2 + (p[C.ball] > 0.5 ? 0 : build.belly[1]));
  at(S.spine + 2, s.chest, chest);
  s.legs.forEach((leg, i) => leg.forEach((v, j) => at(S.legs + i * 4 + j, v, build.leg[j])));
  s.tail.forEach((v, i) => at(S.tail + i, v, tailRadius(build, i / segments)));
  put(S.tailBound, sphere(S.tail, S.tailBound));
  put(S.bodyBound, sphere(S.spine, S.ears));
  at(S.head, s.head, 0.56);
  product(m, s.headBasis).forEach((v, i) => put(S.headX + i, v));
  product(m, s.bodyBasis).forEach((v, i) => put(S.bodyX + i, v));
  // The ears are in the head's frame, so stand in for them with a larger head here.
  for (let i = S.ears; i < S.tail; i++) at(i, s.head, 1.15);
  put(S.bound, sphere(S.spine, S.head + 1));
  s.ears.forEach(([root, tip], i) => { put(S.ears + i * 2, root, build.earShape[0]); put(S.ears + i * 2 + 1, tip, build.earShape[1]); });
  put(S.skull, build.skull); put(S.jaw, build.jaw); put(S.jawAt, build.jawAt);
  put(S.earShape, build.earShape); put(S.headBlend, build.headBlend); put(S.bodyBlend, build.bodyBlend);
  const patches = patchesOf(look), { eyes } = look;
  put(S.fur, look.fur, look.pattern === 'tabby' ? 1 : 0);
  put(S.marks, look.marks, eyes.radius);
  put(S.folds, look.folds, eyes.inside ? 1 : 0);
  put(S.border, look.border, patches.length);
  put(S.eyeRing, eyes.ring, eyes.at[0]);
  put(S.eyeInside, eyes.inside ?? [0, 0, 0], eyes.at[1]);
  put(S.eyeLines, eyes.lines, look.mouth);
  patches.forEach((patch, i) => { put(S.patches + i * 3, patch.at, patch.part); put(S.patches + i * 3 + 1, patch.size); put(S.patches + i * 3 + 2, patch.color); });
  return u;
}

/** Joints on the screen, for placing effects. */
function landmarks(frame) {
  const s = skeleton(frame.pose, frame.pet.build), m = camera(frame.heading), at = v => { const q = times(m, v); return [q[0], -q[1]]; };
  return { head: at(s.head), headTop: at(s.headTop), frontLeft: at(s.legs[0][2]), frontRight: at(s.legs[1][2]) };
}

// MARK: Outline

/** How far a ball reaches from its middle, `z` above the ground, in a direction that climbs by `w`. What would be below the ground is cut off. */
const reach = (r, z, w) => z + r * w >= 0 ? r : Math.sqrt(Math.max(0, r * r - z * z) * Math.max(0, 1 - w * w)) - z * w;

/** The outline of the picture, worked out from the bones: enough to tell how far a point on the screen is from it. */
export class Silhouette {
  constructor(frame) {
    const { pose: p, pet } = frame, { build } = pet, s = skeleton(p, build), view = camera(frame.heading), hips = p[C.pelvisR] * build.girth, chest = p[C.chestR] * build.girth;
    const isBall = p[C.ball] > 0.5, middle = (hips + chest) / 2 + (isBall ? 0 : build.belly[1]);
    const at = v => { const q = times(view, v); return [q[0], -q[1], isBall ? 100 : dot(q, zenith)]; };
    const bar = (a, b, ra, rb) => { const p = at(a), q = at(b); return { ax: p[0], ay: p[1], bx: q[0], by: q[1], ra, rb, za: p[2], zb: q[2] }; };
    this.outline = pet.look.outline;
    this.bars = [bar(s.pelvis, s.mid, hips, middle), bar(s.mid, s.chest, middle, chest)];
    for (const leg of s.legs) for (let i = 0; i < 3; i++) this.bars.push(bar(leg[i], leg[i + 1], build.leg[i], build.leg[i + 1]));
    for (let i = 1; i <= segments; i++) this.bars.push(bar(s.tail[i - 1], s.tail[i], tailRadius(build, (i - 1) / segments), tailRadius(build, i / segments)));
    const e = build.earShape, half = lerp(e[0], e[1], Math.pow(0.5, e[2]));
    for (const [r, t] of s.ears) {
      const root = add(s.head, times(s.headBasis, r)), tip = add(s.head, times(s.headBasis, t)), between = scale(add(root, tip), 0.5);
      this.bars.push(bar(root, between, e[0], half), bar(between, tip, half, e[1]));
    }
    const egg = (offset, r) => ({ middle: at(add(s.head, times(s.headBasis, offset))), axes: s.headBasis.map((b, i) => at(scale(b, r[i]))) });
    this.eggs = [egg([0, 0, 0], build.skull), egg(build.jawAt, build.jaw)];
  }

  /** Distance to the pale outline around the cat. Negative inside. */
  distance(x, y) {
    let d = Infinity;
    for (const b of this.bars) {
      const px = x - b.ax, py = y - b.ay, bx = b.bx - b.ax, by = b.by - b.ay, h = saturate((px * bx + py * by) / (bx * bx + by * by + 1e-6)), qx = px - bx * h, qy = py - by * h, l = Math.sqrt(qx * qx + qy * qy);
      d = Math.min(d, l - reach(lerp(b.ra, b.rb, h), lerp(b.za, b.zb, h), -qy * ce / Math.max(l, 1e-5)));
    }
    for (const { middle, axes } of this.eggs) {
      const qx = x - middle[0], qy = y - middle[1], l = Math.sqrt(qx * qx + qy * qy), k = 1 / Math.max(l, 1e-5);
      let r = 0;
      for (const a of axes) r += ((a[0] * qx + a[1] * qy) * k) ** 2;
      d = Math.min(d, l - Math.sqrt(r));
    }
    return d - this.outline;
  }

  /** How far the picture reaches in a direction, measured from the feet. */
  reach(nx, ny) {
    let most = -Infinity;
    const climb = -ny * ce;
    for (const b of this.bars) most = Math.max(most, b.ax * nx + b.ay * ny + reach(b.ra, b.za, climb), b.bx * nx + b.by * ny + reach(b.rb, b.zb, climb));
    for (const { middle, axes } of this.eggs) {
      let r = 0;
      for (const a of axes) r += (a[0] * nx + a[1] * ny) ** 2;
      most = Math.max(most, middle[0] * nx + middle[1] * ny + Math.sqrt(r));
    }
    return most + this.outline;
  }
}

// MARK: Room for the pointer

const directions = 72, headings = 24, margins = [0.1, 0.4, 0.9];
export const restHeading = 135;
const standardBox = { x: -2.2, y: -2.75, width: 4.6, height: 3.75 };

/** Comes closer until only `margin` is left between a point in direction `d` and the outline. */
function approach(outline, d, margin, start = 5) {
  let t = start;
  for (let i = 0; i < 40; i++) {
    const free = outline.distance(d[0] * t, d[1] * t) - margin;
    if (free < 0.002 || t <= 0) break;
    t -= free;
  }
  return Math.max(0, t);
}

const towards = d => degrees(Math.atan2(d[1], d[0]));
/** The heading closest to `from` with which the pointer is still well in view. Nobody turns further than they have to. */
const minding = (d, from, within = 35) => { const straight = towards(d); return straight + clamp(wrap(from - straight), -within, within); };

/** How far the picture of someone reaches to the left, up, to the right and down from the feet, whatever they do. */
function extent(pet) {
  let most = [0, 0, 0, 0];
  for (let heading = 0; heading < 360; heading += 30) {
    const look = p => { const o = new Silhouette({ pose: p, heading, pet }); most = [o.reach(-1, 0), o.reach(0, -1), o.reach(1, 0), o.reach(0, 1)].map((x, i) => Math.max(x, most[i])); };
    for (const clip in clips) for (let u = 0.05; u < 1; u += 0.18) look(pose(pet, clip, u));
    for (const swat of ['left', 'both']) look(tap(pet, swat, 0.25));
  }
  return most;
}

/** Measures how far someone's feet have to be from the pointer to leave it in plain view, for every direction. Takes a moment, so do it in the background. */
export function measure(pet) {
  const outline = (clip, u, heading) => new Silhouette({ pose: pose(pet, clip, u), heading, pet }), phases = [0, 0.25, 0.5, 0.75];
  const direction = i => [Math.cos(TAU * i / directions), Math.sin(TAU * i / directions)];
  const ask = (outlines, d) => {
    const row = [0, 0, 0];
    for (const o of outlines) {
      let t = o.reach(d[0], d[1]) + 1;
      for (let k = 2; k >= 0; k--) { t = approach(o, d, margins[k], t); row[k] = Math.max(row[k], t); }
    }
    return row;
  };
  const smooth = t => t.map((row, i) => row.map((x, k) => (t[(i + t.length - 1) % t.length][k] + 2 * x + t[(i + 1) % t.length][k]) / 4));
  const every = f => Array.from({ length: directions }, (_, i) => f(direction(i)));
  const standing = [];
  for (let h = 0; h < headings; h++) {
    const outlines = phases.flatMap(u => ['idle', 'walk'].map(clip => outline(clip, u, h * 360 / headings)));
    standing.push(...smooth(smooth(every(d => ask(outlines, d)))).flat());
  }
  const running = smooth(smooth(every(d => ask(phases.flatMap(u => [outline('run', u, towards(d)), outline('run', u + 0.125, towards(d))]), d)))).flat();
  const poses = ['idle', 'sit', 'sleep'].flatMap(clip => phases.map(u => outline(clip, u, restHeading)));
  return { standing, running, height: Math.max(...poses.map(o => o.reach(0, -1))), back: Math.max(...poses.map(o => o.reach(1, 0))), extent: extent(pet) };
}

class Berth {
  constructor(table) {
    Object.assign(this, table);
    // As much larger than the cat's as the character sticks out further than the cat does.
    const more = table.extent.map((x, i) => Math.max(0, x - data.berth.extent[i])), right = Math.max(more[2], more[1] * 0.4), b = standardBox;
    this.box = { x: b.x - more[0], y: b.y - more[1], width: b.width + more[0] + right, height: b.height + more[1] + more[3] };
  }

  /** Between the feet and a pointer in direction `d`, for someone who looks in some direction. `stride` is 1 when running. */
  distance(d, heading, margin, stride) {
    const split = (turn, n) => { const at = fract(turn) * n, i = Math.floor(at) % n; return [i, (i + 1) % n, at - Math.floor(at)]; };
    const [i, j, t] = split(Math.atan2(d[1], d[0]) / TAU, directions), [a, b, s] = split(heading / 360, headings), { standing, running } = this;
    const at = (table, row, k) => lerp(table[(row * directions + i) * 3 + k], table[(row * directions + j) * 3 + k], t);
    const wanted = k => lerp(lerp(at(standing, a, k), at(standing, b, k), s), at(running, 0, k), stride);
    return margin < margins[1] ? lerp(wanted(0), wanted(1), (margin - margins[0]) / (margins[1] - margins[0])) : lerp(wanted(1), wanted(2), (margin - margins[1]) / (margins[2] - margins[1]));
  }
}

// MARK: Where the cat stands

/** The outline someone waits with. While they sit or lie down, it is something between two poses. */
class Stance {
  constructor(from, to, t) { this.from = from; this.to = to; this.t = t; }
  room(d, margin) {
    const n = unit(d), first = approach(this.from, n, margin);
    return this.to ? lerp(first, approach(this.to, n, margin), this.t) : first;
  }
  /** The same, but the point does not get into a notch, such as the one between the head and the tail. */
  wideRoom(d, margin) {
    const c = 0.94, s = 0.34, left = [c * d[0] + s * d[1], c * d[1] - s * d[0]], right = [c * d[0] - s * d[1], c * d[1] + s * d[0]];
    return Math.max(this.room(d, margin), c * Math.min(this.room(left, margin), this.room(right, margin)));
  }
  reach(x, y) { return Math.max(this.from.reach(x, y), this.to?.reach(x, y) ?? 0); }
}

const bearing = 4, delay = 0.05, takeOff = 0.15, strollSpeed = 3.2, brakes = 12000, reaction = 0.09;
/** How many points a pointer of some speed gets ahead of the cat. */
const leadAt = (feel, pace) => feel.chase * 250 * (1 - Math.exp(-Math.max(0, pace - 260) / 1100));

/** The nearest place where the whole cat is on the screen. */
function inside(now, p, stance, height = 0) {
  if (!now.yard) return p;
  const { min, max } = now.yard, left = [stance.reach(-1, 0), Math.max(height, stance.reach(0, -1))], right = [stance.reach(1, 0), stance.reach(0, 1) - 0.05];
  return p.map((x, i) => { const lo = (min[i] - now.pointer[i]) / now.scale + left[i], hi = (max[i] - now.pointer[i]) / now.scale - right[i]; return clamp(x, lo, Math.max(lo, hi)); });
}

/** The jump that ends a pursuit. As soon as a fast pointer slows down, the cat ducks, jumps, lands beside it and only then brakes. */
const ducks = 0.075, slides = 0.18;
/** From -1 to 0 while it ducks, to 1 while it is in the air, and to 2 while it slides. */
const progressOf = ({ age, flight }) => age < ducks ? age / ducks - 1 : age - ducks < flight ? (age - ducks) / flight : 1 + (age - ducks - flight) / slides;

/** The pointer's speed with hardly any smoothing, to notice at once when it slows down. A frame without a report means nothing, unless there are several of them. */
class Dash {
  now = 0; most = 0; silence = 0;
  step(dt, points) {
    this.silence += dt;
    if (points > 0) { this.now += (points / this.silence - this.now) * settle(this.silence, 30); this.silence = 0; } else if (this.silence > 0.035) this.now *= Math.exp(-dt * 45);
    this.most = Math.max(this.now, this.most * Math.exp(-dt * 2));
  }
}

/** Where the cat stands: behind the pointer while that moves, where it arrived when that stops, and beside it after a quiet moment. Never on it, and always on the screen. */
class Chase {
  constructor(berth, now) {
    this.side = now.prefers || 1; this.isRoofLow = false; this.orbit = 0; this.pull = 0; this.late = 0; this.top = 0; this.peak = 0; this.wasGoing = true; this.lunge = null; this.dash = new Dash(); this.ahead = 0;
    this.home = [0, 0]; this.spot = [0, 0];
    this.findHome(berth, now);
    this.spot = this.home;
  }
  get settled() { return 1 - Math.min(1, apart(this.spot, this.home)); }
  get homeHeading() { return this.side > 0 ? restHeading : 180 - restHeading; }
  stay(p) { this.spot = p; this.orbit = 0; this.pull = 0; this.late = 0; this.top = 0; this.peak = 0; this.wasGoing = false; this.lunge = null; this.dash = new Dash(); this.ahead = 0; }
  /** How far ahead a fast pointer gets. As soon as it slows down, the cat closes in. */
  lead(dt, now) {
    this.peak = Math.max(now.pace, this.peak * Math.exp(-dt * 2));
    const wanted = leadAt(now.feel, now.pace) * ramp(0.25, 0.72, now.pace / Math.max(this.peak, 1));
    this.ahead += (wanted - this.ahead) * settle(dt, wanted > this.ahead ? 14 : 60);
    return this.ahead;
  }
  /** Whether this is the moment to jump: the pointer was fast, it is slowing down, and it is out of reach. */
  isTempted(now) {
    if (this.lunge || now.goesHome || !(now.feel.chase > 0.15 && this.pull > 0.3 && this.dash.most > 500 && this.dash.now < 0.7 * this.dash.most)) return false;
    return (size(this.spot) - now.stance(now.heading).wideRoom(scale(this.spot, -1), now.margin)) * now.scale > Math.max(34, 0.9 * now.scale);
  }
  /** Begins a jump from where the cat is, at the speed it has. */
  leap(from, speed, now) {
    this.spot = from;
    const away = Math.max(0, size(from) - now.stance(now.heading).wideRoom(scale(from, -1), now.margin));
    this.lunge = { age: 0, flight: clamp(away * now.scale / 1100, 0.12, 0.17), height: clamp(0.17 * away, 0.4, 0.95), slide: clamp(0.16 * away, 0.4, 1), speed };
    this.dash.most = this.dash.now;
    this.top = 0;
  }
  /** One frame of that jump. Wherever the pointer goes meanwhile, it comes down beside it. */
  fly(dt, here, now) {
    const l = this.lunge;
    l.age += dt;
    const u = progressOf(l), far = size(this.spot), enough = here.wideRoom(scale(this.spot, -1), now.margin), lands = enough + l.slide;
    if (u < 0) this.spot = scale(this.spot, Math.max(Math.min(far, lands), far - l.speed * (1 - 0.88 * ease(Math.min(1, (u + 1) * 1.7))) * dt / now.scale) / far);
    else if (u < 1) {
      const step = scale(this.spot, (lands / far - 1) * dt / Math.max(dt, ducks + l.flight - l.age + dt)), most = 2800 * dt / now.scale;
      this.spot = add(this.spot, scale(step, Math.min(1, most / Math.max(size(step), 1e-4))));
    } else {
      if (l.age - dt < ducks + l.flight) l.slide = clamp(far - enough, 0, l.slide + 1);
      const left = (1 - Math.min(1, u - 1)) ** 2 * l.slide;
      if (far > enough + left + 0.3) { this.lunge = null; this.pull = 1; return; }
      this.spot = scale(this.spot, (enough + left) / far);
    }
    if (u >= 2) this.lunge = null;
  }
  at(a) { return [Math.cos(radians(a)) * this.side, -Math.sin(radians(a))]; }

  findHome(berth, now) {
    let there = now.stance(this.homeHeading);
    const back = a => scale(this.at(a), -1), width = (there.room(back(bearing), now.margin) + berth.back) * now.scale;
    const hasRoom = side => !now.yard || (side > 0 ? now.pointer[0] + width <= now.yard.max[0] : now.pointer[0] - width >= now.yard.min[0]), before = this.side;
    if (!now.goesHome || !this.wasGoing) this.side = now.prefers || (this.spot[0] >= -0.35 ? 1 : -1);
    if (!hasRoom(this.side) && hasRoom(-this.side)) this.side = -this.side;
    if (this.side !== before) there = now.stance(this.homeHeading);

    const place = a => scale(this.at(a), there.room(back(a), now.margin));
    if (!now.yard) { this.home = place(bearing); return; }
    const top = (now.yard.min[1] - now.pointer[1]) / now.scale + berth.height;
    this.isRoofLow = top > -0.6 - (this.isRoofLow ? 0.3 : 0);
    let a = bearing;
    if (place(a)[1] < top) {
      let low = -90;
      for (let i = 0; i < 12; i++) { const middle = (a + low) / 2; if (place(middle)[1] < top) a = middle; else low = middle; }
      a = low;
    }
    const [x, y] = place(a);
    this.home = inside(now, [x, lerp(y, Math.max(y, berth.height + now.margin), 1 - ramp(-85, -60, a))], there, berth.height);
  }

  step(dt, moved, berth, now) {
    this.spot = sub(this.spot, moved);
    this.dash.step(dt, size(moved) * now.scale);
    if (size(this.spot) < 0.01) this.spot = [0, -0.01];
    this.findHome(berth, now);
    this.wasGoing = now.goesHome;
    if (this.lunge) {
      this.lead(dt, now);
      const here = now.stance(now.heading);
      this.fly(dt, here, now);
      this.spot = inside(now, this.spot, here);
      return;
    }

    const here = now.stance(now.heading), isSlow = 1 - ramp(70, 300, now.pace), walks = this.orbit / strollSpeed;
    const room = d => {
      const back = scale(d, -1), busy = isSlow < 1 || walks > 0 ? berth.distance(back, now.heading, now.margin, now.stride) : 0;
      if (!(isSlow > 0)) return busy;
      const calm = here.wideRoom(back, now.margin);
      return lerp(busy, walks > 0 ? lerp(calm, Math.max(calm, busy), walks) : calm, isSlow);
    };
    const quick = 10 * dt, step = size(moved), far = size(this.spot), isAtHome = now.goesHome ? 1 - ramp(0.05, 0.4, apart(this.spot, this.home)) : 0;
    const enough = lerp(room(this.spot), size(this.home), isAtHome), extra = Math.max(0.012 * now.pace, delay * now.pace - enough * now.scale, this.lead(dt, now));
    const close = enough + 0.012 * now.pace / now.scale, wanted = enough + extra / now.scale, isBehind = far > close + 0.005;
    this.late = isBehind ? Math.min(reaction, this.late + dt) : Math.max(0, this.late - dt * 0.5);
    this.pull = clamp(this.pull + (isBehind && this.late >= reaction * Math.min(1, now.feel.chase) ? dt : -dt) / takeOff, 0, 1);
    if (far > wanted && this.pull > 0) {
      const missing = far - wanted, points = missing * now.scale, arrives = missing * settle(dt, 25), keepsUp = step * ease(this.pull), pace = keepsUp * now.scale / dt;
      this.top = Math.max(this.top * Math.exp(-dt * 1.5), 350 + 8 * points);
      const sprint = Math.min(Math.max(this.top - pace, 8 * points), Math.sqrt(2 * brakes * points), 25 * points) * ease(now.eagerness) * ease(this.pull);
      const closer = Math.max(wanted, far - keepsUp - Math.max(Math.min(quick, arrives), sprint * dt / now.scale));
      this.top = Math.max(this.top, (far - closer) * now.scale / dt);
      this.spot = scale(this.spot, closer / far);
    } else if (far > close && this.pull > 0 && wanted > close) {
      const away = Math.max(0, -dot(moved, this.spot) / far), closer = far - away * ease(this.pull) * (far - close) / (wanted - close);
      this.top = Math.max(this.top, (far - closer) * now.scale / dt);
      this.spot = scale(this.spot, closer / far);
    } else this.top *= Math.exp(-dt * 8);
    if (far < enough && isAtHome < 1 && isSlow > 0) {
      const open = s => size(s) / room(s), { spot } = this;
      const slope = [(open(add(spot, [0.02, 0])) - open(sub(spot, [0.02, 0]))) / 0.04, (open(add(spot, [0, 0.02])) - open(sub(spot, [0, 0.02]))) / 0.04 - 0.25], steep = Math.max(size(slope), 0.05);
      const missing = Math.max(0, 1 - open(spot)) / steep;
      this.spot = add(spot, scale(slope, Math.min(quick, missing * settle(dt, 60 * isSlow)) / steep));
    }
    if (now.goesHome) this.stroll(dt, berth, now); else this.orbit = 0;
    this.spot = inside(now, this.spot, here);
  }

  /** Walks around the pointer to the usual place, without hurry. */
  stroll(dt, berth, now) {
    const angleOf = p => degrees(Math.atan2(-p[1], p[0] * this.side)), goal = angleOf(this.home), far = size(this.spot);
    const room = d => { const back = scale(d, -1); return berth.distance(back, this.homeHeading, now.margin, 0); };
    let angle = angleOf(this.spot);
    if (this.isRoofLow) { if (angle > 100) angle -= 360; } else if (angle < -130) angle += 360;
    const parts = 24, part = (angle - goal) / parts, place = a => { const d = this.at(a); return scale(d, room(d)); };
    let way = 0, first = 0, last = place(angle);
    for (let i = 1; i <= parts; i++) { const p = place(angle - part * i); way += apart(p, last); if (i === 1) first = way; last = p; }
    const walk = new Spring(way, -this.orbit);
    walk.step(0, 5, dt);
    this.orbit = clamp(-walk.v, 0, Math.min(strollSpeed, this.orbit + 9 * dt));
    if (first > 1e-4) angle -= part * Math.min(parts, this.orbit * dt / first);
    this.spot = scale(this.at(angle), far);
    const isBeside = 1 - ramp(8, 40, Math.abs(angle - goal));
    this.spot = mixed(this.spot, this.home, settle(dt, 7 * isBeside));
  }
}

// MARK: The cat

const standardScale = 40.5, gap = 6, lingers = 0.6, leaps = 420, sitsAfter = 3, liesDownAfter = 5.2;
export const dotRadius = 6;
const overlays = (() => {
  const face = ['headYaw', 'headPitch', 'headRoll', 'eyes', 'mouth', 'earSpread'], left = ['frontLeftF', 'frontLeftL', 'frontLeftU'], right = ['frontRightF', 'frontRightL', 'frontRightU'];
  const weights = names => { const w = data.channels.map(() => 0); names.forEach(n => { w[C[n]] = 1; }); w[C.headF] = w[C.headU] = 0.5; return w; };
  return { meow: weights(face), left: weights([...face, ...left]), right: weights([...face, ...right]), both: weights([...face, ...left, ...right]) };
})();

/** The cat that is after the pointer. Tell it what happened, step it once per frame, then ask it for a picture. Positions are in points. */
export class Cat {
  size = 1; shrink = 1; pointerWidth = dotRadius; yard = null; naps = true; calm = false;
  isLoading = false; isDragging = false; isHolding = false; isOverText = false;
  /** 1 to wait on the right of the pointer, -1 on the left, 0 for whichever is closer. */
  prefers = 0;
  /** The same three numbers as in the app's settings. */
  feel = { chase: 1, stretch: 1, turn: 0.6 };
  #pet; #berth;

  constructor(at, pet = pets[0]) {
    this.#pet = pet; this.#berth = new Berth(data.berth);
    this.pointer = at; this.body = new Spring2(at); this.facing = new Spring(restHeading); this.zoom = new Spring(1); this.leap = new Spring2();
    this.waits = { from: 'idle', to: 'idle', t: 1 }; this.stretch = 0; this.stride = 0; this.gait = 1; this.rush = 0; this.skid = new Spring(); this.speed = 0; this.way = [0, 0]; this.drawn = new Spring(); this.hang = 0; this.hind = 0; this.clock = 0; this.woke = -10; this.rolling = 0; this.takes = 0; this.loadingUntil = 0;
    this.base = 'idle'; this.baseTime = 0; this.action = null; this.actionTime = 0; this.cues = []; this.composed = '';
    this.shown = pose(pet, 'idle', 0); this.fade = this.shown.map(() => 0); this.fadeAge = 1; this.pressedAt = at;
    this.jump(at);
  }

  get pet() { return this.#pet; }
  /** `table` comes from `measure`, for a cat of another shape. */
  dress(pet, table) { this.#pet = pet; if (table) this.#berth = new Berth(table); }

  get scale() { return standardScale * this.zoom.x; }
  get position() { return add(this.body.position, scale(this.leap.position, this.scale)); }
  get heading() { return this.facing.x; }
  get clip() { return this.action ?? this.base; }
  get progress() { return this.action ? this.actionTime : this.baseTime; }
  get isBusy() { return this.action === 'spin' || this.action === 'purr'; }
  get isAsleep() { return this.base === 'sleep' && !this.action; }
  /** Room for the picture, in cat units from the feet. It is larger for someone who jumps or is being stretched. */
  get box() {
    const { box } = this.#berth;
    return this.isHolding || this.chase.lunge || size(this.leap.position) > 0.2 ? { x: box.x - 1.25, y: box.y - 0.8, width: box.width + 2.5, height: box.height + 1.15 } : box;
  }
  get wantedRoom() { return this.pointerWidth + gap * Math.sqrt(this.size); }
  get situation() {
    const { waits } = this, pet = this.#pet;
    return {
      pointer: this.pointer, scale: this.scale, margin: this.room / this.scale, pace: this.pace, heading: this.facing.x, stride: this.stride, eagerness: this.eagerness, goesHome: this.goesHome, feel: this.feel, yard: this.yard, prefers: this.prefers,
      stance: heading => { const outline = clip => new Silhouette({ pose: pose(pet, clip, 0.25), heading, pet }); return waits.t === 1 ? new Stance(outline(waits.to), null, 1) : new Stance(outline(waits.from), outline(waits.to), waits.t); },
    };
  }

  /** Events: press (paw), release, scroll, volume, pet, circle, loading (on), perform (clip). */
  handle(event, detail) {
    if (event !== 'perform') this.rest = 0;
    switch (event) {
      case 'press':
        this.quiet = 0;
        if (this.isHolding) return;
        this.held = true; this.pressedAt = this.pointer; this.pressedText = this.isOverText;
        if (this.action in swats && this.actionTime < 0.3) return;
        this.start(detail ?? 'left');
        break;
      case 'release': this.quiet = 0; this.held = false; this.isDragging = false; break;
      case 'scroll':
        if (this.calm || this.isHolding) return;
        this.rolling = this.clock + 0.12;
        if (this.action !== 'roll') this.start('roll');
        break;
      case 'volume': if (!(this.action === 'meow' && this.actionTime < 0.7)) this.start('meow'); break;
      case 'pet': case 'circle': this.start(this.calm ? 'meow' : event === 'circle' ? 'spin' : 'purr'); break;
      case 'loading':
        this.isLoadingWanted = detail;
        if (detail && !this.isLoading) { this.isLoading = true; this.loadingUntil = this.clock + 1.2; }
        break;
      case 'perform':
        this.rest = 0;
        if (detail === 'sit') this.rest = sitsAfter;
        else if (detail === 'lieDown' || detail === 'sleep') this.rest = liesDownAfter;
        else if (detail === 'idle' || detail === 'walk' || detail === 'run') { this.action = null; this.takes++; }
        else { if (detail === 'roll') this.rolling = this.clock + 1; this.start(detail); }
    }
  }

  start(clip, time = 0) {
    if (this.isBusy && clip !== 'spin') return;
    this.action = clip; this.actionTime = time; this.takes++;
    if (clip === 'meow' || clip === 'purr') this.cues.push(clip);
  }

  /** Sounds to play since the last call. */
  takeCues() { const { cues } = this; this.cues = []; return cues; }

  /** Puts the cat next to the pointer at once, for when it appears. */
  jump(p) {
    this.pointer = p; this.anchor = p; this.camp = p; this.base = 'idle'; this.zoom.snap(this.size * this.shrink);
    this.pace = 0; this.lead = [0, 0]; this.still = 1; this.quiet = 0; this.goesHome = true; this.rest = 0; this.eagerness = 1; this.stride = 0;
    this.leap.snap([0, 0]); this.stretch = 0; this.facing.snap(restHeading); this.waits = { from: 'idle', to: 'idle', t: 1 }; this.room = this.wantedRoom;
    this.chase = new Chase(this.#berth, this.situation);
    this.body.snap(add(p, scale(this.chase.home, this.scale)));
    this.facing.snap(this.chase.homeHeading);
    this.action = null; this.takes++; this.isMoving = false; this.isRunning = false; this.held = false; this.isDragging = false; this.isHolding = false; this.isLoading = false; this.isLoadingWanted = false;
    this.way = [0, 0]; this.drawn.snap(0); this.skid.snap(0); this.rush = 0; this.speed = 0;
  }

  step(elapsed, p) {
    const dt = clamp(elapsed, 0, 0.1);
    if (!(dt > 0)) return;
    this.clock += dt;
    const moved = sub(p, this.pointer);
    this.pointer = p;
    this.pace += (size(moved) / dt - this.pace) * settle(dt, 16);
    if (apart(p, this.anchor) > 0.8) {
      if (this.isAsleep || this.base === 'lieDown') this.woke = this.clock;
      this.anchor = p; this.still = 0; this.rest = 0;
    } else { this.still += dt; this.rest += dt; }
    if (this.held && apart(p, this.pressedAt) > 8) this.isDragging = true;
    if (this.held) this.rest = 0;
    if (this.held || this.action === 'wake') this.quiet = 0;
    if (this.goesHome) {
      this.camp = mixed(this.camp, p, settle(dt, 2));
      if (apart(p, this.camp) > 14) { this.goesHome = false; this.quiet = 0; this.camp = p; }
    } else {
      if (apart(p, this.camp) > 4) { this.camp = p; this.quiet = 0; } else this.quiet += dt;
      if (this.quiet >= this.feel.turn + lingers) { this.goesHome = true; this.camp = p; }
    }
    if (this.isLoading && !this.isLoadingWanted && this.clock > this.loadingUntil) { this.isLoading = false; this.rest = 0; }
    this.zoom.step(this.size * this.shrink, 14, dt);
    this.way = mixed(this.way, scale(moved, 1 / dt), settle(dt, 14));
    const holds = this.isDragging && !this.pressedText && !this.isBusy;
    if (holds !== this.isHolding) { if (holds) this.grab(); else this.letGo(); }
    if (this.isHolding) this.hangOn(dt); else this.follow(dt, moved);
    this.pounce(dt);
    this.advance(dt);
    this.choose();
    this.compose(dt);
  }

  /** The gap to the pointer is the same in every pose and to every shape, so the cat shuffles a little when one of them changes. */
  shuffle(dt) {
    this.room += (this.wantedRoom - this.room) * settle(dt, 7);
    const { waits } = this, isStretching = this.action === 'wake' && this.actionTime < 0.66;
    const now = isStretching ? 'stretch' : { sit: 'sit', loading: 'sit', lieDown: 'sleep', sleep: 'sleep' }[this.base] ?? 'idle';
    if (now !== waits.to) this.waits = { from: waits.t > 0.5 ? waits.to : waits.from, to: now, t: 0 };
    this.waits.t = this.isMoving ? 1 : Math.min(1, this.waits.t + dt / (isStretching ? 0.7 : 0.4));
  }

  /** Leaps onto what is being dragged. */
  grab() {
    this.isHolding = true;
    if (this.action in swats || this.action === 'roll' || this.action === 'wake') this.action = null;
    this.takes++;
    this.isMoving = false; this.isRunning = false; this.goesHome = false; this.drawn.snap(0); this.skid.snap(0); this.hind = 0; this.stretch = 0;
    const from = this.position;
    this.hangOn(0);
    this.leap.snap(scale(sub(from, this.body.position), 1 / this.scale));
  }

  letGo() {
    this.isHolding = false; this.takes++;
    this.body.snap(this.position); this.leap.snap([0, 0]);
    this.chase.stay(scale(sub(this.body.position, this.pointer), 1 / this.scale));
    this.lead = [0, 0]; this.quiet = 0; this.goesHome = false; this.stride = 0; this.rush = 0; this.speed = 0;
  }

  /** Keeps its paws on the pointer. The rest of the cat comes after them, and the faster it goes, the longer it gets. */
  hangOn(dt) {
    const pace = size(this.way);
    this.drawn.step(this.feel.stretch * (1 - Math.exp(-pace / 650)), 15, dt, 0.55);
    if (pace > 40 && dt > 0) this.turn(towards(this.way), Math.min(15, 2 + pace / this.scale * 0.9), dt);
    this.hang += (ramp(0.35, 0.92, -Math.sin(radians(this.facing.x))) - this.hang) * (dt > 0 ? settle(dt, 16) : 1);
    this.hind = fract(this.hind + dt * (1.2 + 3 * saturate(pace / 700)));
    const paws = times(camera(this.facing.x), grip(this.#pet, this.holding));
    const arm = [paws[0], -paws[1]], edge = scale(arm, this.pointerWidth * (1 - this.hang) / Math.max(size(arm), 0.01));
    this.body.snap(sub(sub(this.pointer, scale(arm, this.scale)), edge));
    this.chase.stay(scale(sub(this.body.position, this.pointer), 1 / this.scale));
    this.eagerness = 1;
  }

  get holding() {
    const pace = size(this.way), pull = this.drawn.x;
    return hold(this.#pet, this.base === 'stretch' ? this.baseTime : 0, Math.max(-0.2, pull), this.hang, { phase: this.hind, size: ramp(20, 120, pace) * (1 - 0.7 * saturate(pull)) });
  }

  follow(dt, moved) {
    const { body, chase, pointer } = this;
    if (this.isBusy) {
      body.stop();
      chase.stay(scale(sub(body.position, pointer), 1 / this.scale));
      this.lead = [0, 0]; this.eagerness = 0; this.isMoving = false; this.goesHome = false;
      this.turn(restHeading, 6, dt);
      return;
    }
    this.eagerness = Math.min(1, this.eagerness + dt / 0.6);
    this.shuffle(dt);
    if (!this.calm && this.action !== 'roll' && chase.isTempted(this.situation)) chase.leap(scale(add(sub(body.position, pointer), moved), 1 / this.scale), size(body.velocity), this.situation);
    const wasInTheAir = !!chase.lunge && progressOf(chase.lunge) < 1;
    const omega = lerp(10, 45, ease(this.eagerness)), before = scale(chase.spot, this.scale);
    chase.step(dt, scale(moved, 1 / this.scale), this.#berth, this.situation);
    let goes = sub(add(moved, scale(chase.spot, this.scale)), before);
    const limit = size(moved), fast = size(goes);
    if (fast > limit) goes = scale(goes, limit / fast);
    this.lead = mixed(this.lead, scale(goes, 2 / omega / dt), settle(dt, 20));
    if (!chase.lunge) body.step(add(add(pointer, scale(chase.spot, this.scale)), this.lead), omega, dt);
    else { body.goto(add(pointer, scale(chase.spot, this.scale)), dt); this.lead = [0, 0]; }

    const v = body.velocity, steps = size(v) / this.size;
    this.speed = size(v);
    this.isMoving = steps > (this.isMoving ? 9 : this.still < 0.3 ? 22 : 34) && !(this.rest > sitsAfter && chase.settled > 0.6);
    this.isRunning = this.isMoving && this.speed > (this.isRunning ? 340 : 430);
    this.stride += ((this.isRunning ? 1 : 0) - this.stride) * settle(dt, 14);
    this.gait += (ramp(0, 90, steps) - this.gait) * settle(dt, 18);
    this.rush += (ramp(600, 2400, this.speed) - this.rush) * settle(dt, 12);
    const u = chase.lunge ? progressOf(chase.lunge) : 0, isSliding = u >= 1 && u < 1.6;
    if (wasInTheAir && isSliding) this.skid.snap(1);
    this.skid.step(isSliding ? 1 : 0, 15, dt, 0.55);
    const ahead = sub(pointer, body.position);
    if (this.goesHome) this.turn(chase.homeHeading, 9, dt);
    else if (this.quiet >= this.feel.turn && steps < 90) this.turn(chase.homeHeading, 16, dt);
    else if (steps > 90 && dot(v, ahead) > 0) this.turn(towards(v), 17, dt);
    else this.turn(minding(ahead, this.facing.x), 13, dt);
  }

  /** Jumps at the pointer to swat at it, from wherever it is and whichever way it looks, and back. */
  pounce(dt) {
    let goal = null;
    if (this.action in swats && !this.isHolding) {
      if (this.actionTime < 0.62) {
        const { low, high } = reachOf(this.#pet, this.action), view = camera(this.facing.x), from = times(view, low), to = times(view, high), aim = add(scale(sub(this.pointer, this.body.position), 1 / this.scale), this.rim);
        const wanted = clamp((-aim[1] - from[1]) / Math.max(0.1, to[1] - from[1]), 0, 1);
        this.stretch = this.actionTime * clips[this.action].duration < 0.02 ? wanted : this.stretch + (wanted - this.stretch) * settle(dt, 25);
        const paw = add(mixed(from, to, this.stretch), times(view, detour(this.stretch)));
        goal = [aim[0] - paw[0], aim[1] + paw[1]];
        const far = size(goal), most = this.eagerness < 1 ? 2.8 : Math.max(2.8, leaps / this.scale);
        if (far > most) goal = scale(goal, most / far);
      }
    } else this.stretch = 0;
    this.leap.step(goal ?? [0, 0], this.isHolding ? 24 : goal ? 40 : 13, dt);
    if (!goal && size(this.leap.position) < 0.002 && size(this.leap.velocity) < 0.02) this.leap.snap([0, 0]);
  }

  /** Where a paw goes so that it touches the edge of the mark, seen from the middle of that. */
  get rim() {
    const from = sub(this.body.position, this.pointer), far = size(from), { build, look } = this.#pet;
    return scale(far > 1 ? scale(from, 1 / far) : [1, 0], this.pointerWidth / this.scale + 1.2 * build.limb[3] + 0.5 * look.outline);
  }

  /** Turns the short way round. For an about-turn it goes past the viewer, not past its tail. */
  turn(target, omega, dt) {
    const f = this.facing;
    let d = wrap(target - f.x);
    if (Math.abs(d) > 150) {
      const other = d - (d > 0 ? 360 : -360);
      if (Math.abs(f.v) < 200 ? Math.abs(wrap(f.x + other / 2 - 90)) < Math.abs(wrap(f.x + d / 2 - 90)) : other * f.v > 0) d = other;
    }
    f.step(f.x + d, omega, dt);
    f.x = wrap(f.x);
  }

  advance(dt) {
    if (this.action) {
      this.actionTime += dt / clips[this.action].duration;
      if (this.actionTime >= 1) { if (this.action === 'roll' && this.clock < this.rolling) this.actionTime = fract(this.actionTime); else { this.action = null; this.takes++; } }
    }
    const { base } = this;
    if (base === 'walk' || base === 'run') {
      this.baseTime = fract(this.baseTime + dt * (base === 'run' ? 2.6 + 2.6 * Math.pow(saturate((this.speed - 340) / 2200), 0.6) : 0.9 + 2.3 * Math.pow(saturate(this.speed / 430), 0.7)));
    } else {
      this.baseTime += dt / clips[base].duration;
      if (this.baseTime >= 1) this.baseTime = clips[base].loops || base === 'stretch' ? fract(this.baseTime) : 1;
    }
  }

  /** Decides what the cat does when it is not in the middle of something. */
  choose() {
    const { base, rest } = this;
    let next;
    if (this.isHolding) next = 'stretch';
    else if (this.isMoving) next = this.isRunning ? 'run' : 'walk';
    else if (this.isLoading) next = 'loading';
    else if (rest < sitsAfter) {
      next = 'idle';
      if (this.clock - this.woke < 1.6 && this.still > 0.12 && !this.action) { this.woke = -10; this.start('wake', 0.30); }
    } else if (rest < liesDownAfter || !this.naps) next = 'sit';
    else next = base === 'sleep' || (base === 'lieDown' && this.baseTime >= 1) ? 'sleep' : 'lieDown';
    if (this.action === 'wake' && this.still < 0.1) { this.action = null; this.takes++; }
    if (next !== base) {
      if (!(this.isMoving && (base === 'walk' || base === 'run'))) this.baseTime = next === 'lieDown' ? 0.40 : 0;
      this.base = next;
    }
  }

  /** Works out the pose. Whenever the cat changes what it does, the difference to the last pose fades away over a few frames, so nothing ever jumps. */
  compose(dt) {
    const pet = this.#pet, { base, action } = this, whole = [C.happy, C.dizzy, C.ball];
    let target = this.isHolding ? this.holding : pose(pet, base, this.baseTime);
    if (base === 'walk' && this.gait < 1) target = mixed(pose(pet, 'idle', 0), target, lerp(0.25, 1, this.gait));
    if (base === 'run' && this.rush > 0) target = mixed(pose(pet, 'idle', 0), target, 1 + 0.2 * this.rush);
    if (!this.isHolding && Math.abs(this.skid.x) > 0.001) target = mixed(target, skidding(pet), this.skid.x);
    const { lunge } = this.chase, leaping = !!lunge && progressOf(lunge) < 1;
    if (leaping) target = lunging(pet, progressOf(lunge), lunge.height);
    const isPartial = this.isHolding || this.isMoving && size(this.leap.position) < 1;
    if (action) {
      const top = swatting(pet, action, this.actionTime, action in swats ? this.stretch : 0), weights = isPartial && overlays[action];
      if (weights) { target = target.map((x, i) => x + (top[i] - x) * weights[i]); for (const c of whole) target[c] = top[c]; } else target = top;
    }
    const composed = `${base} ${this.takes} ${this.isMoving} ${isPartial && !!action} ${leaping}`;
    if (composed !== this.composed) {
      this.composed = composed;
      this.fade = sub(this.shown, target);
      for (const c of [C.yaw, C.pitch, C.roll]) this.fade[c] = wrap(this.fade[c]);
      for (const c of whole) this.fade[c] = 0;
      this.fadeAge = 0;
    }
    this.fadeAge += dt;
    this.fade = scale(this.fade, Math.exp(-dt * (leaping ? 40 : 17)));
    this.shown = add(target, this.fade);
    this.shown[C.shiftU] += Math.min(0.55, 0.045 * size(this.leap.velocity));
  }

  get frame() { return { pose: this.shown, heading: this.facing.x, pet: this.#pet, spinner: this.isLoading ? fract(Math.floor(this.clock * 10) / 8) : null }; }
}

/** Recognizes petting, which is rubbing back and forth, and circling around. The shape counts, not the speed. The app's PlayDetector explains the details. */
export class PlayDetector {
  trail = []; strokes = [0, 1].map(axis => ({ axis, corners: [], far: null })); last = null; pettedUntil = -Infinity; circledUntil = -Infinity;
  static cross(a, b) { return a[0] * b[1] - a[1] * b[0]; }
  static roundness(a, b) {
    const { cross } = PlayDetector, area = b.area - a.area + cross(b.at, a.at) / 2, path = b.path - a.path;
    const rounds = Math.min(2, Math.max(1, Math.abs(b.turned - a.turned) / (2 * Math.PI)));
    return 4 * Math.PI * rounds * Math.abs(area) / Math.max(1, path * path);
  }
  static add(s, p) {
    const k = s.axis, from = s.corners.at(-1), { far } = s;
    let isNew = false;
    if ((p.at[k] - far.at[k]) * (far.at[k] - from.at[k]) >= 0) s.far = p;
    else if (Math.abs(p.at[k] - far.at[k]) >= 26) {
      if (Math.abs(far.at[k] - from.at[k]) >= 26) { s.corners.push(far); isNew = true; } else s.corners = [far];
      s.far = p;
      if (s.corners.length > 5) s.corners.shift();
    }
    if (p.time - s.corners.at(-1).time > 0.65) { s.corners = [s.far]; isNew = false; }
    return isNew;
  }
  moved(p, time) {
    const { last, trail } = this, { cross, roundness } = PlayDetector;
    this.last = { time, at: p };
    if (!last || !trail.length || time - last.time >= 0.12) {
      const start = { time, at: last?.at ?? p, path: 0, turned: 0, bent: 0, area: 0 };
      this.trail = [start];
      for (const s of this.strokes) { s.far = start; s.corners = [start]; }
      return null;
    }
    const before = trail.at(-1), step = [p[0] - before.at[0], p[1] - before.at[1]], length = Math.hypot(...step);
    if (length < 6) return null;
    const here = { time, at: p, path: before.path + length, turned: before.turned, bent: before.bent, area: before.area + cross(before.at, p) / 2 };
    if (trail.length > 1) {
      const b = trail.at(-2).at, old = [before.at[0] - b[0], before.at[1] - b[1]];
      const turn = Math.atan2(cross(old, step), dot(old, step));
      here.turned += turn; here.bent += Math.max(0, Math.abs(turn) - 0.1);
    }
    trail.push(here);
    const first = trail.findIndex(q => time - q.time <= 2.4);
    if (first > 60) trail.splice(0, first);
    let isPetting = false;
    for (const s of this.strokes) {
      if (!PlayDetector.add(s, here) || s.corners.length !== 5) continue;
      const c = s.corners, a = c[0], b = c[4], stroke = (b.path - a.path) / 4, apart = (p, q) => Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1]);
      if (apart(a, c[2]) < 0.75 * stroke && Math.max(apart(c[1], c[3]), apart(c[2], b)) < 0.4 * stroke && roundness(a, b) < 0.7) isPetting = true;
    }
    if (time <= this.circledUntil) return null;
    const a = trail.findLast(q => Math.abs(here.turned - q.turned) >= 3.9 * Math.PI);
    if (a && time - a.time <= 2.4 && here.bent - a.bent < 4.1 * Math.PI && here.path - a.path >= 88 * Math.PI && roundness(a, here) >= 0.7) {
      this.trail = []; this.last = null; this.circledUntil = time + 0.7;
      return 'circle';
    }
    if (!isPetting || time <= this.pettedUntil) return null;
    this.pettedUntil = time + 0.7;
    return 'pet';
  }
}

// MARK: Looks

export const pets = data.pets, ranges = data.ranges;
export const brightness = c => dot(c, [0.2126, 0.7152, 0.0722]);
const isDark = c => brightness(c) < 0.22;
const shade = (c, strength) => isDark(c) ? c.map(x => x + (1 - x) * strength) : scale(c, 1 - 1.4 * strength);

/** A character with someone's changes: { fur, eyes, border, marks, pattern } and the sizes { eyeSize, ears, tail, body, outline }. */
export function dressed(pet, taste) {
  const look = structuredClone(pet.look), build = structuredClone(pet.build);
  if (taste.pattern) look.pattern = taste.pattern;
  if (taste.fur) { look.fur = taste.fur; look.folds = shade(taste.fur, 0.25); look.eyes.inside = isDark(taste.fur) ? null : [0.03, 0.03, 0.03]; }
  if (taste.marks) look.marks = taste.marks;
  else if (taste.fur || (taste.pattern && taste.pattern !== pet.look.pattern)) look.marks = look.pattern === 'socks' ? (brightness(look.fur) > 0.8 ? [0.30, 0.24, 0.21] : [0.965, 0.955, 0.93]) : shade(look.fur, 0.18);
  if (taste.eyes) look.eyes.ring = taste.eyes;
  if (taste.eyes || taste.fur) { const { ring } = look.eyes; look.eyes.lines = Math.abs(brightness(ring) - brightness(look.fur)) > 0.3 ? ring : isDark(look.fur) ? [0.95, 0.92, 0.85] : [0.10, 0.06, 0.04]; }
  if (taste.border) look.border = taste.border;
  look.outline *= taste.outline ?? 1;
  look.eyes.radius *= taste.eyeSize ?? 1;
  const ears = taste.ears ?? 1;
  build.earTip = add(build.earRoot, scale(sub(build.earTip, build.earRoot), ears));
  build.earShape[0] *= 1 + (ears - 1) * 0.3;
  build.tailLength *= taste.tail ?? 1;
  build.girth *= taste.body ?? 1;
  return { ...pet, look, build };
}

function patchesOf(look) {
  if (look.pattern !== 'socks') return look.patches;
  const color = look.marks, bib = (at, size) => ({ part: 1, at, size, color }), from = (part, start) => ({ part, at: [start, 0, 0], size: [1, 1, 1], color });
  const bibs = brightness(look.marks) > brightness(look.fur) ? [bib([0.60, 0, -0.16], [0.30, 0.25, 0.34]), bib([0.36, 0, -0.34], [0.46, 0.25, 0.34])] : [];
  return [from(2, 0.42), from(3, 0.84), ...bibs, ...look.patches];
}

// MARK: Drawing the cat

/** Draws the cat into a canvas with the shader of the app. */
export class Painter {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('WebGL 2 is not available');
    const compile = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); return s; };
    const program = this.program = gl.createProgram();
    this.shaders = [compile(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0); }'), compile(gl.FRAGMENT_SHADER, data.shader)];
    this.shaders.forEach(s => gl.attachShader(program, s));
    gl.linkProgram(program);
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
  }

  /** Browsers prepare the shader in the background. Asking for anything else would make the page wait for it. */
  async ready() {
    const { gl, program, parallel } = this;
    while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 15));
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(this.shaders.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());
    this.numbers = gl.getUniformLocation(program, 'U'); this.height = gl.getUniformLocation(program, 'height');
    return this;
  }

  /** `density` is pixels per cat unit, `origin` the point under the cat in pixels from the top left, `area` the part to draw as [x, y, width, height]. */
  draw(frame, density, origin, area) {
    const { gl, canvas } = this, { width, height } = canvas;
    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (area) { gl.enable(gl.SCISSOR_TEST); gl.scissor(area[0], height - area[1] - area[3], area[2], area[3]); }
    gl.uniform4fv(this.numbers, uniforms(frame, density, origin));
    gl.uniform1f(this.height, height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

// MARK: Drawing around it

const paper = 'rgb(246,246,242)', ink = 'rgb(11,11,11)', amber = 'rgb(230,182,60)';
const strike = u => { const t = (u - 0.41) / 0.27; return t > 0 && t < 1 ? t : null; };

/** The box that one animation's marks stay inside, in cat units from the feet: [x, y, width, height]. */
export const effectBounds = clip => ({ sleep: [-0.7, -2.4, 2.6, 2.0], wake: [-0.7, -2.4, 2.6, 2.0], left: [-2.1, -0.9, 4.2, 2.0], right: [-2.1, -0.9, 4.2, 2.0], both: [-2.1, -0.9, 4.2, 2.0], spin: [-2.1, -2.8, 4.2, 2.6], purr: [-2.0, -3.1, 4.0, 2.7] })[clip] ?? [-3.0, -4.1, 6.0, 4.1];

export function hasEffect(clip, u) {
  if (clip === 'meow' || clip === 'purr' || clip === 'sleep') return true;
  if (clip === 'wake') return u < 0.10;
  if (clip in swats) return strike(u) !== null;
  return clip === 'spin' && u > 0.56 && u < 0.97;
}

/** Speech bubble, hearts, Zzz, scratch lines, stars and wobble lines, in cat units around the feet. `area` is what can be seen: [left, top, right, bottom]. */
export function drawEffects(c, clip, u, frame, { area = [-1e3, -1e3, 1e3, 1e3], still = false } = {}) {
  if (!hasEffect(clip, u)) return;
  const at = landmarks(frame);
  c.save();
  c.lineCap = c.lineJoin = 'round';
  if (clip === 'meow') bubble(c, frame.pet.word, u, at, area);
  else if (clip === 'purr') { wobble(c, u, at); if (!still) hearts(c, u, at); }
  else if (clip === 'sleep') snore(c, u, 1, at);
  else if (clip === 'wake') snore(c, 0.3, saturate((0.10 - u) / 0.05), at);
  else if (clip === 'spin') stars(c, u, at);
  else scratch(c, u, clip === 'left' ? at.frontLeft : clip === 'right' ? at.frontRight : scale(add(at.frontLeft, at.frontRight), 0.5), frame.heading);
  c.restore();
}

const line = (c, path, width, color) => { c.lineWidth = width; c.strokeStyle = color; c.stroke(path); };
const area = (c, path, color) => { c.fillStyle = color; c.fill(path); };

function through(points, close) { const p = new Path2D(); points.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (close) p.closePath(); return p; }

/** Writes a word with the brush of the speech bubble, centered on the origin. */
export function write(c, word, height, width, color) {
  const glyphs = [...word].map(l => data.letters[l]).filter(Boolean), jitter = [0, 0.03, -0.02, 0.02, -0.05];
  let x = -glyphs.reduce((sum, g) => sum + g[0], 0) * height / 2;
  glyphs.forEach(([advance, strokes], i) => {
    for (const points of strokes) line(c, through(points.map(([px, py]) => [x + px * height, -height / 2 + (py + jitter[i % 5]) * height])), width, color);
    x += advance * height;
  });
}

function bubble(c, word, u, at, [left, top, right]) {
  const beat = 0.84 + 0.20 * (0.5 + 0.5 * wave(u * 2.2 - 0.05)) ** 2, s = (0.72 + 0.28 * Math.min(1, u / 0.14) + 0.03 * wave(u * 3)) * beat;
  let x = Math.min(Math.max(at.headTop[0] - 0.76, left + 1.12), right - 1.12), y = at.headTop[1] - 0.92;
  const dropped = y < top + 0.5;
  if (dropped) { y = top + 0.5; x = at.head[0] < left + 2.9 ? at.head[0] + 1.75 : at.head[0] - 1.75; }
  c.globalAlpha = saturate(Math.min(u / 0.10, (0.98 - u) / 0.10));
  c.translate(x, y); c.scale(s, s);
  const p = new Path2D('M-.52 .33C-.98 .28-1.03-.03-.93-.17C-.76-.44 .28-.47 .72-.29C1.10-.12 1.06 .19 .66 .30C.36 .41-.20 .42-.52 .33Z');
  line(c, p, 0.17, paper); area(c, p, 'white'); line(c, p, 0.055, ink); line(c, new Path2D('M-.68-.275Q-.52-.345-.36-.375'), 0.034, ink);
  if (!dropped) for (const [cx, cy, rx, ry] of [[0.31, 0.50, 0.115, 0.088], [0.45, 0.685, 0.062, 0.055]]) { const o = new Path2D(); o.ellipse(cx, cy, rx, ry, 0, 0, TAU); line(c, o, 0.15, paper); area(c, o, 'white'); line(c, o, 0.042, ink); }
  c.rotate(-0.015); c.translate(0, -0.02);
  const wide = [...word].reduce((sum, l) => sum + (data.letters[l]?.[0] ?? 0), 0);
  write(c, word, Math.min(0.35, 1.575 / Math.max(wide, 0.1)), 0.076, ink);
}

function wobble(c, u, at) {
  const fade = saturate(Math.min(u / 0.08, (1 - u) / 0.08));
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = side * (1.03 + i * 0.11) + 0.015 * wave(u * 20 + i * 0.3) + at.head[0] * 0.3, h = [0.25, 0.28, 0.30][i], p = new Path2D();
    p.moveTo(x, -0.93 - h); p.quadraticCurveTo(x + side * 0.09, -0.93, x, -0.93 + h);
    c.globalAlpha = fade * [0.85, 0.75, 0.28][i];
    line(c, p, 0.04, 'rgb(141,141,139)');
  }
}

function hearts(c, u, at) {
  const heart = new Path2D('M0 .95C-.35 .55-1 .15-1-.38C-1-.95-.25-1.05 0-.45C.25-1.05 1-.95 1-.38C1 .15 .35 .55 0 .95Z');
  for (let i = 0; i < 4; i++) {
    const t = fract(u * 2 + i / 4), side = i % 2 ? 1 : -1;
    if (u * 2 + i / 4 < 1 && i > 0 && u < 0.12) continue;
    const s = (0.095 + 0.03 * ((i * 7) % 3)) * Math.min(1, t * 5);
    c.save();
    c.globalAlpha = saturate(Math.min((1 - t) * 2.2, (1 - u) * 12));
    c.translate(side * (0.55 + (0.16 * i) % 0.5) + 0.08 * wave(t * 1.3 + i * 0.3) + at.head[0] * 0.35, -(1.75 + t * 0.95));
    c.rotate(0.15 * wave(t + i * 0.4)); c.scale(s, s);
    line(c, heart, 0.5, paper); area(c, heart, amber);
    c.restore();
  }
}

function snore(c, u, alpha, at) {
  for (let i = 0; i < 3; i++) {
    const t = fract(u + i / 3), z = 0.055 + 0.085 * t, p = through([[-z * 0.75, -z], [z, -z], [-z, z], [z * 0.75, z]]);
    c.save();
    c.globalAlpha = alpha * Math.min(1, t * 6) * Math.min(1, (1 - t) * 2.4);
    c.translate(at.head[0] + 0.58 + 0.26 * t, at.head[1] - 0.54 - 0.62 * t);
    line(c, p, 0.10, paper); line(c, p, 0.036, 'rgb(74,74,72)');
    c.restore();
  }
}

function scratch(c, u, paw, heading) {
  const t = strike(u);
  c.globalAlpha = saturate((1 - t) * 2.2);
  for (let i = -2; i <= 2; i++) {
    const a = radians(heading - 7) - i * 0.56, near = 0.34 + 0.05 * t, far = near + [0.15, 0.11, 0.19, 0.17, 0.22][i + 2] * (1 - 0.35 * t), at = r => [paw[0] + Math.cos(a) * r, paw[1] + 0.07 + Math.sin(a) * 0.5 * r], p = through([at(near), at(far)]);
    line(c, p, 0.125, paper); line(c, p, 0.052, 'rgb(36,36,36)');
  }
}

function stars(c, u, at) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5 + u * 1.9) * TAU, r = i % 2 ? 0.082 : 0.100;
    const star = through(Array.from({ length: 10 }, (_, k) => { const b = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? r * 0.46 : r; return [q * Math.cos(b), q * Math.sin(b)]; }), true);
    c.save();
    c.globalAlpha = saturate((u - 0.56) * 14) * saturate((0.97 - u) * 16);
    c.translate(at.head[0] + 0.16 + 0.57 * Math.cos(a), at.head[1] - 0.87 + 0.22 * Math.sin(a));
    line(c, star, 0.05, paper); area(c, star, amber);
    c.restore();
  }
}

// MARK: The mark

const disc = 4.65, bead = 1.8, border = 0.9, rim = 1.35, bull = 3, ringRadius = 5.6, ringLine = 1.4, core = 'rgb(242,179,51)';
export const markReach = 11;

/** The mark that is the pointer. A click lands exactly in its middle, and its shape says what a click would do. In the app it can have any color. */
export class Mark {
  shapes = { target: new Spring(), beam: new Spring(), picture: new Spring() };
  shown(shape) { return shape === 'dot' ? 1 - Math.max(this.shown('target'), this.shown('beam'), this.shown('picture')) : saturate(this.shapes[shape].x); }
  /** How much room it takes up on either side of its middle, in points. `picture` is the same for a shape of another kind. */
  width(picture = 0) { return Math.max(lerp(dotRadius, ringRadius + ringLine / 2 + rim, this.shown('target')), lerp(dotRadius, picture, this.shown('picture'))); }
  /** Moves on by one frame, and tells whether it has to be drawn again. */
  step(dt, towards) {
    let changed = false;
    for (const name in this.shapes) {
      const s = this.shapes[name], goal = name === towards ? 1 : 0, { x } = s;
      s.step(goal, 42, dt);
      if (Math.abs(s.x - goal) < 0.004 && Math.abs(s.v) < 0.1) s.snap(goal);
      changed ||= s.x !== x;
    }
    return changed;
  }

  /** Draws it around the origin, in points. */
  draw(c) {
    const ring = this.shown('target'), text = this.shown('beam'), away = this.shown('picture');
    if (away > 0.99) return;
    c.save();
    c.globalAlpha = 1 - away;
    c.scale(1 - 0.4 * away, 1 - 0.4 * away);
    c.lineCap = c.lineJoin = 'round';
    const circle = r => { const p = new Path2D(); p.arc(0, 0, r, 0, TAU); return p; };

    const r = lerp(disc, bull, ring), width = lerp(2 * r, 1.7, text), height = lerp(2 * r, 17, text), serif = lerp(0, 7, Math.max(0, text * 1.5 - 0.5)), foot = 1.7, shape = new Path2D();
    shape.roundRect(-width / 2, -height / 2, width, height, Math.min(width, height) / 2);
    if (serif > width) for (const y of [-height / 2, height / 2 - foot]) shape.roundRect(-serif / 2, y, serif, foot, foot / 2);
    if (ring > 0.01) {
      const at = lerp(disc, ringRadius, ring);
      area(c, circle(at + ringLine / 2 + rim), paper);
      line(c, circle(at), ringLine, `rgba(11,11,11,${ring})`);
    }
    const point = lerp(lerp(disc, bull, ring) - border, bead, text);  // the color stays in the middle of every shape
    shape.closePath(); shape.moveTo(point + border, 0); shape.arc(0, 0, point + border, 0, TAU);
    line(c, shape, 2 * rim, paper);
    area(c, shape, ink);
    area(c, circle(point), core);
    c.restore();
  }
}
