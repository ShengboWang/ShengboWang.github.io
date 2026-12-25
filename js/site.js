/* Renders content.js into the page. */
(function () {
  "use strict";
  var D = window.SITE, $ = function (s) { return document.querySelector(s); };
  D.publications = D.publications.filter(function (p) { return !p.hidden; });
  var DIMS = [["safety", "Safety"], ["optimality", "Optimality"], ["efficiency", "Data-efficiency"]],
      APPS = [["robotics", "Robotics and control"], ["ml", "ML and LLMs"], ["discovery", "Scientific discovery"]];
  function el(tag, props, kids) {
    var e = document.createElement(tag); props = props || {};
    Object.keys(props).forEach(function (k) { if (k in e) e[k] = props[k]; else e.setAttribute(k, props[k]); });
    [].concat(kids || []).forEach(function (c) { if (c != null) e.append(c); }); return e;
  }

  document.querySelectorAll("[data-role]").forEach(function (p) { p.append(D.role.text); });
  var ICON = { // drawn on a 24 by 24 grid
    "Email": "M3 6h18v12H3zM3 7l9 7 9-7",
    "LinkedIn": "M4 4h16v16H4zM8 11v5M8 8v.01M12 16v-5M12 13.2c0-3 4-3 4 0V16",
    "Scholar": "M2 10l10-6 10 6-10 6zM6 13v5c3 3 9 3 12 0v-5", "ORCID": "M12 3a9 9 0 100 18 9 9 0 000-18M8.5 10v6.5M8.5 7.5v.01M12 10v6.5h1.4a3.2 3.2 0 000-6.5z",
    "GitHub": "M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14" }, local = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);
  function icon(k) { var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", ICON[k] || "M5 12h14M13 6l6 6-6 6"); s.append(p); return s; }
  document.querySelectorAll("[data-links]").forEach(function (u) {
    D.links.forEach(function (l) {
      if (l.url) u.append(el("li", {}, el("a", { href: l.url }, [icon(l.label), l.label])));
      else if (local) u.append(el("li", {}, el("span", { className: "todo", title: "Only visible on your computer until a link is added in js/content.js" }, [icon(l.label), l.label + ": add link"])));
    });
  });
  D.news.forEach(function (n) { $("[data-news]").append(el("li", {}, [el("time", {}, n.date), el("div", {}, [el("h3", {}, n.url ? el("a", { href: n.url }, n.title) : n.title), el("p", {}, n.text)])])); });

  function glyph(k) { var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS(s.namespaceURI, "use"); s.setAttribute("class", "glyph"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#g-" + k); s.append(u); return s; }

  /* Publications and the index table */
  var pick = { dim: null, app: null }, full = false, buttons = [];
  function hits(d, a) { return D.publications.filter(function (p) { return (!d || p.dims.indexOf(d) >= 0) && (!a || p.apps.indexOf(a) >= 0); }); }
  function choose(d, a) { var same = pick.dim === d && pick.app === a; pick = same ? { dim: null, app: null } : { dim: d, app: a }; list(); }
  function button(d, a, label, props) {
    var b = el("button", Object.assign({ type: "button", onclick: function () { choose(d, a); } }, props), label);
    buttons.push([b, d, a]); return b;
  }
  var T = $("[data-matrix]");
  T.append(el("thead", {}, el("tr", {}, [el("td")].concat(APPS.map(function (a) { return el("th", { scope: "col" }, button(null, a[0], a[1])); })))));
  T.append(el("tbody", {}, DIMS.map(function (d) {
    return el("tr", {}, [el("th", { scope: "row" }, button(d[0], null, [glyph(d[0]), el("span", {}, d[1])]))].concat(APPS.map(function (a) {
      var n = hits(d[0], a[0]).length;
      return el("td", {}, button(d[0], a[0], String(n), { "data-n": Math.min(3, n), "aria-label": d[1] + ", " + a[1] + ": " + n + (n === 1 ? " paper" : " papers") }));
    })));
  })));

  function bib(p) { // BibTeX from the fields in content.js
    var word = p.title.split(/[^A-Za-z]+/)[0].toLowerCase(), arx = (p.links.arXiv || "").split("/abs/")[1], f = [["title", "{" + p.title + "}"], ["author", p.authors.join(" and ")], [p.kind === "article" ? "journal" : p.kind === "inproceedings" ? "booktitle" : "howpublished", p.venue], ["year", p.year]];
    if (p.doi) f.push(["doi", p.doi]); if (arx) f.push(["eprint", arx], ["archivePrefix", "arXiv"]);
    return "@" + p.kind + "{" + p.authors[0].split(" ").pop().toLowerCase() + p.year + word + ",\n" + f.map(function (x) { return "  " + x[0] + " = {" + x[1] + "}"; }).join(",\n") + "\n}";
  }
  function whole(t) { return t.split(/(\S+-\S+)/).map(function (w, i) { return i % 2 ? el("span", { className: "whole" }, w) : w; }); } // Finite-Time stays on one line
  function entry(p) {
    var who = []; p.authors.forEach(function (a, i) { if (i) who.push(", "); who.push(el(a === D.name ? "b" : "span", { className: "whole" }, a)); });
    var out = el("div", { className: "out" }), main = Object.values(p.links || {}).filter(Boolean)[0]; // the title opens the first link
    Object.keys(p.links || {}).forEach(function (k) { if (p.links[k]) out.append(el("a", { href: p.links[k] }, k)); });
    out.append(el("button", { type: "button", onclick: function (e) {
      var b = e.currentTarget; navigator.clipboard.writeText(bib(p)).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Copy failed"; });
      setTimeout(function () { b.textContent = "BibTeX"; }, 1600);
    } , title: "Copy BibTeX" }, "BibTeX"));
    return el("li", {}, [
      el("p", { className: "where" }, [el("i", {}, p.venue), " " + p.year]),
      el("h3", {}, main ? el("a", { href: main }, whole(p.title)) : whole(p.title)), el("p", { className: "who" }, who), out]);
  }
  function list() {
    var h = hits(pick.dim, pick.app), any = pick.dim || pick.app; if (!any && !full) h = h.filter(function (p) { return p.selected; });
    $("[data-pubs]").replaceChildren.apply($("[data-pubs]"), h.length ? h.map(entry) : [el("li", { className: "empty" }, "No papers here yet.")]);
    $("[data-count]").textContent = any ? "Showing " + h.length + " of " + D.publications.length : full ? "Showing all " + D.publications.length : "Showing " + h.length + " selected papers of " + D.publications.length;
    $("[data-clear]").textContent = any || !full ? "Show all" : "Show selected";
    buttons.forEach(function (b) {
      b[0].setAttribute("aria-pressed", !!any && b[1] === pick.dim && b[2] === pick.app);
      b[0].classList.toggle("on", !!any && (!pick.dim || b[1] === pick.dim) && (!pick.app || b[2] === pick.app) && b[1] !== null && b[2] !== null);
    });
  }
  $("[data-clear]").onclick = function () { full = !!(pick.dim || pick.app) || !full; pick = { dim: null, app: null }; list(); };
  list();

  var bar = $(".bar"); function stuck() { bar.classList.toggle("stuck", scrollY > 40); }
  addEventListener("scroll", stuck, { passive: true }); stuck();

  $(".theme").onclick = function () {
    var r = document.documentElement, dark = r.dataset.theme === "dark";
    r.dataset.theme = dark ? "light" : "dark"; try { localStorage.setItem("colours", r.dataset.theme); } catch (e) {}
    document.dispatchEvent(new Event("themechange"));
  };
})();
