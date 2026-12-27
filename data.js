/* 料金と条件はこのファイルだけに書く。金額は税込(解約金は不課税の会社もある)。
   直したら: node build/build.mjs → node test/calc.test.cjs → node test/ui.test.cjs。確認の手順は「料金の確認手順.md」
   type: bottle=2本セットを定期配送 / order=1本から都度注文 / flat=定額の浄水型
   elec: [会社が出している1か月の目安, その計算の単価(円/kWh。書いていない会社は0)]。kWh: の31円にそろえて計算する
   fees: [[この月数より前にやめる, 解約金], ...]  minSets: 解約金が0円になるのに要る購入回数(1セットを1回と数える)
   cycle: 休止の手続きをしない時の、一番長い配送の間隔(日) */
(function (root) {
  'use strict';
  var D = {
    checked: '2026-12-27',
    kWh: 31,
    companies: {
      oken: { name: 'オーケンウォーター', url: 'https://www.o-ken.com/plan/', ad: 'https://px.a8.net/svt/ejp?a8mat=4BJ0PM+K8XIQ+1LOO+5Z6WY', px: 'https://www18.a8.net/0.gif?a8mat=4BJ0PM+K8XIQ+1LOO+5Z6WY' },
      premium: { name: 'プレミアムウォーター', url: 'https://premium-water.net/price/', ad: 'https://px.a8.net/svt/ejp?a8mat=4BJ0PM+3R5L9U+2NB4+6EER6', px: 'https://www12.a8.net/0.gif?a8mat=4BJ0PM+3R5L9U+2NB4+6EER6' },
      cosmo: { name: 'コスモウォーター', url: 'https://www.cosmowater.com/fee/price/' },
      crecla: { name: 'クリクラ', url: 'https://www.crecla.jp/price/' },
      every: { name: 'エブリィフレシャス', url: 'https://every.frecious.jp/price/', ad: 'https://px.a8.net/svt/ejp?a8mat=4BJ0PN+11II2A+2B8Y+15PEXE', px: 'https://www12.a8.net/0.gif?a8mat=4BJ0PN+11II2A+2B8Y+15PEXE' },
      stand: { name: 'ウォータースタンド', url: 'https://waterstand.jp/products/purelife-s.html' }
    },
    plans: [
      { id: 'oken-n3', co: 'oken', name: '天然水おトクプラン(3年)', water: '天然水', type: 'bottle', cycle: 28, setL: 24, set: 3950, init: 0, monthly: 0, elec: [474, 27], term: 36, minSets: 36, fees: [[36, 16500]] },
      { id: 'oken-n2', co: 'oken', name: '天然水基本プラン(2年)', water: '天然水', type: 'bottle', cycle: 28, setL: 24, set: 4246, init: 0, monthly: 0, elec: [474, 27], term: 24, minSets: 24, fees: [[24, 16500]] },
      { id: 'oken-r5', co: 'oken', name: 'RO水おトクプラン(5年)', water: 'RO水', type: 'bottle', cycle: 20, setL: 24, set: 2696, init: 0, monthly: 0, elec: [474, 27], term: 60, minSets: 90, fees: [[60, 16500]] },
      { id: 'oken-r2', co: 'oken', name: 'RO水基本プラン(2年)', water: 'RO水', type: 'bottle', cycle: 20, setL: 24, set: 3370, init: 0, monthly: 0, elec: [474, 27], term: 24, minSets: 36, fees: [[24, 16500]] },
      { id: 'pre-5', co: 'premium', name: 'もっとPREMIUM(5年)・amadanaスタンダード', water: '天然水', type: 'bottle', cycle: 28, setL: 25, set: 4082, init: 3300, monthly: 0, elec: [1060, 27], term: 60, fees: [[12, 45000], [24, 35000], [36, 25000], [48, 15000], [60, 5000]] },
      { id: 'pre-3', co: 'premium', name: 'ずっとPREMIUM(3年)・amadanaスタンダード', water: '天然水', type: 'bottle', cycle: 28, setL: 25, set: 4190, init: 3300, monthly: 0, elec: [1060, 27], term: 36, fees: [[36, 25000]] },
      { id: 'cos-3', co: 'cosmo', name: 'smartプラスNext(3年)', water: '天然水', type: 'bottle', cycle: 28, setL: 24, set: 4320, init: 2200, monthly: 0, elec: [384, 29.8], term: 36, fees: [[36, 33000]] },
      { id: 'cos-2', co: 'cosmo', name: 'smartプラス(2年)', water: '天然水', type: 'bottle', cycle: 28, setL: 24, set: 4320, init: 0, monthly: 0, elec: [709, 29.8], term: 24, fees: [[24, 33000]] },
      { id: 'cre-0', co: 'crecla', name: 'ベーシックプラン(期間なし)・クリクラFit', water: 'RO水', type: 'order', setL: 12, set: 1750, init: 0, monthly: 460, lowUse: 1100, elec: [1252, 31], term: 0, fees: [] },
      { id: 'cre-3', co: 'crecla', name: 'お得スタートプラン(3年)・クリクラFit', water: 'RO水', type: 'order', setL: 12, set: 1670, init: 0, monthly: 460, lowUse: 1100, elec: [1252, 31], term: 36, fees: [[12, 12500], [24, 10000], [36, 8000]], renew: [[12, 6500], [24, 5000], [36, 4000]] },
      { id: 'cre-5', co: 'crecla', name: '超お得プラン(5年)・クリクラFit', water: 'RO水', type: 'order', setL: 12, set: 1620, init: 0, monthly: 460, lowUse: 1100, elec: [1252, 31], term: 60, fees: [[12, 17000], [24, 15000], [36, 12500], [48, 10000], [60, 8000]], renew: [[12, 8500], [24, 7500], [36, 6500], [48, 5000], [60, 4000]] },
      { id: 'eve-l', co: 'every', name: 'lite(床置き)', water: '浄水(水道水)', type: 'flat', init: 0, monthly: 2750, elec: [623, 0], term: 36, fees: [[36, 40000]] },
      { id: 'eve-m', co: 'every', name: 'mini(卓上)', water: '浄水(水道水)', type: 'flat', init: 0, monthly: 3300, elec: [453, 0], term: 36, fees: [[36, 40000]] },
      { id: 'sta-0', co: 'stand', name: 'ピュアライフS(卓上)・縛りなし', water: '浄水(水道水)', type: 'flat', init: 0, monthly: 2970, elec: [446, 27], term: 0, fees: [] },
      { id: 'sta-3', co: 'stand', name: 'ピュアライフS(卓上)・3年プラン', water: '浄水(水道水)', type: 'flat', init: 0, monthly: 2750, elec: [446, 27], term: 36, fees: [[12, 40000], [36, 20000]] },
      { id: 'sta-5', co: 'stand', name: 'ピュアライフS(卓上)・5年プラン', water: '浄水(水道水)', type: 'flat', init: 0, monthly: 2530, elec: [446, 27], term: 60, fees: [[12, 40000], [36, 20000], [60, 10000]] }
    ],
    /* 店で値段が違うので仮の額。画面で書き換えられる */
    other: { petBox: 1000, pot: 3000, cartridge: 1200 }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.MizuData = D;
})(this);
