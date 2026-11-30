/* Loo-P blog: language/theme toggles, maths, contents rail, and five small SVG charts.
   No dependencies besides KaTeX. Chart colours come from CSS classes, so a theme change needs no redraw;
   chart text is redrawn when the language changes. */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement;
  var NS = 'http://www.w3.org/2000/svg';

  function $(s, el) { return (el || doc).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); }
  function byId(id) { return doc.getElementById(id); }
  function lang() { return root.getAttribute('data-lang') === 'zh' ? 'zh' : 'en'; }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function S(name, attrs, parent, text) {
    var e = doc.createElementNS(NS, name), k;
    for (k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function svgIn(host, w, h, label) {
    host.textContent = '';
    return S('svg', { viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': label }, host);
  }
  /* Charts are drawn at the host's own pixel width, so their text keeps its size on a phone. */
  function chartW(host) { return Math.max(320, Math.min(720, Math.round(host.clientWidth || 720))); }
  /* y-axis title: rotated beside the axis when there is room, otherwise along the top edge */
  function yTitle(svg, text, narrow, mid) {
    if (narrow) S('text', { x: 0, y: 11, class: 'lbl' }, svg, text);
    else S('text', { x: 13, y: mid, 'text-anchor': 'middle', class: 'lbl', transform: 'rotate(-90 13 ' + mid + ')' }, svg, text);
  }
  /* nudge a text element sideways until it sits between lo and hi */
  function keepIn(el, lo, hi) {
    var b;
    try { b = el.getBBox(); } catch (e) { return el; }
    var dx = b.x < lo ? lo - b.x : b.x + b.width > hi ? hi - b.x - b.width : 0;
    if (dx) el.setAttribute('x', +el.getAttribute('x') + dx);
    return el;
  }
  function num(x, d) { return x.toFixed(d).replace('-', '−'); }
  function signed(x, d) { return (x > 0 ? '+' : '') + num(x, d); }
  /* Push labels apart vertically so that no two are closer than minGap. */
  function spread(items, minGap) {
    items.sort(function (a, b) { return a.y - b.y; });
    for (var i = 1; i < items.length; i++) {
      if (items[i].y - items[i - 1].y < minGap) items[i].y = items[i - 1].y + minGap;
    }
    return items;
  }
  function seg(id, onPick) {
    var box = byId(id);
    if (!box) return;
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b || !box.contains(b)) return;
      $$('button', box).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      onPick(b);
    });
  }

  /* ------------------------------------------------------------------ text */
  var T = {
    en: {
      dark: 'Dark', light: 'Light',
      toDark: 'Switch to dark theme', toLight: 'Switch to light theme',
      read: function (m) { return m + ' min read'; },
      visit: function (i) { return 'visit ' + i; },
      path: function (n) { return 'Compute path: ' + n + ' blocks deep'; },
      stored1: function (n) { return 'The looped model stores ' + n + ' blocks'; },
      stored2: '105.79M parameters, at every R',
      dense: function (n, p) { return 'Non-looped at the same depth: ' + n + ' blocks, ' + p + ' parameters'; },
      denseSame: 'At R = 1 the two models are the same network',
      computed: '(our arithmetic, not a trained model)',
      sandRead: function (R, n, p, pct, approx) {
        if (R === 1) return '<b>R = 1</b>: 8 blocks deep, 8 stored, <b>105.79M</b> parameters. With a single visit there is nothing to share.';
        return '<b>R = ' + R + '</b>: <b>' + n + '</b> blocks deep, <b>8</b> stored (105.79M parameters). A non-looped model of this depth stores ' + n +
          ' blocks, ' + (approx ? 'about ' : '') + '<b>' + p + '</b>' + (approx ? ' by our arithmetic' : '') + ', so the loop has <b>' + pct + '%</b> fewer parameters.';
      },
      sandAria: 'Blocks on the compute path and blocks stored, for the chosen number of Core visits',
      lrAria: 'Validation cross-entropy against base learning rate for R = 1, 2, 4 and 8',
      lrX: 'base learning rate (×10⁻³, log scale)',
      lrY: 'validation cross-entropy',
      lrBest: 'lowest mean at every R',
      lrTip: 'base LR ',
      mup: 'Loop-μP',
      mupBest: 'Loop-μP best',
      shareAria: 'Training-loss change relative to the non-looped model, for Loo-P and the naive loop in four tasks',
      shareX: 'training-loss change vs the non-looped model (%)',
      shareLower: '← lower loss',
      shareHigher: 'higher loss →',
      fewer: 'fewer params',
      fewerRow: function (p) { return p + ' fewer params'; },
      fewerLong: function (p) { return p + ' fewer parameters'; },
      naive: 'Naive loop',
      tasks: [['3D reconstruction', 'E-RayZer'], ['Text-to-image', 'MiniT2I'], ['Class-to-image', 'PixelDiT'], ['Language', 'next-token prediction']],
      coefAria: 'Residual multipliers for attention and FFN at each Core visit',
      coefY: 'multiplier before g',
      unit: 'unit residual',
      coefRead: function (wa, wf, v, v2) {
        return 'w<sub>A</sub> = <b>' + wa + '</b>, w<sub>F</sub> = <b>' + wf + '</b>, w<sub>A</sub>² + w<sub>F</sub>² = <b>2.00</b>. Visit weights v<sub>r</sub> = [' + v + '], mean <b>1.00</b>, mean square <b>' + v2 + '</b>.';
      },
      alphaAria: 'D over eta squared against Core depth L for alpha = 1 and alpha = 1/2',
      alphaX: 'Core depth L (log scale)',
      alphaY: 'D / η² (log scale)',
      alphaRead: function (R, eta, a1, a2) {
        return 'At <b>L = 1024</b> (R = ' + R + ', η = ' + eta + '): D/η² = <b>' + a1 + '</b> with α = 1 and <b>' + a2 + '</b> with α = ½.';
      },
      asym: 'dotted: the large-L asymptote'
    },
    zh: {
      dark: '深色', light: '浅色',
      toDark: '切换到深色主题', toLight: '切换到浅色主题',
      read: function (m) { return '阅读约 ' + m + ' 分钟'; },
      visit: function (i) { return '第 ' + i + ' 次'; },
      path: function (n) { return '计算路径：' + n + ' 层深'; },
      stored1: function (n) { return '循环模型只存 ' + n + ' 层'; },
      stored2: '105.79M 参数，R 取多少都一样',
      dense: function (n, p) { return '同样深度的非循环模型要存 ' + n + ' 层：' + p + ' 参数'; },
      denseSame: 'R = 1 时，循环模型和非循环模型是同一个网络',
      computed: '（按每层参数量推算，没有训练过这个模型）',
      sandRead: function (R, n, p, pct, approx) {
        if (R === 1) return '<b>R = 1</b>：8 层深，存 8 层，<b>105.79M</b> 参数。只访问一次，没有东西可以共享。';
        return '<b>R = ' + R + '</b>：<b>' + n + '</b> 层深，只存 <b>8</b> 层（105.79M 参数）。同样深度的非循环模型要存 ' + n +
          ' 层，' + (approx ? '按我们的推算约 ' : '') + '<b>' + p + '</b>，循环模型的参数少 <b>' + pct + '%</b>。';
      },
      sandAria: '所选 Core 访问次数下，计算路径上的层和实际存储的层',
      lrAria: 'R = 1、2、4、8 时验证交叉熵随基础学习率的变化',
      lrX: '基础学习率（×10⁻³，对数刻度）',
      lrY: '验证交叉熵',
      lrBest: '每个 R 的最低均值',
      lrTip: '基础学习率 ',
      mup: 'Loop-μP',
      mupBest: 'Loop-μP 最好',
      shareAria: '四个任务上 Loo-P 和朴素循环相对非循环模型的训练损失变化',
      shareX: '训练损失相对非循环模型的变化（%）',
      shareLower: '← 损失更低',
      shareHigher: '损失更高 →',
      fewer: '参数减少',
      fewerRow: function (p) { return '参数少 ' + p; },
      fewerLong: function (p) { return '参数少 ' + p; },
      naive: '朴素循环',
      tasks: [['3D 重建', 'E-RayZer'], ['文生图', 'MiniT2I'], ['类别条件生图', 'PixelDiT'], ['语言', '下一 token 预测']],
      coefAria: '每次 Core 访问时注意力和 FFN 的残差乘子',
      coefY: '乘子（不含 g）',
      unit: '单位残差',
      coefRead: function (wa, wf, v, v2) {
        return 'w<sub>A</sub> = <b>' + wa + '</b>，w<sub>F</sub> = <b>' + wf + '</b>，w<sub>A</sub>² + w<sub>F</sub>² = <b>2.00</b>。访问权重 v<sub>r</sub> = [' + v + ']，均值 <b>1.00</b>，平方均值 <b>' + v2 + '</b>。';
      },
      alphaAria: 'α = 1 和 α = 1/2 时 D/η² 随 Core 深度 L 的变化',
      alphaX: 'Core 深度 L（对数刻度）',
      alphaY: 'D / η²（对数刻度）',
      alphaRead: function (R, eta, a1, a2) {
        return '<b>L = 1024</b> 时（R = ' + R + '，η = ' + eta + '）：α = 1 时 D/η² = <b>' + a1 + '</b>，α = ½ 时为 <b>' + a2 + '</b>。';
      },
      asym: '点线：L 很大时的渐近线'
    }
  };
  function t(k) { return T[lang()][k]; }

  /* --------------------------------------------------------------- tooltip */
  var tip = byId('tip');
  function showTip(html, ev) {
    if (!tip) return;
    tip.innerHTML = html;
    tip.classList.add('on');
    tip.setAttribute('aria-hidden', 'false');
    var pad = 14, w = tip.offsetWidth, h = tip.offsetHeight;
    var x = ev.pageX + pad, y = ev.pageY + pad;
    var maxX = window.pageXOffset + root.clientWidth - w - 8;
    if (x > maxX) x = Math.max(window.pageXOffset + 8, ev.pageX - w - pad);
    if (y > window.pageYOffset + window.innerHeight - h - 8) y = ev.pageY - h - pad;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }
  function hideTip() {
    if (!tip) return;
    tip.classList.remove('on');
    tip.setAttribute('aria-hidden', 'true');
  }
  /* pointer position in viewBox units */
  function vbX(svg, ev, W) {
    var r = svg.getBoundingClientRect();
    return (ev.clientX - r.left) * (W / r.width);
  }
  function dot(v) { return '<span style="color:var(' + v + ')">●</span> '; }

  var redraws = [];
  function register(fn) { redraws.push(fn); fn(); }

  /* -------------------------------------------------- 1. sandwich diagram */
  /* Language model: Prelude 2, Core 4, Coda 2. Non-looped sizes at R = 2 and R = 8 are
     49.152M (embedding + head) + 7.0797M per block; R = 1 and R = 4 are the paper's numbers. */
  var SAND = { 1: { n: 8, p: '105.79M' }, 2: { n: 12, p: '134.1M', pct: '21.1', approx: true },
               4: { n: 20, p: '190.74M', pct: '44.5' }, 8: { n: 36, p: '304.0M', pct: '65.2', approx: true } };
  var sandR = 4;
  function drawSandwich() {
    var host = byId('chart-sandwich');
    if (!host) return;
    var W = chartW(host), H = 200, side = W >= 640, x0 = side ? 20 : 2, ggap = 4, d = SAND[sandR], L = T[lang()];
    var gap = d.n > 20 && W < 560 ? 1.5 : 3;
    var svg = svgIn(host, W, H, L.sandAria);
    function bracket(xa, xb, y, label) {
      S('path', { d: 'M' + xa + ' ' + (y - 3) + 'V' + y + 'H' + xb + 'V' + (y - 3), fill: 'none', class: 'st-axis' }, svg);
      keepIn(S('text', { x: (xa + xb) / 2, y: y + 13, 'text-anchor': 'middle', class: 'lbl' }, svg, label), 0, W);
    }
    function row(y, h, bw, gap, groups) {
      var x = x0;
      groups.forEach(function (g) {
        var xa = x;
        for (var i = 0; i < g.n; i++) {
          S('rect', { x: x, y: y, width: bw, height: h, rx: Math.min(3, bw / 3), class: g.core ? 'fl-loop' : 'fl-panel st-axis' }, svg);
          x += bw + gap;
        }
        /* a group too narrow for "visit 3" just gets "3" */
        bracket(xa, x - gap, y + h + 7, g.short && x - gap - xa < (g.min || 40) ? g.short : g.label);
        x += ggap;
      });
    }
    /* compute path */
    var bw = Math.min(26, (W - 2 * x0 - (d.n - 1) * gap - (sandR + 1) * ggap) / d.n);
    var top = [{ n: 2, label: 'Prelude', short: 'P', min: 24 }];
    for (var r = 1; r <= sandR; r++) top.push({ n: 4, core: true, label: sandR === 1 ? 'Core' : L.visit(r), short: String(r) });
    top.push({ n: 2, label: 'Coda', short: 'C', min: 24 });
    S('text', { x: x0, y: 16, class: 'lbl-ink' }, svg, L.path(d.n));
    row(28, 34, bw, gap, top);
    /* stored blocks */
    S('text', { x: x0, y: 126, class: 'lbl-ink' }, svg, L.stored1(8));
    row(138, 34, 26, 3, [{ n: 2, label: 'Prelude' }, { n: 4, core: true, label: 'Core' + (sandR > 1 ? ' ×' + sandR : '') }, { n: 2, label: 'Coda' }]);
    /* the same facts are in the readout below, so a narrow chart leaves the side notes out */
    if (side) {
      var tx = x0 + 8 * (26 + 3) + 2 * ggap + 20;
      S('text', { x: tx, y: 152, class: 'lbl-ink2' }, svg, L.stored2);
      S('text', { x: tx, y: 169, class: 'lbl' }, svg, sandR === 1 ? L.denseSame : L.dense(d.n, (d.approx ? '≈ ' : '') + d.p));
      if (d.approx) S('text', { x: tx, y: 184, class: 'lbl' }, svg, L.computed);
    }
    var out = byId('read-sandwich');
    if (out) out.innerHTML = L.sandRead(sandR, d.n, d.p, d.pct, d.approx);
  }
  seg('sand-R', function (b) { sandR = +b.getAttribute('data-v'); drawSandwich(); });
  register(drawSandwich);

  /* ------------------------------------------------ 2. learning-rate sweep */
  var LR = [0.002, 0.003, 0.0045, 0.006, 0.007, 0.01, 0.0133, 0.022];
  var SWEEP = [
    { R: 1, c: 'r1', mup: 2.67607,
      mean: [2.68889, 2.67399, 2.66523, 2.65546, 2.65764, 2.65496, 2.64993, 2.65154],
      se: [0.00223, 0.00198, 0.00265, 0.00302, 0.00186, 0.00235, 0.0025, 0.0008],
      seeds: [[2.69662, 2.68465, 2.69021, 2.68847, 2.68448], [2.67364, 2.67735, 2.67687, 2.67557, 2.66653], [2.66904, 2.65515, 2.66822, 2.66906, 2.66467], [2.65904, 2.64824, 2.64993, 2.65531, 2.66478], [2.65704, 2.6537, 2.66129, 2.65364, 2.66254], [2.6576, 2.65095, 2.66091, 2.64809, 2.65725], [2.65514, 2.64476, 2.65431, 2.64313, 2.65229], [2.64921, 2.65115, 2.65201, 2.65414, 2.65121]] },
    { R: 2, c: 'r2', mup: 2.62564,
      mean: [2.64565, 2.62874, 2.61616, 2.60707, 2.60554, 2.60609, 2.60478, 2.60775],
      se: [0.0013, 0.0017, 0.00265, 0.00154, 0.00227, 0.00172, 0.0011, 0.00268],
      seeds: [[2.64799, 2.6412, 2.64496, 2.64853, 2.64558], [2.62492, 2.63287, 2.62965, 2.63162, 2.62466], [2.62163, 2.60861, 2.62269, 2.61324, 2.61461], [2.61227, 2.60317, 2.60582, 2.60834, 2.60578], [2.61387, 2.60231, 2.60459, 2.60084, 2.60612], [2.61064, 2.60198, 2.60513, 2.60316, 2.60955], [2.60733, 2.60088, 2.60517, 2.60424, 2.60626], [2.61558, 2.61039, 2.6063, 2.59919, 2.60728]] },
    { R: 4, c: 'r4', mup: 2.58707,
      mean: [2.61127, 2.59235, 2.57898, 2.57486, 2.57309, 2.56882, 2.56796, 2.57145],
      se: [0.0019, 0.00194, 0.00118, 0.00161, 0.00216, 0.00041, 0.00096, 0.00221],
      seeds: [[2.61844, 2.60979, 2.61102, 2.60987, 2.60722], [2.5962, 2.59458, 2.59423, 2.59156, 2.58517], [2.57971, 2.5749, 2.58129, 2.58105, 2.57794], [2.57918, 2.57658, 2.57192, 2.57037, 2.57624], [2.57836, 2.56749, 2.57785, 2.57186, 2.56987], [2.57016, 2.56802, 2.56793, 2.56916, 2.56883], [2.57067, 2.5691, 2.56508, 2.56811, 2.56683], [2.57553, 2.57283, 2.5669, 2.56558, 2.57639]] },
    { R: 8, c: 'r8', mup: 2.56615,
      mean: [2.5946, 2.57747, 2.56303, 2.55784, 2.55421, 2.55011, 2.54806, 2.5551],
      se: [0.00126, 0.00241, 0.00302, 0.00218, 0.00073, 0.00058, 0.00109, 0.00221],
      seeds: [[2.59754, 2.59351, 2.59033, 2.5963, 2.59531], [2.58345, 2.58227, 2.5773, 2.57299, 2.57135], [2.57132, 2.55994, 2.55982, 2.56879, 2.55526], [2.56268, 2.54973, 2.55996, 2.55804, 2.55881], [2.55433, 2.5523, 2.5567, 2.55344, 2.55429], [2.55067, 2.54787, 2.55013, 2.55111, 2.55076], [2.55093, 2.54512, 2.54616, 2.54826, 2.54982], [2.55896, 2.55336, 2.55274, 2.56135, 2.54911]] }
  ];
  var lrHi = 'all';
  function drawLR() {
    var host = byId('chart-lr');
    if (!host) return;
    var W = chartW(host), narrow = W < 560, H = narrow ? 400 : 452, L = T[lang()];
    var m = narrow ? { l: 38, r: 40, t: 48, b: 46 } : { l: 54, r: 92, t: 30, b: 46 };
    var x1 = W - m.r, y1 = H - m.b, lo = Math.log(narrow ? 0.00128 : 0.00145), hi = Math.log(0.0245), ya = 2.538, yb = 2.702;
    function X(v) { return m.l + (Math.log(v) - lo) / (hi - lo) * (x1 - m.l); }
    function Y(v) { return y1 - (v - ya) / (yb - ya) * (y1 - m.t); }
    var svg = svgIn(host, W, H, L.lrAria);
    var ax = S('g', { class: 'ax' }, svg), v;
    for (v = 2.54; v < 2.701; v += 0.02) {
      S('line', { x1: m.l, x2: x1, y1: Y(v), y2: Y(v), class: 'gridline' }, svg);
      S('text', { x: m.l - 8, y: Y(v) + 3.5, 'text-anchor': 'end' }, ax, v.toFixed(2));
    }
    S('line', { x1: m.l, x2: x1, y1: y1, y2: y1 }, ax);
    LR.forEach(function (lr) {
      S('line', { x1: X(lr), x2: X(lr), y1: y1, y2: y1 + 4 }, ax);
      S('text', { x: X(lr), y: y1 + 16, 'text-anchor': 'middle' }, ax, String(+(lr * 1000).toFixed(1)));
    });
    S('text', { x: (m.l + x1) / 2, y: H - 8, 'text-anchor': 'middle', class: 'lbl' }, svg, L.lrX);
    yTitle(svg, L.lrY, narrow, (m.t + y1) / 2);
    /* the shared minimum */
    S('line', { x1: X(0.0133), x2: X(0.0133), y1: m.t - 4, y2: y1, class: 'st-axis', 'stroke-dasharray': '2 3' }, svg);
    keepIn(S('text', { x: X(0.0133), y: m.t - 10, 'text-anchor': 'middle', class: 'lbl-ink2' }, svg, '0.0133 · ' + L.lrBest), 0, W - 2);

    var labels = [], groups = [];
    SWEEP.forEach(function (s, k) {
      var g = S('g', { class: 'series' + (lrHi !== 'all' && +lrHi !== k ? ' dim' : '') }, svg);
      groups.push(g);
      S('line', { x1: m.l, x2: x1, y1: Y(s.mup), y2: Y(s.mup), class: 'st-' + s.c, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, g);
      s.seeds.forEach(function (row, j) {
        row.forEach(function (val) { S('circle', { cx: X(LR[j]), cy: Y(val), r: 1.9, class: 'fl-' + s.c, opacity: 0.38 }, g); });
      });
      s.mean.forEach(function (mu, j) {
        var x = X(LR[j]);
        S('path', { d: 'M' + x + ' ' + Y(mu - s.se[j]) + 'V' + Y(mu + s.se[j]) + 'M' + (x - 3) + ' ' + Y(mu - s.se[j]) + 'h6M' + (x - 3) + ' ' + Y(mu + s.se[j]) + 'h6', fill: 'none', class: 'st-' + s.c, 'stroke-width': 1.2 }, g);
      });
      S('path', { d: s.mean.map(function (mu, j) { return (j ? 'L' : 'M') + X(LR[j]).toFixed(1) + ' ' + Y(mu).toFixed(1); }).join(''), fill: 'none', class: 'st-' + s.c, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, g);
      var best = s.mean.indexOf(Math.min.apply(null, s.mean));
      s.mean.forEach(function (mu, j) {
        if (j === best) S('circle', { cx: X(LR[j]), cy: Y(mu), r: 5.2, class: 'fl-' + s.c + ' st-bg', 'stroke-width': 1.5 }, g);
        else S('circle', { cx: X(LR[j]), cy: Y(mu), r: 2.6, class: 'fl-bg st-' + s.c, 'stroke-width': 1.4 }, g);
      });
      S('text', { x: X(LR[0]) - 10, y: Y(s.mean[0]) + 4, 'text-anchor': 'end', class: 'lbl-ink fl-' + s.c }, g, 'R = ' + s.R);
      labels.push({ y: Y(s.mup), g: g, text: (narrow ? '' : L.mup + ' ') + s.mup.toFixed(3) });
    });
    spread(labels, 13).forEach(function (l) { S('text', { x: x1 + 6, y: l.y + 3.6, class: 'lbl' }, l.g, l.text); });

    /* hover: nearest learning rate */
    var guide = S('line', { y1: m.t, y2: y1, class: 'st-ink', 'stroke-width': 1, opacity: 0 }, svg);
    var hit = S('rect', { x: m.l, y: m.t, width: x1 - m.l, height: y1 - m.t, class: 'hit' }, svg);
    function move(ev) {
      var px = vbX(svg, ev, W), j = 0, best = 1e9;
      LR.forEach(function (lr, q) { var dd = Math.abs(X(lr) - px); if (dd < best) { best = dd; j = q; } });
      guide.setAttribute('x1', X(LR[j])); guide.setAttribute('x2', X(LR[j])); guide.setAttribute('opacity', 0.35);
      var h = '<b>' + L.lrTip + LR[j] + '</b>';
      SWEEP.forEach(function (s, k) {
        var on = lrHi === 'all' || +lrHi === k;
        h += '<br>' + (on ? '' : '<span style="opacity:.45">') + dot('--' + s.c) + 'R = ' + s.R + ' ' + s.mean[j].toFixed(4) + ' ± ' + s.se[j].toFixed(4) + (on ? '' : '</span>');
      });
      showTip(h, ev);
    }
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', function () { guide.setAttribute('opacity', 0); hideTip(); });
  }
  seg('lr-R', function (b) { lrHi = b.getAttribute('data-v'); drawLR(); });
  register(drawLR);

  /* ------------------------------------------------- 3. cost of sharing */
  /* loo: the labels printed in the paper's figure; naive: read off the vector figure. */
  var SHARE = [
    { naive: -0.2581, loo: -1.3529, label: '−1.35%', fewer: '34.6%' },
    { naive: 0.6976, loo: -0.7874, label: '−0.79%', fewer: '45.0%' },
    { naive: 0.1236, loo: 0.2073, label: '+0.21%', fewer: '36.0%' },
    { naive: 3.0892, loo: 1.5311, label: '+1.53%', fewer: '44.5%' }
  ];
  function drawShare() {
    var host = byId('chart-share');
    if (!host) return;
    /* narrow: the task name and its parameter saving move to a line above each dumbbell */
    var W = chartW(host), narrow = W < 560, L = T[lang()], rowH = narrow ? 62 : 53;
    var m = narrow ? { l: 14, r: 14, t: 34, b: 44 } : { l: 168, r: 104, t: 44, b: 44 }, H = m.t + rowH * 4 + m.b;
    var x1 = W - m.r, a = -2, b = 3.6;
    function X(v) { return m.l + (v - a) / (b - a) * (x1 - m.l); }
    var svg = svgIn(host, W, H, L.shareAria), ax = S('g', { class: 'ax' }, svg), yB = m.t + rowH * 4;
    /* narrow: the vertical rules skip the label line of each row */
    var bands = narrow ? SHARE.map(function (d, i) { return [m.t + rowH * i + 28, m.t + rowH * (i + 1) - 6]; }) : [[m.t, yB]];
    [-2, -1, 0, 1, 2, 3].forEach(function (v) {
      if (v) bands.forEach(function (q) { S('line', { x1: X(v), x2: X(v), y1: q[0], y2: q[1], class: 'gridline' }, svg); });
      S('text', { x: X(v), y: yB + 16, 'text-anchor': 'middle' }, ax, (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%');
    });
    bands.forEach(function (q) { S('line', { x1: X(0), x2: X(0), y1: narrow ? q[0] : q[0] - 6, y2: q[1], class: 'st-dense', 'stroke-width': 2 }, svg); });
    S('text', { x: X(0) - 10, y: m.t - 14, 'text-anchor': 'end', class: 'lbl' }, svg, L.shareLower);
    S('text', { x: X(0) + 10, y: m.t - 14, class: 'lbl' }, svg, L.shareHigher);
    if (!narrow) S('text', { x: W - 4, y: m.t - 14, 'text-anchor': 'end', class: 'lbl-cap' }, svg, L.fewer.toUpperCase());
    S('text', { x: (m.l + x1) / 2, y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, svg, L.shareX);
    SHARE.forEach(function (d, i) {
      var y0 = m.t + rowH * i, y = y0 + (narrow ? 42 : rowH / 2), task = L.tasks[i], left = d.loo < d.naive;
      if (i) S('line', { x1: 0, x2: W, y1: y0, y2: y0, class: 'gridline' }, svg);
      if (narrow) {
        var name = S('text', { x: 2, y: y0 + 19 }, svg);
        S('tspan', { class: 'lbl-ink' }, name, task[0]);
        S('tspan', { class: 'lbl', dx: 7 }, name, task[1]);
        S('text', { x: W - 2, y: y0 + 19, 'text-anchor': 'end', class: 'lbl-ink2' }, svg, L.fewerRow(d.fewer));
      } else {
        S('text', { x: 4, y: y - 2, class: 'lbl-ink' }, svg, task[0]);
        S('text', { x: 4, y: y + 13, class: 'lbl' }, svg, task[1]);
        S('text', { x: W - 4, y: y + 4, 'text-anchor': 'end', class: 'lbl-ink' }, svg, d.fewer);
      }
      S('line', { x1: X(d.naive), x2: X(d.loo), y1: y, y2: y, class: 'st-axis', 'stroke-width': 2 }, svg);
      S('circle', { cx: X(d.naive), cy: y, r: 6.5, class: 'fl-naive' }, svg);
      S('circle', { cx: X(d.loo), cy: y, r: 5.5, class: 'fl-loop st-bg', 'stroke-width': 1.5 }, svg);
      keepIn(S('text', { x: X(d.loo) + (left ? -12 : 12), y: y + 4, 'text-anchor': left ? 'end' : 'start', class: 'lbl-ink fl-loop' }, svg, d.label), 0, W);
      var hit = S('rect', { x: 0, y: y0, width: W, height: rowH, class: 'hit' }, svg);
      function move(ev) {
        showTip('<b>' + task[0] + '</b> · ' + task[1] + '<br>' + dot('--c-loop') + 'Loo-P ' + d.label +
          '<br>' + dot('--c-naive') + L.naive + ' ≈ ' + signed(d.naive, 2) + '%<br>' + L.fewerLong(d.fewer), ev);
      }
      hit.addEventListener('pointermove', move);
      hit.addEventListener('pointerdown', move);
      hit.addEventListener('pointerleave', hideTip);
    });
  }
  register(drawShare);

  /* --------------------------------------------- 4. residual coefficients */
  var coefR = 4;
  function coefVals() {
    var rho = +byId('coef-rho').value, beta = +byId('coef-beta').value, v = [];
    var wf = Math.sqrt(2 / (1 + rho * rho)), wa = rho * wf;
    for (var r = 0; r < coefR; r++) v.push(1 + beta * Math.cos(Math.PI * (r + 0.5) / coefR));
    return { rho: rho, beta: beta, wa: wa, wf: wf, v: v };
  }
  function drawCoef() {
    var host = byId('chart-coef');
    if (!host || !byId('coef-rho') || !byId('coef-beta')) return;
    var W = chartW(host), narrow = W < 560, H = 300, L = T[lang()], c = coefVals();
    var m = narrow ? { l: 34, r: 6, t: 28, b: 34 } : { l: 46, r: 84, t: 14, b: 34 };
    var x1 = W - m.r, y1 = H - m.b, top = 2.6;
    function Y(v) { return y1 - v / top * (y1 - m.t); }
    var svg = svgIn(host, W, H, L.coefAria), ax = S('g', { class: 'ax' }, svg);
    [0, 0.5, 1, 1.5, 2, 2.5].forEach(function (v) {
      if (v) S('line', { x1: m.l, x2: x1, y1: Y(v), y2: Y(v), class: 'gridline' }, svg);
      S('text', { x: m.l - 8, y: Y(v) + 3.5, 'text-anchor': 'end' }, ax, v.toFixed(1));
    });
    yTitle(svg, L.coefY, narrow, (m.t + y1) / 2);
    var band = (x1 - m.l) / coefR, bw = Math.min(44, band * 0.36), small = coefR > 4, vals = [];
    c.v.forEach(function (v, r) {
      var cx = m.l + band * (r + 0.5);
      [[c.wa * v, 'fl-loop', -1], [c.wf * v, 'fl-naive', 1]].forEach(function (b) {
        var bx = cx + (b[2] < 0 ? -bw - 1.5 : 1.5), by = Y(b[0]);
        S('rect', { x: bx, y: by, width: bw, height: Math.max(0, y1 - by), rx: 2, class: b[1] }, svg);
        vals.push([bx + bw / 2, by - 5, b[0].toFixed(2)]);
      });
      S('text', { x: cx, y: y1 + 16, 'text-anchor': 'middle' }, ax, band < 52 ? String(r + 1) : L.visit(r + 1));
    });
    S('line', { x1: m.l, x2: x1, y1: y1, y2: y1 }, ax);
    S('line', { x1: m.l, x2: narrow ? x1 : x1 + 6, y1: Y(1), y2: Y(1), class: 'st-ink', 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, svg);
    /* a narrow chart leaves the dashed line to the sub-caption, and bars too thin for a number to the readout */
    if (!narrow) S('text', { x: x1 + 10, y: Y(1) + 3.5, class: 'lbl' }, svg, L.unit);
    if (bw >= 21) vals.forEach(function (q) { S('text', { x: q[0], y: q[1], 'text-anchor': 'middle', class: 'lbl-ink2 halo', 'font-size': small ? 9.5 : null }, svg, q[2]); });
    var out = byId('read-coef');
    if (out) out.innerHTML = L.coefRead(c.wa.toFixed(3), c.wf.toFixed(3), c.v.map(function (x) { return x.toFixed(2); }).join(', '),
      (c.v.reduce(function (s, x) { return s + x * x; }, 0) / c.v.length).toFixed(3));
  }
  function syncCoef() {
    var rho = +byId('coef-rho').value, beta = +byId('coef-beta').value;
    byId('coef-rho-out').textContent = rho.toFixed(1);
    byId('coef-beta-out').textContent = num(beta, 1);
    $$('#coef-preset button').forEach(function (b) {
      var on = Math.abs(+b.getAttribute('data-rho') - rho) < 1e-6 && Math.abs(+b.getAttribute('data-beta') - beta) < 1e-6;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    drawCoef();
  }
  if (byId('coef-rho') && byId('coef-beta')) {
    seg('coef-preset', function (b) {
      byId('coef-rho').value = b.getAttribute('data-rho');
      byId('coef-beta').value = b.getAttribute('data-beta');
      syncCoef();
    });
    seg('coef-R', function (b) { coefR = +b.getAttribute('data-v'); drawCoef(); });
    byId('coef-rho').addEventListener('input', syncCoef);
    byId('coef-beta').addEventListener('input', syncCoef);
    syncCoef();
    redraws.push(drawCoef);
  }

  /* ------------------------------------------------ 5. scalar toy, D / eta^2 */
  var alphaR = 4, alphaEta = 0.1;
  function toyD(Ld, R, eta, alpha) {
    var N = R * Ld;
    return N * Math.log1p(eta * eta * Math.pow(Ld, alpha - 1) / (N + 2 * eta)) / (eta * eta);
  }
  function drawAlpha() {
    var host = byId('chart-alpha');
    if (!host) return;
    var W = chartW(host), narrow = W < 560, H = 340, L = T[lang()];
    var m = narrow ? { l: 40, r: 46, t: 30, b: 46 } : { l: 54, r: 74, t: 16, b: 46 };
    var x1 = W - m.r, y1 = H - m.b, ya = Math.log(0.022), yb = Math.log(1.45);
    function X(k) { return m.l + 14 + k / 10 * (x1 - m.l - 28); }
    function Y(v) { return y1 - (Math.log(v) - ya) / (yb - ya) * (y1 - m.t); }
    var svg = svgIn(host, W, H, L.alphaAria), ax = S('g', { class: 'ax' }, svg), k;
    [[1, '1'], [0.5, '0.5'], [0.25, '0.25'], [0.125, '0.125'], [0.0625, '0.063'], [0.03125, '0.031']].forEach(function (tk) {
      S('line', { x1: m.l, x2: x1, y1: Y(tk[0]), y2: Y(tk[0]), class: 'gridline' }, svg);
      S('text', { x: m.l - 8, y: Y(tk[0]) + 3.5, 'text-anchor': 'end' }, ax, tk[1]);
    });
    S('line', { x1: m.l, x2: x1, y1: y1, y2: y1 }, ax);
    for (k = 0; k <= 10; k++) {
      S('line', { x1: X(k), x2: X(k), y1: y1, y2: y1 + 4 }, ax);
      if (!narrow || k % 2 === 0) S('text', { x: X(k), y: y1 + 16, 'text-anchor': 'middle' }, ax, String(Math.pow(2, k)));
    }
    S('text', { x: (m.l + x1) / 2, y: H - 8, 'text-anchor': 'middle', class: 'lbl' }, svg, L.alphaX);
    yTitle(svg, L.alphaY, narrow, (m.t + y1) / 2);
    var series = [{ a: 1, c: 'loop', name: 'α = 1' }, { a: 0.5, c: 'naive', name: 'α = ½' }];
    series.forEach(function (s) {
      var pts = [], asym = [];
      for (k = 0; k <= 10; k++) {
        pts.push([X(k), Y(toyD(Math.pow(2, k), alphaR, alphaEta, s.a))]);
        asym.push([X(k), Y(Math.pow(Math.pow(2, k), s.a - 1))]);
      }
      function path(p) { return p.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(''); }
      S('path', { d: path(asym), fill: 'none', class: 'st-' + s.c, 'stroke-width': 1.1, 'stroke-dasharray': '2 4', opacity: 0.75 }, svg);
      S('path', { d: path(pts), fill: 'none', class: 'st-' + s.c, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, svg);
      pts.forEach(function (q) { S('circle', { cx: q[0], cy: q[1], r: 3, class: 'fl-' + s.c + ' st-bg', 'stroke-width': 1.2 }, svg); });
      S('text', { x: x1 + 6, y: pts[10][1] + 4, class: 'lbl-ink fl-' + s.c }, svg, s.name);
    });
    S('text', { x: m.l + 12, y: y1 - 12, class: 'lbl' }, svg, L.asym);
    var guide = S('line', { y1: m.t, y2: y1, class: 'st-ink', 'stroke-width': 1, opacity: 0 }, svg);
    var hit = S('rect', { x: m.l, y: m.t, width: x1 - m.l, height: y1 - m.t, class: 'hit' }, svg);
    function move(ev) {
      var px = vbX(svg, ev, W), j = Math.max(0, Math.min(10, Math.round((px - m.l - 14) / (x1 - m.l - 28) * 10)));
      var Ld = Math.pow(2, j);
      guide.setAttribute('x1', X(j)); guide.setAttribute('x2', X(j)); guide.setAttribute('opacity', 0.35);
      showTip('<b>L = ' + Ld + '</b> · R = ' + alphaR + ', η = ' + alphaEta +
        '<br>' + dot('--c-loop') + 'α = 1 ' + toyD(Ld, alphaR, alphaEta, 1).toFixed(4) +
        '<br>' + dot('--c-naive') + 'α = ½ ' + toyD(Ld, alphaR, alphaEta, 0.5).toFixed(4), ev);
    }
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', function () { guide.setAttribute('opacity', 0); hideTip(); });
    var out = byId('read-alpha');
    if (out) out.innerHTML = L.alphaRead(alphaR, alphaEta, toyD(1024, alphaR, alphaEta, 1).toFixed(5), toyD(1024, alphaR, alphaEta, 0.5).toFixed(5));
  }
  seg('alpha-R', function (b) { alphaR = +b.getAttribute('data-v'); drawAlpha(); });
  seg('alpha-eta', function (b) { alphaEta = +b.getAttribute('data-v'); drawAlpha(); });
  register(drawAlpha);

  /* Charts are sized in CSS pixels, so a change in column width means a redraw. */
  var chartHosts = $$('.chart'), widthsKey = '', sizeQueued = false;
  function widths() { return chartHosts.map(chartW).join(','); }
  function redrawAll() { widthsKey = widths(); hideTip(); redraws.forEach(function (f) { f(); }); }
  function onSize() {
    if (sizeQueued) return;
    sizeQueued = true;
    requestAnimationFrame(function () { sizeQueued = false; if (widths() !== widthsKey) redrawAll(); });
  }
  widthsKey = widths();
  window.addEventListener('resize', onSize);
  window.addEventListener('load', onSize);
  /* label positions are measured, so measure again once the web fonts are in */
  if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) doc.fonts.ready.then(redrawAll);
  /* the font stylesheet is not render-blocking, so its faces can arrive after fonts.ready */
  if (doc.fonts && doc.fonts.addEventListener) doc.fonts.addEventListener('loadingdone', redrawAll);

  /* ---------------------------------------------------- language and theme */
  function readTime() {
    var out = byId('read-time'), main = $('main');
    if (!out || !main) return;
    var c = main.cloneNode(true), other = lang() === 'zh' ? 'en' : 'zh';
    $$('[lang="' + other + '"], .tex, svg, noscript, video, table, .controls, .readout, .refs, .cite', c)
      .forEach(function (n) { n.remove(); });
    var txt = c.textContent || '';
    var cjk = (txt.match(/[一-鿿]/g) || []).length;
    var words = (txt.replace(/[一-鿿]/g, ' ').match(/[A-Za-z0-9][A-Za-z0-9.%–-]*/g) || []).length;
    var mins = (lang() === 'zh' ? cjk / 450 + words / 265 : words / 265) + $$('figure', main).length * 0.2;
    out.textContent = t('read')(Math.max(1, Math.round(mins)));
  }

  function curTheme() {
    var a = root.getAttribute('data-theme');
    if (a === 'dark' || a === 'light') return a;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function themeLabel() {
    var b = byId('theme');
    if (!b) return;
    var dark = curTheme() === 'dark';
    b.textContent = dark ? t('light') : t('dark');
    b.setAttribute('aria-label', dark ? t('toLight') : t('toDark'));
  }
  function setLang(l) {
    root.setAttribute('data-lang', l);
    root.lang = l === 'zh' ? 'zh-Hans' : 'en';
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === l ? 'true' : 'false'); });
    redrawAll();
    themeLabel();
    readTime();
    spy();
  }
  function initToggles() {
    $$('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang() ? 'true' : 'false');
      b.addEventListener('click', function () {
        var l = b.getAttribute('data-lang');
        store('loop-lang', l);
        setLang(l);
      });
    });
    var th = byId('theme');
    if (th) th.addEventListener('click', function () {
      var next = curTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store('loop-theme', next);
      themeLabel();
    });
    themeLabel();
  }

  /* ------------------------------------------------------------------ maths */
  /* A browser may break the line between a formula and the comma after it. Short formulas are
     wrapped, with the punctuation that touches them, in a span that cannot break. */
  function glue(e) {
    var next = e.nextSibling, prev = e.previousSibling, pre = '', post = '', mm;
    if (next && next.nodeType === 3 && (mm = /^[,.;:!?)，。、；：！？）]+/.exec(next.nodeValue))) {
      post = mm[0];
      next.nodeValue = next.nodeValue.slice(post.length);
    }
    if (prev && prev.nodeType === 3 && (mm = /[(（]+$/.exec(prev.nodeValue))) {
      pre = mm[0];
      prev.nodeValue = prev.nodeValue.slice(0, -pre.length);
    }
    var w = doc.createElement('span');
    w.className = 'nb';
    e.parentNode.insertBefore(w, e);
    if (pre) w.appendChild(doc.createTextNode(pre));
    w.appendChild(e);
    if (post) w.appendChild(doc.createTextNode(post));
  }
  /* model names never break at their hyphen */
  function glueNames() {
    var re = /Loop-μP|Loo-P|E-RayZer/g, walker = doc.createTreeWalker($('main'), NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) {
      re.lastIndex = 0;
      if (re.test(n.nodeValue) && !n.parentNode.closest('svg, pre, code, script, style, .tex, .nb')) nodes.push(n);
    }
    nodes.forEach(function (node) {
      var frag = doc.createDocumentFragment(), text = node.nodeValue, last = 0, m, w;
      re.lastIndex = 0;
      while ((m = re.exec(text))) {
        if (m.index > last) frag.appendChild(doc.createTextNode(text.slice(last, m.index)));
        w = doc.createElement('span');
        w.className = 'nb';
        w.textContent = m[0];
        frag.appendChild(w);
        last = m.index + m[0].length;
      }
      if (last < text.length) frag.appendChild(doc.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }
  function renderMath() {
    if (!window.katex) return;
    $$('.tex').forEach(function (e) {
      var src = e.textContent, display = e.classList.contains('display');
      try {
        window.katex.render(src, e, { displayMode: display, throwOnError: false });
      } catch (err) { e.textContent = src; return; }
      /* longer formulas keep KaTeX's own break points */
      if (!display && $$('.base', e).length <= 3) glue(e);
    });
  }

  /* ---------------------------------------------------------- contents rail */
  var side = byId('side-toc'), tocLinks = [], tocHeads = [], wides = [], spyQueued = false;
  function buildToc() {
    var src = $('#toc ol');
    if (!src || !side) return;
    $$('a', src).forEach(function (a) {
      var h = byId((a.getAttribute('href') || '').slice(1));
      if (!h) return;
      tocLinks.push(side.appendChild(a.cloneNode(true)));
      tocHeads.push(h);
    });
    wides = $$('figure.xwide .scroll');
    window.addEventListener('scroll', queueSpy, { passive: true });
    window.addEventListener('resize', queueSpy);
    spy();
  }
  function queueSpy() {
    if (spyQueued) return;
    spyQueued = true;
    requestAnimationFrame(function () { spyQueued = false; spy(); });
  }
  function spy() {
    if (!side || !tocLinks.length) return;
    var cur = -1, i;
    for (i = 0; i < tocHeads.length; i++) if (tocHeads[i].getBoundingClientRect().top <= 140) cur = i;
    tocLinks.forEach(function (a, j) { a.classList.toggle('on', j === cur); });
    var marker = $('.toc-marker', side);
    if (marker) {
      marker.style.opacity = cur < 0 ? 0 : 1;
      if (cur >= 0) marker.style.setProperty('--y', (tocLinks[cur].offsetTop + tocLinks[cur].offsetHeight / 2 - 2) + 'px');
    }
    var r = side.getBoundingClientRect(), covered = false;
    if (r.width) wides.forEach(function (w) {
      var b = w.getBoundingClientRect();
      if (b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top) covered = true;
    });
    side.classList.toggle('covered', covered);
  }

  /* ------------------------------------------------------------------ video */
  function initVideo() {
    var v = byId('teaser');
    if (!v || !('IntersectionObserver' in window)) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var byUs = false, userPaused = false;
    v.addEventListener('pause', function () { if (!byUs) userPaused = true; byUs = false; });
    v.addEventListener('play', function () { userPaused = false; });
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.intersectionRatio >= 0.5) {
          if (!userPaused && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else if (!v.paused) { byUs = true; v.pause(); }
      });
    }, { threshold: [0, 0.5, 1] }).observe(v);
  }

  /* Print with every appendix open, then restore. */
  window.addEventListener('beforeprint', function () {
    $$('details:not([open])').forEach(function (d) { d.open = true; d.setAttribute('data-print-open', ''); });
  });
  window.addEventListener('afterprint', function () {
    $$('details[data-print-open]').forEach(function (d) { d.open = false; d.removeAttribute('data-print-open'); });
  });

  readTime();
  glueNames();
  renderMath();
  initToggles();
  buildToc();
  initVideo();
})();
