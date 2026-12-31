(function () {
  'use strict';
  var M = window.Mizu, D = window.MizuData, y = M && M.yen, $ = function (id) { return document.getElementById(id); }, sent = {}, timer, talk;
  function ev(n, p) { if (window.gtag) window.gtag('event', n, p); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sv(tag, at, text) { var e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; return e; }
  function big(e, n) { e.textContent = Math.round(n).toLocaleString('ja-JP'); e.appendChild(el('small', '', '円')); }
  function num(id, min, max) { var i = $(id), t = i.value; if (i.validity.badInput) return NaN; if (t === '') return null; var n = +t; return isNaN(n) || n < min || n > max ? NaN : n; }
  function clear(ids) { $('err').hidden = true; ids.forEach(function (i) { $(i).removeAttribute('aria-invalid'); if ($(i + 'h')) $(i).setAttribute('aria-describedby', i + 'h'); else $(i).removeAttribute('aria-describedby'); }); }
  function fail(msg, id) {
    var i = $(id), d = i.closest('details'); if (d) d.open = true;
    i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'err' + ($(id + 'h') ? ' ' + id + 'h' : ''));
    $('err').textContent = msg + ($('out').hidden ? '' : ' 下の結果は、直す前の数字のままです。'); $('err').hidden = false; $('out').className = 'old'; $('st').textContent = '';
  }
  function m1(n) { return (Math.round(n / 1000) / 10).toFixed(1); }
  function dm(tag, cls, t) { var e = el(tag, cls); e.setAttribute('data-m', t); return e; }
  function man(n) { return Math.round(n) / 10000 + '万円'; }
  /* check()は{id,msg}か、計算に使う値を返す。打っている途中は、正しい時だけ計算する。直す所の知らせは欄を離れた時 */
  function wire(f, ids, check, draw, count, say) {
    var last = '';
    function run(show, user) {
      var v = check(); if (v.msg) { if (show) { clear(ids); fail(v.msg, v.id); last = ''; } return; }
      var key = JSON.stringify(v), again = key === last && !$('out').hidden; clear(ids); $('out').className = ''; if (again) return; last = key;
      $('out').hidden = false; draw(v);
      if (user) { clearTimeout(timer); timer = setTimeout(count, 2000); clearTimeout(talk); $('st').textContent = ''; if (user !== 'months') talk = setTimeout(function () { $('st').textContent = say && user === 'btn' ? say() : '計算し直しました。' + $('sum').textContent; }, 900); }
    }
    f.addEventListener('submit', function (e) { e.preventDefault(); run(true, 1); });
    f.addEventListener('input', function (e) { run(false, e.target.id || 1); });
    f.addEventListener('change', function (e) { run(true, e.target.id || 1); });
    run(true);
    window.addEventListener('pageshow', function () { setTimeout(function () { last = ''; run(true); }, 0); });   // 「戻る」で欄が復元された後に合わせる
    return run;
  }
  function once(name, type) { if (type && !sent[type]) { sent[type] = 1; ev(name, { type: type }); } }
  function onWidth(e, fn) { var w = 0; function f() { var n = e.clientWidth; if (n && n !== w) { w = n; fn(); } } if (window.ResizeObserver) new ResizeObserver(f).observe(e); else window.addEventListener('resize', f); }

  /* ---- トップ: 総額 ---- */
  if ($('f')) (function () {
    var f = $('f'), IDS = ['liter', 'box', 'pot', 'cart'], END = 72, PAD = 19, opened = {}, kind = '', cur, line = { key: '' }, P = {}, rg = $('months');
    D.plans.forEach(function (p) { P[p.id] = p; });
    Array.prototype.forEach.call(f.elements.who, function (r) { r.addEventListener('input', function () { $('liter').value = r.value; }); });
    function sync() { var v = $('liter').value; Array.prototype.forEach.call(f.elements.who, function (r) { r.checked = r.value === v; }); }

    var PART = [['water', '水代'], ['server', 'サーバー代・サポート料'], ['elec', '電気代'], ['init', '最初の手数料・本体'], ['pause', '休止の手数料'], ['fee', '解約金']];
    function parts(r, isPot) {
      var t = el('table', 'bd'), b = el('tbody');
      PART.forEach(function (p) { if (!r[p[0]]) return; var tr = el('tr'), h = el('th', '', isPot && p[0] === 'water' ? 'カートリッジ ' + r.n + '個' : p[1]); h.scope = 'row'; tr.appendChild(h); tr.appendChild(el('td', '', y(r[p[0]]))); b.appendChild(tr); });
      t.appendChild(b); return t;
    }
    /* 解約金の説明。回数の読み方が未確認な事は、ここに必ず書く */
    function feeText(p, L, r, m) {
      if (!p.fees.length) return 'このプランの解約金は0円';
      var free = M.freeMonth(p, L, m), un = '(' + M.term(p.term) + 'と購入' + p.minSets + '回の両方が要ると読んだ計算。会社には未確認)';
      if (r.fee) return 'この時点の解約金: ' + y(r.fee) + (r.shortSets ? '(' + M.term(p.term) + 'はたっていますが、水を買った回数が' + r.sets + '回で、条件の' + p.minSets + '回に足りないため。規約をこう読んだ計算で、会社には未確認)' : '') + (p.renew ? '。0円でやめられるのは、次の満了(' + M.term(free) + ')の前30日の間' : p.minSets ? '。この量だと0円になるのは' + M.term(free) + 'から' : '。' + M.term(free) + '使えば0円') + (p.minSets && !r.shortSets ? un : '');
      return 'この時点の解約金: 0円' + (p.renew ? '(満了日の前30日の間に申し出た時。過ぎると自動で更新)' : p.minSets ? un : '');
    }
    var shown = {};
    function card(x, L, m, max) {
      var c = el('li', 'row'), d = el('details'), s = el('summary'), r = x.best || x.other, co = x.best && D.companies[x.co], p = x.best && r.p;
      var h = el('h3', '', co ? co.name : x.co === 'pet' ? 'ペットボトル' : '浄水ポット'); h.appendChild(el('small', '', p ? M.short(p) : '仮の値段')); s.appendChild(h); s.appendChild(el('span', 'yen', y(x.total)));
      var fee = r.fee || 0;
      var u = p && M.usual(p, L, m), w = el('span', 'why');
      if (fee) w.appendChild(el('b', '', '解約金' + y(fee) + 'を含む' + (r.shortSets ? '(買った回数が足りない。読み方は会社に未確認)' : '') + '。'));
      if (p && p.renew && !fee) w.appendChild(document.createTextNode('満了日の前30日に申し出た時。'));
      if (u) { w.appendChild(document.createTextNode('毎回、休止の手続きをする前提。')); w.appendChild(el('strong', '', 'しないと' + y(u.total) + '。')); }
      if (w.childNodes.length) s.appendChild(w);
      d.appendChild(s); d.open = !!opened[x.co]; d.setAttribute('data-k', x.co);
      var b = el('div', 'det'); d.appendChild(b); c.appendChild(d);
      b.appendChild(el('p', '', (p ? p.water + '・' + p.name : x.co === 'pet' ? '2L×6本の箱を' + r.n + '箱' : '水道水をこす') + '。1か月あたり' + y(x.total / m)));
      b.appendChild(parts(r, x.co === 'pot'));
      if (p) {
        b.appendChild(el('p', '', feeText(p, L, r, m)));
        if (p.type === 'bottle') b.appendChild(el('p', '', '受け取り: 2本ずつ、' + M.every(r.gap) + (r.pause ? '(2回目から毎回、休止の手数料がかかる)' : '') + (r.left ? '。飲み切れずに余る水 約' + r.left + 'L' : '')));
        if (u) b.appendChild(el('p', '', '通常の配送は長くて' + p.cycle + '日ごと。上の間隔にするには、そのつど休止の手続きが要ります。手続きせずに受け取り続けると総額' + y(u.total) + '、余る水は約' + u.left + 'L'));
        if (p.type === 'order') b.appendChild(el('p', '', '受け取り: ' + r.sets + '本' + (r.low === 'pay' ? '。3か月で6本に届かないので、サーバーのレンタル料(月1,100円)を入れています' : r.low === 'buy' ? '。レンタル料がかからない月2本まで買った時の額。飲み切れずに余る水 約' + r.left + 'L' : '')));
        if (x.others.length) { b.appendChild(el('p', '', 'ほかのプランなら')); var ul = el('ul', 'oth'); x.others.forEach(function (o) { ul.appendChild(el('li', '', o.p.name + ': ' + y(o.total) + (o.fee ? '(うち解約金 ' + y(o.fee) + ')' : ''))); }); b.appendChild(ul); }
        var g = el('button', 'see', 'やめる月の図に出す'); g.type = 'button'; g.addEventListener('click', function () { $('pick').value = p.id; chart(); jump($('fig')); $('pick').focus({ preventScroll: true }); }); b.appendChild(g);
        var a = el('a', 'off', co.name + 'の公式の料金ページ'); a.href = co.url; a.rel = 'noopener'; a.setAttribute('data-o', ''); b.appendChild(a);
        if (co.ad) {                                                                    // 広告(A8)。並び順には使わない。発行コード(リンク+計測の画像)は、行を開いた時に1回だけ作り、描き直しでは同じ物を使い回す
          var see = function () { if (!d.open) return; var q = shown[x.co]; if (!q) { q = shown[x.co] = el('p', 'ad'); q.setAttribute('data-ad', x.co); q.innerHTML = '<b>【PR】</b>' + M.a8(x.co); q.appendChild(el('small', '', '広告のリンクです。先のページの額や割引は、ここの計算と違うことがあります。')); } if (q.parentNode !== b) { b.appendChild(q); if (window.adSeen) window.adSeen(q); } }; d.addEventListener('toggle', see); see();
        }
      }
      return c;
    }

    /* 棚のタンク。8つとも同じ形・同じ目盛り。水位=総額で、下が使った分、上の赤が解約金 */
    var SHORT = { oken: 'オーケン|ウォーター', premium: 'プレミアム|ウォーター', cosmo: 'コスモ|ウォーター', crecla: 'クリクラ', every: 'エブリィ|フレシャス', stand: 'ウォーター|スタンド', pet: 'ペット|ボトル', pot: '浄水|ポット' }, cap = {}, NICE = [5, 10, 15, 20, 30, 40, 50, 60, 80, 100, 150, 200, 300, 500];
    /* 満タンの額は、量と値段が同じなら1か月から6年まで変えない(途中で変えると、額が増えたのに水位が下がる) */
    function full(v) {
      var key = [v.L, v.box, v.pot, v.cart].join(), t = 0;
      if (cap.key !== key) { [1, 6, 12, 23, 24, 25, 36, 48, 59, 60, 71, 72].forEach(function (k) { var r = M.run(v.L, k, { petBox: v.box, pot: v.pot, cartridge: v.cart }); t = Math.max(t, r[r.length - 1].total); }); cap = { key: key, F: (NICE.filter(function (n) { return n * 1e4 >= t; })[0] || Math.ceil(t / 1e6) * 100) * 1e4 }; }
      return cap.F;
    }
    function tanks(rows, v) {
      var F = full(v), ol = $('tanks'), old = {}, lazy = []; Array.prototype.forEach.call(ol.children, function (li) { old[li.getAttribute('data-k')] = li; });
      rows.forEach(function (x, i) {
        var li = old[x.co], b, fee = x.best ? x.best.fee : 0, name = x.best ? D.companies[x.co].name : x.co === 'pet' ? 'ペットボトル' : '浄水ポット';
        if (!li) {
          li = el('li'); li.setAttribute('data-k', x.co); b = el('button', x.best ? 'tk' : 'tk no'); b.type = 'button'; li.appendChild(b);
          b.appendChild(el('b')); var gl = el('span', 'gl ' + (x.best ? 'sv' : x.co)); gl.appendChild(el('i', 'u')); gl.appendChild(el('i', 'f')); b.appendChild(gl); b.appendChild(el('span', 'tap ' + (x.best ? 'sv' : x.co))); var nm = el('span', 'nm'); SHORT[x.co].split('|').forEach(function (t) { nm.appendChild(el('span', '', t)); }); b.appendChild(nm);
          b.addEventListener('click', function () { pickTank(x.co); });
        }
        var u = x.best && M.usual(x.best.p, v.L, v.m); if (u) lazy.push(name + 'は' + y(u.total));
        b = li.firstChild; b.setAttribute('aria-label', name + '、' + y(x.total) + (fee ? '、うち解約金' + y(fee) : '') + (u ? '、毎回休止の手続きをする前提' : '')); b.classList.toggle('fee', !!fee);
        b.querySelector('.u').style.height = Math.min(100, (x.total - fee) / F * 100) + '%'; b.querySelector('.f').style.height = Math.min(100, fee / F * 100) + '%'; b.firstChild.textContent = m1(x.total); b.firstChild.appendChild(el('small', '', '万円' + (u ? '※' : '')));
        if (ol.children[i] !== li) { var on = document.activeElement === b; ol.insertBefore(li, ol.children[i] || null); if (on) b.focus({ preventScroll: true }); }
      });
      $('full').textContent = '満タン=' + F / 1e4 + '万円'; $('lazy').hidden = !lazy.length; $('lazy').textContent = lazy.length ? '※毎回、休止の手続きをする前提。しないと、' + lazy.join('、') + '。' : '';
    }
    function mark() { cur.rows.forEach(function (x) { var li = document.querySelector('#tanks [data-k="' + x.co + '"]'); if (x.best) li.firstChild.setAttribute('aria-pressed', x.co === P[$('pick').value].co); }); }
    /* 画面が動いた直後に同じ場所をもう一度押しても、下に来た別の物を押した事にしない(別の場所は止めない)。押し続けている間は延ばす。選択欄とフォーカスはmousedownで動くので、それも止める */
    var tap = { t: -1e4 }, lock = tap, keyed = { t: -1e4 };
    function jump(t, o) { t.scrollIntoView(o); lock = tap; }
    ['mousedown', 'click'].forEach(function (k) { document.addEventListener(k, function (e) {
      var n = performance.now(), up = k === 'click', hit;
      if (!e.detail) { hit = up && n - keyed.t < 600 && keyed.el === e.target; if (hit) keyed.t = n; }      // Enterの2回押しで、開いた行を閉じない
      else { hit = n - lock.t < 900 && Math.abs(e.clientX - lock.x) < 30 && Math.abs(e.clientY - lock.y) < 30; if (up) { if (hit) lock.t = n; else tap = { t: n, x: e.clientX, y: e.clientY }; } }
      if (hit) { e.preventDefault(); e.stopPropagation(); }
    }, true); });

    /* 会社は下の図に出す。ペットボトルと浄水ポットは図がないので、一覧の行を開く */
    function pickTank(k) {
      var r = cur.rows.filter(function (q) { return q.co === k; })[0], t;
      if (r.best) { $('pick').value = r.best.p.id; chart(); t = $('fig'); } else { t = document.querySelector('#rows details[data-k="' + k + '"]'); t.open = true; }
      var b = t.getBoundingClientRect(); if (b.top < 0 || b.top > innerHeight * .6) jump(t, { block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
      var to = r.best ? $('pick') : t.querySelector('summary'); to.focus({ preventScroll: true }); keyed = { t: performance.now(), el: to };
    }

    /* 図: 1か月ごとに「そこでやめたら」の総額。青=使った分、赤=解約金 */
    function chart() {
      var p = P[$('pick').value], L = cur.L, m = cur.m, k = [p.id, L, cur.box].join(), i, r, W = $('plot').clientWidth;
      if (line.key !== k) { line = { key: k, v: [] }; for (i = 1; i <= END; i++) line.v[i] = M.plan(p, L, i); }
      var v = line.v, now = v[m], name = D.companies[p.co].name;
      $('when').textContent = M.term(m) + 'でやめると'; big($('tot'), now.total);
      var sp = $('split'); sp.textContent = ''; sp.appendChild(el('span', 'c', '月々の支払い ' + y(now.total - now.fee))); sp.appendChild(el('span', now.fee ? 'h' : 'z', '解約金 ' + y(now.fee)));
      rg.setAttribute('aria-valuetext', name + ' ' + M.short(p) + 'を' + M.term(m) + 'でやめると' + y(now.total) + '、うち解約金' + y(now.fee));
      Array.prototype.forEach.call(document.querySelectorAll('.yr button'), function (b) { b.setAttribute('aria-pressed', +b.value === m); }); $('less').setAttribute('aria-disabled', m <= 1); $('add').setAttribute('aria-disabled', m >= END);
      /* 待つと下がるか */
      var lo = 0; for (i = m + 1; i <= END; i++) if (v[i].gap === now.gap && v[i].total < (lo ? v[lo] : now).total) lo = i;   // 受け取る間隔が変わる月とは比べない
      var ua = lo && M.usual(p, L, m), ub = lo && M.usual(p, L, lo), note = !lo ? '' : (p.renew ? '満了日の前30日の間に申し出た時の額で、過ぎると自動で更新されます。' : '') + (p.minSets ? '購入' + p.minSets + '回も要ると読んだ計算で、会社には未確認です。' : '') + (ub ? (ub.total > ua.total ? '休止の手続きを毎回続けた時の額です。通常の配送のままだと、逆に' + y(ub.total - ua.total) + '増えます。' : '休止の手続きを毎回続けた時の額です。') : '');
      $('next').textContent = lo ? 'あと' + M.term(lo - m) + '使って' + M.term(lo) + 'でやめると、総額は' + y(now.total - v[lo].total) + '下がります。' + note : now.fee ? feeText(p, L, now, m) + '。' : p.fees.length ? (p.renew ? '解約金0円は、満了日の前30日の間に申し出た時だけです。過ぎると自動で更新されます。' : p.minSets ? feeText(p, L, now, m) + '。' : 'ここまで使えば、解約金は0円です。') : 'このプランは、いつやめても解約金が0円です。';
      var same = cur.rows.filter(function (x) { return x.co === p.co; })[0].best, use = M.usual(p, L, m);
      $('alt').textContent = (same.p !== p && same.total < now.total ? '同じ' + name + 'でも、' + M.term(m) + 'でやめるなら「' + M.short(same.p) + '」が' + y(same.total) + 'で低くなります。' : '') + (use ? '毎回、休止の手続きをする前提の額です。しないと' + y(use.total) + 'です。' : ''); $('alt').hidden = !$('alt').textContent;
      mark(); $('who1').textContent = D.companies[P[$('pick').value].co].name + ' ' + M.short(P[$('pick').value]) + 'を' + M.term(m) + 'でやめた時'; if (!W) return;
      var H = W > 520 ? 296 : 180, T = 24, max = 0; for (i = 1; i <= END; i++) max = Math.max(max, v[i].total, Math.ceil(i * L / 12) * cur.box);
      var X = function (a) { return PAD + (a - 1) / (END - 1) * (W - PAD * 2); }, Y = function (a) { return H - a / max * (H - T); }, hw = (W - PAD * 2) / (END - 1) / 2, g = $('g');
      g.textContent = ''; g.setAttribute('viewBox', '0 0 ' + W + ' ' + (H + 26)); g.setAttribute('height', H + 26); g.appendChild(sv('path', { d: 'M0 ' + (H + 2) + 'H' + W, stroke: '#14202b', 'stroke-width': 4 })); for (i = 12; i <= END; i += 12) g.appendChild(sv('text', { x: X(i), y: H + 22, 'text-anchor': 'middle' }, i / 12 + '年'));
      var step = max > 350000 ? 200000 : max > 160000 ? 100000 : max > 80000 ? 50000 : 20000;
      for (i = step; i < max * .97; i += step) { g.appendChild(sv('line', { x1: 0, x2: W, y1: Y(i), y2: Y(i), stroke: '#fff', 'stroke-width': 2 })); if (W > 520 || i + step >= max * .97) g.appendChild(sv('text', { x: 0, y: Y(i) - 5 }, man(i))); }
      function area(top, bot, c) { var a = '', z = ''; for (var j = 1; j <= END; j++) { a += (j > 1 ? 'L' : 'M') + (X(j) - hw) + ' ' + Y(top(v[j])) + 'H' + (X(j) + hw); z = 'L' + (X(j) + hw) + ' ' + Y(bot(v[j])) + 'H' + (X(j) - hw) + z; } g.appendChild(sv('path', { d: a + z + 'Z', fill: c })); }
      area(function (q) { return q.total - q.fee; }, function () { return 0; }, '#0b5cab');
      var first = W > 520 ? '解約金' : '';   // スマホは字がつまみの線に重なるので額だけ
      for (i = 1; i <= END; i = r + 1) {                                                // 解約金が同じ額の月をひとまとまりに塗る
        r = i; while (r < END && v[r + 1].fee === v[i].fee) r++;
        if (!v[i].fee) continue;
        var a = '', z = '', j; for (j = i; j <= r; j++) { a += (j > i ? 'L' : 'M') + (X(j) - hw) + ' ' + Y(v[j].total) + 'H' + (X(j) + hw); z = 'L' + (X(j) + hw) + ' ' + (Y(v[j].total - v[j].fee) - 2) + 'H' + (X(j) - hw) + z; }
        g.appendChild(sv('path', { d: a + z + 'Z', fill: '#d22b1f' }));
        if ((r - i) * hw * 2 > 34) g.appendChild(sv('text', { x: Math.max(2, X(i) - hw), y: Math.min(Y(v[i].total), Y(v[Math.min(r, i + Math.ceil((first ? 88 : 46) / hw / 2))].total)) - 6, 'class': 'fee' }, (first && (r - i) * hw * 2 > 80 ? first : '') + man(v[i].fee))), first = (r - i) * hw * 2 > 80 ? '' : first;
      }
      var pd = ''; for (i = 1; i <= END; i++) pd += (i > 1 ? 'L' : 'M') + X(i) + ' ' + Y(Math.ceil(i * L / 12) * cur.box);
      g.appendChild(sv('path', { d: pd, fill: 'none', stroke: '#fff', 'stroke-width': 6 })); g.appendChild(sv('path', { d: pd, fill: 'none', stroke: '#14202b', 'stroke-width': 2.5 }));
      var lm = Math.max(1, Math.round(END - 150 / hw / 2)), lp = Math.ceil(lm * L / 12) * cur.box;
      g.appendChild(sv('text', { x: W - PAD - 6, y: Math.min(H - 6, Y(lp) + 19), 'text-anchor': 'end', 'class': v[lm].total - v[lm].fee > lp ? 'on' : 'hal' }, '同じ量のペットボトル'));
      g.appendChild(sv('line', { x1: X(m), x2: X(m), y1: Y(now.total), y2: H, stroke: '#fff', 'stroke-width': 6 })); g.appendChild(sv('line', { x1: X(m), x2: X(m), y1: Y(now.total) - 10, y2: H, stroke: '#14202b', 'stroke-width': 3 }));
      g.appendChild(sv('circle', { cx: X(m), cy: Y(now.total), r: 7, fill: '#14202b', stroke: '#fff', 'stroke-width': 3 }));
      $('plot').style.setProperty('--w', W + 'px');
    }

    function check() {
      var L = num('liter', 4, 120), box = num('box', 100, 10000), pot = num('pot', 0, 30000), cart = num('cart', 100, 10000);
      if (L === null || isNaN(L)) return { id: 'liter', msg: '1か月に飲む量は、4〜120の数字で入れてください。' };
      if (box === null || isNaN(box)) return { id: 'box', msg: 'ペットボトル1箱の値段は、100〜10,000の数字で入れてください。' };
      if (pot === null || isNaN(pot)) return { id: 'pot', msg: '浄水ポットの値段は、0〜30,000の数字で入れてください。' };
      if (cart === null || isNaN(cart)) return { id: 'cart', msg: 'カートリッジの値段は、100〜10,000の数字で入れてください。' };
      return { L: L, box: box, pot: pot, cart: cart, m: +rg.value };
    }
    function draw(v) {
      sync(); var L = v.L, m = v.m, rows = M.run(L, m, { petBox: v.box, pot: v.pot, cartridge: v.cart }), max = rows[rows.length - 1].total;
      var pet = rows.filter(function (r) { return r.co === 'pet'; })[0], ss = rows.filter(function (r) { return r.best; }), top = ss[0], df = top.total - pet.total, nf = top.best.fee ? M.noFee(L, m) : null;
      $('rt').textContent = M.term(m) + 'でやめる時の、総額の低い順';
      $('sum').textContent = 'サーバー6社で一番低いのは' + D.companies[top.co].name + '(' + M.short(top.best.p) + ')の' + y(top.total) + (top.best.fee || M.usual(top.best.p, L, m) ? '(' + [top.best.fee && '解約金' + y(top.best.fee) + 'を含む', M.usual(top.best.p, L, m) && '休止の手続きを毎回する前提'].filter(Boolean).join('、') + ')' : '') + '。' + (df ? '同じ量のペットボトルより' + y(Math.abs(df)) + (df > 0 ? '高い' : '低い') + '計算です。' : '同じ量のペットボトルと同じ額です。') + (nf ? '解約金なしでやめられる中では、' + D.companies[nf.p.co].name + '(' + M.short(nf.p) + ')の' + y(nf.total) + 'です。' : '');
      var ol = $('rows'); Array.prototype.forEach.call(ol.querySelectorAll('details'), function (d) { opened[d.getAttribute('data-k')] = d.open; }); ol.textContent = ''; rows.forEach(function (r) { ol.appendChild(card(r, L, m, max)); });
      cur = { L: L, m: m, box: v.box, rows: rows }; tanks(rows, v); chart();
      var tb = $('quit'); tb.textContent = '';
      ss.map(function (r) { return r.best.p; }).forEach(function (p) {
        var tr = el('tr'), h = el('th', '', D.companies[p.co].name); h.scope = 'row'; h.appendChild(el('small', '', M.short(p))); tr.appendChild(h);
        [6, 12, 24, 36, 60].forEach(function (k) { var q = M.plan(p, L, k), td = el('td', q.fee ? 'n hot' : 'n'), s = el('span', 'v'); s.appendChild(el('span', 'full', y(q.total))); s.appendChild(dm('span', 'man', m1(q.total))); if (q.fee) { s.appendChild(el('small', 'f full', '解約金 ' + y(q.fee))); s.appendChild(dm('small', 'f man', '内' + q.fee / 10000)); } td.appendChild(s); tr.appendChild(td); });
        tb.appendChild(tr);
      });
      $('quitcap').textContent = '月' + L + 'Lの場合。' + M.term(m) + 'でやめる時に一番低いプランを、ほかの時期にやめた時の総額です。赤い所は解約金を含みます。';
      kind = (L < 18 ? 'under18L' : L <= 30 ? '18-30L' : 'over30L') + '_' + m + 'm';
    }
    /* ほかのページから #l=12&m=24 で来た時は、その量と月で始める。戻った時は入力を残す */
    var h = /^#l=(\d+)&m=(\d+)$/.exec(location.hash), nv = performance.getEntriesByType('navigation')[0];
    if (h && h[1] >= 4 && h[1] <= 120 && h[2] >= 1 && h[2] <= END && !(nv && nv.type === 'back_forward')) { $('liter').value = h[1]; rg.value = h[2]; }
    var run = wire(f, IDS, check, draw, function () { once('calc_run', kind); }, say);
    function say() { return $('who1').textContent + '、' + $('tot').textContent + '。' + Array.prototype.map.call($('split').children, function (e) { return e.textContent; }).join('、'); }
    function go(m) { if (!check().msg) rg.value = m; run(true, 'btn'); }
    rg.addEventListener('input', function () { if (cur && check().msg) rg.value = cur.m; });   // 入力エラーの間は月を動かさない(直した時に月が飛ぶ)
    /* つまみの上から縦に払った時は、月を元に戻す */
    var held; rg.addEventListener('pointerdown', function () { held = rg.value; }); rg.addEventListener('pointercancel', function () { rg.value = held; run(false, 'months'); });
    $('less').addEventListener('click', function () { go(Math.max(1, +rg.value - 1)); }); $('add').addEventListener('click', function () { go(Math.min(END, +rg.value + 1)); });
    Array.prototype.forEach.call(document.querySelectorAll('.yr button'), function (b) { b.addEventListener('click', function () { go(b.value); }); });
    $('g').addEventListener('click', function (e) { var b = $('g').getBoundingClientRect(); go(Math.max(1, Math.min(END, Math.round(1 + (e.clientX - b.left - PAD) / (b.width - PAD * 2) * (END - 1))))); });
    $('pick').addEventListener('input', function () { chart(); clearTimeout(talk); talk = setTimeout(function () { $('st').textContent = say(); }, 900); }); onWidth($('plot'), chart);
  })();

  /* ---- 解約: 今やめるか待つか ---- */
  if ($('k')) (function () {
    var IDS = ['now', 'pay', 'after', 'wait', 'later', 'slow', 'back'], kind = '', cur;
    var NAME = { now: '今やめたら払う額', pay: '今の1か月の支払い', after: 'やめた後の1か月の水代', wait: '待つ月数', later: 'その時の解約金', slow: '休みながら使う時の1か月の支払い', back: '乗り換え先から戻る額' };
    function check() {
      var v = {}, i, id, n;
      for (i = 0; i < IDS.length; i++) {
        id = IDS[i]; n = num(id, id === 'wait' ? 1 : 0, id === 'wait' ? 72 : 300000);
        if (isNaN(n) || (id === 'wait' && n % 1)) return { id: id, msg: NAME[id] + 'は、' + (id === 'wait' ? '1〜72の整数' : '0〜300,000の数字') + 'で入れてください。' };
        if (n === null && id !== 'slow' && id !== 'back') return { id: id, msg: NAME[id] + 'を入れてください。' + (id === 'after' ? '水道水だけなら0です。' : id === 'later' ? '解約金がなくなるなら0です。' : '') };
        v[id] = n;
      }
      return v;
    }
    /* 2本の線の交わる所が分かれ目。青=使い続ける、黒の破線=今やめる(赤は解約金そのものにだけ使う) */
    function chart() {
      var v = cur.v, r = cur.r, W = $('plot').clientWidth; if (!W) return;
      var H = W > 520 ? 260 : 200, T = 26, B = 26, fee = Math.max(0, v.now - (v.back || 0)), g = $('g');
      var n = Math.max(4, Math.ceil(Math.max(v.wait, r.even && r.even < v.wait * 4 ? r.even : 0) * 1.35)), a = function (t) { return fee + v.after * t; }, b = function (t) { return v.pay * t + v.later; };
      var max = Math.max(a(n), b(n), 1), X = function (t) { return 2 + t / n * (W - 12); }, Y = function (q) { return H - B - q / max * (H - T - B); };
      g.textContent = ''; g.setAttribute('viewBox', '0 0 ' + W + ' ' + H); g.setAttribute('height', H);
      g.appendChild(sv('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), stroke: '#14202b', 'stroke-width': 3 }));
      g.appendChild(sv('line', { x1: X(v.wait), x2: X(v.wait), y1: T, y2: Y(0), stroke: '#14202b', 'stroke-width': 2 }));
      g.appendChild(sv('text', { x: X(v.wait), y: H - 6, 'text-anchor': v.wait / n > .85 ? 'end' : 'middle', style: 'font-weight:700' }, v.wait + 'か月後')); if (v.wait / n > .2) g.appendChild(sv('text', { x: 0, y: H - 6 }, '今'));
      [[a, '#14202b', '9 5', '今やめる'], [b, '#0b5cab', '', '使い続ける']].forEach(function (q) { g.appendChild(sv('line', { x1: X(0), x2: X(n), y1: Y(q[0](0)), y2: Y(q[0](n)), stroke: q[1], 'stroke-width': 5, 'stroke-dasharray': q[2] })); g.appendChild(sv('circle', { cx: X(v.wait), cy: Y(q[0](v.wait)), r: 7, fill: q[1], stroke: '#fff', 'stroke-width': 3 })); });
      if (r.even !== null && r.even <= n) { var e = X(r.even); g.appendChild(sv('line', { x1: e, x2: e, y1: 18, y2: Y(0), stroke: '#14202b', 'stroke-width': 2, 'stroke-dasharray': '3 4' })); g.appendChild(sv('text', { x: Math.max(62, Math.min(W - 62, e)), y: 13, 'text-anchor': 'middle', style: 'font-weight:700;font-size:14px' }, '分かれ目 約' + Math.round(r.even * 10) / 10 + 'か月')); }
      g.appendChild(sv('text', { x: 6, y: Math.max(32, Y(a(0)) - 10), 'class': 'hal' }, '今やめる')); g.appendChild(sv('text', { x: X(n * .3), y: Math.min(H - B - 6, Y(b(n * .3)) + 22), 'class': 'hal', style: 'fill:#0b5cab' }, '使い続ける'));
    }
    function draw(v) {
      var r = M.wait({ now: v.now, back: v.back || 0, pay: v.pay, after: v.after, m: v.wait, later: v.later, slow: v.slow }), fee = Math.max(0, v.now - (v.back || 0));
      var list = [['今やめる', r.now, '解約の時に' + y(fee) + '、その後' + v.wait + 'か月の水代が' + y(v.after * v.wait), fee], [v.wait + 'か月待ってやめる', r.wait, '今の支払いが' + v.wait + 'か月で' + y(v.pay * v.wait) + '、解約金が' + y(v.later), v.later]];
      if (r.slow !== null) list.push(['休みながら' + v.wait + 'か月待つ', r.slow, '支払いが' + v.wait + 'か月で' + y(v.slow * v.wait) + '、解約金が' + y(v.later), v.later]);
      list.sort(function (a, b) { return a[1] - b[1]; });
      var df = list[1][1] - list[0][1], turn = Math.round((fee - v.later) / (v.pay - v.after) * 10) / 10;
      $('sum').textContent = v.wait + 'か月後までの合計は「' + list[0][0] + '」が' + (df ? '一番低く、次の「' + list[1][0] + '」との差は' + y(df) + 'です。' : '「' + list[1][0] + '」と同じ額です。');
      var ol = $('rows'); ol.textContent = ''; var max = list[list.length - 1][1] || 1;
      list.forEach(function (x) { var c = el('li', 'row'), s = el('div', 'sm'), b = el('span', 'bar'); s.appendChild(el('h3', '', x[0])); s.appendChild(el('span', 'yen', y(x[1]))); b.setAttribute('aria-hidden', 'true'); [['c0', x[1] - x[3]], ['h0', x[3]]].forEach(function (q) { if (q[1]) { var i = el('i', q[0]); i.style.width = q[1] / max * 100 + '%'; b.appendChild(i); } }); s.appendChild(b); s.appendChild(el('span', 'why', x[2])); c.appendChild(s); ol.appendChild(c); });
      $('even').textContent = r.even !== null ? (r.even < 1 ? '解約金の差が小さいので、1か月でも待つと「今やめる」より合計が増えます。' : '「今やめる」と「' + v.wait + 'か月待つ」の分かれ目は、約' + (Math.round(r.even * 10) / 10) + 'か月です。解約金が' + y(v.later) + 'になるまでがこれより短ければ待つほうが、長ければ今やめるほうが、合計は低くなります。') : r.always === 'wait' ? '今の支払いが、やめた後の水代と同じか低いので、待っても合計は増えません。' : r.always === 'now' ? '待っても解約金の負担が減らないので、待つ月数を変えても「今やめる」の合計を下回りません。' : '約' + turn + 'か月より長く待つなら、待つほうが合計は低くなります。今の支払いが、やめた後の水代より低いためです。';
      if (r.slow !== null && r.even !== null) $('even').textContent += '休みながら待つ場合は、下の一覧で比べてください。';
      $('rt').textContent = r.even !== null ? '分かれ目は、約' + Math.round(r.even * 10) / 10 + 'か月' : r.always === 'wait' ? '待っても、合計は増えない' : r.always === 'now' ? '待っても、合計は下がらない' : '分かれ目は、約' + turn + 'か月';
      kind = list[0][0] === '今やめる' ? 'now' : list[0][0].indexOf('休み') === 0 ? 'slow' : 'wait'; cur = { v: v, r: r }; chart();
    }
    wire($('k'), IDS, check, draw, function () { once('kaiyaku_run', kind); }); onWidth($('plot'), function () { if (cur) chart(); });
  })();
})();
