// 오일장 차 꾸미기 가게: 번 돈으로 스티커와 지붕 장식을 산다. 한 번 사면 어느 차에나 달 수 있다
import * as T from 'three';
import { clamp } from './map.js?v=322';
import { ring } from './props.js?v=322';
import { icon, decal, bigOrange, bouquet, pinwheel } from './market.js?v=322';

const KIND = { s: '스티커', r: '지붕 장식' };
export const GOODS = [['s', 'camellia', '동백꽃', 4000], ['s', 'orange', '웃는 감귤', 4000], ['s', 'heart', '하트', 5600], ['s', 'dolphin', '돌고래', 7200], ['r', 'bigorange', '왕감귤', 9600], ['r', 'bouquet', '동백 꽃다발', 12000], ['r', 'pinwheel', '바람개비', 16000]].map(([k, id, n, won]) => ({ k, id, n, won }));
const GONE = { harubang: 18000, pop: 4000, dolphinH: 8000, conch: 8000, tune: 12000 }; // 없앤 물건: 산 사람에게 값을 돌려준다
const by = id => GOODS.find(g => g.id == id), won = v => v.toLocaleString('ko-KR') + '원';

// ---------- 차에 달기 ----------
// 스티커 [z, y, 크기], 지붕 장식 [z, 크기]. 높이는 차 모양을 재서 맞춘다
const AT = { gyul: [[-.02, .66, .46], [-.4, .9]], ev: [[.0, .78, .56], [-.35, 1]], oreum: [[.02, .88, .62], [-.6, 1]], noeul: [[-.02, .62, .5], [-1.62, .9]], haneul: [[.0, .64, .5], [-.35, 1]], pado: [[.0, .84, .38], [-.4, 1]], dozer: [[.62, 1.12, .42], [-.6, 1]] };
const V = new T.Vector3(), Q = new T.Vector3(), N3 = new T.Matrix3(), RC = new T.Raycaster();
export class Deco {
  constructor(fleet) { this.fleet = fleet; this.M = {}; this.G = {}; this.set = new Map(); }
  parts(g) { const L = [], skip = new Set(g.userData.wheels.map(w => w.o)), go = o => { if (skip.has(o) || o.userData.deco || !o.visible) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) L.push(o); o.children.forEach(go); }; go(g); return L; }
  // 스티커 자리 둘레의 삼각형만 골라 둔다. 차 전체를 수백 번 재면 휴대폰에서 몇 초가 걸린다
  near(g, L, x0, x1, y0, y1, z0, z1) {
    const inv = new T.Matrix4().copy(g.matrixWorld).invert(), M = new T.Matrix4(), v = new T.Vector3(), out = []; for (const o of L) {
      const A = o.geometry.attributes.position, X = o.geometry.index, n = X ? X.count : A.count; if (Array.isArray(o.material)) { out.push(o); continue; } M.multiplyMatrices(inv, o.matrixWorld); const q = new Float32Array(A.count * 3), I = []; for (let i = 0; i < A.count; i++) v.fromBufferAttribute(A, i).applyMatrix4(M).toArray(q, i * 3);
      for (let i = 0; i + 2 < n; i += 3) { const a = X ? X.getX(i) : i, b = X ? X.getX(i + 1) : i + 1, c = X ? X.getX(i + 2) : i + 2, f = (k, lo, hi) => { const s = q[a * 3 + k], t = q[b * 3 + k], u = q[c * 3 + k]; return Math.min(s, t, u) <= hi && Math.max(s, t, u) >= lo; }; if (f(0, x0, x1) && f(1, y0, y1) && f(2, z0, z1)) I.push(a, b, c); }
      if (!I.length) continue; const e = new T.BufferGeometry(); e.setAttribute('position', A); e.setIndex(I); const m = new T.Mesh(e, o.material); m.matrixAutoUpdate = false; m.matrixWorld.copy(o.matrixWorld); out.push(m);
    } return out;
  }
  hit(g, L, p, d) { RC.set(V.set(...p).applyMatrix4(g.matrixWorld), Q.set(...d).applyMatrix3(N3.setFromMatrix4(g.matrixWorld)).normalize()); RC.far = 9; const h = RC.intersectObjects(L, false)[0]; return h ? g.worldToLocal(h.point.clone()) : null; }
  // 옆면 굽이를 따라 붙는 스티커 판. 두 쪽 모두 그림의 앞이 차의 앞을 본다
  skin(g, L, [z, y, s, w = s], text) {
    L = this.near(g, L, -9, 9, y - s / 2 - .01, y + s / 2 + .01, z - w / 2 - .01, z + w / 2 + .01); const n = w > s ? 16 : 8, P = [], U = [], I = []; for (const f of [1, -1]) { const X = [], b = P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const h = this.hit(g, L, [f * 3, y + (j / n - .5) * s, z + (i / n - .5) * w], [-f, 0, 0]); X.push(h ? h.x * f : null); } const S = X.filter(x => x !== null).sort((a, b) => a - b), m = S[S.length >> 1] ?? g.userData.spec.hw; X.forEach((x, k) => { const i = k % (n + 1), j = k / (n + 1) | 0; P.push(f * ((x === null || Math.abs(x - m) > .17 ? m : x) + .012), y + (j / n - .5) * s, z + (i / n - .5) * w); U.push(text && f > 0 ? 1 - i / n : i / n, j / n); if (i < n && j < n) { const a = b + k, c = a + n + 1; f > 0 ? I.push(a, c, a + 1, a + 1, c, c + 1) : I.push(a, a + 1, c, a + 1, c + 1, c); } }); }
    const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); e.setIndex(I); e.computeVertexNormals(); return e;
  }
  top(id) { if (this.G[id]) return this.G[id]; const m = this.M.v ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide }); if (id == 'pinwheel') { const p = pinwheel(); return this.G[id] = () => { const g = new T.Group(), a = new T.Mesh(p.pole, m), b = new T.Mesh(p.fan, m); b.position.y = .5; a.castShadow = b.castShadow = true; g.add(a, b); g.scale.setScalar(1.25); g.userData.fan = b; return g; }; } const q = { bigorange: bigOrange, bouquet }[id](); return this.G[id] = () => { const e = new T.Mesh(q, m); e.castShadow = true; return e; }; }
  fit(i, on) {
    const g = this.fleet[i], c = g.userData.spec; let d = this.set.get(g); if (!d && !on.s && !on.r) return; /* 단 것이 없으면 잴 것도 없다 */ if (!d) { const p = AT[c.id], h = g.scale.x, o = g.visible; g.visible = true; g.scale.setScalar(1); g.updateWorldMatrix(true, true); const L = this.parts(g), y = this.hit(g, this.near(g, L, -.01, .01, -9, 9, p[1][0] - .01, p[1][0] + .01), [0, 5, p[1][0]], [0, -1, 0]); d = { geo: this.skin(g, L, p[0]), y: y ? y.y : 1.5, z: p[1][0], k: p[1][1] }; g.scale.setScalar(h); g.visible = o; this.set.set(g, d); }
    if (d.s != on.s) { d.s = on.s; if (d.ms) d.ms.visible = !!on.s; if (on.s) { const m = this.M[on.s] ||= new T.MeshStandardMaterial({ map: decal(on.s), transparent: true, alphaTest: .05, roughness: .35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); if (!d.ms) { d.ms = new T.Mesh(d.geo, m); d.ms.userData.deco = 1; d.ms.renderOrder = 4; g.add(d.ms); } d.ms.material = m; d.ms.visible = true; } }
    if (d.r != on.r) { d.r = on.r; d.mr?.removeFromParent(); d.mr = null; if (on.r) { const e = d.mr = this.top(on.r)(); e.userData.deco = 1; e.scale.multiplyScalar(d.k); e.position.set(0, d.y - .015, d.z); g.add(e); } } return d;
  }
  spin(i, a) { const f = this.set.get(this.fleet[i])?.mr?.userData.fan; if (f) f.rotation.z += a; }
}

