// 바퀴에서 튀는 눈, 흙, 모래와 눈길에 눌린 바퀴 자국
import * as T from 'three';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, rnd = a => (Math.random() - .5) * a;
const COL = { snow: [[.90, .94, 1], [.80, .87, .97]], sand: [[.86, .76, .58], [.74, .63, .45]], soil: [[.56, .43, .29], [.26, .19, .13]] }; // [가루, 덩이]
const BEACH = 7;
export class Spray {
  constructor(S, lo) {
    const N = this.N = lo ? 220 : 480, g = new T.BufferGeometry(), at = (n, k) => { const a = new T.BufferAttribute(new Float32Array(N * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a.array; }; this.rate = lo ? 34 : 74;
    this.P = at('position', 3); this.K = at('k', 3); this.C = at('c', 3); this.L = Array.from({ length: N }, () => ({ l: 0 })); this.i = 0; this.acc = 0;
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 700 } }, vertexShader: 'attribute vec3 k,c;varying float a,s;varying vec3 q;uniform float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);q=c;s=k.z;a=k.x*smoothstep(1.4,4.,-p.z);gl_Position=projectionMatrix*p;vec4 f=projectionMatrix*vec4(p.xy,min(p.z+k.y*.9,-.3),1.);gl_Position.z=f.z/f.w*gl_Position.w;gl_PointSize=a<.004?0.:min(220.,k.y*h/max(.5,-p.z));}',
      fragmentShader: 'varying float a,s;varying vec3 q;void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.,o;if(s>1.){o=a*smoothstep(1.,.35,d+.10*sin(atan(p.y,p.x)*2.+s*40.));}else{float w=sin(p.x*9.+s*20.)*sin(p.y*8.+s*31.)*.3;o=a*smoothstep(1.,.05,d+w)*smoothstep(1.,.6,d);}if(o<.004)discard;gl_FragColor=vec4(q*(s>1.?1.:mix(.86,1.06,clamp(.5-p.y,0.,1.))),o);}' }));
    this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 4; S.add(this.m);
    // 눈길 자국: 바퀴마다 네모를 이어 붙인다. 오래된 것부터 다시 쓰고, 흐려지는 것은 그림 단계에서 계산한다
    const M = this.M = lo ? 420 : 900, q = new T.BufferGeometry(), ix = new Uint32Array(M * 6), id = new Float32Array(M * 4), side = new Float32Array(M * 4); this.V = new Float32Array(M * 12); this.U = new Float32Array(M * 8);
    for (let j = 0; j < M; j++) { const o = j * 4; ix.set([o, o + 1, o + 2, o + 2, o + 1, o + 3], j * 6); id.fill(j, o, o + 4); side.set([-1, 1, -1, 1], o); }
    q.setIndex(new T.BufferAttribute(ix, 1)); for (const [n, a, k] of [['position', this.V, 3], ['u', this.U, 2]]) { const b = new T.BufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); q.setAttribute(n, b); } q.setAttribute('id', new T.BufferAttribute(id, 1)); q.setAttribute('e', new T.BufferAttribute(side, 1));
    this.un = { hd: { value: 0 }, M: { value: M } };
    this.k = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -9, uniforms: this.un, vertexShader: 'attribute vec2 u;attribute float id,e;varying vec2 w;varying float x,o,z,sl;uniform float hd,M;void main(){float g=mod(hd-id+M,M)/M;o=min(u.y,1.)*(1.-smoothstep(.55,.98,g));sl=max(0.,u.y-1.);w=vec2(e,u.x);x=e;vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',
      // 가운데는 눌려 어둡고, 양옆은 밀려난 눈이 밝게 선다. 무늬는 멀어지면 사라진다
      fragmentShader: 'varying vec2 w;varying float x,o,z,sl;float h(float n){return fract(sin(n*91.7)*4375.5);}void main(){if(o<.01)discard;float a=abs(x),f=fract(w.y*2.6),i=floor(w.y*2.6),j=(mix(h(i),h(i+1.),f*f*(3.-2.*f))-.5)*.26,in_=1.-smoothstep(.46,.74,a+j),rim=smoothstep(.58,.74,a+j)*(1.-smoothstep(.76,1.,a+j)),n=1.-smoothstep(12.,34.,z);float t=abs(fract(w.y*3.4+a*.9)-.5)*2.,tr=mix(smoothstep(.35,.6,t),.45+.4*h(floor(a*9.)+3.),sl)*n;vec3 c=mix(vec3(.045,.055,.075),vec3(.62,.67,.76),rim);float k=in_*(.40+.24*tr)+rim*.22*n*h(i+7.);gl_FragColor=vec4(c,k*o);}' }));
    this.k.frustumCulled = false; this.k.visible = false; this.k.renderOrder = 1; this.j = 0; this.n = 0; this.old = null; this.run = 0; S.add(this.k);
  }
  clear() { for (const o of this.L) o.l = 0; this.K.fill(0); this.U.fill(0); this.k.geometry.attributes.u.clearUpdateRanges(); this.k.geometry.attributes.u.needsUpdate = true; this.old = null; this.m.visible = this.k.visible = false; }
  // 바퀴 밑이 무엇인가
  under(me, C, W) { if (C.isl && W.se == 'snow') return 'snow'; if (me.off < .35) return ''; const y = C.ground(me.x, me.z); return y < 2.8 && (C.isl ? W.sand(me.x, me.z) || C.cov(me.x, me.z) == BEACH : y < 2.2) ? 'sand' : 'soil'; }
  step(dt, me, C, W, drive) {
    const v = me ? Math.abs(me.v) : 0, land = drive && me && !me.alt && !me.sky && !me.wet, kind = land ? this.under(me, C, W) : ''; this.kind = kind; if (me) me.snow = kind == 'snow';
    if (land && kind && v > 3) {
      // 길 위 눈은 옅게, 길을 벗어나거나 미끄러지거나 세게 밟으면 많이
      const f = kind == 'snow' ? clamp(.52 + .4 * me.off + .5 * sm(.3, 1.5, me.slip)) : .55 + .45 * sm(.3, 1.5, me.slip), sp = sm(3, 24, v), s = Math.sin(me.yaw), c = Math.cos(me.yaw), sc = me.sc, hw = me.c.hw * .86 * sc, z = me.c.wz[1] * sc - .25 * sc, d = Math.sign(me.v), pal = COL[kind];
      this.acc += dt * this.rate * f * (.35 + .65 * sp); while (this.acc > 1) { this.acc--;
        for (const e of [-1, 1]) for (const chip of [0, 1, 1]) { const o = L_(this), b = Math.random() * dt, q = pal[chip], g = .92 + Math.random() * .14; Object.assign(o, { l: 1, chip, d: chip ? .55 + Math.random() * .3 : .7 + Math.random() * .6, x: me.x + s * (z - me.v * b) - c * e * hw + rnd(.2), y: me.y + .12 * sc, z: me.z + c * (z - me.v * b) + s * e * hw + rnd(.2),
          vx: s * me.v * (chip ? .42 : .30) - s * d * chip * 1.5 - c * e * (.5 + Math.random() * (chip ? 1.5 : 1)) - c * me.lat * .5 + rnd(.8), vy: chip ? 1.5 + Math.random() * (1.4 + 2.2 * sp) : .5 + Math.random() * (.6 + .9 * sp), vz: c * me.v * (chip ? .42 : .30) - c * d * chip * 1.5 + s * e * (.5 + Math.random() * (chip ? 1.5 : 1)) + s * me.lat * .5 + rnd(.8),
          a: chip ? .85 : (.30 + .30 * f) * (.45 + .55 * sp), r: (chip ? .025 + Math.random() ** 2 * .075 : .6 + Math.random() * .6) * Math.min(sc, 2.2), s: chip * 1.01 + Math.random() * .98, q: [q[0] * g, q[1] * g, q[2] * g] }); } }
      this.m.visible = true;
    }
    if (this.m.visible) { const { P, K } = this; let n = 0; this.L.forEach((o, i) => { if (o.l > 0) { n++; o.l -= dt / o.d; if (o.chip) o.vy -= 9.5 * dt; else { const e = Math.exp(-dt * 1.8); o.vx *= e; o.vz *= e; o.vy *= e; } o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const t = 1 - Math.max(0, o.l); P[i * 3] = o.x; P[i * 3 + 1] = o.y; P[i * 3 + 2] = o.z; K[i * 3] = o.chip ? o.a * Math.min(1, o.l * 4) : o.a * Math.min(1, t * 8) * (1 - t) ** 1.2; K[i * 3 + 1] = o.chip ? o.r : o.r * (.7 + 2.6 * Math.sqrt(t)); K[i * 3 + 2] = o.s; this.C.set(o.q, i * 3); } else K[i * 3] = 0; }); const g = this.m.geometry.attributes; g.position.needsUpdate = g.k.needsUpdate = g.c.needsUpdate = true; if (!n) this.m.visible = false; }
    if (kind == 'snow') this.track(me, C); else this.old = null;
  }
  track(me, C) {
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw), z = me.c.wz[1] * me.sc, hw = me.c.hw * .84 * me.sc, w = [-1, 1].map(e => [me.x + s * z - c * e * hw, me.z + c * z + s * e * hw]), O = this.old; if (!O) { this.old = { w, E: null }; return; }
    const dx = w[0][0] - O.w[0][0], dz = w[0][1] - O.w[0][1], D = Math.hypot(dx, dz); if (D < .5 + Math.min(.5, Math.abs(me.v) * .018)) return; if (D > 5) { this.old = { w, E: null }; return; }
    // 옆으로 미끄러지면 자국이 넓어진다
    const W = (.19 + .16 * sm(.3, 1.5, me.slip)) * me.sc, nx = dz / D * W, nz = -dx / D * W, y = (a, b) => C.ground(a, b) + .03, E = w.map(([a, b]) => [[a - nx, b - nz], [a + nx, b + nz]].map(([a, b]) => [a, y(a, b), b])), sl = 1 + sm(.3, 1.3, me.slip), u0 = this.run, u1 = this.run += D, A = this.k.geometry.attributes;
    if (O.E) { for (const e of [0, 1]) { const j = this.j = (this.j + 1) % this.M; this.V.set([...O.E[e][0], ...O.E[e][1], ...E[e][0], ...E[e][1]], j * 12); this.U.set([u0, O.sl || sl, u0, O.sl || sl, u1, sl, u1, sl], j * 8); A.position.addUpdateRange(j * 12, 12); A.u.addUpdateRange(j * 8, 8); } A.position.needsUpdate = A.u.needsUpdate = true; this.un.hd.value = this.j; this.k.visible = true; }
    if (this.run > 900) this.run -= 900; this.old = { w, E, sl };
  }
}
const L_ = t => t.L[t.i = (t.i + 1) % t.N];
