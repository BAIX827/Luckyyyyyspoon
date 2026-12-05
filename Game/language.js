'use strict';

// Keep saved customer names, shelf addresses and product IDs in their original
// form. Only rendered text and accessible labels are localised.
(() => {
  const preferred = window.luckyAppLanguage || (navigator.languages || [navigator.language])
    .find(language => /^(en|zh)(-|$)/i.test(language)) || 'en';
  const chinese = /^zh/i.test(preferred);
  document.documentElement.lang = chinese ? 'zh-Hans' : 'en';
  if (chinese) return;

  const words = window.LuckyEnglish;
  const keys = Object.keys(words).sort((a, b) => b.length - a.length);
  const terms = new RegExp(keys.join('|'), 'gu');
  const digits = '零一二三四五六七八九';
  function levelNumber(value) {
    if (value === '一百') return 100;
    if (!value.includes('十')) return digits.indexOf(value);
    const [tens, ones] = value.split('十');
    return (tens ? digits.indexOf(tens) : 1) * 10 + (ones ? digits.indexOf(ones) : 0);
  }
  const counters = /([0-9])\s*[只支本张个条件块卷枚面把](?=[。，、]|$)/g;
  function translate(source) {
    if (!/[\u3400-\u9fff]/.test(source)) return source;
    const trimmed = source.trim();
    if (Object.hasOwn(words, trimmed)) return source.replace(trimmed, () => words[trimmed]);
    const result = source
      .replace(/第([一二三四五六七八九十百]+)关后解锁/g, (_, n) => 'Complete level ' + levelNumber(n) + ' to unlock')
      .replace(/第([一二三四五六七八九十百]+)关/g, (_, n) => 'Level ' + levelNumber(n))
      .replace(/第\s*(\d+)\s*章/g, 'Chapter $1')
      .replace(/舀第\s*(\d+)\s*勺/g, 'Scoop $1')
      .replace(/第\s*(\d+)\s*关到样/g, 'Sample at level $1')
      .replace(/寄出第\s*(\d+)\s*关订单后到样/g, 'Sample after level $1')
      .replace(/寄出关卡册第\s*(\d+)\s*单后到货。/g, 'Ships after level $1.')
      .replace(/放到第\s*(\d+)\s*格/g, 'Place in slot $1')
      .replace(/第\s*(\d+)\s*(格|袋|关)/g, (_, n, unit) => ({格:'Slot',袋:'Bag',关:'Level'}[unit]) + ' ' + n)
      .replace(/拆(\d+)号袋/g, 'Open bag $1')
      .replace(/(\d+)\s*号袋/g, 'Bag $1')
      .replace(/(\d+)\s*(?:满勺|勺)/g, (_, n) => n + (n === '1' ? ' scoop' : ' scoops'))
      .replace(counters, '$1')
      .replace(terms, term => ' ' + words[term] + ' ')
      .replace(/，/g, ', ').replace(/。/g, '. ').replace(/：/g, ': ')
      .replace(/\s+([,.:!?%’]|'s\b)/g, '$1').replace(/([“])\s+|\s+([”])/g, '$1$2')
      .replace(/\s+/g, ' ').trim();
    return (source.startsWith(' ') ? ' ' : '') + result + (source.endsWith(' ') ? ' ' : '');
  }

  const labels = ['aria-label', 'alt', 'title'];
  function localiseLabel(el, name) {
    const value = el.getAttribute(name);
    if (!value) return;
    const translated = name === 'aria-label' && value === '关闭' ? 'Close' : translate(value);
    if (translated !== value) el.setAttribute(name, translated);
  }
  // The compact packing slip has room for the colour itself; the full
  // shade names still appear in the order and the collection.
  const slipColours = {
    '草莓粉':'Pink', '海盐蓝':'Blue', '葡萄紫':'Purple',
    '柠檬黄':'Yellow', '薄荷绿':'Green', '蜜橘橙':'Orange'
  };
  function translateNode(node) {
    const label = node.data.trim();
    const parent = node.parentElement;
    if (parent?.matches('.scoop-preference') && Object.hasOwn(slipColours, label)) {
      return slipColours[label];
    }
    if (label === '满勺' && parent?.matches('small')) {
      const count = parent.previousSibling?.textContent.trim();
      return node.data.replace(label, count === '1' ? 'scoop' : 'scoops');
    }
    return translate(node.data);
  }
  function localise(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const translated = translateNode(node);
      if (translated !== node.data) node.data = translated;
    } else if (node.nodeType === Node.ELEMENT_NODE && !node.matches('script,style,svg')) {
      for (const label of labels) localiseLabel(node, label);
      node.childNodes.forEach(localise);
    }
  }
  // Covers both full screen renders and individual stock counters, tutorial
  // captions and purchase notifications updated between renders.
  for (const root of [document.getElementById('game'), document.getElementById('messages')]) {
    localise(root);
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'attributes') localiseLabel(record.target, record.attributeName);
        else if (record.type === 'characterData') localise(record.target);
        else record.addedNodes.forEach(localise);
      }
    }).observe(root, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:labels});
  }
})();
