// 이름난 오름 열 곳: 분화구를 또렷하게 빚고, 꼭대기에 플라밍호퍼가 내릴 나무 전망대를 세운다
import * as T from 'three';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { lerp, sm, rng } from './map.js?v=301';
import { vc } from './props.js?v=301';
import * as X from './tex.js?v=301';

const HW = 6.5, HL = 8.5, UP = 1.5;
// la, lo: OpenStreetMap의 봉우리. d: 거기서 전망대까지(동, 남 m), c: 분화구 [동, 남, 반지름, 반지름, 바닥 높이], w: 못의 물 높이, g: 풀로 덮인 오름, look: 분화구 대신 바라볼 곳
export const OREUMS = [
  { id: 'geumo', g: 1, n: '금오름', la: 33.35463, lo: 126.30582, d: [0, -6], c: [-6, -80, 58, 46, 198], w: 201.2, say: '언니, 꼭대기에 동그란 연못이 있어!' },
  { id: 'gunsan', g: 1, n: '군산오름', la: 33.25309, lo: 126.37021, d: [-6, 0], look: [33.2389, 126.3166], say: '언니, 저게 산방산이야? 바다도 반짝거려!' },
  { id: 'nokkome', n: '큰노꼬메오름', la: 33.38913, lo: 126.41146, d: [0, 0], look: [33.3626, 126.5336], say: '우와, 나무가 엄청 많아! 저 끝에 한라산도 있어!' },
  { id: 'eoseungsaeng', n: '어승생악', la: 33.39656, lo: 126.48926, d: [-12, 0], look: [33.3626, 126.5336], say: '언니, 한라산이 코앞이야!' },
  { id: 'sara', n: '사라오름', la: 33.3719, lo: 126.57098, d: [34, 8], c: [-14, 58, 52, 42, 706], w: 709, say: '우와, 산꼭대기에 진짜 호수가 있네!' },
  { id: 'muryeong', n: '물영아리오름', la: 33.36841, lo: 126.69208, d: [-8, -22], c: [50, -60, 44, 42, 250], w: 253.8, say: '쉿, 언니! 비밀 연못을 찾았어!' },
  { id: 'ttarabi', g: 1, n: '따라비오름', la: 33.38819, lo: 126.75246, d: [-22, 22], c: [44, -8, 40, 44, 153], say: '언니, 하얀 꽃이 바람에 흔들흔들해!' },
  { id: 'baegyagi', g: 1, n: '백약이오름', la: 33.43819, lo: 126.78904, d: [6, -4], c: [6, 58, 74, 48, 161], say: '히히, 커다란 밥그릇처럼 생겼어!' },
  { id: 'yongnuni', g: 1, n: '용눈이오름', la: 33.45991, lo: 126.8325, d: [4, -2], c: [-4, 64, 48, 42, 107], say: '언니, 언덕이 둥글둥글해!' },
  { id: 'darang', g: 1, n: '다랑쉬오름', la: 33.47771, lo: 126.82153, d: [0, -10], c: [0, 74, 72, 74, 137], say: '우와, 언니! 가운데 구멍이 엄청 깊어!' }];
const local = (o, x, z) => { const a = x - o.x, b = z - o.z; return [a * o.fz - b * o.fx, a * o.fx + b * o.fz]; }; // [옆, 앞]
const NEAR = (x, z, r) => { for (const o of OREUMS) if (Math.abs(x - o.x) < r && Math.abs(z - o.z) < r && Math.hypot(x - o.x, z - o.z) < r) return o; return null; };
export const hill = (x, z, r) => { let B = null, D = r; for (const o of OREUMS) { const d = Math.hypot(x - o.x, z - o.z); if (d < D) { D = d; B = o; } } return B; };
const pit = (o, x, z) => o.c ? Math.hypot((x - o.cx) / o.c[2], (z - o.cz) / o.c[3]) : 9;
// 나무와 밭을 두지 않는 곳: 전망대 둘레, 분화구 안, 그리고 그 사이
export const bare = (x, z) => { const o = NEAR(x, z, 235); if (!o) return false; if (o.g && Math.hypot(x - o.mx, z - o.mz) < 150 + 14 * Math.sin(x * .07 + z * .05) || Math.hypot(x - o.x, z - o.z) < 24 || pit(o, x, z) < .95) return true; const [u, v] = local(o, x, z); return v > 0 && v < 70 && Math.abs(u) < 14 + v * .35; };
// 바위 벼랑 무늬를 넣지 않는 곳
export const soft = (x, z) => !!NEAR(x, z, 190);

