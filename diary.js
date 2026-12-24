// 그림일기: 정해 둔 그림이 아니라, 방금 실제로 한 장면을 크레용 그림으로 바꾸고 실제로 한 일을 글로 쓴다
// [어린 아이 글, 조금 큰 아이 글, 선생님 말, 중요도]. 중요도가 높은 장면이 그림이 된다
const SAY = {
  help: ['', '내가 기침을 했다. 할머니가 그쪽으로 가셨다.', '아빠가 이 일기를 꼭 보셨으면 좋겠어요.', 10],
  ride: ['산타가 청소기를 타따. 썰매가 고장 나나 보다.', '산타가 청소기를 타고 지나갔다. 썰매가 고장 났나 보다.', '산타 할아버지도 청소를 하시네요^^', 9],
  nose: ['할머니가 산타를 빤히 봐따. 산타가 땀을 흘려따.', '할머니가 산타를 빤히 보셨다. 산타가 땀을 뻘뻘 흘렸다.', '저도 읽으면서 땀이 났어요!', 5.5],
  doll: ['산타 인형이 노래해따. 집이 흔들려따.', '산타 인형이 갑자기 노래했다. 집이 흔들렸다.', '이웃집도 다 들었겠어요^^', 8],
  lure: ['딸랑 소리가 나따. 할머니가 그리로 가따.', '딸랑 소리가 났다. 할머니가 그쪽으로 가셨다.', '산타 할아버지는 꾀가 많으시네요!', 8.5],
  scream: ['산타가 레고를 발바따. 아야! 해따.', '산타가 레고를 밟았다. 목소리가 아빠랑 똑같았다.', '산타 할아버지가 많이 아팠겠어요!', 7],
  call: ['뽀삐가 방울을 쪼차가따.', '뽀삐가 방울을 쫓아갔다. 산타는 그때 지나갔다.', '뽀삐는 방울을 좋아하는군요^^', 6],
  thud: ['산타가 쿵 뛰어따. 할머니가 깜짝 놀라따.', '산타가 쿵 뛰었다. 할머니가 보러 오셨다.', '아래층에서 올라오면 어떡해요^^', 6],
  sofa: ['산타가 소파 뒤에 숨어따. 모자가 다 보여따.', '산타가 소파 뒤에 숨었다. 모자가 다 보였다.', '정말 잘 봤네요^^', 5],
  door: ['산타가 화장실에 숨어따. 배가 아픈가 보다.', '산타가 화장실 문 뒤에 숨었다. 배가 아픈가 보다.', '산타 할아버지, 문은 꼭 닫으세요^^', 5],
  toys: ['산타가 내 인형 사이에 안자따.', '산타가 내 인형들 사이에 앉아 있었다. 제일 큰 곰인 줄 알았다.', '선생님도 속았을 것 같아요^^', 5],
  clear: ['산타가 레고를 뛰어너머따. 발레를 배원나 보다.', '산타가 레고를 뛰어넘었다. 발레를 배웠나 보다.', '산타 할아버지 멋져요!', 4],
  bark: ['뽀삐가 산타한테 지저따.', '뽀삐가 산타한테 짖었다. 아빠가 늦게 올 때랑 똑같았다.', '뽀삐가 산타 할아버지를 잘 아나 봐요^^', 3],
  duck: ['산타가 오리를 발바따. 삑 해따.', '산타가 오리를 밟았다. 삑 소리가 났다.', '오리가 놀랐겠어요!', 3],
  quiet: ['산타가 조용히 와따 가따.', '산타가 조용히 왔다 갔다. 발소리도 안 났다.', '정말 잘 봤네요^^', 0],
};
let shots = [], later = [], airShot = null;
const shotsReset = () => { shots = []; later = []; airShot = null; };
const shotsRewind = t => { shots = shots.filter(s => s.t <= t); later = []; airShot = null; }; // 되감은 일은 일기에도 안 쓴다
function shoot(kind, score = 0) { const s = shots.find(s => s.kind === kind); if (!s) shots.push({ kind, t: g.t, score, g: pack(g) }); else if (score > s.score) { s.score = score; s.g = pack(g); } }
function watchShots() { // 매 순간: 그림이 될 만한 장면을 찍어 둔다
  const d = g.dad, gr = g.things.find(o => o.k === 'gran' && o.f === d.f), hot = o => o && o.tx != null;
  if (d.air > 0 && d.air < R.jump * .55 && !airShot) airShot = pack(g); if (d.air <= 0 && !g.ev.includes('clear')) airShot = null;
  if (d.hid) { const h = LEVELS[lv].hides.find(h => h.f === d.f && h.x === d.x); if (h) shoot(h.k, gr ? 1 - Math.abs(Math.abs(gr.x - d.x) - .17) : .01); } // 할머니가 바로 옆을 지날 때가 제일 재밌다
  if (g.nose) shoot('nose', 1 - Math.abs(Math.abs(gr.x - d.x) - .16)); if (riding()) shoot('ride', gr ? 1 - Math.abs(Math.abs(gr.x - d.x) - .18) : .01);
  for (const e of g.ev) {
    if (e === 'clear' && airShot) { shoot('clear'); shots.find(s => s.kind === 'clear').g = airShot; airShot = null; }
    if (e === 'scream' || e === 'bark') shoot(e); if (e === 'duck' && g.help !== 1 && Math.abs((g.things.find(o => o.k === 'duck')?.x ?? 9) - d.x) < .05) shoot('duck');
    if (e === 'doll') later.push([g.t + .3, () => shoot('doll')]); if (e === 'help' && g.help === 2) later.push([g.t + 1.6, () => shoot('help')]);
    if (e === 'bell') later.push([g.t + .9, () => { const o = g.things.find(o => o.k === 'gran'), p = g.things.find(o => o.k === 'dog'); if (hot(o)) shoot('lure'); if (p?.awake && g.bells.some(b => !b.held && Math.abs(b.x - p.x) < .3 && b.f === p.f)) shoot('call'); }]);
    if (e === 'thud') later.push([g.t + .6, () => { if (hot(g.things.find(o => o.k === 'gran'))) shoot('thud'); }]);
  }
  const due = later.filter(l => l[0] <= g.t); later = later.filter(l => l[0] > g.t); due.forEach(l => l[1]());
}
// 장면을 숫자 몇 개로 줄인다. 보내는 링크에 넣어도 짧다
const r3 = v => Math.round(v * 1000) / 1000;
const pack = g => { const d = g.dad; return [[d.f, r3(d.x), d.dir, +d.hid, +d.ride, +(d.lock > 0), r3(Math.max(0, d.air)), +d.moving], g.things.map(o => [r3(o.x), o.dir, +o.awake, +(o.wake > 0), +(o.tx != null), +(o.sing > 0), +o.gone, +(o.cd > 1.7)]), g.bells.map(b => [+b.held, b.f, r3(b.x)])]; };
function unpack(i, s) {
  const ok = (a, n) => Array.isArray(a) && a.length === n && a.every(v => Number.isFinite(v) && Math.abs(v) < 9), q = newGame(LEVELS[i]), F = LEVELS[i].rooms.length;
  if (!Array.isArray(s) || !ok(s[0], 8) || !Array.isArray(s[1]) || s[1].length !== q.things.length || !s[1].every(a => ok(a, 8)) || !Array.isArray(s[2]) || s[2].length > 3 || !s[2].every(a => ok(a, 3)) || !Number.isInteger(s[0][0]) || s[0][0] < 0 || s[0][0] >= F) return null;
  const [f, x, dir, hid, ride, lock, air, moving] = s[0]; Object.assign(q.dad, { f, x, dir, hid: !!hid, ride: !!ride, lock, air, moving: !!moving });
  s[1].forEach(([x, dir, aw, wk, tx, sg, gone, cd], k) => Object.assign(q.things[k], { x, dir, awake: !!aw, wake: wk ? 2 : 0, tx: tx ? x + dir * .2 : null, sing: sg, gone: !!gone, cd: cd ? 2 : 0 }));
  q.bells = s[2].map(([held, f, x], k) => ({ i: k, held: !!held, f, x, x0: x, fly: -1 })); return q;
}
function tell(i) { // 이번에 한 일을 고른다: 그림이 될 장면 하나와 곁들일 일 하나
  const by = shots.slice().sort((a, b) => SAY[b.kind][3] - SAY[a.kind][3] || a.t - b.t), a = by[0] || { kind: 'quiet', t: 0, g: pack(g) }, b = by[1];
  return { k: b ? [a.kind, b.kind] : [a.kind], first: b && b.t < a.t ? 1 : 0, n: Math.min(9, g.caught), s: a.g };
}
function words(r) {
  const small = r.i < 2 ? 0 : 1, one = k => SAY[k][small] || SAY[k][1], brief = k => one(k).split('. ')[0].replace(/\.?$/, '.');
  const a = one(r.k[0]), b = r.k[1] ? brief(r.k[1]) : '', list = r.first ? [b, a] : [a, b];
  if (r.i === LEVELS.length - 1) return [r.k[1] && r.n ? '' : b && r.first ? b : '', a, '산타는 아빠다. 나는 벌써 알고 있었다.'].filter(Boolean).join(' ');
  if (r.n) { list[list.indexOf(b)] = ''; list.push(small ? `산타가 ${r.n}번 들켰는데 다 꿈이었다.` : `${r.n}번 들켜따. 근데 꿈이어따.`); } return list.filter(Boolean).join(' ');
}
// ── 크레용 ──
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const blur = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
function crayon(src) {
  const w = src.width, h = src.height, mk = (W, H) => { const k = document.createElement('canvas'); k.width = W; k.height = H; return k; }, soft = q => { const a = mk(w / q | 0, h / q | 0), b = mk(w, h); a.getContext('2d').drawImage(src, 0, 0, a.width, a.height); const p = b.getContext('2d'); p.drawImage(a, 0, 0, w, h); return p.getImageData(0, 0, w, h).data; };
  const F = soft(5), E = soft(1.8), out = mk(w, h), p = out.getContext('2d'), img = p.createImageData(w, h), D = img.data, lum = (x, y) => { const i = (Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))) * 4; return E[i] * .3 + E[i + 1] * .55 + E[i + 2] * .15; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const wx = (blur(x / 34, y / 34) - .5) * 9, wy = (blur(x / 34 + 50, y / 34) - .5) * 9, sx = Math.max(0, Math.min(w - 1, x + wx | 0)), sy = Math.max(0, Math.min(h - 1, y + wy | 0)), i = (sy * w + sx) * 4, o = (y * w + x) * 4;
    let c3 = [F[i], F[i + 1], F[i + 2]]; const m = (c3[0] + c3[1] + c3[2]) / 3; c3 = c3.map(v => { v = m + (v - m) * 1.5; v = 30 + v * .95; return Math.max(0, Math.min(255, Math.round(v / 36) * 36)); });
    const dark = m < 95, u = dark ? x * .8 + y * .6 : x * .6 - y * .8, v = dark ? -x * .6 + y * .8 : x * .8 + y * .6; // 칠한 방향
    const wax = Math.max(0, Math.min(1, .42 + blur(u / 2.6, v / 48) * .75 + (hash(x, y) - .5) * .35 - (blur(u / 14, v / 90) > .78 ? .25 : 0)));
    const gx = lum(sx + 1, sy) - lum(sx - 1, sy), gy = lum(sx, sy + 1) - lum(sx, sy - 1), e = Math.max(0, Math.min(1, (Math.hypot(gx, gy) - 15) / 22)) * (.55 + hash(x + 9, y) * .45);
    for (let k = 0; k < 3; k++) { const paint = [253, 251, 244][k] * (1 - wax) + c3[k] * wax; D[o + k] = paint * (1 - e) + [48, 34, 58][k] * e; } D[o + 3] = 255;
  }
  p.putImageData(img, 0, 0); return out;
}
function picture(r) { // 그 장면을 다시 그려서 크레용으로 바꾼다. 안내 표시는 빼고 사람과 물건만
  const q = unpack(r.i, r.s); if (!q) return null; const old = { g, now, capt, aim, hopOn, hopAt, lastPose, poseAt, tossAt, shy, walked }; g = q; now = 3; capt = 0; aim = null; hopOn = q.dad.ride; hopAt = -9; poseAt = -9; tossAt = -9; shy = 0; walked = 0;
  c.fillStyle = '#5b3fc4'; c.fillRect(0, 0, W, H); house(); if (q.dad.hid) hidden(); family(); if (!q.dad.hid) dad(); for (const b of q.bells) if (!b.held) { put('bell', X(b.x), Y(b.f) + U * .012, { rot: .3 }); if (r.k[0] === 'lure' || r.k[0] === 'call') for (let i = 1; i < 4; i++) { c.strokeStyle = '#ffd84a'; c.lineWidth = 5; c.beginPath(); c.arc(X(b.x), Y(b.f) - U * .03, U * .045 * i, -2.4, -.7); c.stroke(); } }
  if (r.k[0] === 'nose' || q.dad.hid) { c.fillStyle = '#7fd4ff'; for (const [a, b] of [[-.05, .2], [.055, .17], [-.065, .14]]) { c.beginPath(); c.ellipse(X(q.dad.x + a), Y(q.dad.f) - U * (b + (q.dad.hid ? .06 : 0)), U * .007, U * .013, 0, 0, 7); c.fill(); } }
  const star = r.k[0] === 'doll' ? q.things.find(o => o.k === 'doll' && o.sing > 0) || q.things.find(o => o.k === 'doll') : q.dad; // 그림의 주인공. 인형이 노래한 장면은 인형이 있는 층을 그린다
  const near = q.things.filter(o => o !== star && o.f === star.f && ['gran', 'dog', 'kid', 'doll'].includes(o.k) && Math.abs(o.x - star.x) < .42).sort((a, b) => ['gran', 'dog', 'doll', 'kid'].indexOf(a.k) - ['gran', 'dog', 'doll', 'kid'].indexOf(b.k))[0];
  const d = cv.width / W, cw = U * .56, ch = cw / 1.15, mid = near ? (near.x + star.x) / 2 : star.x, x0 = Math.max(X(0), Math.min(X(1) - cw, X(mid) - cw / 2)), y0 = roofY(star.f) + U * .005;
  const k = document.createElement('canvas'); k.width = 520; k.height = 452; k.getContext('2d').drawImage(cv, x0 * d, y0 * d, cw * d, ch * d, 0, 0, 520, 452); ({ g, now, capt, aim, hopOn, hopAt, lastPose, poseAt, tossAt, shy, walked } = old); return crayon(k);
}
