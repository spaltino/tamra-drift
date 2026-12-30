// 떡도날드 파워업: 버거는 빨라지기, 에이드는 특수 능력(무료 차는 연료) 충전, 감자튀김은 안전 점수
const SIDE = /ade|fries|ice|ring|shake/, SAFER = /fries|ring/, CUP = /ade|shake/, SEC = 20, FAST = 1.35, PUSH = 1.6, SAFE = 10;
export class Power {
  constructor(o) { this.o = o; this.$ = i => document.getElementById(i); this.t = this.k = this.stock = this.guard = 0; }
  get skill() { const { me, G } = this.o, c = me?.c; return c ? c.boost ? G.boost : c.dozer ? G.giant : c.boat ? G.pals : null : null; }
  get ran() { return this.k > .01; }
  // 메뉴에 보여 줄 효과. 차에 따라 에이드의 효과가 다르다
  tell(id) { const c = this.o.me.c; return !SIDE.test(id) ? `${SEC}초 빨라지기` : SAFER.test(id) ? `안전 점수 +${SAFE}` : id == 'ice' ? '달콤한 간식' : c.fly ? `${SEC}초 빨라지기` : this.skill ? 'F 능력 충전' : c.ev ? '배터리 가득' : '기름 가득'; }
  reset() { this.t = this.k = this.stock = this.guard = 0; this.ui(); }
  eat(L, from = '떡도날드') { this.cup = from == '떡도날드' ? '한라봉에이드' : '밀크쉐이크';
    const { G, me, sound, toast } = this.o, S = [], c = me.c; let n = L.filter(i => !SIDE.test(i)).length;
    if (L.some(i => CUP.test(i))) { if (c.fly) n++; else if (this.skill) { const a = this.skill; if (a.cool > 0) { a.cool = 0; a.ui(); S.push('F 능력 충전'); } else { this.stock = 1; S.push('F 능력 한 번 더'); } } else { G.fuel.fill1(); S.push(c.ev ? '배터리 가득' : '기름 가득'); } }
    if (n) { this.t += n * SEC; S.unshift(`${n * SEC}초 빨라지기`); }
    const sn = L.filter(i => SAFER.test(i)).length * SAFE; if (sn) { const up = Math.min(sn, 100 - G.safe); G.safe += up; this.$('safe').textContent = G.safe; this.guard += sn - up; S.push(up == sn ? `안전 점수 +${sn}` : `감점 ${this.guard}점 막기`); }
    if (S.length) [523, 659, 784, 1047].forEach((f, i) => sound.note(f, .2, i * .07, 'triangle', .12)); toast(S.length ? `${from} 파워! ${S.join(' · ')}` : '배도 부르고, 다시 출발!', 3.6); this.ui();
  }
  // 최고 속도와 힘. 이미 특수 능력으로 달리는 중이면 그 속도를 그대로 둔다
  top(v, base) { return this.t > 0 && v <= base ? v * FAST : v; }
  get push() { return this.t > 0 ? PUSH : 1; }
  soak(n) { const u = Math.min(n, this.guard); this.guard -= u; return n - u; }
  step(dt) {
    const { G, toast, sound } = this.o, run = G.mode == 'drive';
    if (run && this.t > 0) { this.t -= dt; if (this.t <= 0) { this.t = 0; toast('버거 파워 끝! 맛있게 잘 먹었어요', 2); } }
    const a = run && this.stock ? this.skill : null; if (a && a.on <= 0 && a.cool > 0) { a.cool = 0; this.stock = 0; a.ui(); sound.pick(3); toast(this.cup + ' 덕분에 바로 충전! F를 또 쓸 수 있어요', 2.8); }
    this.k += ((run && this.t > 0 ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 2)); this.ui();
  }
  ui() { const w = this.t > 0 ? `${Math.ceil(this.t)}초` : ''; if (w != this.w) { this.w = w; this.$('pwT').textContent = w; this.$('pw').classList.toggle('on', !!w); } }
}