export function shape(C, isl) {
  for (const o of OREUMS) {
    const [px, pz] = isl(o.la, o.lo); o.x = px + o.d[0]; o.z = pz + o.d[1]; if (o.c) { o.cx = px + o.c[0]; o.cz = pz + o.c[1]; } const [lx, lz] = o.look ? isl(...o.look) : [o.cx, o.cz], L = Math.hypot(lx - o.x, lz - o.z); o.fx = (lx - o.x) / L; o.fz = (lz - o.z) / L; o.yaw = Math.atan2(o.fx, o.fz); { const m = o.c ? 9 : 4; o.x += o.fx * m; o.z += o.fz * m; } o.mx = o.c ? (o.x + o.cx) / 2 : o.x; o.mz = o.c ? (o.z + o.cz) / 2 : o.z;
    const top = C.bil(C.raw, o.x - o.fx * 9, o.z - o.fz * 9), R = 175, a = v => Math.floor(v / C.c); for (let j = a(o.z - R - C.z0); j <= a(o.z + R - C.z0); j++) for (let i = a(o.x - R - C.x0); i <= a(o.x + R - C.x0); i++) {
      const k = j * C.nx + i, x = C.x0 + i * C.c, z = C.z0 + j * C.c, q = pit(o, x, z), e = Math.hypot(x - o.x, z - o.z); let h = C.raw[k]; if (q < 1.05) h = Math.min(h, lerp(o.c[4], h, sm(.3, 1.05, q))); if (e < 30) { const f = (x - o.x) * o.fx + (z - o.z) * o.fz; if (f < 9) h = Math.max(h, lerp(top - .4, h, sm(12, 30, e))); else if (f < 75) h = Math.min(h, top - f * .12); } C.raw[k] = h; if (q < 1.1 || e < 42 || o.g && Math.hypot(x - o.mx, z - o.mz) < 150) C.cv[k] = 3;
    }
    let y = -1e9; for (let u = -HW; u <= HW; u += HW / 2) for (let v = -HL; v <= HL; v += HL / 2) y = Math.max(y, C.bil(C.raw, o.x + u * o.fz + v * o.fx, o.z - u * o.fx + v * o.fz)); o.y = y + UP;
  }
  const g = C.ground; C.ground = function (x, z, n) { const o = NEAR(x, z, 11); if (o) { const [u, v] = local(o, x, z); if (Math.abs(u) < HW + .1 && Math.abs(v) < HL + .1) return o.y + .04; } return g.call(this, x, z, n); };
}

