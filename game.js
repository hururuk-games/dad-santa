'use strict';
const $ = id => document.getElementById(id), cv = $('cv'), c = cv.getContext('2d');
const NAMES = ['in0','in1','in2','roof','village','ladder','bell','walk1','walk2','walk3','ouch','caught','place','tree','coat','bear','throw','climb','listen','dog0','dogrun','dogbark','doglie','gran0','gran2','kid0','kid1','kid2','bricks','duck','robot0','robot1','doll0','doll1','big_dad','big_gran', ...Array.from({ length: 10 }, (_, i) => 'diary' + i)];
const I = {};
const ready = Promise.all(NAMES.map(n => new Promise((ok, no) => { const i = I[n] = new Image(); i.onload = ok; i.onerror = () => no(new Error(n)); i.src = `img/${n}.webp`; })));
const pick = a => a[Math.random() * a.length | 0], wait = ms => new Promise(r => setTimeout(r, ms));

// ───────── 소리 ─────────
let ac, out, muted = false, note = 0;
const SONG = [64,64,64,64,64,64,64,67,60,62,64,65,65,65,65,65,64,64,64,64,62,62,64,62,67];
function audio() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume();
}
function tone(f, d = .2, v = .3, type = 'sine', to = f, at = 0) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + .02);
}
function hiss(d = .1, v = .2, fr = 1200, at = 0) {
  if (!ac) return; const t = ac.currentTime + at, b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fr; g.gain.value = v; s.connect(f).connect(g).connect(out); s.start(t);
}
const hz = m => 440 * 2 ** ((m - 69) / 12);
const bell = (at = 0) => { for (let i = 0; i < 3; i++) { tone(2100 + i * 130, .28, .16, 'triangle', 2000, at + i * .07); tone(3300, .1, .06, 'sine', 3200, at + i * .07); } };
const SFX = {
  step() { const f = hz(SONG[note++ % SONG.length] + 12); tone(f, .2, .13, 'triangle'); hiss(.05, .1, 700); },
  toss() { hiss(.25, .12, 1600); }, bell() { bell(); }, pick() { tone(1400, .08, .16, 'triangle', 2200); },
  turn() { tone(330, .1, .24, 'triangle'); tone(440, .3, .22, 'triangle', 420, .1); },
  kid() { tone(520, .25, .14, 'triangle', 700); }, sleep() { tone(300, .5, .1, 'sine', 180); },
  robot() { tone(660, .1, .12, 'square', 660); tone(880, .16, .12, 'square', 880, .1); }, ride() { tone(300, .16, .2, 'sine', 760); tone(180, .1, .22, 'triangle', 120, .28); }, sweep() { hiss(.5, .3, 900); tone(200, .4, .1, 'sawtooth', 260); },
  bark() { tone(420, .12, .34, 'square', 200); tone(440, .13, .34, 'square', 190, .2); }, duck() { tone(700, .12, .3, 'square', 1200); tone(1150, .14, .26, 'square', 650, .13); },
  scream() { hiss(.12, .4, 2600); tone(240, .8, .32, 'sawtooth', 620, .06); }, doll() { SONG.slice(0, 11).forEach((m, i) => tone(hz(m), .2, .22, 'sawtooth', hz(m), i * .22)); },
  groan() { tone(190, .3, .14, 'triangle', 150); },
  hide() { hiss(.16, .16, 500); tone(300, .14, .12, 'sine', 180); }, stir() { tone(330, .3, .16, 'sine', 400); }, peek() { tone(520, .25, .2, 'triangle', 760); },
  jump() { tone(260, .2, .2, 'sine', 620); }, clear() { [76, 79, 84].forEach((m, i) => { tone(hz(m), .22, .22, 'triangle', hz(m), i * .07); tone(hz(m + 12), .16, .07, 'sine', hz(m + 12), i * .07); }); }, thud() { tone(130, .2, .4, 'sine', 55); hiss(.08, .2, 300); },
  cough() { hiss(.1, .4, 900); hiss(.14, .4, 700, .2); }, climb() { for (let i = 0; i < 4; i++) tone(300 + i * 80, .08, .12, 'triangle', 340 + i * 80, i * .24); },
  caught() { tone(880, .5, .26, 'square', 160); hiss(.3, .24, 1800); }, rewind() { tone(300, .5, .14, 'sine', 1500); },
  done() { [72, 76, 79, 84, 88].forEach((m, i) => tone(hz(m), .5, .2, 'triangle', hz(m), i * .1)); },
};
const buzz = p => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(p); };

// ───────── 상태 ─────────
let screen = 'title', now = 0, g = null, lv = 0, dir = 0, aim = null, past = [], snapAt = 0, stepNo = 0, walked = 0, endAt = 0, wake = 0, tossAt = -9, hopOn = false, hopAt = -9, hopX = 0, shownX = null, shy = 0, nosy = 0, tense = 0, rideSaid = false, poseAt = 0, lastPose = '', bub = [], pops = [], capt = 0, playAt = 0, fetchAt = -9, clearAt = -9, clearX = 0, brain = null, tip = null, tipAt = 0, tipKey = '', forced = false;
let save = { t: LEVELS.map(() => 0), c: 0, b: 0, j: 0 }; try { const s = JSON.parse(localStorage.getItem('dadsanta2')); if (Array.isArray(s?.t)) { save.t = LEVELS.map((_, i) => s.t[i] | 0); save.c = s.c | 0; save.b = s.b | 0; save.j = s.j | 0; } } catch {}
const keep = () => { try { localStorage.setItem('dadsanta2', JSON.stringify(save)); } catch {} };
const opened = i => i === 0 || save.t[i - 1] > 0 || save.c >> i - 1 & 1; // c: 정해 둔 방법이 아닌 길로 깬 판도 다음 해가 열린다

// ───────── 그리기: 인형의 집 ─────────
let W = 0, H = 0, U = 0, HX = 0, HY = 0, cam = 0, N = 1;
const FH = R.floor, FOOT = .905, PX = 1 / 2350; // 그림 1px의 크기(방 너비 기준)
const SC = { tree: .80, coat: .84, bear: .84, dog0: .75, dogrun: .8, dogbark: .75, doglie: .8, gran0: .92, gran2: .92, kid0: 1.05, kid1: 1.05, kid2: 1.05, bricks: .58, duck: .6, robot0: 1.02, robot1: 1.02, doll0: .95, doll1: .95, bell: .45, place: 1.04 };
const AX = { walk1: .455, walk2: .48, walk3: .49, throw: .45, tree: .48, place: .42, robot1: .41, doglie: .45 };
const snow = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), s: .5 + Math.random(), p: Math.random() * 7 }));
function size() {
  const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); layout();
}
function layout() {
  const L = screen === 'play' || screen === 'end' ? LEVELS[lv] : { rooms: [0, 1, 2] }; N = L.rooms.length;
  const low = screen === 'title' ? H * .27 : H < 700 ? 104 : 124, top = screen === 'title' ? H * .33 : 104;
  U = Math.min(W * .93, (H - low - top) / (N * FH + .05)); HY = H - low - Math.max(0, H - low - top - N * FH * U) * (N === 1 ? .42 : .3); HX = (W - U) / 2; cam = 0;
}
const X = x => HX + x * U - cam, Y = f => HY - f * FH * U - (1 - FOOT) * FH * U, roofY = f => HY - (f + 1) * FH * U;
function put(n, x, y, o = {}) {
  const m = I[n], s = PX * (SC[n] || 1) * U, w = m.width * s, h = m.height * s;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); if (o.a != null) c.globalAlpha = o.a; c.drawImage(m, -w * (AX[n] ?? .5), -h, w, h); c.restore(); return h;
}
function shade(n, x, y, o) { const w = I[n].width * PX * (SC[n] || 1) * U; c.save(); c.beginPath(); c.rect(X(0), y, U, U * .04); c.clip(); put(n, x, y, { ...o, sy: -(o?.sy || 1), a: .2 }); c.restore(); c.fillStyle = 'rgba(8,4,50,.38)'; c.beginPath(); c.ellipse(x, y, w * .38, U * .008, 0, 0, 7); c.fill(); }
const thing = (n, x, y, o) => { shade(n, x, y, o); return put(n, x, y, o); };
function bar(x, y, w, h, vertical) { const k = vertical ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h); [[0, '#ff86b9'], [.25, '#ffb7d6'], [.45, '#ee4a8f'], [1, '#a8205f']].forEach(s => k.addColorStop(...s)); c.fillStyle = k; c.beginPath(); c.roundRect(x, y, w, h, Math.min(w, h) / 2); c.fill(); }
const RING = { bell: '#ffd84a', duck: '#ffe96b', scream: '#ff5a5a', bark: '#ffffff', doll: '#ff8fd0', cough: '#a8f0ff', thud: '#c9b6ff' };
const WORD = { bell: '딸랑!', duck: '삑!', scream: '으아악!!', bark: '멍멍!', doll: '징글벨~♪', cough: '콜록!', thud: '쿵' };
const DISG = ['tree', 'coat', 'bear'];

