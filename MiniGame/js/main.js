'use strict';
// 幸运盲袋 · 微信小游戏版入口。Rules come unchanged from the web game (core.js / levels.js).
if (typeof globalThis === 'undefined' && typeof GameGlobal !== 'undefined') GameGlobal.globalThis = GameGlobal;
const E = require('./engine.js');
const C = require('./core.js');
const store = require('./store.js');
const audio = require('./audio.js');

const app = {
  C, E, audio,
  state: store.read(),
  local: {zoomBay: null, streak: 0, level: 1},
  scenes: {},
  // Apply one rule step and save it. Returns false when the rules refuse the move.
  change(action, arg) {
    const prev = app.state, next = C.step(prev, action, arg);
    if (next === prev) return false;
    if (!store.write(next)) E.note('存档未写入，请检查手机存储空间。');
    app.state = next; return true;
  },
  sound(name, delay = 0) { audio.play(name, app.state.settings, delay); },
  go(name, arg) { E.go(app.scenes[name], arg); audio.syncMusic(app.state.settings.music); }
};
module.exports = app;
for (const name of ['home', 'request', 'counter', 'result']) app.scenes[name] = require('./scenes/' + name + '.js')(app);

// Music may only start after a touch on some phones.
E.game.onUnlock = () => { E.game.onUnlock = null; audio.syncMusic(app.state.settings.music); };

function boot() { app.go('home'); }
if (wx.loadSubpackage) {
  const task = wx.loadSubpackage({name: 'items', success: boot, fail: e => { console.warn('items subpackage', e); boot(); }});
  if (!task) boot();
} else boot();
