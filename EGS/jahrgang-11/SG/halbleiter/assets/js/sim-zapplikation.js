/* =========================================================================
   LUMIATECH – Z-Dioden in der Anwendung (braucht sim-zdiode.js für das Bauteilmodell)
   <div data-sim="zschutz"></div>   Überspannungsschutz eines 5-V-Eingangs mit LZX55C5V6
   <div data-sim="zstabil"></div>   Spannungsstabilisierung mit Last, LZX55C5V1
   Zahlenwerte nur bei LT_CONFIG.messwerteAnzeigen = true.
   ========================================================================= */
(function () {
  "use strict";
  var LT = window.LT, T = LT.t, S = LT.sym, idx = S.idx, Z = LT.zdiode;
  var VIO = "#6d3fc0", RED = "#c42b2b", INK = "#17202b", GREY = "#6b7684";
  var show = !!LT.config.messwerteAnzeigen;

  /** Strom durch die Z-Diode von K nach A: Durchbruch (positiv) bzw. Durchlass ab –0,7 V (negativ) */
  function id(u, Uz) { return Z.iz(u, Uz) - Z.iz(-u, 0.7); }
  /** Nullstelle einer steigenden Funktion */
  function solve(f, lo, hi) {
    for (var k = 0; k < 60; k++) { var m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  function add(parent, cls, tag) { var n = document.createElement(tag || "div"); if (cls) n.className = cls; parent.appendChild(n); return n; }
  function rows(list) { return list.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join(""); }
  function volt(v) { return LT.num(v, 1) + " V"; }

  /* ---------- 1. Überspannungsschutz ---------- */
  LT.$$('[data-sim="zschutz"]').forEach(function (host) {
    var UZ = 5.6, UMAX = 6.5, UMIN = -1, USIG = 5;
    var ui = LT.lab(host, { icon: "chart" });
    var st = { Ue: 4, R: 1000, z: true };
    function out(Ue) { return st.z ? solve(function (u) { return id(u, UZ) - (Ue - u) / st.R; }, Math.min(Ue, 0), Math.max(Ue, 0)) : Ue; }

    LT.segmented(ui.controls, T("Protective circuit", "Schutzschaltung"), [
      { value: "1", label: T("with Z-diode", "mit Z-Diode") }, { value: "0", label: T("without Z-diode", "ohne Z-Diode") }
    ], "1", function (v) { st.z = v === "1"; update(); });
    LT.slider(ui.controls, { label: T("Input voltage U<sub>e</sub>", "Eingangsspannung U<sub>e</sub>"), min: -6, max: 24, step: 0.2, value: st.Ue, format: volt, onInput: function (v) { st.Ue = v; update(); } });
    LT.slider(ui.controls, { label: T("Series resistor R<sub>V</sub>", "Vorwiderstand R<sub>V</sub>"), min: 100, max: 2000, step: 10, value: st.R, format: function (v) { return v + " Ω"; }, onInput: function (v) { st.R = v; update(); } });
    var status = add(ui.controls), values = show ? add(ui.controls, "readout readout--list", "dl") : null;
    var box = add(ui.stage, "zd-circuit"), chartBox = add(ui.stage);

    var chart = LT.chart(chartBox, {
      ariaLabel: T("Voltage at the input of the controller versus input voltage, with and without Z-diode", "Spannung am Eingang der Steuerung über der Eingangsspannung, mit und ohne Z-Diode"),
      height: function (w) { return LT.clamp(w * 0.6, 280, 400); },
      margin: { t: 20, r: 24, b: 50, l: 52 },
      x: { domain: [-6, 24], ticks: [-6, 0, 6, 12, 18, 24], minor: 1, label: T("U<sub>e</sub> in V", "U<sub>e</sub> in V") },
      y: { domain: [-6, 24], ticks: [-6, 0, 6, 12, 18, 24], minor: 1, label: T("U<sub>a</sub> in V", "U<sub>a</sub> in V") },
      draw: function (c) {
        function zone(a, b) { c.el("rect", { x: c.sx(-6), y: c.sy(b), width: c.sx(24) - c.sx(-6), height: c.sy(a) - c.sy(b), fill: RED, "fill-opacity": 0.08 }, c.gData); }
        zone(UMAX, 24); zone(-6, UMIN);
        c.path([[-6, UMAX], [24, UMAX]], { stroke: RED, "stroke-width": 1.6, "stroke-dasharray": "6 5" });
        c.path([[-6, UMIN], [24, UMIN]], { stroke: RED, "stroke-width": 1.6, "stroke-dasharray": "6 5" });
        c.path([[-6, 0], [24, 0]], { stroke: INK, "stroke-width": 1.2 });
        c.path([[0, -6], [0, 24]], { stroke: INK, "stroke-width": 1.2 });
        c.text(c.sx(-5.5), c.sy(22), T("not permitted for the input", "für den Eingang unzulässig"), { class: "limit-label" });
        c.path([[-6, -6], [24, 24]], { stroke: GREY, "stroke-width": st.z ? 1.8 : 2.8, "stroke-dasharray": st.z ? "3 5" : null });
        c.text(c.sx(15.2), c.sy(16.6), T("without Z-diode", "ohne Z-Diode"), { class: "series-label", "text-anchor": "end" });
        if (st.z) {
          c.path(c.sample(out, -6, 24, 150), { class: "series", stroke: VIO, "stroke-width": 2.8 });
          c.text(c.sx(23.6), c.sy(3), T("with Z-diode", "mit Z-Diode"), { class: "series-label", "text-anchor": "end" });
        }
        var u = out(st.Ue), x = c.sx(st.Ue), y = c.sy(u);
        c.el("line", { x1: x, x2: x, y1: y, y2: c.sy(-6), class: "guide" }, c.gOver);
        c.el("line", { x1: c.sx(-6), x2: x, y1: y, y2: y, class: "guide" }, c.gOver);
        c.el("circle", { cx: x, cy: y, r: 7, fill: "#ffc400", stroke: st.z ? VIO : INK, "stroke-width": 3 }, c.gOver);
      }
    });

    function draw(u, i) {
      var on = Math.abs(i) > 0.0005, bad = u > UMAX || u < UMIN;
      var s = '<svg viewBox="0 0 560 280" role="img" aria-label="' + T("Circuit: signal source -G1, series resistor -R2, Z-diode -R1 in parallel with the input of the controller -K1", "Schaltung: Signalquelle -G1, Vorwiderstand -R2, Z-Diode -R1 parallel zum Eingang der Steuerung -K1") + '">';
      s += S.wire("M100 116 V50 H440 M440 230 H100 V164");
      if (st.z) s += S.wire("M330 50 V230");
      if (on && i > 0) s += '<path class="flow flow--cw" d="M100 140 V50 H330 V230 H100 Z" fill="none" stroke="#e0a100" stroke-width="3.5" stroke-dasharray="2 16" stroke-linecap="round"/>';
      s += S.source({ cx: 100, cy: 140, r: 24, plusFirst: st.Ue >= 0 });
      s += S.bmk({ x: 100, y: 140, gap: 34, name: "-G1", value: LT.num(st.Ue, 1) + " V" });
      s += S.resistor({ cx: 220, cy: 50, vertical: false, len: 64, wid: 22 });
      s += S.bmk({ x: 220, y: 50, side: "top", gap: 22, name: "-R2", value: idx("R", "V") + " = " + st.R + " Ω" });
      if (st.z) {
        s += S.dot(330, 50) + S.dot(330, 230);
        s += S.diode({ cx: 330, cy: 140, s: 38, dir: "up", zener: true, lead: 0, hl: on ? "#efe7fb" : null });
        s += S.bmk({ x: 330, y: 140, gap: 36, name: "-R1", value: "5V6" });
        s += S.arrow(i < -0.0005 ? { x1: 330, y1: 98, x2: 330, y2: 66, color: S.colI } : { x1: 330, y1: 64, x2: 330, y2: 98, color: S.colI });
        s += '<text x="342" y="88" font-size="16" font-weight="700" fill="' + S.colI + '">' + (i < -0.0005 ? "I" + '<tspan baseline-shift="sub" font-size="72%">F</tspan>' : idx("I", "Z")) + "</text>";
      }
      s += '<rect x="440" y="34" width="92" height="212" rx="3" fill="' + (bad ? "#fdeaea" : "#fff") + '" stroke="' + (bad ? RED : INK) + '" stroke-width="2.5"/>';
      s += '<text x="486" y="24" text-anchor="middle" font-size="14" font-weight="750" fill="' + INK + '">-K1</text>';
      s += '<text x="486" y="136" text-anchor="middle" font-size="13" font-weight="650" fill="' + INK + '">' + T("Controller", "Steuerung") + '</text><text x="486" y="154" text-anchor="middle" font-size="12.5" fill="#4a5563">' + T("5 V input", "5-V-Eingang") + "</text>";
      s += S.arrow({ x1: 172, y1: 110, x2: 172, y2: 170, label: idx("U", "e"), lx: 184, ly: 146 });
      s += S.arrow({ x1: 194, y1: 80, x2: 246, y2: 80, label: idx("U", "RV"), lx: 220, ly: 104, anchor: "middle" });
      s += S.arrow({ x1: 392, y1: 110, x2: 392, y2: 170, label: idx("U", "a"), lx: 402, ly: 146 });
      box.innerHTML = s + "</svg>";
    }

    function update() {
      chart.render();
      var u = out(st.Ue), i = (st.Ue - u) / st.R, P = Math.abs(u * i), Ue = st.Ue;
      draw(u, i);
      if (!st.z) {
        if (u > UMAX) LT.status(status, "bad", T("Input destroyed", "Eingang wird zerstört"), T("Without protection the full voltage reaches the controller – above the permissible 6.5 V.", "Ohne Schutz liegt die volle Spannung an der Steuerung – über den zulässigen 6,5 V."));
        else if (u < UMIN) LT.status(status, "bad", T("Reverse polarity: input destroyed", "Verpolt: Eingang wird zerstört"), T("Without protection the full negative voltage reaches the controller.", "Ohne Schutz liegt die volle negative Spannung an der Steuerung."));
        else LT.status(status, u > USIG || u < 0 ? "warn" : "ok", u > USIG || u < 0 ? T("Outside the signal range", "Außerhalb des Signalbereichs") : T("Normal operation", "Normalbetrieb"), u > USIG || u < 0 ? T("The input still withstands this voltage, but there is no protection against higher values.", "Diese Spannung verträgt der Eingang noch, gegen höhere Werte ist er aber nicht geschützt.") : T("The signal reaches the controller – but without any protection in the event of a fault.", "Das Signal erreicht die Steuerung – im Fehlerfall gibt es aber keinen Schutz."));
      }
      else if (P > Z.PTOT) LT.status(status, "bad", T("Z-diode overloaded: P<sub>Z</sub> above P<sub>tot</sub>", "Z-Diode überlastet: P<sub>Z</sub> über P<sub>tot</sub>"), T("The Z-diode limits the voltage, but overheats. Increase the series resistor.", "Die Z-Diode begrenzt zwar die Spannung, überhitzt aber dabei. Vorwiderstand vergrößern."));
      else if (Ue >= 0 && Ue <= USIG) LT.status(status, "ok", T("Normal operation: Z-diode blocks", "Normalbetrieb: Z-Diode sperrt"), T("The signal reaches the controller unchanged, no current flows through the Z-diode.", "Das Signal erreicht die Steuerung unverändert, durch die Z-Diode fließt kein Strom."));
      else if (Math.abs(i) < 0.0005) LT.status(status, "info", T("Z-diode still blocks", "Z-Diode sperrt noch"), T("The voltage is outside the signal range, but still permissible for the input.", "Die Spannung liegt außerhalb des Signalbereichs, ist für den Eingang aber noch zulässig."));
      else if (Ue < 0) LT.status(status, "ok", T("Reverse polarity: Z-diode conducts in the forward direction", "Verpolt: Z-Diode leitet in Durchlassrichtung"), T("Like a silicon diode, it limits the negative voltage to about –0.7 V.", "Wie eine Silizium-Diode begrenzt sie die negative Spannung auf etwa –0,7 V."));
      else LT.status(status, "ok", T("Overvoltage limited", "Überspannung begrenzt"), T("The Z-diode breaks down and holds the input at about U<sub>Z</sub>. The rest drops across the series resistor.", "Die Z-Diode bricht durch und hält den Eingang bei etwa U<sub>Z</sub>. Der Rest fällt am Vorwiderstand ab."));
      if (values) values.innerHTML = rows([["U<sub>a</sub>", LT.num(u, 2) + " V"], ["I<sub>Z</sub>", LT.num(i * 1e3, 1) + " mA"], ["P<sub>Z</sub>", LT.num(P * 1e3, 0) + " mW"], ["P<sub>RV</sub>", LT.num(i * i * st.R * 1e3, 0) + " mW"]]);
    }
    update();
  });

  /* ---------- 2. Stabilisierung mit Last ---------- */
  LT.$$('[data-sim="zstabil"]').forEach(function (host) {
    var UZ = 5.1, IZM = 0.092; // LZX55C5V1, I_Z,max laut Typentabelle
    var ui = LT.lab(host, { icon: "chart" });
    var st = { Ub: 12, R: 150, IL: 20 };
    /** Ausgangsspannung bei konstantem Laststrom (A) */
    function out(IL) {
      if (IL >= st.Ub / st.R) return 0;
      return solve(function (u) { return Z.iz(u, UZ) + IL - (st.Ub - u) / st.R; }, 0, st.Ub);
    }
    LT.slider(ui.controls, { label: T("Input voltage U<sub>G1</sub>", "Eingangsspannung U<sub>G1</sub>"), min: 6, max: 16, step: 0.1, value: st.Ub, format: volt, onInput: function (v) { st.Ub = v; update(); } });
    LT.slider(ui.controls, { label: T("Series resistor R<sub>V</sub>", "Vorwiderstand R<sub>V</sub>"), min: 50, max: 500, step: 10, value: st.R, format: function (v) { return v + " Ω"; }, onInput: function (v) { st.R = v; update(); } });
    LT.slider(ui.controls, { label: T("Load current I<sub>L</sub>", "Laststrom I<sub>L</sub>"), min: 0, max: 80, step: 1, value: st.IL, format: function (v) { return v ? v + " mA" : T("0 (load off)", "0 (Last ab)"); }, onInput: function (v) { st.IL = v; update(); } });
    var status = add(ui.controls), values = show ? add(ui.controls, "readout readout--list", "dl") : null;
    var box = add(ui.stage, "zd-circuit"), chartBox = add(ui.stage), bars = add(ui.stage, "zd-circuit");

    var chart = LT.chart(chartBox, {
      ariaLabel: T("Output voltage versus load current with operating point", "Ausgangsspannung über dem Laststrom mit Arbeitspunkt"),
      height: function (w) { return LT.clamp(w * 0.5, 250, 340); },
      margin: { t: 20, r: 24, b: 50, l: 52 },
      x: { domain: [0, 80], ticks: [0, 20, 40, 60, 80], minor: 5, label: T("I<sub>L</sub> in mA", "I<sub>L</sub> in mA") },
      y: { domain: [0, 8], ticks: [0, 2, 4, 6, 8], minor: 0.5, label: T("U<sub>L</sub> in V", "U<sub>L</sub> in V") },
      draw: function (c) {
        var a = [], b = [], k, IK = st.Ub / st.R * 1e3;
        for (k = 0; k <= 320; k++) { // ohne Z-Diode, im sichtbaren Bereich
          var x = k / 4, u0 = st.Ub - st.R * x / 1e3;
          a.push(u0 >= 0 && u0 <= 8 ? [x, u0] : null);
        }
        c.path(a, { stroke: GREY, "stroke-width": 1.8, "stroke-dasharray": "3 5" });
        var bad = [];
        for (k = 0; k <= 320; k++) {
          var xl = k / 4; if (xl > IK) break;
          var u = out(xl / 1e3), over = u * Z.iz(u, UZ) > Z.PTOT;
          (over ? bad : b).push([xl, u]);
        }
        c.path(b, { class: "series", stroke: VIO, "stroke-width": 2.8 });
        c.path(bad, { class: "series", stroke: RED, "stroke-width": 3.4 });
        c.text(c.sx(79), c.sy(7.45), T("dotted: without Z-diode", "gepunktet: ohne Z-Diode"), { class: "series-label", "text-anchor": "end", "font-size": 12 });
        if (bad.length > 1) c.text(c.sx(1.5), c.sy(6.1), T("red: Z-diode overloaded", "rot: Z-Diode überlastet"), { class: "limit-label" });
        var uL = out(st.IL / 1e3), X = c.sx(Math.min(st.IL, IK)), Y = c.sy(uL);
        c.el("line", { x1: X, x2: X, y1: Y, y2: c.sy(0), class: "guide" }, c.gOver);
        c.el("line", { x1: c.sx(0), x2: X, y1: Y, y2: Y, class: "guide" }, c.gOver);
        c.el("circle", { cx: X, cy: Y, r: 7, fill: "#ffc400", stroke: VIO, "stroke-width": 3 }, c.gOver);
      }
    });

    function draw(iz, il) {
      var s = '<svg viewBox="0 0 560 280" role="img" aria-label="' + T("Circuit: voltage source -G1, series resistor -R2, Z-diode -R1 in parallel with the load -R3", "Schaltung: Spannungsquelle -G1, Vorwiderstand -R2, Z-Diode -R1 parallel zur Last -R3") + '">';
      s += S.wire("M100 116 V50 H470 V230 H100 V164 M310 50 V230");
      s += S.dot(310, 50) + S.dot(310, 230);
      s += S.source({ cx: 100, cy: 140, r: 24 });
      s += S.bmk({ x: 100, y: 140, gap: 34, name: "-G1", value: LT.num(st.Ub, 1) + " V" });
      s += S.resistor({ cx: 210, cy: 50, vertical: false, len: 64, wid: 22 });
      s += S.bmk({ x: 210, y: 50, side: "top", gap: 22, name: "-R2", value: idx("R", "V") + " = " + st.R + " Ω" });
      s += S.diode({ cx: 310, cy: 150, s: 38, dir: "up", zener: true, lead: 0, hl: iz > 0.0005 ? "#efe7fb" : null });
      s += S.bmk({ x: 310, y: 150, gap: 36, name: "-R1", value: "5V1" });
      s += S.resistor({ cx: 470, cy: 150, len: 60, wid: 22, fill: il > 0 ? "#fff6cf" : "#fff" });
      s += S.bmk({ x: 470, y: 150, gap: 20, name: "-R3", value: T("Load", "Last") });
      s += S.arrow({ x1: 172, y1: 110, x2: 172, y2: 170, label: idx("U", "G1"), lx: 184, ly: 146 });
      s += S.arrow({ x1: 184, y1: 80, x2: 236, y2: 80, label: idx("U", "RV"), lx: 210, ly: 104, anchor: "middle" });
      s += S.arrow({ x1: 258, y1: 50, x2: 288, y2: 50, color: S.colI }) + '<text x="270" y="36" text-anchor="middle" font-size="16" font-weight="700" fill="' + S.colI + '">' + idx("I", "RV") + "</text>";
      s += S.arrow({ x1: 310, y1: 68, x2: 310, y2: 104, color: S.colI }) + '<text x="322" y="94" font-size="16" font-weight="700" fill="' + S.colI + '">' + idx("I", "Z") + "</text>";
      s += S.arrow({ x1: 380, y1: 50, x2: 416, y2: 50, color: S.colI }) + '<text x="398" y="36" text-anchor="middle" font-size="16" font-weight="700" fill="' + S.colI + '">' + idx("I", "L") + "</text>";
      s += S.arrow({ x1: 504, y1: 120, x2: 504, y2: 180, label: idx("U", "L"), lx: 514, ly: 156 });
      box.innerHTML = s + "</svg>";
    }
    /** Stromaufteilung als Balken mit den Grenzen I_ZT und I_Z,max */
    function drawBars(iz, il) {
      var X = function (i) { return 60 + Math.min(i, 0.2) * 2350; };
      var ok = iz >= Z.IZT - 5e-5 && iz <= IZM;
      var s = '<svg viewBox="0 0 560 142" role="img" aria-label="' + T("Bars for Zener current and load current with limits", "Balken für Z-Strom und Laststrom mit Grenzen") + '">';
      s += '<rect x="' + X(Z.IZT) + '" y="24" width="' + (X(IZM) - X(Z.IZT)) + '" height="34" fill="#14873d" fill-opacity=".12"/>';
      s += '<rect x="60" y="31" width="' + (X(iz) - 60) + '" height="20" fill="' + (ok ? VIO : RED) + '"/><rect x="60" y="69" width="' + (X(il) - 60) + '" height="20" fill="#e0a100"/>';
      s += '<text x="48" y="47" text-anchor="end" font-size="15" font-weight="700" fill="' + INK + '">' + idx("I", "Z") + '</text><text x="48" y="85" text-anchor="end" font-size="15" font-weight="700" fill="' + INK + '">' + idx("I", "L") + "</text>";
      s += '<path d="M' + X(Z.IZT) + " 20 V62 M" + X(IZM) + ' 20 V62" stroke="' + INK + '" stroke-width="1.6" stroke-dasharray="4 3"/>';
      s += '<text x="' + X(Z.IZT) + '" y="14" font-size="12.5" font-weight="650" fill="' + INK + '" text-anchor="middle">' + idx("I", "ZT") + '</text><text x="' + X(IZM) + '" y="14" font-size="12.5" font-weight="650" fill="' + INK + '" text-anchor="middle">' + idx("I", "Z,max") + "</text>";
      s += '<path d="M60 24 V100 H530" fill="none" stroke="' + INK + '" stroke-width="1.6"/>';
      for (var m = 0; m <= 200; m += 50) s += '<line x1="' + X(m / 1e3) + '" x2="' + X(m / 1e3) + '" y1="100" y2="105" stroke="' + INK + '" stroke-width="1.6"/><text x="' + X(m / 1e3) + '" y="119" text-anchor="middle" font-size="12" fill="#4a5563">' + m + "</text>";
      s += '<text x="295" y="137" text-anchor="middle" font-size="12.5" font-weight="650" fill="' + INK + '">' + T("I in mA", "I in mA") + "</text>";
      bars.innerHTML = s + "</svg>";
    }
    function update() {
      chart.render();
      var il = Math.min(st.IL / 1e3, st.Ub / st.R), u = out(st.IL / 1e3), iz = Z.iz(u, UZ), P = u * iz;
      draw(iz, il); drawBars(iz, il);
      if (iz > IZM || P > Z.PTOT) LT.status(status, "bad", T("Z-diode overloaded", "Z-Diode überlastet"), T("The current I<sub>Z</sub> is above I<sub>Z,max</sub>. Increase the series resistor. The smaller the load current, the more current the Z-diode has to take over.", "Der Strom I<sub>Z</sub> liegt über I<sub>Z,max</sub>. Vorwiderstand vergrößern. Je kleiner der Laststrom, desto mehr Strom muss die Z-Diode übernehmen."));
      else if (iz < 0.0005) LT.status(status, "bad", T("Stabilisation has collapsed", "Stabilisierung zusammengebrochen"), T("The load takes the entire current, nothing is left for the Z-diode. It blocks and U<sub>L</sub> drops below U<sub>Z</sub>.", "Die Last nimmt den gesamten Strom auf, für die Z-Diode bleibt nichts übrig. Sie sperrt und U<sub>L</sub> sinkt unter U<sub>Z</sub>."));
      else if (iz < Z.IZT - 5e-5) LT.status(status, "warn", T("Too little Zener current", "Zu wenig Z-Strom"), T("I<sub>Z</sub> is below the test current I<sub>ZT</sub> = 5 mA. The voltage is no longer reliably stable.", "I<sub>Z</sub> liegt unter dem Prüfstrom I<sub>ZT</sub> = 5 mA. Die Spannung ist nicht mehr sicher stabil."));
      else LT.status(status, "ok", T("Voltage stabilised", "Spannung stabilisiert"), T("The current through the series resistor is divided between Z-diode and load. U<sub>L</sub> stays almost at U<sub>Z</sub>.", "Der Strom durch den Vorwiderstand teilt sich auf Z-Diode und Last auf. U<sub>L</sub> bleibt nahezu bei U<sub>Z</sub>."));
      if (values) values.innerHTML = rows([["U<sub>L</sub>", LT.num(u, 2) + " V"], ["I<sub>RV</sub>", LT.num((iz + il) * 1e3, 1) + " mA"], ["I<sub>Z</sub>", LT.num(iz * 1e3, 1) + " mA"], ["P<sub>Z</sub>", LT.num(P * 1e3, 0) + " mW"]]);
    }
    update();
  });
})();
