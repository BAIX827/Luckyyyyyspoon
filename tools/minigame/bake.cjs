// Bakes the web game's look into images + a layout file for the WeChat mini game.
// Run: node tools/minigame/bake.cjs   (needs playwright; writes MiniGame/art and MiniGame/js/layout.js)
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path');
const {scoopLevel1}=require('./save.cjs');
const ROOT=path.resolve(__dirname,'../..');
const OUT=process.env.BAKE_OUT||'/tmp/luckybags-bake';fs.mkdirSync(OUT,{recursive:true});
const URL='file://'+path.join(ROOT,'Game/index.html');
const W=844,H=390,DPR=3;
const layout={W,H,DPR};
(async()=>{
  const browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:DPR,locale:'zh-CN'});
  page.on('pageerror',e=>console.log('page error',e.message));
  async function load(save){
    await page.goto('about:blank');
    await page.goto(URL);
    await page.evaluate(s=>{localStorage.clear();if(s)localStorage.setItem('lucky.bags.save.v1',s);},save?JSON.stringify(save):null);
    await page.reload();await page.waitForTimeout(2500);
    await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important} .in-game-tutorial,#messages{display:none!important}'});
  }
  const click=async(sel,w=900)=>{await page.click(sel,{force:true});await page.waitForTimeout(w);};
  let tag=0;
  async function hide(css){await page.addStyleTag({content:css+'{visibility:hidden!important}'});}
  async function show(css){await page.addStyleTag({content:css+'{visibility:visible!important}'});}
  const rect=(sel)=>page.$eval(sel,e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100);});
  const text=(sel)=>page.$$eval(sel,els=>els.map(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {r:[r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100),size:parseFloat(c.fontSize),color:c.color,weight:c.fontWeight,align:c.textAlign,text:e.textContent.trim(),shadow:c.textShadow};}));
  const rects=(sel)=>page.$$eval(sel,els=>els.map(e=>{const r=e.getBoundingClientRect();return {r:[r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100),val:e.dataset.val,cls:e.className};}));
  async function shot(name,clip,omit=false){
    const opt={path:path.join(OUT,name+'.png'),omitBackground:omit};
    if(clip)opt.clip={x:clip[0],y:clip[1],width:clip[2],height:clip[3]};
    await page.screenshot(opt);console.log('baked',name);
  }
  // Element sprite: hide everything else, keep this element, shoot its box with a transparent page.
  async function sprite(name,sel,{pad=0,inner=null,clear=false}={}){
    const r=await rect(sel);
    await page.evaluate(([s,inner,clear])=>{
      const el=document.querySelector(s);
      document.documentElement.style.background='transparent';document.body.style.background='transparent';
      const keep=new Set();let e=el;while(e){keep.add(e);e=e.parentElement;}
      for(const x of document.querySelectorAll('body *')){
        if(keep.has(x)){if(x!==el)x.dataset.bakeKeep='1';continue;}
        if(el.contains(x))continue;
        x.dataset.bakeHide='1';
      }
      if(inner)for(const x of el.querySelectorAll(inner))x.dataset.bakeInner='1';
      if(clear){el.dataset.bakeClear='1';for(const x of el.querySelectorAll('*'))x.dataset.bakeClear='1';}
    },[sel,inner,clear]);
    await page.addStyleTag({content:'[data-bake-hide]{visibility:hidden!important} [data-bake-keep]{background:transparent!important;background-image:none!important;box-shadow:none!important;border-color:transparent!important;filter:none!important} [data-bake-keep]::before,[data-bake-keep]::after{display:none!important} [data-bake-inner]{visibility:hidden!important} [data-bake-clear]{color:transparent!important;text-shadow:none!important;-webkit-text-stroke:0!important}'});
    const clip=[r[0]-pad,r[1]-pad,r[2]+pad*2,r[3]+pad*2];
    await shot(name,clip,true);
    await page.evaluate(()=>{for(const x of document.querySelectorAll('[data-bake-hide],[data-bake-keep],[data-bake-inner],[data-bake-clear]')){delete x.dataset.bakeHide;delete x.dataset.bakeKeep;delete x.dataset.bakeInner;delete x.dataset.bakeClear;}});
    return clip;
  }
  module.exports={};
  const jobs=require('./bake-jobs.cjs');
  for(const job of jobs)await job({page,load,click,hide,show,rect,rects,text,shot,sprite,layout,save:{scoopLevel1}});
  fs.writeFileSync(path.join(ROOT,'MiniGame/js/layout.js'),'// Baked from the web game by tools/minigame/bake.cjs. Do not edit by hand.\nmodule.exports='+JSON.stringify(layout)+';\n');
  await browser.close();
})();