// 데크 자리에는 풀을 심지 않는다 (g: 세계 좌표로 맞춘 풀 밀도 그림)
export function mow(g, x0, z0, s) { for (const o of OREUMS) if (o.x > x0 - 14 && o.x < x0 + s + 14 && o.z > z0 - 14 && o.z < z0 + s + 14) { g.save(); g.translate(o.x, o.z); g.rotate(Math.atan2(o.fz, o.fx)); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(-HL - 1.2, -HW - 1.2, HL * 2 + 2.4, HW * 2 + 2.4); g.restore(); } }
export class Oreums {
  constructor(W) {
    const r = rng(23), P = [], bx = (a, b, c, x, y, z, col) => P.push(vc(new T.BoxGeometry(a, b, c).translate(x, y, z), col)), rail = [[-HW, HL, HW, HL], [-HW, -HL, -HW, HL], [HW, -HL, HW, HL]], tone = new T.Color();
    for (let i = 0, n = 34; i < n; i++) bx(HW * 2, .12, HL * 2 / n - .03, 0, -.02, -HL + (i + .5) * HL * 2 / n, '#' + tone.set('#a57f56').multiplyScalar(.82 + r() * .3).getHexString());
    for (const s of [-1, 1]) { bx(.16, .4, HL * 2, s * (HW - .1), -.28, 0, '#6d5238'); bx(HW * 2, .4, .16, 0, -.28, s * (HL - .1), '#6d5238'); } bx(HW * 2 - .5, 3.4, HL * 2 - .5, 0, -1.85, 0, '#4a3a29'); for (const x of [-HW + .2, 0, HW - .2]) for (const z of [-HL + .2, 0, HL - .2]) bx(.3, 4.6, .3, x, -2.4, z, '#6d5238');
    for (const [a, b, c, d] of rail) { const L = Math.hypot(c - a, d - b), k = Math.round(L / 2), al = a == c; for (let i = 0; i <= k; i++) bx(.12, 1.15, .12, lerp(a, c, i / k), .6, lerp(b, d, i / k), '#6d5238'); for (const y of [.45, .8, 1.16]) bx(al ? .08 : L, y > 1 ? .1 : .06, al ? L : .08, (a + c) / 2, y, (b + d) / 2, '#9a7650'); }
    const st = W.stone(12, 2, 1, 1, .5); st.scale(1.05, 1.6, .9).rotateY(-2.5).translate(HW - 1.7, 1.1, HL - 2); P.push(vc(st, '#77736b')); const geo = mergeGeometries(P), mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .87 }), wat = new T.MeshStandardMaterial({ color: '#2f7a80', roughness: .08, metalness: .1, envMapIntensity: 1.3 });
    this.L = OREUMS.map(o => {
      const g = new T.Group(), D = new T.Group(); D.position.set(o.x, o.y, o.z); D.rotation.y = o.yaw; const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; D.add(m); const N = [...o.n], t = new T.Mesh(new T.PlaneGeometry(1.1, 2), new T.MeshStandardMaterial({ transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, map: X.tx(X.cv(256, 464, (c, a, b) => { const s = Math.min(92, 420 / N.length); c.clearRect(0, 0, a, b); c.fillStyle = '#17140f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${s * .94}px ${X.FB}`; N.forEach((q, i) => c.fillText(q, a / 2, b / 2 + (i - (N.length - 1) / 2) * s)); })) })); t.position.set(HW - 1.7 - Math.sin(.64) * .56, 1.2, HL - 2 - Math.cos(.64) * .56); t.rotation.y = Math.PI + .64; D.add(t); g.add(D);
      if (o.w) { const S = [], q = rng(o.n.length * 7 + 3), f = q() * 6; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.28319, k = .78 * (1 + .06 * Math.sin(a * 3 + f) + .04 * Math.sin(a * 5)); S.push(new T.Vector2(Math.cos(a) * o.c[2] * k, Math.sin(a) * o.c[3] * k)); } const p = new T.Mesh(new T.ShapeGeometry(new T.Shape(S)).rotateX(-Math.PI / 2), wat); p.position.set(o.cx, o.w, o.cz); p.receiveShadow = true; g.add(p); }
      g.visible = false; W.G.add(g); const at = (u, v) => [o.x + u * o.fz + v * o.fx, o.z - u * o.fx + v * o.fz]; for (const [a, b, c, d] of rail) { const n = Math.ceil(Math.hypot(c - a, d - b) / 4.5); for (let i = 0; i < n; i++) { const v = [...at(lerp(a, c, i / n), lerp(b, d, i / n)), ...at(lerp(a, c, (i + 1) / n), lerp(b, d, (i + 1) / n))], k = W.hk(Math.floor((v[0] + v[2]) / 20), Math.floor((v[1] + v[3]) / 20)), l = W.H.get(k); l ? l.push(v) : W.H.set(k, [v]); } } return [g, o];
    });
  }
  step(x, z) { for (const [g, o] of this.L) g.visible = Math.hypot(x - o.x, z - o.z) < 1900; }
}
// 지도 위의 초록 봉우리
export function peaks(g, f, w, h, r = 6) { for (const o of OREUMS) { const [x, y] = f(o.x, o.z); if (x < 4 || y < 4 || x > w - 4 || y > h - 4) continue; g.beginPath(); g.moveTo(x - r * 1.5, y + r * .8); g.quadraticCurveTo(x - r * .7, y - r, x - r * .35, y - r); g.quadraticCurveTo(x, y - r * .55, x + r * .35, y - r); g.quadraticCurveTo(x + r * .7, y - r, x + r * 1.5, y + r * .8); g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * .6; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#4f8a3a'; g.fill(); } }
