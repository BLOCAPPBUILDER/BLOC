# BLOC – Testsystematik

Stand: 13.12.2026. Gilt für alle Plattformen, die BLOC ausliefert oder plant:
Web/PWA, Android-App, Wear OS, Garmin, **iPhone** und **Apple Watch**.

Diese Systematik legt fest, **was** vor einer Fassung geprüft wird, **wie** bewertet wird und **womit**.
Sie ersetzt die vorhandenen Tests nicht, sondern ordnet sie ein:

| Datei | Prüft | Ebene |
|---|---|---|
| `einheitstest.html?auto` | Rechenregeln: Volumen, 1RM, Rekorde, Wochenwerte, Suche, Lauf (232 Prüfungen am 13.12.2026) | E1 |
| `schnelltest.html?auto` | Klickwege durch alle Bereiche, Run mit simuliertem GPS (54 Abschnitte) | E2 |
| `docs/TESTPLAN.md` | Gerätetest: echte Töne, echtes GPS, Sperrbildschirm, Offline | E4 |
| `docs/FACHPRUEFUNG.md` | Fachliche Prüfung der Inhalte | E5 |
| `docs/DATENSCHUTZ-PRUEFUNG.md`, `docs/RECHTSPRUEFUNG-OFFEN.md` | Datenschutz und Recht | E5 |

**Warum es diese Systematik braucht:** Am 13.12.2026 waren beide automatischen Tests grün (232/232 und 54/54).
Ein Durchgang als neuer Nutzer fand trotzdem in gut einer Stunde **3 hohe und 13 mittlere Befunde**, zum Beispiel
Sackgassen, ein verlorenes Training nach App-Abbruch und widersprüchliche Zahlen. Die Automatik prüft, ob Regeln
*so funktionieren, wie sie gebaut sind*. Ob sie für Menschen *sinnvoll* sind, prüft sie nicht. Dafür sind die Ebenen E3 bis E5 da.

---

## 1. Grundsätze

1. **Jede Fassung, dieselben Schritte.** Was geprüft wurde und was nicht, steht im Testbericht (Vorlage in Abschnitt 12).
2. **Jeder behobene Fehler bekommt einen automatischen Test** in `einheitstest.html` oder `schnelltest.html`, sofern technisch möglich.
   Sonst kommt er wieder.
3. **Bewertet wird nach festen Kriterien und Gewichten** (Abschnitt 3), nicht nach Gefühl.
4. **Jede ausgelieferte Plattform wird geprüft.** Was auf einer Plattform nicht prüfbar war, steht ausdrücklich im Bericht.
5. **Die BLOC-Grundsätze sind selbst Prüfkriterien:** kein Konto, kein Server, kein Tracking, keine Fremd-Skripte, alle Daten auf dem Gerät.
6. **Erst nachstellen, dann melden.** Jeder Befund hat Schritte zum Nachstellen, ein erwartetes und ein tatsächliches Ergebnis.

---

## 2. Die fünf Prüfebenen

| Ebene | Was | Womit | Wann | Dauer |
|---|---|---|---|---|
| **E1 Rechenregeln** | Formeln, Statistik, Speicherformat, Einlesen von Dateien | `einheitstest.html?auto` | jede Fassung | ca. 1 min |
| **E2 Klickwege** | Hauptwege der Oberfläche | `schnelltest.html?auto` (Web); später Maestro für die Apps (Abschnitt 10) | jede Fassung | ca. 4 min |
| **E3 Nutzer-Drehbücher** | Personas lösen echte Aufgaben, mit Abbrüchen und Grenzfällen (Abschnitte 5–7) | Mensch oder Claude im Browser, Handyformat 375 × 812 und 320 × 568 | jede Fassung: geänderte Bereiche plus eine Persona im Wechsel; vor einem Store-Release alle | 30–90 min |
| **E4 Gerätetest** | Ton, GPS, Sperrbildschirm, Uhr, Puls, Hinweise, Akku | echtes Gerät je Plattform, `docs/TESTPLAN.md` plus Abschnitt 8 und 9 | bei Änderungen an Timer, Lauf, Uhr oder nativem Code; vor einem Store-Release | 30–60 min je Plattform |
| **E5 Fach- und Rechtsprüfung** | Trainingslehre, Texte, Quellen, Datenschutzerklärung, Store-Angaben | `FACHPRUEFUNG.md`, Rechtsprüfung | neue Inhalte oder Texte; vor einem Store-Release | – |

