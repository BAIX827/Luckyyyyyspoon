'use strict';
// Canvas, input and timing for the mini game. Everything is drawn in the web game's
// 844×390 design space (the size the art was baked at), scaled to fill the screen.
const L = require('./layout.js');
const W = L.W, H = L.H;

const info = wx.getSystemInfoSync();
const sw = Math.max(info.windowWidth, info.windowHeight), sh = Math.min(info.windowWidth, info.windowHeight);
const dpr = Math.min(info.pixelRatio || 2, 2);
const canvas = wx.createCanvas();
canvas.width = Math.round(sw * dpr); canvas.height = Math.round(sh * dpr);
const ctx = canvas.getContext('2d');

// Fill the screen: crop a sliver when the shape is almost the art's, otherwise fit the art
// and blend the thin margins in from its edge pixels (no dark frame). The notch only ever
// covers background: the buttons sit in the corners, clear of it.
const cover = Math.max(sw / W, sh / H), fitScale = Math.min(sw / W, sh / H);
const scale = cover / fitScale <= 1.05 ? cover : fitScale;
// When cropping sideways, keep the left edge (back/pause buttons) and take the rest from the right.
const spare = sw - W * scale;
const ox = spare < 0 ? Math.max(spare, -8 * scale) : spare / 2, oy = (sh - H * scale) / 2;

let font = 'sans-serif';
try { font = wx.loadFont('fonts/fusion-pixel.ttf') || font; } catch (e) {}

const images = {};
function image(path) {
  let im = images[path];
  if (!im) {
    im = wx.createImage(); im.ready = false;
    im.onload = () => { im.ready = true; };
    im.src = path; images[path] = im;
  }
  return im;
}
const art = name => image('images/' + name + (/\.(png|jpg)$/.test(name) ? '' : '.png'));
const item = g => image('items/' + g.color + '-' + g.kind + '-' + g.variant + '.png');
function preload(paths) {
  return Promise.all(paths.map(p => new Promise(res => {
    const im = image(p); if (im.ready) return res();
    const done = () => { im.ready = true; res(); };
    im.onload = done; im.onerror = () => res();
  })));
}

