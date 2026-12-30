// 경찰: 안전 점수가 0점이 되면 경찰차가 쫓아온다. 잡히면 수달경찰 본부에서 다시 출발한다
import * as T from 'three';
import { clamp, lerp } from './map.js?v=348';
import { vc } from './props.js?v=348';
import * as X from './tex.js?v=348';
import { person, pose } from './events.js?v=348';
import { CARS, buildCar } from './cars.js?v=348';
import { FLEET, vehicle } from './fleet.js?v=348';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

const bx = (w, h, d, x, y, z, c) => vc(new T.BoxGeometry(w, h, d).translate(x, y, z), c), cy = (a, b, h, x, y, z, c, n = 16) => vc(new T.CylinderGeometry(a, b, h, n).translate(x, y, z), c), ang = a => Math.atan2(Math.sin(a), Math.cos(a));
// 우리 게임만의 배지: 별과 수달 얼굴
const badge = (g, x, y, r) => { g.save(); g.translate(x, y); g.fillStyle = '#ffd23f'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, k = i % 2 ? r * .74 : r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); } g.fill(); g.fillStyle = '#1c4f9c'; g.beginPath(); g.arc(0, 0, r * .64, 0, 7); g.fill(); g.fillStyle = '#7fc0ea'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * .32, -r * .28, r * .13, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, r * .03, r * .43, r * .38, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, r * .17, r * .24, r * .17, 0, 0, 7); g.fill(); g.fillStyle = '#14303f'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * .19, -r * .03, r * .06, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, r * .11, r * .07, r * .05, 0, 0, 7); g.fill(); g.restore(); };
let KIT; export function office() { // 본부 건물: x = 길 방향, z = 길에서 멀어지는 쪽
  if (KIT) return KIT; const W = '#eef1f0', B = '#1c4f9c', G = '#b9c2c6', D = '#24414f', L = [bx(26, 7.4, 5.4, 0, 3.7, 8.1, W), bx(26.3, .5, 5.7, 0, 7.6, 8.1, B), bx(26.2, .5, 5.6, 0, .25, 8.1, '#8d9290'), bx(26.1, .42, 5.5, 0, 3.75, 8.1, B), bx(7.4, .3, 3.2, 0, 3.4, 4.3, B), bx(7.1, .06, 3, 0, 3.24, 4.3, '#fff'), bx(6.4, .16, 3.4, 0, .1, 4.2, '#a7aaa8')];
  for (const x of [-3.3, 3.3]) L.push(cy(.16, .16, 3.2, x, 1.65, 3.1, W)); L.push(bx(3.6, 2.7, .08, 0, 1.6, 5.38, D), bx(.08, 2.7, .12, 0, 1.6, 5.36, G), bx(3.8, .1, .12, 0, 2.98, 5.36, G));
  for (const y of [1.95, 5.6]) for (const x of [-11, -8, -5, 5, 8, 11]) L.push(bx(2.1, 1.7, .08, x, y, 5.38, D), bx(2.26, .09, .16, x, y - .9, 5.34, G), bx(.06, 1.7, .11, x, y, 5.35, G)); for (const x of [-1.6, 1.6]) L.push(bx(2.1, 1.3, .08, x, 6.3, 5.38, D));
  L.push(bx(3.4, 2.2, 3, 8, 8.9, 8.6, W), bx(3.5, .2, 3.1, 8, 10, 8.6, B), cy(.05, .07, 3.4, 8, 11.6, 8.6, G, 8)); for (const [x, c] of [[-15.4, '#fff7e8'], [-14.4, B]]) L.push(cy(.05, .06, 7, x, 3.5, 4.2, G, 10), bx(.04, .9, 1.4, x, 6.4, 3.5, c));
  for (const x of [-13, -9.6, 9.6, 13]) L.push(cy(.09, .09, .85, x, .45, 1.9, '#ef8a24', 12), cy(.092, .092, .14, x, .55, 1.9, '#fff', 12));
  const pole = mergeGeometries([bx(.26, 2.9, .26, 0, 1.45, 0, G), bx(.22, 2.6, 2.5, 0, 4.1, 0, B)]), lamp = mergeGeometries([-2, 0, 2].map(x => new T.BoxGeometry(1.1, .05, .5).translate(x, 3.2, 4.2)));
  const sg = X.tx(X.cv(1024, 512, g => { g.fillStyle = '#1c4f9c'; g.fillRect(0, 0, 1024, 160); badge(g, 96, 80, 70); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `108px ${X.FB}`; g.fillText('수달경찰 본부', 580, 86); g.fillStyle = '#1c4f9c'; g.fillRect(0, 172, 340, 340); badge(g, 170, 282, 92); g.fillStyle = '#fff'; g.font = `72px ${X.FB}`; g.fillText('수달경찰', 170, 446); }));
  const f = (w, h, x, y, z, ry, a) => { const g = new T.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z), q = g.attributes.uv; for (let i = 0; i < 4; i++) q.setXY(i, a[0] + (a[2] - a[0]) * q.getX(i), a[1] + (a[3] - a[1]) * q.getY(i)); return g; }, A = [0, 1 - 160 / 512, 1, 1], Q = [0, 0, 340 / 1024, 1 - 172 / 512];
  return KIT = { body: mergeGeometries(L), lamp, pole, sign: f(9.6, 1.5, 0, 4.72, 5.3, Math.PI, A), board: mergeGeometries([f(2.4, 2.5, -.12, 4.1, 0, -Math.PI / 2, Q), f(2.4, 2.5, .12, 4.1, 0, Math.PI / 2, Q)]), m: new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, envMapIntensity: .8 }), l: new T.MeshStandardMaterial({ color: '#fff', emissive: '#eaf4ff', emissiveIntensity: .9 }), s: new T.MeshStandardMaterial({ map: sg, roughness: .6, emissive: '#ffffff', emissiveMap: sg, emissiveIntensity: .2 }), slab: new T.MeshStandardMaterial({ vertexColors: true, roughness: .93, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    block: [[-13, 5.4, 13, 10.8]], post: [[-3.3, 3.1], [3.3, 3.1]], area: [[-13, 5.4], [13, 5.4], [13, 10.8], [-13, 10.8]], h: 8 };
}

