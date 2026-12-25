/* Callouts on the orbit. Three small squares stay fixed on the page while the
   orbit passes through them. The first two frame an experiment (a small circle)
   on an inner and an outer turn; the third looks out at the open lines. Pointing
   at a square (or clicking, to keep it open) draws a leader line: a slanted
   stroke, a level stroke, then the words. The three leaders are parallel and
   end in one column on the right, read from top to bottom.
   The words are in index.html. */
window.orbitNotes = function (hero, cv, wake, resize) {
  "use strict";
  var HOLD = 900, calm = matchMedia("(prefers-reduced-motion: reduce)"), small = matchMedia("(max-width: 800px)");
  var over = hero.querySelector(".notes"), ctx = over.getContext("2d"), busy = false, touched = false;
  /* test: [turns inside the frontier, which experiment], or at: a free position
     from the centre of the orbit. Lengths are in units of the orbit's radius. */
  var COLUMN = 0.63, SLOPE = 0.55, KIND = { known: { test: [2, 0] }, next: { test: [1, 1] }, world: { at: [0.37, 0.49] } };
  var notes = [].map.call(hero.querySelectorAll("[data-say]"), function (b) {
    var el = document.createElement("span"); el.className = "say"; el.setAttribute("aria-hidden", "true"); el.textContent = b.getAttribute("aria-label"); b.after(el);
    return { b: b, el: el, kind: KIND[b.dataset.say], g: 0, near: false, pin: false, wait: 0, w: 0, h: 0 };
  });
  function ease(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
  function draw(v, dt) {
    busy = false; var ink = v.col, r = 9, x = small.matches ? v.W - 6 - Math.max.apply(null, notes.map(function (n) { return n.w; })) : v.cx + COLUMN * v.R; // on a phone the words end at the edge
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); ctx.clearRect(0, 0, v.W, v.H); ctx.lineJoin = "round"; ctx.lineCap = "round";
    notes.forEach(function (n) {
      var K = n.kind, on = n.near || n.pin, p = K.test ? v.test(K.test[0], K.test[1]) : [v.cx + K.at[0] * v.R, v.cy + K.at[1] * v.R], px = p[0], py = p[1], y = py - Math.max(12, (x - px) * SLOPE);
      n.g = calm.matches ? (on ? 1 : 0) : Math.max(0, Math.min(1, n.g + (on ? dt / 0.85 : -dt / 0.35))); if (on ? n.g < 1 : n.g > 0) busy = true;
      n.b.style.transform = "translate(" + (cv.offsetLeft + px).toFixed(1) + "px," + (cv.offsetTop + py).toFixed(1) + "px) translate(-50%,-50%)";
      if (n.g > 0) {
        var ux = x - px, uy = y - py, edge = r / Math.max(Math.abs(ux), Math.abs(uy)), slant = edge + (1 - edge) * ease(n.g / 0.42), level = ease((n.g - 0.34) / 0.6);
        [[ink.page, 6], [ink.ink, 1.7]].forEach(function (pen) { // a clear edge first, then the line
          ctx.strokeStyle = pen[0]; ctx.lineWidth = pen[1]; ctx.beginPath(); ctx.moveTo(px + ux * edge, py + uy * edge); ctx.lineTo(px + ux * slant, py + uy * slant); if (level > 0) ctx.lineTo(x + n.w * level, y); ctx.stroke();
        });
        n.el.style.transform = "translate(" + (cv.offsetLeft + x + 12).toFixed(1) + "px," + (cv.offsetTop + y - n.h - 3).toFixed(1) + "px)";
        n.el.style.clipPath = "inset(-14px " + (level < 1 ? (1 - level) * 100 + "%" : "-14px") + " -14px -14px)";
      }
      n.el.style.visibility = n.g > 0.34 ? "visible" : "hidden";
      // the square is a window: open in the middle, so the orbit is seen passing through
      ctx.lineJoin = "miter"; [[ink.page, 6], [ink.ink, 1.8]].forEach(function (pen) { ctx.strokeStyle = pen[0]; ctx.lineWidth = pen[1]; ctx.strokeRect(px - r, py - r, 2 * r, 2 * r); });
      ctx.lineJoin = "round"; var c = 4.2 * ease(n.g * 3); if (c > 0.2) { ctx.fillStyle = n.pin ? ink.mag : ink.ink; ctx.fillRect(px - c, py - c, 2 * c, 2 * c); }
    });
  }
  function near(n, on, hold) { clearTimeout(n.wait); if (on) { n.near = true; wake(); } else n.wait = setTimeout(function () { n.near = false; wake(); }, hold); }
  function pin(n, on) { n.pin = on; n.b.setAttribute("aria-pressed", on); wake(); }
  notes.forEach(function (n) {
    n.b.addEventListener("pointerenter", function (e) { if (e.pointerType === "touch") return; touched = true; near(n, true); });
    n.b.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") near(n, false, HOLD); });
    n.b.addEventListener("focus", function () { if (n.b.matches(":focus-visible")) { touched = true; near(n, true); } });
    n.b.addEventListener("blur", function () { near(n, false, 0); });
    n.b.addEventListener("click", function () { touched = true; var on = !n.pin; pin(n, on); if (!on) near(n, false, 0); });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") notes.forEach(function (n) { pin(n, false); near(n, false, 0); }); });
  // once, shortly after the page opens, the first square shows what they do
  if (!calm.matches) setTimeout(function () { if (!touched) { near(notes[0], true); near(notes[0], false, 5200); } }, 1800);
  function measure() { notes.forEach(function (n) { n.w = n.el.offsetWidth + 14; n.h = n.el.offsetHeight; }); }
  if (document.fonts) document.fonts.ready.then(resize);
  return { draw: draw, width: function () { measure(); return Math.max.apply(null, notes.map(function (n) { return n.w; })); }, busy: function () { return busy; }, size: function (w, h, d) { over.width = w * d; over.height = h * d; over.style.cssText = "left:" + cv.offsetLeft + "px;top:" + cv.offsetTop + "px;width:" + w + "px;height:" + h + "px"; } };
};
