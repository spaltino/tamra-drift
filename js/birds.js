// 길 위에 모여 있다가 차가 다가오면 한꺼번에 날아오르는 새 떼. 바닷가는 갈매기, 마을은 비둘기, 해발 200m 위는 까마귀
import * as T from 'three';
import { clamp, lerp } from './map.js?v=320';
import { vc } from './props.js?v=320';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

const HIGH = 200, MAX = 16, rnd = a => (Math.random() - .5) * a, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// span 한쪽 날개 길이, b 몸 길이, s 크기, hz 날갯짓 빠르기
const KIND = {
  gull: { span: .72, b: .30, s: 1.45, hz: 3.4, top: '#aeb8c2', tip: '#23262b', body: '#f6f6f2', head: '#fbfbf8', beak: '#f0b429', leg: '#e8a13a', tail: '#f4f4f0' },
  dove: { span: .42, b: .21, s: 1.75, hz: 6.2, top: '#8f97a6', tip: '#4a505e', body: '#8a92a2', head: '#5b6b78', beak: '#3a3a3a', leg: '#c25b52', tail: '#5a6070' },
  crow: { span: .54, b: .27, s: 1.6, hz: 4.2, top: '#1d2028', tip: '#0d0e13', body: '#191b22', head: '#15171d', beak: '#0e0f12', leg: '#0e0f12', tail: '#121319' }
};
function shape(K) {
  const L = [], put = (g, c) => { const n = g.attributes.position.count; if (!g.attributes.w) g.setAttribute('w', new T.BufferAttribute(new Float32Array(n), 1)); g.deleteAttribute('uv'); L.push(vc(g, c)); }, b = K.b, egg = (x, y, z, a, e, c, col, n = 10) => put(new T.SphereGeometry(1, n, n * .7 | 0).scale(a, e, c).translate(x, y, z), col);
  egg(0, 0, 0, b * .36, b * .36, b, K.body, 12); egg(0, b * .26, b * .86, b * .25, b * .25, b * .29, K.head); put(new T.ConeGeometry(b * .085, b * .36, 6).rotateX(Math.PI / 2).translate(0, b * .23, b * 1.27), K.beak);
  for (const q of [-1, 1]) { egg(q * b * .17, b * .31, b * 1.0, b * .045, b * .05, b * .05, K == KIND.crow ? '#5a6272' : '#111111', 6); put(new T.CylinderGeometry(b * .035, b * .035, b * .5, 5).translate(q * b * .15, -b * .5, 0), K.leg); }
  { const g = new T.BufferGeometry(), a = b * .16, e = b * .38, z0 = -b * .75, z1 = -b * 1.62, y = b * .05; g.setAttribute('position', new T.Float32BufferAttribute([-a, y, z0, a, y, z0, -e, y, z1, e, y, z1, 0, y, z1 - b * .1], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); g.computeVertexNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(10), 2)); put(g, K.tail); }
  // 날개: 뿌리에서 끝으로 가며 좁아지고 뒤로 젖혀진다. w 는 날개 끝까지의 비율(부호는 좌우)
  for (const q of [-1, 1]) { const n = 7, P = [], W = [], I = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), ch = b * .92 * (1 - .28 * t) * (t > .8 ? 1 - (t - .8) * 4.2 : 1), le = b * .5 + b * .26 * Math.sin(t * Math.PI * .8) - b * .62 * t * t; for (const z of [le, le - ch]) { P.push(q * (b * .22 + K.span * t), b * .16, z); W.push(q * Math.max(.001, t)); } if (i) { const o = i * 2; q > 0 ? I.push(o - 2, o - 1, o, o, o - 1, o + 1) : I.push(o - 2, o, o - 1, o, o + 1, o - 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('w', new T.Float32BufferAttribute(W, 1)); g.setIndex(I); g.computeVertexNormals(); const a = new T.Color(K.top), c = new T.Color(K.tip), x0 = b * .22; put(g, x => a.clone().lerp(c, sm(.62, .84, (Math.abs(x) - x0) / K.span))); }
  return mergeGeometries(L.map(g => { const e = g.index ? g.toNonIndexed() : g; return e; }));
}
// 날갯짓은 그림 단계에서: f = (안쪽 각도, 바깥쪽 각도, 펼친 정도)
const bend = (m, K) => { m.onBeforeCompile = s => { s.uniforms.wx = { value: K.b * .22 }; s.uniforms.wl = { value: K.span }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float w;attribute vec3 f;uniform float wx,wl;').replace('#include <begin_vertex>', `#include <begin_vertex>
if(w!=0.){float q=sign(w),t=abs(w),a=min(t,.45)*wl,b=max(0.,t-.45)*wl;vec3 o=vec3(q*(wx+cos(f.x)*a+cos(f.y)*b),transformed.y+sin(f.x)*a+sin(f.y)*b,transformed.z);vec3 k=vec3(q*(wx*1.25+.01*t),position.y-t*wx*.7,position.z*.55-t*wl*.42);transformed=mix(k,o,f.z);}`); }; m.customProgramCacheKey = () => '새'; return m; };

export class Birds {
  constructor(o) {
    this.o = o; this.M = {}; this.L = []; this.q = new T.Object3D(); this.q.rotation.order = 'YXZ';
    for (const k in KIND) { const K = KIND[k], g = shape(K), f = this.fl = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); f.setUsage(T.DynamicDrawUsage); g.setAttribute('f', f); const m = new T.InstancedMesh(g, bend(new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: T.DoubleSide, envMapIntensity: .5 }), K), MAX); m.customDepthMaterial = bend(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), K); m.castShadow = true; m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(T.DynamicDrawUsage); o.S.add(m); this.M[k] = { m, f, K }; }
    this.reset();
  }
  reset() { this.L = []; for (const k in this.M) this.M[k].m.count = 0; this.wait = 50 + Math.random() * 60; this.C = null; }
  // 앞쪽 길에서 앉을 자리
  ahead(d) {
    const { G, me, C } = this.o, fx = Math.sin(me.yaw), fz = Math.cos(me.yaw), p = !G.free && G.gd?.path; let q = null;
    if (p) { let s = 0; for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s + l >= d) { const t = (d - s) / l; q = [lerp(p[i - 1][0], p[i][0], t), lerp(p[i - 1][1], p[i][1], t)]; break; } s += l; } }
    if (!q) { const n = C.near(me.x, me.z, 14); if (!n) return null; const s = n.s + (n.dx * fx + n.dz * fz > 0 ? d : -d); if (s < 8 || s > n.r.len - 8) return null; const a = C.at(n.r, s); q = [a.x, a.z]; }
    if ((q[0] - me.x) * fx + (q[1] - me.z) * fz < d * .6) return null; return C.near(q[0], q[1], 8);
  }
  kind(x, z) { const { C } = this.o; for (let i = 0; i < 8; i++) for (const r of [60, 130]) if (C.land(x + Math.cos(i * .785) * r, z + Math.sin(i * .785) * r) < -.2) return 'gull'; return C.isl && C.road(x, z) > HIGH * C.kv ? 'crow' : 'dove'; }
  add(d) {
    const { me, C } = this.o, n = this.ahead(d); if (!n) return false; const k = this.kind(n.px, n.pz), side = Math.random() < .5 ? 1 : -1, h = n.r.w / 2, N = 8 + Math.random() * 6 | 0, c = side * h * (.25 + Math.random() * .4), B = [], sg = n.dx * Math.sin(me.yaw) + n.dz * Math.cos(me.yaw) > 0 ? 1 : -1;
    for (let i = 0; i < 60 && B.length < N; i++) { const u = rnd(11), v = clamp(c + rnd(5.5), -h - .8, h + .8), x = n.px + n.dx * u - n.dz * v, z = n.pz + n.dz * u + n.dx * v; if (B.some(b => Math.hypot(b.x - x, b.z - z) < .85)) continue; B.push({ x, z, y: C.ground(x, z), yaw: Math.random() * 6.3, p: Math.random() * 9, s: .9 + Math.random() * .2, dl: (u * sg + 5.5) / 11 * .22 + Math.random() * .28, st: 0, t: 0, vx: 0, vy: 0, vz: 0, sd: Math.random() < .7 ? side : -side, roll: 0 }); }
    this.L.push({ k, B, x: n.px, z: n.pz, dx: n.dx * sg, dz: n.dz * sg, up: 0, t: 0 }); return true;
  }
  step(dt) {
    const { G, me, C, sound, traffic } = this.o; if (this.C != C) { if (this.C) this.L = []; this.C = C; } if (!me) return; const V = Math.abs(me.v), low = !me.sky && !(me.alt > 2) && !me.wet;
    if (G.mode == 'drive' && low && this.L.length < 1 && (this.wait -= V * dt) < 0) this.wait = this.add(clamp(V * 4, 75, 150)) ? 420 + Math.random() * 460 : 12;
    for (const F of this.L) {
      const D = Math.hypot(F.x - me.x, F.z - me.z); if (!F.up) { if (D > 230) F.gone = 1; let go = me.alt < 12 && !(me.sky && me.alt > 12) && D < Math.max(18, V * 1.35 + 12); if (!go) for (const t of traffic) if (t.g.visible && Math.hypot(t.g.position.x - F.x, t.g.position.z - F.z) < 13) { go = 1; break; } if (go) { F.up = 1; F.v = clamp(V * .92, 2, 60); if (D < 90) sound.flutter?.(clamp(1.2 - D / 90, .2, 1)); } } else F.t += dt;
      let live = 0; const K = KIND[F.k];
      for (const b of F.B) {
        b.p += dt; if (!F.up || F.t < b.dl) continue; if (!b.st) { b.st = 1; b.t = 0; b.vy = 2.6 + Math.random(); b.fw = F.v + 2 + Math.random() * 3; b.sw = 3 + Math.random() * 5; b.cl = 2.5 + Math.random() * 1.8; }
        b.t += dt; const e = 1 - Math.exp(-dt * 2.6), turn = sm(1.2, 4.2, b.t), fw = b.fw * (1 - .38 * turn), sw = b.sd * b.sw * (1 + 1.5 * turn), wx = F.dx * fw - F.dz * sw, wz = F.dz * fw + F.dx * sw; b.vx += (wx - b.vx) * e; b.vz += (wz - b.vz) * e; b.vy += (b.cl * (1 - .72 * sm(2.2, 4.5, b.t)) + Math.sin(b.p * 1.7) * .5 - b.vy) * e; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        const want = Math.atan2(b.vx, b.vz); let d = want - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); b.yaw += d * (1 - Math.exp(-dt * 6)); b.roll += (clamp(-d * 1.2, -.7, .7) - b.roll) * e;
        if (b.t < 11 && Math.hypot(b.x - me.x, b.z - me.z) < 190) live++; else b.st = 2;
      }
      if (F.up && F.t > 1 && !live) F.gone = 1;
    }
    this.L = this.L.filter(F => !F.gone); this.draw();
  }
  draw() {
    const q = this.q; for (const k in this.M) this.M[k].n = 0;
    for (const F of this.L) { const M = this.M[F.k], { K } = M; for (const b of F.B) {
      if (b.st == 2 || M.n >= MAX) continue; const s = K.s * b.s * (b.st ? 1 - sm(9.6, 11, b.t) : 1), i = M.n++; let a0 = 0, a1 = 0, open = 0, pit = 0, y = b.y + K.b * K.s * b.s * .74;
      if (b.st) { const gl = sm(3, 4.5, b.t) * sm(.1, .7, Math.sin(b.p * .9 + b.s * 40)) * (F.k == 'dove' ? .4 : 1), w = b.p * K.hz * 6.283 * (b.t < 1.4 ? 1.2 : 1); a0 = lerp(.1 + Math.sin(w) * .85, .16, gl); a1 = lerp(a0 * .5 + Math.sin(w - .9) * .8, .02, gl); open = sm(0, .16, b.t); pit = -.55 * (1 - sm(.3, 2, b.t)) - .1; }
      else pit = Math.max(0, Math.sin(b.p * 1.3 + b.s * 60) - .45) * 1.5; // 땅을 쫀다
      q.position.set(b.x, y, b.z); q.rotation.set(pit, b.yaw, b.roll); q.scale.setScalar(Math.max(.001, s)); q.updateMatrix(); M.m.setMatrixAt(i, q.matrix); M.f.setXYZ(i, a0, a1, open);
    } }
    for (const k in this.M) { const M = this.M[k]; if (M.n || M.m.count) { M.m.count = M.n; M.m.instanceMatrix.needsUpdate = M.f.needsUpdate = true; } }
  }
}
