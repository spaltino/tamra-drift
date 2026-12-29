// 진짜 3D 모형으로 만든 차: 차체와 바퀴를 읽고, 색 바꾸기와 비치는 유리창을 붙인다
import * as T from 'three';
export const MODELS = {};
// roof: 1이면 창 위의 밝은 무채색을 모두 지붕 색으로, floor: 실내 바닥 [뒤, 앞, 반폭], dash: 계기판을 내리는 양
// hi: 유리가 밝게 그려진 차는 이만큼 더 밝은 곳까지 유리로 본다
// low: 이보다 어두우면 창틀, side: 유리가 있는 반폭, bar: 빨갛게 켜지는 뒤 등 [뒤쪽 z, 아래, 위]
// belt: 유리가 시작되는 높이, peak: 지붕 높이, up: 실내를 올리는 양, tail: 꼬리등 자리
const LIST = { gyul: { belt: 1.0, floor: [-1.0, .74, .6], peak: 1.6, up: .13, seat: .33, tail: [.545, .745, -1.72, .062] },
  ev: { belt: 1.15, low: .0100, side: .935, roof: 1, floor: [-1.35, 1.02, .74], dash: .05, up: .17, seat: .41, bar: [-1.75, 1.0, 1.135] },
  // wind: 지붕 없는 차. [배율, 세로 이동, 앞뒤 이동] 앞유리 자리를 모양으로 찾고, 실내 가죽은 그대로 둔 채 차체만 색을 바꾼다
  noeul: { belt: .844, wind: [4.15, .0149, -.04], bar: [-99, 0, 0], up: 0, seat: .27, sx: .325, sz: -.37 },
  // fx: 유리, 지킬 색, 뒤 등을 모양으로 찾는 차. own: 실내가 모형에 있다, sw: 운전대 자리 [옆, 높이, 앞뒤]
  haneul: { belt: 1.1, fx: 1, floor: [-1.35, .95, .70], dash: .05, up: .12, seat: .30, sz: -.20, sx: .33, fan: .97 },
  pado: { belt: 1.4, fx: 1, own: 1, up: 0, seat: .60, sx: .34, sz: -.12, sw: [.34, 1.40, .30], at: [.4635, 1.476, -2.079] },
  dozer: { belt: 1.4, fx: 1, seat: .86, sx: .27, sz: -.42 },
  oreum: { belt: 1.355, peak: 1.93, side: .90, hi: .055, floor: [-1.8, .82, .72], dash: .05, up: .18, seat: .6, bar: [-1.9, 1.06, 1.31] } };
// 꾸러미 읽기: 머리말 + 점, 법선, 그림 자리, 면
const parts = b => { const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), at = 4 + n; return [h, h.parts.map(d => {
  const q = (i, A) => new A(b, at + d.o[i][0], d.o[i][1]), g = new T.BufferGeometry(), s = q(0, Int16Array), f = new Float32Array(d.n * 3); for (let i = 0; i < d.n; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = s[i * 4 + k] * d.s;
  g.setAttribute('position', new T.BufferAttribute(f, 3)); g.setAttribute('normal', new T.BufferAttribute(q(1, Int8Array), 4, true)); g.setAttribute('uv', new T.BufferAttribute(q(2, Uint16Array), 2, true)); g.setIndex(new T.BufferAttribute(q(3, Uint16Array), 1)); g.computeBoundingSphere(); if (!d.o[4]) return [g];
  const c = g.clone(); c.setIndex(new T.BufferAttribute(q(4, Uint16Array), 1)); return [g, c]; })]; };
