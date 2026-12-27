// 화질 조절: 느리면 해상도나 풀을 줄여 보고, 정말 빨라졌을 때만 그대로 둔다.
// 저전력 모드처럼 기기가 스스로 초당 30장으로 묶은 때는 줄여도 빨라지지 않으니 바로 선명하게 되돌린다
export class Crisp {
  // top, low: 가장 선명한 배율과 더 내리지 않는 배율 / set(배율) / thin(): 풀을 줄이고 되돌리는 함수를 준다(줄일 것이 없으면 0)
  constructor(o) { Object.assign(this, o); this.pr = o.pr ?? o.top; this.roof = o.top; this.a = []; this.skip = 0; this.good = 0; this.no = {}; this.hold = 0; this.rest = this.wait = 40; }
  put(p) { this.pr = p; this.set(p); this.skip = 10; }
  // 화면 크기나 방향이 바뀌면 가장 선명한 배율도 다시 정한다
  limit(top, low) { const max = this.pr >= this.top - .001; this.top = this.roof = top; this.low = low; this.try = null; this.a = []; this.put(max ? top : Math.max(low, Math.min(this.pr, top))); }
  tick(ms) {
    if (ms > 250 || ms <= 0) return; if (this.skip > 0) { this.skip--; return; } this.a.push(ms); if (this.a.length < 45) return;
    const m = this.a.sort((x, y) => x - y)[22], t = this.try; this.a = []; this.ms = m;
    if (t) { this.try = null;
      if (t.up) { if (m > Math.max(19.5, t.m * 1.12)) { this.roof = t.was; this.put(t.was); this.hold = 20; return; } }
      else if (m > t.m * .9) { t.undo(); this.no[t.k] = 1; } }
    if (this.hold > 0) this.hold--; else if (this.roof < this.top) { this.roof = Math.min(this.top, this.roof * 1.09); this.hold = 20; }
    if (m <= 24) this.low1 = 0;
    if (m > 24) { this.good = 0;
      if (!this.no.pr && !this.low1 && this.pr > this.low + .01) { this.low1 = 1; const was = this.pr; this.try = { k: 'pr', m, undo: () => this.put(was) }; this.put(this.low); return; }
      if (!this.no.thin) { const undo = this.thin(); if (undo) { this.try = { k: 'thin', m, undo: () => { undo(); this.skip = 10; } }; this.skip = 10; return; } this.no.thin = 1; }
      if (this.pr < this.roof - .01) return this.up(m); // 더 줄여도 안 빨라지면, 느려지지 않는 데까지 다시 선명하게
      if (--this.wait < 0) { this.no = {}; this.low1 = 0; this.wait = this.rest *= 3; } }
    else if (m < 18 && this.pr < this.roof - .01 && ++this.good >= 2) { this.good = 0; this.up(m); }
  }
  up(m) { this.try = { up: 1, m, was: this.pr }; this.put(Math.min(this.roof, this.pr * 1.09)); }
}