Testumgebung im Browser (bewährt): eigener Port je Lauf, `127.0.0.1` statt `localhost` für die automatischen Tests,
je Testlauf ein neuer Tab. Für E3 immer mit **leerem Speicher** beginnen (frisches Gerät), danach mit einem
gefüllten Stand (Sicherung mit 3 Monaten Daten).

---

## 3. Qualitätsmodell und Bewertung

Angelehnt an das Qualitätsmodell der Norm ISO/IEC 25010, zugeschnitten auf BLOC. Jedes Kriterium bekommt 1 bis 5 Punkte.

| Kriterium | Gewicht | Prüffragen | Messgröße |
|---|---|---|---|
| **K1 Funktion & Logik** | 20 % | Tut jede Funktion, was sie verspricht? Passen die Regeln zusammen (Filter, Plan, Statistik)? Gibt es Sackgassen? | Zahl der S1/S2-Befunde, Konsistenzprüfungen in Abschnitt 7 |
| **K2 Zuverlässigkeit & Daten** | 20 % | Geht bei Abbruch, Neustart, vollem Speicher oder defekten Daten etwas verloren? Läuft der Timer pünktlich? | Unterbrechungskatalog U1–U14 bestanden (x von 14) |
| **K3 Bedienbarkeit & Einstieg** | 20 % | Versteht ein neuer Mensch ohne Hilfe, was zu tun ist? Wie schnell startet das erste Training? | Zeit bis zum ersten Training (Ziel unter 2 min, höchstens 5 Tipps), Abbruchstellen in den Drehbüchern |
| **K4 Fachliche Qualität** | 15 % | Sind erzeugte Workouts und Pläne ausgewogen und sicher? Stimmen Texte und Figuren? | Stichprobe: 10 × Überrasch mich, 5 Pläne (Abschnitt 5, Prüfpunkt F) |
| **K5 Datenschutz & Recht** | 10 % | Keine Verbindung nach außen, Einwilligungen vor Puls oder Standort, Datenschutzerklärung aktuell | Netzwerk-Mitschnitt: 0 fremde Anfragen; Checkliste Rechtsprüfung |
| **K6 Plattform & Geräte** | 10 % | Verhalten alle Plattformen sich gleich? Sperrbildschirm, Uhr, Offline? | Plattform-Matrix (Abschnitt 8) |
| **K7 Barrierefreiheit & Darstellung** | 5 % | Haben alle Knöpfe Namen? Tippflächen mindestens 44 × 44? Große Schrift, kleine Bildschirme, Kontrast? | Stichprobe nach WCAG 2.2, Breite 320 und 430 px, Schrift 200 % |

**Punkte je Kriterium**

| Punkte | Bedeutung |
|---|---|
| 5 | keine Befunde oder nur Kosmetik (S4) |
| 4 | einzelne S3-Befunde |
| 3 | mindestens ein S2 oder viele S3 |
| 2 | mehrere S2 |
| 1 | mindestens ein S1 |

- Jeder Befund zählt nur bei **einem** Kriterium, nämlich dort, wo er am meisten stört.
- Wurde ein Bereich **nur in Stichproben** geprüft, gibt es **höchstens 4 Punkte** und den Vermerk „vorläufig“.
- Halbe Punkte nur mit Begründung im Bericht.
- **Gesamtnote** = gewichteter Mittelwert. Als Schulnote: 6 minus Punkte (3,4 Punkte ≈ Note 2,6).

