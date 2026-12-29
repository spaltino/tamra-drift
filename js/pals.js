// 포세이돈의 돌고래 친구들: F를 누르면 20초 동안 돌고래 떼와 함께 시속 180km로 달리고, 마지막에 큰 파도를 타고 뛰어오른다. 다 쓰면 30초 쉰다
import * as T from 'three';
import { clamp, lerp, sm } from './map.js?v=329';
import { dolphin } from './props.js?v=329';
const ON = 20, REST = 30, TOP = 180, END = 3.6, UP = 1.3, H = 5.5, NR = 40;
// 자리: 옆으로, 앞뒤로, 박자
const SEAT = [[-3.5, 2.2, 0], [3.5, 1.2, .5], [-5.6, -2.4, .9], [5.8, -1.6, 1.4], [-8.2, 1.2, 1.75], [8.4, .4, .25]];
const WAVES = 'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
export class Pals {
  constructor(o) { this.o = o; this.$ = i => document.getElementById(i); this.on = this.cool = this.k = 0; this.R = []; this.u = { t: { value: 0 }, a: { value: 0 } }; }
  build() {
    const g = this.g = new T.Group(); this.o.S.add(g); this.D = SEAT.map(([b, a, u]) => { const m = dolphin(); m.visible = false; m.scale.setScalar(1.05); g.add(m); return { m, a, b, u, q: 0 }; });
    // 큰 파도: 가운데가 솟은 물의 언덕
    const q = new T.PlaneGeometry(36, 30, 36, 40).rotateX(-Math.PI / 2); this.w = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { t: this.u.t, k: { value: 0 } },
      vertexShader: `uniform float t,k;varying vec3 p;varying float c;${WAVES}void main(){p=position;float x=p.x/18.,z=p.z;c=exp(-pow((z+1.)/(z>-1.?4.6:8.5),2.))*pow(max(0.,1.-x*x),.8);p.y=c*${H.toFixed(1)}*k+(n(p.xz*.6+t*1.6)-.5)*.7*c*k-.35*(1.-c);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float t,k;varying vec3 p;varying float c;${WAVES}void main(){float f=n(p.xz*1.3+vec2(0.,t*3.))*.5+n(p.xz*3.4-vec2(0.,t*4.))*.32+n(p.xz*8.)*.18;vec3 w=mix(vec3(.02,.20,.30),vec3(.06,.50,.60),smoothstep(.1,.95,c));float s=smoothstep(.80,1.02,f*.8+c*.42)*.9;vec3 o=mix(w+f*.07,vec3(.95,.99,1.),s);gl_FragColor=vec4(o,smoothstep(.03,.22,c)*min(1.,k*2.)*.94);\n#include <colorspace_fragment>\n}` })); this.w.frustumCulled = false; this.w.visible = false; this.w.renderOrder = 3; g.add(this.w);
    // 땅 위에 깔리는 물길
    const b = new T.BufferGeometry(), I = []; for (let i = 0; i < NR - 1; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; I.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } b.setIndex(I); b.setAttribute('position', new T.BufferAttribute(new Float32Array(NR * 15), 3)); b.setAttribute('k', new T.BufferAttribute(new Float32Array(NR * 10), 2));
    this.r = new T.Mesh(b, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.u, vertexShader: 'attribute vec2 k;varying vec2 u;varying vec3 w;void main(){u=k;w=position;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;vec4 n=projectionMatrix*vec4(v.xyz-normalize(v.xyz)*.5,1.);gl_Position.z=n.z/n.w*gl_Position.w;}', fragmentShader: `varying vec2 u;varying vec3 w;uniform float t,a;${WAVES}void main(){float f=n(w.xz*1.1+t*1.2)*.55+n(w.xz*3.1-t*1.7)*.45,e=abs(u.x)+(n(w.xz*.9+t)-.5)*.3;vec3 c=mix(vec3(.03,.36,.50),vec3(.16,.72,.80),f);c=mix(c,vec3(.95,.99,1.),max(smoothstep(.72,.9,e)*.85,smoothstep(.70,.86,f)*.7));gl_FragColor=vec4(c,(1.-smoothstep(.9,1.,e))*u.y*a*.84);\n#include <colorspace_fragment>\n}` })); this.r.frustumCulled = false; this.r.visible = false; this.r.renderOrder = 2; g.add(this.r);
  }
  reset(me) { this.stop(1); this.cool = 0; if (me.c.boat && !this.g) this.build(); this.ui(); }
  stop(now) { if (this.on > 0) this.cool = REST; this.on = 0; this.fin = this.jump = null; const m = this.o.me; if (m) m.leap = m.leapP = 0; if (now && this.g) { this.k = 0; this.R = []; this.w.visible = this.r.visible = false; for (const d of this.D) d.m.visible = false; } this.ui(); }
  top(c, base) { return this.on > 0 && c.boat ? TOP : base; }
  press() {
    const { toast, sound, me } = this.o; if (this.on > 0) return toast(`돌고래 친구들과 달리는 중이에요! ${Math.ceil(this.on)}초 남았어요`, 1.6);
    if (this.cool > 0) return toast(`돌고래들이 쉬고 있어요. ${Math.ceil(this.cool)}초 뒤에 다시 만나요`, 2);
    this.on = ON; this.tj = 1.6; this.R = []; sound.splash(.45); [2300, 2900, 2500, 3200].forEach((f, i) => sound.note(f, .09, .1 + i * .09, 'sine', .05)); toast(me.wet ? '돌고래 친구들이 왔어요! 함께 달려요' : '푸른 물길이 열렸어요! 바다로 달려가요', 2.6); this.ui();
  }
  burst(x, y, z, n, v) { const { wake } = this.o; for (let i = 0; i < n; i++) wake.drop(x + (Math.random() - .5) * v, Math.max(.25, y + .2), z + (Math.random() - .5) * v, (Math.random() - .5) * v * 1.7, 1.2 + Math.random() * v * 1.1, (Math.random() - .5) * v * 1.7, .3 + Math.random() * .6, .75); }
  base(x, z) { const { C } = this.o; return Math.max(0, C.ground(x, z)); }
  step(dt) {
    const { me, G, toast, sound, roofed } = this.o; if (!this.g) return; const run = G.mode == 'drive' && me?.c.boat; if (!run) { if (this.on > 0 || this.k > 0) this.stop(1); return; }
    this.u.t.value = (this.u.t.value + dt) % 1000; const V = Math.abs(me.v), s = Math.sin(me.yaw), c = Math.cos(me.yaw);
    if (this.on > 0) {
      this.on -= dt; if (this.on < END && !this.fin && !this.jump && this.on > END - .5 && !roofed(me.x, me.z)) { this.fin = { t: 0, land: !me.wet }; toast('우와, 큰 파도예요! 꽉 잡아요!', 1.1); sound.splash(.35); }
      if (this.on <= 0 && !this.fin) { this.stop(); toast('돌고래 친구들, 고마워! 30초 뒤에 또 불러요', 2.4); } else if (this.on <= 0) this.on = .01;
    } else if (this.cool > 0) { this.cool -= dt; if (this.cool <= 0) { this.cool = 0; toast('돌고래 친구들 준비 완료!', 1.8); sound.pick(3); } }
    this.k = lerp(this.k, this.on > 0 ? 1 : 0, 1 - Math.exp(-dt * 3)); if (this.k < .01 && !this.on) this.k = 0; this.u.a.value = this.k;
    // 차의 점프: 바다에서는 작게 여러 번, 마지막은 큰 파도를 타고
    let y = 0, p = 0; if (this.fin) {
      const f = this.fin; f.t += dt; const W = this.w; if (f.t < UP) { const k = sm(0, UP, f.t); y = H * k * .96; p = .30 * Math.sin(k * Math.PI * .9); f.x = me.x; f.z = me.z; f.yaw = me.yaw; f.k = k; if (Math.random() < dt * 50) this.burst(me.x + (Math.random() - .5) * 12, y, me.z + (Math.random() - .5) * 12, 2, 2); }
      else { const T1 = END - UP - .3, q = Math.min(1, (f.t - UP) / T1); y = H * .96 * (1 - q) + 4 * 9 * q * (1 - q); p = lerp(.34, -.36, q); if (!f.go) { f.go = 1; sound.hop(3); G.shake = Math.max(G.shake || 0, .4); } f.x += Math.sin(f.yaw) * V * .45 * dt; f.z += Math.cos(f.yaw) * V * .45 * dt; f.k = 1 - sm(.15, 1, q); if (q >= 1) { y = p = 0; this.fin = null; this.on = 0; this.cool = REST; W.visible = false; G.shake = 1; sound.splash(.7); this.burst(me.x, this.base(me.x, me.z), me.z, 60, 6); toast(me.wet ? '첨벙! 최고의 점프였어요' : '쿵! 멋지게 내려앉았어요', 2.2); } }
      if (this.fin) { W.visible = true; W.position.set(f.x, this.base(f.x, f.z) - .1, f.z); W.rotation.y = f.yaw; W.scale.set(f.land ? .42 : 1, 1, f.land ? .8 : 1); W.material.uniforms.k.value = f.k; }
    } else if (this.jump) { const j = this.jump; j.t += dt / 1.05; if (j.t >= 1) { this.jump = null; this.tj = 2.1; sound.splash(.22); this.burst(me.x, .1, me.z, 26, 3.4); } else { y = 4 * j.h * j.t * (1 - j.t); p = .27 * (1 - 2 * j.t); } }
    else if (this.on > END + 1.2 && me.wet && V > 7 && (this.tj -= dt) < 0) { this.jump = { t: 0, h: clamp(V / 14, 1.5, 3) }; this.burst(me.x, .1, me.z, 16, 2.6); }
    me.leap = y; me.leapP = p;
    // 돌고래: 물 위에서는 여섯, 땅의 물길에서는 넷이 차 옆에서 번갈아 뛴다
    const T0 = 2.3, air = 1.2; this.D.forEach((o, i) => { const land = !me.wet, b = land ? Math.sign(o.b) * (i < 2 ? 2.9 : 3.5) : o.b, a = o.a + (land && i > 1 ? -3 : 0), big = this.fin && this.fin.t > UP * .6, t = (G.t + o.u) % T0, k = t / air; if (t < dt * 1.5 || o.up === undefined) o.up = this.on > 0 && V > 2 && !(land && i > 3) ? 1 : 0; const show = o.up && t < air; o.m.visible = !!show; if (!show) { o.q = 0; return; }
      const x = me.x + s * a - c * b, z = me.z + c * a + s * b, g = this.base(x, z), h = big ? 6.5 : land ? 2.3 : 3.1; o.m.position.set(x, g - 1 + Math.sin(k * Math.PI) * (h + 1), z); o.m.rotation.set(-Math.cos(k * Math.PI) * .85, me.yaw, Math.sin(k * 6.28) * .2 * Math.sign(b), 'YXZ'); const q = k < .16 ? 1 : k > .88 ? 2 : 0; if (q && o.q != q) this.burst(x, g, z, 10, 2.2); if (q) o.q = q; });
    this.road(me, s, c); this.ui();
  }
  road(me, s, c) { // 달린 자리에 물길을 이어 붙인다
    const L = this.R, F = 5; if (this.on > 0 && !me.wet) { const x = me.x + s * F, z = me.z + c * F, h = L[0]; if (!h || Math.hypot(h.x - x, h.z - z) > 1.3) { const P = [-1, -.5, 0, .5, 1].map(j => { const X = x - c * j * 4.6, Z = z + s * j * 4.6; return [X, this.base(X, Z) + .1, Z]; }); L.unshift({ x, z, P }); if (L.length > NR) L.pop(); } } else if (L.length && this.k < .02 || me.wet && L.length) L.pop();
    const on = L.length > 2 && this.k > 0; this.r.visible = on; if (!on) return; const A = this.r.geometry.attributes.position, K = this.r.geometry.attributes.k, n = L.length; for (let i = 0; i < NR; i++) { const q = L[Math.min(i, n - 1)], f = i >= n ? 0 : Math.min(1, i / 2.5) * (1 - sm(n * .45, n - 1, i)); q.P.forEach((e, j) => { A.setXYZ(i * 5 + j, e[0], e[1], e[2]); K.setXY(i * 5 + j, j / 2 - 1, f); }); } A.needsUpdate = K.needsUpdate = true;
  }
  ui() { const s = this.on > 0 ? 'on' : this.cool > 0 ? 'cool' : '', w = this.on > 0 ? `${Math.ceil(this.on)}초 남음` : this.cool > 0 ? `${Math.ceil(this.cool)}초 뒤` : '돌고래', v = this.on > 0 ? this.on / ON : this.cool > 0 ? 1 - this.cool / REST : 1, b = this.$('pal'), q = Math.round(v * 100); if (this.us != s) b.dataset.s = this.us = s; if (this.uw != w) this.$('palT').textContent = this.uw = w; if (this.uq != q) { this.uq = q; b.style.setProperty('--q', q + '%'); } }
}
