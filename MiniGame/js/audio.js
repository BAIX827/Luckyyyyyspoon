'use strict';
// Music and effects were rendered from the web game's synthesizer (tools/minigame/sounds.cjs).
let music = null, wanted = false, unlocked = false;
const pool = {};
const POOL_SIZE = 3;
try { wx.setInnerAudioOption && wx.setInnerAudioOption({obeyMuteSwitch: false, mixWithOther: true}); } catch (e) {}
function voice(name) {
  let list = pool[name];
  if (!list) {
    list = pool[name] = [];
    for (let i = 0; i < POOL_SIZE; i++) { const a = wx.createInnerAudioContext(); a.src = 'audio/' + name + '.mp3'; list.push(a); }
    list.next = 0;
  }
  const a = list[list.next]; list.next = (list.next + 1) % list.length;
  return a;
}
function play(name, settings, delay = 0) {
  if (!settings || !settings.sound) return;
  const go = () => { try { const a = voice(name); a.stop(); a.seek(0); a.play(); } catch (e) {} };
  delay ? setTimeout(go, delay * 1000) : go();
  if (settings.haptic && ['reveal', 'seal', 'full'].includes(name)) try { wx.vibrateShort({type: 'light'}); } catch (e) {}
}
function syncMusic(on) {
  wanted = on;
  if (!music) { music = wx.createInnerAudioContext(); music.src = 'audio/music.mp3'; music.loop = true; music.volume = .9; }
  try { on ? music.play() : music.pause(); } catch (e) {}
}
wx.onShow && wx.onShow(() => { if (wanted) syncMusic(true); });
wx.onHide && wx.onHide(() => { try { music && music.pause(); } catch (e) {} });
// Create the players ahead of time, a few per frame, so the first tap never waits on audio setup.
function warm(names) {
  let i = 0;
  const step = () => { for (let n = 0; n < 3 && i < names.length; n++, i++) voice(names[i]); if (i < names.length) setTimeout(step, 60); };
  step();
}
module.exports = {play, syncMusic, warm};
