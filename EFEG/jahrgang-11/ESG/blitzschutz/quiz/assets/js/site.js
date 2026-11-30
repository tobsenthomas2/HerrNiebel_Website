/* Blitzschutz-Quiz (EFEG 11, LF 9) – gemeinsame Bausteine: Kopf, Fuß, Textauszeichnung, Helfer.
   Technik vom Prüfungstrainer GP Teil 2 übernommen (EFEG/jahrgang-13/pruefungsvorbereitung/gp2).
   Ohne Cookies, ohne Speicher im Browser, ohne Fremdserver. */
(function () {
  "use strict";
  var BQ = (window.BQ = window.BQ || {});

  BQ.ROOT = "../../../../../";                    // vom Quiz-Ordner zur Startseite herrniebel.de
  BQ.TOPIC = "../index.html";                     // Übersicht Blitzschutz mit den Simulationen
  BQ.MAIL = "kontakt@herrniebel.de";

  /* HTML maskieren */
  BQ.esc = function (s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };

  /* Einfache Auszeichnung wie in den Arbeitsblättern:
     **fett**, X_{C} tiefgestellt, 10^{-6} hochgestellt, Zeilenumbruch mit \n */
  BQ.fmt = function (s) {
    var h = BQ.esc(s == null ? "" : s);
    h = h.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    h = h.replace(/_\{([^}]*)\}/g, "<sub>$1</sub>");
    h = h.replace(/\^\{([^}]*)\}/g, "<sup>$1</sup>");
    h = h.replace(/\n/g, "<br>");
    return h;
  };

  BQ.el = function (tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "class") e.className = attrs[k]; else e.setAttribute(k, attrs[k]);
    });
    if (html != null) e.innerHTML = html;
    return e;
  };

  /* Fisher-Yates */
  BQ.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  BQ.qById = function (id) {
    for (var i = 0; i < BQ.Q.length; i++) if (BQ.Q[i].id === id) return BQ.Q[i];
    return null;
  };

  BQ.testById = function (id) {
    for (var i = 0; i < BQ.TESTS.length; i++) if (BQ.TESTS[i].id === id) return BQ.TESTS[i];
    return null;
  };

  /* Einschätzung statt Note – das Quiz dient dem Üben */
  BQ.rate = function (pct) {
    if (pct >= 80) return ["Sicher", "Sie beherrschen dieses Thema."];
    if (pct >= 50) return ["Teilweise sicher", "Wiederholen Sie die falschen Aufgaben und lesen Sie die Erklärungen."];
    return ["Noch unsicher", "Arbeiten Sie das Kapitel im Skript noch einmal durch und starten Sie den Test erneut."];
  };

  function header(crumbHtml) {
    var h = BQ.el("header", { class: "site-header" });
    h.innerHTML =
      '<div class="wrap">' +
      '<a class="brand" href="index.html"><span class="dot" aria-hidden="true"></span>Blitzschutz-Quiz</a>' +
      '<nav class="crumbs" aria-label="Brotkrumen">' + crumbHtml + "</nav></div>";
    return h;
  }

  function footer() {
    var f = BQ.el("footer", { class: "site-footer" });
    f.innerHTML =
      '<div class="wrap"><span>KI-unterstützt erstellt · nur für Unterrichtszwecke · ' +
      '<a href="mailto:' + BQ.MAIL + '">' + BQ.MAIL + "</a></span>" +
      '<span><a href="' + BQ.ROOT + 'impressum.html">Impressum</a> · <a href="' + BQ.ROOT +
      'datenschutz.html">Datenschutz</a></span></div>';
    return f;
  }

  /* Kopf und Fuß einsetzen; extraCrumb = letzte Brotkrume (optional) */
  BQ.frame = function (extraCrumb) {
    var crumbs =
      '<a href="' + BQ.ROOT + 'index.html">herrniebel.de</a> › <a href="' + BQ.TOPIC + '">Blitzschutz</a>' +
      (extraCrumb ? ' › <a href="index.html">Quiz</a> › ' + BQ.esc(extraCrumb) : " › Quiz");
    document.body.insertBefore(header(crumbs), document.body.firstChild);
    document.body.appendChild(footer());
  };

  /* Hinweis „Fehler möglich“ – auf Übersicht und Testseite gleich */
  BQ.errorNote = function () {
    return (
      '<div class="note warn" role="note"><span class="ico" aria-hidden="true">⚠️</span><div>' +
      "<p><strong>Hinweis:</strong> Die Aufgaben wurden mit Unterstützung von KI erstellt und geprüft. " +
      "Trotzdem können Fehler passieren.</p>" +
      "<p>Ist eine Frage nicht lösbar oder erscheint eine Lösung falsch, melden Sie das bitte Ihrer Lehrkraft " +
      'oder per E-Mail an <a href="mailto:' + BQ.MAIL + '">' + BQ.MAIL + "</a> – am besten mit der " +
      "<strong>Aufgaben-Nr.</strong> (z. B. „Nr. T-05“). Unter jeder ausgewerteten Aufgabe gibt es dafür den Link " +
      "„Fehler melden“.</p></div></div>"
    );
  };
})();
