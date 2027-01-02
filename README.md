# BLOC – Modular Training Builder

Trainings-App für Intervall-Workouts, Krafttraining im Fitnessstudio und Freiluft, Challenges, Aufwärmen & Dehnen und GPS-Läufe. Läuft als PWA direkt
im Browser (Android und iOS), ohne App Store, ohne Konto – **es gibt keinen eigenen Server, der Anbieter bekommt keine
Eingaben** (das ist das Alleinstellungsmerkmal; siehe „Grundsätze“). Deutsch und Englisch.

Dieses Dokument beschreibt den **aktuellen Stand**. Die Geschichte der Änderungen steht in [VERLAUF.md](VERLAUF.md)
(nur die letzten Wochen) und in [docs/VERLAUF-Archiv.md](docs/VERLAUF-Archiv.md) (alles davor).

## Grundsätze

- **Lokal, ohne Server:** keine Konten, keine Werbung, kein Tracking, keine Fremd-Skripte, keine Anfragen an Dienste aus dem Web-Code.
  Neue Funktionen dürfen nichts davon aufweichen (zum Beispiel keine Karten- oder Höhen-Dienste, kein Cloud-Sync).
  Bei einer späteren Store-App gilt dasselbe: Code im Paket mitliefern, keine Remote-Adresse, keine Live-Update-Dienste.
- **Datenversprechen nur so, wie es stimmt:** „Kein Konto, kein Tracking. Wir sammeln keine Trainingsdaten.“ Nie „alles bleibt auf dem Handy“:
  Mit einer Uhr-App gehen Daten über Google-Play-Dienste (ohne Bluetooth über die Google-Cloud) bzw. Garmin Connect. Neue Datenwege immer in `privacy.html` (DE und EN) nachtragen.
- **Keine Build-Schritte:** Vanilla-JavaScript, die Dateien werden so ausgeliefert, wie sie im Repository liegen.
- **Deutsche Bezeichner und Kommentare**, Speicher in `localStorage`.

## Begriffe

**Übung → BLOC → Training → Trainingsplan** (EN: Exercise → BLOC → Session → Training plan, kurz: plan).

- **Übung:** eine einzelne Bewegung.
- **BLOC:** Übungen, die zusammengehören, mit Sätzen oder mit Timer. Ein Timer-Abschnitt wie „6 × 30 s“ heißt **Intervall**.
- **Training:** was man an einem Termin macht: ein oder mehrere BLOCs, optional ein Run. Ein Training kann mehrere Wochentage haben und seine Einträge reihum durchlaufen.
- **Trainingsplan (Plan):** mehrere Trainings über Wochen.
- **Workout:** nur der Name des Bereichs neben Run und Mobility & Stretch.

Interne Namen (`programme`, `stPlaene`, `plan`, `workouts`, `blocks`) bleiben unverändert. Ältere Abschnitte unten nennen teils noch die früheren Wörter.

**Einstiege:** Nur für heute: Überrasch mich, BLOC bauen (Mit Sätzen · Mit Timer). Für mehrere Wochen: Plan erstellen lassen, Plan selbst bauen.

## Aufbau der App

**Unten eine Leiste** (nur auf den Hauptseiten): **Start · Suche · Kalender · Statistik · Einstellungen** (im Aussehen New: **Heute · Tools · Fortschritt · Kalender** mit rundem Hauptknopf, siehe Designs).

**Startseite:** Wochenzeile (Trainings dieser Woche), Favoriten (☆, höchstens vier sichtbar) und die Bereiche in der
Reihenfolge **Workout, Timer, Run, Mobility & Stretch** (langes Drücken zum Sortieren). Welche Bereiche sichtbar sind,
stellt man unter **Einstellungen › Fokus** ein (ausgeblendete Bereiche bleiben über die Suche erreichbar).

