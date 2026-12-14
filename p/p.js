/* Product page: order draft + live preview on the product photo.
   Same wording, same number and the same confirmation line as the store page.
   Nothing leaves the page until the buyer opens WhatsApp. */
(function () {
  'use strict';
  var data = JSON.parse(document.body.getAttribute('data-product') || '{}');
  var box = document.getElementById('fields');
  var wa = document.getElementById('wa');
  if (!box || !wa) return;

  var base = 'https://wa.me/201559110289?text=';
  var garment = data.kind === 'garment';
  var colours = ['أبيض', 'أزرق', 'أسود', 'رمادي', 'أحمر غامق', 'زيتوني'];
  var places = data.garment === 'hoodie' ? ['الصدر', 'الضهر'] : ['قدام', 'الضهر'];
  var fields = {};

  function add(key, label, values, opts) {
    opts = opts || {};
    var wrap = document.createElement('label');
    if (opts.wide) wrap.className = 'wide';
    wrap.appendChild(document.createTextNode(label));
    var el = document.createElement(values ? 'select' : 'input');
    el.id = 'f-' + key;
    if (values) {
      values.forEach(function (v) { el.add(new Option(v || 'اختار', v)); });
    } else if (key === 'qty') {
      el.type = 'number'; el.min = '1'; el.step = '1'; el.inputMode = 'numeric'; el.required = true;
      el.value = '1';
    } else {
      el.maxLength = 60;
      el.placeholder = opts.placeholder || '';
    }
    fields[key] = el;
    wrap.appendChild(el);
    box.appendChild(wrap);
  }

  add('size', 'المقاس', null, { placeholder: garment ? 'مثال: L' : 'لو ينطبق' });
  if (garment) add('colour', 'لون المنتج', [''].concat(colours));
  else add('colour', 'لون المنتج', null, { placeholder: 'لو ينطبق' });
  if (garment) add('place', 'مكان الطباعة أو الحفر', [''].concat(places, ['مكان تاني نتفق عليه']));
  else add('place', 'مكان الطباعة أو الحفر', null, { placeholder: data.place || 'لو ينطبق' });
  add('qty', 'الكمية');
  add('method', 'طريقة الاستلام', ['', 'توصيل', 'استلام من الورشة'], { wide: true });

  function value(key) {
    var el = fields[key];
    return String((el && el.value) || '').replace(/\s+/g, ' ').trim();
  }

  /* ---------- live preview ---------- */
  var pv = data.preview || null;
  var preview = null;

  function homography(q, w, h) {
    var x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1],
        x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1];
    var dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
    var dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    var a, b, c, d, e, f, g, k;
    if (Math.abs(dx3) < 1e-7 && Math.abs(dy3) < 1e-7) {
      a = x1 - x0; b = x3 - x0; c = x0;
      d = y1 - y0; e = y3 - y0; f = y0; g = 0; k = 0;
    } else {
      var den = dx1 * dy2 - dx2 * dy1;
      if (!den) return null;
      g = (dx3 * dy2 - dx2 * dy3) / den;
      k = (dx1 * dy3 - dx3 * dy1) / den;
      a = x1 - x0 + g * x1; b = x3 - x0 + k * x3; c = x0;
      d = y1 - y0 + g * y1; e = y3 - y0 + k * y3; f = y0;
    }
    return [a / w, b / h, c, d / w, e / h, f, g / w, k / h, 1];
  }

  function buildPreview() {
    var host = document.createElement('section');
    host.className = 'pv';
    host.innerHTML =
      '<h2>شوف الاسم أو تصميمك عليه</h2>' +
      '<div class="pv__tabs" role="tablist">' +
      '<button type="button" class="pv__tab on" data-mode="text" role="tab" aria-selected="true">اسم أو نص</button>' +
      '<button type="button" class="pv__tab" data-mode="img" role="tab" aria-selected="false">تصميم أو صورة</button>' +
      '</div>' +
      '<div class="pv__pane" id="pvTextPane">' +
      '<label class="pv__f" for="pvText"><span>الاسم أو النص</span>' +
      '<input id="pvText" type="text" maxlength="40" placeholder="اكتب الاسم هنا" autocomplete="off"></label>' +
      '<div class="pv__chips" id="pvStyles" role="group" aria-label="ستايل النص">' +
      '<button type="button" class="pv__chip on" data-st="kufi">كوفي</button>' +
      '<button type="button" class="pv__chip" data-st="naskh">نسخ</button>' +
      '<button type="button" class="pv__chip" data-st="reem">هندسي</button>' +
      '</div>' +
      '<div class="pv__row"><span>لون النص</span><div class="pv__inks" id="pvInks"></div></div>' +
      '<label class="pv__range"><span>حجم النص</span><input id="pvSize" type="range" min="55" max="140" value="100" step="5"></label>' +
      '</div>' +
      '<div class="pv__pane" id="pvImgPane" hidden>' +
      '<label class="pv__f" for="pvFile"><span>تصميمك أو صورتك</span>' +
      '<input id="pvFile" type="file" accept="image/*"></label>' +
      '<label class="pv__range"><span>حجم التصميم</span><input id="pvScale" type="range" min="30" max="150" value="100" step="5"></label>' +
      '</div>' +
      '<div class="pv__frame" id="pvFrame">' +
      '<img id="pvPhoto" src="../' + pv.src + '" alt="' + (data.name || '') + ' للمعاينة" decoding="async">' +
      '<div class="pv__plate" id="pvPlate"><div class="pv__layer" id="pvLayer"></div>' +
      '<img class="pv__up" id="pvUp" alt="" hidden></div>' +
      '</div>' +
      '<p class="pv__cap">معاينة تقريبية — الشكل النهائي بيتظبط معاك على واتساب</p>' +
      (garment
        ? '<p class="pv__note">لون المنتج ومكان الطباعة اختيارات للطلب. الصورة للمعاينة على نموذج ثابت.</p>'
        : '<p class="pv__note">الصورة للمعاينة على نموذج ثابت، والشكل النهائي بيتظبط معاك على واتساب.</p>');
    var order = document.querySelector('.order');
    order.parentNode.insertBefore(host, order);

    var st = {
      kufi: { n: 'كوفي', f: "'Noto Kufi Arabic',sans-serif", w: 700 },
      naskh: { n: 'نسخ', f: "'Amiri',serif", w: 700 },
      reem: { n: 'هندسي', f: "'Reem Kufi',sans-serif", w: 600 }
    };
    var inks = [];
    [{ c: pv.ink, n: 'لون المنتج' }, { c: '#f2eee2', n: 'أوف وايت' },
      { c: '#1b1b1b', n: 'أسود' }, { c: '#d8a72a', n: 'ذهبي' }].forEach(function (ink) {
      if (!inks.some(function (x) { return x.c.toLowerCase() === ink.c.toLowerCase(); })) inks.push(ink);
    });
    var state = { mode: 'text', style: 'kufi', ink: pv.ink, inkName: 'الافتراضي', upW: 0, upH: 0, upName: '' };
    var frame = document.getElementById('pvFrame');
    var photo = document.getElementById('pvPhoto');
    var plate = document.getElementById('pvPlate');
    var layer = document.getElementById('pvLayer');
    var up = document.getElementById('pvUp');
    var textEl = document.getElementById('pvText');
    var sizeEl = document.getElementById('pvSize');
    var scaleEl = document.getElementById('pvScale');
    var fileEl = document.getElementById('pvFile');
    var fontsLoaded = false;

    function loadFonts() {
      if (fontsLoaded) return;
      fontsLoaded = true;
      var style = document.createElement('style');
      style.textContent =
        "@font-face{font-family:'Amiri';font-style:normal;font-weight:700;font-display:swap;src:url('../f-amiri-arabic.woff2') format('woff2')}" +
        "@font-face{font-family:'Reem Kufi';font-style:normal;font-weight:600;font-display:swap;src:url('../f-reemkufi-arabic.woff2') format('woff2')}";
      document.head.appendChild(style);
      if (document.fonts) {
        document.fonts.load("700 20px 'Amiri'", 'الزوز');
        document.fonts.load("600 20px 'Reem Kufi'", 'الزوز');
        document.fonts.ready.then(render);
      }
    }

    function geom() {
      var w = frame.clientWidth, h = frame.clientHeight;
      if (!w || !h) return null;
      var q = pv.quad.map(function (p) { return [p[0] / 100 * w, p[1] / 100 * h]; });
      var pw = Math.sqrt(Math.pow(q[1][0] - q[0][0], 2) + Math.pow(q[1][1] - q[0][1], 2));
      var ph = Math.sqrt(Math.pow(q[3][0] - q[0][0], 2) + Math.pow(q[3][1] - q[0][1], 2));
      if (!pw || !ph) return null;
      var M = homography(q, pw, ph);
      if (!M) return null;
      plate.style.width = pw + 'px';
      plate.style.height = ph + 'px';
      plate.style.transform = 'matrix3d(' + [
        M[0], M[3], 0, M[6],
        M[1], M[4], 0, M[7],
        0, 0, 1, 0,
        M[2], M[5], 0, 1
      ].join(',') + ')';
      return { w: pw, h: ph };
    }

    function text() { return (textEl.value || '').replace(/\s+/g, ' ').trim(); }

    function fitText(g) {
      var fs = Math.max(6, (+sizeEl.value) / 100 * g.w * 0.34), guard = 0;
      layer.style.fontSize = fs + 'px';
      layer.style.whiteSpace = 'nowrap';
      while (layer.offsetWidth > g.w * 0.95 && fs > 7 && guard++ < 80) {
        fs -= 1;
        layer.style.fontSize = fs + 'px';
      }
      if (layer.offsetWidth > g.w * 0.95) {
        layer.style.whiteSpace = 'pre-wrap';
        while (layer.offsetHeight > g.h * 0.9 && fs > 7 && guard++ < 160) {
          fs -= 1;
          layer.style.fontSize = fs + 'px';
        }
      }
    }

    function fitImg(g) {
      if (!state.upW) return;
      var k = Math.min(g.w / state.upW, g.h / state.upH) * ((+scaleEl.value) / 100);
      up.style.width = Math.max(6, state.upW * k) + 'px';
      up.style.height = 'auto';
    }

    function centre(el) {
      el.style.left = '50%';
      el.style.top = '50%';
      el.style.transform = 'translate(-50%,-50%)';
    }

    function render() {
      if (!pv) return;
      var g = geom();
      if (!g) return;
      if (state.mode === 'text') {
        var S = st[state.style];
        layer.hidden = false;
        up.hidden = true;
        layer.style.fontFamily = S.f;
        layer.style.fontWeight = S.w;
        layer.style.color = state.ink;
        layer.textContent = text() || 'الزوز';
        fitText(g);
        centre(layer);
      } else {
        layer.hidden = true;
        up.hidden = !state.upW;
        if (state.upW) { fitImg(g); centre(up); }
      }
      update();
    }

    function previewLines() {
      var lines = [];
      if (state.mode === 'text' && text()) {
        lines.push('الاسم/النص: «' + text() + '»',
          'ستايل النص: ' + st[state.style].n + ' | لون النص: ' + state.inkName,
          'حجم النص: ' + sizeEl.value + '%',
          'هارفق صورة المعاينة في الشات.');
      } else if (state.mode === 'img' && state.upW) {
        lines.push('ملف التصميم: ' + state.upName,
          'حجم التصميم: ' + scaleEl.value + '%',
          'هارفق صورة المعاينة وملف التصميم في الشات.');
      } else {
        return [];
      }
      lines.push('معاينة: اتعملت على صفحة المنتج قبل الطلب.');
      return lines;
    }

    /* controls */
    host.querySelectorAll('.pv__tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        state.mode = tab.getAttribute('data-mode');
        host.querySelectorAll('.pv__tab').forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('on', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        document.getElementById('pvTextPane').hidden = state.mode !== 'text';
        document.getElementById('pvImgPane').hidden = state.mode !== 'img';
        render();
      });
    });
    host.querySelectorAll('.pv__chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.style = chip.getAttribute('data-st');
        host.querySelectorAll('.pv__chip').forEach(function (c) { c.classList.toggle('on', c === chip); });
        loadFonts();
        render();
      });
    });
    var inksBox = document.getElementById('pvInks');
    inks.forEach(function (ink, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pv__ink' + (i === 0 ? ' on' : '');
      b.style.background = ink.c;
      b.title = ink.n;
      b.setAttribute('aria-label', ink.n);
      b.addEventListener('click', function () {
        state.ink = ink.c;
        state.inkName = ink.n;
        inksBox.querySelectorAll('.pv__ink').forEach(function (x) { x.classList.toggle('on', x === b); });
        render();
      });
      inksBox.appendChild(b);
    });
    textEl.addEventListener('input', function () { loadFonts(); render(); });
    sizeEl.addEventListener('input', render);
    scaleEl.addEventListener('input', render);
    fileEl.addEventListener('change', function () {
      var f = fileEl.files && fileEl.files[0];
      if (!f) { state.upW = 0; state.upName = ''; render(); return; }
      var url = URL.createObjectURL(f);
      var probe = new Image();
      probe.onload = function () {
        state.upW = probe.naturalWidth;
        state.upH = probe.naturalHeight;
        state.upName = f.name;
        up.src = url;
        render();
      };
      probe.onerror = function () { state.upW = 0; state.upName = ''; render(); };
      probe.src = url;
    });
    photo.addEventListener('load', render);
    window.addEventListener('resize', render);

    preview = { lines: previewLines, render: render };
    if (photo.complete) render();
  }

  function draft() {
    var labels = [['size', 'المقاس'], ['colour', 'لون المنتج'], ['place', 'مكان الطباعة أو الحفر'],
      ['qty', 'الكمية'], ['method', 'طريقة الاستلام']];
    var lines = ['أهلاً، عايز أطلب:', 'المنتج: ' + (data.name || '')];
    labels.forEach(function (pair) {
      var v = value(pair[0]);
      if (v) lines.push(pair[1] + ': ' + v);
    });
    if (preview) lines = lines.concat(preview.lines());
    return base + encodeURIComponent(lines.join('\n') + '\n\n' + (data.confirm || ''));
  }

  function update() { wa.href = draft(); }
  box.addEventListener('input', update);
  box.addEventListener('change', update);
  wa.addEventListener('click', function (e) {
    var qty = fields.qty;
    if (qty && !qty.reportValidity()) { e.preventDefault(); return; }
    update();
  });

  if (pv) {
    try { buildPreview(); } catch (err) { preview = null; }
  } else {
    var note = document.createElement('p');
    note.className = 'pv__none';
    note.textContent = 'المعاينة المباشرة لسه مش متاحة على المنتج ده، بنجهزلك المعاينة على واتساب قبل التنفيذ.';
    var order = document.querySelector('.order');
    order.parentNode.insertBefore(note, order);
  }
  update();
})();
