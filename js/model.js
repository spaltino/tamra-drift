// 진짜 3D 모형으로 만든 차: 차체와 바퀴를 읽고, 색 바꾸기와 비치는 유리창을 붙인다
import * as T from 'three';
export const MODELS = {};
// roof: 1이면 창 위의 밝은 무채색을 모두 지붕 색으로, floor: 실내 바닥 [뒤, 앞, 반폭], dash: 계기판을 내리는 양
// hi: 유리가 밝게 그려진 차는 이만큼 더 밝은 곳까지 유리로 본다
// low: 이보다 어두우면 창틀, side: 유리가 있는 반폭, bar: 빨갛게 켜지는 뒤 등 [뒤쪽 z, 아래, 위]
// belt: 유리가 시작되는 높이, peak: 지붕 높이, up: 실내를 올리는 양, tail: 꼬리등 자리
const LIST = { gyul: { belt: 1.0, floor: [-1.0, .74, .6], peak: 1.6, up: .13, seat: .33, tail: [.545, .745, -1.72, .062] },
  ev: { belt: 1.15, low: .0100, side: .935, roof: 1, floor: [-1.35, 1.02, .74], dash: .05, up: .17, seat: .41, bar: [-1.75, 1.0, 1.135] },
  oreum: { belt: 1.355, peak: 1.93, side: .90, hi: .055, floor: [-1.8, .82, .72], dash: .05, up: .18, seat: .6, bar: [-1.9, 1.06, 1.31] } };
export async function loadModels(base = '') {
  const tl = new T.TextureLoader();
  await Promise.all(Object.entries(LIST).map(async ([id, o]) => {
    try {
      const p = `${base}assets/cars3d/${id}`, tex = async (n, srgb) => { const t = await tl.loadAsync(`${p}${n}.webp?v=1`); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
      const get = async () => { const r = await fetch(`${p}.bin?v=2`); if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }, [b, map, mr, nm] = await Promise.all([get(), tex('', 1), tex('_m'), tex('_n')]);
      const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), at = 4 + n, G = h.parts.map(d => {
        const q = (i, A) => new A(b, at + d.o[i][0], d.o[i][1]), g = new T.BufferGeometry(), s = q(0, Int16Array), f = new Float32Array(d.n * 3); for (let i = 0; i < d.n; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = s[i * 4 + k] * d.s;
        g.setAttribute('position', new T.BufferAttribute(f, 3)); g.setAttribute('normal', new T.BufferAttribute(q(1, Int8Array), 4, true)); g.setAttribute('uv', new T.BufferAttribute(q(2, Uint16Array), 2, true)); g.setIndex(new T.BufferAttribute(q(3, Uint16Array), 1)); g.computeBoundingSphere(); if (!d.o[4]) return [g];
        const c = g.clone(); c.setIndex(new T.BufferAttribute(q(4, Uint16Array), 1)); return [g, c]; });
      MODELS[id] = { ...o, body: G[0][0], cab: G[0][1], wheel: G[1][0], wz: h.wz, wx: h.wx, map, mr, nm };
    } catch (e) { console.warn('3D 차 모형을 불러오지 못해 기본 모형을 씁니다', id, e); }
  }));
}
// 유리: 창 높이에 있는 어두운 무채색
const HEAD = `varying vec3 vCar; uniform vec3 uA, uB; uniform float uBelt; uniform vec4 uCut; uniform vec4 uBar;
float carGlass(vec3 c){ float m = max(c.r, max(c.g, c.b)), s = m - min(c.r, min(c.g, c.b)); return step(uBelt, vCar.y) * step(uCut.x, m) * step(abs(vCar.x), uCut.y) * (1. - smoothstep(.075 + uCut.w, .115 + uCut.w, m)) * (1. - smoothstep(.03, .06, s)); }`;
function wire(m, u, body, lit) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <map_fragment>', body); if (lit) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1., .03, .015) * barK * uBar.w;');
  }; m.customProgramCacheKey = () => 'car3d' + body.length; return m;
}
export function dress(md, c1, c2, clear, lamp) {
  const paint = { color: new T.Color(c1) }, paint2 = { color: new T.Color(c2) }, u = { uA: { value: paint.color }, uB: { value: paint2.color }, uBelt: { value: md.belt }, uCut: { value: new T.Vector4(md.low || 0, md.side || 9, md.roof || 0, md.hi || 0) }, uBar: { value: new T.Vector4(...(md.bar || [-99, 0, 0]), 0) } }, o = { map: md.map, metalnessMap: md.mr, roughnessMap: md.mr, normalMap: md.nm, metalness: 1, roughness: 1 };
  // 빨강은 차체 색, 창 위의 크림색은 지붕 색으로 바꾼다 (그림의 밝고 어두움은 남긴다)
  const body = wire(new T.MeshPhysicalMaterial({ ...o, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.25 }), u, `vec3 tx = texture2D(map, vMapUv).rgb; if (carGlass(tx) > .5) discard; vec3 tx0 = tx;
    float red = smoothstep(.08, .24, tx.r - max(tx.g, tx.b)) * (1. - smoothstep(.12, .3, tx.g)), roof = step(uBelt + .02 - .1 * uCut.z, vCar.y) * mix(smoothstep(.55, .75, tx.r) * smoothstep(.02, .06, tx.r - tx.b), smoothstep(.09, .16, min(tx.g, tx.b)), uCut.z);
    tx = mix(tx, uA * clamp(tx.r / .60, .25, 1.25) * .9, red); tx = mix(tx, uB * mix(clamp(tx.g / .88, .4, 1.1), 1., uCut.z), roof); 
    float barK = step(vCar.z, uBar.x) * step(uBar.y, vCar.y) * step(vCar.y, uBar.z) * smoothstep(.05, .13, min(tx0.g, tx0.b)); tx = mix(tx, vec3(.45, .02, .015), barK); diffuseColor.rgb *= tx;`, 1);
  const pane = wire(clear.clone(), u, `vec3 tx = texture2D(map, vMapUv).rgb; if (carGlass(tx) < .5) discard;`); pane.map = md.map;
  const inner = wire(new T.MeshStandardMaterial({ map: md.map, roughness: 1, side: T.BackSide, envMapIntensity: .5 }), u, `vec3 tx = texture2D(map, vMapUv).rgb; if (carGlass(tx) > .5) discard; diffuseColor.rgb = vec3(.075, .066, .058);`);
  const a = new T.Mesh(md.body, body), b = new T.Mesh(md.body, inner), g = new T.Mesh(md.cab, pane), rub = new T.MeshStandardMaterial({ ...o, envMapIntensity: .9 }); a.castShadow = a.receiveShadow = true; if (md.bar) a.onBeforeRender = () => { u.uBar.value.w = lamp.emissiveIntensity * 1.1; }; g.renderOrder = 3;
  return { paint, paint2, parts: [a, b, g], wheel() { const w = new T.Mesh(md.wheel, rub); w.castShadow = true; return w; } };
}