| Bereich | Inhalt |
|---|---|
| **Workout** (seit 2026-10-10, früher Air und Studio; intern `katalog`, Routen `#library` und `#timers` führen hierher, `js/11b-katalog.js`) | Drei Reiter: **Katalog** (fertige Workouts, ganz vorn der Schalter **Fitnessstudio · Freiluft**; Programme fürs Fitnessstudio: Ganzkörper, Legday, Arme, Tiefenmuskulatur) · **Übungen** (alle Übungen von Air und Studio nach Bereichen: Brust, Rücken, Schultern, Arme, Bauch & Rumpf, Beine & Po, Cardio & Ausdauer, Eigene) · **Meine** (eigene Workouts mit Timer und Pläne). Die Bereiche sind zugeklappt, zu Beginn stehen nur die Überschriften; mit Filter oder Suche stehen die Treffer offen. Zwei Einstiege unter den Reitern: **Überrasch mich** (fragt Zeit und Ausrüstung) und **Workout planen** (Plan-Bau auf den Bereichen, oben die Körperkarte des Plans; „Mit Timer starten“ macht aus dem Plan ein Workout, in dem Air- und Studio-Übungen hintereinander laufen). Pro Übung eine Karte: Gewicht × Wiederholungen mit Pause, „Letztes Mal“ zum Übernehmen, Satztypen (Aufwärmen, Drop, bis Versagen), Verlauf, Steigerungsvorschlag (doppelte Progression), Scheibenrechner bei Langhantel-Übungen und einem Umschalter Satz für Satz ↔ Timer (für Übungen ohne Gewicht: ein Timer-Block); die Statistik zeigt Bestgewicht, geschätztes 1RM und Volumen mit Rekord-Stern. Ein Plan ist ein Programm: je Übung Sätze, Wiederholungen, Gewicht und Pause gleich auf der Plan-Seite einstellen; „Selber bauen“ im Baukasten führt ohne Zwischenfenster in die Übungsauswahl. Derselbe Filter im Katalog und bei den Übungen (gemeinsam gespeichert): Gruppe, Ausrüstung („Fitnessstudio“, Kabel, Langhantel, Kurzhantel & Kettlebell, Stange & Barren, Widerstandsband, Körpergewicht), Körperkarte mit Detailansicht. Neue Pläne und neue Workouts mit Timer stehen erst mit **„Speichern“** in Meine (davor sind sie Entwürfe; Verlassen fragt nach: Speichern · Verwerfen); bereits gespeicherte sichern jede Änderung selbst. **Fitnessstudio-Übungen gehen überall hinein** (Baukasten, Langdruck, Tauschen, Überrasch mich mit Chip „Fitnessstudio“, Plan nach Gewichtung mit Ort); bei ihnen steht Gewicht × Wiederholungen vorn (Kachel „40 kg · 3 × 12“, Deckblatt „Mit Gewichten trainieren“ legt einen Plan an), der Timer ist ein zweiter Knopf. Farben: Symbole schwarz/weiß, Freiluft blau, Fitnessstudio Rot, Workout selbst BLOC-Orange, Mobility & Stretch grün, die übrigen Bereiche schwarz/weiß; im Plan-Bau klebt der Plan mit den gewählten Übungen unter der Kopfzeile |
| **Run** (intern `run`) | GPS-Lauf: Countdown, Zeit, Strecke, Pace, Kilometer-Zwischenzeiten, Route (ohne Karte, nur als Linie), Ansagen, **Intervall-Lauf** (Laufen/Gehen), **Auto-Pause** (Stehzeit wird herausgerechnet), Abdunkeln, Name und Notiz, GPX-Export. Im Lauf lösen alle Knöpfe erst nach 3 s Halten aus |
| **Mobility & Stretch** (intern `warm`, `js/17-aufwaermen-einstellungen.js`) | Aufbau wie das Workout: Reiter **Katalog** (Abteilungen **Meine** · **Workoutkatalog** · **Übungskatalog**, dort „Eigene Übung anlegen“) und **Baukasten** (**Überrasch mich** nach Dauer und Körperregion, **Selber bauen**); darunter die Art Aufwärmen | Dehnen, Körperregionen als Filter |

**Speicherformat:** `db.v` zählt die Fassung (3 = ohne Summit). Laden, Import und Schnappschuss laufen über `dbAusRoh` und `dbMigrieren` (`js/01-basis.js`); jede Formatänderung bekommt dort eine Stufe. Summit (Challenges) wurde in Stufe 3 entfernt; alle Daten dazu werden beim Laden gelöscht.

