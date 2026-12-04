'use strict';
// Music and effects were rendered from the web game's synthesizer (tools/minigame/sounds.cjs).
// Effects go through one WebAudio context with decoded buffers: cheap to fire, no per-sound
// native players. Phones choke on dozens of InnerAudioContexts, so those are only a fallback.
let music = null, wanted = false;
try { wx.setInnerAudioOption && wx.setInnerAudioOption({obeyMuteSwitch: false, mixWithOther: true}); } catch (e) {}

let web = null;
try { web = wx.createWebAudioContext ? wx.createWebAudioContext() : null; } catch (e) { web = null; }
const buffers = {}, loading = {};
function load(name) {
  if (buffers[name] || loading[name] || !web) return loading[name];
  loading[name] = new Promise(res => {
    try {
      wx.getFileSystemManager().readFile({
        filePath: 'audio/' + name + '.mp3',
        success: r => {
          try {
            web.decodeAudioData(r.data, buf => { buffers[name] = buf; res(buf); }, () => res(null));
          } catch (e) { res(null); }
        },
        fail: () => res(null)
      });
    } catch (e) { res(null); }
  });
  return loading[name];
}

// Fallback: one lazily made player per sound, capped, oldest destroyed first.
const players = {}, order = [];
const CAP = 8;
function player(name) {
  let a = players[name];
  if (a) return a;
  if (order.length >= CAP) { const old = order.shift(); try { players[old].destroy(); } catch (e) {} delete players[old]; }
  a = players[name] = wx.createInnerAudioContext(); a.src = 'audio/' + name + '.mp3'; order.push(name);
  return a;
}

function fire(name) {
  if (web) {
    const buf = buffers[name];
    if (!buf) { load(name); return; } // first use only loads; it is warmed at boot anyway
    try {
      if (web.state === 'suspended' && web.resume) web.resume();
      const src = web.createBufferSource(); src.buffer = buf; src.connect(web.destination); src.start(0);
    } catch (e) {}
    return;
  }
  try { const a = player(name); a.stop(); a.seek(0); a.play(); } catch (e) {}
}
function play(name, settings, delay = 0) {
  if (!settings || !settings.sound) return;
  delay ? setTimeout(() => fire(name), delay * 1000) : fire(name);
  if (settings.haptic && ['reveal', 'seal', 'full'].includes(name)) try { wx.vibrateShort({type: 'light'}); } catch (e) {}
}
function syncMusic(on) {
  wanted = on;
  if (!music) { music = wx.createInnerAudioContext(); music.src = 'audio/music.mp3'; music.loop = true; music.volume = .9; }
  try { on ? music.play() : music.pause(); } catch (e) {}
}
wx.onShow && wx.onShow(() => { if (wanted) syncMusic(true); try { web && web.resume && web.resume(); } catch (e) {} });
wx.onHide && wx.onHide(() => { try { music && music.pause(); } catch (e) {} });
// Decode effects ahead of time, one at a time, so the first tap has its sound ready.
function warm(names) {
  if (!web) return;
  let i = 0;
  const step = () => { if (i >= names.length) return; Promise.resolve(load(names[i++])).then(() => setTimeout(step, 40)); };
  step();
}
module.exports = {play, syncMusic, warm};
