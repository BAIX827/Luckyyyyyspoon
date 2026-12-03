'use strict';
const icons = require('../icons.js');
module.exports = app => {
  const {E, C} = app, R = E.L.request;
  let level = null, shown = 0;
  return {
    backdrop: () => 'request-ch1.jpg',
    enter(id) { level = C.levels[id - 1]; shown = E.now(); },
    draw(t) {
      E.draw(E.art('request-ch1.jpg'), 0, 0, E.W, E.H);
      E.hit(R.back, () => { app.sound('tick'); app.go('home'); });
      if (!level) return;
      const ctx = E.ctx, theme = C.themes[level.theme];
      // the slip slides up a little as it arrives
      const p = Math.min(1, (t - shown) / 260), lift = (1 - E.ease.out(p)) * 10;
      ctx.save(); ctx.translate(0, lift); ctx.globalAlpha = .4 + .6 * p;
      icons.drawIcon(ctx, 'bag', R.bagIcon[0], R.bagIcon[1], R.bagIcon[2]);
      E.text(level.customer + '的订单', R.bagIcon[0] + R.bagIcon[2] + 4, R.customer.r[1] + R.customer.r[3] / 2, {size: R.customer.size, color: R.customer.color});
      E.label(C.levelName(level.id), R.level);
      icons.drawIcon(ctx, 'spoon', R.spoon[0], R.spoon[1], R.spoon[2]);
      E.label(C.scoopsFor(level.id), R.scoops);
      E.label('满勺', R.scoopsUnit);
      // dashed divider between the spoon count and the colour
      ctx.strokeStyle = '#d3bfa2'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(667, 134); ctx.lineTo(667, 214); ctx.stroke(); ctx.setLineDash([]);
      E.label('喜欢', R.like);
      icons.drawIcon(ctx, level.theme, R.themeIcon[0], R.themeIcon[1], R.themeIcon[2]);
      E.label(theme.name, R.themeName, {align: 'center'});
      E.label('“帮我装得满满的。”', R.greeting);
      E.sprite('btn-accept', R.accept, 4);
      ctx.restore();
      E.hit(R.accept, () => {
        if (!app.change('start-scoop-level', level.id)) { app.go('counter'); return; }
        app.local.zoomBay = null; app.local.streak = 0;
        app.sound('bell'); app.go('counter');
      });
    }
  };
};
