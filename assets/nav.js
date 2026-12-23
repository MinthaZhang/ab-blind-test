/* 双页盲测 · 导航页交互
   仅保存“演示A / 演示B 是否已打开”到本机 localStorage，不发送任何数据。 */
(function () {
  'use strict';

  var STORAGE_KEY = 'blind-review-progress-v1';
  var DEMO_IDS = ['a', 'b'];
  var visited = {};

  var countEl = document.getElementById('progressCount');
  var progressEl = document.getElementById('progress');
  var resetBtn = document.getElementById('resetProgress');
  var dots = Array.prototype.slice.call(document.querySelectorAll('[data-dot]'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-demo]'));

  function readStore() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var data = JSON.parse(raw);
      return (data && typeof data === 'object') ? data : {};
    } catch (err) {
      return null;
    }
  }

  function writeStore() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(visited));
    } catch (err) {
      /* 本地存储不可用时，进度仅在当前页面生命周期内有效。 */
    }
  }

  function countVisited() {
    var n = 0;
    DEMO_IDS.forEach(function (id) { if (visited[id]) n += 1; });
    return n;
  }

  function render() {
    var n = countVisited();

    if (countEl) countEl.textContent = String(n);
    if (progressEl) progressEl.setAttribute('aria-label', '体验进度：' + n + ' / 2');

    dots.forEach(function (dot) {
      var on = !!visited[dot.getAttribute('data-dot')];
      dot.classList.toggle('is-on', on);
    });

    cards.forEach(function (card) {
      var id = card.getAttribute('data-demo');
      var on = !!visited[id];
      card.classList.toggle('is-visited', on);

      var status = card.querySelector('[data-status="' + id + '"] span');
      if (status) status.textContent = on ? '已体验' : '未体验';
      card.setAttribute('aria-label', (on ? '再次进入演示' : '进入演示') + id.toUpperCase());
    });

    if (resetBtn) resetBtn.hidden = n === 0;
  }

  function markVisited(id) {
    if (DEMO_IDS.indexOf(id) === -1) return;
    visited[id] = true;
    writeStore();
    render();
  }

  var stored = readStore();
  if (stored) visited = stored;
  render();

  cards.forEach(function (card) {
    card.addEventListener('click', function () {
      markVisited(card.getAttribute('data-demo'));
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      visited = {};
      try { window.localStorage.removeItem(STORAGE_KEY); } catch (err) { /* noop */ }
      render();
      resetBtn.blur();
    });
  }

  /* 从演示页通过浏览器“后退”返回（含 bfcache）时，同步最新进度。 */
  window.addEventListener('pageshow', function () {
    var latest = readStore();
    if (latest) visited = latest;
    render();
  });
})();
