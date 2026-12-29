'use strict';
// Customer letters, copied from the web game's views.js so wording stays identical.
const C = require('./core.js');
  const units=['只','支','本','只','张','只','个','只','条','支','块','个','支','本','卷','枚','个','只','只','面','把','个','只','只'];
  const uses=['戴着发箍去上课，刘海终于没挡住字。','拿到笔就想试写，我先写了你的店名。','新本子的第一页，我已经写上日期啦。','发夹戴上刚好，低头写字也很牢。','我挑了一张贴在日记的封面上。','硬币装好了，出门再也不用翻包底。','我用发圈扎好了头发，正好出门。','头发一盘，抓夹咔哒一下就扣好了。','发带挺合适，碎头发都拢住了。','我把书里最喜欢的那行划亮了。','刚写错的字，拿新橡皮一擦就干净了。','错的那一格已经盖住，重新写好了。','笔芯按出来一点点，正合手。','我撕了张便签，留在门口给家里人。','花胶带正好够贴住信封口。','流苏露在书外头，一翻就是昨天那页。','星星扣上钥匙串，摇起来叮当响。','车票装进卡套，明早就能用。','散在桌上的小东西全收到袋里了。','小镜子正好塞进我外套的口袋。','梳子已经放在玄关，出门前能用上。','削下来的木屑卷成了一朵小花。','我把四散的纸夹成了整整齐齐的一叠。','杯子刚洗好，第一杯想泡点茶。'];
  // A clean box alternates between a line about the whole box and one about something in it.
  const cleanBox=['这一盒配得刚刚好，都是我喜欢的小物！','拆开一件件摆在桌上，颜色都是我要的。','对着珠子数了一遍，一件不少。','本来想留着慢慢拆，结果一口气全拆完了。','盒子我也留下了，正好装这些小东西。','全倒在床上摆成一排，不知道先用哪个。','同桌看了也想要，我把你的店名写给她了。','一路寄过来，一样都没磕坏。'];
  function customerReply(o,level){
    const shortage=o.cards.find(b=>b.pieces.length<b.quantity);
    if(shortage)return '我数了两遍，'+C.kinds[shortage.kind].name+'还少'+(shortage.quantity-shortage.pieces.length)+units[shortage.kind]+'。';
    for(const b of o.cards){
      const mismatch=b.pieces.find(g=>g.kind!==b.kind||g.color!==b.color||b.variant!==null&&g.variant!==b.variant);
      if(mismatch){
        if(mismatch.kind!==b.kind)return o.mode==='scoop'?'珠子对应的是'+C.kinds[b.kind].name+'，盒里却放了'+C.kinds[mismatch.kind].name+'。':'我那袋'+C.kinds[b.kind].name+'里，拆出来一'+units[mismatch.kind]+C.kinds[mismatch.kind].name+'。';
        if(mismatch.color!==b.color)return C.kinds[b.kind].name+'收到了，我原本想要'+C.themes[b.color].name+'的那款。';
        return '我认得这款'+C.kinds[b.kind].name+'，不过惦记的是'+C.itemName(b.color,b.kind,b.variant)+'。';
      }
    }
    if(o.mode==='scoop')return o.id%2 ? cleanBox[(o.id-1)/2%cleanBox.length] : uses[o.cards[o.id/2%o.cards.length].kind];
    if(level?.reply && C.cardsFor(level).every(b=>o.cards.some(c=>c.kind===b.kind&&c.quantity===b.quantity&&c.color===b.color&&c.variant===b.variant)))return level.reply;
    const focus=o.cards.find(b=>b.variant!==null||b.color!==o.theme)||o.cards[(o.id-1)%o.cards.length];
    return uses[focus.kind];
  }
  function giftReply(gifts) {
    if(!gifts.length) return '';
    const names=gifts.map(g=>C.themes[g.color].name+'的'+C.kinds[g.kind].name);
    const what=names.length===2 && names[0]===names[1]?'两'+units[gifts[0].kind]+names[0]:names.join('和');
    return '里面还有'+what+'，谢谢你！';
  }
module.exports = {customerReply, giftReply, units};
