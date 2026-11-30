/* Testzusammenstellung Blitzschutz-Quiz. Erzeugt mit build_quiz.py. */
(function () {
  "use strict";
  var BQ = (window.BQ = window.BQ || {});
  BQ.TESTS = [
    {"id": "g1", "topic": "G", "title": "Grundlagen des Blitzschutzes", "short": "Grundlagen", "icon": "📘", "desc": "Pflicht zum Blitzschutz, Bestandteile, Gefährdungspegel, Blitzschutzklassen und Scheitelwerte des Blitzstroms.", "ids": ["G-01", "G-02", "G-03", "G-04", "G-05", "G-06", "G-07", "G-08"]},
    {"id": "f1", "topic": "F", "title": "Fangeinrichtungen – Teil 1", "short": "Teil 1", "icon": "🎯", "desc": "Ausführungen von Fangeinrichtungen, natürliche Fangeinrichtungen, Reetdach, Maschenverfahren und Maschenweite.", "ids": ["F-01", "F-02", "F-03", "F-04", "F-05", "F-12"]},
    {"id": "f2", "topic": "F", "title": "Fangeinrichtungen – Teil 2", "short": "Teil 2", "icon": "🎯", "desc": "Schutzwinkelverfahren mit Rechnung, Blitzkugelverfahren und die Wahl des Planungsverfahrens.", "ids": ["F-06", "F-07", "F-08", "F-09", "F-10", "F-11"]},
    {"id": "t1", "topic": "T", "title": "Trennungsabstand und Fangstange", "short": "Trennungsabstand", "icon": "📏", "desc": "Formel und Faktoren, Rechenaufgaben zu s und Δh und was zu tun ist, wenn der Abstand nicht reicht.", "ids": ["T-01", "T-02", "T-03", "T-04", "T-09", "T-05", "T-06", "T-07", "T-08"]},
    {"id": "a1", "topic": "A", "title": "Ableitungen und Erdung", "short": "Ableitungen und Erdung", "icon": "⏚", "desc": "Anzahl und Abstand der Ableitungen, Trennstelle, Durchgangswiderstand, Querverbindungen und Erdertypen.", "ids": ["A-01", "A-02", "A-03", "A-04", "A-05", "A-06"]},
    {"id": "a2", "topic": "A", "title": "Erdung, Potenzialausgleich und Funkanlagen", "short": "Potenzialausgleich", "icon": "⏚", "desc": "Fundamenterder, gemeinsame Erdungsanlage, Blitzschutz-Potenzialausgleich, Querschnitte und SAT-Antennen.", "ids": ["A-07", "A-08", "A-09", "A-10", "A-11"]},
    {"id": "i1", "topic": "I", "title": "Innerer Blitzschutz – Überspannungsursachen", "short": "Überspannungsursachen", "icon": "🛡️", "desc": "Aufgabe des inneren Blitzschutzes, Potenzialanhebung mit Rechnung, Blitzstrom-Ableiter Typ 1, Ferneinschlag und Schalthandlungen.", "ids": ["I-01", "I-02", "I-03", "I-04", "I-05", "I-06", "I-07", "I-08"]},
    {"id": "i2", "topic": "I", "title": "Innerer Blitzschutz – Schutzkonzept und Pflichten", "short": "Schutzkonzept und Pflichten", "icon": "🛡️", "desc": "Drei Schutzstufen, Prüfströme 10/350 µs und 8/20 µs, Blitzschutzzonen, Einbauorte, Pflichten und Zuständigkeiten.", "ids": ["I-09", "I-10", "I-11", "I-12", "I-13", "I-14", "I-15", "I-16", "I-17", "I-18"]},
    {"id": "mix", "title": "Gemischter Test", "icon": "🎲", "random": 10, "desc": "10 zufällige Aufgaben aus dem ganzen Skript – bei jedem Start eine neue Auswahl."},
    {"id": "mix20", "title": "Großer Abschlusstest", "icon": "🏁", "random": 20, "desc": "20 zufällige Aufgaben aus dem ganzen Skript – zum Abschluss des Themas."}
  ];
})();
