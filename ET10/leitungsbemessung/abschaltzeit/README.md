# Abschaltzeit: Leitungen und Schutzorgane (ET 10 → Leitungsbemessung)

Lernseite zum Skript IE 10, S. 47–55. Kachel in `config.json` unter ET 10 → Leitungsbemessung,
neben „Stromdichte“ und „Sicherungen und LS-Schalter“.

**Werkzeuge ja, Lösungen nein:** Die Aufgaben des Skripts (S. 51–53 und die Übungsaufgaben S. 55) kommen nicht vor.
Quiz und Planspiel üben dieselben Themen mit anderen Zahlen und Fällen.

| Bereich | Inhalt |
|---|---|
| Prüfstand | Schutzorgan (gG, LS Z/B/C/D), Strom und Leitung wählen, einschalten; Punkt läuft auf der Kennlinie bis zur Auslösung |
| Planspiel | 9 Aufträge: Verlegeart, belastete Adern, Querschnitt, Schutzorgan; Abnahme mit bis zu 6 Prüfpunkten, bis zu 100 Punkte je Auftrag |
| Wissenstest | 43 Fragen mit Begründung, Kurztest (10) oder alle, nach Themen wählbar |
| Tabellen | Strombelastbarkeit, Kennfarben, Prüfströme, Grenzwerte gG, Betriebsklassen, Rechenwege |

**Fachliche Grundlagen**

- Strombelastbarkeit wie im Tabellenbuch (DIN VDE 0298-4, Kupfer, PVC, 25 °C), gleiche Werte wie auf den Nachbarseiten.
- Überlast: I_b ≤ I_n ≤ I_z · f und I_2 ≤ 1,45 · I_z · f; LS I_2 = 1,45 · I_n, gG I_2 = 1,6 · I_n.
- Spannungsfall mit κ = 56 m/(Ω · mm²), höchstens 3 %.
- Abschaltung in 0,4 s (TN-System): I_k = 0,95 · 230 V / (Z_v + 1,24 · 2 · l / (κ · S)).
- Kennlinien: gG aus den Grenzwerten der DIN EN 60269-1, LS aus den Prüfpunkten der DIN EN 60898-1
  (1,13 / 1,45 / 2,55 · I_n und Ansprechgrenzen). Das Diagramm im Skript und die Seite „Sicherungen“ verlaufen etwas anders; die Toleranz der Ablesefragen deckt beides ab.

Keine Speicherung (auch kein Local Storage), keine Fremdressourcen. Beim Neuladen beginnt das Planspiel von vorn.