**Freigabe einer Store-Fassung** erst ab 4,0 Punkten und ohne offenen S1-Befund.
Die Note ist absichtlich streng: Ein einziger S2-Befund drückt sein Kriterium auf 3 Punkte. So sagt sie zugleich, ob eine Fassung in den Store darf.

---

## 4. Schweregrade

| Grad | Bedeutung | Beispiel | Regel |
|---|---|---|---|
| **S1 kritisch** | Verlust gespeicherter Daten, Absturz, Gesundheitsrisiko, Datenschutzverstoß | Sicherung lässt sich nicht mehr einlesen | Release-Stopp |
| **S2 hoch** | Funktion falsch, Sackgasse, Verlust eines laufenden Trainings, Falle ohne sichtbaren Ausgang | Training endet ohne Rückfrage, und es gibt keinen Weg zurück | vor dem nächsten Release beheben |
| **S3 mittel** | verwirrend, widersprüchlich, unnötige Schritte | Heute zeigt 0 Min, Fortschritt 2 min | einplanen |
| **S4 gering** | Text, Kosmetik | „1 Sätze“ | gesammelt beheben |

---

## 5. Personas und Drehbücher (Ebene E3)

Jede Persona spielt ihre Aufgabe einmal **ohne** Vorwissen durch. Notiert wird: Anzahl Tipps, Zeit, jede Stelle,
an der man zögert, zurück muss oder aufgeben würde.

| Persona | Ausgangslage | Aufgabe | Prüfpunkte |
|---|---|---|---|
| **P1 Neu, ohne Geräte** | frisches Gerät, Einführung läuft | erstes Training heute | Einführung vollständig sichtbar? Erster Schritt danach klar? Großer ▶-Knopf führt zu einem Training? Zeit bis zum ersten Satz |
| **P2 Zuhause mit Kurzhanteln und Band** | Profil „Fitter werden“ | Überrasch mich, dann Plan erstellen lassen | Findet die Person ohne Vorwissen den Weg zu ihren Hanteln (in BLOC: Trainingsart Fitnessstudio)? Rechnen Überrasch mich und Plan-Assistent die Geräte gleich? |
| **P3 Studio mit Plan** | Plan-Assistent, 3 Tage, Fitnessstudio | 3 Wochen Training mit Gewichten (Datum vorstellen) | Steigerungsvorschlag, Leichtwoche, Nachholen, Plan-Ende, nächster Plan |
| **P4 Läufer:in mit Uhr** | Android-App mit Wear OS oder Garmin (später Apple Watch) | Intervall-Lauf, Puls, Auswertung | Start von der Uhr, Sperrbildschirm, Auto-Pause, Ansagen, GPX |
| **P5 Wiedereinstieg** | Stand mit 2 Wochen Pause und verpassten Terminen | wieder anfangen | Wie wirkt die Startseite? Viel Rot oder ein freundlicher Weg zurück? Leichtwoche? |
| **P6 Handywechsel** | gefüllter Stand | Sicherung auf Gerät A speichern, auf Gerät B einlesen (auch Android → iPhone) | Alles da: Pläne, Kalender, Läufe, Gewichte, Fokus, Uhr-Zuordnung |
| **P7 Englisch** | Sprache Englisch | P1 und P2 auf Englisch | keine deutschen Reste, Einheiten, Ansagen |

**Prüfpunkt F (Fachlich, für K4):** 10 × „Überrasch mich“ mit Standardwerten und 5 Pläne aus dem Plan-Assistenten
mit verschiedenen Profilen. Je Workout prüfen:
- Sind die Grundmuster abgedeckt (Kniebeuge, Hüftbeuge, Drücken, Ziehen, Rumpf)?
- Gibt es höchstens eine Isolationsübung je Muskelgruppe?
- Werden Einschränkungen (Knie, Schulter …) und „gelenkschonend“ überall eingehalten?
- Passt die Dauer?

---

## 6. Pflichtkatalog Unterbrechungen und Grenzfälle (für K2)

