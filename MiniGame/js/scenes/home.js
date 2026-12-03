'use strict';
module.exports = app => {
  const {E, C} = app, L = E.L;
  return {
    backdrop: () => 'home.jpg',
    draw(t) {
      E.draw(E.art('home.jpg'), 0, 0, E.W, E.H);
      const active = app.state.active;
      const bob = Math.sin(t / 520) * 1.2;
      const r = active ? L.homeResume : L.homeStart;
      E.sprite(active ? 'btn-resume' : 'btn-start', [r[0], r[1] + bob], 4);
      E.hit(r, () => {
        if (app.state.active) { app.sound('bell'); app.go('counter'); return; }
        app.sound('paper'); app.go('request', C.unlockedLevel(app.state));
      });
    }
  };
};
