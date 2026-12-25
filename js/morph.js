/* 1320 points that rest as a closed discovery loop and rearrange themselves into
   a robot arm, a decoding language model or a protein when one is chosen.
   The first 660 carry the structure, the rest its surroundings. */
(function () {
  "use strict";
  var cv = document.querySelector(".morph"), ctx = cv.getContext("2d");
  var calm = matchMedia("(prefers-reduced-motion: reduce)"), N = 1320, M = 660, LOOP = 3, W, H, R, dpr, col = {}, visible = false, raf = 0, yaw = 0, yawT = 0;
  var P = [0, 1, 2, 3].map(function () { return new Float32Array(N * 3); }), Q = new Float32Array(N * 3);

  function ss(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function sub(a, b) { return add(a, b, -1); }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function put(k, i, v, ang, tilt, s) { // rotate about y, tilt about x, perspective
    var c = Math.cos(ang), q = Math.sin(ang), x = v[0] * c + v[2] * q, z = -v[0] * q + v[2] * c, y = v[1];
    var ct = Math.cos(tilt), st = Math.sin(tilt), y2 = y * ct - z * st, z2 = y * st + z * ct, p = 3.6 / (3.6 - z2);
    P[k][i * 3] = W / 2 + x * p * s; P[k][i * 3 + 1] = H / 2 - (y2 * p + (k ? 0 : 0.17)) * s; P[k][i * 3 + 2] = z2;
  }

  /* 1. Robot arm: two links solved by inverse kinematics, following a path
        that clears a spherical obstacle. */
  var armLinks = [], RING = 10, parts = [[0, 9], [90, 18], [270, 16], [430, 6]];
  parts.forEach(function (p) {
    for (var r = 0; r < p[1]; r++) for (var j = 0; j < RING; j++) {
      var i = p[0] + r * RING + j; armLinks.push([i, p[0] + r * RING + (j + 1) % RING]);
      if (r) armLinks.push([i, i - RING]);
    }
  });
  for (var r = 0; r < 9; r++) for (var j = 0; j < 10; j++) { armLinks.push([490 + r * 10 + j, 490 + r * 10 + (j + 1) % 10]); if (r) armLinks.push([490 + r * 10 + j, 480 + r * 10 + j]); }
  var OB = [0.42, -0.42, 0], BASE = [-0.62, -0.62, 0];
  function path(u) { var a = Math.PI * (0.97 - 0.94 * u); return [OB[0] + 0.56 * Math.cos(a), OB[1] - 0.08 + 0.72 * Math.sin(a), 0.42 * (u - 0.5)]; }
  function tube(start, a, b, rings, r0, r1, ang) {
    var d = norm(sub(b, a)), s = norm(cross(d, Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), t = cross(d, s);
    for (var i = 0; i < rings; i++) {
      var u = rings > 1 ? i / (rings - 1) : 0, c = add(a, sub(b, a), u), rad = r0 + (r1 - r0) * u;
      for (var j = 0; j < RING; j++) { var g = j / RING * 6.283; put(0, start + i * RING + j, add(add(c, s, Math.cos(g) * rad), t, Math.sin(g) * rad), ang, 0.24, Math.min(R * 1.14, W * 0.4)); }
    }
  }
  var FLOOR = [], SHELL = [];
  for (var fr = 1; FLOOR.length < M; fr++) for (var fa = 0; fa < fr * 8 && FLOOR.length < M; fa++) { var fg = fa / (fr * 8) * 6.283; FLOOR.push([Math.cos(fg) * fr * 0.088, -0.63, Math.sin(fg) * fr * 0.088]); }
  for (var sh0 = 0; sh0 < M; sh0++) { var sy = 1 - 2 * (sh0 + 0.5) / M, sg = sh0 * 2.39996, sr = 1.0 + 0.1 * Math.sin(sh0 * 7.3); SHELL.push([Math.sqrt(1 - sy * sy) * Math.cos(sg) * sr, sy * sr * 0.86, Math.sqrt(1 - sy * sy) * Math.sin(sg) * sr]); }
  function arm(time) {
    var ang = -0.35 + yaw + 0.08 * Math.sin(time * 0.3), u = 0.5 - 0.5 * Math.cos(time * 0.62), e = path(u);
    var sh = add(BASE, [0, 0.42, 0], 1), v = sub(e, sh), d = Math.min(1.5, Math.hypot(v[0], v[1], v[2])), L1 = 0.84, L2 = 0.72;
    var ca = Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), dir = norm(v), up = norm(cross(cross(dir, [0, 1, 0]), dir));
    var el = add(add(sh, dir, L1 * ca), up, L1 * Math.sqrt(1 - ca * ca));
    tube(0, BASE, sh, 9, 0.2, 0.12, ang); tube(90, sh, el, 18, 0.1, 0.07, ang);
    var w = add(e, norm(sub(e, el)), -0.12);
    tube(270, el, w, 16, 0.075, 0.045, ang); tube(430, w, e, 6, 0.06, 0.012, ang);
    for (var i = 0; i < 90; i++) { var la = (Math.floor(i / 10) / 8 - 0.5) * 3.0, lo = (i % 10) / 10 * 6.283; put(0, 490 + i, add(OB, [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)], 0.27), ang, 0.24, Math.min(R * 1.14, W * 0.4)); }
    for (i = 0; i < 80; i++) put(0, 580 + i, path(i / 79), ang, 0.24, Math.min(R * 1.14, W * 0.4));
    for (i = 0; i < M; i++) put(0, M + i, FLOOR[i], ang, 0.24, Math.min(R * 1.14, W * 0.4)); // the floor it stands on
  }

  /* 2. Language model: six decoding steps, five candidates each. Bar length
        is probability. The chosen words spell the aim of this work. Each time the
        scene comes on, the chosen path runs forward once, word by word, and
        then stays: head counts the words reached, STEP is seconds per word. */
  var head = 0, STEP = 0.5, lit = [0, 0, 0, 0, 0, 0];
  var WORDS = [
    [["let", .12], ["help", .56], ["make", .16], ["ask", .10], ["stop", .06]],
    [["people", .15], ["robots", .19], ["AI", .52], ["us", .08], ["them", .06]],
    [["systems", .61], ["models", .21], ["tools", .09], ["labs", .05], ["agents", .04]],
    [["take", .10], ["avoid", .08], ["guess", .07], ["make", .68], ["learn", .07]],
    [["fast", .24], ["bold", .10], ["reliable", .47], ["cheap", .12], ["any", .07]],
    [["bets", .06], ["decisions", .74], ["choices", .13], ["claims", .04], ["plans", .03]]
  ], PICK = WORDS.map(function (c) { return c.reduce(function (b, w, i) { return w[1] > c[b][1] ? i : b; }, 0); });
  var HOT = []; for (var hs = 0; hs < 30; hs++) HOT.push(hs % 5 === PICK[hs / 5 | 0]);
  function node(s, c) { var small = W < 520, gx = Math.min(W * 0.158, 132), gy = Math.min(H * 0.155, 104); return [W / 2 + (s - 2.5) * gx - gx * 0.36, H / 2 + (c - 2) * gy + (small ? 4 : 0), gx]; }
  function tokens() {
    for (var i = 0; i < N; i++) {
      var k = (i % M) / 22 | 0, s = k / 5 | 0, c = k % 5, j = i % 22, n = node(s, c), len = Math.max(3, WORDS[s][c][1] * n[2] * 0.95);
      P[1][i * 3] = n[0] + (j >> 1) / 10 * len; P[1][i * 3 + 1] = n[1] + 9 + (j & 1) * 4.5 + (i < M ? 0 : 2.25); P[1][i * 3 + 2] = 0;
    }
  }

  /* 3. Protein: three helices packed on a small sheet. Invented, not a PDB entry. */
  var ST = 220, bone = [], side = [], kind = [], MUT = [31, 70, 142, 203];
  (function () {
    function helix(a, b, n, turns) { var d = norm(sub(b, a)), s = norm(cross(d, [0, 0, 1])), t = cross(d, s); for (var i = 0; i < n; i++) { var u = i / (n - 1), g = u * turns * 6.283; bone.push(add(add(add(a, sub(b, a), u), s, 0.155 * Math.cos(g)), t, 0.155 * Math.sin(g))); side.push([d[0] * 0.075, d[1] * 0.075, d[2] * 0.075]); kind.push(1); } }
    function strand(a, b, n) { for (var i = 0; i < n; i++) { var u = i / (n - 1), w = u > 0.66 ? 0.012 + 0.135 * (1 - u) / 0.34 : 0.066; bone.push(add(add(a, sub(b, a), u), [0, 0, 1], 0.05 * Math.sin(u * 5))); side.push([w, 0, 0]); kind.push(2); } }
    var gaps = [];
    function loop(n) { gaps.push([bone.length, n]); for (var i = 0; i < n; i++) { bone.push(null); side.push([0.012, 0, 0]); kind.push(0); } }
    helix([-0.62, -0.62, 0.3], [-0.5, 0.5, 0.34], 52, 3.6); loop(10);
    strand([-0.3, 0.52, -0.2], [-0.26, -0.5, -0.2], 18); loop(8);
    strand([0.0, -0.52, -0.24], [0.0, 0.5, -0.24], 18); loop(10);
    helix([0.12, 0.62, 0.36], [0.2, -0.46, 0.42], 48, 3.3); loop(10);
    helix([0.62, -0.6, -0.12], [0.6, 0.55, -0.1], 46, 3.3);
    gaps.forEach(function (g) {
      var a = bone[g[0] - 1], a0 = bone[g[0] - 3], b = bone[g[0] + g[1]], b0 = bone[g[0] + g[1] + 2], c1 = add(a, norm(sub(a, a0)), 0.32), c2 = add(b, norm(sub(b, b0)), 0.32);
      for (var i = 0; i < g[1]; i++) { var t = (i + 1) / (g[1] + 1), m = 1 - t, v = [0, 0, 0]; v = add(v, a, m * m * m); v = add(v, c1, 3 * m * m * t); v = add(v, c2, 3 * m * t * t); bone[g[0] + i] = add(v, b, t * t * t); }
    });
  })();
  function protein(time) { var a = time * 0.22 + yaw; for (var i = 0; i < ST; i++) for (var j = 0; j < 3; j++) put(2, i * 3 + j, add(bone[i], side[i], j - 1), a, 0.12, R * 1.02); for (i = 0; i < M; i++) put(2, M + i, SHELL[i], a * 0.6, 0.12, R * 0.92); }

  /* 4. The loop: a ring of points, wide where doubt is large (after new
        hypotheses) and narrow once an experiment has been absorbed. */
  var NODES = [["Hypothesise", "knowledge & data", 0, -1.18], ["Decide", "predict & plan", 0.93, -0.05], ["Experiment", "real-world feedback", 0, 1.05], ["Update", "belief & uncertainty", -1.02, -0.05]];
  var off = []; for (var o = 0; o < N; o++) { var u1 = (o * 0.754877 + 0.13) % 1, u2 = (o * 0.569840 + 0.37) % 1; off.push(Math.sqrt(-2 * Math.log(1 - u1 * 0.91)) * Math.cos(6.283 * u2)); }
  function circuit(time) {
    for (var i = 0; i < N; i++) {
      var a = i / N * 6.283 + time * 0.07 * 6.283 * 0.4, q = 0.5 + 0.5 * Math.cos(a - 1.0), r = R * (0.86 + off[i] * (0.006 + 0.1 * q * q));
      P[3][i * 3] = W / 2 + Math.sin(a) * r; P[3][i * 3 + 1] = H / 2 - Math.cos(a) * r; P[3][i * 3 + 2] = 0;
    }
  }

  /* Any scene can turn into any other, even halfway through: the points set off
     from wherever they are (F) towards the chosen scene. */
  var now3 = LOOP, u = 1, F = new Float32Array(N * 3), was = new Uint8Array(N).fill(LOOP), cur = new Uint8Array(N).fill(LOOP), show = [0, 0, 0, 1], held = [0, 0, 0, 1], last = 0;
  function go(k) {
    if (k === now3) return; now3 = k; F.set(Q); was.set(cur); held = show.slice(); u = calm.matches ? 1 : 0; if (k === 1) head = 0; once();
  }
  function hue(k, i) {
    if (k === LOOP) return [col.c, col.m, col.y][i % 3];
    var hot = k === 0 ? i >= 580 && i < M : k === 1 ? HOT[(i % M) / 22 | 0] && lit[(i % M) / 110 | 0] > (i % 22 >> 1) / 11 : i < M && MUT.indexOf(i / 3 | 0) >= 0; return hot ? col.mag : col.ink;
  }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mixc(a, b, t) { return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }) + ")"; }

  function draw(time) {
    yaw += (yawT - yaw) * 0.06;
    var i, q, dt = Math.min(0.05, Math.max(0, time - last)); last = time; if (u < 1) u = Math.min(1, u + dt / 1.5);
    if (now3 === 1 && u > 0.9) head = calm.matches ? 6 : Math.min(6, head + dt / STEP);
    lit = lit.map(function (v, k) { return ss(k, k + 0.5, head); });
    [arm, tokens, protein, circuit][now3](time);
    for (i = 0; i < N; i++) { // each point leaves slightly after its neighbour, on a curved way over
      var d = (i % M) / M * 0.35, t = u >= 1 ? 1 : ss(d, d + 0.65, u), arc = u < 1 ? Math.sin(t * Math.PI) * R * 0.2 : 0;
      for (q = 0; q < 3; q++) Q[i * 3 + q] = F[i * 3 + q] + (P[now3][i * 3 + q] - F[i * 3 + q]) * t;
      if (arc) { Q[i * 3] += Math.cos(i * 2.4) * arc; Q[i * 3 + 1] += Math.sin(i * 2.4) * arc; }
      cur[i] = t > 0.5 ? now3 : was[i];
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineCap = "round"; ctx.lineJoin = "round";
    show = held.map(function (v, k) { var out = v * (1 - ss(0, 0.22, u)); return k === now3 ? Math.max(out, ss(0.74, 1, u)) : out; });

    if (show[0] > 0) {
      ctx.globalAlpha = show[0] * 0.5; ctx.lineWidth = 1; ctx.strokeStyle = col.ink; ctx.beginPath();
      for (i = 0; i < armLinks.length; i++) { var L = armLinks[i]; ctx.moveTo(Q[L[0] * 3], Q[L[0] * 3 + 1]); ctx.lineTo(Q[L[1] * 3], Q[L[1] * 3 + 1]); } ctx.stroke();
      ctx.globalAlpha = show[0]; ctx.fillStyle = col.mag; ctx.beginPath(); ctx.arc(Q[489 * 3], Q[489 * 3 + 1], 7, 0, 7); ctx.fill();
      label("obstacle", Q[495 * 3], P[0][530 * 3 + 1] + R * 0.37);
    }
    if (show[1] > 0) {
      var fs = Math.max(11.5, Math.min(21, W * 0.028));
      for (var s = 0; s < 6; s++) {
        var on = lit[s], run = Math.min(1, Math.max(0, (head - s + 0.6) / 0.6));
        for (var c = 0; c < 5; c++) {
          var n = node(s, c), chosen = c === PICK[s];
          if (s) {
            var pr = node(s - 1, PICK[s - 1]), x0 = pr[0] + pr[2] * 0.72, x1 = n[0] - 5, h0 = x0 + n[2] * .16, h1 = x1 - n[2] * .16;
            ctx.globalAlpha = show[1] * 0.28; ctx.strokeStyle = col.ink; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x0, pr[1]); ctx.bezierCurveTo(h0, pr[1], h1, n[1], x1, n[1]); ctx.stroke();
            if (chosen && run > 0) reach(x0, pr[1], h0, h1, x1, n[1], run);
          }
          ctx.globalAlpha = show[1] * (chosen ? 1 : 0.72); ctx.fillStyle = chosen && on > 0.5 ? col.mag : col.ink; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
          ctx.font = (chosen && on > 0.5 ? 700 : 500) + " " + fs + "px Ysabeau, 'Gill Sans', sans-serif"; ctx.fillText(WORDS[s][c][0], n[0], n[1] + 2);
        }
      }
    }
    if (show[2] > 0) {
      // Catmull-Rom subdivision of the ribbon edges, painted back to front
      var lo = rgb(col.w4), hi = rgb(col.w1), dk = rgb(col.ink), seg = [], SUB = 3, prev = null;
      var at = function (m, t, off) {
        var o = []; for (var q = 0; q < 3; q++) {
          var g = function (n) { return Q[Math.min(ST - 1, Math.max(0, n)) * 9 + off * 3 + q]; }, a = g(m - 1), b = g(m), c = g(m + 1), d = g(m + 2);
          o.push(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t));
        } return o;
      };
      for (i = 0; i < ST - 1; i++) for (q = 0; q < SUB; q++) {
        var A = prev || [at(i, 0, 0), at(i, 0, 2)], B = [at(i, (q + 1) / SUB, 0), at(i, (q + 1) / SUB, 2)];
        seg.push({ a: A, b: B, k: kind[i], z: (A[0][2] + A[1][2] + B[0][2] + B[1][2]) / 4 }); prev = B;
      }
      seg.sort(function (x, y) { return x.z - y.z; });
      seg.forEach(function (g) {
        var a = g.a[0], a2 = g.a[1], b = g.b[0], b2 = g.b[1]; ctx.globalAlpha = show[2];
        if (!g.k) { ctx.strokeStyle = mixc(dk, hi, 0.45 - g.z * 0.25); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo((a[0] + a2[0]) / 2, (a[1] + a2[1]) / 2); ctx.lineTo((b[0] + b2[0]) / 2, (b[1] + b2[1]) / 2); ctx.stroke(); return; }
        var nx = (b[0] - a[0]) * (a2[1] - a[1]) - (b[1] - a[1]) * (a2[0] - a[0]);
        var sh = Math.abs(nx) / (Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * R) * Math.hypot(a2[0] - a[0], a2[1] - a[1], (a2[2] - a[2]) * R) || 1);
        var f = nx > 0 ? mixc(lo, hi, 0.35 + 0.5 * sh) : mixc(lo, dk, 0.5 - 0.42 * sh);
        ctx.fillStyle = ctx.strokeStyle = f; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b2[0], b2[1]); ctx.lineTo(a2[0], a2[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = col.ink; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.moveTo(a2[0], a2[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
      });
      ctx.globalAlpha = show[2];
      MUT.forEach(function (m) { ctx.fillStyle = col.mag; ctx.strokeStyle = col.page; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(Q[m * 9 + 3], Q[m * 9 + 4], 8 + Q[m * 9 + 5] * 3, 0, 7); ctx.fill(); ctx.stroke(); });
    }
    connect();
    // the points themselves
    ctx.globalCompositeOperation = col.blend;
    for (i = 0; i < N; i++) {
      var k = cur[i], z = Q[i * 3 + 2], c = hue(k, i), hot = c === col.mag, far = i >= M && (k === 0 || k === 2), al = far ? 0.3 + z * 0.22 : 0.72 + z * 0.4;
      if (i < M) al *= 1 - show[2]; if (al <= 0.02) continue;
      ctx.globalAlpha = Math.min(1, al); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(Q[i * 3], Q[i * 3 + 1], Math.max(0.4, (hot ? 1.9 : k === LOOP ? 2 : far ? 1.15 : 1.45) + z * 0.5), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    if (show[3] > 0) {
      ctx.globalAlpha = show[3]; var big = Math.max(17, R * 0.09), sm = Math.max(14, R * 0.07);
      NODES.forEach(function (n) {
        var x = W / 2 + n[2] * R * 0.4, y = H / 2 + n[3] * R * 0.4; ctx.textAlign = "center"; ctx.fillStyle = col.ink;
        ctx.font = "600 " + big + "px Ysabeau, 'Gill Sans', sans-serif"; ctx.fillText(n[0], x, y);
        ctx.font = "400 " + sm + "px Ysabeau, 'Gill Sans', sans-serif"; ctx.fillStyle = col.soft; ctx.fillText(n[1], x, y + sm * 1.25);
      });
      var g = (calm.matches ? 0.55 : time * 0.07 % 1) * 6.283, gr = R * 0.86; ctx.fillStyle = col.mag; ctx.strokeStyle = col.page; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(W / 2 + Math.sin(g) * gr, H / 2 - Math.cos(g) * gr, 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
    }
  }
  /* Lines from the stage to the three boxes: always from the same point at the edge of the
     stage, whichever scene is on. One slant, then straight, as in the opening figure. */
  var wires = document.querySelector(".wires"), wire = wires.querySelector("path"), knot = wires.querySelector("circle"), boxes = [].slice.call(document.querySelectorAll(".dims li")), ends = [], sx = 0, sy = 0, drawn = "";
  function measure() {
    var b = wires.getBoundingClientRect(), c = cv.getBoundingClientRect(); sx = c.left - b.left; sy = c.top - b.top;
    ends = boxes.map(function (e) { var r = e.getBoundingClientRect(); return [r.left - b.left, r.top - b.top + r.height / 2]; }); drawn = "";
  }
  function connect() {
    var x = sx + W - 10, y = sy + H / 2, key = x.toFixed(1) + "," + y.toFixed(1); if (key === drawn || !ends.length) return; drawn = key;
    wire.setAttribute("d", ends.map(function (e) { return "M" + key + "L" + (e[0] - 26) + "," + e[1] + "H" + e[0]; }).join("")); knot.setAttribute("cx", x); knot.setAttribute("cy", y);
  }
  function reach(x0, y0, h0, h1, x1, y1, t) { // the first part of a link, up to t
    var mix = function (a, b) { return a + (b - a) * t; }, ax = mix(x0, h0), bx = mix(h0, h1), by = mix(y0, y1), cx = mix(h1, x1), dx = mix(ax, bx), dy = mix(y0, by), ex = mix(bx, cx), ey = mix(by, y1);
    ctx.globalAlpha = show[1]; ctx.strokeStyle = col.mag; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(ax, y0, dx, dy, mix(dx, ex), mix(dy, ey)); ctx.stroke();
  }
  function label(t, x, y) { ctx.font = "italic 500 22px 'EB Garamond', Garamond, Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = col.ink; ctx.fillText(t, x, y); }

  function colours() { var cs = getComputedStyle(document.documentElement); ["page", "ink", "soft", "mag", "w1", "w4", "c", "m", "y", "blend"].forEach(function (n) { col[n] = cs.getPropertyValue("--" + n).trim(); }); }
  function size() { W = cv.clientWidth; H = cv.clientHeight; R = Math.min(W * 0.44, H * 0.5); dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; measure(); once(); }
  function frame(now) { raf = 0; draw(now / 1000); if (visible && !calm.matches) raf = requestAnimationFrame(frame); }
  function once() { if (!raf) raf = requestAnimationFrame(calm.matches ? function () { raf = 0; draw(2.2); } : frame); }
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) once(); }).observe(cv);
  new ResizeObserver(size).observe(cv); new ResizeObserver(function () { measure(); once(); }).observe(document.querySelector(".dims"));
  cv.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") yawT = (e.offsetX / W - 0.5) * 0.9; });
  cv.addEventListener("pointerleave", function () { yawT = 0; });
  document.addEventListener("themechange", function () { colours(); once(); });
  colours(); size(); circuit(0); Q.set(P[LOOP]); F.set(Q);

  /* Pointing at a system brings its scene on; it stays while the pointer is on
     the stage and the loop returns afterwards. A click keeps it, or lets it go. */
  var stage = document.querySelector(".theatre"), buttons = [].slice.call(stage.querySelectorAll("[data-show]")), scenes = [].slice.call(stage.querySelectorAll("[data-scene]")), pin = null, wait = 0;
  function set(k) {
    clearTimeout(wait); go(k);
    buttons.forEach(function (b) { b.classList.toggle("on", +b.dataset.show === k); b.setAttribute("aria-pressed", +b.dataset.show === pin); });
    scenes.forEach(function (a) { a.classList.toggle("on", +a.dataset.scene === k); });
  }
  function soon(k, ms) { clearTimeout(wait); wait = setTimeout(function () { set(k); }, ms); }
  buttons.forEach(function (b) {
    var k = +b.dataset.show;
    b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") soon(k, 90); });
    b.addEventListener("focus", function () { if (b.matches(":focus-visible")) set(k); });
    b.addEventListener("click", function () { pin = pin === k ? null : k; set(pin === null ? LOOP : k); });
  });
  stage.addEventListener("pointerenter", function () { clearTimeout(wait); });
  stage.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") soon(pin === null ? LOOP : pin, 600); });
  stage.addEventListener("focusout", function (e) { if (!stage.contains(e.relatedTarget) && !stage.matches(":hover")) soon(pin === null ? LOOP : pin, 200); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && now3 !== LOOP) { pin = null; set(LOOP); } });
  set(LOOP);
})();
