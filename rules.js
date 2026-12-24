// 게임 규칙. 화면과 무관해서 node로 시험할 수 있다. 무작위가 없다: 같은 입력이면 항상 같은 결과.
// 원리는 하나: 소리는 동그랗게 퍼지고, 닿은 것은 모두 소리 난 곳으로 반응한다.
// 단위: 방의 가로 = 1, 층 높이 = .49. x는 0~1, f는 층(0이 맨 아래)
const R = {
  floor: .49, walk: .17, ringSpeed: 1.3, throwRange: .52, flight: .45,
  touch: .11,           // 할머니는 앞뒤 어디든 이만큼 가까이에서 움직이면 알아챈다. 그래서 숨거나 꾀어내야 지나간다
  grace: .55,           // 불빛 안에서 움직인 시간이 모두 합쳐 이만큼이면 들킨다(초). 멈추면 천천히 줄지만 memo만큼은 잊지 않는다. 불빛을 벗어나야 다 잊는다
  cool: .3, memo: .4,   // 멈췄을 때 1초에 줄어드는 양, 움직인 시간 중 끝까지 기억하는 비율
  jump: .42, leap: .24, land: .3, // 폴짝: 공중에 있는 시간(초), 속도, 내려앉아 못 움직이는 시간. 내려앉을 때 쿵 소리가 난다. 걷기보다 빠르면 안 된다
  board: .055,          // 청소기에 이만큼 가까이서 멈추면 올라탄다
  kidAwake: 4.5, dogNear: .1, dogSpeed: .42, robotSpeed: .2, climb: 1.1,
  stroll: .11, hurry: .17, rest: 2.2, check: 3.6, // 할머니: 돌아다니는 속도, 소리 난 곳으로 가는 속도, 끝에서 쉬는 시간, 소리 난 곳을 살피는 시간
  near: .22, sniff: .25, // 할머니가 이만큼 가까이에서 보면 멈춰 있어도 의심이 1초에 sniff만큼 찬다. 70%까지만 차서 멈춰 있는 동안에는 절대 안 들킨다. 숨으면 안 찬다
  doll: .045,           // 산타 인형 앞에서 이만큼 가까이 걸어가면 노래한다. 뛰어넘거나, 이미 노래하는 동안(cd) 지나가면 괜찮다
  hide: .06,            // 숨을 곳에 이만큼 가까이서 멈추면 숨는다
  loud: { bell: .45, duck: .45, scream: .66, bark: .57, thud: .26, doll: .72, cough: .95 },
};
const sees = (g, w) => w.f === g.dad.f && !g.dad.hid && (w.k === 'gran' ? w.awake && ((g.dad.x - w.x) * w.dir > 0 || Math.abs(g.dad.x - w.x) < R.touch) : w.k === 'kid' ? w.wake > 0 && g.dad.x < w.x : false);

function newGame(L) {
  return {
    L, t: 0, ev: [], over: null, caught: 0, seen: 0, memo: 0, rings: [], need: 0, idle: 0, help: 0,
    dad: { f: L.start[0], x: L.start[1], dir: L.start[1] > .5 ? -1 : 1, moving: false, lock: 0, climb: 0, to: 0, ride: false, air: 0, land: 0, x0: 0, hid: false },
    bells: Array.from({ length: L.bells }, (_, i) => ({ i, held: true, f: 0, x: 0, fly: 0, x0: 0 })),
    things: L.things.map((o, i) => ({ i, awake: false, dir: -1, wake: 0, tx: null, cd: 0, delay: 0, sing: 0, gone: false, on: true, rest: 0, nap: o.doze ? o.doze[0] : 0, ...o })),
    facts: { throws: 0, bells: 0, ride: 0, rideSeen: 0, sweep: 0, scream: 0, bark: 0, doll: 0, duckDog: 0, duckRobot: 0, duckDad: 0, jump: 0, clear: 0, hide: 0, turn: 0, chain: 0, sense: 0, help: 0 },
  };
}
const clone = g => ({ ...g, ev: [], dad: { ...g.dad }, facts: { ...g.facts }, bells: g.bells.map(b => ({ ...b })), things: g.things.map(o => ({ ...o })), rings: g.rings.map(r => ({ ...r, hit: r.hit.slice() })) });

