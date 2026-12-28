// 드리프트: 앞머리가 먼저 꺾이고, 차는 옆으로 미끄러지며 돈다. 놓으면 꺾은 쪽으로 다시 붙어 나간다
import * as T from 'three';
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// b: 차 앞머리가 실제로 가는 방향보다 오른쪽으로 꺾인 각도
export function slide(m, i, dt, grip) {
  const on = i.hand && m.v > 5, S = Math.hypot(m.v, m.lat); m.dr ||= 0; m.ds ||= 0;
  if (!on && m.dr < .02 || m.v < 2.5) { m.dr = m.ds = m.db = 0; return false; }
  m.dr = lerp(m.dr, on ? 1 : 0, 1 - Math.exp(-dt * (on ? 10 : 3.4))); m.ds = lerp(m.ds, i.steer, 1 - Math.exp(-dt * 11));
  const b = Math.atan2(-m.lat, m.v); let n, w;
  if (on) { n = lerp(b, m.ds * lerp(.86, .5, sm(16, 60, S)), 1 - Math.exp(-dt * 5.4)); w = m.ds * Math.min(1.9, grip * 1.8 / S); m.yaw -= n - b + w * dt; m.yr = w + (n - b) / dt; }
  else { n = b * Math.exp(-dt * 4.4); w = m.ds * Math.min(1.1, grip * 1.1 / S); m.yaw -= w * dt; m.yr = w; }
  m.v = S * Math.cos(n); m.lat = -S * Math.sin(n); m.db = n; m.slip = Math.abs(m.lat) / 5; m.st = lerp(m.st, -n * .7 * m.dr + m.ds * .12, 1 - Math.exp(-dt * 12)); return true;
}
// ---------- 타이어 연기와 바퀴 자국 ----------
export class Tyre {
  constructor(S, lo) {
    const N = this.N = lo ? 150 : 280, g = new T.BufferGeometry(); this.rate = lo ? 46 : 84; this.P = new Float32Array(N * 3); this.K = new Float32Array(N * 3); g.setAttribute('position', new T.BufferAttribute(this.P, 3)); g.setAttribute('k', new T.BufferAttribute(this.K, 3));
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 700 } }, vertexShader: 'attribute vec3 k;varying float a,s;uniform float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);a=k.x*smoothstep(2.5,8.5,-p.z);s=k.z;gl_Position=projectionMatrix*p;gl_PointSize=a<.004?0.:k.y*h/max(.5,-p.z);}', fragmentShader: 'varying float a,s;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.,w=sin(q.x*9.+s*20.)*sin(q.y*8.+s*31.)*.34;float o=a*smoothstep(1.,.12,d+w)*smoothstep(1.,.62,d);if(o<.004)discard;gl_FragColor=vec4(mix(vec3(.80,.81,.82),vec3(.97),clamp(.5-q.y*1.3,0.,1.)),o);}' }));
    this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 4; this.L = Array.from({ length: N }, () => ({ l: 0 })); this.i = 0; this.acc = 0; S.add(this.m);
    // 자국: 뒷바퀴 둘이 남기는 띠
    const M = this.M = lo ? 170 : 300, q = new T.BufferGeometry(), ix = []; this.V = new Float32Array(M * 2 * 4 * 3); this.A = new Float32Array(M * 2 * 4); for (let j = 0; j < M * 2; j++) { const o = j * 4; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } q.setIndex(ix); q.setAttribute('position', new T.BufferAttribute(this.V, 3)); q.setAttribute('a', new T.BufferAttribute(this.A, 1));
    this.k = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute float a;varying float o;void main(){o=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float o;void main(){if(o<.01)discard;gl_FragColor=vec4(.035,.035,.04,o);}' })); this.k.frustumCulled = false; this.k.visible = false; this.k.renderOrder = 2; this.life = new Float32Array(M * 2); this.j = 0; this.old = null; S.add(this.k);
  }
  clear() { for (const o of this.L) o.l = 0; this.life.fill(0); this.A.fill(0); this.K.fill(0); this.old = null; this.m.visible = this.k.visible = false; }
  step(dt, me, C, drive) {
    const on = drive && me && me.dr > .25 && !me.alt && !me.wet && me.slip > .35 && me.v > 4, L = this.L, P = this.P, K = this.K;
    if (on) {
      const s = Math.sin(me.yaw), c = Math.cos(me.yaw), z = (me.c.wz ? me.c.wz[1] : -1.3) * me.sc, hw = me.c.hw * .86 * me.sc, W = [-1, 1].map(e => [me.x + s * z - c * e * hw, me.z + c * z + s * e * hw]), f = sm(.35, 1.6, me.slip), vx = s * me.v - c * me.lat, vz = c * me.v + s * me.lat;
      this.acc += dt * this.rate * (.45 + .55 * f); while (this.acc > 1) { this.acc--; for (const [x, w] of W) { const o = L[this.i = (this.i + 1) % this.N], b = Math.random() * dt; Object.assign(o, { l: 1, d: 1.1 + Math.random() * .7, x: x - vx * b + (Math.random() - .5) * .4, y: me.y + .2, z: w - vz * b + (Math.random() - .5) * .4, vx: vx * .16 + (Math.random() - .5) * 3.2, vy: .7 + Math.random() * 1.1, vz: vz * .16 + (Math.random() - .5) * 3.2, a: (.30 + .30 * f) * (me.off > .5 ? .7 : 1), s: Math.random(), r: .8 + Math.random() * .5 }); } }
      this.m.visible = true;
      if (me.off < .6 && !me.snow) { const h = .13 * me.sc, l = Math.hypot(vx, vz) || 1, nx = vz / l * h, nz = -vx / l * h, E = W.map(([x, w]) => [[x - nx, w - nz], [x + nx, w + nz]].map(([a, b]) => [a, C.ground(a, b) + .035, b])), O = this.old, D = O && Math.hypot(W[0][0] - O.w[0], W[0][1] - O.w[1]);
        if (!O || D > 4) this.old = { w: W[0], E }; else if (D > .45) { for (const e of [0, 1]) { const j = this.j = (this.j + 1) % (this.M * 2); this.V.set([...O.E[e][0], ...O.E[e][1], ...E[e][0], ...E[e][1]], j * 12); this.life[j] = 9 * (.5 + .5 * f); } this.old = { w: W[0], E }; this.k.geometry.attributes.position.needsUpdate = true; this.k.visible = true; } } else this.old = null;
    } else this.old = null;
    if (this.m.visible) { let n = 0; L.forEach((o, i) => { if (o.l > 0) { n++; o.l -= dt / o.d; const e = Math.exp(-dt * 1.6); o.vx *= e; o.vz *= e; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const t = 1 - Math.max(0, o.l); P[i * 3] = o.x; P[i * 3 + 1] = o.y; P[i * 3 + 2] = o.z; K[i * 3] = Math.min(1, t * 9) * (1 - t) ** 1.3 * o.a; K[i * 3 + 1] = (.9 + Math.sqrt(t) * 3.6) * o.r; K[i * 3 + 2] = o.s; } else K[i * 3] = 0; }); const g = this.m.geometry.attributes; g.position.needsUpdate = g.k.needsUpdate = true; if (!n) this.m.visible = false; }
    if (this.k.visible) { let n = 0; for (let j = 0; j < this.life.length; j++) if (this.life[j] > 0) { n++; this.life[j] -= dt; this.A.fill(clamp(this.life[j] / 4, 0, 1) * .62, j * 4, j * 4 + 4); } this.k.geometry.attributes.a.needsUpdate = true; if (!n) this.k.visible = false; }
  }
}