// ---------- 가게 ----------
export class Shop {
  constructor(o) {
    this.o = o; const $ = this.$ = i => document.getElementById(i), S = o.store.get('deco') || {}; this.own = new Set((S.own || []).filter(by)); this.on = { s: this.own.has(S.s) ? S.s : null, r: this.own.has(S.r) ? S.r : null }; const back = (S.own || []).reduce((a, i) => a + (GONE[i] || 0), 0); if (back) o.store.set('cash', (o.store.get('cash') ?? 0) + back); if (back || S.h) this.save(); this.deco = new Deco(o.fleet); this.u = { value: 0 }; this.R = ring(this.u, 3.2); this.R.visible = false; o.S.add(this.R); this.tab = 's'; this.hold = 0;
    $('shopT').onclick = e => { const b = e.target.closest('button'); if (b) { this.tab = b.dataset.k; this.sel = null; this.wear(); this.ui(); } }; $('shopG').onclick = e => { const b = e.target.closest('button'); if (b) this.pick(b.dataset.id); }; $('shopB').onclick = () => this.act(); $('shopX').onclick = () => this.close();
  }
  save() { this.o.store.set('deco', { ...this.on, own: [...this.own] }); }
  wear(x) { this.deco.fit(this.o.G.car, { ...this.on, ...x }); }
  price(g) { return g.won; }
  // 오일장에 직접 가야만 열린다. at: 들른 장터
  open(at) { const { G, D, sound } = this.o; if (this.is || !at) return; this.is = 1; this.at = at; this.tab = 's'; this.sel = null; D.dataset.shop = '1'; this.wear(); this.$('shopI').textContent = `${at.n}에 잘 왔어요! 마음에 드는 걸 골라 보세요`; this.$('shop').hidden = false; this.ui(); sound.hop(1); this.$('toast').className = ''; this.o.view(); if (!matchMedia('(pointer:coarse)').matches) this.$('shopT').firstElementChild.focus(); }
  close() { if (!this.is) return; this.is = 0; this.sel = null; this.wear(); this.$('shop').hidden = true; delete this.o.D.dataset.shop; this.o.shut(this.at); this.o.view(); }
  pick(id) { const g = by(id); if (this.sel == id) return; this.sel = id; this.wear({ [g.k]: id }); this.o.sound.pick(1); this.ui(); }
  act() {
    const g = by(this.sel), { sound, toast } = this.o; if (!g) return; if (!this.own.has(g.id)) { const w = this.price(g); if (w > this.o.bank()) return; this.o.pay(w); this.own.add(g.id); this.on[g.k] = g.id; sound.win(); toast(g.k == 's' ? `${g.n} 스티커를 붙였어요!` : `${g.n} 장식을 달았어요!`, 2.4); }
    else if (this.on[g.k] == g.id) { this.on[g.k] = null; this.sel = null; sound.hop(0); } else { this.on[g.k] = g.id; sound.pick(3); } this.save(); this.wear(this.sel ? { [g.k]: this.on[g.k] } : {}); this.ui();
  }
  ui() {
    const $ = this.$, m = this.o.bank(), L = GOODS.filter(g => g.k == this.tab), s = by(this.sel); $('shopT').innerHTML = Object.entries(KIND).map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="${k == this.tab}">${n}</button>`).join(''); $('shopM').textContent = `가진 돈 ${won(m)}`;
    $('shopG').className = 'n' + L.length; $('shopG').innerHTML = L.map(g => { const own = this.own.has(g.id), on = this.on[g.k] == g.id; return `<button type="button" data-id="${g.id}" aria-pressed="${g.id == this.sel}" class="${on ? 'on' : own ? 'own' : ''}"><img alt="" src="${icon(g.id)}"><b>${g.n}</b><small>${on ? (g.k == 's' ? '붙였어요' : '달았어요') : own ? '내 것' : won(this.price(g))}</small></button>`; }).join('');
    const b = $('shopB'), own = s && this.own.has(s.id), w = s ? this.price(s) : 0; b.disabled = !s || !own && w > m; b.textContent = !s ? (this.tab == 's' ? '눌러서 차에 붙여 보세요' : '눌러서 차에 달아 보세요') : !own ? (w > m ? `돈이 ${won(w - m)} 모자라요` : `${won(w)} 내고 사기`) : this.on[s.k] == s.id ? '떼기' : s.k == 's' ? '차에 붙이기' : '차에 달기';
  }
  key(e) { if (!this.is) return false; if (e.code == 'Escape') { e.preventDefault(); this.close(); } return true; }
  // 장터 마당에 차를 세우면 가게가 열린다
  step(dt) {
    const { G, C, me, toast } = this.o; this.u.value = G.t; if (me) this.deco.spin(G.car, dt * (Math.min(22, Math.abs(me.v) * 1.1) + (this.is ? 3 : .4))); else if (this.is) this.deco.spin(G.car, dt * 3); const r = this.R; if (!me || G.mode != 'drive') { if (G.mode != 'shop') r.visible = false; return; }
    let p = null, D = 1e9; for (const q of C.fuels || []) if (q.m == 1 && !q.B?.off) { const d = Math.hypot(q.ax - me.x, q.az - me.z); if (d < D) { D = d; p = q; } } if (!p || D > 150 || me.alt || me.wet) { r.visible = false; if (D > 260) this.told = 0; this.done = 0; return; }
    const x = p.ax - p.lx * 1.6, z = p.az - p.lz * 1.6; r.visible = !this.done; r.position.set(x, C.land(x, z) + .75, z); if (!this.told && D < 90) { this.told = 1; toast(`${p.n}예요! 동그라미 안에 세우면 차를 꾸밀 수 있어요`, 4); }
    const u = (me.x - p.ax) * p.dx + (me.z - p.az) * p.dz, v = (me.x - p.ax) * p.lx + (me.z - p.az) * p.lz; if (D > 24) this.done = 0; if (Math.abs(u) < 11 && v > -6.2 && v < 4 && Math.abs(me.v) < .8 && !this.done) { if ((this.hold += dt) > .4) { this.hold = 0; this.done = 1; r.visible = false; this.o.enter(); this.open(p); } } else this.hold = 0;
  }
  map(g, f, w, h, r = 6.5, L = this.o.C.fuels) { for (const p of L || []) { if (p.m != 1 || p.B?.off) continue; const [x, y] = f(p.ax, p.az); if (x < 3 || y < 3 || x > w - 3 || y > h - 3) continue; const k = r * 2.9; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.fill(); g.drawImage(this.im ||= Object.assign(new Image(), { src: icon('pinwheel') }), x - k / 2, y - k / 2, k, k); } }
}
