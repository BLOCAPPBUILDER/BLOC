# Garmin-Fassung der BLOC-Uhr-App: Plan und Spezifikation

**Vorlage:** Wear-OS-App **0.20** (`android/wear`, versionCode 21) mit Handy-Fassung **2026-12-03-1** (Branch `capacitor`). Stand dieses Dokuments: 2026-12-05.
**Ziel:** Die Garmin-Fassung macht dasselbe wie die Wear-Fassung: gleiche Screens, gleiche Abläufe, gleiche Texte (DE/EN), gleiche Regeln und Zahlen, gleiche Nachrichten ans Handy. Abweichungen nur, wo Garmin es erzwingt (Abschnitt 12), und jede Abweichung steht dort.
**Regel ab jetzt:** Wird an der Wear-App etwas geändert, kommt es in dieses Dokument und in die Garmin-Fassung. Quelle bei Zweifeln ist immer der Java-Code (Dateinamen in Klammern).

Inhalt: 1 Vorgehen · 2 Grundraster und Look · 3 Bedienung · 4 Rahmen (immer aktiv) · 5 Menü · 6 Timer · 7 Satz für Satz · 8 Run/Bike einstellen · 9 Run/Bike live · 10 Abschluss · 11 Daten und Nachrichten · 12 Was Garmin anders erzwingt · 13 Abnahme · 14 Offene Entscheidungen

---

## 1. Vorgehen
1. **Werkzeug** (nur mit Kevins OK laden): Connect-IQ-SDK-Manager, SDK, Simulator, VS-Code-Erweiterung. Entwicklerschlüssel lokal erzeugen, nie ins Repo. Kevin braucht ein Garmin-Entwicklerkonto (legt er selbst an).
2. **Machbarkeit zuerst** (halber Tag): leere App im Simulator, Nachricht Handy ↔ Uhr in beide Richtungen, Speicher je Modell, Öffnen der App vom Handy, Sprachausgabe über das Handy.
   - **Stand 2026-12-05 (fēnix 5S Plus, echt):** App läuft (9 von 1275 KB). Nachricht Uhr → Handy → Uhr klappt über Garmin Connect, ohne Konto/Server: START auf der Uhr, BLOC-Handy (`BlocGarminPlugin`, Connect IQ Mobile SDK 2.4.0) antwortet, Uhr zeigt „Handy: 16:27:49“. Seitenladen per USB: alte BLOC.prg erst löschen, dann kopieren, Kabel abziehen. Danach ebenfalls am echten Gerät bestanden: Öffnen vom Handy (Uhr fragt nach), Ansage übers Handy (Uhr schickt Text, Handy spricht), Ton und Vibration, Puls vom Handgelenk, GPS. **Machbarkeit damit abgeschlossen.** Nächster Schritt: Entwurf für Tasten-Uhren, dann Entscheidungen aus Abschnitt 14, dann Bau.
3. **Entwurf als HTML**: AMOLED rund, MIP rund, Modelle nur mit Tasten. Kevin gibt frei.
4. **Handy: ein Vertrag, zwei Wege.** `js/26-uhr.js` bleibt die einzige Logik. Das native Plugin (`BlocUhrPlugin`) bekommt neben Wear (Data Layer) einen Garmin-Weg (Connect IQ Mobile SDK). Inhalte der Nachrichten bleiben gleich (Abschnitt 11).
5. **Uhr bauen in dieser Reihenfolge:** Zeichner und Menü → Timer → Satz für Satz → Run/Bike mit Handy → Run/Bike mit eigenem GPS (inkl. Ersatz, Sicherung, Ansagen) → Einstellungen, Sperre, Abschluss.
6. **Gegenprobe** je Screen: Bild Wear neben Bild Garmin mit denselben Testdaten (Abschnitt 13).
7. **Test auf echter Garmin**, danach Store.

---

## 2. Grundraster und Look (`Zeichner`, `UhrAnsicht`)

### 2.1 Raster
- Alles ist auf eine gedachte Fläche **192 × 192** gezeichnet und wird auf das Display skaliert (`s = min(Breite, Höhe) / 192`, mittig). Mitte = (96, 96).
- Winkel: **0° = oben, im Uhrzeigersinn**. Punkt auf Kreis: x = 96 + r·sin(a), y = 96 − r·cos(a).
- Alles Wichtige liegt im runden Bereich; unten ist der Bogen offen für die Knöpfe.

### 2.2 Farben
| Name | Wert | Verwendung |
|---|---|---|
| Weiß | #FFFFFF | Werte, aktiver Bogen |
| Orange | #FF6B47 | Marke BLOC, Hauptknopf, aktive Felder, Warnungen |
| Tinte | #1C1C1E | Symbol auf weißem Hauptknopf |
| Zonen 1–5 | #9AA5B1, #6F92FF, #3FCF8E, #FF9F40, #FF4F45 | Pulszonen |
| Beschriftung | Weiß 65 % (A6) | kleine Labels in Versalien |
| Nebentext | Weiß 70–90 % (B3…E6) | Namen, Zeilen darunter |
| Hintergrund | Foto `bg_lauf.webp` (Meer), im Menü mit Schwarz 59 % (0x96) abgedunkelt, sonst voll | ganze Fläche |

### 2.3 Schrift
Systemschrift mit Gewichten 900 (Marke), 800 (Werte, „fett“), 600 (halbfett), 500 (normal), 400. **Ziffern immer gleich breit** (tabular). Größen in Rastereinheiten, z. B. großer Wert 27, Seitenwerte 12, Labels 5,4 mit Laufweite 0,14–0,22.

### 2.4 Bausteine
| Baustein | Maße | Aussehen |
|---|---|---|
| Marke „BLOC“ | Mitte x 97,4, y 21–25, Größe 8,5, Laufweite 0,34 | Orange, Gewicht 900 |
| Glas-Linse | Kreis r 40 um (96, 78) bzw. (96, 82) | Verlauf Weiß 22 % → 6 % → 10 %, Schatten 13 % Schwarz 1,5 tiefer, Rand 0,6 Weiß 32 % (aktiv: Orange 1,2) |
| Außenbogen | r 88 von −120° bis +120°, Grund 2,2 Weiß 18 %, Füllung 2,6 Weiß, Endpunkt Kreis 3,4 mit Leuchten | Restzeit, Puls, Fortschritt |
| Zonenstriche | bei −72°, −24°, +24°, +72° von r 84 bis 80,5 | nur im Lauf |
| Glas-Pille | Rechteck mit Radius, Verlauf wie Linse, Rand Weiß 32 % | Menü-Einträge, Leisten |
| Knopf klein | Kreis r 18 bei **links (45, 147)** und **rechts (147, 147)**, Weiß 17 %, Rand Weiß 32 %, Symbol 14 | X, Pfeil, Stopp |
| Knopf groß (Mitte) | Kreis r 18 bei **(96, 160)**, Schatten, Farbe je Zustand, Symbol 14 | Haken, Play, Pause |
| Gedrückt | Knopf auf 90 % verkleinert, solange der Finger drauf ist | alle Knöpfe |
| Halte-Ring | Kreis r 20 um den kleinen Knopf, 2 dick, Orange, füllt sich im Uhrzeigersinn | X zweimal, Stopp halten |
| Übungs-Kreise | bis 18 Punkte rechts unten entlang der Kontur: je Reihe 6, Radius 82,5 − Reihe·6, Winkel 119° − (n−1−k)·5,6°; aktiv Orange 2,3, erledigt Weiß 85 %, offen Weiß 28 % | Timer und Satz |
| Hinweis-Pille | oben y 24–40, Breite Text + 18 (max. 138), Grund #141A22 78 %, Rand Weiß 30 %, Text 8 fett; ein- und ausblenden 200 bzw. 250 ms; Standard 1,7 s | alle Rückmeldungen |