function house() {
  const L = screen === 'play' || screen === 'end' ? LEVELS[lv] : { rooms: [0, 1, 2], ladders: [{ f: 0, x: .94 }, { f: 1, x: .06 }] };
  const t = U * .022; bar(X(0) - t, roofY(N - 1), t * 1.4, HY - roofY(N - 1) + t, true); bar(X(1) - t * .4, roofY(N - 1), t * 1.4, HY - roofY(N - 1) + t, true);
  L.rooms.forEach((r, f) => {
    c.save(); c.translate(X(.5), roofY(f)); if (N === 2 && f === 0) c.scale(-1, 1); c.drawImage(I['in' + r], -U / 2, 0, U, FH * U + 1); c.restore();
    if (g && screen === 'play' && f !== g.dad.f) { c.fillStyle = 'rgba(24,10,80,.3)'; c.fillRect(X(0), roofY(f), U, FH * U); }
  });
  for (let f = 0; f <= N; f++) bar(X(0) - t, HY - f * FH * U - t * .45, U + 2 * t, t, false);
  const m = I.roof, rh = m.height / m.width * U * 1.07; c.drawImage(m, X(0) - U * .035, roofY(N - 1) - rh * .62, U * 1.07, rh);
  for (const l of L.ladders) { // 사다리
    const m = I.ladder, w = U * .085, x = X(l.x) - w / 2, y1 = Y(l.f), y0 = Y(l.f + 1), h = (y1 - y0) / 2;
    c.fillStyle = 'rgba(10,4,60,.75)'; c.beginPath(); c.ellipse(X(l.x), y0, w * .62, U * .012, 0, 0, 7); c.fill();
    c.drawImage(m, 0, m.height * .14, m.width, m.height * .86, x, y0 + h, w, h); c.drawImage(m, 0, m.height * .14, m.width, m.height * .86, x, y0 - 2, w, h + 3);
  }
}
// 시야의 색이 곧 상황이다. 흰빛: 아무도 없음 / 초록: 안에 있지만 멈춰서 안전 / 빨강: 움직이는 중. 빨간빛이 아빠에게 닿으면 들킨다
const inView = () => g.dad.climb <= 0 && !g.over && g.things.some(w => sees(g, w));
const alarm = () => g.over === 'caught' ? 1 : Math.min(1, g.seen / R.grace);
function gaze(o) {
  const d = g.dad, side = o.k === 'kid' ? -1 : o.dir, from = o.k === 'kid' ? o.x : o.x + side * .04, to = side > 0 ? 1 : 0, y = Y(o.f), h0 = U * .2, h1 = U * .3;
  const me = d.climb <= 0 && sees(g, o), hot = me ? alarm() : 0, safe = me && !d.moving && !g.nose;
  const shape = (a, b) => { const k = v => Math.abs(v - from) / Math.max(.01, Math.abs(to - from)), hh = v => h0 + (h1 - h0) * k(v); c.beginPath(); c.moveTo(X(a), y - hh(a)); c.lineTo(X(b), y - hh(b)); c.lineTo(X(b), y + U * .012); c.lineTo(X(a), y + U * .012); c.closePath(); };
  c.save(); c.beginPath(); c.rect(X(0), roofY(o.f), U, FH * U); c.clip();
  shape(from, to); c.fillStyle = safe ? 'rgba(70,245,160,.42)' : 'rgba(235,238,255,.3)'; c.fill();
  if (hot) { c.globalAlpha = safe ? .55 : 1; const tip = from + (d.x - from) * hot; shape(from, tip); const k = c.createLinearGradient(X(from), 0, X(tip), 0); k.addColorStop(0, 'rgba(255,40,70,.42)'); k.addColorStop(1, 'rgba(255,40,70,.78)'); c.fillStyle = k; c.fill(); c.fillStyle = '#ff2f55'; const w = U * .012; c.fillRect(X(tip) - w / 2, y - U * .24, w, U * .25); c.globalAlpha = 1; }
  // 바닥 띠: 여기서부터 보인다
  const a = Math.min(X(from), X(to)), w = Math.abs(X(to) - X(from)); c.fillStyle = safe ? '#4fe3a0' : hot ? '#ff4467' : '#dfe2ff'; c.globalAlpha = hot || safe ? .95 : .6; c.beginPath(); c.roundRect(a, y + U * .004, w, U * .014, 5); c.fill();
  c.fillStyle = 'rgba(27,18,80,.35)'; for (let q = (now * side * 14 % 16) - 16; q < w; q += 16) c.fillRect(a + q, y + U * .004, 6, U * .014); c.globalAlpha = 1; c.fillStyle = c.strokeStyle = safe ? '#4fe3a0' : hot ? '#ff4467' : '#dfe2ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(from), y - h0); c.lineTo(X(from), y + U * .018); c.stroke();
  c.restore();
}
function meter() { // 보고 있는 사람 머리 위: 얼마나 들켰는지
  for (const o of g.things) if (sees(g, o) && g.dad.climb <= 0 && g.over !== 'done') {
    const a = alarm(), x = X(o.x) + (o.k === 'kid' ? U * .02 : 0), y = Y(o.f) - U * .275, rr = U * .034; if (!a) continue;
    c.fillStyle = '#1b1250'; c.beginPath(); c.arc(x, y, rr + 4, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(x, y, rr, 0, 7); c.clip(); c.fillStyle = '#ff2f55'; c.fillRect(x - rr, y + rr - 2 * rr * a, 2 * rr, 2 * rr * a); c.restore();
    c.fillStyle = a > .5 ? '#fff' : '#1b1250'; c.font = `400 ${rr * 1.7}px Jua`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', x, y + 1); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  }
}
// 글 대신 쓰는 표시. ok: 안전, stop: 멈춰, eye: 의심받는 중, hid: 안 보인다, no: 안 들린다
function badge(kind, x, y, part = 0) {
  const r = Math.max(13, U * .038); c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round'; c.fillStyle = '#1b1250'; c.beginPath(); c.arc(0, 0, r + 5, 0, 7); c.fill();
  if (part > 0) { c.strokeStyle = '#ff2f55'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r + 2.5, -1.57, -1.57 + 6.28 * part); c.stroke(); }
  c.fillStyle = { ok: '#2fc98a', hid: '#2fc98a', stop: '#ff2f55', eye: '#ff8a3d', no: '#8d86b5' }[kind]; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = r * .24; c.beginPath();
  if (kind === 'ok') { c.moveTo(-r * .45, 0); c.lineTo(-r * .1, r * .36); c.lineTo(r * .48, -r * .34); c.stroke(); }
  if (kind === 'stop') { c.roundRect(-r * .55, -r * .17, r * 1.1, r * .34, 2); c.fill(); }
  if (kind === 'no') { c.moveTo(-r * .38, -r * .38); c.lineTo(r * .38, r * .38); c.moveTo(r * .38, -r * .38); c.lineTo(-r * .38, r * .38); c.stroke(); }
  if (kind === 'eye' || kind === 'hid') { c.lineWidth = r * .16; c.moveTo(-r * .68, 0); c.quadraticCurveTo(0, -r * .75, r * .68, 0); c.quadraticCurveTo(0, r * .75, -r * .68, 0); c.stroke(); c.beginPath(); c.arc(0, 0, r * .2, 0, 7); c.fill(); if (kind === 'hid') { c.lineWidth = r * .2; c.beginPath(); c.moveTo(-r * .5, r * .55); c.lineTo(r * .5, -r * .55); c.stroke(); } }
  c.restore();
}
function arrow(x, y, col = '#4fe3a0', s = 1) { y -= Math.abs(Math.sin(now * 4)) * U * .02; const q = U * .026 * s; c.fillStyle = col; c.strokeStyle = '#1b1250'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - q, y - q * 1.3); c.lineTo(x + q, y - q * 1.3); c.lineTo(x, y); c.closePath(); c.stroke(); c.fill(); }
const legoAhead = far => { const d = g.dad; return d.climb <= 0 && !g.over && g.things.find(o => (o.k === 'lego' && !o.gone || o.k === 'doll' && o.cd <= 0 && !o.rides) && o.f === d.f && (o.x - d.x) * d.dir > 0 && Math.abs(o.x - d.x) < far); };
// 처음 만나는 레고 앞에서는 시간이 느려진다. 한 번 뛰어 보면 다시는 안 느려진다
const slow = dt => { const o = g.dad.air <= 0 && g.dad.lock <= 0 && dir && legoAhead(.1); return o && !(save.j & (o.k === 'doll' ? 2 : 1)) ? dt * .22 : dt; }; // 레고와 인형을 처음 만날 때 한 번씩
function calls(x, f, a, reach = R.loud.doll) { // 여기서 노래하거나 짖으면 위층 할머니가 어디로 오는지. 짖는 소리를 위층 인형이 들으면 인형 쪽으로 온다
  const o = g.things.find(o => o.k === 'gran' && o.f === f + 1 && o.path); if (!o) return; const echo = reach !== R.loud.doll && g.things.find(o => o.k === 'doll' && o.f === f + 1 && o.cd <= 0 && Math.hypot(o.x - x, FH) <= reach);
  if (echo) { const x0 = X(x), y0 = Y(f) - U * .12, x1 = X(echo.x), y1 = Y(f + 1) - U * .06; c.save(); c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = U * .012; c.lineCap = 'round'; c.setLineDash([2, U * .035]); c.lineDashOffset = -now * 60; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0, y1, x1, y1); c.stroke(); c.restore(); mark(x1, y1 - U * .13, 0); x = echo.x; if (Math.abs(o.x - x) > R.loud.doll) return; }
  else if (Math.hypot(o.x - x, FH) > reach) return; const e = x - o.x, to = Math.abs(e) > .08 ? x - Math.sign(e) * .06 : o.x, y0 = Y(f) - U * .24, y1 = Y(f + 1) + U * .02;
  if (!echo) { c.save(); c.globalAlpha = a; c.strokeStyle = reach === R.loud.doll ? '#ff8fd0' : '#fff'; c.lineWidth = U * .02; c.lineCap = c.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const k = (now * .8 + i / 3) % 1, y = y0 + (y1 - y0) * k, q = U * (.02 + k * .03); c.globalAlpha = a * Math.sin(k * 3.14); c.beginPath(); c.arc(X(x), y + q, q, -2.5, -.64); c.stroke(); } c.restore(); }
  put('gran2', X(to), Y(f + 1), { a: a * (.62 + Math.sin(now * 4) * .16), flip: e > 0 });
}
function signs() { // 가족 뒤에 그리는 길 안내: 올라갈 사다리, 뽀삐가 깨는 자리
  const d = g.dad, L = LEVELS[lv]; if (g.over) return;
  for (const l of L.ladders) if (l.f === d.f && L.goal[0] > d.f && d.climb <= 0) for (let i = 0; i < 3; i++) { const k = (now * .55 + i / 3) % 1, x = X(l.x), y = Y(l.f) - U * .04 - k * FH * U * .8, q = U * .024; c.globalAlpha = Math.sin(k * 3.14); c.strokeStyle = '#ffd84a'; c.lineWidth = U * .014; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - q, y + q * .7); c.lineTo(x, y); c.lineTo(x + q, y + q * .7); c.stroke(); }
  c.globalAlpha = 1; c.lineCap = 'butt';
  for (const o of g.things) if (o.k === 'gran' && o.f === d.f && !d.hid && Math.abs(o.x - d.x) < .4) { const hot = Math.abs(o.x - d.x) < R.touch; c.fillStyle = hot ? 'rgba(255,47,85,.45)' : 'rgba(255,255,255,.16)'; c.strokeStyle = hot ? '#ff4467' : '#ffffffb0'; c.lineWidth = 3; c.beginPath(); c.ellipse(X(o.x), Y(o.f) + U * .008, R.touch * U, U * .026, 0, 0, 7); c.fill(); c.stroke(); }
  for (const o of g.things) if (o.rides && o.cd <= 0 && o.f === d.f && !aim && d.climb <= 0) calls(o.x, o.f, .9);
  for (const o of g.things) if (o.k === 'dog' && o.f === d.f && o.tx == null && o.cd <= 0 && !aim && d.climb <= 0) calls(o.x, o.f, .9, R.loud.bark);
  for (const o of g.things) if (o.k === 'dog' && o.f === d.f && o.tx == null && Math.abs(o.x - d.x) < .34) { const hot = Math.abs(o.x - d.x) < R.dogNear; c.strokeStyle = hot ? '#ff4467' : '#ffffffb0'; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath(); c.ellipse(X(o.x), Y(o.f) + U * .008, R.dogNear * U, U * .022, 0, 0, 7); c.stroke(); c.setLineDash([]); }
}
function gift(x, y, s) { // 선물을 놓을 자리
  c.save(); c.translate(x, y); c.rotate(Math.sin(now * 3) * .08); const k = c.createLinearGradient(-s, 0, s, 0); k.addColorStop(0, '#7df0c0'); k.addColorStop(1, '#1fa877'); c.shadowColor = '#ffd84a'; c.shadowBlur = 16; c.fillStyle = k; c.beginPath(); c.roundRect(-s, -s * 1.5, s * 2, s * 1.5, s * .25); c.fill(); c.shadowBlur = 0; c.beginPath(); c.roundRect(-s * 1.14, -s * 1.85, s * 2.28, s * .5, s * .2); c.fill();
  c.fillStyle = '#ff4f93'; c.fillRect(-s * .2, -s * 1.85, s * .4, s * 1.85); c.strokeStyle = '#ff4f93'; c.lineWidth = s * .26; c.beginPath(); c.ellipse(-s * .42, -s * 2.1, s * .4, s * .22, .5, 0, 7); c.ellipse(s * .42, -s * 2.1, s * .4, s * .22, -.5, 0, 7); c.stroke(); c.restore();
}
function thought() { // 할머니가 길을 막고 안 비킬 때 아빠의 생각: 방울을 던지면 할머니가 그리로 가고, 나는 지나간다
  const d = g.dad, w = g.things.find(o => o.k === 'gran' && o.f === d.f && o.path), l = g.L.ladders.find(l => l.f === d.f); if (!d.hid || !w || !l || !g.bells.some(b => b.held) || w.tx != null) return;
  const s = l.x < d.x ? -1 : 1, block = w.path.every(x => (x - d.x) * s > 0) && (w.x - d.x) * s > 0, dog = !block && g.things.find(o => o.k === 'dog' && o.f === d.f && o.tx == null && (o.x - d.x) * s > 0); if (!block && !dog) return;
  const bw = U * .44, bh = U * .21, x = Math.max(8, Math.min(W - bw - 8, X(d.x) - bw / 2)), y = roofY(d.f) - bh * .82, k = now * .4 % 1, go = Math.max(0, Math.min(1, (k - .25) / .35)), me = Math.max(0, Math.min(1, (k - .5) / .4)), fl = y + bh * .88, px = v => x + bw * (s < 0 ? v : 1 - v);
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, bw, bh, bh * .3); c.fill(); for (const [q, r] of [[.02, .014], [.05, .009]]) { c.beginPath(); c.arc(X(d.x), y + bh + U * q, U * r, 0, 7); c.fill(); }
  const mini = (n, v, z, o = {}) => { c.save(); c.translate(px(v), fl - (o.up || 0)); c.scale(z, z); put(n, 0, 0, o); c.restore(); };
  c.save(); c.beginPath(); c.roundRect(x, y, bw, bh, bh * .3); c.clip(); c.globalAlpha = 1; const m = I.ladder, lh = bh * .8; c.drawImage(m, px(.1) - lh * m.width / m.height / 2, fl - lh, lh * m.width / m.height, lh);
  mini('walk2', .5 - me * .36, .5, { flip: s < 0 }); dog ? mini(go > 0 && go < 1 ? 'dogrun' : k > .2 ? 'doglie' : 'dog0', .27 + go * .47, .7, { flip: s < 0 }) : mini('gran2', .27 + go * .47, .52, { flip: go > 0 ? s < 0 : s > 0 }); const b = Math.min(1, k / .2); mini('bell', .5 + b * .4, .8, { up: Math.sin(b * 3.14) * bh * .45, rot: k > .2 && k < .5 ? Math.sin(now * 30) * .3 : 0 }); c.restore();
}
function status() { // 아빠 발밑: 지금 안전한지. 물건 위: 무엇을 할 수 있는지
  const d = g.dad, L = LEVELS[lv]; if (g.over) return;
  if (d.f === L.goal[0]) { const x = X(L.goal[1] + .015), y = Y(d.f) - U * .17 - Math.abs(Math.sin(now * 2.4)) * U * .02; gift(x, y, U * .036); }
  for (const b of g.bells) if (!b.held && b.fly <= 0) arrow(X(b.x), Y(b.f) - U * .07, '#ffd84a', now - fetchAt < 1.6 ? 2 : 1);
  if (d.climb > 0) return;
  for (const o of g.things) if (o.k === 'robot' && !o.full && !(d.ride && o.f === d.f) && o.tx == null && o.f === d.f && Math.abs(o.x - d.x) < .3) { put(DISG[L.rooms[d.f]], X(o.x), Y(o.f) - U * .056, { a: .35 + Math.sin(now * 4) * .15 }); arrow(X(o.x), Y(o.f) - U * .33); }
  for (const h of L.hides || []) if (h.f === d.f && !d.hid && Math.abs(h.x - d.x) < .45) arrow(X(h.x), Y(h.f) - U * .27);
  thought(); if (d.lock > 0) return; const y = Y(d.f) + U * .062;
  const lg = legoAhead(.2); if (lg && d.air <= 0) { const hot = Math.abs(lg.x - d.x) < R.jump * R.leap, x = X(lg.x), yy = Y(d.f) - U * .01, r = U * .06; c.strokeStyle = c.fillStyle = hot ? '#ffd84a' : '#fff'; c.lineWidth = hot ? 6 : 4; c.setLineDash([8, 7]); c.lineDashOffset = -now * 40 * d.dir; c.beginPath(); c.ellipse(x, yy, r, U * .11, 0, Math.PI, 6.28); c.stroke(); c.setLineDash([]); const e = x + d.dir * r; c.beginPath(); c.moveTo(e - 9, yy - 8); c.lineTo(e + 9, yy - 8); c.lineTo(e, yy + 5); c.fill(); }
  if (d.hid) badge('hid', X(d.x), y); else if (g.nose) badge('eye', X(d.x), y, alarm()); else if (inView()) badge(d.moving ? 'stop' : 'ok', X(d.x), y, alarm());
}
// ───────── 손가락 안내 ─────────
// tip: { dir } 이쪽으로 걷기 / { jump } 폴짝 / { x } 방울을 끌어다 x에 던지기
function advise() {
  const d = g.dad, L = LEVELS[lv], held = g.bells.some(b => b.held), stuck = forced || g.caught > 1 || now - playAt > 45; if (g.over || capt || aim || d.climb > 0 || d.lock > 0 || d.air > 0) return null;
  const [want, jump, x] = brain(g);
  if (x != null && (lv < 3 || stuck || !save.b)) return { x };
  if (lv > 1 && !stuck) return null;
  if (want && jump) return { jump: 1 }; return want ? { dir: want } : null;
}
function lesson() { // 손이 방울을 끌고 가면 집 안에도 어떻게 되는지 보여 준다
  if (tip?.x != null && tip.k > .4) aimDraw(tip.x);
  const h = lv === 1 && !g.facts.hide && tip?.dir && LEVELS[lv].hides[0]; if (h && h.f === g.dad.f && !dir) { const k = now * .6 % 1, n = ['walk1', 'walk2', 'walk3', 'walk2'][(now * 6 | 0) % 4]; put(n, X(g.dad.x + (h.x - g.dad.x) * k), Y(h.f), { a: .5 * Math.sin(k * 3.14), flip: h.x < g.dad.x }); }
}
function hand() {
  const el = $('hand'); if (screen !== 'play' || !g) return el.classList.remove('on');
  const a = advise(), key = a ? a.jump ? 'j' : a.x != null ? 'x' : 'd' + a.dir : ''; if (key !== tipKey) { tipKey = key; tipAt = now; }
  const age = now - tipAt, doing = a && (a.dir ? dir === a.dir : a.x != null && !!dir); tip = a && !doing && age > (a.jump ? 0 : .3) ? { ...a, k: 0 } : null; el.classList.toggle('on', !!tip); if (!tip) return;
  const o = cv.getBoundingClientRect(), mid = e => { const b = e.getBoundingClientRect(); return [b.left - o.left + b.width / 2, b.top - o.top + b.height / 2]; };
  let [x, y] = mid(a.jump ? $('jump') : a.x != null ? $('bell') : document.querySelector(`.go[data-d="${a.dir}"]`)), s = 1;
  if (a.x != null) { const t = (age - .3) % 2.6, k = Math.max(0, Math.min(1, (t - .4) / 1.1)), e = k * k * (3 - 2 * k); tip.k = t > 2.3 ? 0 : e; s = t < .25 || t > 1.9 ? 1.15 : .95; x += (X(a.x) - x) * e; y += (Y(g.dad.f) - U * .05 - y) * e; } else s = 1 + Math.max(0, Math.sin(now * (a.jump ? 12 : 5))) * .2;
  el.style.transform = `translate(${x - 28}px,${y - 4}px) scale(${s})`;
}
const riding = () => g.dad.ride && g.things.some(o => o.k === 'robot' && o.f === g.dad.f && o.tx != null);
function family() {
  for (const o of g.things) {
    const x = X(o.x), y = Y(o.f), br = 1 + Math.sin(now * 2 + o.i) * .012;
    if (o.k === 'gran') { if (o.awake) gaze(o); const p = Math.max(0, 1 - (now - (o.tAt || -9)) * 5); const go = o.path && o.rest <= 0 && !capt && !g.over; thing(o.awake ? 'gran2' : 'gran0', x, y - (go ? Math.abs(Math.sin(now * (o.tx != null ? 11 : 7))) * U * .012 : 0), { flip: o.awake ? o.dir > 0 : false, rot: go ? Math.sin(now * (o.tx != null ? 11 : 7)) * .035 : 0, sx: 1 - p * .5, sy: 1 + p * .06 }); }
    if (o.k === 'kid') { if (o.wake > 0) gaze(o); thing(o.knows ? 'kid1' : o.wake > 0 ? 'kid2' : 'kid0', x, y, { sy: o.wake > 0 ? 1 : br });
      if (o.wake > 0) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(x + U * .05, y - U * .27, U * .018, -1.57, -1.57 + 6.28 * o.wake / R.kidAwake); c.stroke(); } else if (!o.knows) zzz(x + U * .05, y - U * .2); }
    if (o.k === 'dog') { const n = o.tx != null ? 'dogrun' : o.cd > 1.7 ? 'dogbark' : o.awake ? 'doglie' : 'dog0'; thing(n, x, y - (o.tx != null ? Math.abs(Math.sin(now * 16)) * U * .014 : 0), { flip: o.dir > 0 }); if (n === 'dog0') zzz(x, y - U * .1); }
    if (o.k === 'robot') {
      const go = o.tx != null, on = g.dad.ride && o.f === g.dad.f;
      if (go) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const k = (now * 2.2 + i / 4) % 1; c.globalAlpha = (1 - k) * .8; const xx = x - o.dir * U * (.085 + k * .09), yy = y - U * (.012 + i * .02); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx - o.dir * U * .035, yy); c.stroke(); } c.globalAlpha = 1; c.lineCap = 'butt'; }
      thing(go || on ? 'robot1' : 'robot0', x, y + U * .014 + (go ? Math.sin(now * 45) * .8 : 0), { flip: o.dir > 0, sy: on ? .93 : 1 });
    }
    if (o.k === 'doll' && o.cd <= 0 && o.f === g.dad.f && !g.over) { // 이 안에서 걸으면 노래한다. 규칙과 똑같은 너비
      const near = Math.max(0, 1 - Math.abs(o.x - g.dad.x) / .25), w = R.doll * U, up = o.rides ? U * .05 : 0, k = .3 + near * .5 + Math.sin(now * 6) * .1 * near; c.save(); c.globalAlpha = Math.max(0, k); c.fillStyle = '#ff8fd0'; c.beginPath(); c.ellipse(x, y, w, U * .016, 0, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(x, y - up - U * .1, U * (.075 + i * .022), s > 0 ? -.5 : Math.PI - .5, s > 0 ? .5 : Math.PI + .5); c.stroke(); } c.restore();
    }
    if (o.k === 'doll') (o.rides ? put : thing)(o.sing > 0 ? 'doll1' : 'doll0', x, y - (o.rides ? U * .05 : 0), { rot: o.sing > 0 ? Math.sin(now * 11) * .14 : 0 });
    if (o.k === 'lego' && !o.gone) thing('bricks', x, y + U * .016);
    if (o.k === 'duck' && !o.gone) { const p = Math.max(0, 1 - (now - (o.tAt || -9)) * 4); thing('duck', x, y + U * .016, { sy: 1 - p * .4, sx: 1 + p * .2 }); }
  }
}
function zzz(x, y) { c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const k = (now * .4 + i / 3) % 1; c.globalAlpha = Math.sin(k * 3.14) * .9; c.font = `400 ${U * (.022 + k * .02)}px Jua`; c.fillText('z', x + k * U * .04, y - k * U * .06); } c.globalAlpha = 1; }
function pose() {
  const d = g.dad; if (capt) return 'caught'; if (g.over === 'done') return 'place'; if (d.lock > 0) return 'ouch'; if (d.climb > 0) return 'climb'; if (d.air > 0) return 'walk1'; if (now - tossAt < .35 || aim) return 'throw';
  if (d.moving) return ['walk1', 'walk2', 'walk3', 'walk2'][stepNo % 4];
  return d.ride || g.things.some(w => sees(g, w)) || g.idle < 2 ? DISG[LEVELS[lv].rooms[d.f]] : 'listen';
}
const roomArt = (f, path) => { // 방 그림에서 가구만 오려 아빠 앞에 다시 그린다. 좌표는 방 그림 기준(너비 = 1)
  c.save(); c.translate(X(.5), roofY(f)); if (N === 2 && f === 0) c.scale(-1, 1); c.translate(-U / 2, 0); c.beginPath(); path((x, y, w, h, r) => c.roundRect(x * U, y * U, w * U, h * U, r * U)); c.clip(); c.drawImage(I['in' + LEVELS[lv].rooms[f]], 0, 0, U, FH * U + 1); c.restore();
};
function hidden(ghost) { // 숨은 아빠: 할머니가 가까우면 더 웅크린다. ghost: 여기 숨을 수 있다고 비쳐 보이는 아빠
  const h = ghost || LEVELS[lv].hides.find(h => h.f === g.dad.f && h.x === g.dad.x); if (!h) return; const d = ghost ? { f: h.f, x: h.x, dir: -1 } : g.dad, a = ghost ? .4 + Math.sin(now * 4) * .2 : 1, near = !ghost && g.things.some(o => o.k === 'gran' && o.f === d.f && Math.abs(o.x - d.x) < .24), floor = roofY(d.f) + U * .345, sh = near ? Math.sin(now * 40) * .8 : 0;
  shy += ((near ? 1 : 0) - shy) * .15;
  if (h.k === 'sofa') { put('listen', X(d.x) + sh, floor + shy * U * .05, { a, flip: d.dir > 0 }); roomArt(d.f, p => { p(.157, .262, .218, .088, .03); p(.187, .237, .155, .06, .028); }); }
  if (h.k === 'door') { const s = N === 2 && d.f === 0 ? -1 : 1, mid = X(d.x); c.save(); c.beginPath(); c.rect(Math.min(mid - s * U * .07, mid + s * U * .066), roofY(d.f) + U * .115, U * .136, U * .27); c.clip(); put('listen', mid + s * U * (.036 - shy * .035) + sh, floor + U * .035, { a, flip: s < 0 }); c.restore(); roomArt(d.f, p => p(.463, .112, .088, .274, .004)); }
  if (h.k === 'toys') put('bear', X(d.x) + sh, floor + U * .012, { a, sx: .86, sy: .86 });
}
function dad() {
  const d = g.dad, n = pose(); if (n !== lastPose) { if (!(n.startsWith('walk') && lastPose.startsWith('walk'))) poseAt = now; lastPose = n; }
  const age = now - poseAt, p = age < .22 ? 1 + Math.sin(age / .22 * 3.14) * .14 : 1; let x = X(d.x), y = Y(d.f);
  if (d.climb > 0) { const k = 1 - d.climb / R.climb, a = d.to > d.f || k >= .5 && d.f === d.to && d.up ? 1 : -1; const f0 = d.from ?? d.f; y = Y(f0 + (d.to - f0) * k); put('climb', x, y, { sx: Math.sin(now * 14) > 0 ? 1 : -1 }); return; }
  // 청소기에 폴짝 올라타고 내린다
  if (d.ride !== hopOn) { hopOn = d.ride; hopAt = now; hopX = shownX ?? d.x; }
  const hk = Math.min(1, (now - hopAt) / .32), deck = U * .056; if (hk < 1) { x = X(hopX + (d.x - hopX) * hk); y -= Math.sin(hk * 3.14) * U * .09; } y -= deck * (d.ride ? hk : 1 - hk); shownX = d.x;
  const o = { flip: d.dir < 0 && !DISG.includes(n), sx: 2 - p, sy: p, rot: d.moving ? Math.sin(walked * 210) * .03 : d.ride && g.things.some(q => q.k === 'robot' && q.tx != null) ? Math.sin(now * 7) * .06 - g.things.find(q => q.k === 'robot' && q.f === d.f).dir * .05 : 0 };
  if (d.air > 0) { const k = 1 - d.air / R.jump; y -= Math.sin(k * 3.14) * U * .12; o.rot = (k - .5) * .25 * d.dir; o.sx = .94; o.sy = 1.07; } else if (d.land > 0) { const k = d.land / R.land; o.sx = 1 + k * .16; o.sy = 1 - k * .2; }
  if (!d.moving && inView()) x += Math.sin(now * 55) * .8;
  if (d.ride || hk < 1 || d.air > 0) put(n, x, y, o); else thing(n, x, y, o);
}
function sparkle() { // 레고를 잘 넘었다: 반짝이가 톡 터진다
  const k = (now - clearAt) / .8; if (k >= 1 || k < 0) return; const x = X(clearX), y = Y(g.dad.f) - U * .03;
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (i + .5) / 9, r = U * (.05 + .13 * (1 - (1 - k) ** 3)), q = U * .02 * (1 - k) * (i % 2 ? 1 : 1.5), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * .9 + k * k * U * .04; c.fillStyle = ['#ffd84a', '#4fe3a0', '#ffffff'][i % 3]; c.beginPath(); for (let j = 0; j < 8; j++) { const b = j * Math.PI / 4 + k * 2, z = j % 2 ? q * .38 : q; c.lineTo(px + Math.cos(b) * z, py + Math.sin(b) * z); } c.closePath(); c.fill(); }
}
function rings() {
  c.save(); c.beginPath(); c.rect(X(0) - 20, roofY(N - 1) - 20, U + 40, HY - roofY(N - 1) + 30); c.clip();
  for (const s of g.rings) { const x = X(s.x), y = Y(s.f) - U * .03, k = s.r / s.max; c.strokeStyle = RING[s.kind]; for (let i = 0; i < 3; i++) { const q = s.r * U - i * U * .035; if (q < 2) continue; c.globalAlpha = (1 - k * .75) * (1 - i * .3); c.lineWidth = 6 - i * 1.6; c.beginPath(); c.arc(x, y, q, 0, 7); c.stroke(); } }
  c.restore(); c.globalAlpha = 1;
}
function aimDraw(x) {
  const d = g.dad, bx = X(x), by = Y(d.f) - U * .03, r = R.loud.bell * U;
  c.save(); c.beginPath(); c.rect(X(0) - 20, roofY(N - 1) - 20, U + 40, HY - roofY(N - 1) + 30); c.clip(); c.fillStyle = 'rgba(255,216,74,.17)'; c.strokeStyle = '#ffd84a'; c.lineWidth = 3; c.setLineDash([9, 7]); c.lineDashOffset = -now * 26; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill(); c.stroke(); c.restore(); c.setLineDash([]);
  c.fillStyle = '#fff'; for (let i = 1; i < 9; i++) { const k = i / 9; c.beginPath(); c.arc(X(d.x) + (bx - X(d.x)) * k, by - U * .16 - Math.sin(k * 3.14) * U * .14 + k * U * .16, 3, 0, 7); c.fill(); }
  for (const o of g.things) if ((o.k === 'robot' || o.k === 'dog' || o.k === 'gran' && o.path) && o.f === d.f && Math.abs(o.x - x) <= R.loud.bell) { // 어디까지 가는지
    const e = x - o.x, sd = Math.sign(e), yy = Y(d.f) + U * .03; if (Math.abs(e) > .05) { c.strokeStyle = c.fillStyle = o.k === 'robot' ? '#4fe3a0' : '#fff'; c.lineWidth = 4; c.setLineDash([8, 7]); c.lineDashOffset = -now * 40; c.beginPath(); c.moveTo(X(o.x), yy); c.lineTo(bx - sd * 12, yy); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(bx, yy); c.lineTo(bx - sd * 13, yy - 8); c.lineTo(bx - sd * 13, yy + 8); c.fill(); }
    if (o.k === 'robot') { put('robot1', bx, Y(d.f) + U * .014, { a: .5, flip: sd > 0 }); if (o.full) { put('doll0', bx, Y(d.f) - U * .05, { a: .6 }); calls(x, d.f, 1); } if (d.ride) { put(DISG[LEVELS[lv].rooms[d.f]], bx, Y(d.f) - U * .056, { a: .5 }); } } else if (o.k === 'gran') put('gran2', bx - sd * U * .06, Y(d.f), { a: .4, flip: sd > 0 }); else { put('dogrun', bx, Y(d.f), { a: .45, flip: sd > 0 }); calls(x, d.f, 1, R.loud.bark); }
  }
  const rb = d.ride && g.things.find(o => o.k === 'robot' && o.f === d.f); if (rb && Math.abs(rb.x - x) > R.loud.bell) badge('no', X(rb.x), Y(d.f) + U * .06); // 너무 멀어서 안 들린다
  const doll = g.things.find(o => o.k === 'doll' && o.cd <= 0 && Math.hypot(o.x - x, (o.f - d.f) * FH) <= R.loud.bell); // 인형이 따라 부르면 어디까지 들리는지
  if (doll) { c.save(); c.beginPath(); c.rect(X(0) - 20, roofY(N - 1) - 20, U + 40, HY - roofY(N - 1) + 30); c.clip(); c.strokeStyle = '#ff8fd0'; c.lineWidth = 3; c.setLineDash([4, 8]); c.beginPath(); c.arc(X(doll.x), Y(doll.f) - U * .03, R.loud.doll * U * Math.min(1, now % 1.6), 0, 7); c.stroke(); c.restore(); for (const o of g.things) if ((o.k === 'gran' || o.k === 'kid') && Math.hypot(o.x - doll.x, (o.f - doll.f) * FH) <= R.loud.doll) mark(X(o.x), Y(o.f) - U * .25, o.k === 'gran' ? Math.sign(doll.x - o.x) : 0); }
  put('bell', bx, Y(d.f) + U * .012);
  for (const o of g.things) if (['gran', 'kid', 'dog', 'robot', 'doll'].includes(o.k) && !(o.k === 'dog' || o.k === 'robot' ? o.f !== d.f : false) && Math.hypot(o.x - x, (o.f - d.f) * FH) <= R.loud.bell) mark(X(o.x), Y(o.f) - U * ({ gran: .25, kid: .24, dog: .13, robot: .08, doll: .15 })[o.k], o.k === 'gran' ? Math.sign(x - o.x) : 0);
}
function mark(x, y, side) { if (side) { const q = x + side * U * .05, b = y - U * .02; c.fillStyle = '#ffd84a'; c.strokeStyle = '#1b1250'; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(q, b - U * .02); c.lineTo(q + side * U * .032, b); c.lineTo(q, b + U * .02); c.closePath(); c.stroke(); c.fill(); }
  y -= Math.abs(Math.sin(now * 6)) * 5; c.font = `400 ${U * .06}px Jua`; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#1b1250'; c.strokeText('!', x, y); c.fillStyle = '#ffd84a'; c.fillText('!', x, y); c.textAlign = 'left'; }
function say(text, who, s = 1.4, col = '#fff') { bub = bub.filter(b => b.who !== who); bub.push({ text, who, end: now + s, at: now, col }); }
function bubbles() {
  bub = bub.filter(b => b.end > now); c.textBaseline = 'middle';
  for (const b of bub) { const o = b.who === 'dad' ? g.dad : g.things[b.who]; if (!o) continue; const fs = Math.max(14, U * .042), hgt = b.who === 'dad' ? .31 : (({ gran: .25, kid: .24, dog: .15, doll: .19 })[o.k] || .12) + (g.dad.ride && o.k === 'gran' && o.f === g.dad.f ? .15 : 0); c.font = `400 ${fs}px Jua`; const w = c.measureText(b.text).width + fs * 1.3, h = fs * 1.85, x = Math.max(6, Math.min(W - w - 6, X(o.x) - w / 2)), y = Y(o.f) - hgt * U - h; const k = Math.min(1, (now - b.at) * 9);
    c.save(); c.translate(x + w / 2, y + h); c.scale(k, k); c.fillStyle = b.col; c.beginPath(); c.roundRect(-w / 2, -h, w, h, h / 2); c.fill(); c.beginPath(); c.moveTo(-6, -2); c.lineTo(6, -2); c.lineTo(0, 8); c.fill(); c.fillStyle = '#241a5c'; c.textAlign = 'center'; c.fillText(b.text, 0, -h / 2 + 1); c.restore(); }
  pops = pops.filter(p => now - p.at < 1); c.textAlign = 'center'; for (const p of pops) { const k = now - p.at; c.globalAlpha = Math.min(1, (1 - k) * 2.5); c.font = `400 ${U * .07 * Math.min(1, k * 8)}px Jua`; c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = '#1b1250'; const y = Y(p.f) - U * (.1 + k * .05), x = Math.max(U * .14, Math.min(W - U * .14, X(p.x))); c.strokeText(WORD[p.kind], x, y); c.fillStyle = RING[p.kind]; c.fillText(WORD[p.kind], x, y); }
  c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}
function caughtDraw() {
  if (!capt) return; const k = 1 - (capt - now) / 1.5, e = c.createRadialGradient(W / 2, H * .55, W * .3, W / 2, H * .55, H * .62); e.addColorStop(0, 'rgba(255,30,70,0)'); e.addColorStop(1, `rgba(255,30,70,${.75 * Math.min(1, k * 6)})`); c.fillStyle = e; c.fillRect(0, 0, W, H);
  const z = k < .1 ? 2.2 - k * 12 : 1; c.save(); c.translate(W / 2, roofY(N - 1) - U * .1); c.scale(z, z); c.rotate(-.05); c.textAlign = 'center'; c.font = `400 ${U * .15}px Jua`; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#fff'; c.strokeText('들켰다!', 0, 0); c.fillStyle = '#ff2f55'; c.fillText('들켰다!', 0, 0); c.restore();
}
function draw() {
  if (screen === 'title') return drawTitle();
  const m = I.village, z = Math.max(W / m.width, H / m.height); c.drawImage(m, (W - m.width * z) / 2, (H - m.height * z) / 2, m.width * z, m.height * z);
  c.fillStyle = '#fff'; for (const f of snow) { const y = (f.y + now * .025 * f.s) % 1 * H; c.globalAlpha = .75; c.beginPath(); c.arc((f.x * W + Math.sin(now * .7 + f.p) * 9 + W) % W, y, 1.4 * f.s + .5, 0, 7); c.fill(); } c.globalAlpha = 1;
  house();
  if (g && screen !== 'title') {
    if (g.dad.hid) hidden(); else if (!g.over) for (const h of LEVELS[lv].hides || []) if (h.f === g.dad.f && Math.abs(h.x - g.dad.x) < .45) hidden(h);
    signs(); family(); if (!g.dad.hid) dad();
    for (const b of g.bells) if (!b.held) { const k = b.fly > 0 ? 1 - b.fly / R.flight : 1, x = X(b.x0 + (b.x - b.x0) * k), y = Y(b.f) + U * .012 - (b.fly > 0 ? Math.sin(k * 3.14) * U * .17 + (1 - k) * U * .12 : 0); if (b.fly <= 0) { c.globalAlpha = .5 + Math.sin(now * 5) * .3; c.strokeStyle = '#ffd84a'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - U * .004, U * .034, U * .01, 0, 0, 7); c.stroke(); c.globalAlpha = 1; } put('bell', x, y, { rot: b.fly > 0 ? now * 14 : 0 }); }
    rings(); sparkle(); if (aim) aimDraw(aim.x); else { status(); lesson(); } meter(); bubbles(); caughtDraw();
    if (wake > now) { c.fillStyle = `rgba(190,170,255,${(wake - now) * 1.1})`; c.fillRect(0, 0, W, H); }
  }
}

