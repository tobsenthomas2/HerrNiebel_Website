/* =========================================================================
   Trennungsabstand und Fangstange – Seitenansicht auf dem Flachdach
   Trennungsabstand nach DIN EN 62305-3:  s = k_i · k_c / k_m · l
   Schutzwinkel α aus BS.alpha() (DIN EN 62305-3 Bild 1), Bezugsebene = Dachfläche.
   Ein Dachaufbau (Breite d, Höhe h_O) ist geschützt, wenn
     1. die Fangstange mindestens s vom Objekt entfernt steht (a ≥ s) und
     2. die äußere obere Objektkante im Schutzkegel liegt:
        b = a + d ≤ (h − h_O) · tan α(h)
   ========================================================================= */
(function () {
  "use strict";
  var BS = window.BS, S = BS.svg;
  var host = document.getElementById("sim-trennung");
  if (!host) return;

  var KI = { I: 0.08, II: 0.06, III: 0.04, IV: 0.04 };
  var OBJ = {
    haube: { name: "Dachhaube", hO: 1.2, d: 0.8 },
    mast: { name: "Antennenmast", hO: 6, d: 0.1 },
    kamin: { name: "Schornstein", hO: 2.5, d: 0.6 }
  };
  // Eigene Beispiele (bewusst andere Werte als die Aufgaben im Arbeitsblatt). Geladen werden nur die
  // Vorgaben – Abstand und Höhe der Fangstange stellen die Lernenden selbst ein.
  var PRESETS = {
    b1: { label: "Beispiel 1", cls: "II", kc: 1, km: 1, l: 14, obj: "haube", hO: 1.2, d: 0.8, a: 0.3, h: 1.5,
      info: "Beispiel 1: Lüftungshaube aus Metall (Höhe 1,2 m, Durchmesser 0,8 m), Blitzschutzklasse II, Induktionsschleife 14 m. Stellen Sie Abstand und Höhe der Fangstange selbst ein." },
    b2: { label: "Beispiel 2", cls: "III", kc: 1, km: 1, l: 18, obj: "mast", hO: 6, d: 0.1, a: 0.3, h: 6.5,
      info: "Beispiel 2: Antennenmast (Höhe 6 m, Durchmesser 10 cm), Blitzschutzklasse III, Induktionsschleife 18 m. Stellen Sie Abstand und Höhe der Fangstange selbst ein." },
    b3: { label: "Beispiel 3", cls: "I", kc: 1, km: 1, l: 8, obj: "kamin", hO: 2, d: 0.6, a: 0.3, h: 2.5,
      info: "Beispiel 3: Schornstein aus Metall (Höhe 2 m, Durchmesser 60 cm), Blitzschutzklasse I, Induktionsschleife 8 m. Stellen Sie Abstand und Höhe der Fangstange selbst ein." }
  };

  var st = { cls: "I", kc: 1, km: 1, l: 12, obj: "haube", hO: 1.0, d: 0.6, a: 0.5, h: 1.5, steps: false };

  var stage = BS.$(".sim__stage", host), panel = BS.$(".sim__panel", host);

  /* ---------- Bedienfeld ---------- */
  var pre = document.createElement("div"); pre.className = "ctl";
  pre.innerHTML = '<span class="ctl__label">Beispiel laden</span><div class="btn-row"></div>';
  var preRow = BS.$(".btn-row", pre);
  Object.keys(PRESETS).forEach(function (k) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "btn btn--ghost"; b.textContent = PRESETS[k].label;
    b.addEventListener("click", function () { load(PRESETS[k]); });
    preRow.appendChild(b);
  });
  panel.appendChild(pre);

  var h3a = document.createElement("h3"); h3a.textContent = "1 · Trennungsabstand s"; h3a.style.margin = "0"; panel.appendChild(h3a);
  var clsSeg = BS.segmented(panel, "Blitzschutzklasse (Faktor k<sub>i</sub>)", BS.ORDER.map(function (k) { return { value: k, label: k }; }), st.cls, function (v) { st.cls = v; update(); }, "seg--classes");
  var kcSeg = BS.segmented(panel, "Stromaufteilung (Faktor k<sub>c</sub>)", [{ value: 1, label: "Fangstange · 1,0" }, { value: 0.5, label: "Fang-/Ableitung · 0,5" }], st.kc, function (v) { st.kc = v; update(); });
  var kmSeg = BS.segmented(panel, "Material zwischen Leitung und Objekt (Faktor k<sub>m</sub>)", [{ value: 1, label: "Luft · 1,0" }, { value: 0.5, label: "Beton, Ziegel, Holz · 0,5" }], st.km, function (v) { st.km = v; update(); });
  var lSl = BS.slider(panel, { label: "Länge l der Induktionsschleife", min: 1, max: 50, step: 0.5, value: st.l, format: function (v) { return BS.num(v, 1) + " m"; }, help: "Weg über Fangstange, Ableitung und Erdung bis zur Stelle, an der das Objekt mit dem Potenzialausgleich verbunden ist.", onInput: function (v) { st.l = v; update(); } });

  var h3b = document.createElement("h3"); h3b.textContent = "2 · Dachaufbau und Fangstange"; h3b.style.margin = "4px 0 0"; panel.appendChild(h3b);
  var objSeg = BS.segmented(panel, "Dachaufbau", Object.keys(OBJ).map(function (k) { return { value: k, label: OBJ[k].name }; }), st.obj, function (v) {
    st.obj = v; st.hO = OBJ[v].hO; st.d = OBJ[v].d; st.h = Math.max(st.h, st.hO + 0.5); syncSliders(); update();
  });
  var hOSl = BS.slider(panel, { label: "Höhe h<sub>O</sub> des Dachaufbaus", min: 0.3, max: 10, step: 0.1, value: st.hO, format: function (v) { return BS.num(v, 1) + " m"; }, onInput: function (v) { st.hO = v; update(); } });
  var dSl = BS.slider(panel, { label: "Breite bzw. Durchmesser d", min: 0.05, max: 2, step: 0.05, value: st.d, format: function (v) { return BS.num(v, 2) + " m"; }, onInput: function (v) { st.d = v; update(); } });
  var aSl = BS.slider(panel, { label: "Abstand a: Fangstange – Dachaufbau", min: 0.05, max: 3, step: 0.05, value: st.a, format: function (v) { return BS.num(v, 2) + " m"; }, onInput: function (v) { st.a = v; update(); } });
  var hSl = BS.slider(panel, { label: "Höhe h der Fangstange über dem Dach", min: 0.5, max: 12, step: 0.05, value: st.h, format: function (v) { return BS.num(v, 2) + " m"; }, onInput: function (v) { st.h = v; update(); } });

  var readout = document.createElement("dl"); readout.className = "readout"; panel.appendChild(readout);
  var status = document.createElement("div"); panel.appendChild(status);
  BS.toggle(panel, "Rechenweg einblenden", st.steps, function (v) { st.steps = v; update(); });
  var steps = document.createElement("ol"); steps.className = "steps"; panel.appendChild(steps);

  function syncSliders() { lSl.set(st.l); hOSl.set(st.hO); dSl.set(st.d); aSl.set(st.a); hSl.set(st.h); }
  function press(seg, val) { BS.$$("button", seg).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.value === String(val))); }); }
  function load(p) {
    st.cls = p.cls; st.kc = p.kc; st.km = p.km; st.l = p.l; st.obj = p.obj; st.hO = p.hO; st.d = p.d; st.a = p.a; st.h = p.h;
    press(clsSeg, st.cls); press(kcSeg, st.kc); press(kmSeg, st.km); press(objSeg, st.obj);
    syncSliders(); BS.$(".sim__hint", host).textContent = p.info; update();
  }

  var svg = S("svg", { role: "img" });
  stage.insertBefore(svg, BS.$(".legend", stage));

  function fmtA(a) { return BS.num(a, Math.abs(a - Math.round(a)) < 0.05 ? 0 : 1) + "°"; }

  /* ---------- Rechnung ---------- */
  function calc() {
    var c = { ki: KI[st.cls] };
    c.s = c.ki * st.kc / st.km * st.l;
    c.alpha = BS.alpha(st.cls, st.h);
    if (c.alpha !== null) c.alpha = Math.round(c.alpha * 10) / 10;   // so gerechnet, wie angezeigt
    c.tan = c.alpha === null ? 0 : Math.tan(c.alpha * Math.PI / 180);
    c.b = st.a + st.d;
    c.dh = st.h - st.hO;
    c.reach = c.dh > 0 ? c.dh * c.tan : 0;            // Kegelradius auf Höhe der Objektoberkante
    c.okS = st.a + 1e-9 >= c.s;
    c.okCone = c.alpha !== null && c.dh > 0 && c.b <= c.reach + 1e-9;
    c.dhNeed = c.tan > 0 ? c.b / c.tan : Infinity;    // mit dem Winkel der eingestellten Höhe
    // kleinste ausreichende Höhe: α passt sich der Höhe an (schrittweise Suche)
    c.hMin = null;
    for (var h = st.hO + 0.01; h <= 60; h += 0.01) {
      var al = BS.alpha(st.cls, h);
      if (al === null) break;
      if ((h - st.hO) * Math.tan(al * Math.PI / 180) >= c.b) { c.hMin = h; break; }
    }
    return c;
  }

  /* ---------- Zeichnen ---------- */
  var view = {};
  function draw(c) {
    var W = Math.max(300, stage.clientWidth || 700);
    var stacked = window.matchMedia("(max-width: 980px)").matches, narrow = W < 560;
    var roofT = 34, topPad = narrow ? 62 : 40;
    var rx = -st.a;                                   // Fangstange links vom Objekt (Objekt beginnt bei x = 0)
    var top = Math.max(st.h, st.hO) + 0.5;
    var coneR = c.alpha === null ? 0 : st.h * c.tan;
    // Ausschnitt: Stange, Objekt, Sperrzone und Maße; der Kegel darf am Rand abgeschnitten werden
    var left = rx - Math.max(1.6, Math.min(coneR, top * 0.5)), right = st.d + Math.max(c.s, 0.4) + 1.4;
    var minW = Math.max(top * 0.75, 3.6);
    if (right - left < minW) { var mid = (left + right) / 2; left = mid - minW / 2; right = mid + minW / 2; }
    var maxH = stacked ? (narrow ? 560 : 620) : 760;
    var s = Math.min(W / (right - left), (maxH - roofT - topPad) / top);
    var Hpx = BS.clamp(Math.round(top * s + roofT + topPad), 300, maxH);
    s = Math.min(s, (Hpx - roofT - topPad) / top);
    var ox = W / 2 - ((left + right) / 2) * s, oy = Hpx - roofT;
    function X(x) { return ox + x * s; }
    function Y(y) { return oy - y * s; }
    view = { s: s, ox: ox, oy: oy, W: W, H: Hpx };
    svg.setAttribute("viewBox", "0 0 " + W + " " + Hpx); svg.setAttribute("width", W); svg.setAttribute("height", Hpx);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var defs = S("defs", null, svg);
    var gr = S("linearGradient", { id: "ta-sky", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    S("stop", { offset: 0, "stop-color": "#dfe9f6" }, gr); S("stop", { offset: 1, "stop-color": "#f8fbff" }, gr);
    var hatch = S("pattern", { id: "ta-hatch", width: 8, height: 8, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    S("rect", { width: 8, height: 8, fill: "rgba(200,55,45,.10)" }, hatch); S("line", { x1: 0, y1: 0, x2: 0, y2: 8, stroke: "rgba(200,55,45,.45)", "stroke-width": 2 }, hatch);
    S("rect", { x: 0, y: 0, width: W, height: oy, fill: "url(#ta-sky)" }, svg);
    S("rect", { x: 0, y: oy, width: W, height: Hpx - oy, fill: "#aab6c4", stroke: "#2b3a4f", "stroke-width": 1.6 }, svg);
    BS.text(svg, 10, oy + 21, narrow ? "Dach = Bezugsebene" : "Flachdach = Bezugsebene", { "font-size": 12, "font-weight": 650, fill: "#142032" });

    // Schutzkegel
    if (c.alpha !== null) {
      var pts = [X(rx) + "," + Y(st.h), X(rx - coneR) + "," + Y(0), X(rx + coneR) + "," + Y(0)].join(" ");
      S("polygon", { points: pts, fill: "rgba(21,138,69,.18)", stroke: "#158a45", "stroke-width": 1.6 }, svg);
    }
    // Trennungsabstand als Sperrzone um das Objekt: Abstand s zu jedem Punkt des Objekts.
    // Seiten senkrecht bis aufs Dach, nur die oberen Ecken sind Viertelkreise mit Radius s.
    var sz = c.s, rr = sz * s;
    S("path", { d: "M" + X(-sz) + " " + Y(0) + " L" + X(-sz) + " " + Y(st.hO) + " A" + rr + " " + rr + " 0 0 1 " + X(0) + " " + Y(st.hO + sz) +
      " L" + X(st.d) + " " + Y(st.hO + sz) + " A" + rr + " " + rr + " 0 0 1 " + X(st.d + sz) + " " + Y(st.hO) + " L" + X(st.d + sz) + " " + Y(0) + " Z",
      fill: "url(#ta-hatch)", stroke: "#c8372d", "stroke-width": 1.2, "stroke-dasharray": "5 4" }, svg);
    // Objekt
    var col = c.okS && c.okCone ? ["#8fd1a8", "#0c5a2c"] : ["#f2a59e", "#8d241c"];
    S("rect", { x: X(0), y: Y(st.hO), width: Math.max(2, st.d * s), height: st.hO * s, fill: col[0], stroke: col[1], "stroke-width": 1.6 }, svg);
    if (st.obj === "kamin") S("rect", { x: X(-0.04), y: Y(st.hO) - 4, width: (st.d + 0.08) * s, height: 5, fill: col[1] }, svg);
    if (st.obj === "mast") S("line", { x1: X(st.d / 2) - 16, x2: X(st.d / 2) + 16, y1: Y(st.hO) + 8, y2: Y(st.hO) + 8, stroke: col[1], "stroke-width": 2.5 }, svg);
    // Fangstange
    S("line", { x1: X(rx), y1: Y(0), x2: X(rx), y2: Y(st.h), stroke: "#c8372d", "stroke-width": 3.5, "stroke-linecap": "round" }, svg);
    S("circle", { cx: X(rx), cy: Y(st.h), r: 7, fill: "#f5b301", stroke: "#142032", "stroke-width": 1.5, style: "cursor:grab" }, svg);

    var lab = { "font-size": 12.5, "font-weight": 700, "paint-order": "stroke", stroke: "#fff", "stroke-width": 4 };
    // Maß a (Stange – Objekt) knapp über dem Dach
    var ya = Y(Math.min(st.hO, st.h) * 0.25);
    dim(X(rx), ya, X(0), ya, c.okS ? "#0c5a2c" : "#8d241c");
    BS.text(svg, (X(rx) + X(0)) / 2, ya - 7, "a = " + BS.num(st.a, 2) + " m", Object.assign({ fill: c.okS ? "#0c5a2c" : "#8d241c", "text-anchor": "middle" }, lab));
    // Maß s (rechts vom Objekt)
    var ys = Y(Math.min(st.hO, st.h) * 0.25);
    dim(X(st.d), ys, X(st.d + sz), ys, "#c8372d");
    BS.text(svg, X(st.d + sz) + 6, ys + 4, "s = " + BS.num(c.s, 2) + " m", Object.assign({ fill: "#8d241c" }, lab));
    // Maß b auf Höhe der Objektoberkante
    if (c.dh > 0) {
      var yb = Y(st.hO) - 10;
      dim(X(rx), yb, X(st.d), yb, "#142032");
      BS.text(svg, Math.max((X(rx) + X(st.d)) / 2, X(rx) + 48), yb + 17, "b = " + BS.num(c.b, 2) + " m", Object.assign({ fill: "#142032", "text-anchor": "middle" }, lab));
      // Δh zwischen Objektoberkante und Spitze
      var xd = X(rx) - 14;
      dim(xd, Y(st.h), xd, Y(st.hO), "#1d4fa3");
      BS.text(svg, xd - 6, (Y(st.h) + Y(st.hO)) / 2 + 4, "Δh = " + BS.num(c.dh, 2) + " m", Object.assign({ fill: "#1d4fa3", "text-anchor": "end" }, lab));
    }
    // Winkel α an der Spitze
    if (c.alpha !== null) {
      var ar = BS.clamp(Math.min(st.h * s * 0.45, Math.max(c.dh, 0.2) * s * 0.75), 14, 40), aRad = c.alpha * Math.PI / 180;
      S("line", { x1: X(rx), y1: Y(st.h), x2: X(rx), y2: Y(0), stroke: "#142032", "stroke-width": 1, "stroke-dasharray": "3 3" }, svg);
      S("path", { d: "M" + X(rx) + " " + (Y(st.h) + ar) + " A" + ar + " " + ar + " 0 0 0 " + (X(rx) + ar * Math.sin(aRad)) + " " + (Y(st.h) + ar * Math.cos(aRad)), fill: "none", stroke: "#142032", "stroke-width": 1.5 }, svg);
      BS.text(svg, X(rx) + ar * 0.42, Y(st.h) + ar * 1.12, "α", Object.assign({ fill: "#142032", "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, { "paint-order": "stroke", stroke: "#fff", "stroke-width": 4 }));
    }
    // Objektname unter dem Objekt im Dach
    BS.text(svg, BS.clamp(X(st.d / 2), 60, W - 60), oy + 21, OBJ[st.obj].name, { "font-size": 12, "font-weight": 750, fill: col[1], "text-anchor": "middle" });
    svg.setAttribute("aria-label", "Seitenansicht: Fangstange " + BS.num(st.h, 2) + " m hoch im Abstand " + BS.num(st.a, 2) + " m neben " + OBJ[st.obj].name + ". Trennungsabstand " + BS.num(c.s, 2) + " m.");

    function dim(x1, y1, x2, y2, color) {
      S("line", { x1: x1, y1: y1, x2: x2, y2: y2, stroke: color, "stroke-width": 1.5 }, svg);
      var vert = Math.abs(x1 - x2) < 1;
      [[x1, y1], [x2, y2]].forEach(function (p) {
        if (vert) S("line", { x1: p[0] - 5, x2: p[0] + 5, y1: p[1], y2: p[1], stroke: color, "stroke-width": 1.5 }, svg);
        else S("line", { x1: p[0], x2: p[0], y1: p[1] - 5, y2: p[1] + 5, stroke: color, "stroke-width": 1.5 }, svg);
      });
    }
  }

  function update() {
    var c = calc(), cls = BS.CLASSES[st.cls];
    draw(c);
    readout.innerHTML =
      "<div><dt>k<sub>i</sub> · k<sub>c</sub> / k<sub>m</sub></dt><dd>" + BS.num(c.ki, 2) + " · " + BS.num(st.kc, 1) + " / " + BS.num(st.km, 1) + "</dd></div>" +
      "<div><dt>Trennungsabstand s</dt><dd>" + BS.num(c.s, 2) + " m</dd></div>" +
      "<div><dt>Schutzwinkel α bei h = " + BS.num(st.h, 2) + " m</dt><dd>" + (c.alpha === null ? "–" : fmtA(c.alpha)) + "</dd></div>" +
      "<div><dt>b = a + d</dt><dd>" + BS.num(c.b, 2) + " m</dd></div>" +
      '<div class="wide"><dt>Reichweite des Kegels auf Höhe der Objektoberkante (Δh · tan α)</dt><dd>' + (c.alpha === null ? "–" : BS.num(c.reach, 2) + " m") + "</dd></div>";
    if (c.alpha === null) BS.status(status, "warn", "Schutzwinkelverfahren nicht anwendbar", "Für Klasse " + cls.id + " gilt das Verfahren nur bis h = " + cls.hmax + " m.");
    else if (!c.okS && !c.okCone) BS.status(status, "bad", "Trennungsabstand unterschritten und Objekt nicht im Schutzkegel", "Fangstange weiter weg (a ≥ s) und höher setzen.");
    else if (!c.okS) BS.status(status, "bad", "Trennungsabstand unterschritten", "a = " + BS.num(st.a, 2) + " m ist kleiner als s = " + BS.num(c.s, 2) + " m. Bei einem Einschlag kann es zu einem Überschlag auf das Objekt kommen.");
    else if (!c.okCone) BS.status(status, "bad", "Objekt nicht vollständig im Schutzkegel", "Die äußere Oberkante liegt " + BS.num(c.b, 2) + " m von der Stange entfernt, der Kegel reicht dort nur " + BS.num(c.reach, 2) + " m weit. Fangstange verlängern.");
    else BS.status(status, "ok", "Objekt geschützt", "Trennungsabstand eingehalten und Objekt vollständig im Schutzkegel.");

    steps.style.display = st.steps ? "" : "none";
    if (st.steps) {
      steps.innerHTML =
        "<li>s = k<sub>i</sub> · k<sub>c</sub> / k<sub>m</sub> · l = " + BS.num(c.ki, 2) + " · " + BS.num(st.kc, 1) + " / " + BS.num(st.km, 1) + " · " + BS.num(st.l, 1) + " m = <b>" + BS.num(c.s, 2) + " m</b></li>" +
        "<li>Schutzwinkel für h = " + BS.num(st.h, 2) + " m, Klasse " + st.cls + ": α ≈ <b>" + (c.alpha === null ? "–" : fmtA(c.alpha)) + "</b></li>" +
        "<li>b = a + d = " + BS.num(st.a, 2) + " m + " + BS.num(st.d, 2) + " m = <b>" + BS.num(c.b, 2) + " m</b></li>" +
        "<li>tan α = b / Δh ⇒ Δh = b / tan α = " + BS.num(c.b, 2) + " m / tan " + (c.alpha === null ? "–" : fmtA(c.alpha)) + " = <b>" + (isFinite(c.dhNeed) ? BS.num(c.dhNeed, 2) + " m" : "–") + "</b></li>" +
        "<li>h = h<sub>O</sub> + Δh = " + BS.num(st.hO, 2) + " m + " + (isFinite(c.dhNeed) ? BS.num(c.dhNeed, 2) : "–") + " m = <b>" + (isFinite(c.dhNeed) ? BS.num(st.hO + c.dhNeed, 2) + " m" : "–") + "</b></li>" +
        '<li class="muted">Weil α von der Höhe abhängt, ist das eine Abschätzung. Kleinste Höhe, die mit dem passenden Winkel genau reicht: ' + (c.hMin === null ? "–" : BS.num(c.hMin, 2) + " m") + ".</li>";
    }
  }

  /* ---------- Ziehen der Stangenspitze ---------- */
  var drag = false;
  function fromPointer(e) {
    var r = svg.getBoundingClientRect();
    var x = ((e.clientX - r.left) * (view.W / r.width) - view.ox) / view.s;
    var y = (view.oy - (e.clientY - r.top) * (view.H / r.height)) / view.s;
    st.a = BS.clamp(Math.round(-x * 20) / 20, 0.05, 3);
    st.h = BS.clamp(Math.round(y * 20) / 20, 0.5, 12);
    aSl.set(st.a); hSl.set(st.h); update();
  }
  svg.addEventListener("pointerdown", function (e) { drag = true; svg.setPointerCapture(e.pointerId); fromPointer(e); });
  svg.addEventListener("pointermove", function (e) { if (drag) fromPointer(e); });
  svg.addEventListener("pointerup", function () { drag = false; });

  BS.$(".sim__hint", host).textContent = "Eigene Werte einstellen oder ein Beispiel laden. Die Aufgaben im Arbeitsblatt rechnen Sie zuerst selbst und prüfen dann hier.";
  BS.onResize(stage, function () { update(); });
  update();
})();
