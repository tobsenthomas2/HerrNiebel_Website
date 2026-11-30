/* =========================================================================
   Überspannungsschutz in drei Stufen – Blitzschutzzonen LPZ 0 … 3
   Stark vereinfachtes Lehrmodell (siehe Kasten „Annahmen“ auf der Seite):
   – Jeder Ableiter spricht nur an, wenn die Spannung seinen Schutzpegel U_p
     übersteigt. Am Gerät wirkt dann der wirksame Schutzpegel
     U_p,f = U_p + ΔU (Spannungsfall auf den Anschlussleitungen, ca. 1 kV/m):
     Typ 1 und Typ 2 mit rund 0,5 m Anschlussleitung (+0,5 kV), Typ 3 sitzt in
     Steckdose oder Gerät (+0,1 kV). Deshalb reicht ein Typ 2 (≈ 2 kV) nicht
     für Geräte der Kategorie I (1,5 kV) – dafür braucht es den Typ 3.
   – Er hält nur eine bestimmte Energie aus: Typ 1 Blitzteilströme (10/350 µs),
     Typ 2 Stoßströme (8/20 µs), Typ 3 nur noch kleine Reste hinter einem Typ 2.
     Ist die Energie zu groß, wird er zerstört und begrenzt nichts mehr.
   – Auf der 20 m langen Leitung zum PC kann sich die Spannung durch
     Schwingungen bis zum Doppelten aufschaukeln (Grund für Typ 3 am Gerät).
   – Direkteinschlag: Die Haupterdungsschiene (HES) wird angehoben (vgl.
     Simulation Potenzialanhebung). Die Überspannung entsteht also am HV, der
     Typ 1 leitet den Blitzteilstrom über die Außenleiter ins Netz ab. Der
     Hausanschlusskasten liegt direkt davor und sieht dieselbe Spannung.
   ========================================================================= */
