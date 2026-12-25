/* The last words of the opening line, underlined by one stroke that comes apart into many. */
(function () {
  "use strict";
  var span = document.querySelector(".lede span"); if (!span) return; // no marked words, no stroke
  var box = span.parentNode, svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), seed = 5;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  svg.setAttribute("aria-hidden", "true"); box.append(svg);
  var S = []; for (var i = 0; i < 27; i++) S.push([Math.sqrt(-2 * Math.log(1 - rnd() * 0.95)) * Math.cos(6.283 * rnd()), rnd() * 6.283, 0.7 + rnd()]);
  function draw() {
    var r = span.getClientRects(), b = box.getBoundingClientRect(), a = r[r.length - 1], em = parseFloat(getComputedStyle(box).fontSize), W = a.width, H = em * 0.72;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.style.cssText = "left:" + (a.left - b.left) + "px;top:" + (a.bottom - b.top - em * 0.3) + "px;width:" + W + "px;height:" + H + "px";
    svg.innerHTML = S.map(function (s, k) {
      var d = ""; for (var j = 0; j <= 40; j++) { var u = j / 40, w = Math.pow(Math.max(0, (u - 0.12) / 0.88), 1.8); d += (j ? "L" : "M") + (u * W).toFixed(1) + " " + (H * 0.42 + em * 0.24 * w * (0.75 * s[0] + 0.5 * Math.sin(u * 6.283 * s[2] + s[1]))).toFixed(2); }
      return '<path d="' + d + '" style="stroke:var(--' + "cmy"[k % 3] + ')"/>';
    }).join("");
  }
  new ResizeObserver(draw).observe(box); if (document.fonts) document.fonts.ready.then(draw);
})();
