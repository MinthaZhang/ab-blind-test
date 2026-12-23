/* =========================================================
   祖冲之科技 · 公共工具
   - 斜二测投影 P(x,y,z)
   - SVG 构造辅助
   - 标注（引线 + 文字）系统
   ========================================================= */
(function () {
  'use strict';
  var Z = (window.ZCS = window.ZCS || {});
  var NS = 'http://www.w3.org/2000/svg';

  /* 投影：x 向右（沿卧轴），y 向前（朝向观众），z 向上 */
  Z.V = { ox: 400, oy: 290, dx: -0.55, dy: 0.32 };
  Z.P = function (x, y, z) {
    return [Z.V.ox + x + Z.V.dx * y, Z.V.oy - z + Z.V.dy * y];
  };
  /* 由三维位移求屏幕位移 */
  Z.shift = function (v) {
    return [v[0] + Z.V.dx * v[1], -v[2] + Z.V.dy * v[1]];
  };

  Z.fmt = function (n) { return Math.round(n * 10) / 10; };
  Z.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  Z.lerp = function (a, b, t) { return a + (b - a) * t; };
  Z.ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  Z.el = function (tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  Z.dpath = function (pts, close) {
    var s = '';
    for (var i = 0; i < pts.length; i++) {
      s += (i ? 'L' : 'M') + Z.fmt(pts[i][0]) + ' ' + Z.fmt(pts[i][1]);
    }
    return s + (close ? 'Z' : '');
  };

  /* YZ 平面内的圆（轴沿 x） */
  Z.circYZ = function (x, r, z0, seg) {
    var p = [];
    for (var i = 0; i < seg; i++) {
      var t = (i / seg) * Math.PI * 2;
      p.push(Z.P(x, r * Math.sin(t), (z0 || 0) + r * Math.cos(t)));
    }
    return p;
  };
  /* XY 平面内的圆（轴沿 z） */
  Z.circXY = function (cx, cy, r, z, seg) {
    var p = [];
    for (var i = 0; i < seg; i++) {
      var t = (i / seg) * Math.PI * 2;
      p.push(Z.P(cx + r * Math.cos(t), cy + r * Math.sin(t), z));
    }
    return p;
  };

  /* 高亮某个部件 */
  Z.hl = function (scene, id) {
    if (!scene) return;
    if (id) scene.classList.add('has-hl'); else scene.classList.remove('has-hl');
    var ps = scene.querySelectorAll('.part');
    for (var i = 0; i < ps.length; i++) {
      ps[i].classList.toggle('hl', ps[i].getAttribute('data-part') === id);
    }
  };

  /* 写入说明卡片 */
  Z.setInfo = function (box, item) {
    if (!box) return;
    var n = box.querySelector('.n'), h = box.querySelector('h4'),
      p = box.querySelector('p'), s = box.querySelector('.spec');
    if (!item) {
      n.textContent = '00 / OVERVIEW';
      h.textContent = '整机';
      return;
    }
    var i = item.idx || 0, t = item.total || 0;
    n.textContent = (i < 9 ? '0' : '') + (i + 1) + ' / ' + (t < 10 ? '0' : '') + t;
    h.textContent = item.name;
    p.textContent = item.desc;
    s.textContent = item.spec || '';
  };

  /* ---------- 标注系统 ----------
     items: [{ id, name, x, y, align, anchor:fn -> [sx,sy] }]
  */
  Z.makeLabels = function (host, items, onHover) {
    var g = Z.el('g', { class: 'labels' }, host);
    items.forEach(function (it, i) {
      var lg = Z.el('g', { class: 'label', 'data-part': it.id }, g);
      it.line = Z.el('polyline', { class: 'leader' }, lg);
      it.dot = Z.el('circle', { class: 'dot', r: 3 }, lg);
      it.ring = Z.el('circle', { class: 'ring', r: 3 }, lg);
      var anchor = it.align === 'start' ? 'start' : it.align === 'end' ? 'end' : 'middle';
      var t = Z.el('text', { class: 'lt', x: it.x, y: it.y, 'text-anchor': anchor }, lg);
      t.textContent = it.name;
      var idx = Z.el('text', {
        class: 'li', x: it.x,
        y: (anchor === 'middle' && !(it.anchor()[1] > it.y)) ? it.y + 18 : it.y - 17,
        'text-anchor': anchor
      }, lg);
      idx.textContent = (i < 9 ? '0' : '') + (i + 1);
      it.g = lg;
      lg.addEventListener('mouseenter', function () { onHover && onHover(it.id); });
      lg.addEventListener('mouseleave', function () { onHover && onHover(null); });
    });

    function edge(it, a) {
      if (it.align === 'start') return [it.x - 8, it.y - 5];
      if (it.align === 'end') return [it.x + 8, it.y - 5];
      return a[1] > it.y ? [it.x, it.y + 8] : [it.x, it.y - 22];
    }

    return {
      items: items,
      update: function () {
        for (var i = 0; i < items.length; i++) {
          var it = items[i], a = it.anchor(), p0 = edge(it, a), pts;
          if (it.align === 'middle') pts = [p0, a];
          else {
            var ex = it.align === 'start' ? p0[0] - 18 : p0[0] + 18;
            pts = [p0, [ex, p0[1]], a];
          }
          it.line.setAttribute('points', pts.map(function (p) {
            return Z.fmt(p[0]) + ',' + Z.fmt(p[1]);
          }).join(' '));
          it.dot.setAttribute('cx', Z.fmt(a[0]));
          it.dot.setAttribute('cy', Z.fmt(a[1]));
          it.ring.setAttribute('cx', Z.fmt(a[0]));
          it.ring.setAttribute('cy', Z.fmt(a[1]));
        }
      },
      setOn: function (id) {
        for (var i = 0; i < items.length; i++) {
          items[i].g.classList.toggle('on', items[i].id === id);
        }
      }
    };
  };

  /* 场景只在可见时跑动画 */
  Z.onVisible = function (node, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    var io = new IntersectionObserver(function (es) {
      cb(es[0].isIntersecting);
    }, { threshold: 0.02 });
    io.observe(node);
  };
})();