**Trainingsplan** (früher Path; Kachel unter Tools, `js/21-koerper.js`): die Liste der Trainingspläne (Einträge der Reihe nach, Wochenplan, Kalender), „Neuer TrainingsBLOC“, ohne Reiter; Zurück führt nach Tools. Fortschritt und Deep Dive stehen seit 2026-11-08 zusammen auf der Seite **Fortschritt** (dritter Reiter der unteren Leiste, `js/24-fortschritt.js`): frei zusammenstellbare Kacheln im versetzten Raster (Masonry). Standard: Tage am Stück, gehobenes Gewicht (kg), Gewichte & Verläufe je Übung; unten „Weitere Auswertungen hinzufügen“ (24 Auswertungen: Zahlen, Gewichte & Verläufe, Training, Bereiche, Muskeln). Kachel lange drücken und ziehen verschiebt sie, auf die Fläche „Entfernen“ gezogen (oder nach dem Halten im Menü) verschwindet sie; Auswahl und Reihenfolge in `settings.fortschrittKacheln`. Die Inhalte liefern `statModule` (`js/12-uebung-statistik.js`) und `ddModule` (`js/21-koerper.js`; Muskel-Kacheln immer für die laufende Woche).

**Plan-Assistent** (2026-11-09, `js/25-plan-assistent.js`, Regeln und Quellen in `docs/PLAN-ASSISTENT.md`): Workout-Builder › „Trainingsplan erstellen lassen“ (auch auf der Trainingsplan-Seite). Ein Fenster fragt mit den vorhandenen Attributen: Ziele (Mehrfachwahl), Muskeln über die Körperfigur, Aktivität, Intensität (Anfänger bis Schwer), Trainingstage, Zeit, Geräte (zuerst, „Keine Geräte“ möglich), Trainingsart (Fitnessstudio, Calisthenic-Park, Körpergewicht), BLOC-Bereiche (Workout, Run, Mobility & Stretch), Einschränkungen, Impact, anderen Sport. Daraus entsteht je Trainingstag ein normaler, editierbarer TrainingsBLOC (`p.gen`, `p.gruppe`; Teile: Aufwärm-Workout, eigener BLOC mit Sätzen oder Cardio-Zirkel, `run`; Dehnen nicht automatisch) samt Kalender-Terminen (Lauftage mit Laufeinstieg Woche für Woche, Leichtwochen markiert, anderer Sport als Kalenderart `sport`). Alter und Planlänge stehen aufklappbar in der Übersicht. Langes Drücken auf eine Karte: Ganzen Plan aus dem Kalender nehmen / in den Kalender übertragen / Plan anpassen / Ganzen Plan löschen, dazu die Aktionen für den einzelnen Tag. Alles lokal, keine Beratung.

**Katalog (2026-10-23):** Workout-Karten zeigen eine kleine Körperfigur mit den trainierten Muskelgruppen (`kkMiniHTML`). Die Ortskarten und Übungskacheln tragen die Farbe des Ortes: Fitnessstudio rot, Freiluft blau, Mobility & Stretch grün (auch in der Auswahl der Trainingspläne). Für Gruppen mit nur ein oder zwei Workouts gibt es 15 zusätzliche zusammengestellte Workouts (`daten.js`, Block „Mehr Abwechslung“), je Gruppe und Ort mit höchstens 25 % gleichen Übungen wie in den vorhandenen.

**Aufgabenteilung Fortschritt und Deep Dive** (2026-10-23; seit 2026-11-08 Kacheln derselben Seite „Fortschritt“): **Fortschritt** zeigt Menge und Verlauf über Wochen (Zeit, Serie, Läufe, Volumen, Rekorde, die trainierten **BLOCs im Verlauf** und die gespeicherten Trainings); **Deep Dive** zeigt die Verteilung einer Woche (Häufigkeit pro Muskelgruppe, Muskel-Kalender mit Plan-Vorschau, Balance, Anteil). Beide verweisen aufeinander. Die Kalorien für Radfahrten rechnen mit Rad-Werten nach Tempo, nicht wie Läufe (`runKcal`). Oben auf Fortschritt stehen fest die **Zahlen auf einen Blick** (Tage am Stück, Trainingstage, Trainingszeit, gehobenes Gewicht, bei Läufen Kilometer und Höhenmeter); Antippen springt zum vorhandenen Diagramm oder öffnet den Verlauf als Balken.

