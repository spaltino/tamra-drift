// 해발 200m 위쪽 길에 나오는 노루, 멧돼지, 들개
import * as T from 'three';
import { LIFE, life } from './life.js?v=354';
import { clamp, lerp } from './map.js?v=354';
import { beast, gait, vc } from './props.js?v=354';
import { inLot } from './fuel.js?v=354';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

const HIGH = 200, COST = 5; // 해발 m, 치었을 때 깎이는 점수
const KIND = {
  deer: { n: '노루', o: '노루랑', r: .42, L: .7, sp: 3.7, see: 2.5, slow: .8, hi: '노루다! 먼저 건너가~' },
  boar: { n: '멧돼지', o: '멧돼지랑', r: .5, L: .85, sp: 4.4, see: 3.3, slow: .72, hi: '우와, 멧돼지다! 먼저 보내 주자!' },
  dog: { n: '들개', o: '들개랑', r: .34, L: .7, sp: 5, see: 3.2, slow: .86, hi: '들개다! 놀라지 않게 천천히~' }
};
let FUR; const fur = () => FUR ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), one = L => { const m = new T.Mesh(mergeGeometries(L), fur()); m.castShadow = m.receiveShadow = true; return m; };
const egg = (x, y, z, a, b, c, col, n = 16) => vc(new T.SphereGeometry(1, n, n * .75 | 0).scale(a, b, c).translate(x, y, z), col);
// 네발짐승: 몸통은 한 덩어리, 머리와 다리 넷은 따로 움직인다. legs [x, z, 높이, 만들기]
function four(body, head, at, legs, s) {
  const g = new T.Group(), H = new T.Group(); g.add(one(body)); H.position.set(...at); H.add(one(head)); g.add(H);
  g.userData = { head: H, bob: 0, legs: legs.map(([x, z, y, f]) => { const q = new T.Group(); q.position.set(x, y, z); q.add(one(f(z > 0))); g.add(q); return q; }) }; g.scale.setScalar(s); return g;
}
const cone = (r, h, x, y, z, rx, rz, c, n = 10) => vc(new T.ConeGeometry(r, h, n).rotateX(rx).rotateZ(rz).translate(x, y, z), c), rod = (a, b, h, x, y, z, rx, c) => vc(new T.CylinderGeometry(a, b, h, 14).rotateX(rx).translate(x, y, z), c);
function boar() { // 멧돼지: 앞이 두툼하고 등에 갈기, 긴 주둥이와 엄니
  const B = (x, y, z) => new T.Color('#72563f').lerp(new T.Color(y > .8 ? '#44332a' : '#8f755e'), y > .8 ? clamp((y - .8) * 3.2) : clamp((.62 - y) * 2.6)).multiplyScalar(.9 + .12 * Math.sin(x * 63 + z * 41 + y * 29)), dk = '#2a1f19', F = () => (x, y, z) => new T.Color('#6b503b').multiplyScalar(.92 + .1 * Math.sin(x * 60 + z * 47));
  const L = [egg(0, .74, -.08, .33, .35, .60, B, 22), egg(0, .83, .24, .325, .37, .37, B, 20), egg(0, .72, -.44, .30, .33, .31, B, 18), rod(.012, .02, .3, 0, .70, -.78, .35, dk), egg(0, .56, -.83, .03, .06, .03, dk, 8)];
  for (let k = 0; k < 15; k++) { const z = .5 - k * .062, y = 1.17 - Math.pow((z - .24) * 1.02, 2) * .72; L.push(cone(.042, .17, 0, y, z, -.75, 0, dk, 6), cone(.034, .13, .045, y - .012, z - .02, -.75, -.3, dk, 6), cone(.034, .13, -.045, y - .012, z - .02, -.75, .3, dk, 6)); }
  const H = [egg(0, 0, .10, .225, .25, .30, F(), 18), egg(0, -.075, .37, .135, .13, .24, F(), 16), rod(.098, .108, .08, 0, -.085, .60, Math.PI / 2, '#8a625a'), egg(.038, -.08, .642, .02, .028, .008, '#2b1815', 8), egg(-.038, -.08, .642, .02, .028, .008, '#2b1815', 8), egg(0, -.17, .36, .085, .05, .2, '#7a6350', 12)];
  for (const q of [-1, 1]) H.push(cone(.026, .17, q * .125, -.075, .47, -.25, -q * .35, '#f3ead2', 8), cone(.085, .2, q * .17, .27, .0, -.3, -q * .45, dk, 8), egg(q * .168, .075, .262, .03, .032, .026, '#0c0806', 10), egg(q * .176, .087, .283, .008, .009, .007, '#ffffff', 6));
  const leg = f => [egg(0, -.08, 0, f ? .105 : .12, .23, f ? .12 : .15, F(), 12), rod(.058, .046, .34, 0, -.31, 0, 0, '#2f241d'), rod(.05, .066, .09, 0, -.475, .012, 0, '#15100d')];
  return four(L, H, [0, .80, .56], [[-.19, .30, .52, leg], [.19, .30, .52, leg], [-.19, -.46, .52, leg], [.19, -.46, .52, leg]], 1.45);
}
function dog() { // 들개: 누런 털, 쫑긋한 귀, 말아 올린 꼬리
  const T1 = '#c98f4e', W = '#f3e6cc', B = (x, y, z) => new T.Color(T1).lerp(new T.Color(y > .8 ? '#8f5c2c' : W), y > .8 ? clamp((y - .8) * 2.6) : clamp((.60 - y) * 5)).multiplyScalar(.94 + .07 * Math.sin(x * 70 + z * 51)), F = c => (x, y, z) => new T.Color(c).multiplyScalar(.95 + .06 * Math.sin(x * 60 + z * 47));
  const L = [egg(0, .70, -.06, .175, .20, .44, B, 20), egg(0, .70, .24, .195, .245, .23, B, 18), egg(0, .72, -.38, .165, .19, .19, B, 16), vc(new T.SphereGeometry(1, 16, 12).scale(.125, .25, .14).rotateX(.55).translate(0, .90, .40), (x, y, z) => new T.Color(z > .47 ? W : T1)), vc(new T.TorusGeometry(.135, .042, 10, 18, 4.3).rotateY(Math.PI / 2).rotateX(.4).translate(0, .97, -.46), F(T1))];
  const H = [egg(0, 0, .04, .15, .145, .175, F(T1), 18), egg(0, -.05, .20, .078, .07, .15, F(W), 14), egg(0, -.075, .07, .125, .085, .13, F(W), 14), egg(0, -.018, .345, .036, .03, .026, '#17100d', 10), egg(0, -.105, .235, .045, .012, .09, '#5a2a26', 8)];
  for (const q of [-1, 1]) H.push(cone(.06, .17, q * .088, .175, -.01, -.1, -q * .2, T1, 8), cone(.036, .12, q * .086, .168, .022, -.1, -q * .2, '#d9a894', 8), egg(q * .072, .042, .182, .021, .024, .016, '#120b08', 10), egg(q * .075, .051, .196, .006, .007, .005, '#ffffff', 6));
  const leg = f => [egg(0, -.06, 0, f ? .056 : .07, .19, f ? .07 : .108, F(T1), 12), rod(.042, .034, .36, 0, -.32, f ? 0 : -.015, 0, W), egg(0, -.505, .025, .048, .034, .072, W, 10)];
  return four(L, H, [0, 1.07, .50], [[-.105, .26, .54, leg], [.105, .26, .54, leg], [-.105, -.38, .54, leg], [.105, -.38, .54, leg]], 1.45);
}
const MAKE = { deer: n => beast('deer', { horn: n % 2 == 0, s: 1.5 }), boar, dog };

