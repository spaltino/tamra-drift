// 도깨비도로: 차를 세우고 손을 떼면 오르막으로 스르륵 올라간다 (제주 1100로의 실제 자리)
import * as T from 'three';
import { clamp, lerp } from './map.js?v=301';
import { vc } from './props.js?v=301';
import * as X from './tex.js?v=301';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

const LA = 33.4516, LO = 126.4876, HALF = 95, GO = 3.7, GIFT = 3000, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Ghost {
  constructor(o) { this.o = o; this.reset(); }
  reset() { this.t = this.on = this.run = this.told = this.done = this.said = 0; if (this.g) this.g.visible = false; }
  // 자리: 큰길에서 가장 가까운 곳. up: 길을 따라 높아지는 쪽
  find() { const { IC: C, isl } = this.o; if (this.p !== undefined || !C) return this.p; const [x, z] = isl(LA, LO), n = C.near(x, z, 420, r => /1100/.test(r.name)); if (!n) return this.p = null; const h = d => { const q = C.at(n.r, clamp(n.s + d, 2, n.r.len - 2)); return C.road(q.x, q.z); }; return this.p = { r: n.r, s: n.s, x: n.px, z: n.pz, up: h(HALF) > h(-HALF) ? 1 : -1 }; }
  build() {
    const { S, C } = this.o, p = this.p, G = this.g = new T.Group(), t = X.tx(X.cv(768, 384, g => { g.fillStyle = '#3b2a63'; g.beginPath(); g.roundRect(0, 0, 768, 384, 40); g.fill(); g.strokeStyle = '#ffd84d'; g.lineWidth = 12; g.beginPath(); g.roundRect(16, 16, 736, 352, 30); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd84d'; g.font = `132px ${X.FB}`; g.fillText('도깨비도로', 384, 138); g.fillStyle = '#fff'; g.font = `49px ${X.FB}`; g.fillText('차를 세우고 손을 떼 보세요', 384, 278); }));
    const post = mergeGeometries([-1.5, 1.5].map(x => vc(new T.CylinderGeometry(.07, .08, 2.9, 12).translate(x, 1.45, 0), '#6d4a2c')).concat(vc(new T.BoxGeometry(4.1, 2.1, .1).translate(0, 2.35, 0), '#2a1d48'))), pm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), bm = new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .22 }), pl = new T.PlaneGeometry(4, 2);
    for (const f of [1, -1]) { const q = C.at(p.r, clamp(p.s - f * HALF * .8, 4, p.r.len - 4)), w = p.r.w / 2 + 2.9, dx = q.dx * f, dz = q.dz * f, x = q.x - dz * w, z = q.z + dx * w, e = new T.Group(), a = new T.Mesh(post, pm), b = new T.Mesh(pl, bm); a.castShadow = true; b.position.set(0, 2.35, .06); e.add(a, b); e.position.set(x, C.land(x, z) - .06, z); e.rotation.y = Math.atan2(-dx, -dz); G.add(e); }
    // 길가에 떠다니는 파란 도깨비불
    const fm = new T.SpriteMaterial({ map: X.tx(X.cv(128, 128, g => { const r = g.createRadialGradient(64, 78, 3, 64, 70, 56); r.addColorStop(0, '#ffffff'); r.addColorStop(.28, '#a8ecff'); r.addColorStop(.6, '#3d8dffb0'); r.addColorStop(1, '#3d5cff00'); g.fillStyle = r; g.beginPath(); g.moveTo(64, 4); g.bezierCurveTo(74, 40, 112, 58, 108, 88); g.bezierCurveTo(104, 122, 24, 122, 20, 88); g.bezierCurveTo(16, 58, 54, 40, 64, 4); g.fill(); })), transparent: true, depthWrite: false }); this.F = []; for (let i = 0; i < 10; i++) { const q = C.at(p.r, clamp(p.s + (i - 4.5) * 17, 4, p.r.len - 4)), k = (i % 2 ? 1 : -1) * (p.r.w / 2 + 1.6), x = q.x - q.dz * k, z = q.z + q.dx * k, s = new T.Sprite(fm); s.scale.setScalar(.95); s.position.set(x, 0, z); s.userData.y = C.ground(x, z) + 1.25; G.add(s); this.F.push(s); } S.add(G);
  }
  step(dt) {
    const { G, me, C, say, toast, sound, ev, store, touch } = this.o; if (!me || G.mode != 'drive' || !C.isl) { if (this.g) this.g.visible = false; this.run = 0; return; } const p = this.find(); if (!p) return; const D = Math.hypot(p.x - me.x, p.z - me.z), near = D < 420; if (near && !this.g) this.build(); if (!this.g) return; this.g.visible = near; if (!near) { this.run = 0; this.told = 0; return; }
    this.F.forEach((s, i) => { s.position.y = s.userData.y + Math.sin(G.t * 1.7 + i * 1.9) * .22; s.scale.setScalar((this.run ? 1.35 : .95) + Math.sin(G.t * 9 + i * 2.3) * .06); });
    const i = G.i || {}, n = C.near(me.x, me.z, 12, r => r == p.r), d = n ? (n.s - p.s) * p.up : 999, inn = n && n.e < .5 && Math.abs(d) < HALF && !me.alt, free = !i.gas && !i.brake && !i.hand && G.crash <= 0;
    if (inn && !this.told) { this.told = 1; toast('도깨비도로예요! 차를 세우고 손을 떼 보세요', 4.5); }
    if (!this.run) { if (inn && free && d < HALF - 14 && Math.abs(me.v) < .7) { if ((this.t += dt) > .8) { const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw), k = (fx * n.dx + fz * n.dz) * p.up, f = k < 0 ? -1 : 1; if (Math.abs(k) < .6) { if (!this.side) { this.side = 1; toast('차를 길 방향으로 똑바로 세워 주세요', 3); } this.t = 0; return; } this.run = 1; this.f = f; this.v = me.v; this.at = d; this.T = 0; this.o0 = (me.x - n.px) * -n.dz + (me.z - n.pz) * n.dx; this.said = 0; [330, 415, 370, 494].forEach((h, j) => sound.note(h, .7, j * .2, 'sine', .14)); say(1, f > 0 ? '어? 언니, 차가 혼자 움직여!' : '어? 언니, 차가 뒤로 올라가!', 2.6); } } else this.t = 0; return; }
    this.T += dt; const block = this.o.traffic.some(t => { if (!t.g.visible) return false; const x = t.d.x - me.x, z = t.d.z - me.z, a = (x * Math.sin(me.yaw) + z * Math.cos(me.yaw)) * this.f, b = Math.abs(x * Math.cos(me.yaw) - z * Math.sin(me.yaw)); return a > 0 && a < 13 && b < 2.3; });
    if (!inn || !free || d > HALF - 8) { this.end(d - this.at); return; }
    // 오르막으로 천천히. 손을 뗀 채라 길을 따라가게 살짝 잡아 준다
    this.v += clamp((block ? 0 : GO * this.f) - this.v, -1.1 * dt - (block ? 4 * dt : 0), 1.1 * dt + (block ? 4 * dt : 0)); me.v = this.v; if (Math.abs(i.steer || 0) < .1) { const o = (me.x - n.px) * -n.dz + (me.z - n.pz) * n.dx, w = p.up * this.f, h = Math.atan2(n.dx * w, n.dz * w), g = clamp((this.o0 - o) * .12, -.12, .12) * p.up; me.yaw += ang(h - g - me.yaw) * (1 - Math.exp(-dt * 1.6)); }
    if (this.T > 3.4 && !this.said) { this.said = 1; say(0, '오르막인데 스르륵 올라가네?!', 2.8); }
  }
  end(m) {
    const { toast, sound, ev, store } = this.o; this.run = 0; this.t = 0; if (m < 12 || this.done) return; this.done = 1; const first = !store.get('ghost'); if (first) { store.set('ghost', 1); ev.won += GIFT; sound.win(); toast(`도깨비가 용돈 ${GIFT.toLocaleString('ko-KR')}원을 줬어요! 사실은 눈이 깜빡 속는 거래요`, 6); } else { sound.hop(1); toast('도깨비야, 또 만나! 사실은 눈이 깜빡 속는 거래요', 4); }
  }
  map(g, f, w, h, r = 6.5) { const p = this.find(); if (!p) return; const [x, y] = f(p.x, p.z); if (x < 3 || y < 3 || x > w - 3 || y > h - 3) return; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.fill(); g.fillStyle = '#5b3fb0'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#8fe4ff'; g.beginPath(); g.moveTo(x, y - r * .75); g.quadraticCurveTo(x + r * .8, y + r * .2, x, y + r * .7); g.quadraticCurveTo(x - r * .8, y + r * .2, x, y - r * .75); g.fill(); }
}
