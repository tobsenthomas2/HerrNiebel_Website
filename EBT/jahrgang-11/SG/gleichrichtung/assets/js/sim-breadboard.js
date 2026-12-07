/* =========================================================================
   Steckbrett-Röntgenblick  ·  <div data-sim="breadboard">
   Leeres Steckbrett: „Innen zeigen“ blendet die Kontaktstreifen ein.
   Ein Loch antippen → alle damit verbundenen Löcher leuchten; ein zweites
   Loch antippen → verbunden oder nicht? Dazu fünf Beispiele mit einem
   neutralen Bauteil (Widerstand) – bewusst keine Gleichrichter-Schaltung.
   ========================================================================= */
(function () {
  "use strict";
  var COLS = 30, P = 20, X0 = 46, ROWS = "abcdefghij";
  var Y_RT_M = 26, Y_RT_P = 46, Y_A = 82, GAP = 30;
  function x(c) { return X0 + (c - 1) * P; }
  function y(r) { var i = ROWS.indexOf(r); return Y_A + i * P + (i >= 5 ? GAP : 0); }   // a–e oben, f–j nach dem Graben
  var Y_RB_M = y("j") + 36, Y_RB_P = Y_RB_M + P;
  var W = x(COLS) + 46, H = Y_RB_P + 26;
  var RAILS = { rtm: Y_RT_M, rtp: Y_RT_P, rbm: Y_RB_M, rbp: Y_RB_P };
  var RAILCOL = { rtm: "#2f6fd0", rtp: "#c0362c", rbm: "#2f6fd0", rbp: "#c0362c" };

  function stripOf(h) {               // h = {c, r} oder {c, rail}
    if (h.rail) return h.rail;
    return (ROWS.indexOf(h.r) < 5 ? "u" : "l") + h.c;
  }
  function holesOf(strip) {
    var out = [];
    if (RAILS[strip] != null) { for (var c = 1; c <= COLS; c++) if (c % 6) out.push({ c: c, rail: strip }); return out; }
    var up = strip[0] === "u", c0 = +strip.slice(1);
    (up ? "abcde" : "fghij").split("").forEach(function (r) { out.push({ c: c0, r: r }); });
    return out;
  }
  function pos(h) { return { x: x(h.c), y: h.rail ? RAILS[h.rail] : y(h.r) }; }
  function name(h) {
    if (h.rail) return SITE.t({ en: (h.rail[1] === "t" ? "top " : "bottom ") + (h.rail[2] === "p" ? "+ rail" : "− rail"),
                                de: (h.rail[2] === "p" ? "Plus-Schiene " : "Minus-Schiene ") + (h.rail[1] === "t" ? "oben" : "unten") });
    return h.r + h.c;
  }

  function init(host) {
    var S = SIM.shell(host, "led");
    var st = { show: false, sel: [], ex: "free" };

    var controls = document.createElement("div");
    controls.className = "controls";
    S.body.appendChild(controls);
    var xray = document.createElement("button");
    xray.type = "button"; xray.className = "btn btn--ghost btn--small";
    xray.addEventListener("click", function () { st.show = !st.show; draw(); });
    controls.appendChild(xray);
    var EX = [
      { id: "free", en: "Try it", de: "Selbst testen" },
      { id: "ok", en: "Plugged in right", de: "Richtig gesteckt" },
      { id: "short", en: "Short-circuited", de: "Kurzgeschlossen" },
      { id: "gap", en: "Across the gap", de: "Über den Graben" },
      { id: "rail", en: "Rails", de: "Schienen" },
      { id: "probe", en: "Measuring", de: "Messen" }
    ];
    var seg = SIM.seg({ en: "Example", de: "Beispiel" }, EX, "free", function (id) { st.ex = id; st.sel = []; draw(); });
    controls.appendChild(seg.el);

    var wrap = document.createElement("div");
    wrap.style.cssText = "overflow-x:auto;-webkit-overflow-scrolling:touch";
    S.body.appendChild(wrap);
    var svg = SIM.el("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", role: "img", style: "display:block;min-width:560px;touch-action:manipulation" }, wrap);
    var status = SIM.status();
    S.body.appendChild(status.el);

    // --- statische Teile: Brett, Schienenlinien, Beschriftung
    SIM.el("rect", { x: 4, y: 6, width: W - 8, height: H - 10, rx: 12, fill: "#fbf8f1", stroke: "#d6cab5", "stroke-width": 2 }, svg);
    SIM.el("rect", { x: 14, y: (y("e") + y("f")) / 2 - 5, width: W - 28, height: 10, rx: 3, fill: "#ebe3d4" }, svg);
    Object.keys(RAILS).forEach(function (k) {
      var off = (k === "rtm") ? -11 : (k === "rtp") ? 11 : (k === "rbm") ? -11 : 11;
      SIM.el("line", { x1: x(1) - 8, x2: x(COLS) + 8, y1: RAILS[k] + off, y2: RAILS[k] + off, stroke: RAILCOL[k], "stroke-width": 2 }, svg);
      var t1 = SIM.el("text", { x: 22, y: RAILS[k] + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: RAILCOL[k], "font-family": "Fira Code, monospace" }, svg);
      t1.textContent = k[2] === "p" ? "+" : "−";
      var t2 = SIM.el("text", { x: W - 22, y: RAILS[k] + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: RAILCOL[k], "font-family": "Fira Code, monospace" }, svg);
      t2.textContent = k[2] === "p" ? "+" : "−";
    });
    ROWS.split("").forEach(function (r) {
      [24, W - 24].forEach(function (xx) {
        var t = SIM.el("text", { x: xx, y: y(r) + 4, "text-anchor": "middle", "font-size": 10, fill: "#69746d", "font-family": "Fira Code, monospace" }, svg);
        t.textContent = r;
      });
    });
    [1, 5, 10, 15, 20, 25, 30].forEach(function (c) {
      [Y_A - 16, y("j") + 20].forEach(function (yy) {
        var t = SIM.el("text", { x: x(c), y: yy, "text-anchor": "middle", "font-size": 10, fill: "#69746d", "font-family": "Fira Code, monospace" }, svg);
        t.textContent = c;
      });
    });

    var gStrips = SIM.el("g", {}, svg);       // Kontaktstreifen (Röntgenblick)
    var gHoles = SIM.el("g", {}, svg);
    var gParts = SIM.el("g", { "pointer-events": "none" }, svg);

    // Löcher mit großer Tippfläche
    var holeEls = {};
    function addHole(h) {
      var p = pos(h), key = h.rail ? h.rail + h.c : h.r + h.c;
      var g = SIM.el("g", { style: "cursor:pointer" }, gHoles);
      SIM.el("rect", { x: p.x - P / 2, y: p.y - P / 2, width: P, height: P, fill: "transparent" }, g);
      var sq = SIM.el("rect", { x: p.x - 3.5, y: p.y - 3.5, width: 7, height: 7, rx: 1.3, fill: "#4a4a4a" }, g);
      g.addEventListener("click", function () { tap(h); });
      holeEls[key] = { h: h, sq: sq };
    }
    for (var c = 1; c <= COLS; c++) {
      ROWS.split("").forEach(function (r) { addHole({ c: c, r: r }); });
      if (c % 6) Object.keys(RAILS).forEach(function (k) { addHole({ c: c, rail: k }); });
    }

    function stripRect(strip, fill, op) {
      var hs = holesOf(strip), a = pos(hs[0]), b = pos(hs[hs.length - 1]);
      var horiz = RAILS[strip] != null;
      SIM.el("rect", horiz
        ? { x: a.x - 9, y: a.y - 6, width: b.x - a.x + 18, height: 12, rx: 6, fill: fill, "fill-opacity": op }
        : { x: a.x - 6, y: a.y - 9, width: 12, height: b.y - a.y + 18, rx: 6, fill: fill, "fill-opacity": op }, gStrips);
    }

    // --- neutrale Bauteile
    function resistor(h1, h2) {
      var a = pos(h1), b = pos(h2), L = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      var g = SIM.el("g", { transform: "translate(" + (a.x + b.x) / 2 + "," + (a.y + b.y) / 2 + ") rotate(" + ang + ")" }, gParts);
      SIM.el("line", { x1: -L / 2, x2: L / 2, y1: 0, y2: 0, stroke: "#9a9a9a", "stroke-width": 2.4 }, g);
      var bl = Math.min(34, L - 10);
      SIM.el("rect", { x: -bl / 2, y: -6.5, width: bl, height: 13, rx: 5, fill: "#e3cfa0", stroke: "#b9a273" }, g);
      ["#7a4a1f", "#111", "#c0362c"].forEach(function (col, i) { SIM.el("rect", { x: -bl / 2 + 6 + i * 6, y: -6.5, width: 3, height: 13, fill: col }, g); });
      [a, b].forEach(function (p) { SIM.el("rect", { x: p.x - 4.5, y: p.y - 4.5, width: 9, height: 9, rx: 1.5, fill: "#8f8f8f", stroke: "#333" }, gParts); });
    }
    function jumper(h1, h2, col, dashed) {
      var a = pos(h1), b = pos(h2);
      SIM.el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: col, "stroke-width": 4, "stroke-linecap": "round", "stroke-dasharray": dashed ? "5 5" : null }, gParts);
      if (!dashed) [a, b].forEach(function (p) { SIM.el("rect", { x: p.x - 4.5, y: p.y - 4.5, width: 9, height: 9, rx: 1.5, fill: "#3b3b3b" }, gParts); });
    }
    function tip(h, kind) {
      var p = pos(h), up = p.y - 34;
      SIM.el("line", { x1: p.x, y1: p.y, x2: p.x, y2: up + 14, stroke: kind === "probe" ? "#a9a9a9" : "#1f1f1f", "stroke-width": 2.5 }, gParts);
      if (kind === "probe") {
        SIM.el("rect", { x: p.x - 6, y: up - 14, width: 12, height: 28, rx: 4, fill: "#3f4a57" }, gParts);
        SIM.el("rect", { x: p.x - 6, y: up + 8, width: 12, height: 5, rx: 2, fill: "#ffd43b" }, gParts);
      } else {
        SIM.el("path", { d: "M" + (p.x - 7) + "," + (up - 14) + " h14 l-2,24 l-4,6 h-2 l-4,-6 z", fill: "#1f1f1f" }, gParts);
      }
      var t = SIM.el("text", { x: kind === "probe" ? p.x - 10 : p.x + 10, y: up - 2, "text-anchor": kind === "probe" ? "end" : "start", "font-size": 11, "font-weight": 700, fill: kind === "probe" ? "#3f4a57" : "#1f1f1f", "font-family": "Inter, sans-serif", stroke: "#fbf8f1", "stroke-width": 3, "paint-order": "stroke" }, gParts);
      t.textContent = kind === "probe" ? SITE.t({ en: "Probe", de: "Tastkopf" }) : SITE.t({ en: "Ground clip", de: "Masseklemme" });
    }

    var A = "#e2552b", B = "#2f5d4c";
    var EXAMPLES = {
      ok: {
        parts: function () { resistor({ c: 6, r: "c" }, { c: 10, r: "c" }); },
        strips: [["u6", A], ["u10", B]],
        msg: ["ok", { en: "Right: each leg sits in its own five-hole column. The current has to go through the part.", de: "Richtig: Jedes Bein steckt in einer eigenen Fünferreihe. Der Strom muss durch das Bauteil." }]
      },
      short: {
        parts: function () { resistor({ c: 8, r: "a" }, { c: 8, r: "d" }); },
        strips: [["u8", "#c0362c"]],
        msg: ["bad", { en: "Short-circuited: both legs are in the same five-hole column. The current takes the metal strip underneath – right past the part. Happens when you plug a part in lengthwise instead of across.", de: "Kurzgeschlossen: Beide Beine stecken in derselben Fünferreihe. Der Strom nimmt den Metallstreifen darunter – am Bauteil vorbei. Passiert, wenn man ein Bauteil längs statt quer steckt." }]
      },
      gap: {
        parts: function () { resistor({ c: 12, r: "c" }, { c: 16, r: "c" }); resistor({ c: 16, r: "h" }, { c: 20, r: "h" }); jumper({ c: 16, r: "e" }, { c: 16, r: "f" }, "#2e9a4a", true); },
        strips: [["u16", A], ["l16", B]],
        msg: ["warn", { en: "Not connected: the gap in the middle separates the top (a–e) from the bottom (f–j). To get across you need a jumper wire (dashed) – or a part that bridges the gap itself.", de: "Nicht verbunden: Der Graben in der Mitte trennt oben (a–e) und unten (f–j). Hinüber geht’s nur mit einer Drahtbrücke (gestrichelt) – oder mit einem Bauteil, das selbst über den Graben reicht." }]
      },
      rail: {
        parts: function () { jumper({ c: 4, r: "a" }, { c: 4, rail: "rtp" }, "#c0362c"); jumper({ c: 25, r: "a" }, { c: 25, rail: "rtp" }, "#c0362c"); },
        strips: [["rtp", "#c0362c"]],
        msg: ["", { en: "The long rails run horizontally – the whole + rail is one conductor, the − rail too. That’s why plus and minus go there. On some long breadboards the rail is split in the middle (look for a gap in the red/blue line). If in doubt: check continuity with the multimeter.", de: "Die langen Schienen laufen waagrecht durch – die ganze Plus-Schiene ist ein Leiter, die Minus-Schiene auch. Deshalb kommen Plus und Minus dorthin. Bei manchen langen Steckbrettern ist die Schiene in der Mitte geteilt (Lücke in der roten/blauen Linie). Im Zweifel: Durchgang mit dem Multimeter prüfen." }]
      },
      probe: {
        parts: function () { resistor({ c: 6, r: "c" }, { c: 10, r: "c" }); tip({ c: 6, r: "a" }, "probe"); tip({ c: 10, r: "a" }, "clip"); },
        strips: [["u6", A], ["u10", B]],
        msg: ["", { en: "Measuring: probe in one column, ground clip in the other – you measure the voltage across the part in between. For the voltage across a load: ground clip at its minus, probe at its plus.", de: "Messen: Tastkopf in die eine Fünferreihe, Masseklemme in die andere – dann misst du die Spannung am Bauteil dazwischen. Für die Spannung an einer Last: Masseklemme an ihr Minus, Tastkopf an ihr Plus." }]
      }
    };

    function tap(h) {
      if (st.sel.length >= 2) st.sel = [];
      st.sel.push(h);
      draw();
    }

    function draw() {
      xray.textContent = st.show ? SITE.t({ en: "🙈 Hide inside", de: "🙈 Innen ausblenden" }) : SITE.t({ en: "🔍 Show inside", de: "🔍 Innen zeigen" });
      xray.setAttribute("aria-pressed", String(st.show));
      while (gStrips.firstChild) gStrips.removeChild(gStrips.firstChild);
      while (gParts.firstChild) gParts.removeChild(gParts.firstChild);
      Object.keys(holeEls).forEach(function (k) { holeEls[k].sq.setAttribute("fill", "#4a4a4a"); });
      if (st.show) {
        for (var c = 1; c <= COLS; c++) { stripRect("u" + c, "#b08a3e", 0.28); stripRect("l" + c, "#b08a3e", 0.28); }
        Object.keys(RAILS).forEach(function (k) { stripRect(k, RAILCOL[k], 0.2); });
      }
      var ex = EXAMPLES[st.ex];
      if (ex && !st.sel.length) ex.strips.forEach(function (s) { stripRect(s[0], s[1], 0.45); });
      if (ex) ex.parts();
      // Auswahl hervorheben
      var cols = [A, B];
      st.sel.forEach(function (h, i) {
        stripRect(stripOf(h), cols[i], 0.45);
        holesOf(stripOf(h)).forEach(function (hh) { var k = hh.rail ? hh.rail + hh.c : hh.r + hh.c; if (holeEls[k]) holeEls[k].sq.setAttribute("fill", cols[i]); });
        var p = pos(h); SIM.el("circle", { cx: p.x, cy: p.y, r: 8, fill: "none", stroke: cols[i], "stroke-width": 2.5 }, gParts);
      });
      // Status
      if (st.sel.length === 1) {
        var n = holesOf(stripOf(st.sel[0])).length;
        status.set("", SITE.t({ en: "Hole " + name(st.sel[0]) + ": connected to all " + n + " highlighted holes. Now tap a second hole.",
                                de: "Loch " + name(st.sel[0]) + ": verbunden mit allen " + n + " markierten Löchern. Jetzt ein zweites Loch antippen." }));
      } else if (st.sel.length === 2) {
        var same = stripOf(st.sel[0]) === stripOf(st.sel[1]);
        status.set(same ? "ok" : "warn", same
          ? SITE.t({ en: name(st.sel[0]) + " and " + name(st.sel[1]) + " are connected – same strip.", de: name(st.sel[0]) + " und " + name(st.sel[1]) + " sind verbunden – derselbe Streifen." })
          : SITE.t({ en: name(st.sel[0]) + " and " + name(st.sel[1]) + " are not connected. A part between them works – a wire would be needed to connect them.", de: name(st.sel[0]) + " und " + name(st.sel[1]) + " sind nicht verbunden. Ein Bauteil dazwischen funktioniert – verbinden würde erst ein Draht." }));
      } else if (ex) {
        status.set(ex.msg[0], SITE.t(ex.msg[1]));
      } else {
        status.set("", SITE.t({ en: "Tap any hole – everything connected to it lights up. Tap a second hole to check whether they are connected.", de: "Tipp auf ein Loch – alles, was innen damit verbunden ist, leuchtet. Tipp ein zweites Loch an: verbunden oder nicht?" }));
      }
    }
    draw(); SIM.onLang(draw);
  }
  function boot() { document.querySelectorAll('[data-sim="breadboard"]').forEach(init); }
  if (document.readyState === "loading") document.addEventListener("siteready", boot); else boot();
})();