### 2.5 Symbole (24er-Raster, `Zeichner`, `MenueBildschirm`)
Pause, Play, Stopp, Kreuz, Weiter (Play mit Strich), Haken, Stift, Schloss, Neu, +30; Stern, Hantel, Mobility-Figur, Uhr, Run (Kurve mit zwei Punkten), Rad, Ton, Vibration (aus/normal/stark), Lautsprecher (laut/stumm), Zahnrad, Handy, Bluetooth, Kopfhörer, Armband, Sonne, Mond, Ort, Auto-Pause, Katalog (4 Quadrate), Vor (Doppelpfeil); Laufarten: Welle (locker), Weitweg (lang), Blitz (Tempo), Stufen (Intervall), Schritte (Gehen), Berg (Hügel). Für Garmin als Vektor nachbauen, Formen 1:1 (Pfade stehen im Code).

### 2.6 Bewegung
- **Einblenden** eines neuen Werts in der Linse: 300 ms, Größe 80 % → 100 %, Deckkraft 0 → 1.
- **Pause blinkt**: Deckkraft 0,35–1, Periode 1,6 s (Kosinus).
- **Wechsel der Übung**: Name und Linse gleiten 16 Einheiten in Wischrichtung, 320 ms.
- **Figuren**: zwei Posen, weich überblendet (`Figur`, Daten aus `ILLU` der App).
- Bildrate etwa 30/s; im Stromsparmodus 1/s.

---

## 3. Bedienung (`Bildschirm`, `UhrAnsicht`)

### 3.1 Eingaben
| Eingabe | Wirkung |
|---|---|
| Tippen auf Knopf | Knopf 1 = links, 2 = Mitte, 3 = rechts (Trefferkreis r 22 bzw. 23) |
| Tippen auf die Linse | je Screen (Wert wechseln, ändern, korrigieren, später) |
| Waagerecht wischen (> 30, deutlich waagerecht) | je Screen (Übung wechseln, Wert wechseln) |
| Vom linken Rand (x < 18) nach rechts wischen | **Zurück** (wie Zurück-Taste) |
| Senkrecht ziehen | Listen scrollen |
| Krone drehen | Listen scrollen; im Training Lautstärke bzw. Werte ändern; je 0,5 Umdrehungseinheiten ein Schritt |
| Zurück-Taste | Zurück; im Menü oben: App schließen |

### 3.2 Gemeinsame Regeln
- **X zweimal:** erstes Tippen zeigt den Hinweis „Nochmal tippen = abbrechen“, vibriert 30 ms und startet einen Halte-Ring um X, der in **2 s** abläuft; nur ein zweites Tippen in dieser Zeit löst aus.
- **Stopp halten:** Stopp (rechts) **1,2 s** halten, Ring füllt sich; kürzer als 0,4 s: „Zum Beenden gedrückt halten“.
- **Touch-Sperre:** im Training die Linse **0,9 s** halten → gesperrt (Hinweis „Gesperrt · Krone drehen“, 120 ms Vibration). Gesperrt sind die Knöpfe abgedunkelt, mittig ein Schloss. Entsperren: Krone drehen (Summe 1,5) oder 3 s halten (Ring um das Schloss). Bei den ersten 3 Trainings nach 6 s der Tipp „Linse halten = Touch-Sperre“. Endet das Training, ist die Sperre weg.
- **Vibration:** Stufe aus / normal / stark (stark = 1,5-fach lang, volle Stärke). Muster: Puls zu hoch 220-120-220-120-220, zu langsam 120-100-120, Phase 300-120-150.
- **Töne:** Arten work, rest, prep, done, tick. Ausgabe je Einstellung über die Uhr (`Ton`: work 880 Hz 140 ms + 1175 Hz 260 ms; done 784/988/1319 Hz; tick 1000 Hz 60 ms; sonst 660/523 Hz) oder übers Handy (Nachricht, Handy spielt die App-Klänge). 5 s vor einem Wechsel plant die Uhr den 3-2-1-Countdown beim Handy ein (`tonPlanen`), damit er pünktlich kommt.
- **Ansagen** (nur Run/Bike ohne Handy): Ton „Handy“ → Text ans Handy, das spricht über Kopfhörer/Box; Ton „Uhr“ → Sprachausgabe der Uhr; „aus“ → keine.

---

## 4. Rahmen, immer aktiv (`UhrAnsicht`, `BlocUhrActivity`, `TrainingDienst`)
- **Start:** Einstellungen und Sprache laden; liegt ein unterbrochener Lauf in der Sicherungsdatei (≥ 20 Punkte), wird er ans Handy geschickt („Unterbrochener Lauf gesichert“). Noch nicht übergebene fertige Läufe erneut schicken.
- **Beim Öffnen:** Daten vom Handy holen, „stand“ ans Handy (läuft dort gerade etwas, öffnet es sich auf der Uhr), wartende Übertragungen zählen.
- **„Wartet aufs Handy“** unten im Menü (y 183, Orange): „1 LAUF WARTET AUFS HANDY“, sonst Trainings, sonst Sätze. Ohne Handy-Daten: „BEISPIELDATEN“.
- **Puls:** Sensor der Uhr; Wert gilt 60 s; ohne Wert nach 20 s Label „KEIN PULS“ bzw. „SITZT LOCKER“ (kein Hautkontakt); nach 40 s im Training einmal der Hinweis „Kein Puls · Uhr fester tragen“ bzw. „· Sensor meldet nichts“. Zone nach % von HFmax (vom Handy, sonst 190): < 60 % Z1, < 70 Z2, < 80 Z3, < 90 Z4, sonst Z5. Label „PULS · Z3“.
- **Akku:** im Training bei 20 %, 10 %, 5 % je einmal Vibration 200 ms und „Akku 10 %“ (4 s).
- **Training im Hintergrund:** Solange ein Training läuft, hält ein Dienst die App wach (Zeit, Vibration, Puls laufen bei dunklem Display weiter), auf dem Zifferblatt erscheint das BLOC-Symbol; Tippen öffnet das Training. Beim Lauf ohne Handy zusätzlich Standort.
- **Stromsparmodus (Ambient):** schwarzer Grund, gedimmt, 1 Bild/s, alles verschiebt sich jede Minute um 1 Einheit (Einbrennen); Druck auf die Taste weckt nur auf.
- **Display an** (Einstellung): Display bleibt im Training an, sonst schaltet es wie gewohnt ab, das Training läuft weiter.
- **Rechte:** einmal Puls und Benachrichtigung; Standort erst beim ersten Lauf ohne Handy. Ohne Standort: „Ohne Standort: nur Zeit und Puls“.
- **Neuer Tag:** Kommt die App an einem neuen Tag nach vorn, baut das Menü „heute“ neu auf.
- **Nach einem Training** (Abbruch, Fertig, Zurück) zeigt die Uhr das **Menü, aus dem man kam, an derselben Stelle** (nicht den Start). Nur „Play“ stellt sich wieder auf „Starten“.
- **Vom Handy gestartet:** Timer, Satz-Training oder Lauf auf dem Handy öffnen sich auf der Uhr von selbst und folgen dem Handy (Abschnitt 11). Hat man so ein Training auf der Uhr verlassen, öffnet es sich nicht gleich wieder.

---

## 5. Menü (`MenueBildschirm`)

