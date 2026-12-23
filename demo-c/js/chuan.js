/* =========================================================
   千里船 · 侧视剖面场景（拆解 + 航行演示）
   ========================================================= */
(function () {
  'use strict';
  var Z = window.ZCS; if (!Z) return;
  var svg = document.getElementById('qlSvg'); if (!svg) return;
  var ship = document.getElementById('qShip');
  var sail = document.getElementById('qSail');
  var F = Z.fmt;

  var state = { t: 0, play: true, wind: 5, oars: true, rudder: 0, ex: 0, exT: 0, v: 0, dist: 0, oarS: 1, trips: 1 };

  /* 拆解位移（屏幕坐标） */
  var EX = {
    rudder: [-90, 10], keel: [0, 60], oars: [0, 80], hull: [0, 20], hold: [0, 20],
    deck: [0, -22], cabin: [-30, -60], mast: [0, -40], sail: [0, -90]
  };

  var INFO = [
    { id: 'sail', name: '硬帆', desc: '竹撑硬帆，受风而张。帆面随风力调整，风大则满帆。', spec: '竹撑硬帆 · 可调' },
    { id: 'mast', name: '桅', desc: '立桅于船中，帆挂于桅上。桅顶悬旗，以辨风向。', spec: '单桅 · 桅顶悬旗' },
    { id: 'cabin', name: '舱屋', desc: '设于船尾甲板之上，供舵手居坐操纵。', spec: '船尾舱屋' },
    { id: 'deck', name: '舷墙', desc: '沿船舷的护板，挡浪并加固船体。', spec: '舷侧护板' },
    { id: 'hold', name: '货舱', desc: '船体内分三舱，载粮货。分舱则一处进水，不致全船沉没。', spec: '三舱分载' },
    { id: 'hull', name: '船体', desc: '木质船体，首昂尾高，吃水浅，宜于江河。', spec: '木质 · 浅吃水' },
    { id: 'keel', name: '龙骨', desc: '贯穿船底的脊梁，承全船之力，定船形。', spec: '通长龙骨' },
    { id: 'oars', name: '橹', desc: '四橹并列，摇橹助航。风不足时，橹力补之。', spec: '四橹 · 可停' },
    { id: 'rudder', name: '舵', desc: '尾舵入水，舵柄操纵。舵角一变，船随之转向。', spec: '尾舵 · 舵角可调' }
  ];
  var INFO_BY_ID = {};
  INFO.forEach(function (it, k) { it.idx = k; it.total = INFO.length; INFO_BY_ID[it.id] = it; });

  /* ---------------- 水波 ---------------- */
  function wavePath(y, amp, len) {
    var d = 'M -200 ' + y;
    for (var x = -200; x < 1500; x += len) {
      d += ' Q ' + (x + len / 4) + ' ' + (y - amp) + ' ' + (x + len / 2) + ' ' + y + ' T ' + (x + len) + ' ' + y;
    }
    return d + ' V 620 H -200 Z';
  }
  var waveA = document.getElementById('qWaveA'), waveB = document.getElementById('qWaveB');
  waveA.setAttribute('d', wavePath(438, 5, 120));
  waveB.setAttribute('d', wavePath(452, 7, 160));
  var speedG = document.getElementById('qSpeed');

  /* ---------------- 部件 ---------------- */
  var parts = {};
  var nodes = ship.querySelectorAll('.part');
  for (var i = 0; i < nodes.length; i++) parts[nodes[i].getAttribute('data-part')] = nodes[i];
  var oars = ship.querySelectorAll('.oar');
  var rudderEl = parts.rudder;

  /* ---------------- 标注 ---------------- */
  function A(part, x, y) {
    return function () { var o = EX[part] || [0, 0]; return [x + o[0] * state.ex, y + o[1] * state.ex]; };
  }
  var labels = Z.makeLabels(svg, [
    { id: 'sail', name: '硬帆', x: 880, y: 120, align: 'start', anchor: A('sail', 690, 190) },
    { id: 'mast', name: '桅', x: 420, y: 50, align: 'end', anchor: A('mast', 578, 84) },
    { id: 'cabin', name: '舱屋', x: 150, y: 250, align: 'end', anchor: A('cabin', 272, 312) },
    { id: 'deck', name: '舷墙', x: 1040, y: 250, align: 'end', anchor: A('deck', 860, 306) },
    { id: 'hold', name: '货舱', x: 1040, y: 340, align: 'end', anchor: A('hold', 770, 410) },
    { id: 'hull', name: '船体', x: 1040, y: 430, align: 'end', anchor: A('hull', 880, 430) },
    { id: 'rudder', name: '舵', x: 90, y: 470, align: 'end', anchor: A('rudder', 215, 480) },
    { id: 'keel', name: '龙骨', x: 240, y: 560, align: 'end', anchor: A('keel', 400, 496) },
    { id: 'oars', name: '橹', x: 760, y: 560, align: 'start', anchor: A('oars', 694, 458) }
  ], function (id) { api.highlight(id); });

  /* ---------------- 部件列表 ---------------- */
  var chipsBox = document.getElementById('qlChips');
  var infoBox = document.getElementById('qlInfo');
  var chipEls = {};
  if (chipsBox) {
    INFO.forEach(function (it) {
      var b = document.createElement('button');
      b.className = 'chip'; b.type = 'button'; b.textContent = it.name;
      b.addEventListener('mouseenter', function () { api.highlight(it.id); });
      b.addEventListener('mouseleave', function () { api.highlight(null); });
      b.addEventListener('click', function () { api.pin(api.pinned === it.id ? null : it.id); });
      chipsBox.appendChild(b); chipEls[it.id] = b;
    });
  }
  Object.keys(parts).forEach(function (k) {
    parts[k].addEventListener('mouseenter', function () { api.highlight(k); });
    parts[k].addEventListener('mouseleave', function () { api.highlight(null); });
  });

  /* ---------------- 读数 ---------------- */
  var ro = {
    speed: document.getElementById('qrSpeed'), day: document.getElementById('qrDay'),
    rud: document.getElementById('qrRud'), oar: document.getElementById('qrOar'),
    oarX: document.getElementById('qrOarX'), dist: document.getElementById('qrDist'),
    distX: document.getElementById('qrDistX')
  };
  var roAcc = 0;
  function updateReadouts(dt) {
    roAcc += dt;
    if (roAcc < 0.12) return;
    roAcc = 0;
    var day = state.v * 12;
    if (ro.speed) ro.speed.textContent = state.v.toFixed(1);
    if (ro.day) ro.day.textContent = day.toFixed(0);
    if (ro.rud) ro.rud.textContent = (state.rudder > 0 ? '+' : '') + state.rudder;
    if (ro.oar) ro.oar.textContent = (state.oarS * 30.6).toFixed(0);
    if (ro.oarX) ro.oarX.textContent = state.oars ? '四橹齐摇' : '橹已收起';
    if (ro.dist) ro.dist.textContent = state.dist.toFixed(1);
    if (ro.distX) {
      ro.distX.textContent = state.dist >= 100
        ? '已达成史载航程 · 第 ' + state.trips + ' 趟'
        : '目标：100 里 · 第 ' + state.trips + ' 趟';
    }
  }

  /* ---------------- 主循环 ---------------- */
  var last = 0, vis = true;
  function step(dt) {
    state.t += dt;
    var vT = state.play ? (5.5 + state.wind * 0.95 + (state.oars ? 3.6 : 0) - Math.abs(state.rudder) * 0.07) : 0;
    state.v += (vT - state.v) * Math.min(1, dt * 1.2);
    state.oarS += ((state.oars && state.play ? 1 : 0) - state.oarS) * Math.min(1, dt * 3);
    state.dist += state.v * dt / 12;
    if (state.dist >= 200) { state.dist -= 200; state.trips++; }

    /* 拆解 */
    var de = state.exT - state.ex;
    if (Math.abs(de) > 0.0004) {
      state.ex += de * Math.min(1, dt * 6);
      if (Math.abs(state.exT - state.ex) < 0.0006) state.ex = state.exT;
      for (var k in parts) {
        var o = EX[k] || [0, 0];
        parts[k].setAttribute('transform', 'translate(' + F(o[0] * state.ex) + ' ' + F(o[1] * state.ex) + ')');
      }
      labels.update();
    }

    /* 船体起伏 */
    var bob = Math.sin(state.t * 1.3) * 3, roll = Math.sin(state.t * 1.3 + 1.2) * 0.7;
    ship.setAttribute('transform', 'translate(0 ' + bob.toFixed(2) + ') rotate(' + roll.toFixed(2) + ' 570 430)');

    /* 橹 */
    for (var j = 0; j < oars.length; j++) {
      var px = oars[j].getAttribute('data-px'), py = oars[j].getAttribute('data-py');
      var ang = Math.sin(state.t * 3.2 + j * 0.5) * 17 * state.oarS;
      oars[j].setAttribute('transform', 'rotate(' + ang.toFixed(2) + ' ' + px + ' ' + py + ')');
    }
    /* 帆 */
    var sk = (state.wind / 10) * 5 + Math.sin(state.t * 1.7) * (0.4 + state.wind * 0.12);
    sail.setAttribute('transform', 'translate(580 320) skewY(' + sk.toFixed(2) + ') translate(-580 -320)');
    /* 舵 */
    rudderEl.setAttribute('transform', 'translate(' + F(EX.rudder[0] * state.ex) + ' ' + F(EX.rudder[1] * state.ex) + ') rotate(' + state.rudder + ' 246 404)');

    /* 水波 */
    var sp = state.v / 14;
    waveA.setAttribute('transform', 'translate(' + F(-((state.t * 34 * sp) % 120)) + ' 0)');
    waveB.setAttribute('transform', 'translate(' + F(-((state.t * 52 * sp) % 160)) + ' 0)');
    speedG.setAttribute('opacity', Z.clamp((state.v - 2) / 12, 0, 1).toFixed(2));

    updateReadouts(dt);
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!vis) { last = ts; return; }
    var dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    step(dt);
  }
  Z.onVisible(svg, function (v) { vis = v; });

  /* ---------------- 对外接口 ---------------- */
  var api = {
    pinned: null,
    setExplode: function (v) { state.exT = Z.clamp(v, 0, 1); },
    setWind: function (v) { state.wind = Z.clamp(v, 0, 10); },
    setOars: function (b) { state.oars = !!b; },
    setRudder: function (v) { state.rudder = Z.clamp(v, -25, 25); },
    setPlay: function (b) { state.play = !!b; svg.classList.toggle('paused', !b); },
    day: function () { return state.v * 12; },
    highlight: function (id) {
      var use = id || api.pinned;
      Z.hl(ship, use);
      labels.setOn(use);
      for (var k in chipEls) chipEls[k].classList.toggle('on', k === use);
      Z.setInfo(infoBox, use ? INFO_BY_ID[use] : null);
    },
    pin: function (id) { api.pinned = id; api.highlight(id); }
  };
  Z.ql = api;

  labels.update();
  step(0.001);
  requestAnimationFrame(frame);
})();
