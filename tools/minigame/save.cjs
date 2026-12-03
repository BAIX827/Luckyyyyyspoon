// Builds saves that put the web game in a given state, for baking art out of it.
const C=require('../../Game/core.js');
const all=[...Array(24).keys()];
function scoopLevel1(stage){
  let s=C.initial();s.seenIntro=true;
  for(const k of ['first-order','hold',...C.deliveries.map(d=>'goods-'+d.kind)])s.learned[k]=true;
  s=C.step(s,'start-scoop-level',1,()=>.4);
  s.active.stockKinds=all.slice();
  if(stage!=='scoop'){s=C.step(s,'scoop',null,(()=>{let i=0;return()=>((i++*7)%24)/24+.001})());}
  if(stage==='shelf'){s=C.step(s,'pour');}
  return s;
}
module.exports={scoopLevel1};
if(require.main===module)console.log(JSON.stringify(scoopLevel1(process.argv[2]||'scoop')).slice(0,300));
module.exports.fresh=function(){const s=C.initial();s.seenIntro=true;return s;};
module.exports.packed=function(stage){
  const C=require('../../Game/core.js');
  let s=module.exports.scoopLevel1('shelf');
  s.active.bags.forEach((b,i)=>{
    s=C.step(s,'station-card',i);s=C.step(s,'station-browse',{kind:b.kind,variant:0});
    for(let q=0;q<b.quantity;q++)s=C.step(s,'add-piece',{kind:b.kind,color:b.color,variant:0});
  });
  if(stage==='seal'){s=C.step(s,'station-pack');s=C.step(s,'wrap');s=C.step(s,'photo');}
  return s;
};