const FAR = 110, GAP = 70, GIVE = 45, SLOW = .78, OPEN = 2.2; // 이보다 멀어진 채 4초가 지나면 놓친다 · 나타나는 거리 · 이만큼(초) 버티면 돌아간다 · 내 차에 견준 빠르기 · 문을 여는 데 걸리는 시간(초)
export class Cop {
  constructor(o) { this.o = o; this.st = 'off'; this.T = []; this.$ = i => document.getElementById(i); this.v = 0; }
  get on() { return this.st != 'off'; }
  get hold() { return this.st == 'got'; }
  reset() { if (this.F) { this.o.upright(this.F); this.F = null; } this.st = 'off'; this.T = []; this.C = null; this.stop = 0; if (this.g) this.g.visible = false; if (this.p) this.p.visible = false; this.hud(); }
  build() {
    if (FLEET.patrol) { const g = this.g = vehicle('patrol'); this.red = g.userData.red; this.blue = g.userData.blue; this.d = new this.o.Drive(g); g.visible = false; this.o.S.add(g); return; }
    const { S, deco } = this.o, c = { ...CARS.find(c => c.id == 'ev'), colors: [['', '#f4f6f6', '#f4f6f6']] }, g = this.g = buildCar(c, 0); g.userData.setColor(0); g.updateWorldMatrix(true, true); const P = deco.parts(g), tx = X.tx(X.cv(1024, 192, q => { q.fillStyle = '#1c4f9c'; q.fillRect(0, 34, 1024, 124); q.fillStyle = '#ffd23f'; q.fillRect(0, 158, 1024, 18); badge(q, 150, 96, 78); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.font = `104px ${X.FB}`; q.fillText('수달경찰', 560, 100); }));
    g.add(new T.Mesh(deco.skin(g, P, [.02, .76, .36, 1.95], 1), new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
    const y = deco.hit(g, P, [0, 5, -.2], [0, -1, 0])?.y ?? 1.55, bar = new T.Group(); this.red = new T.MeshStandardMaterial({ color: '#d8161c', emissive: '#ff1a10', roughness: .3 }); this.blue = new T.MeshStandardMaterial({ color: '#1546d8', emissive: '#1f5bff', roughness: .3 }); const b = (x, m, w = .44) => { const e = new T.Mesh(new T.BoxGeometry(w, .13, .24), m); e.position.x = x; e.castShadow = true; bar.add(e); }; b(-.33, this.red); b(.33, this.blue); b(0, new T.MeshStandardMaterial({ color: '#e8ecec', roughness: .4 }), .22); bar.position.set(0, y + .075, -.2); g.add(bar);
    this.d = new this.o.Drive(g); g.visible = false; S.add(g);
  }
  // 신고가 들어갔다: 잠시 뒤 뒤쪽에서 나타난다
  call(hit) { if (this.on) return; if (!this.g) this.build(); this.why = hit == 'air' ? '삐뽀삐뽀! 수달경찰 출동!' : hit ? '경찰차를 밀쳤어요! 수달경찰이 쫓아와요' : ''; this.st = 'call'; this.t = hit == 'air' ? 3.4 : 1.7; this.held = this.lost = 0; this.o.say(1, hit == 'air' ? '언니! 공항이 없어졌어!' : '언니, 경찰차가 와!', hit == 'air' ? 2.6 : 1.5); }
  // 벽뚫고퓨처가 쫓아온 경찰차를 밀어 버린다: 구르다가 사라지고 추격이 끝난다
  near(s, k) { const { me } = this.o; if (!/run|foot|back/.test(this.st)) return false; const x = this.d.x - me.x, z = this.d.z - me.z, D = Math.hypot(x, z); return D < me.c.L * .5 * me.sc + 2.8 && (x * s + z * k) * Math.sign(me.v) > D * .55; }
  fly() { this.F = { d: this.d, g: this.g, hit: null }; this.o.shove(this.F); if (!this.p?.visible) { const d = this.d; this.o.G.ev?.talk('으아악! 내 경찰차!', () => [d.x, this.g.position.y + 2.2, d.z], 2.6, this); } else this.speak('으아악! 내 경찰차!', 2.6); this.st = 'fly'; this.hud(); }
  // 순찰하던 경찰차를 박았다: 그 자리에서 경찰이 내려 잡으러 온다
  nab(t) { const { G, C, me, say } = this.o; if (this.on || G.mode != 'drive') return false; if (!this.g) this.build(); const d = this.d; d.put(t.d.x, t.d.z, t.d.yaw); d.v = 0; this.g.visible = true; this.C = C; this.T = [[me.x, me.z]]; this.held = this.lost = this.age = this.stop = 0; this.out(); this.speak('경찰차를 박으시면 어떡해요!', 2.6); this.o.toast('경찰차와 부딪혔어요! 경찰이 잡으러 와요', 3.4, 1); say(1, '언니, 하필 경찰차야!', 2); return true; }
  // 나타날 자리: 내가 지나온 길의 70m 뒤. 방금 출발했으면 길을 따라 뒤쪽
  place() {
    const { me, C } = this.o, d = this.d; let L = this.T, s = 0, i = L.length - 1, a = [me.x, me.z]; for (; i >= 0 && s < GAP; i--) { s += Math.hypot(L[i][0] - a[0], L[i][1] - a[1]); a = L[i]; }
    if (s < GAP * .7) { const n = C.near(me.x, me.z, 60), k = n && Math.sin(me.yaw) * n.dx + Math.cos(me.yaw) * n.dz < 0 ? -1 : 1; L = []; if (n) for (const q of [k, -k]) for (let e = GAP; e > 4 && (q == k || L.length < 12 || L.o); e -= 3) { const v = n.s - q * e; if (v < 2 || v > n.r.len - 2) continue; if (q != k && !L.o) { L.length = 0; L.o = 1; } const w = C.at(n.r, v); L.push([w.x, w.z]); } i = -1; if (!L.length) L.push([me.x - Math.sin(me.yaw) * 14, me.z - Math.cos(me.yaw) * 14]); }
    this.T = L.slice(i + 1); const p = this.T[0], q = this.T[1] || [me.x, me.z]; d.put(p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])); d.v = Math.max(6, Math.abs(me.v) * .6); this.g.visible = true;
  }
  step(dt) {
    const { G, C, me, sound, toast, say } = this.o; if (!me || G.mode != 'drive') { if (this.on && G.mode == 'done') this.reset(); return; } const low = !me.alt && !me.wet;
    if (this.C != C) { const run = this.C && /run|foot|back/.test(this.st); this.C = C; this.T = []; if (run) { if (this.p) this.p.visible = false; this.st = 'run'; this.place(); } }
    { const L = this.T, e = L.at(-1); if (low && (!e || Math.hypot(e[0] - me.x, e[1] - me.z) > 2.5)) L.push([me.x, me.z]); if (!this.on && L.length > 60) L.shift(); } if (!this.on) return;
    if (this.st == 'fly') { this.o.tumble(this.F, dt); this.D = 40; this.lights(dt, 40); if (this.p?.visible) pose(this.p, G.t, 0); if (this.F.hit.t > 4) { this.reset(); toast('경찰차를 밀어냈어요! 얼른 달아나요', 3); } return; }
    if (this.st == 'call') { this.t -= dt; if (this.t <= 0) { this.place(); this.st = 'run'; this.age = 0; toast(this.why || '삐뽀삐뽀! 안전 0점, 수달경찰 출동! 잡히면 경찰서로 가요', 3.6, 1); } this.hud(); return; }
    const d = this.d, D = Math.hypot(me.x - d.x, me.z - d.z), touch = me.c.L * .5 * me.sc + 2.4; this.D = D;
    if (this.st == 'got') { d.v = lerp(d.v, 0, 1 - Math.exp(-dt * 5)); this.go(dt); this.walk(dt, 0); this.t -= dt; if (this.t <= 0) { this.st = 'off'; this.o.jail(); } this.lights(dt, D); this.hud(); return; }
    this.lost = D > FAR || me.alt > 12 || me.wet ? this.lost + dt : Math.max(0, this.lost - dt); if (this.st != 'foot') this.age += dt;
    if (this.lost > 4 || this.age > GIVE && this.st == 'run') { this.reset(); toast('휴, 경찰차가 돌아갔어요! 이제 조심조심 달려요', 3.6); sound.hop(1); return; }
    const push = () => { if (D < touch && D > .01) { const k = touch - D; d.x -= (me.x - d.x) / D * k; d.z -= (me.z - d.z) / D * k; } };
    // 경찰이 내렸다: 걸어와서 문을 열려고 한다. 그 전에 출발하면 차로 돌아간다
    if (this.st == 'foot' || this.st == 'back') {
      d.v = lerp(d.v, 0, 1 - Math.exp(-dt * 8)); this.go(dt); push(); this.lights(dt, D);
      if (this.st == 'foot') {
        const near = this.walk(dt, 1); if (!low || Math.abs(me.v) > 2.6) { this.st = 'back'; this.bt = 0; this.held = 0; say(1, '언니, 지금이야! 달려!', 1.8); this.speak('어어, 기다려요!', 1.8); this.hud(); return; }
        if (near) { if (!this.held) this.speak('잠깐만요! 문 좀 열어 주세요', 2.2); this.held += dt; } else this.held = Math.max(0, this.held - dt);
        if (this.held > OPEN) { this.st = 'got'; this.t = 2.8; sound.hop(0); toast('잡혔어요! 수달경찰 본부로 함께 가요', 3, 1); say(1, '언니, 우리 잡혔어…', 2.6); }
      } else { this.bt += dt; if (this.walk(dt, -1) || this.bt > 6) { this.p.visible = false; this.st = 'run'; } }
      this.hud(); return;
    }
    if (low && Math.abs(me.v) < 1.4 && D < touch + 7) { this.stop = (this.stop || 0) + dt; if (this.stop > .5) { this.stop = 0; this.out(); this.hud(); return; } } else this.stop = 0;
    // 가까우면 바로, 멀면 지나온 길을 따라
    const L = this.T; while (L.length > 1 && Math.hypot(L[0][0] - d.x, L[0][1] - d.z) < 4.5) L.shift(); let [tx, tz] = D < 15 && low || !L.length ? [me.x, me.z] : L[Math.min(1, L.length - 1)]; const fx = Math.sin(d.yaw), fz = Math.cos(d.yaw);
    for (const t of this.o.traffic) { if (!t.g.visible) continue; const x = t.d.x - d.x, z = t.d.z - d.z, a = x * fx + z * fz, b = x * fz - z * fx; if (a > 0 && a < 15 && Math.abs(b) < 2.6 && D > 9) { const k = b > 0 ? -3.4 : 3.4; tx += fz * k; tz -= fx * k; break; } }
    const e = ang(Math.atan2(tx - d.x, tz - d.z) - d.yaw), top = clamp(me.c.vmax * SLOW, 42, 105) / 3.6; let want = (D < 26 ? top * .9 : top) * (1 - Math.min(.65, Math.abs(e) * .75)); if (low && D < touch + 12) want = Math.min(want, Math.abs(me.v) + (D - touch - 3.6) * .7); want = Math.max(0, want);
    d.v += clamp(want - d.v, -15 * dt, 5 * dt); d.yaw += clamp(e, -2.6 * dt, 2.6 * dt) * clamp(d.v / 3); d.st = clamp(-e, -.5, .5); this.go(dt); push(); this.lights(dt, D); this.hud();
  }
  speak(text, t) { this.o.G.ev?.talk(text, () => [this.p.position.x, this.p.position.y + 2.1, this.p.position.z], t, this); }
  // 경찰차 운전석에서 내린다
  out() { const { S, toast, sound } = this.o, d = this.d; if (!this.p) { this.p = person({ top: '#2f6fc4', leg: '#1b2b4d', hair: '#241a15', cap: '#1c4f9c' }); this.p.userData.up = 0; S.add(this.p); } const [x, z] = this.side(d, d.c.hw + .5, .1); this.p.position.set(x, this.o.C.ground(x, z), z); this.p.rotation.y = d.yaw; this.p.visible = true; this.st = 'foot'; this.held = 0; this.wk = 0; sound.hop(0); toast('경찰이 내렸어요! 문 열기 전에 얼른 출발해요', 2.8, 1); }
  side(d, a, b) { const s = Math.sin(d.yaw), c = Math.cos(d.yaw); return [d.x + c * a + s * b, d.z - s * a + c * b]; }
  // to: 1 내 차 문으로 · -1 경찰차로 · 0 문손잡이를 잡고 서 있기. 닿으면 true
  walk(dt, to) {
    const { me, C, G } = this.o, p = this.p; if (!p) return false; const d = to < 0 ? this.d : me, k = to < 0 ? 1 : me.sc, hw = d.c.hw * k, hl = d.c.L / 2 * k, s = Math.sin(d.yaw), c = Math.cos(d.yaw), rx = p.position.x - d.x, rz = p.position.z - d.z, lx = rx * c - rz * s, lz = rx * s + rz * c, q = lz < 0 ? -1 : 1; let a = hw + .48, b = .1 * k, end = 1;
    if (lx < hw + .25) { end = 0; if (Math.abs(lz) > hl + .25) { a = hw + .7; b = q * (hl + .7); } else { a = lx; b = q * (hl + .8); } } // 차를 뚫지 않고 돌아간다
    const [x, z] = this.side(d, a, b), dx = x - p.position.x, dz = z - p.position.z, D = Math.hypot(dx, dz), v = to ? (to < 0 ? 3.6 : 2) : 0, m = Math.min(D, v * dt), at = end && D < .22; if (D > .01) { p.position.x += dx / D * m; p.position.z += dz / D * m; } p.position.y = C.ground(p.position.x, p.position.z);
    const go = !at && to; p.rotation.y += ang((go ? Math.atan2(dx, dz) : Math.atan2(-c, s)) - p.rotation.y) * (1 - Math.exp(-dt * 10)); this.wk = go ? this.wk + dt * (to < 0 ? 2.6 : 1.7) : 0; pose(p, G.t, this.wk); if (!go) { const u = p.userData; u.arm[1].rotation.x = -1.15 + Math.sin(G.t * 13) * .09; u.arm[0].rotation.x = -.25; } return at;
  }
  go(dt) { const d = this.d, { C } = this.o, x = d.x + Math.sin(d.yaw) * d.v * dt, z = d.z + Math.cos(d.yaw) * d.v * dt, n = C.near(x, z, 12); if (C.land(x, z) > .2 || n && n.e < 0) { d.x = x; d.z = z; } else d.v = 0; d.spin += d.v * dt / d.c.wr; d.pose(dt); this.g.userData.tail.emissiveIntensity = .5; }
  lights(dt, D) { const { G, sound } = this.o, k = Math.floor(G.t * 7) % 2; this.red.emissiveIntensity = k ? 5 : .15; this.blue.emissiveIntensity = k ? .15 : 5; if (this.st != 'got' && (this.sn = (this.sn || 0) - dt) < 0) { this.sn = .46; this.sk = !this.sk; const v = .13 * clamp(1.15 - D / 190, .12, 1); sound.note(this.sk ? 960 : 720, .44, 0, 'triangle', v); sound.note((this.sk ? 960 : 720) * 2, .4, 0, 'sine', v * .3); } }
  hud() { const e = this.$('cop'), s = this.st == 'run' ? `경찰차 ${Math.max(1, Math.round(this.D || GAP))}m 뒤` : this.st == 'foot' ? (this.held ? '문을 열려고 해요!' : '경찰이 걸어와요!') : this.st == 'back' ? '지금이에요, 출발!' : this.st == 'call' ? '경찰 출동!' : this.st == 'got' ? '잡혔어요!' : this.st == 'fly' ? '경찰차를 밀어냈어요!' : ''; if (s != this.hs) { this.hs = s; e.lastChild.textContent = s; e.classList.toggle('on', !!s); } }
  map(g, f, w, h, r = 6.5, L = this.o.C.fuels) {
    for (const p of L || []) { if (p.m != 2) continue; const [x, y] = f(p.ax, p.az); if (x < 3 || y < 3 || x > w - 3 || y > h - 3) continue; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.fill(); g.fillStyle = '#1c4f9c'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, k = r * (i % 2 ? .32 : .74); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }
    if (/run|foot|back/.test(this.st) && L == this.o.C.fuels) { const [x, y] = f(this.d.x, this.d.z); if (x > 3 && y > 3 && x < w - 3 && y < h - 3) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = Math.floor(this.o.G.t * 5) % 2 ? '#e01f1f' : '#1f5bff'; g.beginPath(); g.arc(x, y, 7.5, 0, 7); g.fill(); } }
  }
}
