const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function start(languages, appLanguage) {
  const observers = [];
  const root = {nodeType:1, matches:()=>false, getAttribute:()=>null, childNodes:[]};
  const document = {documentElement:{}, getElementById:()=>root};
  const context = vm.createContext({
    window:{luckyAppLanguage:appLanguage}, navigator:{languages}, document,
    Node:{TEXT_NODE:3, ELEMENT_NODE:1},
    MutationObserver:class { constructor(callback) { observers.push(callback); } observe() {} }
  });
  for (const file of ['english','language']) {
    vm.runInContext(fs.readFileSync(require.resolve('../Game/'+file+'.js'),'utf8'),context);
  }
  function render(data, tag='', previousText='') {
    const text = {nodeType:3, data, parentElement:{
      matches:selector=>selector===tag, previousSibling:{textContent:previousText}
    }};
    for (const callback of observers) callback([{type:'childList',addedNodes:[text]}]);
    return text.data;
  }
  return {render, lang:document.documentElement.lang};
}

test('iOS app language overrides web preferences and unsupported languages fall back to English', () => {
  const zh=start(['en-AU'],'zh-Hans');
  assert.equal(zh.lang,'zh-Hans');
  assert.equal(zh.render('恢复购买'),'恢复购买');
  assert.equal(start(['zh-Hans'],'en').render('恢复购买'),'Restore purchases');
  assert.equal(start(['fr','zh-CN']).lang,'zh-Hans');
  assert.equal(start(['fr']).lang,'en');
});

test('English handles dynamic level numbers, order ownership and narrow receipt labels', () => {
  const {render}=start(['en-AU']);
  assert.equal(render('第二十一关后解锁'),'Complete level 21 to unlock');
  assert.equal(render('阿梨的订单'),"Li's order");
  assert.equal(render('已上架'),'In stock');
  assert.equal(render('第 20 单后到货'),'Arrives after level 20');
  assert.equal(render('草莓粉','.scoop-preference'),'Pink');
  assert.equal(render('草莓粉'),'Strawberry pink');
  assert.equal(render(' 满勺','small','1'),' scoop');
  assert.equal(render(' 满勺','small','2'),' scoops');
});