| Nr. | Fall | Erwartet |
|---|---|---|
| U1 | App beenden (Neuladen) mitten im **Satz-Training aus einem Plan** | Sätze bleiben, Plan-Bezug („Weiter mit …“, Auswertung) bleibt, Heute zeigt „Training fortsetzen“ |
| U2 | App beenden mitten im **Timer**: gespeicherter Timer, Überrasch mich, Baukasten-Entwurf, Plan als Timer | Hinweis „Timer wurde unterbrochen“ mit Neustart, auch bei Entwürfen; absolvierte Zeit geht nicht verloren |
| U3 | App beenden im **Lauf** | „Unterbrochener Lauf“ auf Heute und Run, Strecke bleibt |
| U4 | Anruf oder Sprachnachricht während Timer oder Lauf | Ton kommt danach wieder, Timer läuft korrekt weiter |
| U5 | Sperrbildschirm 10 min im Timer und im Lauf | Töne pünktlich, Strecke zählt weiter (App); im Browser ehrlicher Hinweis |
| U6 | **Jeder Dialog hat einen sichtbaren Ausgang** (Abbrechen, X oder Zurück). Android-Zurück und iOS-Wischgeste verhalten sich gleich | keine Falle ohne Knopf, vor allem auf dem iPhone (keine Zurück-Taste) |
| U7 | Doppeltipp auf Speichern, Erstellen, Fertig | nichts doppelt angelegt |
| U8 | Speicher voll (über 5 MB) | ehrliche Meldung, Knopf „Jetzt als Datei sichern“, nichts Falsches „gespeichert“ |
| U9 | Gespeicherte Daten beschädigt | kein Absturz, Hinweis mit Weg zur Wiederherstellung (Schnappschuss, Sicherung) |
| U10 | Sicherung einer älteren Fassung oder eines anderen Geräts einlesen | Vorschau, Migration, Schnappschuss vorher |
| U11 | Datum: Mitternacht während des Trainings, Sommerzeit-Wechsel (letzter Sonntag im März und Oktober), andere Zeitzone, Datum zurückgestellt | Trainings landen am richtigen Tag, Wochenwerte stimmen |
| U12 | Offline und Flugmodus | App startet, alles außer GPS-Qualität geht |
| U13 | Sprache wechseln mitten im Ablauf (Plan-Assistent, Timer) | kein Mischtext, nichts verloren |
| U14 | Bildschirm drehen, 320 px Breite, Schrift 200 %, Hell und Dunkel | nichts abgeschnitten, Überschriften sichtbar |

---

## 7. Konsistenzprüfungen (für K1)

