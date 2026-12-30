// 트리포로 만든 사람 둘과 동물 넷. 관절은 여기서 심고, 이름과 움직임은 예전 모형과 같아서 그대로 바꿔 쓴다
import * as T from 'three';
import { sm, rest } from './map.js?v=348';
export const LIFE = {};
// 동물 legs: [옆, 앞뒤, 엉덩이 높이, 무릎 높이], neck: [높이, 앞뒤, 고개 방향(높이, 앞), 시작, 끝], tail: 이보다 뒤는 몸
export const LOOK = {
  dog: { legs: [[.1, .24, .66, .33], [.1, -.56, .75, .31]], neck: [.95, .38, .87, .5, 0, .22], tail: -9, belly: .55 },
  boar: { legs: [[.15, .16, .58, .28], [.15, -.64, .62, .3]], neck: [.85, .33, .15, .99, 0, .22], tail: -.88, belly: .46 },
  pony: { legs: [[.13, .2, .75, .42], [.13, -.67, .85, .42]], neck: [1.05, .25, .7, .7, 0, .3], tail: -.825, belly: .61, tint: 'pony' },
  deer: { legs: [[.08, .14, .75, .4], [.08, -.55, .8, .43]], neck: [1.0, .22, .85, .5, 0, .25], tail: -9, belly: .65 },
  woman: { sh: [.15, 1.335, .03], dir: [.366, -.93], in: .06, el: .28, back: -.05, hip: [.09, .86, .04], knee: .48, neck: 1.42, tint: 'coral' },
  police: { sh: [.2, 1.43, 0], dir: [.5, -.866], in: .08, el: .30, back: -9, hip: [.1, .9, .01], knee: .5, neck: 1.52 },
  man: { sh: [.19, 1.40, 0], dir: [.316, -.949], in: .072, el: .30, back: -.3, hip: [.1, .88, .01], knee: .5, neck: 1.5, tint: 'mustard' }
};
const MASK = { // 색을 바꿀 자리: 붉은 털, 산호색 셔츠, 겨자색 점퍼
  pony: 'smoothstep(.45,.65,1.-diffuseColor.b/max(diffuseColor.r,.001))*smoothstep(.012,.035,diffuseColor.r)',
  coral: 'smoothstep(.42,.6,1.-diffuseColor.g/max(diffuseColor.r,.001))*smoothstep(.6,.8,diffuseColor.b/max(diffuseColor.g,.001))*smoothstep(.75,.8,vRest.y)*(1.-smoothstep(1.40,1.43,vRest.y))',
  mustard: 'smoothstep(.62,.8,1.-diffuseColor.b/max(diffuseColor.r,.001)-.1*step(1.40,vRest.y)*step(abs(vRest.x),.075)*step(.0,vRest.z))*smoothstep(.75,.8,vRest.y)*(1.-smoothstep(1.50,1.53,vRest.y))'
}, MEAN = { pony: .17, coral: .46, mustard: .6 };
// 휴대폰은 그림을 줄여 올려 메모리를 아낀다
const half = (t, n) => { const m = t.image; if (!n || m.width <= n) return; const k = document.createElement('canvas'); k.width = k.height = n; k.getContext('2d').drawImage(m, 0, 0, n, n); t.image = k; };
const tex = (u, c, n) => new Promise((r, e) => new T.TextureLoader().load(u, t => { t.colorSpace = c ? T.SRGBColorSpace : T.NoColorSpace; t.flipY = false; t.anisotropy = 4; half(t, n); r(t); }, 0, e));
export async function loadLife(base = '', ids = Object.keys(LOOK), warm, lo) { for (const id of ids) try { LIFE[id] = await one(id, base, lo); await warm?.(id); await rest(); } catch (e) { console.warn('모형을 불러오지 못함', id, e); } } // 못 받으면 예전 모양을 쓴다
async function one(id, base, lo) {
  const [b, map, nm] = await Promise.all([fetch(`${base}assets/life/${id}.bin?v=1`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }), tex(`${base}assets/life/${id}.webp?v=1`, 1, lo && !LOOK[id].sh ? 512 : 0), tex(`${base}assets/life/${id}_n.webp?v=1`, 0, lo ? 512 : 0)]);
  const hl = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), s = 4 + hl, at = (C, i) => new C(b, s + h.o[i][0], h.o[i][1] / C.BYTES_PER_ELEMENT), p = at(Int16Array, 0), n = h.n, L = LOOK[id], P = new Float32Array(n * 3), SI = new Uint8Array(n * 4), SW = new Float32Array(n * 4), f = L.sh ? folk : four;
  for (let i = 0; i < n; i++) { const x = p[i * 4] / 32767 * h.s, y = p[i * 4 + 1] / 32767 * h.s, z = p[i * 4 + 2] / 32767 * h.s; P.set([x, y, z], i * 3); const w = f(L, x, y, z).filter(q => q[1] > .002).sort((a, b) => b[1] - a[1]).slice(0, 3); let r = 1; w.forEach(([k, v], j) => { SI[i * 4 + j] = k; SW[i * 4 + j] = v; r -= v; }); SW[i * 4 + 3] = Math.max(0, r); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(at(Int8Array, 1), 4), 3, 0, true)); g.setAttribute('uv', new T.BufferAttribute(at(Uint16Array, 2), 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(SW, 4)); g.setIndex(new T.BufferAttribute(L.tail > -1 ? part(at(Uint16Array, 3), SI, SW, P) : at(Uint16Array, 3), 1)); g.computeBoundingSphere(); g.dispose = () => { }; /* 여럿이 함께 쓰는 모양이라 하나가 사라져도 지우지 않는다 */ const S = g.boundingSphere.clone(); S.radius *= 1.35;
  return { g, S, map, nm, L, mats: {} };
}
// 꼬리와 뒷다리가 붙어 있으면 걸을 때 막처럼 늘어나므로 그 사이의 면은 뺀다
function part(ix, SI, SW, P) {
  const leg = i => { let w = 0; for (let j = 0; j < 3; j++) if (SI[i * 4 + j] > 1) w += SW[i * 4 + j]; return w; }, side = i => { let d = 0; for (let j = 0; j < 3; j++) if (SI[i * 4 + j] > 1) d += SW[i * 4 + j] * (SI[i * 4 + j] % 2 ? -1 : 1); return Math.sign(d); }, out = []; for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; if (P[a * 3 + 1] < .7 && P[a * 3 + 2] < -.6) { const w = [leg(a), leg(b), leg(c)]; if (Math.max(...w) - Math.min(...w) > .45 || [a, b, c].some(i => side(i) != side(a))) continue; } out.push(a, b, c); } return new Uint16Array(out);
}
// 뼈 번호: 0 몸, 1 고개, 2~5 다리(앞+ 앞- 뒤+ 뒤-), 6~9 정강이
function four(L, x, y, z) {
  const [ny, nz, dy, dz, a, b] = L.neck, hd = z > nz - .4 ? sm(a, b, (y - ny) * dy + (z - nz) * dz) : 0, i = Math.abs(z - L.legs[0][1]) < Math.abs(z - L.legs[1][1]) ? 0 : 1, G = L.legs[i], out = [[1, hd]]; if (hd > .9 || z < L.tail) return out;
  const k = i * 2 + (x > 0 ? 0 : 1), up = (1 - sm(L.belly - .04, G[2] + .06, y)) * (1 - hd) * (1 - sm(.2, .32, Math.abs(z - G[1])) * sm(L.belly - .08, L.belly + .02, y)), lo = up * (1 - sm(G[3] - .05, G[3] + .05, y)); return [...out, [2 + k, up - lo], [6 + k, lo]];
}
// 0 몸, 1 고개, 2·3 다리(-, +), 4·5 정강이, 6·7 팔(-, +), 8·9 아래팔
function folk(L, x, y, z) {
  const s = x > 0 ? 1 : 0, ax = Math.abs(x), hd = sm(L.neck - .03, L.neck + .05, y) * (1 - sm(.13, .17, ax)), u = ax - L.sh[0], v = y - L.sh[1], d = u * L.dir[0] + v * L.dir[1], q = -u * L.dir[1] + v * L.dir[0]; // d: 어깨에서 팔을 따라간 길이, q: 팔 가운데에서 바깥으로 벗어난 만큼
  const arm = sm(-.05, .10, d) * sm(-L.in - .022, -L.in, q) * sm(L.back - .02, L.back + .02, z) * (1 - hd), fo = arm * sm(L.el - .05, L.el + .05, d); if (arm > .02) return [[1, hd], [6 + s, arm - fo], [8 + s, fo]];
  const leg = 1 - sm(L.hip[1] - .10, L.hip[1] + .04, y), R = y > .68 ? sm(-.05, .05, x) : s, sh = leg * (1 - sm(L.knee - .06, L.knee + .06, y)); return [[1, hd], [2, leg * (1 - R) - (s ? 0 : sh)], [3, leg * R - (s ? sh : 0)], [4 + s, sh]];
}
function mat(M, id, tint) {
  const L = M.L, k = tint || ''; if (M.mats[k]) return M.mats[k]; const m = new T.MeshStandardMaterial({ map: M.map, normalMap: M.nm, roughness: .84, metalness: 0 }), on = L.tint && tint;
  if (on) { m.onBeforeCompile = q => { q.uniforms.uTint = { value: new T.Color(tint || '#fff') }; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;uniform vec3 uTint;').replace('#include <map_fragment>', `#include <map_fragment>\n${`{float k=${MASK[L.tint]};float l=dot(diffuseColor.rgb,vec3(.3,.5,.2));diffuseColor.rgb=mix(diffuseColor.rgb,uTint*(l/${MEAN[L.tint]}),clamp(k,0.,1.));}`}`); }; m.customProgramCacheKey = () => `life-${id}`; }
  return M.mats[k] = m;
}
const bone = (P, x, y, z) => { const b = new T.Bone(); b.position.set(x, y, z); P?.add(b); return b; };
export function life(id, o = {}) {
  const M = LIFE[id], L = M.L, g = new T.Group(), root = bone(null, 0, 0, 0), B = [root], u = g.userData; let after;
  if (L.sh) {
    B.push(bone(root, 0, L.neck, 0)); const S = [-1, 1], leg = S.map(s => bone(root, s * L.hip[0], L.hip[1], L.hip[2])), shin = leg.map(b => bone(b, 0, L.knee - L.hip[1], 0)), arm = S.map(s => bone(root, s * L.sh[0], L.sh[1], L.sh[2] || 0)), up = arm.map(b => bone(b, 0, 0, 0)), fore = up.map((b, i) => bone(b, S[i] * L.dir[0] * L.el, L.dir[1] * L.el, 0)); B.push(...leg, ...shin, ...up, ...fore);
    after = () => up.forEach((b, i) => { b.rotation.z = -S[i] * Math.atan2(L.dir[0], -L.dir[1]); }); // 벌린 팔을 내려 둔다
    Object.assign(u, { leg, shin, arm, fore, head: B[1], up: 1, w: 0 });
  } else {
    B.push(bone(root, 0, L.neck[0], L.neck[1])); const legs = L.legs.flatMap(([x, z, y]) => [bone(root, x, y, z), bone(root, -x, y, z)]), shins = legs.map((b, i) => bone(b, 0, L.legs[i >> 1][3] - L.legs[i >> 1][2], 0)); B.push(...legs, ...shins); Object.assign(u, { head: B[1], legs, shins, bob: 0, t: Math.random() * 9 }); g.scale.setScalar(o.s || 1);
  }
  const m = new T.SkinnedMesh(M.g, mat(M, id, o.color || o.top)); m.add(root); m.castShadow = m.receiveShadow = true; m.boundingSphere = M.S; m.updateMatrixWorld(true); m.bind(new T.Skeleton(B)); after?.(); g.add(m); return g;
}
