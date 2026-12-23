/* =========================================================
   水碓磨 · 三维斜投影场景（实时生成 + 运转 + 拆解）
   坐标：x 沿卧轴向右，y 朝向观众，z 向上；单位约等于像素
   ========================================================= */
(function () {
  'use strict';
  var Z = window.ZCS; if (!Z) return;
  var svg = document.getElementById('smSvg'); if (!svg) return;
  var P = Z.P, dp = Z.dpath, el = Z.el, F = Z.fmt;
  var i;

  /* ---------------- 参数 ---------------- */
  var M = {
    ground: -155,
    rim: 118, paddleR: 150, paddles: 12,
    cams: [150, 250, 350],
    fulY: 70, fulZ: -10, tailDy: -92, tailDz: -12, headDy: 145, headDz: 8, pestle: 95,
    vgX: 490, vgR: 60, vgTeeth: 16,
    hgX: 532, hgR: 42, hgTeeth: 11, hgZ: -60,
    millX: 532, millR: 55, z1: 75, z2: 95, z3: 117,
    hopZ0: 138, hopZ1: 188
  };
  var LOBE = [[18, -11], [54, -11], [64, -5], [64, 5], [54, 11], [18, 11]];
  var RATIO = M.vgTeeth / M.hgTeeth;
  var TAIL_R = 92.78, TAIL_PHI = 0.1297, TRAVEL = 32;

  /* 拆解位移（三维） */
  var EX = {
    river: [0, 0, 0], platform: [0, 0, 0],
    flume: [0, -20, 45], wheel: [-180, 0, 0], shaft: [0, 0, 0],
    posts: [0, 170, 0], cams: [0, 0, 110], levers: [0, 160, 0], pestles: [0, 160, 80],
    fulcrums: [0, 80, 0], mortars: [0, 270, 0],
    vgear: [50, 0, 0], hgear: [110, 0, 0], vshaft: [110, 0, 0], mill: [110, 0, 50], hopper: [110, 0, 90]
  };

  var state = { a: 0.6, flow: 0.7, play: true, ex: 0, exT: 0, dui: true, mo: true, duiS: 1, moS: 1, b: 0, omega: 0, strikes: 0 };

  /* 脱开负载时的附加位移（碓杆后撤 / 磨组平移） */
  function extra(part) {
    var mo = (part === 'hgear' || part === 'vshaft' || part === 'mill' || part === 'hopper') ? (1 - state.moS) * 34 : 0;
    var du = (part === 'levers' || part === 'pestles') ? (1 - state.duiS) * 42 : 0;
    return [Z.V.dx * (mo + du), Z.V.dy * (mo + du)];
  }

  /* ---------------- 部件说明 ---------------- */
  var INFO = [
    { id: 'flume', name: '引水槽', desc: '以木槽引水至水轮顶部，落差即动力。水量越大，转速越高。', spec: '落差水头 · 可调' },
    { id: 'wheel', name: '水轮', desc: '立式水轮，十二叶挡板。水流自槽末落于轮顶，冲击叶片推动水轮旋转。', spec: '直径约三米（复原）' },
    { id: 'shaft', name: '卧轴', desc: '水轮与拨板、立齿轮同轴。一根轴，把水力分成舂与磨两路。', spec: '贯穿式 · 三组拨板' },
    { id: 'cams', name: '凸轮 · 拨板', desc: '轴上三组拨板，相隔 120°。转至碓尾下方时下压，旋过即放，碓杵借重力落下。', spec: '错相 120°' },
    { id: 'levers', name: '碓杆', desc: '杠杆。尾端在轴下受压，头端抬起；拨板一过，重力落下，舂入臼中。', spec: '杠杆比约 1 : 1.6' },
    { id: 'pestles', name: '杵', desc: '碓头，装于碓杆前端，起落行程约五十厘米（推算）。', spec: '行程约 50 厘米' },
    { id: 'mortars', name: '臼', desc: '石臼，盛谷待舂。三具并列，与三碓一一对应。', spec: '3 具' },
    { id: 'fulcrums', name: '支架', desc: '碓杆的支点。支点位置决定杠杆比与起落行程，可按谷物调整。', spec: '支点 · 可调' },
    { id: 'posts', name: '轴承座', desc: '承托卧轴，保持轴线水平。两处支撑。', spec: '2 处' },
    { id: 'vgear', name: '立齿轮', desc: '装于轴端，与平轮成直角啮合，把卧轴的转动转成立轴的转动。', spec: '16 齿' },
    { id: 'hgear', name: '平轮', desc: '卧式齿轮，与立齿轮啮合，带动立轴。', spec: '11 齿 · 传动比 16 : 11' },
    { id: 'vshaft', name: '立轴', desc: '竖直传动轴，自平轮直通磨盘。', spec: '竖直传动' },
    { id: 'mill', name: '磨扇', desc: '上扇转动、下扇固定，两扇磨齿相对。谷物自进料孔入，粉自缝出。', spec: '石磨 · 直径约 1.1 米（复原）' },
    { id: 'hopper', name: '料斗', desc: '待磨谷物自上而下，借重力匀速入磨。', spec: '重力进料' }
  ];
  var INFO_BY_ID = {};
  INFO.forEach(function (it, k) { it.idx = k; it.total = INFO.length; INFO_BY_ID[it.id] = it; });

  /* ---------------- 场景骨架 ---------------- */
  var scene = el('g', { class: 'scene', id: 'smScene' }, svg);
  var parts = {};
  function G(name, key) {
    var g = el('g', { class: 'part', 'data-part': name }, scene);
    parts[key || name] = g;
    return g;
  }
  function boxFaces(parent, x0, x1, y0, y1, z0, z1) {
    el('path', { class: 'fc', d: dp([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], true) }, parent);
    el('path', { class: 'fc2', d: dp([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], true) }, parent);
    el('path', { class: 'fc2', d: dp([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], true) }, parent);
  }
  function cylZ(cx, cy, r0, r1, z0, z1) {
    var t1 = -0.5029, seg = 26, bot = [], top = [];
    for (var k = 0; k <= seg; k++) {
      var t = t1 + Math.PI * k / seg, c = Math.cos(t), s = Math.sin(t);
      bot.push(P(cx + r0 * c, cy + r0 * s, z0));
      top.push(P(cx + r1 * c, cy + r1 * s, z1));
    }
    return {
      wall: dp(bot.concat(top.slice().reverse()), true),
      top: dp(Z.circXY(cx, cy, r1, z1, 32), true),
      bot: dp(Z.circXY(cx, cy, r0, z0, 32), true)
    };
  }
  function gearPts(N, r, ang, fn) {
    var pts = [], w = Math.PI * 2 / N, rr = r - 4.5, rt = r + 4.5;
    for (var k = 0; k < N; k++) {
      var b = ang + k * w;
      pts.push(fn(rr, b + 0.18 * w), fn(rt, b + 0.30 * w), fn(rt, b + 0.70 * w), fn(rr, b + 0.82 * w));
    }
    return pts;
  }

  /* ---------------- 河道 ---------------- */
  var river = G('river');
  el('path', { class: 'wt', d: dp([P(-45, -260, -150), P(45, -260, -150), P(45, 340, -150), P(-45, 340, -150)], true) }, river);
  for (i = 0; i < 6; i++) {
    var rx = -36 + i * 14.4;
    var fl = el('path', { class: i % 2 ? 'flow2' : 'flow', d: dp([P(rx, -250, -149), P(rx, 330, -149)]) }, river);
    fl.style.animationDelay = (-i * 0.23) + 's';
  }

  /* ---------------- 台基 ---------------- */
  var plat = G('platform');
  boxFaces(plat, 45, 600, -40, 260, -185, -155);
  [150, 250, 350, 450, 550].forEach(function (x) {
    el('path', { class: 'ln2', d: dp([P(x, -40, -155), P(x, 260, -155)]) }, plat);
  });
  [40, 120, 200].forEach(function (y) {
    el('path', { class: 'ln2', d: dp([P(45, y, -155), P(600, y, -155)]) }, plat);
  });

  /* ---------------- 引水槽 ---------------- */
  var flume = G('flume');
  boxFaces(flume, -17, 17, -220, -25, 156, 170);
  el('path', { class: 'wt', d: dp([P(-13, -220, 171), P(13, -220, 171), P(13, -25, 171), P(-13, -25, 171)], true) }, flume);
  el('path', { class: 'flow', d: dp([P(0, -215, 172), P(0, -25, 172)]) }, flume);
  [6, 20, 34].forEach(function (deg, k) {
    var a = deg * Math.PI / 180, p0 = P(0, -25, 171), p1 = P(0, 152 * Math.sin(a), 152 * Math.cos(a)), c = P(0, -2, 178);
    var e = el('path', {
      class: 'fall',
      d: 'M' + F(p0[0]) + ' ' + F(p0[1]) + ' Q' + F(c[0]) + ' ' + F(c[1]) + ' ' + F(p1[0]) + ' ' + F(p1[1])
    }, flume);
    e.style.animationDelay = (-k * 0.18) + 's';
  });

  /* ---------------- 轴承座 ---------------- */
  var posts = G('posts');
  [95, 440].forEach(function (x) {
    boxFaces(posts, x - 7, x + 7, -9, 9, M.ground, -8);
    boxFaces(posts, x - 11, x + 11, -15, 15, -16, 16);
  });

  /* ---------------- 水轮 ---------------- */
  var wheel = G('wheel');
  el('path', { class: 'ln2', d: dp(Z.circYZ(-12, M.rim, 0, 40), true) }, wheel);
  var wPaddles = [], wSpokes = [];
  for (i = 0; i < M.paddles; i++) wPaddles.push(el('path', { class: 'pd' }, wheel));
  for (i = 0; i < M.paddles; i++) wSpokes.push(el('path', { class: 'sp' }, wheel));
  el('path', { class: 'ln', d: dp(Z.circYZ(12, M.rim, 0, 40), true) }, wheel);
  el('path', { class: 'ln2', d: dp(Z.circYZ(-18, 20, 0, 20), true) }, wheel);
  el('path', { class: 'fc2', d: dp(Z.circYZ(18, 20, 0, 20), true) }, wheel);

  /* ---------------- 卧轴 ---------------- */
  var shaft = G('shaft');
  el('rect', { class: 'fc2', x: 418, y: 280, width: 472, height: 21, rx: 4 }, shaft);
  el('path', { class: 'ln2', d: 'M418 285 H890' }, shaft);
  var pins = [100, 300, 420].map(function (x) { return { x: x, e: el('circle', { class: 'fc3', r: 3.2 }, shaft) }; });

  /* ---------------- 凸轮 ---------------- */
  var cams = G('cams');
  var camEls = M.cams.map(function (x, k) {
    return {
      x: x, off: k * Math.PI * 2 / 3, falling: false,
      back: el('path', { class: 'ln2' }, cams),
      lobe: el('path', { class: 'wood' }, cams),
      discB: el('path', { class: 'ln2', d: dp(Z.circYZ(x - 7, 26, 0, 24), true) }, cams),
      disc: el('path', { class: 'fc2', d: dp(Z.circYZ(x + 7, 26, 0, 24), true) }, cams),
      hub: el('path', { class: 'ln', d: dp(Z.circYZ(x + 8, 8, 0, 14), true) }, cams)
    };
  });

  /* ---------------- 齿轮 ---------------- */
  var vgear = G('vgear');
  var vg = { back: el('path', { class: 'ln2' }, vgear), front: el('path', { class: 'fc3' }, vgear), sp: [] };
  for (i = 0; i < 4; i++) vg.sp.push(el('path', { class: 'sp' }, vgear));
  el('path', { class: 'fc2', d: dp(Z.circYZ(M.vgX + 5, 16, 0, 18), true) }, vgear);

  var hgear = G('hgear');
  var hg = { bot: el('path', { class: 'ln2' }, hgear), top: el('path', { class: 'fc3' }, hgear) };
  el('path', { class: 'fc2', d: dp(Z.circXY(M.hgX, 0, 14, M.hgZ, 16), true) }, hgear);
  var hgMark = el('path', { class: 'sp' }, hgear);
  /* 接粉槽 */
  boxFaces(hgear, M.millX + 25, M.millX + 70, 12, 52, M.ground, M.ground + 17);

  /* ---------------- 立轴 ---------------- */
  var vshaft = G('vshaft');
  el('rect', { class: 'fc2', x: 927, y: 170, width: 10, height: 276, rx: 3 }, vshaft);

  /* ---------------- 磨 ---------------- */
  var mill = G('mill');
  var lower = cylZ(M.millX, 0, M.millR, M.millR, M.z1, M.z2);
  el('path', { class: 'ln2', d: lower.bot }, mill);
  el('path', { class: 'fc2', d: lower.wall }, mill);
  el('path', { class: 'fc', d: lower.top }, mill);
  var upper = cylZ(M.millX, 0, M.millR, M.millR, M.z2 + 2, M.z3);
  el('path', { class: 'ln2', d: upper.bot }, mill);
  el('path', { class: 'fc2', d: upper.wall }, mill);
  el('path', { class: 'fc', d: upper.top }, mill);
  el('path', { class: 'hole', d: dp(Z.circXY(M.millX, 0, 9, M.z3, 14), true) }, mill);
  var millMark = el('path', { class: 'sp' }, mill);
  var millPeg = el('path', { class: 'ln' }, mill);
  el('path', { class: 'grain', d: dp([P(M.millX + 45, 31, 96), P(M.millX + 45, 31, M.ground + 18)]) }, mill);

  /* ---------------- 料斗 ---------------- */
  var hopper = G('hopper');
  (function () {
    var hx = M.millX, h0 = M.hopZ0, h1 = M.hopZ1, a = 30, b = 9;
    el('path', { class: 'fc2', d: dp([P(hx + b, -b, h0), P(hx + b, b, h0), P(hx + a, a, h1), P(hx + a, -a, h1)], true) }, hopper);
    el('path', { class: 'fc2', d: dp([P(hx - b, b, h0), P(hx + b, b, h0), P(hx + a, a, h1), P(hx - a, a, h1)], true) }, hopper);
    el('path', { class: 'fc', d: dp([P(hx - a, -a, h1), P(hx + a, -a, h1), P(hx + a, a, h1), P(hx - a, a, h1)], true) }, hopper);
    el('path', { class: 'grain', d: dp([P(hx, 0, h0), P(hx, 0, M.z3)]) }, hopper);
  })();

  /* ---------------- 支架 ---------------- */
  var fulcrums = G('fulcrums');
  M.cams.forEach(function (x) {
    boxFaces(fulcrums, x - 6, x + 6, M.fulY - 6, M.fulY + 6, M.ground, M.fulZ - 4);
    boxFaces(fulcrums, x - 9, x + 9, M.fulY - 9, M.fulY + 9, M.fulZ - 12, M.fulZ + 8);
  });

  /* ---------------- 臼（口沿） ---------------- */
  var mortars = G('mortars', 'mortars');
  var mortars2 = G('mortars', 'mortars2');
  var ripples = [];
  M.cams.forEach(function (x) {
    var mo = cylZ(x, 215, 34, 30, M.ground, -95);
    el('path', { class: 'ln2', d: mo.bot }, mortars);
    el('path', { class: 'fc2', d: dp(Z.circXY(x, 215, 30, -95, 26), true) }, mortars);
    el('path', { class: 'hole', d: dp(Z.circXY(x, 215, 21, -95, 22), true) }, mortars);
    el('path', { class: 'fc2', d: mo.wall }, mortars2);
    var c = P(x, 215, -95);
    ripples.push({ c: c, t: 9, e: el('ellipse', { class: 'ripple', cx: F(c[0]), cy: F(c[1]), rx: 20, ry: 6 }, mortars) });
  });

  /* ---------------- 碓杆 / 杵 ---------------- */
  var levers = G('levers');
  var pestles = G('pestles');
  var levEls = M.cams.map(function (x) {
    return {
      x: x,
      top: el('path', { class: 'fc' }, levers),
      side: el('path', { class: 'wood' }, levers),
      rod: el('path', { class: 'fc2' }, pestles),
      head: el('path', { class: 'wood' }, pestles)
    };
  });

  /* ---------------- 标注 ---------------- */
  function A(part, x, y, z) {
    return function () {
      var p = P(x, y, z), o = Z.shift(EX[part]), e = state.ex, x2 = extra(part);
      return [p[0] + o[0] * e + x2[0], p[1] + o[1] * e + x2[1]];
    };
  }
  var labels = Z.makeLabels(svg, [
    { id: 'flume', name: '引水槽', x: 150, y: 70, align: 'end', anchor: A('flume', 0, -120, 170) },
    { id: 'wheel', name: '水轮', x: 150, y: 200, align: 'end', anchor: A('wheel', 0, 106, 106) },
    { id: 'cams', name: '凸轮 · 拨板', x: 600, y: 100, align: 'middle', anchor: A('cams', 250, 0, 26) },
    { id: 'shaft', name: '卧轴', x: 790, y: 120, align: 'middle', anchor: A('shaft', 400, 0, 0) },
    { id: 'pestles', name: '杵', x: 150, y: 560, align: 'end', anchor: A('pestles', 150, 215, -50) },
    { id: 'mortars', name: '臼', x: 432, y: 612, align: 'middle', anchor: A('mortars', 150, 215, -150) },
    { id: 'fulcrums', name: '支架', x: 560, y: 612, align: 'middle', anchor: A('fulcrums', 250, 70, -80) },
    { id: 'levers', name: '碓杆', x: 760, y: 612, align: 'middle', anchor: A('levers', 350, 150, -6) },
    { id: 'posts', name: '轴承座', x: 880, y: 612, align: 'middle', anchor: A('posts', 440, 0, -80) },
    { id: 'hopper', name: '料斗', x: 1190, y: 90, align: 'end', anchor: A('hopper', 532, -25, 160) },
    { id: 'mill', name: '磨扇', x: 1190, y: 165, align: 'end', anchor: A('mill', 532, -55, 106) },
    { id: 'vgear', name: '立齿轮', x: 1190, y: 300, align: 'end', anchor: A('vgear', 490, -60, 0) },
    { id: 'hgear', name: '平轮', x: 1190, y: 380, align: 'end', anchor: A('hgear', 532, -42, -65) },
    { id: 'vshaft', name: '立轴', x: 1190, y: 460, align: 'end', anchor: A('vshaft', 532, 0, -110) }
  ], function (id) { api.highlight(id); });

  /* ---------------- 部件列表 ---------------- */
  var chipsBox = document.getElementById('smChips');
  var infoBox = document.getElementById('smInfo');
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
    var g = parts[k], id = g.getAttribute('data-part');
    g.addEventListener('mouseenter', function () { api.highlight(id); });
    g.addEventListener('mouseleave', function () { api.highlight(null); });
  });

  /* ---------------- 逐帧更新 ---------------- */
  function wrapDeg(d) { d = d % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; }
  function profile(deg) {
    if (deg >= -30 && deg <= 0) { var u = (deg + 30) / 30; return u * u * (3 - 2 * u); }
    if (deg > 0 && deg <= 16) { var v = deg / 16; return 1 - v * v; }
    return 0;
  }

  function updateWheel() {
    var a = state.a;
    for (var k = 0; k < M.paddles; k++) {
      var an = a + k * Math.PI * 2 / M.paddles, s = Math.sin(an), c = Math.cos(an);
      wPaddles[k].setAttribute('d', dp([
        P(-14, M.rim * s, M.rim * c), P(14, M.rim * s, M.rim * c),
        P(14, M.paddleR * s, M.paddleR * c), P(-14, M.paddleR * s, M.paddleR * c)
      ], true));
      wSpokes[k].setAttribute('d', dp([P(12, 20 * s, 20 * c), P(12, M.rim * s, M.rim * c)]));
    }
    for (var p = 0; p < pins.length; p++) {
      var pa = a + p * 2.1, pp = P(pins[p].x, 9 * Math.sin(pa), 9 * Math.cos(pa));
      pins[p].e.setAttribute('cx', F(pp[0]));
      pins[p].e.setAttribute('cy', F(pp[1]));
    }
  }

  function updateCams(dt) {
    for (var k = 0; k < camEls.length; k++) {
      var cm = camEls[k], la = state.a + cm.off, s = Math.sin(la), c = Math.cos(la);
      var front = [], back = [];
      for (var q = 0; q < LOBE.length; q++) {
        var p = LOBE[q][0], w = LOBE[q][1], y = p * s + w * c, z = p * c - w * s;
        front.push(P(cm.x + 7, y, z)); back.push(P(cm.x - 7, y, z));
      }
      cm.lobe.setAttribute('d', dp(front, true));
      cm.back.setAttribute('d', dp(back, true));

      var deg = wrapDeg(la * 180 / Math.PI - 225), pr = profile(deg), d = pr * TRAVEL;
      var th = Math.asin((12 + d) / TAIL_R) - TAIL_PHI;
      var ct = Math.cos(th), st = Math.sin(th);
      var T = [M.fulY + M.tailDy * ct - M.tailDz * st, M.fulZ + M.tailDy * st + M.tailDz * ct];
      var H = [M.fulY + M.headDy * ct - M.headDz * st, M.fulZ + M.headDy * st + M.headDz * ct];
      var lv = levEls[k], x = cm.x, sh = (1 - state.duiS) * 42;
      T[0] += sh; H[0] += sh;

      lv.side.setAttribute('d', dp([
        P(x + 5, T[0], T[1] + 6), P(x + 5, H[0], H[1] + 6),
        P(x + 5, H[0], H[1] - 6), P(x + 5, T[0], T[1] - 6)
      ], true));
      lv.top.setAttribute('d', dp([
        P(x - 5, T[0], T[1] + 6), P(x + 5, T[0], T[1] + 6),
        P(x + 5, H[0], H[1] + 6), P(x - 5, H[0], H[1] + 6)
      ], true));
      lv.rod.setAttribute('d', dp([
        P(x - 5, H[0] - 5, H[1] - 6), P(x + 5, H[0] - 5, H[1] - 6),
        P(x + 5, H[0] - 5, H[1] - M.pestle), P(x - 5, H[0] - 5, H[1] - M.pestle)
      ], true));
      lv.head.setAttribute('d', dp([
        P(x + 9, H[0] - 12, H[1] + 10), P(x + 9, H[0] + 8, H[1] + 10),
        P(x + 9, H[0] + 8, H[1] - 34), P(x + 9, H[0] - 12, H[1] - 34)
      ], true));

      /* 落击判定 */
      if (pr > 0 && deg > 0) cm.falling = true;
      else if (cm.falling && pr === 0) {
        cm.falling = false;
        if (state.dui) { state.strikes++; ripples[k].t = 0; }
      }

      var r = ripples[k];
      if (r.t < 1) {
        r.t += dt * 2.2;
        var u = Math.min(1, r.t), rr = 20 + 26 * u;
        r.e.setAttribute('rx', F(rr));
        r.e.setAttribute('ry', F(rr * 0.32));
        r.e.setAttribute('opacity', ((1 - u) * 0.9).toFixed(2));
      }
    }
  }

  function updateGears() {
    var a = state.a;
    vg.back.setAttribute('d', dp(gearPts(M.vgTeeth, M.vgR, a, function (r, t) {
      return P(M.vgX - 4, r * Math.sin(t), r * Math.cos(t));
    }), true));
    vg.front.setAttribute('d', dp(gearPts(M.vgTeeth, M.vgR, a, function (r, t) {
      return P(M.vgX + 4, r * Math.sin(t), r * Math.cos(t));
    }), true));
    for (var k = 0; k < 4; k++) {
      var t = a + k * Math.PI / 2;
      vg.sp[k].setAttribute('d', dp([P(M.vgX + 4, 16 * Math.sin(t), 16 * Math.cos(t)), P(M.vgX + 4, (M.vgR - 9) * Math.sin(t), (M.vgR - 9) * Math.cos(t))]));
    }
    var hb = state.b + 0.14;
    hg.bot.setAttribute('d', dp(gearPts(M.hgTeeth, M.hgR, hb, function (r, t) {
      return P(M.hgX + r * Math.cos(t), r * Math.sin(t), M.hgZ - 10);
    }), true));
    hg.top.setAttribute('d', dp(gearPts(M.hgTeeth, M.hgR, hb, function (r, t) {
      return P(M.hgX + r * Math.cos(t), r * Math.sin(t), M.hgZ);
    }), true));
    hgMark.setAttribute('d', dp([P(M.hgX + 14 * Math.cos(hb), 14 * Math.sin(hb), M.hgZ), P(M.hgX + (M.hgR - 9) * Math.cos(hb), (M.hgR - 9) * Math.sin(hb), M.hgZ)]));
    /* 上磨扇 */
    var mb = hb;
    millMark.setAttribute('d', dp([P(M.millX + 9 * Math.cos(mb), 9 * Math.sin(mb), M.z3), P(M.millX + (M.millR - 6) * Math.cos(mb), (M.millR - 6) * Math.sin(mb), M.z3)]));
    var px = M.millX + (M.millR - 14) * Math.cos(mb + 2.2), py = (M.millR - 14) * Math.sin(mb + 2.2);
    millPeg.setAttribute('d', dp([P(px, py, M.z3), P(px, py, M.z3 + 16)]));
  }

  function applyExplode() {
    var e = state.ex;
    for (var k in parts) {
      var nm = parts[k].getAttribute('data-part');
      var o = Z.shift(EX[nm] || [0, 0, 0]), x2 = extra(nm);
      parts[k].setAttribute('transform', 'translate(' + F(o[0] * e + x2[0]) + ' ' + F(o[1] * e + x2[1]) + ')');
    }
    labels.update();
  }

  /* ---------------- 读数 ---------------- */
  var ro = {
    rpm: document.getElementById('roRpm'), strike: document.getElementById('roStrike'),
    mill: document.getElementById('roMill'), count: document.getElementById('roCount'),
    load: document.getElementById('roLoad'), loadX: document.getElementById('roLoadX')
  };
  var roAcc = 0;
  function updateReadouts(dt) {
    roAcc += dt;
    if (roAcc < 0.12) return;
    roAcc = 0;
    var rpm = state.omega * 9.5493;
    if (ro.rpm) ro.rpm.textContent = rpm.toFixed(1);
    if (ro.strike) ro.strike.textContent = (state.dui ? rpm * 3 : 0).toFixed(0);
    if (ro.mill) ro.mill.textContent = (state.mo ? rpm * RATIO : 0).toFixed(1);
    if (ro.count) ro.count.textContent = state.strikes;
    var load = (state.dui ? 55 : 0) + (state.mo ? 45 : 0);
    if (ro.load) ro.load.textContent = load;
    if (ro.loadX) {
      ro.loadX.textContent = load === 100 ? '两路输出同时工作' : load === 0 ? '空转 · 无负载' : (state.dui ? '仅舂 · 磨已脱离' : '仅磨 · 碓已脱离');
    }
  }

  /* ---------------- 主循环 ---------------- */
  var last = 0, vis = true;
  function step(dt) {
    var load = (state.dui ? 0.55 : 0) + (state.mo ? 0.45 : 0);
    var target = state.play ? state.flow * 1.95 * (1 - 0.18 * load) : 0;
    state.omega += (target - state.omega) * Math.min(1, dt * 1.5);
    state.a += state.omega * dt;
    if (state.a > 1105.84) state.a -= 1105.84;
    state.duiS += ((state.dui ? 1 : 0) - state.duiS) * Math.min(1, dt * 4);
    state.moS += ((state.mo ? 1 : 0) - state.moS) * Math.min(1, dt * 4);
    state.b += state.omega * RATIO * state.moS * dt;
    if (state.b > 1105.84 * RATIO) state.b -= 1105.84 * RATIO;

    var de = state.exT - state.ex;
    if (Math.abs(de) > 0.0004) {
      state.ex += de * Math.min(1, dt * 6);
      if (Math.abs(state.exT - state.ex) < 0.0006) state.ex = state.exT;
    }
    applyExplode();
    updateWheel();
    updateCams(dt);
    updateGears();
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
    setFlow: function (v) {
      state.flow = Z.clamp(v, 0, 1);
      svg.style.setProperty('--fd', Z.clamp(1.25 / Math.max(0.12, state.flow), 0.3, 3).toFixed(2) + 's');
      svg.classList.toggle('dry', state.flow < 0.02);
    },
    setPlay: function (b) { state.play = !!b; svg.classList.toggle('paused', !b); },
    setDui: function (b) { state.dui = !!b; },
    setMo: function (b) { state.mo = !!b; },
    highlight: function (id) {
      var use = id || api.pinned;
      Z.hl(scene, use);
      labels.setOn(use);
      for (var k in chipEls) chipEls[k].classList.toggle('on', k === use);
      Z.setInfo(infoBox, use ? INFO_BY_ID[use] : null);
    },
    pin: function (id) { api.pinned = id; api.highlight(id); }
  };
  Z.sm = api;

  /* 初始化 */
  applyExplode();
  updateWheel(); updateCams(0); updateGears();
  api.setFlow(state.flow);
  requestAnimationFrame(frame);
})();