**Statistik** (alles lokal berechnet): Kopf mit Trainings der letzten 7 Tage und Serie, Verlauf als Balken (Zeit oder
Anzahl, **Woche · Monat · Jahr**, nach links wischen für früher, so weit Daten da sind), Kalender der letzten 4 Wochen
(einklappbar), je Bereich eine Karte (Run: Kilometer pro Zeitraum, Pace-Verlauf, Rekorde;
Workout: Muskelgruppen der letzten 7 Tage; Air und Studio laufen hier seit 2026-10-10 als eine Karte). Nur Bereiche, die im Fokus an sind; der am meisten genutzte steht oben, Run
und Mobility & Stretch immer unten.

**Was ein „Training“ ist:** Alle Timer-Einträge mit höchstens 60 Minuten Abstand gelten als ein Besuch; die Trainingszeit
läuft vom ersten Start bis zum Ende des letzten Timers (`besuche()` in `js/01-basis.js`). Läufe zählen einzeln.

**Nachtragen und bearbeiten:** `js/12b-nachtragen.js` (Kalender, Karte „Gespeicherte Trainings“); nachgetragene Einträge tragen `hand:1`.

**Timer:** Vollbild mit Fortschrittsring, Figur der Übung, Sprachansagen (ab Werk aus), Töne im Voraus geplant.
In der Android-App spielt `Klaenge.java` fertige Klangdateien (`android/app/src/main/assets/klaenge/`, neu bauen mit
`node scripts/klaenge-bauen.mjs`), im Browser rechnet `js/18-audio.js` sie einmal vor.
Musik anderer Apps läuft weiter.

**Akustischer Taktgeber** (Ziel „Tempo“ im Lauf, `js/16f-taktgeber.js`, `Taktgeber.java`): klickt ab dem Start, solange man langsamer
ist als die Zielpace, bis 20 s/km Rückstand stufenlos schneller. Einstellbar: an/aus und Lautstärke.

**Tempo der App:** `js/00-geraet.js` erkennt Android, schwache Geräte und alte Webansichten (`data-ruhig`: deckende Flächen statt Glas).
Zugeklappte Katalogbereiche enthalten nur Hüllen (`data-spaet`), gefüllt wird beim Aufklappen (`katFuellen`, `js/11b-katalog.js`).

**Figuren:** Strichfiguren als Skelett mit Gelenken (`ILLU_POSES`/`ILLU_SEQ` in `daten.js`).

## Designs

**Helligkeit: System · Hell · Dunkel** (Nacht entfällt seit 2026-10-23; gespeicherte Stände wechseln zu Dunkel). Farben nach 60-30-10: ruhige Flächen, Bereichsfarben je Bereich, Akzentfarbe nur für
die Hauptaktion, das Logo und die Arbeitsphase im Timer. „Ausgewählt“ ist ruhig (`--sel-bg`/`--sel-text`).

**Aussehen: nur Modern** (das frühere „Classic“ ist seit 2026-10-23 aus dem Code entfernt; es gibt keine Auswahl mehr, `data-layout="new"` wird in `applyTheme` immer gesetzt; Standard bei einem frischen Start: Dunkel). Der Look steht in
`layout-new.css` (alles unter `:root[data-layout="new"]`, gesetzt in `applyTheme`): größere Rundungen mit kleiner Ecke oben links, ruhige
Konturen, Wochenpunkte weiß / orange / Ring, die untere Leiste als schwebende Pille mit orangenem aktivem Reiter. Dazu ändert „New“ die
Navigation: unten **Heute · Tools · Fortschritt · Kalender** (Trainingsplan als Kachel unter Tools); Suche und Einstellungen sind Symbole oben auf
Heute und Training (`kopfSymboleNeu` in `js/03-router.js`); die Bereiche (Workout, Mobility & Stretch, Timer, Run) stehen
als Fotokarten auf der neuen Seite **Training** (`#training`, `renderTraining` in `js/05-suche.js`); auf Heute ersetzt der **Workout-Builder**
(Überrasch mich · Selber bauen, `builderKarteHTML`) die Bereichsliste. Fotos für New: `img/neu-*.jpg` und `img/neu-builder.webp`. Das frühere
Design C60 (Kassetten-Look mit Walzenzähler) gibt es nicht mehr; gespeicherte Stände und Sicherungen mit den alten Designs (C60, Retro, Tapedeck, Nacht) werden beim Laden still zugeordnet (`migrateTheme`: Hell bzw. Dunkel); der frühere einmalige Hinweis auf der Startseite ist entfernt.

