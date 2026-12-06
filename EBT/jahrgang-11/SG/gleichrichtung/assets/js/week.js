/* =========================================================================
   WATT AUF ACHSE – Unterrichtswoche: die Website wächst mit der Reihe
   OHNE defer direkt nach config.js im <head> laden, damit nichts aufblitzt.

   Auszeichnung in den Seiten:
     data-week="2"       erst ab Woche 2 sichtbar
     data-week-max="1"   nur bis einschließlich Woche 1 sichtbar (Ersatztext)
     <html data-week="2">  ganze Seite erst ab Woche 2 → sonst Weiterleitung zur Startseite
     NAV-Eintrag in site.js: week: 2

   Link-Zusatz ?w=1 zeigt einen früheren Stand, nie einen späteren als config.js.

   Abkürzung zur Profi-Ecke: an jede Adresse des Blogs #profi anhängen
   (oder ?profi bzw. #experte) → Weiterleitung auf experte.html.
   ========================================================================= */
(function () {
  "use strict";
  function zurProfiEcke() {
    var h = location.hash.toLowerCase(), sp = new URLSearchParams(location.search);
    if (!/(profi|experte)$/.test(h) && !sp.has("profi") && !sp.has("experte")) return false;
    if (/experte\.html$/i.test(location.pathname)) {          // schon da: nur den Zusatz entfernen
      sp.delete("profi"); sp.delete("experte");
      history.replaceState(null, "", location.pathname + (sp.toString() ? "?" + sp : ""));
      return false;
    }
    var q = [];
    if (sp.get("w")) q.push("w=" + encodeURIComponent(sp.get("w")));    // Woche und Sprache behalten
    if (sp.get("lang") === "de") q.push("lang=de");
    location.replace("experte.html" + (q.length ? "?" + q.join("&") : ""));
    return true;
  }
  window.addEventListener("hashchange", zurProfiEcke);   // #profi nachträglich eingetippt (ohne Neuladen)
  if (zurProfiEcke()) return;
  var CFG = window.WAA_CONFIG || {};
  var MAX = 6;                                            // so viele Wochen kennt die Seite höchstens
  var cfgW = Math.min(MAX, Math.max(1, parseInt(CFG.week, 10) || 1));
  var urlW = parseInt(new URLSearchParams(location.search).get("w"), 10);
  var W = urlW >= 1 && urlW < cfgW ? urlW : cfgW;
  var html = document.documentElement;

  var pageWeek = parseInt(html.getAttribute("data-week"), 10);
  if (pageWeek > W) {                                     // ganze Seite noch gesperrt
    var q = [];
    if (W < cfgW) q.push("w=" + W);
    if (new URLSearchParams(location.search).get("lang") === "de") q.push("lang=de");   // Sprache behalten
    location.replace("index.html" + (q.length ? "?" + q.join("&") : ""));
    return;
  }

  var css = "";
  for (var k = 1; k <= MAX; k++) {
    if (k > W) css += '[data-week="' + k + '"]:not(html){display:none!important}';
    if (k < W) css += '[data-week-max="' + k + '"]{display:none!important}';
  }
  var style = document.createElement("style");
  style.id = "week-css";
  style.textContent = css;
  (document.head || html).appendChild(style);
  html.classList.add("w-" + W);

  window.WAA_WEEK = { week: W, configured: cfgW, open: function (n) { return W >= n; } };
})();
