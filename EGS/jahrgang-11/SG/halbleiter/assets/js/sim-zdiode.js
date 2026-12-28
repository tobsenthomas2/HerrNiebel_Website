/* =========================================================================
   LUMIATECH – Z-Diode mit Vorwiderstand: Arbeitspunkt im I-U-Diagramm
   Platzhalter: <div data-sim="zdiode" data-title="…" data-hint="…"></div>
   Zählpfeile in Sperrrichtung: U_Z und I_Z positiv (1. Quadrant).
   Bauteilmodell: Durchbruch mit weichem Knick, differenzieller Widerstand r_Z = 2 Ω,
   Nennwert U_Z gilt beim Prüfstrom I_ZT = 5 mA, P_tot = 500 mW.
   Zahlenwerte des Arbeitspunkts nur bei LT_CONFIG.messwerteAnzeigen = true.
   ========================================================================= */
(function () {
  "use strict";
  var LT = window.LT;
  var T = LT.t;
  var K = 0.04, RZ = 2, IZT = 0.005, PTOT = 0.5;      // Knickbreite (V), r_Z (Ω), Prüfstrom (A), P_tot (W)
  var X0 = K * Math.log(Math.exp(IZT * RZ / K) - 1);  // Lage des Knicks relativ zu U_Z
  var VIO = "#6d3fc0", RED = "#c42b2b";

  /** Strom der Z-Diode (A) bei der Spannung u (V) in Sperrrichtung */
  function iz(u, Uz) { var x = (u - Uz + X0) / K; return K * (x > 30 ? x : Math.log1p(Math.exp(x))) / RZ; }
  /** Spannung bei Strom i (A) – Umkehrfunktion */
  function uz(i, Uz) { return Uz - X0 + K * Math.log(Math.expm1(i * RZ / K)); }
  /* Bauteilmodell auch für die Applikationen (sim-zapplikation.js) */
  LT.zdiode = { iz: iz, PTOT: PTOT, IZT: IZT };
  /** Arbeitspunkt: Schnitt von Kennlinie und Widerstandsgerade */
  function op(Ub, R, Uz) {
    var lo = 0, hi = Math.max(Ub, 0);
    for (var k = 0; k < 60; k++) { var m = (lo + hi) / 2; if ((Ub - m) / R - iz(m, Uz) > 0) lo = m; else hi = m; }
    var u = (lo + hi) / 2;
    return { U: u, I: Math.max(0, (Ub - u) / R) };
  }

  LT.$$('[data-sim="zdiode"]').forEach(function (host) {
    var ui = LT.lab(host, { icon: "chart" });
    var show = !!LT.config.messwerteAnzeigen;
    var S = LT.sym, idx = S.idx;
    var st = { Ub: 0, R: 100, Uz: 5.1 };

    LT.slider(ui.controls, {
      label: T("Input voltage U<sub>G1</sub>", "Eingangsspannung U<sub>G1</sub>"), min: 0, max: 12, step: 0.1, value: st.Ub,
      format: function (v) { return LT.num(v, 1) + " V"; },
      onInput: function (v) { st.Ub = v; update(); }
    });
    LT.slider(ui.controls, {
      label: T("Series resistor R<sub>V</sub>", "Vorwiderstand R<sub>V</sub>"), min: 50, max: 500, step: 10, value: st.R,
      format: function (v) { return v + " Ω"; },
      onInput: function (v) { st.R = v; update(); }
    });
    LT.slider(ui.controls, {
      label: T("Zener voltage U<sub>Z</sub>", "Z-Spannung U<sub>Z</sub>"), min: 2, max: 10, step: 0.1, value: st.Uz,
      format: function (v) { return LT.num(v, 1) + " V"; },
      onInput: function (v) { st.Uz = v; update(); }
    });
    var status = document.createElement("div");
    ui.controls.appendChild(status);
    var values = document.createElement("dl");
    values.className = "readout readout--list";
    if (show) ui.controls.appendChild(values);
    var txt = document.createElement("div");
    txt.className = "pn-explain";
    txt.innerHTML = T(
      "<strong>How it works</strong><ul><li>The Z-diode -R1 is operated in the <b>reverse direction</b>: cathode towards plus.</li><li>Below U<sub>Z</sub> it blocks, practically no current flows.</li><li>From U<sub>Z</sub> on it breaks down and keeps its voltage almost constant – without damage, as long as the current is limited.</li><li>The series resistor -R2 limits the current I<sub>Z</sub> and takes up the difference U<sub>RV</sub> = U<sub>G1</sub> − U<sub>Z</sub>.</li></ul>",
      "<strong>So funktioniert’s</strong><ul><li>Die Z-Diode -R1 wird in <b>Sperrrichtung</b> betrieben: Kathode zum Pluspol.</li><li>Unterhalb von U<sub>Z</sub> sperrt sie, es fließt praktisch kein Strom.</li><li>Ab U<sub>Z</sub> bricht sie durch und hält ihre Spannung nahezu konstant – ohne Schaden, solange der Strom begrenzt ist.</li><li>Der Vorwiderstand -R2 begrenzt den Strom I<sub>Z</sub> und nimmt die Differenz U<sub>RV</sub> = U<sub>G1</sub> − U<sub>Z</sub> auf.</li></ul>");
    ui.controls.appendChild(txt);

    var box = document.createElement("div");
    box.className = "zd-circuit";
    ui.stage.appendChild(box);
    var chartBox = document.createElement("div");
    ui.stage.appendChild(chartBox);

    var chart = LT.chart(chartBox, {
      ariaLabel: T("Zener characteristic with load line, power dissipation hyperbola and operating point", "Z-Dioden-Kennlinie mit Widerstandsgerade, Verlustleistungshyperbel und Arbeitspunkt"),
      height: function (w) { return LT.clamp(w * 0.6, 280, 420); },
      margin: { t: 20, r: 24, b: 50, l: 52 },
      x: { domain: [0, 13], ticks: [], label: T("U<sub>Z</sub> in V", "U<sub>Z</sub> in V") },
      y: { domain: [0, 150], ticks: [0, 25, 50, 75, 100, 125, 150], minor: 5, label: "I<sub>Z</sub> in mA" },
      draw: drawChart
    });

    function drawChart(c) {
      var Uz = st.Uz, Ub = st.Ub, R = st.R, IK = Ub / R * 1000;
      // Verlustleistungshyperbel P_tot
      c.path(c.sample(function (u) { return PTOT / u * 1000; }, PTOT / 0.15, 13, 80), { stroke: RED, "stroke-width": 1.8, "stroke-dasharray": "6 5", fill: "none" });
      c.text(c.sx(7.2), c.sy(88), "P<sub>tot</sub> = 500 mW", { "text-anchor": "start", class: "limit-label" }, c.gOver);
      // Kennlinie: zulässiger Teil durchgezogen, oberhalb von P_tot gepunktet
      var lo = Uz - 1, hi = uz(0.15, Uz);
      for (var k = 0; k < 50; k++) { var m = (lo + hi) / 2; if (m * iz(m, Uz) > PTOT) hi = m; else lo = m; }
      var uP = (lo + hi) / 2, uEnd = uz(0.15, Uz);
      c.path([[0, 0], [Math.max(0, Uz - 0.4), 0]], { class: "series", stroke: VIO, "stroke-width": 2.8 });
      c.path(c.sample(function (u) { return iz(u, Uz) * 1e3; }, Math.max(0, Uz - 0.4), uP, 80), { class: "series", stroke: VIO, "stroke-width": 2.8 });
      c.path(c.sample(function (u) { return iz(u, Uz) * 1e3; }, uP, uEnd, 20), { class: "series", stroke: VIO, "stroke-width": 2.8, "stroke-dasharray": "2 4" });
      c.text(c.sx(uEnd) + 6, c.sy(143), "Z-Diode", { class: "series-label", "text-anchor": "start" });
      if (Ub <= 0) return;
      // Widerstandsgerade P1 (U_G1 | 0) – P2 (0 | U_G1 / R_V)
      c.path([[0, IK], [Ub, 0]], { stroke: "#17202b", "stroke-width": 2, fill: "none" });
      c.el("circle", { cx: c.sx(Ub), cy: c.sy(0), r: 5.5, fill: "#17202b" }, c.gOver);
      c.text(c.sx(Ub), c.sy(0) - 12, "P1", { "text-anchor": "middle", class: "series-label" });
      if (IK <= 150) {
        c.el("circle", { cx: c.sx(0), cy: c.sy(IK), r: 5.5, fill: "#17202b" }, c.gOver);
        c.text(c.sx(0) + 10, c.sy(IK) - 8, "P2", { class: "series-label" });
      } else {
        c.text(c.sx(0) + 10, c.sy(146), T("P2 lies above (I<sub>K</sub> > 150 mA)", "P2 liegt oberhalb (I<sub>K</sub> > 150 mA)"), { class: "series-label", "font-size": 11.5 });
      }
      // Arbeitspunkt
      var p = op(Ub, R, Uz), I = p.I * 1e3;
      if (I > 150) return;
      var x = c.sx(p.U), y = c.sy(I);
      c.el("line", { x1: x, x2: x, y1: y, y2: c.sy(0), class: "guide" }, c.gOver);
      c.el("line", { x1: c.sx(0), x2: x, y1: y, y2: y, class: "guide" }, c.gOver);
      c.el("circle", { cx: x, cy: y, r: 7, fill: "#ffc400", stroke: VIO, "stroke-width": 3 }, c.gOver);
    }

    function drawCircuit(p) {
      var on = p.I > 0.0005;
      var s = '<svg viewBox="0 0 520 280" role="img" aria-label="' + T("Circuit: voltage source -G1, series resistor -R2 and Z-diode -R1 in the reverse direction, with reference arrows for U G1, U RV, U Z and I Z", "Schaltung: Spannungsquelle -G1, Vorwiderstand -R2 und Z-Diode -R1 in Sperrrichtung, mit Zählpfeilen für U G1, U RV, U Z und I Z") + '">';
      s += S.wire("M120 116 V50 H400 V230 H120 V164");
      if (on) s += '<path class="flow flow--cw" d="M120 140 V50 H400 V230 H120 Z" fill="none" stroke="#e0a100" stroke-width="3.5" stroke-dasharray="2 16" stroke-linecap="round"/>';
      s += S.source({ cx: 120, cy: 140, r: 24 });
      s += S.bmk({ x: 120, y: 140, gap: 36, name: "-G1", value: LT.num(st.Ub, 1) + " V" });
      s += S.resistor({ cx: 260, cy: 50, vertical: false, len: 64, wid: 22 });
      s += S.bmk({ x: 260, y: 50, side: "top", gap: 22, name: "-R2", value: idx("R", "V") + " = " + st.R + " Ω" });
      s += S.diode({ cx: 400, cy: 140, s: 38, dir: "up", zener: true, lead: 0, hl: on ? "#efe7fb" : null });
      s += S.bmk({ x: 400, y: 140, gap: 36, name: "-R1", value: "Z " + LT.num(st.Uz, 1) + " V" });
      s += '<text x="418" y="108" font-size="13" font-weight="750" fill="#17202b">K</text><text x="418" y="182" font-size="13" font-weight="750" fill="#17202b">A</text>';
      s += S.arrow({ x1: 172, y1: 110, x2: 172, y2: 170, label: idx("U", "G1"), lx: 184, ly: 146 });
      s += S.arrow({ x1: 232, y1: 80, x2: 288, y2: 80, label: idx("U", "RV"), lx: 260, ly: 104, anchor: "middle" });
      s += S.arrow({ x1: 452, y1: 110, x2: 452, y2: 170, label: idx("U", "Z"), lx: 464, ly: 146 });
      s += S.arrow({ x1: 400, y1: 62, x2: 400, y2: 96, color: S.colI });
      s += '<text x="412" y="86" font-size="16" font-weight="700" fill="' + S.colI + '">' + idx("I", "Z") + "</text>";
      if (show) {
        s += '<text x="464" y="166" font-size="12.5" font-weight="600" fill="#4a5563">' + LT.num(p.U, 2) + " V</text>";
        s += '<text x="412" y="102" font-size="12.5" font-weight="600" fill="#4a5563">' + LT.num(p.I * 1e3, 1) + " mA</text>";
      }
      box.innerHTML = s + "</svg>";
    }

    function update() {
      var narrow = (ui.stage.clientWidth || 600) < 520, step = narrow ? 2 : 1, ticks = [];
      for (var t = 0; t <= 12; t += step) ticks.push(t);
      chart.opts.x.ticks = ticks;
      chart.opts.x.minor = 0.5;
      chart.render();

      var p = op(st.Ub, st.R, st.Uz), P = p.U * p.I;
      drawCircuit(p);
      if (p.I < 0.0005) LT.status(status, "info", T("Z-diode blocks", "Z-Diode sperrt"), T("The input voltage is below the Zener voltage: practically no current flows, the full input voltage is across the Z-diode.", "Die Eingangsspannung liegt unter der Z-Spannung: Es fließt praktisch kein Strom, an der Z-Diode liegt die volle Eingangsspannung."));
      else if (p.I < IZT - 0.00005) LT.status(status, "warn", T("Knee region", "Knickbereich"), T("The Z-diode starts to conduct. For a stable voltage it needs at least the test current I<sub>ZT</sub> = 5 mA.", "Die Z-Diode beginnt zu leiten. Für eine stabile Spannung braucht sie mindestens den Prüfstrom I<sub>ZT</sub> = 5 mA."));
      else if (P > PTOT) LT.status(status, "bad", T("Overload: P<sub>Z</sub> above P<sub>tot</sub> = 500 mW", "Überlast: P<sub>Z</sub> über P<sub>tot</sub> = 500 mW"), T("The operating point lies above the power dissipation hyperbola – the Z-diode overheats. Increase the series resistor or reduce the input voltage.", "Der Arbeitspunkt liegt oberhalb der Verlustleistungshyperbel – die Z-Diode überhitzt. Vorwiderstand vergrößern oder Eingangsspannung verringern."));
      else LT.status(status, "ok", T("Breakdown – voltage stabilised", "Durchbruch – Spannung stabilisiert"), T("The voltage across the Z-diode stays almost at U<sub>Z</sub>, the excess voltage drops across the series resistor.", "Die Spannung an der Z-Diode bleibt nahezu bei U<sub>Z</sub>, die überschüssige Spannung fällt am Vorwiderstand ab."));
      values.innerHTML =
        "<div><dt>U<sub>Z</sub></dt><dd>" + LT.num(p.U, 2) + " V</dd></div>" +
        "<div><dt>I<sub>Z</sub></dt><dd>" + LT.num(p.I * 1e3, 1) + " mA</dd></div>" +
        "<div><dt>U<sub>RV</sub></dt><dd>" + LT.num(st.Ub - p.U, 2) + " V</dd></div>" +
        "<div><dt>P<sub>Z</sub></dt><dd>" + LT.num(P * 1e3, 0) + " mW</dd></div>";
    }

    update();
    window.addEventListener("resize", function () { update(); });
  });
})();
