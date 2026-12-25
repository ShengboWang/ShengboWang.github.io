/* The last figure: one settled line under the heading that opens out into many. */
(function () {
  "use strict";
  var box = document.querySelector(".closing"), cv = box.querySelector("canvas"), ctx = cv.getContext("2d"), mark = box.querySelector(".opening"), text = box.querySelector(".offers");
  var calm = matchMedia("(prefers-reduced-motion: reduce)"), TAU = Math.PI * 2, K = 72, S = [], seen = false, raf = 0, seed = 11;
  var INKS = ["#00a27c", "#d62a7c", "#a88a08"]; // on the dark band these add up to near white
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var k = 0; k < K; k++) S.push({ a: Math.sqrt(-2 * Math.log(1 - rnd() * 0.97)) * Math.cos(TAU * rnd()), p: rnd() * TAU, q: rnd() * TAU, f: 0.5 + rnd() * 0.8, v: 0.5 + rnd() });
  function draw(now) {
    raf = 0; var W = cv.clientWidth, H = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2), t = calm.matches ? 0 : now / 1000, phone = innerWidth <= 800;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    var b = box.getBoundingClientRect(), m = mark.getBoundingClientRect(), x0 = m.left - b.left, y0 = m.top - b.top + m.height / 2, x1 = x0 + (phone ? 0.3 * m.width : text.offsetWidth), amp = phone ? m.height * 0.42 : H * 0.3, rise = phone ? 0 : H * 0.1;
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = "screen"; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.62;
    for (var k = 0; k < K; k++) {
      var s = S[k]; ctx.strokeStyle = INKS[k % 3]; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0);
      for (var i = 1; i <= 90; i++) {
        var u = i / 90, w = Math.pow(u, 1.7);
        ctx.lineTo(x1 + (W + 4 - x1) * u, y0 - rise * u * u + amp * w * (0.62 * s.a + 0.34 * Math.sin(u * TAU * s.f + s.p + t * 0.16 * s.v) + 0.16 * Math.sin(u * TAU * 1.9 + s.q - t * 0.12)));
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; // the point where it opens
    ctx.fillStyle = "#ff7cc0"; ctx.strokeStyle = "#0c3b2c"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x1, y0, 7, 0, TAU); ctx.fill(); ctx.stroke();
    if (seen && !calm.matches) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(draw); }
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }).observe(box);
  new ResizeObserver(wake).observe(box);
})();
