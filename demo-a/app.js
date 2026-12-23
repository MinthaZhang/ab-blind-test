/* =========================================================
   祖冲之科技 · 2027 春季发布 — interactions & machine demos
   ========================================================= */
(function () {
  'use strict';

  // hero entrance (double safety; inline script also adds .loaded on load)
  requestAnimationFrame(function () { document.body.classList.add('loaded'); });

  var NS = 'http://www.w3.org/2000/svg';
  var RAD2DEG = 180 / Math.PI;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  function mk(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function rot(el, deg, cx, cy) {
    if (!el) return;
    el.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' ' + cx + ' ' + cy + ')');
  }
  function wavePath(x0, x1, y, amp, len) {
    var d = 'M ' + x0 + ' ' + y, i = 0;
    for (var x = x0; x < x1; x += len) {
      var h = len / 2, q = h / 2, a = amp * 2, s = (i % 2 === 0) ? -1 : 1;
      d += ' q ' + q + ' ' + (s * a) + ' ' + h + ' 0 q ' + q + ' ' + (-s * a) + ' ' + h + ' 0';
      i++;
    }
    return d;
  }
  function before(el, frag) { el.parentNode.insertBefore(frag, el); }

  /* ---------------------------------------------------------
     generated SVG details
     --------------------------------------------------------- */
  var millDots = [];
  var shipMarks = [];

  var gens = {

    heroTicks: function (g) {
      var cx = 360, cy = 360;
      for (var i = 0; i < 120; i++) {
        var a = i * 3 * Math.PI / 180;
        var rOut = 316;
        var rIn = (i % 10 === 0) ? 295 : (i % 5 === 0 ? 303 : 309);
        mk('line', {
          x1: (cx + Math.cos(a) * rIn).toFixed(2), y1: (cy + Math.sin(a) * rIn).toFixed(2),
          x2: (cx + Math.cos(a) * rOut).toFixed(2), y2: (cy + Math.sin(a) * rOut).toFixed(2),
          'class': (i % 10 === 0) ? 'major' : ''
        }, g);
      }
    },

    millRuler: function (g) {
      for (var x = 340; x <= 1180; x += 20) {
        var long = ((x - 340) % 100 === 0);
        mk('line', { x1: x, y1: 634, x2: x, y2: 634 + (long ? 9 : 4), stroke: 'rgba(154,184,179,.55)', 'stroke-width': 1 }, g);
      }
      mk('path', { d: 'M 334 630 l 6 4 l -6 4', fill: 'none', stroke: '#57dcc0', 'stroke-width': 1.2, opacity: .7 }, g);
    },

    wheelSpokes: function (g) {
      var cx = 160, cy = 310;
      // 8 spokes
      for (var i = 0; i < 8; i++) {
        var a = i * 45 * Math.PI / 180;
        mk('line', {
          x1: (cx + Math.cos(a) * 28).toFixed(2), y1: (cy + Math.sin(a) * 28).toFixed(2),
          x2: (cx + Math.cos(a) * 93).toFixed(2), y2: (cy + Math.sin(a) * 93).toFixed(2),
          stroke: '#aec9c4', 'stroke-width': 8, 'stroke-linecap': 'round'
        }, g);
      }
      // 16 paddles, radial, r 124..160
      for (var j = 0; j < 16; j++) {
        mk('rect', {
          x: cx - 6.5, y: cy - 160, width: 13, height: 36, rx: 3,
          transform: 'rotate(' + (j * 22.5) + ' ' + cx + ' ' + cy + ')',
          fill: 'rgba(217,168,98,.10)', stroke: '#d9a862', 'stroke-opacity': .62, 'stroke-width': 1.6
        }, g);
      }
    },

    gearBig: function (g) {
      var body = g.previousElementSibling, cx = 430, cy = 310;
      var frag = document.createDocumentFragment();
      for (var i = 0; i < 30; i++) {
        var r = mk('rect', {
          x: cx - 6, y: cy - 96, width: 12, height: 15, rx: 2,
          transform: 'rotate(' + (i * 12) + ' ' + cx + ' ' + cy + ')',
          fill: '#0f1b23', stroke: '#aec9c4', 'stroke-width': 2.2
        }, frag);
      }
      before(body, frag);
    },

    gearBigHoles: function (g) {
      var cx = 430, cy = 310;
      for (var i = 0; i < 6; i++) {
        var a = (30 + i * 60) * Math.PI / 180;
        mk('circle', {
          cx: (cx + Math.cos(a) * 53).toFixed(2), cy: (cy + Math.sin(a) * 53).toFixed(2), r: 10.5,
          fill: '#0a1218', stroke: '#9ab8b3', 'stroke-width': 1.2, 'stroke-opacity': .6
        }, g);
      }
    },

    gearSmall: function (g) {
      var body = g.previousElementSibling, cx = 430, cy = 455;
      var frag = document.createDocumentFragment();
      for (var i = 0; i < 15; i++) {
        mk('rect', {
          x: cx - 4.5, y: cy - 49.5, width: 9, height: 13, rx: 2,
          transform: 'rotate(' + (i * 24) + ' ' + cx + ' ' + cy + ')',
          fill: '#10212b', stroke: '#aec9c4', 'stroke-width': 2
        }, frag);
      }
      before(body, frag);
    },

    cam: function (g) {
      var body = g.previousElementSibling, cx = 580, cy = 310;
      var frag = document.createDocumentFragment();
      for (var i = 0; i < 3; i++) {
        mk('rect', {
          x: cx - 14, y: cy - 71, width: 28, height: 24, rx: 8,
          transform: 'rotate(' + (i * 120) + ' ' + cx + ' ' + cy + ')',
          fill: '#0f1b23', stroke: '#d9a862', 'stroke-width': 2
        }, frag);
      }
      before(body, frag);
    },

    millTicks: function (g) {
      for (var i = 0; i < 13; i++) {
        var th = Math.PI * (i + 0.5) / 13;
        var x = 430 + 100 * Math.cos(th);
        var h = Math.sin(th);
        var y1 = 543 + 23 * h + 4, y2 = 571 + 23 * h - 4;
        mk('line', { x1: x.toFixed(2), y1: y1.toFixed(2), x2: x.toFixed(2), y2: y2.toFixed(2), stroke: '#e7c98a', 'stroke-opacity': .3, 'stroke-width': 1.4 }, g);
      }
    },

    millDots: function (g) {
      for (var i = 0; i < 3; i++) {
        millDots.push(mk('circle', { cx: 430, cy: 543, r: 3.6, fill: '#f0deb8' }, g));
        millDots.push(mk('circle', { cx: 430, cy: 543, r: 1.2, fill: '#8a6a3a' }, g));
      }
    },

    shipMid: function (g) {
      var body = g.previousElementSibling, cx = 646, cy = 381, n = 14;
      var frag = document.createDocumentFragment();
      for (var i = 0; i < n; i++) {
        mk('rect', {
          x: cx - 4, y: cy - 30, width: 8, height: 12, rx: 2,
          transform: 'rotate(' + (i * 360 / n) + ' ' + cx + ' ' + cy + ')',
          fill: '#0f1b23', stroke: '#aec9c4', 'stroke-width': 1.8
        }, frag);
      }
      before(body, frag);
    },

    shipTread: function (g) {
      var body = g.previousElementSibling, cx = 570, cy = 381, n = 18;
      var frag = document.createDocumentFragment();
      for (var i = 0; i < n; i++) {
        mk('rect', {
          x: cx - 4.5, y: cy - 46.5, width: 9, height: 13, rx: 2,
          transform: 'rotate(' + (i * 20) + ' ' + cx + ' ' + cy + ')',
          fill: '#0f1b23', stroke: '#aec9c4', 'stroke-width': 2
        }, frag);
      }
      before(body, frag);
    },

    shipPaddle: function (g) {
      var cx = 850, cy = 398;
      for (var i = 0; i < 8; i++) {
        var a = i * 45 * Math.PI / 180;
        mk('line', {
          x1: (cx + Math.cos(a) * 20).toFixed(2), y1: (cy + Math.sin(a) * 20).toFixed(2),
          x2: (cx + Math.cos(a) * 76).toFixed(2), y2: (cy + Math.sin(a) * 76).toFixed(2),
          stroke: '#aec9c4', 'stroke-width': 8, 'stroke-linecap': 'round'
        }, g);
      }
      for (var j = 0; j < 8; j++) {
        mk('rect', {
          x: cx - 14, y: cy - 101, width: 28, height: 19, rx: 5,
          transform: 'rotate(' + (j * 45) + ' ' + cx + ' ' + cy + ')',
          fill: 'rgba(217,168,98,.11)', stroke: '#d9a862', 'stroke-width': 1.8
        }, g);
      }
    },

    shipWave: function (el) {
      el.setAttribute('d', wavePath(-60, 1310, 392, 4.5, 60));
    },

    shipMarks: function (g) {
      for (var i = 0; i < 20; i++) {
        var y = 412 + Math.pow((i + 0.5) / 20, 1.22) * 332;
        var depth = Math.min(1, (y - 392) / 350);
        var len = 13 + depth * 42 + (i % 3) * 6;
        var x = -40 + ((i * 191 + 70) % 1300);
        var line = mk('line', {
          x1: x, y1: y.toFixed(1), x2: x + len, y2: y.toFixed(1),
          'class': 'ship-mark', 'stroke-opacity': (0.46 - depth * 0.26).toFixed(2)
        }, g);
        shipMarks.push({ el: line, x: x, len: len, v: 12 + depth * 50 });
      }
    }
  };

  $$('[data-gen]').forEach(function (el) {
    var fn = gens[el.dataset.gen];
    if (fn) fn(el);
  });

  /* ---------------------------------------------------------
     parts data
     --------------------------------------------------------- */
  var PARTS = {
    mill: [
      { id: 'wheel', no: '01', name: '立式水轮', en: 'Vertical Wheel', tag: '部件 01 / VERTICAL WHEEL',
        desc: '直径三丈二尺的立式水轮，十六片斜置叶板承接上游来水。转速只有每分钟八转，但扭矩足够抬起一具碓头——慢，是它力量的一部分。',
        specs: [['直径', '3.2 丈 · 约 7.4 m'], ['叶板', '16 片 · 斜置'], ['转速', '8 rpm'], ['入水', '约 3 尺']] },
      { id: 'shaft', no: '02', name: '主轴', en: 'Main Shaft', tag: '部件 02 / MAIN SHAFT',
        desc: '一根贯通全机的主轴，把水轮的扭矩横向送到每一个工位：大齿轮在左，拨板凸轮在中，轴承座在右。它是整台机器唯一的动力干线。',
        specs: [['长度', '8.4 丈 · 约 19.5 m'], ['材质', '铁力木'], ['转速', '8 rpm'], ['支承', '1 组轴承座']] },
      { id: 'cam', no: '03', name: '拨板凸轮', en: 'Trip Cam', tag: '部件 03 / TRIP CAM',
        desc: '三枚错开一百二十度的拨板随轴转动，每转一圈三次顶起碓杆尾端，把连续的旋转翻译成有节奏的落击。旋转变节奏，是机械史上最优雅的一次翻译。',
        specs: [['拨齿', '3 枚 · 120°'], ['齿顶半径', '约 7 寸'], ['落击', '24 次 / 分'], ['相位', '错位 1/3 圈']] },
      { id: 'lever', no: '04', name: '碓杆', en: 'Tread Lever', tag: '部件 04 / TREAD LEVER',
        desc: '以门式支架的横梁销为支点，尾端被凸轮顶起，头端带着碓头落下。杠杆比约 1 : 1.5，把行程放大一半；长杆的弹性让落击更实，回弹更省力。',
        specs: [['杠杆比', '1 : 1.5'], ['尾臂', '约 2.6 丈'], ['头臂', '约 2.8 丈'], ['摆角', '约 7.4°']] },
      { id: 'mortar', no: '05', name: '碓头与石臼', en: 'Pestle & Mortar', tag: '部件 05 / PESTLE & MORTAR',
        desc: '包铁箍的木碓头落进石臼，一次舂去稻壳。臼内糙米在落击的间隙被翻动，米粒不碎。每天它要落下上万次，而这一切只靠一条河。',
        specs: [['碓头重', '约 80 斤'], ['落击', '24 次 / 分'], ['石臼口径', '约 1.2 丈'], ['处理', '稻谷脱壳']] },
      { id: 'gearBig', no: '06', name: '齿轮组', en: 'Gear Train', tag: '部件 06 / GEAR TRAIN',
        desc: '三十齿的大齿轮与立轴十五齿的小齿轮啮合：转速翻倍、方向反转，同时把扭矩转了 90° 交给石磨。大带小是增速，小带大才是增力——这里要的是速度。',
        specs: [['齿数比', '30 : 15'], ['增速', '× 2'], ['转向', '反向'], ['传动', '水平 → 竖直']] },
      { id: 'mill', no: '07', name: '石磨', en: 'Millstone', tag: '部件 07 / MILLSTONE',
        desc: '上扇旋转、下扇固定。谷粒从磨眼落入两扇之间，沿磨齿被碾开，从磨缝里出粉。上扇可以整体抬起——拆解视图里你看到的，就是换磨齿的方式。',
        specs: [['上扇直径', '4 尺 · 约 0.93 m'], ['转速', '16 rpm'], ['磨眼', '单孔'], ['维护', '抬扇换齿']] },
      { id: 'flume', no: '08', name: '水槽与尾水', en: 'Flume & Tailrace', tag: '部件 08 / FLUME & TAILRACE',
        desc: '引水入槽，冲击叶板后从轮底排出。不需要高坝，三尺落差、每秒半米的水流，就能让这头机器开始工作。尾水还从下游流走，继续灌田。',
        specs: [['水位差', '3 尺 · 约 0.7 m'], ['最低流速', '0.5 m/s'], ['槽宽', '约 2.4 丈'], ['尾水', '回流下游']] }
    ],
    ship: [
      { id: 'paddle', no: '01', name: '明轮', en: 'Paddle Wheel', tag: '部件 01 / PADDLE WHEEL',
        desc: '直径九尺的木轮，八片桨板轮流入水，把江水向后推。它半浸在水里，圆心只比水面高一线——入水太深会拖，太浅会空转。',
        specs: [['直径', '9 尺 · 约 2.1 m'], ['桨板', '8 片'], ['转速', '9 – 17 rpm'], ['浸没', '约半轮']] },
      { id: 'chain', no: '02', name: '链传动', en: 'Chain Drive', tag: '部件 02 / CHAIN DRIVE',
        desc: '舱内的扭矩经中间齿轮提速，再由两条链条送到船尾的明轮毂。这一段的全部任务，是把转速送到桨板上，让它有足够的力气打水。',
        specs: [['中间齿轮', '14 齿'], ['链条', '双排 · 铁链'], ['位置', '舱内 → 船尾'], ['维护', '可拆链节']] },
      { id: 'tread', no: '03', name: '踏轮机组', en: 'Tread Drive', tag: '部件 03 / TREAD DRIVE',
        desc: '两名桨手并排踩踏曲柄，靠体重而不是臂力做功。这样出力可以持续几个时辰——「不因风水」，靠的是人自己的耐力。',
        specs: [['桨手', '2 人并踏'], ['踏频', '20 – 30 次 / 分'], ['主动轮', '18 齿'], ['出力', '体重 · 连续']] },
      { id: 'hull', no: '04', name: '船体与舱棚', en: 'Hull & Cabin', tag: '部件 04 / HULL & CABIN',
        desc: '平底、浅吃水、首尾上翘的江船。低阻力的船型让有限的人力尽量变成航程；中部的拱形篷棚遮住传动，也遮住踩踏的人。',
        specs: [['船长', '8 丈 · 约 18.6 m'], ['船宽', '9 尺 · 约 2.1 m'], ['船型', '平底浅吃水'], ['舱棚', '拱形 · 竹席']] },
      { id: 'rudder', no: '05', name: '舵', en: 'Rudder', tag: '部件 05 / RUDDER',
        desc: '尾部的升降舵控制方向。浅水可提舵，靠岸可收舵；舵柄在船尾，一人可操。船往哪里去，是这艘船唯一「不机械化」的决定。',
        specs: [['形式', '升降尾舵'], ['舵叶', '高约 4 尺'], ['操纵', '舵柄 · 单人'], ['浅水', '可提升']] }
    ]
  };

  var OVERVIEW = {
    mill: { tag: '整机 · OVERVIEW / M1', name: '整机概述',
      desc: '溪水从左侧进入水槽，推动立式水轮；主轴把扭矩分成三路：凸轮拨动碓杆舂米，齿轮把转速翻倍交给石磨，尾水从轮底流走。八碓同响，两磨齐转。',
      specs: [['循环周期', '7.5 s / 转'], ['落击', '24 次 / 分'], ['磨盘', '16 rpm'], ['燃料', '0']] },
    ship: { tag: '整机 · OVERVIEW / S1', name: '整机概述',
      desc: '两个人踩，一条船走。踏轮的扭矩经中间齿轮提速、链条送到船尾，驱动半浸的明轮向后推水。不借风、不等潮，逆风逆流皆可自航。',
      specs: [['常见航速', '4.6 km/h'], ['日行', '约 133 里'], ['明轮', '12.8 rpm'], ['帆', '无']] }
  };

  /* ---------------------------------------------------------
     Scene
     --------------------------------------------------------- */
  function Scene(cfg) {
    this.key = cfg.key;
    this.stage = cfg.stage;
    this.svg = cfg.svg;
    this.list = cfg.list;
    this.detail = cfg.detail;
    this.runBtn = $('[data-run]', this.stage);
    this.runLabel = $('[data-run-label]', this.stage);
    this.exBtn = $('[data-explode]', this.stage);
    this.exLabel = $('[data-explode-label]', this.stage);

    this.running = true;
    this.view = 'assembled';
    this.focus = null;
    this.visible = false;
    this.theta = 0;
    this.t = 0;
    this.sf = 1;
    this.gear = 1;
    this.hudAcc = 0;

    // rotating groups
    this.rot = {};
    $$('[data-rot]', this.svg).forEach(function (g) { this.rot[g.dataset.rot] = g; }, this);

    this.buildList();
    this.renderDetail();
    this.bind();
  }

  Scene.prototype.buildList = function () {
    var items = PARTS[this.key];
    this.list.innerHTML = items.map(function (p) {
      return '<li><button type="button" data-part="' + p.id + '" aria-pressed="false">' +
        '<span class="pl-no">' + p.no + '</span><span class="pl-name">' + p.name + '</span>' +
        '<span class="pl-en">' + p.en + '</span></button></li>';
    }).join('');
    var count = $('#' + this.key + 'Count');
    if (count) count.textContent = (items.length < 10 ? '0' : '') + items.length;
  };

  Scene.prototype.renderDetail = function () {
    var p = null;
    if (this.focus) {
      var arr = PARTS[this.key];
      for (var i = 0; i < arr.length; i++) if (arr[i].id === this.focus) p = arr[i];
    }
    var has = !!p;
    if (!p) p = OVERVIEW[this.key];
    var specs = p.specs.map(function (s) {
      return '<div><dt>' + s[0] + '</dt><dd>' + s[1] + '</dd></div>';
    }).join('');
    this.detail.innerHTML =
      '<div class="pd-inner">' +
        '<div class="pd-head"><span class="pd-tag">' + p.tag + '</span>' +
        (has ? '<button type="button" class="pd-reset" data-reset>整机</button>' : '') +
        '</div>' +
        '<h3 class="pd-name">' + p.name + '</h3>' +
        '<p class="pd-desc">' + p.desc + '</p>' +
        '<dl class="pd-specs">' + specs + '</dl>' +
      '</div>';
  };

  Scene.prototype.setFocus = function (id) {
    if (id && this.focus === id) id = null;
    this.focus = id || null;
    this.svg.classList.toggle('has-focus', !!this.focus);
    $$('.part', this.svg).forEach(function (el) {
      el.classList.toggle('is-focus', el.dataset.part === this.focus);
    }, this);
    $$('.callout', this.svg).forEach(function (el) {
      el.classList.toggle('is-active', el.dataset.part === this.focus);
    }, this);
    $$('button[data-part]', this.list).forEach(function (b) {
      var on = b.dataset.part === this.focus;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }, this);
    this.renderDetail();
  };

  Scene.prototype.bind = function () {
    var self = this;

    this.svg.addEventListener('click', function (e) {
      var partEl = e.target.closest ? e.target.closest('.part') : null;
      if (partEl && self.svg.contains(partEl)) {
        self.setFocus(partEl.dataset.part);
      } else {
        self.setFocus(null);
      }
    });

    this.list.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-part]');
      if (b) self.setFocus(b.dataset.part);
    });

    this.detail.addEventListener('click', function (e) {
      if (e.target.closest('[data-reset]')) self.setFocus(null);
    });

    this.runBtn.addEventListener('click', function () {
      self.running = !self.running;
      self.runBtn.classList.toggle('is-on', self.running);
      self.runBtn.setAttribute('aria-pressed', self.running ? 'true' : 'false');
      self.runLabel.textContent = self.running ? '运行中' : '已暂停';
      self.stage.classList.toggle('is-paused', !self.running);
    });

    this.exBtn.addEventListener('click', function () {
      var ex = self.view !== 'exploded';
      self.view = ex ? 'exploded' : 'assembled';
      self.svg.classList.toggle('is-exploded', ex);
      self.stage.classList.toggle('is-exploded', ex);
      self.exBtn.classList.toggle('is-on', ex);
      self.exBtn.setAttribute('aria-pressed', ex ? 'true' : 'false');
      self.exLabel.textContent = ex ? '组装视图' : '拆解视图';
    });

    if (this.key === 'ship') {
      this.speedEl = $('[data-speed]', this.stage);
      this.dailyEl = $('[data-daily]', this.stage);
      this.rpmEl = $('[data-rpm]', this.stage);
      this.gearBtns = $$('[data-gear]', this.stage);
      this.gearBtns.forEach(function (b) {
        b.addEventListener('click', function () {
          self.gear = +b.dataset.gear;
          self.gearBtns.forEach(function (x) {
            var on = x === b;
            x.classList.toggle('is-on', on);
            x.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        });
      });
      this.rig = $('#shipRig');
    }

    new IntersectionObserver(function (entries) {
      self.visible = entries[0].isIntersecting;
    }, { threshold: 0.01 }).observe(this.stage);
  };

  /* ---- mill motion ---- */
  var MILL_OMEGA = 2 * Math.PI * 8 / 60;   // 8 rpm
  var MILL_A = 0.13;                       // rad

  Scene.prototype.updateMill = function (dt) {
    if (this.running) this.theta += dt * MILL_OMEGA;
    var th = this.theta, thd = th * RAD2DEG;

    rot(this.rot.wheel, thd, 160, 310);
    rot(this.rot.gearBig, thd, 430, 310);
    rot(this.rot.gearSmall, -thd * 2, 430, 455);
    rot(this.rot.cam, thd, 580, 310);

    var phi = MILL_A * (0.5 + 0.5 * Math.sin(3 * th - 0.5));
    var phiDeg = phi * RAD2DEG;
    rot(this.rot.lever, phiDeg, 700, 222);
    rot(this.rot.hammer, -phiDeg, 980, 196);

    // millstone markers orbiting on the top face
    var m = -th * 2;
    for (var i = 0; i < millDots.length; i += 2) {
      var k = i / 2, a = m + k * (2 * Math.PI / 3);
      var cx = (430 + 64 * Math.cos(a)).toFixed(2);
      var cy = (543 + 15 * Math.sin(a)).toFixed(2);
      millDots[i].setAttribute('cx', cx); millDots[i].setAttribute('cy', cy);
      millDots[i + 1].setAttribute('cx', cx); millDots[i + 1].setAttribute('cy', cy);
    }
  };

  /* ---- ship motion ---- */
  var SHIP_OMEGA = 2 * Math.PI * 12.8 / 60;  // 12.8 rpm @ default gear
  var GEAR_SF = [0.70, 1.0, 1.36];

  Scene.prototype.updateShip = function (dt) {
    var target = GEAR_SF[this.gear];
    this.sf += (target - this.sf) * Math.min(1, dt * 2.4);

    if (this.running) {
      this.t += dt;
      this.theta += dt * SHIP_OMEGA * this.sf;
    }
    var th = this.theta, thd = th * RAD2DEG;

    rot(this.rot.shipPaddle, -thd, 850, 398);
    rot(this.rot.shipTread, -thd * 1.35, 570, 381);
    rot(this.rot.shipMid, thd * 1.35 * 46 / 30, 646, 381);

    if (this.rig) {
      var bob = Math.sin(this.t * 1.15) * 2.6 * (0.72 + 0.28 * this.sf);
      var bobr = Math.sin(this.t * 0.82 + 1.1) * 0.32;
      this.rig.setAttribute('transform', 'translate(0 ' + bob.toFixed(2) + ') rotate(' + bobr.toFixed(3) + ' 600 380)');
    }

    if (this.running) {
      for (var i = 0; i < shipMarks.length; i++) {
        var mkObj = shipMarks[i];
        mkObj.x += dt * mkObj.v * this.sf;
        if (mkObj.x > 1300) mkObj.x -= 1440;
        mkObj.el.setAttribute('x1', mkObj.x.toFixed(1));
        mkObj.el.setAttribute('x2', (mkObj.x + mkObj.len).toFixed(1));
      }
    }

    // HUD (throttled)
    this.hudAcc += dt;
    if (this.hudAcc > 0.1) {
      this.hudAcc = 0;
      var rpm = 12.8 * this.sf;
      var kmh = rpm * 0.36;
      var li = kmh * 12 / 0.416;
      if (this.speedEl) this.speedEl.textContent = kmh.toFixed(1);
      if (this.dailyEl) this.dailyEl.textContent = Math.round(li);
      if (this.rpmEl) this.rpmEl.textContent = rpm.toFixed(1);
    }
  };

  Scene.prototype.update = function (dt) {
    if (!this.visible) return;
    if (this.key === 'mill') this.updateMill(dt);
    else this.updateShip(dt);
  };

  var scenes = [];
  var millStage = $('#mill .stage'), shipStage = $('#ship .stage');
  if (millStage) {
    scenes.push(new Scene({
      key: 'mill', stage: millStage, svg: $('#millSvg'),
      list: $('#mill .part-list'), detail: $('#millDetail')
    }));
  }
  if (shipStage) {
    scenes.push(new Scene({
      key: 'ship', stage: shipStage, svg: $('#shipSvg'),
      list: $('#ship .part-list'), detail: $('#shipDetail')
    }));
  }

  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (var i = 0; i < scenes.length; i++) scenes[i].update(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------------------------------------------------------
     scroll progress + nav state
     --------------------------------------------------------- */
  var nav = $('#nav'), bar = $('#progressBar');
  var scrollQueued = false;
  function onScrollTick() {
    scrollQueued = false;
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (nav) nav.classList.toggle('is-stuck', y > 30);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, y / Math.max(1, max))).toFixed(4) + ')';
  }
  window.addEventListener('scroll', function () {
    if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(onScrollTick); }
  }, { passive: true });
  onScrollTick();

  /* mobile nav */
  var navToggle = $('#navToggle');
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('.nav-mobile a', nav).forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------------------------------------------------------
     reveal on scroll
     --------------------------------------------------------- */
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add('in');
        revealIO.unobserve(en.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -7% 0px' });
  $$('.reveal').forEach(function (el) { revealIO.observe(el); });

  /* ---------------------------------------------------------
     hero pointer parallax
     --------------------------------------------------------- */
  var hero = $('.hero');
  if (hero && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      var mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var my = ((e.clientY - r.top) / r.height - 0.5) * 2;
      hero.style.setProperty('--mx', mx.toFixed(3));
      hero.style.setProperty('--my', my.toFixed(3));
    });
  }

  /* ---------------------------------------------------------
     stats counters
     --------------------------------------------------------- */
  function countUp(el) {
    var target = parseFloat(el.dataset.count);
    var dec = parseInt(el.dataset.dec || '0', 10);
    var suffix = el.dataset.suffix || '';
    if (isNaN(target)) return;
    var dur = 1800, start = performance.now();
    function frame(now) {
      var p = Math.min(1, (now - start) / dur);
      var e = 1 - Math.pow(1 - p, 4);
      el.textContent = (target * e).toFixed(dec) + suffix;
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = target.toFixed(dec) + suffix;
    }
    requestAnimationFrame(frame);
  }
  var statIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        $$('[data-count]', en.target).forEach(countUp);
        statIO.unobserve(en.target);
      }
    });
  }, { threshold: 0.35 });
  $$('.stat').forEach(function (el) { statIO.observe(el); });

  /* ---------------------------------------------------------
     timeline
     --------------------------------------------------------- */
  var timeline = $('#timeline');
  if (timeline) {
    var tlIO = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        timeline.classList.add('in');
        tlIO.disconnect();
      }
    }, { threshold: 0.25 });
    tlIO.observe(timeline);
  }

  /* ---------------------------------------------------------
     drive cards — 3D tilt + glow follow
     --------------------------------------------------------- */
  if (window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('.drive-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', ((px - 0.5) * 7).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - py) * 6).toFixed(2) + 'deg');
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rx', '0deg');
      });
    });
  }

  /* ---------------------------------------------------------
     signup (demo only)
     --------------------------------------------------------- */
  var form = $('#signup'), msg = $('#signupMsg');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('#email', form);
      var val = input.value.trim();
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
      form.classList.remove('is-error');
      msg.classList.remove('is-err', 'is-ok');
      if (!ok) {
        void form.offsetWidth;
        form.classList.add('is-error');
        msg.classList.add('is-err');
        msg.textContent = val ? '邮箱格式不太对，再检查一下。' : '先留下一个邮箱，我们好为你保留席位。';
        input.focus();
        return;
      }
      var code = 'ZCT-0314-' + String(Math.floor(1000 + Math.random() * 9000));
      form.innerHTML =
        '<div class="signup-done"><span class="sd-check">✓</span><div>' +
        '<b>席位已预留 · 编号 <span class="sd-code">' + code + '</span></b>' +
        '<span>演示页面：未发送任何数据 · 2027.03.14 14:00 新亭江见</span>' +
        '</div></div>';
    });
  }

})();
