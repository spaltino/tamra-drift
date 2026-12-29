// 벽뚫고퓨처의 거대화: F를 누르면 15초 동안 3배로 커지고 무지개색으로 빛난다. 다 쓰면 30초 쉰다
import * as T from 'three';
const ON = 15, REST = 30, BIG = 3, lerp = (a, b, k) => a + (b - a) * k;
const HUE = 'vec3 hue(float h){vec3 c=clamp(abs(fract(h+vec3(0.,.6667,.3333))*6.-3.)-1.,0.,1.);return c*c*(3.-2.*c);}';
export class Giant {
  constructor(o) { this.o = o; this.$ = i => document.getElementById(i); this.u = { gT: { value: 0 }, gK: { value: 0 } }; this.on = this.cool = 0; this.s = 1; this.k = 0; }
  // 차체에 무지개 빛을 입힌다. 처음부터 넣어 두어 켤 때 멈칫하지 않는다
  dye(g) {
    for (const m of g.userData.glow) { const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.customProgramCacheKey = () => key.call(m) + 'giant'; m.onBeforeCompile = s => { was.call(m, s);
      Object.assign(s.uniforms, this.u); s.vertexShader = 'varying vec3 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;');
      s.fragmentShader = 'varying vec3 vG;uniform float gT,gK;' + HUE + '\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{vec3 r=hue(vG.z*.2+vG.y*.24+vG.x*.07-gT*.55);float e=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);diffuseColor.rgb=mix(diffuseColor.rgb,r*.3,gK*.92);totalEmissiveRadiance+=(r*.72+r*e*1.3+e*.08)*gK;}');
    }; m.customProgramCacheKey = () => 'giant' + (m.isMeshPhysicalMaterial ? 1 : 0); m.needsUpdate = true; }
    // 바닥에 비치는 빛과 반짝이
    const q = this.q = new T.Group(), add = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: this.u };
    const f = new T.Mesh(new T.PlaneGeometry(6.4, 8.6).rotateX(-Math.PI / 2), new T.ShaderMaterial({ ...add, vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;vec4 n=projectionMatrix*vec4(v.xyz-normalize(v.xyz)*1.6,1.);gl_Position.z=n.z/n.w*gl_Position.w;}', fragmentShader: `varying vec2 p;uniform float gT,gK;${HUE}void main(){float a=1.-smoothstep(.35,1.,length(p));gl_FragColor=vec4(hue(atan(p.y,p.x)/6.2832+gT*.4)*.8,a*gK*.7);}` })); f.position.y = .05; f.renderOrder = 5;
    const N = 46, P = new Float32Array(N * 3), R = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const a = Math.random() * 6.28; P.set([Math.cos(a) * (1.5 + Math.random() * .8), .2 + Math.random() * 2.3, Math.sin(a) * (2.4 + Math.random())], i * 3); R.set([Math.random(), .6 + Math.random() * .8], i * 2); }
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(P, 3)); b.setAttribute('r', new T.BufferAttribute(R, 2));
    const s = new T.Points(b, new T.ShaderMaterial({ ...add, vertexShader: 'attribute vec2 r;uniform float gT,gK;varying float a,h;void main(){float t=fract(r.x+gT*.45*r.y);h=r.x*3.+gT*.3;a=sin(t*3.1416)*gK;vec4 v=modelViewMatrix*vec4(position+vec3(0.,t*.9,0.),1.);gl_Position=projectionMatrix*v;gl_PointSize=min(46.,(300.+260.*r.y)/max(1.,-v.z))*a;}', fragmentShader: `varying float a,h;${HUE}void main(){vec2 p=abs(gl_PointCoord*2.-1.);float d=max(0.,1.-(sqrt(p.x)+sqrt(p.y)));gl_FragColor=vec4(mix(hue(h),vec3(1.),.45)*3.,min(1.,d*2.4)*a);}` })); s.frustumCulled = f.frustumCulled = false; s.renderOrder = 6;
    q.add(f, s); q.visible = false; g.add(q); this.car = g;
  }
  reset(me) { this.on = this.cool = this.k = 0; this.s = 1; if (me.c.dozer && !this.car) this.dye(me.g); this.show(); this.ui(); }
  shrink() { if (this.on > 0) { this.on = 0; this.cool = REST; } this.s = 1; this.k = 0; this.show(); this.ui(); } // 바로 원래 크기로
  press() {
    const { toast, sound, G, roofed, me } = this.o; if (this.on > 0) return toast(`지금 거대해요! ${Math.ceil(this.on)}초 뒤에 작아져요`, 1.6);
    if (this.cool > 0) return toast(`거대화가 쉬는 중이에요. ${Math.ceil(this.cool)}초 뒤에 다시 쓸 수 있어요`, 2); if (roofed(me.x, me.z)) return toast('머리 위에 지붕이 있어요. 넓은 곳에서 커져 주세요', 2.6);
    this.on = ON; G.shake = Math.max(G.shake || 0, .7); sound.crash(.3); [523, 659, 784, 1047, 1319].forEach((f, i) => sound.note(f, .22, i * .08, 'triangle', .13)); toast('거대화! 15초 동안 3배로 커져서 밀어버려요', 2.4); this.ui();
  }
  step(dt) {
    const { me, G, toast, sound, roofed } = this.o; if (!this.car) return; const run = G.mode == 'drive' && me?.c.dozer; this.u.gT.value = (this.u.gT.value + dt) % 1000;
    if (run && this.on > 0) { this.on -= dt; if (this.on <= 0) { this.on = 0; this.cool = REST; [784, 587, 440].forEach((f, i) => sound.note(f, .2, i * .09, 'triangle', .11)); toast('원래 크기로 돌아왔어요. 30초 뒤에 다시 커질 수 있어요', 2.4); } } else if (run && this.cool > 0) { this.cool -= dt; if (this.cool <= 0) { this.cool = 0; toast('거대화 준비 완료!', 1.8); sound.pick(3); } }
    const up = run && this.on > 0, big = up && !roofed(me.x, me.z) ? BIG : 1; this.s = lerp(this.s, big, 1 - Math.exp(-dt * 5)); if (Math.abs(this.s - big) < .004) this.s = big; this.k = lerp(this.k, up ? 1 : 0, 1 - Math.exp(-dt * 6)); if (this.k < .004 && !up) this.k = 0; this.show(); if (run) this.ui();
  }
  show() { const g = this.car; if (!g) return; g.scale.setScalar(this.s); this.u.gK.value = this.k; this.q.visible = this.k > 0; const m = this.o.me; if (m && m.g == g) m.sc = this.s; }
  ui() { const s = this.on > 0 ? 'on' : this.cool > 0 ? 'cool' : '', w = this.on > 0 ? `${Math.ceil(this.on)}초 남음` : this.cool > 0 ? `${Math.ceil(this.cool)}초 뒤` : '거대화', v = this.on > 0 ? this.on / ON : this.cool > 0 ? 1 - this.cool / REST : 1, b = this.$('gnt'), q = Math.round(v * 100); if (this.us != s) b.dataset.s = this.us = s; if (this.uw != w) this.$('gntT').textContent = this.uw = w; if (this.uq != q) { this.uq = q; b.style.setProperty('--q', q + '%'); } }
}