export class Wild {
  constructor(o) { this.o = o; this.pool = { deer: [], boar: [], dog: [] }; this.L = []; this.reset(); }
  get high() { const { me, C } = this.o; return me && C.isl && !me.alt && !me.wet && C.road(me.x, me.z) > HIGH * C.kv; }
  reset() { for (const a of this.L) a.g.visible = false; this.L = []; this.wait = 60 + Math.random() * 60; this.told = 0; this.seen = {}; this.hits = 0; this.C = null; this.last = ''; }
  take(k) { let g = this.pool[k].find(g => !g.visible); if (!g) { g = LIFE[k] ? life(k, { horn: this.pool[k].length % 2 == 0, s: k == 'deer' ? 1.5 : 1.45 }) : MAKE[k](this.pool[k].length); this.pool[k].push(g); this.o.S.add(g); } g.visible = true; g.rotation.set(0, 0, 0); return g; }
  // 앞쪽 길에서 나올 자리를 찾는다
  ahead(d) {
    const { G, me, C } = this.o, fx = Math.sin(me.yaw), fz = Math.cos(me.yaw); let q = null; const p = !G.free && G.gd?.path; if (p) { let s = 0; for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s + l >= d) { const t = (d - s) / l; q = [lerp(p[i - 1][0], p[i][0], t), lerp(p[i - 1][1], p[i][1], t)]; break; } s += l; } }
    if (!q) { const n = C.near(me.x, me.z, 14); if (!n) return null; const s = n.s + (n.dx * fx + n.dz * fz > 0 ? d : -d); if (s < 8 || s > n.r.len - 8) return null; const a = C.at(n.r, s); q = [a.x, a.z]; }
    if ((q[0] - me.x) * fx + (q[1] - me.z) * fz < d * .55) return null; const n = C.near(q[0], q[1], 8); if (!n || n.r.one || C.road(n.px, n.pz) < HIGH * C.kv || C.near(q[0], q[1], 15, r => r != n.r)) return null; return n;
  }
  add(k, d) {
    const { W, C } = this.o, n = this.ahead(d); if (!n) return false; const side = Math.random() < .5 ? 1 : -1, w = n.r.w / 2, e = w + 2.1, K = KIND[k], at = u => [n.px - n.dz * side * u, n.pz + n.dx * side * u]; for (const u of [-e, e]) { const [x, z] = at(u); if (W.collide(x, z, k == 'dog' ? .6 : .8) || inLot(C, x, z) || Math.abs(C.land(x, z) - C.road(n.px, n.pz)) > 2.2) return false; }
    const a = { k, K, g: this.take(k), at, e, w, u: -e - Math.random() * .8, go: Math.atan2(-n.dz * side, n.dx * side), st: 'wait', v: 0, p: Math.random() * 9, t: 0 }; this.L.push(a); this.pose(a, 0); return true;
  }
  pose(a, dt) {
    const { C } = this.o, g = a.g, [x, z] = a.at(a.u); a.x = x; a.z = z; a.p += a.v * dt; let y = C.ground(x, z);
    { gait(g, a.p, clamp(a.v * .13, 0, .85)); y += g.userData.bob; const H = g.userData.head; H.rotation.x = a.v > .3 ? .12 : Math.max(0, Math.sin(a.t * .6)) * .4; H.rotation.y = a.v > .3 ? 0 : Math.sin(a.t * .8) * .6; }
    g.position.set(x, y, z); g.rotation.y = a.go;
  }
  step(dt) {
    const { G, me, C, toast, say, mis, traffic, rub, sound, lose } = this.o; if (this.C != C) { for (const a of this.L) a.g.visible = false; this.L = []; this.C = C; } if (!me || G.mode != 'drive') return; const V = Math.abs(me.v), hi = this.high;
    if (hi && !this.told && V > 4) { this.told = 1; toast('야생동물이 나오는 길이에요. 천천히 가요', 3.6); }
    if (hi && this.L.length < 2 && (this.wait -= V * dt) < 0) { const R = Math.random(), deer = mis.d?.what == 'deer'; let k = R < .36 ? 'deer' : R < .68 ? 'boar' : 'dog'; if (k == this.last && Math.random() < .6 || k == 'deer' && deer) k = k == 'boar' ? 'dog' : 'boar'; if (this.add(k, clamp(V * 4.2, 62, 120))) { this.last = k; this.wait = 170 + Math.random() * 190; } else this.wait = 12; }
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
    for (const a of this.L) {
      a.t += dt; const g = a.g, dx = a.x - me.x, dz = a.z - me.z, f = dx * s + dz * c, b = Math.abs(dx * c - dz * s), D = Math.hypot(dx, dz);
      if (a.st == 'hit') { // 튕겨 나가 옆으로 눕는다
        const o = a.o; o.vy -= 14 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.z += o.vz * dt; const y = C.ground(o.x, o.z); if (o.y < y) { o.y = y; o.vy = 0; o.vx *= Math.exp(-dt * 7); o.vz *= Math.exp(-dt * 7); } g.rotation.z = lerp(g.rotation.z, 1.5, 1 - Math.exp(-dt * 7)); g.position.set(o.x, o.y + .2 * Math.min(1, g.rotation.z), o.z); if (a.t > 3.2) { rub.dust(o.x, o.y + .3, o.z, 2, .4); a.gone = 1; } continue;
      }
      if (D > 190 || f < -45) { a.gone = 1; continue; }
      if (a.st == 'wait') { a.v = 0; if (D < Math.max(26, V * a.K.see) && me.alt < 3) a.st = 'go'; }
      if (a.st == 'go') { const near = D < 11 && V < 9 || a.u > a.w; const want = near ? 7 : a.K.sp * (a.k == 'dog' && Math.sin(a.t * 2.3) < -.55 && D > 16 ? .12 : 1); a.v = lerp(a.v, want, 1 - Math.exp(-dt * 5)); a.u += a.v * dt; if (a.u > a.w + .4 && !a.ok) { a.ok = 1; if (!this.seen[a.k] && D < 60) { this.seen[a.k] = 1; say(1, a.K.hi, 2.2); } } if (a.u > a.e + 13) a.gone = 1; for (const t of traffic) if (t.g.visible && a.u < a.w && Math.hypot(t.d.x - a.x, t.d.z - a.z) < 24) t.stun = Math.max(t.stun, .4); }
      this.pose(a, dt);
      if (me.alt > 1.4 || me.wet || V < 1.6) continue; const ax = Math.sin(a.go), az = Math.cos(a.go); let hit = 0; for (const o of [-1, 0, 1]) { const X = a.x + ax * a.K.L * o - me.x, Z = a.z + az * a.K.L * o - me.z; if (Math.abs(X * s + Z * c) < me.c.L / 2 + a.K.r && Math.abs(X * c - Z * s) < me.c.hw + a.K.r * .8) hit = 1; } if (!hit) continue;
      a.st = 'hit'; a.t = 0; this.hits++; const k = .75, sd = dx * c - dz * s > 0 ? 1 : -1; a.o = { x: a.x, y: g.position.y, z: a.z, vx: s * me.v * k + c * sd * 3.4, vy: 3.2, vz: c * me.v * k - s * sd * 3.4 }; me.v *= a.K.slow; G.shake = Math.max(G.shake || 0, a.k == 'dog' ? .25 : .4); sound.hit(a.k == 'dog' ? 3 : 4); for (let i = 0; i < 3; i++) rub.dust(a.x, g.position.y + .3, a.z, 1.8, .35); lose(COST, `앗! ${a.K.o} 부딪혔어요`); say(this.hits % 2, this.hits % 2 ? '어떡해… 미안해!' : '다음엔 더 천천히 가자', 2.4);
    }
    if (this.L.some(a => a.gone)) this.L = this.L.filter(a => a.gone ? (a.g.visible = false, 0) : 1);
  }
}
