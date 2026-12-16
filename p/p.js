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
  /* صور الألوان الحقيقية الموجودة في الريبو، لكل منتج على حدة. اللون اللي مالوش صورة بيخلي الصورة زي ما هي. */
  var COLOUR_IMG = {
    'hoodie-print': {
      'أسود': '../p-hoodie-black-mock.webp',
      'رمادي': '../p-hoodie-grey-mock.webp',
      'زيتوني': '../p-hoodie_color_olive.webp'
    },
    'tee-print': {
      'أسود': '../p-tee-black-mock.webp',
      'أبيض': '../p-tee-white-mock.webp'
    },
    'tee-group': {
      'أسود': '../p-tee-black-mock.webp',
      'أبيض': '../p-tee-white-mock.webp'
    }
  };
  var DEFAULT_HERO = null;
  function applyColourImage(name) {
    var map = COLOUR_IMG[data.slug];
    if (!map) return;
    var hero = document.querySelector('.gal__a');
    if (!hero) return;
    if (DEFAULT_HERO === null) DEFAULT_HERO = hero.getAttribute('src');
    var strip = document.querySelector('.gal__thumbs');
    var src = map[name];
    /* لون مالوش صورة حقيقية: نرجّع صورة المنتج الافتراضية بدل ما نعرض لون تاني */
    if (!src) {
      if (hero.getAttribute('src') !== DEFAULT_HERO) hero.src = DEFAULT_HERO;
      if (strip) strip.querySelectorAll('.gal__thumb').forEach(function (b, i) { b.classList.toggle('on', i === 0); });
      return;
    }
    if (hero.getAttribute('src') === src) return;
    hero.src = src;
    if (!strip) return;
    var on = null;
    strip.querySelectorAll('.gal__thumb').forEach(function (b) {
      var t = b.querySelector('img');
      var same = !!(t && t.getAttribute('src') === src);
      b.classList.toggle('on', same);
      if (same) on = b;
    });
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  var COLOUR_HEX = {
    'أبيض': '#f4f1ea', 'أزرق': '#2b5fa8', 'أسود': '#141414',
    'رمادي': '#9aa0a6', 'أحمر غامق': '#8a1f24', 'زيتوني': '#5c6b3a'
  };

  function fire(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function opt(cls) {
    var d = document.createElement('div');
    d.className = 'opt' + (cls ? ' ' + cls : '');
    box.appendChild(d);
    return d;
  }

  function label(wrap, text) {
    var d = document.createElement('div');
    d.className = 'opt__lab';
    var s = document.createElement('span');
    s.textContent = text;
    d.appendChild(s);
    wrap.appendChild(d);
    return d;
  }

  function hiddenSelect(id, values) {
    var s = document.createElement('select');
    s.id = id;
    s.className = 'sr-only';
    values.forEach(function (v) { s.add(new Option(v || 'اختار', v)); });
    return s;
  }

  function chipRow(host, values, onPick) {
    var row = document.createElement('div');
    row.className = 'chips';
    values.forEach(function (v) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = v;
      b.addEventListener('click', function () {
        row.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); });
        onPick(v, b);
      });
      row.appendChild(b);
    });
    host.appendChild(row);
    return row;
  }

  function textInput(id, placeholder) {
    var el = document.createElement('input');
    el.id = id;
    el.type = 'text';
    el.maxLength = 40;
    el.autocomplete = 'off';
    el.placeholder = placeholder;
    el.className = 'opt__input';
    return el;
  }

  /* المقاس + جدول المقاسات */
  var sizeWrap = opt('opt--wide');
  var sizeLab = label(sizeWrap, 'المقاس');
  var chartLink = document.createElement('a');
  chartLink.href = '#';
  chartLink.className = 'opt__link';
  chartLink.id = 'sizeChart';
  chartLink.textContent = data.slug === 'tee-print' ? 'دليل المقاسات' : 'جدول المقاسات';
  sizeLab.appendChild(chartLink);

  var sizeEl = textInput('f-size', garment ? 'مثال: L' : 'لو ينطبق');
  fields.size = sizeEl;
  if (garment) {
    var sizeOptions = data.slug === 'tee-print'
      ? ['M', 'L', 'XL', 'XXL', 'مقاس معين']
      : ['صغير', 'وسط', 'كبير', 'مقاس معين'];
    var sizeChips = chipRow(sizeWrap, sizeOptions, function (v) {
      if (v === 'مقاس معين') {
        sizeEl.value = '';
        sizeEl.classList.remove('hide');
        sizeEl.focus();
      } else {
        sizeEl.value = v;
        sizeEl.classList.add('hide');
      }
      fire(sizeEl);
    });
    sizeEl.className = 'opt__input hide';
    sizeEl.addEventListener('input', function () {
      sizeChips.querySelectorAll('.chip').forEach(function (c) {
        c.classList.toggle('on', c.textContent === sizeEl.value);
      });
    });
  }
  sizeWrap.appendChild(sizeEl);

  /* لون المنتج */
  if (garment) {
    var cWrap = opt('');
    var cLab = label(cWrap, 'لون المنتج');
    var cVal = document.createElement('span');
    cVal.className = 'opt__val';
    cVal.id = 'colourVal';
    cLab.appendChild(cVal);
    var cSel = hiddenSelect('f-colour', [''].concat(colours));
    cSel.addEventListener('change', function () { applyColourImage(cSel.value); });
    fields.colour = cSel;
    cWrap.appendChild(cSel);
    var sw = document.createElement('div');
    sw.className = 'swatches';
    colours.forEach(function (name) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.background = COLOUR_HEX[name] || '#333';
      b.title = name;
      b.setAttribute('aria-label', name);
      b.addEventListener('click', function () {
        cSel.value = name;
        cVal.textContent = name;
        sw.querySelectorAll('.swatch').forEach(function (x) { x.classList.toggle('on', x === b); });
        applyColourImage(name);
        fire(cSel);
      });
      sw.appendChild(b);
    });
    cWrap.appendChild(sw);
  } else {
    var cWrap2 = opt('');
    label(cWrap2, 'لون المنتج');
    var cIn = textInput('f-colour', 'لو ينطبق');
    fields.colour = cIn;
    cWrap2.appendChild(cIn);
  }

  /* مكان الطباعة أو الحفر */
  var pWrap = opt('opt--wide');
  label(pWrap, 'مكان الطباعة أو الحفر');
  if (garment) {
    var pSel = hiddenSelect('f-place', [''].concat(places, ['مكان تاني نتفق عليه']));
    fields.place = pSel;
    pWrap.appendChild(pSel);
    chipRow(pWrap, places.concat(['مكان تاني نتفق عليه']), function (v) {
      pSel.value = v;
      fire(pSel);
    });
  } else {
    var pIn = textInput('f-place', data.place || 'لو ينطبق');
    fields.place = pIn;
    pWrap.appendChild(pIn);
  }

  /* الكمية */
  var qWrap = opt('');
  label(qWrap, 'الكمية');
  var step = document.createElement('div');
  step.className = 'stepper';
  var minus = document.createElement('button');
  minus.type = 'button';
  minus.className = 'stepper__b';
  minus.textContent = '−';
  minus.setAttribute('aria-label', 'أقل');
  var qEl = document.createElement('input');
  qEl.id = 'f-qty';
  qEl.type = 'number';
  qEl.min = '1';
  qEl.step = '1';
  qEl.inputMode = 'numeric';
  qEl.value = '1';
  fields.qty = qEl;
  var plus = document.createElement('button');
  plus.type = 'button';
  plus.className = 'stepper__b';
  plus.textContent = '+';
  plus.setAttribute('aria-label', 'أكتر');
  minus.addEventListener('click', function () {
    qEl.value = Math.max(1, (+qEl.value || 1) - 1);
    fire(qEl);
  });
  plus.addEventListener('click', function () {
    qEl.value = (+qEl.value || 1) + 1;
    fire(qEl);
  });
  step.appendChild(minus);
  step.appendChild(qEl);
  step.appendChild(plus);
  qWrap.appendChild(step);

  /* طريقة الاستلام */
  var mWrap = opt('opt--wide');
  label(mWrap, 'طريقة الاستلام');
  var mSel = hiddenSelect('f-method', ['', 'توصيل', 'استلام من الورشة']);
  fields.method = mSel;
  mWrap.appendChild(mSel);
  chipRow(mWrap, ['توصيل', 'استلام من الورشة'], function (v) {
    mSel.value = v;
    fire(mSel);
  });

  /* جدول المقاسات: دليل القياس على صفحة التيشيرت، ونص مختصر على باقي المنتجات */
  var sheet = document.createElement('dialog');
  sheet.className = 'sheet';
  var guide = data.slug === 'tee-print';
  var guideHtml =
    '<h3>دليل المقاسات</h3>' +
    '<p>أسهل طريقة: هات تيشيرت عندك مريح عليه، افرده على السرير من غير ما تشدّه، وقيس ٣ حاجات.</p>' +
    '<div class="sizeguide">' +
    '<svg viewBox="0 0 240 272" role="img" aria-label="رسم تيشيرت مفرود بثلاث خطوط قياس">' +
    '<path d="M100 30 Q120 52 140 30 L170 30 L215 80 L196 104 L172 86 L172 235 L68 235 L68 86 L44 104 L25 80 L70 30 Z" ' +
    'fill="#141414" stroke="#d7d2c6" stroke-width="1.6" stroke-linejoin="round"/>' +
    /* عرض الكتف: خط فوق مستوى الكتف بين نقطتي الكتف */
    '<line x1="70" y1="22" x2="170" y2="22" stroke="#FFD84D" stroke-width="1.4" stroke-dasharray="5 4"/>' +
    '<line x1="70" y1="18" x2="70" y2="27" stroke="#FFD84D" stroke-width="1.4"/>' +
    '<line x1="170" y1="18" x2="170" y2="27" stroke="#FFD84D" stroke-width="1.4"/>' +
    /* العرض: على مستوى الإبط بالظبط، من تحت الإبط لتحت الإبط */
    '<line x1="68" y1="91" x2="106" y2="91" stroke="#FFD84D" stroke-width="1.4" stroke-dasharray="5 4"/>' +
    '<line x1="134" y1="91" x2="172" y2="91" stroke="#FFD84D" stroke-width="1.4" stroke-dasharray="5 4"/>' +
    '<line x1="64" y1="91" x2="73" y2="91" stroke="#FFD84D" stroke-width="1.4"/>' +
    '<line x1="167" y1="91" x2="176" y2="91" stroke="#FFD84D" stroke-width="1.4"/>' +
    /* الطول: من نقطة الكتف جنب الرقبة لحد آخر التيشيرت */
    '<line x1="100" y1="30" x2="100" y2="235" stroke="#FFD84D" stroke-width="1.4" stroke-dasharray="5 4"/>' +
    '<line x1="93" y1="235" x2="107" y2="235" stroke="#FFD84D" stroke-width="1.4"/>' +
    '<circle cx="120" cy="10" r="9" fill="#FFD84D"/><text x="120" y="14" text-anchor="middle" font-size="11" fill="#000">١</text>' +
    '<circle cx="120" cy="91" r="9" fill="#FFD84D"/><text x="120" y="95" text-anchor="middle" font-size="11" fill="#000">٢</text>' +
    '<circle cx="100" cy="251" r="9" fill="#FFD84D"/><text x="100" y="255" text-anchor="middle" font-size="11" fill="#000">٣</text>' +
    '</svg>' +
    '<ol>' +
    '<li><b>عرض الكتف:</b> من كتف لكتف على طول الخط اللي فوق.</li>' +
    '<li><b>العرض:</b> من تحت الإبط لتحت الإبط على طول خط أفقي مستقيم، على بعد سنتيمترين ونص تحت فتحة الإبط والتيشيرت مفرود.</li>' +
    '<li><b>الطول:</b> من أعلى الكتف عند الرقبة لحد آخر التيشيرت.</li>' +
    '</ol>' +
    '<p class="sg-note sg-note--warn">الأرقام اللي تحت دي مش جدول مقاسات الزوز. دي أرقام مرجعية تقريبية من جداول تيشيرتات قطن عادية بقَصّة عادية، عشان تبقى عندك فكرة عن المقاس.</p>' +
    '<h4 class="sg-h">مقاسات تقريبية بالسنتيمتر</h4>' +
    '<table class="sg-table"><thead><tr><th>المقاس</th><th>العرض</th><th>الطول</th></tr></thead><tbody>' +
    '<tr><td>M</td><td>٥١ سم</td><td>٧٤ سم</td></tr>' +
    '<tr><td>L</td><td>٥٦ سم</td><td>٧٦ سم</td></tr>' +
    '<tr><td>XL</td><td>٦١ سم</td><td>٧٩ سم</td></tr>' +
    '<tr><td>XXL</td><td>٦٦ سم</td><td>٨١ سم</td></tr>' +
    '</tbody></table>' +
    '<p class="sg-note">المصادر: ' +
    '<a href="https://www.apparelvideos.com/images/specsheet/pdf/productmeasurements/5000_productmeasurement.pdf" target="_blank" rel="noopener">Gildan 5000</a> و' +
    '<a href="https://harborsideprint.com/size-chart/bella-canvas-3001/" target="_blank" rel="noopener">Bella+Canvas 3001</a>. ' +
    'الاتنين بيقيسوا العرض على بعد بوصة تحت الإبط والتيشيرت مفرود، والطول من أعلى نقطة في الكتف للذيل — نفس طريقة الرسمة اللي فوق.</p>' +
    '<p class="sg-note">ابعتلنا القياس اللي طلعلك على واتساب، وإحنا بنطابقه ونأكد المقاس معاك قبل التنفيذ.</p>' +
    '</div>';
  sheet.innerHTML = (guide
    ? guideHtml
    : '<h3>المقاسات</h3><p>' +
      (garment
        ? 'المقاسات من صغير لكبير. مفيش جدول مقاسات بالسنتيمتر منشور هنا لأن المقاس بيختلف حسب الموديل والقصّة. قولنا مقاسك المعتاد أو طولك ووزنك، وإحنا بنأكد المقاس المناسب قبل التنفيذ على واتساب.'
        : 'المقاس أو السعة بيتأكد على واتساب حسب المنتج.') +
      '</p>') +
    '<button type="button" class="btn btn--sm" id="sizeClose">تمام</button>';
  document.body.appendChild(sheet);
  chartLink.addEventListener('click', function (e) {
    e.preventDefault();
    if (sheet.showModal) sheet.showModal();
    else sheet.setAttribute('open', '');
  });
  sheet.querySelector('#sizeClose').addEventListener('click', function () {
    if (sheet.close) sheet.close();
    else sheet.removeAttribute('open');
  });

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
    var slot = document.getElementById('pvSlot');
    if (slot) slot.appendChild(host);
    else {
      var order = document.querySelector('.order');
      order.parentNode.insertBefore(host, order);
    }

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

  var designRef = '';
  try {
    var dq = new URLSearchParams(location.search).get('design');
    if (dq && /^[0-9]{1,3}$/.test(dq)) designRef = dq;
  } catch (e) {}

  function draft() {
    var labels = [['size', 'المقاس'], ['colour', 'لون المنتج'], ['place', 'مكان الطباعة أو الحفر'],
      ['qty', 'الكمية'], ['method', 'طريقة الاستلام']];
    var lines = ['أهلاً، عايز أطلب:', 'المنتج: ' + (data.name || '')];
    if (designRef) lines.push('مرجع التصميم: تصميم رقم ' + designRef + ' من الجاليري');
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

  /* صور المنتج: صورة كبيرة + شريط مصغرات + أسهم بيبدلوا الصورة */
  (function gallery() {
    var gals = Array.prototype.slice.call(document.querySelectorAll('.gal'));
    gals.forEach(function (gal) {
      var imgs = Array.prototype.slice.call(gal.querySelectorAll('img'));
      if (imgs.length < 2) return;
      var hero = gal.querySelector('.gal__a') || imgs[0];
      hero.classList.add('gal__a');
      var strip = document.createElement('div');
      strip.className = 'gal__thumbs';
      var idx = 0;
      var prevBtn = null, nextBtn = null;

      function show(i) {
        i = Math.max(0, Math.min(imgs.length - 1, i));
        idx = i;
        var img = imgs[i];
        hero.src = img.getAttribute('src');
        hero.alt = img.getAttribute('alt') || '';
        var btns = strip.querySelectorAll('.gal__thumb');
        Array.prototype.forEach.call(btns, function (b, k) { b.classList.toggle('on', k === i); });
        if (btns[i] && btns[i].scrollIntoView) btns[i].scrollIntoView({ block: 'nearest', inline: 'center' });
        if (prevBtn) prevBtn.disabled = i === 0;
        if (nextBtn) nextBtn.disabled = i === imgs.length - 1;
      }

      imgs.forEach(function (img, i) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gal__thumb' + (i === 0 ? ' on' : '');
        btn.setAttribute('aria-label', 'صورة ' + (i + 1));
        var t = document.createElement('img');
        t.src = img.getAttribute('src');
        t.alt = '';
        t.loading = 'lazy';
        t.decoding = 'async';
        btn.appendChild(t);
        btn.addEventListener('click', function () { show(i); });
        strip.appendChild(btn);
      });
      gal.parentNode.insertBefore(strip, gal.nextSibling);

      function arrow(dir, label, path) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gal__nav gal__nav--' + (dir < 0 ? 'prev' : 'next');
        b.setAttribute('aria-label', label);
        b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
        b.addEventListener('click', function () { show(idx + dir); });
        gal.appendChild(b);
        return b;
      }
      prevBtn = arrow(-1, 'الصورة السابقة', 'M15 6l-6 6 6 6');
      nextBtn = arrow(1, 'الصورة التالية', 'M9 6l6 6-6 6');
      show(0);
    });
  })();

  if (pv) {
    try { buildPreview(); } catch (err) { preview = null; }
  } else {
    var note = document.createElement('p');
    note.className = 'pv__none';
    note.textContent = 'المعاينة المباشرة لسه مش متاحة على المنتج ده، بنجهزلك المعاينة على واتساب قبل التنفيذ.';
    var slot = document.getElementById('pvSlot');
    if (slot) slot.appendChild(note);
    else {
      var order = document.querySelector('.order');
      order.parentNode.insertBefore(note, order);
    }
  }
  update();
})();
