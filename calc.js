/* 計算。画面(app.js)とbuild(表)の両方で使う。料金は data.js */
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.MizuData;
  var DAY = 365.25 / 12;                                  // 1か月の平均日数
  function up(x) { return Math.ceil(x - 1e-9); }

  function elec(p) { return p.elec[1] ? Math.round(p.elec[0] / p.elec[1] * D.kWh) : p.elec[0]; }   // 1か月の電気代を同じ単価にそろえる

  /* m か月使い終わった時点でやめる時の解約金。sets=それまでに買った回数 */
  function fee(p, m, sets) {
    var t = p.fees, i, v = 0, r = m;
    if (p.renew && m >= p.term) { t = p.renew; r = m % p.term; if (!r) return 0; }   // 満了日ちょうど(更新の時期)は0円
    for (i = 0; i < t.length; i++) if (r < t[i][0]) { v = t[i][1]; break; }
    if (!v && p.minSets && sets < p.minSets) v = p.fees[p.fees.length - 1][1];       // 年数を満たしても、購入回数が足りない
    return v;
  }

  /* 2本セットの受け取り方の候補。飲み切る間隔が8週を超える時は、8週で受け取って余らせるか、休止の手数料を払って延ばすか(16週まで) */
  function gaps(p, L) {
    var need = p.setL / L * DAY;
    if (need <= 56) return [{ days: need, fee: 0 }];
    return [{ days: 56, fee: 0 }].concat(need >= 60 ? { days: Math.min(need, 84), fee: 880 } : [], need >= 90 ? { days: Math.min(need, 112), fee: 1760 } : []);
  }

  /* L: 1か月に飲む量, m: 使う月数(その時点で解約する) */
  function plan(p, L, m) {
    if (p.type !== 'bottle') return calc(p, L, m);
    return gaps(p, L).map(function (g) { return calc(p, L, m, g); }).reduce(function (a, b) { return b.total < a.total ? b : a; });   // 解約金まで足して一番低い受け取り方
  }
  /* 休止の手続きをせず、通常の一番長い間隔で受け取り続けた時。飲む量がその間隔に足りている時は null */
  function usual(p, L, m) { return p.cycle && p.setL / L * DAY > p.cycle + 5 ? calc(p, L, m, { days: p.cycle, fee: 0 }) : null; }
  function calc(p, L, m, g) {
    var r = { p: p, water: 0, server: p.monthly * m, elec: elec(p) * m, init: p.init, pause: 0, bought: 0, sets: 0, gap: 0, low: '' };
    if (p.type === 'bottle') {
      var n = up(m * DAY / g.days);
      r.sets = n; r.bought = n * p.setL; r.water = n * p.set; r.pause = (n - 1) * g.fee; r.gap = g.days; r.g = g;
    } else if (p.type === 'order') {
      var b = up(m * L / p.setL); r.server = p.monthly * Math.max(0, m - 1);          // サポート料は契約の翌月から
      if (L < 24) {                                                                    // 3か月で6本未満: レンタル料を払うか、月2本まで買い足すか
        var a = b * p.set + p.lowUse * m, c = 2 * m * p.set;
        if (c < a) { b = 2 * m; r.low = 'buy'; } else { r.server += p.lowUse * m; r.low = 'pay'; }
      }
      r.sets = b; r.bought = b * p.setL; r.water = b * p.set;
    }
    r.left = p.type === 'flat' ? 0 : Math.max(0, Math.round(r.bought - L * m));
    r.fee = fee(p, m, r.sets);
    r.shortSets = !!(p.minSets && m >= p.term && r.sets < p.minSets);
    r.total = r.water + r.server + r.elec + r.init + r.pause + r.fee;
    return r;
  }
  /* 解約金が0円になる最初の月(図と同じ、一番低い受け取り方で)。更新のある契約は、m より後の次の満了の月 */
  function freeMonth(p, L, m) {
    if (!p.fees.length) return 0;
    if (p.renew) return Math.max(1, Math.ceil((m || 1) / p.term)) * p.term;
    for (var k = p.term; k <= 900; k++) if (!plan(p, L, k).fee) return k;
    return null;
  }

  function pet(L, m, box) { var n = up(m * L / 12); return { water: n * box, total: n * box, n: n }; }
  function pot(L, m, body, cart) { var n = up(Math.max(m * L / 150, m * DAY / 28)); return { water: n * cart, init: body, total: body + n * cart, n: n }; }

  /* 会社ごとに、この条件で一番低いプランを1つ選び、総額の低い順に並べる */
  function run(L, m, o) {
    o = o || D.other;
    var by = {}, rows;
    D.plans.forEach(function (p) { (by[p.co] = by[p.co] || []).push(plan(p, L, m)); });
    rows = Object.keys(by).map(function (k) {
      var l = by[k].sort(function (a, b) { return a.total - b.total; });
      return { co: k, best: l[0], others: l.slice(1), total: l[0].total };
    });
    var a = pet(L, m, o.petBox), b = pot(L, m, o.pot, o.cartridge);
    rows.push({ co: 'pet', other: a, total: a.total }, { co: 'pot', other: b, total: b.total });
    return rows.sort(function (x, y) { return x.total - y.total; });
  }

  /* サーバー6社の中で、やめる時の解約金が0円の物に限った時の一番低いプラン */
  function noFee(L, m) { return D.plans.map(function (p) { return plan(p, L, m); }).filter(function (r) { return !r.fee; }).sort(function (a, b) { return a.total - b.total; })[0] || null; }
  function short(p) { return p.name.replace(/・amadanaスタンダード|・クリクラFit|ピュアライフS\(卓上\)・/g, ''); }

  /* 今やめる/待つ/休みながら待つ。D か月後までの合計で比べる。
     v: now=今やめたら払う額, back=戻る額, pay=今の1か月, after=やめた後の1か月, m=待つ月数, later=その時の解約金, slow=休みながらの1か月(なければnull) */
  function wait(v) {
    var now = Math.max(0, v.now - (v.back || 0)) + v.after * v.m, w = v.pay * v.m + v.later;
    var r = { now: now, wait: w, slow: v.slow === null || v.slow === undefined ? null : v.slow * v.m + v.later };
    var d = v.pay - v.after, gain = Math.max(0, v.now - (v.back || 0)) - v.later;
    r.even = d > 0 && gain > 0 ? gain / d : null;         // 待つ月数がこれより短ければ、待つほうが少ない
    r.always = d <= 0 && gain >= 0 ? 'wait' : d >= 0 && gain <= 0 ? 'now' : '';   // 月数によらず決まる時
    return r;
  }
  function yen(n) { return Math.round(n).toLocaleString('ja-JP') + '円'; }
  function term(m) { return m % 12 ? (m < 12 ? '' : Math.floor(m / 12) + '年') + m % 12 + 'か月' : m / 12 + '年'; }
  function every(days) { return days < 13.5 ? '約' + Math.round(days) + '日に1回' : '約' + (Math.round(days / 7 * 2) / 2) + '週に1回'; }
  /* A8の「自由テキスト」素材の発行コード。文のほかは一字も変えない(属性を足さない。計測画像も必ず一緒に出す)。目印のdata-adや見た目は外側の.adに付ける */
  function a8(k) { var c = D.companies[k]; return c.ad ? '<a href="' + c.ad + '" rel="nofollow">' + c.name + 'の公式サイトへ</a>\n<img border="0" width="1" height="1" src="' + c.px + '" alt="">' : ''; }
  var api = { data: D, plan: plan, fee: fee, elec: elec, gaps: gaps, usual: usual, freeMonth: freeMonth, pet: pet, pot: pot, run: run, wait: wait, noFee: noFee, short: short, yen: yen, term: term, every: every, a8: a8 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Mizu = api;
})(this);
