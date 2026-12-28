// 출발 연출: 하늘에서 본 제주가 빛나는 선 그림에서 실제 모습으로 바뀌고, 카메라가 차 뒤로 내리꽂힌다. 화면을 누르면 건너뛴다
import * as T from 'three';
import { FullScreenQuad } from '../vendor/postprocessing/Pass.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const A = 1.45, B = 3.55, H = 4.15, E = 5.95, T0 = 3, Q = 1.7; // 선 그림 끝, 빛줄기 끝, 급강하 시작, 끝. T0 - Q = 1.3 은 항공사진을 찍은 자세라 바꾸면 사진이 어긋난다
export class Dive {
  constructor(o) { this.o = o; this.a = new T.Vector3(); this.b = new T.Vector3(); this.c = new T.Vector3(); this.$ = i => document.getElementById(i); this.$('dive').addEventListener('pointerdown', e => { e.preventDefault(); this.skip(); }); }
  // 화면 전체 효과. 이 연출 때만 한 겹 더 그린다
  make(post) {
    if (this.q) return; const v = x => ({ value: x }), U = this.U = { s: v(null), dep: post.U.dep, nf: post.U.nf, px: post.U.px, k: v(new T.Vector4()), c: v(new T.Vector2()), t: v(0), ph: v(null), pm: v(new T.Matrix4()), pk: v(0), gk: v(0) };
    this.q = new FullScreenQuad(new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D s,dep;uniform vec2 nf,px,c;uniform vec4 k;uniform float t,pk,gk;uniform sampler2D ph;uniform mat4 pm;
vec3 F(vec2 p){vec3 a=texture2D(s,p).rgb;if(gk>.003){float l=dot(a,vec3(.3,.59,.11));vec3 b=mix(vec3(l),a,.80);b=mix(b*b*1.12,b,.45)*vec3(.95,.94,1.);a=mix(a,b,gk);}if(pk<.003)return a;vec4 q=pm*vec4(p*2.-1.,texture2D(dep,p).r*2.-1.,1.);vec2 v=q.xy/q.w*.5+.5,e=smoothstep(vec2(0.),vec2(.015),min(v,1.-v));return mix(a,texture2D(ph,clamp(v,0.,1.)).rgb,pk*e.x*e.y*step(0.,q.w));}
float I(vec2 p){float z=texture2D(dep,p).r;return (nf.y-z*(nf.y-nf.x))/(nf.x*nf.y);}
float g(vec2 p){return dot(texture2D(s,p).rgb,vec3(.3,.59,.11));}
void main(){vec3 o=F(u);float r=k.y;
if(r>.004){vec2 d=(u-c)*r;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 a=vec3(0.),m=vec3(0.);for(int i=0;i<14;i++){float f=(float(i)+j)/14.;vec3 q=F(u-d*f*.42);a+=q;m=max(m,smoothstep(.62,1.,q)*(1.-f*.7));}float e=smoothstep(.02,.35,length(u-c));o=mix(o,a/14.,e);o+=m*vec3(1.,.86,.62)*e*min(1.,r)*.55;}
if(k.x<1.){float w=max(1.,.0016/px.y);vec2 h=px*w;float z=I(u),e=0.;e=max(abs(I(u+vec2(h.x,0.))+I(u-vec2(h.x,0.))-2.*z),abs(I(u+vec2(0.,h.y))+I(u-vec2(0.,h.y))-2.*z))/max(z,1e-5);e=smoothstep(.006,.045,e);float n=length(vec2(g(u+vec2(h.x,0.))-g(u-vec2(h.x,0.)),g(u+vec2(0.,h.y))-g(u-vec2(0.,h.y))));e=max(e,smoothstep(.07,.30,n)*.8);
float L=g(u);vec3 W=vec3(.012,.055,.060)+vec3(.02,.20,.18)*L*.9+vec3(.36,1.,.80)*e*(.62+.38*sin(u.y*90.-t*9.)*.35+.2);
float x=u.x+(u.y-.5)*.10,on=smoothstep(k.x-.004,k.x+.004,x),b=exp(-abs(x-k.x)*130.)*1.2+exp(-abs(x-k.x)*18.)*.42;o=mix(o,W,on*k.z);o+=vec3(.72,1.,.90)*b*k.w;}
gl_FragColor=vec4(o,1.);}` }));
  }
  // 항공사진: 정해진 한 자리에서 찍은 그림을 풍경의 깊이에 맞춰 입힌다. 카메라가 돌아도 땅에 붙어 보인다
  async load(id) { if (this.id == id && this.ph) return; this.id = id; this.ph?.dispose(); this.ph = null; if (!id) return; try { const t = await new T.TextureLoader().loadAsync(`assets/sky/${id}.webp?v=2`); if (this.id != id) return t.dispose(); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; this.ph = t; this.o.R.initTexture(t); } catch { } }
  aim() { const { cam } = this.o, a = cam.aspect, t = this.t; this.t = T0; this.step(0); cam.fov = 58; cam.aspect = 16 / 9; cam.updateProjectionMatrix(); this.vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); return () => { cam.aspect = a; this.t = t; }; }
  start() {
    const { G } = this.o, me = this.o.me, q = G.goal, to = !G.free && q ? [q.x, q.z] : null; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; this.make(this.o.post);
    this.t = -.42; this.goal = to; this.gy = to ? Math.max(0, this.o.C.ground(...to)) : 0; this.dir = to ? Math.atan2(to[0] - me.x, to[1] - me.z) : me.yaw; this.far = to ? Math.hypot(to[0] - me.x, to[1] - me.z) : 0; G.dive = this; G.intro = 0; G.cp = null; this.o.D.dataset.mode = 'dive';
    const [a, b, by] = this.o.names(); this.$('dvS').textContent = by; this.$('dvT').innerHTML = ''; for (const s of b ? [`${a}에서`, `${b}까지`] : ['제주', a]) { const e = document.createElement('span'); e.textContent = s; this.$('dvT').append(e); } this.$('dvA').lastElementChild.textContent = b ? a : '여기서 출발'; this.$('dvB').lastElementChild.textContent = b || ''; this.pins(0); this.alt = 170; this.aim()(); this.step(0);
  }
  skip() { if (this.t > .1) this.end(); } // 출발을 두 번 눌러 바로 꺼지지 않게
  end() { const { G, D, sound } = this.o; if (G.dive != this) return; G.dive = null; this.alt = 0; sound.jet(0); D.dataset.mode = 'drive'; G.cy = this.o.me.yaw; G.cp = null; this.o.done(); }
  pins(o) { this.$('dvA').style.opacity = o; this.$('dvB').style.opacity = this.goal ? o : 0; }
  pin(id, x, y, z) { const { cam, V } = this.o, p = this.c.set(x, y, z).project(cam), e = this.$(id), X = (p.x * .5 + .5) * V.w, Y = (.5 - p.y * .5) * V.h, ok = p.z < 1 && X > 40 && X < V.w - 40 && Y > V.h * .25 && Y < V.h - 12; e.style.visibility = ok ? '' : 'hidden'; e.classList.toggle('dn', Y - V.h * .13 < V.h * .27); e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; }
  // 끝 자세는 달릴 때의 카메라에서 그대로 가져와, 끝나는 순간 튀지 않는다
  step(dt) {
    const { G, cam, C, sound, camera } = this.o, me = this.o.me; this.t += dt; const t = this.t; if (t >= E) { this.end(); camera(dt || .016); return; }
    camera(dt || .016); const P = this.a.copy(cam.position), F = this.b; cam.getWorldDirection(F); const dx = P.x - me.x, dy = P.y - me.y, dz = P.z - me.z, r1 = Math.hypot(dx, dy, dz), z1 = Math.atan2(dx, dz), e1 = Math.asin(dy / r1); F.multiplyScalar(r1).add(P);
    const x = clamp((t - H) / (E - H)), s = x < .5 ? 8 * x ** 4 : 1 - (2 - 2 * x) ** 4 / 2, sp = x < .5 ? 32 * x ** 3 : 8 * (2 - 2 * x) ** 3 / 2, k = clamp(sp / 4), d = (t - Q) * 5;
    const r0 = 290 - d, z0 = this.dir + Math.PI + .34 - (t - Q) * .035 + .42 * (1 - sm(-.42, A + .6, t)), e0 = .50, r = Math.exp(lerp(Math.log(r0), Math.log(r1), s)), z = z0 + turn(z1 - z0) * sm(.05, 1, s), e = lerp(e0, e1, s ** 1.6);
    let X = me.x + Math.sin(z) * Math.cos(e) * r, Z = me.z + Math.cos(z) * Math.cos(e) * r, Y = me.y + Math.sin(e) * r; if (s < .98) Y = Math.max(Y, C.ground(X, Z) + lerp(30, 1.2, sm(0, .8, s)));
    const l = sm(0, .8, s), q = this.goal, h0 = Math.sin(e0) * r0, a = r0 * 1.18, w0 = Math.cos(e0) * r0 + a, pc = -e0 * .93, pg = q ? Math.atan2(this.gy - me.y - h0, this.far + w0 - a) : -1, up = Math.tan(clamp(pg + .15, pc + .22, pc + .325)) * w0 + h0; cam.position.set(X, Y, Z); this.c.set(lerp(me.x + Math.sin(this.dir) * a, F.x, l), lerp(me.y + up, F.y, l), lerp(me.z + Math.cos(this.dir) * a, F.z, l)); cam.lookAt(this.c); cam.rotateZ(Math.sin(x * Math.PI) * .10); cam.fov = lerp(46, 48, s) + k * 20; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.alt = Math.max(0, Y - me.y - 9); const v = this.c.set(me.x, me.y + 1, me.z).project(cam); this.U.c.value.set(v.x * .5 + .5, v.y * .5 + .5);
    const w = clamp((t - A) / (B - A)), sw = -.12 + 1.24 * (w * w * (3 - 2 * w)); this.U.k.value.set(w >= 1 ? 1.2 : sw, k, 1, w > 0 && w < 1 ? 1 : 0); this.U.t.value = t; this.U.ph.value = this.ph; this.U.pk.value = this.ph && this.vp ? 1 - sm(H + .4, H + .95, t) : 0; /* 가장 크게 번질 때 바꾸고, 색은 땅에 닿을 때까지 천천히 돌려놓는다 */ this.U.gk.value = this.ph ? 1 - sm(H + .8, E - .1, t) : 0; if (this.vp) this.U.pm.value.copy(this.vp).multiply(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
    sound.jet(k * .9); const o = sm(.25, .6, t) * (1 - sm(H - .1, H + .4, t)); this.pins(o); this.pin('dvA', me.x, me.y + 2.5, me.z); if (this.goal) this.pin('dvB', this.goal[0], Math.max(0, C.ground(...this.goal)) + 4, this.goal[1]); this.$('dvH').style.opacity = sm(.05, .4, t) * (1 - sm(H + .5, H + 1.0, t));
  }
  draw(R) { const w = R.domElement.width, h = R.domElement.height; if (!this.f || this.f.image.width != w || this.f.image.height != h) { this.f?.dispose(); this.f = new T.FramebufferTexture(w, h); this.f.minFilter = this.f.magFilter = T.LinearFilter; } this.U.s.value = this.f; R.copyFramebufferToTexture(this.f); const a = R.autoClear; R.autoClear = false; this.q.render(R); R.autoClear = a; }
}
