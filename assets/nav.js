/* 多页盲测 · 导航页交互
   1. 按 assets/demos.js 清单生成演示卡片与进度圆点；
   2. 仅把“哪些演示已打开”保存在本机 localStorage，不发送任何数据。 */
(function () {
  'use strict';

  var STORAGE_KEY = 'blind-review-progress-v1';
  var CN_NUM = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十'];
  var demos = Array.isArray(window.BLIND_DEMOS) ? window.BLIND_DEMOS.slice() : [];
  var ids = demos.map(function (d) { return d.id; });

  var countEl = document.getElementById('progressCount');
  var totalEl = document.getElementById('progressTotal');
  var progressEl = document.getElementById('progress');
  var resetBtn = document.getElementById('resetProgress');
  var listEl = document.getElementById('specimenList');
  var dotsEl = document.getElementById('progressDots');
  var visited = {};
  var dots = [];
  var cards = [];

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function cardHtml(demo, index) {
    var id = esc(demo.id);
    var letter = esc(demo.letter);
    var delay = (0.28 + index * 0.07).toFixed(2);
    return '' +
      '<a class="specimen" href="' + esc(demo.href) + '" data-demo="' + id + '" aria-label="进入演示' + letter + '" style="--delay:' + delay + 's">' +
        '<div class="specimen__top">' +
          '<span class="specimen__no">SPECIMEN <b>' + pad2(index + 1) + '</b></span>' +
          '<span class="specimen__status" data-status="' + id + '"><i aria-hidden="true"></i><span>未体验</span></span>' +
        '</div>' +
        '<div class="specimen__body" aria-hidden="true">' +
          '<span class="specimen__letter">' + letter + '</span>' +
          '<span class="specimen__stamp">BLIND REVIEW · MMXXVI</span>' +
        '</div>' +
        '<div class="specimen__foot">' +
          '<div class="specimen__title">' +
            '<span class="specimen__kicker">独立页面 · 自由浏览</span>' +
            '<h2>演示 ' + letter + '</h2>' +
          '</div>' +
          '<span class="specimen__cta">' +
            '<span>进入体验</span>' +
            '<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h13M12.5 6.5 18 12l-5.5 5.5"/></svg></i>' +
          '</span>' +
        '</div>' +
      '</a>';
  }

  /* 依据清单渲染卡片、进度点，并同步标题与说明文案。 */
  function build() {
    if (!listEl) return;
    if (!demos.length) {
      listEl.innerHTML = '<p class="specimens__empty">未找到演示清单，请检查 assets/demos.js。</p>';
      return;
    }

    listEl.innerHTML = demos.map(cardHtml).join('');
    if (dotsEl) {
      dotsEl.innerHTML = demos.map(function (d) {
        return '<i data-dot="' + esc(d.id) + '"></i>';
      }).join('');
    }

    var letters = demos.map(function (d) { return d.letter; });
    var first = letters[0];
    var last = letters[letters.length - 1];
    var word = CN_NUM[demos.length] || String(demos.length);

    document.title = '盲测导航｜演示 ' + letters.join(' · ');

    var mark = document.querySelector('.brand__mark');
    if (mark) mark.innerHTML = '<b>' + esc(first) + '</b><i>–</i><b>' + esc(last) + '</b>';

    if (totalEl) totalEl.textContent = String(demos.length);

    var lede = document.getElementById('ledeText');
    if (lede) {
      lede.innerHTML = '这里共有 <b>' + demos.length + '</b> 份围绕同一主题独立完成的页面。' +
        '它们的署名已被隐去，只留下 <b>演示' + esc(first) + '</b> 到 <b>演示' + esc(last) + '</b> ' + word + '个代称。' +
        '请分别进入，像真实访客一样浏览、点击与体验，再给出你的判断。';
    }

    var stepOne = document.getElementById('stepOneText');
    if (stepOne) stepOne.textContent = word + '份演示都是完整页面，没有先后之分。';

    if (progressEl) progressEl.setAttribute('aria-label', '体验进度：0 / ' + demos.length);
  }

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
    ids.forEach(function (id) { if (visited[id]) n += 1; });
    return n;
  }

  function render() {
    var total = demos.length;
    var n = countVisited();

    if (countEl) countEl.textContent = String(n);
    if (progressEl) progressEl.setAttribute('aria-label', '体验进度：' + n + ' / ' + total);

    dots.forEach(function (dot) {
      var on = !!visited[dot.getAttribute('data-dot')];
      dot.classList.toggle('is-on', on);
    });

    cards.forEach(function (card) {
      var id = card.getAttribute('data-demo');
      var on = !!visited[id];
      card.classList.toggle('is-visited', on);

      var status = card.querySelector('[data-status] span');
      if (status) status.textContent = on ? '已体验' : '未体验';
      var letter = card.querySelector('.specimen__letter');
      var name = letter ? letter.textContent : id.toUpperCase();
      card.setAttribute('aria-label', (on ? '再次进入演示' : '进入演示') + name);
    });

    if (resetBtn) resetBtn.hidden = n === 0;
  }

  function markVisited(id) {
    if (ids.indexOf(id) === -1) return;
    visited[id] = true;
    writeStore();
    render();
  }

  build();

  dots = Array.prototype.slice.call(document.querySelectorAll('[data-dot]'));
  cards = Array.prototype.slice.call(document.querySelectorAll('[data-demo]'));

  var stored = readStore();
  if (stored) {
    /* 只接受当前清单中的 id，避免旧记录或异常数据影响计数。 */
    ids.forEach(function (id) { if (stored[id]) visited[id] = true; });
  }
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
    if (latest) {
      visited = {};
      ids.forEach(function (id) { if (latest[id]) visited[id] = true; });
    }
    render();
  });
})();
