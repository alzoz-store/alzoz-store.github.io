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

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn3d";
    btn.textContent = "شوفه 3D";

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
    if (maxW) {
      btn.style.maxWidth = maxW;
      btn.style.marginInline = "auto";
    }

    if (cfg.after) {
      cfg.after.parentNode.insertBefore(btn, cfg.after.nextSibling);
      cfg.after.parentNode.insertBefore(box, btn.nextSibling);
      cfg.after.parentNode.insertBefore(note, box.nextSibling);
    } else {
      host.appendChild(btn);
      host.appendChild(box);
      host.appendChild(note);
    }

    var viewer = null, busy = false;
    function currentHex() {
      if (cfg.colour) return cfg.colour();
      var sel = document.getElementById("f-colour");
      return sel ? HEX[sel.value] : null;
    }
    function paint() {
      var hex = currentHex();
      if (!hex || !viewer || !viewer.model) return;
      var m = fabricMaterial(viewer.model);
      var lin = hexToLinear(hex);
      if (!m || !lin) return;
      try { m.pbrMetallicRoughness.setBaseColorFactor(lin); } catch (e) {}
    }
    function frame() {
      try {
        var d = viewer.getDimensions();
        var r = viewer.getBoundingClientRect();
        if (!d || !(d.x > 0) || !(d.y > 0) || !r.height) return;
        var fovV = (viewer.getFieldOfView() * Math.PI) / 180;
        var fovH = 2 * Math.atan(Math.tan(fovV / 2) * (r.width / r.height));
        var rad = Math.max((d.y / 2) / Math.tan(fovV / 2), (d.x / 2) / Math.tan(fovH / 2)) * 1.28;
        if (!(rad > 0) || !isFinite(rad)) return;
        viewer.cameraOrbit = "0deg 75deg " + rad.toFixed(2) + "m";
        viewer.cameraTarget = "auto auto auto";
        if (viewer.jumpCameraToGoal) viewer.jumpCameraToGoal();
      } catch (e) {}
    }
    function show(on) {
      box.hidden = !on;
      note.hidden = !on;
      (cfg.hide || []).forEach(function (el) { el.hidden = !!on; });
      btn.textContent = on ? "رجّع الصور" : "شوفه 3D";
      if (on) {
        try { box.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { try { box.scrollIntoView(); } catch (e2) {} }
      }
    }
    function open() {
      if (viewer) { show(true); paint(); return; }
      if (busy) return;
      busy = true;
      btn.disabled = true;
      loadLib().then(function () {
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
        viewer.setAttribute("interaction-prompt", "auto");
        var hero = gal.querySelector(".gal__a") || gal.querySelector("img");
        if (hero && hero.getAttribute("src")) viewer.setAttribute("poster", hero.getAttribute("src"));
        var ratioEl = gal.querySelector(".spin360") || gal;
        var gr = ratioEl.getBoundingClientRect();
        viewer.style.aspectRatio = (gr.width && gr.height ? gr.width / gr.height : 0.75).toFixed(4);
        if (gr.width) { viewer.style.maxWidth = Math.round(gr.width) + "px"; viewer.style.marginInline = "auto"; }
        viewer.addEventListener("load", function () { paint(); frame(); setTimeout(frame, 300); });
        box.appendChild(viewer);
        show(true);
        btn.disabled = false;
      }).catch(function () {
        /* script blocked or offline: fall back to the photos */
        busy = false;
        btn.hidden = true;
        show(false);
        note.hidden = true;
      });
    }
    btn.addEventListener("click", function () {
      if (box.hidden) open(); else show(false);
    });

    /* the page's own colour controls drive the model too */
    if (cfg.colourHost) {
      cfg.colourHost.addEventListener("click", function (e) {
        var sw = e.target.closest ? e.target.closest(cfg.colourSelector) : null;
        if (!sw) return;
        setTimeout(paint, 0);
      });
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
      }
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
