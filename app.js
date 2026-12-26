(function () {
  'use strict';
  var M = window.Mizu, D = window.MizuData, y = M && M.yen, $ = function (id) { return document.getElementById(id); }, sent = {}, timer;
  function ev(n, p) { if (window.gtag) window.gtag('event', n, p); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function num(id, min, max) { var i = $(id), t = i.value; if (i.validity.badInput) return NaN; if (t === '') return null; var n = +t; return isNaN(n) || n < min || n > max ? NaN : n; }
  function clear(ids) { $('err').hidden = true; ids.forEach(function (i) { $(i).removeAttribute('aria-invalid'); if ($(i + 'h')) $(i).setAttribute('aria-describedby', i + 'h'); else $(i).removeAttribute('aria-describedby'); }); if ($('quitw')) $('quitw').hidden = false; }
  function fail(msg, id) {
    var i = $(id), d = i.closest('details'); if (d) d.open = true;
    i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'err' + ($(id + 'h') ? ' ' + id + 'h' : '')); if ($('quitw')) $('quitw').hidden = true; $('err').textContent = msg; $('err').hidden = false; $('out').hidden = true; $('st').textContent = ''; return id;
  }
  /* 送信(ボタン)と変更の両方で計算する。calc()は、直す欄があればそのidを返す */
  function wire(f, calc, count) {
    f.addEventListener('submit', function (e) {
      e.preventDefault(); clearTimeout(timer); setTimeout(function () { clearTimeout(later); wait = false; }, 0); clearTimeout(later); wait = false;
      var bad = calc(true); if (bad) { $(bad).focus(); return; }
      count(); $('st').textContent = ''; $('rt').focus({ preventScroll: true });
      if (window.matchMedia('(max-width:860px)').matches) $('res').scrollIntoView();
    });
    /* 欄を直してすぐ結果の中を押すと、押している途中で行が作り直されてクリックが消える。押し終わってから計算する */
    var down = false, wait = false, later;
    function redo() { later = setTimeout(function () { if (!calc(false)) timer = setTimeout(count, 2000); }, 0); }
    f.addEventListener('change', function () { clearTimeout(timer); if (down) wait = true; else redo(); });
    document.addEventListener('pointerdown', function () { down = true; }, true);
    ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { down = false; if (wait) { wait = false; redo(); } }, true); });
    calc(true);
    window.addEventListener('pageshow', function () { setTimeout(function () { calc(true); }, 0); });   // 「戻る」で欄が復元された後に合わせる
  }
  function once(name, type) { if (type && !sent[type]) { sent[type] = 1; ev(name, { type: type }); } }

  /* ---- トップ: 総額 ---- */
  if ($('f')) (function () {
    var f = $('f'), IDS = ['liter', 'box', 'pot', 'cart'], opened = {}, kind = '';
    Array.prototype.forEach.call(f.elements.who, function (r) { r.addEventListener('change', function () { $('liter').value = r.value; }); });
    function sync() { var v = $('liter').value; Array.prototype.forEach.call(f.elements.who, function (r) { r.checked = r.value === v; }); }
    $('liter').addEventListener('input', sync);

    var PART = [['water', 'w', '水代'], ['server', 's', 'サーバー代・サポート料'], ['elec', 'e', '電気代'], ['init', 'i', '最初の手数料・本体'], ['pause', 'p', '休止の手数料'], ['fee', 'k', '解約金']];
    function parts(r, m, isPot) {
      var t = el('table', 'bd'), b = el('tbody');
      PART.forEach(function (p) { if (!r[p[0]]) return; var tr = el('tr'), h = el('th', '', isPot && p[0] === 'water' ? 'カートリッジ ' + r.n + '個' : p[2]); h.scope = 'row'; tr.appendChild(h); tr.appendChild(el('td', '', y(r[p[0]]))); b.appendChild(tr); });
      t.appendChild(b); return t;
    }
    function card(x, L, m, max) {
      var c = el('li', x.best ? 'row' : 'row no'), h = el('div', 'rh'), r = x.best || x.other, co = x.best && D.companies[x.co], p = x.best && r.p;
      var name = co ? co.name : x.co === 'pet' ? 'ペットボトル(2L×6本の箱)' : '浄水ポット';
      h.appendChild(el('h3', '', name)); h.appendChild(el('span', 'yen', y(x.total))); c.appendChild(h);
      c.appendChild(el('p', 'plan', (p ? p.water + '・' + p.name : x.co === 'pet' ? 'サーバーなし・仮の値段で計算' : 'サーバーなし・水道水をこす・仮の値段で計算') + ' / 1か月あたり ' + y(x.total / m)));
      var bar = el('div', 'bar'); bar.setAttribute('aria-hidden', 'true');
      PART.forEach(function (q) { if (r[q[0]]) { var i = el('i', q[1]); i.style.width = r[q[0]] / max * 100 + '%'; bar.appendChild(i); } }); c.appendChild(bar);
      if (p) {
        var free = M.freeMonth(p, L, r.g, m), t;
        if (!p.fees.length) t = '解約金: このプランは0円';
        else if (r.fee) t = 'この時点の解約金: ' + y(r.fee) + (r.shortSets ? '(' + M.term(p.term) + 'はたっていますが、水を買った回数が' + r.sets + '回で、条件の' + p.minSets + '回に足りないため。規約をこう読んだ計算で、会社には未確認)' : '') + (p.renew ? '。0円でやめられるのは、次の満了(' + M.term(free) + ')の前30日の間' : p.minSets ? '。この量だと0円になるのは' + M.term(free) + 'から' : '。' + M.term(free) + '使えば0円') + (p.minSets && !r.shortSets ? '(' + M.term(p.term) + 'と購入' + p.minSets + '回の両方が要ると読んだ計算。会社には未確認)' : '');
        else t = 'この時点の解約金: 0円' + (p.renew ? '(満了日の前30日の間に申し出た時。過ぎると自動で更新)' : '');
        c.appendChild(el('p', r.fee ? 'hot' : '', t));
        if (p.type === 'bottle') c.appendChild(el('p', '', '受け取り: 2本ずつ、' + M.every(r.gap) + (r.pause ? '(2回目から毎回、休止の手数料がかかる)' : '') + (r.left ? '。飲み切れずに余る水 約' + r.left + 'L' : '')));
        var u = M.usual(p, L, m); if (u) c.appendChild(el('p', '', '通常の配送は長くて' + p.cycle + '日ごと。上の間隔にするには、そのつど休止の手続きが要ります。手続きせずに受け取り続けると総額' + y(u.total) + '、余る水は約' + u.left + 'L'));
        if (p.type === 'order') c.appendChild(el('p', '', '受け取り: ' + r.sets + '本' + (r.low === 'pay' ? '。3か月で6本に届かないので、サーバーのレンタル料(月1,100円)を入れています' : r.low === 'buy' ? '。レンタル料がかからない月2本まで買った時の額。飲み切れずに余る水 約' + r.left + 'L' : '')));
      }
      var d = el('details'); d.open = !!opened[x.co]; d.setAttribute('data-k', x.co);
      d.appendChild(el('summary', '', p ? '内訳と、ほかのプラン' : '内訳を見る')); d.appendChild(parts(r, m, x.co === 'pot'));
      if (p && x.others.length) {
        var ul = el('ul', 'oth'); x.others.forEach(function (o) { ul.appendChild(el('li', '', o.p.name + ': ' + y(o.total) + (o.fee ? '(うち解約金 ' + y(o.fee) + ')' : ''))); }); d.appendChild(ul);
      }
      c.appendChild(d);
      if (co) { var a = el('a', 'off', co.name + 'の公式の料金ページ'); a.href = co.url; a.rel = 'noopener'; a.setAttribute('data-o', ''); c.appendChild(a); }
      return c;
    }
    function calc(byBtn) {
      clear(IDS); sync();
      var L = num('liter', 4, 120), box = num('box', 100, 10000), pot = num('pot', 0, 30000), cart = num('cart', 100, 10000), m = +$('months').value;
      if (L === null || isNaN(L)) return fail('1か月に飲む量は、4〜120の数字で入れてください。', 'liter');
      if (box === null || isNaN(box)) return fail('ペットボトル1箱の値段は、100〜10,000の数字で入れてください。', 'box');
      if (pot === null || isNaN(pot)) return fail('浄水ポットの値段は、0〜30,000の数字で入れてください。', 'pot');
      if (cart === null || isNaN(cart)) return fail('カートリッジの値段は、100〜10,000の数字で入れてください。', 'cart');
      var rows = M.run(L, m, { petBox: box, pot: pot, cartridge: cart }), max = rows[rows.length - 1].total;
      var pet = rows.filter(function (r) { return r.co === 'pet'; })[0], sv = rows.filter(function (r) { return r.best; }), top = sv[0], df = top.total - pet.total;
      var nf = top.best.fee ? M.noFee(L, m) : null;
      $('sum').textContent = '月' + L + 'Lを' + M.term(m) + '使ってやめる場合、サーバー6社の中で一番低いのは' + D.companies[top.co].name + '(' + M.short(top.best.p) + ')の' + y(top.total) + (top.best.fee ? '。ただし、解約金' + y(top.best.fee) + 'を払ってやめる額です' : '') + '。' + (top.best.p.cycle && M.usual(top.best.p, L, m) ? 'そのつど休止の手続きをして、配送の間隔を延ばす前提です。' : '') + (nf ? '解約金なしでやめられる中では、' + D.companies[nf.p.co].name + '(' + M.short(nf.p) + ')の' + y(nf.total) + 'が一番低くなります。' : '');
      $('vs').textContent = '同じ量をペットボトルで買うと' + y(pet.total) + '。' + D.companies[top.co].name + 'のほうが' + (df > 0 ? y(df) + '高い計算です。' : df < 0 ? y(-df) + '低い計算です。' : '高くも低くもない計算です。');
      var ol = $('rows'); Array.prototype.forEach.call(ol.querySelectorAll('details'), function (d) { opened[d.getAttribute('data-k')] = d.open; }); ol.textContent = ''; rows.forEach(function (r) { ol.appendChild(card(r, L, m, max)); });
      var tb = $('quit'); tb.textContent = '';
      sv.forEach(function (r) {
        var tr = el('tr'), h = el('th', '', D.companies[r.co].name); h.scope = 'row'; h.appendChild(el('small', '', r.best.p.name)); tr.appendChild(h);
        [6, 12, 24, 36, 60].forEach(function (k) { var q = M.plan(r.best.p, L, k), td = el('td', q.fee ? 'n hot' : 'n'), s = el('span', 'v', y(q.total)); td.setAttribute('data-l', M.term(k) + 'でやめる'); s.appendChild(el('small', q.fee ? 'f' : '', '解約金 ' + y(q.fee))); td.appendChild(s); tr.appendChild(td); });
        tb.appendChild(tr);
      });
      $('quitcap').textContent = '月' + L + 'Lの場合。上の結果に出ているプランを、途中でやめた時の総額です。クリクラの3年・5年プランの解約金0円は、満了日の前30日の間に申し出た時の額です。';
      $('out').hidden = false; if (!byBtn) $('st').textContent = '計算し直しました。' + $('sum').textContent;
      kind = (L < 18 ? 'under18L' : L <= 30 ? '18-30L' : 'over30L') + '_' + m + 'm'; return '';
    }
    wire(f, calc, function () { once('calc_run', kind); });
  })();

  /* ---- 解約: 今やめるか待つか ---- */
  if ($('k')) (function () {
    var IDS = ['now', 'pay', 'after', 'wait', 'later', 'slow', 'back'], kind = '';
    var NAME = { now: '今やめたら払う額', pay: '今の1か月の支払い', after: 'やめた後の1か月の水代', wait: '待つ月数', later: 'その時の解約金', slow: '休みながら使う時の1か月の支払い', back: '乗り換え先から戻る額' };
    function calc(byBtn) {
      clear(IDS); var v = {}, i, id, n;
      for (i = 0; i < IDS.length; i++) {
        id = IDS[i]; n = num(id, id === 'wait' ? 1 : 0, id === 'wait' ? 72 : 300000);
        if (isNaN(n) || (id === 'wait' && n % 1)) return fail(NAME[id] + 'は、' + (id === 'wait' ? '1〜72の整数' : '0〜300,000の数字') + 'で入れてください。', id);
        if (n === null && id !== 'slow' && id !== 'back') return fail(NAME[id] + 'を入れてください。' + (id === 'after' ? '水道水だけなら0です。' : id === 'later' ? '解約金がなくなるなら0です。' : ''), id);
        v[id] = n;
      }
      var r = M.wait({ now: v.now, back: v.back || 0, pay: v.pay, after: v.after, m: v.wait, later: v.later, slow: v.slow });
      var list = [['今やめる', r.now, '解約の時に' + y(Math.max(0, v.now - (v.back || 0))) + '、その後' + v.wait + 'か月の水代が' + y(v.after * v.wait)], [v.wait + 'か月待ってやめる', r.wait, '今の支払いが' + v.wait + 'か月で' + y(v.pay * v.wait) + '、解約金が' + y(v.later)]];
      if (r.slow !== null) list.push(['休みながら' + v.wait + 'か月待つ', r.slow, '支払いが' + v.wait + 'か月で' + y(v.slow * v.wait) + '、解約金が' + y(v.later)]);
      list.sort(function (a, b) { return a[1] - b[1]; });
      var df = list[1][1] - list[0][1];
      $('sum').textContent = '入力した額では、' + v.wait + 'か月後までの合計は「' + list[0][0] + '」が' + (df ? '一番低く、次の「' + list[1][0] + '」との差は' + y(df) + 'です。' : '「' + list[1][0] + '」と同じ額です。');
      var ol = $('rows'); ol.textContent = ''; var max = list[list.length - 1][1] || 1;
      list.forEach(function (x) { var c = el('li', 'row'), h = el('div', 'rh'), b = el('div', 'bar'), q = el('i', 'w'); h.appendChild(el('h3', '', x[0])); h.appendChild(el('span', 'yen', y(x[1]))); c.appendChild(h); q.style.width = x[1] / max * 100 + '%'; b.setAttribute('aria-hidden', 'true'); b.appendChild(q); c.appendChild(b); c.appendChild(el('p', '', x[2])); ol.appendChild(c); });
      $('even').textContent = r.even !== null ? (r.even < 1 ? '解約金の差が小さいので、1か月でも待つと「今やめる」より合計が増えます。' : '「今やめる」と「' + v.wait + 'か月待つ」の分かれ目は、約' + (Math.round(r.even * 10) / 10) + 'か月です。解約金が' + y(v.later) + 'になるまでがこれより短ければ待つほうが、長ければ今やめるほうが、合計は低くなります。') : r.always === 'wait' ? '今の支払いが、やめた後の水代と同じか低いので、待っても合計は増えません。' : r.always === 'now' ? '待っても解約金の負担が減らないので、待つ月数を変えても「今やめる」の合計を下回りません。' : '';
      $('out').hidden = false; if (!byBtn) $('st').textContent = '計算し直しました。' + $('sum').textContent;
      kind = list[0][0] === '今やめる' ? 'now' : list[0][0].indexOf('休み') === 0 ? 'slow' : 'wait'; return '';
    }
    wire($('k'), calc, function () { once('kaiyaku_run', kind); });
  })();
})();
