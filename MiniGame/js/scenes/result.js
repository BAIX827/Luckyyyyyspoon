'use strict';
// The reply letter after a box is sent.
const icons = require('../icons.js');
const T = require('../text.js');
module.exports = app => {
  const {E, C} = app, R = E.L.result, ctx = E.ctx;
  let order = null, shown = 0;
  return {
    backdrop: () => 'result-bg.jpg',
    enter(id) { order = app.state.orders.find(o => o.id === id) || app.state.orders[app.state.orders.length - 1]; shown = E.now(); },
    draw(t) {
      E.draw(E.art('result-bg.jpg'), 0, 0, E.W, E.H);
      if (!order) return;
      const o = order, level = C.levels[o.level - 1];
      // the parcel photo
      const ph = R.photoSprite, im = E.art('result-photo');
      if (im.ready) E.draw(im, ph[0], ph[1], im.width / 3, im.height / 3);
      E.label(o.customer, R.photoName);
      icons.drawIcon(ctx, o.theme, R.photoStamp[0], R.photoStamp[1], R.photoStamp[2]);
      // the letter
      E.label(level ? C.levelName(level.id) : '来信', R.head);
      E.label('#' + String(o.id).padStart(3, '0') + (o.mode === 'scoop' ? ' · ' + o.scoopTarget + ' 勺' : ''), R.no, {align: 'right'});
      E.label(o.customer + '的回信', R.title);
      const voice = '“' + T.customerReply(o, level) + T.giftReply(o.gifts || []) + '”';
      E.measure('', R.voice.size);
      const lines = E.wrap(voice, R.voice.r[2]);
      lines.forEach((ln, i) => E.text(ln, R.voice.r[0], R.voice.r[1] + 9 + i * 20, {size: R.voice.size, color: R.voice.color}));
      const signY = R.sign.r[1] + Math.max(0, lines.length - 1) * 20;
      E.text('—— ' + o.customer, R.sign.r[0] + R.sign.r[2], signY + R.sign.r[3] / 2, {size: R.sign.size, weight: 700, color: R.sign.color, align: 'right'});
      if (level) {
        const stars = C.levelStars(o.satisfaction);
        R.stars.forEach((s, i) => {
          const pop = Math.min(1, Math.max(0, (t - shown - 300 - i * 180) / 260));
          if (i < stars && pop > 0) {
            const k = .6 + .4 * E.ease.back(pop);
            ctx.save(); ctx.translate(s.r[0] + s.r[2] / 2, s.r[1] + s.r[3] / 2); ctx.scale(k, k);
            E.sprite('star-on', [-s.r[2] / 2, -s.r[3] / 2], 2); ctx.restore();
          } else E.text('★', s.r[0] + s.r[2] / 2, s.r[1] + s.r[3] / 2, {size: s.size, color: '#e3d3bf', align: 'center'});
        });
      } else E.text('满意度 ' + o.satisfaction + '%', R.stars[0].r[0], R.stars[0].r[1] + 12, {size: 14, color: '#6a4a3c'});
      // stars earned
      const tl = R.tillText[0];
      icons.drawIcon(ctx, 'star', R.tillIcon[0], R.tillIcon[1], R.tillIcon[2]);
      E.text('+' + o.earnings, R.tillIcon[0] + R.tillIcon[2] + 4, tl.r[1] + tl.r[3] / 2, {size: tl.size, weight: 800, color: tl.color});
      E.text('星币', R.tillIcon[0] + R.tillIcon[2] + 8 + E.measure('+' + o.earnings, tl.size, 800), tl.r[1] + tl.r[3] / 2, {size: 12, color: tl.color});
      // the delivery note for goods that arrive with this order
      if (Number.isInteger(o.arrival) && C.kinds[o.arrival] && R.arrival) {
        E.sprite('arrival', R.arrival, 3);
        E.fit(E.item({color: o.theme, kind: o.arrival, variant: 0}), R.arrivalImg);
        E.label('到货单 · ' + C.kinds[o.arrival].drawer + '区', R.arrivalText[0]);
        E.label(C.itemName(o.theme, o.arrival, 0), R.arrivalText[1]);
      }
      E.sprite('btn-home', R.back, 3);
      E.hit(R.back, () => { app.sound('tick'); app.go('home'); });
      const nextId = o.level ? o.level + 1 : null;
      if (nextId && C.levels[nextId - 1]) {
        E.sprite('btn-next', R.next, 4);
        E.hit(R.next, () => { app.sound('paper'); app.go('request', nextId); });
      }
    }
  };
};