// 길 위의 감귤: 가까이 있는 것만 이 모형으로 그린다
export async function loadFruit(base = '') { const [b, map] = await Promise.all([fetch(`${base}assets/cars3d/orange.bin?v=1`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }), new T.TextureLoader().loadAsync(`${base}assets/cars3d/orange.webp?v=1`)]); map.flipY = false; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return { g: parts(b)[1][0][0], m: new T.MeshStandardMaterial({ map, roughness: .42, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .22 }) }; }
export async function loadModels(base = '') {
  const tl = new T.TextureLoader();
  await Promise.all(Object.entries(LIST).map(async ([id, o]) => {
    try {
      const p = `${base}assets/cars3d/${id}`, tex = async (n, srgb) => { const t = await tl.loadAsync(`${p}${n}.webp?v=1`); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
      const get = async () => { const r = await fetch(`${p}.bin?v=4`); if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }, [b, map, mr, nm] = await Promise.all([get(), tex('', 1), tex('_m'), tex('_n')]);
      const [h, G] = parts(b);
      MODELS[id] = { ...o, id, body: G[0][0], cab: G[0][1], wheel: G[1][0], wz: h.wz, wx: h.wx, map, mr, nm }; if (h.names) { const m = MODELS[id]; m.wind = [h.k, h.oy, h.dz]; m.bar = [-99, 0, 0]; h.names.forEach((n, i) => { if (i) m[n] = G[i][0]; }); }
    } catch (e) { console.warn('3D 차 모형을 불러오지 못해 기본 모형을 씁니다', id, e); }
  }));
}
// 유리: 창 높이에 있는 어두운 무채색
const HEAD = `varying vec3 vCar; uniform vec3 uA, uB; uniform float uBelt; uniform vec4 uCut; uniform vec4 uBar; uniform vec4 uWin;
// 앞유리: 휘어진 유리면에서 얼마나 떨어졌는지와 테두리 안쪽인지를 본다
float windK(){ vec3 p = vec3((vCar.z - uWin.z) / uWin.x, (vCar.y - uWin.y) / uWin.x, abs(vCar.x) / uWin.x); float q = p.z * p.z, d = p.x - (.072 + (.264 - p.y) * 1.30 - 1.85 * q - 40. * q * q);
  return step(-.017, d) * step(d, .007) * step(.2312 - .70 * q, p.y) * step(p.y, .2848 - .006 * pow(p.z / .12, 6.5)) * step(p.z, .149 + (.264 - p.y) * .28); }
// 뒤 등: 위 줄은 빨갛게 켜지고, 아래 주황 등은 색만 지킨다
float tailK(float a, float b){ vec3 p = vec3((vCar.z - uWin.z) / uWin.x, (vCar.y - uWin.y) / uWin.x, abs(vCar.x) / uWin.x); return step(p.x, -.44) * step(.093, p.z) * step(p.z, .158) * step(a, p.y) * step(p.y, b); }
// 차체 칠: 가죽과 나무는 노란 기가 있어 빠지고, 좌석 둘레는 통째로 뺀다
float paintK(vec3 c){ vec3 p = vec3((vCar.z - uWin.z) / uWin.x, (vCar.y - uWin.y) / uWin.x, abs(vCar.x) / uWin.x); float r = max(c.r, .004), t = step(-.262, p.x) * step(p.x, .085) * step(p.z, .172) * step(.186, p.y), hi = step(.118, p.y) * (1. - t); return smoothstep(mix(.16, .05, hi), mix(.34, .15, hi), (c.r - c.g) / r) * smoothstep(-.13 - .24 * hi, -.06 - .24 * hi, (c.b - c.g) / r) * (1. - step(-.235, p.x) * step(p.x, .075) * step(p.z, .142) * step(p.y, .235)); }
vec3 cTx;
/*FX*/
vec3 rawP(){ return vec3((vCar.z - uWin.z) / uWin.x, (vCar.y - uWin.y) / uWin.x, vCar.x / uWin.x); }
float carGlass(vec3 c){ if (uWin.w > 1.5) return fxGlass(rawP()); if (uWin.w > .5) return windK(); float m = max(c.r, max(c.g, c.b)), s = m - min(c.r, min(c.g, c.b)); return step(uBelt, vCar.y) * step(uCut.x, m) * step(abs(vCar.x), uCut.y) * (1. - smoothstep(.075 + uCut.w, .115 + uCut.w, m)) * (1. - smoothstep(.03, .06, s)); }`;
// 차마다 다른 모양 규칙. p: 모형 좌표(x 앞, y 위, z 옆), c: 그림 색. 유리 / 칠하지 않을 자리 / 뒤 등 / 까맣게 할 지붕
const FX = {
  haneul: `float fxGlass(vec3 p){ float z = abs(p.z), a = p.x + .05, lo = p.x < -.15 ? .256 + (-.15 - p.x) * .39 : .256 - (p.x + .15) * .055, hi = .326 - (a < 0. ? 1.4 : 2.4) * a * a;
  return max(step(.048, p.x) * step(p.x, .236 - 2.6 * z * z) * step(z, .121 + (p.x - .04) * .28) * step(.238, p.y), max(step(-.342 + 1.2 * z * z, p.x) * step(p.x, -.206) * step(z, .112) * step(.285, p.y), step(.128, z) * step(lo + .003, p.y) * step(p.y, hi - .004) * step(.004, abs(p.x + .149)) * step(-.222, p.x))); }
float fxLamp(vec3 p){ float z = abs(p.z); return step(p.x, -.40) * step(.085, z) * step(z, .197) * step(abs(p.y - .2175), mix(.004, .0195, clamp((z - .085) / .06, 0., 1.))); }
float fxKeep(vec3 p){ return fxLamp(p); } float fxRoof(vec3 p){ return step(.262, p.y); } float fxAll(vec3 p){ return 0.; }`,
  pado: `float fxGlass(vec3 p){ return 0.; }
float fxLamp(vec3 p){ return step(p.x, -.455) * step(.222, p.y) * step(p.y, .2545) * step(.138, abs(p.z)) * step(abs(p.z), .182); }
float fxKeep(vec3 p){ float z = abs(p.z), pale = 1. - smoothstep(.62, .76, (cTx.r - cTx.g) / max(cTx.r, .004)); return max(max(step(.486, p.y), step(.4745, p.y) * step(.054, length(p.xz + vec2(.112, .01)))), max(step(p.x, -.455) * step(.225, p.y) * step(p.y, .285) * step(.149, z) * step(z, .173), pale * max(step(.4, abs(p.x)) * step(.170, p.y) * step(p.y, .201) * step(.143, z) * step(z, .181), step(.2, z) * step(.172, p.y) * step(p.y, .247)))); }
float fxRoof(vec3 p){ return 0.; } float fxAll(vec3 p){ return 0.; }`,
  dozer: `float fxGlass(vec3 p){ float z = abs(p.z), h = p.y - .47;
  return max(step(.160, z) * step(.472, p.y) * step(p.y, .732) * max(step(-.383 + h * .08, p.x) * step(p.x, -.262), step(-.222, p.x) * step(p.x, -.014 - h * .12)), max(step(-.06, p.x) * step(p.x, .02) * step(z, .176 - h * .04) * step(.508, p.y) * step(p.y, .728), step(p.x, -.350) * step(-.42, p.x) * step(z, .180 - h * .03) * step(.476, p.y) * step(p.y, .734))); }
float fxLamp(vec3 p){ return step(p.x, -.43) * step(.335, p.y) * step(p.y, .376) * step(.22, abs(p.z)) * step(abs(p.z), .282); }
float fxKeep(vec3 p){ return max(fxLamp(p), max(step(p.x, -.45) * step(.078, p.y) * step(p.y, .137) * step(.08, abs(p.z)) * step(abs(p.z), .195), step(.8155, p.y))); }
float fxRoof(vec3 p){ return 0.; } float fxAll(vec3 p){ return step(.7475, p.y); }` };
const NOFX = 'float fxGlass(vec3 p){ return 0.; } float fxLamp(vec3 p){ return 0.; } float fxKeep(vec3 p){ return 0.; } float fxRoof(vec3 p){ return 0.; } float fxAll(vec3 p){ return 0.; }';
function wire(m, u, body, lit, id) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD.replace('/*FX*/', FX[id] || NOFX)).replace('#include <map_fragment>', body); if (lit) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .03, .015) * barK * uBar.w;');
  }; m.customProgramCacheKey = () => 'car3d' + body.length + (FX[id] ? id : ''); return m;
}
export function dress(md, c1, c2, clear, lamp) {
  const paint = { color: new T.Color(c1) }, paint2 = { color: new T.Color(c2) }, u = { uA: { value: paint.color }, uB: { value: paint2.color }, uBelt: { value: md.belt }, uCut: { value: new T.Vector4(md.low || 0, md.side || 9, md.roof || 0, md.hi || 0) }, uBar: { value: new T.Vector4(...(md.bar || [-99, 0, 0]), 0) }, uWin: { value: new T.Vector4(...(md.wind || [1, 0, 0]), md.fx ? 2 : md.wind ? 1 : 0) } }, o = { map: md.map, metalnessMap: md.mr, roughnessMap: md.mr, normalMap: md.nm, metalness: 1, roughness: 1 };
  // 빨강은 차체 색, 창 위의 크림색은 지붕 색으로 바꾼다 (그림의 밝고 어두움은 남긴다)
  const body = wire(new T.MeshPhysicalMaterial({ ...o, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.25 }), u, `vec3 tx = texture2D(map, vMapUv).rgb; if (carGlass(tx) > .5) discard; vec3 tx0 = tx;
    float red = smoothstep(.08, .24, tx.r - max(tx.g, tx.b)) * (1. - smoothstep(.12, .3, tx.g)), roof = uWin.w > .5 ? 0. : step(uBelt + .02 - .1 * uCut.z, vCar.y) * mix(smoothstep(.55, .75, tx.r) * smoothstep(.02, .06, tx.r - tx.b), smoothstep(.09, .16, min(tx.g, tx.b)), uCut.z);
    float lum = tx.r / .60; if (uWin.w > 1.5) { cTx = tx; vec3 p = rawP(); float r0 = max(tx.r, .004), hi = step(.14, p.y); red = max(smoothstep(mix(.16, .04, hi), mix(.34, .13, hi), (tx.r - tx.g) / r0) * smoothstep(-.22, -.11, (tx.b - tx.g) / r0) * smoothstep(.006, .02, tx.r), fxAll(p)) * (1. - fxKeep(p)); lum = mix(.30 + tx.r / .50, 1.05, fxAll(p)); tx = mix(tx, vec3(.012, .014, .016), fxRoof(p) * (1. - red)); }
    else if (uWin.w > .5) { red = paintK(tx) * (1. - tailK(.1235, .1365)) * (1. - tailK(.090, .105)); lum = .30 + tx.r / .50; } tx = mix(tx, uA * clamp(lum, .25, 1.25) * .9, red); tx = mix(tx, uB * mix(clamp(tx.g / .88, .4, 1.1), 1., uCut.z), roof); 
    float barK = step(vCar.z, uBar.x) * step(uBar.y, vCar.y) * step(vCar.y, uBar.z) * smoothstep(.05, .13, min(tx0.g, tx0.b)); if (uWin.w > 1.5) barK = fxLamp(rawP()) * smoothstep(.45, .7, (tx0.r - tx0.g) / max(tx0.r, .004)) * smoothstep(.12, .3, tx0.r); else if (uWin.w > .5) barK = tailK(.1235, .1365); tx = mix(tx, vec3(.45, .02, .015), barK); diffuseColor.rgb *= tx;`, 1, md.id);
  const pane = wire(clear.clone(), u, `vec3 tx = texture2D(map, vMapUv).rgb; if (carGlass(tx) < .5) discard;`, 0, md.id); pane.map = md.map;
  const inner = wire(new T.MeshStandardMaterial({ map: md.map, roughness: 1, side: T.BackSide, envMapIntensity: .5 }), u, `vec3 tx = texture2D(map, vMapUv).rgb; if (carGlass(tx) > .5) discard; diffuseColor.rgb = vec3(.075, .066, .058);`, 0, md.id);
  const a = new T.Mesh(md.body, body), b = new T.Mesh(md.body, inner), g = new T.Mesh(md.cab, pane), rub = new T.MeshStandardMaterial({ ...o, envMapIntensity: .9 }); a.castShadow = a.receiveShadow = true; if (md.bar) a.onBeforeRender = () => { u.uBar.value.w = lamp.emissiveIntensity * 1.1; }; g.renderOrder = 3;
  return { paint, paint2, rub, parts: md.own ? [a] : [a, b, g], wheel() { const w = new T.Mesh(md.wheel, rub); w.castShadow = true; return w; } };
}
