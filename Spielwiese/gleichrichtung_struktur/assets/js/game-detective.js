/* =========================================================================
   WATT AUF ACHSE – Spiel „Oszi-Detektiv“ (Profi-Ecke, experte.html)
   Ein Oszi-Bild, mehrere Antworten: Schaltung oder Fehler erkennen.
   Woche 1: 5 Runden zum Einweggleichrichter.
   Ab Woche 2: 8 Runden = 6 aus Brücke/Elko/B6U + 2 aus Woche 1, gemischt.
   Kein Speicher im Browser: Der Punktestand lebt nur, solange die Seite offen ist.
   Platzhalter: <div data-sim="detective" data-title-en="…" data-title-de="…" …>
   ========================================================================= */
(function () {
  "use strict";
  var host = document.querySelector('[data-sim="detective"]');
  if (!host || !window.SIM || !window.SITE) return;
  var both = SITE.both, PI2 = Math.PI * 2;

  /* ---------- Signale ---------- */
  function sine(u, f) { return function (t) { return u * Math.sin(PI2 * f * t); }; }
  // Brücke bzw. Einweg mit Ladeelko: konstanter Laststrom → Spannung fällt mit I/C (V/s)
  function withCap(rect, f, slope, t1) {
    var dt = 2e-5, start = -3 / f, v = 0, arr = [];
    for (var t = start; t <= t1 + dt; t += dt) { v = Math.max(rect(t), v - slope * dt); arr.push(v); }
    return function (t) { var k = Math.round((t - start) / dt); return arr[Math.max(0, Math.min(arr.length - 1, k))]; };
  }
  function lbl(en, de) { return { en: en, de: de }; }

  var s50 = sine(10, 50), s6 = sine(6, 50), s25 = sine(8, 25), s22 = sine(6, 22);
  var UL = 27, UP = UL / Math.sqrt(3);                 // B6U: Leiter-Scheitelwert 27 V
  function b6u(t) {
    var a = UP * Math.sin(PI2 * 50 * t), b = UP * Math.sin(PI2 * 50 * t - PI2 / 3), c = UP * Math.sin(PI2 * 50 * t + PI2 / 3);
    return Math.max(a, b, c) - Math.min(a, b, c) - 1.4;
  }
  var Y12 = { yMin: -12, yMax: 12, yStep: 4 }, T40 = { t0: 0, t1: 0.04, xStep: 0.005 };
  function spec(base, extra) { var o = {}, k; for (k in T40) o[k] = T40[k]; for (k in base) o[k] = base[k]; for (k in extra) o[k] = extra[k]; return o; }

  /* ---------- Runden ----------
     q = Frage, o = Antworten (die erste ist richtig, die Reihenfolge wird gemischt), x = Erklärung */
  var ROUNDS = [
    { w: 1, id: "e1u",
      s: spec(Y12, { traces: [{ fn: function (t) { return Math.max(0, s50(t) - 0.7); } }] }),
      q: lbl("Transformer 50 Hz, a load resistor – and which circuit in between?", "Trafo 50 Hz, ein Lastwiderstand – und welche Schaltung dazwischen?"),
      o: [lbl("Half-wave rectifier (E1U)", "Einweggleichrichter (E1U)"), lbl("Bridge rectifier (B2U)", "Brückengleichrichter (B2U)"), lbl("No rectifier at all", "Gar kein Gleichrichter"), lbl("Bridge with capacitor", "Brücke mit Elko")],
      x: lbl("One pulse per period, then a gap of T/2: one diode in series – a half-wave rectifier.", "Ein Puls pro Periode, dann eine Lücke von T/2: eine Diode in Reihe – ein Einweggleichrichter.") },
    { w: 1, id: "rev",
      s: spec(Y12, { traces: [{ fn: function (t) { return Math.min(0, s50(t) + 0.7); } }] }),
      q: lbl("Half-wave rectifier, probe tip on plus, ground clip on minus of the load. What’s wrong?", "Einweggleichrichter, Tastkopf an Plus, Masseklemme an Minus der Last. Was ist los?"),
      o: [lbl("The diode is in backwards", "Die Diode ist verkehrt herum eingebaut"), lbl("The diode is open (broken)", "Die Diode ist unterbrochen"), lbl("The transformer delivers DC", "Der Trafo liefert Gleichspannung"), lbl("Everything is fine", "Alles in Ordnung")],
      x: lbl("Only the negative half-waves get through: the diode conducts the other way round. An LED as the load would stay dark. (Swapped tip and ground give the same picture – check that first.)", "Nur die negativen Halbwellen kommen durch: Die Diode leitet andersherum. Eine LED als Last bliebe dunkel. (Vertauschte Spitze und Masse geben dasselbe Bild – das zuerst prüfen.)") },
    { w: 1, id: "short",
      s: spec(Y12, { traces: [{ fn: s50 }] }),
      q: lbl("Kathi measures at the load of her half-wave rectifier. What happened?", "Kathi misst an der Last ihres Einweggleichrichters. Was ist passiert?"),
      o: [lbl("The diode is shorted", "Die Diode ist durchlegiert (Kurzschluss)"), lbl("The diode is open", "Die Diode ist unterbrochen"), lbl("The diode is in backwards", "Die Diode ist verkehrt herum eingebaut"), lbl("Everything is fine", "Alles in Ordnung")],
      x: lbl("Both half-waves arrive unchanged: the diode no longer blocks – it is shorted inside, e.g. after too much reverse voltage. An LED would now get the full reverse voltage.", "Beide Halbwellen kommen unverändert an: Die Diode sperrt nicht mehr – sie ist innen durchlegiert, z. B. nach zu hoher Sperrspannung. Eine LED bekäme jetzt die volle Sperrspannung ab.") },
    { w: 1, id: "open",
      s: spec(Y12, { traces: [{ fn: function () { return 0; } }] }),
      q: lbl("The source definitely delivers 7 V~. At the load the scope shows this. Most likely cause?", "Die Quelle liefert nachweislich 7 V~. An der Last zeigt das Oszi das. Wahrscheinlichste Ursache?"),
      o: [lbl("An open diode or a loose contact", "Eine unterbrochene Diode oder ein Wackelkontakt"), lbl("The diode is shorted", "Die Diode ist durchlegiert"), lbl("The diode is in backwards", "Die Diode ist verkehrt herum eingebaut"), lbl("The load resistor is too small", "Der Lastwiderstand ist zu klein")],
      x: lbl("A flat line at 0 V: no current flows anywhere – the circuit is interrupted. Measure step by step from the source to the load.", "Eine flache Linie bei 0 V: Nirgends fließt Strom – der Stromkreis ist unterbrochen. Schritt für Schritt von der Quelle zur Last messen.") },
    { w: 1, id: "calc-si",
      s: spec({ yMin: -2, yMax: 12, yStep: 2 }, {
        traces: [{ fn: function (t) { return Math.max(0, s50(t) - 0.7); } }],
        hlines: [{ v: 10, color: "#4fd1c5", label: lbl("source û = 10 V (measured first)", "Quelle û = 10 V (vorher gemessen)") },
                 { v: 9.3, color: "#ffd43b", dash: "2 4", below: true, label: lbl("load û = 9.3 V", "Last û = 9,3 V") }] }),
      q: lbl("At the source û = 10 V, at the load only 9.3 V. What sits in the current path?", "An der Quelle û = 10 V, an der Last nur noch 9,3 V. Was steckt im Strompfad?"),
      o: [lbl("One silicon diode", "Eine Siliziumdiode"), lbl("One Schottky diode", "Eine Schottky-Diode"), lbl("Two silicon diodes", "Zwei Siliziumdioden")],
      x: lbl("10 V − 9.3 V = 0.7 V lost – exactly one silicon diode. A Schottky would take only ≈ 0.35 V, two silicon diodes ≈ 1.4 V.", "10 V − 9,3 V = 0,7 V weg – genau eine Siliziumdiode. Eine Schottky nähme nur ≈ 0,35 V, zwei Siliziumdioden ≈ 1,4 V.") },

    { w: 2, id: "b2u",
      s: spec(Y12, { traces: [{ fn: function (t) { return Math.max(0, Math.abs(s50(t)) - 1.4); } }] }),
      q: lbl("Transformer 50 Hz, load resistor. Which rectifier?", "Trafo 50 Hz, Lastwiderstand. Welcher Gleichrichter?"),
      o: [lbl("Bridge rectifier (B2U)", "Brückengleichrichter (B2U)"), lbl("Half-wave rectifier (E1U)", "Einweggleichrichter (E1U)"), lbl("Three-phase bridge (B6U)", "Drehstrombrücke (B6U)"), lbl("Bridge with capacitor", "Brücke mit Elko")],
      x: lbl("Two pulses per period without gaps – the negative half-wave is folded up. Pulse frequency 2 · f = 100 Hz.", "Zwei Pulse pro Periode ohne Lücke – die negative Halbwelle wird hochgeklappt. Pulsfrequenz 2 · f = 100 Hz.") },
    { w: 2, id: "b2u-open",
      s: spec(Y12, { traces: [{ fn: function (t) { return Math.max(0, s50(t) - 1.4); } }] }),
      q: lbl("Kathi built a bridge rectifier (B2U), but the scope shows this. What’s going on?", "Kathi hat einen Brückengleichrichter (B2U) gebaut, aber das Oszi zeigt das. Was ist los?"),
      o: [lbl("One diode is open – a half-wave is missing", "Eine Diode ist unterbrochen – eine Halbwelle fehlt"), lbl("Everything is fine", "Alles in Ordnung"), lbl("The capacitor is missing", "Der Elko fehlt"), lbl("Two diodes are shorted", "Zwei Dioden sind durchlegiert")],
      x: lbl("A bridge should deliver two pulses per period – here every second one is missing. One current path is interrupted: an open diode or a loose breadboard contact. The lamp flickers like a half-wave rectifier again.", "Eine Brücke müsste zwei Pulse pro Periode liefern – hier fehlt jeder zweite. Ein Strompfad ist unterbrochen: eine kaputte Diode oder ein Wackler im Steckbrett. Die Lampe flackert wieder wie beim Einweggleichrichter.") },
    { w: 2, id: "calc-sch",
      s: spec({ yMin: -1, yMax: 7, yStep: 1 }, {
        traces: [{ fn: function (t) { return Math.max(0, Math.abs(s6(t)) - 0.8); } }],
        hlines: [{ v: 6, color: "#4fd1c5", label: lbl("source û = 6 V (measured first)", "Quelle û = 6 V (vorher gemessen)") },
                 { v: 5.2, color: "#ffd43b", dash: "2 4", below: true, label: lbl("load û = 5.2 V", "Last û = 5,2 V") }] }),
      q: lbl("A bridge rectifier: source û = 6 V, load û = 5.2 V. Which diodes are in the bridge?", "Eine Brücke: Quelle û = 6 V, Last û = 5,2 V. Welche Dioden stecken in der Brücke?"),
      o: [lbl("Schottky diodes", "Schottky-Dioden"), lbl("Silicon diodes", "Siliziumdioden"), lbl("Impossible – a bridge loses nothing", "Unmöglich – eine Brücke verliert nichts")],
      x: lbl("6 V − 5.2 V = 0.8 V. In a bridge the current always passes two diodes → 0.4 V each → Schottky. Silicon would take 2 · 0.7 V = 1.4 V.", "6 V − 5,2 V = 0,8 V. In der Brücke fließt der Strom immer durch zwei Dioden → je 0,4 V → Schottky. Silizium nähme 2 · 0,7 V = 1,4 V.") },
    { w: 2, id: "cap",
      s: spec({ yMin: -2, yMax: 12, yStep: 2 }, { traces: [{ fn: withCap(function (t) { return Math.max(0, Math.abs(s50(t)) - 1.4); }, 50, 150, 0.04) }] }),
      q: lbl("Transformer 50 Hz, load resistor. What’s in between? (Count the recharge points!)", "Trafo 50 Hz, Lastwiderstand. Was sitzt dazwischen? (Zähl die Nachladestellen!)"),
      o: [lbl("Bridge with capacitor", "Brücke mit Elko"), lbl("Half-wave rectifier with capacitor", "Einweggleichrichter mit Elko"), lbl("Three-phase bridge (B6U)", "Drehstrombrücke (B6U)"), lbl("A battery – pure DC", "Ein Akku – reine Gleichspannung")],
      x: lbl("Almost DC with a small sawtooth: a capacitor recharges at each peak and feeds the load in between. Two recharge points per period (every 10 ms) → bridge. A half-wave rectifier recharges only every 20 ms.", "Fast Gleichspannung mit kleinem Sägezahn: Ein Elko lädt in jeder Spitze nach und versorgt die Last dazwischen. Zwei Nachladestellen pro Periode (alle 10 ms) → Brücke. Ein Einweggleichrichter lädt nur alle 20 ms nach.") },
    { w: 2, id: "slow",
      s: { t0: 0, t1: 0.09, xStep: 0.01, yMin: -1, yMax: 7, yStep: 1,
           traces: [{ fn: withCap(function (t) { return Math.max(0, Math.abs(s22(t)) - 0.8); }, 22, 110, 0.09) }] },
      q: lbl("Bridge with capacitor at the dynamo, cranked slowly (≈ 22 Hz). Why is the ripple so large?", "Brücke mit Elko am Dynamo, langsam gekurbelt (≈ 22 Hz). Warum ist die Welligkeit so groß?"),
      o: [lbl("Long gaps – the capacitor discharges for longer", "Lange Lücken – der Elko entlädt sich länger"), lbl("The capacitor is in backwards", "Der Elko ist verpolt"), lbl("Schottky diodes cause ripple", "Schottky-Dioden machen Welligkeit"), lbl("At low speed the dynamo delivers DC", "Langsam liefert der Dynamo Gleichspannung")],
      x: lbl("ΔU ≈ I / (fₚ · C): at 22 Hz the bridge pulses only 44 times per second, so the capacitor has to bridge long gaps. Half the frequency → double the ripple. Remedy: a bigger C – or more pulses.", "ΔU ≈ I / (fₚ · C): Bei 22 Hz pulst die Brücke nur 44-mal pro Sekunde, der Elko muss lange Lücken überbrücken. Halbe Frequenz → doppelte Welligkeit. Abhilfe: größeres C – oder mehr Pulse.") },
    { w: 2, id: "flip",
      s: { t0: 0, t1: 0.08, xStep: 0.01, yMin: -10, yMax: 10, yStep: 2,
           traces: [{ fn: function (t) { return -Math.max(0, Math.abs(s25(t)) - 1.4); } }] },
      q: lbl("Bridge rectifier at the dynamo, measured with one probe. Most likely cause of this picture?", "Brücke am Dynamo, gemessen mit einem Tastkopf. Wahrscheinlichste Ursache für dieses Bild?"),
      o: [lbl("Tip and ground clip swapped – only the picture is upside down", "Spitze und Masseklemme vertauscht – nur das Bild steht kopf"), lbl("The bridge delivers AC", "Die Brücke liefert Wechselspannung"), lbl("Two diodes are open", "Zwei Dioden sind unterbrochen"), lbl("The dynamo is broken", "Der Dynamo ist kaputt")],
      x: lbl("The shape is right – two pulses per period – it just points down: the tip is on minus, the ground clip on plus. With a floating dynamo and one probe that’s harmless, just swap them. On a grounded source the ground clip in the wrong place could short a diode!", "Die Form stimmt – zwei Pulse pro Periode –, sie zeigt nur nach unten: Spitze an Minus, Masse an Plus. Am erdfreien Dynamo mit einem Tastkopf harmlos, einfach tauschen. An einer geerdeten Quelle könnte die Masseklemme an der falschen Stelle eine Diode kurzschließen!") },
    { w: 2, id: "b6u",
      s: spec({ yMin: 0, yMax: 30, yStep: 5 }, { traces: [{ fn: b6u }] }),
      q: lbl("A generator with three wires at 50 Hz, load resistor. Which rectifier?", "Ein Generator mit drei Kabeln bei 50 Hz, Lastwiderstand. Welcher Gleichrichter?"),
      o: [lbl("Three-phase bridge (B6U)", "Drehstrombrücke (B6U)"), lbl("Bridge with capacitor", "Brücke mit Elko"), lbl("Bridge rectifier (B2U)", "Brückengleichrichter (B2U)"), lbl("Half-wave rectifier (E1U)", "Einweggleichrichter (E1U)")],
      x: lbl("Twelve small pulses in 40 ms = six per period, and only a small ripple without a capacitor: three-phase bridge. Pulse frequency 6 · f = 300 Hz.", "Zwölf kleine Pulse in 40 ms = sechs pro Periode, und ohne Elko nur eine kleine Welligkeit: Drehstrombrücke. Pulsfrequenz 6 · f = 300 Hz.") }
  ];

  /* ---------- Aufbau ---------- */
  var ui = SIM.shell(host, "scope");
  var bar = document.createElement("div"); bar.className = "quiz__bar";
  var scope = SIM.scope(ui.body);
  ui.body.insertBefore(bar, scope.el);
  var q = document.createElement("p"); q.className = "quiz__q";
  var opts = document.createElement("div"); opts.className = "quiz__opts";
  var status = SIM.status(); status.el.hidden = true;
  var next = document.createElement("button"); next.type = "button"; next.className = "btn quiz__next"; next.hidden = true;
  var end = document.createElement("div"); end.className = "quiz__end"; end.hidden = true;
  [q, opts, status.el, next, end].forEach(function (e) { ui.body.appendChild(e); });

  var st = { list: [], i: 0, score: 0 };
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick() {
    var w1 = ROUNDS.filter(function (r) { return r.w === 1; }), w2 = ROUNDS.filter(function (r) { return r.w === 2; });
    if (!SITE.open(2)) return shuffle(w1.slice());
    return shuffle(shuffle(w2.slice()).slice(0, 6).concat(shuffle(w1.slice()).slice(0, 2)));
  }
  function drawBar() {
    bar.innerHTML = "<span>" + both({ en: "Round " + (st.i + 1) + " / " + st.list.length, de: "Runde " + (st.i + 1) + " / " + st.list.length }) + "</span>" +
      "<span>" + both({ en: "Points: " + st.score, de: "Punkte: " + st.score }) + "</span>";
  }
  function round() {
    var r = st.list[st.i], s = {}, k;
    for (k in r.s) s[k] = r.s[k];
    s.traces = r.s.traces.map(function (tr) { return { fn: tr.fn, color: "#ffd43b", width: 2.4 }; });
    s.ratio = 0.42; s.minH = 190; s.maxH = 280;
    s.aria = { en: "Scope picture of this round", de: "Oszi-Bild dieser Runde" };
    scope.el.hidden = false; end.hidden = true;
    drawBar();
    scope.draw(s);
    q.innerHTML = both(r.q);
    opts.innerHTML = "";
    shuffle(r.o.map(function (o, idx) { return idx; })).forEach(function (idx) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "quiz__opt"; b.innerHTML = both(r.o[idx]);
      if (idx === 0) b.dataset.right = "1";
      b.addEventListener("click", function () { answer(b, idx === 0); });
      opts.appendChild(b);
    });
    q.hidden = false; opts.hidden = false; status.el.hidden = true; next.hidden = true;
  }
  function answer(btn, ok) {
    var r = st.list[st.i];
    Array.prototype.forEach.call(opts.children, function (b) { b.disabled = true; });
    btn.classList.add(ok ? "is-right" : "is-wrong");
    if (!ok) Array.prototype.forEach.call(opts.children, function (b) { if (b.dataset.right) b.classList.add("is-right"); });
    if (ok) st.score++;
    drawBar();
    status.set(ok ? "ok" : "bad", "<strong>" + both(ok ? { en: "Right!", de: "Richtig!" } : { en: "Not quite.", de: "Nicht ganz." }) + "</strong> " + both(r.x));
    status.el.hidden = false;
    var last = st.i === st.list.length - 1;
    next.innerHTML = both(last ? { en: "See result", de: "Zur Auswertung" } : { en: "Next round", de: "Nächste Runde" }) + SITE.icon("right");
    next.hidden = false;
    next.focus({ preventScroll: true });
  }
  function result() {
    var n = st.list.length, p = st.score / n;
    var rank = p === 1 ? { en: "Scope pro! Nothing gets past you.", de: "Oszi-Profi! Dir entgeht nichts." }
      : p >= 0.75 ? { en: "Troubleshooter – almost flawless.", de: "Fehlersucher – fast fehlerfrei." }
      : p >= 0.5 ? { en: "Good start – read the explanations again and play another round.", de: "Guter Anfang – lies die Erklärungen nochmal und spiel eine zweite Runde." }
      : { en: "Back to the workbench: have a look at “How it works” and try again.", de: "Zurück an die Werkbank: Schau in „So funktioniert’s“ und versuch’s nochmal." };
    scope.el.hidden = true; q.hidden = true; opts.hidden = true; status.el.hidden = true; next.hidden = true;
    bar.innerHTML = "<span>" + both({ en: "Result", de: "Auswertung" }) + "</span>";
    end.innerHTML = '<p class="quiz__score">' + st.score + " / " + n + "</p><p>" + both(rank) + "</p>" +
      '<button type="button" class="btn btn--ghost quiz__again">' + both({ en: "Play again – new pictures", de: "Nochmal spielen – neue Bilder" }) + "</button>";
    end.hidden = false;
    end.querySelector(".quiz__again").addEventListener("click", start);
  }
  next.addEventListener("click", function () {
    if (st.i < st.list.length - 1) { st.i++; round(); } else result();
  });
  function start() { st = { list: pick(), i: 0, score: 0 }; round(); }
  start();
})();