function draw(im, x, y, w, h, alpha = 1) {
  if (!im || !im.ready) return;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.drawImage(im, x, y, w, h);
  if (alpha !== 1) ctx.globalAlpha = 1;
}
// A baked sprite: art was shot at 3× with `pad` design px around the element box.
function sprite(name, r, pad = 0, alpha = 1) {
  const im = art(name); if (!im.ready) return;
  draw(im, r[0] - pad, r[1] - pad, im.width / 3, im.height / 3, alpha);
}
function fit(im, r, alpha = 1) {
  // contain an image inside r, centred
  if (!im || !im.ready) return;
  const k = Math.min(r[2] / im.width, r[3] / im.height), w = im.width * k, h = im.height * k;
  draw(im, r[0] + (r[2] - w) / 2, r[1] + (r[3] - h) / 2, w, h, alpha);
}
function text(str, x, y, o = {}) {
  ctx.font = (o.weight || 400) + ' ' + (o.size || 12) + 'px "' + font + '"';
  ctx.fillStyle = o.color || '#63493b';
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.baseline || 'middle';
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  ctx.fillText(String(str), x, y);
  ctx.globalAlpha = 1;
}
// Text placed where the web game measured it.
function label(str, m, extra = {}) {
  const align = extra.align || (m.align === 'center' ? 'center' : m.align === 'right' ? 'right' : 'left');
  const x = align === 'center' ? m.r[0] + m.r[2] / 2 : align === 'right' ? m.r[0] + m.r[2] : m.r[0];
  text(str, x, m.r[1] + m.r[3] / 2, Object.assign({size: m.size, color: m.color, weight: m.weight, align}, extra));
}
function wrap(str, max) {
  const lines = []; let line = '';
  for (const ch of str) {
    if (ctx.measureText(line + ch).width > max && line) { lines.push(line); line = ch; } else line += ch;
  }
  if (line) lines.push(line);
  return lines;
}
function measure(str, size, weight = 400) {
  ctx.font = weight + ' ' + size + 'px "' + font + '"';
  return ctx.measureText(str).width;
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---- timing ----
const now = () => Date.now();
const anims = [];
const ease = {
  out: p => 1 - Math.pow(1 - p, 3),
  inOut: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
  linear: p => p,
  back: p => { const c = 1.6; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
};
function tween(dur, fn, e = ease.out) {
  return new Promise(res => { anims.push({t0: now(), dur, fn, e, res}); });
}
const wait = ms => tween(ms, () => {});

// ---- input ----
let hits = [], busy = 0, touch = null;
function hit(r, fn, pad = 4) { hits.push({r, fn, pad}); }
const toDesign = t => ({x: (t.clientX - ox) / scale, y: (t.clientY - oy) / scale});
function find(p) {
  for (let i = hits.length - 1; i >= 0; i--) {
    const {r, pad} = hits[i];
    if (p.x >= r[0] - pad && p.x <= r[0] + r[2] + pad && p.y >= r[1] - pad && p.y <= r[1] + r[3] + pad) return hits[i];
  }
  return null;
}
wx.onTouchStart(e => {
  const t = (e.changedTouches || e.touches)[0]; if (!t) return;
  const p = toDesign(t); touch = {p, target: busy ? null : find(p), t: now()};
  game.onUnlock && game.onUnlock();
});
wx.onTouchEnd(e => {
  const t = (e.changedTouches || e.touches)[0]; const start = touch; touch = null;
  if (!t || !start || !start.target || busy) return;
  const p = toDesign(t);
  if (Math.hypot(p.x - start.p.x, p.y - start.p.y) > 14) return;
  // Hit regions are rebuilt every frame, so match the press by where it landed, not by identity.
  const target = find(p), r = start.target.r;
  const inside = q => q.x >= r[0] - 6 && q.x <= r[0] + r[2] + 6 && q.y >= r[1] - 6 && q.y <= r[1] + r[3] + 6;
  if (target && inside(p)) target.fn(p);
  else if (inside(p)) start.target.fn(p);
});
wx.onTouchCancel(() => { touch = null; });
async function lock(fn) { busy++; try { return await fn(); } finally { busy--; } }

// ---- toast ----
let toast = null;
function note(str, ms = 2400) { toast = {str, until: now() + ms}; }

// ---- loop ----
const game = {scene: null, onUnlock: null};
// One offscreen canvas per background: the dimmed letterbox fill plus the scene art,
// so each frame starts with a single drawImage instead of two full-screen JPEG scales.
const layers = {};
let layerCanvas = null;
function backdropLayer(name) {
  if (layers.name === name && layers.ready) return layerCanvas;
  const im = art(name); if (!im.ready) return null;
  if (!layerCanvas) { layerCanvas = wx.createCanvas(); layerCanvas.width = canvas.width; layerCanvas.height = canvas.height; }
  const g = layerCanvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#3a2530'; g.fillRect(0, 0, layerCanvas.width, layerCanvas.height);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Letterbox: stretch only the outermost edge pixels of the art, so buttons baked into
  // the scene (like the back arrow) never show up twice in the dimmed margins.
  const w = W * scale, h = H * scale, e = 3;
  if (ox > 0) {
    g.drawImage(im, 0, 0, e, im.height, 0, oy, ox + 1, h);
    g.drawImage(im, im.width - e, 0, e, im.height, ox + w - 1, oy, sw - ox - w + 1, h);
  }
  if (oy > 0) {
    g.drawImage(im, 0, 0, im.width, e, 0, 0, sw, oy + 1);
    g.drawImage(im, 0, im.height - e, im.width, e, 0, oy + h - 1, sw, sh - oy - h + 1);
  }
  g.fillStyle = 'rgba(40,24,30,.18)'; g.fillRect(0, 0, sw, sh);
  g.drawImage(im, ox, oy, w, h);
  layers.name = name; layers.ready = true;
  return layerCanvas;
}
function go(scene, arg) { game.scene = scene; scene.enter && scene.enter(arg); }
function frame() {
  requestAnimationFrame(frame);
  const t = now();
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i]; let p = Math.min(1, (t - a.t0) / a.dur);
    try { a.fn(a.e(p)); } catch (err) { console.error('[tween]', err); p = 1; }
    if (p >= 1) { anims.splice(i, 1); a.res(); }
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#3a2530'; ctx.fillRect(0, 0, sw, sh);
  const s = game.scene;
  const base = s && s.backdrop ? backdropLayer(s.backdrop()) : null;
  if (base) ctx.drawImage(base, 0, 0, sw, sh);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  hits = [];
  // One bad frame must never stop the loop: log it, reset the canvas state, keep going.
  try { if (s) s.draw(t); } catch (err) { console.error('[draw]', err); for (let i = 0; i < 12; i++) ctx.restore(); ctx.save(); ctx.globalAlpha = 1; }
  ctx.restore();
  if (toast && t < toast.until) {
    const fade = Math.min(1, (toast.until - t) / 300);
    ctx.globalAlpha = fade;
    const w = measure(toast.str, 13) + 36;
    ctx.fillStyle = '#fff6df'; roundRect(W / 2 - w / 2, 12, w, 34, 8); ctx.fill();
    ctx.strokeStyle = '#8b6954'; ctx.lineWidth = 2; ctx.stroke();
    text(toast.str, W / 2, 29, {size: 13, color: '#5c4034', align: 'center'});
    ctx.globalAlpha = 1;
  }
}
requestAnimationFrame(frame);

module.exports = {L, W, H, ctx, image, art, item, preload, draw, sprite, fit, text, label, wrap, measure, roundRect,
  tween, wait, ease, now, hit, lock, note, go, game, get busy() { return busy; }};
