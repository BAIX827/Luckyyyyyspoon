'use strict';
// Saves the same validated state the web game keeps, in WeChat local storage.
const C = require('./core.js');
const KEY = 'lucky.bags.save.v1', BACKUP = KEY + '.backup';
function read() {
  for (const key of [KEY, BACKUP]) {
    try {
      const raw = wx.getStorageSync(key);
      if (raw) return C.decode(raw);
    } catch (e) { console.warn('save unreadable', key, e); }
  }
  const s = C.initial(); s.seenIntro = true; return s;
}
function write(next) {
  try {
    const before = wx.getStorageSync(KEY);
    if (before) wx.setStorageSync(BACKUP, before);
    wx.setStorageSync(KEY, JSON.stringify(next));
    return true;
  } catch (e) { console.warn('save failed', e); return false; }
}
module.exports = {read, write};
