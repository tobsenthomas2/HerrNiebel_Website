# Blitzschutz-Quiz – EFEG 11, LF 9

Kleine Online-Tests zum Skript „Planung von Blitzschutzsystemen“ (Kapitel 1 bis 4).
Erreichbar über die Übersichtsseite `EFEG/jahrgang-11/ESG/blitzschutz/index.html` und die Navigation der Simulationen.

**Technik:** übernommen vom Prüfungstrainer GP Teil 2 (`EFEG/jahrgang-13/pruefungsvorbereitung/gp2`), Namensraum `BQ`
statt `AP2`. Ankreuzaufgaben mit genau einer richtigen Antwort, Auswertung mit Punkten und einer Einschätzung
(statt Note), Erklärung und Rechenweg je Aufgabe. Kein Zeitlimit, keine Speicherung (keine Cookies, kein
localStorage), keine Fremdserver. Unter jeder ausgewerteten Aufgabe gibt es einen „Fehler melden“-Link
(mailto an kontakt@herrniebel.de mit Aufgaben-Nr.).

Die Aufgaben sind eigene Formulierungen zum Skript, Sie-Form. Die Position der richtigen Antwort ist gleichmäßig
verteilt; bei Zahlenaufgaben stehen die Antworten der Größe nach. Kennwerte nach DIN EN 62305
(z. B. Blitzkugelradius Klasse III = 45 m).

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Übersicht: Fehlerhinweis, Testkarten, Bedienhinweise |
| `test.html` | Testseite, Aufruf `test.html?t=<Test-ID>`; mit `&ids=T-01,T-03` nur diese Aufgaben |
| `assets/css/site.css` | Design wie GP-Trainer (EFEG-Amber, Dark Mode, Druckansicht) |
| `assets/js/site.js` | Kopf, Fuß, Rechtslinks, Fehlerhinweis, Textauszeichnung, Einschätzung |
| `assets/js/questions.js` | Aufgabenpool `BQ.Q` und Themen `BQ.TOPICS` |
| `assets/js/tests.js` | Testzusammenstellung `BQ.TESTS` |
| `assets/js/hub.js` | erzeugt die Testkarten |
| `assets/js/quiz.js` | Test anzeigen, auswerten, erklären |

Aufgabenformat wie im GP-Trainer: `{ id, topic, q, o: [5 Antworten], a, loes, weg, erkl, falsch, merke, src }`.
Die Nummer `id` nie nachträglich ändern – Schülerinnen und Schüler melden Fehler mit dieser Nummer.

## Themen und Tests

| Buchstabe | Thema | Skript | Aufgaben | Tests |
|---|---|---|---|---|
| G | Grundlagen des Blitzschutzes | Kap. 1 | 8 | g1 |
| F | Fangeinrichtungen und Planungsverfahren | Kap. 2.1 | 12 | f1, f2 |
| T | Trennungsabstand und Fangstange | Kap. 2.1.4 | 9 | t1 |
| A | Ableitungen, Erdung und Potenzialausgleich | Kap. 2.2 – 2.5 | 11 | a1, a2 |
| I | Innerer Blitzschutz und Überspannungsschutz | Kap. 3 – 4 | 18 | i1, i2 |
|  | Gemischter Test (10 zufällige Aufgaben) |  |  | mix |
|  | Großer Abschlusstest (20 zufällige Aufgaben) |  |  | mix20 |