**Glas-Design** (2026-10-23, nur Modern in Dunkel; `data-glas` am Wurzelelement, gesetzt in `applyTheme`, auch bei „System“ auf einem dunklen Gerät): Das Foto der Run-Seite liegt geblurrt und abgedunkelt hinter allen Seiten (`div.glas-bg` in `index.html`, Werte wie `.run-bg`), Karten sind halbtransparentes Glas (`--surface`), Figuren und Symbole sind weiß, Orange bleibt der Hauptaktion. Hell bleibt unverändert. Timer, Satz-Training und Run behalten ihr eigenes dunkles Aussehen; solange sie offen sind, ist auch die Statusleiste des Handys dunkel (`leistenFarbeAbgleichen`, Meta-Feld `theme-color`). Die Figur im Timer ist seit 2026-10-23 um 30 % kleiner, damit sie auf kleinen Handys passt.

## Daten und Sicherheit

- Alles liegt im `localStorage` (`sporttimer-data-v1`); die App bittet den Browser um dauerhaften Speicher.
- **Trainingsverlauf:** `history` hält 31 Tage einzeln, ältere Einträge werden als **Wochensummen** (`settings.statW`, über
  Jahre) behalten. Läufe (`settings.runs`) bleiben vollständig.
- **Sicherung speichern/einlesen** in den Einstellungen (JSON); **Schnappschuss** alle 7 Tage automatisch in IndexedDB.
- **Einlesen ist abgesichert** (Sicherung, Schnappschuss, Teilen-Link): `idBereinigen` und `streckenSauber` in `js/01-basis.js` beschränken Kennungen auf Buchstaben, Ziffern und `_ : . -`, halten Laufstrecken als reine Zahlenpaare und entfernen `__proto__`. Hintergrund: Kennungen landen in Attributen von Oberflächen-Code, eine fremde Datei darf dort nichts einschleusen. Neue Felder mit Kennungen in `ID_FELDER`/`ID_LISTEN` eintragen.
- **Workouts teilen:** als Link (`#import/…`) oder in der App als Datei `bloc-workout-….bloc` (Teilen-Menü). Öffnen über Einstellungen, Daten, „Workout-Datei öffnen“ (`workoutDateiOeffnen`, `js/13-teilen-editor.js`); gelesen wird nur der Code, geprüft wird wie beim Link. Eingang von außen: siehe „BLOC-Dateien (.bloc)“ unten; Web-Links (Deep Links) gibt es weiter nicht.
- **Pläne und Übungen teilen (2026-11-04):** TrainingsBLOC (`programmTeilen`), BLOC (`planTeilen`) und eigene Übung (`uebungTeilen`) gehen in der App und im Browser als Datei (`bloc-trainingsplan-….bloc`, `bloc-plan-….bloc`, `bloc-uebung-….bloc`, JSON mit `bloc: "programm" | "plan" | "uebung"`, gemeinsamer Ausgang `dateiTeilenBloc`). „Workout- oder Plan-Datei öffnen“ erkennt die Art, prüft alles (`customSauber`, `planAusShare`, `draftFromShare`) und legt erst nach einem Tipp an. Keine Gewichte, kein Verlauf in der Datei.
- **Content-Security-Policy:** im Web in `index.html` (nur eigene Quellen, keine Inline-Skripte; auf `main` und `capacitor` gleich, der Einheitstest prüft sie), in der App beim Bauen ersetzt (`scripts/www-bauen.mjs`, mit `'unsafe-inline'` für Skripte, weil Capacitor seine Brücke inline einfügt). Neue externe Quellen (Schriften, Bilder, Verbindungen) werden dadurch blockiert.
- **Alle Daten löschen** (`alleDatenLoeschen`, `js/14-einfuehrung-sicherung.js`) entfernt alle `sporttimer-`-Schlüssel, den Schnappschuss und in der App die BLOC-Dateien im Cache. Neue Speicherorte dort ergänzen.
- Offene Rechtsfragen vor einer Veröffentlichung: [docs/DATENSCHUTZ-PRUEFUNG.md](docs/DATENSCHUTZ-PRUEFUNG.md).
- Datenschutzerklärung: [privacy.html](privacy.html) (bei neuen Funktionen mit Daten, Berechtigungen oder Verbindungen mit aktualisieren; Stand-Datum oben nachziehen).

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Gerüst (lädt `app.css`, `texte.js`, `daten.js` und die Teile in `js/`) |
| `app.css` | Gestaltung aller Designs |
| `layout-new.css` | Aussehen „New“ (nur Regeln unter `:root[data-layout="new"]`) |
| `js/01-basis.js` … `js/20-walzen-start.js` (dazu `js/11b-katalog.js`) | Programmlogik in 22 Teilen (je ein Themenbereich: Basis und Speicher, Bibliothek, Router, Start, Suche, Studio, Körperkarte, Statistik, Editor, Lauf, Audio, Timer-Motor, Katalog …). Es sind gewöhnliche Skripte, die **nacheinander im selben Gültigkeitsbereich** laufen (Reihenfolge = Reihenfolge der `<script>`-Zeilen in `index.html`). **Regel:** Code, der schon beim Laden ausgeführt wird (z. B. `var state = { db: loadDB() }`), darf nur Funktionen aus demselben oder einem früheren Teil aufrufen – beim Laden sind spätere Teile noch nicht da. Deshalb stehen die Verlauf-Hilfen für `loadDB` am Ende von `01-basis.js`. Funktionsaufrufe innerhalb von Funktionen sind unkritisch. |
| `texte.js` | Alle Oberflächentexte Deutsch/Englisch, **ein Schlüssel pro Zeile** (gut zu vergleichen) |
| `quellen.html` | Quellen und Hintergrund: woran sich BLOC orientiert, was eigene Zusammenstellung ist (aus der App verlinkt) |
| `daten.js` | Inhalte: Übungen, Workouts, Challenges, Anleitungen, Muskeln, Figuren (`window.BLOC_DATEN`) |
| `sw.js` | Service Worker für Offline-Betrieb; **einzige Stelle der Versionsnummer** (`FASSUNG`) |
| `schnelltest.html` | Automatischer Klicktest (nur lokal) |
| `docs/TESTPLAN.md` | Checkliste für das, was der Browser-Test nicht kann (Ton, GPS) |
| `docs/FACHPRUEFUNG.md` | Checkliste für eine fachliche Prüfung der Inhalte durch Trainer/Sportwissenschaft/Physiotherapie |

