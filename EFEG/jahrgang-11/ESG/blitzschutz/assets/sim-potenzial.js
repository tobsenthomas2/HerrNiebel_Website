/* =========================================================================
   Potenzialanhebung bei direktem Blitzeinschlag – Blitzstrom-Ableiter Typ 1
   Vereinfachung wie im Arbeitsblatt: der Blitzstrom fließt über den
   Erdungswiderstand R_E ab. Die Haupterdungsschiene (HES) und alles, was
   daran angeschlossen ist (PE, Gehäuse), wird angehoben auf
       U_E = I · R_E      (kA · Ω = kV)
   Die von außen kommenden Leitungen (Außenleiter, Telefon, Wasserrohr) bleiben
   auf dem Potenzial der fernen Erde. Zwischen beiden liegt also U_E an.
   Bemessungs-Stoßspannungen nach DIN VDE 0100-443 (230/400 V):
   Kategorie IV 6 kV, III 4 kV, II 2,5 kV, I 1,5 kV.
   ========================================================================= */
(function () {
  "use strict";
  var BS = window.BS, S = BS.svg;
  var host = document.getElementById("sim-potenzial");
  if (!host) return;

  var UP_T1 = 4.0;   // Schutzpegel Blitzstrom-Ableiter Typ 1 (Datenblattwert U_p ≤ 4 kV)
  var DEV = [
    { id: "hv", name: "Zählerschrank / Hauptverteiler (HV)", cat: "IV", uw: 6, line: "power" },
    { id: "wm", name: "Waschmaschine (WM)", cat: "II", uw: 2.5, line: "power" },
    { id: "pc", name: "PC", cat: "I", uw: 1.5, line: "power" },
    { id: "rt", name: "DSL-Router", cat: "I", uw: 1.5, line: "tel" },
    { id: "wa", name: "Wasserleitung ↔ geerdete Teile", cat: null, uw: 0.5, line: "water" }
  ];
  var st = { I: 30, R: 2, spd: false, tel: false, pa: false, struck: false };

  /* ---------- Bedienfeld ---------- */
  var stage = BS.$(".sim__stage", host), panel = BS.$(".sim__panel", host);
  var iSl = BS.slider(panel, { label: "Scheitelwert des Blitzstroms I", min: 3, max: 200, step: 1, value: st.I, format: function (v) { return BS.num(v, 0) + " kA"; }, onInput: function (v) { st.I = v; update(); } });
  var rSl = BS.slider(panel, { label: "Erdungswiderstand R<sub>E</sub>", min: 0.5, max: 10, step: 0.1, value: st.R, format: function (v) { return BS.num(v, 1) + " Ω"; }, onInput: function (v) { st.R = v; update(); } });
  var h3 = document.createElement("h3"); h3.textContent = "Schutzmaßnahmen am Gebäudeeintritt"; h3.style.margin = "2px 0 0"; panel.appendChild(h3);
  BS.toggle(panel, "Blitzstrom-Ableiter Typ 1 in der Stromversorgung", st.spd, function (v) { st.spd = v; update(); });
  BS.toggle(panel, "Blitzstrom-Ableiter in der Telefon-/DSL-Leitung", st.tel, function (v) { st.tel = v; update(); });
  BS.toggle(panel, "Wasserleitung an die Haupterdungsschiene (Blitzschutz-Potenzialausgleich)", st.pa, function (v) { st.pa = v; update(); });
  var row = document.createElement("div"); row.className = "btn-row"; panel.appendChild(row);
  var bStrike = mkBtn("⚡ Blitz einschlagen lassen", "btn");
  var bReset = mkBtn("Zurücksetzen", "btn btn--ghost");
  var bA13 = mkBtn("Werte aus Aufgabe 13", "btn btn--ghost");
  var readout = document.createElement("dl"); readout.className = "readout"; panel.appendChild(readout);
  var status = document.createElement("div"); panel.appendChild(status);
  var table = document.createElement("div"); table.className = "table-wrap pa-table"; stage.appendChild(table);
  function mkBtn(t, cls) { var b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = t; row.appendChild(b); return b; }

  bStrike.addEventListener("click", function () { st.struck = true; flash(); update(); });
  bReset.addEventListener("click", function () { st.struck = false; update(); });
  bA13.addEventListener("click", function () { st.I = 100; st.R = 1.5; iSl.set(100); rSl.set(1.5); update(); });

  var svg = S("svg", { role: "img" });
  stage.insertBefore(svg, BS.$(".legend", stage));

  /* ---------- Modell ---------- */
  function calc() {
    var c = { UE: st.I * st.R, dev: {} };
    DEV.forEach(function (d) {
      var lim = (d.line === "power" && st.spd) || (d.line === "tel" && st.tel) || (d.line === "water" && st.pa);
      var u;
      if (d.line === "power") u = st.spd ? Math.min(c.UE, UP_T1) : c.UE;
      else u = lim ? 0 : c.UE;   // Ableiter (Telefon) bzw. Anschluss an die HES (Rohr): keine gefährliche Spannung
      c.dev[d.id] = { u: u, bad: u > d.uw + 1e-9, limited: lim };
    });
    return c;
  }
  function kv(v) { return BS.num(v, v < 10 ? 1 : 0) + " kV"; }

  /* ---------- Zeichnen ---------- */
  var flashUntil = 0;
  function flash() { flashUntil = Date.now() + 900; setTimeout(update, 950); }

  function draw(c) {
    var W = Math.max(300, stage.clientWidth || 700), narrow = W < 600;
    var X0 = narrow ? 340 : 0, VW = 860 - X0, Y0 = 30, VH = 560;
    svg.setAttribute("viewBox", X0 + " " + Y0 + " " + VW + " " + (VH - Y0));
    svg.setAttribute("width", W); svg.setAttribute("height", Math.round(W * (VH - Y0) / VW));
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var F = function (px) { return BS.clamp(px * VW / W, px, px * 1.75); };   // Schriftgröße in Weltkoordinaten
    var GY = 400, EY = 440;                                                    // Erdoberfläche, Fundamenterder
    var yT = 466, yW = 490, yP = 514;                                          // Leitungen im Erdreich
    var struck = st.struck, flashing = Date.now() < flashUntil;

    var defs = S("defs", null, svg);
    var gr = S("linearGradient", { id: "pa-sky", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    S("stop", { offset: 0, "stop-color": "#dfe9f6" }, gr); S("stop", { offset: 1, "stop-color": "#f8fbff" }, gr);
    var pat = S("pattern", { id: "pa-soil", width: 10, height: 10, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    S("rect", { width: 10, height: 10, fill: "#ebe3d4" }, pat); S("line", { x1: 0, y1: 0, x2: 0, y2: 10, stroke: "#ddd1bc", "stroke-width": 2.5 }, pat);
    S("rect", { x: X0, y: Y0, width: VW, height: GY - Y0, fill: "url(#pa-sky)" }, svg);
    S("rect", { x: X0, y: GY, width: VW, height: VH - GY, fill: "url(#pa-soil)" }, svg);

    function lab(x, y, t, o) {
      return BS.text(svg, x, y, t, Object.assign({ "font-size": F(13), "font-weight": 700, fill: "#142032", "paint-order": "stroke", stroke: "#fff", "stroke-width": F(13) * 0.28, "stroke-linejoin": "round" }, o || {}));
    }

    // Gebäude
    S("rect", { x: 380, y: 182, width: 440, height: GY - 182, fill: "#f1f4f8", stroke: "#2b3a4f", "stroke-width": 3 }, svg);
    S("line", { x1: 380, x2: 820, y1: 270, y2: 270, stroke: "#9aa7b8", "stroke-width": 3 }, svg);
    S("rect", { x: 370, y: 168, width: 460, height: 14, fill: "#aab6c4", stroke: "#2b3a4f", "stroke-width": 2 }, svg);

    // Äußerer Blitzschutz: Fangstange, Fang-/Ableitung, Fundamenterder
    var hot = struck ? "#f5b301" : "#e08a00", hotW = struck ? 6 : 4, flow = struck ? "pa-flow" : undefined;
    S("polyline", { points: "600,168 600,162 836,162 836," + EY, fill: "none", stroke: hot, "stroke-width": hotW, "stroke-linejoin": "round", "class": flow }, svg);
    S("line", { x1: 372, x2: 836, y1: EY, y2: EY, stroke: hot, "stroke-width": hotW, "stroke-dasharray": "14 8", "class": flow }, svg);
    S("line", { x1: 600, y1: 166, x2: 600, y2: 92, stroke: "#c8372d", "stroke-width": 6, "stroke-linecap": "round" }, svg);
    lab(830, EY + 22, (narrow ? "Erder: " : "Fundamenterder: ") + "R<sub>E</sub> = " + BS.num(st.R, 1) + " Ω", { "text-anchor": "end", "font-size": F(12), fill: "#6b4a00" });
    lab(612, 108, "Fangstange", { "font-size": F(12), fill: "#8d241c" });

    // HES mit Erdungsleitung zum Fundamenterder
    gy(485, 386, 485, EY);
    S("rect", { x: 450, y: 372, width: 70, height: 14, rx: 3, fill: "#5a6b80", stroke: "#142032", "stroke-width": 1.5 }, svg);
    lab(485, 366, "HES", { "font-size": F(12), "text-anchor": "middle" });

    // Leitungen von außen (ferne Erde) – jede steigt erst nach der vorherigen auf, damit sich nichts kreuzt
    S("polyline", { points: X0 + "," + yT + " 420," + yT + " 420,256", fill: "none", stroke: "#d9a900", "stroke-width": 4 }, svg);
    S("polyline", { points: X0 + "," + yW + " 540," + yW + " 540,380 566,380 566,392", fill: "none", stroke: "#3b82c4", "stroke-width": 8, "stroke-linejoin": "round" }, svg);
    S("polyline", { points: X0 + "," + yP + " 605," + yP + " 605,346", fill: "none", stroke: "#142032", "stroke-width": 5 }, svg);
    if (!narrow) {
      lab(10, yT - 6, "Telefon/DSL", { fill: "#7a5800" });
      lab(10, yW - 8, "Wasserleitung (Metall)", { fill: "#1d4fa3" });
      lab(10, yP - 7, "Stromversorgung (L1, L2, L3, PEN)");
    }
    lab(X0 + 10, VH - 10, "← ferne Erde: 0 kV", { "font-size": F(12), fill: "#46546a" });

    // Verteilung zu den Geräten
    S("polyline", { points: "645,321 740,321 740,350", fill: "none", stroke: "#142032", "stroke-width": 3 }, svg);
    S("polyline", { points: "605,296 605,200 730,200 730,220", fill: "none", stroke: "#142032", "stroke-width": 3 }, svg);

    // Schutzmaßnahmen
    if (st.tel) { spd(426, 368); S("line", { x1: 420, x2: 426, y1: 379, y2: 379, stroke: "#d9a900", "stroke-width": 3 }, svg); }
    if (st.pa) gy(540, 379, 520, 379);
    if (st.spd) { spd(566, 352); S("line", { x1: 588, x2: 605, y1: 363, y2: 363, stroke: "#142032", "stroke-width": 3 }, svg); gy(566, 363, 512, 363, 512, 372); }

    // Geräte
    box(565, 296, 80, 50, "hv", "HV");
    box(700, 350, 80, 46, "wm", "WM");
    box(690, 220, 80, 42, "pc", "PC");
    box(380 + 12, 220, 80, 36, "rt", "Router");

    // Potenzial der HES
    if (struck) lab(narrow ? 388 : 470, 318, (narrow ? "HES: " : "HES/PE: ") + kv(c.UE), { "font-size": F(narrow ? 13 : 15), fill: "#8d241c", "font-weight": 800, "text-anchor": narrow ? "start" : "middle" });

    // Überschläge
    if (struck) DEV.forEach(function (d) {
      if (!c.dev[d.id].bad) return;
      var p = { hv: [573, 340], wm: [706, 356], pc: [696, 226], rt: [398, 226], wa: [530, 386] }[d.id];
      spark(p[0], p[1]);
    });

    // Blitz
    if (flashing) {
      var pts = "662,30 628,54 648,62 606,86 600,92";
      S("polyline", { points: pts, fill: "none", stroke: "#f5b301", "stroke-width": 10, "stroke-linejoin": "round" }, svg);
      S("polyline", { points: pts, fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linejoin": "round" }, svg);
    }
    svg.setAttribute("aria-label", "Gebäude mit äußerem Blitzschutz, Haupterdungsschiene und den von außen eingeführten Leitungen." + (struck ? " Potenzialanhebung " + kv(c.UE) + "." : ""));

    function gy() {   // grün-gelbe Potenzialausgleichsleitung
      var a = Array.prototype.slice.call(arguments), p = [];
      for (var i = 0; i < a.length; i += 2) p.push(a[i] + "," + a[i + 1]);
      S("polyline", { points: p.join(" "), fill: "none", stroke: "#158a45", "stroke-width": 5, "stroke-linejoin": "round" }, svg);
      S("polyline", { points: p.join(" "), fill: "none", stroke: "#f5d000", "stroke-width": 5, "stroke-dasharray": "9 9", "stroke-linejoin": "round" }, svg);
    }
    function box(x, y, w, h, id, text) {
      var bad = struck && c.dev[id].bad, ok = struck && !c.dev[id].bad;
      S("rect", { x: x, y: y, width: w, height: h, rx: 5, fill: bad ? "#f6b8b2" : ok ? "#a9dcbc" : "#fff", stroke: bad ? "#8d241c" : ok ? "#0c5a2c" : "#2b3a4f", "stroke-width": 2.5 }, svg);
      var fz = Math.min(F(13), (w - 8) / (text.length * 0.62));
      BS.text(svg, x + w / 2, y + h / 2 + fz * 0.36, text, { "font-size": fz, "font-weight": 800, fill: bad ? "#8d241c" : ok ? "#0c5a2c" : "#142032", "text-anchor": "middle" });
    }
    function spd(x, y) {
      S("rect", { x: x, y: y, width: 22, height: 22, rx: 3, fill: "#c8372d", stroke: "#142032", "stroke-width": 1.5 }, svg);
      S("path", { d: "M" + (x + 11) + " " + (y + 4) + " l-4 8 h8 l-4 8", fill: "none", stroke: "#fff", "stroke-width": 2, "stroke-linejoin": "round" }, svg);
    }
    function spark(x, y) {
      var g = S("g", { transform: "translate(" + x + " " + y + ")" }, svg);
      S("path", { "class": "pa-spark", d: "M0 -20 L5 -6 L19 -11 L8 1 L20 11 L4 7 L0 22 L-4 7 L-20 11 L-8 1 L-19 -11 L-5 -6 Z", fill: "#f5b301", stroke: "#c8372d", "stroke-width": 2 }, g);
    }
  }

  /* ---------- Auswertung ---------- */
  function update() {
    var c = calc();
    draw(c);
    readout.innerHTML = '<div class="wide"><dt>Potenzialanhebung der HES: U<sub>E</sub> = I · R<sub>E</sub></dt><dd>' + BS.num(st.I, 0) + " kA · " + BS.num(st.R, 1) + " Ω = " + kv(c.UE) + "</dd></div>";
    if (!st.struck) {
      BS.status(status, "info", "Bereit", "Stellen Sie Blitzstrom und Erdungswiderstand ein, wählen Sie Schutzmaßnahmen und lassen Sie den Blitz einschlagen.");
      table.style.display = "none";
      return;
    }
    table.style.display = "";
    table.innerHTML = '<table class="data"><thead><tr><th>Stelle</th><th>Spannung gegen PE</th><th>hält aus</th></tr></thead><tbody>' + DEV.map(function (d) {
      var r = c.dev[d.id], u;
      if (d.line === "power") u = (st.spd && c.UE > UP_T1 ? "≤ " : "") + kv(r.u);
      else u = r.limited ? (d.line === "tel" ? "begrenzt" : "0 kV") : kv(r.u);
      return '<tr class="' + (r.bad ? "is-bad" : "is-ok") + '"><td><span class="mark">' + (r.bad ? "✗" : "✓") + "</span>" + d.name + (r.bad ? " – Überschlag" : "") + "</td><td>" + u + "</td><td>" +
        (d.cat ? BS.num(d.uw, d.uw % 1 ? 1 : 0) + " kV<small>Kat. " + d.cat + "</small>" : "–") + "</td></tr>";
    }).join("") + "</tbody></table>";

    var bad = DEV.filter(function (d) { return c.dev[d.id].bad; });
    var open = bad.filter(function (d) { return !c.dev[d.id].limited; });
    if (!bad.length) BS.status(status, "ok", "Keine Überschläge", "Die Potenzialanhebung ist so klein bzw. so gut begrenzt, dass alle Stellen sie aushalten.");
    else if (open.length) BS.status(status, "bad", "Unkontrollierte Überschläge", "Zwischen den angehobenen geerdeten Teilen (PE, Gehäuse) und den Leitungen von außen liegen " + kv(c.UE) +
      ". Der Überschlag sucht sich die Stelle mit dem geringsten Isolationsvermögen: " + open.map(function (d) { return d.name.replace(/ \(.*\)$/, ""); }).join(", ") + ".");
    else BS.status(status, "warn", "Gebäudeeintritt geschützt – empfindliche Geräte noch gefährdet", "Der Ableiter Typ 1 verhindert unkontrollierte Überschläge in der Verteilung. Hinter ihm stehen aber noch bis zu " +
      BS.num(UP_T1, 0) + " kV an – zu viel für Geräte der Überspannungskategorien I und II. Dafür braucht es weitere Schutzstufen (Typ 2 und Typ 3).");
  }

  BS.onResize(stage, function () { update(); });
  update();
})();
