// 하늘에서 보는 먼 제주: 섬 전체의 길, 건물, 밭을 아주 가벼운 모양으로 깐다. 차 둘레의 자세한 풍경 바깥에만 보인다
import * as T from 'three';
import { clamp, sm, rng } from './map.js?v=348';
import { SUN, HAZE } from './world.js?v=348';
import { NIGHT } from './sky.js?v=348';

const CELL = 1500, FIELD = 1, WOOD = 2, TOWN = 4, NF = 1024;
const WALL = ['#d9d4c8', '#c8c6bf', '#b98a72', '#e2ddcf', '#a9a7a1', '#cdbfa6'].map(h => new T.Color(h)), ROOF = ['#6f8f78', '#8d8f8c', '#7f9a86', '#a35a48', '#5f7590', '#9a9890'].map(h => new T.Color(h));
const nap = () => new Promise(r => setTimeout(r));
// 조각 경계: 자세한 풍경이 놓이는 자리는 비워 둔다
const HEAD = 'uniform vec2 uF;uniform float uRR,nt;';
// 밭 무늬: 가까운 밭과 같은 크기와 방향, 같은 작물
const FRAG = `#include <color_fragment>
{vec2 p=vec2(xZ.x*${Math.cos(.33).toFixed(5)}+xZ.y*${Math.sin(.33).toFixed(5)},xZ.y*${Math.cos(.33).toFixed(5)}-xZ.x*${Math.sin(.33).toFixed(5)})/vec2(44.,31.);vec2 fw=fwidth(p);float w=max(fw.x,fw.y),near=1.-smoothstep(.45,1.8,w);
float e=texture2D(uCrop,(floor(p)+${NF / 2}.5)/${NF}.).r,fk=smoothstep(.35,.75,kD),wk=smoothstep(.35,.75,-kD),L=dot(diffuseColor.rgb,vec3(.33))/.30;
vec3 q=e<.15?vec3(.50,.40,.05):e<.46?vec3(.12,.22,.045):e<.6?vec3(.15,.10,.06):e<.82?vec3(.14,.19,.05):vec3(.25,.31,.09);vec2 g=min(fract(p),1.-fract(p))*vec2(44.,31.);q*=mix(.55,1.,smoothstep(.4,1.6,min(g.x,g.y)));
diffuseColor.rgb=mix(diffuseColor.rgb,q*(.75+.35*L),fk*near*.85*(1.-uSnw));float n=sin(xZ.x*.21+sin(xZ.y*.17)*2.)*sin(xZ.y*.23+sin(xZ.x*.13)*2.);diffuseColor.rgb*=1.+wk*n*.28*(1.-smoothstep(4.,16.,max(fwidth(xZ.x),fwidth(xZ.y))));}`;
let CROP; function crops() { // 가까운 밭이 고르는 작물 값을 그대로 담는다
  if (CROP) return CROP; const d = new Uint8Array(NF * NF), h = NF / 2; for (let j = 0; j < NF; j++) for (let i = 0; i < NF; i++) d[j * NF + i] = rng((i - h) * 131 + (j - h) * 977 + 3)() * 255; CROP = new T.DataTexture(d, NF, NF, T.RedFormat, T.UnsignedByteType); CROP.needsUpdate = true; return CROP;
}
// 먼 땅 재질에 밭과 숲 무늬를 더한다
export function fields(m, snow) { const f = m.onBeforeCompile; m.onBeforeCompile = (e, r) => { f?.call(m, e, r); e.uniforms.uCrop = { value: crops() }; e.uniforms.uSnw = snow; e.uniforms.nt = NIGHT; const own = /varying vec2 xZ/.test(e.fragmentShader); e.vertexShader = e.vertexShader.replace('#include <common>', `#include <common>\nattribute float kd;varying float kD;${own ? '' : 'varying vec2 xZ;'}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nkD=kd;${own ? '' : 'xZ=position.xz;'}`); e.fragmentShader = e.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uCrop;uniform float uSnw,nt;varying float kD;${own ? '' : 'varying vec2 xZ;'}`).replace('#include <color_fragment>', FRAG).replace('#include <opaque_fragment>', 'outgoingLight*=mix(vec3(1.),vec3(.05,.06,.10),nt);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'fields' + (snow.id ||= Math.random()); return m; }
export const kinds = (C, st, nx, nz) => { const K = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = C.cv[j * st * C.nx + i * st]; K[j * nx + i] = c == FIELD ? 1 : c == WOOD ? -1 : 0; } return K; };

export class Vista {
  constructor(IM, stages, lo) { Object.assign(this, { IM, stages, lo, up: { value: 0 }, L: { isl: [], iho: [] }, far: lo ? 3600 : 5600 }); }
  // 먼 땅 그물의 높이
  h(x, z) { const V = this.IM.W.vs, C = this.IM.C, u = clamp((x - C.x0) / V.s, 0, V.nx - 1.001), v = clamp((z - C.z0) / V.s, 0, V.nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, y = (p, q) => V.P[((j + q) * V.nx + i + p) * 3 + 1]; return a + b < 1 ? y(0, 0) + (y(1, 0) - y(0, 0)) * a + (y(0, 1) - y(0, 0)) * b : y(1, 1) + (y(0, 1) - y(1, 1)) * (1 - a) + (y(1, 0) - y(1, 1)) * (1 - b); }
  sink(x, z) { const A = this.stages.iho.C; return A.inside(x, z, 70) ? 60 : A.inside(x, z, -90) ? 5 : 0; }
  async build() {
    const { IM } = this, W = IM.W, uI = { uF: W.uF, uRR: { value: W.R0 * 168 - 6 } }, uA = { uF: { value: new T.Vector2(1e7, 1e7) }, uRR: { value: 1 } }; await nap(); this.land(); await nap();
    const A = this.stages.iho.C; await this.roads('isl', uI, (x, z) => [x, z, this.h(x, z)]); await this.roads('iho', uA, (x, z) => { const [a, b] = IM.toIho(x, z); return A.inside(a, b, 4) ? null : [a, b, this.h(x, z) - this.sink(a, b)]; });
    await this.houses('isl', uI, (x, z) => [x, z, this.h(x, z), 0]); await this.houses('iho', uA, (x, z) => { const [a, b] = IM.toIho(x, z); if (A.inside(a, b, -6)) return null; const [c, d] = IM.toIho(x + 8, z); return [a, b, this.h(x, z) - this.sink(a, b), -Math.atan2(d - b, c - a)]; });
    this.ok = 1;
  }
  // 공항 지도의 먼 땅도 섬 그물을 옮겨 와 쓴다
  land() {
    const { IM, stages } = this, V = IM.W.vs, w = stages.iho.W, P = new Float32Array(V.P.length); for (let i = 0; i < P.length; i += 3) { const [x, z] = IM.toIho(V.P[i], V.P[i + 2]); P[i] = x; P[i + 1] = V.P[i + 1] - (V.P[i + 1] < 0 ? 0 : this.sink(x, z)); P[i + 2] = z; }
    const p = new T.BufferAttribute(P, 3), m = fields(new T.MeshBasicMaterial({ vertexColors: true, fog: false }), { value: 0 }), G = this.vg = new T.Group(); for (const t of V.T) { const g = new T.BufferGeometry(); g.setAttribute('position', p); g.setAttribute('color', t.attributes.color); g.setAttribute('kd', t.attributes.kd); g.setIndex(t.index); const [x, z] = IM.toIho(t.boundingSphere.center.x, t.boundingSphere.center.z); g.boundingSphere = new T.Sphere(new T.Vector3(x, t.boundingSphere.center.y, z), t.boundingSphere.radius * 1.5 + 60); G.add(new T.Mesh(g, m)); } G.visible = false; w.G.add(G); this.land2 = G;
  }
  cell(M, x, z) { const k = Math.floor(x / CELL) * 1000 + Math.floor(z / CELL); let c = M.get(k); if (!c) M.set(k, c = { P: [], O: [], I: [], B: [], x: (Math.floor(x / CELL) + .5) * CELL, z: (Math.floor(z / CELL) + .5) * CELL }); return c; }
  async roads(n, U, to) {
    const C = this.IM.C, M = new Map(); let t = performance.now();
    for (const r of C.roads) {
      if (this.lo && r.t == 'lane') continue; if (performance.now() - t > 9) { await nap(); t = performance.now(); } const N = Math.max(1, Math.round(r.len / 26)), Q = []; for (let i = 0; i <= N; i++) { const q = C.at(r, r.len * i / N), p = to(q.x, q.z); if (p && p[2] < .3) p[2] = .3; Q.push(p); }
      for (let i = 0; i < N; i++) { const a = Q[i], b = Q[i + 1]; if (!a || !b) continue; const c = this.cell(M, a[0], a[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / l, oz = (b[0] - a[0]) / l, k = c.P.length / 3, h = r.w / 2 * (r.t == 'lane' ? .8 : 1); for (const [p, s] of [[a, 1], [a, -1], [b, 1], [b, -1]]) { c.P.push(p[0], p[2] + 1.6, p[1]); c.O.push(ox * s, oz * s, h); } c.I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U, nt: NIGHT, up: this.up }, vertexShader: `attribute vec3 o;uniform float up;${HEAD}varying vec3 v;void main(){vec3 p=position;float d=distance(cameraPosition,p);p.xz+=o.xy*max(o.z,d*.0008);p.y+=d*.0016;v=vec3(position.xz,o.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `${HEAD}varying vec3 v;void main(){vec2 q=abs(v.xy-uF);if(max(q.x,q.y)<uRR)discard;gl_FragColor=vec4(mix(vec3(.20,.195,.18),vec3(.135,.135,.14),step(3.,v.z))*mix(vec3(1.),vec3(.10,.12,.18),nt),1.);}` });
    for (const c of M.values()) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(c.P, 3)); g.setAttribute('o', new T.Float32BufferAttribute(c.O, 3)); g.setIndex(c.I); g.computeBoundingSphere(); g.boundingSphere.radius += 20; this.put(n, g, m, c); }
  }
  async houses(n, U, to) {
    const { IM } = this, C = IM.C, b = C.bld, M = new Map(); let t = performance.now();
    const one = (b, k, s) => { if (b[k + 2] * b[k + 3] < 200) return; const x = b[k] / 2, z = b[k + 1] / 2, p = to(x, z); if (!p || p[2] < -4.5) return; const w = b[k + 2] / 4, d = b[k + 3] / 4, town = C.cov(x, z) == TOWN, R = rng(s * 31 + 7), f = b[k + 5] || (w * d > 500 ? 2 : w * d > 150 && town ? 2 + (R() * 3 | 0) : 1 + (R() * 1.6 | 0)); this.cell(M, p[0], p[1]).B.push([p[0], p[2], p[1], w * .95, f * 3 + .85, d * .95, -b[k + 4] / 128 * Math.PI + p[3], R]); };
    for (let k = 0; k < b.length; k += 6) { one(b, k, k); if (k % 600 == 0 && performance.now() - t > 9) { await nap(); t = performance.now(); } }
    for (const q of await this.fills()) one(q, 0, q[0] * 7 + q[1] | 0);
    const box = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), m = new T.ShaderMaterial({ uniforms: { ...U, nt: NIGHT, up: this.up, far: { value: this.far }, sun: { value: SUN } }, vertexShader: `attribute vec3 wl,rf;uniform float up,far;uniform vec3 sun;${HEAD}varying vec3 c,h;void main(){vec3 o=instanceMatrix[3].xyz;vec2 q=abs(o.xz-uF);float on=step(uRR,max(q.x,q.y));vec3 n=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));c=(normal.y>.5?rf:wl)*(.42+.72*max(0.,dot(n,sun)));vec4 p=instanceMatrix*vec4(position,1.);h=vec3(p.y-o.y,abs(normal.y),abs(normal.x)>.5?position.z*length(instanceMatrix[2].xyz):position.x*length(instanceMatrix[0].xyz));p.y=mix(o.y-3.,p.y,position.y*up*(1.-smoothstep(far*.72,far*.98,distance(o.xz,cameraPosition.xz))));p.xyz=mix(o-vec3(0.,40.,0.),p.xyz,on);gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: `uniform float nt;varying vec3 c,h;void main(){float a=h.x/3.,b=h.z/2.6,f=fract(a),g=abs(fract(b)-.5),wa=fwidth(a),wb=fwidth(b),s=smoothstep(.34-wa,.34+wa,f)*(1.-smoothstep(.76-wa,.76+wa,f))*(1.-smoothstep(.30-wb,.30+wb,g));s=mix(s,.25,smoothstep(.25,.7,max(wa,wb)));gl_FragColor=vec4(mix(c,vec3(.10,.13,.15)*(.6+dot(c,vec3(.6))),s*.8*(1.-h.y)),1.);if(nt>.5)gl_FragColor.rgb=gl_FragColor.rgb*vec3(.05,.06,.10)+vec3(1.,.66,.32)*s*(1.-h.y)*.30*step(.42,fract(sin(dot(floor(vec2(c.r*731.,c.g*517.)),vec2(12.9,78.2)))*437.));}` }), O = new T.Object3D();
    for (const c of M.values()) { if (!c.B.length) continue; const g = new T.BufferGeometry(); g.index = box.index; g.attributes = { position: box.attributes.position, normal: box.attributes.normal }; const N = c.B.length, wl = new Float32Array(N * 3), rf = new Float32Array(N * 3), e = new T.InstancedMesh(g, m, N); c.B.forEach((q, i) => { O.position.set(q[0], q[1] - .4, q[2]); O.rotation.set(0, q[6], 0); O.scale.set(q[3], q[4], q[5]); O.updateMatrix(); e.setMatrixAt(i, O.matrix); const l = .85 + q[7]() * .3; WALL[q[7]() * 6 | 0].toArray(wl, i * 3); ROOF[q[7]() * 6 | 0].toArray(rf, i * 3); for (let a = 0; a < 3; a++) { wl[i * 3 + a] *= l; rf[i * 3 + a] *= l; } }); g.setAttribute('wl', new T.InstancedBufferAttribute(wl, 3)); g.setAttribute('rf', new T.InstancedBufferAttribute(rf, 3)); e.computeBoundingSphere(); this.put(n, 0, 0, c, e); }
  }
  // 마을 길가를 채우는 집: 가까이 갔을 때와 같은 규칙, 같은 자리
  async fills() {
    if (this.F) return this.F; const { C, W } = this.IM, H = 168, o = this.F = []; let t = performance.now(); for (let j = Math.floor(C.z0 / H); j <= C.z1 / H; j++) for (let i = Math.floor(C.x0 / H); i <= C.x1 / H; i++) { const x = i * H, z = j * H; let T = 0; for (const a of [.1, .5, .9]) for (const b of [.1, .5, .9]) if (C.cov(x + a * H, z + b * H) == TOWN) T = 1; if (T) o.push(...W.fill(C.bk.get((i + 500) * 1000 + j + 500) || [], W.runs(i, j), x, z)); if (performance.now() - t > 9) { await nap(); t = performance.now(); } } return o;
  }
  put(n, g, m, c, e = new T.Mesh(g, m)) { e.visible = false; e.castShadow = e.receiveShadow = false; e.matrixAutoUpdate = false; this.stages[n].W.G.add(e); this.L[n].push([e, c.x, c.z]); }
  // 떠오를수록 먼 풍경이 드러난다. 땅에서는 그리지 않는다
  step(isl, alt, x, z) {
    if (!this.ok) return; const u = sm(5, 40, alt); this.up.value = u; const on = alt > 5; if (!isl) { const w = this.stages.iho.W; this.land2.visible = on; if (w.farM) w.farM.visible = !on; } for (const [e, a, b] of this.L[isl ? 'isl' : 'iho']) e.visible = on && Math.max(Math.abs(a - x), Math.abs(b - z)) < this.far + CELL / 2;
  }
}
