// 길에 다니는 차: 트리포로 만든 승용차, 트럭, 승합차, 경찰차, 버스 둘과 이미 있던 날씬이·리본이. 한 대를 한 번에 그리고, 바퀴는 셰이더가 굴린다
import * as T from 'three';
import { rest } from './map.js?v=348';
import { MODELS } from './model.js?v=348';
import * as X from './tex.js?v=348';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
export const FLEET = {};
// L: 길이, hw: 반폭, wr: 바퀴 반지름, wz: 바퀴 축, g: 거울을 빼고 부딪히는 폭은 hw로 본다. tail: 빨간 등 [이보다 뒤, 아래, 위, 안쪽 x], bar: 경광등이 시작되는 높이
const SPEC = {
  sedan: { L: 4.35, tint: 'pale', cols: ['#eef0ee', '#4a5358', '#9aa3a8', '#2f4f74', '#7d2c2a'] },
  van: { L: 4.9, tint: 'pale', cols: ['#b9bfc2', '#454d52', '#eceeec', '#46586a'] },
  truck: { L: 5.0, tint: 'blue', cols: ['', '#e8ebea', '#6f9a86'] },
  patrol: { L: 4.5, cols: [''] },
  redbus: { L: 9.4, hw: 1.32, cols: [''] },
  minibus: { L: 6.7, hw: 1.1, cols: [''] },
  ev: { L: 4.4, tint: 'red', cols: ['#dfe6e8', '#3d6f8f', '#8a9094'] },
  oreum: { L: 4.7, tint: 'red', cols: ['#e6e6df', '#2d3136', '#5d6b4a'] }
};
const MASK = { // 색을 바꿀 자리와 그 자리의 평균 밝기
  pale: ['smoothstep(.10,.26,l)*(1.-smoothstep(.10,.2,hi-lo))', .62], blue: ['smoothstep(.05,.14,tx.b-tx.r)*smoothstep(.04,.1,l)', .34],
  red: ['smoothstep(.08,.24,tx.r-max(tx.g,tx.b))*(1.-smoothstep(.12,.3,tx.g))', .30]
};
const half = (t, n) => { const m = t.image; if (!n || m.width <= n) return; const k = document.createElement('canvas'); k.width = k.height = n; k.getContext('2d').drawImage(m, 0, 0, n, n); t.image = k; };
const tex = (u, c, n) => new Promise((r, e) => new T.TextureLoader().load(u, t => { t.colorSpace = c ? T.SRGBColorSpace : T.NoColorSpace; t.flipY = false; t.anisotropy = 4; half(t, n); r(t); }, 0, e));
async function one(id, base, lo) {
  const u = `${base}assets/fleet/${id}`, [b, map, nm] = await Promise.all([fetch(`${u}.bin?v=1`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }), tex(`${u}.webp?v=1`, 1, lo ? 768 : 0), lo ? null : tex(`${u}_n.webp?v=1`)]);
  const hl = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), s = 4 + hl, at = (C, i) => new C(b, s + h.o[i][0], h.o[i][1] / C.BYTES_PER_ELEMENT), p = at(Int16Array, 0), P = new Float32Array(h.n * 3), W = new Float32Array(h.n);
  for (let i = 0; i < h.n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = p[i * 4 + k] / 32767 * h.s; W[i] = p[i * 4 + 3]; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(at(Int8Array, 1), 4), 3, 0, true)); g.setAttribute('uv', new T.BufferAttribute(at(Uint16Array, 2), 2, true)); g.setAttribute('whl', new T.BufferAttribute(W, 1)); g.setIndex(new T.BufferAttribute(at(Uint16Array, 3), 1));
  return { g, map, nm, d: h.d, ax: h.ax };
}
// 이미 있는 두 차는 차체와 바퀴 네 개를 한 덩어리로 묶는다
function own(id, c) {
  const M = MODELS[id]; if (!M) return null; const L = [], put = (q, w, x, y, z, turn) => { const n = q.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), W = new Float32Array(n).fill(w), k = turn ? -1 : 1, a = q.attributes; for (let i = 0; i < n; i++) { P.set([a.position.getX(i) * k + x, a.position.getY(i) + y, a.position.getZ(i) * k + z], i * 3); N.set([a.normal.getX(i) * k, a.normal.getY(i), a.normal.getZ(i) * k], i * 3); U.set([a.uv.getX(i), a.uv.getY(i)], i * 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('whl', new T.BufferAttribute(W, 1)); g.setIndex(new T.BufferAttribute(new Uint32Array(q.index.array), 1)); L.push(g); };
  put(M.body, 0, 0, 0, 0); if (M.cab) put(M.cab, 0, 0, 0, 0); M.wz.forEach((z, i) => { for (const s of [1, -1]) put(M.wheel, i + 1, s * M.wx, c.wr, z, s < 0); });
  return { g: mergeGeometries(L), map: M.map, nm: M.nm, spec: { L: c.L, hw: c.hw, wr: c.wr, wz: M.wz } };
}
export async function loadFleet(base, cars, warm, lo) {
  for (const id of ['sedan', 'minibus', 'redbus', 'truck', 'patrol', 'van', 'harbang', 'ev', 'oreum', 'plane']) try {
    const S = SPEC[id], c = cars.find(c => c.id == id), M = FLEET[id] = c ? own(id, c) : await one(id, base, lo); if (!M) { delete FLEET[id]; continue; }
    if (S && !c) M.spec = { L: M.d[2], hw: S.hw || M.d[0] / 2 * .93, wr: M.ax[2], wz: [M.ax[0], M.ax[1]] }; if (S) { M.S = S; M.spec.id = id; M.g.computeBoundingSphere(); } M.g.dispose = () => { }; await warm?.(id); await rest();
  } catch (e) { delete FLEET[id]; console.warn('길거리 차를 불러오지 못해 예전 모양을 씁니다', id, e); }
}
const TAIL = { sedan: [-1.75, .6, 1.15, .3], van: [-2.1, .5, 1.6, .5], truck: [-2.3, .4, .95, .3], patrol: [-1.8, .6, 1.2, .3], redbus: [-4.3, .5, 1.5, .8], minibus: [-3.1, .5, 1.3, .6], ev: [-1.75, 1.0, 1.135, 0], oreum: [-1.9, 1.06, 1.31, 0] };
// 차 한 대. 바퀴, 브레이크등, 경광등은 예전 차와 같은 이름의 값으로 움직인다
export function vehicle(id, ci = 0) {
  const M = FLEET[id], S = M.S, col = S.cols[ci % S.cols.length], roll = { x: 0 }, tail = { emissiveIntensity: .5 }, red = { emissiveIntensity: .1 }, blue = { emissiveIntensity: .1 }, q = M.spec, t = TAIL[id], g = new T.Group(), on = S.tint && col;
  const m = new T.MeshStandardMaterial({ map: M.map, normalMap: M.nm || null, roughness: .36, metalness: .05, envMapIntensity: 1.1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uRoll: { get value() { return roll.x; } }, uAx: { value: new T.Vector3(q.wz[0], q.wz[1], q.wr) }, uTint: { value: new T.Color(col || '#fff') }, uTail: { value: new T.Vector4(...t) }, uTl: { get value() { return tail.emissiveIntensity; } }, uBar: { get value() { return V2.set(red.emissiveIntensity, blue.emissiveIntensity); } } }); const V2 = new T.Vector2();
    const spin = 'if(whl>.5){float a=uRoll,cs=cos(a),sn=sin(a);'; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float whl;varying vec4 vRest;uniform float uRoll;uniform vec3 uAx;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${spin}objectNormal=vec3(objectNormal.x,objectNormal.y*cs-objectNormal.z*sn,objectNormal.y*sn+objectNormal.z*cs);}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest=vec4(position,whl);${spin}float z=whl>1.5?uAx.y:uAx.x;vec2 p=transformed.yz-vec2(uAx.z,z);transformed.yz=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs)+vec2(uAx.z,z);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRest;uniform vec3 uAx;uniform vec3 uTint;uniform vec4 uTail;uniform float uTl;uniform vec2 uBar;float gTail,gR,gB,gWin;').replace('#include <map_fragment>', `#include <map_fragment>
      {vec3 tx=diffuseColor.rgb;float hi=max(tx.r,max(tx.g,tx.b)),lo=min(tx.r,min(tx.g,tx.b)),l=dot(tx,vec3(.3,.5,.2));gWin=(1.-smoothstep(.05,.11,hi))*step(vRest.w,.5)*step(uAx.z*2.2,vRest.y);
      gTail=${S.tint == 'red' ? 'smoothstep(.05,.13,min(tx.g,tx.b))' : 'smoothstep(.1,.25,tx.r-max(tx.g,tx.b)*1.6)'}*step(vRest.z,uTail.x)*step(uTail.y,vRest.y)*step(vRest.y,uTail.z)*step(uTail.w,abs(vRest.x));gR=gB=0.;
      ${id == 'patrol' ? 'if(vRest.y>uTopY){gR=smoothstep(.1,.25,tx.r-max(tx.g,tx.b));gB=smoothstep(.1,.25,tx.b-max(tx.r,tx.g));}' : ''}
      ${on ? `float k=${MASK[S.tint][0]};k=clamp(k,0.,1.)*step(vRest.w,.5)*(1.-gTail);diffuseColor.rgb=mix(tx,uTint*clamp(l/${MASK[S.tint][1]},.2,1.25),k);${S.tint == 'red' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.45,.02,.015),gTail);' : ''}` : ''}}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.8,step(.5,vRest.w)),.08,gWin);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.03,.015)*gTail*uTl*.8+vec3(1.,.05,.03)*gR*uBar.x+vec3(.05,.2,1.)*gB*uBar.y;'); if (id == 'patrol') s.fragmentShader = s.fragmentShader.replace('uniform float uTl;', `uniform float uTl;const float uTopY=${(M.d[1] - .17).toFixed(3)};`);
  }; m.customProgramCacheKey = () => `fleet-${id == 'patrol' ? 'p' : ''}${on ? S.tint : ''}`;
  const e = new T.Mesh(M.g, m); e.castShadow = e.receiveShadow = true; g.add(e); if (id == 'minibus') sign(g, M);
  g.userData = { spec: q, wheels: [{ fix: 1, w: { rotation: roll }, o: { rotation: {}, position: { z: 0 } } }], tail, red, blue, kind: id, v: 1 }; return g;
}
let SG; function sign(g, M) { // 옆구리의 이름
  SG ||= { m: new T.MeshStandardMaterial({ map: X.tx(X.cv(512, 128, g => { g.clearRect(0, 0, 512, 128); g.fillStyle = '#1f7a5c'; g.font = `92px ${X.FB}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('옵서버스', 256, 68); })), transparent: true, depthWrite: false, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }), g: new T.PlaneGeometry(1.7, .425) };
  for (const s of [1, -1]) { const e = new T.Mesh(SG.g, SG.m); e.rotation.y = s * Math.PI / 2; e.position.set(s > 0 ? 1.18 : -1.06, 1.25, -1.6); g.add(e); }
}
// 자리 하나에 들어갈 차들. pick(kind)로 그때그때 갈아입힌다
export function fit(t, i, kinds) {
  const g = t.g, V = {}, clear = [...g.children]; g.remove(...clear); for (const e of clear) e.traverse(o => o.geometry?.dispose());
  t.pick = k => { if (!FLEET[k]) k = kinds.find(k => FLEET[k]) || k; if (t.k == k) return; let v = V[k]; if (!v) { v = V[k] = vehicle(k, i); g.add(v); } for (const n in V) V[n].visible = n == k; t.k = k; g.userData = v.userData; t.d.c = v.userData.spec; }; t.pick(kinds[0]);
}
// 비행기: 예전 모양 묶음(길이 32, 바닥 -3.25, 앞 +z)을 새 모형으로 갈아 끼운다. 하늘색 자리만 색을 바꾼다
const JETS = [];
export function liner(g, col) { JETS.push([g, col]); if (FLEET.plane) liners(); return g; }
export function liners() { const M = FLEET.plane; if (!M) return; for (const [g, col] of JETS.splice(0)) { const old = [...g.children]; g.remove(...old); for (const e of old) { e.geometry.dispose(); e.material.dispose(); }
  const u = { value: new T.Color(col || '#fff') }, m = new T.MeshStandardMaterial({ map: M.map, normalMap: M.nm || null, roughness: .34, metalness: .05 }); if (col) { m.onBeforeCompile = s => { s.uniforms.uTint = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint;').replace('#include <map_fragment>', '#include <map_fragment>\n{vec3 tx=diffuseColor.rgb;float l=dot(tx,vec3(.3,.5,.2)),k=smoothstep(.06,.16,tx.b-tx.r);diffuseColor.rgb=mix(tx,uTint*clamp(l/.42,.25,1.3),k);}'); }; m.customProgramCacheKey = () => 'liner'; }
  const e = new T.Mesh(M.g, m); e.position.set(0, -3.25, -.55); e.castShadow = e.receiveShadow = true; g.add(e); } }
// 돌하르방: 먼저 예전 모양으로 세워 두고, 모형이 오면 바꾼다. H: 배율 1일 때의 키, dy: 바닥 높이, turn: 앞이 -z인 모양이면 1
const STONES = [];
export function statue(e, H, dy = 0, turn = 0) { STONES.push([e, H, dy, turn]); if (FLEET.harbang) statues(); return e; }
export function statues() { const M = FLEET.harbang; if (!M) return; M.mat ||= new T.MeshStandardMaterial({ map: M.map, normalMap: M.nm || null, roughness: .95 }); M.mat.color.setScalar(1.9); for (const [e, H, dy, turn] of STONES.splice(0)) { const s = e.scale.x; e.geometry = M.g; e.material = M.mat; e.position.y += dy * s; e.rotation.y += turn * Math.PI; e.scale.setScalar(s * H); e.castShadow = e.receiveShadow = true; } }
