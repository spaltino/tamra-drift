// 밤 풍경: 가로등, 전조등, 지나가는 차의 불빛, 폭포 조명. 가까운 불빛 몇 개만 골라 화면 마무리 단계에서 한꺼번에 비춘다
import * as T from 'three';
import { NIGHT } from './sky.js?v=348';
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LAMP = [1, .70, .36], HEAD = [1, .93, .80], TAIL = [1, .07, .03], CAP = 140;
export class Night {
  constructor(o) {
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); /* 지도와 차는 바뀌므로 그때그때 읽는다 */ this.on = 0; this.near = []; this.wait = 0; this.n = this.post.NL; const g = this.geo = new T.BufferGeometry(), mk = k => { const a = new T.BufferAttribute(new Float32Array(CAP * k), k); a.setUsage(T.DynamicDrawUsage); return a; };
    g.setAttribute('position', this.P = mk(3)); g.setAttribute('c', this.K = mk(3)); g.setAttribute('s', this.Z = mk(1));
    // 불빛 둘레의 번짐. 투명도 자리(젖은 정도)는 건드리지 않는다
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { h: { value: 400 } }, vertexShader: 'attribute vec3 c;attribute float s;uniform float h;varying vec3 k;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float z=max(-p.z,.5);gl_PointSize=clamp(h*s/z,2.,h*.22);k=c*exp(-z*.0045);}', fragmentShader: 'varying vec3 k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(1.-d,0.);gl_FragColor=vec4(k*(pow(a,4.5)*.42+smoothstep(.17,.05,d)*2.4),1.);}' }));
    this.m.frustumCulled = false; this.m.renderOrder = 8; this.m.visible = false; this.S.add(this.m);
  }
  // 켜고 끄기. 간판과 창문도 함께 바뀐다
  set(on, W) {
    this.on = on ? 1 : 0; NIGHT.value = this.on; this.m.visible = !!on; this.wait = 0; this.near = []; this.post.U.sunC.value.set(...(on ? [.30, .40, .62] : [1, .72, .42]));
    if (W.B?.sign) W.B.sign.emissiveIntensity = on ? 1.15 : .12; if (W.bm) W.bm.visible = !on; if (W.motes) W.motes.visible = !on; this.lamps?.(on ? 3 : .45);
  }
  // 둘레의 가로등과 주유소, 폭포를 모은다
  gather(x, z, W, C) {
    const L = this.near = []; for (const c of W.ch?.values() || []) if (c.ok && c.la) for (const l of c.la) if (Math.abs(l[0] - x) < 260 && Math.abs(l[2] - z) < 260) L.push([l[0], l[1], l[2], 15, LAMP, 1.5, 2.6]);
    for (const p of C.fuels || []) if (Math.abs(p.ax - x) < 200 && Math.abs(p.az - z) < 200) L.push([p.ax, C.ground(p.ax, p.az) + 4.4, p.az, 15, [.92, .96, 1], 1.5, 1.6]);
    if (W.fallAt) for (const [px, py, pz, c] of W.fallAt) if (Math.abs(px - x) < 260 && Math.abs(pz - z) < 260) L.push([px, py, pz, 17, c, 2.2, 0]);
  }
  step(dt) {
    if (!this.on) return; const { me, C, W, traffic, cam, post } = this, U = post.U; const X = me ? me.x : cam.position.x, Z = me ? me.z : cam.position.z, yw = me ? me.yaw : 0, fx = Math.sin(yw), fz = Math.cos(yw);
    if ((this.wait -= dt) <= 0) { this.wait = .4; this.gather(X, Z, W, C); }
    let n = 0; const put = (x, y, z, c, k, s) => { if (n >= CAP) return; this.P.setXYZ(n, x, y, z); this.K.setXYZ(n, c[0] * k, c[1] * k, c[2] * k); this.Z.setX(n++, s); }, L = [];
    for (const l of this.near) { if (l[6]) put(l[0], l[1], l[2], l[4], 1.5, l[6]); L.push([Math.hypot(l[0] - X - fx * 14, l[2] - Z - fz * 14), l[0], l[1], l[2], l[3], l[4], l[5]]); }
    const pair = (g, len, hw) => { const p = g.position, y = g.rotation.y, a = Math.sin(y), b = Math.cos(y), to = (cam.position.x - p.x) * a + (cam.position.z - p.z) * b, f = to > 0 ? 1 : -1, c = f > 0 ? HEAD : TAIL, e = len / 2 + .04; for (const s of [-1, 1]) put(p.x + a * e * f + b * s * hw, p.y + .72, p.z + b * e * f - a * s * hw, c, f > 0 ? 2.2 : .9, f > 0 ? 1.7 : .9); return [f, p.x + a * e * f, p.y + .75, p.z + b * e * f, c, Math.hypot(p.x - X, p.z - Z)]; };
    for (const t of traffic || []) { if (!t.g.visible) continue; const s = t.g.userData.spec || {}, q = pair(t.g, s.L || 4.2, (s.hw || .85) * .74); if (q && q[5] < 120) L.push([q[5] * (q[0] > 0 ? .8 : 1.1), q[1], q[2], q[3], q[0] > 0 ? 9 : 5, q[4], q[0] > 0 ? 1.2 : .5]); }
    this.geo.setDrawRange(0, n); for (const a of [this.P, this.K, this.Z]) a.needsUpdate = true; this.m.material.uniforms.h.value = this.R.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360));
    // 가까운 것부터 고르고, 끝자락은 서서히 줄여 갑자기 켜지거나 꺼지지 않는다
    L.sort((a, b) => a[0] - b[0]); const N = this.n, D = L[N]?.[0] ?? 1e4; for (let i = 0; i < N; i++) { const l = L[i], v = U.nl.value[i], c = U.nc.value[i]; if (!l) { v.set(0, -999, 0, 1); c.setRGB(0, 0, 0); continue; } const k = l[6] * (1 - sm(D * .72, D, l[0])); v.set(l[1], l[2], l[3], l[4]); c.setRGB(l[5][0] * k, l[5][1] * k, l[5][2] * k); }
    if (me) { const e = me.c.L / 2 - .1, p = me.g.position; U.hp.value.set(p.x + fx * e, p.y + .75, p.z + fz * e, 1); U.hd.value.set(fx, -Math.sin(me.g.rotation.x || 0) - .02, fz); } else U.hp.value.w = 0;
  }
}
