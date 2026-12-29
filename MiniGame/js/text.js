'use strict';
// Customer letters, copied from the web game's views.js so wording stays identical.
const C = require('./core.js');
  const units=['只','支','本','只','张','只','个','只','条','支','块','个','支','本','卷','枚','个','只','只','面','把','个','只','只'];
  const uses=['戴着发箍去上课，刘海终于不挡眼睛了。','笔一到手就试写，先写了你家店名。','新本子第一页，已经写上今天的日期啦。','发夹夹得好牢，低头写作业都不掉。','挑了一张贴纸，先贴日记本封面上了。','零钱终于有地方放了，再也不用翻包底。','发圈扎头发刚刚好，扎完就出门啦。','头发随手一盘，抓夹咔哒一夹就好了。','洗脸戴这条发带正好，碎头发全拢住了。','书里最喜欢的那句，已经用荧光笔划上了。','新橡皮好好用，写错的字一擦就没了。','写错的那格用修正带一盖，完全看不出来。','自动铅笔好好写，拿在手里刚刚好。','撕了张便签贴冰箱上，提醒自己多喝水。','拿花胶带封了个信封，长度刚刚好。','书签的流苏露在外面，一翻就是昨天那页。','星星挂钥匙上了，走路叮当响。','公交卡塞进卡套了，明早出门直接刷。','桌上零零碎碎的，全收进小布袋里了。','小镜子刚好能塞进外套口袋。','梳子放门口了，出门前梳两下。','削下来的木屑卷卷的，好像小花。','桌上散着的纸全夹好了，整整齐齐。','杯子洗好了，第一杯先泡茶。'];
  // A clean box alternates between a line about the whole box and one about something in it.
  const cleanBox=['这一盒配得刚刚好，全是我喜欢的！','颜色全对，摆在桌上好好看！','对着珠子数了一遍，一件都没少！','本来想慢慢拆，结果一口气拆完了哈哈。','盒子也好看，舍不得扔，留着装小东西。','全倒床上摆了一排，不知道先用哪个。','同桌看到也想要，我把店名发给她了。','一路寄过来，八角尖尖！'];
  function customerReply(o,level){
    const shortage=o.cards.find(b=>b.pieces.length<b.quantity);
    if(shortage)return '我数了两遍，'+C.kinds[shortage.kind].name+'还少'+(shortage.quantity-shortage.pieces.length)+units[shortage.kind]+'。';
    for(const b of o.cards){
      const mismatch=b.pieces.find(g=>g.kind!==b.kind||g.color!==b.color||b.variant!==null&&g.variant!==b.variant);
      if(mismatch){
        if(mismatch.kind!==b.kind)return o.mode==='scoop'?'珠子是'+C.kinds[b.kind].name+'，盒里怎么是'+C.kinds[mismatch.kind].name+'呀。':'我那袋'+C.kinds[b.kind].name+'里，拆出来一'+units[mismatch.kind]+C.kinds[mismatch.kind].name+'。';
        if(mismatch.color!==b.color)return C.kinds[b.kind].name+'收到了，不过我想要'+C.themes[b.color].name+'的那款。';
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
    return '还送了'+what+'，谢谢老板！';
  }
module.exports = {customerReply, giftReply, units};
