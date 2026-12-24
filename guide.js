// 지금 무엇을 누르면 되는지 정한다. 손가락 안내(game.js)와 시험(사람흉내.js)이 같이 쓴다
function humanBrain(L, leave) { // 지금 상황을 보고 [누를 방향, 뛸지, 방울을 던질 곳]을 정한다
  let hid = -1;
  return g => {
    const d = g.dad, l = L.ladders.find(l => l.f === d.f), w = l ? (l.x < .5 ? -1 : 1) : 1, gr = g.things.find(o => o.k === 'gran' && o.f === d.f), kid = g.things.find(o => o.k === 'kid');
    const near = (L.hides || []).find(h => h.f === d.f), spot = near && (near.x - d.x) * w > -.05 ? near : null, seen = g.things.some(o => sees(g, o)); let want = w, toss = null; const held = g.bells.some(b => b.held), lost = g.bells.find(b => !b.held && b.f === d.f && b.fly < -.5);
    const guard = gr && gr.path && gr.path.every(x => (x - d.x) * w > 0) && (gr.x - d.x) * w > 0; // 할머니가 갈 길을 막고 안 비킨다
    const dog = g.things.find(o => o.k === 'dog' && o.f === d.f && o.tx == null && (o.x - d.x) * w > 0), away = d.x - w * .215; // 뽀삐가 길에 누워 있다
    if (gr && d.climb <= 0) {
      if (d.hid) { hid = d.f; want = (gr.x - d.x) * w < -leave ? w : 0; if (held && gr.tx == null && (guard && Math.abs(away - gr.x) < .44 || dog && !want && Math.abs(away - dog.x) < .44)) toss = away; if (guard && !held && lost && gr.tx == null && gr.rest < 2 && gr.x >= gr.path[0] - .01 && gr.x <= gr.path[1] + .01 && gr.dir === w) want = Math.sign(lost.x - d.x); } // 지나갈 때까지 숨는다
      else if (guard && !held && lost) want = Math.sign(lost.x - d.x);
      else if (guard && held && !spot && near) want = -w; // 숨을 곳을 지나쳤다
      else if (spot && (hid !== d.f || guard && held)) { const dd = Math.abs(spot.x - d.x); want = dd < .03 || (spot.x - d.x) * w < 0 ? 0 : w; if (Math.abs(gr.x - d.x) < .2 && (gr.x - d.x) * w > 0) want = 0; if (gr.dir === -w && (gr.x - d.x) * w > 0 && dd > .12) want = 0; }
      if (seen || (gr.rest > 0 && gr.rest < .6 && (gr.x - d.x) * gr.dir > 0)) want = 0;
    }
    const over = g.things.find(o => o.k === 'gran' && o.path && o.f === d.f + 1), doll = over && l && g.things.find(o => o.k === 'doll' && o.f === d.f); let walkBy = false;
    if (doll && over.path.every(x => Math.abs(x - l.x) < .12) && d.climb <= 0) { // 위층 사다리 앞이 막혔다: 인형을 멀리 보내 노래시키고, 할머니가 간 사이에 올라간다
      const cart = g.things.find(o => o.k === 'robot' && o.f === d.f), far = Math.abs(doll.x - l.x) > .45, gone = far && doll.cd > 0 && (over.tx != null || Math.abs(over.x - l.x) > .3 && over.rest > 0 || doll.cd > 4); walkBy = true;
      if (!far) { want = 0; if (cart.tx == null) { if (held) toss = .6; else if (lost) want = Math.sign(lost.x - d.x); } }
      else if (cart.tx != null || !gone && (doll.cd > 0 || over.tx != null || over.rest > 2.3 || Math.abs(over.x - l.x) > .15)) want = 0;
      else if (!gone) want = Math.sign(doll.x - d.x);
      else want = w;
    }
    const pup = over && l && !doll && g.things.find(o => o.k === 'dog' && o.f === d.f), echo = pup && g.things.find(o => o.k === 'doll' && o.f === d.f + 1);
    if (echo && over.path.every(x => Math.abs(x - l.x) < .12) && d.climb <= 0) { // 뽀삐를 인형 가까이 데려가 짖게 하고, 할머니가 간 사이에 올라간다
      const set = Math.hypot(pup.x - echo.x, .49) < R.loud.bark - .01, post = over.tx == null && Math.abs(over.x - l.x) < .13, gone = set && (pup.cd > .8 || !post && (over.tx != null || over.rest > 0));
      if (!set) { want = 0; if (pup.tx == null) { if (held) toss = .4; else if (lost) want = Math.sign(lost.x - d.x); } }
      else if (pup.tx != null) want = 0;
      else if (gone) want = w;
      else want = post && echo.cd <= 0 ? Math.sign(pup.x - d.x) : 0;
    }
    let hop = 0;
    const lure = gr && !L.bells && near && d.climb <= 0 && gr.path.every(x => x < near.x) && g.things.find(o => o.k === 'doll' && o.f === d.f);
    if (lure) { // 문 옆에서 쿵 뛰어 인형을 울리고, 얼른 다시 숨어 할머니를 지나 보낸다
      const passed = gr.x > d.x + leave, back = Math.abs(d.x - near.x) < .16;
      if (d.hid) { if (passed) want = w; else if (gr.tx == null && gr.x < .2 && lure.cd <= 0 && gr.dir < 0 && gr.rest > 1) { want = -w; hop = 1; } else want = 0; }
      else if (passed && d.x < near.x + .03) want = w;
      else if (d.x < near.x - .03 && !passed && back) want = d.x < near.x - .06 ? 1 : 0;
      else { want = Math.abs(d.x - near.x) < .03 ? 0 : d.x > near.x ? -1 : w; if (gr.dir > 0 && gr.x < d.x || gr.rest > 0 && gr.rest < .6 && gr.x < d.x) want = 0; if (seen) want = 0; }
    }
    const legos = g.things.filter(o => o.k === 'lego' && !o.gone && o.f === d.f), cart = legos.length > 2 && g.things.find(o => o.k === 'robot' && o.f === d.f);
    if (cart && cart.x < legos[0].x && !(cart.tx == null && d.x > legos[0].x)) { // 레고밭: 청소기에 타고 방울로 부른다
      if (d.ride) { want = 0; if (cart.tx == null && held && d.x < .5) toss = Math.min(.96, cart.x + .44); } else want = Math.abs(cart.x - d.x) < .03 ? 0 : Math.sign(cart.x - d.x);
    } else if (cart && cart.x > legos[0].x) { // 레고밭 앞에서 쿵 뛰면 건너편 청소기가 치우면서 온다
      const at = legos[0].x - .13; if (cart.tx != null) want = 0; else if (d.x >= at - .01 && d.x < legos[0].x) { want = 1; hop = 1; }
    }
    if (d.ride && cart === false && kid.f === d.f && d.x > L.goal[1] - .02) want = 0;
    if (kid.f === d.f && !kid.knows && (kid.wake > 0 || kid.doze && kid.nap < Math.min(.6, kid.doze[0] * .35))) want = 0;
    if (kid.f === d.f && kid.knows === undefined && seen) want = 0;
    if (d.climb > 0) hid = -1;
    return [want, hop || !walkBy && !cart && g.things.some(o => (o.k === 'lego' && !o.gone || o.k === 'doll' && o.cd <= 0) && o.f === d.f && (o.x - d.x) * w > 0 && Math.abs(o.x - d.x) < .06) ? 1 : 0, toss];
  };
}
if (typeof module !== 'undefined') module.exports = { humanBrain };