function emit(g, kind, f, x, src = -1) { g.rings.push({ kind, f, x, max: R.loud[kind], r: 0, hit: src >= 0 ? [src] : [] }); g.ev.push(kind); }
function hear(g, o, s) {
  if (o.k === 'gran') {
    const was = o.awake ? o.dir : 0; o.awake = true; if (Math.abs(s.x - o.x) > .015) o.dir = s.x > o.x ? 1 : -1;
    if (o.dir !== was) { g.ev.push('turn'); g.facts.turn++; if (s.f !== o.f) g.facts.chain++; }
    if (o.path) { const e = s.x - o.x; o.tx = Math.abs(e) > .08 ? s.x - Math.sign(e) * .06 : o.x; o.rest = 0; } // 소리 난 곳으로 확인하러 간다
  }
  if (o.k === 'kid' && !o.knows) {
    if (o.wake <= 0) g.ev.push('kid'); o.wake = R.kidAwake;
    if (s.kind === 'scream') { o.heard = (o.heard || 0) + 1; if (o.heard === 2) g.ev.push('doubt'); if (o.heard > 2) { g.over = 'caught'; g.who = 'kid'; g.seen = R.grace; g.ev.push('caught'); } } // 비명을 세 번 들으면 아빠 목소리인 걸 안다
  }
  if (o.k === 'dog' && s.f === o.f) { o.awake = true; o.tx = s.x; }
  if (o.k === 'robot' && s.f === o.f && !(o.full && s.kind === 'doll')) { // 자기가 태운 인형의 노래에는 멈추지 않는다
    o.tx = s.x; g.ev.push('robot'); }
  if (o.k === 'doll' && o.cd <= 0) { o.delay = .35; o.cd = 5; }
}