| Nr. | Prüfung |
|---|---|
| K-1 | Dieselbe Zahl überall gleich: Wochenminuten und Trainings auf Heute, Fortschritt, Kalender und Uhr (auch bei nicht abgeschlossenen Trainings) |
| K-2 | Begriffe in einem Screen einheitlich (z. B. nicht „Po“ und „Gesäß“ oder „Bauch“/„Core“ und „Bauch & Rumpf“ nebeneinander) |
| K-3 | Einzahl und Mehrzahl in allen Zahl-Texten, Deutsch und Englisch (1 Satz, 1 Krafttag, 1 Übung) |
| K-4 | Plan-Karte, Kalender-Termin und Uhr zeigen denselben Inhalt (z. B. Geh-Lauf statt „Dauerlauf · Frei“) |
| K-5 | Profilangaben (Geräte, Einschränkungen, Niveau, Ziel) gelten überall: Plan-Assistent, Überrasch mich, Baukasten, Uhr |
| K-6 | Gleiche Aktion, gleiches Verhalten: zwei Wege zu „Fertig“ fragen beide nach, wenn noch Sätze fehlen |
| K-7 | Rechtschreibung fester Wendungen („Los geht's“ überall gleich) |

---

## 8. Plattform-Matrix (für K6)

✓ = dort prüfen · – = entfällt · ○ = nur eingeschränkt prüfbar

| Prüfpunkt | Web Android | Web iPhone (Safari) | Android-App | Wear OS | Garmin | iPhone-App | Apple Watch |
|---|---|---|---|---|---|---|---|
| E1/E2 automatisch | ✓ | ○ (WebKit-Test, Abschnitt 10) | ✓ (gleicher Web-Code) | – | – | ✓ | – |
| Timer-Töne bei Sperrbildschirm | ○ | ○ | ✓ | ✓ Vibration | ✓ Vibration | ✓ | ✓ Haptik |
| GPS bei gesperrtem Bildschirm | – | – | ✓ | ✓ | ✓ | ✓ | ✓ |
| Puls | – | – | ✓ Health Connect | ✓ | ✓ | ✓ HealthKit | ✓ |
| Sätze von der Uhr übernehmen | – | – | ✓ | ✓ | ✓ | ✓ | ✓ |
| Uhr ohne Handy in der Nähe | – | – | – | ✓ | ✓ | – | ✓ |
| Zurück-Weg in jedem Dialog | ✓ Zurück-Taste | ✓ nur Knöpfe | ✓ | ✓ | ✓ Tasten | ✓ **nur Knöpfe** | ✓ Krone/Wischen |
| Daten bleiben nach 4 Wochen ohne Nutzung | ✓ | ✓ (nur installiert) | ✓ | – | – | ✓ | – |
| .bloc-Datei von außen öffnen | ○ | ○ | ✓ | – | – | ✓ | – |
| Sicherung zwischen Plattformen | ✓ | ✓ | ✓ | – | – | ✓ | – |
| Hinweise/Erinnerungen | – | – | ✓ | ✓ | – | ✓ | ✓ |

**Mindest-Geräteset:** ein Android-Handy (aktuelles Android), ein kleines Android-Handy oder Emulator mit 320 px,
eine Wear-OS-Uhr, eine Garmin-Uhr (oder Connect-IQ-Simulator), ein iPhone mit aktuellem iOS, eine Apple Watch.

---

## 9. Apple: iPhone und Apple Watch

### Voraussetzungen
- **Ohne Mac geht es nicht:** Bauen, Simulator und Hochladen brauchen macOS mit Xcode. Möglich sind ein eigener Mac
  (z. B. Mac mini) oder ein Mac in der Cloud (z. B. Build-Dienste mit macOS). Auf Windows lässt sich nur der
  Web-Teil mit der WebKit-Engine vorprüfen (Abschnitt 10).
- Apple Developer Program (Jahresgebühr) für Geräte-Tests, TestFlight und App Store.
- Echte Geräte: WatchConnectivity und das Spiegeln von Workouts zwischen Uhr und iPhone funktionieren laut
  Entwicklerberichten im Simulator nur eingeschränkt. Die Uhr-Anbindung daher immer auf echtem iPhone mit Apple Watch testen.

### Was für die iPhone-Fassung neu gebaut und geprüft werden muss
Der Web-Code läuft unverändert. Neu in Swift entstehen müssen die Gegenstücke der Android-Bausteine:

| Android heute | iPhone/Apple Watch | Besonders prüfen |
|---|---|---|
| `BlocTimerPlugin` + `BlocTimerService` (Timer im Vordergrund-Dienst) | iOS kennt keinen Vordergrund-Dienst: geplante lokale Hinweise mit Ton je Phasenwechsel oder Audio-Hintergrundmodus | Töne pünktlich bei gesperrtem Bildschirm; Musik anderer Apps läuft weiter; Stummschalter |
| `BlocUhrPlugin` (Wear OS Data Layer) | WatchConnectivity + eigene watchOS-App | Sätze kommen genau einmal an; Uhr ohne Handy; Wiederholung nach Verbindungsabbruch |
| `BlocPulsPlugin` (Health Connect) | HealthKit | Einwilligung, Ablehnung, nur lesen, Datenschutzerklärung |
| `BlocGarminPlugin` (Connect IQ über Garmin Connect) | Connect IQ Mobile SDK für iOS | Geräteauswahl über Garmin Connect, URL-Schema, gespeicherte Geräte |
| `BlocDateiPlugin` (.bloc öffnen) | Dokumenttyp in der App-Beschreibung, Öffnen aus Dateien, Mail, Chat | höchstens 300 KB, Prüfung wie bisher |
| `Sprecher`, `BlocSprachePlugin` (Sprachausgabe) | AVSpeechSynthesizer | Ansagen bei Sperrbildschirm, Lautstärke über Musik |
| Hintergrund-GPS (Plugin, Android-Dienst) | Standort im Hintergrund (Info.plist, Begründungstexte) | Erlaubnis „Beim Verwenden“ vs. „Immer“, Strecke bei gesperrtem Bildschirm |
| Daten in `localStorage` | **besser in einer Datei oder Datenbank der App** | Es gibt Berichte, dass iOS den Web-Speicher von WebViews bei knappem Speicher leert. Daten nach Update, Neustart und vollem Speicher prüfen |

### Besondere Prüfpunkte iPhone
- **Keine Zurück-Taste:** Jeder Dialog und jeder Vollbild-Ablauf (Satz-Training, Timer, Lauf) braucht einen sichtbaren Ausgang (U6).
- Notch und Dynamic Island, Home-Indikator unten (sichere Ränder), Querformat.
- Dynamic Type (große Schrift), VoiceOver-Stichprobe.
- Stummschalter, Fokus-Modi, Bildschirmzeit.
- **App-Prüfung von Apple (Richtlinie 4.2):** Apps, die wie eine Website im Rahmen wirken, werden oft abgelehnt.
  BLOC braucht im Store klar App-eigene Funktionen (Apple Watch, HealthKit, Hintergrund-GPS, Töne bei Sperrbildschirm).
- Datenschutz-Angaben im App Store („Keine Daten erfasst“) müssen zum Code passen.

### Besondere Prüfpunkte Apple Watch
- Training läuft als Workout-Sitzung weiter, wenn das Handgelenk sinkt oder das Display dunkel ist (Always-On).
- Haptik je Phasenwechsel, Digital Crown, Wasser-Sperre beim Schwimmen bzw. Schwitzen.
- Uhr ohne iPhone in der Nähe: Training starten, Sätze speichern, später abgleichen (U1/U3 auf der Uhr).
- Widget im Smart Stack mit dem nächsten Training.

---

## 10. Werkzeuge: vorhanden und auf dem Markt

| Werkzeug | Wofür | Plattform | Kosten | Empfehlung |
|---|---|---|---|---|
| `einheitstest.html`, `schnelltest.html` | E1, E2 | Web | – | behalten, je Fehler erweitern |
| **Playwright** mit Chromium und **WebKit** | E2 automatisch, auch mit der Safari-Engine, Handyformat, Netz aus | Windows/Mac | frei | **als Nächstes:** findet Safari-Probleme schon vor dem Mac |
| **Maestro** | Klickwege in den fertigen Apps | Android-Emulator und Gerät, iPhone-Simulator | frei (Cloud kostet) | für E2 in der Android- und iPhone-App; bei WebView-Screens Einstellung für die Ansicht der Webseite nötig |
| Appium | Klickwege auf echten iPhones und Android-Geräten, auch WebView | alle | frei | nur wenn Maestro nicht reicht |
| XCTest / XCUITest | native Teile (Watch-App, Plugins) | Mac | frei | für die Swift-Teile |
| Connect-IQ-Simulator, Wear-OS-Emulator, Xcode-Simulator | Uhr-Oberflächen | Windows/Mac | frei | für Darstellung; Verbindung auf echten Geräten |
| Android Studio Profiler, Xcode Instruments | Akku, Speicher, Ruckeln | Android, iPhone | frei | vor Store-Release, Lauf 60 min |
| Lighthouse, axe | Barrierefreiheit, PWA | Web | frei | Stichprobe K7 |
| TestFlight, Play-Konsole (interner Test) | Testpersonen vor Release | iPhone, Android | im Entwicklerkonto enthalten | Beta mit 5–20 echten Personen |
| Geräte-Clouds (z. B. BrowserStack) | viele echte Geräte | alle | kostenpflichtig | nur mit Testdaten, optional |

**Messen ohne Tracking:** Bindung und Abbrüche lassen sich ohne eigenes Tracking über die Store-Konsolen ablesen
(Play-Konsole: behaltene Installationen; App Store Connect: App-Analyse, nur von Personen, die zustimmen).
In der App selbst wird nichts gezählt.

---

## 11. Ablauf je Fassung (Checkliste)

1. `einheitstest.html?auto` und `schnelltest.html?auto` grün (E1, E2).
2. Für jeden behobenen Fehler einen Test ergänzt.
3. E3: Drehbuch für jeden geänderten Bereich und eine Persona im Wechsel (P1 → P7), jeweils mit U1, U2, U6.
4. Konsistenz K-1 bis K-7 für die geänderten Seiten.
5. Bei Änderungen an Timer, Lauf, Uhr oder nativem Code: E4 auf echten Geräten (`docs/TESTPLAN.md`, Abschnitte 8 und 9).
6. Netzwerk-Mitschnitt: keine fremden Anfragen.
7. Bewertungsbogen ausfüllen (Abschnitt 12), Befunde mit Schweregrad, Fassung hochzählen.

Vor einem **Store-Release** zusätzlich: alle Personas, der ganze Unterbrechungskatalog, alle Plattformen, E5, Beta mit Testpersonen.

---

## 12. Berichtsvorlage

```
Testbericht BLOC – Fassung ____  ·  Datum ____  ·  Plattformen ____  ·  geprüft von ____

E1 ___/___ grün   E2 ___/___ grün   Personas: ____   Nicht geprüft: ____

Bewertung       K1 __  K2 __  K3 __  K4 __  K5 __  K6 __  K7 __   Gesamt __ (Freigabe ab 4,0, kein S1)

Befund  | Schwere | Persona/Fall | Schritte zum Nachstellen | Erwartet | Tatsächlich | Plattform | Fundstelle
B-01    | S2      | P2 / –       | 1. … 2. …                | …        | …           | Web       | js/…:Zeile
```

---

## 13. Bewertung dieser Systematik

| Bereich | Abdeckung | Begründung |
|---|---|---|
| Funktion und Logik | hoch | Rechenregeln automatisch, Logik über Drehbücher und Konsistenzprüfungen |
| Abbrüche und Daten | hoch | eigener Katalog U1–U14; bisher die größte Lücke der Automatik |
| Einstieg und Verständlichkeit | mittel bis hoch | Personas und Zeit bis zum ersten Training; echte Testpersonen fehlen noch |
| Plattformen inkl. Apple | mittel | Matrix und Apple-Teil stehen; Automatik für die Apps (Maestro) und ein Mac fehlen noch |
| Akku, Leistung, Datenwachstum | niedrig | nur Stichprobe vor dem Store-Release; Speichergrenze 5 MB im Blick behalten |
| Bindung und Nutzung im Alltag | niedrig | bewusst ohne Tracking; Ersatz: Store-Konsolen und Beta-Gespräche |

**Im Vergleich mit üblichen Verfahren:** Die Ebenen entsprechen den Teststufen nach ISTQB (Einheit, Integration,
System, Abnahme). Die Kriterien folgen ISO/IEC 25010. Die Stichproben für Barrierefreiheit orientieren sich an WCAG 2.2.
Die Prüfung der Datenhaltung lehnt sich an OWASP MASVS an.
Was große Anbieter zusätzlich haben (Nutzungsdaten, A/B-Tests, Gerätefarmen, Testteams), ersetzt BLOC bewusst durch
Drehbücher, Store-Konsolen und eine kleine Beta-Gruppe. Das passt zum Grundsatz „ohne Tracking“.

**Nächste Ausbaustufen:**
1. Playwright mit WebKit für E2.
2. Maestro-Flows für die Android-App.
3. Mac-Zugang und Maestro auf dem iPhone-Simulator.
4. Beta-Gruppe über TestFlight und die Play-Konsole.