// ───────── 진행 ─────────
const timers = {};
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(timers.t); timers.t = setTimeout(() => $('toast').classList.remove('on'), 2000); }
function show(s) { screen = document.body.dataset.screen = s; dir = 0; aim = null; layout(); }
function begin(i) {
  hopOn = false; hopAt = -9; shownX = null; rideSaid = false; audio(); lv = i; g = newGame(LEVELS[i]); past = []; snapAt = 0; bub = []; pops = []; capt = 0; stepNo = 0; walked = 0; playAt = now; shotsReset(); brain = humanBrain(LEVELS[i], .13); tip = null; tipKey = ''; note = 0; endAt = 0;
  const L = LEVELS[i]; $('age').textContent = L.age + '살'; $('name').textContent = L.title; show('play'); hud(); if (i === 6) say('어? 방울이…', 'dad', 2.2); if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}
function hud() {
  const b = $('bell'), held = g.bells.some(b => b.held), t = b.classList; b.style.display = g.bells.length || lv === 6 ? '' : 'none'; t.toggle('out', !held); const k = g.bells.map(b => +b.held).sort().reverse().join(''); if ($('left').dataset.k !== k) { $('left').dataset.k = k; $('left').replaceChildren(...[...k].map(v => { const i = document.createElement('i'); if (v === '0') i.className = 'used'; return i; })); } t.toggle('armed', !!aim);
  t.toggle('call', held && !aim && !g.over && !g.facts.throws && (tip?.x != null || g.idle > 2)); $('jump').classList.toggle('call', !!legoAhead(R.jump * R.leap) && g.dad.air <= 0);
  $('play').classList.toggle('watch', !aim && inView() && !riding());
}
function rewind(sec) {
  const t = g.t - sec; let s = past[0]; for (const p of past) if (p.t <= t && p.seen === 0) s = p; /* 이미 의심받던 순간으로는 돌아가지 않는다 */ past = past.filter(p => p.t < s.t); const n = g.caught; g = clone(s); past.push(clone(s)); snapAt = g.t + .25; g.caught = n; hopOn = g.dad.ride; hopAt = -9; shownX = null; dir = 0; aim = null; capt = 0; bub = []; pops = []; wake = now + .5; SFX.rewind(); shotsRewind(g.t); brain = humanBrain(LEVELS[lv], .13); hud();
}
function event(e) {
  if (WORD[e]) { const s = g.rings[g.rings.length - 1]; pops = pops.filter(p => p.f !== s.f || Math.abs(p.x - s.x) > .3); pops.push({ kind: e, f: s.f, x: s.x, at: now }); if (e === 'duck') g.things.filter(o => o.k === 'duck').forEach(o => { o.tAt = now; }); if (e === 'scream') buzz([60, 40, 90]); }
  SFX[e]?.();
  if (e === 'turn') g.things.forEach((o, i) => { if (o.k === 'gran' && o.awake && o.dir !== o.was) { o.was = o.dir; o.tAt = now; say(pick(LOOK), i, 1.2, '#ffd23e'); } });
  if (e === 'clear') { clearAt = now; clearX = g.dad.x; buzz(15); say(pick(['사뿐!', '휴~', '가볍지?']), 'dad', 1); }
  if (e === 'hide') say('(숨 참는 중)', 'dad', 1.2);
  if (e === 'groan') { const i = g.things.findIndex(o => o.k === 'gran' && o.rest > 0 && o.rest <= .7); if (i >= 0) say('끄응…', i, .8, '#ffd23e'); }
  if (e === 'stir') say('음냐…', g.things.findIndex(o => o.k === 'kid'), .7);
  if (e === 'kid' || e === 'peek') say('…누구?', g.things.findIndex(o => o.k === 'kid'), 1.4, '#ffd23e');
  if (e === 'ride') say(RIDE[LEVELS[lv].rooms[g.dad.f]], 'dad', 1.8);
  if (e === 'climb') { g.dad.from = g.dad.f; say('나는 장식이다', 'dad', 1); }
  if (e === 'doubt') say('아빠 목소리…?', g.things.findIndex(o => o.k === 'kid'), 2, '#ffd84a');
  if (e === 'help') say('웬 기침?', 'dad', 1.6);
  if (e === 'toss' && !save.b) { save.b = 1; keep(); }
  if (e === 'jump') { const o = legoAhead(.12), b = !o ? 0 : o.k === 'doll' ? 2 : 1; if (b & ~save.j) { save.j |= b; keep(); } }
  if (e === 'done') { say('쉿…', 'dad', 2); buzz(40); endAt = now + 1.9; }
}
let last = 0;
function loop(ms) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; now += dt; if (screen === 'end' || screen === 'years') return;
  if (screen === 'play') {
    if (capt) { if (now > capt) { g.caught++; rewind(2.6); } }
    else if (!g.over) {
      const was = g.dad.moving; let toss = null; const jump = hopKey ? 1 : 0; hopKey = false; if (aim?.go) { toss = aim.x; aim = null; tossAt = now; g.dad.dir = toss > g.dad.x ? 1 : -1; }
      if (g.t >= snapAt) { past.push(clone(g)); snapAt = g.t + .25; if (past.length > 400) past.shift(); }
      if (aim && !aim.go && dir) aim.x = reach(aim.x + dir * dt * .5);
      step(g, slow(dt), { dir: aim ? 0 : dir, toss, jump: aim ? 0 : jump }); g.ev.slice().forEach(event); watchShots();
      if (g.dad.moving && g.dad.climb <= 0 && g.dad.air <= 0) { walked += R.walk * dt; const n = Math.floor(walked / .036); if (n !== stepNo) { stepNo = n; SFX.step(); } }
      if (was && !g.dad.moving && !dir && g.dad.lock <= 0 && g.things.some(w => sees(g, w))) say(pick(FREEZE[LEVELS[lv].rooms[g.dad.f]]), 'dad', 1.1);
      if (g.over === 'caught') { capt = now + 1.5; const i = Math.max(g.things.findIndex(o => o.k === g.who && sees(g, o)), g.things.findIndex(o => o.k === g.who)); say(CATCH[g.who], i, 1.5, '#ffd23e'); buzz([60, 40, 90]); }
      const v = inView(), a = alarm();
      if (v && g.dad.moving) { if (now > tense) { tense = now + .11; tone(420 + a * 620, .07, .14 + a * .1, 'square'); } }
      if (g.nose && now > nosy) { nosy = now + 3; say(pick(NOSE[LEVELS[lv].rooms[g.dad.f]]), g.things.findIndex(o => o.k === 'gran' && sees(g, o)), 1.8, '#ffd23e'); }
      const back = v && g.dad.moving && now > nosy && g.things.findIndex(o => o.k === 'gran' && sees(g, o) && (g.dad.x - o.x) * o.dir <= 0); if (back >= 0 && back !== false) { nosy = now + 3; say('웬 발소리?', back, 1.4, '#ffd23e'); }
      if (v && riding() && !rideSaid) { rideSaid = true; const i = g.things.findIndex(o => o.k === 'gran' && sees(g, o)); if (i >= 0) say('저 물건이… 움직였나?', i, 2, '#ffd23e'); }
      hud();
    } else if (endAt && now > endAt) return finish();
  }
  draw(); hand();
}

