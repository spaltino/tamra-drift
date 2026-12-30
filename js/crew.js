// 파란 수달(운전, 8살 언니)과 분홍 해달(조수석, 5살 동생). 모형은 otter.js, 여기는 자세와 앞발
import * as T from 'three';
import { loadOtter } from './otter.js?v=343';
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...o });
const mesh = (g, m) => { const e = new T.Mesh(g, m); e.castShadow = true; return e; };

// ---- 자세들. t: 시간 ----
export const POSE = {
  idle: (t, o = 0) => ({ Spine02: [0, 0, Math.sin(t * 1.9 + o) * .05], Head: [Math.sin(t * 1.3 + o) * .05, Math.sin(t * .8 + o) * .22, Math.sin(t * 1.9 + o + 1) * .1], LeftArm: [0, 0, -.45 + Math.sin(t * 1.9 + o) * .06], RightArm: [0, 0, .45 - Math.sin(t * 1.9 + o) * .06] }),
  // 신난 모습: 손은 내린 채 몸과 고개만 살랑살랑
  glad: (t, o = 0) => ({ Spine02: [-.03, 0, Math.sin(t * 3.4 + o) * .075], Head: [-.07 + Math.sin(t * 3.4 + o) * .03, Math.sin(t * .9 + o) * .16, Math.sin(t * 3.4 + o + .8) * .12], LeftArm: [Math.sin(t * 3.4 + o) * .1, 0, -.62], RightArm: [-Math.sin(t * 3.4 + o) * .1, 0, .62] }),
  run: t => { const s = Math.sin(t * 15); return { Spine02: [.14, 0, s * .1], Head: [-.12, 0, -s * .07], LeftArm: [-s * .9, 0, -.35], RightArm: [s * .9, 0, .35], LeftUpLeg: [s * .85, 0, 0], RightUpLeg: [-s * .85, 0, 0], LeftLeg: [.35 + s * .3, 0, 0], RightLeg: [.35 - s * .3, 0, 0] }; },
  jump: () => ({ Spine02: [.1, 0, 0], Head: [-.15, 0, 0], LeftArm: [-.35, 0, -.45], RightArm: [-.35, 0, .45], LeftUpLeg: [-1.1, 0, 0], RightUpLeg: [-1.1, 0, 0], LeftLeg: [1, 0, 0], RightLeg: [1, 0, 0] }),
  // 운전: st 핸들 꺾임(-1~1), lean 몸 쏠림, look 고개
  drive: (t, st = 0, lean = 0, v = 0) => ({ Spine02: [-.06, 0, lean * .8], Head: [.02 + Math.sin(t * 2.1) * .02, -st * .35, lean * .9 + Math.sin(t * 3.1) * .015 * (1 + v * .1)], LeftArm: [-.12 - st * .3, -1.15, 0], RightArm: [-.12 + st * .3, 1.15, 0], LeftForeArm: [-.1, -.35, 0], RightForeArm: [-.1, .35, 0], aim: [[.10, .06, .99], [-.12, .30, .95]], st, wheel: 1, LeftUpLeg: [-1.66, 0, 0], RightUpLeg: [-1.66, 0, 0] }),
  // 먹는 모습: 두 손으로 들고 가끔 한 입. bite 0~1
  munch: (t, bite = 0, lean = 0) => ({ Spine02: [-.05 + bite * .06, 0, lean + Math.sin(t * 2.6) * .035], Head: [-.02 + bite * .3, Math.sin(t * .7) * .16 * (1 - bite), lean + Math.sin(t * 2.6 + .5) * .06], LeftArm: [-.45, -.95, -.2], RightArm: [-.45, .95, .2], LeftForeArm: [0, -1.05, 0], RightForeArm: [0, 1.05, 0], aim: [[.15, -.30, .94], [-.62, .42, .66]], LeftUpLeg: [-1.66, 0, 0], RightUpLeg: [-1.66, 0, 0] }),
  // 조수석: 손은 무릎에 두고, 신나면 고개와 몸을 더 흔든다
  ride: (t, lean = 0, happy = 0, look = 0) => ({ Spine02: [-.06, 0, lean * 1.1 + Math.sin(t * (happy ? 6 : 2.4)) * (happy ? .07 : .04)], Head: [-.05 + Math.sin(t * 1.7) * .04 - (happy ? .08 : 0), look, lean + Math.sin(t * (happy ? 6 : 2.4) + .5) * (happy ? .13 : .08)], LeftArm: [-.2, -.75, -.35], RightArm: [-.2, .75, .35], LeftForeArm: [0, -.7, 0], RightForeArm: [0, .7, 0], aim: [[.22, -.72, .66], [-.45, -.50, .74]], LeftUpLeg: [-1.66, 0, 0], RightUpLeg: [-1.66, 0, 0] }),
};
// 차마다 앉는 자리: x 옆, z 앞뒤, y 발 높이, s 몸 크기 (cars.js의 좌석과 같은 값)
export async function loadCrew(base = '') {
  const again = id => loadOtter(id, base).catch(() => new Promise(r => setTimeout(r, 700)).then(() => loadOtter(id, base))), [su, hae] = await Promise.all([again('sudal'), again('haedal')]);
  // 운전석 시점에서 핸들을 쥔 수달 앞발 (핸들을 따라 조금만 돈다)
  const paws = new T.Group(), fur = std(0x6ba3cd), pad = std(0x3f6485), slv = std(0xe8daa2, { roughness: .9 }); for (const s of [-1, 1]) { const A = new T.Vector3(s * .145, .03, -.02), B2 = new T.Vector3(s * .25, -.34, -.52), dir = B2.clone().sub(A), arm = mesh(new T.CylinderGeometry(.036, .056, dir.length(), 16), slv); arm.position.copy(A).addScaledVector(dir, .5); arm.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize().negate()); const h = mesh(new T.SphereGeometry(.043, 16, 12).scale(1, 1.12, .85), fur); h.position.set(s * .143, .035, -.016); paws.add(arm, h); for (let i = 0; i < 4; i++) { const f = mesh(new T.SphereGeometry(.0165, 10, 8).scale(1.5, 1, 1.1), pad); f.position.set(s * .137, .003 + i * .023, .012); f.rotation.z = s * .1; paws.add(f); } }
  return { su, hae, both: [su, hae], paws };
}
