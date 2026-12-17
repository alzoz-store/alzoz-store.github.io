/* 3D product view for the hoodie and tee pages.
   Nothing loads until the customer taps "شوفه 3D": the photos stay the default. */
(function () {
  var me = document.currentScript;
  var src = me && me.getAttribute("data-model");
  if (!src) return;

  function webglOK() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }
  /* no WebGL: leave the page exactly as it is, photos only */
  if (!webglOK()) return;

  var media = document.querySelector(".pdp .media") || document.querySelector(".media");
  if (!media) return;
  var cap = media.querySelector(".cap");
  var gal = media.querySelector(".gal");
  var thumbs = media.querySelector(".gal__thumbs");

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn3d";
  btn.id = "btn3d";
  btn.textContent = "شوفه 3D";

  var box = document.createElement("div");
  box.className = "v3d";
  box.id = "v3d";
  box.hidden = true;

  var note = document.createElement("p");
  note.className = "cap cap--3d";
  note.hidden = true;
  note.textContent = "الصور والمجسم توضيحية ومش مقاسات المنتج النهائية.";

  var st = document.createElement("style");
  st.textContent = ".btn3d{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:10px 0 0;background:transparent;color:var(--gold,#FFD84D);border:1px solid rgba(255,216,77,.5);border-radius:2px;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer}" +
    ".btn3d:active{background:rgba(255,216,77,.1)}" +
    ".v3d{margin:10px 0 0}" +
    ".v3d model-viewer{display:block;width:100%;height:auto;aspect-ratio:3/4;background:#0d0d0d;border-radius:2px;--poster-color:#0d0d0d}" +
    ".cap--3d{margin-top:8px}";
  document.head.appendChild(st);

  media.insertBefore(btn, cap);
  media.insertBefore(box, cap);
  media.insertBefore(note, cap);

  var viewer = null, busy = false;

  function srgbToLinear(c) {
    c = c / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  function hexToLinear(hex) {
    hex = (hex || "").replace("#", "");
    if (hex.length === 3) hex = hex.replace(/(.)/g, "$1$1");
    var r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
    return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b), 1];
  }
  var HEX = { "أبيض": "#f4f1ea", "أزرق": "#2b5fa8", "أسود": "#141414", "رمادي": "#9aa0a6", "أحمر غامق": "#8a1f24", "زيتوني": "#5c6b3a" };

  function fabricMaterial(model) {
    var mats = (model && model.materials) || [];
    if (!mats.length) return null;
    for (var i = 0; i < mats.length; i++) {
      if (/fabric|cloth|body|hoodie|tee|shirt|garment/i.test(mats[i].name || "")) return mats[i];
    }
    return mats[0];
  }
  function paint(name) {
    var hex = HEX[name];
    if (!hex || !viewer || !viewer.model) return;
    var m = fabricMaterial(viewer.model);
    var lin = hexToLinear(hex);
    if (!m || !lin) return;
    try { m.pbrMetallicRoughness.setBaseColorFactor(lin); } catch (e) {}
  }

  /* the page's own colour buttons drive the model too */
  var colourSelect = document.getElementById("f-colour");
  if (colourSelect) {
    colourSelect.addEventListener("change", function () { paint(colourSelect.value); });
  }

  function open() {
    if (viewer) {
      box.hidden = false;
      note.hidden = false;
      if (gal) gal.hidden = true;
      if (thumbs) thumbs.hidden = true;
      btn.textContent = "رجّع الصور";
      try { box.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { try { box.scrollIntoView(); } catch (e2) {} }
      if (viewer.model) paint(colourSelect ? colourSelect.value : "");
      return;
    }
    if (busy) return;
    busy = true;
    btn.disabled = true;
    var s = document.createElement("script");
    s.type = "module";
    s.src = (me.getAttribute("data-lib") || "model-viewer.min.js");
    s.onload = function () {
      viewer = document.createElement("model-viewer");
      viewer.setAttribute("src", src);
      var hero = gal && (gal.querySelector(".gal__a") || gal.querySelector("img"));
      if (hero && hero.getAttribute("src")) viewer.setAttribute("poster", hero.getAttribute("src"));
      viewer.setAttribute("alt", "مجسم للمنتج يمكن لفه");
      viewer.setAttribute("camera-controls", "");
      viewer.setAttribute("loading", "eager");
      viewer.setAttribute("touch-action", "pan-y");
      viewer.setAttribute("camera-orbit", "0deg 75deg");
      viewer.setAttribute("camera-target", "auto auto auto");
      viewer.setAttribute("shadow-intensity", "0.7");
      viewer.setAttribute("exposure", "1");
      viewer.setAttribute("environment-image", "neutral");
      viewer.setAttribute("interaction-prompt", "auto");
      /* frame the whole garment the same way on every screen: distance from the
         model's own size, so it never depends on when the auto camera settles */
      function frame() {
        try {
          var d = viewer.getDimensions();
          var box = viewer.getBoundingClientRect();
          if (!d || !(d.x > 0) || !(d.y > 0) || !box.height) return;
          var fovV = (viewer.getFieldOfView() * Math.PI) / 180;
          var aspect = box.width / box.height;
          var fovH = 2 * Math.atan(Math.tan(fovV / 2) * aspect);
          var dv = (d.y / 2) / Math.tan(fovV / 2);
          var dh = (d.x / 2) / Math.tan(fovH / 2);
          var rad = Math.max(dv, dh) * 1.28;
          if (!(rad > 0) || !isFinite(rad)) return;
          viewer.cameraOrbit = "0deg 75deg " + rad.toFixed(2) + "m";
          viewer.cameraTarget = "auto auto auto";
          if (viewer.jumpCameraToGoal) viewer.jumpCameraToGoal();
        } catch (e) {}
      }
      viewer.addEventListener("load", function () {
        paint(colourSelect ? colourSelect.value : "");
        frame();
        setTimeout(frame, 300);
      });
      box.appendChild(viewer);
      if (gal) gal.hidden = true;
      if (thumbs) thumbs.hidden = true;
      box.hidden = false;
      note.hidden = false;
      btn.disabled = false;
      btn.textContent = "رجّع الصور";
      /* the photos were taller than the model: bring the model into view */
      try { box.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { try { box.scrollIntoView(); } catch (e2) {} }
    };
    s.onerror = function () {
      /* script blocked or offline: fall back to the photos */
      busy = false;
      btn.hidden = true;
      box.hidden = true;
      note.hidden = true;
    };
    document.head.appendChild(s);
  }
  function close() {
    box.hidden = true;
    note.hidden = true;
    if (gal) gal.hidden = false;
    if (thumbs) thumbs.hidden = false;
    btn.textContent = "شوفه 3D";
  }

  btn.addEventListener("click", function () {
    if (box.hidden) open(); else close();
  });
})();
