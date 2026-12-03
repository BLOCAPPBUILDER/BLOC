# Garmin-Fassung der BLOC-Uhr-App (Start: Dienstag, 2026-12-01)

Vorlage ist die Wear-OS-App **0.20** (`android/wear`, Web-Fassung 2026-12-03-1; Test 19 und Test 20 behoben). Sie wird während des Garmin-Baus nicht umgebaut; Änderungen kommen immer in beide.
Was „1:1“ heißt: gleiche Screens, Abläufe, Texte, Regeln und Auswertung. Unterschiede nur dort, wo Garmin es erzwingt (Liste unten).

## Vorgehen
1. **Werkzeug** (nur mit Kevins OK laden): Connect-IQ-SDK-Manager, SDK, Simulator, VS-Code-Erweiterung. Entwicklerschlüssel lokal erzeugen, nie ins Repo. Kevin braucht ein Garmin-Entwicklerkonto (legt er selbst an).
2. **Machbarkeit zuerst** (halber Tag): leere App im Simulator, Verbindung Handy ↔ Uhr in beide Richtungen, Speicher je Modell, Öffnen der App vom Handy. Erst wenn das steht, Screens bauen.
3. **Entwurf als HTML**: AMOLED rund, MIP rund, Modelle nur mit Tasten. Kevin gibt frei.
4. **Handy: ein Vertrag, zwei Wege.** `js/26-uhr.js` bleibt die einzige Logik. Das native Plugin bekommt neben Wear (Data Layer) einen Garmin-Weg (Connect IQ Mobile SDK).
5. **Uhr bauen in dieser Reihenfolge:** Zeichner und Menü → Timer/Intervall → Satz für Satz → Run/Bike mit Handy → Run/Bike mit eigenem GPS → Einstellungen, Sperre, Abschluss.
6. **Gegenprobe:** je Screen Bild Wear neben Bild Garmin; gleiche Testdaten (dieselben JSON-Nachrichten wie im Emulator-Test); gleiche GPS-Spur muss dieselbe Strecke ergeben.
7. **Test auf echter Garmin**, danach Store.

## Screens und Regeln (Quelle: Java-Datei)
| Screen | Datei | Muss gleich sein |
|---|---|---|
| Menü, Einstellungen | `MenueBildschirm`, `Einst`, `LautBildschirm` | Play, Favoriten, Workout, Mobility & Stretch, Timer, Run, Bike, Einstellungen |
| Heute (Play) | `MenueBildschirm`, `Daten.kette`, `UhrAnsicht.naechsterTeil` | Teile in Reihenfolge, Aufwärmen überspringbar, nach jedem Teil „Weiter mit …“; Lauftermin mit Ziel startet mit einem Tippen |
| Gewichtsvorschlag | `SatzBildschirm.tippOffen` | vor Satz 1 „115 kg?“: Haken, X, Linse = später |
| Katalog, BLOCs, Favoriten | `MenueBildschirm` (`katalog`, `mitFiguren`) | erst die Rubriken der App (`w.g`), dann die Workouts; jede Karte mit bis zu sechs Übungsfiguren und „+n“, in der Mitte bewegt; beim Zurück an derselben Stelle |
| Lauf einstellen | `EinstellBildschirm` | Werte, Grenzen und Schritte kommen vom Handy (`uhrLaufArten`) |
| Run, Bike | `LaufBildschirm`, `GpsLauf` | Linse mit vier Werten und Strecke, Coach, Ziel, Intervalle, Auto-Pause, Sicherung |
| Timer, Intervall | `TimerBildschirm` | X zweimal, Pause, überspringen, kein Wischen |
| Satz für Satz | `SatzBildschirm`, `Sitzung` | X links, Pfeil rechts, Linse = ändern, ohne Speichern raus |
| Lauf beenden | `LaufBildschirm.frageZeichnen` | X fragt Speichern/Verwerfen ab 50 m; ohne Handy misst die Uhr nach 15 s selbst weiter (`ersatz`) |
| Abschluss | `AbschlussBildschirm` | km, Zeit, Ø, Puls, wartet aufs Handy |
| Rahmen | `UhrAnsicht`, `BlocUhrActivity` | Touch-Sperre, Hinweise, Akku, „Kein Puls“, Öffnen vom Handy |

