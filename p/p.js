/* Product page order draft. Same wording and same number as the store page.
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

  function draft() {
    var labels = [['size', 'المقاس'], ['colour', 'لون المنتج'], ['place', 'مكان الطباعة أو الحفر'],
      ['qty', 'الكمية'], ['method', 'طريقة الاستلام']];
    var lines = ['أهلاً، عايز أطلب:', 'المنتج: ' + (data.name || '')];
    labels.forEach(function (pair) {
      var v = value(pair[0]);
      if (v) lines.push(pair[1] + ': ' + v);
    });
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
  update();
})();