### 5.1 Liste
- Senkrechte Liste wie Wear OS: Einträge als Glas-Pillen, Breite 164 (Zeile „‹ Zurück“ 96), Abstand 5. Höhen: normal 52, mit Figuren 74, Info-Zeile 48, Zurück 32.
- Zum Rand hin kleiner und blasser: Größe 1 − Abstand/192·0,55 (mind. 72 %), Deckkraft 1 − Abstand/192·0,9; oben unter der Kopfzeile ab y 60 ausgeblendet, unten ab y 162.
- Ziehen oder Krone (28 Einheiten je Schritt) scrollt; nach 250 ms Ruhe rastet die Liste auf den nächsten Eintrag ein. Ein Tipp auf einen Eintrag ganz am Rand (> 66 von der Mitte) holt ihn erst in die Mitte.
- Kopfzeile: Marke BLOC (y 21), darunter die Uhrzeit „H:mm“ (Start) bzw. der Seitentitel in Versalien (y 30, 6,2 fett).
- Eintrag: links ein Kreis r 19 mit Symbol (Haupteintrag Orange, sonst Weiß 18 %), Titel 12,5 fett (lange Namen bis 70 % kleiner, dann „…“), darunter Zeile 8 (Weiß 72 %), davor optional kleine Symbole 9,5. Mit Figuren: oben Symbol, Name und Zeile, Trennlinie, darunter bis zu 6 Übungsfiguren (22 groß), sonst „+n“; nur die Karte in der Mitte bewegt sich.
- Jede Unterseite beginnt mit „‹ Zurück“; Zurück führt eine Ebene hoch, **an dieselbe Stelle**.

### 5.2 Startseite (Reihenfolge)
1. **Play** (Haupteintrag, orange): „Heute: Name“ / „Heute: Name & Run“ / „Kein Programm aktiv“ / „Heute nichts geplant“.
2. **Favoriten**: „n gespeichert“ (BLOCs und Lauf-Setups).
3. **Freies Training**: „n Übungen“, mit begonnenen Sätzen „Offen · n Sätze“. Steht immer da, ohne Stern-Übungen „0 Übungen“.
4. **Workout**: „BLOCs & Katalog“.
5. **Mobility & Stretch**: „BLOCs & Katalog“.
6. **Timer**: „Gespeicherte Timer“.
7. **Run**: eingestellte Laufart, ohne Daten „GPS übers Handy“.
8. **Bike**: eingestellte Fahrtart.
9. **Einstellungen**: „Ton, Vibration, GPS“.

### 5.3 Unterseiten
| Seite | Inhalt |
|---|---|
| Play | Info-Zeile mit Programmname und Info. Gibt es Aufwärmen vor dem Hauptteil: „Aufwärmen · Teil 1 von 3 · …“ (Play, orange) und darunter „Hauptteil · Gleich zum Hauptteil“ (Doppelpfeil). Sonst „Starten · Name · Info“. Steht heute ein Lauf/eine Fahrt an: Eintrag „Run/Bike“ bzw. „Starten“ mit Ziel. Darunter „Anderer Tag / Tag wählen“ (alle Tage des Programms). Die Liste startet auf „Starten“. |
| Favoriten | erst die Lauf-/Fahrt-Setups („Lange Fahrt · Bike · 90 min“, Symbol der Art), dann die Workout-Favoriten mit Figuren. |
| Freies Training | Stern-Übungen (höchstens 60, ohne Dehnübungen) mit Sätzen und Gewicht, geübte mit „✓ n“. Mit Sätzen oben „Training speichern“. Antippen öffnet die Übung; nach ihren Sätzen, mit ⏭ oder Zurück wieder zur Liste, das Training bleibt offen. |
| Workout | „Meine BLOCs“ (n BLOCs) und „Katalog“ (Fertige Workouts). |
| Meine BLOCs | Workouts mit Typ „Sätze“ oder „Timer“, Info und Figuren. |
| Katalog | erst die Rubriken der App (Ganzkörper, Brust …) mit „n Workouts“ und je bis zu 6 Figuren aus den ersten Workouts; dann die Workouts der Rubrik. Gibt es nur eine Rubrik, gleich die Workouts. |
| Mobility & Stretch | wie Workout („Fertige Routinen“). |
| Timer | gespeicherte Timer. |
| Run / Bike | oben „Starten · Name · Werte“ (orange, so wie auf dem Handy eingestellt), darunter alle Arten mit Symbol und Werten; Antippen: ohne Felder sofort starten, sonst „Einstellen“ (Abschnitt 8). |
| Einstellungen | Tonausgabe (Smartphone → Uhr → Nur Vibration; spielt beim Umschalten einen Probeton), Vibration (Normal → Stark → Aus, vibriert zur Probe), Medienlautstärke (Smartphone), Uhr-Lautstärke (Lautsprecher), Display an (An im Training / Aus, spart Akku), GPS (Automatisch / Immer Uhr), Auto-Pause (An/Aus · Uhr-GPS). Jeder Eintrag zeigt kleine Symbole der Geräte. |
| Leer | „Noch nichts da · In der BLOC-App anlegen“ |

### 5.4 Lautstärke (`LautBildschirm`)
Bogen = Stufe/Max; Linse mit Gerätesymbol (Handy, Bluetooth, Kopfhörer bzw. Armband), Zahl 25 groß, „von 15“; ohne Antwort nach 4 s „– · nicht erreichbar“. Links „−“, rechts „+“ (Kreise r 15 bei x 30 und 162), Krone ändert, X = zurück, Mitte (Play) = Probeton.

### 5.5 Start eines Workouts
Art „saetze“ → Satz für Satz, sonst Timer. Mit Kette (Aufwärmen, Hauptteil, Dehnen) merkt sich die Uhr die Reihenfolge; nach jedem Teil kommt „Weiter mit …“. Auf der Uhr erledigte Teile fallen vorn weg, auch wenn das Handy es noch nicht weiß.

---

