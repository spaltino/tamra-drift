// 벽뚫고퓨처가 공항 청사를 들이받을 때: 세 번째에 무너지고, 사람들이 뛰쳐나와 아우성친다
import { person, pose } from './events.js?v=343';
const CRY = ['으악! 공항이 무너져요!', '내 비행기는 어떡해요!', '엄마야! 다들 도망쳐요!', '아이고, 면세품 다 두고 나왔는데!', '여보세요, 경찰이죠? 빨리요!', '제 캐리어 아직 안에 있어요!', '이게 무슨 일이래요!'];
const WHO = [{ long: 1, top: '#e8796a', leg: '#5a6068', hair: '#2a1b14' }, { top: '#c99a2e', leg: '#b9a88a', hair: '#2b2622' }, { long: 1, top: '#4f8fb0', leg: '#3a4048', hair: '#3a261a' }, { top: '#5d7f5a', leg: '#4a4f58', hair: '#1f1a18' }, { long: 1, top: '#8a6bb0', leg: '#2f3540', hair: '#2a1b14' }];
export class Panic {
  constructor(o) { this.o = o; this.L = []; this.reset(); }
  reset() { this.n = 0; this.C = null; this.last = -9; this.t = 0; for (const p of this.L) p.g.visible = false; }
  // 청사에 부딪힐 때마다 한 번. 'break'면 이번에 부순다
  ram(v, now) { if (v < 2.2 || now - this.last < 1.1) return ''; this.last = now; return ++this.n >= 3 ? 'break' : this.n == 2 ? 'warn' : 'one'; }
  // 무너지는 청사 안에서 활주로 쪽으로 흩어져 달아난다. (nx, nz): 벽에서 차를 보는 쪽
  start(x, z, nx, nz) {
    const { S, C } = this.o; this.t = 9; this.C = C; this.L = this.L.length ? this.L : WHO.map(w => { const g = person(w); g.userData.up = 0; S.add(g); return { g }; }); const pick = [...CRY].sort(() => Math.random() - .5);
    this.L.forEach((p, i) => { const e = i % 2 ? 1 : -1, q = i == 4 ? 1.5 : e * (4.2 + (i >> 1) * 4), f = [9, 11, 15, 17, 21][i], px = x - nz * q - nx * f, pz = z + nx * q - nz * f, a = i == 4 ? .15 : e * (.35 + Math.random() * .35), dx = -nz * Math.sin(a) - nx * Math.cos(a), dz = nx * Math.sin(a) - nz * Math.cos(a); Object.assign(p, { x: px, z: pz, dx, dz, v: 3.2 + Math.random() * 1.2, w: Math.random() * 3, say: .15 + i * .5, text: pick[i] }); p.g.position.set(px, C.ground(px, pz), pz); p.g.rotation.y = Math.atan2(dx, dz); p.g.visible = true; });
  }
  step(dt) {
    if (this.t <= 0) return; this.t -= dt; const { ev, me } = this.o, C = this.o.C; if (this.t <= 0 || C != this.C) { this.t = 0; for (const p of this.L) p.g.visible = false; return; }
    for (const p of this.L) {
      if (p.say > 0 && (p.say -= dt) <= 0) ev.talk(p.text, () => [p.x, p.g.position.y + 2.05, p.z], 4.2, p);
      { const x = p.x - me.x, z = p.z - me.z, d = Math.hypot(x, z), r = 4.2 * me.sc; if (d < r && d > .01) { p.x += x / d * (r - d); p.z += z / d * (r - d); } } // 차에는 치이지 않고 비켜난다
      p.x += p.dx * p.v * dt; p.z += p.dz * p.v * dt; p.w += dt * 2.7; p.g.position.set(p.x, C.ground(p.x, p.z), p.z); pose(p.g, p.w, p.w);
    }
  }
}