## Nachrichten (gleicher Inhalt, anderer Weg)
| Richtung | Wear | Inhalt | Garmin |
|---|---|---|---|
| Handy → Uhr | `/bloc/uhr` (gezipptes JSON, rund 490 KB roh) | `uhrDaten()` | **nicht im Stück:** nur Listen (Name, Info, Kennung, Rubrik `g`, Kennungen der ersten sechs Übungen); ein Workout erst beim Antippen nachladen und merken |
| Handy → Uhr | `/bloc/lauf`, `/bloc/handy` | Live-Stand, dazu `m:"gespeichert"` mit `sid` (Training am Handy gespeichert: auf der Uhr beenden) | Nachricht, Schritte gestückelt |
| Uhr → Handy | `/bloc/lauf/befehl` | start, pause, t:…, s:…, p:… | Nachricht |
| Uhr → Handy | `/bloc/satz/…` | Sätze, fertig, verwerfen, timer, `tipp` (Vorschlag angenommen oder abgelehnt), `laufstopp` (Stopp einer Handy-Aufzeichnung, `weg:1` = verwerfen) | eigene Warteschlange im Uhr-Speicher, löschen erst nach Bestätigung |
| Uhr → Handy | `/bloc/lauf-uhr/…` | rohe GPS-Punkte | in Stücken mit Nummer und Bestätigung; Punkte laufend in den Uhr-Speicher |
| Uhr → Handy | `/bloc/ton…` | Töne, Lautstärke | Nachricht an einen Dienst der Handy-App |

## Was Garmin anders erzwingt (ehrlich einplanen)
- **Display:** AMOLED nah am Glas-Look; MIP mit wenigen Farben und ohne weiche Transparenz: flach, kontrastreich, ohne Foto.
- **Bedienung:** viele Modelle nur mit Tasten, keine Krone. Jede Aktion braucht eine Taste: START = Mitte, BACK = X, UP/DOWN = Krone, langes UP = Menü.
- **Speicher:** je Modell eigene Grenze; Figuren als fertige Punktlisten statt SVG, Foto klein. Die Figuren der Katalog-Karten kommen je Rubrik beim Öffnen und werden gemerkt (nur die drei sichtbaren Karten im Speicher halten); auf schwachen Modellen unbewegt oder nur die ersten drei.
- **Öffnen vom Handy:** voraussichtlich mit Rückfrage auf der Uhr, nicht still (im Machbarkeitstest prüfen).
- **Voraussetzung:** Garmin Connect muss auf dem Handy installiert sein.
- **Weiterlaufen:** Berichte über Apps, die beim Abnehmen der Uhr trotz Aufzeichnung beendet werden; deshalb Sicherung nach jedem Stück Pflicht.
- **Nicht 1:1 möglich:** Schriftart, genaue Animation, Touch-Gesten auf Tasten-Modellen.

## Entscheidungen für Dienstag
1. Welche Garmin hat Kevin zum Testen, welche Modelle zuerst? (Vorschlag: ein AMOLED-Modell mit Touch und Tasten, dann MIP)
2. Soll die Garmin den Lauf zusätzlich als Garmin-Aktivität aufzeichnen? Dann landet er auch in Garmin Connect, also bei einem fremden Konto. (Vorschlag: aus, als Schalter)
3. Puls für die Auswertung: weiter über Health Connect oder direkt von der Garmin (eigene Einwilligung)? (Vorschlag: wie bisher)

## Grundsätze
Ohne BLOC-Konto, kein Server. Texte DE/EN aus derselben Quelle. Datenschutz und Lizenzseite um Garmin ergänzen. Namen und Logos von Garmin nur beschreibend nennen.
