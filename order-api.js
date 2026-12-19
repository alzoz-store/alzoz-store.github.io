/* Copies every order to the ALZOZ orders API. WhatsApp is still the real
   channel: if the API is down or slow, nothing changes for the customer. */
(function () {
  'use strict';
  var DEFAULT_API = 'https://alzoz-orders-api.onrender.com';
  var lastSent = 0;

  function apiBase() {
    var custom = window.ALZOZ_API || document.documentElement.getAttribute('data-api');
    return String(custom || DEFAULT_API).replace(/\/+$/, '');
  }
  function textOf(href) {
    try { return new URL(href, location.href).searchParams.get('text') || ''; } catch (e) { return ''; }
  }
  function pick(text, label) {
    var m = text.match(new RegExp(label + ':\\s*([^\\n]+)'));
    return m ? m[1].trim() : '';
  }
  function send(href) {
    var text = textOf(href);
    if (!text || text.indexOf('عايز أطلب') === -1) return; // only real order drafts
    var now = Date.now();
    if (now - lastSent < 1500) return; // one click fires both click and submit
    lastSent = now;
    var body = {
      product: pick(text, 'المنتج'),
      name: pick(text, 'الاسم'),
      phone: pick(text, 'الموبايل'),
      quantity: pick(text, 'الكمية') || '1',
      details: text.slice(0, 1500),
      page: location.pathname
    };
    try {
      fetch(apiBase() + '/api/store/orders', {
        method: 'POST',
        mode: 'cors',
        keepalive: true,
        credentials: 'omit',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body)
      }).catch(function () {});
    } catch (e) { /* never block the WhatsApp order */ }
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me/"]') : null;
    if (a) send(a.href);
  }, true);

  document.addEventListener('submit', function () {
    var button = document.getElementById('oSend') || document.getElementById('pickWa');
    if (button && button.href) send(button.href);
  }, true);
})();
