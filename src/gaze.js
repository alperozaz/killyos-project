// Where he looks: the head turns to the cursor, to whatever comes for him, into a bend on the bike, or with the view through his own eyes,
// and Q and E lean him out to one side.
const { sin, cos, min, max, abs, atan2, hypot, PI } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => atan2(sin(a), cos(a));
export const REACH = .36; const NECK = 1.22;
export class Gaze {
  constructor(a) { this.a = a; this.y = 0; this.x = 0; this.w = 1; this.lean = 0; this.at = null; this.idle = 9; }
  // the point under the cursor, sent by the mouse; null on touch
  point(p) { if (p && this.at && hypot(p[0] - this.at[0], p[1] - this.at[1]) < .02) return; this.at = p; if (p) this.idle = 0; }
  update(dt) {
    const { a } = this, { me, eyes, keys, horde } = a, fp = eyes.on, sat = me.wheels || me.mode === 'row'; this.idle += dt; let y = 0, x = 0, k = 8;
    // leaning out: no further than the wall beside him
    let L = fp && !me.dead && !a.busy() && (me.mode === 'free' || sat && me.mode !== 'roll') && !me.swim && !(a.cabin.on && a.guns.W) ? (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0) : 0; if (L && !sat) { const v = eyes.yaw, r = REACH + .22, dx = -cos(v) * L * r, dz = sin(v) * L * r, f = min(a.sight.ray(me.p.x, me.p.z, dx, dz), this.wall(dx, dz)); L *= clamp((f * r - .22) / REACH, 0, 1); } this.lean = damp(this.lean, L, 9, dt); if (abs(this.lean) < .002) this.lean = 0;
    if (fp) { y = sat ? wrap(eyes.off) + (me.mode === 'row' ? 0 : 0) : wrap(eyes.yaw - me.yaw); x = -eyes.pitch; k = 22; }
    else if (me.wheels) { const b = a.seat(); y = clamp((b.yr || 0) * .55, -.6, .6); x = 0; }
    else if (me.mode === 'row') y = 0;
    else {
      // something close and coming beats the cursor
      let q = null, bd = 9; for (const z of horde.foes) { if (z.st === 'dead' || !(z.st === 'chase' || z.st === 'lunge' || z.st === 'fight' || z.st === 'warn')) continue; const d = z.d ?? 99; if (d < bd) { bd = d; q = z; } } const p = q && (!this.at || this.idle > 1.2) ? [q.x, q.z, q.g + (q.crawl ? .3 : 1.5)] : this.at && this.idle < 7 ? this.at : null;
      if (p) { const dx = p[0] - me.p.x, dz = p[1] - me.p.z, d = hypot(dx, dz); if (d > .35) { y = wrap(atan2(dx, dz) - me.yaw); x = -atan2((p[2] ?? me.p.y) - me.p.y - 1.58, max(.7, d)); if (abs(y) > 2.35) { y = 0; x = 0; } } }
    }
    this.y = damp(this.y, clamp(y, -NECK, NECK), k, dt); this.x = damp(this.x, clamp(x, -.75, .62), k, dt);
  }
  wall(dx, dz) { const c = this.a.city, { me } = this.a; for (let i = 1; i <= 6; i++) if (c.solid(me.p.x + dx * i / 6, me.p.z + dz * i / 6, .06)) return (i - 1) / 6; return 1; }
  // laid over whatever pose he is in. keep: 0..1 how much of the clip's own head movement stays
  apply(p, w = 1) {
    if (w > .01) { const y = this.y, x = this.x, own = 1 - .75 * w * min(1, abs(y) + abs(x)); p.hdRY = p.hdRY * own + y * .74 * w; p.spRY += y * .24 * w; p.hdRX = p.hdRX * (1 - .35 * w * min(1, abs(x))) + x * .72 * w; p.spRX += x * .10 * w; }
    if (this.lean) { const l = this.lean; p.spRZ += l * .30; p.hipRZ += l * .10; p.hipX -= l * .10; p.hdRZ -= l * .12; p.hipY -= abs(l) * .02; }
  }
}