// input: { dir: -1|0|1, toss: x|null, jump: 1|undefined }
function step(g, dt, input) {
  g.ev = []; if (g.over) return g;
  g.t += dt; const d = g.dad, L = g.L;
  // 소리
  for (const s of g.rings) {
    s.r += R.ringSpeed * dt;
    for (const o of g.things) if (!s.hit.includes(o.i) && Math.hypot(o.x - s.x, (o.f - s.f) * R.floor) <= Math.min(s.r, s.max)) { s.hit.push(o.i); hear(g, o, s); }
  }
  g.rings = g.rings.filter(s => s.r < s.max); if (g.over) return g;
  // 아빠
  if (d.lock > 0) d.lock -= dt; if (d.land > 0) d.land -= dt;
  if (input.dir !== g.need) g.need = 0;
  let dir = d.lock > 0 || d.land > 0 || g.need ? 0 : input.dir; d.moving = false;
  if (d.climb > 0) {
    d.moving = true; const half = d.climb > R.climb / 2; d.climb -= dt; if (half && d.climb <= R.climb / 2) d.f = d.to;
    if (d.climb <= 0) {
      const w = g.things.find(w => w.k === 'gran' && w.awake && w.f === d.f && Math.abs(w.x - d.x) < R.touch); if (w) { g.over = 'caught'; g.who = 'gran'; g.seen = R.grace; d.climb = 0; g.ev.push('caught'); return g; } // 할머니 코앞으로 불쑥 올라오면 바로 들킨다
      d.climb = 0; g.need = input.dir === d.dir ? input.dir : 0; g.ev.push('floor'); d.dir = d.x < .5 ? 1 : -1; }
  } else if (d.air > 0) {
    d.moving = true; d.air -= dt; d.x = Math.max(.05, Math.min(.95, d.x + d.dir * R.leap * dt));
    if (d.air <= 0) {
      d.air = 0; const over = g.things.some(o => (o.k === 'lego' || o.k === 'duck' || o.k === 'doll' && o.cd <= 0) && !o.gone && !o.mute && o.f === d.f && (o.x - d.x0) * (o.x - d.x) < 0 && Math.abs(o.x - d.x) > .022);
      if (over) { d.land = .12; g.facts.clear++; g.ev.push('clear'); } else { d.land = R.land; emit(g, 'thud', d.f, d.x); } // 물건을 제대로 넘으면 사뿐히, 소리 없이 내려앉는다
    }
  } else if (input.jump && d.lock <= 0 && d.land <= 0) {
    if (dir) d.dir = dir; d.air = R.jump; d.x0 = d.x; d.moving = true; d.ride = d.hid = false; g.facts.jump++; g.ev.push('jump');
  } else {
    if (input.toss != null && d.lock <= 0) {
      const b = g.bells.find(b => b.held);
      if (b) { b.held = false; b.f = d.f; b.x0 = d.x; b.x = Math.max(.04, Math.min(.96, Math.max(d.x - R.throwRange, Math.min(d.x + R.throwRange, input.toss)))); b.fly = R.flight; g.facts.throws++; g.facts.bells |= 1 << b.i; g.ev.push('toss'); }
    }
    if (dir) {
      d.moving = true; d.ride = d.hid = false; d.dir = dir; const nx = d.x + dir * R.walk * dt;
      const lad = L.ladders.find(l => (l.f === d.f || l.f + 1 === d.f) && (l.x < .5 ? dir < 0 && nx <= l.x : dir > 0 && nx >= l.x));
      d.x = Math.max(.05, Math.min(.95, nx));
      if (lad) { d.x = lad.x; d.to = lad.f === d.f ? d.f + 1 : d.f - 1; d.climb = R.climb; g.ev.push('climb'); }
    }
    const b = g.bells.find(b => !b.held && b.fly < -.5 && b.f === d.f && Math.abs(b.x - d.x) < .04);
    if (b) { b.held = true; g.ev.push('pick'); }
  }
  const spot = !d.moving && d.climb <= 0 && d.lock <= 0 && d.land <= 0 && (L.hides || []).find(h => h.f === d.f && Math.abs(h.x - d.x) < R.hide);
  if (spot && !d.hid && !d.ride) { d.hid = true; d.x = spot.x; g.facts.hide++; g.ev.push('hide'); }
  for (const b of g.bells) if (!b.held && b.fly > -1) { const was = b.fly > 0; b.fly -= dt; if (was && b.fly <= 0) emit(g, 'bell', b.f, b.x); }
  // 물건과 가족
  for (const o of g.things) {
    if (o.cd > 0) o.cd -= dt; if (o.wake > 0) { o.wake -= dt; if (o.wake <= 0) { g.ev.push('sleep'); if (o.doze) o.nap = o.doze[0]; } }
    else if (o.doze) { const was = o.nap; o.nap -= dt; if (was > .7 && o.nap <= .7) g.ev.push('stir'); if (o.nap <= 0) { o.wake = o.doze[1]; g.ev.push('peek'); } }
    if (o.k === 'gran' && o.path) { // 왔다 갔다 하다가 소리가 나면 가서 살핀다
      if (o.rest > 0) { const was = o.rest; o.rest -= dt; if (was > .7 && o.rest <= .7) g.ev.push('groan'); if (o.rest <= 0) o.dir = o.x < o.path[0] + .02 ? 1 : o.x > o.path[1] - .02 ? -1 : -o.dir; }
      else { const to = o.tx ?? o.path[o.dir > 0 ? 1 : 0], v = (o.tx != null ? R.hurry : R.stroll) * dt, e = to - o.x; if (Math.abs(e) <= v) { o.x = to; o.rest = o.tx != null ? R.check : R.rest; o.tx = null; } else { o.x += Math.sign(e) * v; o.dir = Math.sign(e); } }
    }
    if (o.rides) o.x = g.things.find(m => m.k === 'robot' && m.f === o.f).x; // 청소기를 타고 다니는 인형
    if (o.k === 'doll' && d.moving && d.climb <= 0 && d.air <= 0 && o.f === d.f) { // 앞에서 움직이면 노래하는 인형
      const e = (o.x - d.x) * d.dir; if (o.cd <= 0 && e > 0 && e < R.doll) { o.delay = .12; o.cd = 5; g.facts.sense++; g.ev.push('sense'); }
    }
    if (o.k === 'doll') { if (o.delay > 0) { o.delay -= dt; if (o.delay <= 0) { o.sing = 3; g.facts.doll++; emit(g, 'doll', o.f, o.x, o.i); } } else if (o.sing > 0) o.sing -= dt; }
    if ((o.k === 'dog' || o.k === 'robot') && o.tx != null) {
      const v = (o.k === 'dog' ? R.dogSpeed : R.robotSpeed) * dt, e = o.tx - o.x; o.dir = Math.sign(e) || o.dir;
      if (Math.abs(e) <= v) { o.x = o.tx; o.tx = null; } else o.x += Math.sign(e) * v;
    }
    if (o.k === 'robot') {
      if (!o.full && o.f === d.f && !d.moving && d.climb <= 0 && d.lock <= 0 && Math.abs(o.x - d.x) < R.board) { if (!d.ride) g.ev.push('ride'); d.ride = true; }
      if (d.ride && o.f === d.f) { const m = Math.abs(o.x - d.x); d.x = o.x; if (o.tx != null) { g.facts.ride += m; if (g.things.some(w => w.k !== 'robot' && sees(g, w))) g.facts.rideSeen += m; } }
      for (const l of g.things) if (l.k === 'lego' && !l.gone && l.f === o.f && Math.abs(l.x - o.x) < .03) { l.gone = true; g.facts.sweep++; g.ev.push('sweep'); }
    }
    if (o.k === 'dog' && d.moving && d.climb <= 0 && d.air <= 0 && o.f === d.f && Math.abs(o.x - d.x) < R.dogNear && o.cd <= 0) { o.cd = 2.5; o.awake = true; o.tx = null; g.facts.bark++; emit(g, 'bark', o.f, o.x, o.i); }
    if (o.k === 'lego' && !o.gone && d.moving && d.climb <= 0 && d.air <= 0 && o.f === d.f && Math.abs(o.x - d.x) < .022 && (o.x - d.x) * d.dir > 0) { o.gone = true; d.lock = 1.1; d.moving = false; g.facts.scream++; emit(g, 'scream', d.f, d.x); }
    if (o.k === 'duck' && !o.mute) {
      // 한 번 밟으면 한 번만 울린다. 그 위에 멈췄다 다시 걸어도 울리지 않는다
      const near = m => m.f === o.f && Math.abs(m.x - o.x) < .025, m = g.things.find(m => (m.k === 'dog' || m.k === 'robot') && near(m));
      const by = d.climb <= 0 && d.air <= 0 && near(d) ? 'Dad' : m ? (m.k === 'dog' ? 'Dog' : 'Robot') : '';
      if (by && !o.on) { g.facts['duck' + by]++; emit(g, 'duck', o.f, o.x, by === 'Robot' ? g.things.find(m => m.k === 'robot' && m.f === o.f).i : -1); }
      o.on = !!by;
    }
  }
  // 10살: 막혀 있으면 아이가 몰래 도와준다
  g.idle = d.moving ? 0 : g.idle + dt;
  const kid = g.things.find(o => o.k === 'kid');
  if (kid.helps) {
    const w = g.things.find(o => o.k === 'gran' && o.f === d.f);
    if (w && w.tx == null && w.x < w.path[1] + .02 && g.idle > 12) { // 문 뒤에 숨어 기다리면 기침으로 할머니를 오른쪽으로 불러 준다
      if (d.hid) { g.facts.help++; g.help = 2; g.idle = 0; g.ev.push('help'); emit(g, 'cough', d.f + 1, .9, kid.i); }
    }
  }
  // 들킴
  const inView = d.climb <= 0 && g.things.some(w => sees(g, w));
  const nose = inView && !d.moving && !d.ride && g.things.some(w => w.k === 'gran' && w.path && sees(g, w) && Math.abs(w.x - d.x) < R.near); g.nose = nose;
  if (nose || inView && d.moving) { if (nose) g.seen = Math.max(g.seen, Math.min(R.grace * .7, g.seen + dt * R.sniff)); else { g.seen += dt; g.memo += dt * R.memo; } if (g.seen > R.grace) { g.over = 'caught'; g.who = g.things.find(w => sees(g, w)).k; g.ev.push('caught'); return g; } } else if (inView) g.seen = Math.max(Math.min(g.seen, g.memo), g.seen - dt * R.cool); else { g.seen = Math.max(0, g.seen - dt * 1.5); g.memo = Math.min(g.memo, g.seen); }
  if (d.f === L.goal[0] && d.x >= L.goal[1] && kid.wake <= 0 && d.lock <= 0 && d.climb <= 0 && d.air <= 0) { g.over = 'done'; g.ev.push('done'); }
  return g;
}

