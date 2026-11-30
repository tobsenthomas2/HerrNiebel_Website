/* =========================================================================
   Prüfströme für Überspannungsschutzgeräte: 10/350 µs und 8/20 µs
   10/350 µs: Heidler-Funktion mit τ1 = 19 µs, n = 10 und τ2 = 476 µs
              (DIN EN 62305-1 nennt 485 µs; leicht angepasst, damit sich
              T2 = 350 µs genau ergibt)
   8/20 µs:   i(t) ~ t³ · e^(−t/τ) mit τ = 3,911 µs (DIN EN 61000-4-5)
   Stirnzeit T1 = 1,25 · (t90 − t10), virtueller Ursprung O1 auf der Geraden
   durch die 10-%- und 90-%-Punkte, Rückenhalbwertszeit T2 = t50 − O1.
   Dargestellt wird jede Kurve ab ihrem virtuellen Ursprung (t = 0 bei O1), wie
   in den Normen. Nur so sind Stirn- und Rückenzeiten beider Wellenformen direkt
   vergleichbar; der kurze Vorlauf links von t = 0 zeigt den flachen Beginn.
   ========================================================================= */
(function () {
  "use strict";
  var BS = window.BS, S = BS.svg;
  var host = document.getElementById("sim-pruefstrom");
  if (!host) return;

  var SHAPES = {
    "10/350": { raw: function (t) { var x = Math.pow(t / 19, 10); return x / (1 + x) * Math.exp(-t / 476); }, tmax: 6000, dt: 0.02 },
    "8/20": { raw: function (t) { return t * t * t * Math.exp(-t / 3.911); }, tmax: 400, dt: 0.002 }
  };
  // Kennwerte numerisch bestimmen
  Object.keys(SHAPES).forEach(function (k) {
    var s = SHAPES[k], pk = 0, tp = 0, t;
    for (t = 0; t <= s.tmax; t += s.dt) { var v = s.raw(t); if (v > pk) { pk = v; tp = t; } }
    s.pk = pk; s.tp = tp;
    s.g = function (t) { return t <= 0 ? 0 : s.raw(t) / pk; };
    for (t = 0; t <= tp; t += s.dt) { if (s.t10 === undefined && s.g(t) >= 0.1) s.t10 = t; if (s.t90 === undefined && s.g(t) >= 0.9) s.t90 = t; }
    for (t = tp; t <= s.tmax; t += s.dt) if (s.g(t) <= 0.5) { s.t50 = t; break; }
    s.T1 = 1.25 * (s.t90 - s.t10); s.O1 = s.t10 - 0.1 * s.T1; s.T2 = s.t50 - s.O1;
    s.f = function (t) { return s.g(t + s.O1); };   // Zeit ab virtuellem Ursprung
    var q = 0, w = 0;
    for (t = 0; t <= s.tmax; t += s.dt) { var g = s.g(t); q += g * s.dt; w += g * g * s.dt; }
    s.q = q * 1e-3;      // As je kA Scheitelwert  (kA · µs = 1e-3 As)
    s.w = w;             // J/Ω je kA²             (kA² · µs = 1 J/Ω)
  });

  var CURVES = [
    { id: 1, name: "Typ 1", I: 50, shape: "10/350", color: "#c8372d", on: true },
    { id: 2, name: "Typ 2", I: 20, shape: "8/20", color: "#e08a00", on: true },
    { id: 3, name: "Typ 3", I: 1.5, shape: "8/20", color: "#158a45", on: true }
  ];
  var st = { tmax: 50, norm: false, focus: 1, hover: null };

  /* ---------- Bedienfeld ---------- */
  var stage = BS.$(".sim__stage", host), panel = BS.$(".sim__panel", host);
  var chartBox = document.createElement("div"); chartBox.className = "chart";
  stage.insertBefore(chartBox, BS.$(".legend", stage));
  var svg = S("svg", { role: "img", "aria-label": "Zeitverlauf der Prüfströme" }, chartBox);
  var tip = document.createElement("div"); tip.className = "chart-tip"; chartBox.appendChild(tip);

  BS.segmented(panel, "Zeitachse", [{ value: 50, label: "0 – 50 µs" }, { value: 200, label: "0 – 200 µs" }, { value: 1000, label: "0 – 1000 µs" }], st.tmax, function (v) { st.tmax = v; update(); });
  BS.segmented(panel, "Darstellung", [{ value: false, label: "Scheitelwerte in kA" }, { value: true, label: "normiert in %" }], st.norm, function (v) { st.norm = v; update(); });
  var h3 = document.createElement("h3"); h3.textContent = "Prüfströme einblenden"; h3.style.margin = "2px 0 -8px"; panel.appendChild(h3);
  CURVES.forEach(function (c) {
    var l = BS.toggle(panel, '<span class="pr-dot" style="background:' + c.color + '"></span>' + c.name + ": " + BS.num(c.I, c.I % 1 ? 1 : 0) + " kA, " + c.shape + " µs", c.on, function (v) { c.on = v; update(); });
    l.classList.add("pr-toggle");
  });
  BS.segmented(panel, "Kennwerte ablesen für", CURVES.map(function (c) { return { value: c.id, label: c.name }; }), st.focus, function (v) { st.focus = v; update(); });
  var readout = document.createElement("dl"); readout.className = "readout"; panel.appendChild(readout);
  var note = document.createElement("div"); panel.appendChild(note);

  /* ---------- Diagramm ---------- */
  var geo;
  function draw() {
    var W = Math.max(300, chartBox.clientWidth || 700), H = Math.round(BS.clamp(W * 0.7, 320, 600));
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("width", W); svg.setAttribute("height", H);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var defs = S("defs", null, svg);
    var mk = S("marker", { id: "pr-arr", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    S("path", { d: "M0 1 L10 5 L0 9 z", fill: "#142032" }, mk);
    var m = { l: W < 500 ? 46 : 58, r: 16, t: 34, b: 46 };
    var pw = W - m.l - m.r, ph = H - m.t - m.b;
    var ymax = st.norm ? 110 : 55, tmax = st.tmax, tmin = -0.06 * tmax;
    var X = function (t) { return m.l + (t - tmin) / (tmax - tmin) * pw; }, Y = function (v) { return m.t + ph - v / ymax * ph; };
    geo = { m: m, pw: pw, X: X, Y: Y, tmin: tmin, tmax: tmax };
    var fs = W < 500 ? 11 : 12;

    // Raster und Achsen (links von t = 0: Vorlauf vor dem virtuellen Ursprung)
    S("rect", { x: m.l, y: m.t, width: X(0) - m.l, height: ph, fill: "#eef2f7" }, svg);
    var yStep = st.norm ? 10 : 5, xStep = tmax === 50 ? 5 : tmax === 200 ? 20 : 100;
    for (var yv = 0; yv <= ymax + 1e-9; yv += yStep) {
      S("line", { x1: yv === 0 ? m.l : X(0), x2: m.l + pw, y1: Y(yv), y2: Y(yv), stroke: yv === 0 ? "#142032" : "#e3e9f1", "stroke-width": yv === 0 ? 1.5 : 1 }, svg);
      if (yv % (yStep * 2) === 0 || W >= 640) BS.text(svg, m.l - 6, Y(yv) + 4, BS.num(yv, 0), { "font-size": fs, "text-anchor": "end", fill: "#46546a" });
    }
    for (var xv = 0; xv <= tmax + 1e-9; xv += xStep) {
      S("line", { x1: X(xv), x2: X(xv), y1: m.t, y2: m.t + ph, stroke: xv === 0 ? "#142032" : "#eef2f7", "stroke-width": xv === 0 ? 1.5 : 1 }, svg);
      if (xv % (xStep * 2) === 0 || W >= 640) BS.text(svg, X(xv), m.t + ph + 16, BS.num(xv, 0), { "font-size": fs, "text-anchor": "middle", fill: "#46546a" });
    }
    BS.text(svg, m.l + pw, H - 8, "Zeit t in µs ab virtuellem Ursprung O₁", { "font-size": fs, "text-anchor": "end", fill: "#142032", "font-weight": 700 });
    BS.text(svg, m.l - (W < 500 ? 40 : 50), 16, st.norm ? "i in % des Scheitelwerts" : "i in kA", { "font-size": fs, fill: "#142032", "font-weight": 700 });

    // Kurven
    var clip = S("clipPath", { id: "pr-clip" }, defs);
    S("rect", { x: m.l, y: m.t - 2, width: pw, height: ph + 2 }, clip);
    var gC = S("g", { "clip-path": "url(#pr-clip)" }, svg);
    CURVES.forEach(function (c) {
      if (!c.on) return;
      var s = SHAPES[c.shape], k = st.norm ? 100 : c.I, pts = [], n = Math.max(200, Math.round(pw));
      for (var i = 0; i <= n; i++) { var t = tmin + i / n * (tmax - tmin); pts.push(X(t).toFixed(1) + "," + Y(k * s.f(t)).toFixed(1)); }
      if (st.norm || c.I >= 10) S("polygon", { points: X(tmin) + "," + Y(0) + " " + pts.join(" ") + " " + X(tmax) + "," + Y(0), fill: c.color, opacity: c.id === st.focus ? 0.12 : 0.05 }, gC);
      S("polyline", { points: pts.join(" "), fill: "none", stroke: c.color, "stroke-width": c.id === st.focus ? 3.2 : 2.2, "stroke-linejoin": "round" }, gC);
    });

    // Konstruktion für die gewählte Kurve
    var c = CURVES[st.focus - 1], s = SHAPES[c.shape], k = st.norm ? 100 : c.I;
    if (c.on) {
      var dash = { stroke: "#142032", "stroke-width": 1.3, "stroke-dasharray": "5 4", fill: "none" };
      var tA = 0, tB = s.T1, o = s.O1;
      S("line", Object.assign({ x1: X(tA), y1: Y(0), x2: X(Math.min(tB, tmax)), y2: Y(k * Math.min(1, (Math.min(tB, tmax) - tA) / s.T1)) }, dash), gC);
      S("line", Object.assign({ x1: X(0), x2: X(tmax), y1: Y(k), y2: Y(k) }, dash, { "stroke-dasharray": "2 4" }), gC);
      S("line", Object.assign({ x1: X(0), x2: X(Math.min(s.T2, tmax)), y1: Y(k / 2), y2: Y(k / 2) }, dash, { "stroke-dasharray": "2 4" }), gC);
      [[s.t10 - o, 0.1], [s.t90 - o, 0.9], [s.T2, 0.5]].forEach(function (p) { if (p[0] <= tmax) S("circle", { cx: X(p[0]), cy: Y(k * p[1]), r: 4, fill: "#fff", stroke: "#142032", "stroke-width": 1.8 }, gC); });
      if (tA <= tmax) S("circle", { cx: X(tA), cy: Y(0), r: 4.5, fill: "#142032" }, gC);
      // Maßpfeile für T1 und T2
      var yT1 = Y(k) - 12, yT2 = Y(k / 2) + 24;
      dim(tA, tB, Math.max(m.t - 6, yT1), "T₁ = " + BS.num(s.T1, 0) + " µs");
      if (s.T2 <= tmax) dim(tA, s.T2, Math.min(yT2, Y(0) - 8), "T₂ = " + BS.num(s.T2, 0) + " µs");
      else BS.text(svg, m.l + pw - 6, Y(k / 2) - 6, "T₂ liegt außerhalb – Zeitachse vergrößern →", { "font-size": fs, "text-anchor": "end", fill: "#46546a", "font-weight": 650, "paint-order": "stroke", stroke: "#fff", "stroke-width": 3 });
      BS.text(svg, X(Math.min(tA, tmax)) + 4, Y(0) - 7, "O₁", { "font-size": fs, "font-weight": 700, fill: "#142032", "paint-order": "stroke", stroke: "#fff", "stroke-width": 3 });
    }

    // Hover
    if (st.hover !== null) {
      var th = st.hover;
      S("line", { x1: X(th), x2: X(th), y1: m.t, y2: m.t + ph, stroke: "#142032", "stroke-width": 1, opacity: 0.5 }, svg);
      CURVES.forEach(function (cc) { if (cc.on) S("circle", { cx: X(th), cy: Y((st.norm ? 100 : cc.I) * SHAPES[cc.shape].f(th)), r: 4, fill: cc.color, stroke: "#fff", "stroke-width": 1.5 }, svg); });
    }

    function dim(a, b, y, t) {
      var xa = X(a), xb = X(Math.min(b, tmax));
      S("line", { x1: xa, x2: xb, y1: y, y2: y, stroke: "#142032", "stroke-width": 1.5, "marker-start": "url(#pr-arr)", "marker-end": "url(#pr-arr)" }, svg);
      S("line", { x1: xa, x2: xa, y1: y - 6, y2: y + 6, stroke: "#142032", "stroke-width": 1.5 }, svg);
      S("line", { x1: xb, x2: xb, y1: y - 6, y2: y + 6, stroke: "#142032", "stroke-width": 1.5 }, svg);
      var tx = (xa + xb) / 2, anchor = "middle";
      if (xb - xa < 90) { tx = xb + 8; anchor = "start"; }
      BS.text(svg, tx, y - 6, t, { "font-size": fs + 1, "font-weight": 800, "text-anchor": anchor, fill: "#142032", "paint-order": "stroke", stroke: "#fff", "stroke-width": 4 });
    }
  }

  /* ---------- Hover / Touch ---------- */
  function onMove(e) {
    if (!geo) return;
    var r = svg.getBoundingClientRect(), p = e.touches ? e.touches[0] : e;
    var x = (p.clientX - r.left) * (svg.viewBox.baseVal.width / r.width);
    var t = geo.tmin + (x - geo.m.l) / geo.pw * (geo.tmax - geo.tmin);
    if (t < geo.tmin || t > geo.tmax) { onLeave(); return; }
    st.hover = t; draw();
    var rows = CURVES.filter(function (c) { return c.on; }).map(function (c) {
      var v = SHAPES[c.shape].f(t);
      return '<span style="color:' + c.color + '">●</span> ' + c.name + ": " + (st.norm ? BS.num(v * 100, 0) + " %" : BS.num(v * c.I, c.I < 10 ? 2 : 1) + " kA");
    });
    tip.innerHTML = "<strong>t = " + BS.num(t, Math.abs(t) < 100 ? 1 : 0) + " µs</strong><br>" + rows.join("<br>");
    tip.classList.add("is-on");
    var tx = (p.clientX - r.left), w = tip.offsetWidth;
    tip.style.left = (tx + 14 + w > r.width ? tx - w - 14 : tx + 14) + "px";
    tip.style.top = "14px";
  }
  function onLeave() { st.hover = null; tip.classList.remove("is-on"); draw(); }
  svg.addEventListener("mousemove", onMove);
  svg.addEventListener("mouseleave", onLeave);
  svg.addEventListener("touchstart", onMove, { passive: true });
  svg.addEventListener("touchmove", onMove, { passive: true });

  /* ---------- Auswertung ---------- */
  function fmtQ(q) { return q >= 1 ? BS.num(q, 1) + " As" : BS.num(q, 2) + " As"; }
  function fmtW(w) { return w >= 1e5 ? BS.num(w / 1e6, 2) + " MJ/Ω" : BS.num(w / 1e3, 1) + " kJ/Ω"; }
  function update() {
    draw();
    var c = CURVES[st.focus - 1], s = SHAPES[c.shape];
    var Q = s.q * c.I, Wr = s.w * c.I * c.I;
    readout.innerHTML =
      '<div class="wide"><dt>' + c.name + "-Prüfstrom</dt><dd>" + BS.num(c.I, c.I % 1 ? 1 : 0) + " kA, Wellenform " + c.shape + " µs</dd></div>" +
      "<div><dt>Stirnzeit T<sub>1</sub></dt><dd>" + BS.num(s.T1, 1) + " µs</dd></div>" +
      "<div><dt>Rückenhalbwertszeit T<sub>2</sub></dt><dd>" + BS.num(s.T2, 0) + " µs</dd></div>" +
      "<div><dt>Ladung Q</dt><dd>" + fmtQ(Q) + "</dd></div>" +
      "<div><dt>spez. Energie W/R</dt><dd>" + fmtW(Wr) + "</dd></div>";
    var c1 = CURVES[0], c2 = CURVES[1];
    var ratio = (SHAPES[c1.shape].q * c1.I) / (SHAPES[c2.shape].q * c2.I);
    BS.status(note, "info", "Vergleich Typ 1 und Typ 2",
      "Der Typ-1-Prüfstrom transportiert rund " + BS.num(ratio, 0) + "-mal so viel Ladung wie der Typ-2-Prüfstrom – obwohl sein Scheitelwert nur 2,5-mal so groß ist. Entscheidend ist die lange Dauer: Erst nach etwa 350 µs ist er auf die Hälfte abgefallen.");
    if (!c.on) BS.status(note, "warn", c.name + " ist ausgeblendet", "Blenden Sie den Prüfstrom ein, um die Konstruktion von T₁ und T₂ im Diagramm zu sehen.");
  }

  BS.onResize(chartBox, function () { update(); });
  update();
})();