## Neue Fassung veröffentlichen

1. `FASSUNG` in `sw.js` erhöhen und dieselbe Nummer als `?v=…` an `app.css`, `texte.js`, `daten.js` und alle `js/…`-Dateien in `index.html` (ein `sed` über die alte Nummer genügt); neue Teile in `js/` außerdem in `sw.js` (`GRUNDGERUEST`) eintragen.
2. Schnelltest laufen lassen (siehe unten).
3. Alle geänderten Dateien gemeinsam hochladen bzw. committen und nach `main` pushen. GitHub Pages: <https://blocappbuilder.github.io/BLOC/>
   (nach dem Push dauert die Auslieferung eine Minute).
4. In `VERLAUF.md` kurz festhalten, was sich geändert hat.

## Testen

```bash
python -m http.server 8788
```

Dann `http://localhost:8788/schnelltest.html?auto` öffnen. Der Test klickt sich durch alle Bereiche (inkl. Run mit
simuliertem GPS, Auto-Pause, Intervall, Statistik, Fokus), legt den gespeicherten Stand vorher beiseite und stellt ihn danach
wieder her. Was er **nicht** prüfen kann (echte Töne, echtes GPS, Wake Lock), steht in [docs/TESTPLAN.md](docs/TESTPLAN.md).

## Android-App (Capacitor)

Die Web-App steckt unverändert in einer Android-Hülle (Capacitor 8). Der Web-Code bleibt die einzige Quelle; `js/00-native.js` ist die Brücke zu Gerätefunktionen und fällt im Browser auf die Web-Varianten zurück (`IST_NATIV` ist dort `false`).

**Was die App anders macht:** GPS läuft als Vordergrund-Dienst (Hinweis in der Statusleiste), damit der Lauf auch bei gesperrtem Bildschirm zählt · Display-an über das Plugin statt Wake Lock · Sicherung und GPX gehen über das Teilen-Menü (Drive, Dateien, Mail) · kein Service Worker, die Dateien liegen im Paket · kein Installationshinweis. Plugins: Filesystem, Share, KeepAwake, BackgroundGeolocation, LocalNotifications (nur die Erlaubnis für den Hinweis).

