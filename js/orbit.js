/* The opening figure: an orbit that never closes.
   A bundle of hypotheses travels outward on a spiral. Ahead of the agent they
   fan out; at each experiment they are pinched together; behind it they settle
   into register and print black. Every turn starts from what the last one
   settled, and reaches past it. Once a turn the view draws back by exactly one
   turn's growth, so the orbit can keep growing, and every ring and experiment
   comes to rest precisely where the one before it was. */
(function () {
  "use strict";
  var TAU = Math.PI * 2, K = 66, GROW = 1.72, TURN = 17, AHEAD = 0.46, START = 6.12, HOLD = 0.62, BASE = 0.66, CORE = 0.075, PHI = -1.725;
  var TESTS = [0.08, 0.38, 0.7]; // where in each turn the experiments fall
  var hero = document.querySelector(".hero"), cv = hero.querySelector(".orbit"), ctx = cv.getContext("2d");
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  var T, t = 0, visible = true, raf = 0, last = 0, drag = null, tiltX = 0.74, roll = -0.3;
  var notes = null, step = 0; // the callouts, in notes.js
  var W = 0, H, R, cx, cy, dpr, col = {};

  function rng(seed) { return function () { seed = (seed + 0x6d2b79f5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function ease(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
  var r = rng(23), S = [];
  function gauss() { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r()); }
  for (var k = 0; k < K; k++) { // each hypothesis: smooth noise along the path, in two directions
    S.push({ a: gauss(), b: gauss(), c: gauss(), d: gauss(), f: 1.1 + 1.5 * r(), g: 2.6 + 2.2 * r(), p: r() * TAU, q: r() * TAU, u: r() * TAU, v: r() * TAU, w: 0.5 + r() });
  }

  function spread(tau) { // how far hypotheses disagree at a point on the path
    var age = T - tau, a = age < 0 ? 0.17 + 0.95 * Math.pow(-age, 1.25) : 0.008 + 0.162 * Math.exp(-age / 1.05);
    for (var n = Math.floor(tau) - 1; n <= Math.floor(tau) + 1; n++) for (var i = 0; i < 3; i++) { var p = n + TESTS[i], d = (tau - p) / 0.062; if (d > 4 || d < -4) continue; var s = ease((T - p + 0.012) / 0.075); if (s > 0) a *= 1 - 0.97 * s * Math.exp(-d * d); }
    return a;
  }
  // the view holds still while the orbit pushes outward, then draws back by one turn's growth
  function headRadius() { var f = T - Math.floor(T); return R * BASE * Math.pow(GROW, f - ease((f - HOLD) / (1 - HOLD))); }

  function paint() {
    if (!W) return;
    var rh = headRadius(), ct = Math.cos(tiltX), st = Math.sin(tiltX), cr = Math.cos(roll), sr = Math.sin(roll), dark = col.blend === "screen";
    function place(rad, ang, lift) { // tilted disc, a little perspective
      var x = Math.cos(ang) * rad, y = Math.sin(ang) * rad, Y = y * ct - lift * st, z = y * st + lift * ct, f = 1 / (1 - z / (R * 6)); x *= f; Y *= f; return [cx + x * cr - Y * sr, cy + x * sr + Y * cr];
    }
    // sample the path from the vanishing centre to beyond the agent
    var P = [], tau = Math.max(0, T - Math.log(rh / (R * CORE)) / Math.log(GROW)), end = T + AHEAD;
    while (tau < end) { var rad = rh * Math.pow(GROW, tau - T); P.push({ s: tau, r: rad, a: tau * TAU + PHI, e: spread(tau) }); tau += Math.min(0.03, Math.max(0.0055, 5.5 / (TAU * rad))); }
    // runs of the path that share a weight and a strength
    var cuts = [], i = 0; while (i < P.length - 1) { var s0 = P[i].s, len = s0 > T - 0.02 ? 0.042 : 0.34, j = i + 1; while (j < P.length - 1 && P[j].s < s0 + len && !(s0 < T && P[j].s > T)) j++; cuts.push([i, j]); i = j; }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineJoin = "round"; ctx.lineCap = "butt";
    ctx.globalCompositeOperation = col.blend; var X = new Float32Array(P.length), Yy = new Float32Array(P.length), unit = R / 400;
    for (var k = 0; k < K; k++) {
      var h = S[k]; ctx.strokeStyle = col.inks[k % 3];
      for (i = 0; i < P.length; i++) {
        var p = P[i], w = t * 0.12 * h.w, e = p.e, n = 0, m = 0;
        if (e > 0.0004) { n = 0.62 * (h.a * Math.sin(h.f * p.s * TAU * 0.5 + h.p + w) + 0.55 * h.b * Math.sin(h.g * p.s * TAU * 0.5 + h.q - w)); m = 0.62 * (h.c * Math.sin(h.f * p.s * TAU * 0.5 + h.u - w) + 0.55 * h.d * Math.sin(h.g * p.s * TAU * 0.5 + h.v + w)); }
        var q = place(p.r * Math.exp(0.9 * e * n), p.a, p.r * e * m * 0.8); X[i] = q[0]; Yy[i] = q[1];
      }
      for (var c = 0; c < cuts.length; c++) {
        var a = cuts[c][0], b = cuts[c][1], mid = (P[a].s + P[b].s) / 2, fut = Math.max(0, (mid - T) / AHEAD), sz = P[a].r / R;
        ctx.globalAlpha = (dark ? 0.62 : 0.52) * Math.pow(1 - Math.min(1, fut), 1.3) * Math.min(1, 0.25 + sz * 5) * ease((sz - CORE) / 0.05); if (ctx.globalAlpha < 0.01) continue;
        ctx.lineWidth = unit * (0.45 + 0.8 * Math.min(1, sz)); ctx.beginPath(); ctx.moveTo(X[a], Yy[a]); for (i = a + 1; i <= b; i++) ctx.lineTo(X[i], Yy[i]); ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;

    // experiments already made
    for (i = Math.floor(P[0].s) * 3; Math.floor(i / 3) + TESTS[i % 3] <= T; i++) {
      var x = Math.floor(i / 3) + TESTS[i % 3], rad = rh * Math.pow(GROW, x - T), o = place(rad, x * TAU + PHI, 0), born = ease((T - x) / 0.05), z = unit * (1 + 3.6 * Math.min(1, rad / R)); if (rad < R * (CORE + 0.03)) continue;
      ctx.fillStyle = col.page; ctx.strokeStyle = col.ink; ctx.lineWidth = unit * (0.8 + 1.1 * Math.min(1, rad / R)); ctx.beginPath(); ctx.arc(o[0], o[1], z * born, 0, 7); ctx.fill(); ctx.stroke();
      var ripple = (T - x) / 0.16; if (ripple < 1) { ctx.strokeStyle = col.mag; ctx.globalAlpha = 0.8 * (1 - ripple); ctx.lineWidth = 1.6 * unit; ctx.beginPath(); ctx.arc(o[0], o[1], unit * (7 + 46 * ease(ripple)), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    // the agent
    var g = place(rh, T * TAU + PHI, 0); ctx.fillStyle = col.mag; ctx.strokeStyle = col.page; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(g[0], g[1], Math.max(6, 9.5 * unit), 0, 7); ctx.fill(); ctx.stroke();
    if (notes) { // a place on the settled orbit, by turn and experiment: it stays put while the view is still
      notes.draw({ W: W, H: H, cx: cx, cy: cy, R: R, dpr: dpr, col: col, test: function (turn, i) { return place(R * BASE * Math.pow(GROW, TESTS[i] - turn), TESTS[i] * TAU + PHI, 0); } }, step); step = 0; }
  }

  function frame(now) {
    raf = 0; var dt = Math.min(50, now - last) / 1000; last = now; step = dt;
    if (!calm.matches) { t += dt; T += dt / TURN; }
    paint(); if (visible && (!calm.matches || (notes && notes.busy()))) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function colours() { var cs = getComputedStyle(document.documentElement), g = function (n) { return cs.getPropertyValue(n).trim(); }; col = { page: g("--page"), ink: g("--ink"), mag: g("--mag"), inks: [g("--c"), g("--m"), g("--y")], blend: g("--blend") }; }
  function headline() { // the baseline of the headline's first line
    var h1 = hero.querySelector("h1"), cs = getComputedStyle(h1); ctx.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily; var m = ctx.measureText("E"), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent;
    return h1.getBoundingClientRect().top - cv.getBoundingClientRect().top + (parseFloat(cs.lineHeight) - a - d) / 2 + a;
  }
  function size() {
    W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
    var phone = innerWidth <= 800, words = notes ? notes.width() : 0; // leave room for the phrases on the right
    var h = hero.clientHeight; // the canvas runs on a little below the hero, so the open lines can fade out behind the news
    R = phone ? Math.min(W * 0.34, 230) : Math.min(W * 0.26, h * 0.54);
    // the line under the first phrase (0.505 R above the centre) is level with the first line of the headline
    cy = phone ? H * 0.5 : Math.max(h * 0.4, Math.min(h * 0.6, headline() + R * 0.505));
    cx = phone ? W * 0.425 : Math.min(W * 0.67, W - (W < 1180 ? 24 : parseFloat(getComputedStyle(hero).paddingRight)) - words - R * 0.63); // the longest phrase ends at the page margin
    if (notes) notes.size(W, H, dpr);
    paint();
  }
  function begin() { T = calm.matches ? 6.52 : START; }
  cv.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") return; drag = [e.clientX, e.clientY, roll, tiltX]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", function (e) { if (!drag) return; roll = drag[2] + (e.clientX - drag[0]) / R * 0.6; tiltX = Math.max(0, Math.min(1.25, drag[3] + (e.clientY - drag[1]) / R * 0.8)); if (!raf) paint(); });
  ["pointerup", "pointercancel"].forEach(function (n) { cv.addEventListener(n, function () { drag = null; }); });
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; wake(); }).observe(cv);
  if (window.orbitNotes) notes = window.orbitNotes(hero, cv, wake, size);
  colours(); begin(); size(); new ResizeObserver(size).observe(cv);
  document.addEventListener("themechange", function () { colours(); paint(); });
})();
