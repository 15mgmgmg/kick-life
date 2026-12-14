/* キックライフ 本体 */
(function () {
  'use strict';

  var KEY = 'kicklife.v1';
  var EX = window.EXERCISES, FOCUS = window.FOCUS, RC = window.RECIPES;
  var EXMAP = {}, RCMAP = {};
  EX.forEach(function (e) { EXMAP[e.id] = e; });
  RC.forEach(function (r) { RCMAP[r.id] = r; });

  var SLOTS = ['satL', 'satDm', 'satDs', 'sunL', 'sunDm', 'sunDs'];
  var WD = ['日', '月', '火', '水', '木', '金', '土'];
  var DAYTYPE = {
    kick: { icon: 'glove', label: 'キック' },
    home: { icon: 'homefit', label: '家トレ' },
    rest: { icon: 'moon', label: '休み' }
  };
  var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ================= 見た目の部品 =================
  // アイコン：index.html の <symbol id="i-…"> を使う
  function icon(name, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  // 見出し：色つきの丸にアイコン＋文字
  function ttl(name, text, color) { return '<div class="card-title"><span class="ti ' + (color || 'pink') + '">' + icon(name) + '</span><span>' + text + '</span></div>'; }
  // その日のスタンプ（キック・家トレ・休みを色つきの丸で並べる）
  function stamps(r) {
    if (!r) return '';
    var ks = ['kick', 'home', 'rest'].filter(function (k) { return times(r, k) > 0; });
    if (!ks.length) return '';
    return '<span class="stamps n' + ks.length + '">' + ks.map(function (k) { return '<i class="sd ' + k + '">' + icon(DAYTYPE[k].icon) + '</i>'; }).join('') + '</span>';
  }
  // おねえキャラ：ハートの形の子。mood は smile / wink / cheer
  var mascotN = 0;
  function mascot(mood, cls) {
    var id = 'mg' + (++mascotN);
    var eyes;
    if (mood === 'wink') {
      eyes = '<ellipse cx="76" cy="90" rx="9" ry="11" fill="#5a2a40"/><circle cx="79" cy="86" r="3.4" fill="#fff"/>' +
        '<path d="M66 82l-7-6M70 78l-4-8" stroke="#5a2a40" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M112 92q12-12 24 0" fill="none" stroke="#5a2a40" stroke-width="6" stroke-linecap="round"/><path d="M136 92l8-4M134 86l6-7" stroke="#5a2a40" stroke-width="4" stroke-linecap="round"/>';
    } else {
      eyes = '<path d="M64 92q12-12 24 0M112 92q12-12 24 0" fill="none" stroke="#5a2a40" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M64 92l-8-4M66 86l-6-7M136 92l8-4M134 86l6-7" stroke="#5a2a40" stroke-width="4" stroke-linecap="round"/>';
    }
    var mouth = mood === 'cheer'
      ? '<path d="M86 110q14 22 28 0z" fill="#b8325f"/><path d="M93 118q7 5 14 0" fill="none" stroke="#ff8fb3" stroke-width="4" stroke-linecap="round"/>'
      : '<path d="M89 111q11 11 22 0" fill="none" stroke="#b8325f" stroke-width="6" stroke-linecap="round"/>';
    var extra = mood === 'cheer'
      ? '<path d="M18 30l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#ffd36b"/><path d="M182 24l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#c3a3ea"/>'
      : '';
    return '<svg class="mascot ' + (cls || '') + '" viewBox="0 0 200 192" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ffb3cc"/><stop offset="1" stop-color="#e0588d"/></linearGradient></defs>' +
      '<ellipse cx="100" cy="184" rx="46" ry="6" fill="#d94f86" opacity=".12"/>' +
      '<path d="' + HEART_PATH + '" fill="url(#' + id + ')"/>' +
      '<path d="M50 34c-14 5-22 18-20 33" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>' +
      '<g transform="translate(140 30) rotate(18)"><path d="M0 0L-22-13v26zM0 0l22-13v26z" fill="#9466c9"/><circle r="7" fill="#b48be3"/></g>' +
      eyes +
      '<ellipse cx="58" cy="110" rx="13" ry="8" fill="#ff5f93" opacity=".45"/><ellipse cx="142" cy="110" rx="13" ry="8" fill="#ff5f93" opacity=".45"/>' +
      mouth + extra + '</svg>';
  }
  // キャラのふきだし。actions は '<button …>' の文字列
  function talk(text, mood, actions) {
    return '<div class="talk"><div class="talk-av">' + mascot(mood || 'smile') + '</div>' +
      '<div class="talk-b"><p>' + text + '</p>' + (actions ? '<div class="talk-act">' + actions + '</div>' : '') + '</div></div>';
  }

  // ================= 日付 =================
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function todayStr() { return ymd(new Date()); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function dow(s) { return parse(s).getDay(); }
  function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
  function jp(s) { var d = parse(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + WD[d.getDay()] + '）'; }
  function md(s) { var d = parse(s); return (d.getMonth() + 1) + '/' + d.getDate(); }
  function dayIndex(s) { return Math.floor(parse(s).getTime() / 86400000); }
  // 木〜日は「その週末」、月〜水は「次の週末」の土曜日
  function weekendKey(s) { var w = dow(s); return w === 0 ? addDays(s, -1) : addDays(s, 6 - w); }

  // ================= 保存 =================
  function defaults() {
    return {
      profile: { height: null, startWeight: null, targetWeight: null, targetDate: null },
      weights: [],
      days: {},
      history: { workouts: [], lastFocus: null, recipes: [] },
      wplan: null,
      plans: {},
      settings: { voice: true, sound: true },
      meta: { firstUse: todayStr(), lastBackupAt: null, lastBackupAskAt: null, milestones: [] }
    };
  }
  function merge(base, data) {
    var out = defaults();
    if (!data || typeof data !== 'object') return out;
    Object.keys(out).forEach(function (k) {
      if (data[k] === undefined) return;
      if (out[k] && typeof out[k] === 'object' && !Array.isArray(out[k]) && data[k] && typeof data[k] === 'object' && !Array.isArray(data[k])) {
        out[k] = Object.assign(out[k], data[k]);
      } else {
        out[k] = data[k];
      }
    });
    return out;
  }
  // 1日の記録は { kick: true, home: 回数, workouts: [...], rest: true } の形。
  // 以前の { type: 'kick' | 'home' | 'rest' } の形で保存されていたら、ここで新しい形に移す。
  function normalizeDays(days) {
    Object.keys(days || {}).forEach(function (d) {
      var r = days[d];
      if (!r || typeof r !== 'object') { delete days[d]; return; }
      if (r.type) {
        var n = {};
        if (r.type === 'kick') n.kick = true;
        else if (r.type === 'rest') n.rest = true;
        else if (r.type === 'home') { n.home = 1; if (r.workout) n.workouts = [r.workout]; }
        days[d] = n;
      }
    });
    return days;
  }
  function fixUp(st) { normalizeDays(st.days); return st; }
  function load() {
    try { return fixUp(merge(defaults(), JSON.parse(localStorage.getItem(KEY)))); }
    catch (e) { return defaults(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('あら、保存できなかったわ。iPhoneの容量を見てみて'); }
  }
  var S = load();

  // ================= 小道具 =================
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function fmtKg(n) { return r1(n).toFixed(1); }
  function sign(n) { return n > 0 ? '+' + fmtKg(n) : n < 0 ? '−' + fmtKg(-n) : '±0.0'; }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.innerHTML = mascot('wink', 'mini') + '<span>' + esc(msg) + '</span>';
    t.hidden = false; t.classList.remove('in'); void t.offsetWidth; t.classList.add('in');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }

  // ================= モーダル =================
  var modalQueue = [];
  function openSheet(html, onMount) {
    var m = $('#modal');
    m.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="grip"></div><button class="sheet-close" aria-label="閉じる">×</button>' + html + '</div>';
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    $('.sheet-close', m).onclick = closeSheet;
    m.onclick = function (e) { if (e.target === m) closeSheet(); };
    if (onMount) onMount($('.sheet', m));
  }
  function closeSheet() {
    var m = $('#modal'); m.hidden = true; m.innerHTML = '';
    document.body.style.overflow = '';
    if (modalQueue.length) setTimeout(function () { var f = modalQueue.shift(); f(); }, 250);
  }

  // ================= 記録まわりの計算 =================
  function sortedWeights() { return S.weights.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }); }
  function latestWeight() { var w = sortedWeights(); return w.length ? w[w.length - 1] : null; }
  function startWeight() {
    if (S.profile.startWeight) return +S.profile.startWeight;
    var w = sortedWeights(); return w.length ? w[0].weight : null;
  }
  function recordedOn(d) { return !!S.days[d] || S.weights.some(function (w) { return w.date === d; }); }
  function streak() {
    var d = todayStr(); if (!recordedOn(d)) d = addDays(d, -1);
    var n = 0; while (recordedOn(d) && n < 3000) { n++; d = addDays(d, -1); }
    return n;
  }
  // その日に何回やったか（キック・休みは0か1、家トレは回数）
  function times(r, type) { if (!r) return 0; return type === 'home' ? (r.home || 0) : (r[type] ? 1 : 0); }
  function countType(type, prefix) {
    return Object.keys(S.days).reduce(function (a, d) { return a + (!prefix || d.indexOf(prefix) === 0 ? times(S.days[d], type) : 0); }, 0);
  }
  function cleanDay(d) { var r = S.days[d]; if (r && !r.kick && !r.home && !r.rest) delete S.days[d]; }
  function bmi(w) { var h = +S.profile.height; return h ? w / Math.pow(h / 100, 2) : null; }

  // 直近4週間の記録から1日あたりの増減を出す（最小二乗）
  function recentSlope() {
    var t = todayStr();
    var pts = sortedWeights().filter(function (w) { return diffDays(w.date, t) <= 28; });
    if (pts.length < 3 || diffDays(pts[0].date, pts[pts.length - 1].date) < 7) return null;
    var xs = pts.map(function (p) { return diffDays(pts[0].date, p.date); }), ys = pts.map(function (p) { return p.weight; });
    var n = xs.length, mx = xs.reduce(function (a, b) { return a + b; }) / n, my = ys.reduce(function (a, b) { return a + b; }) / n;
    var num = 0, den = 0;
    for (var i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) * (xs[i] - mx); }
    return den ? num / den : null;
  }

  // ================= お祝い =================
  var KICK_M = [1, 5, 10, 20, 30, 50, 75, 100, 150, 200];
  var HOME_M = [1, 5, 10, 20, 30, 50, 75, 100, 150, 200];
  var STREAK_M = [3, 7, 14, 30, 60, 100, 200, 365];
  function checkMilestones() {
    var seen = S.meta.milestones, found = [];
    function group(prefix, list, value, make) {
      var hit = list.filter(function (n) { return value >= n && seen.indexOf(prefix + n) < 0; });
      if (!hit.length) return;
      hit.forEach(function (n) { seen.push(prefix + n); });
      found.push(make(hit[hit.length - 1]));
    }
    group('kick', KICK_M, countType('kick'), function (n) {
      return { icon: 'glove', title: 'キック ' + n + '回目！', text: n === 1 ? 'さあ、キックの記録スタートよ！この調子でいきましょ♡' : 'もう' + n + '回も通ってるじゃない！続けてるあなたが一番えらいのよ。' };
    });
    group('home', HOME_M, countType('home'), function (n) {
      return { icon: 'homefit', title: '家トレ ' + n + '回達成！', text: n === 1 ? '初めての家トレ、お疲れさま！やるじゃないの♡' : '家トレ' + n + '回よ！体はちゃんと応えてくれてるわ。' };
    });
    group('streak', STREAK_M, streak(), function (n) {
      return { icon: 'flame', title: n + '日連続で記録！', text: '毎日アプリを開いてるの、ちゃんと見てるわよ。それが続くコツなの♡' };
    });
    var sw = startWeight(), lw = latestWeight();
    if (sw && lw) {
      var lost = Math.floor((sw - lw.weight) + 1e-9);
      var ks = []; for (var k = 1; k <= lost; k++) ks.push(k);
      group('w-', ks, lost, function (n) {
        return { icon: 'party', title: '開始から −' + n + 'kg！', text: 'ほら見なさい、コツコツの成果が数字に出てきたわよ！' };
      });
      var tw = +S.profile.targetWeight;
      if (tw && lw.weight <= tw && seen.indexOf('goal') < 0) {
        seen.push('goal');
        found.push({ icon: 'crown', title: '目標体重 達成！', text: 'やったわね！本当におめでとう！次の目標を決めてもいいし、キープを目指すのもアリよ♡' });
      }
    }
    if (found.length) {
      save();
      found.forEach(queueCelebrate);
    }
  }
  function queueCelebrate(m) {
    modalQueue.push(function () { celebrate(m); });
    if ($('#modal').hidden) { var f = modalQueue.shift(); f(); }
  }
  function celebrate(m) {
    var colors = ['#ff9ebf', '#d94f86', '#c3a3ea', '#ffd0bd', '#9466c9'];
    var conf = '';
    for (var i = 0; i < 28; i++) {
      var heart = i % 3 === 0;
      conf += '<i class="confetti' + (heart ? ' h' : '') + '" style="left:' + (Math.random() * 100) + '%;' + (heart ? 'color:' : 'background:') + colors[i % 5] + ';animation-delay:' + (Math.random() * .5) + 's">' + (heart ? '♥' : '') + '</i>';
    }
    openSheet('<div class="celebrate">' + conf + '<div class="cel-hero">' + mascot('cheer') + '<span class="cel-badge">' + icon(m.icon) + '</span></div><h2>' + esc(m.title) + '</h2><p class="muted">' + esc(m.text) + '</p>' +
      '<button class="btn primary block" id="celOk">ありがと♡</button></div>', function (sh) { $('#celOk', sh).onclick = closeSheet; });
    beep(880, .12); setTimeout(function () { beep(1320, .2); }, 140);
  }

  // ================= ハート（こなすほど満たされていく） =================
  // ポイントは記録から毎回数え直す（取り消すと減る）。100ポイントで1個いっぱいになり、次のハートへ。
  var HEART_CAP = 100;
  var HEART_PTS = { kick: 30, home: 20, rest: 5, weight: 5 };
  var HEART_COLORS = [['#ffc2d6', '#e0588d'], ['#e6d4fb', '#9466c9'], ['#ffd3c4', '#e06f86'], ['#ffd6e6', '#c94a8a'], ['#f8e1a8', '#d9a23c']];
  var HEART_PATH = 'M100 172C46 130 8 98 8 56 8 26 30 8 56 8c19 0 35 10 44 26C109 18 125 8 144 8c26 0 48 18 48 48 0 42-38 74-92 116z';
  function heartPoints() {
    var p = 0, seenW = {};
    Object.keys(S.days).forEach(function (d) {
      var r = S.days[d];
      p += times(r, 'kick') * HEART_PTS.kick + times(r, 'home') * HEART_PTS.home + times(r, 'rest') * HEART_PTS.rest;
    });
    S.weights.forEach(function (w) { if (!seenW[w.date]) { seenW[w.date] = 1; p += HEART_PTS.weight; } });
    return p;
  }
  function heartY(ratio) { return ratio <= 0 ? 186 : 172 - 164 * Math.min(1, ratio); }
  function waveD(amp, y0) {
    var d = 'M-100 ' + y0;
    for (var x = -100; x < 300; x += 50) d += ' q12.5 ' + (-amp) + ' 25 0 t25 0';
    return d + ' V220 H-100 Z';
  }
  function heartColor(n) { return HEART_COLORS[n % HEART_COLORS.length]; }
  function heartSvg(ratio, n) {
    var c = heartColor(n);
    return '<svg viewBox="0 0 200 180" aria-hidden="true"><defs>' +
      '<clipPath id="hClip"><path d="' + HEART_PATH + '"/></clipPath>' +
      '<linearGradient id="hGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient></defs>' +
      '<path d="' + HEART_PATH + '" fill="#fff"/>' +
      '<g clip-path="url(#hClip)"><g class="heart-level" id="hLevel" style="transform:translateY(' + heartY(ratio) + 'px)">' +
        '<path class="wave-b" d="' + waveD(5, -3) + '" fill="' + c[0] + '" opacity=".7"/>' +
        '<path class="wave-a" d="' + waveD(6, 2) + '" fill="url(#hGrad)"/>' +
      '</g></g>' +
      '<path d="' + HEART_PATH + '" fill="none" stroke="' + c[1] + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M50 34c-14 5-22 18-20 33" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/>' +
      '</svg>';
  }
  function miniHeart(n) {
    var c = heartColor(n);
    return '<svg class="mini" viewBox="0 0 200 180"><path d="' + HEART_PATH + '" fill="' + c[1] + '"/></svg>';
  }
  function heartCard() {
    var total = heartPoints();
    var shown = S.meta.heartShown == null ? 0 : Math.min(S.meta.heartShown, total);
    var full = Math.floor(total / HEART_CAP), cur = total % HEART_CAP, left = HEART_CAP - cur;
    var sFull = Math.floor(shown / HEART_CAP), sCur = shown % HEART_CAP;
    var low = sCur / HEART_CAP < 0.45;
    // これからハートがいっぱいになる動きを見せる間は、文字も今のハートのままにしておく
    var pending = sFull < full;
    if (pending) full = sFull;
    var msg;
    if (total === 0) msg = 'キック・家トレ・体重の記録をするたびに、<br>このハートが満たされていくのよ♡';
    else if (pending) msg = '<b>きたきた、ハートがいっぱいになるわよ…！</b>';
    else msg = 'あと <b>' + left + '</b> でハートがいっぱいよ！<br><span class="small muted">' +
      (left <= 30 ? 'キック1回で満タンじゃない♡' : 'キックなら' + Math.ceil(left / 30) + '回・家トレなら' + Math.ceil(left / 20) + '回くらいね') + '</span>';
    var coll = '';
    if (full > 0) {
      coll = '<div class="heart-coll">';
      for (var i = 0; i < Math.min(full, 12); i++) coll += miniHeart(i);
      coll += '<span>' + (full > 12 ? '…' : '') + 'これまでに満たしたハート <b>' + full + '</b>個</span></div>';
    }
    return '<div class="card heart-card"><div class="heart-title">' + icon('heart') + (full + 1) + '個目のハート</div>' +
      '<div class="heart-box" id="hBox">' + heartSvg(sCur / HEART_CAP, sFull) +
      '<div class="heart-pct' + (low ? ' low' : '') + '" id="hPct"><b id="hNum">' + sCur + '</b><small>/ ' + HEART_CAP + '</small></div></div>' +
      '<p class="heart-msg">' + msg + '</p>' + coll +
      '<div class="heart-rule">キック +30 ・ 家トレ +20 ・ 体重の記録 +5 ・ 休み +5</div></div>';
  }
  function setHeartLevel(ratio, instant) {
    var lv = $('#hLevel'); if (!lv) return;
    lv.classList.toggle('no-anim', !!instant);
    lv.style.transform = 'translateY(' + heartY(ratio) + 'px)';
    var pct = $('#hPct'); if (pct) pct.classList.toggle('low', ratio < 0.45);
  }
  function countUp(from, to) {
    var el = $('#hNum'); if (!el) return;
    var t0 = performance.now(), dur = 1200;
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(from + (to - from) * k);
      if (k < 1 && $('#hNum') === el) requestAnimationFrame(step);
    })(t0);
  }
  // 記録ボタンから大きなハートへ、小さなハートを飛ばす。飛び終わるまでの時間(ms)を返す
  var flyFrom = null;
  function flyHearts(from, n) {
    var box = $('#hBox');
    if (!box || !from || RM || !document.body.animate) return 0;
    var tr = box.getBoundingClientRect();
    var tx = tr.left + tr.width / 2, ty = Math.max(30, tr.top + tr.height * 0.55);
    var c = heartColor(Math.floor((S.meta.heartShown || 0) / HEART_CAP));
    var last = 0;
    for (var i = 0; i < n; i++) {
      var el = document.createElement('div');
      el.className = 'fly-heart';
      el.innerHTML = '<svg viewBox="0 0 200 180"><path d="' + HEART_PATH + '" fill="' + c[i % 2] + '"/></svg>';
      var sx = from.left + from.width / 2 + (Math.random() - .5) * from.width * .5, sy = from.top + from.height / 2;
      el.style.left = sx + 'px'; el.style.top = sy + 'px';
      document.body.appendChild(el);
      var dx = tx - sx, dy = ty - sy, mx = dx * .35 + (Math.random() - .5) * 140, my = dy * .45 - 30;
      var dur = 720 + Math.random() * 160, delay = i * 70;
      el.animate([
        { transform: 'translate(0,0) scale(.3)', opacity: 0 },
        { transform: 'translate(' + mx + 'px,' + my + 'px) scale(1.15)', opacity: 1, offset: .45 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.45)', opacity: .3 }
      ], { duration: dur, delay: delay, easing: 'cubic-bezier(.45,0,.4,1)', fill: 'forwards' }).onfinish = (function (e) { return function () { e.remove(); }; })(el);
      last = Math.max(last, dur + delay);
    }
    return last;
  }
  // ホームを表示したあと、前に見た時からの増えた分を動かして見せる
  function animateHeart() {
    var total = heartPoints();
    var from = S.meta.heartShown == null ? 0 : Math.min(S.meta.heartShown, total);
    if (from === total) { S.meta.heartShown = total; save(); return; }
    var fFrom = Math.floor(from / HEART_CAP), fTo = Math.floor(total / HEART_CAP);
    var box = $('#hBox');
    var wait = 350;
    if (flyFrom) {
      var src = $('[data-day="' + flyFrom + '"]');
      var fl = src ? flyHearts(src.getBoundingClientRect(), Math.min(8, Math.max(3, Math.round((total - from) / 5)))) : 0;
      flyFrom = null; if (fl) wait = fl - 150;
    }
    setTimeout(function () {
      if (box && wait > 350) { box.classList.remove('heart-catch'); void box.offsetWidth; box.classList.add('heart-catch'); }
      if (box) {
        var plus = document.createElement('div');
        plus.className = 'heart-plus'; plus.textContent = '♥ +' + (total - from);
        box.appendChild(plus);
      }
    }, wait - 350);
    setTimeout(function () {
      if (fTo > fFrom) {
        setHeartLevel(1); countUp(from % HEART_CAP, HEART_CAP);
        setTimeout(function () {
          if (box) box.classList.add('heart-beat');
          S.meta.heartShown = fTo * HEART_CAP; save();
          beep(988, .12); setTimeout(function () { beep(1319, .25); }, 150);
          setTimeout(function () {
            queueCelebrate({ icon: 'heart', title: fTo + '個目のハートがいっぱい！', text: 'あなたの積み重ねで、ハートが満タンになったわ！次のハートも、あなたのペースで満たしていきましょ♡' });
            if (tab === 'home') render();
          }, 1100);
        }, 1400);
      } else {
        setHeartLevel((total % HEART_CAP) / HEART_CAP); countUp(from % HEART_CAP, total % HEART_CAP);
        S.meta.heartShown = total; save();
      }
    }, wait);
  }

  // ================= 家トレのメニュー作り =================
  var MAIN_MIX = {
    core: [['core', 3], ['lower', 1]],
    lower: [['lower', 3], ['core', 1]],
    upper: [['upper', 3], ['core', 1]],
    full: [['full', 2], ['core', 1], ['lower', 1]]
  };
  function recentIds() {
    var s = {}; S.history.workouts.slice(-2).forEach(function (w) { w.forEach(function (id) { s[id] = 1; }); });
    return s;
  }
  function choose(cat, n, used, avoid) {
    var pool = EX.filter(function (e) { return e.cat === cat && !used[e.id] && !used[e.name]; });
    var fresh = pool.filter(function (e) { return !avoid[e.id]; });
    var src = shuffle(fresh.length >= n ? fresh : pool);
    var out = [], hard = 0;
    src.forEach(function (e) { if (out.length < n && (e.lv < 2 || hard < 2)) { out.push(e.id); used[e.id] = used[e.name] = 1; if (e.lv === 2) hard++; } });
    src.forEach(function (e) { if (out.length < n && out.indexOf(e.id) < 0) { out.push(e.id); used[e.id] = used[e.name] = 1; } });
    return out;
  }
  function autoFocus() {
    var y = S.days[addDays(todayStr(), -1)];
    if (y && y.kick) return 'recovery';
    var w = { core: 3, lower: 3, full: 2, upper: 2 };
    var keys = Object.keys(w).filter(function (k) { return k !== S.history.lastFocus; });
    var total = keys.reduce(function (a, k) { return a + w[k]; }, 0), r = Math.random() * total;
    for (var i = 0; i < keys.length; i++) { r -= w[keys[i]]; if (r <= 0) return keys[i]; }
    return keys[0];
  }
  function makeWorkout(focus) {
    var used = {}, avoid = recentIds();
    var p = { date: todayStr(), focus: focus, warm: choose('warm', 4, used, avoid), main: [], cool: [] };
    if (focus === 'recovery') {
      p.main = choose('loosen', 8, used, avoid);
    } else {
      MAIN_MIX[focus].forEach(function (m) { p.main = p.main.concat(choose(m[0], m[1], used, avoid)); });
      p.main = shuffle(p.main);
    }
    p.cool = choose('cool', 4, used, avoid);
    return p;
  }
  function todayPlan() {
    if (!S.wplan || S.wplan.date !== todayStr()) { S.wplan = makeWorkout(autoFocus()); save(); }
    return S.wplan;
  }
  function buildSegments(p) {
    var segs = [{ kind: 'prep', sec: 5, phase: 'スタート' }];
    p.warm.forEach(function (id) { segs.push({ kind: 'work', ex: id, sec: 30, phase: '準備運動' }); });
    if (p.focus === 'recovery') {
      p.main.forEach(function (id) { segs.push({ kind: 'work', ex: id, sec: 60, phase: 'ほぐし' }); });
    } else {
      for (var r = 1; r <= 2; r++) {
        p.main.forEach(function (id, i) {
          segs.push({ kind: 'work', ex: id, sec: 40, phase: 'メイン ' + r + '周目' });
          var last = r === 2 && i === p.main.length - 1;
          segs.push({ kind: 'rest', sec: last ? 10 : 20, phase: last ? 'ストレッチへ' : '休けい' });
        });
      }
    }
    p.cool.forEach(function (id) { segs.push({ kind: 'work', ex: id, sec: 30, phase: 'ストレッチ' }); });
    return segs;
  }
  function totalMin(p) { return Math.round(buildSegments(p).reduce(function (a, s) { return a + s.sec; }, 0) / 60); }
  function ytUrl(e) { return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(e.name.replace(/（.*?）/g, '') + ' やり方 筋トレ'); }

  // ================= 音・声 =================
  var actx = null;
  function audio() {
    if (!actx) { var C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function beep(freq, dur, vol) {
    if (!S.settings.sound) return;
    var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = 'sine'; o.frequency.value = freq || 880;
    g.gain.setValueAtTime(vol || .3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (dur || .12));
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + (dur || .12) + .02);
  }
  var jaVoice = null;
  function findVoice() {
    if (!('speechSynthesis' in window)) return;
    var vs = speechSynthesis.getVoices().filter(function (v) { return /ja/i.test(v.lang); });
    jaVoice = vs.find(function (v) { return /Kyoko|O-ren|Hattori/i.test(v.name); }) || vs[0] || null;
  }
  if ('speechSynthesis' in window) { findVoice(); speechSynthesis.onvoiceschanged = findVoice; }
  function say(text) {
    if (!S.settings.voice || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP'; u.rate = 1.05; if (jaVoice) u.voice = jaVoice;
      speechSynthesis.speak(u);
    } catch (e) { /* 読み上げできない端末は無視 */ }
  }

  // ================= タイマー =================
  var T = null, wakeLock = null;
  function requestWake() {
    if (!('wakeLock' in navigator)) return;
    navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }).catch(function () {});
  }
  function releaseWake() { if (wakeLock) { wakeLock.release().catch(function () {}); wakeLock = null; } }

  function startTimer() {
    var p = todayPlan();
    audio(); say('さあ、始めるわよ');
    T = { plan: p, segs: buildSegments(p), i: -1, endAt: 0, remain: 0, paused: false, half: false, lastSec: null };
    T.total = T.segs.reduce(function (a, s) { return a + s.sec; }, 0);
    var el = document.createElement('div');
    el.className = 'timer'; el.id = 'timer';
    el.innerHTML =
      '<div class="timer-top"><span id="tStep"></span><span id="tLeft"></span></div>' +
      '<div class="timer-prog"><i id="tProg" style="width:0"></i></div>' +
      '<div class="timer-main">' +
        '<div class="timer-phase" id="tPhase"></div>' +
        '<div class="timer-name" id="tName"></div>' +
        '<div class="timer-side" id="tSide"></div>' +
        '<div class="ring"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="54" fill="none" stroke-width="8"/>' +
        '<circle class="fg" id="tRing" cx="60" cy="60" r="54" fill="none" stroke-width="8" stroke-linecap="round" stroke-dasharray="339.3" stroke-dashoffset="0"/></svg>' +
        '<div class="sec" id="tSec"></div></div>' +
        '<div class="timer-tip" id="tTip"></div>' +
        '<div class="timer-next" id="tNext"></div>' +
      '</div>' +
      '<div class="timer-ctrl">' +
        '<button class="btn" id="tQuit">やめる</button>' +
        '<button class="btn primary big" id="tPause">一時停止</button>' +
        '<button class="btn" id="tSkip">次へ ›</button>' +
      '</div>';
    document.body.appendChild(el);
    $('#tQuit').onclick = function () { if (confirm('ここでやめちゃう？（今回の分は記録されないわよ）')) stopTimer(); };
    $('#tPause').onclick = togglePause;
    $('#tSkip').onclick = function () { if (!T.paused) nextSeg(Date.now()); };
    requestWake();
    nextSeg(Date.now());
    T.iv = setInterval(tick, 200);
  }
  function segName(s) { return s.kind === 'work' ? EXMAP[s.ex].name : s.kind === 'rest' ? s.phase : '準備'; }
  function nextSeg(base) {
    T.i++;
    if (T.i >= T.segs.length) { finishWorkout(true); return; }
    var s = T.segs[T.i];
    T.endAt = base + s.sec * 1000; T.half = false; T.lastSec = null;
    var nx = T.segs.slice(T.i + 1).find(function (x) { return x.kind === 'work'; });
    if (T.i > 0) beep(s.kind === 'work' ? 1046 : 660, .25, .35);
    if (s.kind === 'prep') say('準備はいい？最初は、' + segName(nx) + 'よ');
    else if (s.kind === 'rest') say(nx ? 'はい、休憩よ。次は、' + segName(nx) : 'お疲れさま');
    else { var e = EXMAP[s.ex]; say(e.name + '。' + s.sec + '秒' + (e.side ? '。片側ずつね' : '') + (T.i > 1 && Math.random() < .3 ? '。いいわよ、その調子' : '')); }
    drawSeg();
  }
  function drawSeg() {
    var s = T.segs[T.i], el = $('#timer'); if (!el) return;
    el.className = 'timer ' + (s.kind === 'work' ? 'work' : 'rest');
    var nx = T.segs.slice(T.i + 1).find(function (x) { return x.kind === 'work'; });
    var e = s.kind === 'work' ? EXMAP[s.ex] : null;
    var works = T.segs.filter(function (x) { return x.kind === 'work'; }).length;
    var doneWorks = T.segs.slice(0, T.i + 1).filter(function (x) { return x.kind === 'work'; }).length;
    $('#tStep').textContent = doneWorks + ' / ' + works + ' 種目';
    $('#tPhase').textContent = s.phase;
    $('#tName').textContent = e ? e.name : (s.kind === 'prep' ? '始めるわよ♡' : '深呼吸して休憩よ');
    $('#tSide').textContent = e && e.side ? '片側ずつね（半分で反対側へ）' : '';
    $('#tTip').innerHTML = e ? icon('bulb') + ' ' + esc(e.point) : esc(nx ? EXMAP[nx.ex].steps[0] : '');
    $('#tNext').textContent = nx ? '次：' + EXMAP[nx.ex].name : '次：おわり';
  }
  function tick() {
    if (!T || T.paused) return;
    var now = Date.now();
    while (T && now >= T.endAt) { var base = T.endAt; nextSeg(base); if (!T) return; }
    var s = T.segs[T.i], left = Math.max(0, T.endAt - now), sec = Math.ceil(left / 1000);
    if (sec !== T.lastSec) {
      T.lastSec = sec;
      $('#tSec').textContent = sec;
      if (sec <= 3 && sec >= 1 && s.kind !== 'prep') beep(740, .08, .25);
    }
    var e = s.kind === 'work' ? EXMAP[s.ex] : null;
    if (e && e.side && !T.half && left <= s.sec * 500) {
      T.half = true; beep(990, .15); say('はい、反対側よ'); $('#tSide').textContent = '▶ 反対側よ';
    }
    $('#tRing').style.strokeDashoffset = String(339.3 * (1 - left / (s.sec * 1000)));
    var elapsed = T.segs.slice(0, T.i).reduce(function (a, x) { return a + x.sec; }, 0) + (s.sec - left / 1000);
    $('#tProg').style.width = Math.min(100, elapsed / T.total * 100) + '%';
    var rest = Math.max(0, Math.ceil(T.total - elapsed));
    $('#tLeft').textContent = '残り ' + Math.floor(rest / 60) + ':' + pad(rest % 60);
  }
  function togglePause() {
    if (!T) return;
    if (T.paused) {
      T.endAt = Date.now() + T.remain; T.paused = false;
      $('#tPause').textContent = '一時停止'; say('再開するわよ');
    } else {
      T.remain = T.endAt - Date.now(); T.paused = true;
      $('#tPause').textContent = '再開';
      if ('speechSynthesis' in window) speechSynthesis.cancel();
    }
  }
  function stopTimer() {
    if (T) clearInterval(T.iv);
    T = null; releaseWake();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    var el = $('#timer'); if (el) el.remove();
    render();
  }
  function finishWorkout(fromTimer) {
    var p = todayPlan();
    if (fromTimer && T) { clearInterval(T.iv); T = null; releaseWake(); beep(1046, .15); setTimeout(function () { beep(1568, .3); }, 160); say('お疲れさま！よく頑張ったわね！'); }
    var t = todayStr(), r = S.days[t] || {};
    r.home = (r.home || 0) + 1;
    r.workouts = (r.workouts || []).concat([{ focus: p.focus, main: p.main.slice() }]);
    delete r.rest;
    S.days[t] = r;
    S.history.workouts.push(p.warm.concat(p.main, p.cool));
    S.history.workouts = S.history.workouts.slice(-6);
    S.history.lastFocus = p.focus;
    save();
    showDone(p);
  }
  function showDone(p) {
    var cnt = {};
    p.main.forEach(function (id) { EXMAP[id].parts.forEach(function (pt) { cnt[pt] = (cnt[pt] || 0) + 1; }); });
    var parts = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 5);
    var html = '<div class="done-hero"><div class="cel-hero">' + mascot('cheer') + '<span class="cel-badge">' + icon('homefit') + '</span></div><h2>よく頑張ったわね！</h2>' +
      '<p class="muted small">' + icon(FOCUS[p.focus].icon) + ' ' + esc(FOCUS[p.focus].label) + 'の日・約' + totalMin(p) + '分</p>' +
      '<p style="margin:4px 0 0;font-weight:700;color:var(--pink)">ハートに ♥+20 たまったわよ♡</p></div>' +
      '<h3 class="sec">今日はここに効いたわよ</h3><div class="part-chips">' + parts.map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="card">' + p.main.map(function (id) { var e = EXMAP[id]; return '<div class="tip"><b>' + esc(e.name) + '</b><span class="small muted">' + esc(e.effect) + '</span></div>'; }).join('') + '</div>' +
      '<button class="btn primary block big" id="doneOk">' + icon('heart') + ' ハートを見にいく</button>';
    var el = $('#timer');
    if (el) {
      el.className = 'timer'; el.style.overflowY = 'auto';
      el.innerHTML = '<div style="max-width:520px;margin:0 auto;width:100%">' + html + '</div>';
      $('#doneOk').onclick = function () { el.remove(); go('home'); setTimeout(checkMilestones, 2600); };
    } else {
      openSheet(html, function (sh) { $('#doneOk', sh).onclick = function () { closeSheet(); go('home'); setTimeout(checkMilestones, 2600); }; });
    }
  }

  // ================= 献立 =================
  function slotKind(slot) { return /L$/.test(slot) ? 'lunch' : /Dm$/.test(slot) ? 'main' : 'side'; }
  // usedPro には主なたんぱく源と、似た料理のグループ（grp:〜）を入れる
  function pickRecipe(kind, usedIds, usedPro) {
    var recent = {}; S.history.recipes.slice(-24).forEach(function (id) { recent[id] = 1; });
    var pool = RC.filter(function (r) { return r.kind === kind && !usedIds[r.id] && (!r.pro || !usedPro[r.pro]) && (!r.grp || !usedPro['grp:' + r.grp]); });
    if (!pool.length) pool = RC.filter(function (r) { return r.kind === kind && !usedIds[r.id]; });
    var fresh = pool.filter(function (r) { return !recent[r.id]; });
    return pick(fresh.length ? fresh : pool);
  }
  function makePlan(key) {
    var usedIds = {}, usedPro = {}, p = { checked: {} };
    ['satL', 'sunL', 'satDm', 'sunDm', 'satDs', 'sunDs'].forEach(function (slot) {
      var r = pickRecipe(slotKind(slot), usedIds, usedPro);
      p[slot] = r.id; usedIds[r.id] = 1; if (r.pro) usedPro[r.pro] = 1; if (r.grp) usedPro['grp:' + r.grp] = 1;
      S.history.recipes.push(r.id);
    });
    S.history.recipes = S.history.recipes.slice(-60);
    S.plans[key] = p;
    Object.keys(S.plans).forEach(function (k) { if (diffDays(k, key) > 56) delete S.plans[k]; });
    save();
    return p;
  }
  function swapSlot(key, slot) {
    var p = S.plans[key], usedIds = {}, usedPro = {};
    SLOTS.forEach(function (s) {
      var r0 = RCMAP[p[s]]; usedIds[p[s]] = 1;
      if (s !== slot) { if (r0.pro) usedPro[r0.pro] = 1; if (r0.grp) usedPro['grp:' + r0.grp] = 1; }
    });
    var r = pickRecipe(slotKind(slot), usedIds, usedPro);
    p[slot] = r.id; S.history.recipes.push(r.id); S.history.recipes = S.history.recipes.slice(-60);
    save();
    toast('「' + r.name + '」に替えたわよ');
  }
  var FRACS = [[0.25, '1/4'], [1 / 3, '1/3'], [0.5, '1/2'], [2 / 3, '2/3'], [0.75, '3/4']];
  function parseAmt(a) {
    var m = a.match(/^(\d+)\/(\d+)([^\d\/].*)$/); if (m) return { v: m[1] / m[2], u: m[3] };
    m = a.match(/^(\d+(?:\.\d+)?)([^\d\/.].*)$/); if (m) return { v: +m[1], u: m[2] };
    return null;
  }
  function fmtNum(v) {
    var w = Math.floor(v + 1e-9), f = v - w;
    if (f < 0.02) return String(w);
    var fr = FRACS.find(function (x) { return Math.abs(x[0] - f) < 0.03; });
    if (fr) return w ? w + 'と' + fr[1] : fr[1];
    return String(r1(v));
  }
  function sumAmounts(list) {
    var parsed = list.map(parseAmt);
    if (parsed.every(function (p) { return p && p.u === parsed[0].u; })) {
      return fmtNum(parsed.reduce(function (a, p) { return a + p.v; }, 0)) + parsed[0].u;
    }
    return list.join('＋');
  }
  var CAT_ORDER = ['肉・魚', '野菜・きのこ', '卵・豆腐・乳', '主食・その他', '調味料'];
  function shoppingList(p) {
    var map = {};
    SLOTS.forEach(function (s) {
      RCMAP[p[s]].ing.forEach(function (it) {
        if (it[0] === 'ご飯') return;
        if (!map[it[0]]) map[it[0]] = { n: it[0], c: it[2], a: [] };
        map[it[0]].a.push(it[1]);
      });
    });
    var groups = {};
    Object.keys(map).forEach(function (k) { var it = map[k]; (groups[it.c] = groups[it.c] || []).push({ n: it.n, a: it.c === '調味料' ? '' : sumAmounts(it.a) }); });
    return CAT_ORDER.filter(function (c) { return groups[c]; }).map(function (c) { return { cat: c, items: groups[c] }; });
  }
  function recipeSheet(id) {
    var r = RCMAP[id];
    var kindLabel = { lunch: '昼の1品', main: '夜の主菜', side: '夜の副菜' }[r.kind];
    var html = '<div class="recipe"><span class="tag pink">' + kindLabel + '</span><span class="tag">約' + r.time + '分</span>' +
      '<h2>' + esc(r.name) + '</h2>' +
      '<div class="nutri">大人1人分の目安　<b>' + r.kcal + 'kcal</b>　糖質 <b>' + r.carb + 'g</b></div>' +
      '<h3 class="sec">材料（大人2人＋子ども1人分）</h3><ul class="ing">' +
      r.ing.map(function (it) { return '<li><span>' + esc(it[0]) + '</span><span>' + esc(it[1]) + '</span></li>'; }).join('') + '</ul>' +
      '<h3 class="sec">作り方</h3><ol class="steps">' +
      r.steps.map(function (s) { var kid = s.indexOf('【取り分け】') === 0; return '<li' + (kid ? ' class="kid"' : '') + '>' + (kid ? icon('kid') + ' <b>取り分け</b>　' + esc(s.replace('【取り分け】', '')) : esc(s)) + '</li>'; }).join('') + '</ol>' +
      '<h3 class="sec">子どもの分（2歳）</h3><div class="kidbox">' + (r.kid ? esc(r.kid) + '<br>' : '') +
      '<span class="small muted">子どもの分は、大人より薄味・小さめ・やわらかめにしてあげてね。ご飯・パン・麺は、子どもには普通の量で足してあげて。</span></div>' +
      (r.kind !== 'lunch' ? '<div class="note info">大人もご飯が食べたいなら、茶碗に軽く半分（75g）までにしておきなさい。それで ＋約117kcal・糖質 約27g よ。</div>' : '') +
      '<p class="tiny" style="margin-top:14px">※カロリー・糖質は食品成分表をもとにした目安です。</p></div>';
    openSheet(html);
  }

  // ================= バックアップ =================
  function markBackup() { S.meta.lastBackupAt = new Date().toISOString(); save(); }
  function exportBackup() {
    var data = JSON.stringify({ app: 'kicklife', version: 1, exportedAt: new Date().toISOString(), data: S });
    var name = 'kicklife-backup-' + todayStr() + '.json';
    var file;
    try { file = new File([data], name, { type: 'application/json' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: name }).then(function () { markBackup(); toast('バックアップできたわ。これで安心ね♡'); render(); })
        .catch(function (e) { if (e && e.name !== 'AbortError') downloadFile(data, name); });
      return;
    }
    downloadFile(data, name);
  }
  function downloadFile(data, name) {
    var url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    var a = document.createElement('a'); a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    markBackup(); toast('バックアップできたわ。これで安心ね♡'); render();
  }
  function importBackup(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var obj = JSON.parse(fr.result);
        if (!obj || obj.app !== 'kicklife' || !obj.data) throw new Error('format');
        if (!confirm('今のデータを、バックアップの内容で置きかえるわよ。いいの？')) return;
        S = fixUp(merge(defaults(), obj.data)); save(); render(); toast('バックアップを読み込んだわよ♡');
      } catch (e) { alert('あら、これはキックライフのバックアップファイルじゃないみたい。'); }
    };
    fr.readAsText(file);
  }
  function needBackupAsk() {
    var hasData = S.weights.length || Object.keys(S.days).length;
    if (!hasData) return false;
    var now = Date.now(), month = 30 * 86400000;
    var last = S.meta.lastBackupAt ? Date.parse(S.meta.lastBackupAt) : parse(S.meta.firstUse).getTime();
    var asked = S.meta.lastBackupAskAt ? Date.parse(S.meta.lastBackupAskAt) : 0;
    return now - last > month && now - asked > month;
  }

  // ================= 画面：ホーム =================
  var justPicked = null;
  function setDay(type) {
    // キックと家トレは同じ日に両方つけられる。休みは「何もしなかった日」なので、ほかとは一緒につけない。
    var t = todayStr(), r = S.days[t] || {}, gained = false;
    if (type === 'home') {
      if (r.home) toast('今日はもう家トレしたのね、えらいわ。もう1回やってもいいのよ');
      go('train'); return;
    }
    if (type === 'kick') {
      if (r.kick) { delete r.kick; toast('キックの記録を取り消したわよ'); }
      else { r.kick = true; delete r.rest; gained = true; toast('いってらっしゃい！思いっきり蹴ってきなさい ♥+30'); }
    } else {
      if (r.rest) { delete r.rest; toast('休みの記録を取り消したわよ'); }
      else if (r.kick || r.home) { toast('今日はもう動いた日だから、休みはつけなくていいのよ♡'); return; }
      else { r.rest = true; gained = true; toast('休むのも大事よ。ゆっくりしなさいな ♥+5'); }
    }
    S.days[t] = r; cleanDay(t);
    if (gained) { flyFrom = type; justPicked = type; }
    save(); render(); setTimeout(checkMilestones, 2200);
  }
  // ホームの一番上で、キャラが状況に合わせて話しかける
  function homeTalk(t, cur) {
    if (!S.profile.height || !S.profile.targetWeight)
      return talk('はじめまして♡ まずは身長と目標体重を教えてちょうだい。目標まであとどれくらいか、一緒に見ていきましょ。', 'wink',
        '<button class="btn purple sm" data-go="settings">身長と目標を設定する</button>');
    if (needBackupAsk())
      return talk('そろそろバックアップしときなさい。記録はこのiPhoneの中にしかないのよ。月に1回書き出しておけば安心でしょ？', 'smile',
        '<button class="btn primary sm" id="bkNow">' + icon('cloud') + ' 今すぐ書き出す</button><button class="btn sm" id="bkLater">あとでね</button>');
    if (cur && cur.kick && cur.home) return talk('キックも家トレも！？今日のあなた、最高じゃないの♡', 'cheer');
    if (cur && cur.kick) return talk('キックお疲れさま！思いっきり蹴ってきた？', 'cheer');
    if (cur && cur.home) return talk('家トレお疲れさま。コツコツ続けてるの、ちゃんと見てるわよ♡', 'cheer');
    if (cur && cur.rest) return talk('今日はお休みね。休むのも大事なお仕事よ。', 'smile');
    var y = S.days[addDays(t, -1)];
    if (y && y.kick) return talk('昨日のキック、お疲れさま！今日の家トレは「ほぐし」にしておいたわよ。', 'wink',
      '<button class="btn sm" data-go="train">' + icon('leaf') + ' ほぐしを見る</button>');
    var pts = heartPoints(), left = HEART_CAP - pts % HEART_CAP;
    if (pts > 0 && left <= 30) return talk('あとちょっとでハートが満タンよ！キック1回で届いちゃうわ♡', 'wink');
    var hr = new Date().getHours();
    if (hr >= 5 && hr < 11) return talk('おはよう♡ 今日はキックの日？それとも家トレの日？', 'wink');
    if (hr >= 11 && hr < 17) return talk('こんにちは♡ 今日やったことは、ここで教えてちょうだい。', 'smile');
    if (hr >= 17 && hr < 23) return talk('今日もお疲れさま。なにしたか教えて？なにもしなかった日は「休み」でいいのよ。', 'smile');
    return talk('こんな時間までお疲れさま。記録したら、早く寝なさいな♡', 'wink');
  }
  function stat(ic, num, unit, cap, color) {
    return '<div class="stat ' + (color || '') + '"><span class="st-ic">' + icon(ic) + '</span><div class="num">' + num + '<small>' + unit + '</small></div><div class="cap">' + cap + '</div></div>';
  }
  function viewHome() {
    var t = todayStr(), w = dow(t), cur = S.days[t];
    var h = homeTalk(t, cur);
    h += heartCard();

    // 今日の記録（この画面の主役）
    var on = { kick: !!(cur && cur.kick), home: !!(cur && cur.home), rest: !!(cur && cur.rest) };
    h += '<div class="card glow today-card"><div class="card-head"><div class="card-title">今日はなにしたの？</div><span class="tiny">' + jp(t) + '</span></div><div class="today-pick">' +
      ['kick', 'home', 'rest'].map(function (k) {
        var cnt = k === 'home' && cur && cur.home > 1 ? '<span class="cnt">×' + cur.home + '</span>' : '';
        return '<button class="pick ' + k + (on[k] ? ' on' : '') + (justPicked === k ? ' just' : '') + '" data-day="' + k + '" aria-pressed="' + on[k] + '">' +
          '<span class="pk-ic">' + icon(DAYTYPE[k].icon) + (on[k] ? '<span class="pk-ok">' + icon('check') + '</span>' : '') + '</span>' +
          '<span class="lbl">' + DAYTYPE[k].label + cnt + '</span></button>';
      }).join('') + '</div>' +
      '<p class="hint">キックと家トレ、両方やった日は両方押していいのよ♡</p>';
    justPicked = null;
    h += '<div class="week">';
    for (var i = 6; i >= 0; i--) {
      var d = addDays(t, -i);
      h += '<div class="wd' + (i === 0 ? ' today' : '') + '"><span>' + WD[dow(d)] + '</span><div class="st">' + stamps(S.days[d]) + '</div></div>';
    }
    h += '</div></div>';

    var mon = t.slice(0, 7);
    h += '<div class="stats">' + stat('flame', streak(), '日', '連続記録', 'pink') + stat('glove', countType('kick', mon), '回', '今月のキック') +
      stat('homefit', countType('home', mon), '回', '今月の家トレ', 'purple') + '</div>';

    // 体重（1行にまとめて、タップで記録へ）
    var lw = latestWeight(), sw = startWeight(), tw = +S.profile.targetWeight;
    h += '<h3 class="sec">からだ</h3><button class="row-card" data-go="record"><span class="ti pink">' + icon('scale') + '</span><span class="rc-body">';
    if (lw) {
      var dl = sw ? lw.weight - sw : null;
      h += '<span class="rc-title">' + fmtKg(lw.weight) + '<small> kg</small>' + (dl != null ? '<span class="delta ' + (dl <= 0 ? 'down' : 'up') + '">開始から ' + sign(dl) + 'kg</span>' : '') + '</span>';
      if (tw && sw && sw > tw) {
        var prog = Math.max(0, Math.min(1, (sw - lw.weight) / (sw - tw)));
        h += '<span class="bar"><i style="width:' + (prog * 100) + '%"></i></span><span class="rc-sub">' +
          (lw.weight <= tw ? '目標達成よ！' : '目標 ' + fmtKg(tw) + 'kg まで あと ' + fmtKg(lw.weight - tw) + 'kg（' + Math.round(prog * 100) + '%）') + '</span>';
      } else {
        h += '<span class="rc-sub">最後の記録：' + jp(lw.date) + '</span>';
      }
    } else {
      h += '<span class="rc-title">体重を記録する</span><span class="rc-sub">まだ記録がないわね。まずは今日の体重からいきましょ。</span>';
    }
    h += '</span>' + icon('chev', 'rc-chev') + '</button>';

    // ごはん
    h += '<h3 class="sec">ごはん</h3>';
    if (w >= 1 && w <= 3) {
      var tips = window.HOME_MEAL_TIPS;
      h += '<div class="card soft">' + ttl('house', '今日は実家ごはんの日', 'purple') + '<p class="small muted" style="margin:0">' + esc(tips[dayIndex(t) % tips.length]) + '</p>' +
        '<p class="tiny" style="margin:8px 0 0">週末の献立は木曜日に出してあげるわね。</p></div>';
    } else if (w === 4 || w === 5) {
      var bt = window.BENTO_TIPS[dayIndex(t) % window.BENTO_TIPS.length];
      h += '<div class="card soft">' + ttl('bento', '今日のお弁当のコツ') + '<p style="margin:0 0 2px;font-weight:700">' + esc(bt.t) + '</p><p class="small muted" style="margin:0">' + esc(bt.d) + '</p></div>' +
        '<button class="row-card" data-go="meal"><span class="ti purple">' + icon('bowl') + '</span><span class="rc-body"><span class="rc-title">今週末の献立、できてるわよ</span>' +
        '<span class="rc-sub">買い物リストもつけておいたから、使ってちょうだい</span></span>' + icon('chev', 'rc-chev') + '</button>';
    } else {
      var key = weekendKey(t), p = S.plans[key] || makePlan(key), pre = w === 6 ? 'sat' : 'sun';
      h += '<div class="card soft">' + ttl('bowl', '今日のごはん', 'purple') +
        '<div class="meal-row"><span class="kind">昼</span><button class="mname" data-recipe="' + p[pre + 'L'] + '">' + esc(RCMAP[p[pre + 'L']].name) + '</button></div>' +
        '<div class="meal-row"><span class="kind">夜</span><button class="mname" data-recipe="' + p[pre + 'Dm'] + '">' + esc(RCMAP[p[pre + 'Dm']].name) + '<small>＋ ' + esc(RCMAP[p[pre + 'Ds']].name) + '</small></button></div>' +
        '<button class="btn block" style="margin-top:8px" data-go="meal">' + icon('cart') + ' 週末の献立・買い物リスト</button></div>';
    }
    return h;
  }
  function bindHome(v) {
    $all('[data-day]', v).forEach(function (b) { b.onclick = function () { setDay(b.dataset.day); }; });
    var bn = $('#bkNow', v), bl = $('#bkLater', v);
    if (bn) bn.onclick = function () { S.meta.lastBackupAskAt = new Date().toISOString(); save(); exportBackup(); };
    if (bl) bl.onclick = function () { S.meta.lastBackupAskAt = new Date().toISOString(); save(); render(); };
    animateHeart();
  }

  // ================= 画面：家トレ =================
  function exItem(id, no, secLabel) {
    var e = EXMAP[id];
    return '<li><details class="ex"><summary><span class="no">' + no + '</span><span class="nm">' + esc(e.name) + (e.side ? ' <span class="tag">左右</span>' : '') +
      '<br><span class="sec-t">' + esc(secLabel) + '</span></span><span class="chev">' + icon('chev') + '</span></summary>' +
      '<div class="ex-body"><ol>' + e.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<div class="pt">' + icon('bulb') + ' ' + esc(e.point) + '</div><div class="ef">' + icon('sparkle') + ' ' + esc(e.effect) + '</div>' +
      '<div>' + e.parts.map(function (p) { return '<span class="tag purple">' + esc(p) + '</span>'; }).join('') + '</div>' +
      '<a class="yt" href="' + ytUrl(e) + '" target="_blank" rel="noopener">' + icon('play') + ' YouTubeで動きを見る</a></div></details></li>';
  }
  function viewTrain() {
    var t = todayStr(), cur = S.days[t], p = todayPlan(), f = FOCUS[p.focus];
    var h = '<h2 class="page-title">今日の家トレ</h2>';
    if (cur && cur.home) {
      h += talk('今日の家トレ' + (cur.home > 1 ? '（' + cur.home + '回）' : '') + 'は完了よ！' + (cur.kick ? 'キックも家トレもやるなんて、やるじゃないの♡' : 'お疲れさま。') + 'もう1回やってもいいのよ。', 'cheer',
        '<button class="link small" id="undoHome">家トレの記録を1回分取り消す</button>');
    } else if (cur && cur.kick) {
      h += talk('今日はキックの日ね。家トレはお休みでいいのよ。やりたい気分の時だけどうぞ。やったらちゃんと記録されるわよ♡', 'wink');
    } else {
      h += talk('今日は「' + esc(f.label) + '」の日よ。' + esc(f.desc) + '。', 'wink');
    }
    h += '<div class="card glow"><div class="card-head">' + ttl(f.icon, esc(f.label) + 'の日') + '<span class="tag pink">約' + totalMin(p) + '分</span></div>' +
      '<div class="chips" style="margin:4px 0 14px">' + Object.keys(FOCUS).map(function (k) {
        return '<button class="chip' + (k === p.focus ? ' on' : '') + '" data-focus="' + k + '">' + icon(FOCUS[k].icon) + ' ' + FOCUS[k].label + '</button>';
      }).join('') + '</div>' +
      '<button class="btn primary block big" id="startT">' + icon('play') + ' スタート</button>' +
      '<div class="btn-row" style="margin-top:8px"><button class="btn" id="reroll">' + icon('shuffle') + ' 別のメニューにする</button></div></div>';

    var mainLabel = p.focus === 'recovery' ? '60秒ずつ' : '40秒動いて20秒休む × 2周';
    h += '<h3 class="sec">準備運動（30秒ずつ）</h3><div class="card"><ul class="ex-list">' + p.warm.map(function (id, i) { return exItem(id, i + 1, '30秒'); }).join('') + '</ul></div>';
    h += '<h3 class="sec">' + (p.focus === 'recovery' ? 'ほぐし' : 'メイン') + '（' + mainLabel + '）</h3><div class="card"><ul class="ex-list">' +
      p.main.map(function (id, i) { return exItem(id, i + 1, p.focus === 'recovery' ? '60秒' : '40秒 × 2周'); }).join('') + '</ul></div>';
    h += '<h3 class="sec">ストレッチ（30秒ずつ）</h3><div class="card"><ul class="ex-list">' + p.cool.map(function (id, i) { return exItem(id, i + 1, '30秒'); }).join('') + '</ul></div>';
    h += '<div class="center" style="margin:6px 0 10px"><button class="link small" id="doneNoTimer">タイマーを使わずにやった → 記録する</button></div>';
    h += '<p class="tiny center">器具なし・ジャンプなしのメニューよ。痛いところがある時は、むりしちゃダメ。</p>';
    return h;
  }
  function bindTrain(v) {
    $('#startT', v).onclick = startTimer;
    $('#reroll', v).onclick = function () { S.wplan = makeWorkout(S.wplan.focus); save(); render(); toast('メニューを作り直したわよ'); };
    $all('[data-focus]', v).forEach(function (b) { b.onclick = function () { S.wplan = makeWorkout(b.dataset.focus); save(); render(); }; });
    $('#doneNoTimer', v).onclick = function () { if (confirm('今日の家トレ、記録しておく？')) finishWorkout(false); };
    var u = $('#undoHome', v);
    if (u) u.onclick = function () {
      if (!confirm('家トレの記録を1回分取り消すわよ。いいの？')) return;
      var t = todayStr(), r = S.days[t];
      r.home = Math.max(0, (r.home || 0) - 1);
      if (r.workouts) r.workouts.pop();
      if (!r.home) { delete r.home; delete r.workouts; }
      cleanDay(t); save(); render();
    };
  }

  // ================= 画面：ごはん =================
  var mealSeg = 'plan';
  function viewMeal() {
    var t = todayStr(), w = dow(t), key = weekendKey(t);
    var h = '<h2 class="page-title">ごはん</h2><div class="seg">' +
      [['plan', '週末の献立'], ['shop', '買い物リスト'], ['tips', '平日のコツ']].map(function (s) {
        return '<button data-seg="' + s[0] + '" class="' + (mealSeg === s[0] ? 'on' : '') + '">' + s[1] + '</button>';
      }).join('') + '</div>';
    var early = w >= 1 && w <= 3 && !S.plans[key];
    if (mealSeg === 'tips') {
      h += '<div class="card">' + ttl('bento', 'お弁当・テイクアウトの選び方（木・金）') +
        window.BENTO_TIPS.map(function (x) { return '<div class="tip"><b>' + esc(x.t) + '</b><span class="small muted">' + esc(x.d) + '</span></div>'; }).join('') + '</div>' +
        '<div class="card">' + ttl('house', '実家ごはんの日（月〜水）', 'purple') +
        window.HOME_MEAL_TIPS.map(function (x) { return '<div class="tip small">' + esc(x) + '</div>'; }).join('') + '</div>';
      return h;
    }
    if (early) {
      h += '<div class="card purple center"><div class="card-title" style="justify-content:center"><span class="ti purple">' + icon('calendar') + '</span><span>週末の献立は木曜日に出してあげるわ</span></div><p class="small muted">' + jp(key) + '・' + jp(addDays(key, 1)) + 'の分よ。待ちきれないなら先に見てもいいわよ♡</p>' +
        '<button class="btn purple" id="earlyPlan">先に見る</button></div>';
      h += recipeIndex();
      return h;
    }
    var p = S.plans[key] || makePlan(key);
    if (mealSeg === 'shop') {
      var groups = shoppingList(p), all = 0, done = 0;
      var body = groups.map(function (g) {
        return '<div class="shop-group"><h4>' + esc(g.cat) + (g.cat === '調味料' ? '（家にあるか確認）' : '') + '</h4>' + g.items.map(function (it) {
          all++; var c = !!p.checked[it.n]; if (c) done++;
          return '<label class="shop-item' + (c ? ' done' : '') + '"><input type="checkbox" data-shop="' + esc(it.n) + '"' + (c ? ' checked' : '') + '><span class="nm">' + esc(it.n) + '</span><span class="am">' + esc(it.a) + '</span></label>';
        }).join('') + '</div>';
      }).join('');
      h += '<div class="card"><div class="card-head">' + ttl('cart', md(key) + '〜' + md(addDays(key, 1)) + ' の4食分') + '<span class="tag">' + done + '/' + all + '</span></div>' +
        '<p class="tiny" style="margin:0">大人2人＋子ども1人分よ。ご飯は家にあるでしょうから外してあるわ。</p>' + body +
        '<button class="btn block" style="margin-top:14px" id="shopClear">チェックをすべて外す</button></div>';
      return h;
    }
    function lunchCard(dayLabel, slot) {
      var r = RCMAP[p[slot]];
      return '<div class="meal-row"><span class="kind">昼</span><button class="mname" data-recipe="' + r.id + '">' + esc(r.name) + '<small>' + r.kcal + 'kcal・糖質' + r.carb + 'g・約' + r.time + '分</small></button><button class="btn sm" data-swap="' + slot + '">替える</button></div>';
    }
    function dinnerRows(mSlot, sSlot) {
      var m = RCMAP[p[mSlot]], s = RCMAP[p[sSlot]];
      return '<div class="meal-row"><span class="kind">主菜</span><button class="mname" data-recipe="' + m.id + '">' + esc(m.name) + '<small>' + m.kcal + 'kcal・糖質' + m.carb + 'g・約' + m.time + '分</small></button><button class="btn sm" data-swap="' + mSlot + '">替える</button></div>' +
        '<div class="meal-row"><span class="kind">副菜</span><button class="mname" data-recipe="' + s.id + '">' + esc(s.name) + '<small>' + s.kcal + 'kcal・糖質' + s.carb + 'g</small></button><button class="btn sm" data-swap="' + sSlot + '">替える</button></div>' +
        '<div class="nutri">夜の合計（大人1人）　<b>' + (m.kcal + s.kcal) + 'kcal</b>　糖質 <b>' + (m.carb + s.carb) + 'g</b></div>';
    }
    [['sat', key], ['sun', addDays(key, 1)]].forEach(function (d) {
      h += '<div class="card"><div class="meal-day">' + jp(d[1]) + '</div>' + lunchCard('', d[0] + 'L') +
        '<div style="height:6px"></div><div class="meal-day" style="color:var(--purple)">夜</div>' + dinnerRows(d[0] + 'Dm', d[0] + 'Ds') + '</div>';
    });
    h += '<p class="tiny">料理名をタップすると、材料と作り方が見られるわよ。カロリー・糖質は大人1人分の目安ね。</p>';
    h += recipeIndex();
    return h;
  }
  function recipeIndex() {
    var kinds = [['lunch', '昼の1品'], ['main', '夜の主菜'], ['side', '夜の副菜']];
    return '<h3 class="sec">レシピをぜんぶ見る</h3>' + kinds.map(function (k) {
      var list = RC.filter(function (r) { return r.kind === k[0]; });
      return '<div class="card"><details class="ex"><summary><span class="nm">' + k[1] + '（' + list.length + '品）</span><span class="chev">' + icon('chev') + '</span></summary><div>' +
        list.map(function (r) { return '<div class="meal-row"><button class="mname" data-recipe="' + r.id + '">' + esc(r.name) + '<small>' + r.kcal + 'kcal・糖質' + r.carb + 'g</small></button></div>'; }).join('') +
        '</div></details></div>';
    }).join('');
  }
  function bindMeal(v) {
    var key = weekendKey(todayStr());
    $all('[data-seg]', v).forEach(function (b) { b.onclick = function () { mealSeg = b.dataset.seg; render(); }; });
    $all('[data-swap]', v).forEach(function (b) { b.onclick = function () { swapSlot(key, b.dataset.swap); render(); }; });
    $all('[data-shop]', v).forEach(function (c) {
      c.onchange = function () {
        var p = S.plans[key]; if (c.checked) p.checked[c.dataset.shop] = 1; else delete p.checked[c.dataset.shop];
        save(); c.closest('.shop-item').classList.toggle('done', c.checked);
        var all = $all('[data-shop]', v).length, done = $all('[data-shop]:checked', v).length;
        var tg = $('.card-head .tag', v); if (tg) tg.textContent = done + '/' + all;
      };
    });
    var sc = $('#shopClear', v);
    if (sc) sc.onclick = function () { S.plans[key].checked = {}; save(); render(); };
    var ep = $('#earlyPlan', v);
    if (ep) ep.onclick = function () { makePlan(key); render(); };
  }

  // ================= 画面：記録 =================
  var chartRange = 30, calOffset = 0;
  function viewRecord() {
    var t = todayStr(), lw = latestWeight(), sw = startWeight(), tw = +S.profile.targetWeight;
    var todays = S.weights.find(function (w) { return w.date === t; });
    var h = '<h2 class="page-title">記録</h2>';
    h += '<div class="card glow">' + ttl('scale', '体重を記録') + '<div class="form-grid">' +
      '<div class="field full"><label for="wDate">日付</label><input type="date" id="wDate" value="' + t + '" max="' + t + '"></div>' +
      '<div class="field"><label for="wKg">体重（kg）</label><input type="number" id="wKg" inputmode="decimal" step="0.1" min="20" max="200" placeholder="例 58.4" value="' + (todays ? todays.weight : '') + '"></div>' +
      '<div class="field"><label for="wFat">体脂肪率（%・任意）</label><input type="number" id="wFat" inputmode="decimal" step="0.1" min="3" max="70" placeholder="なしでOK" value="' + (todays && todays.fat ? todays.fat : '') + '"></div>' +
      '</div><button class="btn primary block" style="margin-top:12px" id="wSave">記録する</button></div>';

    // 数字のまとめ
    if (lw) {
      var b = bmi(lw.weight);
      h += '<div class="stats" style="margin-bottom:12px">' +
        '<div class="stat pink"><div class="num">' + fmtKg(lw.weight) + '<small>kg</small></div><div class="cap">いま</div></div>' +
        '<div class="stat"><div class="num" style="font-size:22px">' + (sw ? sign(lw.weight - sw) : '−') + '<small>kg</small></div><div class="cap">開始から</div></div>' +
        '<div class="stat purple"><div class="num" style="font-size:22px">' + (tw ? (lw.weight <= tw ? '達成' : fmtKg(lw.weight - tw)) : '−') + (tw && lw.weight > tw ? '<small>kg</small>' : '') + '</div><div class="cap">目標まで</div></div></div>';
      h += '<div class="card"><div class="small">' +
        (b ? 'BMI <b>' + b.toFixed(1) + '</b>' : '<span class="muted">身長を入れてくれたらBMIも出すわよ</span>') +
        (lw.fat ? '　体脂肪率 <b>' + lw.fat + '%</b>' : '') + '</div>' + paceNotes(lw) + '</div>';
    }

    // グラフ
    h += '<h3 class="sec">体重の推移</h3><div class="card"><div class="chips" style="margin-bottom:10px">' +
      [[30, '1か月'], [90, '3か月'], [0, 'ぜんぶ']].map(function (r) { return '<button class="chip' + (chartRange === r[0] ? ' on' : '') + '" data-range="' + r[0] + '">' + r[1] + '</button>'; }).join('') +
      '</div><div class="chart-wrap" id="chart">' + chartSvg() + '</div></div>';

    // カレンダー
    h += '<h3 class="sec">カレンダー</h3><div class="card">' + calendar() + '</div>';

    // 履歴
    var list = sortedWeights().reverse();
    h += '<h3 class="sec">体重の記録一覧</h3><div class="card">' + (list.length ? list.slice(0, 60).map(function (w) {
      return '<div class="hist-item"><span class="dt">' + md(w.date) + '（' + WD[dow(w.date)] + '）</span><span class="w">' + fmtKg(w.weight) + ' kg' + (w.fat ? '<span class="tiny">　' + w.fat + '%</span>' : '') + '</span><button class="x" data-del="' + w.date + '" aria-label="' + md(w.date) + 'の記録を消す">×</button></div>';
    }).join('') : '<p class="small muted" style="margin:0">まだ記録がないわね。</p>') + '</div>';
    return h;
  }
  function paceNotes(lw) {
    var out = '', tw = +S.profile.targetWeight, slope = recentSlope();
    if (slope === null) out += '<div class="note info">2週間くらい記録がたまったら、このペースでいつ目標に届きそうか教えてあげるわね。</div>';
    else {
      var perWeek = slope * 7;
      if (tw && lw.weight > tw && slope < -0.005) {
        var days = Math.ceil((lw.weight - tw) / -slope);
        out += '<div class="note good">最近は 1週間に <b>' + sign(perWeek) + 'kg</b> のペースよ。このままいけば <b>' + jp(addDays(todayStr(), days)) + '</b> ごろには目標に届きそう♡</div>';
      } else if (slope < -0.005) {
        out += '<div class="note good">最近は 1週間に <b>' + sign(perWeek) + 'kg</b> のペース。いい感じじゃない♡</div>';
      } else {
        out += '<div class="note info">最近は横ばいか、ちょっと増え気味ね（1週間に ' + sign(perWeek) + 'kg）。でも体重なんて日によってゆれるものよ。気にしすぎないで続けなさい。</div>';
      }
      if (perWeek < -0.75) out += '<div class="note warn">ちょっとペースが速すぎるわよ。ちゃんと食べてる？むりは禁物よ。</div>';
    }
    out += planNote(lw.weight);
    return out;
  }
  function planNote(cur) {
    var tw = +S.profile.targetWeight, td = S.profile.targetDate;
    if (!tw || !td || cur <= tw) return '';
    var days = diffDays(todayStr(), td);
    if (days <= 0) return '<div class="note info">目標の日付を過ぎちゃったわね。設定画面で新しい日付にしておきましょ。</div>';
    var perMonth = (cur - tw) / (days / 30.4);
    if (perMonth > 2) return '<div class="note warn">目標の日付までだと、月 <b>' + perMonth.toFixed(1) + 'kg</b> も減らさなきゃいけないのよ。むりのない目安は月1〜2kg。日付をちょっと先にしたって、誰も怒らないわ。</div>';
    return '<div class="note info">目標の日付までは、月 <b>' + perMonth.toFixed(1) + 'kg</b> ペースね。むりのない範囲よ。</div>';
  }

  // グラフ（体重1本＋目標の点線）
  var CH = { w: 340, h: 200, l: 36, r: 12, t: 14, b: 26 };
  var chartPts = [];
  function chartSvg() {
    var all = sortedWeights(), t = todayStr();
    var pts = chartRange ? all.filter(function (w) { return diffDays(w.date, t) <= chartRange; }) : all;
    if (pts.length < 2) return '<p class="small muted" style="margin:0">記録が2回以上になったら、グラフを描いてあげるわね。</p>';
    var tw = +S.profile.targetWeight;
    var x0 = pts[0].date, span = Math.max(1, diffDays(x0, pts[pts.length - 1].date));
    var ys = pts.map(function (p) { return p.weight; });
    var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
    if (tw && tw > lo - 3) lo = Math.min(lo, tw);
    lo = Math.floor(lo - 0.5); hi = Math.ceil(hi + 0.5);
    if (hi - lo < 2) hi = lo + 2;
    var W = CH.w - CH.l - CH.r, H = CH.h - CH.t - CH.b;
    function X(d) { return CH.l + diffDays(x0, d) / span * W; }
    function Y(v) { return CH.t + (hi - v) / (hi - lo) * H; }
    var s = '<svg viewBox="0 0 ' + CH.w + ' ' + CH.h + '" role="img" aria-label="体重の推移グラフ">';
    var step = Math.max(1, Math.ceil((hi - lo) / 4));
    for (var g = lo; g <= hi; g += step) {
      s += '<line x1="' + CH.l + '" x2="' + (CH.w - CH.r) + '" y1="' + Y(g) + '" y2="' + Y(g) + '" stroke="#f5dde6" stroke-width="1"/>' +
        '<text x="' + (CH.l - 6) + '" y="' + (Y(g) + 4) + '" fill="#b298a6" font-size="10" text-anchor="end">' + g + '</text>';
    }
    s += '<text x="' + CH.l + '" y="' + (CH.h - 6) + '" fill="#b298a6" font-size="10">' + md(x0) + '</text>' +
      '<text x="' + (CH.w - CH.r) + '" y="' + (CH.h - 6) + '" fill="#b298a6" font-size="10" text-anchor="end">' + md(pts[pts.length - 1].date) + '</text>';
    if (tw && tw >= lo && tw <= hi) {
      s += '<line x1="' + CH.l + '" x2="' + (CH.w - CH.r) + '" y1="' + Y(tw) + '" y2="' + Y(tw) + '" stroke="#9466c9" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<text x="' + (CH.w - CH.r) + '" y="' + (Y(tw) - 5) + '" fill="#7a4fb0" font-size="10" text-anchor="end">目標 ' + fmtKg(tw) + 'kg</text>';
    }
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p.date).toFixed(1) + ' ' + Y(p.weight).toFixed(1); }).join(' ');
    s += '<path d="' + d + '" fill="none" stroke="#d94f86" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    chartPts = pts.map(function (p) { return { x: X(p.date), y: Y(p.weight), p: p }; });
    var last = chartPts[chartPts.length - 1];
    s += '<circle cx="' + last.x + '" cy="' + last.y + '" r="4" fill="#d94f86" stroke="#ffffff" stroke-width="2"/>' +
      '<text x="' + Math.min(last.x, CH.w - CH.r - 2) + '" y="' + (last.y - 9) + '" fill="#4b3640" font-size="11" font-weight="700" text-anchor="end">' + fmtKg(last.p.weight) + '</text>';
    s += '<line id="chX" x1="0" x2="0" y1="' + CH.t + '" y2="' + (CH.h - CH.b) + '" stroke="#86687a" stroke-width="1" opacity="0"/>' +
      '<circle id="chDot" r="5" fill="#d94f86" stroke="#ffffff" stroke-width="2" opacity="0"/>' +
      '<rect x="' + CH.l + '" y="0" width="' + W + '" height="' + CH.h + '" fill="transparent" id="chHit"/></svg>' +
      '<div class="chart-tip" id="chTip" hidden></div>' +
      '<div class="chart-legend"><span><i></i>体重</span>' + (tw && tw >= lo && tw <= hi ? '<span><i class="dash"></i>目標</span>' : tw ? '<span>目標 ' + fmtKg(tw) + 'kg はグラフの下のほう</span>' : '') + '</div>';
    return s;
  }
  function bindChart(v) {
    var hit = $('#chHit', v); if (!hit) return;
    var svg = hit.ownerSVGElement, tip = $('#chTip', v), xl = $('#chX', v), dot = $('#chDot', v);
    function show(ev) {
      var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * CH.w;
      var best = chartPts.reduce(function (a, p) { return Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a; });
      xl.setAttribute('x1', best.x); xl.setAttribute('x2', best.x); xl.setAttribute('opacity', '.5');
      dot.setAttribute('cx', best.x); dot.setAttribute('cy', best.y); dot.setAttribute('opacity', '1');
      tip.hidden = false;
      tip.innerHTML = md(best.p.date) + '（' + WD[dow(best.p.date)] + '）<b> ' + fmtKg(best.p.weight) + 'kg</b>' + (best.p.fat ? '・' + best.p.fat + '%' : '');
      tip.style.left = Math.max(60, Math.min(r.width - 60, best.x / CH.w * r.width)) + 'px';
      tip.style.top = (best.y / CH.h * r.height) + 'px';
    }
    function hide() { tip.hidden = true; xl.setAttribute('opacity', '0'); dot.setAttribute('opacity', '0'); }
    hit.addEventListener('pointerdown', show); hit.addEventListener('pointermove', show);
    hit.addEventListener('pointerleave', hide); hit.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse') return; setTimeout(hide, 1500); });
  }
  function calendar() {
    var now = new Date(), base = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
    var y = base.getFullYear(), m = base.getMonth(), first = base.getDay(), days = new Date(y, m + 1, 0).getDate(), t = todayStr();
    var wset = {}; S.weights.forEach(function (w) { wset[w.date] = 1; });
    var h = '<div class="cal-head"><button class="btn sm" id="calPrev" aria-label="前の月">‹</button><b>' + y + '年' + (m + 1) + '月</b><button class="btn sm" id="calNext" aria-label="次の月"' + (calOffset >= 0 ? ' disabled style="opacity:.3"' : '') + '>›</button></div><div class="cal">';
    WD.forEach(function (d) { h += '<div class="dn">' + d + '</div>'; });
    for (var i = 0; i < first; i++) h += '<div class="d blank"></div>';
    var k = 0, hm = 0;
    for (var dd = 1; dd <= days; dd++) {
      var ds = y + '-' + pad(m + 1) + '-' + pad(dd), rec = S.days[ds];
      k += times(rec, 'kick'); hm += times(rec, 'home');
      var inner = (wset[ds] ? '<i class="wdot"></i>' : '') + '<span class="dn2">' + dd + '</span>' + stamps(rec);
      if (ds <= t) h += '<button class="d tap' + (ds === t ? ' today' : '') + '" data-cal="' + ds + '" aria-label="' + jp(ds) + 'の記録を見る">' + inner + '</button>';
      else h += '<div class="d future">' + inner + '</div>';
    }
    h += '</div><div class="cal-legend"><span><i class="sd kick">' + icon('glove') + '</i>キック ' + k + '回</span><span><i class="sd home">' + icon('homefit') + '</i>家トレ ' + hm + '回</span>' +
      '<span><i class="sd rest">' + icon('moon') + '</i>休み</span><span><i class="wdot"></i>体重を記録</span></div>' +
      '<p class="hint">' + icon('pencil') + ' 日付をタップすると、その日の記録を直せるわよ</p>';
    return h;
  }
  // 過去の日の記録を直すシート（カレンダーの日付から開く）
  function daySheet(ds) {
    function body() {
      var r = S.days[ds] || {}, wt = S.weights.find(function (x) { return x.date === ds; });
      var moved = !!(r.kick || r.home);
      function row(k, ctrl) {
        return '<div class="ds-row ' + k + '"><span class="sd ' + k + '">' + icon(DAYTYPE[k].icon) + '</span><span class="ds-lbl">' + DAYTYPE[k].label + '</span>' + ctrl + '</div>';
      }
      function sw(k, onv, dis) {
        return '<label class="switch"><input type="checkbox" data-ds="' + k + '"' + (onv ? ' checked' : '') + (dis ? ' disabled' : '') + '><span></span></label>';
      }
      return '<div class="day-sheet"><h2>' + jp(ds) + '</h2>' +
        talk(ds === todayStr() ? '今日の記録よ。押し間違えても、ここで直せるから安心して♡' : 'この日の記録ね。付け忘れも、押し間違えも、ここで直しちゃいましょ。', 'wink') +
        row('kick', sw('kick', !!r.kick)) +
        row('home', '<span class="stepper"><button class="btn sm" data-step="-1" aria-label="家トレを1回減らす"' + (r.home ? '' : ' disabled') + '>' + icon('minus') + '</button><b>' + (r.home || 0) + '<small>回</small></b>' +
          '<button class="btn sm" data-step="1" aria-label="家トレを1回増やす">' + icon('plus') + '</button></span>') +
        row('rest', sw('rest', !!r.rest, moved && !r.rest)) +
        (moved && !r.rest ? '<p class="tiny" style="margin:2px 0 0 46px">動いた日は、休みはつけなくていいのよ♡</p>' : '') +
        '<div class="ds-row"><span class="sd wt">' + icon('scale') + '</span><span class="ds-lbl">体重</span>' +
          '<span class="ds-val">' + (wt ? fmtKg(wt.weight) + ' kg' : '<span class="tiny">なし</span>') + '</span>' +
          '<button class="btn sm" id="dsW">' + (wt ? '直す' : '入れる') + '</button></div>' +
        '<button class="btn primary block" style="margin-top:16px" id="dsOk">OK♡</button></div>';
    }
    function apply(fn) {
      var r = S.days[ds] || {};
      fn(r);
      S.days[ds] = r; cleanDay(ds); save(); render(); mount();
    }
    function mount() {
      var sh = $('#modal .sheet'); if (!sh) return;
      var keep = $('.sheet-close', sh), grip = $('.grip', sh);
      sh.innerHTML = ''; sh.appendChild(grip); sh.appendChild(keep); sh.classList.add('settled');
      sh.insertAdjacentHTML('beforeend', body());
      bindSheet(sh);
    }
    function bindSheet(sh) {
      $all('[data-ds]', sh).forEach(function (c) {
        c.onchange = function () {
          var k = c.dataset.ds;
          apply(function (r) {
            if (c.checked) { r[k] = true; if (k === 'kick') delete r.rest; }
            else delete r[k];
          });
        };
      });
      $all('[data-step]', sh).forEach(function (b) {
        b.onclick = function () {
          var n = +b.dataset.step;
          apply(function (r) {
            r.home = Math.max(0, (r.home || 0) + n);
            if (n > 0) delete r.rest;
            if (r.workouts && r.workouts.length > r.home) r.workouts = r.workouts.slice(0, r.home);
            if (!r.home) { delete r.home; delete r.workouts; }
          });
        };
      });
      $('#dsW', sh).onclick = function () {
        closeSheet();
        var dEl = $('#wDate'), kEl = $('#wKg');
        if (dEl) { dEl.value = ds; dEl.onchange(); dEl.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); setTimeout(function () { kEl.focus(); }, 350); }
      };
      $('#dsOk', sh).onclick = function () { closeSheet(); checkMilestones(); };
    }
    openSheet(body(), bindSheet);
  }
  function bindRecord(v) {
    $('#wSave', v).onclick = function () {
      var date = $('#wDate', v).value || todayStr(), kg = parseFloat($('#wKg', v).value), fat = parseFloat($('#wFat', v).value);
      if (!(kg >= 20 && kg <= 200)) { toast('体重を数字で入れてちょうだい'); return; }
      if (date > todayStr()) { toast('未来の日付には記録できないわよ'); return; }
      var isNew = !S.weights.some(function (w) { return w.date === date; });
      S.weights = S.weights.filter(function (w) { return w.date !== date; });
      var rec = { date: date, weight: r1(kg) }; if (fat >= 3 && fat <= 70) rec.fat = r1(fat);
      S.weights.push(rec); save(); render();
      toast(jp(date) + ' ' + fmtKg(kg) + 'kg、記録したわよ♡' + (isNew ? ' ♥+5' : ''));
      checkMilestones();
    };
    $('#wDate', v).onchange = function () {
      var w = S.weights.find(function (x) { return x.date === $('#wDate', v).value; });
      $('#wKg', v).value = w ? w.weight : ''; $('#wFat', v).value = w && w.fat ? w.fat : '';
    };
    $all('[data-range]', v).forEach(function (b) { b.onclick = function () { chartRange = +b.dataset.range; render(); }; });
    $all('[data-del]', v).forEach(function (b) {
      b.onclick = function () {
        if (!confirm(md(b.dataset.del) + ' の体重の記録、消しちゃっていいの？')) return;
        S.weights = S.weights.filter(function (w) { return w.date !== b.dataset.del; }); save(); render();
      };
    });
    $all('[data-cal]', v).forEach(function (b) { b.onclick = function () { daySheet(b.dataset.cal); }; });
    $('#calPrev', v).onclick = function () { calOffset--; render(); };
    $('#calNext', v).onclick = function () { if (calOffset < 0) { calOffset++; render(); } };
    bindChart(v);
  }

  // ================= 画面：設定 =================
  function viewSettings() {
    var p = S.profile;
    var h = '<h2 class="page-title">設定</h2>';
    h += '<div class="card">' + ttl('crown', 'からだと目標') + '<div class="form-grid">' +
      '<div class="field"><label for="pH">身長（cm）</label><input type="number" id="pH" inputmode="decimal" step="0.1" value="' + (p.height || '') + '" placeholder="例 158"></div>' +
      '<div class="field"><label for="pT">目標体重（kg）</label><input type="number" id="pT" inputmode="decimal" step="0.1" value="' + (p.targetWeight || '') + '" placeholder="例 55"></div>' +
      '<div class="field"><label for="pD">目標の日付</label><input type="date" id="pD" value="' + (p.targetDate || '') + '"></div>' +
      '<div class="field"><label for="pS">開始時の体重（kg）</label><input type="number" id="pS" inputmode="decimal" step="0.1" value="' + (p.startWeight || '') + '" placeholder="空なら最初の記録"></div>' +
      '</div><button class="btn primary block" style="margin-top:12px" id="pSave">保存する</button>' +
      '<p class="tiny" style="margin:8px 0 0">むりのない減らし方の目安は「月1〜2kg」よ。焦らないでね。</p></div>';
    h += '<div class="card">' + ttl('dumbbell', '家トレのタイマー', 'purple') +
      '<div class="switch-row"><span>日本語の読み上げ</span><label class="switch"><input type="checkbox" id="sVoice"' + (S.settings.voice ? ' checked' : '') + '><span></span></label></div>' +
      '<div class="switch-row"><span>切り替えの音</span><label class="switch"><input type="checkbox" id="sSound"' + (S.settings.sound ? ' checked' : '') + '><span></span></label></div>' +
      '<button class="btn block" style="margin-top:12px" id="sTest">音と声をためす</button>' +
      '<p class="tiny" style="margin:8px 0 0">iPhoneの消音モード（横のスイッチ）がオンだと音が出ないから気をつけてね。</p></div>';
    var lb = S.meta.lastBackupAt ? jp(ymd(new Date(S.meta.lastBackupAt))) : 'まだありません';
    h += '<div class="card">' + ttl('cloud', 'バックアップ', 'purple') + '<p class="small muted" style="margin:0 0 10px">記録はこのiPhoneの中にしか保存されてないのよ。アプリを消したりSafariのデータを消したりすると、記録も消えちゃう。ときどき書き出して「ファイル」アプリやiCloud Driveにしまっておきなさい。</p>' +
      '<p class="small" style="margin:0 0 10px">最後のバックアップ：<b>' + lb + '</b></p>' +
      '<div class="btn-row"><button class="btn primary" id="bkOut">書き出す</button><button class="btn" id="bkIn">読み込む</button></div>' +
      '<input type="file" id="bkFile" accept="application/json,.json" hidden></div>';
    h += '<div class="card">' + ttl('heart', 'このアプリについて') + '<p class="small muted" style="margin:0">家トレは器具なし・ジャンプなしの' + EX.length + '種目、レシピは' + RC.length + '品の中から組み合わせているわ。カロリー・糖質は目安よ。体調がよくない時や痛い時は、むりしないこと。約束よ♡</p>' +
      '<p class="tiny" style="margin:8px 0 0">データ：端末内のみ（外部には送りません）</p></div>';
    return h;
  }
  function bindSettings(v) {
    $('#pSave', v).onclick = function () {
      function num(id) { var x = parseFloat($(id, v).value); return isFinite(x) && x > 0 ? r1(x) : null; }
      var h = num('#pH'), tw = num('#pT'), sw = num('#pS');
      if (h && (h < 100 || h > 220)) { toast('身長はcmで入れてちょうだい'); return; }
      if (tw && (tw < 25 || tw > 200)) { toast('目標体重、ちょっと見直してみて'); return; }
      S.profile.height = h; S.profile.targetWeight = tw; S.profile.startWeight = sw;
      S.profile.targetDate = $('#pD', v).value || null;
      save(); toast('保存したわよ♡'); render();
    };
    $('#sVoice', v).onchange = function (e) { S.settings.voice = e.target.checked; save(); };
    $('#sSound', v).onchange = function (e) { S.settings.sound = e.target.checked; save(); };
    $('#sTest', v).onclick = function () { audio(); beep(880, .15); setTimeout(function () { beep(1320, .2); }, 180); say('スクワット。40秒よ。いいわよ、その調子'); };
    $('#bkOut', v).onclick = exportBackup;
    $('#bkIn', v).onclick = function () { $('#bkFile', v).click(); };
    $('#bkFile', v).onchange = function (e) { if (e.target.files[0]) importBackup(e.target.files[0]); e.target.value = ''; };
  }

  // ================= 画面の切り替え =================
  var VIEWS = {
    home: [viewHome, bindHome], train: [viewTrain, bindTrain], meal: [viewMeal, bindMeal],
    record: [viewRecord, bindRecord], settings: [viewSettings, bindSettings]
  };
  var tab = 'home', shownTab = null;
  function go(name) { tab = name; window.scrollTo(0, 0); render(); }
  function render() {
    var v = $('#view');
    v.innerHTML = VIEWS[tab][0]();
    // 画面を切り替えた時だけ、カードを上から順にふわっと出す（同じ画面の描き直しでは動かさない）
    var entering = shownTab !== tab;
    v.classList.toggle('enter', entering);
    if (entering) Array.prototype.forEach.call(v.children, function (c, i) { c.style.setProperty('--i', Math.min(i, 8)); });
    shownTab = tab;
    VIEWS[tab][1](v);
    $all('[data-go]', v).forEach(function (b) { b.onclick = function () { go(b.dataset.go); }; });
    $all('[data-recipe]', v).forEach(function (b) { b.onclick = function () { recipeSheet(b.dataset.recipe); }; });
    $all('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); });
    $('#topDate').textContent = jp(todayStr());
  }
  $all('.tab').forEach(function (b) { b.onclick = function () { go(b.dataset.tab); }; });

  var lastDay = todayStr();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (T) { requestWake(); tick(); }
    else if (todayStr() !== lastDay) { lastDay = todayStr(); render(); }
  });

  render();
  setTimeout(checkMilestones, tab === 'home' ? 2000 : 600);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