**Gehärtet (2026-11-03):** Standort-Dienst des Plugins nicht exportiert (Manifest), WebView-Debugging aus (`capacitor.config.json`), alte Sicherungs-, Workout- und GPX-Dateien im Cache werden beim Start gelöscht (`nativCacheAufraeumen`). Bewusst offen: Debug-Build bleibt debuggable (nur ein Release mit eigener Signatur ändert das), `useLegacyBridge` und INTERNET-Recht ohne Gerätetest unverändert.

**BLOC-Dateien (.bloc, 2026-11-09):** Geteilte Workouts, BLOCs, TrainingsBLOCs und Übungen sind Dateien mit der Endung `.bloc` (Inhalt unverändert JSON, Typ `application/x-bloc`; Konstanten `BLOC_ENDUNG`/`BLOC_MIME` in `js/13-teilen-editor.js`). Ältere `.json`-Dateien lassen sich weiter über „Workout- oder Plan-Datei öffnen“ laden. Antippen in Chat, Mail oder Dateien öffnet BLOC (`AndroidManifest.xml`: `ACTION_VIEW` für `content://` mit `application/x-bloc`, `application/octet-stream` und dem Pfadmuster `*.bloc`, `ACTION_SEND` für `application/x-bloc`). `BlocDateiPlugin.java` liest die Datei (höchstens 300 KB, nur `content://`, keine neue Berechtigung) beim Start (`onCreate`) und bei laufender App (`onNewIntent`) und gibt sie über `abholen()` an die Seite; `blocDateiVonAussen` (`js/13-teilen-editor.js`) wechselt auf Katalog › BLOCs, fragt „… speichern?“ und legt erst nach dem Tipp an (`workoutDateiText` prüft wie bisher). Läuft gerade ein Training, kommt nur ein Hinweis. Browser/PWA: auf dem Handy keine Dateizuordnung (dort bleibt der Link); installiert am Desktop-Chrome öffnet `file_handlers` im `manifest.json` (+ `launchQueue`) die Datei. Bewusst: Weil viele Apps die Endung nicht kennen und die Datei als „unbekannt“ (`application/octet-stream`) melden, taucht BLOC bei solchen Dateien in „Öffnen mit“ auf; ist es keine BLOC-Datei, kommt „Datei konnte nicht gelesen werden“.

**Voraussetzungen (einmalig):** Node 22 oder neuer, JDK 21, Android Studio (bringt SDK 36 mit). Danach im Projektordner `npm install`.

**Bauen und testen**
1. `npm run sync` baut `www/` (nur die nötigen Dateien, siehe `scripts/www-bauen.mjs`) und gleicht das Android-Projekt ab.
2. `npm run android` öffnet Android Studio; dort ▶ auf einem echten Gerät (USB-Debugging) starten.
3. Prüfen auf dem Gerät: Lauf mit gesperrtem Bildschirm (Strecke zählt weiter, Hinweis in der Statusleiste), Timer-Töne bei gesperrtem Bildschirm, Display bleibt im Timer an, Sicherung exportieren und wieder importieren, GPX teilen, Vibration.

**Neue Fassung für die App:** wie bei der Web-App `FASSUNG` in `sw.js` und `?v=` in `index.html` erhöhen (die App zeigt die Nummer aus dem `?v=`), dann `npm run sync` und neu bauen. Für den Play Store braucht jede Veröffentlichung zusätzlich eine höhere `versionCode` in `android/app/build.gradle`.

**Wichtig:** App-ID `io.github.blocappbuilder.bloc` ist nach der ersten Veröffentlichung im Play Store nicht mehr änderbar. Der Signaturschlüssel (`*.jks`, ist in `.gitignore`) muss sicher gesichert werden, ohne ihn gibt es keine Updates. Daten der Web-Version wandern nicht automatisch in die App (andere Adresse): in der Web-Version unter Einstellungen sichern, in der App importieren.

**Debug-APK ohne Android Studio bauen** (zum Testen auf dem Handy): `JAVA_HOME` auf JDK 21 setzen, in `android/` eine Datei `local.properties` mit `sdk.dir=<Pfad zum Android-SDK>` anlegen (ist in `.gitignore`), dann `gradlew.bat assembleDebug`. Ergebnis: `android/app/build/outputs/apk/debug/app-debug.apk` (auf dem Handy: „Unbekannte Apps installieren“ erlauben oder per `adb install`). Der erste Build dauert einige Minuten.