## 6. Timer und Intervall (`TimerBildschirm`)
- **Außenbogen** = Restzeit der Phase (Arbeit voll weiß, sonst 55 %).
- **Kopf:** Name der Übung (y 37), wenn das Workout Übungen hat; Linse dann bei y 82, sonst 78.
- **Linse:** Arbeit mit Figur: Figur 34 oben, Zeit 21 darunter. Pause/Vorbereitung mit Figur: Figur 30 blass, Label, Zeit. Ohne Figur: Label (LOS! · PAUSE · LOS GEHT'S · FERTIG), Zeit 27, darunter „kurz erholen“ bzw. Blockname; fertig: großer Haken, „gut gemacht“.
- **Seiten:** links Runde „2/8 RUNDE“, rechts Puls mit Zonen-Label. Übungs-Kreise rechts unten. **BLOC aus Zeit-Übungen** (Schritte mit `z`, Wear 0.24, Test 31): links „1/2 SATZ“; Pausen zählen schon zum nächsten Satz, im Supersatz ist jede Runde ein Satz. Eigene Timer behalten „RUNDE“.
- **Unten:** „ALS NÄCHSTES · Name · 0:30“; während der Arbeit mit `z` „WIEDERHOLUNG · 1/2 · links“ bzw. „SEITE · links“; am Ende „WORKOUT · geschafft ✓ 12:30“ oder „WEITER MIT · Teil“.
- **Knöpfe:** X (zweimal = abbrechen, Teilstand wird gemeldet), Mitte Pause/Play (Pause: Orange mit Play), rechts überspringen. Fertig: Haken (→ Menü) bzw. Play (nächster Teil) und X (Schluss).
- **Regeln:** Zeit läuft nach echter Uhrzeit weiter, auch wenn die Uhr schlief; Verpasstes wird nachgeholt. Letzte 3 s: Tick und 25 ms Vibration. Wechsel: Arbeit 180 ms, sonst 90 ms, fertig 400 ms. Krone = Lautstärke. Wischen tut nichts, Zurück zeigt „X zweimal = abbrechen“.
- **Meldung ans Handy** (nur wenn der Timer auf der Uhr lief): Dauer, Arbeitszeit, Übungen, fertig ja/nein (Abschnitt 11).
- **Vom Handy:** zeigt dieselben Schritte, gleicht Schritt, Rest (ms) und Pause ab; Knöpfe steuern das Handy (t:pause, t:weiter, t:skip, t:ende); Töne kommen dann vom Handy.

---

## 7. Satz für Satz (`SatzBildschirm`, `Sitzung`)
- **Außenbogen:** je Satz ein Stück (Lücke 4°): erledigt weiß, aktueller Satz orange, offen Weiß 22 %. In der Satzpause stattdessen der Restzeit-Bogen.
- **Kopf:** Übungsname (y 37). **Linse** (96, 82): Figur 34 oben, darunter „10 × 60 kg“ (Zahl 17 fett, Einheit 7); ohne Gewicht „12 Wdh.“ bzw. „45 s“.
- **Seiten:** links „2/3 SATZ“ (in der Pause der nächste Satz der gezeigten Übung, nach Plank 2/2 also „1/1“ bei Side Plank; Test 31), rechts Puls. Übungs-Kreise rechts unten (erledigte Übungen weiß).
- **Unten:** „ZULETZT · 10 × 57,5 kg“; wartet auf dem Handy ein Vorschlag: „VORSCHLAG AUF DEM HANDY“ (orange).
- **Knöpfe:** X links, Haken Mitte (Satz eintragen), Pfeil rechts (nächste Übung mit offenen Sätzen; gibt es keine andere: „Nur noch diese offen“ bzw. „Alle Sätze sind drin“). Ein Satz über den Plan hinaus steht als „3/2“ da (seit Wear 0.27).
- **Ändern:** Linse tippen → Gewicht (orange, „GEWICHT · KRONE“), nochmals → Wiederholungen („WDH. · KRONE“ bzw. „SEKUNDEN · KRONE“), nochmals → fertig. Daneben − und + (bei x 62 und 130). Gewicht in Schritten der Übung (0–500 kg), Wdh. 1–100, Sekunden 5–600 in 5ern. Krone ändert.
- **Eintragen:** Haken → „Satz 2 eingetragen ✓“, 80 ms, Satz geht ans Handy, danach Satzpause (Länge je Übung). Ist es deutlich schwerer als das Arbeitsgewicht (über 30 % **und** über 5 kg, nicht bei unterstützten Übungen): „Wirklich 90 kg? Nochmal ✓“, zweiter Haken binnen 5 s nötig.
- **Satzpause:** Linse blass mit Figur, „SATZPAUSE“, Zeit 21; „TIPPEN = ÄNDERN“. Mitte = Pause anhalten/weiter (blinkt), Pfeil = Pause beenden, Krone = ± 10 s (1–900 s). Letzte 3 s Tick; Ende: 300 ms, „Los, Satz 3!“. Nach dem letzten Satz einer Übung zeigt die Pause schon die nächste offene Übung.
- **Übung nach Zeit** (Wear 0.23, Test 30): Linse „5×10 s“ bzw. „30 s“, bei zwei Seiten „JE SEITE“; Mitte = **Los** (orange, Play). Vorlauf 5 s (weiß 55 %), dann alle Wiederholungen links, 5 s Seitenwechsel, alle rechts, dazwischen `np` Sekunden Pause (türkis). Bogen = Restzeit der Phase, unten „WIEDERHOLUNG · 2/5 · links“. Mitte = anhalten/weiter, Pfeil = Phase überspringen (gehaltene Zeit zählt), X zweimal = Satz abbrechen. Am Ende trägt sich der Satz selbst ein: ganz gehalten (bis 0,5 s Rest) = bestanden, ab der Hälfte = nicht bestanden mit der echten Zeit („✕ 32 s“), darunter kein Satz. Nach der Satzpause läuft der nächste Satz derselben Übung von allein (Pause übersprungen: mit Vorlauf). Pause 0 = gleich weiter.
- **Supersatz und Zirkel** (gleiches `bl`): nach jedem Satz ohne Pause zur nächsten offenen Übung der Runde, Pause erst nach der Runde, dann wieder von vorn.
- **Korrigieren:** In der Pause oder im Abschluss die Linse tippen → letzter Satz „SATZ 2 KORRIGIEREN · bisher …“; X = verwerfen, Haken = speichern (geht mit gleichem Zeitpunkt ans Handy, ersetzt), Pfeil = nächstes Feld.
- **Vorschlag vor Satz 1** (Linse orange): „VORSCHLAG · 115 kg? · bisher 112,5 kg“, unten „✓ ja · X bleibt so“. Haken = übernehmen (Gewicht, Wdh., Sätze), X = ablehnen, Linse = später, Pfeil = nächste offene Übung. Antwort geht ans Handy.
- **Leichtwoche:** an Leichtwochen-Tagen gilt die kleinere Satzzahl; Hinweis „Leichtwoche: weniger Sätze“.
- **Wischen** wechselt die Übung (nicht in Pause, Abschluss, Korrektur).
- **Abschluss** (alle Sätze drin, X mit Sätzen oder Zurück): Bogen = erledigt/geplant, Linse orange „TRAINING FERTIG?“ bzw. „SCHON FERTIG?“, „8/9 Sätze“, unten „HAKEN = SPEICHERN · X = ohne Speichern“. Haken = fertig (geht ans Handy, das speichert), Pfeil = weiter trainieren, X zweimal = verwerfen („Nicht gespeichert“, Sätze werden am Handy entfernt). Danach „GESPEICHERT · 9 Sätze“ (ist ein Satz nicht bestanden: „8 von 9 Sätzen“; Test 31) „· 42 min“ und „DAS HANDY ÜBERNIMMT ES“ bzw. „WEITER MIT · Teil“ (Play).
- **X ohne Sätze:** zweimal tippen = raus („Abgebrochen“). **Zurück:** erst der Abschluss; nochmal Zurück verlässt das Training, es bleibt offen („Offen: auf dem Handy weiter“).
- **Sitzung:** Kennung `sid` = „u“ + Startzeit; je Übung die Satzzahl; bleibt **4 Stunden** nach dem letzten Satz offen, danach beginnt ein neues Training. Nach Unterbrechung geht es bei der ersten offenen Übung weiter („Weiter bei Satz 3“). Der Dienst ruht 45 min nach dem letzten Satz.
- **Vom Handy:** Stand (Sätze je Übung, aktuelle Übung, Restpause) wird abgeglichen; eben auf der Uhr Eingetragenes (20 s) wird nicht überschrieben. Pause, die auf der Uhr geändert wird, geht als `s:pause:Sekunden` ans Handy. Speichert das Handy, endet es auf der Uhr („Auf dem Handy gespeichert ✓“).

---

## 8. Run/Bike einstellen (`EinstellBildschirm`)
- Je Wert eine Seite. Bogen = Lage des Werts zwischen Grenze unten und oben. Kopf: Name der Art. Linse orange: Feldname in Versalien, Wert 27, Einheit.
- Links „−“, rechts „+“ (Kreise r 15 bei x 30 und 162, Treffer r 21), Krone ändert. Linse = nächster Wert (bei Auswahl-Feldern: nächste Option). Wischen = Wert wechseln.
- Unten „2 / 4 · nächster Wert · Wert“. X = zurück zur Auswahl, Play = starten, Pfeil = nächster Wert.
- **Feldarten** (vom Handy, `uhrLaufArten`): `wahl` (Optionen, z. B. Zeit/Strecke), `min`, `km`, `zeit` (Sekunden als m:ss), `m` (Meter, ab 1000 als km), `pace` (m:ss /km; unter der Grenze = „frei“), `anz` („6 ×“). Felder mit Bedingung (`w`) erscheinen nur, wenn die Wahl passt. Grenzen und Schritte kommen vom Handy.
- **Tempo** hat nur das Feld Pace (keine Strecke).

---

## 9. Run/Bike live (`LaufBildschirm`, `GpsLauf`)

### 9.1 Ablauf beim Start
1. Start von der Uhr → Befehl `start:{art, typ, termin?, v?, at}` ans Handy, Hinweis „Starte Lauf auf dem Handy …“. Linse „VERBINDE · … · mit dem Handy“.
2. Antwortet das Handy mit Countdown: „START IN · 15 · Handy sucht GPS“.
3. Kommt nach **5 s** nichts (oder Einstellung GPS = Immer Uhr) → **die Uhr misst selbst**: „GPS DER UHR · ±6 m / sucht … · startet von selbst“, unten „Play = sofort los“ (bei Akku ≤ 25 %: „Akku nur 22 %“ orange). Start automatisch, sobald die Genauigkeit ≤ 15 m ist; Play startet sofort. Ohne GPS-Hardware oder Standort: „nur Zeit und Puls“.
4. **Zurück vor dem Start** (Verbinden, Countdown, GPS-Suche): „Start abbrechen? · Es startet nichts, bis du wählst“, oben „Weiter“ (orange Pille 24–168 × 84–116), unten „Abbrechen“ (Glas-Pille 36–156 × 122–148). Solange die Frage offen ist, startet nichts; der Countdown des Handys wird mit `vor:halt` angehalten (alle 10 s erneuert, das Handy wartet höchstens 30 s ohne Erneuerung) und mit `vor:weiter` fortgesetzt. Nochmal Zurück = Weiter.

### 9.2 Anzeige während des Laufs
- **Außenbogen = Puls** (50 % HFmax = Anfang, 100 % = Ende) mit Zonenstrichen. Mit Coach: oranger Strich an der Puls-Grenze, darüber wird der Bogen orange.
- **Kopf:** Abschnitt („Intervall 2 von 6 · 0:45“) oder Laufart (wenn nicht Frei).
- **Linse** mit wählbarer Mitte, Reihenfolge **Pace → Puls → km → Zeit → Strecke-Karte** (Antippen der Linse), dann wieder Pace. Bike: „TEMPO“ in km/h.
- **Seiten und unten** ergeben sich aus der Mitte: rechts Puls (ist Puls in der Mitte: Pace), unten Zeit (ist Zeit in der Mitte: Pace), links der übrige Wert. Seitenwerte 12, Label 5,4; unten Label + Wert 9.
- **Strecke-Karte** (Variante D): oben die Zeit, Mitte die Strecke als Linie (max. 90 Punkte, Start als Punkt, Position orange), darunter eine Glas-Leiste mit Puls | Pace | km.
- **Läufer** (seit Wear 0.26, nur mit Zielpace, nach der Strecke-Karte): Laufbahn von hinten, links orange die Zielpace, rechts weiß du; wer zurückliegt, steht groß vorn. Links „18 m ZURÜCK/VORAUS“, bis ±3 m „GLEICHAUF“. Oben Zeit oder Intervall-Abschnitt, unten dieselbe Leiste. Kommt mit Zielpace einmal von selbst nach vorn; in Intervallpausen steht so lange die Pace. Abstand vom Handy (`jagd`, Meter, + = voraus) oder aus `GpsLauf.jagd()`.
- **Pause:** Werte blinken; Mitte = Play orange.
- **Unten-Status** (y 183): „UHR-GPS · ±5 m“ / „UHR-GPS · KEIN SIGNAL“ (orange) / „NUR UHR · OHNE GPS“ / „HANDY GETRENNT“ / „OHNE HANDY · UHR MISST“ / „OHNE HANDY · GPS SUCHT“.
- **Knöpfe:** X links, Mitte Pause/Weiter, rechts **Stopp halten 1,2 s = speichern**. X: ist schon etwas da (≥ 50 m oder ≥ 1 min), fragt es „Lauf beenden? · 3,42 km · 20:00“ mit „Speichern“ und „Verwerfen“, daneben tippen = weiter (nach 20 s von selbst zu); sonst X zweimal = abbrechen. Krone = Lautstärke. Zurück zeigt „Stopp halten = speichern“ (eigene Aufzeichnung) bzw. zweimal = verlassen (läuft am Handy weiter).

### 9.3 Mit dem Handy
Das Handy misst; die Uhr zeigt dessen Werte (alle ~2 s) und steuert pause, weiter, stopp, abbrechen. Der Puls der Uhr geht alle 5 s ans Handy (`p:152`), wenn der Coach aktiv ist. Coach-Hinweise vom Handy vibrieren und erscheinen als Hinweis. Ende: „Lauf gespeichert ✓“ bzw. Abschluss mit Summe; kommt keine Antwort, nach 5 s der Abschluss „Kommt aufs Handy“. Der Stopp wird zusätzlich als `laufstopp` hinterlegt, falls BLOC am Handy schläft.

### 9.4 Ersatz, wenn das Handy wegbleibt
Nach **8 s** ohne Nachricht gilt „getrennt“. Nach **15 s** (nicht in Pause) schaltet die Uhr ihr GPS zu und zählt ab Genauigkeit ≤ 20 m weiter („Handy weg: Uhr misst weiter“). Kommt das Handy zurück, wird der Ersatz verworfen. Bleibt es weg bis zum Ende, geht der Rest als eigener Lauf mit `werte.ersatz = 1` ans Handy; das Handy verbindet ihn mit seinem Teil (Lücke wird nicht geschätzt).

### 9.5 Messung der Uhr (muss exakt wie das Handy rechnen)
- GPS 1×/s. Punkte mit Genauigkeit > **35 m** zählen nicht. **Kalman-Filter** wie `runKalman` (Prozessrauschen 1,5², Messrauschen max(acc, 3)², Neustart nach 15 s Lücke).
- Rauschen im Stand: Abstand < max(2, acc·0,3) bei Tempo ≥ 1,2 m/s bzw. < max(3, acc·0,5) zählt nicht. Sprünge über **12 m/s** (Lauf) bzw. **25 m/s** (Rad) zählen nicht.
- Kilometerzeiten anteilig am Übergang; „Tempo jetzt“ aus der letzten Minute; Ø aus Zeit und Strecke. Anzeige km mit 2 Nachkommastellen, Komma im Deutschen.
- **Auto-Pause** (Einstellung, nur Uhr-GPS): 10 s ohne Bewegung (Tempo < 0,6 m/s und Ort ändert sich kaum) bei frischer Messung (< 3 s) → Pause ab der letzten Bewegung; nicht in Trab-/Gehpausen der Intervalle. Weiter bei 3 Meldungen ≥ 0,6 m/s, einer ≥ 1 m/s oder ≥ max(8, acc) m vom Pausenort.
- **Intervalle** nach Zeit oder Strecke, Ein-/Auslaufen, Geh-Lauf im Wechsel; Phasenwechsel mit Ton und Vibration, letzte 3 s Tick.
- **Ziel** (Strecke oder Zeit): „Hälfte geschafft“ (ab 3 km bzw. 10 min), „Noch 1 km“ (ab 4 km) bzw. „Noch 5 Minuten“ (ab 20 min), „Ziel erreicht ✓“. Zielpace: alle 100 m prüfen, über 5 s/km zu langsam → „Etwas schneller · Ziel 5:00“ als Text mit Vibration, ohne Ton (seit 25.12.2026).
- **Coach** (nur locker/lang, mit HFmax): Grenze = 76 % HFmax. Ab Minute 5; 30 s über Grenze + 2 → „Etwas ruhiger · Puls 158 (bis 152)“, danach Ruhe 4, 8, dann 16 min; 20 s unter Grenze → „Puls passt wieder“.
- **Ansagen** je N km wie am Handy (Strecke, Pace der letzten N km, Ø, Zeit, Puls; kcal und Höhenmeter nur am Handy); nichts gewählt = nur ein Ton. Am Ende die Gesamtwerte („Lauf beendet. 5,23 Kilometer. Zeit 28 Minuten 10 Sekunden. Durchschnitt …“).
- **Sicherung:** jeder Punkt sofort in eine Datei (Kopfzeile, `f`, `a` Pause ab, `p` Pause von–bis), spätestens alle 5 s geschrieben. Beim nächsten Start wird ein abgebrochener Lauf daraus gerettet.
- **Zu kurz:** unter 50 m wird nicht gespeichert („Zu kurz · nicht gespeichert“).

---

## 10. Abschluss nach Lauf/Fahrt (`AbschlussBildschirm`)
Bogen läuft in 0,9 s orange voll. Kopf „Lauf geschafft“/„Fahrt geschafft“. Linse: „KM“, Strecke 27, Zeit 9. Links Ø Pace bzw. Ø km/h, rechts Ø Puls und „MAX 172“ (Puls nur mit ≥ 10 Werten). Unten „Kommt aufs Handy, sobald es da ist“ (orange) bzw. „Auf dem Handy gespeichert ✓“. Haken = Menü.

---

## 11. Daten und Nachrichten

### 11.0 Garmin: Verzeichnis statt ganzer Daten (gebaut 2026-12-05)
Die Wear-Daten sind rund 1 MB (Schritte aller Katalog-Workouts, Figuren als SVG) – zu viel für Garmin. Das Handy schickt der Garmin deshalb nur ein **Verzeichnis** (`garminIndex()` in `js/26-uhr.js`, etwa 17 KB), über `BlocGarmin.daten({json})` → Garmin Connect → Uhr als `{art:"index", d:{…}}`:
- Eintrag `e = [id, Name, Info, "s"|"t"]` (Sätze/Timer). `fav, wb, mb, tm` = Listen von `e`; `wk, mk` = Katalog `[[Rubrik, [e …]] …]`.
- `p = {n, i, tag, h:e, t:[e (Name „1 · …“)], tm:[[tag, e]]}` (Programm, heute, Tage, nächste Termine); `lauf, rad, lfav, lt, ansage, lang, hfmax, grenze, ton, tag` wie unten.
- Die Uhr speichert es (`Storage`: idx, wk, mk getrennt, je Wert höchstens 32 KB) und zeigt das Menü auch ohne Handy. Ohne Handy-Daten: Beispieldaten aus `resources/jsondata/beispiel.json` („BEISPIELDATEN“).
- Uhr → Handy `{art:"stand"}` beim Öffnen: Handy schickt das Verzeichnis sofort. Ein Workout selbst (Schritte, Figuren als Punktlisten) holt die Uhr erst beim Start (nächster Bauschritt).
- Bauen: `monkeybrains.jar -l 0` (Typprüfung aus), Bedienungsgruppe je Gerät über `resources-<gerät>/strings/layout.xml` (`touch` für Gruppe A, sonst `tasten`).

### 11.1 Handy → Uhr: Daten (`uhrDaten()` in `js/26-uhr.js`, `Daten.ausJson`)
| Feld | Inhalt |
|---|---|
| `v`, `lang`, `ton`, `hfmax`, `grenze` | Version, Sprache de/en, Töne am Handy an, Maximalpuls, Coach-Grenze |
| `ansage` | `{ je, was:[km, pace, schnitt, zeit, kcal, hm, puls] }` für Läufe der Uhr allein |
| `programm` | `name, info, tag, heute (Workout), kette [ids], teile, tage [{name, info, w}], termine [{tag, id, kette, teile}], vorrat [Workouts]` |
| `favoriten`, `workout.blocs`, `workout.katalog`, `mobility.blocs`, `mobility.katalog`, `timer` | Listen von Workouts |
| `frei` | Workout `frei` mit allen Stern-Übungen, fehlt ohne Sterne; Garmin: Stück `kat` mit `k: "fr"` |
| `lauf`, `rad` | Lauf-/Fahrtarten `{typ, n, u, akt, f:[Feld]}` |
| `laufFavs` | Lauf-Setups mit Stern `{rad, typ, n, u, f}` |
| `laufTermine` | Lauf/Fahrt aus dem Kalender `{tag, id, rad, typ, n, u, w}` (auch aus Trainingsplan-Terminen) |
| `figuren` | `{übungsId: [SVG Pose A, Pose B]}` |

**Workout:** `id, name, info, art (timer|saetze), g (Rubrik), leicht [Tage]`; Sätze: `uebungen [{id, name, fig, saetze, saetzeLeicht, wdh, kg, zuletzt, schritt, pause, mitKg, zeit, n, np, seite, bl, ziel, tipp, tippKg, tippWdh, tippSaetze}]`; Timer: `schritte [{ph prep|work|rest|done, d, name, fig, block, r, n, z}]`, `z` nur bei BLOCs: `[Satz, von, Wiederholung, von, Seite (0 keine, 1 links, 2 rechts)]`, die letzten drei nur, wenn es etwas zu zeigen gibt; Garmin bekommt `z` als achtes Element der Schritt-Liste; Live-Nachricht `saetze` mit `x {Übung: nicht bestandene Sätze}` (ohne „done“ am Ende fügt die Uhr es an).
`n` × `wdh` Sekunden je Satz mit `np` Sekunden dazwischen (nur bei `zeit`), `seite` 1 = links und rechts, `bl` = gleiche Kennung bei Übungen eines Supersatzes.
**Garmin, große Workouts** (über 10.000 Zeichen): Stücke `{art:wt, id, i, n}`; Teil 0 mit `w` ohne Schritte und `nm` (Texte), danach `s` (Schritte mit Nummern statt Name, Figur, Block) und `fig`. Kommt eins nicht durch, schickt das Handy `{art:workout, id, fehlt:1, text}`. Geänderte BLOCs, die die Uhr schon hat, gehen beim Abgleich von selbst hin; beim Start wartet die Uhr bis 3 s auf den frischen Stand.
**Feld:** `{k, l, f, v, lo, hi, st, o:[[Wert, Text]], w:[Schlüssel, Wert]}`.

### 11.2 Nachrichten
| Richtung | Wear-Pfad | Inhalt | Garmin |
|---|---|---|---|
| Handy → Uhr | `/bloc/uhr` (Datenobjekt, gzip, ~490 KB) | Abschnitt 11.1 | **nicht im Stück:** nur Listen (Name, Info, Kennung, Rubrik, erste 6 Figuren-IDs); ein Workout erst beim Antippen nachladen und merken |
| Handy → Uhr | `/bloc/lauf` | `{lauf 0/1, vor, pause, auto, ms, km, pace, einheit, gps, rad, typ, ab, jagd, weg [x,y…0–1000], coach {grenze, hinweis {nr, text, art}}}`; Ende `{lauf:0, gespeichert, kurz, sum {rad, km, ms, schnitt}}` | Nachricht |
| Handy → Uhr | `/bloc/handy` | Timer `{m:timer, key, name, s [Schritte], i, rest ms, pause, neu}`; Sätze `{m:saetze, key, w, n {übung:Sätze}, ue, rest, neu}`; `{m:aus, key, fertig/offen}`; `{m:gespeichert, sid}` | Nachricht, Schritte gestückelt |
| Handy → Uhr | `/bloc/ton/stand` | `Stufe|Max|handy|box|kabel` | Nachricht |
| Uhr → Handy | `/bloc/lauf/befehl` | `stand`, `start:{…}`, `pause`, `weiter`, `stopp`, `abbrechen`, `vor:halt`, `vor:weiter`, `p:Puls`, `t:pause|weiter|skip|ende`, `s:pause:Sek` | Nachricht |
| Uhr → Handy | `/bloc/satz/<at>` | Satz `{workout, uebung, name, satz, wdh, kg, at, sid, zeit?, n?, soll?, x?}` (gleiches `at` = Korrektur) | Warteschlange im Uhr-Speicher, löschen erst nach Bestätigung |
| Uhr → Handy | `/bloc/satz/fertig-<sid>`, `verwerfen-<sid>`, `tipp-<at>`, `laufstopp-<at>`, `timer-<start>` | `{art:fertig|verwerfen, workout, sid, at}`, `{art:tipp, workout, uebung, kg, ja, at, id}`, `{art:laufstopp, at, weg?}`, `{art:timer, workout, id, at, fertig, dauer, arbeit, ex, h?, hn?}` (`h` = Zehntelsekunden je beendetem Arbeits-Schritt, daraus trägt das Handy die Sätze eines BLOCs ein) | wie oben |
| Uhr → Handy | `/bloc/lauf-uhr/<start>` | Lauf der Uhr `{v, id, start, ende, art, typ, werte, p [[von, bis]], f [[dt, dLat·1e7, dLon·1e7, acc·10, speed·100|-1, alt·10?, altAcc·10?]]}` (gzip) | in Stücken mit Nummer und Bestätigung; Punkte laufend im Uhr-Speicher |
| Uhr → Handy | `/bloc/ton` | `work|rest|prep|done|tick|bereit`, `plan|Uhrzeit|tick@ms|…`, `stopp` | Nachricht an den Handy-Dienst |
| Uhr → Handy | `/bloc/ton/laut` | `?`, `+1`, `-1` | Nachricht |
| Uhr → Handy | `/bloc/ton/sprache` | `de|Text` / `en|Text` (Ansage eines Laufs der Uhr allein; Handy spricht über `Sprecher`) | Nachricht |

### 11.3 Auf der Uhr gespeichert
Einstellungen (`ton` handy|uhr|aus, `vib` 0–2, `display`, `gps` auto|uhr, `autoPause`), Sprache, offene Satz-Sitzung, Zähler für den Sperr-Tipp, Lauf-Sicherungsdatei, noch nicht übergebene Läufe. Kein Konto, kein Server.

---

## 12. Was Garmin anders erzwingt (ehrlich einplanen)
- **Display:** AMOLED nah am Glas-Look; MIP mit wenigen Farben und ohne weiche Transparenz: flach, kontrastreich, ohne Foto. Raster 192 bleibt, wird auf 208–454 px skaliert.
- **Tasten statt Touch** (Entwurf `docs/Garmin-Tasten-Entwurf.html`, von Kevin am 2026-12-05 freigegeben: „Sieht super aus“): Die drei Knöpfe unten entfallen; neben jeder echten Taste sitzt am Rand eine Marke (Kerbe r 94,5, ±7°, plus Symbolchip r 9 auf r 81) mit dem Symbol der aktuellen Aktion, Hauptaktion orange. Belegung überall gleich:
  - **START** (rechts oben, 60°) = Hauptknopf Mitte: Haken, Play, Pause, Öffnen, Speichern.
  - **BACK** (rechts unten, 120°) = X bzw. Zurück; im Training zweimal = abbrechen; im Lauf → „Lauf beenden?“; dort BACK = weiter laufen.
  - **DOWN** (links unten, 240°) = Knopf rechts der Wear-App: nächste Übung, überspringen, Satzpause beenden; im Lauf **halten 1,2 s = speichern** (Ring um den Chip); in „Lauf beenden?“ halten = verwerfen; in Listen runter; beim Ändern −.
  - **UP** (links Mitte, 270°) = Tippen auf die Linse: Wert wechseln, Satz ändern, Korrigieren; in Listen hoch; beim Ändern +. Beim Ändern geht START zum nächsten Feld, dann fertig.
  - **LIGHT** bleibt Licht (System). Langes UP bleibt Garmin-Menü.
  - X und Pfeil tauschen damit die Seite gegenüber Wear (Garmin-Gewohnheit: rechts unten = Zurück). Übungs-Kreise sitzen unten mittig (um 180°, Abstand 6,2°) statt rechts unten. Seitenwerte bei x 43 und 150. Menü-Pillen schmaler (Mitte 142, Rand 108), damit die Chips frei bleiben. Touch-Sperre entfällt.
  - Auf Touch-Modellen der Gruppe A bleibt alles aus Abschnitt 3 mit Knöpfen auf dem Display.
- **Speicher:** je Modell eigene Grenze; Figuren als fertige Punktlisten statt SVG, nur sichtbare Karten im Speicher; auf schwachen Modellen unbewegt oder nur die ersten drei.
- **Öffnen vom Handy:** geht über `openApplication` (Connect IQ Mobile SDK) und immer mit Rückfrage auf der Uhr, nie still. Im Test öffnet das Handy beim Start einmal; später nur beim Trainingsstart auf dem Handy.
- **Stand 2026-12-18: „weckbar“ ist abgeschaltet.** Mit `registerAppToUseBinderService` kam auf dem Pixel 10a nichts von der Uhr an; der normale Weg (`registerForAppEvents` je Gerät) funktioniert. Der folgende Punkt gilt daher nur bei laufender App.
- **Start auf der Uhr, BLOC am Handy zu oder nicht vorne (2026-12-07):** Android lässt Apps sich nicht selbst aus dem Hintergrund öffnen, und ohne sichtbare App gibt es keinen Standort für die Aufzeichnung. Darum: `GarminEmpfang` (eingerichtet in `BlocApplication` beim Prozessstart) meldet BLOC bei Garmin Connect als weckbar an (`registerAppToUseBinderService`); Garmin Connect startet dann den BLOC-Prozess für jede Nachricht der Uhr. Ein `start` ohne sichtbare App zeigt den Hinweis „Lauf/Fahrt auf der Garmin gestartet · Tippen = auf dem Handy aufzeichnen“ (3 min gültig). Tippen öffnet BLOC und startet dort (`o.tipp`, bis 3 min nach dem Start). Sucht die Uhr noch GPS, übernimmt das Handy. Misst sie schon, bricht sie den Lauf am Handy ab und misst allein weiter. Ältere Garmin-Connect-Fassungen ohne diesen Weg: Empfang wie bisher nur bei offener App (`status().weckbar = false`). Ansagen („sag“) und Töne gehen auch bei geschlossener App.
- **Wer sagt an (2026-12-07):** Es misst immer nur ein Gerät. Misst die Uhr schon selbst und meldet das Handy danach einen Lauf, bricht die Uhr ihn am Handy ab (Garmin und Wear, nicht mehr nur im Countdown der ersten 15 s). Misst das Handy, sagt nur das Handy an: Solange es Live-Stände mit `lauf:1` schickt (`Sprecher.handyMisst`, 10 s Nachlauf), spricht es Ansagen der Uhr (`sag`, `/bloc/ton/sprache`) nicht nach.
- **Voraussetzung:** Garmin Connect auf dem Handy.
- **Weiterlaufen:** Apps können beim Abnehmen der Uhr beendet werden; deshalb Sicherung nach jedem Punkt Pflicht (Abschnitt 9.5).
- **Sprachausgabe (geprüft 2026-12-05, SDK 9.3):** Uhr-Apps können nicht sprechen. `ActivityPrompts` (ab API 5.2) gilt nur für Datenfelder und übernimmt die Ansagen der Garmin-Aktivität, nicht für eigene Texte. Daher: Uhr schickt `{art:"sag", text}` ans Handy, `BlocGarminPlugin` spricht mit `Sprecher` (wie Wear „Ton: Handy“). „Ton: Uhr“ heißt auf Garmin nur Töne und Vibration (`Attention.playTone`, `vibrate`).
- **Nicht 1:1 möglich:** Schriftart, genaue Animation, Touch-Gesten auf Tasten-Modellen.

---

## 12a. Viele Garmin-Modelle mit einem Code (Kevin 2026-12-05: „auf möglichst allen gängigen Uhren“)
- **Eine App, ein Code.** Logik, Nachrichten, Messung und Texte gibt es nur einmal. Je Gerätegruppe kommen nur Layout-Werte und Grafiken dazu (Connect-IQ-Ressourcen je Form, Auflösung und Gerät).
- **Raster bleibt:** alles in 192er-Einheiten, skaliert auf die kürzere Seite (wie Wear). Neue Modelle derselben Gruppe brauchen damit keine Arbeit.
- **Einteilung nach Bedienung** (ausgewertet aus 147 Uhrprofilen des SDK 9.3, nur Modelle ab 768 KB App-Speicher):
  - **A – Touch zuerst, 2 Tasten** (31): Venu, Venu 2/2S/2 Plus/3/3S/4/X1, Venu Sq 2, vívoactive 3 Music/4/4S/5/6, D2 Air, Approach S50/S62/S70/S72 → Knöpfe auf dem Display wie Wear.
  - **B – Touch und 5 Tasten** (49): fēnix 7/8/9/E, epix (Gen 2)/Pro, Forerunner 70/165/170/265/570/955/965/970, Enduro 3/4, MARQ Gen 2/3, D2 Mach, Descent G2/Mk3 → Tasten-Layout, Touch zusätzlich (Garmin schaltet Touch im Training oft ab).
  - **C – nur Tasten** (32): fēnix 5 Plus/5S Plus/5X Plus, fēnix 6 Pro/6S Pro/6X Pro, Forerunner 245 Music/255 Music/645 Music/745/945, MARQ Gen 1, Instinct 3 AMOLED, Instinct Crossover AMOLED, Descent Mk2 → Tasten-Layout.
  - Das Tasten-Layout deckt damit 81 von 112 Modellen ab. Die App wählt es nach Fähigkeit (Touch, Zahl der Tasten), nicht nach Modellnamen.
- **Gruppen nach Display, in dieser Reihenfolge:**
  1. Rund, AMOLED, Touch und Tasten (Venu 2/3/4, Forerunner 165/265/965, epix, fēnix 8 AMOLED) – Vorlage, Testuhr Venu 2S.
  2. Rund, MIP, nur Tasten (fēnix 6/7, Forerunner 255/955, Enduro) – flache Farben, kein Foto, gleiche Anordnung.
  3. Eckig (Venu Sq) – eigenes Layout: Leisten statt Bögen, Knöpfe in einer Reihe.
  4. Instinct (halbrund mit Fenster, einfarbig) – eigenes, sehr schlichtes Layout.
- **Bedienung:** Tasten funktionieren auf allen Modellen; Touch kommt dazu, wo es ihn gibt.
- **Fähigkeiten statt Modellnamen:** Die App fragt ab, was die Uhr kann (Touch, Farben, Speicher, API-Stufe), und schaltet danach Figuren, Animationen und Foto zu oder ab.
- **Untergrenze (Vorschlag nach Speicherprüfung 2026-12-05):** maßgeblich ist der App-Speicher, nicht nur die API-Stufe. Von 176 Modellprofilen haben 140 mindestens 768 KB, 3 weitere 256–512 KB (alle neueren seit etwa 2020, auch Kevins fēnix 5S Plus mit 1280 KB) – dort läuft die volle App. 19 Modelle haben 128 KB (fēnix 5/5S/6/6S, Forerunner 245/645/935, vívoactive 3, Venu Sq 1), 5 Instinct-2-Modelle 96 KB, 9 sehr alte 64 KB. Die volle App mit Figuren wird dort voraussichtlich nicht passen; Vorschlag: Untergrenze 768 KB, kleinere Modelle später höchstens als „schlanke“ Fassung ohne Figuren. Endgültig, sobald die echte App gemessen ist.
- **Testen:** jede Gruppe im Simulator (er hat alle Modelle), am echten Gerät die Venu 2S und Kevins fēnix 5S Plus (240 × 240, einfaches Display, API 3.3, 1280 KB).

## 13. Abnahme (Gegenprobe Wear ↔ Garmin)
Gleiche Testdaten (`uhr20.json`, `uhr24.json` im Emulator-Test) auf beiden Uhren laden, dann je Fall Bild neben Bild:
1. Menü: Start, Favoriten mit Lauf-Setups, Katalog mit Rubriken, Zurück an dieselbe Stelle, nach Training zurück ins letzte Menü.
2. Einstellungen: alle 7 Einträge schalten, Lautstärke Handy/Uhr.
3. Play mit Kette: Aufwärmen → „Weiter mit Hauptteil“ → Dehnen; „Gleich zum Hauptteil“.
4. Timer: Pause, überspringen, X zweimal, Ende mit Dauer, Teilmeldung bei Abbruch.
5. Satz: eintragen, Satzpause mit Krone ±10 s, schweres Gewicht (zweiter Haken), korrigieren, Vorschlag ja/nein/später, Abschluss speichern/verwerfen, nach Unterbrechung weiter.
6. Run mit Handy: Countdown, Zurück im Countdown (Handy hält an), Linse durchschalten bis Strecke, Pause, X-Frage, Stopp halten, Abschluss.
7. Run ohne Handy: GPS-Suche, Auto-Start ab ±15 m, Intervalle, Ziel-Meldungen, Coach, Ansagen übers Handy, Abschluss, Lauf kommt aufs Handy.
8. Handy fällt aus: nach 15 s Ersatz, am Ende ein verbundener Lauf am Handy.
9. App mitten im Lauf beenden: beim nächsten Start „Unterbrochener Lauf gesichert“.
10. Gleiche GPS-Spur auf beiden Uhren ergibt dieselbe Strecke und dieselben Kilometerzeiten wie das Handy (± 1 %).

---

## 14. Entscheidungen (alle getroffen, 2026-12-05)
1. ~~Testgerät~~ erledigt: fēnix 5S Plus (Gruppe C), später Venu 2S (Gruppe A); Tasten-Layout zuerst, weil es 81 von 112 Modellen abdeckt.
2. **Entschieden 2026-12-05 (Kevin: „Ja, so übernehmen“): Garmin-Aktivität standardmäßig aus**, als Schalter in den Uhr-Einstellungen („Auch in Garmin Connect speichern“, Hinweis: dann liegt der Lauf auch bei Garmin). BLOC speichert immer selbst.
3. **Entschieden 2026-12-05: Puls für die Auswertung weiter über Health Connect.** Im Training kommt der Puls direkt von der Uhr mit dem Lauf bzw. den Sätzen (geprüft). Außerhalb des Trainings liest BLOC wie bisher Health Connect; Garmin Connect schreibt dorthin nur in eine Richtung und nicht alles (laut Google u. a. kein HRV, SpO2, teils kein Puls außerhalb von Aktivitäten; bei manchen Nutzern fehlt der Schalter). Daher: kein Fehler, wenn dort nichts von Garmin kommt; Hinweis im Uhr-Bereich, wie man Garmin Connect mit Health Connect verbindet.
4. ~~SDK und Entwicklerkonto~~ erledigt (2026-12-05).

## Grundsätze
Ohne BLOC-Konto, kein Server. Texte DE/EN aus derselben Quelle. Datenschutz und Lizenzseite um Garmin ergänzen. Namen und Logos von Garmin nur beschreibend nennen.
