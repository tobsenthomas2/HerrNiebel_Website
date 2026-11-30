# Sicherungen und LS-Schalter (ET 10 → Leitungsbemessung)

Eine Seite zum Skript IE 10, S. 47–55 (Leitungsauswahl, Schmelzsicherungen, LS-Schalter, Bemessungsaufgaben).
Kachel in `config.json` unter ET 10 → Leitungsbemessung, neben „Stromdichte“.

**Werkzeuge ja, Lösungen nein:** Die Spiele üben dieselben Themen wie das Skript, aber mit anderen Zahlen und Fällen.
Die Aufgaben des Arbeitsblatts (16-A-Sicherung bei 5 s/200 s, 25 A bei 50 A, B 16 bei 0,2 s, Übungsaufgaben S. 55)
kommen nicht vor. Fakten wie Kennfarben und Betriebsklassen dürfen vorkommen.

| Abschnitt | Inhalt |
|---|---|
| Sicherung brennt durch | Schnitt durch eine Schmelzsicherung (Schmelzleiter mit Engstellen, Quarzsand, Haltedraht, Kennmelder) und gG-Kennlinie mit laufendem Zeitpunkt; Auslösezeit zufällig im Toleranzband („Neue Sicherung einsetzen“) |
| Kennlinien-Detektiv | gG / LS B, C, D mit Toleranzband, Strom einstellbar; Runde mit 6 erzeugten Fragen (spätestens/frühestens, Schnellauslösung, Motor-Anlauf) |
| Kennfarben-Memory | 8 Paare Farbe ↔ Bemessungsstrom, Farben eindeutig je Spiel |
| Schutzorgan-Werkstatt | 5 von 10 Fällen: I_B → I_n → Charakteristik → Querschnitt (Tabellenbuch S. 194, 25 °C, ohne Häufung) |
| Quiz | 10 von 20 Fragen mit Erklärung |
| Mehr wissen | Aufklapper (Aufbau, LS/gG im Tabellenbuch, Selektivität, Schleifenimpedanz, AFDD, Modellgrenzen) |

**Kennlinien-Modell** (x = I / I_n): gG an die Bänder des Skript-Diagramms angepasst,
t_min = 119,7 / (x² − 1,786)^2,18 und t_max = 3007 / (x² − 2,365)^2,22.
LS thermisch nach den Prüfströmen der DIN EN 60898-1 (1,13 / 1,45 / 2,55 · I_n), magnetisch B 3–5, C 5–10, D 10–20 · I_n.
Keine Speicherung, keine Fremdressourcen.
