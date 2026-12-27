// 경찰: 안전 점수가 0점이 되면 경찰차가 쫓아온다. 잡히면 수달경찰 본부에서 다시 출발한다
import * as T from 'three';
import { clamp, lerp } from './map.js?v=242';
import { vc } from './props.js?v=242';
import * as X from './tex.js?v=242';
import { CARS, buildCar } from './cars.js?v=242';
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

const FAR = 150, GAP = 55, GIVE = 60; // 이보다 멀어진 채 5초가 지나면 놓친다 · 나타나는 거리 · 이만큼(초) 버티면 돌아간다
export class Cop {
  constructor(o) { this.o = o; this.st = 'off'; this.T = []; this.$ = i => document.getElementById(i); this.v = 0; }
  get on() { return this.st != 'off'; }
  get hold() { return this.st == 'got'; }
  reset() { this.st = 'off'; this.T = []; this.C = null; if (this.g) this.g.visible = false; this.hud(); }
  build() {
    const { S, deco } = this.o, c = { ...CARS.find(c => c.id == 'ev'), colors: [['', '#f4f6f6', '#f4f6f6']] }, g = this.g = buildCar(c, 0); g.userData.setColor(0); g.updateWorldMatrix(true, true); const P = deco.parts(g), tx = X.tx(X.cv(1024, 192, q => { q.fillStyle = '#1c4f9c'; q.fillRect(0, 34, 1024, 124); q.fillStyle = '#ffd23f'; q.fillRect(0, 158, 1024, 18); badge(q, 150, 96, 78); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.font = `104px ${X.FB}`; q.fillText('수달경찰', 560, 100); }));
    g.add(new T.Mesh(deco.skin(g, P, [.02, .76, .36, 1.95], 1), new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
    const y = deco.hit(g, P, [0, 5, -.2], [0, -1, 0])?.y ?? 1.55, bar = new T.Group(); this.red = new T.MeshStandardMaterial({ color: '#d8161c', emissive: '#ff1a10', roughness: .3 }); this.blue = new T.MeshStandardMaterial({ color: '#1546d8', emissive: '#1f5bff', roughness: .3 }); const b = (x, m, w = .44) => { const e = new T.Mesh(new T.BoxGeometry(w, .13, .24), m); e.position.x = x; e.castShadow = true; bar.add(e); }; b(-.33, this.red); b(.33, this.blue); b(0, new T.MeshStandardMaterial({ color: '#e8ecec', roughness: .4 }), .22); bar.position.set(0, y + .075, -.2); g.add(bar);
    this.d = new this.o.Drive(g); g.visible = false; S.add(g);
  }
  // 신고가 들어갔다: 잠시 뒤 뒤쪽에서 나타난다
  call() { if (this.on) return; if (!this.g) this.build(); this.st = 'call'; this.t = 1.7; this.held = this.lost = 0; this.o.say(1, '언니, 경찰차가 와!', 1.5); }
  // 나타날 자리: 내가 지나온 길의 55m 뒤. 방금 출발했으면 길을 따라 뒤쪽
  place() {
    const { me, C } = this.o, d = this.d; let L = this.T, s = 0, i = L.length - 1, a = [me.x, me.z]; for (; i >= 0 && s < GAP; i--) { s += Math.hypot(L[i][0] - a[0], L[i][1] - a[1]); a = L[i]; }
    if (s < GAP * .7) { const n = C.near(me.x, me.z, 60), k = n && Math.sin(me.yaw) * n.dx + Math.cos(me.yaw) * n.dz < 0 ? -1 : 1; L = []; if (n) for (let e = GAP; e > 4; e -= 3) { const v = n.s - k * e; if (v < 2 || v > n.r.len - 2) continue; const q = C.at(n.r, v); L.push([q.x, q.z]); } i = -1; if (!L.length) L.push([me.x - Math.sin(me.yaw) * 14, me.z - Math.cos(me.yaw) * 14]); }
    this.T = L.slice(i + 1); const p = this.T[0], q = this.T[1] || [me.x, me.z]; d.put(p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])); d.v = Math.max(8, Math.abs(me.v) * .8); this.g.visible = true;
  }
  step(dt) {
    const { G, C, me, sound, toast, say } = this.o; if (!me || G.mode != 'drive') { if (this.on && G.mode == 'done') this.reset(); return; } const low = !me.alt && !me.wet;
    if (this.C != C) { const run = this.C && this.st == 'run'; this.C = C; this.T = []; if (run) this.place(); }
    { const L = this.T, e = L.at(-1); if (low && (!e || Math.hypot(e[0] - me.x, e[1] - me.z) > 2.5)) L.push([me.x, me.z]); if (!this.on && L.length > 60) L.shift(); } if (!this.on) return;
    if (this.st == 'call') { this.t -= dt; if (this.t <= 0) { this.place(); this.st = 'run'; this.age = 0; toast('삐뽀삐뽀! 안전 0점, 수달경찰 출동! 잡히면 경찰서로 가요', 3.6, 1); } this.hud(); return; }
    const d = this.d, D = Math.hypot(me.x - d.x, me.z - d.z), touch = me.c.L * .5 * me.sc + 2.4; this.D = D;
    if (this.st == 'got') { d.v = lerp(d.v, 0, 1 - Math.exp(-dt * 5)); this.go(dt, 0); this.t -= dt; if (this.t <= 0) { this.st = 'off'; this.o.jail(); } this.lights(dt, D); this.hud(); return; }
    // 가까우면 바로, 멀면 지나온 길을 따라
    const L = this.T; while (L.length > 1 && Math.hypot(L[0][0] - d.x, L[0][1] - d.z) < 4.5) L.shift(); let [tx, tz] = D < 15 && low || !L.length ? [me.x, me.z] : L[Math.min(1, L.length - 1)]; const fx = Math.sin(d.yaw), fz = Math.cos(d.yaw);
    for (const t of this.o.traffic) { if (!t.g.visible) continue; const x = t.d.x - d.x, z = t.d.z - d.z, a = x * fx + z * fz, b = x * fz - z * fx; if (a > 0 && a < 15 && Math.abs(b) < 2.6 && D > 9) { const k = b > 0 ? -3.4 : 3.4; tx += fz * k; tz -= fx * k; break; } }
    const e = ang(Math.atan2(tx - d.x, tz - d.z) - d.yaw), top = clamp(me.c.vmax * .96, 62, 140) / 3.6; let want = D < 13 && low ? Math.max(3, Math.abs(me.v) + 3.2) : top; want = Math.min(want, top * 1.18) * (1 - Math.min(.65, Math.abs(e) * .75)); if (D < touch) want = Math.min(want, Math.abs(me.v) * .9);
    d.v += clamp(want - d.v, -15 * dt, 8 * dt); d.yaw += clamp(e, -2.6 * dt, 2.6 * dt); d.st = clamp(-e, -.5, .5); this.go(dt, D); if (D < touch && D > .01) { const k = touch - D; d.x -= (me.x - d.x) / D * k; d.z -= (me.z - d.z) / D * k; }
    this.lights(dt, D); this.held = Math.max(0, this.held + (low && D < touch + 2 ? dt * (Math.abs(me.v) < 5 ? 1 : .4) : -dt * .6)); this.lost = D > FAR || me.alt > 12 || me.wet ? this.lost + dt : Math.max(0, this.lost - dt);
    this.age += dt; if (this.lost > 5 || this.age > GIVE && D > 12) { this.reset(); toast('휴, 경찰차가 돌아갔어요! 이제 조심조심 달려요', 3.6); sound.hop(1); return; }
    if (this.held > 1.3) { this.st = 'got'; this.t = 2.8; sound.hop(0); toast('잡혔어요! 수달경찰 본부로 함께 가요', 3, 1); say(1, '언니, 우리 잡혔어…', 2.6); } this.hud();
  }
  go(dt) { const d = this.d, { C } = this.o, x = d.x + Math.sin(d.yaw) * d.v * dt, z = d.z + Math.cos(d.yaw) * d.v * dt, n = C.near(x, z, 12); if (C.land(x, z) > .2 || n && n.e < 0) { d.x = x; d.z = z; } else d.v = 0; d.spin += d.v * dt / d.c.wr; d.pose(dt); this.g.userData.tail.emissiveIntensity = .5; }
  lights(dt, D) { const { G, sound } = this.o, k = Math.floor(G.t * 7) % 2; this.red.emissiveIntensity = k ? 5 : .15; this.blue.emissiveIntensity = k ? .15 : 5; if (this.st == 'run' && (this.sn = (this.sn || 0) - dt) < 0) { this.sn = .46; this.sk = !this.sk; const v = .13 * clamp(1.15 - D / 190, .12, 1); sound.note(this.sk ? 960 : 720, .44, 0, 'triangle', v); sound.note((this.sk ? 960 : 720) * 2, .4, 0, 'sine', v * .3); } }
  hud() { const e = this.$('cop'), s = this.st == 'run' ? `경찰차 ${Math.max(1, Math.round(this.D || GAP))}m 뒤` : this.st == 'call' ? '경찰 출동!' : this.st == 'got' ? '잡혔어요!' : ''; if (s != this.hs) { this.hs = s; e.lastChild.textContent = s; e.classList.toggle('on', !!s); } }
  map(g, f, w, h, r = 6.5, L = this.o.C.fuels) {
    for (const p of L || []) { if (p.m != 2) continue; const [x, y] = f(p.ax, p.az); if (x < 3 || y < 3 || x > w - 3 || y > h - 3) continue; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.fill(); g.fillStyle = '#1c4f9c'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, k = r * (i % 2 ? .32 : .74); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }
    if (this.st == 'run' && L == this.o.C.fuels) { const [x, y] = f(this.d.x, this.d.z); if (x > 3 && y > 3 && x < w - 3 && y < h - 3) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = Math.floor(this.o.G.t * 5) % 2 ? '#e01f1f' : '#1f5bff'; g.beginPath(); g.arc(x, y, 7.5, 0, 7); g.fill(); } }
  }
}
