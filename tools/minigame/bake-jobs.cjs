const {fresh,scoopLevel1}=require('./save.cjs');
module.exports=[
  async function home({load,hide,shot,rect,sprite,layout,page}){
    await load(fresh());
    layout.homeStart=await rect('[data-act="level-ticket"]');
    await sprite('btn-start','[data-act="level-ticket"]',{pad:4});
    await hide('.shop-menu, .select-map, .start-game');
    await shot('home');
  },
  async function homeResume({load,sprite,rect,layout}){
    await load(scoopLevel1('scoop'));
    layout.homeResume=await rect('[data-act="resume"]');
    await sprite('btn-resume','[data-act="resume"]',{pad:4});
  },
  async function request({load,click,hide,shot,rect,text,sprite,layout}){
    await load(fresh());await click('[data-act="level-ticket"]',1500);
    const T=async s=>(await text(s))[0];
    layout.request={
      back:await rect('[data-act="back"]'),
      accept:await rect('[data-act="accept-level"]'),
      customer:await T('.order-stub > span'),bagIcon:await rect('.order-stub > span img'),
      level:await T('.order-stub h1'),
      spoon:await rect('.order-scoops img'),scoops:await T('.order-scoops b'),scoopsUnit:await T('.order-scoops small'),
      like:await T('.order-color small'),themeIcon:await rect('.order-color img'),themeName:await T('.order-color b'),
      greeting:await T('.order-greeting'),
    };
    await sprite('btn-accept','[data-act="accept-level"]',{pad:4});
    await hide('.order-stub > *, .order-specification *, .order-greeting, .letter-foot');
    await shot('request-ch1');
  },
];
const all=[...Array(24).keys()];
module.exports.push(
  async function counterScoop({load,hide,shot,rect,rects,text,sprite,layout,page}){
    await load(scoopLevel1('scoop'));await page.click('[data-act="resume"]',{force:true});await page.waitForTimeout(1500);
    const L=layout.counter={};
    L.pause=await rect('[data-act="pause"]');
    L.ticket=await rect('.ticket-paper');
    L.scoopBtn=await rect('[data-act="scoop"]');
    L.pool=await rect('[data-act="scoop"] img');
    L.tag=await rect('[data-act="scoop"] .prop-tag');L.tagText=(await text('[data-act="scoop"] .prop-tag'))[0];
    L.tray=await rect('.bead-tray');
    L.parcel=await rect('.parcel');L.tissue=await rect('.parcel .tissue');
    L.bays=(await rects('.shelf-bay')).map(x=>x.r);
    L.bayLabels=await text('.cabinet-base span');
    L.cubbies=await page.$$eval('.shelf-bay .stock-cubby',els=>els.map(e=>{const s=e.querySelector('.cubby-stock').getBoundingClientRect();return {kind:e.dataset.kind===undefined?null:+e.dataset.kind,variant:e.dataset.variant===undefined?null:+e.dataset.variant,r:[s.x,s.y,s.width,s.height].map(v=>Math.round(v*100)/100)};}));
    L.slipHead=await text('.slip-head b, .slip-head small');
    L.strip=await text('.scoop-order-strip b');L.stripUnit=await text('.scoop-order-strip small');
    L.stripIcons=(await rects('.scoop-order-strip img')).map(x=>x.r);
    L.prefName=await text('.scoop-preference');
    L.legend=await rect('[data-act="bead-rules"]');
    await sprite('btn-pause','[data-act="pause"]',{pad:3});
    await sprite('ticket-short','.ticket-paper',{pad:4,inner:'.ticket-paper > *'});
    await sprite('prop-tag','[data-act="scoop"] .prop-tag',{pad:3,clear:true});
    await sprite('btn-legend','[data-act="bead-rules"]',{pad:2});
    for(const c of L.cubbies)if(c.kind!==null)await sprite(`cubby-${c.kind}-${c.variant}`,`.shelf-bay .stock-cubby[data-kind="${c.kind}"][data-variant="${c.variant}"] .cubby-stock`,{pad:2});
    await hide('.counter-desk *, .cubby-stock, .counter-tools');
    await shot('counter-bg');
  },
  async function vacant({load,sprite,page}){
    const s=scoopLevel1('scoop');s.active.stockKinds=[0,1,2,3,4,5];await load(s);await page.click('[data-act="resume"]',{force:true});await page.waitForTimeout(1500);
    await sprite('cubby-vacant','.shelf-bay .stock-cubby.vacant .cubby-stock',{pad:2});
  },
);
const resume=async page=>{await page.click('[data-act="resume"]',{force:true});await page.waitForTimeout(1500);};
module.exports.push(
  async function drawn({load,rect,sprite,layout,page}){
    await load(scoopLevel1('drawn'));await resume(page);
    const L=layout.counter;
    L.pourBtn=await rect('[data-act="pour"]');L.spoon=await rect('.loaded-spoon');L.bowl=await rect('.spoon-bowl');
    L.pourTag=await rect('[data-act="pour"] .prop-tag');
    await sprite('spoon','.loaded-spoon',{pad:6,inner:'.spoon-token'});
  },
  async function shelf({load,rect,rects,text,sprite,shot,hide,layout,page}){
    await load(scoopLevel1('shelf'));await resume(page);
    const L=layout.counter;
    L.trayLive=await rect('.bead-tray');L.trayBeads=(await rects('.tray-bead')).map(x=>x.r);
    L.trayBead={pile:await rect('.tray-bead .bead-pile'),goods:await rect('.tray-bead .bead-goods'),count:(await text('.tray-bead small'))[0]};
    L.ticketTall=await rect('.ticket-paper');
    L.current=await rect('[data-act="ticket-zoom"]');
    L.currentText=await text('[data-act="ticket-zoom"] b, [data-act="ticket-zoom"] em');
    L.currentImg=await rect('[data-act="ticket-zoom"] img');
    L.tally=(await text('.scoop-tally'))[0];
    L.slipHeadTall=await text('.slip-head b, .slip-head small');
    L.stripTall=await text('.scoop-order-strip b');L.stripIconsTall=(await rects('.scoop-order-strip img')).map(x=>x.r);
    L.prefNameTall=await text('.scoop-preference');L.legendTall=await rect('[data-act="bead-rules"]');
    await sprite('tray-live','.bead-tray',{pad:4,inner:'.tray-bead'});
    await sprite('tray-bead','.tray-bead',{pad:3,inner:'*',clear:true});
    await sprite('tray-bead-active','.tray-bead.active',{pad:3,inner:'*',clear:true});
    await sprite('ticket-tall','.ticket-paper',{pad:4,inner:'.ticket-paper > *'});
    await sprite('current-line','[data-act="ticket-zoom"]',{pad:3,inner:'*',clear:true});
    // one bead per colour: bead colour follows kind % 6
    const seen=new Set();
    for(let i=0;i<await page.$$eval('.tray-bead',e=>e.length);i++){
      const k=await page.$eval(`.tray-bead:nth-child(${i+1})`,e=>e.dataset.val);
    }
    const beadSel=await page.$$eval('.lucky-bead',els=>els.map(e=>getComputedStyle(e).getPropertyValue('--bead').trim()));
    for(let i=0;i<beadSel.length;i++){if(seen.has(beadSel[i]))continue;seen.add(beadSel[i]);
      await sprite('bead-'+beadSel[i].replace('#',''),`.tray-bead:nth-child(${i+1}) .lucky-bead`,{pad:2,inner:'img'});}
    layout.beadColors=[...seen];
    // the zoomed bays
    L.zoom={};
    for(const bay of ['发饰','书写','纸品','随身']){
      await page.click(`[data-act="station-bay"][data-val="${bay}"]`,{force:true});await page.waitForTimeout(1200);
      const slots=await page.$$eval('[data-act="add-piece"]',els=>els.map(e=>{const i=e.querySelector('img').getBoundingClientRect(),s=e.querySelector('small').getBoundingClientRect(),r=e.getBoundingClientRect();return {val:e.dataset.val,r:[r.x,r.y,r.width,r.height],img:[i.x,i.y,i.width,i.height],tag:[s.x,s.y,s.width,s.height],mounted:e.querySelector('img').classList.contains('mounted-item'),twist:e.querySelector('img').classList.contains('twist')};}));
      const vacant=await page.$$eval('.bay-detail .stock-cubby.vacant .cubby-stock, .inspected .stock-cubby.vacant .cubby-stock',els=>els.map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];}));
      L.zoom[bay]={slots,vacant};
      if(bay==='发饰'){
        L.close=await rect('[data-act="station-close-rack"]');
        L.slotTag=(await text('[data-act="add-piece"] small'))[0];
        await sprite('btn-close-rack','[data-act="station-close-rack"]',{pad:3});
        await sprite('slot-tag','[data-act="add-piece"] small',{pad:2,clear:true});
      }
      await hide('[data-act="add-piece"], .counter-desk, .counter-tools, .table-surface');
      await page.addStyleTag({content:'[data-act="add-piece"] *{visibility:hidden!important}'});
      await shot('bay-'+({'发饰':'hair','书写':'pen','纸品':'paper','随身':'carry'})[bay],[0,0,844,300]);
      await page.addStyleTag({content:'[data-act="add-piece"], .counter-desk, .counter-tools, .table-surface, [data-act="add-piece"] *{visibility:visible!important}'});
      await page.click('[data-act="station-close-rack"]',{force:true});await page.waitForTimeout(1000);
    }
  },
);
const {packed}=require('./save.cjs');
module.exports.push(
  async function full({load,rect,text,sprite,layout,page}){
    await load(packed('shelf'));await resume(page);
    const L=layout.counter;
    L.seal=await rect('[data-act="seal-now"]');L.sealName=(await text('.desk-seal .sticker-name'))[0];L.sealIcon=await rect('[data-act="seal-now"] img');
    await sprite('seal-ready','[data-act="seal-now"]',{pad:4,inner:'*'});
    L.giftDish=await rect('[data-act="gift-dish"]').catch(()=>null);
    L.check=await rect('.tray-bead.collected').catch(()=>null);
    await sprite('tray-bead-done','.tray-bead.collected',{pad:3,inner:'.bead-pile, .bead-goods, small'}).catch(e=>console.log('no collected',e.message));
  },
  async function sealed({load,rect,text,sprite,shot,hide,layout,page}){
    const s=packed('shelf');await load(s);await resume(page);
    // wait-state sticker comes from an unfinished box
    await page.click('[data-act="seal-now"]',{force:true});await page.waitForTimeout(700);
    const L=layout.counter;
    L.dispatch=await rect('.dispatch-card').catch(()=>null);
    if(L.dispatch){L.dispatchText=await text('.dispatch-card small, .dispatch-card b');await sprite('dispatch','.dispatch-card',{pad:3,clear:true});}
    L.sealedParcel=await rect('.parcel');
    await page.waitForTimeout(4500);
    // result page
    const R=layout.result={};
    const T=async s=>(await text(s))[0];
    R.back=await rect('[data-act="home"]');
    R.photo=await rect('.delivery-photo');
    R.paper=await rect('.reply-paper');
    R.head=await T('.letter-head span');R.no=await T('.letter-head small');R.title=await T('.reply-paper h1');
    R.voice=await T('.customer-voice');R.sign=await T('.letter-signature');
    R.stars=(await page.$$eval('.order-stars i',els=>els.map(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {r:[r.x,r.y,r.width,r.height],size:parseFloat(c.fontSize),color:c.color};})));
    R.till=await rect('.receipt-till');R.tillText=await text('.receipt-till b, .receipt-till small');R.tillIcon=await rect('.receipt-till img');
    R.arrival=await rect('.arrival-slip').catch(()=>null);
    if(R.arrival){R.arrivalText=await text('.arrival-slip small, .arrival-slip b');R.arrivalImg=await rect('.arrival-slip img');await sprite('arrival','.arrival-slip',{pad:3,inner:'*'});}
    R.book=await rect('[data-act="book"]');R.next=await rect('.letter-foot .primary');
    await sprite('btn-next','.letter-foot .primary',{pad:4});
    await sprite('btn-home','[data-act="home"]',{pad:3});
    await sprite('star-on','.order-stars i.on',{pad:2});
    R.photoName=await T('.delivery-photo .dispatch-card b');R.photoStamp=await rect('.delivery-photo .parcel-stamp img');
    R.photoSprite=await sprite('result-photo','.delivery-photo',{pad:0,inner:'.dispatch-card b, .parcel-stamp img'});
    await hide('.reply-paper .scroll, .letter-foot, .shop-utilities, .delivery-photo');
    await shot('result-bg');
  },
);
