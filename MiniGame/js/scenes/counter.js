'use strict';
// The packing counter: scoop beads, pour them on the tray, pick goods off the shelf, seal the box.
// Positions come from the web game's layout (layout.js); rules from core.js.
const icons = require('../icons.js');
// image files use ASCII names: the WeChat simulator fails to load paths with Chinese characters
const BAY_FILE = {'发饰': 'hair', '书写': 'pen', '纸品': 'paper', '随身': 'carry'};

module.exports = app => {
  const {E, C} = app, L = E.L.counter, ctx = E.ctx;
  const colors = Object.keys(C.themes);
  const bays = ['发饰', '书写', '纸品', '随身'];
  const itemSounds = ['cloth','pen','book','clip','paper','zip','cloth','clip','cloth','pen','paper','tape','pen','paper','tape','paper','clip','clip','cloth','clip','cloth','clip','clip','ceramic'];
  const softKinds = [0,2,4,5,6,8,13,14,15,17,18];
  const zoomSlots = {};
  for (const bay of bays) {
    const seen = new Set();
    zoomSlots[bay] = L.zoom[bay].slots.filter(s => {
      const [color, kind, variant] = s.val.split('|');
      if (C.kinds[+kind].drawer !== bay || seen.has(s.val)) return false;
      seen.add(s.val); s.g = {color, kind: +kind, variant: +variant}; return true;
    });
  }
  // Cubby boxes in the close-up, for the crates of goods that have not arrived yet.
  const zoomCubbies = {};
  for (const bay of bays) {
    const groups = {};
    for (const s of zoomSlots[bay]) {
      const k = s.g.kind + '-' + s.g.variant, g = groups[k] || (groups[k] = {kind: s.g.kind, variant: s.g.variant, x0: 1e9, y0: 1e9, x1: 0, y1: 0});
      g.x0 = Math.min(g.x0, s.r[0]); g.y0 = Math.min(g.y0, s.r[1]); g.x1 = Math.max(g.x1, s.r[0] + s.r[2]); g.y1 = Math.max(g.y1, s.r[1] + s.r[3]);
    }
    zoomCubbies[bay] = Object.values(groups);
  }

  let fx = {}; // transient animation state
  let dialog = null;
  const A = () => app.state.active;
  const misfits = b => b.opened ? b.pieces.filter(g => !C.fits(b, g)).length : 0;
  const beadSprite = kind => 'bead-' + C.themes[colors[kind % colors.length]].swatch.slice(1);
  const boxDone = a => a.bags.every(b => b.pieces.length === b.quantity && !misfits(b));
  // While a bay is open its shelves reach y=300, so everything on the desk moves into the strip below.
  const near = () => !!app.local.zoomBay && ['shelf', 'pack'].includes(A().stage);
  const NEAR_BOX = {k: .5, x: 700, y: 294};
  const boxRect = q => near() ? [NEAR_BOX.x + (q[0] - L.parcel[0]) * NEAR_BOX.k, NEAR_BOX.y + (q[1] - L.parcel[1]) * NEAR_BOX.k, q[2] * NEAR_BOX.k, q[3] * NEAR_BOX.k] : q;
  const sealShift = () => near() ? [624 - L.seal[0], 318 - L.seal[1]] : [0, 0];
  const shift = (q, d) => [q[0] + d[0], q[1] + d[1], q[2], q[3]];
  const learning = () => !app.state.learned['first-order'];

  function drawBead(kind, x, y, size, alpha = 1, withItem = true) {
    const im = E.art(beadSprite(kind));
    if (im.ready) E.draw(im, x - size * .06, y - size * .06, size * 1.12, size * 1.12, alpha);
    if (withItem) {
      const it = E.item({color: 'pink', kind, variant: 0});
      if (it.ready) {
        ctx.globalAlpha = .55 * alpha;
        const s = size * .53; E.fit(it, [x + (size - s) / 2, y + (size - s) / 2, s, s], .55 * alpha);
        ctx.globalAlpha = 1;
      }
    }
  }
  function goodsImage(g) {
    if (g.kind === 0 || g.kind === 14) return E.art((g.kind === 0 ? 'band-' : 'roll-') + g.color);
    return E.item(g);
  }
  function drawGoods(g, r, alpha = 1, mountedTwist = false) {
    const im = goodsImage(g);
    if (!im.ready) return;
    if (mountedTwist && g.variant) {
      // the twisted band: crop the top and narrow it, as on the web shelf
      const k = Math.min(r[2] / im.width, r[3] / im.height), w = im.width * k * .85, h = im.height * k;
      const x = r[0] + (r[2] - w) / 2, y = r[1] + (r[3] - h) / 2;
      ctx.globalAlpha = alpha;
      ctx.drawImage(im, 0, im.height * .14, im.width, im.height * .86, x, y + h * .14, w, h * .86);
      ctx.globalAlpha = 1;
    } else E.fit(im, r, alpha);
  }

  // ---- parcel ----
  function piecePlaces(a) {
    const t = boxRect(L.tissue);
    const layoutTotal = a.bags.reduce((s, b) => s + b.quantity, 0);
    const scale = Math.max(.78, Math.min(1.15, 4.8 / Math.sqrt(Math.max(1, layoutTotal))));
    const out = [];
    a.bags.forEach((b, bag) => b.pieces.forEach((g, index) => {
      const seed = bag * 17 + index + 1, spread = (step, off) => (seed * step + off) % 1;
      const x = Math.min(.96, Math.max(.04, g.position ? g.position.x : .12 + .76 * spread(.618034, .13)));
      const y = Math.min(.97, Math.max(.05, g.position ? g.position.y : .16 + .77 * spread(.414214, .35)));
      const angle = Math.round(36 * spread(.754878, .22) - 18);
      const w = t[2] * .32 * scale, h = t[3] * .65 * scale;
      out.push({g, bag, index, cx: t[0] + x * t[2], cy: t[1] + y * t[3], w, h, angle, z: y, wrong: !C.fits(b, g)});
    }));
    // wrong pieces always sit on top so they are easy to see and take back out
    return out.sort((p, q) => Number(p.wrong) - Number(q.wrong) || p.z - q.z);
  }
  function drawParcel(a, t) {
    const sealed = a.stage === 'seal' || fx.sealing;
    if (sealed) return drawSealed(a, t);
    const p = boxRect(L.parcel), sq = fx.squash ? fx.squash : 0;
    ctx.save();
    ctx.translate(p[0] + p[2] / 2, p[1] + p[3]); ctx.scale(1 + sq * .05, 1 - sq * .07); ctx.translate(-(p[0] + p[2] / 2), -(p[1] + p[3]));
    E.draw(E.art('parcel-open'), p[0], p[1], p[2], p[3]);
    for (const q of piecePlaces(a)) {
      if (fx.flying && fx.flying.key === q.bag + '|' + q.index) continue;
      ctx.save(); ctx.translate(q.cx, q.cy);
      if (q.wrong) {
        const glow = .4 + Math.sin(t / 220) * .15;
        ctx.fillStyle = 'rgba(226,84,84,' + glow + ')';
        ctx.beginPath(); ctx.ellipse ? ctx.ellipse(0, 0, q.w * .42, q.h * .42, 0, 0, Math.PI * 2) : ctx.arc(0, 0, q.w * .42, 0, Math.PI * 2); ctx.fill();
      }
      const wob = q.wrong ? Math.sin(t / 120) * 1.2 : 0;
      ctx.rotate((q.angle + wob * 3) * Math.PI / 180);
      E.fit(E.item(q.g), [-q.w / 2, -q.h / 2, q.w, q.h]);
      ctx.restore();
      if (['shelf', 'pack'].includes(a.stage)) E.hit([q.cx - q.w / 2, q.cy - q.h / 2, q.w, q.h], () => returnPiece(q.bag, q.index), q.wrong ? 10 : 0);
    }
    ctx.restore();
  }
  function drawSealed(a, t) {
    const s = L.sealedParcel, k = fx.sealing ? fx.sealing.p : 1;
    const drop = (1 - k) * -18;
    E.draw(E.art('parcel-closed'), s[0], s[1] + drop, s[2], s[3], Math.min(1, k * 1.5));
    if (k > .55) {
      const al = Math.min(1, (k - .55) / .3);
      E.sprite('dispatch', L.dispatch, 3, al);
      E.label('收件人', L.dispatchText[0], {alpha: al});
      E.label(a.customer, L.dispatchText[1], {alpha: al});
    }
  }

  // ---- ticket ----
  function drawCurrent(b, d) {
    const line = shift(L.current, d), nm = shift(L.currentText[0].r, d), cnt = shift(L.currentText[1].r, d);
    E.sprite('current-line', line, 3);
    E.fit(E.item({...b, variant: 0}), shift(L.currentImg, d));
    const wrong = misfits(b), name = C.kinds[b.kind].name, ok = b.pieces.length - wrong;
    E.text(name, nm[0], nm[1] + nm[3] / 2, {size: 12, weight: 800, color: L.currentText[0].color});
    if (wrong) E.text('拿错 ' + wrong, nm[0] + E.measure(name, 12, 800) + 6, nm[1] + nm[3] / 2, {size: 12, color: '#c0574b'});
    E.text(ok + '/' + b.quantity, cnt[0] + cnt[2], cnt[1] + cnt[3] / 2, {size: 12, weight: 700, color: ok >= b.quantity ? '#4e774d' : L.currentText[1].color, align: 'right'});
  }
  // The short slip under an open bay: who, which level, and the line being packed.
  function drawNearTicket(a) {
    const d = [-14, 8];
    E.sprite('ticket-short', shift(L.ticket, d), 4);
    E.label(a.customer, {...L.slipHead[0], r: shift(L.slipHead[0].r, d)});
    E.label(a.level ? C.levelName(a.level) : '#' + String(a.id).padStart(3, '0'), {...L.slipHead[1], r: shift(L.slipHead[1].r, d)}, {align: 'right'});
    const b = a.bags[a.current];
    if (b) drawCurrent(b, [-14, 330 - L.current[1]]);
  }
  function drawTicket(a) {
    if (near()) return drawNearTicket(a);
    const tall = !['scoop', 'drawn'].includes(a.stage);
    const head = tall ? L.slipHeadTall : L.slipHead, strip = tall ? L.stripTall : L.strip, ic = tall ? L.stripIconsTall : L.stripIcons, pref = tall ? L.prefNameTall : L.prefName;
    E.sprite(tall ? 'ticket-tall' : 'ticket-short', tall ? L.ticketTall : L.ticket, 4);
    E.label(a.customer, head[0]);
    E.label(a.level ? C.levelName(a.level) : '#' + String(a.id).padStart(3, '0'), head[1], {align: 'right', x: 0});
    icons.drawIcon(ctx, 'spoon', ic[0][0], ic[0][1], ic[0][2]);
    const m = strip[0];
    E.text(a.scoopTarget, m.r[0], m.r[1] + m.r[3] / 2, {size: m.size, weight: 900, color: m.color});
    E.text('满勺', m.r[0] + E.measure(String(a.scoopTarget), m.size, 900) + 3, m.r[1] + m.r[3] / 2 + 1, {size: 12, weight: 700, color: m.color});
    icons.drawIcon(ctx, a.theme, ic[1][0], ic[1][1], ic[1][2]);
    E.text(C.themes[a.theme].name, ic[1][0] + ic[1][2] + 2, pref[0].r[1] + pref[0].r[3] / 2, {size: 12, color: pref[0].color});
    if (!tall) return;
    const b = a.bags[a.current];
    if (b) drawCurrent(b, [0, 0]);
    const packed = a.bags.reduce((s, x) => s + x.pieces.length - misfits(x), 0);
    E.label('已装 ' + packed + ' / ' + a.beads.length + ' 件', L.tally);
  }

  // ---- shelf ----
  function drawShelfOverview(a) {
    for (const c of L.cubbies) {
      if (c.kind === null) continue;
      if (C.isStocked(a, c.kind)) E.sprite('cubby-' + c.kind + '-' + c.variant, c.r, 2);
      else E.sprite('cubby-vacant', c.r, 2);
    }
    if (['shelf', 'pack'].includes(a.stage)) bays.forEach((bay, i) => E.hit(L.bays[i], () => openBay(bay)));
  }
  // Two closed crates sitting on the shelf, like the web version's "awaiting-crate".
  function drawCrates(c) {
    const w = c.x1 - c.x0, h = c.y1 - c.y0, pad = w * .08, slot = (w - pad * 2) / 2;
    [[.62, 52, .82], [.48, 40, .7]].forEach(([fh, maxH, alpha], i) => {
      const ch = Math.round(Math.min(h * fh, maxH)), cw = Math.round(Math.min(w * .34, 90, ch * 1.3));
      const x = c.x0 + pad + slot * i + (slot - cw) / 2, y = c.y1 - 2 - ch;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(93,62,42,.33)'; ctx.fillRect(x + 2, y + 2, cw, ch);
      // pixel-style cardboard: flat fills, a lid line, packing tape and a dark outline
      const px = 2, lid = Math.max(px * 2, Math.round(ch * .22)), tape = Math.max(px * 2, Math.round(cw * .14));
      ctx.fillStyle = '#c99a68'; ctx.fillRect(x, y, cw, ch);
      ctx.fillStyle = '#d8ab78'; ctx.fillRect(x, y, cw, lid);
      ctx.fillStyle = '#94683f'; ctx.fillRect(x, y + lid, cw, px); ctx.fillRect(x, y + ch - px * 2, cw, px * 2);
      ctx.fillStyle = '#e8d3a6'; ctx.fillRect(x + (cw - tape) / 2, y, tape, lid + px * 3);
      ctx.fillStyle = '#7c5639';
      ctx.fillRect(x, y, cw, px); ctx.fillRect(x, y + ch - px, cw, px); ctx.fillRect(x, y, px, ch); ctx.fillRect(x + cw - px, y, px, ch);
      ctx.globalAlpha = 1;
    });
  }
  function drawZoom(a, t) {
    const bay = app.local.zoomBay;
    E.draw(E.art('bay-' + BAY_FILE[bay] + '.jpg'), 0, 0, E.W, 300);
    for (const c of zoomCubbies[bay]) if (!C.isStocked(a, c.kind)) drawCrates(c);
    const picking = a.stage === 'shelf' && a.bags.some(b => b.opened && b.pieces.length < b.quantity);
    for (const s of zoomSlots[bay]) {
      if (!C.isStocked(a, s.g.kind)) continue;
      const left = C.remaining(a, s.g);
      const lifted = fx.flying && fx.flying.slot === s.val && fx.flying.p < .5;
      drawGoods(s.g, s.img, left > 0 ? (lifted ? .25 : 1) : .3, s.mounted);
      if (left < C.stockCapacity(a, s.g.kind)) { ctx.fillStyle = '#f7e6c4'; ctx.fillRect(s.tag[0], s.tag[1], s.tag[2], s.tag[3]); ctx.strokeStyle = '#b08c66'; ctx.lineWidth = 1; ctx.strokeRect(s.tag[0], s.tag[1], s.tag[2], s.tag[3]); }
      if (left < C.stockCapacity(a, s.g.kind)) E.text('×' + left, s.tag[0] + s.tag[2] / 2, s.tag[1] + s.tag[3] / 2, {size: 12, weight: 700, color: left ? '#63493b' : '#b09a88', align: 'center'});
      if (picking && left > 0) E.hit(s.r, () => take(s.g, s), 0);
    }
    E.sprite('btn-close-rack', L.close, 3);
    E.hit(L.close, () => { app.local.zoomBay = null; app.sound('tick'); });
  }
  function openBay(bay) {
    const a = A(), kind = C.kinds.findIndex(k => k.drawer === bay);
    if (a.drawer !== bay) app.change('station-browse', {kind, variant: 0});
    app.local.zoomBay = bay; app.sound('book');
  }

  // ---- hand: scoop pool, loaded spoon, bead tray ----
  function trayCells(a) {
    const n = a.bags.length, close = near(), cols = close ? (n > 8 ? Math.ceil(n / 2) : n) : n > 12 ? 6 : 4, rows = Math.ceil(n / cols);
    const k = Math.min(1, (close ? 92 : 377 - 200) / (rows * 39.5 + 16), close ? 390 / (cols * 38 + 26) : 1);
    const cw = 38 * k, ch = 39.5 * k;
    const w = cols * cw + 26 * k, h = rows * ch + 16 * k;
    const cx = close ? 419 : L.trayLive[0] + L.trayLive[2] / 2, bottom = close ? 386 : L.trayLive[1] + L.trayLive[3];
    const box = [cx - w / 2, bottom - h, w, h];
    // unfinished lines stay in front
    const order = a.bags.map((b, i) => i).sort((i, j) => {
      const done = x => a.bags[x].pieces.length >= a.bags[x].quantity && !misfits(a.bags[x]);
      return Number(done(i)) - Number(done(j)) || i - j;
    });
    const cells = order.map((index, slot) => {
      const row = Math.floor(slot / cols), inRow = Math.min(cols, n - row * cols), col = slot % cols;
      const x = cx - inRow * cw / 2 + col * cw + 2 * k, y = box[1] + 8 * k + row * ch;
      return {index, r: [x, y, 34 * k, 35.5 * k], k};
    });
    return {box, cells};
  }
  function drawTray(a, t) {
    const {box, cells} = trayCells(a);
    const im = E.art('tray-live');
    if (im.ready) E.draw(im, box[0] - 4, box[1] - 4, box[2] + 8, box[3] + 8);
    for (const {index, r, k} of cells) {
      const b = a.bags[index], wrong = misfits(b), done = !wrong && b.pieces.length === b.quantity, active = index === a.current;
      const name = done ? 'tray-bead-done' : active ? 'tray-bead-active' : 'tray-bead';
      const s = E.art(name); if (s.ready) E.draw(s, r[0] - 3 * k, r[1] - 3 * k, s.width / 3 * k, s.height / 3 * k);
      if (done) E.fit(E.item({...b, variant: 0}), [r[0] + 3.5 * k, r[1] + 2 * k, 27 * k, 31.5 * k], .35);
      else {
        drawBead(b.kind, r[0] - 2 * k, r[1] - 2 * k, 16 * k, 1, false);
        E.fit(E.item({...b, variant: 0}), [r[0] + 3.5 * k, r[1] + 2 * k, 27 * k, 31.5 * k], wrong ? .6 : 1);
        E.text('×' + b.quantity, r[0] + 30 * k, r[1] + 29.5 * k, {size: 12 * Math.max(.85, k), weight: 700, color: wrong ? '#c0574b' : '#63493d', align: 'center'});
      }
      E.hit(r, () => pickLine(index), 1);
    }
  }
  function drawScoopStation(a, t) {
    if (a.stage === 'scoop') {
      const dip = fx.dip || 0, bob = learning() ? 0 : Math.sin(t / 600) * 1;
      // the bowl art is square and the slot is wide: fit it, as the web page does
      const side = Math.min(L.pool[2], L.pool[3]);
      E.draw(E.art('bead-pool'), L.pool[0] + (L.pool[2] - side) / 2, L.pool[1] + (L.pool[3] - side) / 2 + dip * 8 + bob, side, side);
      E.sprite('prop-tag', L.tag, 3);
      E.label('舀第 ' + (a.scoopsTaken + 1) + ' 勺', L.tagText);
      E.hit(L.scoopBtn, scoop);
    } else {
      const f = fx.pour || {p: 0, tilt: 0, dx: 0, dy: 0};
      ctx.save();
      const bx = L.bowl[0] + L.bowl[2] / 2, by = L.bowl[1] + L.bowl[3] / 2;
      ctx.translate(bx + f.dx, by + f.dy); ctx.rotate(f.tilt * Math.PI / 180); ctx.translate(-bx, -by);
      E.sprite('spoon', L.spoon, 6);
      const beads = a.pendingBeads;
      beads.forEach((g, i) => {
        if (f.gone && f.gone > i) return;
        const radius = Math.sqrt((i + .5) / beads.length), angle = i * 2.4;
        const x = L.bowl[0] + L.bowl[2] * (.5 + radius * .37 * Math.cos(angle)), y = L.bowl[1] + L.bowl[3] * (.49 + radius * .33 * Math.sin(angle));
        drawBead(g.kind, x - 11, y - 11, 22);
      });
      ctx.restore();
      if (!fx.pour) { E.sprite('prop-tag', L.pourTag, 3); E.label('倒进盘里', Object.assign({}, L.tagText, {r: L.pourTag})); }
      E.hit(L.pourBtn, pour);
    }
    // beads already poured from earlier spoons wait in the tray
    const tr = L.tray, list = a.beads.concat(fx.falling ? [] : []);
    list.forEach((g, i) => {
      const x = tr[0] + 10 + ((i * 47) % 101) / 101 * (tr[2] - 35), y = tr[1] + 6 + ((i * 31) % 97) / 97 * (tr[3] - 24);
      drawBead(g.kind, x, y, 15, 1, false);
    });
    if (fx.falling) for (const b of fx.falling) if (b.p > 0) {
      const p = b.p, x = b.x0 + (b.x1 - b.x0) * p, y = b.y0 + (b.y1 - b.y0) * p - Math.sin(p * Math.PI) * 26;
      drawBead(b.kind, x - 9, y - 9, 18);
    }
  }

  // ---- seal sticker ----
  function drawSeal(a, t) {
    const total = C.pieceCount(a.bags);
    if (!total || a.scoopsTaken !== a.scoopTarget || !['shelf', 'pack'].includes(a.stage) || fx.sealing) return;
    const ready = boxDone(a), bob = ready ? Math.sin(t / 380) * 1.5 : 0;
    const d = sealShift(), at = [d[0], d[1] + bob], r = shift(L.seal, at), ic = shift(L.sealIcon, at);
    E.sprite('seal-ready', r, 4, ready ? 1 : .6);
    icons.drawIcon(ctx, a.theme, ic[0], ic[1], ic[2]);
    E.label(a.customer, Object.assign({}, L.sealName, {r: shift(L.sealName.r, at)}), {alpha: ready ? 1 : .7});
    E.hit(shift(L.seal, d), () => sealSequence(false));
  }

  // ---- tutorial hand (first order only) ----
  function tutorialTarget(a) {
    if (!learning() || dialog || fx.busy) return null;
    const mid = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];
    if (a.stage === 'scoop') return mid(L.pool);
    if (a.stage === 'drawn') return mid(L.bowl);
    if (a.stage !== 'shelf') return null;
    if (boxDone(a)) return mid(shift(L.seal, sealShift()));
    const wrong = piecePlaces(a).filter(q => q.wrong).pop();
    if (wrong) return app.local.zoomBay ? mid(L.close) : [wrong.cx, wrong.cy];
    const open = a.bags.findIndex(b => b.pieces.length - misfits(b) < b.quantity);
    if (open < 0) return mid(shift(L.seal, sealShift()));
    const b = a.bags[open], bay = C.kinds[b.kind].drawer;
    if (app.local.zoomBay === bay) {
      const s = zoomSlots[bay].find(x => C.fits(b, x.g));
      return s ? mid(s.img) : null;
    }
    if (app.local.zoomBay) return mid(L.close);
    const cell = trayCells(a).cells.find(c => c.index === open);
    return cell ? mid(cell.r) : null;
  }
  function drawTutorial(a, t) {
    const p = tutorialTarget(a); if (!p) return;
    const pulse = (t % 1200) / 1200;
    ctx.strokeStyle = 'rgba(255,247,220,' + (1 - pulse) * .9 + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p[0], p[1], 14 + pulse * 14, 0, Math.PI * 2); ctx.stroke();
    const tap = Math.abs(Math.sin(t / 380)) * 6;
    icons.drawHand(ctx, p[0] - 6, p[1] + 2 + tap, 32);
  }

  // ---- dialogs ----
  function drawDialog() {
    if (!dialog) return;
    ctx.fillStyle = 'rgba(52,32,40,.5)'; ctx.fillRect(0, 0, E.W, E.H);
    E.hit([0, 0, E.W, E.H], () => {}, 0);
    const goods = dialog.goods || [], cols = Math.min(6, goods.length), rows = Math.min(3, Math.ceil(goods.length / 6));
    const w = goods.length ? 372 : 330, h = 40 + (goods.length ? rows * 74 + 6 : dialog.lines.length * 22) + 64, x = (E.W - w) / 2, y = (E.H - h) / 2;
    ctx.fillStyle = '#fff4dc'; E.roundRect(x + 4, y + 4, w, h, 2); ctx.fillStyle = '#755642'; ctx.fill(); ctx.fillStyle = '#fff1d6'; E.roundRect(x, y, w, h, 2); ctx.fill();
    ctx.strokeStyle = '#8b6954'; ctx.lineWidth = 2.5; ctx.stroke();
    E.text(dialog.title, E.W / 2, y + 26, {size: 16, weight: 800, color: '#5c4034', align: 'center'});
    dialog.lines.forEach((ln, i) => E.text(ln, E.W / 2, y + 54 + i * 22, {size: 13, color: '#7a5a48', align: 'center'}));
    goods.slice(0, 18).forEach(({b, short, wrong}, i) => {
      const inRow = Math.min(6, goods.length - Math.floor(i / 6) * 6), gx = E.W / 2 - inRow * 29 + (i % 6) * 58 + 2, gy = y + 44 + Math.floor(i / 6) * 74;
      ctx.strokeStyle = '#d9b99b'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.strokeRect(gx, gy, 54, 70); ctx.setLineDash([]);
      E.fit(E.item({...b, variant: b.variant || 0}), [gx + 10, gy + 4, 34, 34]);
      const notes = [short > 0 && ['差 ' + short, '#c2414f'], wrong && ['拿错 ' + wrong, '#8a5a2d']].filter(Boolean);
      notes.forEach(([str, color], n) => E.text(str, gx + 27, gy + (notes.length > 1 ? 46 : 52) + n * 15, {size: 12, weight: 700, color, align: 'center'}));
    });
    const bw = (w - 48) / dialog.buttons.length;
    dialog.buttons.forEach((b, i) => {
      const r = [x + 16 + i * (bw + 16), y + h - 52, bw, 38];
      ctx.fillStyle = b.primary ? '#a9cfa4' : '#f3e2c4'; E.roundRect(r[0], r[1], r[2], r[3], 2); ctx.fill();
      ctx.strokeStyle = '#6b4a3c'; ctx.lineWidth = 2; ctx.stroke();
      E.text(b.label, r[0] + r[2] / 2, r[1] + r[3] / 2, {size: 14, weight: 700, color: '#4f3529', align: 'center'});
      E.hit(r, () => { dialog = null; app.sound('tick'); b.fn && b.fn(); }, 0);
    });
  }
  function pauseMenu() {
    app.sound('paper');
    const a = A(), done = C.pieceCount(a.bags) - a.bags.reduce((n, b) => n + misfits(b), 0);
    dialog = {title: '暂停', lines: [(a.level ? C.levelName(a.level) : '随心单') + (a.beads.length ? ' · 已装 ' + done + ' / ' + a.beads.length : '')], buttons: [
      {label: '回到店里', fn: () => app.go('home')},
      {label: '继续', primary: true}
    ]};
  }

  // ---- actions ----
  function scoop() {
    E.lock(async () => {
      if (!app.change('scoop')) return;
      app.sound('scoop'); fx.busy = true;
      await E.tween(160, p => { fx.dip = p; });
      await E.tween(220, p => { fx.dip = 1 - p; }, E.ease.back);
      fx = {};
    });
  }
  function pour() {
    E.lock(async () => {
      const a = A(); if (a.stage !== 'drawn') return;
      fx.busy = true;
      const beads = a.pendingBeads.slice();
      // the spoon swings over the tray and tips
      const target = a.scoopsTaken + 1 === a.scoopTarget ? trayGuess(a, beads) : L.tray;
      const bx = L.bowl[0] + L.bowl[2] / 2, by = L.bowl[1] + L.bowl[3] / 2;
      const dx = (target[0] + target[2] * .54) - bx, dy = target[1] - 12 - (L.bowl[1] + L.bowl[3]);
      fx.pour = {p: 0, tilt: 0, dx: 0, dy: 0};
      await E.tween(300, p => { fx.pour.dx = dx * p; fx.pour.dy = dy * p; fx.pour.tilt = 32 * p; }, E.ease.inOut);
      fx.falling = beads.map((g, i) => {
        const radius = Math.sqrt((i + .5) / beads.length), angle = i * 2.4;
        const x0 = bx + dx + (L.bowl[2] * radius * .3 * Math.cos(angle)), y0 = by + dy + 10;
        const x1 = target[0] + 14 + ((i * 47) % 101) / 101 * Math.max(0, target[2] - 28);
        const y1 = target[1] + 12 + ((i * 31) % 97) / 97 * Math.max(0, target[3] - 24);
        return {kind: g.kind, x0, y0, x1, y1, p: 0};
      });
      fx.pour.gone = 0;
      const t0 = E.now(), total = beads.length * 12 + 560;
      await E.tween(total, () => {
        const el = E.now() - t0;
        fx.falling.forEach((b, i) => {
          const before = b.p;
          b.p = Math.max(0, Math.min(1, (el - i * 12) / (480 + (i % 4) * 25)));
          if (before === 0 && b.p > 0) fx.pour.gone = i + 1;
          if (before < .73 && b.p >= .73 && i % 3 === 0) app.sound('bead-hit' + (i / 3 % 6 | 0));
        });
      }, E.ease.linear);
      app.change('pour');
      fx = {};
      const now = A();
      if (now.stage === 'shelf') { app.local.zoomBay = null; }
    });
  }
  // Where the poured beads will sit once the tray turns into the live tray.
  function trayGuess(a) { return L.tray; }

  function pickLine(index) {
    const a = A();
    if (!['shelf', 'pack'].includes(a.stage)) return;
    if (a.current !== index) app.change('station-card', index);
    const b = A().bags[index];
    const bay = C.kinds[b.kind].drawer;
    if (A().drawer !== bay) app.change('station-browse', {kind: b.kind, variant: 0});
    app.local.zoomBay = bay; app.sound('paper');
  }
  function aimLine(g) {
    const a = A();
    if (a.stage !== 'shelf') return false;
    const open = b => b.opened && b.pieces.length < b.quantity;
    let i = a.bags.findIndex(b => open(b) && C.fits(b, g));
    if (i < 0) i = a.bags.findIndex(b => open(b) && b.kind === g.kind);
    if (i < 0) i = open(a.bags[a.current] || {}) ? a.current : a.bags.findIndex(open);
    if (i < 0) return false;
    if (i !== a.current && !app.change('station-card', i)) return false;
    const drawer = C.kinds[g.kind].drawer;
    if (A().drawer !== drawer && !app.change('station-browse', {kind: g.kind, variant: g.variant})) return false;
    return true;
  }
  function take(g, slot) {
    E.lock(async () => {
      if (!aimLine(g)) return;
      const before = A(), line = before.current, card = before.bags[line];
      if (!app.change('add-piece', g)) return;
      app.sound(itemSounds[g.kind]);
      const a = A(), b = a.bags[line], index = b.pieces.length - 1;
      const place = piecePlaces(a).find(q => q.bag === line && q.index === index);
      // the goods fly from the shelf cubby into the box
      if (place) {
        const from = slot.img, key = line + '|' + index;
        fx.flying = {key, slot: slot.val, p: 0};
        const ghost = {g, x: 0, y: 0, w: 0, h: 0, r: 0};
        fx.ghost = ghost;
        await E.tween(330, p => {
          fx.flying.p = p;
          const lift = Math.sin(p * Math.PI) * -26;
          ghost.x = from[0] + from[2] / 2 + (place.cx - from[0] - from[2] / 2) * p;
          ghost.y = from[1] + from[3] / 2 + (place.cy - from[1] - from[3] / 2) * p + lift;
          ghost.w = from[2] + (place.w - from[2]) * p; ghost.h = from[3] + (place.h - from[3]) * p;
          ghost.r = place.angle * p;
        }, E.ease.inOut);
        fx.flying = null; fx.ghost = null;
      }
      app.sound(softKinds.includes(g.kind) ? 'land-soft' : 'land-hard');
      const misfit = !C.fits(card, g);
      if (misfit) { app.local.streak = 0; app.sound('miss', .06); }
      if (b.pieces.length === b.quantity && b.pieces.every(x => C.fits(b, x))) {
        app.sound('match' + (app.local.streak % 4)); app.local.streak++;
      }
      if (a.bags.every(x => x.pieces.length === x.quantity)) {
        app.sound('full', .08);
        await E.tween(140, p => { fx.squash = p; }); await E.tween(260, p => { fx.squash = 1 - p; }, E.ease.back);
        fx.squash = 0;
      }
      // the slip moves on to the next thing to pack: first in the open bay, then anywhere
      const cur = A().bags[A().current], open = x => x.opened && x.pieces.length < x.quantity;
      if (cur && !open(cur) && cur.pieces.every(x => C.fits(cur, x))) {
        let i = A().bags.findIndex(x => open(x) && C.kinds[x.kind].drawer === app.local.zoomBay);
        if (i < 0) i = A().bags.findIndex(open);
        if (i >= 0) { await E.tween(300, () => {}); app.change('station-card', i); }
      }
      // nothing left to take in this bay: pull the camera back
      const still = A().bags.some(x => x.opened && x.pieces.length < x.quantity && C.kinds[x.kind].drawer === app.local.zoomBay);
      if (!still) app.local.zoomBay = null;
    });
  }
  function returnPiece(bag, index) {
    if (app.change('return-piece', {bag, index})) app.sound('tick');
  }
  function sealSequence(force) {
    const a = A();
    if (!force && !boxDone(a)) {
      const short = a.bags.reduce((s, b) => s + Math.max(0, b.quantity - b.pieces.length + misfits(b)), 0);
      const wrong = a.bags.reduce((s, b) => s + misfits(b), 0);
      const lines = [];
      if (short) lines.push('盒里还少 ' + short + ' 件。');
      if (wrong) lines.push('有 ' + wrong + ' 件和珠子对不上，盒里会晃一晃。');
      app.sound('paper');
      dialog = {title: '这盒还没配好', lines: [], goods: a.bags.map(b => ({b, wrong: misfits(b), short: b.quantity - b.pieces.length})).filter(q => q.wrong || q.short > 0), buttons: [
        {label: '就这样寄出', fn: () => sealSequence(true)},
        {label: '回去补齐', primary: true}
      ]};
      return;
    }
    E.lock(async () => {
      app.local.zoomBay = null;
      if (A().stage === 'shelf' && !app.change('station-pack')) return;
      if (A().stage === 'pack' && !app.change('wrap')) return;
      if (A().stage === 'gifts' && !app.change('photo')) return;
      const s = A();
      if (s.level && s.level % 10 === 0 && !s.stamp) app.change('stamp');
      fx.sealing = {p: 0};
      app.sound('seal');
      await E.tween(620, p => { fx.sealing.p = p; }, E.ease.out);
      await E.wait(650);
      const id = A().id;
      if (app.change('seal')) { fx = {}; app.sound('reveal'); app.go('result', id); }
      else fx = {};
    });
  }

  return {
    backdrop: () => 'counter-bg.jpg',
    enter() { fx = {}; dialog = null; if (!A()) app.go('home'); },
    draw(t) {
      const a = A(); if (!a) return;
      if (app.local.zoomBay && ['shelf', 'pack'].includes(a.stage)) drawZoom(a, t);
      else drawShelfOverview(a);
      drawTicket(a);
      if (['scoop', 'drawn'].includes(a.stage)) drawScoopStation(a, t);
      else if (['shelf', 'pack', 'gifts'].includes(a.stage)) drawTray(a, t);
      drawParcel(a, t);
      drawSeal(a, t);
      if (fx.ghost) {
        const g = fx.ghost; ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.r * Math.PI / 180);
        E.fit(E.item(g.g), [-g.w / 2, -g.h / 2, g.w, g.h]); ctx.restore();
      }
      const pauseAt = app.local.zoomBay && ['shelf', 'pack'].includes(a.stage) ? [56, 2, 44, 44] : L.pause;
      E.sprite('btn-pause', pauseAt, 3);
      E.hit(pauseAt, pauseMenu);
      drawTutorial(a, t);
      drawDialog();
    }
  };
};
