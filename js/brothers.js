// 형제섬: 실제 지도(OpenStreetMap)의 해안선과 바다 건너에서 본 모습을 따라, 낮은 섬과 뾰족한 바위, 큰 바위섬을 한 덩어리로 빚는다
import * as T from 'three';
const LA = 33.21017, LO = 126.31434, U = .5; // 1m = 0.5 (길보다 조금 크게 해서 해안도로에서 잘 보이게)
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 가운데에서 잰 [동쪽, 북쪽] m
const BIG = [-98, -89, -55, -143, -40, -177, -18, -176, 17, -150, 46, -124, 58, -99, 80, -80, 111, -73, 128, -75, 134, -86, 146, -78, 151, -66, 143, -47, 131, -24, 138, 6, 131, 24, 123, 39, 115, 42, 92, 42, 75, 52, 41, 91, -33, 143, -87, 164, -141, 177, -148, 166, -151, 156, -119, 84, -125, 73, -129, 69, -128, 60, -117, 60, -94, 65, -79, 56, -82, 33, -97, 34, -118, 28, -145, 18, -149, -6, -120, -56];
const RX = -14, RZ = -238, ROCK = [1, 41, -22, 30, -30, 19, -35, 8, -33, -6, -29, -21, -19, -33, -4, -41, 11, -33, 25, -19, 34, 0, 35, 14, 25, 35, 11, 38];
// 옆모습: [남북 자리, 높이 m]
const PEAK = [-34, 0, -30, 8, -25, 14, -21, 22, -17, 24, -15, 33, -9, 32, -5, 32, -1, 37, 2, 36, 4, 28, 9, 26, 15, 22, 19, 16, 27, 9, 38, 3, 48, 0], PROF = [0, 9, .06, 15, .09, 40, .14, 49, .22, 55, .36, 54, .5, 50, .62, 44, .72, 37, .80, 33, .92, 30, .97, 22, 1, 6];
const at = (L, x) => { if (x <= L[0]) return L[1]; for (let i = 2; i < L.length; i += 2) if (x <= L[i]) { const t = (x - L[i - 2]) / (L[i] - L[i - 2]); return L[i - 1] + (L[i + 1] - L[i - 1]) * t; } return L.at(-1); };
const edge = (P, x, y) => { let d = 1e9, c = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const ax = P[i], ay = P[i + 1], bx = P[j] - ax, by = P[j + 1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by))); d = Math.min(d, Math.hypot(x - ax - bx * t, y - ay - by * t)); if (ay > y != P[j + 1] > y && x < bx * (y - ay) / by + ax) c = !c; } return c ? d : -d; };
// 갈라지고 튀어나온 바위 결
const crag = (x, y) => { const a = Math.abs(Math.sin(x * .33 + Math.sin(y * .21) * 2.1)), b = Math.abs(Math.sin(y * .41 + Math.sin(x * .27) * 1.7)), c = Math.abs(Math.sin((x + y) * .83 + Math.sin(x * .6))); return 1 - (a * .45 + b * .35 + c * .2) * 1.55; };
const wob = (x, y) => Math.sin(x * .31 + Math.sin(y * .23) * 1.7) * .5 + Math.sin(y * .47 + x * .19) * .3 + Math.sin(x * 1.1 - y * .9) * .2;
// 그 자리의 높이 (m)
function tall(e, n) {
  const w = wob(e, n), d = edge(BIG, e, n) + w * 3; let h = -9 + 14 * sm(-7, 5, d) + 6 * sm(4, 46, d) + w * 1.1 * sm(0, 8, d);
  { const k = n + 107, q = Math.abs(e - 4 + w * 3 + k * .15), p = at(PEAK, k + w * 1.6) * (1 - sm(9, 27, q)); h += (p + crag(e * 1.3, n * 1.3) * Math.min(p, 20) * .22) * sm(-6, 6, d); }
  { const x = e - RX, y = (n - RZ) / 1.17, k = crag(e, n), r = edge(ROCK, x, y) + w * 1.5 + k * 3.2; if (r > -9) h = Math.max(h, -9 + (9 + at(PROF, (41 - y) / 82 + w * .02) + k * 4.5) * (sm(-4, 3, r) * .72 + sm(1, 9, r) * .28)); }
  { const b = Math.hypot((e + 22) / 17, (n + 184) / 26); h = Math.max(h, -9 + 12.5 * (1 - sm(.45, 1.2, b)) + w); } // 두 섬 사이 얕은 갯바위
  return h;
}
export class Brothers {
  constructor(isl) { [this.x, this.z] = isl(LA, LO); }
  // 게임 자리의 높이. 섬 둘레가 아니면 -9
  h(x, z) { const e = (x - this.x) / U, n = (this.z - z) / U; return e < -168 || e > 168 || n < -290 || n > 192 ? -9 : tall(e, n) * U; }
  build(W) {
    const s = W.lo ? 2.9 : 2, nx = Math.ceil(336 / s), nz = Math.ceil(482 / s), P = [], K = [], I = [], c = new T.Color(), dark = new T.Color('#292723'), rock = new T.Color('#514b42'), pale = new T.Color('#7d7362'), gr = new T.Color('#6d7a3c'), wet = new T.Color('#22211f'), H = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = tall(-168 + i * s, 192 - j * s);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, e = -168 + i * s, n = 192 - j * s, h = H[k], a = H[k - 1] ?? h, b = H[k + 1] ?? h, u = H[k - nx - 1] ?? h, v = H[k + nx + 1] ?? h, sl = Math.hypot(b - a, v - u) / (2 * s), q = .5 + .5 * Math.sin(e * .9 + n * .7 + Math.sin(h * .35) * 2), z = .5 + .5 * Math.sin(h * .8 + wob(e, n) * 3);
      c.copy(dark).lerp(rock, .15 + .35 * q + .5 * Math.max(0, crag(e, n) + .1)).lerp(pale, .35 * z * sm(.5, 1.4, sl)); c.lerp(gr, (1 - sm(.35, .95, sl)) * sm(7, 10, h) * (.72 + .28 * q)); c.lerp(wet, 1 - sm(.5, 4, h)); P.push(this.x + e * U, h * U, this.z - n * U); K.push(c.r, c.g, c.b); if (i < nx && j < nz) { const w = nx + 1; if (Math.max(h, H[k + 1], H[k + w], H[k + w + 1]) > -4) I.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
    // 가까이서 보이는 풀과 바위 결
    m.onBeforeCompile = e => { e.vertexShader = e.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 bP;').replace('#include <begin_vertex>', `#include <begin_vertex>\nbP=position-vec3(${this.x.toFixed(1)},0.,${this.z.toFixed(1)});`); e.fragmentShader = e.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 bP;float bH(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float bN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(bH(i),bH(i+vec3(1,0,0)),f.x),mix(bH(i+vec3(0,1,0)),bH(i+vec3(1,1,0)),f.x),f.y),mix(mix(bH(i+vec3(0,0,1)),bH(i+vec3(1,0,1)),f.x),mix(bH(i+vec3(0,1,1)),bH(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <color_fragment>', '#include <color_fragment>\n{float w=length(fwidth(bP)),a=bN(bP*vec3(.7,.35,.7)),b=mix(bN(bP*vec3(2.6,1.7,2.6)),.5,smoothstep(.15,.5,w)),c=mix(bN(bP*vec3(11.,7.,11.)),.5,smoothstep(.03,.12,w));diffuseColor.rgb*=.45+.5*a+.4*b+.4*c;}'); };
    this.m = W.add(g, m, { recv: false }); return this;
  }
  // 부딪히는 바위: [x, z, 반지름]
  solids() { return [[RX, RZ + 19, 40], [RX, RZ, 44], [RX, RZ - 19, 40], [4, -94, 25], [4, -114, 25]].map(([e, n, r]) => [this.x + e * U, this.z - n * U, r * U]); }
}
