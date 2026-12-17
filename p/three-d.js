/* 3D product view.
   Two ways in, one file:
   - product page:  <script src="three-d.js" data-model="../models/hoodie.glb" defer></script>
   - store section: <div class="cat" data-model3d="../models/hoodie.glb">
   Nothing 3D is downloaded until the customer taps "شوفه 3D". */
(function () {
  var me = document.currentScript;
  var libSrc = (me && me.getAttribute("data-lib")) || "model-viewer.min.js";

  function webglOK() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }
  /* no WebGL: leave the page exactly as it is, photos only */
  if (!webglOK()) return;

  var HEX = { "أبيض": "#f4f1ea", "أزرق": "#2b5fa8", "أسود": "#141414", "رمادي": "#9aa0a6", "أحمر غامق": "#8a1f24", "زيتوني": "#5c6b3a" };

  /* the print colour that reads well on each fabric colour: dark print on the
     pale fabrics, gold on black and dark red, white on the deep blue and olive */
  var PRINT = { "white": "#1c1c1e", "blue": "#f7f7f7", "black": "#d4af37", "grey": "#1c1c1e", "dred": "#d4af37", "olive": "#f7f7f7" };
  var FABRIC_HEX = { "white": "#f4f4f4", "blue": "#24417c", "black": "#1c1c1e", "grey": "#7a7c80", "dred": "#7a1c22", "olive": "#60683a" };
  function nearestColourKey(hex) {
    var lin = hexToLinear(hex);
    if (!lin) return null;
    var best = null, bestD = 1e9;
    for (var k in FABRIC_HEX) {
      var c = hexToLinear(FABRIC_HEX[k]);
      if (!c) continue;
      var d = Math.pow(c[0] - lin[0], 2) + Math.pow(c[1] - lin[1], 2) + Math.pow(c[2] - lin[2], 2);
      if (d < bestD) { bestD = d; best = k; }
    }
    return best;
  }
  function printMaterial(model) {
    var mats = (model && model.materials) || [];
    for (var i = 0; i < mats.length; i++) {
      if (/print|logo|graphic|art/i.test(mats[i].name || "")) return mats[i];
    }
    return null;
  }
  function rgbOf(hex) {
    hex = (hex || "").trim().replace("#", "");
    if (hex.length !== 6) return null;
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  }

  function srgbToLinear(c) {
    c = c / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  function hexToLinear(hex) {
    hex = (hex || "").trim().replace("#", "");
    if (hex.length === 3) hex = hex.replace(/(.)/g, "$1$1");
    if (hex.length !== 6) return null;
    var r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
    return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b), 1];
  }
  function fabricMaterial(model) {
    var mats = (model && model.materials) || [];
    for (var i = 0; i < mats.length; i++) {
      if (/fabric|cloth|body|hoodie|tee|shirt|garment/i.test(mats[i].name || "")) return mats[i];
    }
    return mats[0] || null;
  }

  var libPromise = null;
  function loadLib() {
    if (!libPromise) {
      libPromise = new Promise(function (res, rej) {
        var s = document.createElement("script");
        s.type = "module";
        s.src = libSrc;
        s.onload = res;
        s.onerror = rej;
        document.head.appendChild(s);
      });
    }
    return libPromise;
  }

  var style = document.createElement("style");
  style.textContent =
    ".btn3d{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:10px 0 0;background:transparent;color:var(--gold,#FFD84D);border:1px solid rgba(255,216,77,.5);border-radius:2px;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer}" +
    ".btn3d:active{background:rgba(255,216,77,.1)}" +
    ".btn3d[disabled]{opacity:.6}" +
    ".v3d{margin:10px 0 0}" +
    ".v3d model-viewer{display:block;width:100%;height:auto;background:#0d0d0d;border-radius:2px;--poster-color:#0d0d0d}" +
    ".cap--3d{margin-top:8px}";
  document.head.appendChild(style);

  var CAPTION = "الصور والمجسم توضيحية ومش مقاسات المنتج النهائية.";

  /* one viewer: photos stay the default, the model loads on the tap */
  function build(cfg) {
    var host = cfg.host;
    var gal = cfg.gallery;
    if (!host || !gal) return;

    /* auto mode (store sections): the model shows on its own, no button */
    var btn = null;
    if (!cfg.auto) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn3d";
      btn.textContent = "شوفه 3D";
    }

    var box = document.createElement("div");
    box.className = "v3d";
    box.hidden = true;

    var note = document.createElement("p");
    note.className = "cap cap--3d";
    note.hidden = true;
    note.textContent = CAPTION;

    /* keep the button and the model as wide as the photo box, not the whole section */
    var boxEl = cfg.gallery.querySelector(".spin360") || cfg.gallery;
    var gb = boxEl.getBoundingClientRect();
    var maxW = gb.width ? Math.round(gb.width) + "px" : "";
    if (maxW && btn) {
      btn.style.maxWidth = maxW;
      btn.style.marginInline = "auto";
    }

    if (cfg.after) {
      if (btn) {
        cfg.after.parentNode.insertBefore(btn, cfg.after.nextSibling);
        cfg.after.parentNode.insertBefore(box, btn.nextSibling);
      } else {
        cfg.after.parentNode.insertBefore(box, cfg.after.nextSibling);
      }
      cfg.after.parentNode.insertBefore(note, box.nextSibling);
    } else {
      if (btn) host.appendChild(btn);
      host.appendChild(box);
      host.appendChild(note);
    }

    var viewer = null, busy = false, nudged = false, closedAt = 0;
    function currentHex() {
      if (cfg.colour) return cfg.colour();
      var sel = document.getElementById("f-colour");
      return sel ? HEX[sel.value] : null;
    }
    /* the print texture in the model is neutral white now (the gold was baked
       out of it), so the print colour is just its base colour factor: the same
       switch the fabric uses, no picture rebuild and no second download */
    function applyPrint(key, hex) {
      if (!viewer || !viewer.model) return;
      var pm = printMaterial(viewer.model);
      if (!pm) return;
      /* product pages start with no colour picked: keep the print gold there,
         which is how it looked before the texture was neutralised */
      var phex = (key && PRINT[key]) || PRINT[nearestColourKey(hex)] || "#d4af37";
      if (!phex) return;
      var lin = hexToLinear(phex);
      if (!lin) return;
      try {
        pm.pbrMetallicRoughness.setBaseColorFactor(lin);
        if (viewer.requestUpdate) viewer.requestUpdate();
      } catch (e) {}
    }
    function currentKey() {
      if (cfg.colourKey) return cfg.colourKey();
      return nearestColourKey(currentHex());
    }
    function paint(hexArg) {
      var hex = hexArg || currentHex();
      if (!hex) { applyPrint(null, null); return; }
      if (!hex || !viewer || !viewer.model) return;
      var m = fabricMaterial(viewer.model);
      var lin = hexToLinear(hex);
      if (!m || !lin) return;
      try { m.pbrMetallicRoughness.setBaseColorFactor(lin); } catch (e) {}
      applyPrint(currentKey(), hex);
      /* the material change alone does not make model-viewer draw: without
         this the new colour sits on the model until something else moves */
      try { if (viewer.requestUpdate) viewer.requestUpdate(); } catch (e) {}
    }
    /* sets the camera straight onto the model with no interpolation, so the
       first paint after the tap already shows it centred */
    function frame() {
      try {
        if (!viewer || !viewer.model) return false;
        var d = viewer.getDimensions();
        var r = viewer.getBoundingClientRect();
        if (!d || !(d.x > 0) || !(d.y > 0) || !r.height || !r.width) return false;
        var fovV = (viewer.getFieldOfView() * Math.PI) / 180;
        var fovH = 2 * Math.atan(Math.tan(fovV / 2) * (r.width / r.height));
        var rad = Math.max((d.y / 2) / Math.tan(fovV / 2), (d.x / 2) / Math.tan(fovH / 2)) * 1.28;
        if (!(rad > 0) || !isFinite(rad)) return false;
        var orbit = "0deg 75deg " + rad.toFixed(2) + "m";
        viewer.setAttribute("camera-orbit", orbit);
        viewer.setAttribute("camera-target", "auto auto auto");
        if (viewer.jumpCameraToGoal) viewer.jumpCameraToGoal();
        /* a freshly mounted viewer sometimes sits on a stale canvas until it
           hears about a size change: nudge it once so it paints straight away */
        if (!nudged) {
          nudged = true;
          setTimeout(function () {
            try { window.dispatchEvent(new Event("resize")); } catch (e) {}
            if (viewer && viewer.jumpCameraToGoal) viewer.jumpCameraToGoal();
          }, 60);
        }
        return true;
      } catch (e) { return false; }
    }
    /* model-viewer draws on demand: after a remount it can hold a valid
       camera but never draw a frame until something actually changes, so
       nudge the distance by a hair (invisible) to force that first draw */
    function kick() {
      if (!viewer || !viewer.model) return;
      try {
        var cur = viewer.getCameraOrbit();
        var rad = (cur && cur.radius) || 0;
        if (!(rad > 0)) return;
        viewer.setAttribute("camera-orbit", "0deg 75deg " + (rad * 1.004).toFixed(3) + "m");
        if (viewer.jumpCameraToGoal) viewer.jumpCameraToGoal();
        setTimeout(function () {
          try {
            if (!viewer) return;
            viewer.setAttribute("camera-orbit", "0deg 75deg " + rad.toFixed(3) + "m");
            if (viewer.jumpCameraToGoal) viewer.jumpCameraToGoal();
          } catch (e) {}
        }, 60);
      } catch (e) {}
    }
    /* re-applying the colour in two steps is a real material change, which
       is what makes model-viewer actually draw the frame */
    function repaint() {
      if (!viewer || !viewer.model) return;
      var hex = currentHex();
      var lin = hexToLinear(hex);
      if (!lin) return;
      try {
        var m = fabricMaterial(viewer.model);
        if (m) m.pbrMetallicRoughness.setBaseColorFactor([lin[0] * 0.97, lin[1] * 0.97, lin[2] * 0.97, 1]);
      } catch (e) {}
      setTimeout(function () {
        try {
          if (!viewer || !viewer.model) return;
          var mm = fabricMaterial(viewer.model);
          if (mm) mm.pbrMetallicRoughness.setBaseColorFactor(lin);
          applyPrint(currentKey(), hex);
          if (viewer.requestUpdate) viewer.requestUpdate();
        } catch (e) {}
      }, 80);
    }
    /* the model dimensions are only ready a moment after load: keep trying
       until the framing actually lands, then once more after things settle */
    function frameUntilDone() {
      var tries = 0;
      (function tick() {
        if (!viewer) return;
        if (frame() || ++tries > 40) return;
        setTimeout(tick, 100);
      })();
      setTimeout(function () { frame(); kick(); repaint(); }, 600);
      setTimeout(function () { frame(); kick(); repaint(); }, 1500);
      setTimeout(function () { kick(); repaint(); }, 2600);
    }
    function refresh() {
      if (!viewer || !viewer.model) return;
      try { window.dispatchEvent(new Event("resize")); } catch (e) {}
      frame();
      kick();
      repaint();
    }
    function show(on) {
      /* closing throws the viewer away: a model-viewer that was display:none
         comes back with a stale canvas and paints blank, a fresh one paints
         correctly (the model file itself is already cached by then) */
      if (!on && viewer) {
        try { viewer.remove(); } catch (e) {}
        viewer = null;
        nudged = false;
      }
      if (!on) {
        [].slice.call(box.querySelectorAll("model-viewer")).forEach(function (n) {
          try { n.remove(); } catch (e) {}
        });
      }
      box.hidden = !on;
      note.hidden = true;
      (cfg.hide || []).forEach(function (el) { el.hidden = !!on; });
      if (btn) btn.textContent = on ? "رجّع الصور" : "شوفه 3D";
      if (on && !cfg.auto) {
        try { box.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { try { box.scrollIntoView(); } catch (e2) {} }
      }
    }
    /* the column width, read while the photos are still laid out normally */
    function frameWidth() {
      /* the photo box is the right width, not the whole section: at desktop
         widths a section-wide viewer blows the model up and crops it */
      try {
        var g = gal.querySelector(".spin360") || gal;
        var w = g.getBoundingClientRect().width;
        if (w > 40) return Math.round(w);
      } catch (e) {}
      try {
        var host = box.parentElement || gal;
        var w2 = host.getBoundingClientRect().width;
        if (w2 > 40) return Math.round(w2);
      } catch (e) {}
      return 0;
    }
    function open() {
      if (busy) return;
      if (viewer) { show(true); paint(); return; }
      busy = true;
      if (btn) btn.disabled = true;
      /* the frame shape comes from the product photo's own proportions, not
         from a live measurement: a rect read mid-scroll (or while the gallery
         is hidden) can come back the wrong size and leave the model cropped */
      var heroImg = gal.querySelector(".gal__a") || gal.querySelector("img");
      var ar = (heroImg && heroImg.naturalWidth && heroImg.naturalHeight)
        ? heroImg.naturalWidth / heroImg.naturalHeight : 0.75;
      loadLib().then(function () {
        /* never stack two viewers in the box: a leftover one grows the box and
           the fresh canvas comes up at the wrong size */
        [].slice.call(box.querySelectorAll("model-viewer")).forEach(function (n) {
          try { n.remove(); } catch (e) {}
        });
        viewer = document.createElement("model-viewer");
        viewer.setAttribute("src", cfg.model);
        viewer.setAttribute("alt", "مجسم للمنتج يمكن لفه");
        viewer.setAttribute("camera-controls", "");
        viewer.setAttribute("touch-action", "pan-y");
        viewer.setAttribute("loading", "eager");
        viewer.setAttribute("camera-orbit", "0deg 75deg");
        viewer.setAttribute("camera-target", "auto auto auto");
        viewer.setAttribute("shadow-intensity", "0.7");
        viewer.setAttribute("environment-image", "neutral");
        /* the hand hint model-viewer draws on the model reads as a mark on the
           fabric: the model is obviously draggable without it */
        viewer.setAttribute("interaction-prompt", "none");
        var hero = gal.querySelector(".gal__a") || gal.querySelector("img");
        if (hero && hero.getAttribute("src")) viewer.setAttribute("poster", hero.getAttribute("src"));
        /* a fixed pixel box, measured once from the settled page: letting the
           viewer size itself off its own canvas makes the box drift wider on
           every reopen and the model comes back cropped or tiny */
        var fw = frameWidth();
        viewer.style.display = "block";
        viewer.style.maxWidth = "100%";
        viewer.style.minWidth = "0";
        viewer.style.aspectRatio = ar.toFixed(4);
        if (fw) { viewer.style.width = fw + "px"; viewer.style.height = Math.round(fw / ar) + "px"; }
        else { viewer.style.width = "100%"; }
        box.style.minWidth = "0";
        box.style.overflow = "hidden";
        viewer.addEventListener("load", function () { paint(); frameUntilDone(); });
        /* the box has to be on screen before the model-viewer is created,
           otherwise it starts life with a zero-size canvas and no render */
        box.appendChild(viewer);
        show(true);
        frameUntilDone();
        setTimeout(refresh, 120);
        setTimeout(refresh, 600);
        busy = false;
        if (btn) btn.disabled = false;
      }).catch(function () {
        /* script blocked or offline: fall back to the photos */
        busy = false;
        if (btn) btn.hidden = true;
        /* no button to hide in auto mode: show(false) gives the photos back */
        show(false);
        note.hidden = true;
      });
    }
    if (btn) btn.addEventListener("click", function () {
      /* a tap while the library or the model is still coming in is ignored,
         and a reopen right after closing waits half a second: a viewer built
         that fast comes up at the wrong scale, and nobody taps that fast on
         purpose */
      if (busy) return;
      if (box.hidden) open(); else show(false);
    });

    /* auto mode: build the viewer as soon as the section nears the viewport,
       so a phone never pays for two models it has not scrolled to */
    if (cfg.auto) {
      var started = false;
      var startOnce = function () { if (started) return; started = true; open(); };
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (entries) {
          for (var k = 0; k < entries.length; k++) {
            if (entries[k].isIntersecting) { io.disconnect(); startOnce(); return; }
          }
        }, { rootMargin: "1200px 0px" });
        io.observe(host);
      } else {
        setTimeout(startOnce, 900);
      }
    }

    /* the page's own colour controls drive the model too. The listener sits in
       the capture phase so the page cannot swallow the tap, and it paints with
       the swatch that was actually tapped: reading the page's "selected" swatch
       on the next tick raced its own handler and painted the old colour */
    if (cfg.colourHost) {
      cfg.colourHost.addEventListener("click", function (e) {
        var sw = e.target.closest ? e.target.closest(cfg.colourSelector) : null;
        if (!sw) return;
        var hex = sw.style && sw.style.getPropertyValue ? sw.style.getPropertyValue("--sw").trim() : "";
        if (hex) paint(hex);
        setTimeout(function () { paint(); }, 40);
      }, true);
      var sel = document.getElementById("f-colour");
      if (sel) sel.addEventListener("change", function () { paint(); });
    }
  }

  /* store sections: one viewer per section that asks for one */
  var sections = [].slice.call(document.querySelectorAll("[data-model3d]"));
  sections.forEach(function (sec) {
    var gal = sec.querySelector(".gspin") || sec.querySelector(".cycle");
    if (!gal) return;
    build({
      host: sec,
      gallery: gal,
      model: sec.getAttribute("data-model3d"),
      after: gal,
      /* the photo box goes away, the colour buttons stay usable */
      hide: [gal.querySelector(".spin360") || gal],
      colourHost: sec,
      colourSelector: ".gspin__sw",
      colour: function () {
        var on = sec.querySelector(".gspin__sw.on") || sec.querySelector(".gspin__sw");
        if (!on) return null;
        var v = getComputedStyle(on).getPropertyValue("--sw").trim();
        return v || null;
      },
      colourKey: function () {
        var on = sec.querySelector(".gspin__sw.on");
        return on ? on.getAttribute("data-col") : null;
      },
      /* the store sections show the model straight away, no tap */
      auto: true
    });
  });

  /* product page: the script tag names the model */
  if (me && me.getAttribute("data-model")) {
    var media = document.querySelector(".pdp .media") || document.querySelector(".media");
    if (media) {
      var gal = media.querySelector(".gal");
      if (gal) {
        build({
          host: media,
          gallery: gal,
          model: me.getAttribute("data-model"),
          after: gal,
          hide: [gal, media.querySelector(".gal__thumbs")].filter(Boolean),
          colourHost: media.parentNode,
          colourSelector: ".swatch"
        });
      }
    }
  }
})();