// ───────── 판 고르기 ─────────
function years() {
  const first = LEVELS.findIndex((_, i) => !save.t[i] && !(save.c >> i & 1));
  $('list').replaceChildren(...LEVELS.map((L, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), a = document.createElement('b'), t = document.createElement('span'), k = document.createElement('i'), ok = opened(i);
    b.type = 'button'; b.disabled = !ok; if (i === first && ok) b.className = 'now'; a.textContent = L.age + '살'; t.textContent = ok ? L.title : '아직 안 컸어요';
    if (ok) L.tricks.forEach((_, j) => k.append(stk(i, j))); b.append(a, t, k); b.onclick = () => begin(i); li.append(b); return li;
  })); show('years');
}
function stk(i, j) { const m = new Image(); m.src = `img/${DIARY[i][j][2]}.webp`; m.alt = save.t[i] >> j & 1 ? '찾은 방법' : '아직 못 찾은 방법'; m.className = 'stk' + (save.t[i] >> j & 1 ? '' : ' no'); return m; }

// ───────── 그림일기와 공유 ─────────
let result = null, savedName = ''; try { savedName = localStorage.getItem('nm') || ''; } catch {}
const enc = d => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(d)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function dec(s) {
  try { const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)))); if (!Number.isInteger(d[0]) || !Number.isInteger(d[1]) || !DIARY[d[0]]?.[d[1]]) return null; const r = { i: d[0], j: d[1], name: String(d[2] ?? '').slice(0, 6) }; const k = d[3]; if (Array.isArray(k) && k.length && k.length < 3 && k.every(v => Object.hasOwn(SAY, v)) && Number.isInteger(d[5]) && d[5] >= 0 && d[5] < 10 && unpack(d[0], d[6])) Object.assign(r, { k, first: d[4] ? 1 : 0, n: d[5], s: d[6] }); return r; } catch { return null; }
}
const COLS = i => [8, 10, 11, 12, 13, 13, 13][i]; // 어릴수록 글씨가 크다
function cells(t, n) { const a = [' ']; for (const ch of t) { if (a.length % n === 0 && ch === ' ') continue; if (a.length % n === 0 && '.,!'.includes(ch)) { a[a.length - 1] += ch; continue; } a.push(ch); } while (a.length % n) a.push(' '); return a; }
function finish() {
  const L = LEVELS[lv], hit = L.tricks.map((t, j) => t[2](g.facts) ? j : -1).filter(j => j >= 0), fresh = hit.filter(j => !(save.t[lv] >> j & 1)); for (const j of hit) save.t[lv] |= 1 << j; save.c |= 1 << lv; keep();
  diary({ i: lv, j: fresh[0] ?? hit[0] ?? L.tricks.length - 1, name: savedName, ...tell(lv) }, true, fresh, hit);
}
let shown = null; // 지금 보이는 일기: 그림과 글
function diary(r, mine, fresh = [], hit = []) {
  result = { ...r, mine }; lv = r.i; screen = 'end'; layout(); const pic = r.k && picture(r), [p, old] = DIARY[r.i][r.j], t = pic ? words(r) : old; shown = { pic: pic || I['diary' + p], t, tc: '선생님: ' + (pic && r.i < LEVELS.length - 1 ? SAY[r.k[0]][2] : TEACHER[r.i]) }; const L = LEVELS[r.i], n = COLS(r.i); show('end'); $('end').classList.toggle('got', !mine);
  $('pic').src = pic ? pic.toDataURL('image/jpeg', .86) : `img/diary${p}.webp`; $('pic').classList.toggle('mine', !!pic); $('pic').alt = '아이가 그린 그림: ' + t; $('yr').textContent = `${L.age}살 크리스마스`; $('grid').style.setProperty('--n', n); $('grid').replaceChildren(...cells(t, n).map(ch => { const s = document.createElement('span'); s.textContent = ch; return s; }));
  $('teacher').textContent = shown.tc; $('nm').value = r.name; $('nm').readOnly = !mine; $('nm').placeholder = mine ? '아이 이름' : '';
  // 위는 이번에 내가 한 것, 아래는 아직 안 해 본 다른 방법
  const row = (j, cls) => { const li = document.createElement('li'), d = document.createElement('div'), b = document.createElement('b'), k = L.tricks[j]; b.textContent = k[0]; d.append(b); if (cls) d.append(k[1]); const m = new Image(); m.src = `img/${DIARY[r.i][j][2]}.webp`; m.alt = ''; m.className = 'who'; li.append(m, d); li.className = cls || (fresh.includes(j) ? 'did new' : 'did'); return li; };
  const rest = L.tricks.map((_, j) => j).filter(j => !hit.includes(j)), head = document.createElement('li'); head.className = 'head'; head.textContent = '이렇게도 할 수 있어요';
  $('tricks').replaceChildren(...hit.map(j => row(j, '')), ...(rest.length ? [head, ...rest.map(j => row(j, 'other'))] : []));
  const lastOne = r.i === LEVELS.length - 1, all = save.t[r.i] === 2 ** L.tricks.length - 1; $('next').textContent = !mine ? '나도 산타 하러 가기' : lastOne ? '처음부터 추억하기' : '다음 해로'; $('again').textContent = all ? '한 번 더' : '다른 방법 찾기'; $('end').scrollTop = 0;
}
$('nm').oninput = () => { if (!result?.mine) return; result.name = savedName = $('nm').value.trim().slice(0, 6); try { localStorage.setItem('nm', savedName); } catch {} };
$('next').onclick = () => { audio(); if (!result.mine) { history.replaceState(null, '', location.pathname + location.search); years(); } else if (result.i === LEVELS.length - 1) years(); else begin(result.i + 1); };
$('again').onclick = () => begin(result.i);
$('share').onclick = async () => {
  const url = `${location.origin}${location.pathname}#d=${enc([result.i, result.j, result.name, ...(result.k ? [result.k, result.first, result.n, result.s] : [])])}`, text = `${result.name || '우리 아이'}의 ${LEVELS[result.i].age}살 크리스마스 그림일기`;
  try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: '아빠 산타', text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('링크를 복사했어요'); } }
  catch (e) { if (e.name !== 'AbortError') prompt('이 링크를 복사해 보내세요', url); }
};
async function poster() {
  const { pic: m, t, tc } = shown, k = document.createElement('canvas'); k.width = 1080; k.height = 1350; const p = k.getContext('2d'), head = LEVELS[result.i].age + '살 크리스마스';
  await Promise.all(['700 60px Gaegu', '400 60px "Nanum Pen Script"', '400 60px Jua'].map(f => document.fonts.load(f, t + tc + head + '아빠산타이름' + result.name)));
  p.fillStyle = '#6b4bd1'; p.fillRect(0, 0, 1080, 1350); p.fillStyle = '#4a2fa8'; p.fillRect(60, 66, 960, 1206); p.fillStyle = '#fff'; p.fillRect(60, 46, 960, 1206);
  p.fillStyle = '#2b2b38'; p.font = '700 44px Gaegu'; p.textBaseline = 'middle'; p.fillText(head, 100, 90); p.textAlign = 'right'; p.fillText('이름 ' + (result.name || '______'), 980, 90);
  const ih = 660, z = Math.max(880 / m.width, ih / m.height), sw = 880 / z, sh = ih / z; p.drawImage(m, (m.width - sw) / 2, (m.height - sh) * .7, sw, sh, 100, 126, 880, ih); p.strokeStyle = '#7fc6a0'; p.lineWidth = 4; p.strokeRect(100, 126, 880, ih);
  const n = COLS(result.i), a = cells(t, n), w = 880 / n, rows = a.length / n, h = Math.min(w, 345 / rows); p.textAlign = 'center'; p.font = `700 ${h * .82}px Gaegu`; p.lineWidth = 2; a.forEach((ch, i) => { const x = 100 + i % n * w, y = 126 + ih + (i / n | 0) * h; p.strokeRect(x, y, w, h); p.fillText(ch, x + w / 2, y + h / 2); });
  p.fillStyle = '#e8264f'; p.textAlign = 'left'; p.font = '400 50px "Nanum Pen Script"'; p.fillText(tc, 100, 126 + ih + rows * h + 46); p.fillStyle = '#fff'; p.textAlign = 'center'; p.font = '400 44px Jua'; p.fillText('아빠 산타', 540, 1312); return k;
}
$('save').onclick = async () => {
  const k = await poster(); k.toBlob(async b => { const f = new File([b], '아빠산타_그림일기.png', { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch {} return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('그림일기를 저장했어요'); });
};

// ───────── 조작 ─────────
$('start').onclick = () => { audio(); leaveTitle(() => { if (save.t.some(Boolean)) years(); else begin(0); }); };
cv.addEventListener('pointerdown', e => { if (screen === 'title') pokeTitle(e); }); cv.addEventListener('pointermove', e => { if (screen === 'title') pokeTitle(e); });
$('back').onclick = years; $('redo').onclick = () => begin(lv); $('undo').onclick = () => { if (!capt && !g.over && past.length) rewind(4); };
$('mute').onclick = () => { audio(); muted = !muted; $('mute').setAttribute('aria-pressed', muted); $('mute').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기'); if (out) out.gain.value = muted ? 0 : .5; };
let hopKey = false; const leap = () => { if (screen !== 'play' || capt || !g || g.over) return; audio(); aim = null; hopKey = true; };
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); leap(); }); $('jump').addEventListener('click', e => { if (e.detail === 0) leap(); });
const press = d => { dir = d; document.querySelectorAll('.go').forEach(b => b.classList.toggle('on', +b.dataset.d === d)); if (d) audio(); };
document.querySelectorAll('.go').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); press(+b.dataset.d); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { if (dir === +b.dataset.d) press(0); }); });
const reach = x => Math.max(.04, Math.min(.96, Math.max(g.dad.x - R.throwRange, Math.min(g.dad.x + R.throwRange, x))));
const target = e => reach((e.clientX - cv.getBoundingClientRect().left + cam - HX) / U);
const canToss = () => { if (screen !== 'play' || !g || g.over || capt || g.dad.climb > 0 || g.dad.lock > 0) return false; if (g.bells.some(b => b.held)) return true; fetchAt = now; return false; };
// 방울 버튼: 집 안으로 끌어다 놓으면 던진다. 톡 누르면 겨누기가 켜지고, 좌우로 옮긴 뒤 한 번 더 누르면 던진다
let pull = null; const ring = () => { if (!canToss()) return; if (aim) return void (aim.go = true); const l = g.L.ladders.find(l => l.f === g.dad.f), s = (l ? l.x < .5 : false) === !g.dad.ride ? 1 : -1; /* 갈 길의 반대쪽으로 꾀어낸다. 청소기를 탔으면 갈 길 쪽 */ let x = reach(g.dad.x + s * .215); if (Math.abs(x - g.dad.x) < .1) x = reach(g.dad.x - s * .3); aim = { x }; };
$('bell').addEventListener('pointerdown', e => { e.preventDefault(); audio(); pull = null; if (!canToss()) return; try { $('bell').setPointerCapture(e.pointerId); } catch {} pull = { x: e.clientX, y: e.clientY, was: !!aim, on: false }; if (!aim) ring(); });
$('bell').addEventListener('pointermove', e => { if (!pull || !aim) return; if (Math.hypot(e.clientX - pull.x, e.clientY - pull.y) > 14) pull.on = true; if (pull.on) aim.x = target(e); });
$('bell').addEventListener('pointerup', e => { const p = pull; pull = null; if (!p || !aim) return; if (p.on) { const y = e.clientY - cv.getBoundingClientRect().top; if (y < HY + 20 && y > roofY(N - 1) - 40) aim.go = true; else aim = null; } else if (p.was) aim.go = true; });
$('bell').addEventListener('pointercancel', () => { pull = null; aim = null; }); $('bell').addEventListener('click', e => { if (e.detail === 0) ring(); });
cv.addEventListener('pointerdown', e => {
  if (screen !== 'play' || g.over || capt) return; e.preventDefault(); audio(); const y = e.clientY - cv.getBoundingClientRect().top; if (y < roofY(N - 1) || y > HY + 10) return;
  if (!g.bells.length || !canToss()) return;
  cv.setPointerCapture?.(e.pointerId); aim = { x: target(e) }; g.dad.dir = aim.x > g.dad.x ? 1 : -1;
});
cv.addEventListener('pointermove', e => { if (aim && !aim.go) { aim.x = target(e); g.dad.dir = aim.x > g.dad.x ? 1 : -1; } });
cv.addEventListener('pointerup', e => { if (!aim || aim.go) return; const y = e.clientY - cv.getBoundingClientRect().top; if (y > HY + 30 || y < roofY(N - 1) - 40) aim = null; else aim.go = true; });
cv.addEventListener('pointercancel', () => { aim = null; });
addEventListener('blur', () => { press(0); aim = null; });
document.addEventListener('visibilitychange', () => { press(0); if (ac) document.hidden ? ac.suspend() : ac.resume(); });
const KEY = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
addEventListener('keydown', e => { if (screen !== 'play' || e.repeat) return; if (KEY[e.code]) { e.preventDefault(); press(KEY[e.code]); } if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); leap(); } if (['ArrowDown', 'KeyS', 'KeyB'].includes(e.code)) { e.preventDefault(); audio(); ring(); } if (e.code === 'KeyZ') $('undo').click(); if (e.code === 'KeyR') $('redo').click(); });
addEventListener('keyup', e => { if (KEY[e.code] && dir === KEY[e.code]) press(0); });
addEventListener('contextmenu', e => { if (screen === 'play') e.preventDefault(); });
addEventListener('resize', size);
const fromHash = () => { const m = location.hash.match(/^#d=([\w-]+)$/), d = m && dec(m[1]); if (d) diary(d, false); };
addEventListener('hashchange', fromHash);
size(); ready.then(() => { fromHash(); requestAnimationFrame(loop); }).catch(() => toast('그림을 불러오지 못했어요. 새로고침해 주세요'));
window.__game = { get g() { return g; }, begin, years, press, leap, toss: x => { aim = { x, go: true }; }, aimAt: x => { aim = x == null ? null : { x }; }, enc, dec, diary, poster, save, get tip() { return tip; }, set forced(v) { forced = v; } };
