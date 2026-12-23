/* ==========================================================================
   祖冲之科技 · 2026 产品发布 — interaction & simulation
   Classic script (no modules) so the page also runs when opened from disk.
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  var NS = 'http://www.w3.org/2000/svg';
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function toRad(deg) { return (deg * Math.PI) / 180; }
  function toDeg(rad) { return (rad * 180) / Math.PI; }
  function fmt(n, digits) { return Number(n).toFixed(digits); }
  function setText(el, text) { if (el && el.textContent !== text) el.textContent = text; }
  function svgEl(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]);
      }
    }
    return el;
  }
  function parsePairs(str) {
    var out = {};
    String(str || '').split(';').forEach(function (part) {
      var i = part.indexOf(':');
      if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
    });
    return out;
  }
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduceMotion = !!(reduceQuery && reduceQuery.matches);
  var systems = [];

  /* ------------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------------ */
  function initReveal() {
    document.documentElement.classList.add('motion-ready');
    var items = $$('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -3% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------------
     Navigation, scroll progress, active links
     ------------------------------------------------------------------------ */
  function initScrollUI() {
    var nav = $('#siteNav');
    var bar = $('#scrollProgress');
    var links = $$('[data-nav-link]');
    var ids = links.map(function (a) { return a.getAttribute('href').slice(1); });
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (bar) bar.style.transform = 'scaleX(' + clamp(y / max, 0, 1).toFixed(4) + ')';
      if (nav) nav.classList.toggle('is-scrolled', y > 14);
      var probe = y + window.innerHeight * 0.34;
      var active = '';
      for (var i = 0; i < ids.length; i++) {
        var section = document.getElementById(ids[i]);
        if (!section) continue;
        if (probe >= section.offsetTop && probe < section.offsetTop + section.offsetHeight) active = ids[i];
      }
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + active;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */
  function initMobileMenu() {
    var menu = $('#mobileMenu');
    var toggle = $('#navToggle');
    var closeBtn = $('#mobileClose');
    var panel = $('.mobile-menu__panel', menu || document);
    if (!menu || !toggle || !closeBtn) {
      return { close: function () {}, isOpen: function () { return false; } };
    }
    var lastFocus = null;

    function isOpen() { return menu.classList.contains('is-open'); }
    function open() {
      lastFocus = document.activeElement;
      menu.classList.add('is-open');
      menu.setAttribute('aria-hidden', 'false');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', '关闭导航菜单');
      document.body.classList.add('is-locked');
      closeBtn.focus();
    }
    function close(restoreFocus) {
      if (!isOpen()) return;
      menu.classList.remove('is-open');
      menu.setAttribute('aria-hidden', 'true');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', '打开导航菜单');
      if (!document.getElementById('reserveDialog').open) document.body.classList.remove('is-locked');
      if (restoreFocus !== false && lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }

    toggle.addEventListener('click', function () { if (isOpen()) close(); else open(); });
    closeBtn.addEventListener('click', function () { close(); });
    menu.addEventListener('click', function (e) { if (e.target === menu) close(); });
    $$('.mobile-menu__links a', menu).forEach(function (a) {
      a.addEventListener('click', function () { close(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(); }
    });
    menu.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var focusables = $$('a[href], button:not([disabled])', panel);
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 960 && isOpen()) close(false);
    });
    return { close: close, isOpen: isOpen };
  }

  /* ------------------------------------------------------------------------
     Generated geometry: gears & wheels
     ------------------------------------------------------------------------ */
  function gearPath(teeth, rOut, rRoot) {
    var pts = [];
    var step = (Math.PI * 2) / teeth;
    for (var i = 0; i < teeth; i++) {
      var a = i * step;
      var a0 = a - step * 0.3;
      var a1 = a - step * 0.15;
      var a2 = a + step * 0.15;
      var a3 = a + step * 0.3;
      pts.push([Math.cos(a0) * rRoot, Math.sin(a0) * rRoot]);
      pts.push([Math.cos(a1) * rOut, Math.sin(a1) * rOut]);
      pts.push([Math.cos(a2) * rOut, Math.sin(a2) * rOut]);
      pts.push([Math.cos(a3) * rRoot, Math.sin(a3) * rRoot]);
    }
    return 'M' + pts.map(function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join('L') + 'Z';
  }

  function buildGears() {
    $$('[data-gear]').forEach(function (g) {
      var cfg = parsePairs(g.getAttribute('data-gear'));
      var teeth = parseInt(cfg.teeth, 10) || 12;
      var outer = parseFloat(cfg.outer) || 30;
      var root = parseFloat(cfg.root) || 22;
      var cx = parseFloat(cfg.cx) || 0;
      var cy = parseFloat(cfg.cy) || 0;
      var accent = cfg.accent || 'gold';
      g.classList.add('gear-svg');
      if (accent === 'jade') g.classList.add('gear-svg--jade');
      var hubR = Math.max(5.5, Math.min(12, root * 0.26));
      var spokeCount = teeth >= 12 ? 6 : 0;
      var spokes = '';
      for (var i = 0; i < spokeCount; i++) {
        var a = (i * Math.PI * 2) / spokeCount - Math.PI / 2;
        var r1 = hubR + 3.5;
        var r2 = root * 0.82;
        spokes += '<line class="gear-spoke" x1="' + (Math.cos(a) * r1).toFixed(2) + '" y1="' + (Math.sin(a) * r1).toFixed(2) +
          '" x2="' + (Math.cos(a) * r2).toFixed(2) + '" y2="' + (Math.sin(a) * r2).toFixed(2) + '"/>';
      }
      g.innerHTML = '<g transform="translate(' + cx + ' ' + cy + ')">' +
        '<path class="gear-body" d="' + gearPath(teeth, outer, root) + '"/>' +
        '<circle class="gear-detail" r="' + (root * 0.72).toFixed(2) + '"/>' +
        spokes +
        '<circle class="gear-detail" r="' + (root * 0.3).toFixed(2) + '" style="stroke-opacity:.35"/>' +
        '<circle class="gear-hub" r="' + hubR.toFixed(2) + '"/>' +
        '<circle class="gear-hole" r="' + (hubR * 0.36).toFixed(2) + '"/>' +
        '</g>';
    });
  }

  function buildWheels() {
    $$('[data-wheel]').forEach(function (group) {
      var cfg = parsePairs(group.getAttribute('data-wheel'));
      var kind = cfg.kind || 'mill';
      var cx = parseFloat(cfg.cx) || 0;
      var cy = parseFloat(cfg.cy) || 0;
      var r = parseFloat(cfg.r) || 80;
      var spokes = parseInt(cfg.spokes, 10) || 8;
      var paddles = parseInt(cfg.paddles, 10) || (kind === 'mill' ? 16 : 8);
      var out = '';
      var i, a, ang, rad, hubR;

      if (kind === 'mill') {
        var padW = 24, padL = 54, padX = cx + r + 3, padY = cy - padL / 2;
        for (i = 0; i < paddles; i++) {
          ang = (i * 360) / paddles;
          out += '<g transform="rotate(' + ang.toFixed(2) + ' ' + cx + ' ' + cy + ')"><rect class="w-paddle" x="' + padX + '" y="' + padY + '" width="' + padW + '" height="' + padL + '" rx="5"/></g>';
        }
        out += '<circle class="w-rim" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
        out += '<circle class="w-rim-inner" cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.64).toFixed(2) + '" style="stroke-dasharray:2 8;stroke-width:3.5"/>';
        for (i = 0; i < spokes; i++) {
          a = (i * 360) / spokes;
          rad = toRad(a);
          out += '<line class="w-spoke" x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(rad) * (r - 4)).toFixed(2) + '" y2="' + (cy + Math.sin(rad) * (r - 4)).toFixed(2) + '"/>';
        }
        out += '<circle class="w-rim-inner" cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.4).toFixed(2) + '" style="stroke-dasharray:none;stroke-width:3"/>';
        hubR = Math.max(16, r * 0.17);
        out += '<circle class="w-hub" cx="' + cx + '" cy="' + cy + '" r="' + hubR.toFixed(1) + '"/>';
        out += '<circle class="w-hub-dot" cx="' + cx + '" cy="' + cy + '" r="' + Math.max(4, r * 0.055).toFixed(1) + '"/>';
      } else if (kind === 'ship') {
        var rimR = r * 0.76;
        var sPadW = r * 0.34;
        var sPadLen = r - rimR + 2;
        var sPadX = cx + rimR + 1;
        var sPadY = cy - sPadW / 2;
        for (i = 0; i < paddles; i++) {
          ang = (i * 360) / paddles;
          out += '<g transform="rotate(' + ang.toFixed(2) + ' ' + cx + ' ' + cy + ')"><rect class="w-ship-paddle' + (i % 2 ? ' w-ship-paddle--dark' : '') +
            '" x="' + sPadX.toFixed(2) + '" y="' + sPadY.toFixed(2) + '" width="' + sPadLen.toFixed(2) + '" height="' + sPadW.toFixed(2) +
            '" rx="' + (sPadW * 0.24).toFixed(2) + '"/></g>';
        }
        out += '<circle class="w-ship-rim" cx="' + cx + '" cy="' + cy + '" r="' + rimR.toFixed(2) + '"/>';
        out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (rimR * 0.7).toFixed(2) + '" fill="none" stroke="#c3d6cc" stroke-opacity=".28" stroke-width="2.5" stroke-dasharray="3 7"/>';
        for (i = 0; i < spokes; i++) {
          rad = (i * 2 * Math.PI) / spokes;
          out += '<line class="w-ship-spoke" x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(rad) * rimR).toFixed(2) + '" y2="' + (cy + Math.sin(rad) * rimR).toFixed(2) + '"/>';
        }
        hubR = Math.max(10, r * 0.155);
        out += '<circle class="w-ship-hub" cx="' + cx + '" cy="' + cy + '" r="' + hubR.toFixed(1) + '"/>';
        out += '<circle class="w-hub-dot" cx="' + cx + '" cy="' + cy + '" r="' + Math.max(3, r * 0.045).toFixed(1) + '"/>';
      } else if (kind === 'tread') {
        out += '<circle class="w-tread-rim" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
        for (i = 0; i < spokes; i++) {
          rad = (i * 2 * Math.PI) / spokes + Math.PI / 8;
          out += '<line class="w-tread-spoke" x1="' + (cx + Math.cos(rad) * r * 0.24).toFixed(2) + '" y1="' + (cy + Math.sin(rad) * r * 0.24).toFixed(2) +
            '" x2="' + (cx + Math.cos(rad) * r).toFixed(2) + '" y2="' + (cy + Math.sin(rad) * r).toFixed(2) + '"/>';
        }
        for (i = 0; i < 8; i++) {
          out += '<g transform="rotate(' + (i * 45) + ' ' + cx + ' ' + cy + ')"><rect class="w-tread-step" x="' + (cx + r - 6) + '" y="' + (cy - 15) + '" width="28" height="30" rx="5"/></g>';
        }
        out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.72).toFixed(2) + '" fill="none" stroke="#7ff0d0" stroke-opacity=".25" stroke-width="2.5" stroke-dasharray="3 8"/>';
        hubR = Math.max(12, r * 0.24);
        out += '<circle class="w-tread-hub" cx="' + cx + '" cy="' + cy + '" r="' + hubR.toFixed(1) + '"/>';
        out += '<circle class="w-hub-dot" cx="' + cx + '" cy="' + cy + '" r="5"/>';
      }
      group.innerHTML = out;
    });
  }

  function initHeroDial() {
    var ticks = $('#heroTicks');
    if (ticks) {
      var s = '';
      for (var i = 0; i < 72; i++) {
        var a = toRad(i * 5) - Math.PI / 2;
        var major = i % 6 === 0;
        var r1 = major ? 236 : 240;
        var r2 = major ? 250 : 246;
        s += '<line x1="' + (310 + Math.cos(a) * r1).toFixed(2) + '" y1="' + (310 + Math.sin(a) * r1).toFixed(2) +
          '" x2="' + (310 + Math.cos(a) * r2).toFixed(2) + '" y2="' + (310 + Math.sin(a) * r2).toFixed(2) +
          '"' + (major ? ' class="is-major"' : '') + '/>';
      }
      ticks.innerHTML = s;
    }
    var gear = $('#heroGear');
    if (gear) {
      gear.innerHTML = '<g transform="translate(310 310)">' +
        '<path d="' + gearPath(36, 226, 214) + '" fill="oklch(0.879 0.114 173 / 0.05)" stroke="oklch(0.879 0.114 173 / 0.32)" stroke-width="1.3" stroke-linejoin="round"/>' +
        '</g>';
    }
  }

  /* ------------------------------------------------------------------------
     Hero dust canvas
     ------------------------------------------------------------------------ */
  function initHeroDust() {
    var canvas = $('#heroDust');
    var hero = $('#hero');
    if (!canvas || !hero) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var colors = ['127,240,208', '231,193,126', '242,238,227', '130,212,255'];
    var particles = [];
    var w = 0, h = 0, dpr = 1;
    var active = true;

    function seed() {
      particles = [];
      var count = w < 720 ? 24 : 48;
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.6 + Math.random() * 1.9,
          vy: -(4 + Math.random() * 11),
          vx: (Math.random() - 0.5) * 6,
          a: 0.12 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }
    function resize() {
      var rect = hero.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!particles.length) seed();
      else {
        particles.forEach(function (p) { p.x = Math.random() * w; p.y = Math.random() * h; });
      }
    }
    resize();
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) { active = entries[0].isIntersecting; }, { threshold: 0.02 });
      io.observe(hero);
    }

    systems.push({
      update: function (dt, time) {
        if (!active || reduceMotion || !particles.length) return;
        ctx.clearRect(0, 0, w, h);
        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(time * 0.45 + p.phase) * 4) * dt;
          if (p.y < -14) { p.y = h + 12; p.x = Math.random() * w; }
          if (p.x < -12) p.x = w + 12;
          else if (p.x > w + 12) p.x = -12;
          var alpha = p.a * (0.62 + 0.38 * Math.sin(time * 0.9 + p.phase));
          ctx.beginPath();
          ctx.fillStyle = 'rgba(' + p.color + ',' + alpha.toFixed(3) + ')';
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Hero pointer parallax
     ------------------------------------------------------------------------ */
  function initParallax() {
    var hero = $('#hero');
    var visual = $('#heroVisual');
    var orbit = $('#orbitWrap');
    if (!hero || !visual || !orbit) return;
    var hoverQuery = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;
    var tags = $$('.hero-tag', visual);
    var rect = null;
    var rafId = 0;
    var pending = null;

    function apply(mx, my) {
      orbit.style.transform = 'rotateY(' + (mx * 6.5).toFixed(2) + 'deg) rotateX(' + (-my * 5).toFixed(2) + 'deg)';
      tags.forEach(function (tag) {
        var p = parseFloat(tag.getAttribute('data-parallax')) || 20;
        tag.style.transform = 'translate3d(' + (mx * p).toFixed(1) + 'px,' + (my * p).toFixed(1) + 'px,0)';
      });
    }
    function allowed(e) {
      return !reduceMotion && hoverQuery && hoverQuery.matches && (!e || e.pointerType !== 'touch');
    }
    hero.addEventListener('pointerenter', function (e) {
      if (!allowed(e)) return;
      rect = visual.getBoundingClientRect();
    });
    hero.addEventListener('pointermove', function (e) {
      if (!allowed(e)) return;
      if (!rect) rect = visual.getBoundingClientRect();
      pending = {
        mx: clamp((e.clientX - (rect.left + rect.width / 2)) / (rect.width * 0.72), -1, 1),
        my: clamp((e.clientY - (rect.top + rect.height / 2)) / (rect.height * 0.72), -1, 1)
      };
      if (!rafId) {
        rafId = window.requestAnimationFrame(function () {
          rafId = 0;
          if (pending) apply(pending.mx, pending.my);
        });
      }
    });
    hero.addEventListener('pointerleave', function () {
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
      pending = null;
      rect = null;
      apply(0, 0);
    });
    window.addEventListener('scroll', function () { rect = null; }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Water mill simulation (SDM-01)
     ------------------------------------------------------------------------ */
  function initMill() {
    var svg = $('#millSvg');
    var stage = $('#millStage');
    if (!svg || !stage) return null;
    var wheel = $('#millWheel');
    var beamA = $('#millBeamA'), beamB = $('#millBeamB');
    var headA = $('#millHeadA'), headB = $('#millHeadB');
    var camA = $('#millCamA'), camB = $('#millCamB');
    var gearAxle = $('#millGearAxle'), gearMill = $('#millGearMill');
    var stoneSpin = $('#millStoneSpin');
    var flowLines = $$('.mill-flow', svg);
    var toggle = $('#millToggle'), toggleLabel = $('#millToggleLabel');
    var range = $('#millFlow'), out = $('#millFlowOut');
    var labelsToggle = $('#millLabelsToggle'), labelsLabel = $('#millLabelsLabel');
    var stateEl = $('#millStageState');
    var rpmWheelEl = $('#millWheelRpm'), strikeEl = $('#millStrikeRate'), rpmStoneEl = $('#millStoneRpm');

    var OMEGA_MAX = 2.513274; // rad/s ↔ 24 rpm at 100% flow
    var CAM_LIFT = 29;
    var state = {
      running: !reduceMotion,
      flow: 0.72,
      flowTarget: 0.72,
      omega: reduceMotion ? 0 : 0.72 * OMEGA_MAX,
      angle: 0,
      visible: true,
      prevLift: [1, 0],
      flowOffset: 0,
      grainPhase: 0,
      sprayAcc: 0,
      labels: true
    };

    // --- stone top texture (rotates in perspective) ---
    if (stoneSpin) {
      var lines = '';
      for (var li = 0; li < 12; li++) {
        var la = (li * Math.PI) / 6;
        lines += '<line x1="' + (Math.cos(la) * 22).toFixed(1) + '" y1="' + (Math.sin(la) * 22).toFixed(1) +
          '" x2="' + (Math.cos(la) * 78).toFixed(1) + '" y2="' + (Math.sin(la) * 78).toFixed(1) + '"/>';
      }
      stoneSpin.innerHTML =
        '<circle r="86" fill="url(#mStoneTop)" stroke="#0a1411" stroke-width="5"/>' +
        '<circle r="66" fill="none" stroke="#1b2e27" stroke-opacity=".3" stroke-width="3"/>' +
        '<circle r="42" fill="none" stroke="#1b2e27" stroke-opacity=".24" stroke-width="3"/>' +
        '<g stroke="#1b2e27" stroke-opacity=".34" stroke-width="3.5" stroke-linecap="round">' + lines + '</g>' +
        '<circle r="15" fill="#71887c" stroke="#0a1411" stroke-width="4"/>' +
        '<circle r="7" fill="#162720"/>';
    }

    // --- particle pools ---
    var grainGroup = $('#millGrain'), puffGroup = $('#millPuffs'), sprayGroup = $('#millSpray');
    var grains = [];
    for (var gi = 0; gi < 5; gi++) {
      var gEl = svgEl('circle', { r: (2 + (gi % 2) * 0.5), fill: '#f2d18f', opacity: '0' });
      if (grainGroup) grainGroup.appendChild(gEl);
      grains.push(gEl);
    }
    var puffs = [];
    for (var pi = 0; pi < 22; pi++) {
      var pEl = svgEl('circle', { r: '2', fill: '#e9dfc7', opacity: '0' });
      if (puffGroup) puffGroup.appendChild(pEl);
      puffs.push({ el: pEl, active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, r: 2, grow: 0, alpha: 0.5, grav: 0 });
    }
    var sprays = [];
    for (var si = 0; si < 20; si++) {
      var sEl = svgEl('circle', { r: '1.6', fill: '#aef2df', opacity: '0' });
      if (sprayGroup) sprayGroup.appendChild(sEl);
      sprays.push({ el: sEl, active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, r: 1.6, grow: 1.5, alpha: 0.5, grav: 70 });
    }
    function spawnPuff(x, y, gold) {
      var p = null;
      for (var i = 0; i < puffs.length; i++) { if (!puffs[i].active) { p = puffs[i]; break; } }
      if (!p) return;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 34;
      p.y = y - Math.random() * 5;
      p.vx = (Math.random() - 0.5) * 46;
      p.vy = -(8 + Math.random() * 30);
      p.life = p.max = 0.5 + Math.random() * 0.45;
      p.r = gold ? 1.6 + Math.random() * 1.6 : 2.2 + Math.random() * 3;
      p.grow = gold ? 0.5 : 11;
      p.alpha = gold ? 0.85 : 0.42;
      p.grav = gold ? 120 : 28;
      p.el.setAttribute('fill', gold ? '#efcf8c' : '#e8e2d0');
    }
    function spawnImpact(x, y) {
      spawnPuff(x - 10, y, false); spawnPuff(x + 8, y, false); spawnPuff(x, y, false);
      spawnPuff(x - 5, y, true); spawnPuff(x + 6, y, true);
    }
    function spawnSpray() {
      var s = null;
      for (var i = 0; i < sprays.length; i++) { if (!sprays[i].active) { s = sprays[i]; break; } }
      if (!s) return;
      s.active = true;
      s.x = 105 + Math.random() * 205;
      s.y = 444 + Math.random() * 14;
      s.vx = (Math.random() - 0.5) * 32;
      s.vy = -(18 + Math.random() * 52);
      s.life = s.max = 0.34 + Math.random() * 0.34;
      s.r = 1 + Math.random() * 1.9;
      s.grow = 0.8;
      s.alpha = 0.55;
      s.grav = 155;
      s.el.setAttribute('fill', Math.random() < 0.35 ? '#e1f7f0' : '#9ff0dc');
    }

    // --- UI ---
    function syncToggle() {
      toggle.setAttribute('data-running', String(state.running));
      toggle.setAttribute('aria-pressed', String(state.running));
      setText(toggleLabel, state.running ? '暂停运转' : '开始运转');
    }
    function updateState() {
      var text;
      if (!state.running) text = state.flowTarget < 0.02 ? '已暂停 · 当前断流' : '已暂停 · 水流待命';
      else if (state.flowTarget < 0.02) text = '断流 · 系统静止';
      else text = '水力直驱 · 运转中';
      setText(stateEl, text);
    }
    function setRangeFill() {
      var v = parseFloat(range.value) || 0;
      range.style.setProperty('--fill', v + '%');
      setText(out, Math.round(v) + '%');
    }
    toggle.addEventListener('click', function () {
      state.running = !state.running;
      syncToggle();
      updateState();
    });
    range.addEventListener('input', function () {
      state.flowTarget = (parseFloat(range.value) || 0) / 100;
      setRangeFill();
      updateState();
    });
    if (labelsToggle) {
      labelsToggle.addEventListener('click', function () {
        state.labels = !state.labels;
        stage.classList.toggle('is-notes-hidden', !state.labels);
        labelsToggle.setAttribute('aria-pressed', String(state.labels));
        setText(labelsLabel, state.labels ? '隐藏标注' : '显示标注');
      });
    }

    function update(dt) {
      if (!state.visible) return;
      var targetOmega = state.running ? state.flowTarget * OMEGA_MAX : 0;
      if (dt <= 0) {
        state.flow = state.flowTarget;
        state.omega = targetOmega;
      } else {
        state.flow += (state.flowTarget - state.flow) * Math.min(1, dt * 6.5);
        state.omega += (targetOmega - state.omega) * Math.min(1, dt * 4.0);
        if (Math.abs(targetOmega - state.omega) < 0.0006) state.omega = targetOmega;
      }
      if (state.omega < 0.0004) state.omega = 0;
      var power = state.omega / OMEGA_MAX; // 0..1 effective flow

      var phi = state.omega * dt;
      state.angle -= phi;
      var deg = toDeg(state.angle);

      if (wheel) wheel.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' 215 316)');
      if (camA) camA.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' 425 316)');
      if (camB) camB.setAttribute('transform', 'rotate(' + (deg + 180).toFixed(2) + ' 495 316)');

      var liftA = Math.max(0, Math.cos(state.angle));
      var liftB = Math.max(0, -Math.cos(state.angle));
      var angA = Math.asin(Math.min(0.92, (liftA * CAM_LIFT) / 105));
      var angB = Math.asin(Math.min(0.92, (liftB * CAM_LIFT) / 130));
      var degA = toDeg(angA), degB = toDeg(angB);
      if (beamA) beamA.setAttribute('transform', 'rotate(' + (-degA).toFixed(3) + ' 320 283)');
      if (headA) headA.setAttribute('transform', 'rotate(' + degA.toFixed(3) + ' 571 283)');
      if (beamB) beamB.setAttribute('transform', 'rotate(' + (-degB).toFixed(3) + ' 365 282)');
      if (headB) headB.setAttribute('transform', 'rotate(' + degB.toFixed(3) + ' 678 282)');

      if (dt > 0) {
        if (state.prevLift[0] > 0.35 && liftA <= 0.035) spawnImpact(585, 454);
        if (state.prevLift[1] > 0.35 && liftB <= 0.035) spawnImpact(678, 454);
      }
      state.prevLift[0] = liftA;
      state.prevLift[1] = liftB;

      if (gearAxle) gearAxle.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' 744 316)');
      if (gearMill) gearMill.setAttribute('transform', 'rotate(' + (-deg * 0.5).toFixed(2) + ' 854 316)');
      if (stoneSpin) stoneSpin.setAttribute('transform', 'translate(854 462) scale(1 0.31) rotate(' + (-deg * 0.5).toFixed(2) + ')');

      // water flow lines
      if (dt > 0) state.flowOffset -= dt * (18 + power * 118);
      var mults = [1, 0.78, 0.55];
      for (var i = 0; i < flowLines.length; i++) {
        flowLines[i].setAttribute('stroke-dashoffset', (state.flowOffset * mults[i % mults.length]).toFixed(1));
      }

      // falling grain from hopper into the mill eye
      if (dt > 0) {
        state.grainPhase = (state.grainPhase + dt * (0.35 + power * 1.15)) % 1;
        state.sprayAcc += dt * (power > 0.03 ? 4 + power * 15 : 0);
        while (state.sprayAcc >= 1) { state.sprayAcc -= 1; spawnSpray(); }
      }
      for (var g = 0; g < grains.length; g++) {
        var t = (state.grainPhase * 1.35 + g / grains.length) % 1;
        grains[g].setAttribute('cx', (854 + (g - 2) * 2.2 + Math.sin(t * 6 + g) * 1.4).toFixed(1));
        grains[g].setAttribute('cy', (432 + t * 26).toFixed(1));
        grains[g].setAttribute('opacity', (power > 0.03 ? (0.25 + 0.7 * Math.sin(Math.min(1, t * 1.15) * Math.PI)) : 0.06).toFixed(2));
      }

      // particles
      for (var p = 0; p < puffs.length; p++) {
        var pf = puffs[p];
        if (!pf.active) continue;
        pf.life -= dt;
        if (pf.life <= 0) { pf.active = false; pf.el.setAttribute('opacity', '0'); continue; }
        pf.x += pf.vx * dt; pf.y += pf.vy * dt; pf.vy += pf.grav * dt; pf.r += pf.grow * dt;
        pf.el.setAttribute('cx', pf.x.toFixed(1));
        pf.el.setAttribute('cy', pf.y.toFixed(1));
        pf.el.setAttribute('r', pf.r.toFixed(2));
        pf.el.setAttribute('opacity', (Math.max(0, pf.life / pf.max) * pf.alpha).toFixed(3));
      }
      for (var s = 0; s < sprays.length; s++) {
        var sp = sprays[s];
        if (!sp.active) continue;
        sp.life -= dt;
        if (sp.life <= 0) { sp.active = false; sp.el.setAttribute('opacity', '0'); continue; }
        sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += sp.grav * dt; sp.r += sp.grow * dt;
        sp.el.setAttribute('cx', sp.x.toFixed(1));
        sp.el.setAttribute('cy', sp.y.toFixed(1));
        sp.el.setAttribute('r', sp.r.toFixed(2));
        sp.el.setAttribute('opacity', (Math.max(0, sp.life / sp.max) * sp.alpha).toFixed(3));
      }

      // readouts (derived from effective flow)
      setText(rpmWheelEl, fmt(power * 24, 1));
      setText(strikeEl, fmt(power * 48, 1));
      setText(rpmStoneEl, fmt(power * 12, 1));
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) { state.visible = entries[0].isIntersecting; }, { threshold: 0.02 });
      io.observe(stage);
    }

    setRangeFill();
    syncToggle();
    updateState();
    update(0);

    return {
      update: update,
      pause: function () { state.running = false; syncToggle(); updateState(); },
      state: state
    };
  }

  /* ------------------------------------------------------------------------
     Qianli ship simulation (QLC-02)
     ------------------------------------------------------------------------ */
  function initShip() {
    var svg = $('#shipSvg');
    var stage = $('#shipStage');
    if (!svg || !stage) return null;
    var boat = $('#shipBoat');
    var wheelNear = $('#shipWheelNear'), wheelFar = $('#shipWheelFar');
    var toggle = $('#shipToggle'), toggleLabel = $('#shipToggleLabel');
    var range = $('#shipSpeedRange'), out = $('#shipSpeedOutLabel');
    var windToggle = $('#shipWindToggle'), windLabel = $('#shipWindLabel');
    var windBadge = $('#shipWindBadge');
    var stateEl = $('#shipStageState');
    var speedEl = $('#shipSpeedOut'), dailyEl = $('#shipDailyOut'), rpmEl = $('#shipWheelRpm');

    var state = {
      running: !reduceMotion,
      speedTarget: 0.72,
      current: reduceMotion ? 0 : 0.72,
      angle: 0,
      time: 0,
      headwind: false,
      windAmount: 0,
      visible: true,
      sprayAcc: 0
    };

    // --- wave layers ---
    var waveLayers = [];
    function addWaveLayer(container, cfg) {
      if (!container) return;
      var g = svgEl('g');
      for (var i = 0; i < cfg.ys.length; i++) {
        var baseY = cfg.ys[i];
        var phase = i * 1.73 + cfg.phase;
        var amp = cfg.amp * (0.72 + (i % 3) * 0.2);
        var d = '';
        for (var x = -360; x <= 1320; x += 8) {
          var y = baseY + Math.sin((x / cfg.lambda) * Math.PI * 2 + phase) * amp;
          d += (x === -360 ? 'M' : 'L') + x + ' ' + y.toFixed(2);
        }
        var p = svgEl('path', {
          d: d,
          fill: 'none',
          stroke: cfg.color,
          'stroke-width': cfg.width,
          'stroke-opacity': (cfg.opacity * (0.62 + (i % 3) * 0.2)).toFixed(3),
          'stroke-linecap': 'round'
        });
        g.appendChild(p);
      }
      container.appendChild(g);
      waveLayers.push({ el: g, lambda: cfg.lambda, speed: cfg.speed, offset: -Math.random() * cfg.lambda });
    }
    addWaveLayer($('#shipWavesBack'), { lambda: 120, amp: 2.1, speed: 14, color: '#8fd8e2', opacity: 0.2, width: 1.2, phase: 0.2, ys: [346, 358, 370, 384, 398, 410] });
    addWaveLayer($('#shipWavesBack'), { lambda: 170, amp: 2.8, speed: 22, color: '#a6e4de', opacity: 0.13, width: 1.5, phase: 1.4, ys: [352, 366, 380, 394, 408] });
    addWaveLayer($('#shipWavesFront'), { lambda: 130, amp: 2.8, speed: 36, color: '#9fdfe0', opacity: 0.17, width: 1.6, phase: 0.7, ys: [438, 452, 468, 486, 506, 526, 544, 556] });
    addWaveLayer($('#shipWavesFront'), { lambda: 88, amp: 1.6, speed: 56, color: '#d9f2ee', opacity: 0.1, width: 1.2, phase: 2.1, ys: [444, 460, 478, 498, 520, 542, 556] });
    addWaveLayer($('#shipWavesFront'), { lambda: 200, amp: 3.8, speed: 22, color: '#7fd3d8', opacity: 0.11, width: 1.8, phase: 3.0, ys: [468, 496, 526, 552] });

    // --- moonlight shimmer ---
    var shimmers = [];
    function addShimmer(container, items) {
      if (!container) return;
      items.forEach(function (s, i) {
        var el = svgEl('ellipse', { cx: s.x, cy: s.y, rx: s.w, ry: s.h, fill: s.color || '#d6ede5', opacity: s.o });
        container.appendChild(el);
        shimmers.push({
          el: el, x: s.x, y: s.y, base: s.o, amp: 3 + (i % 4) * 2.6, phase: i * 1.31 + s.y * 0.05,
          speed: 1.15 + (i % 3) * 0.35
        });
      });
    }
    addShimmer($('#shipMoonShimmerBack'), [
      { x: 822, y: 346, w: 26, h: 1.5, o: 0.34 }, { x: 812, y: 353, w: 11, h: 1.2, o: 0.26 }, { x: 832, y: 359, w: 16, h: 1.3, o: 0.24 },
      { x: 818, y: 366, w: 8, h: 1.2, o: 0.22 }, { x: 828, y: 374, w: 20, h: 1.6, o: 0.2 }, { x: 810, y: 383, w: 10, h: 1.4, o: 0.18 },
      { x: 834, y: 392, w: 14, h: 1.6, o: 0.17 }, { x: 820, y: 403, w: 18, h: 1.6, o: 0.15 }, { x: 826, y: 414, w: 9, h: 1.4, o: 0.13 }
    ]);
    addShimmer($('#shipMoonShimmerFront'), [
      { x: 812, y: 438, w: 20, h: 2.0, o: 0.22 }, { x: 838, y: 449, w: 12, h: 1.7, o: 0.2 }, { x: 818, y: 461, w: 28, h: 2.1, o: 0.2 },
      { x: 842, y: 474, w: 16, h: 1.9, o: 0.17 }, { x: 802, y: 487, w: 18, h: 1.9, o: 0.16 }, { x: 836, y: 501, w: 26, h: 2.2, o: 0.15 },
      { x: 806, y: 516, w: 16, h: 2.0, o: 0.13 }, { x: 842, y: 531, w: 32, h: 2.3, o: 0.12 }, { x: 816, y: 546, w: 22, h: 2.2, o: 0.1 }
    ]);

    // --- wind streaks ---
    var windGroup = $('#shipWind');
    var windStreaks = [];
    if (windGroup) {
      for (var wi = 0; wi < 8; wi++) {
        var length = 150 + (wi % 3) * 45;
        var d = 'M0 0 C' + (length * 0.2) + ' ' + (-8 - wi % 3 * 2) + ' ' + (length * 0.42) + ' ' + (7 + wi % 2 * 3) + ' ' + (length * 0.62) + ' -2 S' + (length * 0.86) + ' -6 ' + length + ' 0';
        var p = svgEl('path', {
          d: d,
          'stroke-width': (1 + (wi % 3) * 0.45).toFixed(2),
          'stroke-opacity': (0.34 + (wi % 3) * 0.14).toFixed(2),
          opacity: '1'
        });
        windGroup.appendChild(p);
        windStreaks.push({
          el: p,
          x: 900 + Math.random() * 500,
          y: 68 + wi * 31 + Math.random() * 16,
          speed: 170 + wi * 23 + Math.random() * 30
        });
      }
      windGroup.style.opacity = '0';
    }

    // --- spray & wake pool ---
    var sprayGroup = $('#shipSpray');
    var particles = [];
    for (var pi = 0; pi < 46; pi++) {
      var pe = svgEl('circle', { r: '2', cx: '0', cy: '0', fill: '#cdeee8', opacity: '0' });
      if (sprayGroup) sprayGroup.appendChild(pe);
      particles.push({ el: pe, active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, r: 2, grav: 30, grow: 1, alpha: 0.5 });
    }
    function spawnSpray() {
      var p = null;
      for (var i = 0; i < particles.length; i++) { if (!particles[i].active) { p = particles[i]; break; } }
      if (!p) return;
      var roll = Math.random();
      var x, y, vx, vy, life, r, alpha, fill, grav, grow;
      if (roll < 0.48) {
        x = 198 + Math.random() * 86; y = 428 + Math.random() * 13;
        vx = -24 - state.current * 46 - Math.random() * 22;
        vy = -3 - Math.random() * 14;
        life = 0.75 + Math.random() * 0.55; r = 1.4 + Math.random() * 2.9; alpha = 0.38;
        fill = Math.random() < 0.3 ? '#e2f4ef' : '#a9ded8'; grav = 10; grow = 2.8;
      } else if (roll < 0.82) {
        x = 790 + Math.random() * 40; y = 426 + Math.random() * 7;
        vx = -8 - state.current * 26 + Math.random() * 12;
        vy = -(24 + Math.random() * 46) * (0.45 + state.current * 0.55);
        life = 0.42 + Math.random() * 0.42; r = 1 + Math.random() * 1.9; alpha = 0.52;
        fill = '#e2f4ef'; grav = 88; grow = 0.8;
      } else {
        x = 584 + Math.random() * 74; y = 426 + Math.random() * 6;
        vx = -16 - Math.random() * 24;
        vy = -(12 + Math.random() * 28) * (0.4 + state.current * 0.6);
        life = 0.42 + Math.random() * 0.36; r = 1.1 + Math.random() * 1.8; alpha = 0.4;
        fill = Math.random() < 0.4 ? '#dff3ee' : '#b2e2dd'; grav = 55; grow = 1.3;
      }
      p.active = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = life; p.max = life; p.r = r; p.alpha = alpha; p.grav = grav; p.grow = grow;
      p.el.setAttribute('fill', fill);
    }

    // --- UI sync ---
    function syncToggle() {
      toggle.setAttribute('data-running', String(state.running));
      toggle.setAttribute('aria-pressed', String(state.running));
      setText(toggleLabel, state.running ? '停泊' : '启航');
    }
    function syncWind() {
      windToggle.setAttribute('aria-pressed', String(state.headwind));
      setText(windLabel, state.headwind ? '逆风测试 · 开' : '逆风测试');
      stage.classList.toggle('is-headwind', state.headwind);
    }
    function updateState() {
      var text;
      if (state.current < 0.02) text = state.running && state.speedTarget > 0.02 ? '起步中 · 明轮加速' : (state.running ? '档位归零 · 明轮待命' : '已停泊 · 明轮待命');
      else if (!state.running) text = '减速停泊中…';
      else if (state.headwind) text = '逆风测试 · 航速稳定';
      else text = '航行中 · 轮桨推进';
      setText(stateEl, text);
      var showBadge = state.headwind && state.running && (state.current > 0.02 || state.speedTarget > 0.02);
      if (windBadge) windBadge.hidden = !showBadge;
    }
    function setRangeFill() {
      var v = parseFloat(range.value) || 0;
      range.style.setProperty('--fill', v + '%');
      setText(out, Math.round(v) + '%');
    }
    toggle.addEventListener('click', function () {
      state.running = !state.running;
      syncToggle();
      updateState();
    });
    range.addEventListener('input', function () {
      var v = parseFloat(range.value) || 0;
      state.speedTarget = v / 100;
      setRangeFill();
      if (!state.running && v > 4) {
        state.running = true;
        syncToggle();
      }
      updateState();
    });
    windToggle.addEventListener('click', function () {
      state.headwind = !state.headwind;
      syncWind();
      updateState();
    });

    function update(dt) {
      if (!state.visible) return;
      var target = state.running ? state.speedTarget : 0;
      if (dt > 0) {
        if (Math.abs(target - state.current) < 0.0006) state.current = target;
        else state.current += (target - state.current) * Math.min(1, dt * 2.1);
        if (state.current < 0.0004) state.current = 0;
        state.angle += dt * state.current * 2.513274;
        state.time += dt;
      }
      var deg = toDeg(state.angle);

      if (boat) {
        var bob = Math.sin(state.time * 1.55) * 2.2 * (0.45 + state.current * 0.55);
        var rock = Math.sin(state.time * 1.05 + 0.5) * 0.5 * (0.35 + state.current * 0.65);
        boat.setAttribute('transform', 'translate(0 ' + bob.toFixed(2) + ') rotate(' + rock.toFixed(3) + ' 540 404)');
      }
      if (wheelNear) wheelNear.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' 616 362)');
      if (wheelFar) wheelFar.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' 474 350)');

      // waves
      for (var l = 0; l < waveLayers.length; l++) {
        var layer = waveLayers[l];
        if (dt > 0) {
          layer.offset -= dt * state.current * layer.speed;
          if (layer.offset < -layer.lambda) layer.offset += layer.lambda;
        }
        layer.el.setAttribute('transform', 'translate(' + layer.offset.toFixed(2) + ' 0)');
      }
      // shimmer
      for (var s = 0; s < shimmers.length; s++) {
        var sh = shimmers[s];
        var wave = Math.sin(state.time * sh.speed + sh.phase);
        var dx = wave * sh.amp * (0.25 + 0.75 * state.current);
        var op = sh.base * (0.55 + 0.45 * Math.sin(state.time * sh.speed * 1.25 + sh.phase * 1.6)) * (0.35 + 0.65 * state.current);
        sh.el.setAttribute('transform', 'translate(' + dx.toFixed(2) + ' 0)');
        sh.el.setAttribute('opacity', Math.max(0, op).toFixed(3));
      }
      // wind
      var windTarget = state.headwind ? 1 : 0;
      if (dt > 0) state.windAmount += (windTarget - state.windAmount) * Math.min(1, dt * 4.2);
      if (Math.abs(windTarget - state.windAmount) < 0.002) state.windAmount = windTarget;
      if (windGroup) {
        windGroup.style.opacity = (state.windAmount * 0.88).toFixed(2);
        if (state.windAmount > 0.002) {
          for (var w = 0; w < windStreaks.length; w++) {
            var ws = windStreaks[w];
            if (dt > 0) {
              ws.x -= dt * ws.speed * (0.55 + state.windAmount * 0.6);
              if (ws.x < -280) ws.x = 1040 + Math.random() * 180;
            }
            ws.el.setAttribute('transform', 'translate(' + ws.x.toFixed(1) + ' ' + ws.y.toFixed(1) + ')');
          }
        }
      }
      // spray / wake
      if (dt > 0 && state.current > 0.02) {
        state.sprayAcc += dt * (5 + state.current * 30);
        var guard = 0;
        while (state.sprayAcc >= 1 && guard < 4) { state.sprayAcc -= 1; spawnSpray(); guard++; }
        if (state.sprayAcc > 2) state.sprayAcc = 0;
      }
      for (var p = 0; p < particles.length; p++) {
        var pt = particles[p];
        if (!pt.active) continue;
        pt.life -= dt;
        if (pt.life <= 0) { pt.active = false; pt.el.setAttribute('opacity', '0'); continue; }
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.grav * dt; pt.vx *= (1 - 0.35 * dt); pt.r += pt.grow * dt;
        pt.el.setAttribute('cx', pt.x.toFixed(1));
        pt.el.setAttribute('cy', pt.y.toFixed(1));
        pt.el.setAttribute('r', pt.r.toFixed(2));
        pt.el.setAttribute('opacity', (Math.max(0, pt.life / pt.max) * pt.alpha).toFixed(3));
      }

      // readouts
      setText(speedEl, fmt(state.current * 6.0, 1));
      setText(dailyEl, String(Math.round(state.current * 144)));
      setText(rpmEl, fmt(state.current * 24.0, 1));
      updateState();
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) { state.visible = entries[0].isIntersecting; }, { threshold: 0.02 });
      io.observe(stage);
    }

    setRangeFill();
    syncToggle();
    syncWind();
    updateState();
    update(0);

    return {
      update: update,
      pause: function () { state.running = false; syncToggle(); updateState(); },
      state: state
    };
  }

  /* ------------------------------------------------------------------------
     Teardown (exploded view) systems
     ------------------------------------------------------------------------ */
  var MILL_PARTS = [
    { id: 'wheel', no: '01', name: '水轮', en: 'Water Wheel', desc: '承接溪流冲击，把水势转化为持续扭矩。十六片桨叶浸入水流，以低转速换取大扭矩，为整条传动链提供稳定动力。', specs: ['16 片桨叶', '低转速 · 大扭矩'], role: '动力链起点 / 水能 → 机械能' },
    { id: 'axle', no: '02', name: '主轴', en: 'Main Shaft', desc: '横贯机架的动力总线，把水轮产生的扭矩同步送往碓与磨，让两处工位共享同一份动力，不必各自另起炉灶。', specs: ['水平传动', '一轴双驱'], role: '动力分配 / 同步输出' },
    { id: 'cams', no: '03', name: '凸轮组', en: 'Cam Pair', desc: '主轴上的两块偏心拨板错开半个周期：一块顶起碓杆时，另一块正好回落，让落锤之间没有空拍，舂击连续不断。', specs: ['相位差 180°', '2 组偏心拨板'], role: '运动转换 / 连续回转 → 交替升降' },
    { id: 'hammers', no: '04', name: '碓杆与碓头', en: 'Trip Hammers', desc: '杠杆把凸轮的升程放大，碓头被抬升后依靠自重落下，反复舂击石臼中的谷物，完成脱壳与舂米。', specs: ['2 个工位', '杠杆放大行程'], role: '做功执行 / 交替舂击' },
    { id: 'gears', no: '05', name: '齿轮组', en: 'Gear Train', desc: '主轴上的小齿轮带动磨盘上方的大齿轮，啮合之间完成换向与降速，把更平稳、更有力的转动交给石磨。', specs: ['10 : 20 齿比', '降速增扭'], role: '传动换向 / 转速减半 · 扭矩提升' },
    { id: 'mill', no: '06', name: '石磨', en: 'Millstone', desc: '上盘回转、下盘固定，谷物从磨眼落入磨膛，在上下磨盘的相对转动中被研成细粉，连续出料。', specs: ['上盘回转', '连续研磨'], role: '做功执行 / 研磨成粉' }
  ];
  var MILL_OVERVIEW = { id: 'overview', no: '00', name: '水碓磨 · 整机', en: 'SDM-01', desc: '从水轮到石磨，六个关键部件组成一条完整的动力链。点选任一部件，或拖动拆解滑块，看它如何各司其职。', specs: ['6 个关键部件', '1 套水力动力'], role: '水能 → 扭矩 → 舂击 + 研磨' };

  var SHIP_PARTS = [
    { id: 'hull', no: '01', name: '流线船体', en: 'Streamlined Hull', desc: '瘦长船身切开水面，降低航行阻力，也为踏轮、齿轮与明轮轴提供稳定的安装基座，是整艘船的承载平台。', specs: ['瘦长线型', '低阻航行'], role: '承载平台 / 提供浮力与稳定' },
    { id: 'wheel', no: '02', name: '双明轮', en: 'Twin Paddle Wheels', desc: '左右各一具明轮，每具由八片桨板组成。桨板连续入水、向后拨水、出水，把回转运动变成持续向前的推力。', specs: ['左右对称', '8 片桨板 / 轮'], role: '推进执行 / 回转 → 推力' },
    { id: 'treadwheel', no: '03', name: '踏轮动力舱', en: 'Treadwheel Engine', desc: '乘员在舱内踩动带有踏板的大轮，把人力汇聚成连续回转的扭矩。它是整艘船的“发动机”，也是航程的起点。', specs: ['人力输入', '连续回转'], role: '动力源 / 人力 → 扭矩' },
    { id: 'gears', no: '04', name: '齿轮传动组', en: 'Gear Transmission', desc: '大小齿轮啮合增速，并通过输出轴把踏轮的动力送向明轮，让踩踏的节奏与桨板的转速各得其所。', specs: ['齿轮啮合', '增速输出'], role: '传动分配 / 扭矩 → 明轮轴' },
    { id: 'deck', no: '05', name: '甲板与篷舱', en: 'Deck & Canopy', desc: '拱形篷舱为乘员与传动机构遮风挡雨，桅杆与旗帜标定船体姿态；首尾抬高的线型保持干舷与航行稳定。', specs: ['拱形篷顶', '桅杆与旗帜'], role: '防护与标识 / 乘员与机构遮蔽' },
    { id: 'rudder', no: '06', name: '尾舵', en: 'Stern Rudder', desc: '安装在船尾的垂直舵面，通过转动改变水流对船尾的作用力，让持续的推进力可以被稳定地导向远方。', specs: ['尾置舵面', '航向控制'], role: '航向控制 / 稳定航向' }
  ];
  var SHIP_OVERVIEW = { id: 'overview', no: '00', name: '千里船 · 整机', en: 'QLC-02', desc: '从踏轮到明轮，六个关键部件把人的气力变成持续推力。点选任一部件，或拖动拆解滑块，看它如何各司其职。', specs: ['6 个关键部件', '双明轮推进'], role: '人力 → 扭矩 → 连续拨水 → 推力' };

  function detailHTML(part) {
    return '<div class="part-detail__inner">' +
      '<div class="part-detail__top"><span class="part-detail__name">' + part.name + '</span><span class="part-detail__en">' + part.en + '</span></div>' +
      '<p class="part-detail__desc">' + part.desc + '</p>' +
      '<div class="part-detail__specs">' + part.specs.map(function (s) { return '<span class="part-spec">' + s + '</span>'; }).join('') + '</div>' +
      '<p class="part-detail__role">' + part.role + '</p>' +
      '</div>';
  }

  function initTeardown(cfg) {
    var svg = $(cfg.svg);
    var root = $(cfg.root);
    if (!svg || !root) return null;
    var list = $(cfg.list);
    var detail = $(cfg.detail);
    var range = $(cfg.range), out = $(cfg.out), toggle = $(cfg.toggle), toggleLabel = $(cfg.toggleLabel);
    var guides = $(cfg.guides);
    var partEls = $$('.part[data-part]', svg);
    var buttons = $$('[data-part-btn]', list);
    var partsMap = {};
    cfg.parts.forEach(function (p) { partsMap[p.id] = p; });

    var inst = {
      t: 0.65,
      selected: null,
      detailTimer: 0,
      detailToken: 0,
      animId: 0,
      records: []
    };

    // guides (dashed line from assembled anchor to current position)
    partEls.forEach(function (el) {
      var exp = (el.getAttribute('data-explode') || '0,0').split(',');
      var anc = (el.getAttribute('data-anchor') || '0,0').split(',');
      var dx = parseFloat(exp[0]) || 0;
      var dy = parseFloat(exp[1]) || 0;
      var x = parseFloat(anc[0]) || 0;
      var y = parseFloat(anc[1]) || 0;
      var rec = { el: el, id: el.getAttribute('data-part'), dx: dx, dy: dy, x: x, y: y, line: null, dot: null };
      if (guides) {
        var line = svgEl('line', { x1: x, y1: y, x2: x, y2: y });
        var dot = svgEl('circle', { cx: x, cy: y, r: 2.6 });
        guides.appendChild(line);
        guides.appendChild(dot);
        rec.line = line;
        rec.dot = dot;
      }
      inst.records.push(rec);
      el.addEventListener('click', function () {
        select(rec.id, true);
      });
    });

    function setExplode(t) {
      t = clamp(t, 0, 1);
      inst.t = t;
      inst.records.forEach(function (rec) {
        rec.el.setAttribute('transform', 'translate(' + (rec.dx * t).toFixed(2) + ' ' + (rec.dy * t).toFixed(2) + ')');
        if (rec.line) {
          rec.line.setAttribute('x2', (rec.x + rec.dx * t).toFixed(2));
          rec.line.setAttribute('y2', (rec.y + rec.dy * t).toFixed(2));
        }
      });
      if (guides) guides.style.opacity = (t * 0.8).toFixed(3);
      var v = Math.round(t * 100);
      if (range) {
        range.value = String(v);
        range.style.setProperty('--fill', v + '%');
      }
      setText(out, v + '%');
      var target = t >= 0.995 ? 0 : 1;
      setText(toggleLabel, target === 1 ? '完全展开' : '一键合拢');
    }

    function cancelAnim() {
      if (inst.animId) {
        window.cancelAnimationFrame(inst.animId);
        inst.animId = 0;
      }
    }
    function animateTo(target) {
      cancelAnim();
      target = clamp(target, 0, 1);
      if (reduceMotion) { setExplode(target); return; }
      var from = inst.t;
      var start = performance.now();
      var duration = 820;
      function step(now) {
        var p = clamp((now - start) / duration, 0, 1);
        setExplode(from + (target - from) * easeInOutCubic(p));
        if (p < 1) inst.animId = window.requestAnimationFrame(step);
        else inst.animId = 0;
      }
      inst.animId = window.requestAnimationFrame(step);
    }

    function renderDetail(part, immediate) {
      var token = ++inst.detailToken;
      var html = detailHTML(part);
      function apply() {
        if (token !== inst.detailToken) return;
        detail.innerHTML = html;
        detail.setAttribute('data-no', part.no);
        detail.classList.remove('is-swapping');
      }
      window.clearTimeout(inst.detailTimer);
      if (immediate || reduceMotion) { apply(); return; }
      detail.classList.add('is-swapping');
      inst.detailTimer = window.setTimeout(apply, 110);
    }

    function select(id, fromClick) {
      var next = null;
      if (id) next = fromClick && inst.selected === id ? null : id;
      inst.selected = next;
      buttons.forEach(function (btn) {
        var on = btn.getAttribute('data-part-btn') === next;
        btn.setAttribute('aria-pressed', String(on));
      });
      partEls.forEach(function (el) {
        var on = el.getAttribute('data-part') === next;
        el.classList.toggle('is-active', on);
        el.classList.toggle('is-dim', next !== null && !on);
      });
      var part = next ? partsMap[next] : cfg.overview;
      if (!part) part = cfg.overview;
      renderDetail(part, false);
      if (next && inst.t < 0.38) animateTo(0.72);
    }

    if (list) {
      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          select(btn.getAttribute('data-part-btn'), true);
        });
      });
    }
    if (range) {
      range.addEventListener('input', function () {
        cancelAnim();
        setExplode((parseFloat(range.value) || 0) / 100);
      });
    }
    if (toggle) {
      toggle.addEventListener('click', function () {
        animateTo(inst.t >= 0.995 ? 0 : 1);
      });
    }

    // initial state
    setExplode(0.65);
    renderDetail(cfg.overview, true);
    return inst;
  }

  /* ------------------------------------------------------------------------
     Reserve dialog
     ------------------------------------------------------------------------ */
  function initReserve(menuApi) {
    var dialog = $('#reserveDialog');
    if (!dialog) return;
    var closeBtn = $('#reserveClose');
    var doneBtn = $('#reserveDone');
    var form = $('#reserveForm');
    var formView = $('#reserveFormView');
    var successView = $('#reserveSuccessView');
    var summary = $('#reserveSummary');
    var codeEl = $('#reserveCode');
    var nameInput = $('#reserveName');
    var contactInput = $('#reserveContact');
    var cityInput = $('#reserveCity');
    var nameError = $('#reserveNameError');
    var contactError = $('#reserveContactError');
    var openers = $$('[data-open-reserve]');

    function setError(input, errorEl, show) {
      errorEl.hidden = !show;
      if (show) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
    function clearErrors() {
      setError(nameInput, nameError, false);
      setError(contactInput, contactError, false);
    }
    function resetDialog() {
      form.reset();
      clearErrors();
      formView.hidden = false;
      successView.hidden = true;
      dialog.scrollTop = 0;
    }
    function openDialog() {
      if (dialog.open) return;
      if (menuApi && menuApi.isOpen()) menuApi.close(false);
      resetDialog();
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      document.body.classList.add('is-locked');
      window.setTimeout(function () { nameInput.focus(); }, 40);
    }
    function closeDialog() {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      onClosed();
    }
    function onClosed() {
      document.body.classList.remove('is-locked');
      resetDialog();
    }

    openers.forEach(function (btn) { btn.addEventListener('click', openDialog); });
    closeBtn.addEventListener('click', closeDialog);
    doneBtn.addEventListener('click', closeDialog);
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) closeDialog();
    });
    dialog.addEventListener('close', onClosed);
    dialog.addEventListener('cancel', function () {
      // native Esc: 'close' event handles cleanup
    });
    nameInput.addEventListener('input', function () { if (nameInput.getAttribute('aria-invalid') === 'true') setError(nameInput, nameError, false); });
    contactInput.addEventListener('input', function () { if (contactInput.getAttribute('aria-invalid') === 'true') setError(contactInput, contactError, false); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = nameInput.value.trim();
      var rawContact = contactInput.value.trim();
      var compact = rawContact.replace(/[\s\-()]/g, '');
      var isPhone = /^(?:\+?86)?1[3-9]\d{9}$/.test(compact);
      var isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawContact);
      var nameBad = !name;
      var contactBad = !(isPhone || isEmail);
      setError(nameInput, nameError, nameBad);
      setError(contactInput, contactError, contactBad);
      if (nameBad) { nameInput.focus(); return; }
      if (contactBad) { contactInput.focus(); return; }

      var checked = form.querySelector('input[name="product"]:checked');
      var product = checked ? checked.value : '水碓磨';
      var city = cityInput.value.trim();
      var year = new Date().getFullYear();
      var code = 'ZC-' + year + '-' + String(Math.floor(1000 + Math.random() * 9000));
      summary.textContent = '感谢你，' + name + '。我们已记录你对「' + product + '」的体验意向' + (city ? '（' + city + '）' : '') + '，稍后会通过你留下的联系方式与你确认体验时间。';
      codeEl.textContent = code;
      formView.hidden = true;
      successView.hidden = false;
      dialog.scrollTop = 0;
      doneBtn.focus();
    });
  }

  /* ------------------------------------------------------------------------
     Master loop & boot
     ------------------------------------------------------------------------ */
  function startLoop() {
    var last = performance.now();
    var elapsed = 0;
    function frame(now) {
      var dt = (now - last) / 1000;
      last = now;
      if (dt < 0) dt = 0;
      if (dt > 0.05) dt = 0.05;
      elapsed += dt;
      for (var i = 0; i < systems.length; i++) systems[i].update(dt, elapsed);
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  function init() {
    initReveal();
    initScrollUI();
    initHeroDial();
    buildGears();
    buildWheels();

    var menuApi = initMobileMenu();
    initReserve(menuApi);
    initHeroDust();
    initParallax();

    var millSys = initMill();
    if (millSys) systems.push({ update: millSys.update });
    var shipSys = initShip();
    if (shipSys) systems.push({ update: shipSys.update });

    initTeardown({
      root: '#mill-teardown',
      svg: '#millExploded',
      list: '#millPartsList',
      detail: '#millPartDetail',
      range: '#millExplodeRange',
      out: '#millExplodeOut',
      toggle: '#millExplodeToggle',
      toggleLabel: '#millExplodeToggleLabel',
      guides: '#millGuides',
      parts: MILL_PARTS,
      overview: MILL_OVERVIEW
    });
    initTeardown({
      root: '#ship-teardown',
      svg: '#shipExploded',
      list: '#shipPartsList',
      detail: '#shipPartDetail',
      range: '#shipExplodeRange',
      out: '#shipExplodeOut',
      toggle: '#shipExplodeToggle',
      toggleLabel: '#shipExplodeToggleLabel',
      guides: '#shipGuides',
      parts: SHIP_PARTS,
      overview: SHIP_OVERVIEW
    });

    if (reduceQuery && reduceQuery.addEventListener) {
      reduceQuery.addEventListener('change', function (e) {
        reduceMotion = e.matches;
        if (reduceMotion) {
          if (millSys) millSys.pause();
          if (shipSys) shipSys.pause();
        }
      });
    }

    startLoop();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
