'use strict';
(function viewsModule() {
  const C=LuckyCore, colors=Object.keys(C.themes), drawers=['发饰','书写','纸品','随身'];
  const asset=name=>'assets/'+name;
  const icon=(key,size=20)=>`<img class="pixel icon" alt="" width="${size}" height="${size}" src="${LuckyIcons[key]}">`;
  const sprite=(color,kind,variant,alt='')=>`<img class="pixel goods" src="${asset('items/'+color+'-'+kind+'-'+variant+'.png')}" alt="${alt}" draggable="false">`;
  const button=(act,text,cls='',val='',extra='')=>`<button type="button" data-act="${act}" data-val="${val}" class="${cls}" ${extra}>${text}</button>`;
  const primary=(act,text,val='',disabled=false)=>button(act,text,'btn primary',val,disabled?'disabled':'');
  const secondary=(act,text,val='')=>button(act,text,'btn secondary',val);
  const mini=(act,key,label)=>button(act,icon(key,21),'tool','',`aria-label="${label}" title="${label}"`);
  const nav=(title,act='back')=>`<header class="nav">${mini(act,'back','返回')}<h1>${title}</h1><span class="nav-spacer"></span></header>`;
  const num=id=>String(id).padStart(3,'0');
  const chip=(key)=>`<span class="chip" style="--chip:${C.themes[key].pale}">${icon(key,18)}${C.themes[key].name}</span>`;
  const packName=g=>C.itemName(g.color,g.kind,g.variant);
  const total=s=>s.orders.reduce((sum,o)=>sum+o.earnings,0);
  const bag=(color,open=false)=>`<span class="bag-art"><img class="pixel" draggable="false" alt="" src="${asset('props/'+(open?'open':'bag')+'-'+color+'.png')}"><i>${icon(color,31)}</i></span>`;
  const noData=(headline,body,act,label)=>`<div class="empty"><div class="empty-icon">${icon('album',58)}</div><h2>${headline}</h2><p>${body}</p>${act?secondary(act,label):''}</div>`;
  const head=(s,a)=>`<header class="workhead"><div><small>${a.customer} · ${a.level?'第 '+a.level+' 关 · '+C.chapterFor(a.level).name:'订单 '+num(a.id)}</small><b>${icon(a.theme,23)}想要${C.themes[a.theme].name}</b></div>${mini('pause','pause','暂停')}</header><div class="meter"><span>${a.stage==='tray'?'盲袋托盘':a.stage==='seal'?'封箱贴签':a.stage==='pack'?'装盒台':a.stage==='gifts'?'赠品碟':a.gifts?'盲袋图卡':'第 '+(C.count(a)+1)+' 袋'}</span><div class="stamps">${Array.from({length:5},(_,i)=>`<i>${i<C.count(a)?icon(a.theme,15):''}</i>`).join('')}</div><span>${a.gifts?'已开':'已装'} ${C.count(a)} / 5</span></div>`;
  const foot=(hint,buttons)=>`<footer class="controls"><p>${hint}</p><div class="actions">${buttons}</div></footer>`;
  const section=(body,cls='')=>`<section class="screen ${cls}">${body}</section>`;
  const drawerButtons=(current,act)=>`<div class="drawers">${drawers.map(name=>button(act,name,'drawer '+(current===name?'chosen':''),name,`aria-pressed="${current===name}"`)).join('')}</div>`;
  function picker(a, local, exchange=false) {
    const target=exchange?a.bags[a.slots[local.editSlot]].kind:a.bags[a.current].kind;
    const drawer=exchange?local.editDrawer:a.drawer, kind=exchange?local.editKind:(a.shelfKind??a.choice?.kind);
    const variant=exchange?local.editVariant:(a.shelfVariant??a.choice?.variant??0);
    const choice=exchange?local.editGoods:a.choice;
    const card=!exchange && a.gifts ? a.bags[a.current] : null;
    let html=`<div class="ticket slim"><span>图卡想要</span><b>${card?((card.variant===null?C.kinds[target].name:C.itemName(card.color,target,card.variant))+' ×'+card.quantity):C.kinds[target].name}</b>${chip(card?.color||a.theme)}</div>`+drawerButtons(drawer,exchange?'edit-drawer':'drawer');
    if(!drawer) return html+`<div class="shelf-preview">${drawers.map((n,i)=>button('drawer',sprite(colors[(i+a.id)%6],[0,1,2,5][i],0)+`<b>${n}</b>`,'drawer-bin',n)).join('')}</div>`;
    const options=C.kinds.map((k,i)=>({k,i})).filter(x=>x.k.drawer===drawer);
    const active=options.some(x=>x.i===kind)?kind:options[0].i;
    html+=`<div class="cat-tabs">${options.map(x=>button(exchange?'edit-kind':'kind',x.k.name,'tab '+(x.i===active?'selected':''),x.i)).join('')}</div>`;
    html+=`<div class="variants">${C.kinds[active].styles.map((text,i)=>button(exchange?'edit-variant':'variant',text,'variant '+(variant===i?'selected':''),i)).join('')}</div>`;
    const offset=(a.id+(a.current??0)+active)%6, palette=colors.slice(offset).concat(colors.slice(0,offset));
    html+=`<div class="stock">${palette.map(cl=>{
      const picked=choice?.kind===active&&choice.variant===variant&&choice.color===cl;
      const left=card?C.remaining(a,{kind:active,color:cl,variant}):null;
      const disabled=card && (left===0 || card.pieces.length>=card.quantity);
      return button(exchange?'edit-color':card?'add-piece':'stock',sprite(cl,active,variant)+(card?'<small>×'+left+'</small>':''),'stock-item '+(picked?'selected':''),[cl,active,variant].join('|'),`${disabled?'disabled':''} aria-pressed="${picked}" aria-label="${C.themes[cl].name}${C.itemName(cl,active,variant)}"`);
    }).join('')}</div>`;
    return html;
  }
  function boxView(pieces, interactive=false, selected=null, pending=false) {
    return `<div class="giftbox ${interactive?'live-box':'photo-box'}"><img class="box-art pixel" src="${asset('props/box.png')}" alt="" draggable="false"><div class="box-interior">${Array.from({length:5},(_,idx)=>{
      const g=pieces[idx], content=g?sprite(g.color,g.kind,g.variant,packName(g)):`<span class="empty-slot">${pending?'＋':'·'}</span>`;
      if(!interactive) return `<span class="box-slot pos${idx}">${content}</span>`;
      return button('slot',content,`box-slot pos${idx} ${idx===selected?'is-selected':''}`,idx,`data-slot="${idx}" ${g?'data-drag="slot"':''} aria-label="${g?'第'+(idx+1)+'格 '+C.themes[g.color].name+packName(g):'放到第'+(idx+1)+'格'}"`);
    }).join('')}</div></div>`;
  }

  const units=['只','支','本','只','张','只','个','只','条','支','块','个','支','本','卷','枚','个','只','只','面','把','个','只','只'];
  const requirement=b=>C.themes[b.color].name+' '+(b.variant===null ? C.kinds[b.kind].name : C.itemName(b.color,b.kind,b.variant))+' ×'+b.quantity;
  function orderCounter(s,l,level=null) {
    const theme=level?.theme ?? l.request;
    const customer=level?.customer ?? C.customers[(s.nextId-1)%C.customers.length];
    const swatches=level?'':`<div class="wish-stamps" role="group" aria-label="订单颜色">${colors.map(k=>button('wish',icon(k,24),'wish-stamp',k,`aria-label="${C.themes[k].name}" title="${C.themes[k].name}" aria-pressed="${k===theme}"`)).join('')}</div>`;
    const scoops=level?C.scoopsFor(level.id):(l.scoops||1);
    const step=(n,t,label)=>button('scoop-count',t,'scoop-step',n,`aria-label="${label}" ${n<1||n>3?'disabled':''}`);
    return section(`<div class="shop-utilities">${mini('back','back','返回')}</div>
      <article class="street-ticket order-letter scoop-order-letter"><i class="binder"></i>
      <header class="order-stub"><span>${icon('bag',18)} ${customer}的订单</span><h1>${level?C.levelName(level.id):'随心接单'}</h1></header>
      <div class="order-specification${level?'':' custom'}"><div class="order-scoops">${icon('spoon',64)}<span><b>${scoops}</b><small>满勺</small></span>${level?'':`<div class="scoop-steps">${step(scoops-1,'−','少一勺')}${step(scoops+1,'+','多一勺')}</div>`}</div>
        <div class="order-color"><small>喜欢</small>${level?icon(theme,42):swatches}<b>${C.themes[theme].name}</b></div></div>
      <div class="letter-foot">${primary(level?'accept-level':'accept','接下这单',level?.id??'')}</div></article>`,'shop-front order-front'+(level&&level.id>10?' chapter-'+Math.ceil(level.id/10):''));
  }
  const orderPhoto=o=>o.cards?LuckyCounter.photo(o):boxView(o.items);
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
  // Goods that are short or wrong, drawn, for the shortage dialog and the reply.
  const missingGoods=bags=>bags.map(b=>{const wrong=b.pieces.filter(g=>!C.fits(b,g)).length,short=b.quantity-b.pieces.length;if(!wrong&&short<=0)return '';const notes=(short>0?'<b>差 '+short+'</b>':'')+(wrong?'<small>拿错 '+wrong+'</small>':'');return `<div class="shortage-item" aria-label="${requirement(b)}${short>0?'，还差 '+short+units[b.kind]:''}${wrong?'，拿错 '+wrong+units[b.kind]:''}">${sprite(b.color,b.kind,b.variant??0)}${notes}</div>`;}).join('');
  const albumStars=o=>{const n=C.levelStars(o.satisfaction);return `<span class="album-stars" aria-label="本单 ${n} 星，满分三星">${'★'.repeat(n)}<i>${'★'.repeat(3-n)}</i></span>`;};
  function batchReceipt(s,o,detail) {
    const level=C.levels[o.level-1];
    const reaction=customerReply(o,level);
    const stars=C.levelStars(o.satisfaction);
    const rating=level ? `<span class="order-stars" aria-label="本单 ${stars} 星，满分三星">${[0,1,2].map(i=>`<i class="${i<stars?'on':''}" style="--n:${i}">★</i>`).join('')}</span>` : '';
    // Only lines that went wrong are listed; a clean box needs no breakdown.
    const rows=missingGoods(o.cards);
    const chapter=o.level?Math.floor((o.level-1)/10):-1;
    const earlier=s.orders.filter(x=>x.id!==o.id&&x.id<o.id);
    const crowned=chapter>=0&&C.perfectChapters(earlier.concat(o))[chapter]&&!C.perfectChapters(earlier)[chapter];
    const crown=crowned?`<p class="chapter-crown">${C.chapters[chapter].name} · 全部三星 ${icon('star',16)} <b>+${C.chapterBonus}</b> 星币</p>`:'';
    const first=o.level===100?s.orders.find(x=>x.level===1):null;
    const photo=first?`<div class="paired-parcels"><figure>${orderPhoto(first)}<figcaption>阿梨的第一盒</figcaption></figure><figure>${orderPhoto(o)}<figcaption>第一百盒</figcaption></figure></div>`:detail?orderPhoto(o):LuckyCounter.sealedPhoto(o);
    const next=level&&o.level<100?primary('level-ticket','下一单',o.level+1):primary('new-order','随心接单');
    const income=`${icon('star',18)} <b>+${o.earnings}</b> 星币`;
    const sample=o.sample && C.finishCatalog.find(f=>f.id===o.sample);
    const tag=sample?`<small class="receipt-sample"><i class="chip-${sample.id}" aria-hidden="true"></i>新样 · ${sample.name} ›</small>`:'';
    const till=detail?`<span>${income}</span>`:button('showroom',income+(tag||' ›'),'receipt-till',sample?.id||'',
      sample?`aria-label="试摆陈列新样，${sample.name}"`:'aria-label="用星币挑柜台陈列"');
    const arrival=Number.isInteger(o.arrival)&&C.kinds[o.arrival]?`<div class="arrival-slip">${sprite(o.theme,o.arrival,0)}<span><small>到货单 · ${C.kinds[o.arrival].drawer}区</small><b>${C.itemName(o.theme,o.arrival,0)}</b></span></div>`:'';
    return section(`<div class="shop-utilities">${mini(detail?'back':'home','back',detail?'返回':'回到店里')}</div>
      <div class="delivery-photo" aria-label="${first||detail?'本单的装盒照片':'寄出的包裹'}">${photo}</div>
      <i class="mail-envelope" aria-hidden="true"></i><article class="reply-paper"><div class="scroll reply-scroll"><div class="letter-head"><span>${level?C.levelName(level.id):'来信'}</span><small>#${num(o.id)}${o.mode==='scoop'?' · '+o.scoopTarget+' 勺':''}</small></div>
      <p class="customer-voice">“${reaction}${giftReply(o.gifts)}”</p><div class="letter-signature">—— ${o.customer}</div><div class="reply-totals"><span>${level?rating:'满意度 <b>'+o.satisfaction+'%</b>'}</span>${till}</div>${crown}
      <div class="reply-extras">${o.stamp?'<p class="gift-note">纪念封签<br>'+C.chapterFor(o.level).paper+'</p>':''}${arrival}</div>${rows?`<div class="receipt-fixes shortage-goods">${rows}</div>`:''}</div>
      ${detail?'':`<div class="letter-foot">${button('book','关卡册','reply-bookmark')}${next}</div>`}</article>`,'shop-front delivery-front');
  }
  function play(s,l) {
    const a=s.active, cur=a.current===null?null:a.bags[a.current], placed=C.count(a), undo=(C.canUndo(a)?button('undo','撤回','text-btn'):'');
    let body,bar;
    if(a.stage==='tray'){
      body=`<div class="desk tray-scene"><div class="tray-title"><b>挑一只盲袋</b><small>${a.customer} · 想要${C.themes[a.theme].name}</small></div><div class="tray">${a.bags.map((b,i)=>a.slots.includes(i)?`<div class="used">${icon('star',22)}<b>${C.kinds[b.kind].name}</b><small>已配货</small></div>`:button('pick',bag(b.wrapper)+`<small>${i+1} 号袋</small>`,'tray-bag',i,`aria-label="拆${i+1}号袋"`)).join('')}</div></div>`;
      bar=foot(s.learned.tray?'任选剩下的袋子':'袋子里藏着这位顾客想要的品类。',undo||`<span class="note">一袋兑一件</span>`);
    }else if(a.stage==='tear'){
      body=`<div class="desk tear-scene" id="tear-zone" data-gesture="tear" style="--cut:${Math.round(a.tear*100)}%"><div class="hero-pouch"><div class="base-pouch">${bag(cur.wrapper)}</div><div class="torn-pouch">${bag(cur.wrapper,true)}</div><span class="tear-tab" aria-hidden="true">✦</span><div class="tear-dash"></div></div></div>`;
      bar=foot(a.tear?'沿着裂口接着向右撕':'按住袋口缺口，向右撕',primary('tear-all','点一下撕开'));
    }else if(a.stage==='reveal'){
      body=`<div class="desk reveal-scene"><div class="reveal-card"><small>品类图卡</small><span class="category-sprite">${sprite('pink',cur.kind,0)}</span><strong>${C.kinds[cur.kind].name}</strong></div><div class="reveal-bag">${bag(cur.wrapper,true)}</div></div>`;
      bar=foot(`给${a.customer}找一件${C.themes[a.theme].name}的${C.kinds[cur.kind].name}`,primary('shelf','去货架挑款'));
    }else if(a.stage==='shelf'){
      body=`<div class="scroll shelf">${picker(a,l)}</div>`;
      bar=foot(a.choice?`已拿起：${C.themes[a.choice.color].name} · ${packName(a.choice)}`:'打开抽屉，从六色现货中挑一件',primary('take','拿去装盒','',!a.choice)+undo);
    }else if(a.stage==='pack'){
      const pending=!a.slots.includes(a.current), pieces=a.slots.map(idx=>idx===null?null:a.bags[idx].goods);
      body=`<div class="desk pack-scene">${boxView(pieces,true,l.selectedSlot,pending)}${pending?`<button class="loose" data-act="loose" data-drag="pending">${sprite(cur.goods.color,cur.goods.kind,cur.goods.variant)}<span>盒边 · ${C.themes[cur.goods.color].name}${C.kinds[cur.goods.kind].name}</span></button>`:''}</div>`;
      let hint,actions='';
      if(l.selectedSlot!==null && pieces[l.selectedSlot]){
        const idx=a.slots[l.selectedSlot],g=pieces[l.selectedSlot];hint=`图卡要${C.kinds[a.bags[idx].kind].name} · 盒内是${C.themes[g.color].name}${C.kinds[g.kind].name}`;
        actions=secondary('edit','重配这件',l.selectedSlot)+button('deselect','取消选择','text-btn');
      }else if(pending){
        hint='点一个空位装盒，也可以把盒边的小物拖进去';
        actions=primary('auto-place','放入空位')+button('repick','重新挑货','text-btn');
      }else{
        hint=placed===5?'五件齐了。点小物可重配，拖动可换位。':'小物已入盒。点它可调整或重新配货。';
        actions=primary(placed===5?'photo':'next',placed===5?'封盒留影':'拆下一袋');
      }
      bar=foot(hint,actions+undo);
    }else{
      body=`<div class="desk seal-scene"><div class="closed-box" data-dropseal><img class="pixel" src="${asset('props/closed.png')}" alt="已合上的纸盒"><div class="seal-target">封签贴这里</div></div><button class="seal-sticker" data-drag="seal" data-act="seal-hint">${icon(a.theme,31)} ${a.customer}收</button></div>`;
      bar=foot('贴稳封签后，顾客会核对每件货并付款。',primary('seal','贴好封签')+button('rearrange','返回整理','text-btn'));
    }
    return section(head(s,a)+body+bar,'work');
  }
  function receipt(s,id,detail=false){
    const o=s.orders.find(x=>x.id===id);if(!o)return '';
    if(o.cards) return batchReceipt(s,o,detail);
    const sc=C.score(o.theme,o.items);
    const reaction=o.satisfaction===100?'颜色和东西全都对上了，这一盒太合我心意了！':o.satisfaction>=76?'有几件特别喜欢，我把配货单也一起收好啦。':o.satisfaction>=48?'收到啦。下次可以再看看我想要的颜色和图卡吗？':'这盒跟我的愿望差了不少，下次请照着图卡挑吧。';
    return section(nav(detail?'订单详情':'这盒装好了',detail?'back':'home')+`<div class="scroll receipt"><div class="receipt-photo">${boxView(o.items)}</div><div class="ticket result-ticket"><div class="ticket-top"><small>${o.customer} · 订单 ${num(o.id)}</small>${chip(o.theme)}</div><div class="numbers"><div><small>顾客满意度</small><b>${o.satisfaction}<i>%</i></b></div><div><small>本单收益</small><b>+${o.earnings}<i> 星币</i></b></div></div><p>“${reaction}”</p></div><h2>逐件对单</h2><div class="lines">${o.items.map((g,i)=>`<div class="line">${sprite(g.color,g.kind,g.variant)}<div><b>${C.themes[g.color].name} · ${packName(g)}</b><small>${C.kinds[g.wish].name}图卡 · ${sc.lines[i].kindOK?'品类 ✓':'品类不符'} · ${sc.lines[i].colorOK?'颜色 ✓':'颜色不符'}</small></div><strong>+${sc.lines[i].points}</strong></div>`).join('')}</div>${o.fresh.length?`<p class="note">本单点亮 ${o.fresh.length} 款收藏</p>`:''}</div>`+(detail?'':foot(`累计收益 ${total(s)} 星币`,primary('new-order','再接一单')+button('album','查看订单册','text-btn'))),'library');
  }
  function page(s,l){
    if(l.page==='showroom')return LuckyCounter.showroom(s,l);
    if(l.page==='play' && s.active) return s.active.gifts ? LuckyCounter.render(s,l) : play(s,l);
    if(l.page==='book') return LuckyFront.book(s,l);
    if(l.page==='level-request') return orderCounter(s,l,C.levels[l.level-1]);
    if(l.page==='intro')return LuckyFront.home(s,true);
    if(l.page==='request')return orderCounter(s,l);
    if(l.page==='result'||l.page==='detail')return receipt(s,l.orderId,l.page==='detail');
    if(l.page==='album')return section(nav('订单册')+`<div class="scroll">${s.orders.length?`<div class="summary-strip"><b>${s.orders.length} 笔已完成</b><span>累计 ${total(s)} 星币</span></div><div class="album-grid">${[...s.orders].reverse().map(o=>button('detail',orderPhoto(o)+`<b>${o.customer} · ${num(o.id)}</b><small class="album-rate">${o.level?albumStars(o):o.satisfaction+'%'}</small>`,'album-card',o.id)).join('')}</div>`:noData('订单册还是空的','封好第一盒，这里就会留下它的照片。')}</div>`,'library shop-book order-album');
    if(l.page==='catalog'){
      const got=C.collection(s),cl=l.catalog, perColor=C.kinds.reduce((sum,k)=>sum+k.styles.length,0), maximum=perColor*colors.length, n=C.kinds.reduce((sum,k,i)=>sum+k.styles.filter((_,v)=>got.has(C.itemKey(cl,i,v))).length,0);
      return section(nav('小物图鉴')+`<div class="scroll"><div class="summary-strip"><b>${got.size===maximum?'全部收齐！':'已收藏 '+got.size+' / '+maximum}</b><span>${C.themes[cl].name} ${n}/${perColor}</span></div><div class="palette compact">${colors.map(k=>button('catalog-color',icon(k,17)+C.themes[k].name,'color-choice '+(k===cl?'selected':''),k)).join('')}</div><div class="catalog-grid">${C.kinds.map((k,i)=>k.styles.map((_,v)=>{const owns=got.has(C.itemKey(cl,i,v));return button('catalog-item',sprite(cl,i,v)+(owns?`<b>${C.itemName(cl,i,v)}</b>`:'<b aria-hidden="true"></b>'),'catalog-item '+(owns?'':'unknown'),[cl,i,v].join('|'),owns?'':`aria-label="${k.name}，未收藏"`);}).join('')).join('')}</div></div>`,'library shop-book specimen-book');
    }
    if(l.page==='settings'){
      return section(nav('设置')+`<div class="scroll settings">${[['music','店内音乐'],['sound','打包音效'],['haptic','轻触反馈']].map(([k,t])=>button('setting',`<b>${t}</b><i class="pixel-switch" aria-hidden="true"><i></i></i>`,'setting-row',k,`role="switch" aria-checked="${s.settings[k]}"`)).join('')}<div class="setting-row"><b>减少动态效果</b><div class="pixel-segment" role="radiogroup" aria-label="减少动态效果">${[['system','自动'],['on','开启'],['off','关闭']].map(([k,t])=>button('motion',t,'',k,`role="radio" aria-checked="${s.settings.motion===k}"`)).join('')}</div></div>${secondary('help','怎么玩')}${secondary('replay','重看开场')}${window.LuckyPlatform?.privacyOptions?.()?secondary('privacy','隐私选项'):''}</div>`,'library shop-book shop-settings');
    }
    return LuckyFront.home(s);
  }
  const lessons=s=>['first-order','hold',...C.deliveries.map(d=>'goods-'+d.kind)].filter(key=>!s.learned[key]);
  // A pause card in the game's own idiom: one big resume, two errands, two quiet options.
  function pauseCard(s){
    const a=s.active, done=a.mode==='scoop'?a.bags.reduce((n,b)=>n+b.pieces.filter(g=>C.fits(b,g)).length,0):C.count(a), total=a.mode==='scoop'?a.beads.length:5;
    const where=a.level?C.levelName(a.level):'随心单 #'+num(a.id);
    return `<div class="pause-status">${icon(a.theme,22)}<span>${where}</span>${total?`<b>已装 ${done} / ${total}</b>`:''}</div>`+
      button('close','▶ 继续打包','btn primary pause-resume')+
      `<div class="pause-row">${button('help','怎么玩','btn secondary')}${button('home','回到店里','btn secondary')}</div>`+
      `<div class="pause-foot">${lessons(s).length?button('tutorial-off','关闭引导','text-btn'):''}${button('discard-prompt','放弃本单','text-btn')}</div>`;
  }
  function dialog(s,l){
    const name=l.modals.at(-1);if(!name)return '';
    let title='',body='';
    if(name==='ticket'){title=s.active.customer+'的配货单';body=LuckyCounter.receipt(s.active,true);}
    if(name==='bead-rules'){title='珠子对照表';body=`<div class="bead-rules">${C.stockKinds(s).map(kind=>`<div class="bead-rule">${LuckyCounter.bead({kind,color:s.active.theme})}<span>→</span><img class="counter-item pixel" src="assets/items/${s.active.theme}-${kind}-0.png" alt=""><b>${C.kinds[kind].name}</b></div>`).join('')}</div>`;}
    if(name==='pause'){title='暂停';body=pauseCard(s);}
    if(name==='discard'){title='结束这笔订单？';body='<p>这盒还未封箱，本单的小物与收益会一起放弃。</p>'+primary('close','保留本单')+secondary('discard','结束并重新点单');}
    if(name==='help'&&s.active&&s.active.mode!=='scoop'){title='怎样配好一盒';body=`<ol class="guide"><li><b>先看顾客点的颜色</b><p>撕袋露卡，看清图卡上的品类、数量和目标颜色。</p></li><li><b>货架上六色都有</b><p>点货架上的区域放大，再从架上挑小物。拿错可以撤回，也可以点盒中小物重新配货。</p></li><li><b>五袋揭晓后，挑赠品、贴封签</b><p>每张卡最多 20 分，缺件按比例计入满意度。赠品可送零至两件，单独记入回信。封好关卡订单就能继续下一关。</p></li></ol>`+primary('close','知道了');}
    else if(name==='help'){title='怎样配好一盒';const t=s.active?.theme||'pink',step=(art,label)=>`<li><div class="step-art">${art}</div><b>${label}</b></li>`;
      body='<ol class="guide-steps">'+step('<img src="assets/counter/scoop.webp" alt="">','舀一勺')+step([0,1,2].map(k=>`<img class="pixel" src="assets/items/${t}-${k}-0.png" alt="">`).join(''),'照珠子取货')+step('<img src="assets/counter/parcel-closed.webp" alt="">','贴封签寄出')+'</ol>'+primary('close','知道了');}
    if(name==='unlock'){title='解锁完整版';body=`<div class="unlock-chapters" aria-hidden="true">${['02-study','03-post','04-greenhouse','05-seaside','06-rain','07-nightmarket','08-craft','09-neighbors','10-celebration'].map(f=>`<i style="background-image:url(assets/front/chapters/${f}.webp)"></i>`).join('')}</div><p class="unlock-facts"><span>第 2–10 章 · 90 关</span><span>去掉顶部广告</span><span>一次买断</span></p>`+
      primary('purchase',l.storeBusy?'正在连接 App Store…':l.price?'解锁 · '+l.price:'解锁完整版','',!!l.storeBusy)+button('restore','恢复购买','text-btn unlock-restore');}
    if(name==='shortage'&&s.active.mode==='scoop'){title='这盒还没配好';body='<div class="shortage-goods">'+missingGoods(s.active.bags)+'</div>'+primary('close','回去补齐')+button('seal-confirm','就这样寄出','text-btn shortage-send');}
    else if(name==='shortage'){title='还有几样没配齐';body=s.active.bags.filter(b=>b.pieces.length<b.quantity).map(b=>'<p>'+requirement(b)+' · 还差 '+(b.quantity-b.pieces.length)+units[b.kind]+'</p>').join('')+primary('close','回去补货')+secondary('wrap-confirm','照单装盒');}
    if(name==='edit'){title='重新配货';body=picker(s.active,l,true)+primary('edit-confirm','替换盒中这件','',!l.editGoods);}
    if(name==='catalog-item'){
      const g=l.catalogItem,id=C.collection(s).get(C.itemKey(g.color,g.kind,g.variant));
      const delivery=C.deliveries.find(d=>d.kind===g.kind), available=C.stockKinds(s).includes(g.kind);
      const caption=id?'首次收录于订单 '+num(id):available?'已上架':'第 '+delivery.after+' 单后到货';
      title=id?packName(g):C.kinds[g.kind].name;
      body=`<div class="detail-art ${id?'':'unknown'}">${sprite(g.color,g.kind,g.variant)}</div><p class="detail-caption">${caption}</p>`;
    }
    // The header stays put; only the body scrolls, and only when it truly cannot fit.
    return `<div class="veil"><section class="dialog dialog-${name}" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${name==='ticket'?icon('pink',23):''}${title}</h2>${name==='pause'?'':mini('close','close','关闭')}</header><div class="dialog-body">${body}</div></section></div>`;
  }
  window.LuckyView={page,dialog,colors,icon,button};
})();
