// 첫 화면: 트리인 척하는 아빠와, 의심하러 온 할머니. 눈동자는 그림에 없고 여기서 그린다
const TALK = [['여기 트리가 있었나?', '(반짝… 반짝…)'], ['이 트리… 콧수염이 있네', '(요즘 유행이에요)'], ['트리가 왜 땀을 흘려?', '(난방이 세서요)'], ['트리 코가 말랑한데?', '(장식입니다)']];
const BULBS = [[228, 614, 'y'], [730, 620, 'y'], [638, 687, 'y'], [317, 710, 'g'], [585, 745, 'r'], [384, 787, 'r'], [262, 825, 'y'], [668, 815, 'g'], [720, 832, 'y'], [317, 886, 'r'], [620, 883, 'y']];
const GLOW = { y: '255,210,70', g: '90,255,120', r: '255,70,80' };
const T = { at: 0, turn: 0, look: [0, 0], px: null, nose: -9, leave: 0, room: null, key: '' };
const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

function roomBlur() { // 거실 그림을 흐리게 깔아 인물이 앞으로 나오게 한다
  const key = W + 'x' + H; if (T.key === key) return T.room; T.key = key;
  const small = document.createElement('canvas'), m = I.in0, z = 110 / m.height; small.width = W / H * 110; small.height = 110; small.getContext('2d').drawImage(m, small.width * .5 - m.width * z * .62, 0, m.width * z, 110);
  const r = T.room = document.createElement('canvas'); r.width = W; r.height = H; const q = r.getContext('2d'); q.imageSmoothingQuality = 'high';
  for (let i = 0; i < 9; i++) { q.globalAlpha = 1 / (i + 1); q.drawImage(small, (i % 3 - 1) * 5, ((i / 3 | 0) - 1) * 5, W, H); } q.globalAlpha = 1;
  q.globalCompositeOperation = 'multiply'; q.fillStyle = '#6a55c8'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'source-over';
  const g1 = q.createLinearGradient(0, 0, 0, H); g1.addColorStop(0, 'rgba(27,18,80,.85)'); g1.addColorStop(.4, 'rgba(27,18,80,.1)'); q.fillStyle = g1; q.fillRect(0, 0, W, H);
  return r;
}
function speech(text, x, y, tipX, tipY, col, k) {
  if (k <= 0) return; const fs = Math.min(23, W * .055); c.save(); c.translate(tipX, tipY); c.scale(k, k); c.translate(-tipX, -tipY); c.font = `400 ${fs}px Jua`;
  const w = c.measureText(text).width + fs * 1.5, h = fs * 2.1; x = Math.max(8, Math.min(W - w - 8, x - w / 2)); c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill();
  const b = Math.max(x + h / 2 + 8, Math.min(x + w - h / 2 - 8, tipX)), yy = tipY > y ? y + h - 2 : y + 2; c.beginPath(); c.moveTo(b - 9, yy); c.lineTo(b + 9, yy); c.lineTo(tipX, tipY); c.fill();
  c.fillStyle = '#241a5c'; c.textBaseline = 'middle'; c.fillText(text, x + fs * .75, y + h / 2 + 1); c.textBaseline = 'alphabetic'; c.restore();
}
function drawTitle() {
  if (!T.at) T.at = now; let t = now - T.at; if (t > 8.4) { T.at = now; T.turn++; t = 0; }
  const out = T.leave ? (now - T.leave) / .95 : 0, come = T.leave ? 1 - ease(out * 3) : ease((t - 1) / .55) * (1 - ease((t - 6.6) / .6)), near = come * ease((t - 3) / .5) * (T.leave ? 0 : 1);
  c.drawImage(roomBlur(), 0, 0, W, H);
  // 아빠
  const m = I.big_dad, dh = Math.min(H * .585, W * 1.2), s = dh / m.height, slip = out ? ease(out * 1.25) : 0, foot = H * .885 + slip * dh * .1;
  const still = come > .5 && !T.leave, wob = still ? Math.sin(now * 46) * 1.1 : Math.sin(now * 1.7) * 3, cx = W * (.5 - .19 * come) + wob - slip * W * 1.25 + (out ? Math.sin(out * 26) * 7 : 0), breathe = still ? 1 : 1 + Math.sin(now * 2.6) * .008;
  c.save(); c.translate(cx, foot); if (out) c.rotate(Math.sin(out * 26) * .05 - slip * .1); c.scale(1, breathe);
  const px = x => (x - 478) * s, py = y => (y - 1000) * s;
  c.drawImage(m, px(0), py(0), m.width * s, dh);
  // 눈동자: 할머니가 오면 곁눈질, 없으면 손가락을 따라 본다
  let lx = Math.sin(now * 1.3) * .8, ly = .1; if (T.px && now - T.px.at < 3) { const dx = T.px.x - cx, dy = T.px.y - (foot + py(425)), n = Math.hypot(dx, dy) || 1, k = Math.min(1, n / 70); lx = dx / n * k; ly = dy / n * k; }
  if (come > .1) { lx = near > .5 && Math.sin(now * 2.2) < -.55 ? -.9 : 1; ly = .12; } if (out) { lx = -1; ly = 0; }
  T.look[0] += (lx - T.look[0]) * .22; T.look[1] += (ly - T.look[1]) * .22;
  const blink = come < .3 && now % 3.4 < .13;
  for (const ex of [419, 536]) {
    if (blink) { c.fillStyle = '#f1b394'; c.beginPath(); c.ellipse(px(ex), py(421), 51 * s, 55 * s, 0, 0, 7); c.fill(); c.strokeStyle = '#6b3526'; c.lineWidth = 5 * s; c.beginPath(); c.arc(px(ex), py(405), 42 * s, .5, 2.64); c.stroke(); continue; }
    const r = (still ? 15 : 21) * s, x = px(ex + T.look[0] * 24), y = py(418 + T.look[1] * 24); c.fillStyle = '#1d1230'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .33, 0, 7); c.fill();
  }
  // 전구
  c.globalCompositeOperation = 'lighter';
  BULBS.forEach(([x, y, k], i) => { const a = (.5 + .5 * Math.sin(now * 3.1 + i * 2.1)) * .75, r = 62 * s, e = c.createRadialGradient(px(x), py(y), 0, px(x), py(y), r); e.addColorStop(0, `rgba(${GLOW[k]},${a})`); e.addColorStop(1, `rgba(${GLOW[k]},0)`); c.fillStyle = e; c.fillRect(px(x) - r, py(y) - r, r * 2, r * 2); });
  c.globalCompositeOperation = 'source-over';
  // 코를 누르면 삑
  const nk = now - T.nose; if (nk < .35) { const z = 1 + Math.sin(nk / .35 * 3.14) * .35, e = c.createRadialGradient(px(474), py(466), 2, px(482), py(478), 46 * s * z); e.addColorStop(0, '#ffd0c8'); e.addColorStop(.5, '#f0706e'); e.addColorStop(1, '#d9504f'); c.fillStyle = e; c.beginPath(); c.arc(px(482), py(478), 46 * s * z, 0, 7); c.fill(); }
  c.restore();
  // 어두운 방에 손전등
  const gm = I.big_gran, gh = dh * .64, gs = gh / gm.height, gx = W - gm.width * gs * (.88 + near * .12) * come + (1 - come) * 40, gy = foot - gh * 1.17 + Math.sin(now * 2) * 2, lampX = gx + 105 * gs, lampY = gy + 705 * gs;
  c.fillStyle = `rgba(20,12,70,${.2 * (1 - come)})`; c.fillRect(0, 0, W, H);
  if (come > .02) {
    const tx = W * .32, ty = foot - dh * .53, e = c.createRadialGradient(tx, ty, 10, tx, ty, W * .62); c.globalCompositeOperation = 'lighter'; e.addColorStop(0, `rgba(255,236,150,${.1 * come})`); e.addColorStop(1, 'rgba(255,236,150,0)'); c.fillStyle = e; c.fillRect(0, 0, W, H);
    const b = c.createLinearGradient(lampX, lampY, 0, ty); b.addColorStop(0, `rgba(255,240,160,${.24 * come})`); b.addColorStop(1, 'rgba(255,240,160,0)'); c.fillStyle = b; c.beginPath(); c.moveTo(lampX, lampY - 72 * gs); c.lineTo(-20, ty - W * .36); c.lineTo(-20, ty + W * .5); c.lineTo(lampX, lampY + 72 * gs); c.fill(); c.globalCompositeOperation = 'source-over';
    c.save(); c.translate(gx + gm.width * gs, gy + gh); c.rotate(-near * .05); c.drawImage(gm, -gm.width * gs, -gh, gm.width * gs, gh); c.restore();
  }
  // 아래쪽은 버튼 자리
  const f = c.createLinearGradient(0, H * .7, 0, H * .86); f.addColorStop(0, 'rgba(27,18,80,0)'); f.addColorStop(1, '#1b1250'); c.fillStyle = f; c.fillRect(0, H * .7, W, H * .3);
  if (!T.leave) {
    const [a, b] = TALK[T.turn % TALK.length], on = (x, y) => Math.min(1, Math.max(0, (t - x) * 7)) * (t < y ? 1 : 0);
    speech(a, W * .7, gy - W * .15, gx + gm.width * gs * .5, gy + 4, '#ffd84a', on(1.9, 6.4)); speech(b, W * .3, foot - dh * .33, cx, foot - dh * .4, '#fff', on(3.7, 6.4));
    if (now - T.nose < 1) speech('삑!', W * .3, foot - dh * .66, cx, foot - dh * .57, '#fff', 1);
  } else { c.fillStyle = `rgba(27,18,80,${ease((out - .55) / .45)})`; c.fillRect(0, 0, W, H); }
}
function pokeTitle(e) { // 아빠를 누르면 코에서 소리가 나고 할머니가 달려온다
  const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; T.px = { x, y, at: now };
  if (e.type !== 'pointerdown' || T.leave || y < H * .33 || y > H * .82) return;
  audio(); T.nose = now; SFX.duck(); const t = now - T.at; if (t < 1 || t > 6.4) { if (t > 6.4) T.turn++; T.at = now - .95; }
}
function leaveTitle(next) {
  if (T.leave) return; if (matchMedia('(prefers-reduced-motion:reduce)').matches) return next();
  T.leave = now; [0, 1, 2, 3, 4].forEach(i => { tone(hz(SONG[i] + 12), .15, .14, 'triangle', undefined, i * .15); hiss(.05, .1, 700, i * .15); });
  document.body.classList.add('leaving'); setTimeout(() => { document.body.classList.remove('leaving'); T.leave = 0; T.at = 0; next(); }, 950);
}
