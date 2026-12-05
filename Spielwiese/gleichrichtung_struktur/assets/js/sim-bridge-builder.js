/* =========================================================================
   Simulation „Beide Halbwellen nutzen – selbst bauen“  ·  <div data-sim="bridge-builder">
   Vier Felder in einer Raute zwischen Trafo und LED. Antippen schaltet weiter:
   leer → Diode → Diode andersherum → Draht → leer.
   Bewertet je Halbwelle: Licht, kein Strom, Kurzschluss, LED in Sperrrichtung.
   Erst wenn beide Halbwellen die LED in derselben Richtung durchfließen, nennt die
   Simulation den Namen (Brückengleichrichter, B2U) – die Schaltung steht vorher nirgends.
   Modell wie sim-rectifier.js: Trafo 12 V~ / 50 Hz mit 33 Ω, U_F ≈ 0,7 V, LED-Schwelle 2,75 V.
   ========================================================================= */
(function () {
  "use strict";
  function init(host) {
    var S = SIM.shell(host, "scope");
    var t = SITE.t;
    var N = { T: [175, 58], B: [175, 162], L: [122, 110], R: [228, 110] };
    // a/b = Endpunkte. Zustand 1 = Diode mit Anode an b (beim ersten Antippen bewusst die falsche Richtung),
    // 2 = Anode an a (so leitet sie in der Brücke richtig), 3 = Draht, 0 = leer
    var SLOTS = [
      { a: "T", b: "R", lab: [214, 76], num: [207, 82] },
      { a: "B", b: "R", lab: [214, 156], num: [207, 144] },
      { a: "L", b: "T", lab: [136, 66], num: [143, 82] },
      { a: "L", b: "B", lab: [136, 164], num: [143, 144] }
    ];
    var st = { s: [0, 0, 0, 0], tCur: 0, playing: !SIM.reduced };
    var UHAT = 12 * Math.SQRT2, F = 50, Z = 33, ULED = 2.75, RLED = 0.6, UD = 0.7, WIN = 0.04;

    /* ---------- Auswertung ---------- */
    function slotOf(x, y) {
      for (var k = 0; k < 4; k++) { var s = SLOTS[k]; if ((s.a === x && s.b === y) || (s.a === y && s.b === x)) return k; }
      return -1;
    }
    function can(x, y) {
      var k = slotOf(x, y); if (k < 0) return false;
      var s = st.s[k], sl = SLOTS[k];
      if (s === 0) return false;
      if (s === 3) return true;
      return s === 2 ? (sl.a === x && sl.b === y) : (sl.b === x && sl.a === y);
    }
    function isDiode(k) { return st.s[k] === 1 || st.s[k] === 2; }
    function half(H, Lo) {                       // H = Pol mit dem höheren Potenzial
      if (can(H, "R") && can("R", Lo)) return { kind: "short", slots: [slotOf(H, "R"), slotOf("R", Lo)] };
      if (can(H, "L") && can("L", Lo)) return { kind: "short", slots: [slotOf(H, "L"), slotOf("L", Lo)] };
      if (can(H, "R") && can("L", Lo)) {
        var sl = [slotOf(H, "R"), slotOf("L", Lo)];
        return { kind: "light", slots: sl, n: sl.filter(isDiode).length };
      }
      if (can(H, "L") && can("R", Lo)) return { kind: "reverse", slots: [slotOf(H, "L"), slotOf("R", Lo)] };
      return { kind: "none", slots: [] };
    }
    var P, Nh;                                    // positive / negative Halbwelle
    function evalAll() { P = half("T", "B"); Nh = half("B", "T"); }
    function e(tt) { return UHAT * Math.sin(2 * Math.PI * F * tt); }
    function hw(tt) { return e(tt) >= 0 ? P : Nh; }
    function iLed(tt) {
      var h = hw(tt); if (h.kind !== "light") return 0;
      return Math.max(0, (Math.abs(e(tt)) - ULED - h.n * UD) / (Z + RLED));
    }
    function uLed(tt) {
      var h = hw(tt), m = Math.abs(e(tt));
      if (h.kind === "reverse") return -m;
      if (h.kind !== "light") return 0;
      var i = iLed(tt);
      return i > 0 ? ULED + RLED * i : SIM.clamp(m - h.n * 0.55, 0, ULED);
    }
    function light(tt) { return Math.min(1, iLed(tt) / 0.42); }
    function uIn(tt) {                             // Trafo-Klemmen: bei Kurzschluss bricht die Spannung zusammen
      var h = hw(tt), v = e(tt);
      if (h.kind !== "short") return v;
      var n = h.slots.filter(isDiode).length * UD;
      return Math.sign(v) * Math.min(Math.abs(v), n + 0.3);
    }

    /* ---------- Bedienung ---------- */
    var bar = document.createElement("div");
    bar.className = "builder__bar";
    S.body.appendChild(bar);
    var hint = document.createElement("p"); hint.className = "builder__hint";
    var count = document.createElement("span"); count.className = "readout";
    var reset = document.createElement("button"); reset.type = "button"; reset.className = "btn btn--small btn--ghost";
    bar.appendChild(hint); bar.appendChild(count); bar.appendChild(reset);
    reset.addEventListener("click", function () { st.s = [0, 0, 0, 0]; drawCircuit(); update(); });

    var row = document.createElement("div");
    row.className = "sim__row";
    S.body.appendChild(row);
    var left = document.createElement("div"), right = document.createElement("div");
    left.className = "screens";
    row.appendChild(left); row.appendChild(right);
    var scIn = SIM.scope(left), sc = SIM.scope(left);
    var circuitHost = document.createElement("div");
    right.appendChild(circuitHost);
    var C = null;

    var STATE_TXT = [
      { en: "empty", de: "leer" }, { en: "diode", de: "Diode" }, { en: "diode, reversed", de: "Diode andersherum" }, { en: "wire", de: "Draht" }
    ];
    function drawCircuit() {
      circuitHost.innerHTML = "";
      C = SIM.circuit(circuitHost, 360, 230, { en: "Circuit: four fields between transformer and LED", de: "Schaltplan: vier Felder zwischen Trafo und LED" });
      C.source(55, 110, 22, "~", "src");
      C.wire([[55, 88], [55, 32], [175, 32], N.T], "top");
      C.wire([[55, 132], [55, 192], [175, 192], N.B], "bot");
      C.wire([N.R, [262, 110], [262, 62], [325, 62], [325, 82]], "plus");
      C.diode(325, 82, 325, 138, "led", true);
      C.wire([[325, 138], [325, 214], [95, 214], [95, 110], N.L], "minus");
      SLOTS.forEach(function (sl, k) {
        var A = N[sl.a], B = N[sl.b], s = st.s[k], seg = "s" + k;
        if (s === 2) C.diode(A[0], A[1], B[0], B[1], seg);
        else if (s === 1) C.diode(B[0], B[1], A[0], A[1], seg);
        else if (s === 3) C.wire([A, B], seg);
        else {
          var g = C.g(seg);
          SIM.el("line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "#9aa3a0", "stroke-width": 2, "stroke-dasharray": "4 5", class: "w" }, g);
        }
        if (s === 1 || s === 2) C.text(sl.lab[0], sl.lab[1], "-R" + (k + 1), { anchor: k > 1 ? "end" : "start" });
        // Tippfläche (groß genug fürs iPad) mit Kennziffer
        var hit = SIM.el("g", { class: "slot", role: "button", tabindex: "0", "data-k": k }, C.svg);
        SIM.el("line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "#000", "stroke-opacity": 0, "stroke-width": 30, "pointer-events": "stroke" }, hit);
        var mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
        if (s === 0) {
          SIM.el("circle", { cx: mx, cy: my, r: 11, fill: "#fbf8f1", stroke: "#e2552b", "stroke-width": 2, "stroke-dasharray": "3 3", class: "slot__ring" }, hit);
          var plus = SIM.el("text", { x: mx, y: my + 5, "text-anchor": "middle", "font-family": "Fira Code, monospace", "font-size": 15, "font-weight": 700, fill: "#e2552b" }, hit);
          plus.textContent = "+";
        }
        var lab = { en: "Field " + (k + 1) + ": " + STATE_TXT[s].en + " – tap to change", de: "Feld " + (k + 1) + ": " + STATE_TXT[s].de + " – antippen zum Wechseln" };
        hit.setAttribute("aria-label", t(lab));
        var tt = SIM.el("title", null, hit); tt.textContent = t(lab);
        function next() { st.s[k] = (st.s[k] + 1) % 4; drawCircuit(); update(); var f = C.svg.querySelector('.slot[data-k="' + k + '"]'); if (f) f.focus(); }
        hit.addEventListener("click", next);
        hit.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); next(); } });
      });
      [N.T, N.B, N.L, N.R].forEach(function (p) { C.dot(p[0], p[1]); });
      C.text(23, 114, "-G1", { anchor: "end" });
      C.text(307, 114, "-E1", { anchor: "end" });
      C.text(335, 78, "CH1", { size: 12, color: "#a93c17", bold: true });
      C.text(320, 172, "GND", { size: 12, color: "#a93c17", bold: true });
      SIM.el("path", { d: "M325 146h9 v4 M329 150h10 M331 153h6 M333 156h2", stroke: "#a93c17", "stroke-width": 1.6, fill: "none" }, C.svg);
    }

    /* ---------- Oszi + Rückmeldung ---------- */
    var status = SIM.status();
    S.body.appendChild(status.el);
    S.foot.hidden = false;
    function foot() {
      S.foot.innerHTML = "<p>" + t({
        en: "Simplified model: transformer 12 V~ / 50 Hz, silicon diodes U<sub>F</sub> ≈ 0.7 V, LED threshold ≈ 2.75 V. The LED only lets current through from top to bottom. One probe: tip at LED plus, ground clip at LED minus.",
        de: "Vereinfachtes Modell: Trafo 12 V~ / 50 Hz, Siliziumdioden U<sub>F</sub> ≈ 0,7 V, LED-Schwelle ≈ 2,75 V. Die LED lässt Strom nur von oben nach unten durch. Ein Tastkopf: Spitze an LED-Plus, Masseklemme an LED-Minus."
      }) + "</p>";
    }
    foot(); SIM.onLang(foot);

    var HALF = { pos: { en: "positive half-wave", de: "positiven Halbwelle" }, neg: { en: "negative half-wave", de: "negativen Halbwelle" } };
    function update() {
      evalAll();
      var nD = st.s.filter(function (s) { return s === 1 || s === 2; }).length;
      hint.innerHTML = t({ en: "Tap a field: <b>diode</b> → <b>diode reversed</b> → <b>wire</b> → <b>empty</b>.", de: "Feld antippen: <b>Diode</b> → <b>Diode andersherum</b> → <b>Draht</b> → <b>leer</b>." });
      count.innerHTML = t({ en: "diodes used", de: "Dioden verbaut" }) + ": <b>" + nD + "</b>";
      reset.textContent = t({ en: "Clear all", de: "Alles leeren" });
      var rev = P.kind === "reverse" || Nh.kind === "reverse";
      scIn.draw({
        t0: 0, t1: WIN, xStep: 0.005, yMin: -20, yMax: 20, yStep: 10, ratio: 0.26, minH: 130, maxH: 180,
        traces: [{ fn: uIn, color: "#4fd1c5", width: 2 }],
        legend: [{ color: "#4fd1c5", text: { en: "input voltage (transformer 12 V~)", de: "Eingangsspannung (Trafo 12 V~)" } }],
        aria: { en: "Scope: input voltage of the transformer", de: "Oszi: Eingangsspannung des Trafos" }
      });
      sc.draw({
        t0: 0, t1: WIN, xStep: 0.005, yMin: rev ? -20 : -2, yMax: rev ? 5 : 4, yStep: rev ? 5 : 1, ratio: 0.42, minH: 190, maxH: 270,
        traces: [{ fn: uLed, color: "#ffd43b", width: 2.4 }],
        hlines: rev ? [{ v: -5, color: "#ff6b6b", dash: "5 4", below: true, label: { en: "LED max. −5 V (datasheet)", de: "LED max. −5 V (Datenblatt)" } }] : [],
        legend: [{ color: "#ffd43b", text: { en: "CH1 voltage at the LED", de: "CH1 Spannung an der LED" } }],
        light: light,
        aria: { en: "Scope: voltage at the LED and light pulses", de: "Oszi: Spannung an der LED und Lichtpulse" }
      });
      var which = function (h) { return h === P ? HALF.pos : HALF.neg; };
      var bad = P.kind === "short" ? P : Nh.kind === "short" ? Nh : null;
      var revH = P.kind === "reverse" ? P : Nh.kind === "reverse" ? Nh : null;
      if (st.s.every(function (s) { return s === 0; })) {
        status.set("", t({ en: "Nothing built in yet. Tap the fields in the diamond and fit diodes or wires.", de: "Noch nichts eingebaut. Tippe auf die Felder in der Raute und setz Dioden oder Drähte ein." }));
      } else if (bad) {
        status.set("bad", "<strong>" + t({ en: "Short circuit", de: "Kurzschluss" }) + "</strong> " + t({ en: "in the " + which(bad).en + ": the current flows past the LED straight from pole to pole. The transformer gets hot, the fuse blows. Which part lets current through here although it should block?", de: "in der " + which(bad).de + ": Der Strom fließt an der LED vorbei direkt von Pol zu Pol. Der Trafo wird heiß, die Sicherung fliegt. Welches Teil lässt hier Strom durch, obwohl es sperren sollte?" }));
      } else if (revH) {
        status.set("bad", "<strong>" + t({ en: "LED in reverse", de: "LED in Sperrrichtung" }) + "</strong> " + t({ en: "in the " + which(revH).en + ": it gets the full voltage of about 17 V – far more than the 5 V from the datasheet. The LED would be dead.", de: "in der " + which(revH).de + ": Sie bekommt die volle Spannung von etwa 17 V ab – viel mehr als die 5 V aus dem Datenblatt. Die LED wäre hinüber." }));
      } else if (P.kind === "light" && Nh.kind === "light") {
        var n = Math.max(P.n, Nh.n);
        status.set("ok", "<strong>" + t({ en: "Done!", de: "Geschafft!" }) + "</strong> " + t({
          en: "In both half-waves current flows through the LED – always from top to bottom. That’s a <strong>bridge rectifier (B2U)</strong>, also called a Graetz bridge. Count along: in each half-wave " + n + " diodes conduct (loss " + n + " · U<sub>F</sub>), and the LED gets two pulses per period.",
          de: "In beiden Halbwellen fließt Strom durch die LED – immer von oben nach unten. Das ist ein <strong>Brückengleichrichter (B2U)</strong>, auch Graetz-Brücke genannt. Zähl nach: In jeder Halbwelle leiten " + n + " Dioden (Verlust " + n + " · U<sub>F</sub>), und die LED bekommt zwei Pulse pro Periode."
        }));
      } else if (P.kind === "light" || Nh.kind === "light") {
        var on = P.kind === "light" ? P : Nh;
        status.set("", t({ en: "Only the " + which(on).en + " gets through the LED – like a half-wave rectifier. In the other half-wave it stays dark: the lamp flickers. How can the other half-wave also get through the LED – in the same direction?", de: "Nur in der " + which(on).de + " fließt Strom durch die LED – wie beim Einweggleichrichter. In der anderen Halbwelle bleibt es dunkel: Die Lampe flackert. Wie kommt auch die andere Halbwelle durch die LED – in derselben Richtung?" }));
      } else {
        status.set("", t({ en: "No current through the LED yet. Is there a way from the transformer through the LED (top to bottom) and back?", de: "Noch fließt kein Strom durch die LED. Gibt es einen Weg vom Trafo durch die LED (von oben nach unten) und wieder zurück?" }));
      }
    }

    /* ---------- Zeitlupe: Strompfad im Schaltplan ---------- */
    var visible = true, last = performance.now();
    if (window.IntersectionObserver) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(host);
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (visible && C) {
        if (st.playing) st.tCur = (st.tCur + dt * WIN / 5) % WIN;
        sc.cursor(st.tCur); scIn.cursor(st.tCur);
        var pos = e(st.tCur) >= 0, h = pos ? P : Nh, segs = [];
        var srcSeg = pos ? ["src", "top", "bot"] : ["src", "bot", "top"];
        if (h.kind === "light" && iLed(st.tCur) > 0) segs = srcSeg.concat(["plus", "led", "minus"], h.slots.map(function (k) { return "s" + k; }));
        C.highlight(segs);
        Array.prototype.forEach.call(C.svg.querySelectorAll("[data-seg]"), function (g) {
          var id = g.getAttribute("data-seg");
          g.classList.toggle("short", h.kind === "short" && h.slots.indexOf(+id.slice(1)) > -1 && id.charAt(0) === "s");
        });
        var led = C.svg.querySelector('[data-seg="led"]'); if (led) led.classList.toggle("lit", light(st.tCur) > 0.05);
      }
      requestAnimationFrame(frame);
    }

    drawCircuit();
    update();
    SIM.onLang(function () { drawCircuit(); update(); });
    requestAnimationFrame(frame);
  }
  function boot() { document.querySelectorAll('[data-sim="bridge-builder"]').forEach(init); }
  if (document.readyState === "loading") document.addEventListener("siteready", boot); else boot();
})();
