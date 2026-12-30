// 트리포로 만든 수달(언니)과 해달(동생). 관절은 여기서 심는다: 몸, 고개, 두 팔, 두 다리
import * as T from 'three';
import { clamp, lerp, sm, rest } from './map.js?v=343';
const E = new T.Euler(), A = new T.Vector3(), K = 1.2, UP = {}, BONE = ['root', 'Spine02', 'Head', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm', 'LeftUpLeg', 'RightUpLeg'], KID = { Spine02: 'root', Head: 'Spine02', LeftArm: 'Spine02', RightArm: 'Spine02', LeftForeArm: 'LeftArm', RightForeArm: 'RightArm', LeftUpLeg: 'root', RightUpLeg: 'root' };
// at: 관절 자리(키 1), arm: 쉬는 팔의 방향, eye: [옆, 높이, 가로, 세로], lid: 눈꺼풀 색
export const LOOK = {
  sudal: { at: { root: [0, 0, 0], Spine02: [0, .20, -.02], Head: [0, .585, -.04], Arm: [.185, .485, -.01], ForeArm: [.29, .385, -.005], UpLeg: [.11, .13, 0] }, arm: [.79, -.61, 0], eye: [.118, .811, .038, .041], lid: 0x7ea9d0 },
  haedal: { at: { root: [0, 0, 0], Spine02: [0, .20, -.02], Head: [0, .565, -.04], Arm: [.185, .475, -.01], ForeArm: [.27, .39, -.005], UpLeg: [.11, .13, 0] }, arm: [.74, -.67, 0], eye: [.115, .804, .036, .038], lid: 0xe3a9b8, up: .18, k: .85 },
};
const tex = (u, c) => new Promise((r, e) => new T.TextureLoader().load(u, t => { t.colorSpace = c ? T.SRGBColorSpace : T.NoColorSpace; t.flipY = false; t.anisotropy = 4; r(t); }, 0, e));
export async function loadOtter(id, base = '') {
  const [b, map, nm] = await Promise.all([fetch(`${base}assets/pals/${id}.bin?v=1`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }), tex(`${base}assets/pals/${id}.webp?v=1`, 1), tex(`${base}assets/pals/${id}_n.webp?v=1`)]);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, new DataView(b).getUint32(0, true)))), s = 4 + new DataView(b).getUint32(0, true), at = (C, i) => new C(b, s + h.o[i][0], h.o[i][1] / C.BYTES_PER_ELEMENT); await rest();
  return new Otter(h.n, at(Int16Array, 0), at(Int8Array, 1), at(Uint16Array, 2), at(Uint16Array, 3), map, nm, LOOK[id]);
}
class Otter {
  constructor(n, p, nor, uv, ix, map, nm, L) {
    const P = new Float32Array(n * 3), SI = new Uint8Array(n * 4), SW = new Float32Array(n * 4), hy = Math.hypot, sh = L.at.Arm, el = L.at.ForeArm;
    for (let i = 0; i < n; i++) {
      const x = p[i * 4] / 32767, y = p[i * 4 + 1] / 32767, z = p[i * 4 + 2] / 32767; P.set([x * K, y * K, z * K], i * 3);
      // 고개, 팔, 다리의 몫. 나머지는 몸
      const ax = Math.abs(x), l = x > 0 ? 3 : 5, edge = y > .36 ? .195 : .195 + (.36 - y) * .9, hd = sm(.575, .635, y + Math.max(0, z - .08) * .25), arm = y > .24 && y < .575 ? sm(-.03, .05, ax - edge) * (1 - sm(.50, .56, y)) : 0, fo = arm * sm(.10, .19, (ax - sh[0]) * L.arm[0] + (y - sh[1]) * L.arm[1]), leg = y < .15 && ax > .03 && z > -.12 ? 1 - sm(.09, .135, y) : 0;
      const w = [[2, hd], [l, (arm - fo) * (1 - hd)], [l + 1, fo * (1 - hd)], [x > 0 ? 7 : 8, leg]].filter(q => q[1] > .002).slice(0, 3); let r = 1; w.forEach(([k, v], j) => { SI[i * 4 + j] = k; SW[i * 4 + j] = v; r -= v; }); SI[i * 4 + 3] = 1; SW[i * 4 + 3] = Math.max(0, r);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(nor, 4), 3, 0, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(SW, 4)); g.setIndex(new T.BufferAttribute(ix, 1));
    this.g = new T.Group(); this.b = {}; this.cur = {}; this.t = Math.random() * 3; this.y = 0; this.L = L; this.sit = { value: 0 }; this.shut = { value: 0 };
    const pos = k => { const s = /^Right/.test(k) ? -1 : 1, q = L.at[k.replace(/^(Left|Right)/, '')]; return new T.Vector3(q[0] * s * K, q[1] * K, q[2] * K); }, bones = BONE.map(k => { const o = new T.Bone(); o.name = k; o.position.copy(pos(k)); if (KID[k]) o.position.sub(pos(KID[k])); this.b[k] = { o }; return o; }); BONE.forEach(k => KID[k] && this.b[KID[k]].o.add(this.b[k].o));
    for (const [k, s] of [['Left', 1], ['Right', -1]]) { const e = new T.Bone(); e.name = k + 'Hand'; e.position.set(L.arm[0] * s, L.arm[1], 0).multiplyScalar(.15 * K); this.b[k + 'ForeArm'].o.add(e); }
    const m = new T.MeshStandardMaterial({ map, normalMap: nm, roughness: .86, metalness: 0 }), e = L.eye; m.onBeforeCompile = q => {
      Object.assign(q.uniforms, { uSit: this.sit, uShut: this.shut, uEye: { value: new T.Vector4(...e) }, uLid: { value: new T.Color(L.lid) } });
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest=position/${K.toFixed(2)};`);
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;uniform float uSit,uShut;uniform vec4 uEye;uniform vec3 uLid;').replace('#include <map_fragment>', `#include <map_fragment>
if(uSit>.5&&vRest.y<.165)discard;
vec2 ey=vec2(abs(vRest.x)-uEye.x,vRest.y-uEye.y)/uEye.zw;float ed=length(ey),eF=step(.02,vRest.z)*(1.-smoothstep(.86,1.02,ed));
if(uShut>.02&&ed<1.25&&vRest.z>.02){float ln=mix(1.1,-.62,uShut)+ey.x*ey.x*.32*uShut,c=smoothstep(-.03,.03,ey.y-ln)*(1.-smoothstep(1.08,1.24,ed));diffuseColor.rgb=mix(diffuseColor.rgb,uLid,c);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.025,.03),(1.-smoothstep(.05,.13,abs(ey.y-ln)))*(1.-smoothstep(.95,1.1,ed)));eF*=1.-c;}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,eF);{float nz=step(.2,vRest.z)*step(.72,vRest.y)*step(vRest.y,.81)*step(abs(vRest.x),.056)*(1.-smoothstep(.10,.22,diffuseColor.r));roughnessFactor=mix(roughnessFactor,.34,nz);}');
    }; m.customProgramCacheKey = () => 'otter';
    const o = this.mesh = new T.SkinnedMesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.add(this.b.root.o); this.g.add(o); o.updateMatrixWorld(true); o.bind(new T.Skeleton(bones));
    this.up = L.up ?? .12; this.k = L.k ?? .93; this.grip = null; this.len = this.b.LeftForeArm.o.position.length();
  }
  thin() { }
  wear(o, bone) { this.g.add(o); this.g.updateMatrixWorld(true); this.b[bone].o.attach(o); return o; }
  // 목표 자세로 부드럽게 옮긴다. p.aim: 왼팔의 [위팔 방향, 아래팔 방향], p.st: 핸들을 꺾은 만큼 두 손이 엇갈린다
  pose(p, dt, k = 14) {
    if (dt < 1) this.t += dt; const bl = this.t % 3.7, e = dt >= 1 ? 1 : 1 - Math.exp(-dt * k), L = this.L; this.shut.value = p.shut ? 1 : bl < .18 ? Math.sin(bl / .18 * Math.PI) : 0;
    for (const n of ['Spine02', 'Head', 'LeftUpLeg', 'RightUpLeg']) { const a = this.cur[n] ||= [0, 0, 0], t = this.sit.value && /Leg/.test(n) ? UP : p[n] || UP; for (let i = 0; i < 3; i++) a[i] = lerp(a[i], t[i] || 0, e); this.b[n].o.quaternion.setFromEuler(E.set(...a)); }
    for (const [n, s] of [['Left', 1], ['Right', -1]]) { let aim = p.aim || [[.62, -.78, .06], [.60, -.79, .12]], c = this.cur[n] ||= [...aim[0], ...aim[1]].map((v, i) => i % 3 ? v : v * s), up = (p.st || 0) * s; let far = 1;
      if (p.wheel && this.grip) { // 핸들의 왼쪽·오른쪽을 찾아 손을 뻗는다
        const u = this.b[n + 'Arm'].o, a = clamp((p.st || 0) * .5, -.42, .42), sp = this.b.Spine02.o; if (s > 0) { const w = this.grip; sp.updateWorldMatrix(true, false); M1.copy(sp.matrixWorld).invert(); if (w.parent) { w.updateWorldMatrix(true, false); M1.multiply(w.matrixWorld); } else { w.updateMatrix(); M1.multiply(this.g.parent.matrixWorld).multiply(w.matrix); } /* 핸들이 차체에 붙은 차는 자리만 안다 */ }
        V3.set(Math.cos(a) * .125 * s, Math.sin(a) * .125 * s + .06, -.02).applyMatrix4(M1).sub(u.position); const d = V3.length(), y = V3.y / d; aim = [[V3.x / d + .30 * s, y - .28, V3.z / d], [V3.x / d - .22 * s, y + .16, V3.z / d]].map(q => [q[0] * s, q[1], q[2]]); far = clamp(d / (this.len + .15 * K), .9, 1.5);
      }
      const F = this.b[n + 'ForeArm'].o, up0 = p.wheel && this.grip ? 0 : up; F.position.setLength(lerp(F.position.length(), this.len * far, e));
      aim.forEach((d, j) => { c[j * 3] = lerp(c[j * 3], d[0] * s, e); c[j * 3 + 1] = lerp(c[j * 3 + 1], d[1] - up0 * .3, e); c[j * 3 + 2] = lerp(c[j * 3 + 2], d[2], e); });
      A.set(L.arm[0] * s, L.arm[1], L.arm[2]).normalize(); const u = this.b[n + 'Arm'].o, f = this.b[n + 'ForeArm'].o; u.quaternion.setFromUnitVectors(A, V1.set(c[0], c[1], c[2]).normalize()); V2.set(c[3], c[4], c[5]).normalize().applyQuaternion(Q1.copy(u.quaternion).invert()); f.quaternion.setFromUnitVectors(A, V2); }
  }
}
const V1 = new T.Vector3(), V2 = new T.Vector3(), Q1 = new T.Quaternion(), V3 = new T.Vector3(), M1 = new T.Matrix4();