const up = (f, x) => ({ f, x });
const LEVELS = [
  { age: 4, title: '첫 산타', rooms: [2], start: [0, .08], goal: [0, .66], bells: 0, ladders: [], things: [
      { k: 'lego', f: 0, x: .3 }, { k: 'lego', f: 0, x: .54 }, { k: 'kid', f: 0, x: .82, doze: [1.9, 1.8] }],
    tricks: [['비명 참기', '레고를 밟아도 얼음!', f => f.scream > 0], ['레고 위로 폴짝', '꼭 밟아야 할까?', f => f.clear > 0 && !f.scream]] },
  { age: 5, title: '할머니가 오셨다', rooms: [0, 2], start: [0, .92], goal: [1, .66], bells: 0, ladders: [up(0, .06)], hides: [{ f: 0, x: .735, k: 'sofa' }], things: [
      { k: 'gran', f: 0, x: .76, dir: -1, awake: true, path: [.42, .9] }, { k: 'lego', f: 1, x: .42 }, { k: 'kid', f: 1, x: .82, doze: [3, 1.6] }],
    tricks: [['숨바꼭질', '소파 뒤에 숨어 할머니를 보내자', f => f.hide > 0 && !f.turn], ['쿵! 하고 숨기', '폴짝 뛰면 나는 쿵 소리도 소리다', f => f.turn > 0]] },
  { age: 6, title: '로봇청소기 장만', rooms: [1, 2], start: [0, .92], goal: [1, .66], bells: 3, ladders: [up(0, .06)], hides: [{ f: 0, x: .465, k: 'door' }], things: [
      { k: 'robot', f: 0, x: .76 }, { k: 'gran', f: 0, x: .34, dir: -1, awake: true, path: [.2, .34] }, { k: 'lego', f: 1, x: .42 }, { k: 'kid', f: 1, x: .82, doze: [2.8, 1.8] }],
    tricks: [['청소기 탄 트리', '가만히 서서도 갈 수 있다', f => f.rideSeen > .1], ['빈손으로', '방울을 안 던지고도 될까? 쿵 소리도 소리다', f => f.throws === 0], ['할머니, 여기요', '숨어서 방울로 할머니를 부르면?', f => f.throws > 0 && f.ride < .02]] },
  { age: 7, title: '뽀삐가 왔다', rooms: [0, 2], start: [0, .92], goal: [1, .66], bells: 3, ladders: [up(0, .06)], hides: [{ f: 0, x: .735, k: 'sofa' }], things: [
      { k: 'dog', f: 0, x: .56 }, { k: 'gran', f: 0, x: .44, dir: -1, awake: true, path: [.3, .88] }, { k: 'duck', f: 0, x: .22 }, { k: 'kid', f: 1, x: .82, doze: [2.6, 1.8] }],
    tricks: [['뽀삐 심부름', '뽀삐가 오리를 밟게 해 보자', f => f.duckDog > 0], ['짖어도 괜찮아', '짖는 소리도 소리다', f => f.bark > 0], ['쥐도 새도 모르게', '한 번도 안 짖게', f => f.bark === 0]] },
  // 방울(.45)은 위층(.49)까지 안 들리고 인형 노래(.72)만 들린다. 사다리 앞을 막은 할머니를 비키게 하려면 인형을 꼭 써야 한다
  { age: 8, title: '노래하는 산타 인형', rooms: [1, 2], start: [0, .92], goal: [1, .66], bells: 3, ladders: [up(0, .06)], hides: [{ f: 1, x: .26, k: 'toys' }], things: [
      { k: 'robot', f: 0, x: .18, full: true }, { k: 'doll', f: 0, x: .18, rides: true }, { k: 'gran', f: 1, x: .13, dir: -1, awake: true, path: [.1, .16] }, { k: 'kid', f: 1, x: .82, doze: [2.6, 2] }],
    tricks: [['인형 배달', '인형을 멀리 보낸 다음 앞을 지나가 보자', f => f.sense > 0], ['원격 콘서트', '인형을 뛰어넘고, 노래는 방울로 시키자', f => f.sense === 0], ['빈손으로', '방울 없이 청소기를 부르려면? 쿵 소리도 소리다', f => f.throws === 0]] },
  // 위층 사다리 앞을 할머니가 막고 있다. 뽀삐가 제자리(.8)에서 짖으면 할머니는 그 자리에 그대로 있다. 왼쪽으로 데려가 짖게 하면 인형이 따라 부르고 할머니가 멀리 간다
  // 층마다 문제가 하나씩: 뽀삐→인형→할머니 / 돌아오는 할머니 피하기 / 자꾸 깨는 아이 앞을 청소기 타고 지나가기(방울을 남겨 와야 한다)
  { age: 9, title: '온 가족 총출동', rooms: [0, 1, 2], start: [0, .08], goal: [2, .62], bells: 3, ladders: [up(0, .94), up(1, .06)], hides: [{ f: 1, x: .535, k: 'door' }], things: [
      { k: 'dog', f: 0, x: .8 }, { k: 'gran', f: 1, x: .87, dir: 1, awake: true, path: [.84, .9] }, { k: 'doll', f: 1, x: .19 }, { k: 'lego', f: 1, x: .36 },
      { k: 'robot', f: 2, x: .22 }, { k: 'lego', f: 2, x: .31 }, { k: 'lego', f: 2, x: .36 }, { k: 'lego', f: 2, x: .41 }, { k: 'lego', f: 2, x: .46 }, { k: 'lego', f: 2, x: .51 }, { k: 'lego', f: 2, x: .56 }, { k: 'lego', f: 2, x: .6 }, { k: 'kid', f: 2, x: .82, doze: [1.5, 2.8] }],
    tricks: [['부릉부릉 곰인형', '아이가 봐도 괜찮다. 곰은 원래 청소기를 탄다', f => f.ride > .1], ['레고밭 건너기', '청소기 없이도 될까?', f => f.ride < .02 && f.throws > 0], ['빈손으로', '쿵 소리도 뽀삐가 듣는다', f => f.throws === 0]] },
  // 방울이 없다. 쿵 소리 하나로 인형을 울려 할머니를 부르고, 청소기를 불러 레고밭을 치운다
  { age: 10, title: '방울을 잃어버렸다', rooms: [0, 1, 2], start: [0, .08], goal: [2, .66], bells: 0, ladders: [up(0, .94), up(1, .06)], hides: [{ f: 1, x: .535, k: 'door' }], things: [
      { k: 'dog', f: 0, x: .66 }, { k: 'gran', f: 1, x: .15, dir: -1, awake: true, path: [.14, .165] }, { k: 'doll', f: 1, x: .85 }, { k: 'lego', f: 1, x: .42 }, { k: 'lego', f: 1, x: .27 },
      { k: 'robot', f: 2, x: .5 }, { k: 'lego', f: 2, x: .3 }, { k: 'lego', f: 2, x: .35 }, { k: 'lego', f: 2, x: .4 }, { k: 'lego', f: 2, x: .45 }, { k: 'lego', f: 2, x: .57 }, { k: 'kid', f: 2, x: .82, doze: [1.6, 2.8], helps: true }],
    tricks: [['누가 도와줬지?', '문 뒤에 오래오래 숨어 있으면…', f => f.help > 0], ['혼자 힘으로', '쿵 소리는 누가 따라 부를까?', f => !f.help]] },
];
const API = { R, LEVELS, newGame, clone, step, sees }; if (typeof module !== 'undefined') module.exports = API;