(function () {
  "use strict";
  var BS = window.BS, S = BS.svg;
  var host = document.getElementById("sim-schutzstufen");
  if (!host) return;

  var SPD = {
    0: null,
    1: { name: "Typ 1", up: 4, dl: 0.5, cap: 3, color: "#c8372d" },
    2: { name: "Typ 2", up: 1.5, dl: 0.5, cap: 2, color: "#e08a00" },
    3: { name: "Typ 3", up: 1.25, dl: 0.1, cap: 1, color: "#158a45" }
  };
  var E_TXT = { 3: "Blitzteilstrom 10/350 µs", 2: "Stoßstrom 8/20 µs", 1: "kleiner Rest", 0: "–" };
  var EVENTS = {
    direct: { label: "Direkteinschlag", long: "Direkter Blitzeinschlag ins Gebäude", node: 1, u: 150, e: 3, back: true },
    remote: { label: "Ferneinschlag", long: "Blitzeinschlag in die Freileitung (indirekt)", node: 0, u: 4, e: 2 },
    switch: { label: "Schalthandlung", long: "Schalthandlung im Gebäude (Motor wird geschaltet)", node: 2, u: 3, e: 2 }
  };
  var NODES = [
    { id: "hak", name: "Hausanschlusskasten", at: "im Hausanschlusskasten" },
    { id: "hv", name: "Zählerschrank / Hauptverteiler", at: "im Hauptverteiler" },
    { id: "uv", name: "Unterverteiler", at: "im Unterverteiler" },
    { id: "pc", name: "Endgerät (PC)", at: "am Endgerät" }
  ];
  var DEVS = [
    { id: "hak", node: 0, name: "Hausanschlusskasten", cat: "IV", uw: 6 },
    { id: "hv", node: 1, name: "Zählerschrank/HV", cat: "IV", uw: 6 },
    { id: "uv", node: 2, name: "Unterverteiler", cat: "III", uw: 4 },
    { id: "wm", node: 2, name: "Waschmaschine", cat: "II", uw: 2.5 },
    { id: "pc", node: 3, name: "PC", cat: "I", uw: 1.5 }
  ];
  var st = { ev: "direct", slot: [0, 0, 0, 0], zones: true, hakWarn: false };

  /* ---------- Modell ---------- */
  function run(evKey) {
    var ev = EVENTS[evKey], v = 0, e = 0, r = { nodes: [], devs: {}, spd: [] };
    for (var n = 0; n < 4; n++) {
      var info = { vin: null, v: null, e: 0 };
      if (n === ev.node) { v = ev.u; e = ev.e; }
      if (n === 3 && v) v = v * 2;                 // 20 m Leitung: Aufschaukeln bis zum Doppelten
      if (n >= ev.node) {
        info.vin = v; info.ein = e;
        var t = SPD[st.slot[n]], s = "none";
        if (t) {
          if (v <= t.up + 1e-9) s = "idle";
          else if (e > t.cap) s = "broken";
          else { s = "fired"; v = Math.min(v, t.up + t.dl); e = t.cap - 1; }
        }
        info.v = v; info.e = e; r.spd[n] = s;
      } else r.spd[n] = st.slot[n] ? "off" : "none";
      r.nodes[n] = info;
    }
    // Direkteinschlag: Der HAK liegt direkt vor dem HV und sieht dieselbe Spannung wie dort
    if (ev.back) for (var b = 0; b < ev.node; b++) { r.nodes[b] = { vin: ev.u, v: r.nodes[ev.node].v, e: 0 }; r.spd[b] = "none"; }
    DEVS.forEach(function (d) {
      var vv = r.nodes[d.node].v;
      r.devs[d.id] = { v: vv, bad: vv !== null && vv > d.uw + 1e-9 };
    });
    r.bad = DEVS.filter(function (d) { return r.devs[d.id].bad; });
    r.broken = [1, 2, 3].filter(function (n) { return r.spd[n] === "broken"; });
    r.ok = !r.bad.length && !r.broken.length;
    return r;
  }

  /* ---------- Bedienfeld ---------- */
  var stage = BS.$(".sim__stage", host), panel = BS.$(".sim__panel", host);
  BS.segmented(panel, "Ereignis", Object.keys(EVENTS).map(function (k) { return { value: k, label: EVENTS[k].label }; }), st.ev, function (v) { st.ev = v; update(); });
  var h3 = document.createElement("h3"); h3.textContent = "Ableiter einbauen"; h3.style.margin = "2px 0 -6px"; panel.appendChild(h3);
  var help = document.createElement("p"); help.className = "ctl__help"; help.style.margin = "0";
  help.textContent = "Wählen Sie hier oder tippen Sie in der Grafik auf die Einbauplätze.";
  panel.appendChild(help);
  var segs = NODES.map(function (nd, n) {
    return BS.segmented(panel, nd.name, [{ value: 0, label: "–" }, { value: 1, label: "Typ 1" }, { value: 2, label: "Typ 2" }, { value: 3, label: "Typ 3" }], 0, function (v) { setSlot(n, v); });
  });
  BS.toggle(panel, "Blitzschutzzonen anzeigen", st.zones, function (v) { st.zones = v; update(); });
  var out = document.createElement("div"); out.className = "ss-out"; stage.appendChild(out);
  var status = document.createElement("div"); out.appendChild(status);
  var sumWrap = document.createElement("div"); out.appendChild(sumWrap);
  var row = document.createElement("div"); row.className = "btn-row"; panel.appendChild(row);
  var bReset = document.createElement("button"); bReset.type = "button"; bReset.className = "btn btn--ghost"; bReset.textContent = "Alle Ableiter entfernen"; row.appendChild(bReset);
  bReset.addEventListener("click", function () { for (var n = 0; n < 4; n++) setSlot(n, 0, true); update(); });

  function setSlot(n, v, silent) {
    st.hakWarn = n === 0 && !!v;
    if (n === 0) v = 0;
    st.slot[n] = v;
    BS.$$("button", segs[n]).forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.value === v)); });
    if (!silent) update();
  }

  var svg = S("svg", { role: "img" });
  stage.insertBefore(svg, BS.$(".legend", stage));

  /* ---------- Zeichnen ---------- */
  var COL = { bad: "#c8372d", mid: "#e08a00", ok: "#158a45", off: "#9aa7b8" };
  function vColor(v) { return v === null ? COL.off : v > 2.5 ? COL.bad : v > 1.5 ? COL.mid : COL.ok; }
  function kv(v) { return v === null ? "–" : BS.num(v, v >= 10 ? 0 : Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 ? 1 : 2) + " kV"; }

  function draw(r) {
    var W = Math.max(300, stage.clientWidth || 700), narrow = W < 600;
    var VW = 1000, Y0 = -40, VH = 520;
    svg.setAttribute("viewBox", "0 " + Y0 + " " + VW + " " + (VH - Y0)); svg.setAttribute("width", W); svg.setAttribute("height", Math.round(W * (VH - Y0) / VW));
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var F = function (px) { return BS.clamp(px * VW / W, px, px * 2.4); };
    var GY = 470, ev = EVENTS[st.ev];

    S("rect", { x: 0, y: Y0, width: VW, height: GY - Y0, fill: "#eaf1fa" }, svg);
    S("rect", { x: 0, y: GY, width: VW, height: VH - GY, fill: "#e6dccb" }, svg);
    function lab(x, y, t, o) { return BS.text(svg, x, y, t, Object.assign({ "font-size": F(12), "font-weight": 700, fill: "#142032", "paint-order": "stroke", stroke: "#fff", "stroke-width": F(12) * 0.3, "stroke-linejoin": "round" }, o || {})); }

    // Zonen
    var z = st.zones;
    S("rect", { x: 170, y: 70, width: 810, height: GY - 70, fill: "#f6f8fb", stroke: "#2b3a4f", "stroke-width": 3 }, svg);
    S("rect", { x: 160, y: 58, width: 830, height: 13, fill: "#aab6c4", stroke: "#2b3a4f", "stroke-width": 2 }, svg);
    S("line", { x1: 700, y1: 58, x2: 700, y2: 18, stroke: "#c8372d", "stroke-width": 5, "stroke-linecap": "round" }, svg);
    S("polyline", { points: "700,56 990,56 990," + GY, fill: "none", stroke: "#e08a00", "stroke-width": 3.5 }, svg);
    if (z) {   // Zonengrenzen laufen genau durch die Einbauorte der Ableiter
      S("rect", { x: 335, y: 80, width: 638, height: 362, fill: "#edf2f9", stroke: "#2f6fdb", "stroke-width": 2, "stroke-dasharray": "10 5" }, svg);
      S("rect", { x: 510, y: 98, width: 456, height: 334, fill: "#e1e9f5", stroke: "#2f6fdb", "stroke-width": 2, "stroke-dasharray": "8 5" }, svg);
      S("rect", { x: 820, y: 136, width: 138, height: 142, fill: "#d3dff0", stroke: "#2f6fdb", "stroke-width": 2, "stroke-dasharray": "4 4" }, svg);
      lab(12, 30, "LPZ 0", { "font-size": F(14), fill: "#1d4fa3" });
      lab(180, 96, "LPZ 0", { "font-size": F(13), fill: "#1d4fa3" });
      lab(345, 100, "LPZ 1", { "font-size": F(14), fill: "#1d4fa3" });
      lab(520, 118, "LPZ 2", { "font-size": F(14), fill: "#1d4fa3" });
      lab(828, 156, "LPZ 3", { "font-size": F(13), fill: "#1d4fa3" });
    }
    // Erdungsanlage: HES und Fundamenterder
    var hesHot = st.ev === "direct";
    S("line", { x1: 176, x2: 990, y1: GY + 18, y2: GY + 18, stroke: "#e08a00", "stroke-width": 3, "stroke-dasharray": "12 7" }, svg);
    S("line", { x1: 420, x2: 420, y1: 460, y2: GY + 18, stroke: "#158a45", "stroke-width": 4 }, svg);
    S("rect", { x: 196, y: 452, width: 334, height: 9, rx: 2, fill: hesHot ? "#c8372d" : "#5a6b80", stroke: "#142032", "stroke-width": 1.2 }, svg);
    lab(545, 461, hesHot ? "HES: 150 kV angehoben" : "HES", { "font-size": F(11), fill: hesHot ? "#8d241c" : "#142032" });

    // Netz: Mast und Freileitung
    S("line", { x1: 60, y1: 150, x2: 60, y2: GY, stroke: "#6b5537", "stroke-width": 8 }, svg);
    S("line", { x1: 30, y1: 160, x2: 90, y2: 160, stroke: "#6b5537", "stroke-width": 5 }, svg);
    if (!narrow) lab(14, 140, "Netz (Freileitung)", { "font-size": F(11), fill: "#46546a" });

    // Leitungsweg
    var n0 = r.nodes;
    function seg(points, v) { S("polyline", { points: points, fill: "none", stroke: vColor(v), "stroke-width": 5, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg); }
    seg("60,162 120,250 170,345 190,345", ev.node === 0 ? ev.u : null);
    if (st.ev === "direct" && r.spd[1] === "fired" && !narrow) {
      lab(8, 404, "← Blitzteilstrom", { "font-size": F(11), fill: "#8d241c" });
      lab(8, 420, "über Typ 1 ins Netz", { "font-size": F(11), fill: "#8d241c" });
    }
    seg("250,345 290,345", n0[0].v);
    seg("380,345 470,345", n0[1].v);
    seg("510,300 510,200 870,200", n0[2].v);
    seg("550,390 600,390", n0[2].v);
    lab(650, 190, "20 m Leitung", { "font-size": F(11), fill: "#46546a" });

    // Motor bei Schalthandlung
    if (st.ev === "switch") {
      S("polyline", { points: "550,320 610,320 610,282", fill: "none", stroke: vColor(ev.u), "stroke-width": 4 }, svg);
      S("circle", { cx: 610, cy: 262, r: 20, fill: "#fff", stroke: "#142032", "stroke-width": 2.5 }, svg);
      BS.text(svg, 610, 262 + F(13) * 0.36, "M", { "font-size": F(13), "font-weight": 800, "text-anchor": "middle" });
      spark(640, 296, 0.8);
    }

    // Geräte und Verteiler
    box(190, 330, 60, 60, "HAK", "hak");
    box(290, 300, 90, 90, "HV", "hv");
    box(470, 300, 80, 90, "UV", "uv");
    box(600, 362, 80, 56, "WM", "wm");
    box(870, 168, 72, 64, "PC", "pc");

    // Einbauplätze
    slot(0, 220, 390, 220, 398);
    slot(1, 335, 390, 335, 398);
    slot(2, 510, 390, 510, 398);
    slot(3, 820, 200, 820, 214);

    // Spannungen
    vLab(220, 320, n0[0].v, ev.node === 0 || ev.back);
    vLab(335, 290, n0[1].v, ev.node <= 1);
    vLab(470, 290, n0[2].v, true, "start");
    vLab(640, 352, r.devs.wm.v, true);
    vLab(906, 262, r.devs.pc.v, true);

    // Blitz
    if (st.ev === "direct") bolt("744,-40 712,-14 730,-6 702,14 700,18");
    if (st.ev === "remote") bolt("110,40 76,92 96,102 62,152");
    svg.setAttribute("aria-label", "Gebäude mit Hausanschlusskasten, Hauptverteiler, Unterverteiler und PC. Ereignis: " + ev.long + ".");

    function box(x, y, w, h, t, devId) {
      var d = devId && r.devs[devId], bad = d && d.bad, ok = d && d.v !== null && !d.bad;
      S("rect", { x: x, y: y, width: w, height: h, rx: 6, fill: bad ? "#f6b8b2" : ok ? "#c4e7d1" : "#fff", stroke: bad ? "#8d241c" : ok ? "#0c5a2c" : "#2b3a4f", "stroke-width": 2.5 }, svg);
      var fz = Math.min(F(13), (w - 6) / (t.length * 0.66));
      BS.text(svg, x + w / 2, y + h / 2 + fz * 0.36, t, { "font-size": fz, "font-weight": 800, "text-anchor": "middle", fill: bad ? "#8d241c" : "#142032" });
      if (bad) spark(x + w - 4, y + 4, 0.7);
    }
    function vLab(x, y, v, show, anchor) {
      if (!show || v === null) return;
      lab(x, y, kv(v), { "text-anchor": anchor || "middle", fill: vColor(v) === COL.ok ? "#0c5a2c" : vColor(v) === COL.mid ? "#8a4f00" : "#8d241c", "font-size": F(13), "font-weight": 800 });
    }
    function slot(n, lx, ly, sx, sy) {
      var t = SPD[st.slot[n]], s = r.spd[n], w = 36;
      var g = S("g", { "class": "ss-slot", tabindex: 0, role: "button", "aria-label": "Einbauplatz " + NODES[n].name + ": " + (t ? t.name : "leer") + ". Antippen zum Wechseln." }, svg);
      S("line", { x1: lx, y1: ly, x2: sx, y2: sy, stroke: t ? "#142032" : "#9aa7b8", "stroke-width": 2.5, "stroke-dasharray": t ? null : "4 3" }, g);
      var fill = !t ? "#fff" : s === "broken" ? "#2b2b2b" : t.color;
      S("rect", { x: sx - w / 2, y: sy, width: w, height: w, rx: 6, fill: fill, stroke: s === "fired" ? "#f5b301" : "#142032", "stroke-width": s === "fired" ? 4 : 1.8, "stroke-dasharray": t ? null : "4 3" }, g);
      BS.text(g, sx, sy + w / 2 + F(11) * 0.36, t ? (s === "broken" ? "✗" : "T" + st.slot[n]) : "+", { "font-size": t ? F(11) : F(14), "font-weight": 800, "text-anchor": "middle", fill: t ? "#fff" : "#6b7a90" });
      var ey = sy + w;
      if (n < 3) S("line", { x1: sx, y1: ey, x2: sx, y2: 452, stroke: "#158a45", "stroke-width": 2.5 }, g);   // zur HES
      else {
        S("line", { x1: sx, y1: ey, x2: sx, y2: ey + 8, stroke: "#142032", "stroke-width": 2 }, g);
        [14, 9, 4].forEach(function (hw, i) { S("line", { x1: sx - hw, x2: sx + hw, y1: ey + 8 + i * 4, y2: ey + 8 + i * 4, stroke: "#142032", "stroke-width": 2 }, g); });
      }
      S("rect", { x: sx - w / 2 - 6, y: sy - 6, width: w + 12, height: w + 26, fill: "transparent" }, g);
      if (s === "broken") spark(sx + w / 2, sy, 0.6);
      function next() { setSlot(n, (st.slot[n] + 1) % 4); }
      g.addEventListener("click", next);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); next(); } });
    }
    function spark(x, y, k) {
      var g = S("g", { transform: "translate(" + x + " " + y + ") scale(" + k + ")" }, svg);
      S("path", { "class": "pa-spark", d: "M0 -20 L5 -6 L19 -11 L8 1 L20 11 L4 7 L0 22 L-4 7 L-20 11 L-8 1 L-19 -11 L-5 -6 Z", fill: "#f5b301", stroke: "#c8372d", "stroke-width": 2 }, g);
    }
    function bolt(pts) {
      S("polyline", { points: pts, fill: "none", stroke: "#f5b301", "stroke-width": 9, "stroke-linejoin": "round" }, svg);
      S("polyline", { points: pts, fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linejoin": "round" }, svg);
    }
  }

  /* ---------- Auswertung ---------- */
  function explain(evKey, r) {
    var ev = EVENTS[evKey], why = [];
    [1, 2, 3].forEach(function (n) {
      if (r.spd[n] === "broken") why.push("Der Ableiter " + SPD[st.slot[n]].name + " " + NODES[n].at + " ist dem " + E_TXT[r.nodes[n].ein] + " nicht gewachsen und wird zerstört.");
      if (r.spd[n] === "idle" && st.slot[n] === 1) why.push("Der Ableiter Typ 1 " + NODES[n].at + " spricht nicht an – die Überspannung übersteigt seinen Schutzpegel von 4 kV nicht.");
      if (r.spd[n] === "off" && st.slot[n]) why.push("Der Ableiter " + NODES[n].at + " bleibt unbeteiligt: Die Überspannung entsteht erst dahinter.");
    });
    if (r.devs.pc.bad && st.slot[3] === 0 && r.spd[2] === "fired") why.push("Auf der 20 m langen Leitung schaukelt sich die Spannung bis zum Doppelten auf – direkt am Gerät fehlt ein Ableiter.");
    if (r.devs.pc.bad && st.slot[3] === 2 && r.spd[3] === "fired") why.push("Der Typ 2 am Endgerät begrenzt mit seinen Anschlussleitungen nur auf etwa 2 kV – zu viel für Geräte der Kategorie I (1,5 kV). Direkt am Gerät gehört ein Feinschutz Typ 3.");
    if (r.spd[1] === "fired" && !st.slot[2] && (r.devs.uv.bad || r.devs.wm.bad)) why.push("Hinter dem Typ 1 stehen mit Anschlussleitungen noch rund 4,5 kV an – zu viel für Unterverteiler und Geräte. In der Verteilung fehlt ein Typ 2.");
    if (evKey === "direct" && !st.slot[1] && r.devs.hak.bad) why.push("Die HES ist auf 150 kV angehoben, die Außenleiter liegen auf dem Potenzial der fernen Erde – schon im Hausanschlusskasten schlägt es über.");
    return why;
  }

  function update() {
    var r = run(st.ev), ev = EVENTS[st.ev];
    draw(r);
    var why = explain(st.ev, r);
    if (st.hakWarn) BS.status(status, "bad", "Einbau im Hausanschlusskasten verboten", "Der Hausanschlusskasten gehört zum Netzbetreiber. Überspannungsschutz gehört so nah wie möglich an den Einspeisepunkt, aber in den Zählerschrank bzw. Hauptverteiler (VDE-AR-N 4100).");
    else if (r.ok) BS.status(status, "ok", ev.long + ": alles geschützt", (why.length ? why.join(" ") + " " : "") + "Alle Geräte bleiben unter ihrer Bemessungs-Stoßspannung.");
    else BS.status(status, "bad", ev.long + ": Schaden", (r.bad.length ? "Zerstört: " + r.bad.map(function (d) { return d.name; }).join(", ") + ". " : "") + why.join(" "));

    var all = Object.keys(EVENTS).map(function (k) { return { k: k, r: run(k) }; });
    var good = all.filter(function (x) { return x.r.ok; }).length;
    sumWrap.innerHTML = '<div class="table-wrap"><table class="data ss-sum"><caption>Ihr Schutzkonzept im Test (' + good + " von 3)</caption><tbody>" + all.map(function (x) {
      return '<tr class="' + (x.k === st.ev ? "is-active" : "") + '"><td>' + EVENTS[x.k].label + "</td><td>" + (x.r.ok ? '<span style="color:#158a45">✓ geschützt</span>' : '<span style="color:#8d241c">✗ Schaden</span>') + "</td></tr>";
    }).join("") + "</tbody></table></div>" + (good === 3 ? '<p class="ss-done">Umfassendes Schutzkonzept: Alle drei Ereignisse werden beherrscht.</p>' : "");
  }

  BS.onResize(stage, function () { update(); });
  update();
})();
