/* 盲测导航 · 演示页共用返回控件
   当演示页打开弹窗、移动菜单或锁屏时，自动隐藏返回按钮，避免遮挡原页面交互。 */
(function () {
  'use strict';

  var btn = document.querySelector('.blind-return');
  if (!btn) return;

  var scheduled = false;

  function shouldHide() {
    if (document.querySelector('dialog[open]')) return true;
    if (document.body && document.body.classList.contains('is-locked')) return true;
    if (document.querySelector('.nav.is-open')) return true;
    /* 演示D：移动端菜单展开时 header 会带上 open。 */
    if (document.querySelector('header.open')) return true;
    return false;
  }

  function sync() {
    var hide = shouldHide();
    btn.classList.toggle('is-hidden', hide);
    btn.setAttribute('aria-hidden', hide ? 'true' : 'false');
    btn.tabIndex = hide ? -1 : 0;
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(function () {
      scheduled = false;
      sync();
    });
  }

  var targets = [document.body, document.querySelector('.nav'), document.querySelector('header'), document.getElementById('reserveDialog')];
  Array.prototype.forEach.call(document.querySelectorAll('dialog'), function (d) {
    if (targets.indexOf(d) === -1) targets.push(d);
  });

  if ('MutationObserver' in window) {
    var observer = new MutationObserver(schedule);
    targets.forEach(function (el) {
      if (el) observer.observe(el, { attributes: true, attributeFilter: ['class', 'open'] });
    });
  }

  /* 兜底：某些浏览器对 dialog open 属性或锁屏 class 的更新时机不同。 */
  document.addEventListener('click', schedule, true);
  document.addEventListener('keyup', schedule, true);
  window.addEventListener('pageshow', sync);
  window.addEventListener('hashchange', schedule);

  sync();
})();
