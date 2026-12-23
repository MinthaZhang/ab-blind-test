/* =========================================================
   页面交互：导航 / 滚动显现 / 计数器 / 舞台控制 / 预约
   ========================================================= */
(function () {
  'use strict';
  var Z = window.ZCS || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ICON_PAUSE = '<svg viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="1.5" width="3.4" height="11" rx="1"/><rect x="8.6" y="1.5" width="3.4" height="11" rx="1"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 14 14" fill="currentColor"><path d="M3.2 1.6v10.8a.6.6 0 0 0 .92.5l8.5-5.4a.6.6 0 0 0 0-1L4.12 1.1a.6.6 0 0 0-.92.5z"/></svg>';

  /* ---------- 进度条 / 导航 / 视差 ---------- */
  var bar = $('#bar'), nav = $('#nav'), emblem = $('#emblem');
  function onScroll() {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? h.scrollTop / max : 0;
    if (bar) bar.style.width = (p * 100).toFixed(2) + '%';
    if (nav) nav.classList.toggle('scrolled', h.scrollTop > 30);
    if (emblem) emblem.style.transform = 'translateY(' + (h.scrollTop * 0.05).toFixed(1) + 'px)';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 滚动显现 ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(function (n) { io.observe(n); });

    var secs = ['about', 'shuimo', 'qianli', 'compare', 'legacy'].map(function (id) { return document.getElementById(id); });
    var links = $$('.nav nav a');
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { if (s) io2.observe(s); });
  } else {
    $$('.reveal').forEach(function (n) { n.classList.add('in'); });
  }

  /* ---------- 数字滚动 ---------- */
  function runCount(n) {
    var to = parseFloat(n.getAttribute('data-to')), dec = parseInt(n.getAttribute('data-dec') || '0', 10);
    var start = to > 100 ? to * 0.82 : to - 0.14;
    var t0 = performance.now(), dur = 1900;
    (function tick(now) {
      var u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 3);
      var v = start + (to - start) * e;
      n.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
      if (u < 1) requestAnimationFrame(tick);
    })(t0);
  }
  if ('IntersectionObserver' in window) {
    $$('.count').forEach(function (n) {
      var ob = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { ob.disconnect(); runCount(n); }
      }, { threshold: 0.4 });
      ob.observe(n);
    });
  }

  /* ---------- 滑杆进度 ---------- */
  function syncRange(input) {
    var min = +input.min || 0, max = +input.max || 100;
    input.style.setProperty('--p', (((+input.value - min) / (max - min)) * 100).toFixed(1) + '%');
  }
  $$('input[type=range]').forEach(function (r) {
    r.addEventListener('input', function () { syncRange(r); });
    syncRange(r);
  });

  /* ---------- 水碓磨 ---------- */
  var sm = Z.sm, ql = Z.ql;
  var smFlow = $('#smFlow'), smEx = $('#smEx'), smFlowV = $('#smFlowV'), smExV = $('#smExV');
  var smPlay = $('#smPlay'), smDui = $('#smDui'), smMo = $('#smMo');
  var smPlaying = true;
  function smSetEx(v) {
    if (!smEx || !sm) return;
    smEx.value = Math.round(v * 100); syncRange(smEx);
    smExV.textContent = Math.round(v * 100) + '%';
    sm.setExplode(v);
  }
  if (smFlow) smFlow.addEventListener('input', function () {
    var v = +smFlow.value / 100;
    smFlowV.textContent = Math.round(v * 100) + '%';
    if (sm) sm.setFlow(v);
  });
  if (smEx) smEx.addEventListener('input', function () {
    var v = +smEx.value / 100;
    smExV.textContent = Math.round(v * 100) + '%';
    if (sm) sm.setExplode(v);
  });
  if (smDui) smDui.addEventListener('click', function () {
    var on = !smDui.classList.contains('on');
    smDui.classList.toggle('on', on);
    if (sm) sm.setDui(on);
  });
  if (smMo) smMo.addEventListener('click', function () {
    var on = !smMo.classList.contains('on');
    smMo.classList.toggle('on', on);
    if (sm) sm.setMo(on);
  });
  if (smPlay) smPlay.addEventListener('click', function () {
    smPlaying = !smPlaying;
    if (sm) sm.setPlay(smPlaying);
    smPlay.innerHTML = smPlaying ? ICON_PAUSE : ICON_PLAY;
  });

  /* ---------- 千里船 ---------- */
  var qlWind = $('#qlWind'), qlEx = $('#qlEx'), qlRud = $('#qlRud');
  var qlWindV = $('#qlWindV'), qlExV = $('#qlExV'), qlRudV = $('#qlRudV');
  var qlPlay = $('#qlPlay'), qlOar = $('#qlOar');
  var qlPlaying = true;
  function qlSetEx(v) {
    if (!qlEx || !ql) return;
    qlEx.value = Math.round(v * 100); syncRange(qlEx);
    qlExV.textContent = Math.round(v * 100) + '%';
    ql.setExplode(v);
  }
  if (qlWind) qlWind.addEventListener('input', function () {
    qlWindV.textContent = qlWind.value + ' 级';
    if (ql) ql.setWind(+qlWind.value);
  });
  if (qlEx) qlEx.addEventListener('input', function () {
    var v = +qlEx.value / 100;
    qlExV.textContent = Math.round(v * 100) + '%';
    if (ql) ql.setExplode(v);
  });
  if (qlRud) qlRud.addEventListener('input', function () {
    var v = +qlRud.value;
    qlRudV.textContent = (v > 0 ? '+' : '') + v + '°';
    if (ql) ql.setRudder(v);
  });
  if (qlOar) qlOar.addEventListener('click', function () {
    var on = !qlOar.classList.contains('on');
    qlOar.classList.toggle('on', on);
    if (ql) ql.setOars(on);
  });
  if (qlPlay) qlPlay.addEventListener('click', function () {
    qlPlaying = !qlPlaying;
    if (ql) ql.setPlay(qlPlaying);
    qlPlay.innerHTML = qlPlaying ? ICON_PAUSE : ICON_PLAY;
  });

  /* ---------- 舞台模式切换 ---------- */
  $$('.tabs').forEach(function (tabs) {
    var target = tabs.getAttribute('data-target');
    $$('button', tabs).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('button', tabs).forEach(function (x) { x.classList.toggle('on', x === b); });
        var mode = b.getAttribute('data-mode');
        if (target === 'sm') {
          if (mode === 'assembled') smSetEx(0);
          else if (mode === 'exploded') smSetEx(1);
          else {
            smSetEx(0);
            smPlaying = true; if (sm) sm.setPlay(true);
            if (smPlay) smPlay.innerHTML = ICON_PAUSE;
            if (smFlow && +smFlow.value < 70) { smFlow.value = 85; smFlow.dispatchEvent(new Event('input')); }
          }
        } else {
          if (mode === 'assembled') qlSetEx(0);
          else if (mode === 'exploded') qlSetEx(1);
          else {
            qlSetEx(0);
            qlPlaying = true; if (ql) ql.setPlay(true);
            if (qlPlay) qlPlay.innerHTML = ICON_PAUSE;
            if (qlWind && +qlWind.value < 5) { qlWind.value = 7; qlWind.dispatchEvent(new Event('input')); }
          }
        }
      });
    });
  });

  /* ---------- 效率条 ---------- */
  var fills = $$('.bar .fill');
  if (fills.length && 'IntersectionObserver' in window) {
    var ob = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      ob.disconnect();
      fills.forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; });
    }, { threshold: 0.3 });
    ob.observe(fills[0]);
  }

  /* ---------- 航程表 ---------- */
  var gN = $('#gaugeNum'), gNeedle = $('#gaugeNeedle'), gCap = $('#gaugeCap');
  setInterval(function () {
    if (!ql || !gN) return;
    var day = ql.day();
    gN.textContent = day.toFixed(0);
    if (gNeedle) gNeedle.style.left = (Math.max(0, Math.min(1, day / 200)) * 100).toFixed(1) + '%';
    if (!gCap) return;
    var cap = day < 100 ? '低于史载区间：加大风力，或让橹手摇起来。'
      : day <= 135 ? '已落在史载「日行百余里」区间。'
        : '高于史载区间：此为推算值，史载试航为百余里。';
    if (gCap.textContent !== cap) gCap.textContent = cap;
  }, 180);

  /* ---------- 卡片光晕 ---------- */
  $$('.card').forEach(function (c) {
    c.addEventListener('mousemove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- 预约 ---------- */
  var picks = $$('#picks .pick'), pickV = '水碓磨';
  picks.forEach(function (p) {
    p.addEventListener('click', function () {
      picks.forEach(function (x) { x.classList.toggle('on', x === p); });
      pickV = p.getAttribute('data-v');
    });
  });
  var form = $('#form'), toast = $('#toast'), toastMsg = $('#toastMsg');
  function showToast(msg) {
    if (!toast) return;
    toastMsg.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast.t);
    showToast.t = setTimeout(function () { toast.classList.remove('show'); }, 3400);
  }
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('[name=name]');
      var name = (input.value || '').trim();
      if (!name) { showToast('请先填写姓名'); input.focus(); return; }
      showToast('已登记 · ' + name + ' · ' + pickV + ' · 乐游苑见');
      form.reset();
    });
  }
})();
