'use strict';
// The web game's 12×12 pixel icons and the tutorial hand, pre-drawn onto small canvases.
const shapes={
    pink:['....gg.g....','...ggggg....','..rgggggr...','.rrrrrprrr..','rryrrrrryrr.','rrrryrrrrrr.','.rrrrrryrr..','..ryrrrrr...','...rrrrr....','....rrr.....','.....r......'],
    blue:['.....dd.....','...ddccdd...','..dccwwccd..','.dcwcwwcwcd.','dcwccwwccwcd','dwwcwwwwcwwd','dcwwcwwcwwcd','.dcwcwwcwcd.','..ddccccdd..','....dddd....'],
    purple:['.....ggg....','....ggg.....','..dd.ddd....','.dppdpppd...','dpwpdpwpd...','.dpdddppd...','..ddppdd....','..dpwpdd....','...ddpd.....','....dd......'],
    yellow:['........gg..','......ggg...','....yyyyyg..','..yyyywwyyd.','.yyywwyyyyd.','.yyyyyyyyyd.','..yyyyyyyd..','..dyyyyyd...','.dyyyyd.....','..ddd.......'],
    green:['..gg..gg....','.gwggggwg...','.gggggggg...','..gggggg....','..gggggg....','.gggggggg...','.gggggggg...','..gg..gg....','......g.....','.......g....'],
    orange:['.....gggg...','....gg......','...oooooo...','..owwooooo..','.owoooooooo.','.oooooooooo.','.ooooooooyo.','..oooooooy..','...oooooo...'],
    gear:['....dd.....','..d.dd.d...','.dddddddd..','..ddccdd...','.ddc..cdd..','.ddc..cdd..','..ddccdd...','.dddddddd..','..d.dd.d...','....dd.....'],
    album:['..dddddddd..','.dyyyyyyyyd.','.dddddyyyyd.','.ddywdyddyd.','.ddwwdyyyyd.','.dddddyyyyd.','.dyyyyyyyyd.','.dddddddddd.'],
    catalog:['..ddd..ddd..','.dwwwddwwwd.','.dwywddwywd.','.dwwwddwwwd.','.dwywddwywd.','.dwwwddwwwd.','.dddddddddd.','.....dd.....'],
    bag:['..dddddddd..','..dypypyyd..','...dddddd...','..dppppppd..','.dpppwwpppd.','.dppwwwwppd.','.dpppwwpppd.','.dppppppppd.','..dddddddd..'],
    back:['.....dd.....','....dd......','...dd.......','..ddddddddd.','..ddddddddd.','...dd.......','....dd......','.....dd.....'],
    pause:['..ddd..ddd..','..ddd..ddd..','..ddd..ddd..','..ddd..ddd..','..ddd..ddd..','..ddd..ddd..','..ddd..ddd..','..ddd..ddd..'],
    close:['..dd....dd..','...dd..dd...','....dddd....','.....dd.....','....dddd....','...dd..dd...','..dd....dd..'],
    star:['.....y......','....yyy.....','....yyy.....','.yyyyyyyyy..','..yyyyyyy...','...yyyyy....','...yy.yy....','..yy...yy...'],
    shell:['....ddd.....','..ddcccdd...','.dcccccccd..','dccccwccccd.','dccwcwcwccd.','dcccwwwcccd.','.dcccccccd..','..dddccdd...','....ddd.....']
  };
  shapes.spoon=['.........dd.','........dwd.','.......dwd..','......dwd...','...ddddd....','..dwwwddd...','.dwpywpwd...','.dpywypwd...','.dwypwpwd...','..dwwwdd....','...dddd.....'];
  const inks={d:'#452335',g:'#4e774d',r:'#db4257',p:'#f782ac',y:'#ffd47c',w:'#fff5db',c:'#82c8d1',o:'#ec8944'};
  
const handRows = [
    '.....xxx............',
    '....xwwwx...........',
    '....xwwwx...........',
    '....xwwwx...........',
    '....xwwwxxxx........',
    '....xwwwxwwwxxx.....',
    '....xwwwxwwwxwwxx...',
    '....xwwwxwwwxwwxwx..',
    '.xxx.xwwwwwwwwwwxwx.',
    'xwwwxxwwwwwwwwwwxwx.',
    'xwwwwxwwwwwwwwwwwwx.',
    '.xwwwwwwwwwwwwwwwwx.',
    '..xwwwwwwwwwwwwwwwx.',
    '..xwwwwwwwwwwwwwwwx.',
    '...xwwwwwwwwwwwwwx..',
    '...xwwwwwwwwwwwwwx..',
    '....xwwwwwwwwwwwx...',
    '....xwwwwwwwwwwwx...',
    '.....xwwwwwwwwwx....',
    '.....xxxxxxxxxxx....',
    '.....xpppppppppx....',
    '.....xpppppppppx....',
    '.....xpppppppppx....',
    '.....xxxxxxxxxxx....'
  ];
  
const cache = {};
function paint(rows, w, h, ink, top = 0) {
  const c = wx.createCanvas(); c.width = w; c.height = h;
  const g = c.getContext('2d');
  rows.forEach((line, y) => Array.from(line).forEach((s, x) => { const f = ink(s); if (f) { g.fillStyle = f; g.fillRect(x, y + top, 1, 1); } }));
  return c;
}
function icon(key) {
  if (!cache[key]) {
    const rows = shapes[key];
    cache[key] = paint(rows, 12, 12, s => inks[s] && (key === 'purple' && s === 'p' ? '#a777ce' : inks[s]), Math.floor((12 - rows.length) / 2));
  }
  return cache[key];
}
function hand() {
  if (!cache.hand) cache.hand = paint(handRows, 20, 25, s => ({x: '#593b49', w: '#fff7dc', p: '#df8196'})[s]);
  return cache.hand;
}
// Pixel art must stay crisp when scaled up.
function drawIcon(ctx, key, x, y, size) {
  ctx.imageSmoothingEnabled = false; ctx.drawImage(icon(key), x, y, size, size); ctx.imageSmoothingEnabled = true;
}
function drawHand(ctx, x, y, size = 30) {
  ctx.imageSmoothingEnabled = false; ctx.drawImage(hand(), x, y, size * .8, size); ctx.imageSmoothingEnabled = true;
}
module.exports = {icon, drawIcon, drawHand};
