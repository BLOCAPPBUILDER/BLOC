# BLOC – Entwicklungsverlauf

Kurze Notizen zu den **letzten Änderungen** (ab 2026-10-05), jeweils mit der Fassung. Ältere Einträge stehen im
[Archiv](docs/VERLAUF-Archiv.md). Den **aktuellen** Stand beschreibt die [README](README.md).

„Sportwissenschaftler“ meint in diesen Notizen eine KI-gestützte Durchsicht nach veröffentlichten Quellen, keine Prüfung durch eine Fachperson. Eine solche Prüfung steht aus (siehe [FACHPRUEFUNG](docs/FACHPRUEFUNG.md)).

## 2027-01-02 · Freies Training: Sätze eintragen wie im BLOC (Fassung 2027-01-02-3, Handy 35)
- **Kevin:** Layout genau wie im BLOC, angefangene Sätze entfernen können, unten nur „Speichern“, Ton beim Speichern eines Satzes, Schrittwahl weg, Meldung nicht in der Mitte.
- **Jetzt** (js/22, `renderFreiSatz`): dieselbe Seite wie „Satz für Satz“ mit einer Übung, ohne Übungsleiste. Unten „Speichern“ je Satz, erledigte Sätze antippen = ändern oder löschen, derselbe Ton. Nach dem letzten Satz „Nächste Übung“ zurück zur Übersicht; ✓ oben speichert das ganze freie Training. Übungen nach Zeit laufen mit „Los“.
- **Stift** neben dem Ziel: Sätze, Wiederholungen oder Zeit, Pause und Notiz (stehen beim BLOC auf der BLOC-Seite). Satztyp (Aufwärmen, Drop) gibt es hier wie im BLOC nicht mehr.
- **Übungskarte** außerhalb (Suche, Katalog): Schrittwahl und „≈ %“ sind weg, der Ton kommt auch dort. Früher gewählte Schritte gelten weiter.
- **Fehler:** Meldungen mit Knopf („Eigenes Training“) saßen zur Hälfte links außerhalb (`translateX(-50%)` blieb stehen).

## 2027-01-02 · Freies Training als feste Rubrik im Uhr-Menü (Wear 0.30-test und Garmin, Web unverändert)
- **Kevin:** soll direkt bei Favoriten, Workout usw. eine eigene Rubrik sein. Bisher war der Eintrag ausgeblendet, solange die Uhr keine Stern-Übungen vom Handy hatte.
- **Jetzt:** Er steht immer unter „Favoriten“. Ohne Stern-Übungen zeigt er „0 Übungen“ und innen den Hinweis, sie in BLOC mit Stern zu merken.

## 2027-01-02 · Freies Training auf der Uhr, Pixel Watch und Garmin (Fassung 2027-01-02-2, Handy 34, Wear 0.29-test)
- **Kevin:** Auf der Uhr durch die Favoriten scrollen und frei trainieren, auch auf der Garmin. „Favoriten“ und „Freies Training“ sind zwei eigene Einträge im Menü.
- **Uhr:** „Freies Training“ zeigt die Stern-Übungen mit Sätzen und Gewicht. Antippen öffnet die Übung; sind ihre Sätze und die Pause vorbei, geht es zurück zur Liste. ⏭ und Zurück führen auch dorthin, das Training bleibt offen („Offen · 3 Sätze“). Beendet wird nur über „Training speichern“.
- **Handy** (js/26): schickt höchstens 60 Stern-Übungen mit (`uhrFrei`, Garmin-Stück `fr`), Dehnübungen nicht, weil sie keine Sätze haben. Sätze von der Uhr zählen als freies Training und nie in einen BLOC (`l.f`).
- **Geprüft:** ganzer Ablauf bis zum Speichern im Wear-Emulator und im Garmin-Simulator (Venu 2S, fēnix 5S Plus), jeweils ohne echte Handy-Verbindung; neuer Einheitstest für den Weg Handy ↔ Uhr. Auf echten Uhren mit Handy noch nicht ausprobiert.

## 2027-01-02 · Sperre gegen fremde Quellen in der Web-Version wieder da (Fassung 2027-01-02-1, Handy 33)
- **Fehler:** Die Content-Security-Policy stand nur auf `main` in `index.html` und ging am 14.11.2026 beim Angleichen der Zweige verloren (8e14719). Die Android-App hatte ihre eigene durchgehend.
- **Jetzt:** Sie steht auf beiden Zweigen gleich in `index.html`; `scripts/www-bauen.mjs` ersetzt sie für die App durch deren Fassung. Der Einheitstest prüft, dass sie da ist und ein fremdes Bild blockiert.

## 2027-01-01 · Übungskacheln flüssig, auf Kevins Pixel 10a gemessen (Fassung 2027-01-01-4, Handy 32)
- **Ursache:** Jedes Bild einer bewegten Figur ließ das Handy auch Kachel, Schrift und die 42 langen Vektorpfade der Höhenlinien neu zeichnen. Betroffen waren alle Seiten mit Übungskacheln, auch die aufgeklappten Bereiche in „Übungen auswählen“. Im Emulator war das nicht zu sehen.
- **Jetzt** (design-ivory.css): Auf Android liegt jede bewegte Figur in den Kacheln auf einer eigenen Ebene. Die Höhenlinien der Kacheln sind fertige Bilder (`img/hoehenlinien-*-kachel.webp`, `scripts/hoehenlinien-bauen.mjs`). Aussehen gleich.
- **Gemessen** per USB auf dem Pixel 10a, helles Design, je zwei Durchgänge, Stile in der laufenden App eingesetzt: im Stand 300 → 12 ms je Bild, langsamstes Prozent beim Scrollen 350–400 → 15–20 ms; „Übungen auswählen“ 300 → 14 ms und 300–450 → 18–53 ms. Grafikspeicher rund 1,5 → 0,5 GB. Dunkles Design auf dem Handy noch nicht gemessen.

## 2027-01-01 · Höchstens ein Burpee je Training, auch bei „Intensiv“ (Fassung 2027-01-01-3, Handy 31)
- **Fehler:** Die Sperre gegen einen zweiten Burpee galt nur bei „Mittel“. Bei „Intensiv“ kam selten einer dazu, mit mehreren Burpee-Sternen fast immer (139 von 168 Auslosungen).
- **Jetzt** (js/13, `spZweiterBurpee`): eine Regel für Ziehen, Lückenschluss, Angleichen der Dauer, „Nach Schwerpunkt“ und Tauschen. Ausgelost: 0 von 1.920 mit zwei Burpees, Dauer unverändert getroffen.

## 2027-01-01 · Freies Training: Öffnen, Rubriken und Zurück ohne Hänger (Fassung 2027-01-01-2, Handy 30)
- **Kevin:** „Es hakelt leider immer noch“, bei „BLOC bauen“ läuft es auch aufgeklappt flüssig. Im Emulator sind beide Seiten im Stand und beim Scrollen gleich schnell; der Unterschied lag beim Öffnen, Umschalten und Zurückgehen, weil jedes Mal die ganze Seite auf einmal entstand.
- **Öffnen** (js/27): sofort stehen nur die Kacheln des ersten Bildschirms (`freiErste`), der Rest folgt nach 350 ms in Sechsergruppen. Zurück an eine Stelle weiter unten: bis dorthin sofort.
- **Rubriken** blenden nur ein und aus, die Seite wird nicht neu gebaut.
- **Figuren** (js/02): beweglich erst 300 ms nach dem Öffnen, eine je Bild (`illuErstAb`); `illuSetz` schreibt nur geänderte Werte.
- **Gemessen** im Android-Emulator, Prozessor vierfach gebremst, 30 Sterne mit langem Log, längster Hänger (Median) alt → neu: Öffnen 295 → 165 ms, Zurück 274 → 135 ms, zurück auf „Generell“ 291 → 113 ms, andere Rubrik 111 → 82 ms. Auf einem echten Handy noch nicht gemessen. Ohne Wirkung und darum nicht geändert: Höhenlinien, Fotos, `content-visibility`, eigene Ebene je Figur.

## 2027-01-01 · Freies Training flüssiger, Plyometrie (Fassung 2027-01-01-1, Handy 29)
- **Kevin:** „Freies Training läuft weit weniger smooth.“ Ursache: Der Fix vom 28.12. (`katFuellen`) gilt nur für zugeklappte Bereiche. Im Freien Training stehen alle Kacheln offen, alle Figuren wurden sofort aufgebaut und bewegten sich auch beim Scrollen.
- **Figuren** (js/02): Kacheln zeigen zuerst das Standbild, das bewegliche Skelett entsteht kurz vor dem Bildrand (`illuNah`, `illuNachbauen`, drei je Bild). Beim Scrollen stehen die Figuren und laufen danach an derselben Stelle weiter (`illuHaltBis`, `illuVersatz`). Gilt auf allen Seiten.
- **Vorzeichnen:** Heute zeichnet die Figuren der Stern-Übungen in Leerlaufzeiten vor (`freiVorzeichnen`).
- **Gemessen** im Browser mit vierfach gebremstem Prozessor, 40 Sterne: Rechenzeit beim Scrollen 1.180–1.910 → 330–430 ms, beim Öffnen 930–1.100 → 690–850 ms. Auf einem echten Handy noch nicht gemessen.
- **Sechs Workouts (Kevin):** „Plyometrie 15 / 30 / 45“, jeweils „Aufbau“ (mittel) und „Sprungkraft“ (schwer): kurze Sätze, lange Pausen, ohne Studio-Geräte (Box Jump braucht einen Kasten, 30 Aufbau eine Stufe). 30 und 45 min enthalten Kraftübungen und Aufwärmen statt immer mehr Sprünge. Suche findet auch „plyometrisch“, „polymetrisch“ und „Sprungtraining“.
- **Wissensaustausch:** Beitrag „Plyometrisches Training“ mit sieben Quellen (F79–F85).

## 2026-12-31 · Heute: Knopf „Freies Training“ wieder ohne orangen Rand (Fassung 2026-12-31-11, Handy 28)
- **Kevin:** Gefällt ohne Rand besser, der neutrale Glas-Knopf aus Fassung -9 gilt wieder.

## 2026-12-31 · Heute: oranger Rand am Knopf „Freies Training“ (Fassung 2026-12-31-10, Handy 27)
- **Kevin:** Der Glas-Knopf auf der Karte „Einfach loslegen“ hat einen feinen orangen Rand, dieselbe Linie wie der Kreis des vorderen Favoriten. Die Knöpfe auf der Seite „Freies Training“ bleiben neutral.

## 2026-12-31 · Kacheln überall wie in „BLOC bauen“, neues Gewicht ist Standard (Fassung 2026-12-31-9, Handy 26)
- **Kacheln (Kevin):** Kein farbiges Feld mehr hinter der Figur. Freies Training und Übungskatalog nutzen dieselbe Kachel wie „BLOC bauen“ (`studioKachel` baut jetzt über `uebKachel`): Farbpunkt vor den Muskeln, darunter Ziel oder letzter Satz. Die kleine Verlaufslinie steht nur noch auf der Übungskarte.
- **Heute (Kevin):** Der Knopf „Freies Training“ und die beiden Knöpfe auf der Seite „Freies Training“ sind nicht mehr orange, sondern Glas-Knöpfe wie „Selber bauen“ im Workout-Builder (`btn-glas`).
- **Dehnübungen (Kevin):** Der grüne Startknopf ist von allen Kacheln weg, er verdeckte die Figur. Gestartet wird in der Info mit „Starten“, jetzt auch auf Mobility & Stretch; eigene Dehnübungen fragen beim Antippen: starten oder bearbeiten (`libExOeffnen`).
- **Aus BLOCs übernehmen (Kevin):** Die eigenen BLOCs stehen immer oben, darunter die aus Trainingsplänen und dem Katalog.
- **Gewicht (Kevin):** Ein neues Gewicht gilt nach dem Speichern, beim Einstellen von Hand und beim Übernehmen eines Vorschlags überall: im Freien Training und in jedem BLOC mit der Übung (`studioStandard`, js/07). Ausnahme: BLOCs (und das Freie Training) mit deutlich anderem Ziel (mehr als 3 Wiederholungen Unterschied, Zeit statt Wiederholungen) behalten ihres. Sätze, Wiederholungen und Pause bleiben je BLOC. Leichtwochen setzen keinen Standard.
- **Gezielte Fehlersuche (Kevin):** Verwerfen eines BLOC-Trainings stellt auch das Gewicht im Freien Training zurück (`gVor`); ein vertipptes Gewicht wird nach Korrigieren oder Löschen auch in den anderen BLOCs berichtigt (`w.std`); leichtes freies Training ändert ein schweres BLOC-Gewicht nicht mehr; nachgetragene Trainings setzen den Standard; ein freies Training zu korrigieren oder zu löschen ändert nicht mehr alle BLOCs; „Leichter/Schwerer“ in der Info startet die gezeigte Übung statt der ersten.

## 2026-12-31 · Rücken rot bei „Rücksicht auf“, mit Hinweis (Fassung 2026-12-31-8, Handy 25)
- Kevin: Der Rücken steht rot in der Figur, ist aber keine Auswahl. Ein Tipp zeigt: bei akuten Rückenschmerzen pausieren, schonen, ärztlich abklären; BLOC bietet dafür bewusst keinen schonenden Ersatz. Es wird nichts gespeichert und nichts getauscht.
- „Schulter“ in der Figur sitzt etwas höher, damit „Rücken“ Platz hat.

## 2026-12-31 · Eine Stunde Pause bleibt ein Workout, weggedrückte Vorschläge ruhen zwei Wochen (Fassung 2026-12-31-7, Handy 24)
- **Pause:** Das gespeicherte Training trennte die Zeit nach 45 Minuten ohne Satz, die Woche erst nach zwei Stunden. Jetzt gilt überall zwei Stunden (`STUDIO_LUECKE = besuchLuecke()`), die Pause zählt mit.
- **Vorschlag („↑ Ziel 35 s“):** Einmal mit × weggedrückt, kommt er für diese Übung zwei Wochen nicht wieder, in keinem BLOC (`tippWeg`). Vorher: vier Trainings und nur in diesem BLOC.

## 2026-12-31 · Heute: „Favoriten · BLOCs & Timer“ (Fassung 2026-12-31-6, Handy 23)
- **Freies Training:** Offene freie Sätze übernimmt kein BLOC mehr (`l.f`); überschneiden sich zwei Trainings, zählt die Zeit nur einmal; „gespeichert“ steht nur da, wenn nichts Neues offen ist.
- Die Überschrift über den Favoriten sagt, was dort liegt. Übungen mit Stern stehen in „Freies Training“.

## 2026-12-31 · Freies Training (Fassung 2026-12-31-5, Handy 22)
- **Heute:** neue Karte „Freies Training“ zwischen Workout-Builder und Favoriten, Aufbau wie „Neue Woche“, Erklärung als kleines i.
- **Seite `#frei`** (js/27-freies-training.js): alle Übungen mit Stern, Rubriken Generell · Fitnessstudio · Calisthenic-Park · Körpergewicht. Übung antippen, Sätze eintragen, speichern.
- **Stern** jetzt auch auf den Karten in „BLOC bauen“, in der Übungsauswahl für Timer und im Logbuch. Wegnehmen fragt überall nach („Wirklich entfernen?“). Eine Funktion für alle: `exFavTipp`.
- **Übungen auswählen** (`#freiwahl`): bedient wie „BLOC bauen“; erst „Als Favorit hinzufügen“ setzt die Sterne. **Aus BLOCs übernehmen:** Übungen eigener BLOCs bekommen einen Stern.
- **BLOC bauen:** Rubrik „Freies Training“ vor „Brust“, folgt dem Filter. Im Übungskatalog heißt „★ Meine Übungen“ jetzt ebenso.
- **Getrennt gezählt:** Ein angefangener BLOC und ein freies Training am selben Tag vermischen sich nicht mehr (`rundenGetrennt`); beim Speichern gilt immer der BLOC des Trainings. Dauer dann aus den eigenen Runden.
- **Timer im freien Training** trägt seine Sätze ein und führt zurück zur Übung.
- Die kleine Meldung unten sitzt wieder in der Mitte.

## 2026-12-31 · Warnsätze bei riskanten Übungen (Fassung 2026-12-31-4, Handy 21)
- 44 Übungen haben in der Übungs-Info hinter „Vermeiden“ einen kurzen Satz (DE/EN): Sprünge, Kettlebell- und Kurzhantel-Schwünge, olympische Züge, Gewicht nah am Kopf, Handstände, Ringe, Stange. Liste in daten.js („Warnsätze nur bei echtem Risiko“).
- Sonst nichts Neues: kein Fenster, kein Häkchen, nichts im Training.

## 2026-12-31 · Haftungstext: „Keine Gewähr“ ersetzt (Fassung 2026-12-31-3, Handy 20)
- privacy.html (DE und EN): Der Absatz ohne Ausschluss von Richtigkeit und Eignung heißt jetzt „Zu den Inhalten“.
- Store-Entwurf: nach „auf eigene Verantwortung“ steht „Die gesetzliche Haftung bleibt unberührt“.

## 2026-12-31 · Garmin nur mit Zustimmung, Puls-Erklärung auf der Wear-Uhr (Fassung 2026-12-31-2, Handy 19, Wear 0.28)

- **Garmin:** Vor „Verbinden“ schickt BLOC keine Trainings- oder Gesundheitsdaten an Garmin Connect. Gefragt wird, wenn sich die BLOC-App auf der Uhr zum ersten Mal meldet, nie mitten im Training. Ausschalten: Einstellungen › App › „Garmin-Uhr“. Sätze und Läufe der Uhr gehen dabei nicht verloren. Nach „Alle Daten löschen“ bekommt die Uhr noch den leeren Stand, dann verfällt die Zustimmung.
- **Wear OS:** Vor der Android-Frage nach dem Puls steht, wofür BLOC ihn braucht („Weiter“ / „Nicht jetzt“).
- **Datenschutz** (DE/EN) angepasst; neuer Einheitstest.

## 2026-12-31 · Rechtstexte auf dem neuesten Stand (Fassung 2026-12-31-1)

- **Datenschutz:** Ansagen aus fertigen Sprachclips der Android-App beschrieben, Sprachausgabe von System oder Browser nur ohne passenden Clip.
- **Lizenzen:** Wear Ongoing ergänzt. **Bildnachweis:** 14 Favoriten-Fotos auch im englischen Teil.
- docs/RECHTSPRUEFUNG-OFFEN.md neu geordnet.

## 2026-12-30 · Satz-Training: Dong, Orientierung, Knöpfe (Fassung 2026-12-30-1)

- Ein Training mit Sätzen beginnt mit einem Dong (wenn Töne an sind).
- Oben ist das Kästchen, bei dem man gerade ist, orange umrandet, auch beim Vorausschauen.
- Die Striche unter dem Timerkreis sind doppelt so dick.
- Sind die Sätze geschafft, leuchtet „Nächste Übung“ orange; „+ Satz“ bleibt darunter.

## 2026-12-29 · Überrasch mich: 50 Wiederholungen bei Mittel (Fassung 2026-12-29-11)

- Bei „Mittel“ laufen Tiefe und Sumo-Kniebeuge, Ausfallschritt vor und zurück, Crunches und Jumping Jacks auf 50 Wiederholungen (Name „… · 50 Wdh.“, Zeitrahmen 100 s bzw. 60 s). Leicht bleibt auf Zeit.
- Die normale Kniebeuge (Air Squat) kommt nur noch bei „Leicht“; der Crunch dafür auch bei „Mittel“.
- Stellt man mehrere Sätze ein, gelten die 50 je Satz. In der App, auf der Uhr, beim Teilen und im BLOC bleibt die Zahl erhalten.

## 2026-12-29 · Überrasch mich: Leichtes bleibt bei Leicht, Mittel und Intensiv mischen sich (Fassung 2026-12-29-10)

- Übungen nur für „Leicht“ kommen bei „Mittel“ und „Intensiv“ nicht mehr vor, auch nicht als Lückenfüller oder über den Stern. Ohne Gerät bleibt der Rücken dort deshalb frei.
- „Mittel“ und „Intensiv“ mischen sich; Übungen, die man erst lange übt, bleiben bei „Intensiv“. Ohne Gerät ist bei „Intensiv“ gut die Hälfte Pulstreiber statt vier von fünf.
- Burpee-Varianten zählen als eine Bewegung: höchstens eine je Training.

## 2026-12-29 · Überrasch mich: Park auf Leicht mit Bodenübungen (Fassung 2026-12-29-10)

- Im Calisthenic-Park auf Leicht ersetzt eine leichte Bodenübung jede doppelte Variante (zweites Knieheben, zweites Hängen). Stange und Barren bleiben in der Mehrzahl.

## 2026-12-29 · Überrasch mich: passend zum Anspruch (Fassung 2026-12-29-9)

- Aus einer Bewegungsfamilie (Beinheben, Mountain Climbers, Jacks, Hängen, Tragen) kommt nur eine Variante je Training, solange es anderes gibt. Im Park auf Leicht reicht die Auswahl dafür nicht immer.
- Pulstreiber wechseln sich stärker ab.
- Plate Pinch (Halten) nur noch bei Leicht; Push Press, Doppel-Push-Press, KH-Clean, KH-Thruster, Stoßdrücken an der Stange und der hohe Zug erst ab Mittel.

## 2026-12-29 · Mobility & Stretch: Übungen nach Körperbereichen (Fassung 2026-12-29-8)

- „Selber bauen“ unter Mobility & Stretch ordnet die Übungen in aufklappbare Bereiche (Nacken, Schultern, Arme & Hände, Brust, Rücken, Rumpf & Seite, Hüfte & Gesäß, Beine, Eigene), wie die Auswahl beim Krafttraining. Jede Übung steht einmal, unter ihrem ersten Bereich; ist nach Region gefiltert, unter dem gewählten.

## 2026-12-29 · Überrasch mich: leere Muskelbereiche werden gefüllt (Fassung 2026-12-29-7)

- **Lückenfüller** (`spFuellen`, js/13): Gibt es für einen Muskelbereich bei der gewählten Intensität keine Übung, kommt genau eine aus den anderen Bereichen dazu. Ohne Gerät ist das der obere Rücken bei Mittel und Intensiv, im Calisthenic-Park sind es die Beine (Übungen ohne Gerät gehen überall). Keine Skills, ab Mittel nichts Gehaltenes oder Geführtes; bei Intensiv am liebsten etwas aus Mittel, sonst Swimmers oder Reverse Snow Angels.
- Damit entfällt die Folge aus Fassung -6: Körpergewicht, Zuhause und Park sind auf allen drei Stufen ohne Lücke in der Muskelkarte.
- **Nach Schwerpunkt:** Gibt es für eine gewählte Muskelgruppe fast keine Übung, füllt BLOC auf bis zu drei auf.
- Tauschen: Ein Lückenfüller wird am liebsten gegen eine Übung für denselben Bereich getauscht.
- Lange Trainings mit enger Auswahl treffen die Dauer besser (45 min nur Brust, intensiv lag bis zu 10 Minuten daneben).

## 2026-12-29 · Überrasch mich: Intensität neu geordnet (Fassung 2026-12-29-6)

- **Eigene Einteilung** (`SP_KLASSEN`, daten.js; `spKlasse`, `spStufeOk`, `spVorrat`, js/13), unabhängig von `EX_LEVEL` (wie schwer eine Übung zu lernen ist). Plan-Assistent und Ersatz bei Rücksicht rechnen weiter mit `EX_LEVEL`.
- **Mit Gewicht oder Band:** keine Stufe, dort entscheidet das Gewicht. Geführte Geräte (Maschinen, Multipresse; Ausnahmen `SP_FREI`) kommen nur bei Leicht, dort gern. Kabelzug zählt als frei. Technisch schwere Übungen nicht bei Leicht, kleine Gelenk- und Unterarmübungen nicht bei Intensiv.
- **Leicht:** auch Halten, leichte Liegestütze, Bein- und Armheben; keine Burpees. **Mittel:** nichts Gehaltenes oder Geführtes, höchstens ein Burpee und höchstens eine besonders harte Übung, etwas Leichtes nur in etwa jedem siebten Vorrat.
- **Intensiv:** ohne Gerät vier von fünf Übungen Pulstreiber (Burpees, Sprünge, Bear Crawl), der Rest anstrengende Rumpf- und Liegestützübungen. Mit Geräten, Band oder Stange ist etwa jede dritte Übung ein Pulstreiber, auch wenn „Körpergewicht“ nicht gewählt ist (`spPulsDazu`).
- Gilt für Zufall, Schwerpunkt, Tauschen und die Burpee-Regel. Ein Stern hebt nur „selten“ auf, nicht „nie“. Bei enger Auswahl (nur Maschinen, nur Waden) zählt die Auswahl mehr.
- Reicht der Vorrat nicht für alle Plätze, gehen die Runden jetzt auf (Park bei Leicht lag bis zu 5 Minuten daneben, jetzt höchstens 1,5).
- „Locker“ heißt hier jetzt „Leicht“. Erklärung als kleines i neben „Intensität“.
- Folge: Ohne Gerät trainiert „Mittel“ den oberen Rücken kaum noch, weil es dafür ohne Hilfsmittel nur Armheben in Bauchlage gibt.

## 2026-12-29 · Rückmeldung nach dem Training: 12 Punkte (Fassung 2026-12-29-5)

- **Gängige Namen** (`NAMEN_GAENGIG`, daten.js): 57 Übungen heißen jetzt wie im Studio üblich, z. B. Butterfly statt Pec Deck, Butterfly Reverse, Latzug, Beinstrecker, Skull Crusher, Shrugs. Die alten Namen findet die Suche weiter (`EX_SUCH_ALIAS`). Namen mit fremden Marken bleiben ersetzt.
- **Stufen** (`STUFE_NACH`, `INT_NACH`, daten.js): u. a. High Knees, Butt Kicks und Seilspringen auf Mittel; Beinpresse, Brustpresse, Schulterdrücken (Maschine), Latzug, Rudern (Maschine, Kabel) auf Einsteiger. Diese sechs kamen im Einsteiger-Plan vorher nie vor. In Plänen für Geübte zählen sie weiter wie Stufe 2 (`PA_MASCHINE_GRUND`, js/25).
- **Überrasch mich · Intensiv** (`spStufeOk`, js/13): ohne Gewicht nie Stufe 1, nie leichte Belastung (`EX_INT` 1), auch nicht mit Stern oder beim Tauschen. Mit Gewicht bleibt jede Stufe dabei, dort entscheidet das Gewicht.
- **Nach Schwerpunkt** (`buildFokus`, js/13): Schieberegler für die Dauer, Schritt 4 wie beim Zufall; die Regler verteilen die Zeit. Ohne Gewicht läuft das Ergebnis mit Timer, mit Gewicht als BLOC.
- **Mobility & Stretch · Überrasch mich** (`openWsSurprise`, js/17): Dauer, Bereich, Körperregion mit Figur, Sätze, Zeit, Pause, Sprachansagen. Pause ab Werk 10 s, auch bei neuen eigenen Workouts und den Aufwärm-Workouts.
- **Kommazahlen** (`kommaZahl`, js/10): Leiste mit Komma, ,25, ,5 und ,75 am angetippten Feld, weil manche Zahlentastaturen kein Komma haben. Kommafelder sind Textfelder.
- **Erstes Mal im Satz-Training** (`satzZielHTML`, js/22): „Dein Ziel“ mit Wiederholungen oder Zeit und eigenen Werten; nach dem ersten Satz weg.
- **Trainingsplan:** Kalender-Frage mit großem Knopf (`progKalFrage`, js/21); Karten und Wochen sind bei jedem Besuch eingeklappt.
- **Plan-Assistent** (js/25): Trainingsart vor Geräten, nicht Passendes ist grau und nimmt beim Antippen seine Trainingsart dazu. Die Frage nach anderem Sport entfällt; alte Pläne behalten die Angabe. Behoben: Wurde ein Ganzkörpertag zu lang, konnte seine einzige Rumpfübung wegfallen.
- **Run und Bike:** das Startfeld und aufgeklappte Karten sind deckend (`--surface` ist im hellen Look selbst durchsichtig).
- **Figur „Side Jackknives“** neu gezeichnet (seitlich aufgestützt, Beine heben), Anleitung angepasst.
- **Erster Start:** nach dem Willkommen ein kurzer Haftungshinweis mit Link auf den ausführlichen Text. Es ist ein Hinweis und keine Freizeichnung: Die gesetzliche Haftung bleibt ausdrücklich unberührt. Anwaltliche Prüfung vor dem Store-Start steht aus.

## 2026-12-29 · Minutenrunden: Workouts mit einer Minute je Übung (Fassung 2026-12-29-4)

- **Acht neue fertige Workouts ohne Geräte** (`minute-…`, daten.js): jede Übung einmal 60 s, 10 s zum Wechseln, eine Runde statt mehrerer Sätze. Einstieg (9 min), Ganzkörper (15 min), Ganzkörper lang (20 min), Ganzkörper intensiv (15 min), Oberkörper (12 min), Beine & Po (13 min), Bauch & Core (10 min), Cardio ohne Sprünge (10 min).
- Keine Skills, keine Möbel (höchstens eine Wand). Übungen je Seite laufen links und rechts je eine Minute. Keins teilt mehr als ein Drittel seiner Übungen mit einem vorhandenen Workout.
- Studienlage mit Grenzen in quellen.html ([43], [44]); der Text am Workout verweist für mehr Muskelaufbau auf BLOCs mit mehreren Sätzen.
- **16 doppelte Workouts aus dem Katalog genommen** (`LIB_WORKOUT_WEG`, daten.js, dort je mit Grund): Cardio Express, Cardio Power, Tabata Beine, Bauch & Core Basis, Bauch & Core Advanced, Bauch komplett, Bodyweight Basic, Bodyweight Advanced, Rücken Basis, Beine Basis, Beine & Po, Arme ohne Geräte, Brust (Körpergewicht), Full Body mit Gewicht, Kettlebell Conditioning, Rücken Zugkraft. Als Favorit, Termin oder in einem Programm funktionieren sie weiter. Der Uhr-Katalog fasst 150 Workouts, mit den neuen wären es 153 gewesen; jetzt sind es 137.
- Überrasch mich, Calisthenic-Park auf mittlerer Stufe: Die Burpee-Regel (jedes zweite Training) brachte den Burpee-Klimmzug, obwohl er nur für „Intensiv“ gedacht ist. Behoben.

## 2026-12-29 · Überrasch mich: Sätze, Zeit und Gewicht gemischt (Fassung 2026-12-29-3)

- **Schritt 4:** Bei „Zeit“ lassen sich jetzt auch die Sätze einstellen (ab Werk 1). Die Pause ist ab Werk 10 s (vorher 15 s).
- **Mit Gewicht automatisch in Wiederholungen** (`spMitGewicht`, js/13): Hanteln, Kabel und Maschinen laufen 3 × 12 mit 60 s Pause, alles andere nach Zeit. Halten und Tragen (Farmer’s Carry) bleiben bei Zeit. Schritt 4 zeigt „Ohne Gewicht“ und „Mit Gewicht“ getrennt, sobald beides vorkommen kann. Gemischtes ergibt einen BLOC, weil man nur dort Gewichte einträgt; ohne Gewicht bleibt es das Workout mit Timer. Wer ein Gewicht wählt, bekommt auch eine Übung damit.
- **Dauer:** Der Generator rechnet mit der echten Länge jeder Übung samt Pausen. Gemessen in 20 Einstellungen mit je 20 bis 60 Ziehungen: nur Zeit höchstens 0,8 min daneben, gemischt höchstens 1,9 min. Bis 20 min kommt keine Übung zweimal (`SP_UEB_MAX` 18 statt 16, weil 10 s Pause mehr Übungen ergeben).
- **Einheit je BLOC** (`p.einheit`, js/07): Bisher galt „Zeit“ oder „Wiederholungen“ für eine Übung in allen BLOCs. Überrasch mich setzt sie nur für den neuen BLOC, auch beim Teilen.
- **Eigene BLOCs bleiben unberührt** (`studioAndereFest`, `studioSpiegeln`): Nach einem Training aus Überrasch mich übernahmen eigene BLOCs mit denselben Übungen dessen Sätze und Pausen. Behoben.
- Die Übungen auf der BLOC-Seite sind nach Überrasch mich zugeklappt, die Werte stehen in einer Zeile.
- Liegengebliebene, nie benutzte Ergebnisse räumt das nächste „Überrasch mich“ weg (`spEntwuerfeWeg`); benutzte, geplante und mit Stern markierte bleiben.

## 2026-12-29 · Skills getrennt vom klassischen Katalog (Fassung 2026-12-29-2)
Kevin 29.12.: Übungen, die man erst lange üben muss, „losgelöst von dem klassischen Katalog“, bei Calisthenics und Advanced ja, „aber nicht in den Programmen“, nicht bei Überrasch mich, „man kann sie ja händisch hinzufügen“.
- **Eigener Bereich „Skills“** (`SKILL_IDS`, js/02) am Ende von Übungskatalog, BLOC-Bau und Plan-Bau, mit kleinem i: 19 Übungen (Froschstand, Krähe, Wandlauf, drei Handstand-Übungen, zwei Planche-Übungen, einarmiger Liegestütz, zwei L-Sits, Windshield Wipers, Dragon Flag, Front Lever, Skin the Cat, Archer-Klimmzug, Muscle-up, Pistol Squat, Shrimp-Kniebeuge). Beim Muskel stehen sie nicht mehr doppelt. Der Filter „Calisthenic-Park“ zeigt jetzt auch die Skills ohne Stange.
- **Aus 14 fertigen Workouts ersetzt** durch Übungen für dieselben Muskeln mit demselben Gerät (z. B. Dragon Flag → Beinheber oder Reverse Crunch, Pistol Squat → mit Festhalten, Front Lever → Inverted Rows, Handstand → Hindu-Liegestütz, Liegestütz mit Schulterberührung und Y-Raise). Sätze, Wiederholungen und Texte sind angepasst (Praxisfestlegung nach dem vorhandenen Aufbau). Nur „Calisthenics Skills“ enthält sie noch.
- **Nie automatisch:** Überrasch mich (auch nicht mit Stern), Plan-Assistent, Tauschen, Ersatz bei Rücksicht, Lücken-Vorschlag und Tipp zur nächsten Stufe lassen Skills weg. „Leichter / Schwerer“ in der Übungsinfo zeigt sie weiter. Schon gespeicherte BLOCs bleiben, wie sie sind.
- **Überrasch mich trifft die Dauer:** Eine Übung je Seite belegt zwei Plätze. Tauschte die Burpee-Regel oder der Lückenschluss sie gegen eine einfache, fehlte ein Platz: rund 3 von 100 Workouts waren zu kurz, bei 45 und 60 Minuten bis zu 4 Minuten. `spPlaetzeAngleichen` füllt sie jetzt auf (gemessen: höchstens 15 s Abweichung).
- **Übungsbild** Trizepsdrücken am Seil: der letzte ausgefranste weiße Rand ist weg, die Kabel sind nachgezeichnet (bei der Runde vom 28.12. ausgelassen, weil das Glätten das Kabel entfernte). Alle 620 Bilder nachgemessen.
- **Querformat** auf alter Webansicht (Huawei) in drei Fenstergrößen nachgestellt: Bis 2026-12-26-3 lag das Logo über der Übungsleiste, seit 2026-12-28-1 überlappt nichts mehr. Auf dem echten Gerät noch nicht geprüft.

## 2026-12-29 · Timer flüssiger, Überrasch mich mit 1 × 60 s (Fassung 2026-12-29-1)
Kevin 28.12.: „trotz 60 s Zeit und 15 s Pause kommen 3 × 60 s Übungen“, „manchmal hakt noch der Timer ein wenig“.
- **Überrasch mich mit Zeit:** Jede Übung kommt einmal (Übungen je Seite einmal je Seite), die Dauer füllen mehr verschiedene Übungen. Ab 17 Plätzen (gut 20 min) läuft dieselbe Liste in Runden. Die Intensität bestimmt nur noch die Auswahl, `SP_RUNDEN` und `spDauerTreffen` sind weg.
- **Keine Höchstleistungs-Übungen im Zufall** (`SP_PROFI`, js/13): Muscle-up, Planche, Front Lever, Dragon Flag, Handstand-Druck, Skin the Cat kommen nur, wenn sie einen Stern haben. Nordic Curl, Pistol Squat, L-Sit und Ähnliches kommen nur bei „Intensiv“, „Locker“ lässt alle Übungen der Stufe „schwer“ weg. In fertigen Workouts stehen sie weiterhin (Calisthenics Skills und die Stufen „Kraft“/„Advanced“).
- **Timer-Ring** (`ringLauf`, js/19): läuft als Animation im Grafikchip und wartet nicht mehr auf den restlichen Code. Die Ziffern wechseln genau zur vollen Sekunde (`bisSekunde`, js/20) statt nach einer Abfrage alle 30 ms. Die Satzpause im BLOC (js/22) nutzt denselben Ring; sie wurde nur alle 300 ms abgefragt, dadurch dauerten die Sekunden mal 0,9 und mal 1,2 s.
- **Stilregeln:** Drei `:has()`-Regeln ließen bei jeder Textänderung irgendwo in der App die ganze Seite neu berechnen (rund 360 statt 55 Elemente). Umgeschrieben, eine Prüfung achtet künftig darauf.
- **Übungswechsel:** keine erzwungenen Zwischenlayouts mehr, der Zwischenstand wird erst nach dem Einblenden gesichert. **Figuren** zeichnen auf Android 30 gleichmäßige Bilder je Sekunde und in den Haltezeiten gar nichts.
- **Intervall-Lauf im hellen Design:** „Nächster Abschnitt“ (war weiß auf weiß) und der Hinweis „GPS gerade ungenau“ sind lesbar.
- **Übungsleiste im Timer und Satz-Training:** Bei mehr als etwa acht Übungen waren die ersten links abgeschnitten und nicht erreichbar.
- **Gemessen** im Android-Emulator mit vierfach gebremstem Prozessor, alt und neu abwechselnd: laufende Übung 12 und 15 → 48 und 59 Bilder je Sekunde, Aussetzer über 0,1 s in 9 s 21–23 → 0–1; Übungswechsel 38–40 → 50 Bilder je Sekunde, Rechenzeit je Wechsel etwa 400 → 75 ms. Auf einem echten Handy noch nicht gemessen. Uhr-Apps unverändert.

## 2026-12-28 · Töne, Tempo, Taktgeber, Nachtragen, Überrasch mich (Fassung 2026-12-28-1)
Rückmeldungen von Kevin und Testpersonen (andere Android-Handys, Huawei, Samsung).
- **Töne auf Android** (`Klaenge.java`, `js/18-audio.js`): Alle Signale spielt die App jetzt selbst als fertige Klangdateien über Android ab (28 Ogg in `android/app/src/main/assets/klaenge/`, gebaut mit `scripts/klaenge-bauen.mjs`). Vorher rechnete die Webansicht sie beim Abspielen aus; das blieb auf manchen Handys stumm und stockte auf anderen. Der ganze Timer wird vorab geplant und läuft auch bei ausgeschaltetem Bildschirm. Steht die Medienlautstärke auf 0, sagt BLOC das. Im Browser werden die Klänge einmal vorgerechnet.
- **Übungskatalog, Filter und BLOC-Bau öffnen schneller** (`katFuellen`, js/11b): Zugeklappte Bereiche enthalten je Übung nur noch eine Hülle mit Namen und Suchtext; Bild, Stern und Werte kommen beim Aufklappen oder Suchen dazu. Gemessen im Browser mit vierfach gebremstem Prozessor: Katalog öffnen 1.341 → 195 ms, Filter tippen 1.549 → 179 ms, BLOC-Bau öffnen 1.374 → 217 ms, Seite mit 1.336 statt 14.843 Elementen.
- **Öffnen der App:** Die Figur einer Übung wird erst gezeichnet, wenn sie gebraucht wird (`illuFaul`, js/02), nicht mehr alle 654 beim Start.
- **Weniger Glas** (`js/00-geraet.js`, `design-ivory.css`): Android und Geräte mit wenig Speicher bekommen deckende Flächen statt laufend verwischtem Glas (`data-ruhig`); die unscharfen Hintergründe sind fertige Bilder (`img/bg-*.webp`, `scripts/hintergruende-bauen.mjs`).
- **Gerät erkennen:** Kennt die Webansicht `color-mix()` oder `:has()` nicht (Huawei), schreibt BLOC die Regeln beim Start um. Querformat des Timers neu geordnet. Status- und Navigationsleiste folgen der Seite (`BlocFensterPlugin.java`). Übungskacheln stehen auf jedem Handy zu dritt nebeneinander.
- **Akustischer Taktgeber** (`js/16f-taktgeber.js`, `Taktgeber.java`): läuft ab dem Start durchgehend, solange man langsamer ist als die Zielpace, und wird bis 20 s/km Rückstand stufenlos schneller, danach bleibt er gleich. Einstellen lassen sich nur an/aus und die Lautstärke. Schwelle und Klangwahl sind weg.
- **Lauf beenden** fragt: Speichern · Nicht speichern (8 s „Rückgängig“) · Weiter aufzeichnen.
- **Training nachtragen und bearbeiten** (`js/12b-nachtragen.js`): Tag, Beginn, Dauer, Übungen und Sätze frei wählbar. Einstiege: Kalender (Tag, verpasster Termin, Training antippen) und die Karte „Gespeicherte Trainings“ im Fortschritt. Der Termin am gewählten Tag gilt als erledigt. Beim Ändern ziehen Logbuch, Kurzverlauf, Wochensummen, Arbeitsgewicht und Rekorde mit.
- **Satz löschen:** im laufenden Training und in gespeicherten Trainings den Satz antippen, dann „Satz … löschen“.
- **Überrasch mich:** neuer Schritt 4 „Zeiten & Sprachansagen“ mit Zeit (ab Werk 1 Minute, 15 s Pause) oder Wiederholungen (3 × 12, 60 s Pause; ergibt einen BLOC mit Sätzen). Die Intensität bestimmt nur noch die Runden (2, 3 oder 4). Die Auswahl beginnt jedes Mal leer, ebenso die Filter beim Bauen eines BLOCs.
- **Sprachansagen** sind ab Werk aus und werden einmalig ausgeschaltet; Schalter in den Einstellungen, auf dem Deckblatt und in Überrasch mich.
- **RPE/RIR** hat ein i mit Erklärung. **Sicherungs-Hinweis** erst nach 30 Tagen Nutzung.
- **Übungsbilder:** 365 Bilder ohne gezackten weißen Rand, zusammen ein Drittel kleiner. Liegestütz mit Tiefe zählt als Dip-Barren / Parallettes und steht nicht mehr bei Körpergewicht.
- **Geprüft:** Einheitstest und Schnelltest, neue Prüfungen zu allen Punkten; Töne auf einem Android-Testgerät auch bei ausgeschaltetem Bildschirm. Uhr-Apps unverändert.

## 2026-12-26 · Begonnener Ersatz bleibt bis zum Ende (Fassung 2026-12-26-3)
Kevin 26.12.: Die Gegenrichtung zu 26-2 genauso lösen.
- **Vorher:** Sätze mit dem Ersatz gemacht, dann „Rücksicht auf“ mitten im Training aus- oder umgeschaltet: Der Ersatz verschwand, seine Sätze fehlten im gespeicherten Training und kamen erst später als eigenes Training dazu.
- **Jetzt:** Der begonnene Ersatz bleibt bis zum Speichern an seiner Stelle („schon begonnen“ mit i), das Original kommt beim nächsten Mal. Haben beide Sätze, bleiben beide. Der BLOC merkt sich dafür, für welche Übung der Ersatz einspringt (`p.statt`, `stPlanStattMerken`, js/07); auch bei Sätzen von der Uhr.
- **Geprüft:** neuer Einheitstest „Ersatz begonnen, dann Rücksicht aus …“. Uhr-Apps unverändert.

## 2026-12-26 · Rücksicht mitten im Training, Taktgeber bleibt an (Fassung 2026-12-26-2)
Kevin 26.12.: Beides wie vorgeschlagen.
- **Rücksicht mitten im Training** (`stPlanSchonItems`, js/07): Hat eine Übung heute schon Sätze, bleibt sie, und ihr Ersatz kommt erst beim nächsten Mal. Vorher stand er zusätzlich da, aus 4 Sätzen wurden 6. Gilt für BLOC-Seite, Satz-Training und Uhr. Nur wenn der Ersatz selbst schon Sätze hat, bleiben beide, damit nichts verloren geht.
- **Hinweis** für begonnene Übungen ohne passenden Ersatz berichtigt: „Beim nächsten Mal ist sie nicht dabei“ statt „kommt der Ersatz“ (DE und EN).
- **Taktgeber:** bleibt bei „Tempo“ von Anfang an ab 5 s/km eingeschaltet, nichts geändert. Bei ausgeschalteten Tönen ist er aus.
- **Geprüft:** neuer Einheitstest „Rücksicht mitten im Training“. Uhr-Apps unverändert.

## 2026-12-26 · Korrekturen aus Test 32: Rücksicht, Halteübungen, Uhr, alter Verlauf (Fassung 2026-12-26-1, Wear 0.27)
Auftrag aus dem Bericht zu Test 32 (Rücksicht und Rest). Unverändert: Schonen-Listen, „Ersatz nie schwerer“, Gewicht beim Ersatz leer, Zeit-Übungen, Startgewicht.
- **Rücksicht rechnet die Sätze um** (`schonRunden`, js/25): Beim Tausch zwischen „beide zusammen“ und „je Seite“ bleibt die Zahl der Sätze gleich, 3 Sätze werden also 6 Durchgänge links/rechts. Vorher hatten 16 Tausche eine ungerade Zahl je Seite. Direktstart, Kalender und Uhr nehmen jetzt dieselben Zeiten wie das Deckblatt. Ausnahme bleibt „für alle gleich“: dort gibt das Workout die Durchgänge vor.
- **Halteübungen nach Zeit** (`HALTE_UEBUNG`, eine Liste für Pläne und eigene BLOCs): Froschstand, Krähe, V-Sit, L-Sit angehockt und hängend, Seitstütz auf den Knien, Tuck Front Lever, Tuck Planche, Handstand an der Wand und frei. Startzeiten nach Niveau (`HALTE_SEK`), Froschstand 10/15/20 s. Praxiswerte, keine Studienwerte.
- **Uhren (Wear 0.27, Garmin):** Der Pfeil geht nur noch zu Übungen mit offenen Sätzen. Gibt es keine andere, steht „Nur noch diese offen“ bzw. „Alle Sätze sind drin“ da. Zusatzsätze gehen weiter (Wischen) und stehen als „3/2“ da; der Abschluss zeigt vor und nach dem Speichern dieselbe Zahl.
- **Ersetzte Übungen behalten ihren Verlauf** (`exVerlaufUmschreiben`, js/01): Handtuch-Rudern und die anderen zusammengelegten Übungen stehen nach dem Update auch in BLOCs, Logbuch, gespeicherten Trainings und Uhr-Merkern unter der neuen ID. Hatte die neue schon ein Logbuch, werden beide nach Datum zusammengelegt; jeder BLOC behält seine Werte. Übernommene Runden (`l.von`) zeigt auch ein BLOC, der noch keine eigene Runde hat. Gilt auch für alte Sicherungen, geteilte BLOCs und Sätze einer Uhr mit altem Stand.
- **Klein:** Karten mit Ersatz zeigen die Zeit („6×30s/10s“). Neuer Beitrag „Rücksicht auf“ im Wissensaustausch. „Kraft für Läufer“ hat dieselben sieben Bereiche wie Heute.
- **Geprüft:** 5 neue Einheitstests (alle 158 Workouts mal 7 Bereiche; Update mit echten Daten aus 23-2 und 25-7 nachgestellt). Die Statistik-Prüfung im Schnelltest war kurz nach Mitternacht rot, sie rechnet jetzt mit Trainingstagen. Der Einheitstest schließt das verzögerte Willkommen-Fenster jetzt gleich am Anfang (es fing beim geteilten Lauf das erste Zurück ab). Überspringen, „3/2“ und Abschluss in der Wear-App im Emulator angesehen; Garmin für sechs Modelle gebaut, dort nicht im Simulator angesehen. Echte Uhren nicht geprüft.
- **Entschieden am selben Tag:** Rücksicht mitten im Training und Taktgeber, siehe Fassung 2026-12-26-2.

## 2026-12-25 · „Meine Woche“ feiner, Wochenzeit im Vergleich (Fassung 2026-12-25-7)
Kevin 25.12.: Strichdicken wie bei den Favoriten, insgesamt feiner; aufgeklappt auch die Wochenzeit mit letzter und bester Woche vergleichen; beste Woche in der Farbe der letzten, dafür gestrichelt; oranger Schimmer etwas schwächer.
- **Linien** 1,8 px (diese Woche) und 1 px (letzte, beste) wie im Favoriten-Rad, kleinere Punkte, schlankere Beschriftung, orange Fläche .5 → .32.
- **Beste Woche** gestrichelt in der Farbe der letzten statt Gold (Legende und Auswertung gleich). Die letzte Woche ist jetzt immer durchgezogen, auch am Wochenanfang. Ist die beste die letzte Woche, steht nur eine Linie mit „beste = letzte“ da.
- **Aufgeklappt:** neue erste Zeile „Wochenzeit“ mit feinen Vergleichsstrichen. Gold bleibt im Fortschritt für Rekorde.
- Neue Prüfung „Meine Woche: Wochenzeit …“. Test „zwei Fenster“ wartet jetzt auf den Zustand statt starr 150 ms (war unter Last einmal rot).

## 2026-12-25 · Datenversprechen geprüft und berichtigt (Fassung 2026-12-25-7)
Kevin 25.12.: Sind „ohne Konto, ohne Cloud, deine Daten“ haltbar, obwohl GPS und Gesundheitsdaten im Spiel sind? Was nicht stimmt, korrigieren.
- **Nicht haltbar war „Alles bleibt auf deinem Handy“:** Mit der Uhr-App gehen Daten an die Uhr, bei Wear OS ohne Bluetooth über die Google-Cloud (laut Google Ende-zu-Ende-verschlüsselt), bei Garmin über Garmin Connect. Auch „Standort bleibt auf dem Gerät“ stimmte so nicht, weil die Ortung die Standortdienste von Google bzw. des Browsers nutzt.
- **Neuer Kern, überall gleich:** „Kein Konto, kein Tracking. Wir sammeln keine Trainingsdaten.“ Geändert in Einführung, Körperdaten, Startgewicht, Lauf, Puls, Einstellungen, Seitenbeschreibung, Impressum und Store-Entwurf (DE und EN).
- **Datenschutzerklärung ergänzt:** Der Maximalpuls (eingetragen oder aus dem Alter geschätzt) und die Puls-Grenze des Coachs gehen an beide Uhren, das fehlte. Neu auch: Abstand zur Zielpace auf der Uhr, Laufstand an Garmin, Standortdienste, Online-Stimme als Ersatz.
- **Android:** Hinweis im Erlaubnis-Dialog von Health Connect entsprechend angepasst.
- Neue Prüfung „Datenversprechen“ im Einheitstest. Keine Rechtsberatung; offene Punkte in [RECHTSPRUEFUNG-OFFEN](docs/RECHTSPRUEFUNG-OFFEN.md).

## 2026-12-25 · Akustischer Taktgeber und Läufer auf der Uhr (Fassung 2026-12-25-6, Wear 0.26)
Kevins Idee vom 25.12.: sich mit einem ruhigen Klick auf die Zielpace einsteuern und auf der Uhr jemandem hinterherlaufen.
- **Akustischer Taktgeber (Handy, `js/16f-taktgeber.js`):** Beim Tempolauf und in Intervallen mit Zielpace klickt es, solange man zu langsam ist. Ab 5 s/km leise und ruhig, ab 10, 15 und 20 s/km jeweils schneller, lauter und etwas höher. Auf Zielpace oder schneller ist es still, ebenso in Pausen, im Stand, beim Ein- und Auslaufen und während einer Ansage.
- **Einstellen** im Fenster „Vorgabe“ unter der Zielpace: Regler „ab wie viel Sekunden“ (Aus/5/10/15/20), eigene Lautstärke (20–200 %), Klang Holz (voreingestellt) oder Tropfen, Hörprobe. Der Lautsprecher-Knopf im Lauf schaltet auch den Klick stumm.
- **Tempo dafür:** Mittel des vom GPS gemeldeten Tempos über 25 s (die letzten 12 s entscheiden, wann es still wird), Stufen wechseln höchstens alle 3 s. So springt der Klick bei schwankendem GPS nicht hin und her.
- **Android (`Taktgeber.java`):** läuft als Schleife ohne Audio-Fokus, also neben der Musik und bei dunklem Display; ohne Lebenszeichen der App nach 12 s still.
- **Läufer (Wear und Garmin):** neue Ansicht mit Laufbahn, links orange die Zielpace, rechts weiß du, dazu „18 m zurück/voraus“ oder „Gleichauf“. Kommt mit Zielpace einmal von selbst nach vorn, danach wie gewohnt weiterschalten. In Intervallen zählt jeder Abschnitt neu, in den Pausen steht dort die Pace. Mit Handy kommt der Abstand von dort (Feld `jagd`), ohne Handy rechnet die Uhr selbst. Der Klick kommt nur vom Handy.
- **Geprüft:** 7 neue Einheitstests; Emulator (Musik läuft weiter, Display aus, Aufholen), Wear-App im Emulator, Garmin im Simulator (fēnix 5S Plus, Venu 2S). Nicht geprüft: echter Lauf draußen, echte Uhren.

## 2026-12-25 · Run: keine Zwischentöne mehr bei Zielpace (Fassung 2026-12-25-5, Wear 0.25)
Kevin 25.12.: Beim Tempolauf kommen zwischendurch Geräusche, die man nicht zuordnen kann.
- **Weg:** Der doppelte Gong kam ab 200 m alle 100 m, wenn man mehr als 5 s/km langsamer war als die Zielpace – im Tempolauf und in Intervallen mit Zielpace. Beides ist entfernt.
- **Uhren (Wear 0.25, Garmin):** „Etwas schneller · Ziel 5:00“ erscheint weiter als Text mit kurzem Vibrieren, aber ohne Ton.
- **Bleibt:** Ansage am vollen Kilometer („12 Sekunden zu langsam“), Töne beim Wechsel der Intervalle, Countdown am Start.

## 2026-12-25 · Kontrollgang durch die ganze App (Fassung 2026-12-25-4)
Kevin 25.12.: alles durchklicken, prüfen, ob alles einheitlich ist und nichts übersteht; Unpassendes ändern.
- **Ausrüstung:** Übungsinfo, BLOC-Übersicht, Studio-Karte und Suche nennen jetzt dasselbe Gerät wie der Filter (Kabelzug, Langhantel, Maschine …) statt „Fitnessstudio“ (`exGeraete`). Eigene Übungen haben dieselben Geräte zur Auswahl (Feld `ger`), ältere mit „Fitnessstudio“ bleiben. „Bodyweight“ heißt im Deutschen überall „Körpergewicht“, „Freiluft“ ist weg: Pläne, Kalender und Suche nennen die Trainingsart (`planOrt`). SZ-Stange zählt zur Langhantel.
- **BLOC-Namen:** Klammern einheitlich „(Fitnessstudio)“, „(Körpergewicht)“, „(Park)“ statt sieben Schreibweisen. Der Büro-BLOC enthält keine Rucksack-Übung mehr.
- **Fehler:** Beim Teilen und Einlesen eigener Übungen gingen Art (Wiederholungen oder Zeit), Wiederholungen und Muskeln verloren (`customSauber`).
- **Aussehen:** Einstellungen-Knopf ragte im Wissensaustausch rechts hinaus; Protein-Tracker, Trainingsplan und Wissensaustausch haben jetzt denselben Kopf wie die anderen Seiten, Mobility & Stretch auch im Baukasten. Abgeschnittene Texte brechen um (auch lange Muskelnamen im Übungskatalog bei drei Spalten), Knöpfe und Felder nutzen überall die App-Schrift, „heute 45′“ liegt nicht mehr auf der Kurve.
- **Durchklicken:** rund 3.800 Klicks (Seite für Seite und zufällig, DE und EN, hell und dunkel, 360 und 412 px) ohne Programmfehler, dazu 24 Pläne im Planassistenten.
- Vier neue Prüfungen „Kontrollgang“.

## 2026-12-25 · Zuhause: Bewegung und Last statt Halten (Fassung 2026-12-25-3)
Kevin 25.12.: Ein Handtuch dehnt sich nicht, und die Übungen sollen Belastung haben und dynamisch sein.
- **Ersetzt:** Handtuch-Rudern im Sitzen → Rucksack-Rudern einarmig, Handtuch-Zug in Bauchlage → Körperzug in Bauchlage (rutschend), Bizeps-Halten → Rucksack-Curl, Trizeps-Halten → Trizepsstrecken über Kopf mit Rucksack, Wadendrücken im Sitzen → Wadenheben mit Rucksack. Es bleiben 620 Übungen.
- **Gespeichertes:** Die alten Kennungen leiten über `EX_ALIAS` zum Ersatz, BLOCs und Pläne laufen weiter.
- **Planassistent:** Zugübungen ohne Geräte sind jetzt Rucksack-Rudern, Rucksack-Rudern einarmig und der Körperzug (`PA_HEIM_OK`). Sie kommen nur noch in Pläne mit Körpergewicht oder wenn das gewählte Gerät kein Rudern erlaubt, nicht mehr neben Maschinen, Hanteln, Bändern oder im Park (`paHeimOk`). Der Körperzug zählt als Zug von oben. Der Tipp „Rucksack schwerer packen“ gilt für alle Rucksack-Übungen.
- **Quellen:** [39]–[42] neu (Trizeps über Kopf, Wadenheben im Stehen, Rudern, leichte und schwere Gewichte). Mit dem Rucksack selbst wurde dort nichts geprüft, für den Körperzug gibt es keine Studie; beides steht so in `quellen.html`.
- **Bilder:** fünf neue, aus vorhandenen Übungsbildern zusammengesetzt, Rucksack und Handtuch gezeichnet.
- Neue Prüfung „Handtuch 4“: Jede Zuhause-Übung bewegt sich.

## 2026-12-25 · 13 Übungen mit dem Handtuch für zuhause (Fassung 2026-12-25-2)
Kevin 25.12.: Liste freigegeben, „Ja, alles einbauen“ – fundiert recherchiert, rechtlich sauber, mit Bildern. Damit 620 Übungen.
- **Neu:** Beinbeuger-Rutschen, Ausfallschritt rückwärts und seitlich, Beine zusammenziehen, Ausrollen, Unterarmstütz schieben, Knie-Einzug, Hüfte hochziehen, Liegestütz mit vorgeschobener Hand, Fliegende auf den Knien, Halten für Bizeps, Trizeps und Waden. Texte DE und EN in eigenen Worten, neutrale Namen, Figuren in zwei Phasen (das Handtuch wandert mit).
- **Nur auf Wunsch:** Ausrüstung „heim“, also wie die drei vorhandenen nur bei Körpergewicht und nur mit „Zuhause“. Der Planassistent nimmt weiter nur Handtuch-Rudern, Handtuch-Zug und Rucksack-Rudern (`PA_HEIM_OK`).
- **Sicherheit:** Jede Rutsch-Übung nennt glatten, trockenen Boden und freien Platz; Knie-Einzug und Hüfte-Hochziehen weisen auf Rückenbeschwerden hin. „Rücksicht auf“ (Knie, Hüfte, Schulter, Rücken, Handgelenk, Ellbogen, Sprunggelenk) greift über `PA_AUS`.
- **Quellen:** `quellen.html` [31]–[39] mit offener Einordnung: direkt untersucht ist nur das Beinbeuger-Rutschen, der Rest stützt sich auf ähnliche Übungen, für die Fliegende gibt es keine Studie.
- **Bilder:** Alle 620 Übungen haben eins, auch Long-Arm-Crunch, Handtuch-Rudern im Sitzen und Handtuch-Zug in Bauchlage. Zusammengesetzt aus vorhandenen Übungsbildern, Handtuch und Übergänge gezeichnet; kein neuer Bildgenerator, die Kennzeichnung „mit KI erstellt“ bleibt.
- Drei neue Prüfungen „Handtuch“ im Einheitstest.

## 2026-12-25 · Fertige Workouts durchgesehen, „Zuhause“ als Ausrüstung (Fassung 2026-12-25-1)
Kevin 25.12.: Fehler und unpassende Inhalte in den fertigen Workouts beheben (Burpee-Finisher bleiben); „Zuhause“ als Ausrüstung nur bei Körpergewicht, bei BLOCs und bei „Überrasch mich“.
- **Links/rechts:** Bei „3 × 40 s“ für alle liefen Übungen je Seite links, rechts, links. Jetzt 2 je Seite, wie es dasteht (`seitenGerade`). Betraf acht Band-Workouts, gilt auch für eigene Workouts mit „Für alle gleich“.
- **Kraft-Pläne:** Die 18 schweren Pläne gaben fast überall 3 × 12 mit 60 s Pause vor, der Text sagte 4 × 4–8. Neue Tabelle `LIB_WORKOUT_ZIEL` (Sätze, Wiederholungen, Pause, Zeit) gilt nach Sätzen und mit Timer; Texte nennen, für welche Übungen die 4 Sätze gelten. Dazu Pause nach Kniebeuge und Langhanteldrücken in zwei Studio-Workouts. Schon angelegte BLOCs bleiben, wie sie sind.
- **Filter:** Fünf gemischte Workouts fehlten bei jeder einzelnen Trainingsart, sie stehen jetzt dort, wo ihre Geräte stehen (`katWoTrainOk`). Sechs Studio-Übungen hatten kein Gerät (`GERAET_NEU`), fünf Studio-Pläne enthielten eine Band-Übung (ersetzt): Diese Pläne verschwanden bei der Geräteauswahl.
- **Inhalte:** „Schultern ohne Geräte“ mit Reverse Snow Angels statt Stangenübung, Rumpf-Workouts ohne Dragon Flag bzw. Hollow Hold an unpassender Stelle, Seitheben statt Lean-away, Hammercurl im Arm-Workout; Texte ohne Bauchrad und Liegestütze, wo keine drin sind.
- **„Zuhause“ als Ausrüstung:** eigener Chip neben Widerstandsband und Sprungseil für Körpergewicht-Übungen mit Handtuch oder Rucksack (`EX_EQUIP` „heim“, Gegenstand in `HEIM_DING`). Nie vorausgewählt, nur bei Körpergewicht (`sonderGilt`); gilt im Baukasten, Katalog, in der Suche, bei „Überrasch mich“ und „Nach Gewichtung“. Der Planassistent fragt nicht danach und nutzt das Handtuch weiter als Zugübung.
- **„Überrasch mich“:** Ohne die drei Übungen mit Handtuch und Rucksack blieb der Rücken in einzelnen Körpergewicht-Workouts leer (6 von 1500). `spLueckenSchliessen` darf eine Lücke jetzt einmal verschieben, wenn kein einzelner Tausch reicht.
- Acht neue Prüfungen „Fertige Workouts“ und „Zuhause“ im Einheitstest.

## 2026-12-24 · Drei Übungen mit neutralem Namen (Fassung 2026-12-24-4)
Kevin 24.12.: Namen, die fremde Marken berühren, ersetzen.
- „Liegestütz mit Knie zum Ellbogen“ (Knee-to-Elbow Push-up), „Rückenhalten in Bauchlage“ (Prone Back Hold) und „Stoßdrücken mit verankerter Stange“ (Anchored-Bar Push Press), auch in den Suchwörtern.
- Die internen Kennungen (`spiderman-push-up`, `superman-hold`, `barbell-jammer`) bleiben, damit gespeicherte BLOCs, Pläne und Gewichte weiter passen; sie sind in der App nicht zu sehen.

## 2026-12-24 · Alle Übungen durchgesehen: Texte, Figuren, Bilder (Fassung 2026-12-24-3)
Kevin 24.12.: Beschreibungen, Bilder und Figuren aller Übungen prüfen und Falsches ändern.
- **Texte:** alle 607 Übungen (DE und EN) gelesen, 279 berichtigt: Ablauf, Haltung, Muskeln, Stufe, fehlender Seitenwechsel. Danach Soll und Ist verglichen.
- **Figuren:** zehn neu gestellt, weil sie etwas anderes zeigten als der Text (Block „Figuren zur Textdurchsicht“ in `daten.js`), z. B. Seitbeuge mit Band, Latissimus-Dehnung, Landmine-Rudern.
- **Bilder:** alle 604 groß angesehen, 61 nachgebessert oder aus vorhandenen Bildern neu zusammengesetzt (fehlende Kabel, falsche Arme und Beine, abgeschnittene Füße, Hanteln bei Übungen ohne Gerät). Örtlich bearbeitet, kein neuer Bildgenerator; die Kennzeichnung „mit KI erstellt“ bleibt.
- **Hintergrund:** Kein Bild hat mehr einen weißen Kasten; alle sind freigestellt und haben einen schmalen weißen Rand für dunkle Karten.
- **Muskelkarte:** Innendreher und „Hüfte außen“ werden eingefärbt (`js/08-koerperkarte.js`).
- **Planassistent:** Tauscht er an einem Tag zwei Übungen aus, zählt die erste Ersatzübung jetzt für „höchstens eine Isolation je Muskel und Tag“ mit (vorher zwei Abduktor-Übungen möglich).
- Drei Übungsnamen berührten fremde Marken: neutrale Namen seit Fassung 2026-12-24-4 (Eintrag darüber).

## 2026-12-24 · Wissensaustausch neu gegliedert, amtliche Nährwerte (Fassung 2026-12-24-2)
Kevin 24.12.: Vorschlagsliste umsetzen, KI ausdrücklich nicht (weder Funktion noch Versprechen).
- **Wissen:** Suche oben (Titel zuerst, Wörter gleicher Bedeutung in `FAQ_GLEICH`), sechs Themen zum Aufklappen statt acht Rubriken, Mythen mit Schildchen beim passenden Thema (`m: 1`). Der Hinweis „keine medizinische Beratung“ steht weiter über den Fragen.
- **Sieben neue Fragen:** Kreatin, Kaffee, Trinken, pflanzliches Eiweiß, ab 65, schlechter Schlaf, Trainingspause; Quellen F67–F78 (auch in `quellen.html`).
- **Direkte Sprünge** (`faqOeffnen`, `faqLinkHTML`, `data-faqauf`): Proteinziel, Satztypen, Puls, Kalorien, RPE/RIR. Ziel ist die Kennung `id` des Beitrags.
- **Lebensmittel:** 200 von 243 Werten aus dem Bundeslebensmittelschlüssel 4.0 (CC BY 4.0, Nennung in Tracker, `quellen.html`, `lizenzen.html`), der Rest als „ca.“. Englische Namen; Suche in beiden Sprachen. Gespeichert wird weiter der deutsche Name.

## 2026-12-24 · Protein-Tracker und Wissensaustausch an die Quellen angepasst (Fassung 2026-12-24-1)
Kevin 24.12.: nicht Haltbares ersetzen. Alle 40 Beiträge mit den Zusammenfassungen ihrer Quellen verglichen (einzelne ältere Quellen sind dort nicht frei abrufbar).
- **Protein:** Kein Abnehmziel unter BMI 18,5 und unter 18; unter 18 gilt der DGE-Referenzwert. „Basis“ springt beim Abnehmen nur noch auf 1,0 statt 2,0 g/kg. Untergrenze der Kalorien wird aufgerundet, liegt also nie unter dem Grundumsatz (`protAbSperre`, `protStufe`, `protKcalZiel`).
- **Protein:** Der Wochenhinweis nennt je nach Lücke „knapp am Ziel“ oder Portionen zu 25 g. Die Knöpfe zeigen die gewählte Stufe, ein Satz erklärt Abweichungen. Eigene Festlegungen sind als solche benannt.
- **Wissen:** korrigiert sind Leichtwoche, Dehnen (zwei Beiträge), leichte Gewichte, Eiweiß und Nieren, anaboles Fenster, Muskelfasern, Supersatz, Maximalpuls und Eiweißbedarf; neue Quellen F63–F66. Vier Quellenlisten waren unvollständig, eine Prüfung gleicht sie jetzt mit dem Text ab.
- Rollenvermerke „Sportwissenschaftler“ im Code neutral; Store-Entwurf nennt „kein Medizinprodukt“.

## 2026-12-23 · Test 31: Restpunkte, Laufstart, Schonen (Fassung 2026-12-23-3, Wear 0.24)
- **Suche in den Übungslisten:** wie die allgemeine Suche sortiert, bester Bereich oben, genauer Name zuerst; die Zahl neben dem Bereich zählt nur Treffer (`katSortieren`).
- **Sicherung:** Die Timer-Kopie eines BLOCs zählt nicht mehr als zweiter BLOC (`importInhalt`).
- **Schonen:** Ein Ersatz behält Sätze und Pause des Originals, Zeit gegen Zeit auch die Sekunden; Wiederholungen vom Ersatz, Gewicht leer (`studioErsatzWerte`). Gilt, bis er in dem BLOC eigene Werte hat.
- **Laufstart:** nur Signalton und Vibration, kein „Los! Los!“ mehr; die Uhren ohne Handy geben jetzt auch den Ton.
- **Einstellungen:** „App teilen“ ist weg (Kevin 23.12.); BLOCs, Trainings und die Sicherung lassen sich weiter teilen. Niveau, Ziel und „Rücksicht auf“ stehen nur noch im Fenster „Körperdaten“ (dort mit dem Hinweis zur ärztlichen Abklärung).
- **Zurück im Browser:** Dauert das eigene `history.back()` auf einem ausgelasteten Gerät länger als 1,5 s, kam ein zweiter Sprung dazu und „Heute“ verließ die Web-App. `navWarten` prüft jetzt den Eintrag statt der Zeit.
- **Uhren (Wear 0.24, Garmin):** Zähler in der Pause gehört zur gezeigten Übung; Zeit-BLOCs zeigen Satz und Wiederholung statt „Runde“ (`uhrSatzStand`); Abschluss „3 von 4 Sätzen“, wenn einer nicht bestanden ist.
- „Intervalle“ in der Wochenauswertung zählen bewusst weiter nur Timer-Trainings (Kevin).

## 2026-12-23 · Test 30: Zeit-Übungen, Timer-BLOCs, Uhren (Fassung 2026-12-23-2, Wear 0.23)
- **Zeit-Übungen:** Eingabe wie „Neuer Timer“ (Sätze, Wiederholungen je Satz, Arbeit, Pausen); „je Seite“ heißt links ganz, kurz wechseln, rechts. Regel B: volle Zeit = bestanden, ab der Hälfte ✕ mit der echten Zeit, darunter kein Satz (`zeitSatzWert`).
- **BLOC „Mit Timer“** trägt seine Sätze ein und speichert genau ein Training, auch abgebrochen oder nach einem Neustart. Unter der Hälfte bleibt der Termin offen und wird erfragt.
- **Auswertung:** Sekunden sind weder Wiederholungen noch Gewicht; Rekorde und Vorschläge vergleichen Zeit mit Zeit. Pause 0 bleibt 0.
- **BLOCs:** Gelöschter BLOC nimmt seine Timer-Kopie mit. Hauptmuskel steht nie unter „Nur am Rande“. Sätze und Wiederholungen nur ganzzahlig.
- **Uhren (Wear 0.23, Garmin):** Übungen nach Zeit mit Countdown und Seitenwechsel, Supersatz von selbst weiter, heutiger Stand der BLOCs; Garmin bekommt Änderungen von selbst und große Workouts in Stücken (`garminWorkoutTeile`).
- **Bedienung:** Unterbrochener Entwurf lässt sich weiterbauen (`katEntwurf`); nach dem Neuladen geht es bei der ersten offenen Übung weiter; Suche nennt den genauen Namen zuerst (`suchRang`); Cardio startet nach Zeit; beim früheren Aufhören eine statt zwei Fragen; „LOS GEHT'S!“ im Trainingsplan startet gleich.
- **Anzeige:** Der Kreis im Satz-Training nimmt nur den freien Platz, KG und Arbeit bleiben auch auf 360 × 640 sichtbar; der Titel blendet beim Scrollen aus.

## 2026-12-23 · Plan-Assistent, Zurück-Schutz, Einheitstest wieder grün (Fassung 2026-12-23-1)
- **Plan-Assistent:** Seit „Rumpf / Bauch“ eine Gruppe ist (12-22-1), blieb sein Rumpf-Platz leer: Übungen wiederholten sich öfter und Kreuzheben kam in den Oberkörper-Tag. Er trennt Rumpf und Bauch jetzt wieder (`mgVerteilung(ex, true)`, `MUSKEL_GRP_PLAN`); die Anzeige bleibt bei einer Gruppe. Hüft- und Kniemuster kommen nie mehr in einen Oberkörper-Tag (`paUnterMuster`).
- **Überrasch mich › Nach Schwerpunkt:** die Startwerte ergeben wieder genau 100 % (waren 94 %).
- **Zurück im Browser:** Wer von Heute sofort weiterging, konnte den Wächter im Verlauf verlieren; das nächste „Heute“ verließ dann die Web-App. `syncGuard()` wartet jetzt auf das eigene `history.back()`.
- **Einheitstest:** Ansage-Tests prüfen Englisch (Voreinstellung) und „Wie die App“; Gesten-Tests warten auf den Browser statt fester 250 ms (`navRuhe`).

## 2026-12-22 · Fortschritt: Kopfkarte, Marken, Logbuch-Vorschau (Fassung 2026-12-22-5)
- **Kopfkarte „Dein Verlauf“** steht oben: Plan-Wochen am Stück groß, Rekord in Gold, der nächste Schritt in einem Satz (`fkHeldSatz`). Bleiben weniger Tage als offene Trainings, steht dort „Jedes Training zählt.“
- **Die laufende Woche ist kein Absturz mehr:** Die Linie endet bei der letzten fertigen Woche, die laufende wächst als Balken bis zum gestrichelten Ziel (eigene Minuten je Training × Wochenziel). Beste Woche mit goldenem Ring. Ohne eigene Wahl ab 6 Trainingswochen 12 statt 4 Wochen.
- **Zahlen:** feiner Strich zur nächsten runden Marke; in den letzten 7 Tagen erreicht = Gold, höchstens eine (`fkMarke`). Bei vier oder fünf Zahlen keine Lücke im Raster.
- **Logbuch zugeklappt:** „x von y gesteigert“ und die drei größten Steigerungen (geschätztes Maximum bzw. Wdh., ab drei Runden).
- Beim Öffnen zeichnet sich die Linie einmal (nicht bei reduzierter Bewegung).

## 2026-12-19 · BLOC aufgeräumter, Verschieben in „Dein Ablauf“ (Fassung 2026-12-19-3)
- Gespeicherter BLOC: die Werte je Übung liegen hinter einer Klappe mit Kurzzeile.
- Plan-Bau: Kacheln in „Dein Ablauf“ lange drücken und ziehen.

## 2026-12-19 · Fertige Übung sichtbar (Fassung 2026-12-19-2)
- Satz-Training: fertige Übungen sind oben grün mit Häkchen, die Karte zeigt „Abgeschlossen“.

## 2026-12-19 · Intervall im Satz-Training, Reihenfolge ändern (Fassung 2026-12-19-1)
- Zeit-Übungen im BLOC: Kreis mit bewegter Figur und „Los“; der Timer läuft die Durchgänge und trägt sie als Sätze ein.
- Das Display bleibt im Satz-Training an. Pause ohne eigene Einstellung: 60 s.
- BLOC-Ansicht: Übung lange drücken und ziehen ändert die Reihenfolge (Supersatz/Zirkel als Ganzes).
- Hell: Erklär- und Frage-Blätter sind deckend.

## 2026-12-18 · Trainer: weniger Gewicht nur bei 1–5 Wiederholungen (Fassung 2026-12-18-7)
- Rücknahme-Vorschlag erst, wenn zweimal nur 1–5 Wdh. geschafft wurden. Nach längerer Pause rät der Trainer weiter leichter einzusteigen.

## 2026-12-18 · Kevins Liste: Hellmodus, Körperdaten, beste Woche (Fassung 2026-12-18-6)
- BLOCs: Papierkorb immer sichtbar. Pause zwischen den Übungen: Vorgabe 60 s.
- Startgewicht: reduziert wird nur bei 1–5 Wiederholungen; ab 6 bleibt das eingetragene Gewicht.
- Satz-Training: Der Pausen-Kreis verschwindet nach Ablauf und die bewegte Figur ist wieder da.
- Hell: Ende-Karte, Auswertung, aktiver Reiter und Info-Tafel (ragte aus dem Bild) lesbar.
- Körperdaten in Gruppen. Meine Woche: letzte und beste Woche.
- Quellen, Impressum, Datenschutz, Lizenzen folgen Hell/Dunkel; „Zur App“ führt zurück.

## 2026-12-18 · Garmin: Verbindung zum Handy wieder da (Fassung 2026-12-18-5)
- Der Datenstand war für eine Garmin-Nachricht zu groß: der Katalog geht jetzt in Stücken (Uhr und Handy zusammen aktualisieren).
- Handy: „weckbar“ abgeschaltet, damit Nachrichten wieder ankommen. BLOC muss auf dem Handy laufen.
- Uhr: Absturz „Too Many Timers“ beim Lauf-Start während des Ladens behoben.

## 2026-12-18 · Helle Darstellung auf der Garmin-Uhr (Fassung 2026-12-18-3)
- Menü › Einstellungen › **Design**: Wie Handy (Vorgabe) / Hell / Dunkel, wie auf der Wear-Uhr. Pause in Türkis.
- Umfärbung zentral in `garmin/source/Raster.mc` (`R.h()`). Das Handy schickt `hell` auch an Garmin.
- Alle 6 Modelle bauen; auf der fēnix 5S Plus von Kevin geprüft.

## 2026-12-18 · Test 28: Daten über die Zeit (Fassung 2026-12-18-2)
- **M1** Sicherung einlesen: der Dialog zählt eigene Workouts als BLOCs und Timer-Trainings (Verlauf, auch der kompakte ältere) sowie Läufe als Trainings – nicht mehr „0, 0“ für Timer- und Lauf-Nutzer. Satz-Trainings und Läufe zählen nicht doppelt.
- **M3** Zwei Fenster (Browser-Tab und installierte App): ein Stempel `sporttimer-data-v1-stand` neben dem Stand zeigt, ob ein anderes Fenster gespeichert hat. Ruhige Seiten (Heute, Tools, Kalender, Fortschritt, Einstellungen) übernehmen den neuen Stand sofort („Änderungen aus einem anderen Fenster übernommen“); mitten in einem Ablauf fragt BLOC vor dem Speichern „Neu laden“ oder „Hier behalten“. Nie mehr still überschreiben.
- **M2** Speicher voll: die Meldung mit „Sichern“ kommt schon beim ersten nicht gespeicherten Satz; die Auswertung sagt „Nicht gespeichert – Speicher voll.“ statt „Dein erster Eintrag …“.
- **M4** Plan bzw. BLOC ohne Namen erscheint in Listen und Kalender als „Plan ohne Namen“ / „BLOC ohne Namen“.

## 2026-12-18 · Helle Darstellung auf der Wear-Uhr (Fassung 2026-12-18-1, Uhr 0.22)
- Einstellungen › **Design**: Wie Handy (Vorgabe) / Hell / Dunkel. Gleiches Layout, andere Farbsprache: Elfenbein mit Höhenlinien statt Foto, dunkle Schrift, Orange bleibt.
- Umfärbung zentral in `Zeichner.h()`; im Stromspar-Modus bleibt die Uhr schwarz. Satzpause und Timer-Pause wie am Handy in Türkis (hell und dunkel). Das Handy schickt sein Design als `hell` mit den Uhr-Daten.
- Garmin folgt.

## 2026-12-18 · Sprach-Bausteine für Ansagen (nur Android-App)
- **Eigene Stimmen statt Handy-Stimme:** Ansagen bei Lauf, Rad, Intervallen, Coach und Player setzen sich aus fertigen Clips zusammen (Deutsch: Thorsten, CC0; Englisch: Alba, CC BY 4.0). Je Sprache etwa 280 Clips, zusammen rund 1,3 MB.
- Clips: `android/app/src/main/assets/sprache/de|en/*.ogg` + `manifest.txt`, gebaut mit `scripts/sprache-bauen.py` (Piper, einmalig; Wörterbuch und Zahlwörter stehen im Skript). Die deutsche „Pace“ wird als „Pehs“ gesprochen (Schreibweise im Skript, `MITTE`).
- Zahlen 0–99 als ganze Clips, mittendrin und am Satzende; Hunderter/Tausender und Kommazahlen werden zusammengesetzt. „1 Minuten“ im Text wird zu „eine Minute“.
- `Klangbau.java` zerlegt den Text, `Klangspieler.java` entschlüsselt die Clips und baut eine WAV-Datei, `Sprecher.java` spielt sie wie bisher ab. Fehlt irgendein Baustein (zum Beispiel ein Übungsname), spricht wie bisher die Sprachausgabe des Handys den ganzen Satz.
- Wear und Garmin schicken weiter fertige Sätze ans Handy und profitieren ohne Änderung. Web/iOS bleiben bei der Browser-Stimme.
- `lizenzen.html`: Namensnennung für Alba (CC BY 4.0) und Thorsten.
- Nach Hörproben mit Kevin: Pace 3:00–9:00 als ganze Sätze (361 je Sprache, normales Tempo), außerhalb spricht die Standard-Stimme des Handys. Deutsch: „Puls“ heißt in der Ansage „Herzfrequenz“, „Hälfte geschafft“ wird „Halbzeit. Weiter so!“, „Pace“ klingt als „Pehs“. Englisch: „Halfway. Keep going!“, Tempo 0,95 (Deutsch 0,85). Etwas größere Pausen.

## 2026-12-17 · Test 27: Korrekturen Sport, Bug, Uhr, Schonen (Fassung 2026-12-17-10)
- **G1** Sicherung mit Plan ohne Wochentage/Name: wird beim Einlesen und beim Start geheilt (`tage[]`, `name`), Trainingsplan öffnet auch nach Neustart.
- **G2** BLOC löschen: bleibt im Plan-Tag nur Aufwärmen/Dehnen, gehen Tag und offene Termine mit; die Frage nennt das.
- **G3** Einbeinstand ab 65 als Zeitsatz: 2 × 20 s je Bein an Wand oder Stuhl (Sportwissenschaftler), Steigerung bis 3 × 30 s.
- **G4** Mobility-Tage füllen die gewählte Dauer (weitere Dehn-Workouts, bei eigenem Pool längerer Dehn-BLOC); 20 Min → 16 Min statt 9.
- **G5** „heute …′“ in Meine Woche: die beim Anlegen gewählte Plandauer statt fest 30.
- **G6** Einzahl „1 Training“ / „1 workout“ (Kurve, Trainingstage, Heute-Karte).
- **G7** Kein Startgewicht und kein „≈ % deines Maximums“ bei Schwung-, Technik- und Ganzkörperübungen (Swing, Snatch, Clean, Thruster, Get-up, Windmill, Figure 8, Halo, Schlitten …; Liste vom Sportwissenschaftler). Push Press bleibt erlaubt.
- **G8** Muskelaufbau/Kraft ohne Gewicht: mindestens 12 Wdh. (außer Stange/Dip), wie im Ausdauer-Zweig.
- **G9** Turkish Get-up, Windmill, Figure 8, Halo, Bottoms-up Press, Overhead Squat (KB), Sumo High Pull: nicht als Muskel-/Kraftübung, nie für Einsteiger und ab 65.
- **G10/G11** Startgewicht: Probesatz-Text „bis nur noch 1–2 gehen würden“; Fehler je Feld („Gewicht zwischen 0,5 und 500 kg“), „1.000“ → „Meintest du 1000 kg?“, Übernehmen gesperrt.
- **G12** „Wirklich x kg?“ auch weit unter dem Arbeitsgewicht (unter der Hälfte, mehr als 5 kg).
- **G13** Uhr-Sätze mit unmöglichen Werten (unter 0, über 500 kg, keine Wdh.) werden verworfen und gemeldet statt still begrenzt.
- **G14** Legende „Wochenziel geschafft“ nur mit vollem Punkt.
- **G15** Doppeltipp-Sperre je Karte; nach abgelehnter Eingabe keine Sperre.
- **G16** Langer Planname in der Trainings-Zeile mit „…“, die Zählung „1/1“ bleibt.
- Offen für Kevin: Sprunggelenk-Wegfall (40 statt 22), 1 Krafttag bei Beweglichkeit, Power Clean/Schlitten in „Überrasch mich“ mit Knie, Startgewicht im zweiten BLOC.

## 2026-12-17 · Startgewicht beim ersten Mal, Timer-Weiter, Rücksicht-Figur (Fassung 2026-12-17-9)
- **Startgewicht** (Kevin 17.12., abgestimmt mit IT, Produkt und UX): Bei Übungen mit Gewicht fragt das erste Mal ein Kästchen „Was hast du zuletzt geschafft?“ (kg × Wdh., 1 Wdh. = Maximum) statt des Textstreifens. BLOC schätzt das Maximum (Epley) und schlägt das Startgewicht für das Ziel mit 1–2 Wdh. Reserve vor (Maximum / (1 + (Ziel + 2) / 30), abgerundet auf die Gewichtsstufe; Ziel 10 ≈ 71 %, Ziel 5 ≈ 81 %). Gespeichert nur `kg` und übungsweit `rm1` – kein „erhöht/manuell“, Tipps und Rekorde bleiben unberührt.
- „Weiß ich nicht“ → Probesatz: leicht anfangen, danach schlägt BLOC das Gewicht für die übrigen Sätze vor („Aus deinem Probesatz: …“; Schätzung bis 20 Wdh., höchstens +50 %).
- Einsteiger sehen den bisherigen Hinweis und die Zeile eingeklappt; Erfahrene haben bei Hauptübungen „1 Wdh.“ vorbelegt. Nicht bei Übungen ohne Gewicht, nach Zeit oder mit Unterstützung.
- Info-Tafel jeder Übung (auch aus der Suche): eingeklappte Zeile „Startgewicht eintragen“ bzw. „Dein Maximum ≈ … kg“; aus dem ersten Training heraus offen.
- Unter der Gewichtseingabe klein „≈ x % deines Maximums“ (live); ab 90 % bei mehr als 3 Wdh. nur ein i, gesperrt wird nichts. Nach eigener Eingabe entfällt die Kalibrierfrage in den ersten zwei Runden.
- **Timer „Weiter“**: sprang so viele Schritte, wie an dem Tag Timer geöffnet wurden (der Klick-Handler hing bei jedem Öffnen erneut an `#playerRoot`). Jetzt einmal gebunden.
- **Timer-Striche**: der laufende Satz ist kräftig orange und pulsiert (vorher 45–50 % Deckkraft); bei „Bewegung reduzieren“ ruhig.
- **Rücksicht auf**: die Figur ist jetzt dieselbe wie bei der Muskelgruppen-Auswahl (`KK_ZONEN_G`), Gelenke an den Fugen der Zonen.
- Einheitstest: neuer Test zum Startgewicht, 259/259 grün.

## 2026-12-17 · Test 26 Fehlersuche: Korrekturen (Fassung 2026-12-17-8)
- Rücksicht: Treppensteigen ersetzt bei „Keine Sprünge“ leichtes Cardio (Kevin 17.12., Empfehlung Sportwissenschaftler); dort fallen nur noch 3 statt 11 Übungen weg.
- B1: Eine Sicherung mit einem kaputten Eintrag (null, {}) legt die App nicht mehr lahm. Listen behalten beim Einlesen und bei jedem Start nur gültige Einträge (ein schon kaputter Stand heilt sich), der Dialog zählt nur diese, „nicht gelesen“ nur bei echtem Lesefehler, jede Karte auf Heute ist einzeln abgesichert.
- F1: Meine Woche und Fortschritt rechnen Tage über das Kalenderdatum – das Training am Sonntag 23:20 der Herbst-Umstellung zählt wieder.
- F2: Doppeltipp auf „Satz eintragen“ trägt einen Satz ein; „Fertig“ und „Training speichern“ wirken nur einmal.
- F3: Der unterbrochene Timer bleibt gemerkt, bis man Fortsetzen, Neu starten oder × tippt (auch nach mehrfachem Neuladen); Heute zeigt „Timer wurde unterbrochen · Fortsetzen“.
- V1: Die Zurück-Taste im Satz-Training fragt wie × (Speichern · Später weiter · Verwerfen).
- V2: Unter 0 kg, „1.000“ kg und unter 1 Wiederholung werden nicht mehr still korrigiert, sondern mit Hinweis abgelehnt.
- Feinschliff: Browser-Sicherung heißt `bloc-sicherung-…`, GPX-Datei nach Ortszeit, „So geht's“ und „Home-Bildschirm“ per Tastatur bedienbar, gelöschte eigene Übung behält im Logbuch ihren Namen (ihre Übungsdaten bleiben bewusst für die alten Trainings).

## 2026-12-17 · Test 25b „Rücksicht auf“: Korrekturen (Fassung 2026-12-17-6, Feinschliff -7)
- **N1** (b388a4c): Sätze bleiben im Training, auch wenn die Rücksicht mitten drin wechselt. Gesperrte Übungen mit Sätzen von heute bleiben (neben dem Ersatz) im Satz-Training, beim Speichern, Zählen und in der Auswertung, mit „schon begonnen“ und i.
- **N2** (887b61a): Kein stilles Löschen, wenn alles weggeschont ist. Leer-Prüfungen auf die gespeicherte Liste; BLOC-Seite zeigt den Rücksicht-Hinweis samt Speichern; Kalender und Trainingsplan zeigen beim Start den Hinweis.
- **N3** (19243a2): Tausch und Wegfall sichtbar in Satz-Training, BLOC-Seite („6 von 7 Übungen · Rücksicht auf Knie“, Weggefallenes ausgegraut mit i) und Baukasten (Punkt an gesperrten Kacheln, weiter wählbar).
- **N4** (3e061ac): Plan mit Rücksicht angelegt, Rücksicht aus: einmal fragen „Jetzt neu zusammenstellen?“. Ja befüllt die Plan-BLOCs neu (gleiche Ids, Namen, Termine; Erledigtes bleibt), Später zeigt ein i mit „Plan anpassen“.
- **N5–N8** (4ae0646, mit dem Sportwissenschaftler): Cardio-Notersatz nie schwerer; Seitlicher Shuffle bei „Keine Sprünge“ frei; Knie sperrt High Knees und Nordic Curl; Halten → Wiederholungen mit Richtwert im i.
- **H** (e439c86): durchgestrichener Name ohne doppelten Klammerzusatz, Trennung nur an Silbengrenzen.
- Einheitstests: die drei roten Prüfungen waren veraltet (Band als Sondertool, Neuladen nur mit gemerktem Timer, englische Ansage-Stimme) und sind angepasst. 251/251 grün.
- Katalog: Verstoß, doppelt, neue Ausrüstung, schwerer überall 0. Leere BLOCs nur bei allen 7 Bereichen zugleich (6).
- Feinschliff (-7): das i an „statt …“ klappt unter der Zeile in der Karte auf (ragte vorher heraus); der Punkt im Baukasten ist gut sichtbar (wurde von einer Kachel-Regel auf 40 % verkleinert).

## 2026-12-17 · Rücksicht: Cardio-Ersatz ohne Sprünge (Fassung 2026-12-17-5)
- Kevin: Bei Sprunggelenk und „Keine Sprünge“ dürfen Bear Crawl, Plank Steps (und Plank Shoulder Taps) den Cardio-Platz übernehmen, wenn kein Ausdauer-Ersatz passt (`SCHON_CARDIO_ERSATZ`).
- Schattenboxen kommt nie mehr als Ersatz (zu mittelmäßig, `SCHON_NIE_ERSATZ`).
- Katalog: 1102 Tausche / 144 weg (vorher 1070 / 176); Sprunggelenk 22 statt 47, „Keine Sprünge“ 4 statt 15 weg; nur noch 4 BLOC-Fälle verlieren die Hälfte.

## 2026-12-17 · Rücksicht: Ersatz nur, wenn er passt – Mittelweg (Fassung 2026-12-17-4)
- Kevin: „im Zweifel streichen“, aber mit Mittelweg. `schonPasst`: Ersatz nie schwerer als das Original (leichter erlaubt), Drücken nie durch Ziehen, Grundübung nur durch dasselbe Muster, Isolation nur für denselben Muskel, Ausdauer bleibt Ausdauer. Bei Ellbogen fällt Arm-Isolation ersatzlos weg.
- `SCHON_WUNSCH`: feste Wunsch-Ersatze aus der Fachprüfung (z. B. Burpee-Klimmzug → Chin-Up, Wall Sit → Kniebeuge zum Stuhl, Cossack → Beinanführen, Hanging Leg Raise → Leg Raises, Farmer Carry → Side Plank).
- Katalog über alle Bereiche: vorher 1200 Tausche / 46 weg (viele Musterbrüche), streng 1004 / 242, jetzt 1070 / 176. Fast die Hälfte der weggefallenen ist Cardio bei Sprunggelenk und „Keine Sprünge“ (offene Entscheidung Cardio-Ersatz).

## 2026-12-17 · Rücksicht: Sicherheitslücken der Fachprüfung behoben (Fassung 2026-12-17-3)
- **Ersatz belastet die geschonte Stelle nicht mehr** (Fachprüfung, `Test25-Fachpruefung-Ersatz.md`): `PA_AUS` ergänzt um Brücke halten (Handgelenk, Schulter, Ellbogen), Ringe, einarmige und Archer-Liegestütze, Pike/Handstand, Körpergewichts-Curl, High Pull, Dragon Flag (Ellbogen), Windmill, Untergriff- und Sphinx-Liegestütz, Long-Arm, Dragon Flag (Schulter), High Pull und Push Press (Handgelenk), Abdruck von der Stufe (Sprunggelenk), Sprint, Fast Feet, Butt Kicks (Knie). Bei Ellbogen kommt keine Arm-Übung als Ersatz.
- **Freigegeben (Falschtreffer):** Brücke mit Fersengang beim Handgelenk, Mountain Climbers bei „Keine Sprünge“, Schattenboxen beim Sprunggelenk, Plank Burpees (ohne Sprung) bei Knie, Hüfte, Sprunggelenk und „Keine Sprünge“.
- Neuer Einheitstest als Sicherheitsnetz über alle Katalog-BLOCs und Bereiche: 1200 Tausche, keiner auf der Warnliste.
- Offen (Entscheidung Kevin): Strenge, Cardio-Ersatz, Arm-Isolation bei Ellbogen, Wiederholungen beim leichteren Ersatz, Muster-Regeln (z. B. Drücken nur durch Drücken).

## 2026-12-17 · Test 25 „Rücksicht auf“: Befunde behoben (Fassung 2026-12-17-2)
- **A, Plan-Fortschritt bleibt:** Rücksicht umschalten legt den Plan aus dem Plan-Assistenten nicht mehr neu an (das löschte Termine und Häkchen). Die BLOCs schonen beim Training selbst, nachgezogen werden nur die Antworten (`ruecksichtPlaeneAnpassen`).
- **B, Satz-BLOCs und Uhr schonen:** `stPlanIds` liefert die geschonte Liste (fester Ersatz, zwischengespeichert), `stPlanIdsRoh` das Gespeicherte für Bearbeiten und Teilen. Damit folgen Satz-Training, Kalender, Uhr und Timer-Start der Rücksicht.
- **C, Original bleibt:** „Nach Sätzen trainieren“ speichert die Übungen vor dem Tausch, auch weggefallene (`katPlanAusDraft`).
- **D:** „Frogs“ gilt beim Sprunggelenk als gesperrt.
- **F:** Ist ein BLOC ganz weggeschont, erklärt das Deckblatt es in einem Satz und bietet „Überrasch mich“ statt eines grauen Startknopfs.
- **G und fachliche Punkte:** Ersatz braucht keine Stufe, keinen Kasten und keine Bank, wenn das Original keine braucht (außer im Fitnessstudio). Die Schwierigkeit zählt bis 3 Punkte statt 1, mehr als eine Stufe Unterschied nur als letzte Wahl. Pseudo-Planche ist beim Ellbogen gesperrt. Prüfung über alle Katalog-BLOCs: 1060 Tausche, 0 Verstöße.
- **H:** Der durchgestrichene Originalname darf drei Zeilen haben statt „Ausfallsch…“.

## 2026-12-17 · Rücksicht als Karte, Flagge, Zwischenzeit 2 h, Mülleimer, Hell/Dunkel (Fassung 2026-12-17-1)
- **„Rücksicht auf“ auf Heute einklappbar (Entwurf „BLOC Rücksicht auf“, Vorschlag 1):** zu nur Titel und eine Zeile („Schont Knie und Hüfte, ohne Sprünge“), auf eine große Figur mit Gelenken und Beschriftungen zum Antippen (orange mit Höhenlinien-Ringen), „Keine Sprünge“ als Schalter, „Auswahl zurücksetzen“. Auf/zu merkt sich `settings.rsZu` (Voreinstellung zu). Ersetzt die Kugeln (`ruecksichtHeuteHTML`, `ruecksichtKarteBinden` in js/25-plan-assistent.js).
- **Ukraine Twist:** Die Flagge liegt wieder hinter der Figur, in Hell und Dunkel (das Höhenlinien-Design hatte den Hintergrund der Figur geleert), auch bei Ukraine Twist (Kettlebell) und in den Studio-Kacheln.
- **Zwischenzeit zählt bis 2 Stunden:** Zwei Timer oder Trainings mit bis zu 2 Stunden Abstand sind ein Training, die Zeit dazwischen zählt mit (`besuchLuecke`, vorher 60 Minuten).
- **Kalender:** Löschen hat einen Mülleimer statt der drei Punkte.
- **Hell/Dunkel** wieder oben links neben der Lupe (Heute, Training).
- **Android:** keine Cloud-Sicherung und keine Übernahme beim Geräte-Umzug (`dataExtractionRules`), damit eine neu installierte App leer startet.

## 2026-12-15 · Beide Seiten auch in den Kacheln (Fassung 2026-12-15-12)
- Kacheln (Katalog, Baukasten, Bibliothek, Körperkarte) zeigen Übungen je Seite jetzt im Seitenwechsel wie die Info: `illuHTML` setzt bei `fig-illu`, `lib-illu` und `pg-fig` ohne Seitenangabe `"wechsel"` (Anlass: Archer-Liegestütz zeigte in der Kachel nur eine Seite).
- Prüfung aller Übungen: Alle Übungen je Seite mit Figur wechseln jetzt in den Kacheln. 16 klar einseitige Übungen waren nicht als „je Seite“ markiert und sind es jetzt (wie ihre Geschwister): kb-press, kb-overhead-squat, db-seated-calf-raise, single-leg-hop, single-leg-push-off, cable-front-raise, cable-standing-twist-row, prone-hip-extension, standing-hip-extension, band-external-rotation-90, side-plank-hip-dip, side-plank-leg-raise, side-plank-knees, db-side-bend, cable-side-bend, oblique-crunch. Bereits gespeicherte Pläne behalten ihre Einstellung.

## 2026-12-15 · Ansagen immer mit der englischen Stimme (Fassung 2026-12-15-11)

- **Kevin: immer die englische Stimme des Handys, auch für deutsche Ansagen.** Timer- und Lauf-Ansagen sprechen über die Android-Sprachausgabe (BlocSprache) bzw. den Browser stets mit Englisch (britisch bevorzugt, sonst jede englische Stimme); der Text bleibt in der Sprache der App. Eine deutsche Stimme muss nicht installiert sein. Der Hinweis „Stimme fehlt“ kommt nur noch, wenn keine englische Stimme da ist (`STIMME_DE` in js/16-lauf.js).

## 2026-12-15 · Überrasch mich: Zahlen auf den Kacheln (Fassung 2026-12-15-10)

- **Jede Kachel zählt ihre eigenen Übungen:** Nach dem Antippen von Fitnessstudio (wählt seine sechs Geräte vor) zeigte die Park-Kachel 328 statt 35 Übungen und Körpergewicht 460 statt 167, weil gewählte Ausrüstung beim Ziehen immer zählt. Jetzt zählen Geräte anderer Trainingsarten auf der Kachel nicht mit. Gewählte Sondertools (Band, Sprungseil) kommen weiter auf jede Kachel, wie beim Ziehen: Körpergewicht mit Band 216 (`spTrainZahlenFuer` in js/13-teilen-editor.js; Hinweis aus der Sitzung „Meine Woche“).

## 2026-12-15 · Filter: Band und Sprungseil als Sondertools (Fassung 2026-12-15-9)

- **Nie grau, eigene Reihe (Kevin 15.12.):** Widerstandsband und Sprungseil gehören zu keiner Trainingsart. Im Filter (Baukasten, Übungs- und Workoutkatalog, Suche, Überrasch mich) werden sie nie grau und stehen in einer eigenen Reihe unter den Geräten. Ein Wechsel der Trainingsart wirft sie nicht mehr heraus.
- **Ihre Übungen nur, wenn gewählt:** Fitnessstudio, Calisthenic-Park und Körpergewicht zeigen Band- und Seil-Übungen erst, wenn man Band oder Sprungseil antippt, dann zu jeder Trainingsart dazu (Calisthenic-Park 35, mit Band 84). Nur ein Sondertool und keine Trainingsart: nur dessen Übungen (Sprungseil 4, Band 49). Die Zahlen auf den Karten zählen ohne Sondertools: Fitnessstudio 299, Calisthenic-Park 35, Körpergewicht 167 (`AUSR_SONDER`, `ausrTrainPasst` in js/07-studio.js; Suche und Übungskatalog nutzen dieselbe Regel).
- **Kleines i statt Textzeile:** Die Erklärung zum Grau steht als i am Schritt „Ausrüstung“, ohne Leuchten; einmal gelesen, verschwindet es (`ausrSchrittHTML`, `infoGelesen["ausr-grau"]`, auch in Überrasch mich).
- **Schnelltest:** Calisthenic-Park ohne Band zeigt keine Band-Übungen, Band und Seil sind nie grau, Band kommt zur Trainingsart dazu, nur Sprungseil zeigt nur Seil-Übungen.

## 2026-12-15 · Band und Sprungseil als Sondertools (Fassung 2026-12-15-8)

- **Kevin: Widerstandsband und Sprungseil sind Sondertools, nie vorausgewählt, nur wenn man sich dafür entscheidet.** Fitnessstudio antippen in Überrasch mich wählt nur Multipresse, Kabelzug, Langhantel, Kurzhantel, Maschine und Kettlebell vor. Die Regel „Fitnessstudio ohne Ausrüstungswahl = alles da“ nimmt Band und Seil aus; ihre Übungen kommen nur, wenn sie gewählt sind (`SP_SONDER` in js/13-teilen-editor.js).

## 2026-12-15 · Feedback-Durchsicht: Ausrüstung, Ansagen, Datenschutz (Fassung 2026-12-15-7)

- **Ausrüstung in Überrasch mich, Nach Gewichtung und Tauschen (Kevin: „das habe ich dabei“):** Übungen ohne Gerät kommen zur gewählten Trainingsart immer mit; gewählte Ausrüstung kommt dazu, statt sie zu ersetzen, und zählt unabhängig von der Trainingsart (Körpergewicht + Kurzhantel bringt auch Kurzhantel-Übungen). Übungen mit Gerät nur, wenn das Gerät gewählt ist: Sprungseil (zählt zu Körpergewicht) und Band (zählt auch zum Park) kommen nicht mehr ungefragt; vorher brachte „Sprungseil“ nur noch Seil-Übungen und „Park“ mehr Band- als Stangenübungen. Gar nichts gewählt: nur Körpergewicht ohne Gerät. Regel in `spAusrOk` (js/13-teilen-editor.js), auch in `stGenPool`.
- **Keine Voreinstellung:** Überrasch mich startet beim ersten Mal ohne Trainingsart (vorher Körpergewicht) und ohne Cardio aus dem Profilziel; nur die Intensität kommt aus dem Niveau. Einmal Gewähltes bleibt gespeichert. Fitnessstudio antippen wählt dessen Geräte mit (ohne Sprungseil), man wählt ab, was fehlt. Die Kacheln zeigen die Zahl, die Überrasch mich mit der gewählten Ausrüstung wirklich ziehen kann. Der Hinweis „gehört zu Fitnessstudio“ entfällt dort.
- **Sprachansagen im Timer in der Sprache der App** (vorher immer Englisch) und wie beim Lauf über die Sprachausgabe von Android (BlocSprache), sonst die des Browsers. Fehlt die Stimme, kommt einmal je Sitzung ein Hinweis, wo man sie nachinstalliert, statt stiller Ansagen. Schalter heißt nur noch „Sprachansagen“.
- **Datenschutzerklärung:** „keine Übermittlung an einen BLOC-Server“ statt „sendet keine Daten“, dazu eine Liste, wann Daten das Gerät verlassen; Wear-OS-Verbindung vorsichtiger (je nach Verbindung über Server von Google); neuer Abschnitt Gesundheitsdaten (Art. 9, Einwilligung durch Eintragen, Widerruf); Rechtsgrundlage für die lokale Verarbeitung; Löschen und Uhren/andere Dienste; Rechte bei Daten von Garmin und bei Verkaufsberichten.
- **Rechtsseiten zeigen nur noch eine Sprache:** die der App (Einstellung, sonst Gerät); Umschalten oben über „English“/„Deutsch“ per Anker (#en/#de), damit es offline klappt. Englisch hat eigene Leiste und den Anker #disclaimer.
- Schnelltest an die neue Regel angepasst (Standard ohne Auswahl, Fitnessstudio mit Geräten, B-02).

## 2026-12-15 · Andere Seite seitlich mit dem anderen Arm statt gedreht (Fassung 2026-12-15-6)

- **Kevin: Der Archer flippt komisch, seitlich wird die Figur um 180 Grad gedreht. Fachlich falsch, man nimmt nur den anderen Arm.** In der Seitenansicht dreht sich die Figur für die andere Seite nicht mehr um:
  - Sie bleibt stehen, wie sie steht. Vorderes und hinteres Glied tauschen (`qTausch`, `illuSeitenModus` → `tausch` bzw. `wechselT`): Der andere Arm bzw. das andere Bein arbeitet, Hantel, Kettlebell, Band und Kabel gehen mit dem Glied mit.
  - Im Timer zeigt die Figur die Seite, die dran ist. In der Übungsansicht wechselt sie nach jedem Durchlauf mit einer ruhigen Überblendung (0,5 s) statt der Klappbewegung.
  - Gilt für 88 der 99 Seitenansichten von Übungen je Seite, auch für den Archer-Liegestütz: Seitlich beugt erst der vordere, nach dem Wechsel der hintere Arm, wie vor Runde 8.
- **Weiter gespiegelt** werden Vorder- und Draufsichten (dort ist Spiegeln richtig) und 11 Seitenansichten, bei denen man sich für die andere Seite wirklich umdreht (`ILLU_DREHT`): auf der anderen Seite liegen (Muschel, Seitlage-Übungen, Sleeper-Stretch) oder der Anker steht seitlich (Pallof-Press, Kniende Rumpfdrehung mit Band). Auch dort blendet der Wechsel jetzt über.
- **Freie Glieder ergänzt:** Bei 12 Figuren war nur der arbeitende Arm bzw. das Bein gezeichnet, beide Seiten hätten gleich ausgesehen. Jetzt hängt der freie Arm locker (Kettlebell Clean, Koffer-Kreuzheben, Einarmiges Schulterdrücken am Kabelzug, Bizeps dehnen an der Wand), liegt auf dem unteren Rücken (Einarmiger Liegestütz), auf Knie oder Oberschenkel (Konzentrations-Curl mit Band, Einarmiger Preacher Curl) oder stützt sich hinter der Hüfte auf der Bank ab (Unterarm drehen nach innen und außen, Einarmiger Handgelenkcurl). Das freie Bein bleibt liegen (Beinbeugen im Liegen mit Band) bzw. ist angewinkelt (Donkey Calf Raise).
- Ohne sichtbaren Unterschied bleibt nur die Drehdehnung liegend von der Seite. Die Ansicht von oben zeigt dort die Seite.
- Geprüft: alle 99 Seitenansichten mit beiden Seiten im Prüfblatt; in der App Timer links/rechts, Info aus dem Timer und Wechsel in der Übungsansicht (je eine Momentaufnahme, keine Skriptfehler); Figurenprüfung ohne neue Befunde (555); Schnelltest 62/62. Figuren-Prüfliste: Einträge „2026-12-15“.

## 2026-12-15 · Datenschutz und Impressum: kostenlos mit Freischaltung (Fassung 2026-12-15-5)

- **Kevin: BLOC ist kostenlos; Trainingsplan und Kalender lassen sich mit einem einmaligen Kauf in der App freischalten.** Datenschutzerklärung und Impressum (DE/EN) sagen das jetzt statt „einmaliger Preis“.
- **Kauf in der App:** Verkäufer ist der Store (Google Play, später App Store). Die App fragt dort nach, ob freigeschaltet ist, ohne BLOC-Konto und ohne BLOC-Server. BLOC erhält keine Zahlungsdaten, keinen Namen und keine E-Mail-Adresse.
- **Verkaufsberichte (Hinweis aus einer Durchsicht von außen):** Der Anbieter bekommt vom Store Berichte mit Bestellnummer, Datum, Produkt, Preis, Land (je nach Store Region/PLZ). Sie werden als Buchungsbelege nach § 147 AO aufbewahrt (8 bis 10 Jahre, Art. 6 Abs. 1 lit. c DSGVO) und dann gelöscht. Neu ausdrücklich: nur für Buchhaltung und Steuer, keine Werbung, keine Profile, kein Verkauf, keine Verknüpfung mit App-Daten; Weitergabe nur an Steuerberatung und Finanzamt, wenn das Gesetz es verlangt.
- Stand beider Seiten: 15. Dezember 2026. Den Kauf selbst gibt es in der App noch nicht.

## 2026-12-15 · Rücksicht: Timer mittig, Regeln und Ersatz geprüft, Rückweg nach dem Training (Fassung 2026-12-15-4)

- **Kevin: Mit Rücksicht auf Schulter stand die Übung nicht mehr mittig.** Ursache war die zugeklappte Lasche des orangen „geändert“-i: unsichtbar, aber bei einem i weit rechts ragte sie bis 511 px über den Rand. Android machte die Seite dann breiter, und alles Feste (Timer, Hintergrund) rutschte nach rechts.
  - Geschlossen ist die Lasche jetzt ganz weg (Aufziehen bleibt animiert), sie richtet sich an der echten Seitenbreite aus, und `html, body` schneiden seitlich ab (`overflow-x:clip`) als Sicherung.
  - Geprüft ohne die Sicherung: 23 Seiten, 158 Katalog-Deckblätter und 607 Übungs-Infos mit allen Rücksichten, in 412 und 360 px. Nirgends mehr zu breit.
- **Kevin: Bei Brust Kraft (Park) tat sich mit Schulter und Ellbogen nichts.** Alle 607 Übungen gegen die Regeln geprüft (Maßstab: weglassen, was den Bereich unter hoher Last oder in Endstellung belastet).
  - Ergänzt u. a.: Support Hold, L-Sit, Klimmzüge, Schulterdrücken, Überkopf-Trizeps, Liegestütz mit erhöhten Füßen (Schulter); Dips, Diamant- und Klatsch-Liegestütze (Ellbogen); Umsetzen, Reißen, Frontkniebeuge (Handgelenk).
  - Fehlgriffe durch Wortteile entfernt: hamstring ≠ ring, woodchop ≠ hop, lateral-raise ≠ seitliche Sprünge, Box-Kniebeuge, Hip Dips, Unterarmstütz beim Handgelenk.
  - Gesperrt: Schulter 66 → 115, Ellbogen 48 → 81, Handgelenk 67 → 79, Knie 66 → 68, Hüfte 52 → 58, Sprung 61 → 46, Impact 39 → 36.
- **Ersatz:** Im Park gehen auch Übungen ganz ohne Ausrüstung, und eine Stangen-Übung darf durch eine Kraft- oder Bauch-Übung ersetzt werden. Bei Gleichstand gewinnt die Stufe, die näher am Original liegt.
  - Über 158 Katalog-BLOCs und 11 Rücksicht-Kombinationen: gleiche Muskelgruppe 58 % → 67 %, gleiches Muster 34 % → 40 %, ganz weggefallen 244 → 16 (im Park 228 → 0). Kein Ersatz ist selbst gesperrt oder braucht mehr Ausrüstung.
  - Brust Kraft (Park) bei Schulter + Ellbogen: Rudern und sechs Liegestütz-Varianten statt Curls, Captain's Chair und drei weggefallenen Übungen.
- **Kevin: nach dem Training im Timer gelandet.** Stand der Fertig-Bildschirm noch und der Browser lud die Seite neu (z. B. nach einem App-Wechsel), meldete BLOC „Timer unterbrochen“ auf der Timer-Seite, obwohl das Training schon gespeichert war. Starts aus Trainingsplan, Übung oder Studio liefen in diesem Fall sogar von vorn los.
  - Jetzt bei jedem Start: fertig → Heute (wie mit „Fertig“); mittendrin unterbrochen → Timer-Seite mit Fortsetzen an der gemerkten Stelle.
- Geprüft: Deckblatt und Timer in 412 px, Rückwege (Fertig, Zurück-Taste, Browser-Zurück, Neuladen fertig und mittendrin, Fortsetzen, Neu starten), Schnelltest. Vorschau: `BLOC-Ruecksicht-Ersatz-Vorschau.png`.

## 2026-12-15 · Meine Woche: Wochenwerte je Disziplin (Fassung 2026-12-15-3)

- **Kevin: in Meine Woche oben rechts klein die Werte je Disziplin, blass davor die Vorwoche, aber nur, wenn solche Übungen gemacht wurden.** Neben Trainings und Geplant steht jetzt, was es in dieser Woche gibt:
  - **gestemmt:** Volumen der gespeicherten Trainings (kg × Wdh. der Arbeitssätze), ab 1000 kg in t
  - **Laufen, Rad, Gehen:** Kilometer je Art
  - **Intervalle:** erledigte Arbeitsphasen der Timer-Workouts
- Gibt es nichts davon, bleibt die Karte wie bisher. Mit Werten werden Trainings und Geplant etwas kleiner; was oben nicht passt, rutscht rechtsbündig in eine Zeile darunter.
- Blass davor steht der Wert der Vorwoche (in der Farbe der Linie „letzte“). Gab es ihn nicht, steht nur der Wert dieser Woche.
- **Intervalle im Verlauf:** Timer-Workouts speichern jetzt die erledigten Arbeitsphasen (`iv`, auch beim Abbruch), und das Aufräumen des Verlaufs behält sie. Ältere Einträge werden aus dem Workout geschätzt (bei Abbruch anteilig).
- Geprüft: Karte mit Testdaten in 412 und 360 px, dunkel und hell; Intervalle bei ganzem Durchgang, Abbruch und älteren Einträgen; Schnelltest. Vorschau zum Durchklicken: `BLOC-MeineWoche-Vorschau.html`.

## 2026-12-15 · Innenrotation am Kabelzug neu gezeichnet (Fassung 2026-12-15-2)

- **Kevin: neu zeichnen.** Der Kabelturm stand wie bei der Außenrotation auf der Gegenseite. So hätte das Seil die Innenrotation unterstützt statt gebremst.
  - Jetzt steht der Turm auf der Seite des Arbeitsarms (wie bei der Innenrotation mit Band): Start mit dem Unterarm außen zum Kabel, Ende vor dem Bauch.
  - Das Seil läuft wie bei allen Kabelzügen mit der Hand mit (`KABEL`); feste Seillinien in den Posen gibt es bei dieser Übung nicht mehr.
- **Text:** Ausgangsposition „Unterarm nach außen zum Kabel gedreht“ (DE/EN), damit klar ist, auf welcher Seite das Kabel ist.
- Geprüft: Bewegungsbilder Start bis Ende und die gespiegelte linke Seite, Figurenprüfung ohne neue Befunde, Schnelltest. Figuren-Prüfliste: Eintrag „2026-12-15“.

## 2026-12-15 · Übungen je Seite zeigen beide Seiten (Fassung 2026-12-15-1)

- **Kevin: Die zweite Seite wird jetzt gezeigt.** Bei allen 144 Übungen, die der Timer je Seite führt, ist die zweite Seite dieselbe Figur gespiegelt.
  - In der Übungsansicht (Info, Studio-Seite, Satz-Training) dreht sich die Figur nach jedem Durchlauf kurz zur anderen Seite. Boden und Matte bleiben stehen.
  - Im Timer zeigt sie die Seite, die dran ist: in der Vorschau vor der Übung, bei „Links“ und „Rechts“ und in der Info aus dem laufenden Timer.
  - Dehnungen mit nur einem Standbild wechseln in der Übungsansicht ebenfalls die Seite (2,4 s je Seite).
- **Welche Seite gezeichnet ist:** Alle 144 Figuren einzeln angesehen. 40 zeigen ungespiegelt die linke Seite (`ILLU_LINKS` in `js/02-bibliothek.js`), die übrigen die rechte. Maßgeblich ist der arbeitende, gedehnte oder belastete Arm bzw. das Bein; beim Seitstütz die Seite, auf der man liegt; bei Kabel und Band von der Seite die Seite des Geräts.
- **Archer-Liegestütz** läuft wieder zu einer Seite, die zweite kommt gespiegelt (statt im Ablauf wie in der Fassung 2026-12-14-11).
- **Einbeinstand, Einarm-Plank und Einarm-Einbein-Plank** wechselten im Ablauf das Bein bzw. den Arm. Im Timer sah das aus, als wechsle man innerhalb einer Seite. Jetzt gehen sie aus dem Stand bzw. Stütz auf eine Seite und zurück.
- **Nicht gespiegelt** werden vier Übungen, die von sich aus im Wechsel laufen: Rotary Torso, Liegestütz mit Rotation, Ausfallschritt gehend, Liegestütz mit Beinheben.
- Geprüft: Schnelltest 62/62, Timer in der App (richtige Seite, keine Skriptfehler), Figurenprüfung ohne neue Befunde (555 statt 559). Figuren-Prüfliste: vier Einträge „2026-12-15 R8“.

## 2026-12-14 · Klimmzug seitlich in Normlängen, Archer beidseitig (Fassung 2026-12-14-11)

- **Klimmzug von der Seite** (auch Neutralgriff und Scapular Pull-up): Arme, Rumpf und Beine haben jetzt Normlängen. Oben war der Unterarm 17 statt 12 lang. Jetzt ist das Kinn über der Stange und die Ellbogen zeigen nach unten. Im passiven Hang sind die Schultern hochgezogen, beim Scapular Pull-up hebt sich der Körper aus dem Hang. Starke Längen-Ausreißer gibt es damit keine mehr.
- **Kevin: Archer-Liegestütz zeigt beide Seiten.** Von oben senkt sich der Körper erst zur rechten, dann zur linken Hand. Von der Seite beugt erst der vordere, dann der hintere Arm.
- **Bear Crawl und Krabbengang:** gegengleich im Wechsel, beide Diagonalen. Vorher bewegte sich nur eine, beim Bear Crawl standen in der Ausgangspose Hand und Fuß derselben Seite vorn.
- **Prüfung „beide Seiten“:** 144 Übungen führt der Timer je Seite („Seite wechseln“). 118 davon zeigen in der Animation weiter nur eine Seite (z. B. Side Plank, einarmiges Rudern, Bulgarische Kniebeuge, Dehnungen). Vorschlag an Kevin: die zweite Seite als gespiegelte Figur.
- Figuren-Prüfliste: sechs Einträge „2026-12-14 R7“.

## 2026-12-14 · Rücksicht symmetrisch (Fassung 2026-12-14-10)

- Kevin: Die Kugeln bei „Rücksicht auf“ stehen symmetrisch, die untere Reihe (3) mittig unter der oberen (4).
- Gesamttest, zweiter Durchgang: 4,1 von 5 (Bericht in OneDrive, Testberichte/BLOC-Gesamttest/BERICHT-Gesamttest-2026-12-14.md).

## 2026-12-14 · Rücksicht: Hinweis zur Verantwortung, ohne Rücken und Nacken (Fassung 2026-12-14-9)

- Kevin: Das i bei „Rücksicht auf“ sagt jetzt, was Schonen heißt (BLOC meidet stark belastende Übungen, so gut es geht; ganz ausschließen lässt sich Belastung nicht), dass es keine ärztliche Abklärung ersetzt und dass man auf eigene Verantwortung trainiert. Das i bleibt dauerhaft stehen (dezent).
- Kevin: Rücken und Nacken stehen nicht mehr zur Wahl (Heute, Einstellungen, Plan-Assistent). Gespeicherte Werte werden beim Lesen herausgefiltert; die Regeln bleiben im Code. Die Kugeln stehen jetzt 4 + 3.

## 2026-12-14 · Rücksicht als Glas-Kugeln, Rondell ab einem Favoriten (Fassung 2026-12-14-8)

- Kevin (Variante C): „Rücksicht auf“ auf Heute als Glas-Kugeln wie im Favoriten-Rondell, darin die BLOC-Figur mit dem Gelenk in Orange. Aktiv: oranger Ring und Punkt wie der vordere Favorit, daneben „2 aktiv“. In den Einstellungen bleiben die Text-Knöpfe.
- Kevin: Das Favoriten-Rondell erscheint schon ab einem Favoriten („1 Favorit“).
- Die Favoriten-Reihe schnitt den Kachel-Schatten hart ab (heller Kasten, schiefe Unterkante); sie hat jetzt Platz dafür.

## 2026-12-14 · Logo und Gruß wieder in alter Größe (Fassung 2026-12-14-7)

- Kevin: Das BLOC-Logo und der Gruß auf Heute behalten ihre bisherige Größe. Die Verkleinerung aus Idee 2 ist zurückgenommen, „Neue Woche“ bleibt.

## 2026-12-14 · Ideen 1, 2, 3, 4, 5, 7, 9 aus dem Design-Vergleich (Fassung 2026-12-14-6)

- **1 Leere Kacheln:** „Tage am Stück“ wird „Plan-Wochen am Stück“: Gezählt werden Wochen mit geschafftem Wochenziel. Die laufende Woche zählt, sobald sie geschafft ist. Kacheln ohne Daten zeigen einen Satz statt einer großen Null (`z.leer`, js/24-fortschritt.js).
- **2 Wochenstart:** Ohne Training in der Woche steht auf Heute „Neue Woche“ mit dem Geplanten oder dem Wochenziel. Die Vorwoche bleibt als gestrichelte Ziel-Linie. Logo und Gruß sind etwas kleiner, damit „Heute geplant“ früher sichtbar ist.
- **3 Löschen leiser:** Im Kalender steckt „Alle Einträge löschen“ im „…“-Menü neben „Woche kopieren“. Es löscht sofort, ohne Rückfrage, und bietet 8 Sekunden „Rückgängig“ (`loeschenRueckgaengig`).
- **4 Muskelkarte:** Alle Karten sind kräftiger. Zonen ab 60 % sind volles Orange, auch im hellen Design statt Pastell. Lücken sind gestrichelt umrandet. Im Kopf von BLOCs ist die Karte 25 % größer. Lücken sind antippbar: Eine passende Übung kommt hier dazu (gleiche Geräte, Rücksicht beachtet), oder BLOC schlägt einen neuen BLOC für die Zone vor (`kkLueckeMenue`).
- **5 Verlauf:** Auf Fortschritt (Generell) steht die Kurve „Dein Verlauf“: Minuten je Woche über 4 oder 12 Wochen, ein gefüllter Punkt heißt Wochenziel geschafft. Im Logbuch hat jede Übung eine Mini-Linie von der ersten Runde bis jetzt.
- **7 Timer:** Figur und Ring sind 20 % größer, der Übungsname ist kräftiger. Unter 700 px Höhe bleibt die alte Größe.
- **9 Strecke auf Höhenlinien:** Nach dem Lauf liegt die Strecke auf Höhenlinien alle 5 Hm. Sie werden aus den eigenen Höhenpunkten geschätzt, mit gewichtetem Mittel und Marching Squares (`runHoehenlinien`). Die Farbe zeigt das Tempo, dazu gibt es eine Legende. Ohne genug Höhenpunkte liegt das BLOC-Muster dahinter. Das i „Ohne Kartendienst“ ist dezent und erscheint einmal. Die Live-Karte bleibt unverändert.
- **Tests:** Einheitstest „Ideen 1–9“. Der Kalender-Klicktest prüft „…“-Menü und Rückgängig.

## 2026-12-14 · BLOCs passen sich der Schonung an (Fassung 2026-12-14-5)

- **Umkehrbarer Tausch:** Ist eine Rücksicht aktiv, tauscht BLOC in fertigen und eigenen BLOCs belastende Übungen beim Anzeigen und Starten gegen einen schonenden Ersatz (`schonItems` in js/25-plan-assistent.js).
  - Der Ersatz ist fest: gleiche Art, keine zusätzlichen Geräte, bevorzugt gleiches Muster, gleiche Region und Muskelgruppe.
  - Bei Knie gibt es als Ersatz keine freie Kniebeuge.
  - Gespeichert bleibt das Original. Ohne Rücksicht ist der BLOC wieder wie vorher.
  - Wechselt die Rücksicht, baut sich das Deckblatt neu auf.
- **Zeichen (Kevin):** Unter dem Ersatz steht das Original durchgestrichen, daneben ein oranges i ohne Blinken, das den Tausch erklärt. Gibt es keinen Ersatz, bleibt die Übung grau und durchgestrichen mit × und fällt im Training weg.
- **Kopie speichern:** Gespeichert wird der angezeigte Stand, ohne Merker.
- **Hüfte:** Auch die Hindu-Kniebeuge fällt weg.
- **i-Baustein:** Im hellen Modus ist die aufgeklappte Erklärung deckend. In Kacheln liegt sie über den Nachbarn.
- **Tests:** Einheitstest „Schonen im BLOC“, Schnelltest „Schonen im BLOC“.

## 2026-12-14 · Gesamttest Phase 2: Geräte, Überrasch mich, Schonen (Fassung 2026-12-14-4)

- **Ausgewogenes Überrasch mich (B-07):** Zuerst kommen die Grundmuster dran: Kniebeuge, Hüftbeuge, Drücken, Ziehen, Rumpf. Pro Muskelgruppe gibt es höchstens eine Isolationsübung. Danach schließt BLOC die Lücken der Muskelkarte, zur Not mit einem Tausch, und das erst nach der Burpee-Regel.
  - In 200 Testworkouts à 20 Minuten hat jedes mindestens vier von fünf Mustern und keine Lücke.
  - Die Muster (`paMuster`) stehen jetzt gemeinsam in js/02-bibliothek.js, ergänzt um die geprüften Übungen aus der Prüfliste. Hüft-Dips zählen nicht mehr als Drücken, Sprungübungen (Ausdauer) nicht als Kraftmuster.
- **Kein Fokus geht still verloren (B-04):** Fehlt ein gewählter Fokus in allen Kraft-BLOCs, sagt ein blinkendes i am fertigen Plan in einem Satz, warum (Sport, zu wenig Tage, Einschränkung), mit „Plan anpassen“. Bleibt nach den Einschränkungen gar keine Übung, blinkt das i schon vor dem Erstellen an der Fokus-Zeile.
- **Schonen („Rücksicht auf“) gilt überall (B-10):**
  - Die Rücksicht ist jetzt eine Profil-Einstellung. Antippen geht ganz unten auf Heute, in den Einstellungen und in den Körperdaten.
  - Sie gilt in Überrasch mich (auch beim Burpee), bei der Gewichtung, beim Tauschen, bei Kraft für Läufer und als Vorauswahl im Plan-Assistenten.
  - Ändert sie sich, rechnet BLOC Pläne aus dem Plan-Assistenten neu. Frühere Antworten aus dem Plan-Assistenten werden übernommen. In Überrasch mich steht klein „Rücksicht: Knie“.
- **Neue Schonbereiche:** Hüfte (VA/DoD-Leitlinie Arthrose 2020), Ellbogen (Raman 2012) und Nacken (vorsichtige BLOC-Auswahl). Quellen und Listen stehen in BLOC-Schonen-Vorschlag.md.
- **Knie nach Prüfliste:** Sprungkniebeuge mit Kurzhantel, Bulgarische und einbeinige Kniebeuge, Überkopf-Kniebeugen, Hackenschmidt-Kniebeuge und Beinstrecken an der Maschine fallen weg. Kniebeugen plant der Assistent bei Knie nicht mehr automatisch ein, nur noch zum Stuhl oder zur Bank.
- **Geräte-Hinweis (B-02):** Passt eine gewählte Ausrüstung nicht zur Trainingsart (z. B. Körpergewicht + Kurzhantel aus einer älteren Wahl), blinkt am Schritt Ausrüstung ein i mit „Fitnessstudio dazunehmen“. Die stumme Meldung entfällt. Die strenge Geräte-Regel bleibt.
- **i-Baustein:** Die Lasche übernimmt keine Großbuchstaben ihrer Umgebung mehr. Der Zahlkreis der Filterschritte formt nur noch die Zahl.
- **Tests:**
  - Einheitstest: B-04, B-07 (200 Workouts), B-10, Schonbereiche und Plan neu rechnen.
  - Schnelltest: B-02 und B-10 (Heute und Einstellungen).

## 2026-12-14 · Gesamttest Phase 1: Korrekturen (Fassung 2026-12-14-3)

- **Training nicht aus Versehen beenden (B-01):** Das ✓ oben fragt wie „Fertig“ unten nach, wenn noch Sätze fehlen. Die Ende-Karte hat ein X und „Zurück zum Training“, die Zurück-Taste führt ebenfalls zurück. Jedes Fenster hat einen sichtbaren Ausgang (Lauf- und Fahrtart bekamen ein ×).
- **Timer übersteht einen Abbruch (B-03):** Auch Überrasch mich und Baukasten merken sich ihren Stand. Nach einem Neustart: Fortsetzen, Neu starten oder × (Verwerfen). Schon trainierte Zeit zählt, nichts landet ungefragt in der Bibliothek.
- **Plan-Bezug übersteht einen Neustart (B-05)** mitten im Satz-Training.
- **Eine Zahl überall (B-06):** Heute und Fortschritt zählen nach derselben Regel; ein nicht gespeichertes Satz-Training zählt nirgends.
- **▶ ohne Plan (B-08):** zuerst „Jetzt trainieren“ (BLOC zusammenstellen).
- **Einführung (B-09):** springt nicht mehr nach unten, Tippen daneben schließt nicht, ohne Fertig/Überspringen kommt sie beim nächsten Start wieder (solange es kein Training gibt).
- **Das kleine i:** neuer Baustein für Infos statt Textbalken; dezent, blinkt nur bei Akutem. Erster Einsatz im Kalender (B-11): leere Woche, Plan startet später → i am Wochentitel, „Plan startet Mo, 21.12. ›“ springt hin.
- **Plan-Karte = Kalender (B-12):** Läufe beschreiben sich wie ihr Termin („Geh-Lauf: …“ statt „Dauerlauf · Frei“).
- **Einheitliche Muskel-Namen:** „Po“ statt „Gesäß“ in der Muskelkarte, „Rumpf“ statt „Core“ in den Filtern (neben „Bauch“); die Karte sagt weiter „Bauch & Rumpf“.
- **Kleinigkeiten (S4):** 1 Satz / 1 Krafttag, Geräte-Hinweis in der Mehrzahl, „LOS GEHT'S!“, keine doppelte Klammer und keine doppelte Kurzhantel, „Fortschritt“ auf 320 px lesbar, Tippflächen mindestens 44 px, Pausenuhr sagt „Dann nächste Übung“ wie der Knopf, kürzerer Eingabehinweis.
- **Tests:** Einheitstest B-03, B-05, B-06/K-1, B-12/K-4, K-3; Schnelltest B-01, B-01/U6 (alle Fenster mit Ausgang), B-08, B-09, B-11. Dazu eine Zeitlücke beim Speichern behoben (Sätze in derselben Millisekunde zählten doppelt).

## 2026-12-14 · Filter: Ausrüstung je Trainingsart (Fassung 2026-12-14-2)

- **Grau = andere Trainingsart:** Wer im Filter eine oder mehrere Trainingsarten wählt, sieht Ausrüstung, die es dort nicht gibt, grau. Beispiel Calisthenic-Park: Multipresse, Kabelzug, Hanteln, Maschine, Kettlebell und Sprungseil sind grau, nur das Widerstandsband bleibt hell. So sieht man, wie die Ausrüstung eingeordnet ist.
- **Zuordnung:** Multipresse, Kabelzug, Langhantel, Kurzhantel, Maschine und Kettlebell gehören zum Fitnessstudio, das Widerstandsband zum Fitnessstudio und zum Calisthenic-Park, das Sprungseil zum Körpergewicht. Gerechnet wird aus den Übungen selbst, neue Übungen ordnen sich also von allein ein.
- **Mehrfachwahl bleibt:** Grau ist nicht gesperrt. Antippen wählt die Ausrüstung und nimmt ihre Trainingsart dazu. Wird eine Trainingsart abgewählt, fällt Ausrüstung heraus, die es dort nicht mehr gibt, sonst bliebe die Liste leer. Ein kurzer Hinweis unter den Chips erklärt das Grau.
- **Überall gleich:** Baukasten, Übungs- und Workoutkatalog, Suche und „Überrasch mich“.

## 2026-12-14 · Letzte Figuren in echten Proportionen (Fassung 2026-12-14-1)

- **Normlängen fast überall:** Die letzten 22 Figuren mit deutlich zu langen Armen oder Beinen haben jetzt dieselben Längen wie alle anderen. Starke Ausreißer (über 35 % zu lang) gibt es nur noch in der Seitenansicht von Klimmzug und Klimmzug im Neutralgriff: Dort ist der Unterarm zu lang.
- **Core am Boden:** Hollow Hold, Hollow Rock, Swimmers und Dead Bug haben Arme in Normlänge, bei Hollow Rock und Swimmers ist auch der Rumpf nicht mehr verkürzt. Beim Seitstütz auf den Knien liegt der Unterarm unter der Schulter, der obere Arm zeigt zur Decke.
- **Calisthenics:**
  - L-Sit: Die Parallettes sind höher, die waagerechten Beine schweben klar über dem Boden.
  - Wall Walk: Die Hände wandern näher zur Wand, oben steht der Körper etwa 45° schräg.
  - Bear Crawl, Froschstand, Pike-Liegestütz mit erhöhten Füßen, Pistol mit Halt und Hangeln stehen in echten Proportionen. Beim Hangeln greifen die Hände nah an den Sprossen.
- **Maschinen und Kabel:**
  - Trizepsmaschine: Der Oberarm liegt auf einem schrägen Polster.
  - Brustdrücken im Stand am Kabelzug: Die Hände drücken von der Brust nach vorn, das Kabel geht mit dem Griff.
  - Rudern am Kabelzug: hinten Ellbogen hinter dem Rumpf, ohne doppelten Kabelstrich.
  - Dazu Schultermaschine, Barbell Jammer und Pullover mit gestreckten Armen. Beim Pullover gehen die Arme hinten schräg unter die Bank, statt die Hantel auf dem Kopf abzulegen.
- **Arme und Handgelenk:** Beim Hammer-Curl auf der Schrägbank hängt der Oberarm ruhig, beim Handgelenkstrecken liegt der Unterarm auf dem Oberschenkel. Das Handtuch-Rudern im Sitzen hat die Füße näher am Körper.
- **Prüfliste:** Die geänderten Figuren tragen den Vermerk „R6“.

## 2026-12-13 · Dehnfiguren in echten Proportionen (Fassung 2026-12-13-7)

- **Dehnung und Mobility:** 18 Figuren haben jetzt dieselben Arm- und Beinlängen wie alle anderen, darunter Kindhaltung, Hüftbeuger, Taube, World's Greatest, Couch Stretch, Oberschenkel vorn, Beinrückseite, Figure Four, Latissimus, Herabschauender Hund, Wade und Beinpendeln. Bisher waren die Arme dort bis zu 38 statt 24 lang, nur so erreichten die Hände Boden oder Fuß. Jetzt ändert sich dafür die Haltung wie beim echten Dehnen: tieferer Ausfallschritt, Oberkörper weiter vor, Oberschenkel näher zur Brust, Ferse am Gesäß mit Griff am Fußrücken. Wo die Hand die Wand sonst nicht erreicht, steht die Wand näher.
- **Mountain Climbers:** Beim Beinwechsel hebt sich die Hüfte kurz bis auf Schulterhöhe, so wie beim echten Wechsel. Das Knie streift dadurch nicht mehr über den Boden.
- **Bicycle Crunch:** Der Oberkörper bleibt nicht mehr die ganze Zeit oben. Zwischen den Seiten senkt er sich ab, oben rollt die Brustwirbelsäule ein und ein Ellbogen zieht zum anderen Knie.
- **Heben vom Boden:** Power Clean, Clean and Press sowie Kettlebell- und Koffer-Kreuzheben beginnen mit tieferer Hüfte und gebeugten Knien. Die Arme sind gestreckt und normal lang, statt bis zur Last gedehnt zu sein.
- **Prüfliste:** Die geänderten Figuren tragen den Vermerk „R5“. Damit stehen auch die Dehnübungen in der Liste.

## 2026-12-13 · Startseite ohne doppeltes „Baukasten“ (Fassung 2026-12-13-6)

- **Workout-Builder auf Heute:** Das kleine „Baukasten“ über „Dein Workout, in einer Minute“ entfällt. Die Überschrift „Workout-Builder“ direkt darüber sagt schon dasselbe. Im Englischen entfällt entsprechend „Builder“ unter „Workout builder“.

## 2026-12-13 · Dieselbe Person überall (Fassung 2026-12-13-5)

- **Vorderansichten nicht mehr verdreht:** Bisher bekam nur der vordere Arm eine dunkle Kontur, und die begann schon am Oberarm. Sie schnitt eine schräge Linie in die Brust, deshalb wirkte der Oberkörper gedreht. Jetzt behandelt der Zeichner beide Arme gleich: Die Kontur beginnt erst am Ellbogen, Hanteln beider Hände liegen vor dem Körper. Das gilt für alle 201 Vorderansichten.
- **Hände und Füße am Boden:** Bei rund 30 Übungen schwebten Hände, Füße oder das Gesäß 2 bis 10 über dem Boden. Betroffen waren:
  - Liegestütz erhöht (Hand), Nordic Curl, Pseudo-Planche, Fire Hydrant und die Kosaken-Kniebeuge (Ferse)
  - Sitzpositionen an Maschinen, Schmetterling und Grätschsitz (Gesäß)
  - Split Squat mit Band, die Seitlage-Übungen, Unterarmstütz mit Hüftdrehung und Einfädeln
  - Hip Thrust einbeinig, Landmine und Jammer

  Bei den Dips hängen die Füße jetzt mit gebeugten Knien deutlich in der Luft. Der Klimmzug im Neutralgriff hat keine Bodenlinie mehr.
- **Einheitliche Längen:** Stütz, Liegestütz, Unterarmstütz, Kniebeuge, Ausfallschritt und Brücke hatten eigene Längen. Der Unterarm war bis zu 20,6 lang (Norm 12,2), der Unterschenkel bis zu 27,5 (Norm 19). In der Animation wuchsen Arme und Beine deshalb mit. Jetzt gelten überall die Längen der stehenden Figur.
  - Liegestütz: Hände und Füße bleiben stehen, der Körper dreht um die Knöchel, unten zeigt der Ellbogen nach hinten.
  - Kniebeuge: Oberschenkel waagerecht.
  - Ausfallschritt: vorderes Schienbein senkrecht, hinteres Knie knapp über dem Boden.
  - Brücke: oben liegen Schulter, Hüfte und Knie auf einer Linie, das Knie steht bei 90°.
  - Pike-Liegestütz: oben bilden Rumpf und Arme eine Linie, unten ist der Kopf vor den Händen.

  Das betrifft über 60 Übungen, darunter alle Liegestütz-Varianten, Plank, Mountain Climbers und Renegade Row. Dazu kommen heraufschauender Hund, Klappmesser, Krähe, Bird Dog und Handtuch-Rudern.
- Die geänderten Figuren sind in der Figuren-Prüfliste gelb markiert (Hinweis „R4“).

## 2026-12-13 · Oben nichts mehr angeschnitten (Fassung 2026-12-13-4)

- **Bildausschnitt:** Bei 78 Figuren ragte oben etwas an den Bildrand – der Kopf beim Klimmzug (Kinn über der Stange), beim Wadenheben und bei Sprüngen, Hantelscheiben und Kettlebells über dem Kopf, Band-Anker, Springseil, Hände an der Wand. Dort rutscht jetzt der ganze Ausschnitt samt Gerät und Boden um 0,5–6,5 Einheiten nach unten, sodass oben 1,5 Einheiten Luft bleiben; die Figur bleibt gleich groß, unten bleibt alles im Bild (`ILLU_TIEFER`, gemessen über die ganze Animation inklusive Strichbreiten und Geräte).
- Absichtlich aus dem Bild laufende Teile (Kabeltürme, Latzug-Seile) bleiben, wie sie sind; die Schienen der Multipresse reichen jetzt über den Rand hinaus, damit sie beim Tiefersetzen nicht sichtbar enden.
- **Figuren-Prüfliste:** neuer Link „nur tiefer gesetzte“ (`?tief=1`).

## 2026-12-13 · Prüfung aller Animationen (Fassung 2026-12-13-3)

- **Automatische Prüfung aller 607 Übungen und 34 zweiten Ansichten** mit der Rechnung der App: Boden, Überschläge, Gelenkrichtung, Seitentausch, Bildrand, Symmetrie der Frontansichten, Takt der Wechsel-Abläufe (vorher ~600 Befunde, jetzt nur noch gewollte oder kosmetische).
- **Renderer:** Hände und Füße mit festem Halt laufen auf ihrem Weg (auf dem Boden mit kleinem Schrittbogen), Knie und Ellbogen per Zwei-Gelenk-Rechnung zur Beugeseite; nichts dreht mehr unter die Bodenlinie (Burpees, Ausfallschritte, Mountain Climbers); fehlt in einer Pose ein Bein oder Arm, liegt es wie im Standbild auf dem anderen (der Stand vor dem Ausfallschritt hatte das hintere Bein schon hinten); Sprunggelenk knickt nur zur richtigen Seite; kein Überschlag bei ungenau gezeichneten Gelenken.
- **Ausfallschritte:** hinterer Fuß auf dem Ballen, Ferse oben (vorher Fußrücken am Boden) – Ausfallschritt vor/zurück/gehend, mit Hantel, Langhantel, Goblet, Curtsy, Split Squat, Smith.
- **Neu gezeichnet bzw. korrigiert:** Hindu-Liegestütz (Hund – Abtauchen – heraufschauender Hund, Hände und Füße bleiben stehen), T-Liegestütz und Thorax-Rotation (Hand steigt senkrecht), Renegade Row (Hantel zur Hüfte), Archer-Klimmzug und 90/90-Wechsel (kein Seitentausch mehr), Wechselcurl und Überzug in der zweiten Ansicht (kein seitliches Ausschwingen), Seitbeuge mit Kurzhantel, Nacken isometrisch, Beinbeuger (Fuß und Polster), Rückenstrecker, Glute-Ham-Raise und Handstand-Liegestütz (Kopf nicht mehr im Boden), Knie-zur-Wand, Hip Airplane, Hamstring-Dehnung, Beinstrecken mit Band.

## 2026-12-13 · Weitere Wechsel-Übungen (Fassung 2026-12-13-2)

- **Beide Seiten auch hier:** Ausfallschritt rückwärts mit Hantel, Ausfallschritt gehend mit Hanteln, Wechselsprung am Kasten (Landung mit dem anderen Fuß), Treppensteigen, Plank Steps (führende Hand wechselt), Plank Toe Touch, Schulterdrücken im Wechsel, Cross-Body-Hammercurl, Cross-Body-Crunch (jetzt Ellbogen zum *gegenüberliegenden* Knie), hängendes Beinheben mit Drehung.
- **Russian Twist mit Gewicht:** zweite Ansicht von vorn mit Kettlebell, wie beim Russian Twist.
- **Figuren-Prüfliste:** „nur gelb markierte, alle Phasen“ (`?neu=1&still=1`) zeigt nur die geänderten Figuren mit allen Phasen; Hang-Übungen auch dort ohne Boden.

## 2026-12-13 · Übungsfiguren und Muskel-Chips (Fassung 2026-12-13-1)

- **Butterfly (Maschine):** Beide Unterarme liegen sichtbar an einem orangen Polster.
- **Gegengleich und beide Seiten:** Bird Dog und Dead Bug zeigen Arm und *gegenüberliegendes* Bein und wechseln die Seite (vorher gleichseitig).
- **Beide Seiten bei Wechsel-Übungen:** Liegestütz mit Rotation, Thorax-Rotation im Stütz, Ausfallschritte (vor, zurück, gehend, seitlich), Cossack Squats, Renegade Row (zwei Hanteln), Spiderman-Liegestütz, Schattenboxen (Jab + Cross), Schulter-Tippen (Stütz und Liegestütz), einbeiniger Liegestütz.
- **Liegestütz mit Handlösen:** Brust ab auf den Boden, Hände kurz lösen, wieder aufsetzen, hochdrücken.
- **Klimmzug-Maschine (assistiert):** oranges Knie-Polster, das mit hochfährt, dazu das Gestell.
- **Muscle-Up:** drei Phasen Zug → Übergang → Stütz. Alle Hang-Übungen an der Stange zeigen keine Bodenlinie mehr.
- **Muskel-Filter:** Ein Gruppen-Chip (Beine, Rücken …) bekommt einen Rand, wenn nur ein Teil seiner Zonen gewählt ist; Antippen ergänzt die Gruppe.
- Die geänderten Figuren sind in der Figuren-Prüfliste gelb markiert.

## 2026-12-10 · Korrekturen aus Test 24 (Fassung 2026-12-10-1)

- **Nachholen (A):** Ein Plan-BLOC an einem anderen Tag holt den jüngsten offenen Termin der laufenden Woche nach, sonst den der Vorwoche. Ältere Termine bleiben „Verpasst“. Wer donnerstags den ausgelassenen Mittwoch trainiert, hakt diesen Mittwoch ab, nicht den der Vorwoche.
- **Speicher voll im Satz-Training (B):** „Speichern, Fertig“ zeigt jetzt „Nicht gespeichert – Speicher voll.“ mit „Jetzt als Datei sichern“. Die allgemeine Warnung überdeckt eine Meldung mit Knopf nicht mehr.
- **Unterbrochener Lauf (C):** steht nach einem Absturz auch auf Heute („Unterbrochener Lauf · 1,53 km“) und führt zur Run- bzw. Bike-Seite.
- **Timer nach Neuladen (D):** Die Timer-Liste zeigt einen bleibenden Hinweis „Timer wurde unterbrochen“ mit „… neu starten“ statt einer kurzen Meldung.

## 2026-12-09 · Korrekturen aus Test 23 (Fassung 2026-12-09-3)

- **Uhr geht vor (B):** Sätze von einer Uhr, die mehr als 5 Minuten vorgeht, kommen bei erneutem Abholen nicht mehr doppelt dazu. Der Schlüssel eines Satzes kommt aus der Original-Zeit der Uhr; die begrenzte Zeit dient nur noch für Tag und Reihenfolge.
- **Fortschritt mit Trainings in der Zukunft (A):** öffnet wieder (Datum am Handy zurückgestellt, Sicherung von einem Gerät mit falschem Datum). Die Wochen laufen bis zum letzten Training.
- **Speicher voll (E):** keine Meldung „gespeichert“ mehr, wenn nichts gespeichert wurde (Training, Lauf, Uhr-Übernahme). Stattdessen „Nicht gespeichert – Speicher voll.“ mit Knopf „Jetzt als Datei sichern“. Ab 80 % Füllstand einmal pro Woche ein Hinweis auf Heute.
- **Teil-Training (F):** Die Meldung „An Training von HH:MM angehängt“ mit „Als eigenes Training“ kommt jetzt auf jedem Speicherweg, die Uhrzeit ist der Beginn des ersten Teils.
- **Vorziehen begrenzt (D, Entscheidung Kevin):** Ein Training hakt höchstens einen Termin ab. Ein zweites Training desselben BLOC am selben Tag ist ein Zusatztraining („Ohne Termin“). Vorgezogen wird nur bis Sonntag der laufenden Woche.
- **Läufe im Kalender (H, Entscheidung Kevin):** Jeder Lauf und jede Radfahrt steht an seinem Tag (wie Kraft „Ohne Termin“). Ein Lauf ohne Termin am eigenen Tag hakt den offenen Lauf-Termin derselben Woche ab (Rad nur Rad-Termine), mit „Vorgezogen am Di. · Locker statt Intervalle“. Meine Woche und Plan-Karte zählen gleich.
- **Neuladen im Timer (C):** Der Timer startet nicht mehr von selbst neu, sondern die Timer-Liste öffnet mit „Timer wurde unterbrochen“.
- **Namenszusatz (G):** Ein weiterer Plan hängt bei gleichem BLOC-Namen die Wochentage an („Ganzkörper A · Di/Do“), sonst „· Plan 2“.

## 2026-12-09 · Korrekturen aus Test 22 (Fassung 2026-12-09-2, Uhr 0.21)

- **Lauf auf Handy und Uhr gleichzeitig (A):** Überschneidet sich ein Uhr-Lauf zeitlich zu mindestens 50 % mit einem Handy-Lauf derselben Art, entsteht kein zweiter Lauf. Strecke und Route kommen vom Gerät mit mehr GPS-Punkten, der Puls von der Uhr (Health Connect über die ganze Zeit). Meldung „Mit Handy-Lauf zusammengeführt“. Getrennte Läufe bleiben getrennt, dieselben Uhr-Daten noch einmal ändern nichts.
- **Plan-BLOC an einem anderen Tag (D, Entscheidung Kevin):** hakt den ältesten offenen Termin dieses BLOC im Plan ab (nachgeholt), sonst den nächsten künftigen (vorgezogen). Nur innerhalb der Plan-Laufzeit. Der Kalender zeigt das Training am echten Tag („Vorgezogen für Do., 11.12.“) und den Termin als erledigt („Vorgezogen am Di., 9.12.“).
- **Teil-Trainings am selben Tag (Entscheidung Kevin):** Ein zweites Training desselben BLOC mit nur fehlenden Übungen wird angehängt, Meldung „An Training von HH:MM angehängt“ mit „Als eigenes Training“ (trennt Sätze, Volumen, Verlauf wieder). Hat eine Übung schon Sätze, ist es ein neues Training. Die alte 45-Minuten-Regel entscheidet nicht mehr.
- **Gleichnamige BLOCs (B):** Ein weiterer Plan hängt bei schon vergebenem Namen das Ziel an („Ganzkörper A · Kraft“), sonst „(2)“. Sprachwechsel übersetzt mit, bestehende BLOCs bleiben.
- **Kalender (C):** Über die Leiste geöffnet oder nach einem Tageswechsel zeigt er wieder die aktuelle Woche.
- **Kleinigkeiten:** 0 kg bei vorhandenem Arbeitsgewicht fragt nach; „Abbrechen“ bei „Wirklich … kg?“ setzt das Feld zurück. Uhr (Wear und Garmin) ohne Gewicht: „6 Wdh.“ statt „6 × 0 kg“. „Plugin … nicht verfügbar“ nur noch als Hinweis (console.info). Einheitstest kann mit `?nur=Text` einzelne Prüfungen laufen lassen.

## 2026-12-09 · Favoritenliste und lesbare Nachbarn im Rondell (Fassung 2026-12-09-1)

- **Zahl im Favoriten-Rondell antippen:** öffnet alle Favoriten als Liste. Zeile antippen startet den Favoriten, der Stern nimmt ihn heraus (nochmal tippen holt ihn zurück, solange die Liste offen ist). Beim Schließen baut sich die Startseite neu auf.
- **Nachbarn lesbar:** Die Kugeln links und rechts neben der vorderen zeigen jetzt auch ihren Namen und ihre Dauer. Unscharf wird nur noch die Kugel, nicht die Schrift; am Rand wird der Name schmaler und gekürzt.

## 2026-12-07 · Dunkel ohne Höhenlinien, Übungsleiste als Kästchen (Fassung 2026-12-07-11)

- **Dunkel ohne Linien:** Im dunklen Modus gibt es keine Höhenlinien mehr, weder im Seitenhintergrund (Heute und Co.) noch auf Fotos (Workout-Builder, Tools-Kacheln, Bereiche, Plan-Assistent, Orte), in Übungskacheln, im Pausen-Ring oder hinter Timer, Satz-Training und Run. Im Hellen bleiben sie.
- **Training im Dunkel wie früher:** Das weichgezeichnete Foto liegt wieder über der getönten Phasenfläche (Stand vor 2026-12-07-7).
- **Übungsleiste oben (Timer, Satz-Training):** schlichte abgerundete Kästchen ohne Nummer und Balken, die aktuelle Übung hell, erledigte etwas heller als offene. Vorher griff die Glas-Regel der Satz-Tabelle (`.satz-tab`) versehentlich auch hier.

## 2026-12-07 · Favoriten-Rondell dreht mit dem Finger (Fassung 2026-12-07-10)

- Beim Wischen lief das Rondell entgegen der Fingerrichtung. Die Kugeln stehen jetzt gespiegelt auf der Bahn (`favRondellStart`: Winkel π/2 − d·Schritt), so wandern sie mit dem Finger. Schwung, Antippen und Pfeiltasten passen dazu.

## 2026-12-07 · Befunde aus Test 21 (Fassung 2026-12-07-9)

- **A Zurück bei „Überrasch mich“ (Web-App):** Lag das Fenster direkt über Heute, entstand kein Wächter im Verlauf. Zurück verließ dann die Seite bzw. schloss die installierte Web-App. Jetzt bekommt jedes offene Einblendfenster auch auf Heute einen Wächter (`syncGuard` beachtet `fensterOffen()`). `openSurprise` setzt ihn beim Öffnen und baut ihn beim Schließen (Tippen daneben) wieder ab. Zurück schließt das Fenster, man bleibt auf Heute.
- **B Meine Woche, „heute …′“ bei Läufen:** Geplante Läufe und Fahrten mit Strecke rechnen jetzt km × Ø-Pace der letzten 5 eigenen Läufe bzw. Fahrten (ohne Intervalle). Ersatzweise gilt die Ziel-Pace, sonst 6:30 /km bzw. 2:30 /km (`kalLaufMin`). Beispiel: 7 km bei 6:00 /km ergeben 42′ statt pauschal 30′. Am Montag steht die Beschriftung rechts vom Punkt und ragt nicht mehr aus der Karte.
- **C Schnelltest nachgezogen:** Titel „Workout-Builder“ (Einführung und Workout-Bereich), der Baukasten hat zwei Überschriften („Nur für heute“, „Weiteres“).
- **D Pulszonen-Texte:** Der Titel heißt nur noch „Pulszonen“. Der Leer-Text sagt, woher der Puls kommt: von der Uhr, über die BLOC-Uhr-App oder Health Connect. Ein Pulsgurt wird nicht mehr direkt genannt. Beides auch auf Englisch.
- **E Layout:**
  - „Heute geplant“: Das Glas sitzt nur noch auf der runden Karte, der eckige Rahmen dahinter ist weg.
  - Der aktive Reiter unten ist im Hellen nicht mehr breiter als seine Pille („Fortschritt“ passt).
  - Run: Das „km“ hinter der Gesamtzahl hat Abstand zum Rand des Glas-Felds.
  - Satz-Training: „WDH.“ und „Gewicht“ stehen nur noch im Tabellenkopf, nicht zusätzlich über den Zählern.
- Einheitstest 217/217, Schnelltest 54/54 (erstmals ohne die vier bekannten Fälle).

## 2026-12-07 · Timer-Uhr als Glas-Uhr, Pause in Türkis, Schrift vereinheitlicht (Fassung 2026-12-07-8)

- **Timer-Uhr Hell:** Glasrand (Lünette) aus hellem Milchglas, darin eine rauchige Scheibe mit Höhenlinien, kräftiger Ring in BLOC-Orange, dünne helle Ziffern (Gewicht 200). Mit Figur im Ring bleibt die Scheibe hell.
- **Timer-Uhr Dunkel:** keine umgekehrte Fassung, sondern Rauchglas, durch das die Höhenlinien schimmern, ein leicht leuchtender Ring und ein feiner Champagner-Rand.
- **Pause** (Pause und Blockpause): Ring in Türkis, im Hellen auf der dunklen Scheibe in Mint, die Beschriftung „Pause“ in tieferem Türkis.
- **Satz-Anzeige:** sechs breitere Pillen (40 × 7 px) statt Kästchen. Erledigte Sätze sind orange, der aktuelle heller.
- **Schrift vereinheitlicht** (Systemschrift bleibt):
  - Große Zahlen sind dünn (200) mit Tabellenziffern: Lauf-Live, Countdown, Auswertung, Protein, Höhe/Puls, Schwingen, Satz-Pause.
  - Mittlere Zahlen sind 300.
  - Seitentitel und Titel von Blättern und Karten sind leicht (300) wie „Grüß dich“.
  - Übungsnamen im Timer sind 300.
- **Blätter über Run-Seiten:** Im Hellen zeigten sie noch die alte dunkle Palette mit weißer Schrift auf hellem Grund. Jetzt gilt dort die helle Palette (auch für Menüs und Hinweise).
- Einheitstest 217/217, Schnelltest 50/54 (die vier bekannten Fälle).

## 2026-12-07 · Training auch im Hellen hell, „Klassisch“ entfernt, Plan-Kreise in Meine Woche (Fassung 2026-12-07-7)

- **Nur noch ein Design:** Die Wahl „Klassisch“ ist aus den Einstellungen entfernt, `stilNeu()` gilt immer, ein alter Eintrag `settings.stil` wird verworfen.
- **Training im Hellen:** Lauf/Rad (Countdown, Live, Auswertung), Timer und Satz-Training waren bisher immer dunkel. Jetzt folgen sie Hell/Dunkel: im Hellen Ivory mit Höhenlinien, dunkle Schrift, helles Glas. Orange Flächen (Start, Pause, erledigte Sätze) behalten weiße Schrift, die Haupttaste im Timer ist dunkel. Live-Karte (Strecke, Kulisse), Strecken-Chips und Eingabefelder angepasst. Die Statusleiste bleibt im Hellen hell. Die erzwungene Dunkel-Variante (`data-trdunkel`) ist entfernt.
- **Höhenlinien im Dunkel** jetzt auch auf der Timer-Seite und hinter dem laufenden Timer.
- **Meine Woche:** Geplante Tage (Kalender, noch nicht erledigt) haben einen Kreis um den Tagesbuchstaben, dazu „geplant“ in der Legende.
- **Fotokacheln auf Tools:** Die Unschärfe unten auf den Fotos ist stark reduziert (3 statt 14 px, kürzerer Verlauf). Vorher wirkte es wie ein schmutziges Display.
- Kontrast aller Seiten, Blätter und Trainingsansichten in Hell und Dunkel automatisch geprüft. Einheitstest 217/217, Schnelltest 50/54 (die vier bekannten Fälle).

## 2026-12-07 · Neues Design „Höhenlinie“ ist Standard, Auswertung im neuen Look, Heute neu sortiert (Fassung 2026-12-07-6)

- **Designwechsel:** Das Design Ivory/Glas mit Höhenlinien ist jetzt Standard (`stilNeu()`, nur `settings.stil = "bisher"` schaltet zurück). In den Einstellungen heißen die Wahlen „Neu“ und „Klassisch“. Sicherung davor: Git-Tags `sicherung-vor-designwechsel-2026-12-07-capacitor` / `-main`, dazu ZIPs und die alte APK in OneDrive `Sicherung-vor-Designwechsel-2026-12-07/`.
- **Heute:** Reihenfolge Meine Woche → Workout-Builder → Favoriten. Der Workout-Builder zeigt im Hellen das Kniebeuge-Foto.
- **Run/Bike im Hellen:** Countdown, Live und Auswertung erschienen mit weißer Schrift auf hellem Grund. Diese Seiten laufen im neuen Design jetzt immer in der dunklen Variante (`data-trdunkel`, wie Timer und Satz-Training).
- **Auswertung:** Rauchglas-Karten mit asymmetrischen Ecken, dünne große Kilometerzahl, Kurve in warmem Weiß, Höhenprofil in BLOC-Orange, Wertekacheln über die volle Breite. Bei Radfahrten steht jetzt „Fahrt geschafft“ und „Gespeichert unter ‚Bike‘“ statt der Lauf-Texte.
- **Kontrast:** Alle Seiten und Blätter in Hell und Dunkel automatisch geprüft. Nur die helle Zone der Pulszonen-Grafik im Wissensaustausch war zu schwach und hat jetzt dunkle Schrift.
- Tests an den neuen Standard angepasst (Wochenkarte als Schwingen). Einheitstest 217/217, Schnelltest 50/54 (die vier bekannten Fälle).

## 2026-12-07 · Garmin-Start öffnet BLOC über einen Hinweis, je Kilometer nur noch eine Ansage (Fassung 2026-12-07-5)

- **Start auf der Garmin, BLOC am Handy zu:** Bisher kam die Nachricht nur an, wenn BLOC offen und vorne war, sonst maß die Uhr nach 5 s still allein. Neu meldet sich BLOC bei Garmin Connect als weckbar an (`GarminEmpfang`, `BlocApplication`). Garmin Connect startet BLOC dann auch für Nachrichten der Uhr. Ist BLOC nicht vorne, kommt der Hinweis „Lauf auf der Garmin gestartet · Tippen = auf dem Handy aufzeichnen“. Tippen öffnet BLOC und startet den Lauf (bis 3 min nach dem Start). **Grenze:** Android erlaubt Apps nicht, sich selbst aus dem Hintergrund zu öffnen oder ohne sichtbare App den Standort zu nutzen. Deshalb braucht es das Tippen, bis dahin misst die Uhr. Ansagen und Töne der Garmin spricht das Handy jetzt auch bei geschlossener App. Ob Garmin Connect den Weckweg kennt, zeigt `BlocGarmin.status().weckbar`. Mit einer echten Uhr noch nicht geprüft.
- **Doppelte km-Ansagen:** Startete das Handy einen Lauf erst, als die Uhr schon selbst maß, liefen beide. Jeder Kilometer kam dann vom Handy und als Ansage der Uhr, die das Handy ebenfalls sprach. Neu: Es misst immer nur ein Gerät. Misst die Uhr schon, bricht sie einen später gestarteten Lauf am Handy ab (Garmin und Wear). Misst das Handy, sagt nur das Handy an und spricht Ansagen der Uhr nicht nach (`Sprecher.handyMisst`).
- Garmin-App (alle 6 Modelle) und Wear-App neu gebaut. docs/GARMIN-PLAN.md, Abschnitt 12.

## 2026-12-06 · Design-Stil „Neu (Test)“: Ivory/Glas mit Höhenlinien, Schwingen, Fotos im BLOC-Look (Fassung 2026-12-06-13)

- **Einstellungen › Design-Stil:** „Bisher“ oder „Neu (Test)“ (`settings.stil = "ivory"`, Attribut `data-stil` am Wurzelelement, Stile in `design-ivory.css`). Gilt für Hell und Dunkel. Aufbau und Funktionen bleiben gleich, ebenso Figuren, Gewichte (+/−), Run und Bike mit allen Funktionen.
- **Hell:** Ivory, Greige, Anthrazit und BLOC-Orange, Glas-Karten, Höhenlinien statt Foto-Kopf. **Dunkel:** der geblurrte Hintergrund mit hellen Höhenlinien. Timer und Satz-Training bleiben zum Lesen dunkel, bekommen aber die Linien.
- **Schwingen als Wochenanzeige** (`schwingenHTML`): Minuten pro Tag als Kurve, diese Woche in Orange, die zwei Wochen davor überlagert, das heute Geplante gestrichelt. Antippen öffnet wie bisher den Kalender.
- **Fotos im BLOC-Look:** In Hell und Dunkel kräftige Farben mit einem Hauch Wärme, mit feinen Höhenlinien (`img/hoehenlinien-foto.svg`), hellem Glasrand und Milchglas-Verlauf hinter der Schrift. Gilt für Tools-Kacheln, Favoriten, Bereichs-Fotos und den Plan-Assistenten.
- **Favoriten-Rondell** (ab 2 Favoriten, nur im Stil „Neu“; `favRondellHTML`/`favRondellStart`): alle Favoriten als Glas-Kugeln mit Symbol und Bereichs-Punkt auf einer Bahn. Wischen dreht, vorn groß und scharf mit Name, nach hinten kleiner und unscharf. Antippen vorn startet, weiter hinten dreht nach vorn, langes Drücken entfernt wie bisher, Pfeiltasten drehen. „Alle“ entfällt dort. Ruhig eingestellt: 150 px Wischweg je Kugel, Start erst ab 14 px klar waagrecht, ein schneller Wisch dreht genau eine Kugel.
- Tabbar im Dunkel: gewählter Reiter als dezentes Glas, Schrift weiß, Symbol orange (statt heller Pille mit dunklem Symbol).
- Kacheln: Die Schrift steht unten auf dem Foto, der Favoriten-Stern oben rechts.
- Router: Die Tabbar beginnt oben, Zurück führt an die alte Stelle (`scrollRestoration = manual`, Test 20 M1).

## 2026-12-06 · Bedienhilfe „So geht's“ (Fassung 2026-12-06-3)

- **Einstellungen › App › „So geht's“:** 8 kurze Antworten zur Bedienung (nur heute trainieren, Plan für Wochen, BLOC/Training/Plan, Lauf aufzeichnen, Puls, Uhr verbinden, nachtragen/löschen, Sicherung), je 2–4 Schritte und ein Knopf an die richtige Stelle. Texte in texte.js (hilfeFragen, DE/EN). Ehrlich benannt: Nachtragen vergangener Trainings gibt es noch nicht, die Uhr verbindet sich ohne eigenen Bereich in der App.
- docs/RECHTSPRUEFUNG-OFFEN.md: Folgen des Verkaufs (Gewerbe, Händlerstatus, Telefon, Produkthaftung).

## 2026-12-06 · Impressum ausgefüllt, Datenschutz mit Garmin und Kauf, Pulszonen in der Laufkurve (Fassung 2026-12-06-2)

- **Impressum und Datenschutz:** Anbieter Kevin Habrock (Ulm) mit E-Mail eingetragen, Impressum nach § 5 DDG und § 18 MStV. Kauf: einmaliger Preis ohne Abo, abgewickelt von Google Play; BLOC erhält keine Zahlungsdaten. Neuer Abschnitt Garmin (Weg über Garmin Connect, Connect-IQ-Store, Daten Uhr ↔ Handy, Speicher auf der Uhr, Puls, Berechtigungen, Schalter Garmin-Aktivität), Garmin in „Berechtigungen“, Datum 6. Dezember 2026. „Kostenlos“ und „Hobbyprojekt“ entfernt.
- **Lizenzen:** Garmin Connect IQ Companion SDK und die Roboto-Schriften der Garmin-App ergänzt.
- **Lauf-Detail:** Die Tempo-Linie zeigt mit ihrer Farbe die Pulszone (locker, mittel, hart; Zonen 1–2, 3, 4–5), mit Legende. Nur wenn Pulsdaten für mindestens die Hälfte des Laufs da sind; sonst wie bisher.

## 2026-12-05 · Workout-Builder, Figuren leuchten wieder, Abbrechen-Dialog (Fassung 2026-12-05-1)

- **Figuren:** `@property --p` (Haltering der Lauf-Knöpfe, seit 2026-12-03) galt für die ganze App und vererbte nicht; die Körperfiguren (`.kk .z`, Leuchtwert `--p`) blieben grau, der Ring in der Statistik leer. Heißt jetzt `--halt-p`.
- **Workout heißt Workout-Builder** (Kachel und Seitentitel, `katalog`, `tileWorkout`).
- **Baukasten ohne „Für mehrere Wochen“:** Plan erstellen lassen und Plan selbst bauen stehen nur noch in der Trainingsplan-Kachel (Doppelung).
- **Plan-Assistent abbrechen:** Der Dialog hatte zweimal „Abbrechen“. Jetzt „Weitermachen“ · „Verwerfen“.

## 2026-12-03 · Lauf live mit Glas-Linse, Ansagen zum Abhaken, Schluss-Ansage, Höhenprofil (Fassung 2026-12-03-1, Uhr 0.20)

- **Live-Seite (Entwurf UX):** Glas-Linse wie auf der Uhr, Antippen wechselt Strecke, Zeit, Ø Pace, Pace, Puls, kcal, Höhe (`runLinseNeu`, `settings.runLinse`). Darunter vier runde Kreise (Zeit, Ø Pace, Pace, Puls; der Wert der Linse wird durch Strecke ersetzt), ein Tipp holt den Wert in die Linse. Karte bleibt eckig. Dunkel, Pause, Ende als runde Knöpfe mit Ring beim Halten (2 s, Ende 1 s). Puls kommt von der Uhr (`runPulsJetzt`).
- **Intervalle (freigegeben):** Halbkreis um die Linse mit einem Feld je Intervall (`runRingNeu`): erledigt voll, das laufende füllt sich nach Zeit oder Strecke, in der Pause hat das nächste Feld einen weißen Rand. Linse zeigt zuerst Pace und Ziel bzw. die Restzeit der Pause; „Nächster Abschnitt“ steht als Glas-Pille unter den Kreisen. Laufen/Gehen im Wechsel: ein Bogen, der die Phase füllt. Hintergrund und Karte mit Bäumen bleiben wie bisher.
- **Ansagen zum Abhaken** (`settings.runAnsage.inhalt`): Strecke, Pace letzte km, Ø Pace, Zeit, kcal, Höhenmeter, Puls. Nichts angehakt: nur ein Dong. Die alte Wahl (Nur km / km + Pace / Alles) wird übersetzt.
- **Schluss-Ansage:** Nach dem Speichern sagt BLOC die Gesamtwerte an (Strecke, Zeit, Durchschnitt, kcal, Höhenmeter), wenn Ansagen an sind (`runSchlussText`).
- **Tempo:** nur noch das Ziel-Tempo, keine Strecke (`runVorgabe("tempo")`, Uhr-Feld).
- **Höhenprofil:** Antippen der Höhenmeter im Lauf-Detail zeigt die Kurve über der Strecke (`runHoehenHTML`).
- **Aufklappbare Karten** bei Run und Bike haben oben rechts ein Dreieck, das beim Öffnen nach oben zeigt.
- **Uhr allein:** Misst die Uhr ohne Handy, sagt sie dieselben Werte an wie das Handy (`d.ansage`, `GpsLauf.ansage`), am Ende die Gesamtwerte. Ton „Handy“: über das Handy (`/bloc/ton/sprache`, `UhrTonService` → `Sprecher`), Ton „Uhr“: Sprachausgabe der Uhr. kcal und Höhenmeter sagt die Uhr allein nicht an.
- `Sprecher.java` übernimmt die Arbeit von `BlocSprachePlugin` (Datei, dann abspielen), damit auch der Dienst für die Uhr sprechen kann.

## 2026-12-01 · Zurück-Taste von Android (Fassung 2026-12-01-6)

- Zurück-Taste und -Geste schlossen die App von jeder Seite aus. `MainActivity` fängt sie jetzt ab und fragt BLOC (`nativZurueck`): ein Schritt wie der Pfeil oben, erst auf Heute geht die App in den Hintergrund und bleibt offen. Im Browser unverändert (`popstate`), beide nutzen `zurueckSchritt`.

## 2026-12-01 · Sterne für Lauf- und Fahrtarten, Setups im Trainingsplan, Ansage über Bluetooth (Fassung 2026-12-01-5, Uhr 0.19)

- **Setups:** Jede Lauf- und Fahrtart hat im Auswahlfenster einen Stern und zeigt ihre Werte. Der Stern merkt sich Art und Werte (`settings.laufSetups`, Schlüssel `ls:ID`), auch „Frei“; andere Werte ergeben ein zweites Setup. Favoriten stehen auf Heute, ein Tippen stellt Run oder Bike fertig ein.
- **Trainingsplan:** Unter „+“ › Run und Bike stehen alle Arten mit ihren Werten und die Favoriten. Der Plan bekommt eine Kopie; spätere Änderungen bei Run oder Bike ändern ihn nicht. Läufe haken den Tag ab, Teilen und Öffnen gehen mit (`l:{ rad, typ, v }`).
- **Uhr:** Favoriten zeigen die Setups (`laufFavs`), Play zeigt auch den Lauf aus einem Trainingsplan-Termin mit seinen Werten (`kalLaufTeil`).
- **Ansagen:** Sie entstehen erst ganz als Datei im Zwischenspeicher und werden dann wie Musik abgespielt (`synthesizeToFile`, MediaPlayer, USAGE_MEDIA), der Kopfhörer wird vorher geweckt (`Stille`), Tempo und Tonhöhe sind fest auf normal. Grund: über Bluetooth verzerrt und zu schnell. Geht keine Datei, wird wie bisher direkt gesprochen.

## 2026-12-01 · Menüführung und Zurück, M1 bis M6 und M8 bis M10 (Fassung 2026-12-01-4, Uhr 0.18)

- **M1:** Zurück (Pfeil und Geste) führt an dieselbe Stelle der Seite (`navStellen`, `navZeichnenZurueck`), auch aus einem BLOC in die BLOC-Liste (`katListeY`).
- **M2, M6:** „Selber bauen“ und „Überrasch mich“ auf Heute sowie „Nach Sätzen“ führen dorthin zurück, woher man kam (`planHerkunftVon`). „Überrasch mich“ öffnet sich über Heute; `builderAuto` ist weg.
- **M3:** „8 von 8 großen Muskelgruppen“; sind alle dabei, heißt der Rest „Auch möglich:“.
- **M4:** Ein abgebrochenes Training vom Deckblatt führt zum Deckblatt, ein fertiges wie bisher nach Heute.
- **M5:** Der Trainingsplan ist keine Hauptseite mehr im Stapel: Zurück führt zu Tools, Workout oder Heute. Nach einem Training aus dem Plan geht es zum Plan zurück, ohne dass das Training dahinter liegen bleibt. Wisch-Reihenfolge an die Leiste angepasst (weiter aus).
- **M8 (Uhr):** Nach einem Training zeigt die Uhr das Menü, aus dem man kam, an derselben Stelle.
- **M9 (Uhr):** Zurück vor dem Start (Verbinden, Countdown vom Handy, GPS-Suche) hält an und fragt „Start abbrechen?“ (`startFrage`; ans Handy `vor:halt`, `vor:weiter`).
- **M10:** Schnelltest „Kalender“ prüft den heutigen Tag nur im gezeigten Monat.

## 2026-12-01 · Handy-Teil und Uhr-Rest werden ein Lauf (Fassung 2026-12-01-3)

- Fällt das Handy mitten in Run oder Bike aus und die Uhr misst weiter, hängt BLOC den Rest der Uhr an (`uhrHandyTeil`, `uhrRestAnhaengen`): eine Strecke, eine Zeit, durchlaufende Kilometerzeiten und Höhenmeter, ein Eintrag im Verlauf. Puls wird über den ganzen Lauf neu geholt.
- Die Lücke (bis die Uhr GPS hat) wird nicht geschätzt: sie zählt weder als Strecke noch als Zeit, steht im Lauf („… ohne Messung“), auf der Karte gepunktet, in GPX als neuer Abschnitt (`x.naht`).
- Verbunden wird nur, wenn am Handy niemand beendet hat (`x.abbr`, gesetzt in `runLiveSichern`), gleiche Art, Lücke höchstens 15 min. Überschneidungen zählen einmal. Kurze Reste unter 2 min gehen nicht mehr verloren.
- Die Sicherung merkt sich Pausen. Ein neuer Lauf überschreibt eine noch nicht übernommene Sicherung nicht mehr, sie landet vorher im Verlauf.

## 2026-12-01 · Zurück im Countdown fragt (Fassung 2026-12-01-2)

- Pfeil oben und System-Zurück im Countdown von Run und Bike fragen „Start abbrechen?“ (`runVorFrage`). Solange die Frage offen ist, steht der Countdown. Der Knopf „Abbrechen“ auf der Seite bricht weiter sofort ab. `confirmSheet` nimmt dafür einen eigenen Text für den zweiten Knopf.
- Entschieden: Ein Programm-Tag zählt nicht schon nach dem Aufwärmen (bleibt wie in C).

## 2026-12-01 · Test 20 A bis L (Fassung 2026-12-01-1, Uhr 0.17)

- **A:** Web-App lädt wieder vollständig vor (`sw.js`: doppelter Eintrag raus). Schlägt das Vorladen fehl, wird die neue Fassung nicht aktiv und der alte Speicher bleibt.
- **B:** Ohne Alter und Maximalpuls kein Puls-Vorschlag mehr (`hfVorschlag`); BLOC fragt im Lauf nach dem Alter (`hfAlterFrage`). Übrige Regeln unverändert.
- **C:** Ein Programm-Tag wird nur noch von seinem Hauptteil abgehakt (`progHaupt`: Kraft-BLOC oder Lauf, sonst alles außer Aufwärmen und Dehnen). Der offene Teil bleibt auf der Startseite („Teil 2 von 2 · …“, `kalTeil`) und startet dort direkt. Zeigt ein Termin selbst auf einen Hauptteil, gilt wie bisher nur dieser.
- **D:** Die Uhr bekommt den Hauptteil als „heute“, davor das Aufwärmen und danach das Dehnen als Kette (`uhrKette`, `programm.kette`, auch für kommende Tage). Aufwärmen überspringbar, nach jedem Teil „Weiter mit …“. Das Training trägt seinen Termin.
- **E:** Run- und Bike-Termine mit Ziel an die Uhr (`laufTermine`); ein Tippen startet sie, auf dem Handy (`termin` im Startbefehl, `kalRunZiel`) oder mit dem GPS der Uhr (`zielKm`, `zielMin`). Die eingestellte Laufart bleibt.
- **F:** Bestwerte nach Zeit stehen in Sekunden. **G:** „{n} von {m} Muskelgruppen“ aus der Liste.
- **H:** Max. Puls nur aus mindestens 10 s gehaltenen Werten (`runHrGehalten`, neue Läufe). Der geschätzte Maximalpuls ist ganzzahlig, damit sind alle Zonengrenzen gleich.
- **I:** Karte „Lauf läuft · 0,42 km“ oben auf Heute (`runHeuteHTML`), auch im Countdown. Los und Pause wechseln von Heute aus nicht mehr die Seite (`runSeiteNeu`).
- **J:** Android-Zurück im Plan-Assistenten geht eine Frage zurück (`paGeste`); „Abbrechen?“ verneint behält die Antworten. **K:** Eigene Übung fragt vor dem Verwerfen (`exEditVerlassenFrage`).
- **L:** Gewichtsvorschläge stehen vor Satz 1 auf der Uhr („115 kg?“, Haken oder X, Linse = später); die Antwort kommt aufs Handy (`uhrTippWerte`, `uhrTippAntwort`). Plateau, Variante und Zeit bleiben am Handy.

## 2026-11-30 · Lauf und Fahrt bei dunklem Handy, nichts geht mehr verloren (Fassung 2026-11-30-2, Uhr 0.16)

- **Dunkles Display:** ein GPS-Empfänger vom Countdown bis zum Ende (`runGpsPos`); das Ab- und Anmelden bei „Los“ lehnt Android bei dunklem Display ab (keine Punkte). Der Medien-Dienst startet schon im Countdown und hält während der Aufzeichnung wach, auch in Pausen; läuft er, bekommt er die Angaben direkt (`BlocTimerService.aktiv`). Das GPS treibt den Takt (`runTakt`), jeder Takt geht auch an die Uhr.
- **Ansagen** spricht in der App Android selbst (`BlocSprachePlugin`, `runSag`); TTS_SERVICE im Manifest. Im Browser wie bisher.
- **X auf der Uhr** fragt „Fahrt beenden?“ (Speichern, Verwerfen, daneben = weiter), sobald es etwas zu verlieren gibt. Vorher warf zweimal Tippen die Aufzeichnung weg (Kevins Fahrten vom 30.11.).
- **Stopp der Uhr** bleibt liegen, bis das Handy ihn verarbeitet (`laufstopp`, `uhrLaufStopp`); kommt er spät, endet die Aufzeichnung beim Stopp (`runKuerzen`). „Gespeichert“ meldet das Handy nur noch, wenn es stimmt. Eine Sicherung älter als 30 Minuten wird von selbst gespeichert (`runLiveAlt`).
- **Handy weg:** nach 15 s misst die Uhr mit eigenem GPS weiter (`ersatz`); gesendet nur, wenn das Handy bis zum Ende fehlt, doppelt zählt nichts (`uhrErsatzDoppelt`). Ist BLOC auf dem Handy nicht vorne, nimmt es einen Start der Uhr nicht an, die Uhr misst selbst. Von der Uhr gelöscht wird ein Lauf erst 60 s nach dem Speichern.
- Fortschritt: gewählte Rubrik deutlich größer.

## 2026-11-30 · Test 19 A bis D (Fassung 2026-11-30-1)

- **A:** Timer- und Katalog-Workouts bleiben nach 31 Tagen schlank erhalten (`settings.histAlt`, `timerAlle`): erledigte Termine bleiben erledigt, Trainingstage fallen nicht mehr. Timer-Termine aus der Zeit davor stehen neutral statt „Verpasst“ (`histAltAb`, `kalUnklar`).
- **B:** Jeder Timer-Eintrag merkt seine Quelle (`q`: lib, my, tw, plan) und hakt nur den Termin mit derselben Quelle ab (`kalTimerPasst`), gestartete Termine auch nachgeholt (`tm`). Abgebrochen erst ab der Hälfte (`p`), darunter fragt BLOC einmal (`kalTimerFragen`). Einträge ohne Quelle (älter) wie bisher.
- **C:** Damit haken auch BLOCs im Timer-Modus ihren Termin ab (Termin, TrainingsBLOC).
- **D:** Speichert das Handy ein Training mit Sätzen der Uhr, merkt es deren Kennung (`uhrRundenVerbinden`, `x.handy`): „fertig“ der Uhr legt kein zweites an, späte Sätze ergänzen. Die Uhr beendet ihr Training (Nachricht `gespeichert`).

## 2026-11-29 · Uhr: Katalog mit Rubriken und Figuren (Fassung 2026-11-29-22)

- Katalog auf der Uhr nach den Rubriken der App (`w.g`: Ganzkörper, Brust, Rücken …; Mobility und Stretch getrennt) und vollständig (bisher höchstens 40). Jede Karte zeigt die Figuren ihrer Übungen, in der Mitte bewegt; ebenso Favoriten und BLOCs. Beim Zurückgehen steht die Liste an derselben Stelle.

## 2026-11-29 · Uhr: Timer-Workouts in der Auswertung (Fassung 2026-11-29-21)

- Timer und Intervalle, die nur auf der Uhr liefen, kommen als Verlaufseintrag aufs Handy (`uhrTimerEintragen`, Nachricht `art:"timer"`); Wochenzeile, Statistik, Körperkarte und Kalender zählen sie wie am Handy. Abgebrochen ab 60 s Übungszeit. Im Trainingsplan rückt der nächste Eintrag nach.

## 2026-11-29 · Uhr: Einstellungen und Töne (Fassung 2026-11-29-20)

- **Einstellungen** im Uhr-Menü: Tonausgabe (Smartphone & Bluetooth, Uhr-Lautsprecher, stumm), Vibration (aus, normal, stark), Medienlautstärke des Handys bzw. der Box, Lautstärke der Uhr, Display an, GPS, Auto-Pause (`Einst.java`, bleibt auf der Uhr), je Zustand ein Symbol; Lauf- und Fahrtarten mit eigenen Symbolen.
- **Töne übers Handy:** läuft ein Timer, eine Satzpause oder ein Lauf nur auf der Uhr, spielt das Handy die Signaltöne der App über Lautsprecher, Box oder Kopfhörer, auch wenn BLOC dort zu ist (`UhrTonService`, `/bloc/ton`). Krone in Timer und Lauf = Medienlautstärke.
- **3-2-1 über Bluetooth:** die Uhr kündigt den Countdown 5 s vorher an (`plan|…`), das Handy hält die Box mit unhörbar leisem Rauschen wach (`Stille.java`), auch beim Timer der Handy-App im Hintergrund.
- **Timer:** kein Wischen mehr (nur X, Pause, überspringen).

## 2026-11-29 · Uhr: Trainings-Paket (Fassung 2026-11-29-19)

- **Touch-Sperre:** Linse 1 s halten sperrt, Krone drehen oder 3 s halten entsperrt.
- **Auto-Pause** auch beim Lauf ohne Handy (Regeln wie `runAutoPruefen`), nicht in Intervall-Pausen.
- **Abschluss-Seite** (`AbschlussBildschirm`): km, Zeit, Ø-Pace bzw. Tempo, Ø- und Max-Puls (Puls nur im Speicher der Uhr); vom Handy kommt sie als `sum` in der letzten Live-Nachricht. Timer zeigt die Dauer, Satz für Satz Sätze und Minuten.
- **Hinweise:** Akku bei 20, 10 und 5 %, „Kein Puls“ bzw. „Sitzt locker“, im Menü „1 Lauf wartet aufs Handy“.
- **Handy:** übernommener Lauf der Uhr mit „Ansehen“ (Detailseite mit Besonderheiten).

## 2026-11-29 · Uhr ohne Handy: eigenes GPS (Fassung 2026-11-29-18)

- **Run und Bike ohne Handy:** ist kein Handy da (oder BLOC dort nicht offen), misst die Uhr mit ihrem GPS (`GpsLauf.java`, dieselben Filter wie `runPunkt`/`runKalman`): Strecke, Pace, Route, Kilometer-Hinweise, Ziel, Zielpace, Intervalle, Geh-Lauf und Coach per Vibration. Jeder Punkt liegt sofort in einer Datei; ein abgebrochener Lauf wird beim nächsten Start gesichert.
- **Übernahme:** rohe Messpunkte gehen über `/bloc/lauf-uhr` ans Handy, `uhrLaufRechnen` rechnet sie mit der normalen Auswertung nach (`r.uhrJetzt`, `r.nachtrag`), jeder Lauf kommt nur einmal.
- Uhr 0.8: Trainings-Dienst endet mit dem Training (nicht erst beim Schließen der Fertig-Anzeige; Satz für Satz ruht nach 45 min ohne Satz), die Frage nach Benachrichtigungen kommt im Menü.
- Ein Startbefehl der Uhr, der später als 8 s ankommt, startet auf dem Handy nichts mehr.

## 2026-11-29 · Coach bei Run und Bike (Fassung 2026-11-29-17)

- **Ziel:** Ansage bei der Hälfte, kurz vor Schluss und am Ziel (`js/16e-coach.js`, `coachTick`), hinter eine laufende Kilometer-Ansage gehängt.
- **Puls** bei Locker, Langer Lauf, Grundlage, Lange Fahrt: die Uhr schickt ihn alle 5 s (`p:…`), ab 76 % des Maximalpulses für 30 s „Etwas ruhiger“ (Uhr vibriert dreimal, Ansage), danach 4, 8, 16 min Ruhe; nichts in den ersten 5 min und in Pausen. Zeiten sind Praxisfestlegungen. Am Puls-Bogen der Uhr steht die Grenze als oranger Strich.
- **Schalter** Aus, Nur Uhr, Uhr und Ansage (`settings.runCoach`) unter Puls & Ansagen. Der Puls wird nicht gespeichert.
- **Uhr im Stromspar-Modus:** BLOC bleibt gedimmt stehen (Ambient), die Krone weckt nur auf; Zeiten laufen nach echter Uhrzeit weiter.

## 2026-11-29 · Uhr: Satz für Satz aufgeräumt (Fassung 2026-11-29-16)

- Links immer X, rechts immer der Pfeil (nächste Übung, Pause überspringen, im Abschluss weiter trainieren); Stift und +30 entfallen (ändern: Linse, Pause: Krone ± 10 s), „Als Nächstes“ in der Pause entfällt.
- ⓘ Laufart und Fahrtart: erst der Pulsbereich (64–76 % bzw. 77–95 % wie im Wissensaustausch, mit Maximalpuls auch in Schlägen, `laufInfo`), dann der Sprechtest.
- Abschluss: X zweimal tippen = raus ohne Speichern; das Handy entfernt die Sätze der Uhr wieder (`uhrVerwerfen`, `settings.uhrWeg`), Sätze vom Handy bleiben.

## 2026-11-29 · Uhr: erster Test auf der Pixel Watch (Fassung 2026-11-29-15)

- **Bedienung:** drei gleich große Knöpfe entlang der Kontur; X zweimal tippen = abbrechen (Run, Bike, Timer, Satz für Satz); Menü größer und direkt antippbar, Wischen vom Rand schließt die App. Timer: rechts überspringen, nach rechts wischen = Phase neu.
- **Linse:** nach Pace, Puls, km und Zeit kommt die Strecke groß (Variante D), nochmal tippen = Anfang. Laufart bzw. Intervall mit Rest steht über der Linse.
- **Run und Bike** im Menü mit allen Lauf- und Fahrtarten; Werte auf der Uhr ändern (`EinstellBildschirm`, Grenzen vom Handy: `uhrLaufArten`, zurück `start:{…}` → `uhrVorgabe`).
- **Handy öffnet die Uhr:** Lauf, Timer oder Satz-Training starten auf dem Handy öffnet BLOC auf der Uhr (`uhrOeffnen`, `uhrModusTick`, Nachrichten `/bloc/handy`) und lässt sich dort steuern.
- **Handy:** ⓘ bei Laufart und Fahrtart erklärt die Unterschiede.

## 2026-11-29 · Bike als eigener Bereich (Fassung 2026-11-29-11)

- **Tools:** eigene Kachel Bike (`#bike`, Foto `bereich-bike.jpg`, Pexels, Ali Levlog), Protein-Tracker steht im Standard ganz unten links, klein wie die anderen, mit neuem Foto `neu-protein-pfanne.jpg` (Pexels, Klaus Nielsen; Fassung 2026-11-29-12) und ohne Farbschleier wie der Timer (-13). Run und Bike haben je ihre eigene Seite; der Umschalter im Dock entfällt. Hintergrund beider Seiten ist das Meer-Foto (-14).
- **Fortschritt:** eigene Rubrik Bike, Kilometer getrennt (Run, Bike); Pulszonen und Run-Karte ohne Fahrten. Regelmäßigkeit zählt weiter beides.
- **Kalender:** eigener Eintrag Bike; eine Fahrt hakt nur Bike-Termine ab. **Trainingsplan:** Rubrik Bike (`rad`), Teilen, Plan-Assistent mit Bereich Bike (Ausdauertage als lockere Fahrt, mit Run im Wechsel, Praxisfestlegung).

## 2026-11-29 · Rad: 6-Wochen-Einstieg (Fassung 2026-11-29-10)

- Karte auf der Rad-Seite: 2 oder 3 Fahrten, Tage wählbar, Start am nächsten Montag; legt Kalendertermine an (`R6`, `r6Anlegen`). Termine mit zügigen Stücken tragen `riv` und starten die Intervalle von selbst. Praxisfestlegung.

## 2026-11-29 · Rad: Fahrtart, Intervalle, Auswertung (Fassung 2026-11-29-9)

- **Fahrtart** (`js/16d-rad.js`) wie die Laufart: Frei, Grundlage, Lange Fahrt, Intervalle, Hügel, Tempoblock. Dock und Fenster wie beim Laufen; der Regler „Eigene Fahrt“ ist durch die Lange Fahrt ersetzt (gemerkte Strecken bleiben dort).
- **Intervalle** nur nach Zeit und Gefühl, derselbe Motor (`x.ab`), Blöcke mit langer Pause, Verkehrshinweis. Vorlagen sind Praxisfestlegungen.
- **Auswertung:** Satz und Karte im Detail (Ø-Puls je Intervall), Fortschritt: Radfahrten, längste Fahrten, Pulszonen auf dem Rad. Bewusst ohne Bestzeiten, Pacing, Trend, Entkopplung und Meter pro Herzschlag.

## 2026-11-29 · Neue Übung Long-Arm-Crunch (Fassung 2026-11-29-8)

- **Long-Arm-Crunch (Beine gestreckt)** nach Kevins Video (`long-arm-crunch`): Figur, Anleitung, Tipps; Stufen Crunch → Crunch mit Armen über dem Kopf → Long-Arm-Crunch → Hollow Hold. Ausführung nach Kevins Angaben (Körper ruhig, Arme gestreckt hinter den Ohren, Beine gestreckt, nur der Bauch zieht die Schultern hoch), Muskeln und Name aus der fachlichen Prüfung, Niveau und Stufen sind Praxisfestlegungen.

## 2026-11-29 · Wissensaustausch: Ausdauer und Muskeln (Fassung 2026-11-29-7)

- Neuer Beitrag „Ausdauertraining: Was macht das mit den Muskeln? Wachsen sie dabei?“ (`ausdauer-muskeln`, Gruppe Ausdauer) mit den Quellen F60–F62, Texte aus der fachlichen Prüfung.

## 2026-11-29 · Fortschritt: Hinzufügen in Kraft und Run (Fassung 2026-11-29-6)

- **„Weitere Auswertungen hinzufügen“** auch in Kraft und Run, jeweils nur mit den Auswertungen des Bereichs (Kraft zusätzlich: BLOCs im Verlauf, Gespeicherte Trainings). Gespeichert werden nur Abweichungen (`settings.fkBereich`), alles Übrige erscheint weiter von selbst, sobald es Daten gibt.

## 2026-11-29 · Logbuch ruhiger, Rubrik größer (Fassung 2026-11-29-5)

- **Fortschritt-Rubriken:** die gewählte Kachel ist 30 % größer (Breite und Höhe) und hat keinen Rand mehr.
- **Logbuch und Auswertung je Übung:** Orange nur noch für Bestwerte (höchster Balken, Bestwert jetzt, Bestzahlen, Rekord-Stern); Auswahl, Balken, Kurve, Rahmen und Geräte neutral.
- **Symbole** bei „Zahlen auf einen Blick“ und der Stern zum Anheften weiß (im hellen Design dunkel).

## 2026-11-29 · Run: Maximalpuls, Laufart, Intervalle (Fassung 2026-11-29-4)

- **Eigener Maximalpuls** (Körperdaten, 120–220, auch ohne Gewicht und Alter); gilt überall über `runHrMax`. Vorschlag aus Läufen nur bei 30 s gehaltenem Wert (`hfVorschlag`), nie automatisch.
- **Laufart** (`js/16c-laufart.js`): Frei, Locker, Langer Lauf, Tempo, Intervalle, Gehen/Geh-Lauf mit Vorgabe; Dock mit drei Zeilen. Der Lauf merkt `x.typ`.
- **Intervalle** nach Strecke oder Zeit (`x.ab`), Wechsel anteilig zwischen zwei Messungen, keine Auto-Pause in der Trab-/Gehpause, „Nächster Abschnitt“. Auswertung mit Zielbereich ±3 % plus GPS-Unsicherheit, sonst keine Aussage. Intervalle zählen nicht für Bestzeiten, Pacing, Trend, Rennzeit, Entkopplung und Meter pro Herzschlag.
- **Leiste unten** neutral statt orange; `--accent-ink` wieder #d93a14 (die dunklere Fassung aus Test 18 F ist zurückgenommen).

## 2026-11-29 · Fortschritt mit Rubriken, lange Texte hinter ⓘ (Fassung 2026-11-29-3)

- **Rubriken** Generell, Kraft und Run mit Foto (`FK_RUBRIKEN`): Generell ist die bisherige eigene Auswahl, die anderen zeigen von selbst alle Kacheln mit Daten. Stern heftet an Generell an. Fokus gilt, die letzte Rubrik wird gemerkt (`settings.fkRubrik`).
- **ⓘ statt langer Texte** (`infoKopf`): Lauf-Kacheln, Kalorien-Hinweis, Kraft für Läufer. Wortlaut unverändert.

## 2026-11-29 · Weniger Glow bei Fortschritt, Bildnachweis (Fassung 2026-11-29-2)

- **Fortschritt:** Schein um den Wochenziel-Ring stark zurückgenommen, Farbverlauf in Wochenziel- und Bereichskarten schwächer.
- **Quellen-Seite:** Übungsbilder selbst mit KI erstellt, ohne fremde Vorlagen (Angabe des Betreibers). [5] und [25] mit einheitlichem Vermerk zur frei lesbaren Alternative.

## 2026-11-29 · Lauf verstehen, Phase 3: Meter pro Herzschlag, Kraft für Läufer (Fassung 2026-11-29-1)

- **Meter pro Herzschlag** (`js/16b-laeufer.js`, Kachel `lauf_mh` in Fortschritt, kleine Karte im Lauf-Detail): Strecke / (Ø-Puls × Minuten), nur lockere, flache Läufe ab 20 min mit Puls (Ø bis 76 % des geschätzten Maximalpulses). Trend erst ab 6 Läufen in beiden 4-Wochen-Zeiträumen und 5 %. „Kraft und Laufen“: Wochen mit und ohne Läufer-BLOC, ab 4 Wochen und 6 Läufen je Seite, als Beobachtung.
- **Kraft für Läufer A/B** mit Einstieg, Kurzhantel-Wahl und Ausschlüssen (Knie, Rücken, Handgelenk, Sprunggelenk); Zeile unter Run, einmaliges Angebot nach dem dritten Lauf einer Woche. Das alte Katalog-Workout heißt jetzt „Kraft für Läufer (Zirkel)“.
- **Quellen** LV7–LV10; keine Aussage zu Verletzungsschutz.

## 2026-11-28 · Test 18 A bis F (Fassung 2026-11-28-11)

- **Pause ohne Gewicht (A):** nach mehr als 14 Tagen schlägt BLOC auch bei Übungen ohne Gewicht leichter vor (bis 8 Wochen −2, bis 16 Wochen −3, bis 6 Monate −4 Wdh., darüber die leichtere Variante; Praxiswerte). Nach „Übernehmen“ steht genau das neue Ziel da.
- **Uhr-Training unvollständig (B):** ohne „fertig“ und unter der Hälfte der Sätze bleibt der Termin offen (`terminOffen`), BLOC fragt einmal nach. Das Training ist trotzdem gespeichert.
- **Uhr auf Englisch (C):** Texte in `Texte.java`, Sprache kommt mit den Daten vom Handy. **Play (D):** „Starten“ steht gleich in der Mitte.
- **Ziehen zu Hause (E):** neu `towel-row` (Handtuch-Rudern im Sitzen) und `prone-towel-pull` (Handtuch-Zug in Bauchlage). Rudern unter dem Tisch bewusst nicht (Kippgefahr).
- **Kontrast (F):** kleine Schrift in der Akzentfarbe im Hellen dunkler (`--accent-ink` #cf3a12: 4,9 : 1 auf Weiß, 4,5 : 1 auf dem Seitengrund).

## 2026-11-28 · Lauf verstehen, Phase 2: ein Satz, eine Kurve (Fassung 2026-11-28-10)

- **Lauf-Detail:** oben dauerhaft die Karte mit einem Satz nach festen Regeln (`runSatz`, keine KI) und eingeklappt „Was heißt das?“; darunter die Tempo-Kurve als eigenes SVG (`runVerlauf`, `runKurveHTML`; Höhe als leise Fläche, ab Beginn der Entkopplung im Akzent, Ziehen zeigt km, Zeit, Tempo, Puls, Höhe) und die drei Werte Pace, Puls, Höhenmeter mit ⓘ. Läufe ohne Zeiten: keine Kurve. Kommt der Puls später, zeichnet sich der obere Teil neu, Notizen bleiben.
- **Puls-Tempo-Satz** (`runEntkopplung`, Grenzen in `RUN_LV`, Faustregeln von BLOC): nur Läufe ab 30 min, ohne die ersten 10 min, Hälften mindestens 4 % auseinander, Tempo höchstens 3 %, Puls mindestens 2 % höher, höchstens 10 Höhenmeter je km, Pulswerte für mindestens 80 % der Zeit, keine Intervalle.
- **Quellen** LV1–LV6 (alle frei), **Datenschutz:** Zeit und Höhe je Punkt, Pausen, Pulsverlauf. Platzhalter bei Name und Notiz lesbar. Vier neue Einheitstests.

## 2026-11-28 · Kraftteil bei Ausdauer (Test 17, G) (Fassung 2026-11-28-9)

- **Plan-Assistent:** Umsetzen, Reißen, Stoßen, Thruster und Schlagübungen stehen bei keinem Ziel mehr im Kraft-BLOC. Beim Hauptziel Ausdauer gelten eigene Werte je Rolle (`PA_AUSDAUER`): mit Run schwerer und mit längeren Pausen, ohne Run ein milder Mittelweg; ohne Gewicht mindestens 12 Wiederholungen.
- **Ausdauer:** Seitbeugen nur noch, wenn nichts Besseres für den Rumpf da ist; mit Run je Woche eine Hüftstreckung und, wenn Platz ist, Wadenheben. Hinweis im Plan, neue Quellen PA16 und PA17.
- **Nebenbei:** Die Rollenprüfung bei „Fitter werden“ ersetzt keine Zugübung mehr.
- Bestehende Pläne bleiben, wie sie sind; die neuen Regeln gelten für neue und angepasste Pläne.

## 2026-11-28 · Test 17: Training von der Uhr kommt richtig an (Fassung 2026-11-28-7)

- **Sätze von der Uhr (A):** Je Uhr-Training (`sid`) entsteht ein gespeichertes Training am Tag des Trainings, beim richtigen BLOC und mit Termin. Doppelte Sätze zählen einmal, Nachzügler und Korrekturen landen im selben Training, unbekannte Übungen werden aufgehoben (`settings.uhrRest`). Das übungsweite Arbeitsgewicht bleibt. Gelöscht wird auf der Uhr erst nach `bestaetigen`. Gespeichert wird mit „fertig“, wenn alle Ziel-Sätze drin sind oder 45 Minuten kein Satz kam.
- **Werte und „heute“ (B, C):** Die Uhr bekommt Ziel, Gewicht und „zuletzt“ des jeweiligen BLOCs und denselben BLOC für heute wie die Startseite; dazu die Termine der nächsten zwei Wochen.
- **Gehen (E):** eigene Art `gehen` mit Name und Zeitziel aus dem Termin; zählt nicht zu Lauf-Kilometern, Bestzeiten, Pace und Rennzeit, steht als eigene Zeile. Ältere Gänge werden einmal umgestellt. Lauftermine aus einem Plan behalten beim Start Namen und Kilometerziel.
- **Uhr-App (D):** Abschluss („Training fertig?“), letzten Satz korrigieren (Linse in der Pause antippen), Pause und Gewichtsschritt je Übung, Halteübungen in Sekunden, Rückfrage bei sehr schwerem Gewicht, „Vorschlag auf dem Handy“, Leichtwoche mit weniger Sätzen, nach Unterbrechung dort weiter. Beispieldaten gehen nicht ans Handy.
- **Leichtwoche (F):** Eine anstehende schwerere Variante wird für das nächste normale Training angekündigt.
- Einheitstest 149 Prüfungen (acht neue). Uhr-Version 0.3-test, Handy versionCode 4. Offen: G (fachliche Prüfung Kraftteil bei Ausdauer).

## 2026-11-28 · Lauf verstehen, Phase 1: Daten (Fassung 2026-11-28-6)

- **Routenpunkte mit Zeit und Höhe:** `pts` speichert jetzt `[lat, lon, t, alt]` (t = Sekunden ohne Pausen, alt = geglättete Höhe in m oder `null`). Alte Läufe mit `[lat, lon]` bleiben gültig. `runAusduennen` behält t und alt und lässt mindestens alle 10 s einen Punkt stehen (bei vollem Speicher 30 s), damit Tempo und Höhe für die spätere Kurve erhalten bleiben. Pausen stehen als `pz:[[t, s]…]` am Lauf.
- **Puls als Zeitreihe:** `hr.serie = [[t, bpm]…]`, auf 10 s verdichtet, gleiche Zeitachse wie die Routenpunkte; `avg`, `max`, `pts`, `h` wie bisher.
- **GPX** schreibt `<ele>` und `<time>` (echte Uhrzeit mit Pausen), wenn vorhanden.
- Laden (`streckenSauber`) prüft das neue Format; vier neue Einheitstests. Sichtbar ändert sich nichts.
- Speicher (simulierter 10-km-Lauf, 55 min): vorher ca. 2,2 KB, nachher ca. 15 KB je Lauf (Route 11,2 KB, Pulsreihe 3,5 KB).

## 2026-11-28 · Lauf-Cover mit Pace-Ring (Fassung 2026-11-28-5)

- **Lauf-Cover:** ohne Strecke und ohne Ziel-Ring; der Ring zeigt jetzt die aktuelle Pace (links 8:30, oben 5:00, rechts 1:30 min/km) mit Häkchen je voller Minute, nur 4 und 6 beschriftet. Rad ohne Ring.

## 2026-11-28 · Cover im Uhr-Look für alle Uhren mit Musiksteuerung (Fassung 2026-11-28-4)

- **Medien-Anzeige mit Cover** (Lauf und Timer, nur Android-App): `UhrCover` zeichnet das Bild wie die Screens der BLOC-Uhr-App – Meer, BLOC, Ring, Glas-Linse, Werte links/rechts, Zeile unten; beim Intervall Übungsname, Strichfigur (`UhrFigur`, gleiche Fassung wie auf der Uhr) und Übungs-Kreise; beim Lauf Ø-Pace statt Puls, Ziel-Ring und die mitwachsende Strecke. Uhren mit Musiksteuerung (Galaxy Watch, Pixel Watch, teils Huawei) zeigen es als Hintergrund oder kleines Bild. Lauf alle 5 s neu, Timer je Schritt (`runCover`, `timerCover`).
- **Uhr-App:** X zum Abbrechen 2 s gedrückt halten.

## 2026-11-28 · Lauf mit der Uhr steuern (Fassung 2026-11-28-3)

- **Variante A fertig:** Das Handy schickt während des Laufs alle 2 s Zeit, km, Pace (Rad: km/h) und Pause an die Uhr (`/bloc/lauf`, kurze Nachricht). Die Uhr schickt Start, Pause/Weiter, Stopp (Handy speichert) und Abbrechen (`/bloc/lauf/befehl`), BLOC führt sie aus (`uhrBefehl` in `js/26-uhr.js`).
- Run auf der Uhr startet den Lauf auf dem Handy (mit GPS-Vorlauf als Countdown auf der Uhr); ein auf dem Handy gestarteter Lauf öffnet sich auf der Uhr von selbst. Ohne Handy misst die Uhr allein Zeit und Puls („Nur Uhr · ohne GPS“), bei Funkloch steht „Handy getrennt“.

## 2026-11-28 · BLOC auf der Uhr: Menü, Lauf, Timer, Intervall, Satz für Satz (Fassung 2026-11-28-2)

- **Uhr-App** (`android/wear`, Wear OS, Entwurf `Uhr-Glas-Varianten.html`): Menü wie die App (Play, Favoriten, Workout und Mobility & Stretch je mit Meine BLOCs und Katalog, Timer, Run). Lauf (Glas-Linse mit wählbarer Mitte, Puls rechts, Zeit unten, X = abbrechen, Stopp halten), Timer und Intervall (Restzeit-Bogen, Strichfiguren, Übungs-Kreise am Rand), Satz für Satz (Satz-Ring, Bearbeiten mit Krone oder − / +, Satzpause, Wischen zwischen Übungen). Puls vom Sensor der Uhr, Vibration bei Phasenwechsel. Zurück: vom linken Rand wischen (im Training zweimal).
- **Handy ↔ Uhr** ohne Konto und Server: `BlocUhrPlugin` + `js/26-uhr.js` schicken Programm, Favoriten, BLOCs, Katalog, Timer und Figuren gezippt über die Wear-OS-Verbindung (`/bloc/uhr`); auf der Uhr eingetragene Sätze kommen über `/bloc/satz/…` zurück und werden beim Öffnen der App eingetragen. Ohne Handy zeigt die Uhr Beispieldaten.
- Noch offen: Ambient-Modus.

## 2026-11-28 · Frei lesbare Quellen (Fassung 2026-11-28-1)

- **Quellen-Seite:** Bei jeder Quelle ohne freien Volltext steht jetzt eine frei lesbare Arbeit („mit derselben Aussage“ oder „zum Thema“), alle mit Europe PMC geprüft; wo es keine gleichwertige gibt, steht das dabei. Neu: F58 (Maximalpuls-Formeln im Vergleich), F59 (Zirkeltraining und Bauchfett). Auch die Quellenliste der Protein-Seite nennt freie Alternativen.
- **Vorsichtiger formuliert,** weil frei lesbare Studien es nicht so eindeutig sehen: Nordic Curl und Zerrungen, Periodisierung, Sit-ups und Bauchfett, Übungsreihenfolge (Praxisregel), Copenhagen bei Amateuren, Riegel-Prognose (passt bis Halbmarathon).

## 2026-11-27 · Kalorien, Faktencheck und Quellen (Fassung 2026-11-27-4)

- **Kalorien:** Laufen rechnet jetzt auch den Aufstieg mit (ACSM-Laufformel); unplausible Tempi (zu Fuß über 25 km/h, Rad über 70 km/h) geben keine Schätzung; Rad ab 32 km/h mit 16,8 MET (Compendium 2024). Texte in App, FAQ und Quellen passen jetzt zum Code (netto, ohne Ruheumsatz; Gehen/Laufen/Rad). Neue Einheitstests.
- **Rennzeit-Richtwert:** ohne Geh-Lauf-Einheiten; Hinweis erklärt die Grenzen der Riegel-Formel.
- **Faktencheck FAQ und Hinweise:** Verzehrsstudie II jetzt mit dem Median aus dem Original (85 g / 64 g statt 81 g / 60 g), Morton mit Unsicherheitsspanne, Maximalpuls und Pulszonen (drei Zonen nach Leitlinie, fünf als Konvention), Aktivitätsfaktoren wie in der App, Leichtwoche, Alkohol, Satzzahl, RIR. Aufwärmsätze, Drücken/Ziehen, Leichtwoche und 10-%-Laufregel als Praxisregel gekennzeichnet.
- **Quellen-Seite:** jede Quelle mit Zugang („Volltext frei“ oder „nur Zusammenfassung frei“), fehlende DOIs ergänzt, neue Quellen [26]–[30], F56, F57, PA14, PA15; Bildnachweis korrigiert; Übungsbilder als mit KI erstellt gekennzeichnet.

## 2026-11-27 · Puls von der Uhr über Health Connect, erste Uhr-App (Fassung 2026-11-27-3)

- **Health Connect** (nur Android-App): Im Lauf-Detail „Puls von der Uhr holen“. BLOC liest nur die Herzfrequenz für die Zeit des Laufs (ohne Pausen) und speichert `hr` (Ø, Max, Puls je km, Verteilung je bpm). Zonen rechnet `runHrZonen` mit dem aktuellen Alter; die Kachel „Pulszonen“ nutzt sie. Hat die Uhr noch nicht übertragen, versucht BLOC es bis 2 Tage lang erneut. Plugin `BlocPulsPlugin.kt`, Erklärseite `PulsDatenschutzActivity`, Datenschutz ergänzt (Art. 9 DSGVO).
- **Uhr-App** (`android/wear`, Wear OS): erste Testfassung, zeigt den Puls live; noch ohne Verbindung zum Handy.

## 2026-11-27 · Rechtsprüfung eingearbeitet (Fassung 2026-11-27-2)

- **Impressum** nach § 18 Abs. 1 und 2 MStV (privat, ohne Gewerbe). **Datenschutz:** Speicherdauer, Empfänger GitHub mit Standardvertragsklauseln und Data Privacy Framework. **Haftung:** kein pauschaler Ausschluss mehr, gesetzliche Haftung bleibt.
- `docs/RECHTSPRUEFUNG-OFFEN.md`: Store-Pflichten Google Play und Apple, Punkte für den Betreiber, Entwurf Store-Beschreibung.

## 2026-11-27 · Impressum, Lizenzen, Datenschutz ergänzt (Fassung 2026-11-27-1)

- **Impressum** (`impressum.html`, DE/EN) mit gelb markierten Platzhaltern für Name, Anschrift und Kontakt; in den Einstellungen die Zeile „Impressum & Lizenzen“.
- **Open-Source-Lizenzen** (`lizenzen.html`): alle Bibliotheken der Android-App mit MIT- und Apache-2.0-Text.
- **Datenschutz:** Verantwortlich (Platzhalter), Rechtsgrundlage und USA-Übermittlung bei GitHub Pages, Google Play, „Deine Rechte“ mit Beschwerderecht. **Haftung:** Leben, Körper, Gesundheit und Produkthaftung ausgenommen.
- Offene Punkte: `docs/RECHTSPRUEFUNG-OFFEN.md`.

## 2026-11-23 · Wissensaustausch und Quellen fachlich korrigiert (Fassung 2026-11-23-5)

- **Texte:** Satzzahl ohne Obergrenze bei zehn [F24, F1], Dehnen ab etwa 60 s [F9], Muskelkater mit Flann 2011 [F55], Periodisierung [F17, F1], Split oder Ganzkörper [F18].
- **Quellen:** F40 bis F55 stehen jetzt auch auf der Quellen-Seite; F24 bis F34 und F40 bis F54 haben Links. Einordnungen zu [5], [PA7], [PA12], [PA13]. Trainingsplan-Regeln unverändert.

## 2026-11-23 · Neun Quellen verlinkt (Fassung 2026-11-23-4)

- [F24], [F26], [F27], [F29] bis [F34] haben jetzt ihre DOI als Link. Inhalte und Trainingsplan-Regeln unverändert.

## 2026-11-23 · Dein Ablauf über den Übungen (Fassung 2026-11-23-3)

- Beim Bauen steht Punkt 3 „Dein Ablauf“ unter dem Filter und über Suche und Übungen und bleibt beim Scrollen oben.

## 2026-11-23 · THERABAND-Link ersetzt (Fassung 2026-11-23-2)

- Quelle [12] zeigt auf die aktuelle Seite „Care & Safety“; die alte Adresse meldete 404.

## 2026-11-23 · BLOC bauen in zwei Seiten, eine BLOC-Liste (Fassung 2026-11-23-1)

- **Seite 1:** 1 Name mit Muskelübersicht, 2 Wie möchtest du trainieren? (Filter 2.1 bis 2.4, Übungen), 3 Dein Ablauf. Knopf „Weiter: Werte einstellen“.
- **Seite 2:** Wiederholungen oder Timer. Bei Timer „Zeiten & Sprachansagen“ mit „Für alle gleich“ oder „Je Übung“; einzelne Übungen bleiben änderbar. Beim Neubau keine eigene Auswertung.
- **BLOCs:** eine Liste aus eigenen BLOCs, Trainingsplan-BLOCs und Katalog-Favoriten. Der Stern entfernt nur die Markierung, gelöscht wird von Hand.

## 2026-11-22 · Timer-Kopf wie im Satz-Training, BLOC bauen mit Schritten (Fassung 2026-11-22-19)

- **BLOC bauen:** Die Abfrage „Wie willst du den BLOC bauen?“ steht als Schritt 1 oben auf der Bauseite statt im Fenster von unten. Danach 2 Name, 3 Ablauf, 4 Übungen wählen; beim Umschalten wandern die Übungen mit.
- Workouts mit Timer zeigen oben X, BLOC mittig, Ton und darunter die nummerierte Leiste mit Balken. Reine Timer behalten ihre Kreise.

## 2026-11-22 · Bildnachweis vollständig (Fassung 2026-11-22-18)

- `quellen.html` nennt jetzt für alle 15 Fotos Urheber und Pexels-Link. Neu recherchiert: `bereich-run.jpg`, `neu-freiluft.jpg`, `neu-p-mobility-sitz.jpg`, `neu-h-brust-2.jpg`, `neu-hell-hintergrund.jpg`.

## 2026-11-22 · Web-Version auf Stand der App (Fassung 2026-11-22-16)

- Die Änderungen aus den Fassungen -12 und -13 (Test 15) sind jetzt auch auf `main` und damit in der Web-Version.

## 2026-11-22 · Fotos nur noch auf Startseite und Tools

- 30 Fotos und die wechselnden Foto-Pools entfernt; Bereichsköpfe und Favoriten bleiben ohne Foto.
- Noch außerhalb: `ort-fitnessstudio.jpg`, `ort-freiluft.jpg`, `neu-h-brust-2.jpg` (Trainingsart-Auswahl, Plan-Assistent, Katalog).

## 2026-11-22 · Weitere ungenutzte Bilder entfernt (Fassung 2026-11-22-15)

- Entfernt, weil nirgends angezeigt: `neu-faq.jpg`, `neu-p-freiluft-leiter.jpg`, `neu-p-timer-box.jpg`, samt Einträgen in `sw.js`, `FOTO_FOKUS` und `FOTO_SAT`.

## 2026-11-22 · Bildnachweis je Foto, ungenutzte Bilder entfernt (Fassung 2026-11-22-14)

- `quellen.html` nennt für elf Pexels-Fotos Motiv, Urheber, Link, Datei und Lizenz (Deutsch und Englisch).
- Entfernt, weil nirgends mehr angezeigt: `neu-kopf-hell-meer.jpg`, `neu-kopf-hell.jpg`, `neu-run-bg.jpg`, `start-halle.jpg` (auch aus `sw.js`).
- Noch ohne Einzelnachweis: `neu-p-studio-hantelreihe.jpg`.

## 2026-11-22 · Test 16: Termine, sanftes Cardio, Laufplan, Varianten (Fassung 2026-11-22-17)

- **A:** Abgebrochener Termin bleibt offen, nur der passende BLOC übernimmt ihn.
- **I/J/K:** Sanftes Cardio ohne Abdruck und Stufe, zügiges Gehen als Standard, Zirkel aus vorhandenen Übungen (keine neuen Übungen). Rücken ohne Drehübungen, Einstieg höchstens auf den ersten zwei Kettenstufen.
- **B:** Laufdistanz durch Zeit und Pace begrenzt, kein Sprung nach der Leichtwoche.
- **H:** Ketten neu, Variante bei Kraft/Muskelaufbau ab 15 Wdh., passend zu den Antworten, sonst konkreter Hinweis.
- **C/D/E/F:** Englischer Menütext, Negative Split erst ab 1 %, einheitlich „Plan fortsetzen“, Pace einheitlich gerundet.
- **G:** Alarm- und Boot-Rechte sind im gebauten Manifest nicht enthalten. Verantwortliche Person, Rechtsgrundlagen und Betroffenenrechte bleiben für die Fachperson offen.

## 2026-11-22 · Test 15, F/G: Kalender-Menü klarer, Gewichtssumme gerundet (Fassung 2026-11-22-13)

- **F:** Kalender-Hinzufügen heißt jetzt „BLOC mit Sätzen“, „Workout aus dem Katalog“, „Eigenes Timer-Workout“ (vorher „BLOC“, „BLOC aus dem Katalog“, „Meine BLOCs“).
- **G:** Das Gesamtgewicht einer Übung (`js/09-studio-karte.js`) rundet je Runde und summiert, damit es zu den gerundeten Trainingssummen passt (13.891 vs. 13.890).
- Meilenstein-Text und Verlauf-Hinweis waren schon in -12.

## 2026-11-22 · Test 15: Termin merken, verpasste Termine, Balance einheitlich (Fassung 2026-11-22-12)

- **A Termin merken:** `kalStarten` merkt den gestarteten Termin (`kalTerminAktiv`), das gespeicherte Training trägt ihn als `x.termin`; `kalAbgleich` hakt genau diesen Termin ab (auch nachgeholt an einem anderen Tag). Trainings mit BLOC-Bezug haken keinen Termin ohne Bezug mehr ab.
- **B Runden:** `einheitRunden` sucht von der neuesten Runde bis zur Speicherzeit des Trainings: zwei gleiche Trainings am Tag treffen je ihre eigene Runde (Ändern/Löschen).
- **C Balance:** „Drücken : Ziehen“ in Mehr Einblicke rechnet mit `ddBalance` (Muskelzonen wie im Reiter Körper, nach Sätzen gewichtet) und zeigt Prozent.
- **D Löschen:** Die Rückfrage nennt die offenen Termine; offene Termine (auch vergangene) gehen mit, erledigte bleiben mit dem alten Namen.
- **E Verpasst:** Vergangene offene Termine sind markiert („Verpasst“), Menü „Heute nachholen“, Monatszähler nur Heute und Zukunft plus „n verpasst“.
- **F/G Texte:** Hinweis der Verlauf-Kachel nennt Satz-Trainings; Meilenstein heißt „Meilenstein: n Trainings erreicht!“.
- Offen: Kalender-Menü mit drei ähnlichen Wegen (BLOC / Katalog / Meine BLOCs) und Gewichtssumme 13.891 vs. 13.890 (Rundung je Training).
- Tests: Einheitstest 132, Schnelltest 54, alle grün.

## 2026-11-22 · Läufe: Speicher geschont, bei vollem Speicher ehrliche Meldung (Fassung 2026-11-22-11)

- **Routen ausdünnen:** Beim Speichern eines Laufs werden die Routenpunkte mit Douglas-Peucker (2,5 m) ausgedünnt (`runAusduennen`, js/16-lauf.js): Geraden bestehen nur noch aus Anfang und Ende, Kurven und Ecken bleiben; das spart gut 80 % Speicher pro Lauf. Bereits gespeicherte Läufe werden einmal beim Start ebenso schlanker gemacht (`settings.runSchlank`).
- **Voller Speicher:** `runSpeichern` prüft jetzt das Ergebnis von `save()`. Klappt es nicht, werden ältere Routen stärker ausgedünnt (8 m) und es wird noch einmal versucht; scheitert es weiter, wird der Lauf **nicht** als gespeichert gemeldet, sondern zurückgenommen, die Meldung „Speicher voll – der Lauf wurde nicht gespeichert“ erscheint, und die Route kommt als GPX-Datei (`runSpeicherVoll`). Einheitstest 131/131 (zwei neue Prüfungen).
- Offen: Umzug der Routen in IndexedDB (nur nötig, wenn trotz Ausdünnen der Speicher knapp wird).

## 2026-11-22 · Run: „Dong Dong“ statt Sprache zwischen den Kilometern (Fassung 2026-11-22-10)

- Der Hinweis zwischen den Kilometern ist jetzt ein **warmer Doppelton** (zweimal „Dong“, Klangschale 294 Hz) statt Sprache: alle 100 m wird das Tempo der letzten 100 m geprüft, und sobald es **mehr als 5 s/km** über der Pace-Vorgabe liegt, klingt der Ton; bei „im Plan“ oder schneller bleibt es still (runTeilDong, RUN_TEIL_TOL in js/16-lauf.js). Keine Ruhezeit mehr zwischen den Tönen, solange man zu langsam bleibt. Nach jedem vollen Kilometer bleibt die Ansage mit der Sekundenabweichung. Der Lautsprecher oben schaltet auch den Ton aus.

## 2026-11-22 · Run: Hinweis „zu langsam“ schon nach 100 m (Fassung 2026-11-22-9)

- Mit **Pace-Vorgabe** (nur zu Fuß) prüft die App jetzt auch **zwischen den Kilometern** alle 100 m das Tempo der letzten 100 m. Liegt es mehr als 12 s/km über der Vorgabe, kommt ein kurzer Hinweis („Zu langsam, 30 Sekunden pro Kilometer über dem Ziel.“); nur wenn man zu langsam ist, nie bei „im Plan“ oder schneller, und danach 200 m Ruhe. Die Ansage nach jedem vollen Kilometer bleibt; der Lautsprecher stellt beides stumm (`runTeilHinweis`, js/16-lauf.js; Einheitstest 129/129).

## 2026-11-22 · Run-Dock auf Rad: „Eigene Fahrt“ (Fassung 2026-11-22-8)

- Im Rad-Modus heißt die Zielkachel im Run-Dock „Eigene Fahrt“ (EN „Own ride“) statt „Eigener Lauf“; Laufen unverändert (`runEigenRad` in texte.js, `js/16-lauf.js`).

## 2026-11-22 · Heute: Baukasten-Karte wieder wie vorher (Fassung 2026-11-22-7)

- Auf Heute fehlen wieder das Etikett „Nur für heute“ und der Block „Für mehrere Wochen“ (Plan erstellen lassen / Plan selbst bauen); die Karte heißt wieder „Workout-Builder › Baukasten · Dein Workout, in einer Minute“ mit „Überrasch mich“ und „Selber bauen“ (Texte `builderTitel`, `builderKicker`, `builderText`, `builderSelber` DE/EN zurückgesetzt). Der Plan-Assistent bleibt über die Baukasten-Seite (Tools › Workout) und den Reiter Fortschritt erreichbar. Alles andere aus -5 (Begriffe, Einstiege) bleibt.






## 2026-11-22 · „Alle Daten löschen“ vollständig, Datenschutzerklärung nach Code (Fassung 2026-11-22-6)

- **Löschen:** entfernt Hauptdaten, Schnappschuss, „-defekt“-Kopie, Hinweis-Schlüssel und in der App die BLOC-Dateien im Cache. Erfolg erst nach Abschluss, sonst Meldung mit „Nochmal versuchen“. Der Schutz in `snapPruefen` bleibt; ein frischer Stand legt keinen ersten Schnappschuss mehr an.
- **privacy.html (DE/EN):** Daten und Zweck vollständig, Sicherungen unverschlüsselt, echter Inhalt geteilter Dateien, Android-Dienste und Berechtigungen. Verantwortliche Person fehlt noch, Text nicht rechtlich geprüft.
- **docs/DATENSCHUTZ-PRUEFUNG.md:** Prüfliste für die Fachperson.
- Tests: einheitstest +1 (128), schnelltest 54.

## 2026-11-22 · Einheitliche Begriffe, Einstiege nach Dauer (Fassung 2026-11-22-5)

- **Begriffe:** Übung → BLOC → Training → Trainingsplan (EN: Exercise → BLOC → Session → Training plan). „Workout“ heißt nur noch der Bereich. Timer-Blöcke heißen Intervall. Nur sichtbare Texte; Speicherformat, Routen, IDs und gespeicherte Namen (auch „TrainingsBLOC 1“) bleiben.
- **Einstiege:** „Nur für heute“: Überrasch mich, BLOC bauen (Mit Sätzen · Mit Timer). „Für mehrere Wochen“: Plan erstellen lassen, Plan selbst bauen. Gleich auf Heute und im Workout-Baukasten.
- Tests: Prüfungen auf alte Wörter und den neuen Zwischenschritt angepasst.

## 2026-11-22 · Gewichtsvorschlag überall gleich (Fassung 2026-11-22-4)

- Übungskarte und BLOC-Ansicht zeigen den Vorschlag wie das Satz-Training: Etikett, rotes i mit Erklärung und X.

## 2026-11-22 · Gewichtsvorschlag minimal (Fassung 2026-11-22-3)

- Satz-Training: Der Vorschlag steht als Etikett mit X über dem passenden Feld. Das rote i rechts unter der Figur erklärt ihn. Größere Änderungen (Plateau, Satz mehr, Übungswechsel) laufen über die Erklärung.

## 2026-11-22 · BLOC-Hinweis und Run als Daumen-Dock (Fassung 2026-11-22-2)

- **BLOC-Ansicht:** Der Druck-Zug-Hinweis steht als Etikett in der Auswertung, der Text kommt beim Aufklappen.
- **Run:** Distanz oben, Laufen/Rad, Einstellungen und Start im Dock unten. „Lauf starten“ ist überall gleich und in BLOC-Orange.

## 2026-11-22 · Satz-Training: Variante A „Eine Karte“ (Fassung 2026-11-22-1)

- Figur nutzt den freien Platz der Karte, Satzfelder, Zähler und Hauptknopf haben einheitliche Größen. Gilt für Übungen mit und ohne Gewicht. Der Timer bleibt unverändert.

## 2026-11-21 · Vierzehnter Test: Löschen, Gewichtsfeld, Plausibilität (Fassung 2026-11-21-8)

Umsetzung von BERICHT-Test14-als-Prompt.md.
- **A:** Ein gelöschtes Training nimmt seine Runden, den Kurzverlauf, Rekorde und das Arbeitsgewicht mit. Sätze gespeicherter Trainings lassen sich antippen und ändern.
- **B:** Die Schrift im Gewichtsfeld richtet sich nach der Feldbreite, auch 192,5 bleibt ganz sichtbar.
- **C:** Über 500 kg wird gemeldet; mehr als 30 % und 5 kg über dem Arbeitsgewicht fragt nach.
- **D:** Die Plan-Ende-Karte spricht von „Plan“ statt „Block“, mit eigenem Text bei 0 erledigten Trainings.
- **E:** Ein verlängerter Plan knüpft beim Lauf an die zuletzt erledigte Distanz an.
- **F:** Info-Knopf mit 44 px Tippfläche; der Hauptknopf bleibt bei vielen Sätzen sichtbar, die Karte scrollt innen.

## 2026-11-21 · Sätze ändern, Überkopf-Figuren korrigiert (Fassung 2026-11-21-7)

- **Sätze ändern:** Ein eingetragener Satz lässt sich im Satz-Training antippen, ändern und speichern; das startet keine neue Pause.
- **Figuren:** 15 Überkopf-Übungen in Seitenansicht stehen oben jetzt nahezu senkrecht, nach fachlicher Prüfung (Drücken 0 bis +8°, Trizeps Oberarm am Ohr, Landmine bleibt schräg mit geradem Arm). Frontansichten zeigen die Griffbreite und bleiben.
- **Kontrast:** Die Figur ist im Satz-Training auf der Küste immer hell.

## 2026-11-21 · Satz-Training aufgeräumt (Fassung 2026-11-21-6)

Kevin hat aus drei Entwürfen Version 1 gewählt.
- **Hintergrund:** die Küste ist sichtbar, ein dunkler Verlauf hält die Schrift lesbar.
- **Übungsleiste:** schmale Nummern mit Fortschrittsbalken statt großer Karten; Tippen und Wischen wechseln weiter die Übung.
- **Karte:** Name, Muskeln und Ziel oben, Figur, Satzleiste, Gewicht und Wiederholungen. Erledigte Sätze zeigen ihren Wert.
- **Info-Fenster:** „Zur Übung“, Griff und der Startgewicht-Hinweis stehen jetzt hinter dem i (ohne Info-Fenster bleiben Griff und Hinweis auf der Karte).
- **Knöpfe:** eine Hauptaktion unten. Nach dem Soll wird „Nächste Übung“ zur Hauptaktion, ein Zusatzsatz bleibt möglich. „Fertig“ erscheint erst, wenn der letzte Satz drin ist; früher beenden geht über den Haken oben.

## 2026-11-21 · Dreizehnter Test: Plan ohne Geräte, Teilen, Lauf, Wiedereinstieg (Fassung 2026-11-21-5)

Umsetzung von BERICHT-Test13-als-Prompt.md; F und H fachlich vom Sportwissenschaftler geprüft (Zahlen sind Praxiswerte, zu Pausen-Prozenten gibt es keine belastbare Studienlage).
- **A:** „Keine Geräte“ lässt sich im Plan-Assistenten wählen; der Plan enthält nur Körpergewichtsübungen.
- **B:** Ein geteilter BLOC behält seine Ziele als eigene Werte, die Werte der empfangenden Person bleiben unverändert.
- **C:** Übungen, die zusätzlich Stange oder Barren brauchen, nur mit Calisthenic-Park oder Studio.
- **D:** Vorbelegung: Wiederholungen passen zum Ziel, wenn die letzte Runde ein anderes Gewicht hatte oder das Ziel seitdem geändert wurde.
- **E:** Karte „Plan beendet“ bis 180 Tage nach Planende, auf Heute und auf der Trainingsplan-Seite; nach 21 Tagen nur, wenn kein anderer Plan läuft.
- **F:** Lauftage bekommen eine Distanz (+10 % pro Woche, Leichtwoche weniger). Zwei Läufe für regelmäßig Laufende mit Ziel Ausdauer: Ausdauer zuerst ab 4 Tagen, sonst ab 5 Tagen. Beide Ziele stehen im Planname.
- **G:** Teilen: richtige Mehrzahl, Hinweis auf fehlende Übungen und gleichnamige BLOCs.
- **H:** Wiedereinstieg gestaffelt: bis 16 Wochen −15 %, bis 6 Monate −20 %, darüber −25 % mit Neustart-Hinweis. Bleibt ein Tipp mit „Übernehmen“/„Behalten“.
- Tests: einheitstest +5 (123), schnelltest 54.

## 2026-11-21 · Zwölfter Test: Termin startet den echten BLOC (Fassung 2026-11-21-4)

Umsetzung von BERICHT-Test12-als-Prompt.md.
- **A/D:** Ein einzeln geplanter BLOC startet direkt (Satz-Training oder Timer), ohne Deckblatt „Eigenes Workout“ und ohne stille Kopie; der Termin ist danach erledigt. Das Deckblatt eines Workouts aus einem BLOC öffnet diesen BLOC. Vorhandene unveränderte Kopien werden einmalig zusammengeführt (Runden, Trainings, Termine, TrainingsBLOCs, Favoriten); das Original behält seine Werte.
- **B:** Das Log wird erst beim Abschließen auf 200 Runden gekürzt: Verwerfen kostet keine alte Runde mehr.
- **C:** Bestleistung und Statistik nennen die Regel „Rekord ab 5 Wdh.“.
- **E:** Leeres Gewicht oder leere Wiederholungen werden nicht eingetragen, das Feld wird markiert.
- Tests: einheitstest +4 (118), schnelltest 54.

## 2026-11-21 · Elfter Test: Update, Bestwerte, Import, halbe Trainings (Fassung 2026-11-21-3)

Umsetzung von BERICHT-Test11-als-Prompt.md. Offene Fragen mit den Vorschlägen des Berichts umgesetzt: × fragt nach, ein Training zählt bis 4 Stunden nach dem letzten Satz zum Starttag.
- **A:** Beim Update bekommt jeder BLOC mit geteilter Übung Gewicht und Ziel aus seiner eigenen letzten Runde; bis zum nächsten Training kein Runter-Tipp aus übernommenen Werten.
- **B:** Allzeit-Bestwerte (`e.best`) bleiben erhalten, wenn alte Runden aus dem Log fallen; kein falscher Rekord mehr.
- **C:** Import prüft die Feldtypen, lehnt leere Dateien ab, zeigt eine Vorschau und sichert den aktuellen Stand vorher als Schnappschuss.
- **D:** × mit eingetragenen Sätzen fragt: Speichern, Später weiter, Verwerfen. Die Startseite zeigt „Training fortsetzen“; liegengebliebene Trainings werden später am Starttag eingetragen.
- **E:** Ein Training über Mitternacht bleibt eines und behält seinen Starttag.
- **F:** Der Schnappschuss-Schutz zählt echte Inhalte, beschädigte Stände nicht.
- **G:** Wochenstart nach Kalendertagen (Zeitumstellung).
- **H:** Dateiname der Sicherung mit lokalem Datum.
- **V5 (aus Test 10):** „Trainings insgesamt“ zählt je TrainingsBLOC, auch in archivierten Wochen.
- Tests: einheitstest +6 (114), schnelltest 54.

## 2026-11-21 · Zehnter Test: Werte je BLOC (Fassung 2026-11-21-2)

Umsetzung von BERICHT-Test10-als-Prompt.md (Schwerpunkt Selbstbauer). Entscheidungen Kevin: Werte je BLOC, keine neue Ebene „Programm“, Tipps bleiben aktiv und vergleichen je BLOC.
- **V1:** Steckt eine Übung in mehreren BLOCs, hat jeder BLOC eigene Sätze, Wiederholungen, Gewicht, Pause und Steigerung (`plan.werte[id]`). Runden tragen ihren BLOC (`l.b`), Vorschlag und „Letztes Mal“ vergleichen nur denselben BLOC. Logbuch, Bestwerte und Pausen-Erkennung bleiben übungsweit. Vorhandene Runden werden beim Laden über die gespeicherten Trainings zugeordnet.
- **V2:** „BLOC löschen?“ nennt die TrainingsBLOCs, in denen er steckt, und nimmt ihn dort heraus.
- **V3:** TrainingsBLOCs, die in derselben Woche enden, werden gemeinsam verlängert („Alle 4 Tage verlängern“).
- **V4 (kleine Lösung):** Überblick „Sätze pro Woche je Muskel“ über den TrainingsBLOCs.
- **V5:** Mehrere BLOCs eines TrainingsBLOCs zählen auch ohne geöffneten TrainingsBLOC als ein Training.
- **V6:** „BLOC löschen“ statt „Plan löschen“, Texte im Baukasten vereinheitlicht. „Training speichern“ bleibt: Es speichert das Training, nicht den BLOC.
- **V7:** Eigene Übung: Muskeln wählbar, Art Wiederholungen oder Zeit.
- Tests: einheitstest +3 (108), schnelltest 54.

## 2026-11-21 · Filter verfallen am nächsten Tag, Plan-Fragen nur mit „Weiter“ (Fassung 2026-11-21-1)

- Gewählte Filter werden beim ersten Öffnen an einem neuen Kalendertag zurückgesetzt, auch bei Rückkehr aus dem Hintergrund. Die Sortierung bleibt.
- Plan-Assistent: Eine Antwort wird nur markiert, weiter geht es erst mit dem Knopf „Weiter“.

## 2026-11-14 · Ignorierter Pausen-Tipp kommt nicht wieder (Fassung 2026-11-14-4)

- Wer nach der Pause einfach trainiert (auch nur ein Satz, Runde noch offen), sieht den Pausen-Tipp erst bei der nächsten Pause von mehr als 2 Wochen wieder.
- Tests: Pausen-Test erweitert.

## 2026-11-14 · Pausen-Tipp mit „Behalten“ (Fassung 2026-11-14-3)

- Der Pausen-Tipp („14 Tage Pause – steig mit … etwas leichter wieder ein“) hat jetzt einen Knopf „Behalten“: Gewicht/Ziel bleiben wie zuletzt, der Tipp verschwindet bis zum nächsten Training. Andere Sicherheits-Tipps (z. B. nach nicht geschafften Sätzen) bleiben ohne Ablehnen.
- Tests: einheitstest +1.

## 2026-11-14 · Plateau und Pause nachgeschärft (Fassung 2026-11-14-2)

Feinschliff nach der fachlichen Prüfung des Sportwissenschaftlers zu Test 5.
- Plateau-Hinweis fragt zuerst nach Schlaf, Stress und Essen, dann Technik und 2–3 Minuten Pause bei Grundübungen; „ein Satz mehr“ lässt sich übernehmen.
- Runden mit weniger Sätzen als geplant zählen nicht für das Plateau.
- Nach mehr als 8 Wochen Pause darf die Rücknahme bis ~20 % gehen (sonst ~15 %).
- Tests: zwei Prüfungen robuster (kurz nach Mitternacht, neuer Text).

## 2026-11-14 · Fünfter Test (Fassung 2026-11-14-1)

Umsetzung von BERICHT-Test5-als-Prompt.md (Bewertung 7,8/10); fachlich vom Sportwissenschaftler geprüft. Offene Fragen mit dem vorsichtigeren Standard umgesetzt: erledigt erst beim Speichern, Plateau aktiv als Hinweis.
- **R1:** Ein Plantag gilt erst als erledigt, wenn das Training gespeichert ist – ein einzelner Satz ohne Speichern lässt „Heute geplant“ stehen.
- **R2:** Halteübungen (Plank, Seitstütz, Hollow Hold …) laufen auch im eigenen BLOC nach Zeit.
- **R3:** „LOS GEHTS“ bei einem neuen BLOC speichert ihn und startet sofort.
- **R4:** Plateau-Hinweis: mehrere Runden ohne Fortschritt (Anfänger 3, Fortgeschrittene 4; frühestens nach ~6 Wochen, ohne Leichtwochen und nach Pausen) → erst Schlaf, Stress, Essen, Technik prüfen, dann „ein Satz mehr“ (Übernehmen), danach Variante, Tempo, Leichtwoche; bei schweren Gewichten Tipp zu kleinen Scheiben.
- **R5:** Rücknahme höchstens eine Stufe und ~15 %; ist die Stufe zu groß (z. B. 15 kg, 5-kg-Stufe), bleibt das Gewicht und das Ziel sinkt um 2 Wdh.
- **R6:** Derselbe BLOC lässt sich nicht zweimal in einen TrainingsBLOC legen („schon enthalten“).
- **R7:** „Allgemein fit“ und Einsteiger: je Ganzkörpertag Druck, Zug, Bein/Hüfte und Rumpf (Dead Bug, Bird Dog, Plank, Seitstütz, Pallof Press); keine Seitbeugen und kein Kickback.
- Feinschliff: Tipp-Text über die volle Breite, Knöpfe darunter; „Fertig“ deutlich als Knopf; „Woche kopieren“ ohne „1 Einträge“.
- Tests: einheitstest +2.

## 2026-11-13 · Figuren: Drehdehnung, Figur 4, Schmetterling, Wandengel (Fassung 2026-11-13-7)

Nach Kevins Hinweisen: Drehdehnung liegend – Arme liegen seitlich am Boden (stand ein Arm senkrecht hoch). Figur 4 – Standbein angewinkelt mit dem Fuß am Boden, Knöchel des anderen Beins auf dem Knie. Schmetterling – symmetrisch von vorn, Ellbogen seitlich am Rumpf vorbei (wirkte verdreht). Wandengel – Seitenansicht mit dem Arm an der Wand (W → nach oben) und neue Vorderansicht W → Y. Die vier Übungen stehen auf der Ausnahmeliste der automatischen Gelenk-Korrektur.

## 2026-11-13 · Wissensaustausch: RPE/RIR, Leichtwoche, Supersatz (Fassung 2026-11-13-6)

Drei neue Beiträge im Wissensaustausch (Texte vom Sportwissenschaftler, Quellen geprüft und Aussagen an die Studien angepasst): RPE und RIR, Leichtwoche (Deload), Supersatz. Neue Quellen F51 Halperin 2022, F52 Helms 2016, F53 Coleman 2024, F54 Weakley 2017. Variantenketten: Pistol Squat nie automatisch, Hinweis „braucht eine Stange“ bei hängenden Übungen, Tipp sagt vor dem Wechsel, dass die Wiederholungen erst sinken; Tempo-Tipp neu formuliert.

## 2026-11-13 · Variantenketten, vierter Test (Fassung 2026-11-13-5)

Variantenketten und Tempo-Tipp sowie Testbericht 4 (BERICHT-Test4-als-Prompt.md); fachlich vom Sportwissenschaftler geprüft, Entscheidungen von Kevin.
- **Variantenketten:** Bei Übungen ohne Gewicht nennt der Tipp nach 20 Wdh. die nächste Stufe (z. B. Liegestütz → Enger Liegestütz); „Übernehmen“ tauscht die Übung im BLOC (Ziel 8–12, Halteübungen 25 s bzw. 15 s). Wer die neue Stufe zweimal klar verfehlt, kann zurück. Ketten fachlich korrigiert (Archer vor Diamant, kein Muscle-up, Rumpf statisch/dynamisch getrennt; Sprung-/Power-Übungen nicht per Tipp; Hinweis zur Beweglichkeit bei Pistol).
- **Tempo-Tipp:** wenn statt mehr Gewicht wieder nur Wdh. kommen: „Senke langsamer ab (etwa 3 Sekunden)“.
- **Q1/Q9:** „Nicht jetzt“ am Tipp – er ruht vier Trainings; bei gleicher Wartezeit Grundübungen zuerst.
- **Q2:** Supersatz/Zirkel im Satz-Training: nach dem Satz automatisch zur Partnerübung, Pause nach der Runde.
- **Q3:** RPE/RIR im Satz-Training (wenn eingeschaltet); zweimal RPE ≤ 7 → zwei Stufen (max. +20 %), RPE 10 → noch nicht steigern.
- **Q4:** Assistierte Geräte: Fortschritt = weniger Unterstützung (Tipps, Logbuch mit effektiver Last, keine Rekordsterne).
- **Q5:** Kalibrieren: in den ersten zwei Trainings „Wie schwer war das?“ – bei „leicht“ zwei Stufen (max. +20 %, Kniebeuge/Kreuzheben +10 %).
- **Q6:** „Plan geschafft“ erst ab 80 %, sonst „Plan beendet“ mit „Block wiederholen“. **Q8:** „Fertig“ immer antippbar, mit Rückfrage bei offenen Sätzen.
- **Q7 / Plan-Assistent:** Rollen je Übung (Haupt 3–6 bzw. 6–10, Neben 6–10, Isolation/Rumpf 10–15 Wdh.), Sätze nach Dauer (30 min 12, 45 min 16, 60 min 20); keine Sprung-/Klatschübungen und kein Overhead Squat in Kraft-/Muskelaufbauplänen; bei „Knie“ knieschonende Bein-/Hüft-Grundübung je Tag, Aufwärmen ohne Kniebeuge; keine Druckübungen an Unterkörpertagen; alle „…-plank“ nach Zeit.
- Feinschliff: Protein-Hinweis nennt genau, was fehlt; Gewicht ab 10 t in Tonnen; Leichtwoche nicht am Mobility-Tag und innerhalb einer Kalenderwoche.
- Tests: einheitstest +3.

## 2026-11-13 · Figur Brustdehnung, Tipps im Infofenster (Fassung 2026-11-13-4)

Brust dehnen (Wand): Oberarm waagerecht auf Schulterhöhe nach hinten, Unterarm senkrecht an der Wand (die automatische Gelenk-Korrektur hatte den Ellbogen an den Kopf geklappt; Übung steht jetzt auf der Ausnahmeliste). Tipps im Infofenster nur noch, wenn sie etwas Neues sagen: ausgeblendet, wenn sie Anleitung/Haltung wiederholen oder nichtssagend sind (z. B. „Alternierend“) – es bleiben rund 125 von 604. Im Timer bleibt der Tipp als Stichwort.

## 2026-11-13 · Dritter Test: eigene Pläne, Pause nach Leichtwoche (Fassung 2026-11-13-3)

Umsetzung von Testberichte/BLOC-Fortschritt-13-Wochen/BERICHT-Test3-als-Prompt.md. Entscheidungen Kevin: Tipp-Grenze bleibt je BLOC, keine Leichtwoche für eigene Pläne, ein TrainingsBLOC = ein Training.
- P1: „Woche kopieren“ übernimmt den TrainingsBLOC-Bezug (Termine starten wieder das Training); ältere Kopien werden beim Laden ergänzt. P9: Zähler startet bei 1 Woche.
- P2: Die Pause-Regel zählt jede Runde (auch die Leichtwoche) und rechnet in Kalendertagen – keine falsche „14 Tage Pause“-Rücknahme mehr nach der Leichtwoche.
- P3: Karte „Plan geschafft“ und Hinweis am letzten Tag auch für eigene TrainingsBLOCs mit Wochenplan („Nächsten Block starten“ legt den Wochenplan neu an).
- P4/P5: Ob eine Übung nach Zeit läuft, entscheiden die eingetragenen Sätze (Liegestütz mit Wdh. bekommt Tipps); Halteübungen in Auswertung und Logbuch in Sekunden.
- P6: „Trainings insgesamt“: ein TrainingsBLOC mit mehreren BLOCs zählt als ein Training (gespeicherte Trainings tragen prog).
- P7: Im TrainingsBLOC „Hinzufügen“ › „Neuen BLOC bauen“ – der gebaute BLOC kommt direkt in den TrainingsBLOC; eigene BLOCs stehen aufgeklappt. P8: „Wochenzahl wählen“ statt Platzhalter.
- Feinschliff: „steig mit … s wieder ein“; Halteübungen starten mit 3 Sätzen (Plank stand auf 6).
- Tests: einheitstest +5.

## 2026-11-13 · Fachliche Restpunkte zu Test 2 (Fassung 2026-11-13-2)

Aus der fachlichen Durchsicht des Sportwissenschaftlers: Ohne jede Rudermöglichkeit höchstens 3 Druckübungen pro Woche (überzählige werden durch Rumpf-/Beinübungen ersetzt). Ist dieselbe Gewichtsstufe zweimal zurückgenommen worden, schlägt BLOC zuerst einen Satz mehr vor (bis 5), danach geht es mit der alten Satzzahl weiter. Logbuch: mehr Wiederholungen beim gleichen Gewicht erscheinen als „Volumen +x %“. Test: einheitstest +1.

## 2026-11-13 · Zweiter 13-Wochen-Test, Zug/Druck-Bilanz, Halteübungen (Fassung 2026-11-13-1)

Umsetzung des zweiten Testberichts (Testberichte/BLOC-Fortschritt-13-Wochen/BERICHT-Test2-als-Prompt.md), Entscheidungen von Kevin, fachlich vom Sportwissenschaftler geprüft.
- **Tipps gerecht verteilt (N1):** weiter höchstens 2 Steigerungen je Training, aber die am längsten wartenden Übungen zuerst; die übrigen zeigen „Bereit für mehr“. Rücknahmen zählen nicht mit.
- **Logbuch (N2):** Sätze über 12 Wdh. auf 12 gedeckelt statt weggelassen; nie „0 kg“, fehlt ein Wert, steht „–“. Rekord nur bei mehr Gewicht oder mehr Wdh. beim gleichen Gewicht.
- **Gewichtsschritt je Gerät (N3):** Kurzhantel 1 kg (unter 10 kg) bzw. 2 kg, Kettlebell 4 kg, sonst 2,5 kg; auf der Karte weiter änderbar. Nach einer Rücknahme erst Wdh. festigen statt sofort derselbe Sprung; oberer Rand höchstens 15 (Grundübungen) bzw. 20. Rücknahme setzt ein angehobenes Wdh.-Ziel zurück.
- **Körpergewicht:** Ziel steigt bis zum oberen Rand 20, dann Tipp „schwerere Variante“ und Ziel wieder 8–12.
- **Leichtwoche (N4):** Auswertung ohne „weniger“-Vergleich („Erholung eingeplant“); als Angebot mit „Heute normal trainieren“.
- **kg-Feld (N5):** Kommazahlen (12,5 / 112,5) passen ins Feld. **Tipp-Text (N6)** nennt den neuen Zielbereich. **Planende (N7):** Hinweis schon in der Auswertung des letzten Plantags, Abschlusskarte am selben Tag.
- **Plan-Assistent:** über die Woche mindestens so viel Ziehen wie Drücken (überzählige Druckübungen werden ersetzt, Rücken-Übungen im Liegen zählen halb); ohne Rudermöglichkeit Superman Hold / Reverse Snow Angels / Prone Y-Raise und Hinweis; Superman Hold startet mit 30 s. Beim Bearbeiten eines BLOCs ein ausblendbarer Hinweis, wenn deutlich mehr gedrückt als gezogen wird.
- **Halteübungen:** Steigerung über die Zeit (+5 s bis 60 s, dann mehr Gewicht und 30 s bzw. schwerere Variante; 5 s weniger bei deutlich zu kurz oder nach langer Pause); „je Seite“ bei einseitigen.
- Tests: einheitstest +9, Schnelltest „Fortschritt“ unabhängig von der Uhrzeit.

## 2026-11-20 · Bild „Planche (Tuck) halten“ (Fassung 2026-11-20-3)

- Neues Bild von Kevin: Stütz auf Parallettes, Knie angezogen, Füße in der Luft; passt zu Text und Figur. Beschriftung entfernt, Zuschnitt wie die übrigen Bilder. Damit haben alle 604 Übungen ein Bild.

## 2026-11-20 · 64 neue Übungsbilder (Fassung 2026-11-20-2)

- Aus Kevins PDF „Übungen“ (Sammelbögen, je Übung zwei Posen) 64 der 65 Übungen ohne Foto übernommen; jetzt 603 Übungen mit Bild.
- Zuschnitt wie die übrigen Bilder: weißer Hintergrund, keine Beschriftung, quadratisch 768 px (Vorschau 160 px). Breite Paare übereinander gestapelt, damit die Figuren groß bleiben.
- Abgleich mit den bewegten Figuren (Pose A/B) und dem Übungstext: alle 64 passen in Bewegung und Ablauf.
- Nicht übernommen: Planche (Tuck) halten (zeigt eine andere Übung als der Text), bleibt bei der Strichfigur. Hollow Rock zuerst ausgelassen, nach Kevins Freigabe („ist in Ordnung“) doch übernommen. Blasse Reste der entfernten Beschriftungen und JPEG-Rauschen im Hintergrund nachträglich weiß gezogen. „Wadenheben mit Band“ in der stehenden Fassung (wie Text und Figur), 90/90-Hüftwechsel aus dem größeren der beiden Bögen.
- Einige Vorlagen waren klein (ca. 200 bis 300 px je Übung); diese Bilder wirken am Handy etwas weicher.

## 2026-11-19 · Run mit Medien-Anzeige: Pause/Weiter über Uhr und Kopfhörer (Fassung 2026-11-19-8)

Kevin: „Kann man die Uhr testen, Run pausieren, Timer pausieren?“ Eine eigene Uhr-Anbindung gibt es noch nicht; der Timer lässt sich aber über die Medien-Steuerung (Uhr, Kopfhörer) bedienen. Jetzt auch der Lauf.
- **App (Android):** `BlocTimerService` hat einen Lauf-Modus: Laufzeit zählt hoch, Text „2,31 km · 5:26 /km“ (pausiert: „Pausiert · 12:34 · 2,31 km“), Pause/Weiter in Benachrichtigung, Sperrbildschirm, Uhr und Kopfhörer. Pause/Weiter löst denselben Knopf aus wie in der App (`runPause`); Auto-Pause und Weiterlaufen melden sich sofort, sonst alle 10 s.
- **JS:** `runMedien` in `js/16-lauf.js`, Ereignis „aktion“ in `js/00-native.js` steuert jetzt Timer oder Lauf. Braucht neuen App-Build.
- Hinweis: Beim Lauf stehen damit zwei Einträge in der Benachrichtigungsleiste (GPS-Dienst und Medien-Anzeige).

## 2026-11-19 · Alle Übungsbilder nachgeschärft (Fassung 2026-11-19-7)

Kevin: „Kann man die Figuren nachschärfen? Teilweise sind sie unscharf.“ Größere Originale gibt es nicht (alle 384 px, einige aus WhatsApp-Bögen nur 250–300 px und hochskaliert).
- Alle 539 Bilder in `img/ex` auf 768 px verdoppelt, Kanten gehärtet (Alpha-Übergang steiler, leicht geglättet), Farben nachgeschärft (Unscharf-Maske); Vorschaubilder `img/ex/t` (160 px) neu aus den geschärften Bildern.
- Größe der Bilder 15,4 → 39 MB (Web lädt sie erst beim Öffnen, die APK wird entsprechend größer). Die alten Fassungen liegen in Git.

## 2026-11-19 · Foto „Planche (Tuck) halten“ entfernt (Fassung 2026-11-19-6)

- Das Foto zeigte eine Hocke auf einer Kiste statt der Planche-Haltung (Kevin: „falsch, bitte löschen“). Eintrag in `fotos.js` und die Dateien `img/ex/(t/)tuck-planche-hold.webp` entfernt; die Übung zeigt jetzt nur die Strichfigur.

## 2026-11-19 · Zwei Übungsbilder bereinigt (Fassung 2026-11-19-5)

Nach Kevins Durchsicht der 19 Bilder, die die Prüfung vom 30.10. als fachlich falsch eingestuft hatte („keine großen Probleme“):
- **High Knees:** nur noch eine Figur (beide Posen waren identisch), mittig eingepasst.
- **Prone T-Raise:** Kreis mit der Ansicht von vorn entfernt, beide Posen neu eingepasst.
- Übersicht `BLOC-Bilder-fehlend-und-mittelmaessig.html` (OneDrive-Ablage): 64 Übungen ohne Foto, 67 mittelmäßig, die 19 als geprüft markiert.

## 2026-11-19 · Timer-Layout zurück, Test 9 Feinschliff (Fassung 2026-11-19-4)

Kevin: Timer wieder wie vorher (oben Kreise, unten Quadrate); bei Workouts mit Übungen nach Zeit nur oben die Übungsleiste, unten die Quadrate. Test 9 (U1–U5) umgesetzt, fachlich mit dem Sportwissenschaftler.
- **Timer:** reine Timer (ohne Übungen) wieder mit Übungs-Kreisen in der Kopfzeile; Workouts mit Übungen behalten die Übungsleiste. Unten überall wieder die kleinen Quadrate (keine Satz-Kästchen im Timer).
- **U1:** höchstens 3 Tipp-Kästen je Training (Rücknahme Grundübung, Steigerung Grundübung, dann Nebenübungen; Pausen-Tipps nach einer Trainingspause ausgenommen). „Grundübung“ jetzt nach der Rolle der Übung (paRang) statt nach der Muskelverteilung.
- **U2:** „1 Eintrag kopiert“. **U3:** Timer-Name mit genauer Dauer („Timer · 12:30 Min“).
- **U4:** bei Kraft/Muskelaufbau kein springender Rumpf (Plank Jacks, Mountain Climber); Hauptübungen mindestens 3 Sätze, gekürzt wird bei Isolation und Neben (auch nach dem Wochenausgleich).
- **U5:** Kalibrierfrage für Einsteiger in den ersten 4 Runden jedes Mal, dann etwa alle 6 Runden, ab Runde 30 alle 10.
- Tests: einheitstest +1 (105 grün).

## 2026-11-19 · Übungsleiste auch im Timer, mehr Sätze als geplant (Fassung 2026-11-19-3)

Kevin: „auch bei den anderen Übungen so, dann ist das einheitlich“; „4 / 3 Sätze soll möglich sein“.
- **Timer-Workouts:** dieselbe Übungsleiste statt der Übungs-Kreise (Name, „x / y Sätze“, Balken). Ein Tipp springt zur Übung, mit ihrer Vorbereitung/Blockpause davor. Als erledigt zählen nur durchlaufene oder per „Weiter“ beendete Sätze, übersprungene nicht. Bis 8 Sätze je Übung Satz-Kästchen statt Quadrate („Satz 1 ✓“, „jetzt“/„gleich“, „–“).
- **Satz-Training, mehr Sätze:** nach dem geplanten letzten Satz ein schmales Kästchen „+ Satz 4“; die Leiste zählt weiter („4 / 3 Sätze ✓“).
- Schnelltest: Timer-Prüfung auf Übungsleiste und Satz-Kästchen umgestellt.

## 2026-11-19 · Satz-Training: Übungsleiste und Satzleiste (Fassung 2026-11-19-2)

Nach Mockup, Entscheidung Kevin („passt, so umsetzen“; „Besetzt · später“ und „Tauschen“ ausdrücklich nicht im Training, Tauschen gehört ins Bearbeiten des BLOCs).
- **Übungsleiste** statt der Punkte oben: alle Übungen mit Namen (ohne Klammerzusatz), „x / y Sätze“ bzw. „fertig ✓“ und Fortschrittsbalken; aktive orange, fertige grün; Tipp springt hin, die Reihenfolge ist frei. Darüber „Deine Übungen · n von m fertig“. Das BLOC-Logo steht jetzt in der Kopfzeile.
- **Satzleiste** statt der Kreise: je Satz ein Kästchen „Satz 1 · 60 × 10 ✓“, „jetzt“ oder „–“; Zusatzsätze hängen hinten an. Die Zeile „Heute“ entfällt (steht jetzt in der Satzleiste).

## 2026-11-19 · Timer im Hintergrund: Medien-Anzeige wie Spotify, Töne vom Dienst (Fassung 2026-11-19-1)

Rückmeldung vom Handy: im Hintergrund kein Ton, keine Anzeige wie bei Spotify.
- **Anzeige:** `BlocTimerService` hat jetzt eine MediaSession mit Medien-Benachrichtigung (Medienbereich oben, Sperrbildschirm): Workout-Name, Phase/Übung, Fortschrittsbalken der Phase, Pause/Weiter-Knopf (auch Kopfhörer). Pause/Weiter geht an die Seite zurück (Ereignis „aktion“). Neue Abhängigkeit `androidx.media:media:1.7.0`.
- **Töne:** Android hält den WebView-Ton im Hintergrund an. Die Seite rendert die Klänge des gewählten Stils einmal vorab (OfflineAudioContext, dieselbe Klangerzeugung) als WAV in den App-Cache; im Hintergrund spielt der Dienst Phasenwechsel und 3-2-1 selbst (SoundPool, ohne Audio-Fokus, Musik läuft weiter). Sichtbar übernimmt wieder die Seite; doppelte Töne gibt es nicht. Teil-Wecker (WAKE_LOCK) nur, solange ein Timer läuft.
- Einheitstest: Kalibrierfrage am Ende +1, eine Plateau-Prüfung datumsunabhängig gemacht (104 grün). Braucht neuen App-Build.

## 2026-11-18 · Kalibrierfrage am Trainingsende (Fassung 2026-11-18-5)

- „Wie schwer war das?“ steht nicht mehr auf jeder Übungskarte, sondern auf der Abschlusskarte: lagen alle Übungen mit Gewicht am oberen Rand (mindestens zwei), eine gemeinsame Frage „Wie schwer war das insgesamt?“, sonst je Übung eine Zeile (Sportwissenschaftler). Danach steht dort, was sich ändert („Beinpresse: Nächstes Mal 20 kg“).

## 2026-11-18 · Test 8: Rollen im Plan, Plateau, Kalibrieren, Timer-Zählweise, Plannamen je Sprache (Fassung 2026-11-18-4)

Fachlich mit dem Sportwissenschaftler abgestimmt; Entscheidungen von Kevin: Kalibrieren „Leicht“ eine Stufe bis +35 %, bei „Kraft“ Bankdrücken immer Hauptübung.
- **T1 Plan-Assistent:** Rolle aus der Übung statt aus der Stelle im Tag (Langhantel-Mehrgelenk/Klimmzug mit Gewicht > Kurzhantel/Maschine > Kabel, einarmig, einbeinig nur Neben; Fly/Raise/Curl immer Isolation; Rudern zählt als Mehrgelenk, auch Pendlay). Reihenfolge Haupt, Neben, Isolation, auch nach dem Wochenausgleich; ausgetauschte Übungen bekommen Ziele ihrer Rolle. Höchstens 2 Übungen je Bewegungsmuster und Tag. Kraft + Langhantel: Bankdrücken als erste Hauptübung (höchstens 2× pro Woche, nicht bei Schulter-Einschränkung). Knie-Einschränkung: Hinweis auf Sitzen-Aufstehen an hoher Bank als Option.
- **T2 Plateau:** Fortschritt = eine Gewichtsstufe mehr oder am gleichen Gewicht mindestens 2 Wdh. (10 %) mehr; eine Wdh. mehr startet die Frist nicht neu. Mindestens 4 Trainings im Fenster. „Nicht jetzt“ hält den Hinweis nur zurück, solange der Tipp ruht (vorher das ganze Fenster). Höchstens 2 Plateau-Hinweise je Training, Grundübungen zuerst.
- **T3 Kalibrieren:** „Leicht“ bringt mindestens eine Stufe bis +35 % (Beinpresse 15 → 20 kg), zwei Stufen nur innerhalb der Grenze; darüber Wdh.-Ziel +2.
- **T4 Timer:** Liste zählt wie das Anlegen („18 Sätze · 3 Runden · 12:30“, mehrere Blöcke: „… · 2 Blöcke“).
- **T5 Plannamen:** vom Assistenten erzeugte Namen (Plan, Trainingstage, BLOCs) wechseln mit der Sprache; selbst vergebene bleiben. Gilt für neu erstellte Pläne.
- Offen: gemeinsame Kalibrierfrage am Ende (Sportwissenschaftler: nur sinnvoll, wenn alle Übungen am oberen Rand lagen).
- Tests: einheitstest +1 und Test-6-Prüfung auf die neue Rollen-Logik umgestellt (103 grün); 720 Plan-Varianten im Browser ohne Verstoß.

## 2026-11-18 · Schnelltest auf aktuellem Stand, Zehenstrecker in der Körperkarte (Fassung 2026-11-18-3)

- Schnelltest: veraltete Erwartungen angepasst (Tools-Reihenfolge seit 2026-11-11, 49 statt 47 Band-Übungen, Favoriten-Platzhalter mit ☆, Plan-Assistent startet auf der Seite Trainingsplan).
- Körperkarte: „Zehenstrecker“ (Fußheben mit Band) zählt zum Unterschenkel; vorher ohne Zone.
- Tests: Schnelltest 54 grün, einheitstest 102 grün.

## 2026-11-18 · Test 7 Rest: Kalibrieren, Isolation, Langhantel-Hüfte, Zielbegriffe (Fassung 2026-11-18-2)

Fachlich mit dem Sportwissenschaftler abgestimmt (Quellen als Anker: ACSM 2009 Progression Models, Schoenfeld 2017, NSCA-Praxis).
- **Kalibrieren „Leicht“:** keine erzwungene Mindeststufe mehr. Bis zu zwei Stufen, höchstens +20 % (Einsteiger, Kniebeuge, Kreuzheben +10 %). Wäre schon eine Stufe zu viel (Beinpresse 15 → 20 kg = +33 %), bleibt das Gewicht und das Wdh.-Ziel steigt um 2 („Gleiches Gewicht, nächstes Mal 12 Wdh. als Ziel“).
- **Plan-Assistent, Isolation:** höchstens eine Isolationsübung je Muskel und Tag (seitliche/hintere/vordere Schulter, Bizeps/Trizeps getrennt; Rumpf ausgenommen), auch beim Wochenausgleich Zug/Druck.
- **Plan-Assistent, Unterkörper:** Kraft/Muskelaufbau ab „mittel“, mit Langhantel, ohne Rücken-/Knie-Einschränkung: je Unterkörpertag eine Hüftstreckung mit Langhantel (RDL, Hip Thrust, Kreuzheben höchstens einmal pro Woche) als zweite Übung; einbeinige Varianten danach. Einsteiger nicht.
- **Zielbegriffe:** Plan-Assistent heißt wie Einführung und Einstellungen „Fitter werden“ und „Gewicht verlieren“.
- Tests: einheitstest +1 (102 grün). Schnelltest: 3 alte Erwartungen veraltet (Tools-Reihenfolge, Zahl der Band-Übungen, Favoriten-Hinweis), nicht von dieser Änderung.

## 2026-11-18 · Tools-Texte, schlanker Timer, Timer im Hintergrund (Fassung 2026-11-18-1)

- **Tools-Kacheln:** Mobility & Stretch zeigt wie der Workout-Builder die Zahl der Workouts und Übungen; Trainingsplan „BLOC für BLOC“; Timer „Freie Intervalle“.
- **Workout beenden?** ohne Erklärtext (nur Frage und Knöpfe).
- **Timer schlank:** Tipp auf einen Timer (Zeile, Stift, Suche) öffnet immer das Intervall-Fenster (Sätze, Runden, Pausen), nie mehr den Editor mit Übungen. Ältere Timer aus mehreren Blöcken übernehmen dort die Werte des ersten Blocks.
- **App im Hintergrund (Android):** eigener Vordergrund-Dienst `BlocTimerService` mit Anzeige in der Benachrichtigungsleiste (Phase, Übung, Restzeit als Countdown, Tipp öffnet BLOC); hält die App wach, damit die Signaltöne weiterklingen. Musik anderer Apps läuft weiter. Braucht einen neuen App-Build.

## 2026-11-16 · Test 7 S1: Fortgeschrittene steigern, Plateau nach Wochen (Fassung 2026-11-16-11)

Fortgeschritten und Erfahren (Hauptübung, Bereich bis 10): alle Sätze ≥ oberer Rand − 2, bester ≥ Rand − 1, RPE ≤ 8 (falls eingetragen), zwei Runden hintereinander; Erfahren zusätzlich „alle ≥ Rand − 1, bester am Rand“. Einsteiger weiter streng. Plateau-Hinweis nach Zeitfenster (Einsteiger 24, Fortgeschritten 35, Erfahren 49 Tage) statt nach 12 Runden. Test dazu (101 grün). Offen: eine Isolation je Muskel und Tag, Hüftstreckung mit Langhantel bevorzugen.

## 2026-11-16 · Test 7: Plan-Reihenfolge, Druck für Anfänger, Profil (Fassung 2026-11-16-10)

S2: Grundübung vor ihrer Variante (Bankdrücken vor enges Bankdrücken). S3: „Druck-Hauptübung“ zählt nur Brust/Schulter-Mehrgelenk (nicht Butterfly, Beinpresse, Pallof); die Wochenbilanz ersetzt zuerst Isolation, nie die letzte Druck-Hauptübung. S4: Ziel in den Einstellungen unter Trainer änderbar. S5: Niveau ohne Wahl: nichts markiert. S6: abgebrochener Versuch zählt in „Meine Woche“ nicht. Offen: S1 (Plateau/Steigerung bei Fortgeschrittenen, wartet auf Fachprüfung).

## 2026-11-16 · Test 6: Kalender, Planende, assistierte Geräte (Fassung 2026-11-16-9)

P13: Termine mit Plan haken nur ihr eigenes Training ab, andere Einheiten stehen „Ohne Termin“. P14: „Plan geschafft“ zählt nur den aktuellen Block (letzte Planwochen). P7: assistierte Geräte rechnen Volumen mit Körpergewicht minus Unterstützung (ohne Körpergewicht nur Wdh.). Tests: 100 grün. Offen: P12 (Mobility-Überrasch-mich), P4, P5, P16, höchstens eine Kniebeugen-Variante je Tag, Feinschliff.

## 2026-11-16 · Test 6: Rekord, Auswertung, Plan-Reihenfolge (Fassung 2026-11-16-8)

P9 Rekord: nicht in der Leichtwoche, mehr Wdh. bei gleicher Last nur bis 12. P8 Auswertung: bei anderer Satzzahl je Satz vergleichen, „weniger Sätze“ ohne Rückschritt. P10/P11 Plan-Assistent: Mehrgelenkübungen zuerst, Ganzkörper-/Oberkörpertage immer mit Druckübung. Erfahren bei Fit/Abnehmen: Intensität „mittel“, bei Muskelaufbau „schwer“. Tests: 99 grün. Offen: P4, P5, P7, P12–P16, höchstens eine Kniebeugen-Variante je Tag, Feinschliff.

## 2026-11-16 · Erklärtext Körperdaten fachlich geprüft (Fassung 2026-11-16-7)

Fragezeichen-Text nach Prüfung durch den Sportwissenschaftler: Compendium 2024 (Herrmann), Niveau mit ACSM 2009 und 2026, Muskelaufbau getrennt nach Satzzahl und Last, Gewichtsverlust nach Donnelly 2009, Eiweiß über DGE. Seine Vorgaben für Ziel × Niveau (Sätze, Wdh., Cardio-Anteil, Leichtwoche) und für Test 6 P7, P9–P11 liegen vor, noch nicht eingebaut.

## 2026-11-16 · Ziel + Niveau im Profil, Fragezeichen mit Quellen, neues Header-Foto, Trainer nach Test 6 (Fassung 2026-11-16-6)

Körperdaten (Einstellungen, Einführung): Niveau und Ziel (Fitter werden / Muskelaufbau / Gewicht verlieren), Fragezeichen „Warum fragen wir das?“ mit Quellen; Vorbelegung von „Überrasch mich“ und Plan-Assistent. Kurze Texte in der App, Details hinter dem Fragezeichen. Header: neues Foto (img/neu-kopf-meer.webp), gleicher Ausschnitt. Trainer: Einsteiger 3 Tipps und wiederkehrende „Wie schwer war das?“-Frage, Erfahren lockeres Kriterium und Pause ab 21 Tagen, Pausen-Abzug 5/10/15 %, Plateau zählt nicht gegen das Tipp-Limit. Tests: Kalorien (netto), Einführung angepasst, neuer Trainer-Test (97 grün). Test 6 offen: P4, P5, P7–P16 und Feinschliff.

## 2026-11-16 · Trainer mit Niveau (Fassung 2026-11-16-5)

„Tipps beim Training“ heißt jetzt „Trainer“. Niveau (Einsteiger/Fortgeschritten/Erfahren) wird in der Einführung (Seite „Über dich“) gefragt und steht in den Einstellungen unter dem Trainer-Schalter (nur sichtbar, wenn der Trainer an ist). Wirkung: Einsteiger Sprünge bis 15 %, Fortgeschritten bis 10 % (wie bisher), Erfahren bis 5 % und 3 Runden statt 2. Fachliche Prüfung der Werte beim Sportwissenschaftler offen. Feedback „Test 5“ noch auszuwerten.

## 2026-11-16 · Schalter „Tipps beim Training“ (Fassung 2026-11-16-4)

Neu ganz oben in den Einstellungen: Tipps an/aus. Aus = keine Steigerungs-/Rücknahme-Vorschläge, keine Leichtwoche, kein Zug-Druck-Hinweis; eigene Werte bleiben Grundlage, die Auswertung am Ende gibt es immer (Satz-Training, Statistik, Balance in der Körperansicht).

## 2026-11-16 · Kalorien „zusätzlich verbrannt“ (Fassung 2026-11-16-3)

Gehen, Laufen und Rad zeigen jetzt netto (ohne Ruheumsatz) und sind so beschriftet („kcal zusätzlich“); die Wanderung vom Wochenende ≈ 660 statt ≈ 1.143. Das Tempo bestimmt weiter Gehen/Laufen (Pace-Grenze einstellbar).

## 2026-11-16 · Kalorien: weicher Übergang Gehen–Laufen (Fassung 2026-11-16-2)

Nach fachlicher Prüfung: Gehformel (ACSM) und Laufformel werden um die einstellbare Pace-Grenze (±1 km/h) gemischt, kein Sprung mehr; Werte auf 10 kcal gerundet; Hinweistext mit Genauigkeit (±20 %), Rucksack/Gelände/Pausen. Weiter brutto (inkl. Grundumsatz) für Gehen, Laufen und Rad. Offen: Anzeige „zusätzlich“ (netto) und Auswahl Gehen/Wandern/Laufen von Hand.

## 2026-11-16 · Wanderung-Kalorien, ein Seil bei Schrägbank-Kabelübungen (Fassung 2026-11-16-1)

Kalorien: Wanderungen wurden wie Läufe gerechnet (10,6 km, 3 h, 294 hm: ≈ 1.143 kcal). Jetzt Gehformel (ACSM, mit Höhenmetern) ab einer Pace, die in den Körperdaten einstellbar ist (Standard 8:30 min/km): ≈ 920 kcal. Schrägbank-Fliegende und -Drücken (Kabel) zeigen nur noch ein Seil, ebenso die liegende Fliegende. Hinweis: Eigene Gewichte/Wiederholungen werden schon heute als neue Grundlage für den nächsten Vorschlag genommen (studioVorschlag nutzt den letzten Arbeitssatz).

## 2026-11-12 · Steigerungsregel: fachliche Ergänzungen (Fassung 2026-11-12-17)

Nach der ausführlichen Rückmeldung des Sportwissenschaftlers: Arbeitsgewicht bei Pyramiden = Median; nach mehr als 14 Tagen Pause Tipp „etwas leichter wieder einsteigen“; keine Rücknahme in der ersten Runde nach einer Erhöhung; Runden der Leichtwoche zählen weder für die Steigerung noch für die Volumen-Warnung; Rücknahmen sind Sicherheitshinweise und zählen nicht zur Grenze von zwei Tipps. Plan-Assistent: Zug im Wechsel (A Rudern, B Latzug/Klimmzug, ohne Dreh- und Renegade-Varianten), weitere Spezialstangen (Landmine, Meadows, Defizit, Box-Kniebeuge) und Power-Übungen (Umsetzen, Reißen, Thruster, Kettlebell-Swing, Woodchop) raus, Planks und Halteübungen nach Zeit. Test: einheitstest +1.

## 2026-11-12 · Eine Steigerungsregel, Runden, Leichtwoche, Planende (Fassung 2026-11-12-16)

Umsetzung des 13-Wochen-Testberichts (Testberichte/BLOC-Fortschritt-13-Wochen), Eckwerte fachlich vom Sportwissenschaftler bestätigt.
- **Eine Regel überall** (`studioProg`, js/09): doppelte Progression mit Bereich Ziel ± 2 (Untergrenze ≥ 5). Steigern erst, wenn zwei Runden lang alle Ziel-Sätze den oberen Rand schaffen: +1 Gewichtsstufe auf Vielfache des Schritts. Wäre das > 10 %, erst +2 Wdh., danach der Sprung mit Hinweis. Zurücknehmen (~10 %), wenn zwei Runden im Schnitt unter der Untergrenze. Gezählt in Runden statt Wochen/Uhrzeit, höchstens 2 Tipps je Training. „Neuer Standard“ (Ziel automatisch anheben) entfällt.
- **Runden:** Speichern schließt die Runde; ein zweites Training am selben Tag ist ein eigener Eintrag (kurz danach weitertrainiert = angehängt, 45 Min). Endkarte, Auswertung und Dauer zählen nur die Runde.
- **Arbeitsgewicht** = häufigstes Gewicht der normalen Sätze; Back-off/Drop/Aufwärmen senken es nicht.
- **Leichtwoche:** ca. 60 % der Sätze, keine Tipps, Hinweis auf der Satzkarte.
- **Rekorde/Logbuch:** nur Sätze ab 5 Wdh. (1RM aus 5–12); Logbuch vergleicht das geschätzte Max.; Warnhinweis bei dreimal fallendem Volumen.
- **Kalender/Fortschritt:** erledigt und Trainingstage auch aus gespeicherten Trainings (nicht nur 4-Wochen-Verlauf); Trainings ohne Termin erscheinen im Kalender.
- **Planende:** Karte „Plan geschafft“ mit „Nächsten Block starten“ / „Neuen Plan erstellen“.
- **Plan-Assistent:** je Ganzkörper-/Oberkörpertag eine echte Zugübung; keine Spezialstangen (Trap-Bar), keine Box-Übungen bei Muskelaufbau/Kraft; Tragen/Halten nach Zeit (35 s).
- Kleinkram: erstes Training mit Startgewicht-Hinweis, „Pause beenden“ statt „Weiter“, „Teil geschafft!“ im Trainingsplan, 2,5 Stunden mit Komma, „1 Tag“, Kalenderkopf ohne Punkt, Fortschritt-Kopfzeile scrollt mit.
- Tests: einheitstest +6 (je Befund), angepasste Prüfungen in schnelltest/einheitstest.

## 2026-11-12 · Wadenheben und Kniestrecken mit Band (Fassung 2026-11-12-15)

Zwei neue Band-Übungen mit Figur: Wadenheben (beidbeinig) und Kniestrecken im Stand (Terminal Knee Extension, je Seite, Band auf Kniehöhe). „Kraft für Läufer mit Band“ deckt jetzt auch Oberschenkel vorn und Wade ab (7 Übungen, ca. 20 Min). Fußheben: Muskeln eingetragen (vorher „–“). Fachlich vom Sportwissenschaftler geprüft.

## 2026-11-12 · Sechs neue Workouts nur mit Widerstandsband (Fassung 2026-11-12-14)

Neu: Rücken, Arme (Bizeps & Trizeps), Schultern pflegen, Beine & Po B, Ganzkörper B, Kraft für Läufer – jeweils 3 × 40 s / 20 s, 12–18 Min, Deckblatt-Texte DE/EN. Auswahl vom Sportwissenschaftler geprüft (höchstens 20 % Überschneidung je Gruppe). Datenfehler behoben: Beinbeugen im Stand und Fußheben (Band) sind einbeinig und laufen jetzt je Seite. Offen: Studienangaben (ACSM 2026, WHO 2020, McLeod 2024) in dieser Prüfung nicht neu verifiziert; für Läufer fehlen Band-Übungen für Quadrizeps und Wade.

## 2026-11-12 · Figuren nach Sportwissenschaftler-Durchsicht (Fassung 2026-11-12-13)

Alle 602 Figuren in hoher Auflösung durchgesehen. Korrigiert: Bridge Hold (Rückenlage statt Handstand-Haltung), Butterfly Sit-up (Rückenlage), Glute-Ham-Raise (unten hängender Rumpf), Handstand-Liegestütz (Beine gestreckt, Wand). Offen: Ceiling-Look-Stretch (Kopfneigung), Prone-Rear-Raise (Arm), Hanging Knee Raise (Daten zeigen Knie über Hüfte, nicht geändert).

## 2026-11-12 · Muschel: Hüftbeugung deutlicher (Fassung 2026-11-12-12)

Figuren-Durchsicht in 12er-Blöcken (Nr. 1-48 von 602, dazu Langhantel- und Band-Familien): keine weiteren Gelenkfehler gefunden. Offen: Rest der Liste, Einzelwinkel mit dem Sportwissenschaftler.

## 2026-11-12 · Seitstütz (Knie): Becken angehoben (Fassung 2026-11-12-11)

Figur lag flach wie ein Unterarmstütz; jetzt Ellbogen unter der Schulter, Schulter-Hüfte-Knie in einer Linie. Prüfung durch den Sportwissenschaftler (Clamshell, Push-ups, Single-Arm-Plank unverändert in Ordnung).

## 2026-11-12 · Foto Band-Außenrotation entfernt (Fassung 2026-11-12-10)

Rechte Bildhälfte zeigte das Band ohne Befestigung (sinnlos). Foto gelöscht, die Strichfigur bleibt. Alle 47 Band-/Stick-Fotos in größerer Ansicht nochmals durchgesehen: sonst nichts Sinnloses.

## 2026-11-12 · Muschel (Clamshell): Knie gebeugt statt gestreckt (Fassung 2026-11-12-9)

Band-Übungen und letzte Fotos durchgesehen (auch vom Sportwissenschaftler); einzig fachlicher Fehler war die Muschel mit fast gestreckten Beinen. Jetzt Knie ca. 90°, oberes Knie öffnet sich.

## 2026-11-12 · Figuren: Gelenkrichtung korrigiert, Karte „Band befestigen“ entfernt (Fassung 2026-11-12-6)

- **Ellbogen/Knie**: In der Seitenansicht knicken sie nur noch zur richtigen Seite. Beim Laden werden falsch knickende Gelenke an der Linie Schulter–Hand bzw. Hüfte–Knöchel gespiegelt (123 Übungen); in der Animation klappt ein Arm nicht mehr durch die Streckung.
- **Inverted Rows** und **Bankdrücken** (unten) neu gezeichnet: Ellbogen Richtung Füße, Unterarm senkrecht. Pike Push-ups: Zehen zeigen zu den Händen.
- **Band befestigen**: Die Karte in Info und Studio ist entfernt (Daten bleiben im Code).
- **90/90 Hip Switch** neu in Vorderansicht (beide Knie zu einer Seite, Oberkörper aufrecht). **Band-Außen-/Innenrotation**: Band läuft hinter der Figur statt quer über den Oberkörper.
- **Fotos** (541 Bilder) in der Übersicht durchgesehen: kein Bild eindeutig falsch, nichts gelöscht.
- Offen: Band-Übungen einzeln durchsehen, Vorgaben des Sportwissenschaftlers (Ellbogen) in Einzelposen einarbeiten.

## 2026-11-12 · Figuren: zweite Fachprüfung umgesetzt, Figur weiß/schwarz und Geräte orange (Fassung 2026-11-12-5)

- **Farben:** Figur in der Textfarbe (Dunkel weiß, Hell fast schwarz), alle Geräte (`.ip`, `.ipf`, `.gm`, `.gb`) in Orange – auch im Timer (`--figur`, `--figur-geraet` in app.css).
- **Klimmzug von vorn:** Stange bei y = 14, oben Kinn über der Stange (Kopf r = 7 eingerechnet), im Hang Knie gebeugt (Füße über dem Boden). Chin-ups, Bandhilfe, Windshield Wipers angepasst.
- **Klimmzug Seitenansicht:** Stange bei y = 15; oben steht die Figur hinter der Stange (Brust an der Stange, Kinn auf Stangenhöhe, Ellbogen hinter dem Rumpf), im Hang 90° Kniebeugung.
- **Crunch-Familie:** Rumpf nur ca. 30° statt 49°; Hände über Kopf in Linie mit den Ohren. **Sit-ups oben:** Schultern vor der Hüfte, oberer Rücken rund (lehnte vorher zurück).
- **Hollow Hold** flacher (ca. 25°), **Baby-Kobra** (Brust ca. 12 hoch, Arme gebeugt, kein Knick an einem Punkt), **Superman** Arme tiefer, **Sphinx** flacher, **Toe Touches** Armlänge, **Reverse Crunch** Knie zur Brust, **Kinn zur Brust** 40–45°.
- **Swing:** Hände beim Absenken hinter der Hüftlinie. **Kuh:** Blick deutlicher nach vorn oben.
- **Toes-to-bar** (Zehen an der Stange), **hängendes Knie-/Beinheben** (Becken rollt ein), **Child's Pose** (Kopf nicht mehr im Boden, Rücken leicht rund), **Vorbeuge** (Rumpf ca. 70°, Kopf vor den Schienbeinen – ganz senkrecht wäre im Bild nicht vom Bein zu unterscheiden).
## 2026-11-12 · Rücken- und Halsgelenk bei Bauch-, Streck- und Nackenübungen (Fassung 2026-11-12-4)

- **Crunch-Familie** (Crunch, gestreckte Arme, Hände über Kopf, Cross-Body), **Toe Touches:** unterer Rücken bleibt am Boden, nur die Brustwirbelsäule rollt ein, Kinn leicht zur Brust.
- **Sit-ups:** neuer Ablauf in `ILLU_SEQ` (`SU_LIEGT` → `SU_ROLL` → `SU_OBEN`): erst einrollen, oben leicht runder Rücken – kein Hochklappen wie ein Brett.
- **Reverse Crunch:** Becken rollt ein, oberer Rücken bleibt unten. **Hollow Hold:** Banane, Lendenwirbelsäule am Boden.
- **Kobra, Superman, Sphinx:** Becken bleibt am Boden, die Brust hebt sich, Kopf in Verlängerung.
- **Nackendehnungen** (Kinn zur Brust, Blick zur Decke): nur der Hals neigt sich, ca. 30° – vorher hing der Kopf bis auf Brusthöhe.
- Bewusst gerade geblieben (fachlich richtig): Planks, Liegestütze, Kniebeugen, Kreuzheben, Glute Bridge, Bird Dog.
## 2026-11-12 · Figuren nach sportwissenschaftlicher Prüfung (Fassung 2026-11-12-3)

- **Kettlebell Swing:** Hike mit höherer Hüfte und nur ca. 45° Kniebeugung (vorher ~63°, wirkte wie halbe Kniebeuge), Armlänge in allen Phasen ca. 28 (oben war der Arm 12 % kürzer), beim Absenken Hände knapp hinter der Hüftlinie, Tempo ca. 1,7 s statt 1,4 s (längere Pausen oben und im Hike, Hüftstreckung bleibt schnell).
- **Pull-ups / Negative Pull-ups / Dead Hang / Bandhilfe / Windshield Wipers:** Stange bei y = 9,5, die ganze Figur etwas tiefer – oben ist das Kinn jetzt über der Stange (vorher darunter).
- **Chin-ups:** Untergriff schulterbreit (40/60 statt 42/58), oben Ellbogen eng vor dem Körper.
- **Scapular Pull-ups:** Hände bleiben bei 36/64 (rutschten auf 32/68), Körper hebt sich nur ca. 2,5; Schulterblätter ziehen nach unten – erster Einsatz des Schulterpunkts `s` (Hals wird länger).
- **Katze-Kuh:** erste Übung mit Rücken- und Halsgelenk: Katze = runder Rücken, Kopf hängt; Kuh = Rückenmitte sinkt, Brust vor, Blick leicht nach oben. Hände bleiben fest am Boden.
## 2026-11-12 · Einheitliche Figurfarbe, Hände bleiben an der Stange, Pull-up-Foto entfernt (Fassung 2026-11-12-2)

- **Figurfarbe:** alle Figuren in der Akzentfarbe (`--figur` in app.css, `svg.illu` mit `!important`), egal ob Info-Fenster, Kachel, Studio, Timer oder Baukasten. Die Trainingsart steht weiter an der Kachel. Ausnahme: Mini-Figuren auf Glas bleiben weiß (layout-new.css).
- **Hände festhalten:** Liegt eine Hand in allen Phasen am selben Punkt (Stange, Boden, Bank), setzt `handFest` (js/02-bibliothek.js) den Ellbogen in jedem Bild so, dass die Hand genau dort bleibt (Ober-/Unterarmlänge bleiben gleich). Betrifft 216 Hände, geprüft: keine weicht mehr ab.
- **Klimmzug (P_HANG/P_PULL):** gleiche Griffbreite unten und oben (vorher 34/66 bzw. 42/58, die Hände rutschten). Gilt auch für Negative Pull-ups.
- **Pull-ups:** Übungsfoto entfernt (`img/ex/pull-ups.webp`, Eintrag in fotos.js) – es war unsymmetrisch. Die Info zeigt nur noch die Figur.
## 2026-11-12 · Figuren: Gelenk in Rücken und Hals, Kettlebell Swing neu (Fassung 2026-11-12-1)

- **Zwei neue Gelenke für die Figuren:** Posen können optional `m` (Knick im Rücken, Übergang Lenden-/Brustwirbelsäule) und `s` (Schulterpunkt = Halsansatz) mitbringen – als 9. und 10. Wert von `Q()` bzw. per `qWith(…,{ m, s })`. Damit dreht sich der Oberkörper eigenständig gegen das Becken und der Hals gegen den Oberkörper; der Kopf hängt jetzt am Hals statt an der Wirbelsäule. Ohne `m`/`s` bleibt alles wie bisher (geprüft: alle Posen und Abläufe liefern dieselben Punkte wie vorher). Code: `rumpfPunkte`, `brustBis`, `rigFromPose`, `rigPoints`, `illuDraw` in js/02-bibliothek.js; `qMirror`, `qShift`, `qScale`, `qSwap` reichen `m`/`s` weiter.
- **Kettlebell Swing** (`KB_HIKE`, `KB_MID`, `KB_TOP`, `KB_DROP`, `KB_SINK` in daten.js, Ablauf in `ILLU_SEQ`): Füße bleiben am Platz, im Hike Hüfte weit hinten, Schienbeine fast senkrecht, Rücken lang, Hals in Verlängerung, Glocke hinter den Knien; oben aufrecht ohne Zurücklehnen, Glocke auf Brusthöhe; beim Fallen erst aufrecht bleiben, dann an der Hüfte abknicken. Zwischenposen verhindern, dass die Knie beim Überblenden nach vorn wandern (sah aus wie ein „Kniebeugen-Swing“).
## 2026-11-11 · Favoriten ohne Fotos, Einführung: neues Aufbau-Schaubild (Fassung 2026-11-11-5)

- **Heute › Favoriten:** wieder alle Kacheln im ruhigen Glas-Stil mit Symbol, Bereich und Name – auch Katalog-Workouts bekommen kein Foto mehr (`favItemsHTML` in js/10-gemeinsam.js; `favFotoPool` entfernt). Der Platzhalter für leere Favoriten bleibt.
- **Einführung › „So ist BLOC aufgebaut“:** Schaubild neu in HTML/CSS statt SVG und waagerecht: oben der Trainingsplan, darunter drei TrainingsBLOCs (Tage) nebeneinander. Tag 1 aufgeklappt mit BLOC 1, BLOC 2 und RUN samt Übungen in kleinen Kästen, Tag 2 und 3 blass gestrichelt. Die Zeile „Übung → BLOC → …“ entfällt (steht schon im Text und im Bild), die drei Begriffs-Zeilen bleiben; die Seite passt damit auf den Bildschirm, die Knöpfe stehen nicht mehr am Rand. Stile `.intro-schaubild`, `.sb-*` in app.css. Schnelltest prüft `.intro-schaubild`.

## 2026-11-11 · Workout › Baukasten ohne „Trainingsplan erstellen lassen“ (Fassung 2026-11-11-6)

- Die Karte „Trainingsplan erstellen lassen“ ist aus dem Workout-Baukasten (`renderKatalogBaukasten`, `js/11b-katalog.js`) entfernt; den Plan-Assistenten gibt es nur noch unter Tools › Trainingsplan (`paOeffnen` in `js/21-koerper.js`).

## 2026-11-11 · Weniger Erklärsätze, Platzhalter für Favoriten (Fassung 2026-11-11-4)

- **Entfernt:** „Mit dem Stern speicherst du Favoriten …“ (Workout), die Zeile „mit ☆ markieren …“ neben „Favoriten“ (Heute), die Beschreibung auf der Builder-Karte (Heute), „Zahl antippen für den Verlauf.“ und „Kachel lange drücken und ziehen …“ (Fortschritt) sowie der Suchhinweis in der leeren Suche. Die Textschlüssel bleiben in `texte.js` stehen (`katFavHinweis`, `builderSub`, `fkBlickHint`, `fkHinweis`, `srHint`, `favEmptyKurz`).
- **Neu:** Heute ohne Favoriten zeigt einen Platzhalter im Glas-Stil (gestrichelt, Stern-Symbol, Text `favPlatz`: „Mit ☆ markierte Workouts und Timer stehen hier.“), Stile `.fav-platzhalter` am Ende von `layout-new.css`.
- **Bewusst geblieben:** Hinweise mit Sicherheits- oder Fachbezug (GPS-Hinweis bei Run, Gesundheitshinweis im Protein-Tracker, Fußnoten der Auswertungen) und die leeren Zustände unter Timer und Trainingsplan.

## 2026-11-11 · Heute: Foto-Kopf 22 px tiefer (Fassung 2026-11-11-3)

- **Kopf von Heute** (Foto, Logo, Datum, Gruß) und die Karte „Meine Woche“ sitzen 22 px tiefer: mehr Foto, mehr Luft über Logo und Gruß; Favoriten und Workout-Builder rutschen entsprechend nach unten. Block am Ende von `layout-new.css` (`padding-top` +22 px und `min-height` +22 px an `.kopf-neu`).

## 2026-11-11 · Heute: Meer-Foto auch im Dunkel (Fassung 2026-11-11-2)

- **Kopf von Heute:** Im Dunkelmodus zeigt der Kopf dasselbe Meer-Foto wie im Hellen (`img/neu-kopf-hell-meer.jpg`, Klasse `kn-hell`); die dunklen Schleier links oben und unten bleiben, der Kopf läuft unten dunkel in den Grund aus (Block am Ende von `layout-new.css`). Das alte Dunkel-Foto `img/neu-kopf.jpg` wird dort nicht mehr angezeigt.

## 2026-11-11 · Tools: Reihenfolge, Mobility-Foto, Timer ohne Effekt; BLOCs und Mobility im weißen Kachel-Look (Fassung 2026-11-11-1)

- **Tools, Standardreihenfolge** (`TOOLS_KEYS`, `js/05-suche.js`): Workout-Builder groß, links Mobility & Stretch · Timer · Protein-Tracker, rechts Trainingsplan · Run · Wissensaustausch. Bereits selbst sortierte Reihenfolgen bleiben erhalten.
- **Mobility-Foto:** Die Kachel zeigt fest die Dehnung im Sitzen (`img/neu-p-mobility-sitz.jpg`, `bereichFotosNeu` in `js/03-router.js`); das Ausfallschritt-Bild (identisch mit der Silhouette) gehört nur dem Timer, nie doppelt.
- **Timer ohne Effekt:** Auf der Timer-Kachel entfallen Sättigungs-/Kontrastfilter und der warme Farbstich (`layout-new.css`, Ende des Tools-Blocks); der Verlauf unten für die Schrift bleibt.
- **BLOCs und Mobility & Stretch › BLOCs:** Abschnittskarten (Nach Zeit, Nach Sätzen) und BLOC-Karten im weißen Look der Baukasten-Wege: Rundung 20, großes graues Symbolfeld, ohne Orange-/Blau-Leiste, neutrale Zahl, weiße Start-Knöpfe. Umgesetzt über die Klasse `bloc-liste` (`js/11-bibliothek-seite.js`, `js/17-aufwaermen-einstellungen.js`) und einen Block am Ende von `layout-new.css`; gilt in Hell und Dunkel.

## 2026-11-10 · Tools-Fotos wieder im Originalton (Fassung 2026-11-10-10)

- Die farbliche Angleichung der drei neuen Fotos (Timer, Trainingsplan, Wissensaustausch) aus 2026-11-10-9 ist auf Wunsch zurückgenommen: die Bilder sind wieder nur verkleinert, ohne Farbänderung; `FOTO_SAT` für die Hanteln wieder 0,5.

## 2026-11-10 · Neue Fotos auf Tools: Timer, Trainingsplan, Wissensaustausch (Fassung 2026-11-10-8)

- **Tools:** Timer zeigt die Ausfallschritt-Dehnung als Silhouette (`img/neu-p-dehnung-silhouette.jpg`, festgelegt in `bereichFotosNeu`, `js/03-router.js`), Trainingsplan die orangen Hanteln (`img/neu-h-hanteln-orange.jpg`), Wissensaustausch die hellen Kacheln mit Lupe (`img/neu-wissen.jpg`); Ausschnitt und Farbstärke in `js/05-suche.js` (`FOTO_SAT`). Die Bilder liegen auch in der Offline-Liste von `sw.js`. Quelle und Lizenz der drei Fotos bitte in `quellen.html › Bildnachweis` ergänzen, falls sie nicht von Pexels stammen.

## 2026-11-10 · Selbsttest wieder raus, Schaubilder in Fragen, neues Aufbau-Schaubild (Fassung 2026-11-10-7)

- **Selbsttest entfernt:** `js/26-selbsttest.js`, der Umschalter Fragen | Selbsttest, die Testquellen und die zugehörigen Stile sind weg; Wissensaustausch zeigt wieder nur die Fragen (mit den 8 Rubriken).
- **Schaubilder in Fragen:** Sechs Antworten haben ein kleines Bild (Feld `v` in `faq.js`, `faqVisualHTML` in `js/05-suche.js`, Stile `.faq-vis` in `app.css`): Pulszonen mit Sprechtest · Zusammensetzung des Tagesverbrauchs · Wiederholungen in Reserve · doppelte Progression (Beispiel) · Eiweiß 0,8 gegen 1,6 g/kg bei 70 kg · Minimalplan für die Woche. Die Zahlen stammen aus dem Antworttext, Beispielwerte sind als Beispiel gekennzeichnet; zweisprachig.
- **Einführung, Aufbau:** Das Schaubild zeigt TrainingsBLOC 1 aufgeklappt mit BLOC 1, BLOC 2 und RUN; TrainingsBLOC 2 und 3 stehen zugeklappt als „(…)“ (`introSchaubildHTML` in `js/14-einfuehrung-sicherung.js`). Einheitstest angepasst.

## 2026-11-10 · Wissensaustausch: Rubriken neu (Fassung 2026-11-10-6)

- **Rubriken:** Die 36 Fragen stehen in 8 Rubriken nach Sinn statt in 6 (vorher standen zwei Fragen am Ende in falscher Rubrik, wodurch Überschriften doppelt kamen): Grundlagen · Einstieg und Planung · Ausführung, Dosis und Geräte · Steigern, Stillstand und Phasen · Ausdauer, Puls und Beweglichkeit · Ernährung und Energie · Mythen: Training und Technik · Mythen: Abnehmen und Ernährung. Fragen-Ids und Quellen bleiben.
- Ein Selbsttest „Wie fit bin ich?“ mit Umschalter war in dieser Fassung kurz enthalten und wurde in 2026-11-10-7 auf Wunsch wieder entfernt (Wissensaustausch bleibt bei den Fragen).

## 2026-11-10 · Run: Optionskacheln in Weiß (Fassung 2026-11-10-5)

- **Run:** „Eigener Lauf“, „Intervall-Lauf“ und „Ansagen“ sind ohne Orange: Symbole, Werte, Rand, Regler, Chips und Schalter in Weiß (im Hellen in der Textfarbe). Umgesetzt über lokale Variablen `--accent`/`--accent-ink` auf diesen drei Karten am Ende von `layout-new.css`. Der Start-Knopf bleibt in der Akzentfarbe.

## 2026-11-10 · Läufer-Auswertungen in Fortschritt (Fassung 2026-11-10-4)

- **Neue Gruppe „Laufen“** im Auswahlfenster „Weitere Auswertungen hinzufügen“ mit fünf Kacheln (Code in `js/16-lauf.js`, eingebunden in `statModule`): **Bestzeiten** (bestes Stück aus 1/3/5/10/21 ganzen km, Fenster über die Kilometer-Zwischenzeiten), **Einteilung/Pacing** (erste gegen zweite Hälfte ab 4 km, Schwankung der km-Zeiten, Balken je km), **Regelmäßigkeit** (Wochen in Folge mit ≥ 2 Läufen/Fahrten oder 75 min, Minuten gegen WHO 150, 12-Wochen-Balken), **Pace nach Streckenlänge** (Median der letzten 5 je Klasse mit Pfeil, Rennzeit-Richtwert nach Riegel aus dem besten Lauf der letzten 90 Tage) und **Pulszonen**.
- **Pulszonen als Vorbereitung für die Uhr:** Zonen aus 208 − 0,7 × Alter (Alter aus den Körperdaten); ohne Pulsdaten steht dort die Zonentabelle mit bpm und der Hinweis „wartet auf Uhr“. Läufe mit dem späteren Feld `hr: { avg, max, z:[s in Zone 1–5] }` zeigen schon jetzt die Zeit je Zone der letzten 4 Wochen. Noch schreibt nichts `hr`; beim Einbauen der Uhr dieses Feld füllen (Plan auch in Kevins Notizen).
- Die Kacheln sind nicht vorausgewählt; wer sie will, schaltet sie unter Fortschritt an. Schnelltest ergänzt.

## 2026-11-10 · Wissensaustausch: Schwitzen und Puls, Kalorien und Ruheverbrauch (Fassung 2026-11-10-3)

- **FAQ:** Zwei neue Einträge in `faq.js`: „Schwitzen und Puls“ (Schwitzen ist kein Maß für die Wirkung; Maximalpuls 208 − 0,7 × Alter mit ±10 Streuung, Zonen in % des Maximalpulses, Sprechtest, Puls beim Krafttraining unbrauchbar, RPE/RIR) und „Kalorienverbrauch und Ruheverbrauch“ (Gesamtumsatz = Ruheumsatz + NEAT + Training + Verdauung, Mifflin-St-Jeor, Aktivitätsfaktoren, MET inklusive Ruhe, Uhren überschätzen). Quellen 40–50 ergänzt. Die Literaturangaben stammen aus dem Entwurf `docs/entwurf-sportwiss-faq-lauf.md` und sind vor einer Veröffentlichung noch gegenzuprüfen (DOI, Seiten).
- **Schnelltest:** Kalender-Löschen prüft jetzt Wahl, Rückfrage und Abbrechen statt des Zwei-Sekunden-Haltens.

## 2026-11-10 · Run-Seite als Kacheln (Fassung 2026-11-10-2)

- **Run:** Die Seite ist ein Raster (`#app:has(.run-eigen)` in `layout-new.css`): „Eigener Lauf“ als breite Kachel mit Symbol und **Zeit-Vorschau** („ca. 27:30“, wenn Strecke und Pace gesetzt sind), „Intervall-Lauf“ und „Ansagen“ als halbe Kacheln nebeneinander (aufgeklappt über die ganze Breite). Zugeschaltete Funktionen haben einen Akzentrand (`.rk-an`), ausgeschaltete einen gedämpften Wert.
- **Hauptkachel:** Lichtkante oben, Orange-Schimmer unten; „Lauf starten“ als getöntes Glas in der Akzentfarbe.
- **Zuletzt:** Wischreihe der letzten sechs Läufe/Fahrten mit Strecke, Zeit, Pace und kleiner Streckenlinie (`runZuletztHTML`, `runMiniStrecke` in `js/16-lauf.js`). Der Verlauf darunter ist jetzt standardmäßig zugeklappt (steht dort vollständig, mit Löschen).

## 2026-11-10 · Kalender: Heute-Knopf und Wochenkarte raus, zwei feste Knöpfe (Fassung 2026-11-10-1)

- **Kalender:** Der „Heute“-Knopf im Kopf und die Wochenkarte („Meine Woche“) sind aus der Wochenansicht entfernt. Stattdessen stehen immer „Woche kopieren“ (Fenster mit Wochenzahl 1 bis 12) und „Alle Einträge löschen“ (Wahl: nur diese Woche oder der ganze Kalender, danach Rückfrage) unter der Wochenleiste. Bei leerer Woche sagt „Woche kopieren“ das per Hinweis. Das Löschen per Zwei-Sekunden-Halten entfällt.

## 2026-11-09 · Einheitliche Köpfe, Logo-Farbe, Aufbau-Schaubild, Woche kopieren (Fassung 2026-11-09-9)

- **Köpfe:** Überall steht rechts nur Suche und Einstellungen (`kopfSymboleNeu` in `js/03-router.js`, `bereichKopfNeuHTML` in `js/05-suche.js`; auf Workout ist die Lupe die Suche der Liste). Hell/Dunkel gibt es nur noch unter Einstellungen › Darstellung, die Körperdaten als eigene Zeile in den Einstellungen. Der Hilfe-Knopf „?“ und „Heute“ im Kalender stehen unten rechts im Titelblock (`.kb-extra`).
- **Logo:** „BLOC“ nutzt `var(--accent)` wie die Knöpfe (vorher zwei feste Orangetöne, im hellen Aussehen ein dunkleres).
- **Einführung, Aufbau:** Das Schaubild zeigt den TrainingsBLOC als Tag (Tag A, Tag B, Run) zwischen Trainingsplan und BLOC; darunter eine Legende mit je einem Satz zu BLOC, TrainingsBLOC und Trainingsplan.
- **Kalender:** Neben „Alle Einträge löschen“ steht wieder „Woche kopieren“ (1 bis 12 weitere Wochen, nichts doppelt; `kalKopierenSheet`). Test im Schnelltest ergänzt.

## 2026-11-09 · Zahlen auf einen Blick, Tools-Reihenfolge (Fassung 2026-11-09-8)

- **Fortschritt: Zahlen auf einen Blick:** Oben steht eine feste Reihe mit Tage am Stück, Trainingstage, Trainingszeit, gehobenes Gewicht und, wenn Läufe da sind, Kilometer und Höhenmeter (`fkZahlenHTML` in `js/24-fortschritt.js`, Werte aus `statModule().zahlen`). Die sechs früheren Zahlen-Kacheln sind darin aufgegangen; sie stehen nicht mehr im Auswahlfenster, der Standard der wählbaren Kacheln ist nur noch „Gewichte & Verläufe“.
- **Antippen zeigt den Verlauf:** Gibt es das Diagramm schon als Kachel (Trainingstage und Trainingszeit im „Verlauf“, Kilometer im Run-Bereich), springt die Seite dorthin; sonst öffnet sich ein Fenster mit Balken je Woche, Monat oder Jahr (`fkZahlSheet`, `zahlGraph`). Bisher ohne Diagramm: Tage am Stück (Trainingstage je Zeitraum), gehobenes Gewicht, Höhenmeter.
- **Tools:** Protein Tracker und Wissensaustausch stehen standardmäßig ganz unten (`TOOLS_KEYS` in `js/05-suche.js`); eine selbst verschobene Reihenfolge bleibt erhalten.
- Schnelltest und Einheitstest angepasst (53/53, 69/69).

## 2026-11-09 · Befunde des App-Testers abgearbeitet (Fassung 2026-11-09-7)

- **Zurück-Falle:** Eine Seite ohne Inhalt (Deckblatt ohne Entwurf nach dem Neuladen, gelöschter BLOC) wird beim Weiterleiten im Navigations-Stack ersetzt (`goErsetze` in `js/03-router.js`), nicht überdeckt; „Zurück“ führt wieder aus der Seite heraus.
- **Einführung „Über dich“:** Das Formular wird beim Blättern frisch aus den gespeicherten Werten gebaut; ein ungültiger Wert hält auf der Seite und zeigt die Fehlerzeile (vorher gingen Werte verloren).
- **Schmale Handys:** In der Leiste „Training speichern“ / „LOS GEHTS!“ schrumpft der linke Knopf, der rechte bleibt ganz im Bild.
- **Katalog-Filter:** „Eigene Übungen“ stehen im Workoutkatalog nur ohne Filter oder wenn sie selbst gewählt sind; Zähler und Liste stimmen überein.
- **Beenden-Dialog:** Solange „Workout beenden?“ offen ist, steht der Timer; „Abbrechen“ lässt ihn weiterlaufen (`beendenFragen`, auch für Android-Zurück).
- **Deckblatt:** Hinweis „Karte gedrückt halten für Speichern, Teilen und Ausblenden“.
- **Begriffe:** „BLOC speichern“ statt „Plan speichern“, „BLOCs mit Gewicht × Wdh.“ im Katalog.
- **Plan-Assistent:** Die Übersicht warnt, wenn ein gewähltes Gerät im Plan gar nicht vorkommt (z. B. Langhantel bei Trainingsart Körpergewicht); der Bereich Mobility erklärt, dass er einen zusätzlichen Tag an einem freien Wochentag bekommt.
- Einheitstest: Router-Weiterleitung. Schnelltest/Einheitstest laufen grün (siehe unten im Verlauf der Sitzung).

## 2026-11-09 · Eigene Dateiendung .bloc: Antippen öffnet BLOC (Fassung 2026-11-09-6)

- **Teilen als `.bloc`:** Workout, BLOC, TrainingsBLOC und eigene Übung gehen als `bloc-….bloc` (Inhalt wie bisher JSON, Typ `application/x-bloc`). Alte `.json`-Dateien öffnen weiter über „Workout- oder Plan-Datei öffnen“; im Browser fällt das Teilen-Menü auf `.json` zurück, wenn es `.bloc` nicht annimmt (sonst Download als `.bloc`).
- **Antippen öffnet BLOC (Android):** Intent-Filter in `AndroidManifest.xml` (`VIEW` auf `content://`, `SEND` für `application/x-bloc`); neues `BlocDateiPlugin.java` liest die Datei beim Start und bei laufender App (`onNewIntent`), höchstens 300 KB, nur `content://`, keine neue Berechtigung. Die Seite wechselt auf Katalog › BLOCs, fragt „… speichern?“ und legt erst nach dem Tipp an (`blocDateiVonAussen`, `workoutDateiText`). Läuft ein Training, kommt nur ein Hinweis; ist die Einführung offen, wartet BLOC kurz.
- **Desktop-PWA:** `file_handlers` im `manifest.json` + `launchQueue` (Chrome am Desktop); am Handy bleibt der Link.
- Cache-Aufräumen und Datenschutzerklärung kennen `.bloc`. Einheitstest und Schnelltest ergänzt (Seite BLOCs, Frage, Abbrechen, Fehlerfälle, Router-Link danach).

## 2026-11-09 · Angleichen und Fehlerbehebung nach dem App-Durchgang (Fassung 2026-11-09-5)

- **Zweige angeglichen:** `main` (HTML-Version) hat jetzt dieselben Web-Dateien wie `capacitor`, auch `js/00-native.js`. Damit tut das Teilen eines BLOCs im Browser wieder etwas (vorher `dateiAusgeben is not defined`). `main` behält die Content-Security-Policy in `index.html`.
- **Geteilter Link bei laufender App:** `#import/…` wird im `popstate`-Handler (`js/03-router.js`) als neuer Link erkannt und geöffnet, statt als „Zurück“ nach Heute gedeutet zu werden.
- **Ein Ruheumsatz:** `grundumsatzMifflin` (`js/12-uebung-statistik.js`) ist die einzige Formel; Protein-Seite und Lauf-Kalorien rechnen gleich (ohne Geschlecht der Mittelwert beider Formeln). Einheitstest dazu.
- **Ungültige Körperdaten:** Gewicht, Größe, Alter außerhalb des Bereichs zeigen eine Fehlerzeile („Bitte 30 bis 250 kg eingeben …“), der bisherige Wert bleibt; ein leeres Feld löscht den Wert (jetzt auch in der Einführung).
- **Teilen im Browser:** Fällt das Teilen-Menü aus und die Datei wird heruntergeladen, sagt eine Meldung „Datei gespeichert – im Chat als Anhang einfügen“ und der Text wird kopiert.
- **Aufgeräumt:** doppelte Definitionen (`BUCHSTABE_T`, `BUCHSTABE_Y`, `KUGEL_BECKEN`) in `daten.js` entfernt; beim Einbeinigen Kreuzheben (Band) endet das gestreckte Bein nicht mehr am Bildrand. Schnelltest: vier Filterschritte im Workoutkatalog, neuer Schritt für den Link bei laufender App.

## 2026-11-09 · Plan-Assistent: Körperfigur, Geräte zuerst, kein Timer (Fassung 2026-11-09-4)

- **Muskeln über die Körperfigur:** Die Fokus-Frage nutzt dieselbe Auswahl wie die Filter im Katalog (Figur mit Zonen, Gruppen-Chips, Grob/Fein; `kkMuskelHTML`); gespeichert werden die Zonen (`a.zonen`), die Gruppen (`a.fokus`) leitet der Assistent daraus ab.
- **Geräte vor der Trainingsart und verpflichtend:** „Welche Geräte hast du?“ steht jetzt vor „Welche Trainingsart passt zu dir?“ und muss beantwortet werden („Keine Geräte“ ist eine eigene Wahl). Es kommen nur Übungen vor, die man damit ausführen kann: Geräte-Übungen brauchen ein gewähltes Gerät, Studio-Übungen (Bank, Rack, Maschine) ein Studio-Gerät (Multipresse, Kabelzug, Langhantel, Maschine), Körpergewicht geht immer, Stangenübungen nur mit Calisthenic-Park.
- **Timer ist als Bereich entfallen** (das ist etwas Individuelles). Cardio-Tage werden Run und/oder ein Cardio-Zirkel aus dem Workout-Bereich.
- Tests angepasst (Ohne Geräte, nur Kurzhantel, Ablauf mit Figur und Geräten).

## 2026-11-09 · Plan-Assistent: BLOC-Attribute, TrainingsBLOC je Trainingstag, Intensität als Frage (Fassung 2026-11-09-3)

- **Fragen mit den Attributen, die BLOC schon hat:** Ziele jetzt **Mehrfachwahl** (das erste ist das Hauptziel), Fokus als echte **Muskelgruppen** (Brust, Rücken, Schultern, Arme, Bauch, Core, Beine, Po; mehrere), **Trainingsart** wie im Katalog (Fitnessstudio · Calisthenic-Park · Körpergewicht, mehrere, mit den Katalog-Fotos), **Geräte** wie im Filter (Multipresse, Kabelzug, Langhantel, Kurzhantel, Maschine, Kettlebell, Widerstandsband, Sprungseil; mehrere, leer = alles) und **BLOC-Bereiche** (Workout, **Run**, Mobility & Stretch, Timer-Intervalle; mehrere, bei Run Einsteiger oder regelmäßig). Calisthenics und Run sind damit immer wählbar. Neue eigene Frage **Intensität: Anfänger · Leicht · Mittel · Schwer** (Vorgabe aus der Aktivität; Schwer nur ab 1–2× aktiv und nicht ab 65). Zwölf Fragen statt neun.
- **Ein TrainingsBLOC je Trainingstag:** Statt eines Plans mit Wochenplan entsteht für jeden Trainingstag ein ganz normaler, danach frei editierbarer TrainingsBLOC (Wochentag, Wochenzahl, BLOCs hinzufügen/entfernen/umordnen wie gewohnt) mit den Teilen Aufwärmen (vorhandenes Aufwärm-Workout oder bei Einschränkungen ein eigener gefilterter BLOC), Hauptteil (eigener BLOC mit Sätzen, aus den gewählten Trainingsarten und Geräten) bzw. Cardio-Zirkel (Timer) bzw. `run`. Zusammengehalten über `p.gruppe`; langes Drücken auf eine Karte: „Ganzen Plan aus dem Kalender nehmen / in den Kalender übertragen / Plan anpassen / Ganzen Plan löschen“ plus die gewohnten Aktionen für den einzelnen Tag.
- **Kein Dehnen mehr automatisch:** Dehnen ergänzt man bei Bedarf von Hand im TrainingsBLOC. Mobility & Stretch erscheint nur, wenn der Bereich gewählt ist, als eigener Mobility-Tag.
- **Hinweistext** über dem Plan ist eingeklappt („Hinweise zum Plan“, nur am ersten Tag).
- Tests angepasst (Einheitstest: Geräte, Calisthenics, kein Dehnen, Gruppe; Schnelltest: neuer Ablauf).

## 2026-11-09 · Plan-Assistent im Workout-Builder (Fassung 2026-11-09-1)

- **Trainingsplan erstellen lassen:** Neue Karte im Baukasten (neben „Überrasch mich“ und „Selber bauen“) und ein Knopf auf der Trainingsplan-Seite. Ein Fenster über der Seite stellt Frage für Frage (Ziel, Fokuszone, Aktivität, Trainingstage, Zeit, Ort/Equipment, Einschränkungen, Impact, anderer Sport, Laufen und Mobility nur je nach Ziel) und endet in einer Übersicht mit Vorschau, Schwierigkeit **Leicht / Mittel / Schwer** (Vorgabe aus der Aktivität) und aufklappbaren Extras (Alter, Planlänge 4/6/8 Wochen). Abbrechen (X) jederzeit, eine Antwort in der Übersicht antippen ändert sie.
- **Ergebnis:** eigene BLOCs je Trainingstag (Aufwärmen, Hauptteil mit Sätzen, Dehnen am Ende; Cardio-Zirkel mit Timer; Mobility-Tag), ein Trainingsplan mit Wochenplan, Hinweisen (Steigerung, Leichtwoche, Sicherheit, Quellenhinweis) und alle Termine im Kalender (Laufen als Run-Termin, anderer Sport als fester Termin „Sport“). Regeln: jede Gruppe möglichst 2× pro Woche, Einschränkungen und „gelenkschonend“ ersetzen Übungen, nach anderem Sport kein Beintag (Sporttag und Folgetag, zwei Tage danach kein reiner Unterkörper), ab 65 Gleichgewichtsübung. Auswahl nach Mehrgelenkübungen und vorhandenem Equipment.
- **Entfernen und Anpassen:** Langes Drücken auf die Plankarte: „Aus Kalender nehmen“ (sofort), „In Kalender übertragen“, „Plan anpassen“ (Assistent mit den gespeicherten Antworten, ersetzt die BLOCs und die Termine). Löschen nimmt BLOCs und Termine mit.
- Quellen und Regeln: `docs/PLAN-ASSISTENT.md`, Abschnitt „Quellen zum Plan-Assistenten“ in `quellen.html` (offen zugängliche Literatur, Recherche vom Recherche-Kollegen); Zahlen für Sätze, Pausen und Steigerung sind Festlegungen von BLOC.
- **Feinschliff nach Rückmeldung (Fassung 2026-11-09-2):** Regeln der Sportwissenschaftler-Session übernommen: Übungsanzahl nach Dauer (20/30/45/60 min = 4/5/7/9 Hauptübungen, bei langen Pausen eine weniger), Wiederholungen mindestens 8 (50–64) bzw. 10 (ab 65), „Schwer“ nur ab 1–2× aktiv und nicht ab 65, Sport-Pause auch am Vortag (bei Klettern, Kampfsport, Schwimmen stattdessen Zug und Schulter schonen), Schattenboxen gelenkschonend erlaubt, fünf Tage = 3 Kraft + 2 leichtere Tage, Laufeinstieg Woche für Woche im Kalender (1/2 × 8 bis 10/1 × 3), Leichtwochen im Kalender markiert (Woche 4, 6 bzw. 4 und 8; Sätze etwa 60 %), WHO-Zeile (Minuten, Krafttage) in der Vorschau. UX-Entwurf: segmentierte Fortschrittsleiste, Zurück-Pfeil im Kopf, „Mehrere möglich“, Hinweis bei gesperrtem Weiter, ruhigere Fragetexte, Ladezustand „Plan wird zusammengestellt …“, Bestätigung mit Wochenpunkten, „Wird nur auf deinem Gerät erstellt“, „Änderungen übernehmen“ beim Anpassen.
- Tests: Einheitstest (300 Kombinationen: keine Doppelten, Einschränkungen eingehalten, Wochenplan, Sport-Regel, Anlegen/Anpassen/Löschen), Schnelltest (Ablauf mit Abbrechen, Kalender, Menü).

## 2026-11-08 · Fortschritt: Mülltonne oben beim Ziehen, kleine Kacheln gerade nebeneinander (Fassung 2026-11-08-9)

- **Fortschritt:** Beim Ziehen einer Kachel erscheint oben in der Mitte eine Mülltonne (zusätzlich zur Fläche unten); Fallenlassen darauf entfernt die Kachel. Die kleinen Kacheln stehen gerade nebeneinander (der Versatz der rechten Spalte entfällt hier; auf Tools bleibt er) und sind mindestens quadratisch (174 px hoch, `layout-new.css`, `kachelZiehen` in `js/05-suche.js`).

## 2026-11-08 · Tools: alle Fotos mit gleicher Farbstärke (Fassung 2026-11-08-8)

- **Tools:** Jedes Foto bekommt einen eigenen Sättigungswert (`FOTO_SAT` in `js/05-suche.js`, gemessen an den kräftigsten Bildanteilen), damit das Rack-Foto des Trainingsplans mit den bunten Hantelscheiben nicht mehr herausfällt; ausgegeben über `--sat` in `layout-new.css`.

## 2026-11-08 · Tools: ohne Kopfzeile und ohne „Was ist was?“ (Fassung 2026-11-08-7)

- **Tools:** Die Zeile „Alle Tools · 7 Tools“ über den Kacheln und der Link „Was ist was?“ darunter sind entfernt; es stehen nur noch die Kacheln auf der Seite (`js/05-suche.js`).

## 2026-11-08 · Tools: Fotos wieder in Farbe, optisch angeglichen (Fassung 2026-11-08-6)

- **Tools:** Alle sieben Fotos sind wieder in Farbe, aber angeglichen: gleiche Sättigung (0,74), Kontrast und Helligkeit, über allen derselbe warme Farbstich (Orange nach Blau-Grau, `soft-light`) und derselbe weiche Verlauf unten für die Schrift. Die Schwarz-Weiß-Klasse `tk-sw` entfällt (`layout-new.css`, Ende; `js/05-suche.js`).

## 2026-11-08 · Tools: Schwarz-Weiß-Fotos kräftiger (Fassung 2026-11-08-5)

- **Tools:** Die Schwarz-Weiß-Fotos wirkten matt und wie deaktiviert; jetzt mehr Kontrast (1,28) und Helligkeit (1,12) und ein leichterer Verlauf nur unten für die Schrift (`layout-new.css`, Ende).

## 2026-11-08 · Tools: Fotos auf allen Kacheln, die übrigen in Schwarz-Weiß; Pfeil, Hinweis und Hell-Effekte raus (Fassung 2026-11-08-4)

- **Tools:** Alle Kacheln tragen wieder ein Foto; Workout-Builder und Trainingsplan in Farbe, Run, Mobility, Protein, Timer und Wissensaustausch in Schwarz-Weiß (`filter:grayscale`, Klasse `tk-sw`). Der Glas-Stil mit den Hell-Effekten (Verlauf, Lichtkante, Farbhauch, Schatten) ist wieder entfernt. Der Pfeil unten rechts auf dem Workout-Builder und der Hinweistext unter den Kacheln sind weg.

## 2026-11-08 · Fortschritt: gleich hohe Kacheln je Reihe, Tools Hell schöner und zweite Spalte tiefer (Fassung 2026-11-08-3)

- **Fortschritt:** Das Raster ist jetzt ein Gitter: Kacheln halber Breite stehen paarweise nebeneinander und sind je Reihe gleich hoch (kein Masonry mehr mit unterschiedlichen Höhen); die rechte Spalte sitzt 26 px tiefer, die nächste breite Kachel nach einer geraden Folge bekommt dafür Abstand (`fkKlassen` in `js/24-fortschritt.js`).
- **Tools:** Die zweite (rechte) Spalte sitzt jetzt 44 px tiefer. Im Hellmodus sind die Glas-Kacheln schöner: Verlauf, heller Rand mit Lichtkante, weicher Schatten, ein Hauch Farbe oben rechts (Run blau, Mobility grün, Protein gelb, Timer lila) und das Symbol in der Kachelfarbe; die Foto-Kacheln bekommen einen Schatten (`layout-new.css`, Ende).

## 2026-11-08 · Tools: Glas-Kacheln, Workout-Builder mit der Frau in Hell und Dunkel (Fassung 2026-11-08-2)

- **Tools:** Nur der Workout-Builder und der Trainingsplan tragen noch ein Foto. Run, Mobility & Stretch, Protein, Timer und Wissensaustausch sind halbdurchsichtiges Glas (Hell: weißes Glas mit dunkler Schrift, Dunkel: dunkles Glas mit weißer Schrift; Klasse `tk-glaskachel`). Der Workout-Builder zeigt im Dunkeln wie im Hellen die Kniebeuge-Frau (`neu-p-frau-kniebeuge.jpg`) statt des wechselnden Dunkel-Fotos.

## 2026-11-08 · Fortschritt frei zusammenstellbar, Trainingsplan unter Tools, neues Ladebild (Fassung 2026-11-08-1)

- **Fortschritt (neuer Reiter statt Path):** Fortschritt und Deep Dive stehen zusammen auf einer Seite aus einzelnen Auswertungs-Kacheln (`js/24-fortschritt.js`; Inhalte aus `statModule` in `js/12-uebung-statistik.js` und `ddModule` in `js/21-koerper.js`). Standard: **Tage am Stück**, **gehobenes Gewicht (kg)** und **Gewichte & Verläufe je Übung** (das frühere Logbuch). Unten „Weitere Auswertungen hinzufügen“ (Auswahlfenster mit allen 24 Auswertungen: Zahlen, Gewichte & Verläufe, Training, Bereiche, Muskeln). Versetztes Raster (Masonry): schmale Kacheln in zwei Spalten, breite über die ganze Breite. Kachel 0,5 s drücken und ziehen verschiebt sie; auf die Fläche „Hierher ziehen zum Entfernen“ gezogen oder nach dem Halten ohne Ziehen im Menü verschwindet sie. Auswahl und Reihenfolge in `settings.fortschrittKacheln`. Neu: Zahlen-Kacheln Tage am Stück (mit Rekord und den letzten 7 Tagen), gehobenes Gewicht (Summe kg × Wiederholungen aller gespeicherten Sätze, mit Säulen der letzten 8 Wochen), Trainingstage, Trainingszeit, Kilometer, Höhenmeter. Die Muskel-Kacheln zeigen immer die laufende Woche (Wochen-Blättern und der Umschalter Trainiert/Mit Plan entfallen).
- **Untere Leiste:** Heute · Tools · **Fortschritt** · Kalender (Path entfällt).
- **Trainingsplan (früher Path):** eigene Kachel unter Tools (Standard an dritter Stelle, nach Run), öffnet die Liste der Trainingspläne („Neuer TrainingsBLOC“); ohne Reiter, Zurück führt nach Tools. Gespeicherte Reihenfolgen ohne Trainingsplan bekommen ihn nach Run.
- **Tools:** 7 Kacheln (keine breite letzte mehr), alle Symbolfelder weiß mit dunklem Symbol, rechte Spalte etwas tiefer versetzt (26 px).
- **Ladebild (Android):** Meer-Hintergrund wie bei den Timern (geblurrt, abgedunkelt) mit „BLOC“ in Orange statt des Stoppuhr-Symbols auf dunklem Grund; alle `splash.png` neu erzeugt (Hoch, Quer, Dunkel).
- Tests angepasst (Fortschritt, Trainingsplan, Muskel-Kacheln).

## 2026-11-07 · Tools: Symbole oben rechts (Fassung 2026-11-07-7)

- **Tools:** Bei allen Kacheln (auch der großen) sitzt das Symbol jetzt oben rechts statt links (`layout-new.css`, Ende).

## 2026-11-07 · Tools: kürzere Untertitel auf den Kacheln (Fassung 2026-11-07-6)

- **Tools:** Run „GPS · Pace“, Mobility „Vorher & nachher“, Protein „Tagesziel“, Timer ohne Einträge „Intervalle“; nichts wird mehr abgeschnitten. Nur auf den Kacheln, die Texte der Seiten bleiben (`toolsSub…` in `texte.js`, `toolDaten` in `js/05-suche.js`).

## 2026-11-07 · Tools: zweites Suchfeld entfernt (Fassung 2026-11-07-5)

- **Tools:** Das Suchfeld unter der Kopfzeile ist weg; gesucht wird über das Lupen-Symbol oben rechts (`js/05-suche.js`).

## 2026-11-07 · Tools: Protein und Wissensaustausch mit weißem Symbolfeld (Fassung 2026-11-07-4)

- **Tools:** Das Symbolfeld von Protein-Tracker und Wissensaustausch ist weiß mit dunklem Symbol (`layout-new.css`, Ende).

## 2026-11-07 · Tools: Run blau, Timer lila, Symbole oben links (Fassung 2026-11-07-3)

- **Tools:** Das Symbol von Run ist blau, das von Timer lila (Workout orange und Mobility grün wie bisher). Bei allen Kacheln sitzt das Symbol oben links wie bei der großen, Titel und Pille unten; die breite Kachel ist dafür etwas höher (`layout-new.css`, Ende).

## 2026-11-07 · Tools-Kacheln freigestellt, Run beenden ohne zweite Frage (Fassung 2026-11-07-2)

- **Tools:** „Herzstück“-Marke raus. Bei den kleinen Kacheln liegt kein grauer Block mehr hinter allem: Symbol und Titel stehen frei auf dem Foto, nur die zweite Zeile (z. B. „2 Workouts · 2 Blöcke“) sitzt in einer grau umrandeten Pille (`layout-new.css`, Ende).
- **Run beenden:** „Beenden“ wird 1 Sekunde gehalten und speichert dann sofort; die Rückfrage „Lauf beenden? Der Lauf wird gespeichert“ entfällt (`js/16-lauf.js`). Schnelltest angepasst.

## 2026-11-07 · Tools als versetzte Fotokacheln mit Ziehen, neue Ausrüstung Sprungseil (Fassung 2026-11-07-1)

- **Tools neu gebaut (Entwurf „Variante 3“):** Die oberste Kachel steht groß (Standard: Workout-Builder mit Symbol, „Herzstück“, Zahlen als Pillen, rundem Pfeil), darunter zwei Spalten versetzter Fotokacheln mit Glas-Pille (weiße Schrift, dieselben Symbole und Farben wie bisher); bei ungerader Restzahl steht die letzte (Wissensaustausch) über die ganze Breite. Kopfzeile „Alle Tools · 6 Tools“. Nur die Kacheln wurden geändert, der Seitenhintergrund bleibt in Hell und Dunkel wie er war (`js/05-suche.js` `renderTraining`, `layout-new.css` am Ende, Klassen `.tk`).
- **Verschieben:** Kachel 0,5 s lang drücken, dann ziehen; die anderen rücken live nach, am Rand scrollt die Seite mit. Die Stelle bestimmt die Größe: wer ganz oben steht, ist die große Kachel. Reihenfolge in `settings.toolsReihe` (Standard: Workout, Run, Mobility, Protein, Timer, Fragen); alle sechs sind verschiebbar. Das frühere Sortier-Fenster mit Pfeilen entfällt auf Tools.
- **Sprungseil als Ausrüstung:** neuer Chip „Sprungseil“ im Filter (Baukasten, Übungen, Suche, Plan-Bau; auch bei eigenen Übungen wählbar), Ausrüstung `rope` (`EQUIPS`, `AUSR_IDS`, `EQUIP_ICON.rope`). Seilspringen gehört jetzt dazu, neu: Boxer-Skip, Seilspringen mit Kniehub, Double Unders (je mit Figur, Anleitung, Haltung). Trainingsart bleibt Körpergewicht.
- Schnelltest und Einheitstest auf acht Ausrüstungs-Chips und die neuen Tools-Kacheln angepasst.

## 2026-11-06 · Höhenmeter im Run, 5 Fatburner-Pläne, helleres Weiß, weißer Kopf (Fassung 2026-11-06-9)

- **Run: Höhenmeter.** Aufgezeichnet wird der Aufstieg (`runHoehe` in `js/16-lauf.js`): GPS-Höhe geglättet, erst ab 3 m Anstieg gezählt, Abstieg zählt nicht, nur wenn die Strecke wächst. Zu sehen live (eigene Kachel), in der Abschlusskarte, im Lauf-Detail und im Verlauf („↑ 42 m“); gespeichert als `hm` im Lauf (ohne Höhe vom Gerät fehlt das Feld). Bereinigung beim Einlesen in `streckenSauber`. Test mit simulierten Punkten: 30 m Anstieg ergaben 29 m.
- **5 Fatburner-Pläne** (Katalog, Ganzkörper; Entwurf und Prüfung: Sportwissenschaftler): Einstieg (leicht, Körpergewicht), Aufbau Kurzhantel und HIIT Körpergewicht (mittel), Kraft Park und Kraft Kurzhantel (schwer), je mit Zirkel-Takt und Infotext. `woSchw` erkennt jetzt auch Plan-IDs mit Nummer am Ende (`-schwer-1`).
- **Hell:** Hintergrund noch heller, fast weiß, weniger Creme. Auf Heute ist die Schrift im Kopf (Gruß, Datum, Untertitel) weiß auf dem Wellen-Foto, ohne Glanz (Textschatten und weißes Leuchten aus).
- **Play-Knopf ohne Plan:** statt „Keine Pläne im Kalender“ öffnet sich „Heute ist noch nichts geplant“ mit „Trainingsplan anlegen“ und „Im Kalender einplanen“.

## 2026-11-06 · Heller Hintergrund: weißer Stein, stark geblurrt (Fassung 2026-11-06-7)

- **Hell:** Hinter den Seiten liegt wieder das Pexels-Foto (`img/neu-hell-hintergrund.jpg`, Laura Paredis), aber nur der weiße Stein (unterer Ausschnitt, 240 %, ohne Himmel), mit 30 px stark geblurrt und warm-weißem Schleier: ein ruhiger, cremig weißer Grund. Das Meer-Foto im Hellen ist wieder raus. Der Foto-Kopf von Heute blendet länger aus (Maske ab 66 %), kein harter Rand. Bildnachweis in `quellen.html`.

## 2026-11-06 · Baukasten-Karte hell mit Calisthenics-Park am Meer (Fassung 2026-11-06-5)

- **Heute, Hellmodus:** Die Baukasten-Karte zeigt `neu-freiluft.jpg` (Calisthenics-Park am Meer) statt des Rack-Fotos mit den Gewichten. Dunkel bleibt wie es war (`layout-new.css`).

## 2026-11-06 · Heller Hintergrund wie im Dunkel, weich und cremig; „Howdy“ raus (Fassung 2026-11-06-4)

- **Hell:** Hinter allen Seiten liegt wie im Dunkel das Meer-Foto geblurrt, hier stark verwischt (30 px), aufgehellt und satter, darüber ein warmer, cremiger Schleier statt Weiß (`layout-new.css`, am Ende, `:not([data-glas])`). Der Foto-Kopf von Heute blendet unten weich in diesen Grund aus (Maske wie im Dunkel), keine harte Kante mehr. Karten bleiben weiß; Run-Aufnahme, Timer und Satz-Training behalten ihr dunkles Foto.
- **Verworfen:** weißer Schleier über dem Meer; Pexels-Foto (weißer Stein, Laura Paredis) - die Datei `img/neu-hell-hintergrund.jpg` liegt noch im Ordner, wird aber nicht mehr geladen.
- **Begrüßung:** „Howdy“ ist aus der englischen Tagesbegrüßung entfernt (jetzt „Hey | Hi there | Hello“).

## 2026-11-04 · Teilen als Datei für Trainingsplan, BLOC und eigene Übung; Seile und Bänder in den Figuren (Fassung 2026-11-04-1)

- **Teilen als Datei:** Ein TrainingsBLOC (Trainingsplan, Teilen im Menü nach langem Drücken), ein BLOC (Plan mit Sätzen) und eine selbst angelegte Übung gehen jetzt wie ein Workout als Datei über das Teilen-Menü (`bloc-trainingsplan-….json`, `bloc-plan-….json`, `bloc-uebung-….json`), die Nachricht liegt dabei (bei Plänen mit der Liste der Übungen). Vorher schickte der TrainingsBLOC nur Text. Im Browser teilt das System die Datei, sonst lädt sie herunter.
- **Öffnen:** Einstellungen, Daten, „Workout- oder Plan-Datei öffnen“ erkennt die Art selbst und fragt vor dem Anlegen („Als BLOC / TrainingsBLOC / eigene Übung hinzufügen“). Ein TrainingsBLOC bringt seine eigenen Workouts und BLOCs mit, Katalog-Workouts bleiben Verweise. Ein BLOC trägt Übungen, Art (Sätze/Timer), Pause und je Übung die Ziele (Sätze, Wiederholungen, Pause, Einheit, Timer), aber keine Gewichte und keinen Verlauf; eigene Übungen darin werden mit angelegt. Vorhandene Werte des Empfängers werden nicht überschrieben. Alles wird beim Einlesen geprüft (`customSauber`, `planAusShare`); Timer-Workouts (tw:) gehen in einem TrainingsBLOC nicht mit.
- **Figuren:** Alle Kabelzug-Übungen (rund 60) zeigen jetzt das Seil von der Umlenkrolle zum Griff bzw. Fuß, in der Animation immer gerade gespannt (Klasse `gk`, `KABEL` in `daten.js`, Verarbeitung in `bandSplit` und `illuDraw`). Starre Seillinien, die nur in einer Pose stimmten, sind ersetzt; Pallof-Press hat einen Kabelturm. Bänder: Seitschritt (Band über den Knien) und Kreuzheben (Band unter dem Fuß) laufen mit den Gliedern mit, Außenrotation mit Band hat jetzt ein Band an der Tür.
- Schnelltest: 1 Punkt war schon vorher rot (Filterkarte bleibt beim Mehrfachwählen offen), sonst grün.

## 2026-11-03 · Baukasten-Karte hell mit Rack-Foto (Fassung 2026-11-03-9)

- **Heute, Hellmodus:** Die Baukasten-Karte zeigt `neu-h-rack.jpg`, eng auf die bunten Gewichte zugeschnitten (vergrößert, Scheiben rechts neben dem Text). Dunkel bleibt das bisherige Foto (`layout-new.css`).

## 2026-11-03 · Datenschutzerklärung und README nachgezogen (Fassung 2026-11-03-8)

- **privacy.html (de/en, Stand 3. November 2026):** Android-App (nichts nachgeladen, nichts gesendet), Workout als Datei teilen und öffnen, kurzer Zwischenspeicher mit Löschung nach einer Stunde, Standort als Vordergrunddienst mit Benachrichtigung über die Standortdienste des Geräts, Erlaubnis für Benachrichtigungen und Vibration.
- **README:** Abschnitte Einlesen, Teilen, Content-Security-Policy und Android-Härtung ergänzt. Anbieterangaben-Entwurf datiert; ein Impressum steht weiterhin aus (braucht Name und Anschrift).

## 2026-11-03 · Workouts als Datei teilen und öffnen (Fassung 2026-11-03-6)

- **Teilen in der App:** Ein Workout geht jetzt als Datei (`bloc-workout-….json`) über das Teilen-Menü hinaus, Nachricht mit Link liegt dabei. Das Ziel kann Mail, Messenger, OneDrive oder SharePoint sein.
- **Öffnen:** Einstellungen, Daten, „Workout-Datei öffnen“. Die Dateiauswahl des Handys zeigt auch OneDrive/SharePoint, wenn die Apps installiert sind. Gelesen wird nur der Code aus der Datei (oder ein Teilen-Link in einer Textdatei); die Prüfung ist dieselbe wie beim Link. Es gibt weiter keinen Eingang von außen in die App.

## 2026-11-03 · Sicherheitsprüfung, Lücken geschlossen (Fassung 2026-11-03-5)

- **Befund:** Über die Hülle kommt niemand ans Handy (keine Deep Links, keine fremden Skripte, keine Schlüssel, kein Netzwerkzugriff im Code). Die einzige echte Lücke war in der Web-Schicht: Kennungen aus einer fremden Sicherungsdatei oder einem Teilen-Link landeten ungeprüft in der Oberfläche (HTML-Einschleusung).
- **Eingelesene Daten:** Beim Import und Laden werden Kennungen auf Buchstaben, Ziffern und `_ : . -` beschränkt, Laufstrecken bleiben reine Zahlenpaare, `__proto__` wird entfernt. Teilen-Links mit auffälligen Übungs-Kennungen werden ignoriert.
- **Content-Security-Policy:** In der App lädt und sendet nichts nach außen (nur lokale Quellen). In der Web-Version zusätzlich ohne Inline-Skripte.
- **Android:** Der Standort-Dienst des GPS-Plugins ist nicht mehr für fremde Apps erreichbar; das WebView-Debugging ist ausgeschaltet; alte Sicherungs- und GPX-Dateien im App-Cache werden beim Start (nach einer Stunde) gelöscht.
- **Nicht geändert:** Die installierte Debug-APK bleibt debuggable (nur ein Release-Build mit eigener Signatur ändert das); `useLegacyBridge` und die INTERNET-Berechtigung bleiben, weil sie ohne Gerätetest nicht angefasst werden.

## 2026-11-03 · Trizepsdrücken liegend mit schrägem Oberarm (Fassung 2026-11-03-4)

- **Figur:** Der Oberarm steht schräg über der Brust, so ist die Streckung vollständig möglich. Start gebeugt, Ende gestreckt gegen den Zug. Der Text nennt die Oberarme „schräg über der Brust“.

## 2026-11-03 · Neue Übung Trizepsdrücken liegend, drei liegende Kabelübungen fachlich geprüft (Fassung 2026-11-03-3)

- **Neu:** „Trizepsdrücken liegend (Kabelzug)“ mit dem alten Foto und der alten Bewegung (Turm am Kopfende, Oberarme am Oberkörper). Start gebeugt, Ende gestreckt gegen den Zug.
- **Texte nach Fachprüfung:** Der Bizepscurl liegend nennt Füße zum Turm und als Hilfsmuskel Oberarmmuskel/Unterarme. Der alte Trizepsstrecken-Eintrag heißt jetzt „Stirndrücken liegend (Kabelzug)“ (Oberarme senkrecht, Hilfsmuskel Breiter Rückenmuskel), damit er sich vom Trizepsdrücken unterscheidet. Die id bleibt.

## 2026-11-03 · Kabel-Curl liegend als echte Bizepsübung (Fassung 2026-11-03-2)

- **Korrektur:** Die Figur und das Foto zeigten das Kabel am Kopfende. Die Hand wanderte vom Turm weg, das ist die Bewegung der Trizepsstreckung und nicht des Curls. Die Figur ist neu: Kabelturm am Fußende (tiefe Rolle), Ellbogen bleiben am Körper, die Hand geht vom Oberschenkel zur Schulter. Das passt zur Beschreibung der Übung.
- **Foto entfernt:** Das Foto mit dem Turm am Kopfende passte nicht zum Bizepscurl und ist raus. Es gibt dafür vorerst nur die bewegte Figur.

## 2026-11-03 · Neue Bilder, zwei Übungen gelöscht, Kabel-Curl neu (Fassung 2026-11-03-1)

- **Gelöscht:** Schulterblatt-Setzen (Bild zeigte Überkopfdrücken) und Serratus-Punch (Bild zeigte hochgestellte Beine statt Armstoß). Sie sind aus Katalog, Figuren, dem Plan „Schultern Einstieg (Körpergewicht)“ und der Zuordnungstabelle entfernt.
- **Bilder:** Acht neue Bilder von zwei Posen sind freigestellt in der App: Bizepscurl liegend (Kabelzug), W-Heben in Bauchlage, Kreuzheben (Band), Außenrotation (Band), Seitbeugen (Kurzhantel), Sissy Squat, Curtsy Lunge und Donkey Calf Raise (ersetzen die bisherigen). Front Lever (Tuck) halten ist nicht aufgenommen: die Figur hängt kopfüber eingerollt statt waagerecht.
- **Figur:** Der liegende Kabel-Curl ist nach dem neuen Bild neu gezeichnet: Kabelturm am Kopfende, Umlenkrolle, Kabel bis zur Hand, zwei Posen.

## 2026-11-02 · Figuren mit nur einem Bild wieder bewegt (Fassung 2026-11-02-9)

- **Figuren:** Bei den 24 Übungen, bei denen nur ein Bild reicht (zum Beispiel Butt Kicks, Walking Lunge mit Kurzhanteln, Shrugs, Reverse Plank, Dehnübungen), stand die Figur still, weil nur eine Pose gezeichnet war. Jede hat jetzt eine zweite Pose und bewegt sich wieder; die erste Pose bleibt wie im Bild.
- **Bild:** Donkey Calf Raise: die Waden sind jetzt schwarz wie der Rest, nur die Schuhe bleiben orange (Bild und Vorschaubild).

## 2026-11-02 · Kürzere Texte, Butterfly reverse, Curtsy Lunge bewegt (Fassung 2026-11-02-8)

- **Texte:** Hinweis- und Erklärtexte der Oberfläche (76 Schlüssel, Deutsch und Englisch) sind auf höchstens zwei Zeilen gekürzt und einheitlich formuliert („Wdh.“, kurze Sätze, Fachhinweise nur noch als Kern).
- **Wissensaustausch:** Der Hinweis über „Trainingsmythen“ ist entfernt, der Hinweis oben („keine medizinische Beratung“) ist deutlich kürzer.
- **Name:** Die Maschinen-Übung heißt wieder **Butterfly reverse** (statt „Reverse Fly (Maschine)“).
- **Figur:** Curtsy Lunge hat wieder zwei Posen (Stand und Ausfallschritt über Kreuz), die Figur bewegt sich.

## 2026-11-02 · 210 Strichfiguren nach den neuen Bildern (Fassung 2026-11-02-7)

- **Figuren:** Die bewegten Figuren von 210 neuen Übungen sind nach den neuen Übungsbildern neu gezeichnet: gleiche Ansicht (von vorn oder von der Seite), Körper-, Arm- und Beinstellung wie im Bild, Geräte als orange Striche. Wo ein Bild reicht (Pose doppelt oder nur eine aussagekräftig), zeigt die Figur nur diese eine Pose. Die sieben Übungen, deren Bild neu gemacht werden muss, und die 54 Übungen ohne Bild behalten die alte Figur.
- **Test:** Der Schnelltest läuft bis auf die schon vorher offene Prüfung der Filterkarte durch (erwartet drei statt vier Filter-Schritte).

## 2026-11-02 · Logbuch mit Verlauf über die Zeit (Fassung 2026-11-02-6)

- **Logbuch:** Über den Kacheln steht jetzt ein Verlauf wie im Fortschritt: je Woche, Monat oder Jahr das schwerste Arbeitsgewicht, die Wiederholungen oder das Volumen. Er gilt für die gewählte Rubrik (oder alle Übungen) und zählt alle gespeicherten Einheiten, nicht nur Übungen mit mindestens zwei.

## 2026-11-02 · 88 weitere Übungsbilder und Kreuzheben von vorn (Fassung 2026-11-02-4)

- **Bilder:** Auch die als „okay“ bewerteten Bilder sind jetzt in der App (88 weitere, zusammen 210 neue Übungsbilder). Wo eine Pose doppelt ist oder nur eine aussagekräftig, steht nur diese eine im Bild (zum Beispiel Curtsy Lunge, Butt Kicks, Kettlebell Figure 8, Hängen aktiv, Froschstand).
- **Strichfiguren:** Sumo-Kreuzheben und Kreuzheben (Trap-Bar) sind neu gezeichnet, jetzt von vorn mit Stange und Scheiben als orange Striche; die Trap-Bar ist als Sechskant-Rahmen angedeutet.

## 2026-11-02 · 122 neue Übungsbilder (Fassung 2026-11-02-3)

- **Bilder:** 122 der neuen Übungen haben jetzt ein Bild (Umschalter Figur | Bild im Info-Fenster), freigestellt auf 384 × 384 mit weißer Kontur und angeglichenem Orange. Aufgenommen sind die Bilder, die der Sportwissenschaftler mit „gut“ bewertet hat, dazu das sitzende einbeinige Wadenheben (Fassung ausgewählt). Wo ein Bild reicht (Pose doppelt oder nur eine passt: Schulterheben mit Langhantel, sitzendes einbeiniges Wadenheben), steht nur eine Pose im Bild. Alle anderen neuen Übungen behalten vorerst nur die Strichfigur.

## 2026-11-02 · Deep Dive auch ohne Training sichtbar (Fassung 2026-11-02-2)

- **Deep Dive:** „Wie oft pro Muskelgruppe“, „Balance“ und „Anteil der Muskelgruppen“ stehen jetzt auch dann da, wenn noch nichts trainiert oder geplant ist (leere Balken und Figur). So sieht man gleich, was die Seite zeigt, und bekommt Lust loszulegen.

## 2026-11-02 · Logbuch im Deep Dive (Fassung 2026-11-02-1)

- **Logbuch:** „Fortschritt je Übung“ heißt jetzt Logbuch und wandert aus dem Fortschritt in Path › Deep Dive (unter die Häufigkeit der Muskelgruppen), zugeklappt. Oben Rubrik-Chips (Alle, Brust, Rücken … wie im Übungskatalog, mit Anzahl), darunter die Übungen als Kacheln mit der bewegten Figur, Bestwert erste → jetzt und Steigerung. Ein Tipp auf die Kachel öffnet die Auswertung, „Schließen“ führt zurück zu den Kacheln (ein Schritt).
- **Tests:** Der Statistik-Test prüft Kacheln statt Zeilen.

## 2026-11-01 · Trainingspläne mit mehr neuen Übungen (Fassung 2026-11-01-4)

- **Pläne:** 29 der 53 Trainingspläne enthalten jetzt mehr der neuen Übungen (knapp die Hälfte aller Übungsplätze). Reihenfolge, Level-Passung und Burpee-Finisher bleiben. Rucksack-Rudern kommt nicht vor.

## 2026-11-01 · 53 Trainingspläne (Fassung 2026-11-01-3)

- **Pläne:** 53 neue fertige Workouts im Workoutkatalog, je Bereich (Fitnessstudio, Calisthenic-Park, Körpergewicht), Schwierigkeit (leicht, mittel, schwer) und Körpergruppe (Brust, Rücken, Schultern, Arme, Beine, Core, Ganzkörper), in sinnvoller Reihenfolge mit Pause und Hinweis zu Sätzen, Häufigkeit und Steigerung (Fachprüfung: Sportwissenschaftler). Mittel- und Schwer-Pläne enden mit einem Burpee-Finisher. Die neuen Übungen kommen gezielt vor. Es fehlen bewusst Calisthenic-Beine, Calisthenic-Schultern mittel, Körpergewicht-Rücken schwer und einzelne dünn besetzte Kombinationen.
- **Schwierigkeit:** Bankdrücken, Überkopfdrücken und enges Bankdrücken zählen jetzt als schwer.
- **Tests:** Der Beinfilter im Studio-Katalog zeigt jetzt mehr Programme (Grenze von 15 auf 40). Der Satz-Training-Test braucht eine sichtbare Vorschau, sonst scheitert er.

## 2026-11-01 · Körperkarte der neuen Übungen nach Fachprüfung (Fassung 2026-11-01-2)

- **Muskeln:** Hauptmuskel und Hilfsmuskeln der 271 neuen Übungen nach Prüfung des Sportwissenschaftlers korrigiert: Kniebeugen und Ausfallschritte mit Gesäß als Hauptmuskel, Pressen mit Schultern und Trizeps, Hammer- und Reverse-Curls mit Unterarmen, Doppelzählungen und falsche Gegenspieler bei Hilfsmuskeln entfernt, Innenrotation vordere Schulter statt hintere.
- **Körperkarte:** Star Jumps zählen wie Jumping Jacks zur seitlichen Schulter.

## 2026-11-01 · 271 neue Übungen und Schwierigkeitsfilter (Fassung 2026-11-01-1)

- **Übungen:** 271 neue Übungen (jetzt 600), alle mit eigener Figur aus zwei Posen, Anleitung in drei Schritten (DE/EN), Muskeln, Hinweis und Gerät. Einsortiert nach Trainingsart (Fitnessstudio, Calisthenic-Park, Körpergewicht) und Bereich; Dehnen und Mobilität unter Stretch, Springen und Ausdauer unter Ausdauer. 25 ähnliche Varianten (z. B. SZ-Stange, Defizit, versetzte Hände) haben eine eigene Figur; reine Doubletten und riskante Übungen (Levers, Olympisches Heben, Tiefsprung u. a.) sind bewusst nicht dabei.
- **Namen:** einheitliches Schema (deutsch, Gerät in Klammern am Ende, z. B. „Kniebeuge (Langhantel)“); 129 vorhandene Übungen umbenannt, die alten Namen bleiben als Suchbegriffe erhalten, die IDs bleiben gleich.
- **Schwierigkeit:** Jede Übung ist leicht, mittel oder schwer (`EX_LEVEL`, nach Prüfung durch den Sportwissenschaftler). Neuer Filter-Schritt „Schwierigkeit“ mit Mehrfachwahl im Übungskatalog, in der Suche, im Plan-Bau und in der Auswahl beim Workout-Bau.
- **Band:** acht neue Bandübungen mit Befestigung (`BAND_ANKER`), jetzt 47.
- **Tests:** Schnelltest erwartet vier Filter-Schritte, 47 Bandübungen und die neuen Namen; der Kalender-Test „anderer Monat“ hängt vom Datum ab (am 1. des Monats ist „heute“ noch im Vormonat sichtbar) und ist unabhängig davon.

## 2026-10-31 · Sieben neue Übungsbilder (Fassung 2026-10-31-6)

- **Bilder:** Neu aus den Blättern: 185 Commando Pull-Up, 255 Wechselndes Kabelrudern, 283 Konzentrationscurl im Stand, 286 Einarmiges Trizepsdrücken am Kabel, 314 Scheibenklemme, 025 Floor Press; 007 Jump Lunges neu mit drei Posen. Damit haben alle 329 Übungen ein Bild.
- **Test:** „Ohne Bild kein Umschalter“ stellt den Fall nach (entfernt kurz den Eintrag in `EX_FOTO`), weil keine Übung mehr ohne Bild ist.

## 2026-10-31 · Info-Karte der Suche mit „Training“-Block (Fassung 2026-10-31-5)

- **Suche:** In der Info-Karte steht statt des großen Play-Knopfs ein einklappbarer Block **Training**: Satz für Satz | Mit Timer wählen, darunter **Einstellen & starten**. Der Knopf öffnet die Studio-Seite mit allen Einstellungen (Gewicht, Wiederholungen, Pause bzw. Runden, Arbeit, Pause), auch bei Übungen ohne Gewicht. Standard: eingeklappt, die Wahl merkt sich die App (`settings.infoStartAuf`).
- **Suche, Filter:** Die Trainingsart-Karten haben dieselben Rahmenfarben wie im Baukasten (Fitnessstudio rot, Calisthenic-Park blau, Körpergewicht gelb).

## 2026-10-31 · Suche öffnet erst die Info-Karte (Fassung 2026-10-31-4)

- **Suche:** Antippen einer Übung (auch Studio-Kacheln) öffnet zuerst die Info-Karte; dort steht oben der Knopf **Übung starten**. Die kleinen ▶ auf den Kacheln entfallen in der Suche. „Zurück“ aus Timer oder Studio-Seite führt wieder zur Suche (Navigations-Stack). Im dunklen Thema haben Studio-Kacheln in der Suche denselben Rahmen (rot) wie die anderen Bereiche.
- **Suche, Kacheln:** Alle Übungen erscheinen als dieselben Kacheln wie im Workout-Baukasten (Rahmen und Farbe nach Trainingsart: Fitnessstudio rot, Calisthenic-Park blau, Körpergewicht gelb, Mobility grün); vorher hatten Studio-Übungen eine eigene Kachel ohne Rahmen.
- **Studio-Seite:** Figur | Bild wie in der Info-Karte; der Bereich **Sätze eintragen** (Satz für Satz / Timer, kg, Wdh., Pause) lässt sich einklappen, die Wahl merkt sich die App (`settings.stEintragZu`).
- **Tuck Jumps:** Strichfigur-Animation neu: alle Posen mit zwei Beinen und zwei Armen (vorher hing ein Phantom-Glied mit), in der Tuck-Pose Fäuste vor der Brust statt Hände am Knie.
- **Bilder:** Box Step-ups (letzte Figur) und Sprint auf der Stelle (rechte Figur) entfernt; Floor Press ohne Bild, bis ein neues vorliegt.

## 2026-10-31 · Katalog-Suche nach Kategorien, Bilder gekürzt (Fassung 2026-10-31-3)

- **Suche:** Im Übungs- und im Workoutkatalog gibt es unter den Kategorien dieselben Kategorie-Chips wie beim Bauen eines BLOCs (Alle · Cardio · Gewicht · Bodyweight · Rücken · Beine · Bauch / Core · Arme · Calisthenics · Dehnen). Ohne Suchwort und ohne einzelne Kategorie stehen die Treffer unter Zwischenüberschriften je Kategorie.
- **Bilder:** Skater Jumps und Jump Lunges zeigen nur noch die zwei gewünschten Posen (die beiden anderen sind entfernt, neu zugeschnitten auf 384 × 384).

## 2026-10-31 · Bilder als Umschalter, Suche mit Filterkarte (Fassung 2026-10-31-2)

- **Info-Fenster:** Statt der kleinen Kachel gibt es einen Umschalter **Figur | Bild** über der Bühne. Das Bild ersetzt die Strichfigur in voller Breite, die Wahl merkt sich die App (`settings.infoBild`). Die Karte hinter dem Bild folgt dem Thema (dunkel im Dark Mode, weiß im Light Mode), die Bilder selbst sind transparent. Tippen auf das Bild zeigt es größer. Ohne Bild gibt es keinen Umschalter.
- **Suche:** Das Foto oben entfällt. Oben die Kategorien (Alle · **Übungskatalog** · **Workoutkatalog** · Timer · Bereiche · Erstellen), darunter dieselbe Filterkarte wie beim Bauen eines Workouts (Trainingsart als Fotokarten, Ausrüstung, Muskel mit Chips und Körperfigur), darunter das Suchfeld. Die Filter der Suche haben einen eigenen Speicher und verstellen den Workout-Filter nicht. Der Knopf der Karte zeigt „n Treffer anzeigen“. Der Muskel-Filter gilt jetzt auch für Workouts (mindestens eine passende Übung).
- Tests: Schnelltest an die neue Suche angepasst, neuer Test für den Umschalter Figur | Bild.

## 2026-10-31 · Übungsbilder in der Übungs-Info (Fassung 2026-10-31-1)

- **Neu:** 324 Übungsbilder (`img/ex/<id>.webp`, Vorschau `img/ex/t/<id>.webp`, Liste in `fotos.js`). Nur im Info-Fenster einer Übung: kleine Kachel „Bild“ unten rechts an der Strichfigur, Tippen zeigt das Bild groß (Tippen oder Escape schließt). Bibliothek, Karten und Timer zeigen weiter nur die Strichfigur.
- Ohne Bild (aussortiert, später neu): Commando Pull-Up, Wechselndes Kabelrudern, Konzentrationscurl im Stand, Einarmiges Trizepsdrücken am Kabel, Scheibenklemme. Dort bleibt es bei der Strichfigur.
- Bilder laden erst beim Öffnen (`loading="lazy"`), kein Vorab-Cache; die App wächst um etwa 15 MB.
- Bilder liegen sortiert und umgefärbt (Geräte und Schuhe orange) in OneDrive `Bilder-Sortiert`; Stilbeschreibung dort in `STIL-BESCHREIBUNG.md`.

## 2026-10-30 · Figuren nachgeschärft nach der Figuren-Prüfliste (Fassung 2026-10-30-9)

- **Fachlich korrigiert** (Prüfung durch Sportwissenschaft und UX): Swimmers gegengleich, Bicycle Crunches (Ellbogen zum Knie, Hände am Kopf), Aufrechtes Rudern (Ellbogen höchstens Schulterhöhe), Copenhagen Plank (Knie auf der Bank), Tate Press (richtige Armlängen), Prone T-Raise (Arm nur wenige cm angehoben), Rotary Torso (Drehung statt Neigung, Pfeil).
- **Proportionen**: Bear Plank Rockback, Kabel-Crunch (2. Pose), Plank Toe Touch (Pike, Hand am Schienbein), Holzhacker (lange Arme) mit echten Segmentlängen; Seilknoten größer und quer zum Seil.
- **Zweite Ansichten**: entfernt bei Prone T/Y (von oben wirkte es wie eine stehende Person; stattdessen der Buchstabe T bzw. Y im Bild), Side Jackknives, Muschel mit Band, Kurzhantel-Bankdrücken, Around the World und Cross-Body-Hammercurl (waren Kopien oder zeigten nichts Eigenes). Neu gezeichnet: Hammercurl (Hantel als Scheibe), Face Pull, Aufrechtes Rudern und Kabelrudern weit (Stange wandert mit den Händen), Pallof Press (Kabel mit Pfeil).
- **Plank Shoulder Taps**: die Hand tippt die Schulter; eine Kugel auf dem Kreuzbein zeigt das ruhige Becken.
- Texte: Swimmers (kein Hohlkreuz), Plank Shoulder Taps (Becken waagerecht), Side Jackknives (Arme gestreckt über dem Kopf), Aufrechtes Rudern (Fehlerhinweis).
- Offen: Around the World beschreibt eine Hantel, das Original nimmt zwei (fachliche Entscheidung nötig). Alle neuen Posen nur im Browser geprüft, nicht auf dem Gerät.

## 2026-10-30 · Ruhigere Karten, Lauf-Auto-Pause robuster (Fassung 2026-10-30-8)

- **Lauf**: Auto-Pause greift erst nach **10 s** Stillstand (vorher 5 s: langsames Gehen und schwaches GPS lösten sie fälschlich aus). Das Gerät-Tempo ab 0,6 m/s zählt jetzt schon als Bewegung. **Weiter geht es** nach drei Tempo-Meldungen ≥ 0,6 m/s hintereinander (oder einer ≥ 1 m/s), unabhängig von der Ortsgenauigkeit; vorher blieb die Pause stehen, wenn die Position gerade schlechter als 35 m war oder man so langsam ging, dass die 8 m Abstand lange dauerten. Im abgedunkelten Lauf steht bei Pause jetzt „Auto-Pause“ bzw. „Pausiert“ unter dem Tempo. **Nicht am Gerät geprüft.**
- **Einzeiler**: Untertitel unter den Überschriften sind nur noch eine Zeile (Baukasten-Karten, Tools-Kacheln, Mobility-Baukasten; sonst mit „…“ gekürzt). Texte entsprechend gekürzt (Deutsch und Englisch).
- **Wissensaustausch**: der lange Hinweis „keine medizinische Beratung“ ist eingeklappt (eine Zeile, antippen zeigt den Text).
- **Tools**: das Foto steht rechts (eigene Fläche, 66 % der Kachel), links läuft es weich in die Kartenfarbe aus; Symbol und Text stehen ruhig davor. Kniebeuge-Foto zeigt jetzt auch den Kopf.
- **App-Symbol** (Startbildschirm) etwas kleiner: Zeichen im adaptiven Symbol von 78 % auf 68 %, im runden/alten Symbol auf 76 % (`assets/icon-foreground.svg`, `assets/icon-only.svg`, neu erzeugt mit `npx capacitor-assets generate --android`; die erzeugten Android-XML-Dateien bleiben wie vorher). Web-Symbol unverändert.

## 2026-10-29 · Baukasten: Trainingsart statt Ort, Core, neue Übungen; Lauf bei dunklem Display (Fassung 2026-10-30-7)

- **Baukasten ohne Ort**: Fitnessstudio · Freiluft entfällt in Baukasten, Plan-Bau, Übungskatalog und Überrasch-mich-Fenster (auch der Workoutkatalog: dort zählt ein Workout, wenn mindestens zwei Drittel seiner Übungen zur gewählten Trainingsart passen). Im Filter stehen jetzt **1 Trainingsart** (Fitnessstudio, Calisthenic-Park, Körpergewicht; drei Fotokarten, Mehrfachwahl, Körpergewicht in Gelb), **2 Ausrüstung** (Smith, Kabelzug, Langhantel, Kurzhantel, Maschine, dazu Kettlebell und Widerstandsband) und **3 Muskel**. Alte Filter-Einstellungen werden übernommen (`stArten`/`stGeraete` → `stTrain`/`stAusr`, altes „Überrasch mich“ mit Ort → Trainingsart).
- **Baukasten-Seite ohne „Wie willst du trainieren?“**: Satz für Satz oder mit Timer wird erst auf der Plan-Seite (nach „Weiter: Sätze, Gewicht & Zeiten“) gewählt; ohne Wahl laufen Pläne mit Gewichtsübungen Satz für Satz, reine Körpergewichts-Pläne mit Timer. Je Übung im Plan **Wiederholungen oder Zeit** (mit Sätzen); Übungen mit Gerät zusätzlich mit Gewicht. Satz für Satz mit Zeit trägt Sekunden ein. Die Übungskarte selbst loggt weiter Wiederholungen.
- **Path**: Timer-Workouts (Tools › Timer) lassen sich unter „Hinzufügen › Workout › BLOCs“ in einen TrainingsBLOC einfügen (laufen mit „Los geht’s“ und im Kalender).
- Suche steht unter dem Filter. Muskel-Chip „Bauch“ = Bauchmitte, schräge Bauchmuskeln gehören zu Core.
- **Zweite Ansichten**: Tate Press nur von vorn; Kurzhantel-Bankdrücken, Face Pull und Upright Row zusätzlich von vorn, Prone T-/Y-Raise zusätzlich von oben (Form T bzw. Y).
- **Kabelzug mit Seil**: Holzhacker und Cable Crunch zeigen Rolle, Zugseil und Seilknoten. Weitere Ansichten: Pallof Press von vorn, Pullover im Halbkreis von oben, Hammer Curl von vorn; Rotary Torso neu gezeichnet (Hände am Polster, keine gekreuzten Arme).
- **Suche**: gleiche Filter wie im Workout-Bereich (Trainingsart, Ausrüstung) statt Ort und alter Art; die Wahl gilt nur für die Suche und verstellt den Workout-Filter nicht.
- **Bicycle Crunches** testweise nach Vorschlag neu gezeichnet: Knie höher, der diagonale Arm führt zum angezogenen Knie.
- **Geräte in den Figuren** (Bank, Stange, Hantel, Kabel, Rolle) sind jetzt in BLOC-Orange (im Timer weiter in Schriftfarbe). Copenhagen Plank nach Foto neu gezeichnet.
- Copenhagen Plank und Side Jackknives mit dickerem Körper gezeichnet (Seitenlage erkennbar); beim Copenhagen Plank steht der Stützarm gestreckt mit Gelenkkreis.
- Side Jackknives: Arm gestreckt (kein Knick), zusätzlich Ansicht von oben mit der seitlichen Beuge.
- Zweite Ansichten: Muschel mit Band (von oben), Rudern mit weitem Griff (von vorn). Swimmers und Plank Shoulder Taps von oben verworfen (wirken wie stehende Personen).
- **Zuordnung**: eine Trainingsart je Übung aus der Ausrüstung (Gerät, Hantel, Kettlebell, Band = Fitnessstudio; Stange/Barren = Calisthenic-Park; nichts = Körpergewicht). Sieben Übungen ohne Gewichte (Crunch-Varianten, Judo Flip, erhöhte Liegestütze) standen fälschlich im Fitnessstudio. Dadurch kommt bei „Überrasch mich“ mit Körpergewicht + Bauch keine Bauchmaschine mehr. Übungen mit Widerstandsband zählen im Filter zusätzlich zum Calisthenic-Park. Rahmenfarben der Kacheln: Fitnessstudio rot, Calisthenic-Park blau, Körpergewicht gelb. Liste aller Übungen: `docs/UEBUNGEN-ZUORDNUNG.md`.
- **Muskelgruppen getrennt** (Filter, Bereiche im Katalog, Auswertung, Regler): Bauch · Core (die frühere Gruppe „Bauch & Rumpf“, jetzt für Mischübungen wie Plank mit Schultern; als Zone zusätzlich unterer Rücken und Hüfte) · Beine · Po getrennt, dazu wie bisher Brust, Rücken, Schultern, Arme.
- **Entfernt** (auf Wunsch): Battle Ropes (10 Übungen, zwei Workouts), Bauchroller, Unterarm-Roller.
- **Übungen**: neu Bear Plank Rockback Push-up und Plank Toe Touch (Körpergewicht); Tate Press mit zweiter Ansicht von vorn; Single-Leg-RDL gab es schon. Die Zielzeile „Ziel 3 Sätze × 12“ steht nicht mehr auf der Übungsseite. Lange Kachelnamen brechen um statt überzustehen.
- **Lauf**: (1) Auto-Pause pausiert nur noch bei frischen Standorten; bei dunklem Display kamen seltener Punkte, der Lauf blieb dann auf „Auto-Pause“ stehen und Zeit, Strecke und Karte standen still. (2) Capacitor `android.useLegacyBridge` an (laut Plugin-Doku bleiben Standort-Meldungen im Hintergrund sonst aus). (3) Beim Entsperren wird die Anzeige sofort nachgezogen. (4) Karte: Bäume bleiben immer aufrecht (drehen nicht mehr mit), Leuchten der Strecke schwächer. **Nicht am Gerät geprüft.**

## 2026-10-28 · Wissensaustausch: Mind-Muscle-Connection, Hinweis gekürzt (Fassung 2026-10-28-1)

- **Trainingsmythen**: neuer Beitrag „Mind-Muscle-Connection“ (Differenziert). Gezielte Konzentration erhöht die Muskelaktivität bei leichten bis mittleren Lasten; für langfristig mehr Muskelwachstum fehlt ein belastbarer Beleg. Quellen F37 bis F39 neu, auch in quellen.html.
- Hinweis über der Gruppe „Trainingsmythen“ auf zwei Sätze gekürzt.
- Nicht geprüft: F37 bis F39 nur über Suchergebnisse und Zusammenfassungen abgeglichen, nicht gegen die Originale. Angaben zu Calatayud 2016 (Abstract), Schoenfeld 2018 und Grgic 2021 jeweils aus einer Suche. Am Gerät nicht gesehen.

## 2026-10-27 · Run: GPS-Glättung, App an Web-Aussehen angepasst (Fassung 2026-10-27-3)

- **Kalman-Filter** (Ort und Geschwindigkeit, ungenaue Fixes zählen weniger) glättet die aufgezeichnete Strecke; Karte und Streckenbild zeichnen sie als gerundete Kurve statt als Eckenlinie. Routenpunkte alle 3 m, auf 0,1 m genau gespeichert. In einer Simulation (5 m Rauschen) sinkt der mittlere Fehler um etwa 30 bis 40 %, auch in engen Kurven. **Nicht geprüft:** echter Lauf auf dem Handy.
- App: Abstand oben und Schriftgröße wie in der Web-Version (viewport-fit nur in der Web-Fassung, WebView-Textzoom 100). Capacitor-Kern wird als capacitor.js mitgegeben (Behebung für „Standort nicht ermittelbar“).

## 2026-10-26 (Android) · Capacitor-Hülle für Android (Fassung 2026-10-26-4)

- Neues Projekt-Gerüst: `package.json`, `capacitor.config.json`, `android/`, `scripts/www-bauen.mjs`, `assets/` (Icon-Quellen). `npm run sync` baut `www/` und gleicht ab.
- Neu: `js/00-native.js` (Brücke zu Gerätefunktionen, im Browser wirkungslos): GPS als Vordergrund-Dienst, Display-an-Plugin, Sicherung/GPX über das Teilen-Menü, kein Service Worker und kein Installationshinweis in der App. Texte `runBgTitel`, `runBgText`, `dateiFehler`.
- Geprüft: Einheitstest 61/61, Schnelltest 45/45 (Web-Weg unverändert), native Wege mit simulierten Plugins im Browser. **Nicht geprüft:** Bauen und Lauf auf einem echten Android-Gerät (Hintergrund-GPS, Töne bei gesperrtem Bildschirm, Vibration, Dateiausgabe).
- Entscheidungen: App-ID `io.github.blocappbuilder.bloc`, Android-Auto-Backup aus (Daten bleiben auf dem Gerät), Berechtigung INTERNET bleibt aus der Capacitor-Vorlage.

## 2026-10-26 · Protein-Katalog nach Rubriken, A–Z, Trainingsmythen, neue Einführung (Fassung 2026-10-26-3)

- **Protein-Tracker**: Reihenfolge jetzt Tageskarte, Menge (g), Favoriten, Katalog, Heute erfasst, dann Eigenes/Woche/Bedarf/Info. Der Katalog ist standardmäßig zugeklappt und nach zehn Rubriken geordnet (Milch & Quark, Käse, Wurst & Aufschnitt, Fleisch & Geflügel, Fisch, Eier, Hülsenfrüchte & vegan, Getreide & Brot, Nüsse & Samen, Shakes & Riegel, Weitere). Suche über Name und Rubrik, Umlaute und ß werden gleich behandelt, passende Rubriken öffnen sich. Ein Eintrag kann in mehreren Rubriken stehen (Hüttenkäse in Milch & Quark und Käse). Jedes der 230 Lebensmittel ist geprüft einer Rubrik zugeordnet.
- **Protein-Seite neu gestaltet**: Reiter Heute | Woche | Bedarf statt Klappkarten, „＋ Eigenes“ als Sheet (Gramm · Eigener Button · Kombi), Rückgängig in der Kopfzeile der Tageskarte; nur Katalog und Info klappen noch auf. Buttons mit besserem Kontrast. Entwurf vom UX-Designer-Agenten, am Gerät noch nicht geprüft.
- **Protein-Katalog Nachtrag**: zugeklappter Bereich „A–Z durchblättern“ ganz oben im Katalog (je Buchstabe eine Gruppe, ohne Suche), 13 neue Lebensmittel (u. a. Milch 3,5 %). Nudeln und andere Gekochte stehen im zubereiteten Zustand („Nudeln, gekocht“, Werte grob aus den Trockenwerten umgerechnet); Trockenware heißt ausdrücklich „trocken“. Dadurch umbenannte Einträge verlieren ggf. ihren Favoriten-Stern.
- **Einführung**: fünf statt vier Schritte. Die Kette heißt jetzt Übung → BLOC → TrainingsBLOC (Trainingstag) → Trainingsplan; das Schaubild zeigt „Tag A/B“ statt „Workout A/B“. Der Begriff Workout bleibt im Katalog.
- **Wissensaustausch**: neue Gruppe „Trainingsmythen“ mit zehn Beiträgen, jeweils mit Kennzeichnung (Stimmt nicht / Differenziert / Studienlage unklar) und Hinweis auf gesunde Erwachsene. Quellen F24 bis F36 neu, auch in quellen.html.
- Nicht geprüft: F24 bis F35 nur gegen die vorgegebenen Angaben, nicht gegen die Originale. Bei F36 wurden Titel, DOI, Erstautor und Band (6) über eine Suche bestätigt; die übrigen Autoren sind mit „et al.“ abgekürzt.

## 2026-10-25 · Umzug auf BLOCAPPBUILDER (Fassung 2026-10-25-9)

- Feste App-Adresse (`APP_PUBLIC_URL`, gilt nur außerhalb von http/https) und README zeigen jetzt auf <https://blocappbuilder.github.io/BLOC/>. Im Browser nimmt „Link kopieren“ (Einstellungen › Mehr › App) wie bisher die Adresse, unter der die App läuft.
- Nicht getestet: Schnelltest und Einheitstest (nur Adresse und Fassung geändert).

## 2026-10-24 (nachts) · Wissensaustausch im Magazinstil (Fassung 2026-10-24-7)

- **Umbenannt**: „Fragen & Antworten“ heißt jetzt **Wissensaustausch** (Tools-Kachel „25 Beiträge mit Quellen“, Seitentitel, Verweise in der App, quellen.html).
- **Alle 25 Beiträge neu geschrieben** (Deutsch und Englisch): Titel mit Biss, Kernaussage `k` vorweg, kurze Stichpunkte `p` mit Praxis-Satz, „Wie sicher ist das?“ `s`, gekürzte Begriffe `b`. Deutlich weniger Text (rund 45–135 Wörter je Beitrag); keine neuen Tatsachenbehauptungen, alle [F#]-Marker bleiben bei Quellen des Beitrags.
- **Fachprüfung** (Vergleich mit der Vorlage) eingearbeitet: Aussagen auf Quellenstärke abgeschwächt (z. B. Alkohol, glykämischer Index, Dehnen, Frauen/Männer, Push/Pull), Marker an reinen App-Beschreibungen entfernt, Hinweise ergänzt (Niere beim Eiweiß, Vorerkrankungen bei Intervallen, Notruf 112, Sicherung bis zum Muskelversagen, Schmerz abbrechen).
- **Kalorien-Beitrag** an den Stand der App angepasst: nur Lauf und Rad, nur mit Körperdaten, Kraft und Zirkel bewusst ohne Kalorien.
- faq.js wird jetzt direkt gepflegt (docs/FAQ-ENTWURF.md ist nicht mehr die Quelle).
- Nicht verifiziert: Quellen gegen die Originale (nur gegen Titel), Zahlen der Nationalen Verzehrsstudie II (81 g und 60 g).
- Tests: Schnelltest 45/45, Einheitstest 59/59.

## 2026-10-24 (abends) · Protein-Tracker: Ziel, Sonderfälle, geprüfte Quellen (Fassung 2026-10-24-6)

- **Umbenannt** in „Protein-Tracker“; das Eier-Foto sitzt auf der Kachel unter Tools (Ausschnitt Hände und Eierschalen), nicht mehr auf der Seite. „Dein Bedarf“ ist einklappbar.
- **Ziel** abnehmen / halten / aufbauen: Abnehmen −15 % (nie unter Grundumsatz, nie unter 1.500 / 1.200 / 1.350 kcal) und mindestens 2,0 g/kg Protein, Aufbauen +8 %; kcal auf 100 gerundet, „10–20 % Abweichung möglich“.
- **Sonderfälle** (fachlich geprüft): unter 18 keine Kalorienschätzung, ab 65 mindestens 1,0 g/kg, ab BMI 30 Bezug Gewicht bei BMI 25, Hinweis zu Schwangerschaft, Stillzeit, Niere, Essstörung (Ärztin oder Arzt).
- **Aktivitätsfaktoren** 1,4 / 1,55 / 1,75 / 2,0 (an FAO/WHO/UNU 2004 angelehnt; 1,2 lag unter der Spanne).
- **Quellen** gegen die Originale geprüft und ergänzt (Morton 2018, Schoenfeld & Aragon 2018, Frankenfield 2005, Helms 2014, PROT-AGE 2013, FAO 2004); Aussagen angepasst: 0,25–0,4 g/kg je Mahlzeit, „enges Zeitfenster nicht nötig“, 2,2 g/kg als obere Grenze statt Schwelle. Nicht im Volltext gelesen: WHO TRS 935, EFSA 2012, ACSM-Position (über Zweitquellen bestätigt).
- **Lebensmittelwerte**: Stichprobe gegen USDA FoodData Central (11 Einträge, alle innerhalb der Toleranz); Whey 75, Fertig-Shake 10; Schnellbuttons „Hähnchenbrust (roh)“ und „Thunfisch (abgetropft)“.
- Tests: Schnelltest 45/45, Einheitstest 59/59.

## 2026-10-24 (später) · Protein: Bedarf, Foto, aufgeräumt (Fassung 2026-10-24-3)

- **Onboarding** beim ersten Öffnen: Gewicht, Größe, Alter, Geschlecht (auch „keine Angabe“), Aktivität in einem Bildschirm, „Später“ möglich. Es sind dieselben Körperdaten wie unter Fortschritt (`settings.koerper`, neu: `pal`); dort wie hier änderbar.
- **kcal oben** neben der Tagessumme: Grundumsatz nach Mifflin-St-Jeor mal Aktivitätsfaktor, auf 50 gerundet, „± 10 %“ dabei; ohne Geschlecht der Mittelwert beider Formeln.
- **Foto** (Pexels, Klaus Nielsen) als Kopf der Protein-Seite, Nachweis in quellen.html; Datenschutzseite nennt Protein-Einträge und Körperdaten.
- **Aufgeräumt**: wenig sichtbarer Text; Eigenes (Gramm, eigener Button, Kombi), Woche und Verteilung, Bedarf und Erklärung mit Quellen stehen in Klappkarten. Suche steht vor der Liste, Touch-Ziele mindestens 44 px.
- **Produktliste** von 20 auf rund 120 Einträge (eigene Auswahl, grob gerundete Richtwerte, Packung geht vor); Treffer lassen sich mit ＋ als Schnellbutton speichern.
- **Kein Barcode-Scanner**: Er bräuchte eine Produktdatenbank im Netz und bräche das Versprechen „nichts verlässt das Gerät“. Alternative: eigener Button mit Protein je 100 g.
- `settings.protein` trägt jetzt eine Versionsnummer (`v:1`).
- Tests: Schnelltest 45/45, Einheitstest 59/59 (kcal-Rechnung neu).

## 2026-10-24 · Protein-Tracker, Tools, ruhigerer Dunkel-Hintergrund (Fassung 2026-10-24-1)

- **Protein** (neu, js/23-protein.js, Kachel unter Tools): Tagessumme als Hauptanzeige, Ziel nach Körpergewicht und Stufe (Basis 0,83 · Training 1,6 · Intensiv 2,0 g/kg), Schnellbuttons mit einem Tipp (Langdruck: Portion ½ / 1 / 1,5 / 2 ×), eigene Buttons (Protein je 100 g), Kombi-Buttons, mitgelieferte Lebensmittelliste mit Suche, Gramm-Eingabe, Rückgängig, Verteilung morgens/mittags/abends, Wochenblick mit Schnitt in g/kg und dezentem Hinweis ab 2,2 g/kg. Alles lokal in `settings.protein`; keine Erinnerung ums Training, keine rote Warnung; Texte in eigenen Worten.
- **Training heißt jetzt Tools**; die Kacheln heißen Workout-Builder und Mobility & Stretch-Builder (`tileWorkout`, `tileWarm`).
- **Dunkel**: Hintergrund ruhiger (`brightness` .66 → .52, Abdunklung 10 → 20 %); die Timer-Seite (Blöcke bauen) bekommt denselben Hintergrund (`.run-bg.timer-bg`). Laufender Timer, Satz-Training und Run bleiben unverändert.
- **Kopf auf Heute**: Logo und Einstellungs-Icons ca. 2 mm tiefer.
- **Mobility & Stretch**: keine Geräte-Symbole mehr auf den Übungskacheln.
- **Satz-Training**: Wischen wechselt die Übung zusätzlich per Touch-Auswertung (`touchstart`/`touchend`), falls der Browser das Scrollen nicht übernimmt.
- Tests: Schnelltest 45/45, Einheitstest 59/59 (Protein-Rechnung neu, Tools-Beschriftung und Kachelzahl angepasst).

## 2026-10-23 (abends) · Favoriten entfernen per Langdruck, breiterer Kopfstreifen (Fassung 2026-10-23-10)

- **Favoriten auf Heute**: langes Drücken (0,5 s) auf eine Kachel fragt „Aus Favoriten entfernen?“ und entfernt sie nach Bestätigung (`langDruck` + `confirmSheet` in `bindFavItems`, js/09-studio-karte.js; Texte `favEntfernen*`). Das Workout selbst bleibt erhalten.
- **Abstand links**: die Favoriten-Reihe rastet nicht mehr am Rand ein (`scroll-padding-left`), das Symbol der Glas-Kachel sitzt etwas weiter innen.
- **Kopfstreifen** (Verlauf hinter der Kopfzeile) läuft jetzt über die ganze Bildschirmbreite statt nur über die Spalte, auch auf breiten Geräten wie Klapphandys und Tablets; der Inhalt bleibt in der Spalte (`.topbar` in layout-new.css).
- **Hintergrund** (Glas-Design) genau wie auf der Run-Seite: Blur 11 px statt 26 px und nur noch 10 % Abdunklung statt 42–68 %, dadurch heller und schärfer (`.glas-bg` in layout-new.css). Dasselbe gilt für die Timer-Seite und alle Seiten mit `.run-bg` (Blur 11 px statt 24 px), damit Heute, Training, Timer und Run gleich aussehen.
- **Timer-Seite**: die Workout-Zeilen sind jetzt runde Glas-Karten wie auf Training (statt eckiger Zeilen mit Trennlinie), der Play-Knopf sitzt 16 px vom Rand.
- **Timer bearbeiten**: statt des Plus (Workouts hinzufügen) hat jede Timer-Zeile einen Stift; er öffnet dasselbe Fenster wie „Neuer Timer“ mit den Werten (Sätze, Zeit, Pause, Runden, Name) zum Ändern (`timerBearbeiten`, `timerPlusAus`, `timerPlusAendern` in js/07-studio.js). Timer aus mehreren Blöcken öffnen den Editor.
- **Eigene Übung anlegen**: letzte Kachel im Baukasten (Workout) und in Mobility & Stretch (gestrichelt, stärker verwischt). Eigene Übungen stehen im Katalog in einer neuen obersten Rubrik „Eigene Übungen“ (vor Ganzkörper) und zusätzlich in ihrem Bereich (Rücken, Arme, Bauch, Beine, Cardio aus den gewählten Kategorien; `katBereichEigene` in js/11b-katalog.js). Bei Mobility & Stretch landet die Übung unter Dehnen; unter Aufwärmen erscheinen eigene Übungen nicht.
- **Eigene Übungen ohne Figur**: überall, wo sonst die Figur steht (Kacheln, Übungsseite, Info, Satz-Training, Mini-Ablauf im Baukasten), erscheint das Symbol der ersten Kategorie (`exSymbol` in js/02-bibliothek.js). Der laufende Timer bleibt unverändert. Die gestrichelte Linie der Kachel „Eigene Übung anlegen“ gilt jetzt auch im Hellen.
- **Kopfzeilen-Streifen** (Verlauf hinter Zurück-Knopf und Titel) überall entfernt (Dunkel und Hell).
- **Glas-Karten dunkler** (dunkle statt weißer Tönung, Run-Seite unverändert), **Symbole weiß** (Baukasten-Karten, Favoriten ohne Foto), **Logo** auf Heute etwas weiter oben.

## 2026-10-23 · Glas-Design, Path mit Deep Dive, Katalog-Ergänzungen, Nacht entfällt (Fassung 2026-10-23-1)

- **Glas-Design** im Dunkel (Modern): Run-Hintergrund hinter allen Seiten, Glas-Karten, weiße Figuren und Symbole; Kopfzeilen ohne dunklen Schleier, Foto-Kopf von Heute läuft unten weich aus, Training ohne Kopfzeile. Hell unverändert. Umsetzung in `layout-new.css` (Abschnitt „Glas-Design“), `data-glas` in `applyTheme`.
- **Timer:** Figur 30 % kleiner; die Statusleiste des Handys (`theme-color`) ist dunkel, solange Timer oder Satz-Training offen sind (vorher stand über dem dunklen Timer eine helle Leiste).
- **Arena heißt Path** und hat einen neuen mittleren Reiter **Deep Dive** (Muskelgruppen auf der Körperfigur pro Woche und pro Workout, Kennzahlen, Verteilung mit Unterschied zur Vorwoche, Vorschlag aus dem Katalog).
- **Katalog:** kleine Körperfigur auf den Workout-Karten; Farben nach Ort auch bei den Ortskarten im Katalog (Fitnessstudio war dort nicht rot) und bei den Übungskacheln und Auswahlstreifen; Auswahl der Trainingspläne mit Umrandung in Rot, Blau oder Grün (Mobility). 15 neue Workouts für Gruppen mit nur ein oder zwei Workouts (höchstens 25 % gleiche Übungen).
- **Deep Dive ausgebaut**: Häufigkeit pro Muskelgruppe (Figur: hell = 1 Tag, kräftig = 2 oder mehr), Muskel-Kalender (6 Gruppen × 7 Tage, voller Punkt = trainiert, hohler = im Kalender geplant), Umschalter Trainiert · Mit Plan, Balance (Drücken : Ziehen, Oberkörper : Unterkörper), Anteil mit Vorwoche; Übungsinfo zeigt „Letzte 30 Tage“. Fortschritt bekommt „BLOCs im Verlauf“; die doppelte Muskelauswertung in der Workout-Karte von Fortschritt entfällt (Verweis auf Deep Dive, und zurück).
- **Rad-Kalorien**: Fahrten werden mit Rad-Werten nach Tempo gerechnet (vorher waren die Stufen um eine Stufe verschoben), auch im Rückblick (vorher mit dem Lauf-Wert für alle Zeiten).
- **Seiten**: Workout, Mobility & Stretch und Kalender ohne Kopfbild; Training mit Zurück-Knopf; Run (vor dem Start) und Timer-Seite im Hellen mit weißem Grund und Feldern wie Workout; Timer-Kachel in Hell und Dunkel mit neu-h-brust-2, Workout-Kachel im Hellen mit neu-p-frau-kniebeuge; Workout-Symbol auf Training im Dunkel orange, Mobility grün; Path-Symbol als Strecke statt Doppelkreis; orange Hauptknöpfe im Dunkel als Glas (außer „Überrasch mich“ auf Heute).
- **Glas-Design, Nachbesserung**: Fenster, Menüs und Auswahlblätter (Hinzufügen, Aktionsmenüs, Übungsinfo, Einführung, Lautstärke u. a.) sind im Dunkel undurchsichtig wie auf Run und Timer, damit nichts durchscheint (14 Fenstertypen per Skript geprüft); angeheftete Kopfzeile und untere Leiste sind deckender; alle „LOS GEHTS“ bleiben orange (Path, BLOC-Seite, Deckblatt, Einführung).
- **Farben nach Ort in Plan und Kalender**: Einträge von Trainingsplänen und im Kalender sind nach den Übungen gefärbt (Fitnessstudio rot, Freiluft blau, Mobility grün); vorher waren Katalog-Workouts immer blau und BLOCs immer rot (`kalOrtFarbe` in `js/19a-kalender.js`).
- **Fortschritt › Gespeicherte Trainings**: eingeklappt, innen nach Muskelgruppe und Übung geordnet (je Übung: wie oft trainiert, zuletzt, schwerster Arbeitssatz, ★ bei Rekord; Antippen öffnet den Verlauf der Übung) statt nach Workout oder BLOC; die einzelnen Trainings nach Datum (ansehen, ergänzen, löschen) stehen unten in einer eigenen eingeklappten Gruppe. Dazu „1 Übung“ statt „1 Übungen“ in den neuen Ansichten.
- **Deep Dive**: Farberklärung und WHO/ACSM-Hinweis in der Karte „Wie oft pro Muskelgruppe“ entfernt (die Grundlage steht in `quellen.html`).
- **Katalog › Workout-Karten**: die Übungen als kleine Figuren in einer eigenen Zeile unter der Karte (wie in der Auswahl bei Path, bis zu sechs, dann „+n“); gezeichnet werden sie erst, wenn die Gruppe aufgeklappt ist (`pgFigurenFuellen`), damit der Katalog schnell bleibt. Gilt auch für die Workouts bei Mobility & Stretch.
- **Runder Hauptknopf** neben der unteren Leiste bleibt auch im Glas-Design orange, das Symbol (Dreieck) ist im Dunkel weiß wie im Hellen.
- **Deep Dive › Idee für die nächste Einheit**: Name öffnet das Workout, dazu „In Kalender einfügen“ (Tagesauswahl heute und die nächsten sechs Tage), Stern zum Merken und Ansehen.
- **Gelöschte Bilder** (11, auf Wunsch nicht wiederhergestellt): `neu-h-klimmzug`, `neu-h-klimmzug-rueck`, `neu-h-ringe`, `neu-h-kreuzheben`, `neu-h-trail`, `neu-p-freiluft-park`, `neu-p-freiluft-sw`, `neu-p-run-wald`, `neu-p-run-weg`, `neu-p-kraft-sw`, `bereich-timer`. Die Verweise sind aus den Bildlisten (`js/03-router.js`), dem Offline-Zwischenspeicher (`sw.js`, sonst würde das Vorladen scheitern) und der Bereichs-Bildtabelle (`js/04-start.js`, Timer jetzt `neu-h-brust-2`) entfernt; die helle Freiluft-Liste nutzt jetzt die Bilder des Dunkels. Fassung 2026-10-23-2.
- **Reste alter Designs entfernt**: der einmalige C60-Hinweis auf Heute (`c60HinweisHTML`, `bindC60Hinweis`, `c60Umgestellt`), seine Texte und das alte Attribut `data-vintage`. `migrateTheme` bleibt, damit gespeicherte Stände und Sicherungen mit den Werten kodak, retro, tapedeck, nacht und klar weiter geladen werden. Ungenutztes Bild `img/neu-herbst-bg.jpg` gelöscht.
- **Classic aus dem Code entfernt**: alle `layoutNeu()`-Zweige, `LAYOUT_NUR_MODERN`, die fünf-Tab-Leiste, `heroHTML`, `reiterZeileHTML`, `runSvg`, die klassischen Favoriten-Kacheln und das zugehörige CSS. Der Schnelltest läuft jetzt im modernen Aussehen (Navigation über die vier Tabs bzw. die Adresse). Ungenutztes Bild `img/bereich-mobility.jpg` gelöscht (auch aus der Vorab-Liste in `sw.js`).
- **Nachtmodus entfernt** (Stile, Texte, Einstellungen, README); gespeicherte Stände mit „Nacht“ oder „Tapedeck“ wechseln zu Dunkel (`migrateTheme`).

## 2026-10-22 · Satz-Training → Timer im Trainingsplan, kein „Weiter trainieren“ (Fassung 2026-10-22-21)

- Fehler behoben: „Speichern & weiter mit …“ startete einen Timer-BLOC hinter der Satz-Seite (sichtbar blieb die Ende-Karte). Der Timer räumt die Satz-Seite jetzt ab und liegt oben.
- Die Ende-Karte hat nur noch die eine Hauptaktion (kein „Weiter trainieren“); hakt das Speichern, geht es trotzdem weiter.

## 2026-10-22 · Trainingspläne unter Favoriten (Fassung 2026-10-22-20)

- Der Stern am Trainingsplan steht jetzt in den normalen Favoriten (Schlüssel `prog:ID`) und erscheint auf Heute; Antippen öffnet den Plan in der Arena. Ein früher gesetzter Stern wird übernommen.

## 2026-10-22 · Overview → Mit Timer starten bleibt im Trainingsplan (Fassung 2026-10-22-19)

- Auch ein Workout, das über das Deckblatt (Overview) mit „Mit Timer starten“ läuft, gehört zum Trainingsplan: Zeile oben, „Weiter mit …“, Beenden führt in die Arena.

## 2026-10-22 · Ende-Karte aufgeräumt, Auswertung am Schluss (Fassung 2026-10-22-18)

- Satz-Training, Ende eines BLOCs: eine Hauptaktion. Im Trainingsplan „Speichern & weiter mit …“ (ohne Auswertung), beim letzten Eintrag „Speichern & Auswertung“ (alle BLOCs des Durchgangs zum Wischen); im Workout „Speichern & fertig“, danach die Auswertung. „Letzten Satz löschen“, Notizfenster und Standard-Block vor dem Speichern entfallen.

## 2026-10-22 · Kalender: Trainingsplan hinzufügen (Fassung 2026-10-22-17)

- „+ Hinzufügen“ im Kalender hat neben Workouts und Run jetzt **Trainingsplan**: der ganze Plan steht als ein Eintrag im Tag (Art `programm`); Antippen öffnet den nächsten Eintrag des Plans, danach „Weiter mit …“ durch alle Workouts.

## 2026-10-22 · Arena: LOS GEHTS öffnet erst die Einstellungen (Fassung 2026-10-22-16)

- LOS GEHTS! auf der Trainingsplan-Karte und das ▶ am Eintrag öffnen zuerst den BLOC (Zeit oder Sätze, Wiederholungen, Gewicht, Pause) bzw. das Deckblatt; gestartet wird dort. Zurück führt immer in die Arena (auch über „Bearbeiten“ und „Nach Sätzen trainieren“); der Trainingsplan-Kontext endet beim Wechsel auf eine andere Hauptseite.

## 2026-10-22 · Train by sets im Trainingsplan (Fassung 2026-10-22-15)

- Zurück vom BLOC (Train by sets) führt zum Deckblatt. Ein BLOC, der aus einem Workout des Trainingsplans entstanden ist, gehört weiter zu dessen Eintrag: Zeile „Name · 2/3“, „Weiter mit …“ am Ende, Beenden führt in die Arena.

## 2026-10-22 · Trainingsplan: Einträge öffnen sich in der Arena, Logo quer höher (Fassung 2026-10-22-13)

- Antippen eines Eintrags im Trainingsplan öffnet den BLOC (Zeit oder Sätze, Wiederholungen, Gewicht, LOS GEHTS) bzw. das Deckblatt des Workouts; Änderungen gelten für den BLOC/das Workout selbst, Zurück führt in die Arena. Das kleine ▶ startet gleich.
- Timer quer: BLOC-Zeichen weiter oben.

## 2026-10-22 · Kurzhantel im Gym, Trainingsplan-Start direkt (Fassung 2026-10-22-12)

- Übungen mit Kurzhantel zählen zum Fitnessstudio (Ort, Farbe, Katalog-Aufteilung). „Gespeicherte Trainings“ stehen nicht mehr bei BLOCs, nur noch in der Statistik.
- Ein Eintrag aus einem Trainingsplan (Arena, Kalender-Termin, Hauptknopf) startet gleich als Timer bzw. Satz-Training, ohne Deckblatt; Beenden führt zurück in die Arena statt zu Workout/Heute.

## 2026-10-22 · Trainingsplan: Los geht's, Weiter mit …, Zeile im Training (Fassung 2026-10-22-10)

- Trainingsplan-Karte: Knopf „LOS GEHTS!“ (startet den nächsten Eintrag), ein Zurück-Knopf oben links in der Arena. „Hinzufügen“: Favoriten · BLOCs · Katalog zunächst zugeklappt, Einträge links in Fitnessstudio-Rot bzw. Freiluft-Blau.
- Läuft ein Eintrag aus einem Trainingsplan (Karte, Kalender-Termin, Hauptknopf, „Weiter mit …“), steht oben die Zeile „Name · 2/3“; Antippen zeigt die Einträge zum Wechseln. Am Ende kommt „Weiter mit …“ (Timer und Satz-Training).
- Timer: kein „Satz eintragen“, keine Angabe „3 Sätze × 12“, kein Speichern-Knopf mehr; Eintragen nur noch im Satz-Training.

## 2026-10-22 · Figuren im „Hinzufügen“-Fenster (Fassung 2026-10-22-9)

- Arena › Hinzufügen: unter jedem BLOC, Favoriten- und Katalog-Eintrag stehen bis zu sechs kleine bewegte Figuren der Übungen (+n für den Rest); sie werden erst beim Aufklappen eines Bereichs gebaut.

## 2026-10-22 · Einheitliche Leiste, Umbenennen per Langdruck (Fassung 2026-10-22-6)

- Untere Leiste auf allen vier Seiten gleich: runder Knopf immer da, ▶ überall (startet Kalender-/Trainingsplan-Eintrag von heute, sonst „Keine Pläne im Kalender“), nur im Kalender ＋.
- Umbenennen von Trainingsplänen, BLOCs und eigenen Workouts per langem Drücken (Menü „Umbenennen“); das Namensfeld entfällt.

## 2026-10-22 · Deckblatt und Katalog-Kacheln: nur der Stern (Fassung 2026-10-22-3)

- Deckblatt eines Workouts: Speichern/Kopieren, Teilen und Ausblenden sowie die Zeilen „Änderungen gelten nur …“ und „Tippe auf eine Übung …“ entfallen; langes Drücken auf die Karte öffnet das Menü. Katalog-Kacheln zeigen nur Stern (⋯ weg, Langdruck wie bisher).

## 2026-10-22 · Arena aufgeräumt, Trainingspläne, weniger Text (Fassung 2026-10-22-2)

- Arena: nur noch **Trainingspläne** (früher „Programm“) und **Fortschritt**; „Meine Übungen“ entfällt. Karten stehen zugeklappt (Name, Anzahl, Wochentage, Stern); aufgeklappt zeigen sie ihre Workouts, „Hinzufügen“ und den Wochenplan (selbst zugeklappt). Eintrag antippen = starten, langes Drücken = nach oben/unten/entfernen; langes Drücken auf die Karte = Teilen · Kopieren · Löschen.
- „Hinzufügen“ wählt nur aus Vorhandenem (Favoriten, BLOCs, Katalog mit denselben Bereichs-Karten); oben die Rubrik in der Reihenfolge Mobility · Workout · Run · Stretch.
- Katalog-Karte auf Heute entfernt (bleibt im Baukasten). Lange Erklärtexte stehen nirgends mehr auf den Seiten: nur noch das „?“; Tipp-Zeilen und die Zeilen unter Ort/Art im Baukasten entfallen.

## 2026-10-22 · Arena, Programme, BLOCs, Baukasten-Leiste (Fassung 2026-10-22-1)

- Plan-Seite: unten links „Plan speichern“ (nur kurzes Rütteln und „BLOC wurde gespeichert“, man bleibt auf der Seite), unten rechts „LOS GEHTS!“ (ungespeichert: Rückfrage); „Weitere BLOCs“, Hinweistext und die Knopfreihe Favorit/Kopie/Teilen sind weg – sichtbar bleibt der Stern, Kopieren · Teilen · Löschen per langem Drücken (auch auf BLOCs und Programmen).
- Workout und Mobility & Stretch: Reiter **Baukasten | BLOCs** (BLOCs = früher Meine); der Katalog ist eine Karte im Baukasten und auf Heute; der Übungskatalog ist nur noch über die Suche bzw. `#uebungskatalog` erreichbar.
- Neuer Reiter **Arena** (statt Fortschritt) mit **Programm** (früher Plan; Einträge der Reihe nach, Wochentage + 4/6/8/12 Wochen in den Kalender, „Weiter mit …“ nach einem erledigten Eintrag), **Fortschritt** und **Meine Übungen**. Der runde Hauptknopf startet nur Kalender- bzw. Programm-Einträge von heute, sonst „Keine Pläne im Kalender“. Daten: `settings.programme`; der alte `planBau` wird einmal zum ersten Programm übernommen.
- Timer: „Sätze à 30 s“ entfällt, BLOC-Zeichen doppelt so groß (quer mittig zwischen Kreis und Kästchen); Timer-Plus mit eigenem Namen.

## 2026-10-21 · Summit-Daten werden vollständig gelöscht (Fassung 2026-10-21-14)

- Heute: die Favoriten-Kacheln sind 20 % kleiner (Größe, Schrift, Stern).
- Auf Wunsch gibt es keinen Zwischenspeicher und keinen Hinweis zum Sichern mehr: alle Summit-Daten (auch der frühere Zwischenspeicher `sporttimer-summit-archiv`) werden beim Laden gelöscht.

## 2026-10-21 · Summit entfernt, der Baukasten-Umbau ist zurückgenommen (Fassung 2026-10-21-13)

- **Summit entfernt** (Oberfläche, Daten, Routen, Texte, Bilder, Styles, Tests). Eigene Challenges, Einheiten und Bestzeiten bleiben im Zwischenspeicher `sporttimer-summit-archiv`, bis man sie auf Training als Datei sichert oder verwirft.
- Der Baukasten-Umbau (BLOC | Workout | PLAN auf Training, Fassung -12) ist zurückgenommen; Training, Plan-Reiter unter Fortschritt und die Kalender-Wege sind wieder wie vor dem Umbau.
- Speicherformat versioniert (`db.v` = 3, `dbAusRoh` und `dbMigrieren`). Wer die Fassung -12 schon geöffnet hatte, behält seine Daten; neue Felder des Umbaus (`bkWorkouts`, `plaene`) werden nicht mehr gelesen.
- `repUhr` heißt jetzt `fmtUhr`, die Klassen `rep-intro`, `rep-pick`, `rep-meta` heißen `seiten-intro`, `wahl-pick`, `meta-zeile`.
- Tests: Einheitstest und Schnelltest angepasst; zwei veraltete Schnelltests (Timer-Dialog, Abschnitte unter Meine) an die App angepasst, Schnelltest kennt `?nur=Titelteil`.

## 2026-10-21 · Handeinstellung gilt wieder (Fassung 2026-10-21-10)

- Wer Sätze, Wiederholungen oder Gewicht eines Ziels von Hand ändert, behält diese Einstellung: frühere Einheiten heben sie nicht wieder automatisch an, erst eine neuere Einheit mit mehr als dem neuen Ziel.

## 2026-10-21 · Neuer Standard nur „generell“, nicht für einen einzelnen Satz (Fassung 2026-10-21-9)

- Mehr Gewicht oder Wiederholungen zählen nur, wenn alle Ziel-Sätze (so viele, wie das Ziel verlangt) die 10-%-Marke schaffen; ein einzelner schwerer Satz ändert nichts. Eine zusätzliche Satzzahl (z. B. 4 statt 3) zählt weiter.

## 2026-10-21 · Neuer Standard: mehr geschafft = neues Ziel (Fassung 2026-10-21-8)

- Wer mehr Sätze als das Ziel gemacht hat (z. B. 4 statt 3), alle Sätze mit mindestens 10 % mehr Wiederholungen oder mit mindestens 10 % mehr Gewicht geschafft hat, dem gilt das ab der nächsten Einheit als Ziel; es wird nur angehoben, nie gesenkt.
- Satz-Training: Die Zusammenfassung nennt den neuen Standard; bei früheren Einheiten wird er beim Öffnen der Übung bzw. des Satz-Trainings übernommen. Einheitstest um eine Prüfung ergänzt (57).

## 2026-10-21 · Studio-Karte clean: Sätze von heute in der Statistik (Fassung 2026-10-21-7)

- Die Liste „Heute: 1. … 8. …“ steht nicht mehr auf der Studio-Karte, sondern in der Statistik unter „Letzte Einheiten“ als Zeile „Heute“.

## 2026-10-21 · Foto-Köpfe mit gerader Unterkante (Fassung 2026-10-21-6)

- Workout, Mobility & Stretch und die anderen Bereichsköpfe: die untere Kante ist gerade, nicht mehr abgerundet.

## 2026-10-21 · Satz-Training springt nicht mehr von selbst weiter, Geräte-Symbole orange (Fassung 2026-10-21-5)

- Satz-Training: nach einem eingetragenen Satz bleibt die Karte stehen; weiter geht es per Wischen oder mit dem „Nächste“-Knopf.
- Trainingsgeräte-Symbole (Kurzhantel, Stange, Band, Gerät …) sind orange: auf den Übungskacheln, im Info-Fenster und in den Geräte-Filtern.

## 2026-10-21 · Satz-Training: früher gespeichertes Training startet auch neu (Fassung 2026-10-21-4)

- Ein heute schon gespeichertes Training (auch vor dem Neustart-Verhalten gespeichert) beginnt beim erneuten Öffnen des Satz-Trainings mit leeren Karten; Übungen ohne Rundenstart bekommen ihn beim Öffnen. Neue Sätze zählen danach normal weiter.

## 2026-10-21 · Foto-Kopf wieder wie vorher (Fassung 2026-10-21-3)

- Workout und Mobility & Stretch haben wieder den früheren Foto-Kopf (abgerundet, ohne Verlauf, ohne BLOC-Zeichen); der Verlauf-Versuch ist samt Stil entfernt.

## 2026-10-21 · Kopf mit kürzerem Verlauf, ohne BLOC-Zeichen (Fassung 2026-10-21-2, wieder zurückgenommen)

- Workout und Mobility & Stretch: der Verlauf unten im Foto ist kürzer (mehr Foto, Titel besser lesbar), das BLOC-Zeichen im Kopf ist wieder entfernt (neben Zurück, Hilfe und Suche war es zu voll). Die Schrift bleibt theme-abhängig: Weiß im Dunkelmodus, dunkel im Hellmodus, weil das helle Foto sonst Weiß schluckt.

## 2026-10-21 · Neustart nach Speichern, Kopf mit Verlauf, Ausrüstung, Abschlusskarte, Satztypen (Fassung 2026-10-21-1)

- **Satz-Training beginnt nach dem Speichern von vorn:** Wer ein Training speichert und es gleich noch einmal startet, sieht leere Karten statt des fertigen Standes. Heute zählen nur die Sätze seit dem letzten Speichern (`settings.satzBasis`); das Protokoll, die Statistik und das gespeicherte Training bleiben vollständig (der Tageseintrag zählt beide Runden zusammen).
- **Workout und Mobility & Stretch:** Foto-Kopf wie bei Heute – das Bild läuft unten weich in den Hintergrund, das BLOC-Zeichen steht klein oben links neben dem Zurück-Knopf (Hell und Dunkel).
- **Ausrüstung:** Die gewohnten Chips (Kurzhantel & Kettlebell, Stange & Barren, Widerstandsband, Körpergewicht) gibt es wieder an allen Orten. Ist das Fitnessstudio mit dabei (auch „beide Orte“), stehen darunter abgesetzt die fünf Studio-Geräte (Multipresse, Kabelzug, Langhantel, Kurzhantel, Maschine). Wer beides wählt, bekommt Übungen, die zu einer der Wahlen passen; Studio-Übungen mit Hanteln zählen jetzt auch als Kurzhantel.
- **„Training geschafft“:** ruhiger (Glas und Weiß statt Orange und Grün), BLOC-Zeichen oben, vier Zahlen dieser Runde und ein Balkenverlauf der letzten Trainings dieses Plans – schon beim ersten Eintrag mit einem Balken.
- **Meine:** die Abschnitte Nach Zeit, Nach Sätzen und Gespeicherte Trainings sind zunächst eingeklappt.
- **Satztypen** (Normal, Aufwärmen, Drop, Versagen) auf der Übungskarte ausklappbar (eine Zeile mit der aktuellen Wahl); neue FAQ-Frage „Was bedeuten Normal, Aufwärmen, Drop und Versagen?“ (25 Fragen), vom Satztyp-Bereich aus verlinkt.
- Einheitstest 56/56 (neu: Neustart-Logik, Geräte-Zuordnung und Filter-Regel).

## 2026-10-20 · Fitnessstudio: Geräte-Auswahl, 12 neue Übungen (Fassung 2026-10-20-67)

- Im Fitnessstudio-Filter gibt es eine Zeile „Gerät“ mit den fünf gängigsten Universalgeräten: Multipresse (Smith), Kabelzug, Langhantel, Kurzhantel, Maschine. Sie gilt für Übungskatalog, Workoutkatalog und Plan-Bau (nur bei Ort Fitnessstudio) und wird wie die anderen Filter beim Verlassen zurückgesetzt. Zuordnung `STUDIO_GERAET` am Ende von `daten.js`; Übungen ohne Gerät (Seile, Rad, Körpergewicht) erscheinen bei aktivem Gerätefilter nicht.
- Zwölf neue Übungen mit Figur: sieben an der Multipresse (Schulterdrücken, Schrägbankdrücken, vorgebeugtes Rudern, Ausfallschritt, Hip Thrust, Wadenheben, Schulterheben) und fünf mit der Langhantel (Frontkniebeuge, Kniebeuge mit Pause, Zercher-Kniebeuge, Good Morning, Push Press).
- Muskelname bei „Blick sanft nach oben“ korrigiert („Halsmuskulatur vorn“ kannte die Körperkarte nicht).

## 2026-10-20 · Strichfiguren für alle 87 neuen Studio-Übungen (Fassung 2026-10-20-61)

- Alle am 2026-10-20 neu eingebauten Übungen haben jetzt eine eigene Figur (zwei Posen, Anfang/Ende): Brust, Rücken, Schultern, Bizeps, Trizeps, Beine, Core, Unterarme, zwei Dehnungen, Cross Jacks und die zehn Battle Ropes. Neuer Abschnitt „Figuren der Studio-Erweiterung“ am Ende von `daten.js` (vor `window.BLOC_DATEN`).
- Kabelübungen mit Turm, Rolle und Griff wie bei den vorhandenen; Zweitansicht (von vorn/oben/seitlich) bei Standing Cable Fly, Low-to-High Fly, Neutral-Grip-Klimmzug, Schulterdrücken sitzend, Arnold Press, Kurzhantel-Curls und Tate Press. Cuban Press, Frontheben über Kopf und Hantel-Clean laufen als Ablauf mit Zwischenphase.
- Battle Ropes zeigen das Seil als Welle von der Hand zum Anker; die Welle wechselt zwischen den Posen (Gegenphase). Frontal bei seitlichen Wellen, Kreisen, In-and-Out und Jumping Jacks, sonst von der Seite.
- Fachprüfung (Sportwissenschaftler-Agent) eingearbeitet: Stangenhöhe bei den Latzug-Varianten, Kabel-Fly mit Zug von hinten, Landmine-Anker fest, Ab-Wheel ohne Knick, gestreckter Judo Flip, Battle-Rope-Hocken (Squat Waves wechselt zwischen Stand und tiefer Hocke), Decline-Fußrolle u. a. Frontale Battle Ropes mit breiterem Stand, Seile laufen zwischen den Beinen.
- Einheitstest: neue Prüfung, dass jede Übung der Studio-Gruppen und der Hauptgruppen (Ausdauer, Rumpf, Stange, Dehnen) eine Figur hat (54/54).

## 2026-10-20 · FAQ: Word-Update eingearbeitet, 24 Fragen (Fassung 2026-10-20-37)

- Kevins zweite Word-Fassung ist drin: 24 Fragen (neu: Muskelfasern, glykämischer Index, Periodisierung, Push/Pull, Frauen und Männer), 23 Quellen (quellen.html: F1–F23). Text und Begriffe inhaltlich belassen; kleine Anpassungen: Verzehrsstudie 2005–2007 erhoben, Alkohol als eine kleine Studie, Kalorien-Frage mit Rechenbeispiel und 4,5 MET für Katalog-Workouts, Aufwärmsätze vorsichtiger formuliert. Quellen gegen Crossref, PubMed und Webseiten geprüft. Englische Fassung ergänzt.

## 2026-10-20 · FAQ: Kevins redaktionelle Fassung eingearbeitet (Fassung 2026-10-20-32)

- Die geglättete Word-Fassung („Sportjournal“) ist die neue FAQ: 19 Fragen, Begriffserklärung je Frage („Begriffe kurz erklärt“), 14 Quellen mit Direktlinks (quellen.html: F1–F14). Quellen und zitierte Aussagen gegen Crossref/PubMed geprüft. Nur Formulierungen geändert, die für Nutzer nicht passen (Verweise auf „das Dokument“, „die App sollte …“). Einheitstest 52/52.

## 2026-10-20 · FAQ-Anzeige für das neue Datenformat (Fassung 2026-10-20-31)

- `faqHTML()` (js/05-suche.js) kommt mit dem neuen FAQ-Format der Word-Fassung zurecht und bleibt mit dem alten kompatibel: **`s`** („Wie sicher ist das?“) ist optional, **`k`** (Kurzantwort) ist optional – mit `k` stehen die Absätze `p` als Stichpunkte wie bisher, ohne `k` als Fließtext –, neues optionales Feld **`b`** = Liste `[Begriff, Erklärung]`, angezeigt unter der Antwort als „Begriffe kurz erklärt“ (`faqBegriffe` in texte.js, Stile am Ende von app.css, `<dl>`). Nichts mehr „undefined“, wenn Felder fehlen.
- Einheitstest: FAQ-Prüfungen offen für 1–3 Absätze, optionale Felder, beliebig viele Quellen (keine feste Zahl, Nummer 13 darf belegt sein); neuer Test mit einem künstlichen Datensatz im neuen Format (ohne `k`/`s`, mit `b`); Anzeige-Test prüft Begriffe, Antwort je Frage und „kein undefined im Text“.

## 2026-10-20 · Fassungsnummer nach den Figuren-Nachbesserungen erhöht (Fassung 2026-10-20-66)

- Die nachgebesserten Figuren der Studio-Übungen (Fachprüfung) sind mit dieser Fassung auf allen Geräten wirksam.

## 2026-10-20 · BLOC-Zeichen beim Laufen immer, Hinweisfenster lesbar (Fassung 2026-10-20-65)

- Run (Countdown und Lauf): BLOC-Zeichen oben in der Mitte, auch im Hochformat.
- Hinweisfenster („Zu kurz – nicht gespeichert“, Favoriten u. a.) auf Run, Timer und Summit: dunkel mit weißer Schrift statt weiß auf weiß.

## 2026-10-20 · Heute wieder größer, wächst mit der Bildschirmhöhe (Fassung 2026-10-20-64)

- Kopf, Woche, Favoriten-Karten und Workout-Builder skalieren mit der Höhe des Bildschirms (auf 398 × 790 füllt die Seite den Bildschirm bis kurz über die Leiste); kleine Handys bleiben kompakt.

## 2026-10-20 · Fenster undurchsichtig, Timer mit Sätzen und Runden, Startseite ohne Scrollen, Karte ohne Raster (Fassung 2026-10-20-63)

- Fenster und Menüs über den Glas-Seiten (Timer-Plus, Bestätigungen, Plus-Menü) sind wieder undurchsichtig.
- Timer-Plus: „Sätze“ (Anzahl, Zeit, Pause) stehen oben, dann „Runden“; der Zirkel entfällt. Im Timer zeigen oben Kreise die Runden, unten Kästchen die Sätze.
- Heute passt ohne Scrollen auf den Bildschirm (Hell und Dunkel): kleinerer Kopf, kleinere Favoriten-Karten, kürzerer Workout-Builder.
- Run: Karte ohne Straßenraster und ohne dunklen Block, nur die Bäume bleiben; Verlauf einklappbar. Der Intervall-Lauf gilt bei „Lauf starten“ und „Eigener Lauf“ gleichermaßen (beide laufen über denselben Start).

## 2026-10-20 · Fachprüfung zweiter Teil eingearbeitet (Fassung 2026-10-20-59)

- 87 neue Übungen (Drehcrunch mit Cross-Body-Crunch und Obergriff-Trizepsdrücken mit dem vorhandenen Pushdown zusammengelegt). Kabel-Positionen, Sicherheit (Judo Flip, Blick-nach-oben-Dehnung, Ab Wheel, Clean, JM Press, Battle Ropes), Pausen und Zeiten angepasst.
- „Griff / Aufsatz“ jetzt auch bei 15 vorhandenen Kabelzug-Übungen (Latzug, Rudern, Face Pull, Curl, Pushdown u. a.).

## 2026-10-20 · 89 neue Studio-Übungen, Griff-Anzeige, Battle Rope (Fassung 2026-10-20-58)

- Übungen aus Kevins Liste (Brust, Rücken, Schultern, Bizeps, Trizeps, Beine, Core, Unterarme, Nacken-Dehnungen, Cross Jacks), soweit es sie noch nicht gab; Doppelte (z. B. Bench Dip, Step-Up, Plyo Squat, Cable Woodchopper, Farmer's Carry) nicht neu angelegt. Texte in eigenen Worten, vom Sportwissenschaftler geprüft (erste Runde eingearbeitet).
- Neue Gruppe „Cardio & Ausdauer“ im Fitnessstudio mit 9 Battle-Rope-Übungen (4 × 30 s) plus Seil heranziehen.
- „Griff / Aufsatz“ bei Kabelzug- und Stangenübungen: oben auf der Studio-Karte, im Info-Fenster und im Satz-Training.
- Einheitstest um eine Prüfung ergänzt (53).

## 2026-10-20 · Neue Fotos für Timer und Summit (Fassung 2026-10-20-54)

- Timer-Kachel: Box Jump im Nebel-Gym (Timer) und Calisthenics-Park am Meer (Summit), in Hell und Dunkel gleich (ersetzt Läufer-Silhouette und Laufbahn aus Fassung -54/-55). Quellen noch nachzutragen (BilderBloc\Quellen-Frauenbilder.txt).

## 2026-10-20 · Start-Knöpfe als Glas, Play-Symbol im Timer sichtbar (Fassung 2026-10-20-53)

- Run: „Lauf/Fahrt starten“ halbtransparent mit Blur und weißer Schrift statt voll weiß; ebenso die Play-Knöpfe in der Timer-Liste (im Hellen war das Symbol weiß auf weiß) und der Start-Knopf in Summit.

## 2026-10-20 · Run ohne Kringel, Timer und Summit in Glas-Optik (Fassung 2026-10-20-51)

- Run: die Höhenlinien (Kringel) im Hintergrund sind weg.
- Timer- und Summit-Liste: gleicher Hintergrund wie Run (Foto geblurrt), Kopf ohne Foto, Karten und Knöpfe als halbtransparentes Glas mit heller Schrift in jedem Modus.

## 2026-10-20 · Schimmer auf den Training-Kacheln, FAQ in sechs Gruppen (Fassung 2026-10-20-46)

- Training: feine helle Kante und ein Lichtstreifen, der beim Öffnen einmal über die Kacheln gleitet (bei „Bewegung reduzieren“ ruhig).
- FAQ: die 24 Fragen in sechs Gruppen geordnet (Grundlagen, Einstieg und Plan, Dosis und Ausführung, Beweglichkeit und Ausdauer, Ernährung, Sicherheit); Texte unverändert.
- Run-Startseite: Hintergrundfoto weniger weichgezeichnet (11 statt 24 px).
- Fotos mit Frauen nur noch bei den Favoriten (Beine, Rücken, Schultern, Core); Workout-Karte und Katalog zeigen Geräte (Fassung -48).
- Neues Foto (Klimmzug von hinten) bei Favoriten Rücken und Arme (Fassung -49).

## 2026-10-20 · Glas-Optik auf Run, Dauer-Regler, Schleier oben, Quer-Logo, Ukraine-Flagge in Kacheln (Fassung 2026-10-20-45)

- Überrasch mich: Dauer als Schieberegler (10-60 Min, 5er-Schritte).
- Training und Favoriten: leichter Schleier nur in der oberen Hälfte der Karten, die Schrift unten bleibt frei; Fotos bleiben scharf.
- Hell: Kopf auf Heute testweise mit dem Sportplatz am Meer (pexels-14207194, neu-kopf-hell-meer.jpg).
- Run: Karten, Kacheln und Knöpfe wieder als Glas (halbtransparent, Blur); in jedem Modus hell auf dunklem Glas.
- Querformat: BLOC-Zeichen im Timer und auf den Run-Seiten (Countdown und Lauf) sichtbar.
- Ukraine Twist: Flagge auch hinter der Figur in den Kacheln (Suche, Katalog); „Russian Twist“ findet ihn weiter.

## 2026-10-20 · Zwei Fotos mit Frauen (Fassung 2026-10-20-38)

- Zwei Pexels-Fotos (Rückansicht am Kabelzug, Kniebeuge von hinten) in den Bildauswahlen für Workout, Beine und Rücken; Quellen in BilderBlocuellen\-Frauenbilder\.txt\.\
\
## 2026-10-20 · Hell ohne hellen Schleier (Fassung 2026-10-20-37)

- Training und Favoriten: im Hell-Modus kein heller Schleier mehr; die Karten sehen aus wie im Dunkel (Verlauf von unten, weisse Schrift).

## 2026-10-20 · Schleier zurück auf die Ursprungsversion (Fassung 2026-10-20-36)

- Training und Favoriten: Hell wieder mit dem ersten, kräftigen hellen Verlauf von unten; Dunkel und Nacht wieder wie am Anfang (Schwarz-Verlauf, keine Zusätze).

## 2026-10-20 · Fotos scharf, Schleier nur von unten (Fassung 2026-10-20-35)

- Training und Favoriten: oberes Drittel ohne jede Abdeckung, kein Weichzeichner mehr in irgendeinem Modus.

## 2026-10-20 · Schleier in Hell, Dunkel und Nacht gleich (leichte Abstufung) (Fassung 2026-10-20-34)

- Training und Favoriten: Hell wieder wie die zweite Abstufung (leichter: oben fast klar, unten bis 82 %), ohne Weichzeichner und Dunst; Dunkel und Nacht bekommen denselben Verlauf in Schwarz-Blau.

## 2026-10-20 · Hell-Schleier wie am Anfang, Ansagen einklappbar, Rad-Kachel mit eigenen km und kcal (Fassung 2026-10-20-33)

- Hell: Fotos auf Training und bei Favoriten (auch auf Heute) wieder unter hellem Dunst (30 %, unten bis 95 %) und leicht weichgezeichnet; Dunkel unverändert.
- Run: Karte „Ansagen“ einklappbar wie Eigener Lauf und Intervall.
- Run: Kachel oben zeigt je nach Auswahl nur Läufe oder nur Fahrten (km, kcal, Anzahl).
- Workout-Karte auf Training: zuerst Gerätebilder (Hell: Fitnessraum, Dunkel: Hantelreihe) statt Foto mit Person (Fassung -33).

## 2026-10-20 · FAQ-Feinschliff nach Laien-Gegenlesen (Fassung 2026-10-20-17)

- Verletzungs-Frage ohne Wirksamkeitsaussage („in dieser Zusammenfassung die größte Wirkung“, Risiko „lag bei“ statt „sank“). ACSM einmal als „amerikanische Sportmedizin-Gesellschaft“ erklärt. Frage „Wie viel Pause“ mit einer Kernaussage. Doppelungen gekürzt (Umfang in der Plan-Frage nur noch per Verweis, Nieren und Beschwerden in vorhandene Punkte). Einheitstest 51/51.

## 2026-10-20 · FAQ nach Kevins Entscheidung umgebaut: 23 Fragen, neue Ehrgeiz-Fragen (Fassung 2026-10-20-15)

- 23 Fragen: „Was bringt Training überhaupt?“ fasst die Gesundheitsthemen als Zusammenhang zusammen (Leistung / Gesundheit nur als Zusammenhang / bei Beschwerden zum Arzt). Fasertypen (praktisch gefasst) und glykämischer Index (als Nutzenfrage) bleiben. „Wenn du schon länger trainierst“-Hinweise bei sieben Fragen, neue Fragen „Mein Training stockt“ und „Ich habe wenig Zeit“. Der Satzteil „Dünn: Empfehlungen für Diätphasen …“ bei Eiweiß ist entfernt.
- Neue Quellen F71 (Iversen 2021) und F72 (Kerksick 2017) in faq.js und quellen.html. Feste Schlüssel je wichtiger Frage (`id`). Einheitstest 51/51.

## 2026-10-20 · FAQ: Beschriftung „Wie sicher ist das?“ (Fassung 2026-10-20-14)

- Das Label über dem Absatz zur Beleglage heißt jetzt „Wie sicher ist das?“ (Englisch „How sure is this?“) statt „Studienlage“ (`faqStudie` in `texte.js`) – verständlicher für Laien, Inhalt unverändert.

## 2026-10-20 · FAQ gekürzt und geordnet: 26 Fragen, neutrale Titel, Fachwörter erklärt (Fassung 2026-10-20-13)

- Nach dem Laien-Gegenlesen: Doppelungen zusammengelegt (Pause/täglich/Übertraining, Eiweiß, Herz, Knochen/Rücken/Stürze, Fortgeschrittene), 35 auf 26 Fragen. Gesundheitsthemen mit neutralen Titeln („Was zeigen Studien zu …“), der Satz zu Beobachtungsstudien steht einmal im Hinweis oben. Fachwörter an Ort und Stelle erklärt, keine Fragennummern mehr in den Texten.
- Feste Schlüssel je wichtiger Frage in `faq.js` (`id`: nutzen, pause, muskelwachstum, eiweiss, sicherheit, plan, fortgeschritten) für spätere Verlinkung, z. B. vom Reiter „Körper“ zur Plan-Frage. Einheitstest 51/51.

## 2026-10-20 · FAQ komplett überarbeitet: roter Faden, klare Zahlen (Fassung 2026-10-20-12)

- Alle 35 Fragen neu geschrieben: Kurzantwort mit klarer Aussage, Begründung in kurzen Stichpunkten, „Studienlage“ ohne Widerspruch zur Kurzantwort. Jede Zahl hat einen Bezug (z. B. Eiweiß: 0,3 kg mehr magere Körpermasse, 2,5 kg mehr im schwersten Einzelversuch, z. B. 102,5 statt 100 kg).
- Neue Reihenfolge: Einstieg (1–5), Was Training dir bringt (6–14), Muskeln und Technik (15–20), Ernährung (21–26), Sicherheit (27–30), Plan und Fortgeschrittene (31–35). Einheitstest 51/51.

## 2026-10-20 · FAQ: neue Frage zum Drücken und Ablassen (Fassung 2026-10-20-11)

- Neue Frage 20 in „Muskeln & Technik“: Gewicht wegdrücken und wieder ablassen (Tempo, Senkphase, voller Weg, Atmen/Pressatmen, Sicherheit); Quellen F68–F70. Jetzt 35 Fragen. Einheitstest 51/51.

## 2026-10-20 · FAQ: neue Frage „Darf ich jeden Tag trainieren?“ (Fassung 2026-10-20-10)

- Neue Frage 27 in der Gruppe Sicherheit: täglich bewegen ist gut, täglich hart bringt keinen Zusatz; Empfehlung höchstens 2–3 harte Krafttage pro Muskelgruppe und Woche, sonst Gehen, lockere Ausdauer oder Mobility; Zeichen von Überlastung. Fragen ab 27 rücken um 1, jetzt 34 Fragen. Einheitstest 51/51.

## 2026-10-20 · FAQ: Stabilität, Rücken, Gelenke als neue Frage, Reihenfolge der Muskeln klarer (Fassung 2026-10-20-9)

- **Neue Frage 14** „Stabilität, Rücken, Gelenke“: Krafttraining stabilisiert Rumpf und Gelenke, gibt den Knochen einen Reiz und linderte in Studien chronische Rücken- und Knieschmerzen (Quellen F65–F67). Die Gruppe heißt jetzt „Was Training dir bringt“; Fragen ab 14 rücken um 1, jetzt 33 Fragen. Frage 1 und 6 verweisen darauf.
- **Frage 3** nennt die Reihenfolge jetzt als klare Liste (Beine, Rücken, Brust, Schultern, Arme, Bauch) mit Beispiel und Begründung; die Studienlage trennt Belegtes (Übung am Anfang gewinnt mehr Kraft) von Praxis. Einheitstest 51/51.

## 2026-10-20 · FAQ: Frage 1 beantwortet jetzt „Was bringt Ausdauertraining, was bringt Krafttraining?“ (Fassung 2026-10-20-16)

- Die erste Frage vergleicht klar, was Ausdauer und was Kraft bringen (mit Zahlen aus den Studien), was nur eines von beiden bringt, wie beides zusammenwirkt und wie die BLOC-Bereiche dazu passen. Quellen [F1], [F3], [F19], [F46], [F47], [F48], [F63]. Einheitstest 51/51.

## 2026-10-20 · Fragen & Antworten journalistisch neu, 32 Fragen (Fassung 2026-10-20-6)

- **Texte neu geschrieben:** Jede Antwort beginnt mit einer klaren Empfehlung mit Zahlen, dann kurze Stichpunkte und eine Zeile „Studienlage“ (Belegt / Offen). Praxisregeln ohne feste Studienzahl sind als „(Praxis)“ markiert.
- **Neu:** Gruppe „Was Training mit dir macht“ (Kraft, Ausdauer/Laufen, Intervalle, Dehnen/Mobility, Herz und Herzrhythmus, Typ-2-Diabetes, Knochen und Stürze, Stimmung und Schlaf), Gruppe „Sicherheit“ (Warnzeichen, Aufwärmen, Steigerung) und Fragen für Fortgeschrittene (Umfang und Häufigkeit, Periodisierung und Deload, Erholung/Übertraining, Verletzungsvorbeugung, Eiweiß und Energie bei hohem Umfang). Zusammen 32 Fragen in 6 Gruppen.
- **Quellen F47–F64** neu (faq.js und quellen.html DE/EN); alle per Crossref geprüft, Zahlen aus den Zusammenfassungen. `faq.js` wird weiter aus `docs/FAQ-ENTWURF.md` erzeugt (Quellen F1–F46 unverändert übernommen).
- Einheitstest 51/51. Der Schnelltest-Eintrag „Kalender: … abhaken“ schlägt auch auf dem unveränderten Stand 78d8350 fehl (nicht durch diese Änderung).
## 2026-10-20 · Zurück führt immer zu Heute (Fassung 2026-10-20-30)

- Heute ist die oberste Stufe: Wer zu Training, Kalender oder Fortschritt wechselt, hat danach nur Heute dahinter (`HAUPTSEITEN` in `go()`). Der Zurück-Pfeil und die Android-Taste/-Geste führen von dort zu Heute statt durch die zuletzt besuchten Hauptseiten; erst von Heute aus verlässt man die App. Tiefere Seiten gehen wie bisher Schritt für Schritt zurück (Training › Katalog › Training › Heute).

## 2026-10-20 · Hell: sichtbarer Schleier über den ganzen Fotos (Fassung 2026-10-20-29)

- Training und Favoriten bekommen im hellen Design zusätzlich zum Verlauf unten einen gleichmäßigen leichten Schleier (20 %) über das ganze Foto – vorher war nur der untere Rand hell und die Fotos wirkten ohne Schleier.

## 2026-10-20 · Run: einklappbar, Kalorien oben; Hell: Schleier mittlerer (Fassung 2026-10-20-28)

- **Eigener Lauf** und **Intervall-Lauf** auf der Run-Seite sind einklappbar (zu beim Öffnen; die Zeile zeigt die Wahl, z. B. „Halbmarathon · 21,1 km“ bzw. „1:00 / 1:00“; offen/zu bleibt bis zum Schließen der App).
- Die Kachel oben rechts zeigt die **gesamten kcal** aller Läufe und Fahrten (geschätzt, nur mit Körperdaten; sonst ein Link zum Eintragen).
- **Hell**: der Schleier über den Fotos (Training, Favoriten) liegt zwischen der ersten und der zweiten Fassung (unten etwa 0,91, Mitte 0,72).

## 2026-10-20 · Run: Hintergrund exakt wie beim Timer (Fassung 2026-10-20-26)

- Gleicher Ausschnitt (zentriert), gleiche Unschärfe (24 px), Helligkeit .66 und Sättigung 1,25 wie hinter dem Timer; die Abdeckung ist nur noch ein Hauch (10 %), die Lesbarkeit tragen die dunklen Glaskacheln.

## 2026-10-20 · Hell: Fotos auf Training und bei den Favoriten klarer (Fassung 2026-10-20-25)

- Im hellen Design lag über den Fotos der Bereichskarten (Training) und der Favoriten ein sehr dichter heller Schleier, der sie verwaschen wirken ließ. Der Verlauf beginnt jetzt tiefer und ist schwächer (unten etwa 0,86 statt 0,94 Deckkraft); die dunkle Schrift bekommt einen hellen Hof, damit sie lesbar bleibt.

## 2026-10-20 · Run-Karte: Norden oben oder Fahrtrichtung oben (Fassung 2026-10-20-24)

- Auf der Live-Karte schaltet der Knopf oben rechts zwischen **Norden oben** (ganze Strecke im Bild) und **Fahrtrichtung oben** (Ausschnitt um den Standort, etwa 120 m Radius, gedreht; Pfeil im unteren Drittel, kleiner Nordpfeil oben links). Die Richtung kommt aus den letzten gelaufenen Metern (`runKurs`, mindestens 12 m, geglättet); die Wahl bleibt gespeichert (`settings.runKarte`).

## 2026-10-20 · Kalender: Kalenderwoche im Kopf (Fassung 2026-10-20-23)

- Die Woche zeigt oben **KW 43** mit dem Datumsbereich darunter; Wischen nach links bringt KW 44, 45 …

## 2026-10-20 · Kalender: Wischen toleranter (Fassung 2026-10-20-22)

- Wischen im Kalender löst schon ab 50 px aus und verträgt Bewegungen bis etwa 45° (vorher 70 px und fast waagerecht); die Seite lässt waagerechte Wischer dem Kalender (`touch-action: pan-y`). Monatsansicht: Oktober → November → Dezember → Januar …

## 2026-10-20 · Kalender: Wischen (Fassung 2026-10-20-21)

- Im Kalender wechselt **Wischen nach links/rechts** die Woche bzw. den Monat (`kalBlaettern`, dieselbe Logik wie die Pfeil-Knöpfe); die neue Seite gleitet kurz herein, leichte Vibration. Nur deutliche waagerechte Bewegungen lösen aus (mindestens 70 px, kaum senkrecht), nicht beim Scrollen, auf Reglern oder in offenen Fenstern.

## 2026-10-20 · Run: Timer-Hintergrund, Rad bis 200 km (Fassung 2026-10-20-20)

- **Hintergrund**: Run nutzt denselben geblurrten, bläulichen Hintergrund wie der Timer, in jedem Design (auch Hell) mit heller Schrift auf dunkler Abdeckung.
- **Rad**: der Strecken-Regler geht bis **200 km** (5-km-Schritte, keine Marathon-Namen, keine Pace-Vorgabe); beim Wechsel zu Laufen wird die Strecke auf höchstens Marathon gekürzt. Leere Intervall-Karte beim Rad entfällt.

## 2026-10-20 · Run-Aufnahme im hellen Design (Fassung 2026-10-20-19)

- Titel und Zurück-Knopf der Run-Aufnahme stehen im hellen Design in heller Schrift auf dem dunklen Foto (vorher dunkle Schrift auf dunklem Grund).

## 2026-10-20 · Satz-Training: Zusammenfassung mit Steigerung, Vorschläge zum Steigern, besserer Kontrast im Run (Fassung 2026-10-20-18)

- **Fertig** (und der Haken oben) zeigt eine **Zusammenfassung**: je Übung der beste Satz heute und der Vergleich zur Einheit davor (▲ +5 kg · ▲ Wdh. mehr · = gleich · Erstes Mal), darunter Training speichern · Weiter trainieren · Beenden. Der Knopf wird hell, sobald der letzte Satz der letzten Übung eingetragen ist (oder alles geschafft ist).
- **Vorschläge zum Steigern** (`studioSteigerTipp`): gleiche Last seit mindestens 2 Wochen (mindestens 2 Einheiten) → etwa 5 % mehr, auf den Schritt der Übung gerundet; ohne Gewicht 2 Wiederholungen mehr. Zu sehen auf der BLOC-Seite unter der Übung (mit „Übernehmen“) und oben auf der Karte im Wisch-Bereich.
- **Run** (Aufnahme): dunkle Abdeckung über dem Foto, dunkles Glas für Werte, Karte und Knöpfe, helle Schrift, Intervall-Anzeige gut lesbar – auch auf hellem Foto und in jedem Design.

## 2026-10-20 · Fertig-Knopf im Satz-Training, Kalorien nur noch beim Laufen (Fassung 2026-10-20-16)

- **Satz-Training**: unten ein **Fertig**-Knopf, ausgegraut bis der letzte Satz der letzten Übung eingetragen ist, dann hell (Orange) mit kurzem Aufleuchten und Vibration; Antippen zeigt „Training geschafft“ (speichern · weiter · beenden). Die Zusammenfassung erscheint nicht mehr von selbst.
- **Kalorien**: Krafttraining und die anderen Bereiche werden nicht mehr geschätzt (zu ungenau). **Run** zeigt die geschätzten kcal während des Laufens (statt der bpm-Kachel), im Lauf-Ergebnis und im Lauf-Detail: Laufen = Ruheumsatz in der Zeit + 1,036 kcal je kg und km, Rad = MET nach Tempo; nur mit Körperdaten (sonst Link zum Eintragen). Der Rückblick „Dein Monat“ rechnet nur noch das Laufen.
- **Run-Aufnahme** bei Systemdesign (ohne gewählte Helligkeit) ist jetzt immer das dunkle Glas, nicht mehr die weiße Karte.

## 2026-10-20 · Satz-Training mit mehr Rückmeldung, BLOC-Zeichen orange (Fassung 2026-10-20-7)

- **BLOC-Zeichen** im Timer und im Satz-Training orange und größer.
- **Satz-Training**: Satzpunkte je Übung (gefüllt = erledigt, Ring = nächster Satz, springen beim Eintragen auf), Knopf wird kurz orange „Satz N gespeichert“, Ton und Vibration, Vibration beim Einrasten der Karte und in den letzten 3 s der Pause, Punkte oben füllen sich je fertiger Übung. Sind alle Übungen geschafft, erscheint **Training geschafft** mit Zahlen und den Knöpfen Training speichern · Weiter trainieren · Beenden.

## 2026-10-20 · Fortschritt, Training nach Sätzen zum Wischen, Zeiten je Übung im Timer-BLOC, Summit im Glas (Fassung 2026-10-20-5)

- **Reiter „Fortschritt“** (vorher „Körper“): Liniendiagramm-Symbol, Umschalter **Verlauf | Plan** (Verlauf zuerst).
- **Nach Sätzen** (LOS GEHTS auf der BLOC-Seite, auch Tipp auf eine Übung im BLOC): eigener Glas-Bereich (`js/22-satz-training.js`, Route `#satz/<BLOC>/<Nr>`). Eine Karte je Übung, **nach links/rechts wischen**, oben Punkte und „BLOC · 2 / 3“; Gewicht und Wiederholungen per großen Zählern, **Satz eintragen** speichert wie die Übungskarte, danach läuft die Satzpause, bei erreichtem Ziel springt es zur nächsten Übung; Anleitung nur eingeklappt. Die alte Übungskarte bleibt über Katalog und Adresse (`#studio/<id>`).
- **BLOC mit Timer**: je Übung **Sätze, Arbeitszeit und Pause** einstellbar (statt „3 × 8, 40 s“ fest); die Zeilen folgen der Wahl Nach Sätzen | Mit Timer.
- **Summit-Player** im selben Glas-Look wie Timer, Satz-Training und Run.

## 2026-10-20 · Fragen & Antworten als eigene Kachel, Zurück-Pfeile, Run auf einem Bildschirm, hellere Timer-Kulisse (Fassung 2026-10-20-4)

- **Fragen & Antworten**: eigene Kachel unter Run auf Training (Kaffee-Foto, `img/neu-faq.jpg`, Foto vom Nutzer aus Pexels), öffnet die Seite `#faq` mit allen Fragen aufgeklappt; unten auf Training steht der Bereich nicht mehr.
- **Zurück-Pfeil** jetzt auch bei Training, Kalender und Körper (oben links, führt zu Heute).
- **Run während des Laufens**: Zeit kleiner, vier Werte in einer Reihe, flachere Karte, drei Knöpfe nebeneinander – alles auf einem Bildschirm.
- **Run-Start**: Pace-Vorgabe (3:00 bis 10:00, 5-s-Schritte) und Ansagen (aus bis alle 10 km) per Schieberegler; die Zähler beim Intervall-Lauf sind auch im Hellen lesbar.
- **Timer läuft**: helles, bläuliches, geblurrtes Meer-Foto statt des dunklen Herbstwalds. **Hell-Modus**: Mobility & Stretch und Summit zeigen dieselben Bilder wie im Dunkel.

## 2026-10-20 · BLOC-Seite: erst wählen, wie trainiert wird (Fassung 2026-10-20-2)

- Über **LOS GEHTS!** steht jetzt die Wahl **Nach Sätzen | Mit Timer** (`p.startArt`, sonst die Art, mit der der BLOC angelegt wurde; `planStartArt`). Nach Sätzen öffnet die erste Übung (Gewicht × Wiederholungen eintragen), Mit Timer startet das Training mit Timer. Behebt: „Nach Sätzen“ + Selber bauen + Los geht’s landete im Timer.

## 2026-10-20 · Muskel-Auswahl, Workout-Planer mit BLOCs, Run mit Live-Karte, Plan mit mehreren Workouts, ein Plus beim Timer (Fassung 2026-10-20-1)

Aufgabenliste von Kevin (Promt2 plus Nachrichten).

- **Muskel** (Katalog-Filter, Selber bauen, Überrasch mich): „Gruppe“ und „Körper“ sind eine Auswahl. Chips (Brust, Rücken, Schultern, Arme, Bauch & Rumpf, Beine & Po) und Körperfigur sind gekoppelt (Chip wählt alle Zonen der Gruppe, die Figur leuchtet, und umgekehrt); „Cardio & Ausdauer“ lässt die Figur orange leuchten. `kkMuskelHTML`, `kkGrpToggle` in js/08-koerperkarte.js; gespeichert werden nur Zonen (alte Gruppen-Filter werden beim Start in Zonen umgerechnet). **Überrasch mich** hat dieselbe Auswahl (Muskel, Ausrüstung, Dauer) statt der Kategorie-Kacheln; `buildSurprise` filtert nach Zonen bzw. Cardio.
- **Workout-Planer** (BLOC-Seite): ein großes **LOS GEHTS!** startet direkt den Training-Bereich (Glas-Look, Satz eintragen = Gewicht × Wiederholungen werden gespeichert); Satz-/Timer-Umschalter und Timer-Start je Übung entfallen; oben Favorit · Kopie · Teilen; unten **Weitere BLOCs** (neu bauen, aus Meine, aus dem Katalog). Zwischen zwei BLOCs fragt das Training „Bereit für BLOC 2?“ (Pause mit Überspringen; `it.bloc` → `nextBloc` → `step.titel`). `p.folge`, `planMw`, `planKetteIds`.
- **Run**: Strecke per Regler von Frei bis Marathon (Halbmarathon bei 21), als **Lauf-Workout speicherbar** (`settings.runWorkouts`); Auto-Pause fest 5 s (keine Einstellung); Verlauf steht unten; neues Hintergrundfoto (Pexels 16949283, Läufer im Gegenlicht); Chips der Ansagen wieder lesbar; **Live-Karte** (`runLiveKarte`): selbstgezeichnete Straßen und Bäume als Kulisse, leuchtende Strecke, pulsierender Standort; keine Kartendaten, kein Netz.
- **Plan** (Körper): je Tag mehrere Workouts, Überblick als Raster (Wochen × Tage), große Tipps einklappbar mit Verweis auf Fragen & Antworten. Dasselbe Einklappen bei der Workout-Beschreibung im Deckblatt.
- **Timer**: ein einziges Plus „Neuer Timer“ (Zirkel › Runden › Übungen mit Anzahl, Zeit, Pause); Timer-Workout aus Blöcken und Einzelblöcke entfallen auf der Seite (vorhandene Daten bleiben).
- **Sonstiges**: Überrasch mich auf Heute wieder orange; Favoriten ohne Foto tragen ein Symbol; Workout-Listen kompakter; Mobility-Foto getauscht (ohne Gesicht im Profil). Schnelltest an die neuen Wege angepasst (Kalender-Prüfung schlägt auch in der Vorgängerfassung im Testfenster fehl).

## 2026-10-20 · Fragen & Antworten: Frage 18 präzisiert (Fassung 2026-10-19-10)

- Frage 18: „BLOC schlägt deshalb keine Programme nach Geschlecht vor“ (statt „trennt nicht nach Geschlecht“); nur die Kalorien-Schätzung nutzt das Geschlecht optional für den Ruheumsatz. Entwurf und `faq.js` angepasst (Deutsch und Englisch).

## 2026-10-20 · Fragen & Antworten: fünf neue Fragen, neue Gruppe „Trainingsplan & Unterschiede“ (Fassung 2026-10-19-9)

- **Neu** (aus `docs/FAQ-ENTWURF.md`, Fassung 3 der Sportwissenschaft-Sitzung): Frage 14 Eiweiß, 15 wann mehr Eiweiß, 16 Pulver/Riegel (Gruppe Ernährung); neue Gruppe **Trainingsplan & Unterschiede** mit 17 Trainingsplan aufbauen (Blocklänge, Entlastungswoche, „Was folgt danach?“; Praxisaussagen sind als nicht belegt gekennzeichnet) und 18 geschlechtsspezifische Unterschiede. Quellen F29–F46 neu (F1–F28 unverändert), Liste in der App und in `quellen.html` (DE/EN).
- Frage 17 nennt, dass die **Plan-Seite im Reiter „Körper“** auf diese Antwort verweist (die Verlinkung baut die Design-Sitzung).
- Prüfung: die Texte sind in eigenen Worten, Zahlen nur mit Quelle, Hinweise zu Nieren, Älteren und Erkrankungen verweisen an Ärztinnen/Ärzte. Drei Formulierungen mit „ich habe gelesen“ im Entwurf habe ich neutral gefasst („in den ausgewerteten Quellen“), weil die App keine Ich-Stimme hat. Prüfvermerke („geprüft“, „Zusammenfassung gelesen“) stehen nicht in der App-Liste.
- `faq.js` erzeugt mit dem Umwandlungs-Skript (nicht von Hand ändern); die Einheitstest-Prüfungen sind für beliebig viele Fragen und Gruppen offen.

## 2026-10-20 · Hintergrundfotos für Run und Training (Fassung 2026-10-19-8)

- **Run** (Modern): hinter der Seite liegt jetzt das Waldlaufpfad-Foto (Pexels 31932520, 400×600, geblurrt) in Hell und Dunkel statt der bisherigen zwei Fotos.
- **Training** (Timer-Player, Modern): geblurrtes, abgedunkeltes Herbstwald-Foto (Pexels 35506330) hinter dem Glas; beide Bilder im Vorabcache. Keine Person, kein Gesicht erkennbar. Summit-Player folgt.

## 2026-10-19 · Run: eigener Lauf mit Pace-Vorgabe, Aufnahme im Glas-Stil, FAQ als Ganzes einklappbar (Fassung 2026-10-19-7)

- **Eigener Lauf** (Run-Seite, Modern): Ziel-Distanz (frei, 3, 5, 10, 15, 21 km) und optional eine **Pace-Vorgabe**; nach jedem Kilometer sagt die App (auch ohne regelmäßige Ansage), wie viele Sekunden man zu langsam oder schneller als geplant war (`runPaceHinweis`, Einheitstest). Weniger Text auf der Seite (Beschreibungen ausgeblendet).
- **Aufnahme** (Modern): schwebende Texte auf dem geblurrten Foto statt weißer Karte, Glas-Kacheln für Strecke, Pace, Tempo jetzt und einen bpm-Platzhalter, Glas-Knöpfe (Abdunkeln, Pause, Beenden); „Ansagen aus“ ist als Lautsprecher-Symbol oben rechts.
- **FAQ** unten auf Training: der Bereich lässt sich als Ganzes ein- und ausklappen; der Hinweis „keine Beratung“ bleibt sichtbar.
- Zusammen mit den Paketen der anderen Sitzungen (Einführung, Einstellungen, Klänge, BLOC-Namen: -19-5/-6 und 3ba0680; Figur Thoracic Rotation).

## 2026-10-19 · Figur Thoracic Rotation klarer (Fassung 2026-10-19-6)

- **Brustwirbelsäule drehen (Vierfüßler)**: Die drehende Hand ist jetzt der vordere, volle Arm (vorher war es der blasse hintere, deshalb wirkte die Figur unklar). Start: Ellbogen unter der Brust Richtung Boden, Hand hinter dem Kopf, Blick zum Boden. Ende: Brustkorb geöffnet, Ellbogen zur Decke, Kopf nach oben (Blick folgt dem Ellbogen). Nur die Posen in daten.js geändert, kein Animations- oder Skelettcode.
## 2026-10-19 · Training im dunklen Glas-Design, FAQ einklappbar (Fassung 2026-10-19-5)

- **Timer-Training (Player)** in Modern: in allen Phasen dasselbe ruhige dunkle Glas-Design mit sanften Farbverläufen, die Farbe wechselt nicht mehr zwischen Übung und Pause (nur die Beschriftung); Texte schweben ohne Kachel, der Trennstreifen (Fortschrittsleiste) entfällt, oben steht klein BLOC, Knöpfe als Glas, Hauptknopf weiß; die Figur ist während der Übung größer (`phaseVars` in js/19-timer-motor.js, CSS in layout-new.css). Classic-Pfad unverändert (nur Schnelltest).
- **Fragen & Antworten** unten auf Training ist als Ganzes einklappbar (zu beim Öffnen).
- Offen (Hintergrundfoto Herbstweg für Timer/Summit wartet auf die Recherche; Summit-Player und Run-Live folgen).

## 2026-10-19 · Einführung mit Sprache, Name, Gewicht, Größe und Aufbau; schlankere Einstellungen; zwei Klänge (Fassung 2026-10-19-7)

Aufgabenliste von Kevin, Teil „IT“.

- **Einführung** (`js/14-einfuehrung-sicherung.js`): neue Seiten vorn – **Sprache** (wirkt sofort), **Über dich** (Name, Gewicht, Größe; freiwillig, nur lokal; `settings.name`, `settings.koerper.kg/cm` – dieselben Felder wie die Kalorien-Schätzung; Eingaben werden geprüft, unplausible Werte überschreiben nichts; Name auch in den Körperdaten änderbar, erscheint in der Begrüßung auf Heute) und **So ist BLOC aufgebaut** (selbstgezeichnetes SVG-Schaubild Übung → BLOC → Workout → Trainingsplan nach Kevins Vorlage, Beschriftung für Screenreader). Danach wie bisher Katalog, Aufwärmen, Summit.
- **Einstellungen** (`js/17-aufwaermen-einstellungen.js`): Fokus „Bereiche unter Training“ samt Reihenfolge-Knopf und die Aussehen-Auswahl entfernt; weniger Text (Beschreibungen unter den Schaltern weg). Ein früher gespeichertes `settings.fokusAus` bleibt liegen, wird aber nicht mehr beachtet (alle Bereiche sichtbar). **Countdown-Pieps und Bildschirm anlassen sind immer an** und nicht mehr einstellbar (die Abfragen entfallen); **Vibration** nicht mehr einstellbar, bleibt beim bisherigen Wert (Standard: an) – Kevins Satz dazu war mehrdeutig („Vibration aus“?), bitte bei Gelegenheit bestätigen.
- **Klänge**: nur noch **Klangschale** und **Triangel** (Standard Klangschale); `migrateSound` setzt jeden anderen gespeicherten Klang auf Klangschale (Xylophon, Glocke u. ä. auf Triangel). „Raumklang“ bleibt.
- **Namen**: neue Pläne heißen „BLOC 1, BLOC 2 …“ (`planDefault`, Deutsch und Englisch); gespeicherte Namen bleiben.
- **„Lange nicht gesichert“**: BLOC macht ohnehin alle 7 Tage einen Schnappschuss auf dem Gerät (IndexedDB, `snapPruefen`). Die Datei-Erinnerung erscheint deshalb nur noch bei eigenen Inhalten, **nach 60 Tagen** ohne Datei (vorher 14), erst nach einem ersten Schnappschuss; das × blendet sie **30 Tage** aus (vorher nur für die Sitzung). Text kürzer („Datei-Sicherung“).
- Tests: Einheitstest +5 Prüfungen (Klänge, Namen, Einführung/Profil, Schaubild, Erinnerung); Schnelltest an die entfallenen Einstellungen angepasst.

## 2026-10-19 · Nur noch Modern, Reiter „Körper“ mit Plan und Fortschritt, ruhigere Karten (Fassung 2026-10-19-4)

Aufgabenliste von Kevin (Wochenend-Dokument), erster Teil. Vorab gesichert: Git-Tag `sicherung-vor-modern-only-2026-10-19` auf GitHub und Zip `BLOC-Sicherung-2026-10-19-vor-Modern-only.zip` auf dem Desktop (Stand Fassung 2026-10-19-3).
- **Classic abgeschafft**: es gilt immer Modern (`LAYOUT_NUR_MODERN` in js/03-router.js; alte Stände ohne `settings.layout` werden zu Modern). Nur der Schnelltest (`?schnelltest`) prüft noch die alten Wege und bleibt in Classic; sie sind jetzt unerreichbarer Code und werden später entfernt, sobald der Schnelltest auf Modern umgeschrieben ist.
- **Untere Leiste** wieder schwebend und leicht transparent wie vorher (die feste, deckende Variante aus -25 ist zurückgenommen). Vierter Reiter heißt **Körper** (Figur-Symbol) statt Fortschritt.
- **Körper** (neu, js/21-koerper.js): zwei Seiten unter einem Reiter, umschaltbar: **Plan** (Tipps, Wochen 4/6/8/12, Trainingstage, je Tag ein Workout aus Meine Workouts/Katalog/Run/Zufall, „In den Kalender eintragen“ legt normale Kalender-Einträge ab dem nächsten Montag an) und **Fortschritt** (die bisherige Statistik). Einheitstest für die Planlogik.
- **Heute**: „Aus deinen Favoriten wählen“ erscheint nicht mehr; die Karte steht nur noch, wenn heute etwas geplant ist. Favoriten haben nur noch bei Workouts aus dem Katalog ein Foto, sonst eine ruhige Glas-Kachel mit Namen.
- **Überrasch mich** dezenter (Baukasten: Karte wie „Selber bauen“ mit kleinem orangen Rahmen; Heute: beide Knöpfe als Glas, „Überrasch mich“ mit orangem Rahmen). Gewählte Übungen im Baukasten bekommen einen leichten grünen statt grauen Rahmen.
- Bild `neu-p-liegestuetz-halle` (Personen mit Masken) entfernt und durch `neu-p-liegestuetz-feld` ersetzt.
- Offen aus der Liste: Glas-Optik für Training/Run/Timer/Summit, Muskel-Filter mit Körperfigur, Timer vereinfachen, Workout-Planer, Listen kleiner, Run-Konfiguration; Einführung, Einstellungen, Sicherungshinweis, Namen „BLOC n“ (IT-Sitzung), FAQ-Erweiterung und Thoracic-Rotation-Figur (Sportwissenschaft), Hintergrundfotos (Recherche).

## 2026-10-19 · Favoriten: Bauch/Core und Brust mit passenden Fotos (Fassung 2026-10-19-3)

- Fünf neue Pool-Fotos (Pexels, 600–900 px, 50–73 KB, Gesicht nicht erkennbar geprüft): **Bauch/Core** hell `neu-h-core-1` (hängendes Beinheben), `neu-h-core-2` (Ab-Roller), dunkel `neu-d-core` (Ab-Wheel); **Brust** hell `neu-h-brust-1` und `-2` (Liegestütze im Park). Bildausschnitt je Foto gesetzt. Nicht übernommen: drei Fotos, auf denen ein Gesicht im Profil erkennbar wäre (`4803930`, `4804031`, `416747`).
- Die Pool-Bilder werden bewusst erst beim ersten Ansehen zwischengespeichert (nur die Titelbilder stehen im Vorabcache).

## 2026-10-19 · Fragen & Antworten unten auf der Seite Training (Fassung 2026-10-19-1)

- **Neu**: 13 Fragen in drei Gruppen (Grundlagen & Einstieg · Trainingseffekte & Mechanik · Ernährung & Stoffwechsel), Deutsch und Englisch, je Frage Kurzantwort, Stichpunkte, „Studienlage“ und Quellen. Aufklappbar mit `<details>`/`<summary>` (Tastatur und Screenreader ohne eigenes Skript), alles zugeklappt; der Hinweis „allgemeine Informationen für gesunde Erwachsene, keine individuelle Beratung, Stand Oktober 2026“ steht immer sichtbar darüber. Dazu ein aufklappbares **Quellenverzeichnis** (27 Quellen, Links nur als Textlinks, öffnen erst beim Antippen, `rel="noopener noreferrer"`, ohne Referrer).
- **Inhalt**: `faq.js` (`window.BLOC_FAQ`), erzeugt aus `docs/FAQ-ENTWURF.md` (Fassung 2; Texte der Sportwissenschaft-Sitzung, in eigenen Worten, Quellen nur genannt). Änderungen im Entwurf machen und neu erzeugen. Anzeige: `faqHTML()` in `js/05-suche.js`, Beschriftungen in `texte.js` (`faq…`), Stile am Ende von `app.css`. Quellen heißen in der App **F1–F28** (Nummer 13 frei), weil `quellen.html` eigene Nummern hat; dort steht die Liste zusätzlich in beiden Sprachen.
- Seite Training gibt es nur im Aussehen „Modern“; im Aussehen „Classic“ ist der Bereich nicht sichtbar. Nichts wird nachgeladen oder gespeichert.
- Einheitstest: zwei neue Prüfungen (Daten vollständig/zweisprachig, Anzeige zugeklappt, Links nur https mit noopener); der Lauf wartet nach Prüfungen mit Versprechen 250 ms (Wettlauf zwischen zwei Test-Rahmen).
- Offen: Quellen am Original lesen (Kevin), ACSM-Stand 2026 und WHO sind am Original bestätigt, die übrigen Quellen nur per Crossref auf Existenz geprüft.

## 2026-10-19 · Run (Modern): Stil nach Vorlage – Höhenlinien, Glas-Kacheln, weißer Start, Strecke mit Zwischenwerten (Fassung 2026-10-19-2)

- **Start-Seite**: hinter dem geblurrten Foto liegen selbst berechnete **Höhenlinien** (`runHoehenlinien`, reine Zierde, keine Kartendaten); Strecke gesamt und Anzahl der Läufe als **Glas-Kacheln**, Laufen/Rad als Glas-Pille, **großer weißer Start-Knopf**. Glas = halbtransparent mit Blur, ohne `backdrop-filter` eine deckendere Fläche.
- **Lauf-Details**: die Strecke als weiße Linie mit Punkten bei jedem Kilometer und kleinen Glas-Chips „3 km · 5:35 /km“ (`runStreckeNeu`, aus den vorhandenen Punkten und Kilometerzeiten; Chips nahe am rechten Rand klappen nach links). Statt der Puls-Werte der Vorlage stehen Pace-Werte, weil die App keinen Puls misst. Keine Kartenkacheln, kein Netz.
- Hell und Dunkel (inkl. „System“) geprüft; Fassung 2026-10-19-2. Außerdem: der Kalender-Test im Schnelltest nimmt einen Tag ohne „heute“, weil an einem Tag mit erledigten Trainings (montags nach den Vortests) das Abhaken ein Zurücknehmen war.

## 2026-10-16 · Favoriten: Bilder passend zum Inhalt (Fassung 2026-10-16-26)

- **Foto-Wahl nach Inhalt** (Modern, Heute › Favoriten): `workoutThema()` (js/08-koerperkarte.js) bestimmt je Workout das Thema, zuerst über den Namen (Bauch/Core, Rücken/Zug, Brust, Schulter, Arme, Beine; „Cardio/Full Body/HIIT“ = gemischt), sonst über die größte Muskelgruppe. Mobility bekommt Dehnen-Bilder, Timer Hallenbilder, Fitnessstudio-Workouts Studio-Bilder; je Thema ein eigener Pool in Dunkel und Hell (`FOTO_POOL`/`FOTO_POOL_HELL`, `favFotoPool` in js/10-gemeinsam.js). Kein Bild doppelt, solange es freie gibt. Neuer Einheitstest (38).
- Helle Favoritenkarten: der warme Verlauf beginnt früher und deckt die Schrift besser.
- Noch offen: weitere Motive (Bauch/Core dunkel, Brust hell) – dafür fehlen passende Fotos im Vorrat; die Recherche läuft.

## 2026-10-16 · Modern: feste Leiste, Run-Seite mit Blur-Foto, lockere Begrüßung, Classic/Modern (Fassung 2026-10-16-25)

- **Untere Leiste** (Modern) jetzt fest am unteren Rand über die volle Breite mit eigenem, deckendem Hintergrund (Rückmeldung eines Testers): nichts scheint mehr durch, Pille und runder Hauptknopf bleiben, die Seiten haben unten Polster.
- **Run-Seite** (Modern): das Läuferfoto liegt geblurrt hinter der ganzen Seite (dunkel: Gegenlicht-Läufer `bereich-run.jpg`, hell: Waldweg `neu-h-trail.jpg`, Pexels 32798750), Kopf ohne eigenes Foto, Statistik und Verlauf als Karten; **während des Laufens** steht alles in einer weißen Karte (im dunklen Modus bleibt sie weiß, „Nacht“ bleibt dunkel).
- **Begrüßung** auf Heute: statt „Guten Morgen/Tag/Abend“ lockere Varianten (Moin, Servus, Grüß dich …; Englisch: Hey, Hi there …) aus `gru…Liste` in texte.js, pro Tag und Tageszeit stabil.
- **Umbenannt**: „Klassik“ heißt jetzt **Classic**, „New“ heißt **Modern** (Einstellungen, Texte, README); die Speicherwerte `classic`/`new` bleiben, alte Stände laufen weiter.
- Offen: Karten-Ansicht der Lauf-App nach Referenzbild (liegt mir nicht vor, eine echte Karte bräuchte Netz), FAQ-Bereich (wartet auf den Entwurf der Sportwissenschaft), Bilder inhaltlich den Workouts zuordnen (folgt).

## 2026-10-16 · Hell: helle Karten und Fotos, Gerätechips, Kalender-/Katalog-Kopf, Lesbarkeit (Fassung 2026-10-16-24, Nummer -23 hatte zuvor schon die Tempo-Korrektur der Figuren)

- **Geräte-Chips** unter der Figur im Info-Fenster einer Übung (Symbol aus `EQUIP_ICON` plus Name der Ausrüstung, DE/EN über die vorhandenen Gerätenamen); im Timer-Fenster (live) keine. Neuer Einheitstest (37).
- **Hell**: Karten auf Training und Favoriten als helle Karte (Foto oben, unten warm-heller Verlauf, dunkle Schrift); `FOTO_POOL_HELL` (10 neue Fotos `img/neu-h-*.jpg`, 900 px, 30–78 KB) wird im hellen Modus statt des dunklen Pools zugeteilt, jeweils mit Bildausschnitt (`FOTO_FOKUS`). Run bleibt in beiden Modi beim klassischen Läuferbild; Baukasten und Titelbilder unberührt. Vorrat: BilderBloc (Pexels), Belege liegen in den Quellenlisten, `quellen.html` noch offen.
- **Kalender und Katalog** (New) bekommen einen Fotokopf (`neu-d-kalender`/`neu-d-katalog` dunkel, im Hellen `neu-h-kettlebell`/`neu-h-halle`), `bereichKopfNeuHTML` mit Option `opt`. Die Wochenansicht holt den heutigen Tag beim Öffnen ins Bild, wenn er unter der Leiste läge.
- **Lesbarkeit**: „Meine Woche“-Untertitel bricht um statt abzuschneiden; Heute-Kopf im Hellen: Datum mit hellem Schein, Logo dunkleres Orange (3,7:1), Kopfsymbole als helle Kreise; Hinweiskarte „Damit deine Daten nicht verloren gehen“: Text, × und Link ≥ 4,5:1 (`--link-ink`).
- Die sechs neuen Titelbilder stehen im Vorabcache (`GRUNDGERUEST`), die übrigen helle Fotos werden beim ersten Anzeigen geladen.

## 2026-10-16 · Figuren feiner („Klein“) (Fassung 2026-10-16-22)

- **Strichfiguren** etwas feiner und ruhiger, nur CSS in `app.css` (Block „Strichstärken der Figur“, Variablen `--illu-strich` 5,2 · `--illu-rumpf` 8,4 · `--illu-brust` 11 · `--illu-hals` 4,4 · `--illu-boden` 1,8; vorher 6 / 9,5 / 12,5 / 5 / 2). Zum Zurücknehmen die Werte ersetzen.
- **Boden**: bei kleinen Figuren durchgezogen und dünn, bei großen (Übungsinfo, Timer-Vorschau, Summit-Karte) gepunktet. **Hinterglieder** lesbarer (Deckkraft .55 statt .45).
- Die **Lücke um den vorderen Arm** (Maske) folgt jetzt der Armstärke (Strich + 3, also gleich breit wie vorher); kein JS geändert, Posen (`daten.js`) und Timer-Farben unberührt.
- Der **Schnelltest** startet mit `?schnelltest` weiter im klassischen Aussehen (seit -18 beginnt ein frischer Start sonst in New + Dunkel und die klassischen Prüfungen schlugen fehl); 39/39 und Einheitstest 36/36.
- Bewusst nicht dabei: oranger Kopf, Muskelzonen-Farbe, Gerätesymbole, Körperkarte (Mockup liegt außerhalb von BLOC, wartet auf Entscheidung).

## 2026-10-16 · New: Bildausschnitt je Foto, New + Dunkel als Start (Fassung 2026-10-16-18)

- **Bildausschnitt**: `FOTO_FOKUS` / `fotoFokus` in `js/03-router.js` legt je Foto fest, welcher Streifen auf den flachen Karten und Kopfbildern sichtbar bleibt; Summit zeigt jetzt Reck, Meer und Radfahrer statt nur Himmel. Das doppelte Reck-Foto (`neu-p-freiluft-leiter`) ist aus dem Summit-Pool entfernt.
- **Frischer Start** (nichts gespeichert oder „Alles zurücksetzen“): Aussehen **New** und Helligkeit **Dunkel** (`frischDB` in `js/01-basis.js`). Bestehende Stände und Sicherungen ohne diese Felder bleiben Klassik/unverändert.

## 2026-10-16 · New: mehr Luft, Kopffoto wie Training, ruhige Run-Seite (Fassung 2026-10-16-17)

- **Abstand** zwischen den Bereichskarten auf Training 20 px.
- **Kopffoto der Bereichsseiten** ist dasselbe Bild wie die Karte auf Training (`bereichFotosNeu`, gemeinsame Zuteilung, wechselt täglich, kein Bild doppelt). Run bekommt im Kopf ein Foto aus dem Run-Pool, die Karte auf Training bleibt ohne Foto.
- **Run-Seite** ruhiger: keine Karte um die Kilometerzahl, flache Verlaufszeilen, Papierkorb dezent.

## 2026-10-16 · New: Timer, Summit, Mobility und Run wie im Entwurf, Run ohne Foto (Fassung 2026-10-16-15)

- **Kopf der Bereichsseiten** in New (`bereichKopfNeuHTML`, `js/05-suche.js`): Foto mit Zurück (führt zu Training) und Suche, darunter Zeile in Großbuchstaben und großer Titel; das „?“ der Seite sitzt rechts daneben. Gilt für Timer, Summit, Mobility & Stretch und Run.
- **Timer-Seite**: große Abschnittstitel, flache Zeilen mit großem Play-Kreis (Blöcke kleiner und grau), Seitentext ans Ende gestellt.
- **Reiter als Pille** (`.rz`) auf Summit, Mobility & Stretch und Workout.
- **Run auf Training ohne Foto**: ruhige dunkle Karte mit eigenen Höhenlinien (SVG, keine Karte, keine Daten).
- Favoriten-Fotokarten auf Heute kleiner (132 × 156 px statt 156 × 196) und der Foto-Kopf niedriger (228 px Mindesthöhe statt 300); Meine Woche liegt weniger tief im Foto und ist etwas größer (Fassung 2026-10-16-16).
- Hinweis: Der Schnelltest „drei Timer in 40 Minuten sind ein Training“ schlägt zwischen 00:00 und 00:40 fehl, weil die Einträge dann vor Mitternacht liegen; das ist unabhängig von der Änderung.

## 2026-10-16 · New: minimalistischer (Fassung 2026-10-16-10)

- Nach der Durchsicht des UX-Designers (nur CSS, Block „Minimal“ am Ende von `layout-new.css`): ein gemeinsamer Foto-Verlauf (`--foto-fuss`) statt mehrerer Lagen und Bereichsschimmer, keine Ränder und Schatten auf Fotokarten (Schatten nur für Pille und Hauptknopf), kein Textschatten, Symbolfelder neutral außer Workout (orange) und Mobility (grün), Pfeil ohne Kreis, Kopfsymbole und Woche ohne Glas, Kopf-Verlauf auf zwei Lagen (Gruß bleibt auch in Hell lesbar), Builder-Foto ohne Weichzeichner, `.gn-play` nur als orangenes Dreieck (der Hauptknopf ist der einzige gefüllte Kreis).

## 2026-10-16 · New: ein Hauch Farbe auf Training und bei den Favoriten (Fassung 2026-10-16-8)

- Bereichskarten auf Training im bisherigen dunklen Foto-Stil, dazu je Bereich ein zarter Farbschimmer (Orange Workout, Grün Mobility, Blau Timer, Gold Summit, Violett Run); farbige Symbolfelder nur bei Workout und Mobility, die übrigen einfarbig (Fassung 2026-10-16-9). Favoriten tragen dieselben Farben nur als schwacher Schimmer von unten (`data-art`). Zwischenstände mit stärkerer Farbe waren zu bunt.

## 2026-10-16 · Feinauswahl sichtbar, Fotos nach Ort (Fassung 2026-10-16-5)

- **Überrasch mich › Feinauswahl**: Beim Aufklappen springt das Fenster jetzt so, dass die Feinauswahl oben steht und ihr Inhalt zu sehen ist. Vorher klappte sie zwar auf, der neue Inhalt lag aber unter dem Fuß der Leiste und wirkte, als passiere nichts (`spFeinZeigen`, `js/13-teilen-editor.js`).
- **New, Fotos nach Ort**: Workouts aus dem Fitnessstudio (mindestens eine Übung mit Geräten, `katWoOrt`) bekommen Studio-Bilder (Hanteln, Gewichtsblock, Halle), Freiluft-Workouts Anlagen und Meer; das Freiluft-Pool enthält kein Studio-Bild mehr. Reichen die Bilder einer Art nicht, kommen zuerst verwandte Arten dran, dann alle (Fassung 2026-10-16-4, mit `fotosZuteilen`).

## 2026-10-16 · New: kein Foto doppelt (Fassung 2026-10-16-3)

- **`fotosZuteilen`** (`js/03-router.js`, Pool `FOTO_POOL`): Favoriten und die Bereichskarten auf Training bekommen ihre Fotos so zugeteilt, dass kein Bild doppelt vorkommt, solange es freie gibt. Erst das nächste freie Bild der eigenen Art (ab einem festen Startpunkt), danach das nächste freie aus allen anderen. Die Vergabe läuft nach Schlüssel sortiert, damit sie stabil bleibt. Geprüft mit 20 Favoriten gleichzeitig: 20 verschiedene Bilder.

## 2026-10-16 · New: Heute wie im Entwurf (Fassung 2026-10-16-1)

- **Kopf von Heute** in New: Foto-Kopf (`img/neu-kopf.jpg`) mit dem BLOC-Schriftzug oben links, Symbolen oben rechts (Hell/Dunkel/Nacht, Suche, Einstellungen), Datum und Gruß (Guten Morgen/Tag/Abend, ohne Namen: die App kennt keinen); oben links abgedunkelt, warmer Verlauf von rechts unten, unten weich in die Seite übergehend. Die Woche liegt darüber (`.woche-neu`).
- **Karte „Heute geplant“** (`heroNeuHTML`): kompakt mit rundem Start-Knopf; ohne Plan „Bereit für dein Training?“ (gleiche Logik wie der Kopfblock, gleiches `data-herostart`).
- **Favoriten** als Fotokarten in einer Reihe zum Wischen (156 × 196 px, `favItemsHTML`): Foto nach Art (Timer, Mobility, Workout Freiluft/Studio, Summit), Bereich, Name, Dauer. Danach der Workout-Builder.
- Neue Fotos `img/neu-kopf.jpg`, `img/neu-freiluft.jpg` und ein Pool `img/neu-p-*.jpg` (in `sw.js` vorab gespeichert). Favoriten nehmen je Art ein stabil gewähltes Foto aus dem Pool (gleicher Favorit = gleiches Bild); die Bereichskarten auf Training wechseln ihr Foto von Tag zu Tag (Fassung 2026-10-16-2).

## 2026-10-15 · Durchsicht mit vier Prüfern: Fehler und Kontraste behoben (Fassung 2026-10-15-9)

- **Layoutwechsel** in den Einstellungen zeichnet jetzt auch die untere Leiste neu (vorher blieb die alte Leiste stehen, bis man weiternavigierte).
- **Rekord**: mehr Wiederholungen bei gleichem Bestgewicht zählt als Rekord (`wBest` in `studioBestwerte`), auch über 10 Wiederholungen; Einheitstest dazu und zu `migrateTheme`.
- **New**: Hauptknopf im Kalender nimmt in der Wochenansicht „heute“ (nicht den zuletzt im Monat gewählten Tag); ohne Workout (Fokus) kein Start-Knopf und kein Bauen-Eintrag zu ausgeblendeten Bereichen; Hell/Dunkel-Knopf läuft Hell → Dunkel → Nacht; `#training` in Klassik führt zu Heute; `builderAuto` wird außerhalb des Baukastens gelöscht; Reihenfolge der Bereiche auch in Einstellungen › Fokus, zeichnet Training neu, Texte nennen „Training“ statt „Startseite“.
- **Kontrast/Formen** (`layout-new.css`): aktiver Reiter in Hell mit `--accent-ink`, Hauptknopf mit `--accent-ink`, Pille 91 % deckend mit Rückfall ohne `color-mix`, Fotokarten mit stärkerem Verlauf und Textschatten, `.btn`-Padding mit Spezifität 0 (Kompaktleisten gewinnen wieder), Wochenpunkte „frei“ mit sichtbarem Ring, Kalenderpunkte wieder 16 px, Kopfsymbole 48 px, Builder-Foto mit 1,5 px Weichzeichner, Beschriftung der Reiter kürzt statt zu überlaufen.
- **Texte**: WHO-Hinweis vollständig und ohne „keine Diagnose“, Pace-Tendenz beschreibend („Im Schnitt … schneller … Strecke, Wetter und Tagesform spielen mit“), Nacht-Hinweis ohne Wirkversprechen, Sicherungs-Hinweis allgemeiner, Steigerungsvorschlag mit „nur, wenn die Technik sauber blieb“.
- **Aufgeräumt**: ungenutztes `img/neu-kopf.jpg`, toter Selektor `#pl-counter`, Kommentare; C60-Hinweis wird beim Schließen gespeichert.
- **Offen** (Entscheidung beim Nutzer): Pace nach Distanz gewichten; Aufwärmen/Dehnen-Chip und gemeinsame Vorschau; Sätze je Muskelgruppe; Name „New“; Foto-Einzelbelege in `quellen.html`; `20-walzen-start.js` umbenennen.

## 2026-10-15 · New: Bedienung wie im Entwurf (Fassung 2026-10-15-8)

- **Leiste** in New: Pille mit vier Reitern (Heute · Training · Kalender · Fortschritt, aktiver Reiter orange) und rechts daneben ein runder **Hauptknopf**: Heute = Training starten (heute eingeplant: dieses Training, sonst gleich „Überrasch mich“), Training = Bauen (Überrasch mich, Selber bauen, Timer, Summit), Kalender = Hinzufügen, Fortschritt = keiner (`hauptAktionNeu`, `js/03-router.js`).
- Die Leiste steht in New nur auf den vier Hauptseiten (nicht mehr auf Suche, Einstellungen und den Bereichslisten); die Hauptseiten haben keinen Zurück-Pfeil.
- **Kopfzeile:** Heute = Hell/Dunkel-Knopf, Suche, Einstellungen; Training = Suche, Einstellungen; Fortschritt = Einstellungen. Titel „Kalender“ und „Fortschritt“ wie die Reiter.

## 2026-10-15 · Statistik ruhiger und vorsichtiger (Fassung 2026-10-15-7)

- **Serie** heißt jetzt „n Wochen in Folge mit Training“ (gezählt wird jede Woche mit mindestens einem Training; die laufende Woche bricht die Serie nicht ab).
- **Pace-Tendenz** („Du wirst schneller …“) erscheint erst ab vier Läufen von mindestens 1 km und ab 5 s Unterschied (vorher 2 Läufe, 3 s): Strecke, Wetter und Tagesform schwanken stark.
- **Geschätztes 1RM** (Epley) rechnet höchstens mit 10 Wiederholungen: darüber wird die Schätzung unzuverlässig. Gespeichert wird dadurch nichts; Bestwerte können bei sehr hohen Wiederholungen niedriger angezeigt werden als vorher.
- Nicht übernommen: Sätze je Muskelgruppe statt Prozent. Der Verlauf (`history`) kennt nur die Übungen, nicht die Sätze; das ginge nur aus den gespeicherten Trainings und ist ein eigener Schritt.

## 2026-10-15 · New: vier Ziele unten, Seite „Training“, Workout-Builder, Fotos (Fassung 2026-10-15-6)

- **Navigation im Aussehen „New“** (nur dort, Klassik bleibt): unten Heute · Training · Kalender · Fortschritt; Suche und Einstellungen als Symbole in der Kopfzeile von Heute und Training (`kopfSymboleNeu`); in den Bereichslisten leuchtet „Training“. Neue Route `#training` (`renderTraining`, `js/05-suche.js`) mit den Bereichen als Fotokarten und einer Suchzeile.
- **Heute in New:** die Bereichsliste entfällt, an ihrer Stelle steht der **Workout-Builder** (Foto, „Überrasch mich“ löst im Baukasten gleich das Fenster aus, „Selber bauen“ die Übungsauswahl; `builderAuto` in `js/11b-katalog.js`). Kopfblock mit warmem Verlauf von rechts unten.
- **Fotos** (laut Nutzer Pexels, unverändert): `img/neu-workout.jpg`, `neu-mobility.jpg`, `neu-timer.jpg`, `neu-summit.jpg`, `neu-run.jpg`, `neu-builder.webp` (in `sw.js` vorab gespeichert). Einzelbelege liefert der Nutzer nach.

## 2026-10-15 · C60 entfällt, Aussehen „New“ neben „Klassik“ (Fassung 2026-10-15-5)

- **C60 ersatzlos entfernt** (Kassetten-Look): CSS von rund 2.690 auf rund 2.220 Zeilen (alle `:root[data-vintage]`-/`kodak`-Regeln, Walzenzähler `.tc`/`.odo-*`, Kassetten-Etikett, `kodak-word`), im Code `isVintageTheme`, `KODAK_BADGE`, der Walzenzähler-Teil von `js/20-walzen-start.js` (die Datei bleibt, dort liegen weiter Timer-Takt, Pause, Beenden und der Service-Worker-Start), die Texte `thKodak` und der C60-Satz in `themeInfo`. Gespeichertes `kodak` (auch die alten Retro-Namen) wird in `migrateTheme` zu `light`; ein einmaliger, schließbarer Hinweis steht auf der Startseite (`c60HinweisHTML`, `c60WegTitel`/`c60WegText`).
- **Aussehen „New“** als zweites Layout: `settings.layout` (`classic` | `new`, fehlt = Klassik), gesetzt als `data-layout` in `applyTheme`. Auswahl in Einstellungen › Darstellung: Zeile „Aussehen“ (Klassik · New) und eigene Zeile „Helligkeit“ (System · Hell · Dunkel · Nacht in vier Spalten). Neue Datei `layout-new.css` (in `index.html` und `GRUNDGERUEST` eingetragen), nur Regeln unter `:root[data-layout="new"]`: größere Rundungen mit kleiner Ecke oben links, ruhige Konturen, Pillen-Auswahl, runde Symboltasten, Wochenpunkte (weiß = frei, orange = trainiert, Ring = geplant), untere Leiste als schwebende Pille mit Milchglas (deckender Rückfall ohne `backdrop-filter`) und orangenem aktivem Reiter, Fenster mit größeren Rundungen.
- Navigation, Inhalte und Abläufe sind unverändert; Standard bleibt Klassik. Fotos aus dem Entwurf sind noch nicht eingebaut (Lizenzbelege liefert der Nutzer nach).

## 2026-10-15 · Timer: Übung orange, Pause weiß, kleines BLOC-Zeichen; Ton nach Hintergrund (Fassung 2026-10-15-4)

- **Timer-Farben** (`phaseVars`, `js/19-timer-motor.js`): Übung (Belastung) auf BLOC-Orange mit weißer Schrift, Pause, Blockpause und Vorbereitung auf Weiß mit dunkler Schrift. Oben unter der Leiste steht ein kleines „BLOC“ (`.pl-logo`): weiß auf Orange, orange auf Weiß; im Querformat und in den Vintage-Designs aus. Die Vintage-Designs (C60 usw.) behalten ihre eigenen Farben.
- **Ton nach dem Hintergrund** (Ursache laut IT-Durchsicht: der Audio-Takt steht still, solange die App nicht im Vordergrund ist, die Anzeige läuft über die Wanduhr weiter, vorab eingeplante Töne kamen um die Standzeit zu spät): beim Zurückkommen (`visibilitychange`, `pageshow`, `focus`) wird erst der laufende Audio-Takt abgewartet (`audioBereit`), dann der Tonplan immer neu gebaut; auch wenn genau ein Schritt im Hintergrund ablief (`advanceIfDue`); ein Sicherheitsnetz (`audioDriftPruefen`, `audioAbweichung`) plant neu, wenn der Audio-Takt um mehr als 0,15 s abweicht. Dasselbe für die Satzpause im Fitnessstudio (`studioPauseTonPlan`). `interrupted` (iOS) wird wie `suspended` fortgesetzt. Auf dem Handy noch zu bestätigen.
## 2026-10-15 · Kopfblock mit Auswahl, Timer in BLOC-Farben (Fassung 2026-10-15-3)

- **Kopfblock**: Titel bleibt „Bereit für dein Training?“; darunter stehen Dauer und Ort, unten in der Taste der Name des heutigen Trainings. Bei mehreren heutigen Trainings öffnet der Tipp eine Auswahl („Was startest du jetzt?“).
- **Timer in BLOC-Farben** (`phaseVars` in `js/19-timer-motor.js`): Belastung und Vorbereitung auf dem Hintergrund und in der Schriftfarbe des gewählten Designs, jede Pause und Blockpause in BLOC-Orange (statt Grün/Blau).

## 2026-10-15 · Kopfblock mit heutigem Training, Meine Woche, Woche kopieren, Rad im Run (Fassung 2026-10-15-1)

- **Kopfblock der Startseite** mit Rangfolge: (A) heute im Kalender eingeplant → Name(n) mit „&“, Dauer und Ort (z. B. „29 Min · Fitnessstudio“), ein Tipp startet das erste offene Training; (B) nichts eingeplant, aber Favoriten da → „Bereit für dein Training?“ springt zu den Favoriten; (C) auch keine Favoriten → Baukasten. Code: `heroHTML`/`heroHeutige` in `js/04-start.js`, `kalHeroInfo` in `js/19a-kalender.js`.
- **Workout** hat wieder eine eigene Kachel (orange, erste unter „Weitere Bereiche“), neues Symbol (schräge Kurzhantel). Mobility & Stretch: Figur mit gefülltem Kopf und kräftigerem Körper.
- **„Meine Woche“** (statt „Diese Woche“) klappt nicht mehr auf, sondern führt in den Kalender; die Vorschau (`kalVorschauHTML`, `kalNaechste`) ist entfernt.
- **Kalender › Woche kopieren**: alle Einträge der Woche auf die nächsten 1–12 Wochen; Gleiches wird nicht doppelt angelegt, Erledigt-Haken nicht mitgenommen (`kalWocheKopieren`).
- **Run**: Auswahl Laufen · Rad (`settings.runArt`, gespeichert als `art:"rad"`), Tempo in km/h, GPS-Sprunggrenze 90 km/h, Ansage mit Tempo, Intervall nur zu Fuß; Pace-Kurve und Rekorde nur aus Läufen. Kalender-Run-Einträge können Rad sein (`rad:true`).
- **Run-Bedienung**: Knöpfe lösen nach 2 s aus, „Beenden“ nach 1 s (`runHalten(el, fn, ms)`, `--halt` im CSS); abgedunkelt stehen Zeit, Kilometer und Tempo (größer, heller).

## 2026-10-14 · Band befestigen: Übersicht aller Arten mit Bildern

- In der Band-Info gibt es unter „Mit dem Band“ den Knopf **Alle Befestigungsarten mit Bildern**: ein Fenster mit allen zehn Arten (Pfosten, Stange, unter den Füßen, in den Händen, Oberschenkel, Knöchel, Fußschlaufe, Rücken, Sitzen) samt Skizze, Schritten und den Sicherheitshinweisen; Zurück führt in die Übungsinfo. Texte stehen im Code (js/02-bibliothek.js), weil texte.js gerade in Arbeit war.

## 2026-10-14 · Absicherung beim Laden und Speichern (Fassung 2026-10-14-42)

Ergebnis einer Code-Durchsicht (IT-Agent); drei kleine Korrekturen in `js/01-basis.js`:

- **Alter Stand (Bereiche-Version 2)**: `loadDB` rief beim Laden `selArr` auf, das erst in `02-bibliothek.js` steht – der Fehler wurde geschluckt und die App startete leer. Jetzt ohne `selArr`.
- **Unlesbarer Stand**: Der Rohtext wird vor dem Überschreiben unter `sporttimer-data-v1-defekt` beiseitegelegt (nur die erste Rettung bleibt), beim Start erscheint ein Hinweis.
- **Speichern**: `save()` fängt Fehler (Speicher voll) ab, gibt `true`/`false` zurück und zeigt höchstens alle 30 s einen Hinweis, statt still „gespeichert“ vorzutäuschen.
- Einheitstest: drei neue Prüfungen (Start mit altem Stand im frischen Rahmen, unlesbarer Stand, volles Gerät); der Lauf wartet jetzt auch auf Prüfungen, die ein Versprechen zurückgeben.
- Meta-Beschreibung in `index.html` zeigt den heutigen Umfang statt „Intervall-Timer“.

## 2026-10-14 · Mehr Ketten „Leichter / Schwerer“ (Fassung 2026-10-14-41)

- **Klimmzug**: Dead Hang → Scapular Pull-up → Negative Pull-up; die Klimmzug-Kette endet jetzt beim Muscle-Up (… Klimmzug → Commando → Muscle-Up).
- **Dips**: Support Hold → Negative Dips → Barrendips → Muscle-Up; Support Hold → L-Sit.
- **Rumpf**: Hollow Hold → Dragon Flag; Hanging Knee Raise → Hanging L-Sit; Leg Raises → Jackknives → Side Jackknives; Scapular Push-ups → Liegestütz.
- **Cardio**: Hampelmann → High Knees → Sprint auf der Stelle; Lateral Hops → Skater Jumps. Die Burpee-Kette (Plank-Burpee → Burpee → Burpee Squat Jump → Jump Forward → Burpee-Klimmzug) gab es schon.

## 2026-10-14 · Summit: Burpees in 40 von 52 Programmen (Fassung 2026-10-14-40)

- Burpees sind der Kern von Summit: 13 weitere Programme tragen jetzt eine Burpee-Variante (vorher 27, jetzt 40 von 52). Einsteiger-Programme (Stufe 1) nutzen den leichteren Plank-Burpee ohne Liegestütz und Sprung, Stufe 2 den Burpee, Stufe 3 Burpee oder Burpee Squat Jump; die ersetzte Übung war jeweils eine leichtere.
- Betroffen: Feldberg, Zugspitze, Zugspitze Kraft, Fichtelberg, Kampenwand, Kampenwand Basis, Rigi, Jungfrau, Mönch, Titlis, Piz Palü Kraft, Mont Blanc, Hochkönig.

## 2026-10-14 · Statistik: Mehr Einblicke, Körperdaten über das Person-Symbol (Fassungen 2026-10-14-38 und -39)

- **Mehr Einblicke** (zugeklappt, unter „Fortschritt je Übung“): Volumen je Woche in kg, letzte Rekorde, Drücken : Ziehen der letzten 4 Wochen (Praxishinweis) und, wenn RPE/RIR an ist, die durchschnittliche Anstrengung; erscheint nur, wenn Daten da sind.
- **Körperdaten** (Gewicht, Größe, Alter, Geschlecht) stehen jetzt hinter dem **Person-Symbol oben rechts in der Statistik** statt in den Einstellungen; der Hinweis „Kalorien schätzen“ öffnet dasselbe Fenster.
- **Summit**: der Einführungstext nennt jetzt, dass es harte Challenges sind (aufwärmen, Stufe ehrlich wählen, Technik vor Tempo, bei Schmerz abbrechen).

## 2026-10-14 · Statistik: Karte „Dein Monat“, Meilensteine, Kalorienschätzung (Fassung 2026-10-14-37)

- **Dein Monat** (Statistik): die letzten 4 Wochen gegen die 4 davor aus den Wochensummen, mit Trainings, Zeit, Lieblingstag, Rekorden, häufigster Übung und einem freundlichen Satz; Meilenstein-Chip („Training Nr. 25 geschafft!“) bei 5, 10, 25, 50, 75, 100 … Trainings.
- **Kalorienschätzung (optional)**: Körperdaten (Gewicht, Größe, Alter, Geschlecht) in den Einstellungen unter „Mehr“, nur lokal; Zusatzverbrauch über dem Ruheumsatz aus MET je Bereich (Compendium [25]) und Ruheumsatz nach Mifflin-St Jeor [24]; ohne Daten erscheint nur ein kleiner Hinweis. Datenschutz- und Haftungstext ergänzt, Einheitstest dazu.
- **Offen/Entscheidung des Nutzers**: Anbieterangaben (Entwurf in docs/ANBIETERANGABEN-ENTWURF.md), Foto-Einzelnachweise (die Bilddateien enthalten keine Metadaten).

## 2026-10-14 · Offene Punkte: Studio-Hinweis, neue Rumpf- und Zugübungen, Strukturentscheidungen (Fassung 2026-10-14-36)

- **Studio-Hinweis** im Info-Fenster und auf der Übungskarte aller Geräteübungen (Gewicht, Aufwärmsätze ehrlich formuliert, Schmerz, Sicherungsarme, ärztliche Abklärung).
- **Neu**: Pallof-Press (Studio, Bauch), Copenhagen Plank (kurzer Hebel, Quelle [23]), Rucksack-Rudern (Zug ohne Stange); Eintrag in Büro-Programm, Rumpfstabilität und Kraft für Läufer.
- **Brust-Gruppe im Studio**: Kurzhantel-Bankdrücken gehört jetzt dazu, Pallof-Press zur Gruppe Bauch.
- **Strukturentscheidungen**: Armkreisen steht nur noch unter Aufwärmen, nicht mehr in den Dehn-Auswahlen und im Dehnteil von Überrasch mich; Überrasch-mich-Aufwärmen sortiert locker zuerst und hält je Übung höchstens 2 Runden à 40 s, damit die gewählte Dauer stimmt; Umsetzzeit bei Taube, Hüftbeuger und Worlds Greatest sowie zwischen den Blöcken der vier Mobility-Programme jetzt 10 s.
- **Anbieterangaben**: Entwurf zum Ausfüllen in docs/ANBIETERANGABEN-ENTWURF.md (nicht veröffentlicht).

## 2026-10-14 · Workouts, Summit, Übungstexte, Band-Befestigung, Kalender-Stil (Fassungen 2026-10-14-34 und -35)

- **Workouts**: neue Studio-Workouts (Oberkörper und Ganzkörper mit Kurzhanteln) und Einsteiger-Programme ohne Geräte (Ganzkörper, Beine, Oberkörper; 2 Runden à 30 s); schwere und explosive Übungen früh, Aktivierung vor Zugkraft; Kettlebell HIIT ohne doppelten Swing; Arme ohne Geräte als Trizeps und Schulter benannt; Deckblatt-Hinweise zu Belastung und Sicherheit.
- **Neue Übungen** (mit Figuren): Kurzhantel-Bankdrücken, Step-ups mit Kurzhanteln, Sumo-Kniebeuge mit Kurzhantel, Einbeiniges Kreuzheben, Nordic Curl (Quelle [22]), Knie-Liegestütz, Einbeiniges Wadenheben, Negative Dips.
- **Übungstexte** (Prüf-Läufe Freiluft, Studio, Stange): Sicherheits- und Technikhinweise bei Dragon Flag, Skin the Cat, Muscle-Up, Dips, Langhantel, Multipresse, Stange und Griff, Hangelleiter, Liegestütz-Familie, Rotationsübungen, Rückenstrecker; Knie in Richtung der Zehen einheitlich.
- **Daten**: Stufen (EX_LEVEL) für 22 Übungen ergänzt, Seiten-Flag bei drei Geräteübungen, Pausen bei Zugübungen; Ketten leichter/schwerer ergänzt.
- **Summit**: 25 Programme als eigene Abwandlung umgebaut (andere Zahlen, Runden, einzelne Übungen); quellen.html nennt die Herkunft ehrlich.
- **Band befestigen**: vierter Sicherheitsschritt bei Pfosten, Stange, Knöchel und Rücken.
- **Kalender auf der Startseite**: weiße Zeile mit farbigem Rahmen, farbiger Ring und farbiges Dreieck wie bei den Play-Knöpfen der Favoriten.

## 2026-10-14 · Band nachgeschärft, zwei neue Dehn-/Mobilisationsübungen (Fassung 2026-10-14-33)

Literaturprüfung des Band-Bereichs (Probelauf des Agenten), **keine** Fachprüfung; Quelle [21] in `quellen.html`.

- **Reverse Fly**: Text, Haltung und „Band befestigen“ passen jetzt zur Figur (vorgebeugt, Arme hängen, öffnen seitlich) – vorher beschrieb der Text ein Auseinanderziehen im Stand.
- **Hinweise**: Klimmzug mit Bandhilfe (sicher absteigen), Liegestütze mit Band (Knie oder erhöhte Hände), Beinstrecken im Liegen (Band kann abrutschen und zurückschnellen), Muschel (Oberschenkel außen als Hilfsmuskel), Beinheben (Becken kippt statt „arbeitet nicht mehr“).
- **Im Info-Fenster „Mit dem Band“**: Progressionsregel als Praxisregel (keine Studie), Latexallergie und ärztliche Abklärung (`bandS5`, `bandS6`).
- **Workouts mit Band** ausgewogener: Oberkörper mit Schulterdrücken statt Kickback (Ziehen und Drücken im Wechsel), Beine & Po mit einbeinigem Kreuzheben statt Fersenstoß (Hüftbeuge), Rumpf mit Unterarmstütz statt zweitem Crunch (Stabilisation). Jedes Deckblatt nennt den Rhythmus (3 × 40 s, 20 s Pause, 20 s bis zur nächsten Übung), die Studienlage zu Pausen und die Progressionsregel.
- **Neu**: **Kinn einziehen (Nacken)** und **Brustwirbelsäule drehen (Vierfüßler)** (Mobility & Stretch, mit Figuren); im Büro-Programm und in „Rücken & Hüfte“. Für beide wurde keine Studie geprüft (Praxisübungen), das steht in `quellen.html`.

## 2026-10-14 · Dehn- und Aufwärmprogramme passen zu ihren Titeln (Fassung 2026-10-14-32)

- **Ganzkörper-Dehnen**: Oberschenkel vorn und Waden ergänzt (12 Übungen), im Stehen zuerst, dann am Boden. **Dehnen kurz · Ganzkörper**: Waden ergänzt.
- **Aufwärmen vor Kraft**: beginnt mit Hampelmann (Puls), danach die bisherigen Übungen.
- **Morgen-Mobility** heißt jetzt **Morgens locker werden** (enthält Halteübungen, ist kein Aufwärmen vor Kraft); Reiter und Übungen bleiben.
- **Handgelenke** heißt jetzt **Handgelenke (innen und außen)**.

## 2026-10-14 · Fachprüfung Dehnen und Aufwärmen: Texte ehrlicher, Sicherheitshinweise (Fassung 2026-10-14-31)

Online-Recherche mit Studien, **keine** Prüfung durch eine Fachperson (Details in `docs/FACHPRUEFUNG.md`, Quellen [15]–[20] in `quellen.html`).

- **Hinweis im Reiter Stretch** (`wsIntroDehn`): nur bis ein deutliches Ziehen, nie bis zum Schmerz, nicht wippen, bei Kribbeln/Taubheit/Schwindel lösen; ehrlich dazu: bessere Beweglichkeit bei regelmäßigem Dehnen, gegen Muskelkater kaum, Verletzungsschutz nicht belegt. **Mobility** (`wsIntroWarm`): Aufwärmen verbessert die Leistung meist leicht, Verletzungsschutz nicht belegt.
- **Sicherheit in den Übungen**: Herabschauender Hund und Vorbeuge (Glaukom, hoher Blutdruck, Schwindel), Nackendehnung (Hand liegt nur auf; Kribbeln, Taubheit, Schwindel), Bizeps- und Brustdehnung an der Wand (Schulterschmerz).
- **Handgelenke**: je Seite zwei Haltephasen (Innenseite, Außenseite) à 20 s (`perSide`), Anleitung dazu klarer. **Waden**: Hinweis auf das leicht gebeugte hintere Knie für den tieferen Wadenmuskel.
- **Beschriftung**: bei Dehnübungen „Dehnt“ und „Dehnt auch“ statt „Trainiert“/„Unterstützend“ (`musAlsoStretched`, Übungsinfo und Körperkarte).
- **Zuordnung**: Hüftbeuger-/Oberschenkeldehnung, Drehdehnung (Regionen in `WS_REGION_VON`); Kind und Hund dehnen die hintere Schulter (`KK_AUSNAHME`); Worlds Greatest nennt „oberer Rücken“.
- **Offen, Entscheidung des Nutzers (Struktur)**: Armkreisen in Dehn-Auswahlen, Morgen-Mobility unter Aufwärmen, Überrasch-mich-Aufwärmen (Reihenfolge, Dauer), Programmzusammenstellung, Umsetzzeiten.

## 2026-10-14 · Meine: Abschnitte, Fotos, Trainings; Rückfrage nach dem Speichern (Fassung 2026-10-14-13)

- **Training speichern** löst einen noch nicht gespeicherten Plan aus dem Entwurf: er steht danach unter Meine. Die gespeicherten Trainings stehen dort als dritter Abschnitt **„Gespeicherte Trainings“** (Tipp = Sätze, Notiz, Löschen; weiter auch in der Statistik).
- **Rückfrage nach „Speichern“ im Plan-Bau** (`planLoslegenFrage`): „Plan gespeichert – willst du direkt loslegen?“ **Ja** zeigt die Plan-Seite, **Nein** führt zurück zum Baukasten; der Plan liegt in beiden Fällen unter Meine.
- **Meine** gliedert sich in drei aufklappbare Abschnitte mit Symbol, Untertitel und Zahl (**Nach Zeit** · **Nach Sätzen** · **Gespeicherte Trainings**; `katSektionHTML`), und jeder Eintrag trägt das **Foto seines Ortes** (Fitnessstudio, Freiluft oder beide geteilt; `ortThumbHTML`).

## 2026-10-14 · Figuren nachgeschärft, Band befestigen (Fassung 2026-10-14-12)

- **Halteübungen sind statisch**: Wall Sit, Kniebeuge halten, Hängen, Plank und Hollow Hold zeigen nur die Haltung (kein Hin und Her mehr aus dem Stand; `daten.js`, Block „Halteübungen“).
- **Neu gezeichnet**: *Band auseinanderziehen über Kopf* (kleinere Figur von vorn, Arme gestreckt über dem Kopf, öffnen sich bis auf Schulterhöhe), *Reverse Fly mit Band* (vorgebeugt von vorn: kurzer Rumpf, Arme hängen, öffnen sich seitlich), *Beinstrecken im Liegen mit Band* (Knie zur Brust, Unterschenkel nach oben, dann Bein senkrecht strecken, anderes Bein angewinkelt) und *Tuck Jumps* (vier Phasen: Hocke mit Armen hinten → Strecken mit Armschwung → Knie zur Brust auf dem Höhepunkt → weiche Landung).
- **Band befestigen**: Unter den Figuren (Info-Fenster) und auf der Übungskarte steht bei jeder der 38 Band-Übungen eine aufklappbare Karte „Band befestigen“ mit Skizze, drei Schritten und – wo nötig – einem besonderen Hinweis. Arten: an der Tür (oben · Brust · Hüfte · unten), um eine Stange, unter beiden Füßen, unter einem Fuß, in den Händen, um die Oberschenkel, um die Knöchel, um den Fuß mit Enden in den Händen, hinter dem Rücken, um die Füße im Sitzen (`BAND_ARTEN`, `BAND_ANKER` in `daten.js`, `bandAnkerHTML`/`bandSkizze` in `js/02-bibliothek.js`).

## 2026-10-14 · Logik-Durchgang (Fassung 2026-10-14-9)

- Durchgang durch die neuen Wege (Plan, Blöcke, Modus je Zeile, RPE/RIR, Rekorde, Training speichern) mit Einzelprüfungen der Rechenwege; vier Randfälle behoben:
  - Ein zuletzt geöffneter Plan gilt nicht mehr weiter, sobald man die Startseite besucht (`render()` für `home` setzt `stPlanAktiv` zurück) – sonst hätte die Satz-/Timer-Wahl und „Training speichern“ einem alten Plan folgen können.
  - „Für alle gleich“ (Zeiten) stellt die Runden auch für Übungen eines Supersatzes/Zirkels ein, die gerade nicht mit dem Timer laufen, damit alle Übungen eines Blocks gleich viele Runden haben.
  - Die Runden im Timer-Teil der Übungskarte gelten ebenfalls für den ganzen Block.
  - Ein Workout, das im alten Workout-Baukasten auf „Nach Sätzen“ umgestellt wird, legt einen Plan mit der Voreinstellung Satz für Satz an.

## 2026-10-14 · Ein Weg für Zeit und Sätze, Wochenübersicht oben (Fassung 2026-10-14-8)

- **„Selber bauen“ führt immer in den Plan-Bau**, ohne Frage „Nach Zeit oder Nach Sätzen“: Übungen aus Fitnessstudio und Freiluft wählen, speichern, dann die Plan-Seite. Die im Baukasten (Schritt 2) gewählte Art ist nur die **Voreinstellung** der Zeilen (`p.standard`: Nach Zeit → Timer, Nach Sätzen → Satz für Satz); je Zeile lässt sich umstellen (`p.modus[id]`, `studioModus`/`studioModusSetzen` kennen den geöffneten Plan, die Übungskarte folgt ihm). Der Schalter Nach Zeit · Nach Sätzen im Plan-Bau entfällt; der Workout-Baukasten (`#mybuild`) bleibt zum Bearbeiten vorhandener Workouts.
- **Plan-Seite oben**: erst die Übersicht über die Übungen im Ganzen (Auswertung), dann eine Karte „Alle Übungen: Satz für Satz · Mit Timer“ (für alle gleich) und die Zeiten des Timers wie im Workout-Baukasten – *Für alle gleich* (Runden, Arbeit, Pause gelten sofort für alle Timer-Übungen) oder *Je Übung*, dazu die Pause zwischen den Übungen (`p.blockRest`, `p.zeiten`; `planKopfKarteHTML`) – und dann die Zeilen.
- **Startseite**: die Wochenübersicht („Diese Woche“) steht jetzt oben, über dem Kopfblock „Bereit für dein Training?“.

## 2026-10-14 · Bereichs-Symbole mit Rahmen, neues Symbol für Mobility & Stretch (Fassung 2026-10-14-7)

- **Mobility & Stretch** hat ein neues Symbol: eine Figur, die auf dem Boden liegt und den Oberkörper nach oben drückt (Kobra; `HOME_ICON.warm` in `js/04-start.js`; erscheint auf der Startseite, im Sortieren, in „Was ist was?“, in der Einführung und im Link im Übungskatalog).
- **Rahmen statt grauem Grund**: Die Bereichs-Symbole (Startseite „Weitere Bereiche“, Sortieren, „Was ist was?“) tragen einen 2-px-Rahmen in der Farbe des Bereichs – Mobility & Stretch grün, Workout orange, Timer/Summit/Run schwarz bzw. weiß – und sind innen frei (kein Grauton mehr).

## 2026-10-14 · Körperregionen und Fotokarten auch beim Zusammenstellen, Supersätze, Zirkel, RPE/RIR (Fassung 2026-10-14-6)

- **Workout-Baukasten (Nach Zeit)**: Die Übungsauswahl ist jetzt wie im Katalog und im Plan-Bau nach **Körperregionen** geordnet (Brust, Rücken, Schultern, Arme, Bauch & Rumpf, Beine & Po, Cardio, Eigene; zugeklappt, „n gewählt“, Suche klappt Treffer auf) – bei Freiluft stand sie bisher als flache Liste da.
- **Ort als Fotokarten überall**: `bauOrtHTML` zeigt auch in den tieferen Seiten (Plan-Bau, Workout-Baukasten, Überrasch-mich-Fenster) die kompakten Fotokarten statt der alten Symbol-Karten.
- **Supersätze und Zirkel** (Plan, Nach Sätzen): „Verbinden“ zwischen zwei Übungen macht aus ihnen einen Block (zwei = Supersatz, drei und mehr = Zirkel; `p.blk`, `planBloecke`, `planVerbinden`). Die Runden sind für alle Übungen des Blocks gleich, die Plan-Zeilen stehen gemeinsam gerahmt; im Timer laufen die Übungen abwechselnd mit der Pause erst nach der Runde (`planTimerItems`, auch bei „Nach Zeit“ umwandeln); auf der Übungskarte steht „danach: …“ mit Knopf zur nächsten Übung, die Pause startet erst nach der letzten Übung der Runde.
- **RPE/RIR je Satz**: Einstellungen › Training schaltet es ein (RPE oder RIR). Beim Eintragen wählt man optional 6–10 (bzw. 4–0 Wiederholungen im Tank); der Satz speichert `[kg, wdh, typ, rpe]`, Listen zeigen „@ RPE 8“ bzw. „@ RIR 2“.

## 2026-10-14 · Beim Zusammenstellen springt die Liste nicht mehr weg (Fassung 2026-10-14-5)

- Beim Bauen eines Plans oder eines Workouts schob die **erste Auswahl** die Übungsliste nach unten (oben kamen Körperkarte und Plan bzw. Ablauf dazu, die Scrollposition blieb gleich) – es wirkte, als würde man nach oben geworfen. Jetzt bleibt die angetippte Kachel an ihrem Platz (`ankerNeuZeichnen` in `js/02-bibliothek.js`, genutzt von Plan-Bau und Workout-Baukasten), man tippt einfach die nächsten Übungen an.

## 2026-10-14 · Übungen ohne Gewicht mit Sätzen × Wiederholungen (Fassung 2026-10-14-4)

- **Übungen ohne Gewicht** (Körpergewicht, Band, Stange – `studioNurBlock`) lassen sich jetzt auch **Satz für Satz** machen, nicht nur mit dem Timer: Übungskarte und Plan-Zeile haben denselben Umschalter *Satz für Satz · Mit Timer* (`studioModus`; ohne Eintrag starten diese Übungen weiter mit dem Timer, Übungen mit Gewicht mit Sätzen). Im Satz-Modus gibt es nur ein Feld für die **Wiederholungen** (Satz = `[0, wdh]`), dazu Satztypen, Pause-Auswahl und „Letztes Mal“ zum Übernehmen.
- Sätze, Wiederholungen und Pause gelten je Übung für Plan, Karte und Timer (Runden des Timers = Sätze des Ziels, Pause des Timers = Pause der Übung, solange der Timer keine eigene hat); die Voreinstellung der Sätze kommt aus Air.
- **Auswertung ohne Gewicht**: Statistik zählt Wiederholungen (beste Wdh. je Satz und je Einheit, gesamt, Kurve *Beste Wdh. · Wdh. gesamt*), die Karte meldet mehr Wiederholungen als Rekord, „Training speichern“ zeigt Wiederholungen gesamt. Die frühere reine Timer-Karte für Übungen ohne Gewicht (`renderStudioBlockKarte`) ist entfallen, die normale Karte übernimmt.

## 2026-10-14 · Training speichern – den Tag tracken, auch mitten im Workout (Fassung 2026-10-14-3)

- **„Training speichern“** (`openTrainingSpeichern`, `js/12-uebung-statistik.js`): legt den Tag als Ganzes ab – Übungen mit ihren Sätzen, Volumen, Dauer, Rekorde (★) und eine Notiz. Jeder Satz steht weiter sofort im Protokoll der Übung; das Speichern ist der Tageseintrag dazu. Je Plan und Tag gibt es **einen** Eintrag (erneutes Speichern aktualisiert ihn); ohne Plan zählt alles, was heute eingetragen wurde („Freies Training“). Ein schon gespeicherter Tag führt sich nach jedem weiteren Satz selbst nach (`trainingNachSatz`).
- **Überall erreichbar, auch während des Workouts**: Leiste unten auf der Plan-Seite und auf der Übungskarte (sobald heute etwas eingetragen ist) und ein Haken-Knopf oben im Timer bei Plan-Workouts und Übungen mit Gewicht.
- **Statistik**: Karte „Gespeicherte Trainings“ (zuerst die letzten zehn, „Mehr anzeigen“ holt je 20 weitere, ein Tipp zeigt Sätze und Notiz, dort auch Löschen). Daten: `settings.einheiten` (höchstens 1000, nur auf dem Gerät).

## 2026-10-14 · Timer je Übung im Plan (Fassung 2026-10-14-2)

- **Timer für jede Übung einzeln**: In jeder Plan-Zeile (`planZeileHTML`, `js/07-studio.js`) steht der Umschalter **Satz für Satz · Mit Timer** (`studio[id].modus`, derselbe Wert wie auf der Übungskarte). Im Timer-Modus zeigt die Zeile Sätze, **Arbeit (s)**, Gewicht und Pause und einen Knopf **Timer starten**, der nur diese Übung laufen lässt (`#playst/<id>`, mit Satz-Eintrag nach jedem Satz). Der Knopf oben heißt jetzt „Ganzen Plan mit Timer starten“.
- Die Pause einer Übung im Timer folgt der Pause der Übung, solange der Timer keine eigene hat (`planZeilenBinden`).

## 2026-10-14 · Plan als Programm, „Selber bauen“ ohne Nachfragen, Timer-Umschalter, Kraftlog-Auswertung (Fassung 2026-10-14-1)

- **„Selber bauen“ fragt nichts mehr nach**: Der Knopf im Baukasten (`renderKatalogBaukasten`, `js/11b-katalog.js`) führt gleich in die Übungsauswahl – Ort (Schritt 1) und Art (Schritt 2) stehen dort schon. Das Zusammenstell-Fenster (`openSurprise`, `js/13-teilen-editor.js`) gehört nur noch zu „Überrasch mich“ und hat zwei Wege: Zufall · Nach Gewichtung.
- **Plan als Programm** (`planZeileHTML`, `planZeilenBinden` in `js/07-studio.js`): Die Plan-Seite zeigt je Übung eine Zeile mit Sätzen, Wiederholungen, Gewicht und Pause (Übungen ohne Gewicht: Sätze, Arbeit, Pause) zum schnellen Einstellen per +/−; darunter „Zuletzt: 60×12 · 60×11“ und die Notiz der Übung. Oben steht die Summe der Sätze. Die Werte gelten je Übung und damit überall gleich: Plan, Übungskarte, Timer, Steigerung (`settings.studio[id].ziel = { saetze, wdh }`, `kg`, `pause`, `schritt`).
- **Übungskarte**: Umschalter **Satz für Satz ↔ Mit Timer** (`studio[id].modus`); im Timer-Modus sind die Runden die Sätze des Ziels. Dazu die Zeile **Letztes Mal** (ein Tipp auf einen Satz übernimmt Gewicht und Wiederholungen), Schritt der +/−-Knöpfe einstellbar (1 · 2,5 · 5 · 10 kg), Satztypen **Normal · Aufwärmen · Drop-Satz · Bis Versagen** (Satz = `[kg, wdh, typ]`; Aufwärmsätze zählen nicht in Bestgewicht, Volumen, 1RM und Steigerung) und bei Langhantel-Übungen der **Scheibenrechner** (`openScheibenSheet`, Stange einstellbar, `settings.stangeKg`).
- **Timer aus dem Plan**: Das Timer-Workout aus einem Plan (`fromPlan`) trägt nach jedem Satz Gewicht und Wiederholungen ein – jetzt auch bei Freiluft-Übungen mit Kurzhantel oder Kettlebell (`myRun` setzt `mitGewicht`, `gymSatzText(id, auchFrei)`). Das Eintragen-Fenster zeigt das letzte Mal; alles landet im selben Protokoll und in der Wochenzeile.
- **Statistik je Übung** (`openStudioStats`): geschätztes 1RM (Epley), bestes Volumen und Volumen gesamt; Umschalter für die Kurve **Gewicht · 1RM · Volumen**; Einheiten mit neuem Bestgewicht oder 1RM tragen einen ★; die Karte meldet auch einen neuen 1RM-Rekord. Das Protokoll je Übung hält jetzt 200 statt 60 Einheiten.
- **Noch offen** (aus der Liste „Kraftlog auf Hevy-Niveau“): Supersätze und Zirkel als Block, RPE/RIR je Satz (in den Einstellungen einschaltbar).

## 2026-10-13 · Beide Orte zugleich, Trainingsplan mit Muskelgruppen (Fassung 2026-10-13-13)

- **Ort mehrfach wählbar**: Fitnessstudio und Freiluft lassen sich zugleich antippen (`settings.katOrt` = `"studio"` · `"frei"` · `"beide"`; `katOrte`, `katOrtPasst`, `katOrtUmschalten`, `katOrtText` in `js/11b-katalog.js`; der letzte gewählte Ort lässt sich nicht abschalten). Workoutkatalog, Übungskatalog, Plan-Bau, Übungsauswahl, Überrasch mich (`p.orte`) und Nach Gewichtung (`stGenPool(orte)`) ziehen dann aus beiden; die Zeile im Fenster heißt „Fitnessstudio + Freiluft“.
- **Meine › „Nach Sätzen · Trainingsplan“** (vorher „Pläne“): Jede Plan-Karte zeigt Anzahl und Ort (auch „Fitnessstudio + Freiluft“) sowie die größten Muskelgruppen (`planGruppen`, `planOrt`). Die Leertexte sagen, wo Gespeichertes landet („Was du im Baukasten … baust und speicherst … landet hier“). Auch die Karten der Workouts mit Timer zeigen Ort und Muskelgruppen (`myWoCard`).

## 2026-10-13 · Fenster ohne doppelte Fragen (Fassung 2026-10-13-11, live)

- Das Zusammenstell-Fenster fragt **Ort und Art nicht noch einmal**, wenn der Baukasten (Schritt 1 und 2) direkt dahinter steht: oben im Fenster steht nur die Wahl als Zeile („Freiluft · Nach Zeit“). Von anderen Stellen aus (Suche, Timer-Workout füllen) bleibt der Ort-Schalter im Fenster, bei „Selber bauen“ auch die Art (`seiteDahinter` in `openSurprise`).

## 2026-10-13 · Bildtöne und Ausschnitte (Fassung 2026-10-13-10, live)

- **Summit**: Foto an die Tönung von Mobility & Stretch angeglichen (entsättigt, etwas heller; `img/bereich-summit.jpg`).
- **Timer**: neues Foto (Ausfallschritt, gleiche Bildwelt wie Mobility & Stretch) statt der Plank-Personen (`img/bereich-timer.jpg`).
- **Suche**: Bildausschnitt weiter auf die Sportgeräte (`img/bereich-suche.jpg`).

## 2026-10-13 · Ein Fenster für alle Wege, Filter ohne Doppelung, Timer-Wiederholungen, Play-Knöpfe (live)

- **Ein Fenster, drei Wege** (`openSurprise(twId, modus)` in `js/13-teilen-editor.js`): „Überrasch mich“ und „Selber bauen“ im Baukasten öffnen dasselbe Fenster „Workout zusammenstellen“ mit **Zufall · Nach Gewichtung · Selber bauen**. Gleicher Aufbau (Kopf, Ort-Schalter, Inhalt, Abbrechen/Knopf), anderer Inhalt: Zufall wie bisher; Nach Gewichtung mit Körpermodell und Reglern im Fenster (`genReglerHTML`/`genReglerBinden`/`genPlanErstellen` in `js/09-studio-karte.js`, die eigene Seite `renderStudioPlanGen` und `stGen` entfallen); Selber bauen mit Art (Nach Zeit/Nach Sätzen) und „Übungen wählen“ → Bauseite.
- **Filter**: Gewählte Filter (Gruppe, Ausrüstung, Körperkarte; Mobility & Stretch; Übungsauswahl; Summit-Stufe) werden bei jedem Besuch der Startseite zurückgesetzt (`render()` in `js/03-router.js`). Der Chip „Fitnessstudio“ (geraet) entfällt in der Filterkarte, weil der Ort-Schalter ihn ersetzt; im Fitnessstudio gibt es keine Ausrüstungs-Chips (`studioArtenWahl` in `js/07-studio.js`).
- **Übungskatalog** hat dieselben Ort-Fotokarten wie der Workoutkatalog („63 Übungen“ / „141 Übungen“) und zeigt ohne Suche nur die Übungen des gewählten Ortes; die **Suche** dort durchsucht beide Orte (die Übungen des anderen Ortes stehen mit `data-ortfremd` unsichtbar im Seitentext).
- **Suche** (Fußleiste) hat oben ein Foto (Meer mit Sportgeräten, `img/bereich-suche.jpg`).
- **Workout-Bild-Kopf** entfällt (`img/bereich-workout.jpg` gelöscht, kein Eintrag mehr in `BEREICH_BILD`).
- **Timer-Workouts**: jeder Block hat „Wie oft hintereinander“ (`times`, 1–99; `workoutItems` in `js/01-basis.js`, Pause danach auch zwischen den Wiederholungen); Dauer und Ablauf rechnen es mit. Play-Knöpfe der Timer-Seite im hellen Design nicht mehr tiefschwarz.
- **Play-Knöpfe überall**: weißer Kreis mit Rand und Dreieck in der Farbe des Bereichs (`--pb`, Favoriten, Listen, Übungskacheln).
- **Überrasch mich**: im Deckblatt gibt es den Stern (speichert bei Bedarf eine Kopie unter Meine und markiert sie als Favorit) und „Speichern“ (einmal je Entwurf; danach „Gespeichert“). Gilt auch für geteilte Workouts.
- Fassung 2026-10-13-9.

## 2026-10-13 · Fotokarten im Katalog, Bild-Köpfe der Bereiche, neues Stretch-Symbol (Branch `katalog-fotos-bilder`, live)

- **Katalog**: der Ort-Schalter im Workoutkatalog ist jetzt auch Fotokarten (flacher, „13 Workouts“ / „50 Workouts“; `ortFotosHTML(attr, zahlen, textKey, "kompakt")` in `js/11b-katalog.js`, gleiche Knöpfe `data-katort`). Der kleine Schalter (`katOrtHTML`) bleibt im Überrasch-Fenster, in den Bauseiten und im Plan nach Gewichtung.
- **Bild-Köpfe**: Workout (alle Reiter), Mobility & Stretch (beide Reiter), Timer, Summit und Run zeigen unter der Kopfzeile ein schmales Foto (`bereichBildHTML`/`BEREICH_BILD` in `js/04-start.js`, `img/bereich-workout|mobility|timer|summit|run.jpg`); beim laufenden Lauf und im Countdown nicht.
- **Startseite**: Die Kachel „Workout“ entfällt, der große Kopfblock „Bereit für dein Training?“ ist der Einstieg (Tipp = Workout › Baukasten, Zeile „Workout · Katalog & Baukasten“; ausgeblendet, wenn Workout im Fokus aus ist). Mobility & Stretch ist eine Listenkachel wie Timer, Summit und Run (bleibt grün, jetzt sortierbar) unter der Überschrift **„Weitere Bereiche“**. `HOME_GROSS = ["katalog"]`; Migration `bereicheV` 4 setzt „warm“ einmalig direkt unter Workout.
- **Symbol Mobility & Stretch** (`HOME_ICON.warm`): sitzende Figur unter aufgehender Sonne statt Strichmännchen mit ausgebreiteten Armen (gilt überall, wo das Symbol steht: Kachel, Einführung, „Was ist was?“, Sortierfenster).
- **Reiter**: Baukasten links, Katalog rechts (Workout sowie Mobility & Stretch). **Zurück** aus „Selber bauen nach Sätzen“ und „Plan nach Gewichtung“ führt wieder in den Baukasten (kein Wechsel nach Katalog › Meine, wenn man aus dem Baukasten kam).
- Fassung 2026-10-13-5.

## 2026-10-13 · Start und Baukasten nach dem Mockup (Branch `layout-start-baukasten`, live)

- **Startseite**: Reihenfolge Kopf (BLOC · Modular Training Builder) → Kopfblock „Bereit für dein Training?“ → Diese Woche → Favoriten → Bereiche. Der Kopfblock (`heroHTML` in `js/04-start.js`, Hallenfoto `img/start-halle.jpg` unter orangem Verlauf) führt mit einem Tipp **direkt in den Baukasten** (`katTabSetzen("baukasten")`, „Workout zusammenstellen“).
- **Baukasten**: Ort als zwei Fotokarten (`bauOrtKartenHTML`, gleiche Knöpfe `data-bauort`; Auswahl mit Ring und Haken in der Farbe des Ortes), orange Schrittnummern, „Nach Zeit · Nach Sätzen“ mit orange gefüllter Auswahl, Zusammenfassung „Freiluft · Nach Zeit“, „Überrasch mich“ als große orange Karte. Bauseiten und das Überrasch-Fenster behalten den kleinen Ort-Schalter (`bauOrtHTML`).
- **Untere Leiste**: der aktive Eintrag ist orange (Symbole unverändert); in den Bereichen (Workout …) leuchtet „Start“.
- **Fotos** (freie Bildbibliothek Pexels) in `img/` (`ort-fitnessstudio.jpg`, `ort-freiluft.jpg`, `start-halle.jpg`, zugeschnitten und verkleinert, in `sw.js` im Zwischenspeicher); allgemeiner Nachweis in `quellen.html`. Fassung 2026-10-13-2.

## 2026-10-12 · Neue Workouts und Pläne erst mit „Speichern“

- **Explizit speichern**: Ein neues Workout mit Timer (Baukasten) und ein neuer Plan (nach Sätzen) stehen erst mit **„Speichern“** in Meine. Bis dahin sind sie Entwürfe (Plan: `p.entwurf`, von den Listen ausgeblendet; Workout: `bauEntwurf` nur im Speicher). Unten steht „Speichern“, bei bereits gespeicherten „Gespeichert“ (Änderungen daran sichern sich weiter selbst).
- **Verlassen fragt nach**: Pfeil oben und Zurück-Geste zeigen „Speichern · Verwerfen“ (leere Entwürfe gehen ohne Frage). `bauVerlassenFrage` (Workout), `planVerlassen` (Plan).
- **Start** aus einem ungespeicherten Workout zeigt ein Deckblatt mit „Speichern“ (`src:"neu"`), ohne etwas anzulegen; „Nach Zeit ↔ Nach Sätzen“ nimmt die Übungen als Entwurf mit. Fassung 2026-10-12-21.

## 2026-10-12 · Sätze sichtbar, Statistik-Reihenfolge

- **Nach Sätzen** zeigt die Funktion: Plan-Kacheln und Plan-Karte „3 Sätze × 12“ (ohne Eintrag das Ziel, mit Eintrag „40 kg · 3 Sätze × 12“; ohne Gewicht „3 Sätze × 40 s“), im klebenden Plan-Streifen kurz „3×12“; Fitnessstudio-Übungen zeigen es auch auf den Kacheln im Baukasten, auf dem Deckblatt und im Timer. Texte `satzEins`/`satzMehr`, Funktionen `satzName`/`satzZiel`/`satzKurz`/`satzLetzter` in `js/07-studio.js`.
- Wörter: „Nach Sätzen trainieren“ (statt „Mit Gewichten trainieren“), „Sätze & Gewicht eintragen“, „Nach Sätzen · Pläne“. Gewicht und Sätze werden weiter zusammen eingetragen (Karte der Übung, Satz im Timer).
- **Statistik**: Mobility & Stretch steht direkt unter Workout, vor Timer, Summit und Run (wie auf der Startseite). Fassung 2026-10-12-20.

## 2026-10-12 · Baukasten: Nach Zeit · Nach Sätzen, Info per Langdruck, Ablauf bleibt sichtbar, Politur

- **Art wieder als zwei Knöpfe** „Nach Zeit · Nach Sätzen“ (ersetzt den Kippschalter) – im Baukasten und unter dem Ort auf beiden Bauseiten (Workout mit Timer, Plan). Auf den Bauseiten wandern die gewählten Übungen mit: ein erst beim Bauen angelegtes Workout bzw. ein neuer Plan wird dabei umgewandelt, nicht doppelt aufgehoben (`bauNachSaetzen`, `planNachZeit` in `js/11b-katalog.js`).
- **Info nur per Langdruck**: das „i“ auf den Kacheln ist nur noch ein Hinweis, ein Tipp gehört immer der Auswahl (Workout mit Timer und Plan-Bau; Hinweistexte ergänzt).
- **Ablauf bleibt sichtbar**: die gewählten Übungen kleben beim Scrollen unter der Kopfzeile (wie im Plan-Bau); neu Gewähltes scrollt im Streifen nach.
- **Zurück**: die System-Zurück-Geste im Plan-Bau, im geöffneten Plan und in der Gewichtung führt erst zur Liste (wie der Pfeil oben), nicht gleich zur Startseite (`katPlanVerlassen`).
- **UX-Politur** ohne Änderung von Funktion und Aufbau: drei Schritte im Baukasten (1 Wo · 2 Wie · 3 Weg), einheitliche Wörter (Zeit/Sätze in Meine, Hinweise, Startseite, „Was ist was?“), Mobility & Stretch mit demselben Reiter wie das Workout, Titel mit Lupe passt in eine Zeile. Fassung 2026-10-12-19.

## 2026-10-12 · Baukasten: Kippschalter „Mit Gewicht“

- Statt des Zwei-Knöpfe-Schalters ein **Kippschalter „Mit Gewicht“**: Freiluft steht auf Timer, Fitnessstudio auf Gewicht, beides lässt sich umstellen (Freiluft mit Gewicht, Fitnessstudio mit Zeit). Die Wahl gilt für den Ort; beim Ortswechsel gilt wieder der Standard. Fassung 2026-10-12-18.

## 2026-10-12 · Baukasten ohne Schalter „Mit Timer · Mit Gewicht“

- Der Zwei-Knöpfe-Schalter entfällt (ersetzt durch den Kippschalter, siehe oben). Fassung 2026-10-12-17.

## 2026-10-12 · Namen und Verweise zwischen Workout und Mobility & Stretch

- Im Workout-Bereich steht oben **Workout**, darunter die Reiter **Katalog** und **Baukasten**; in Mobility & Stretch genauso.
- In Mobility & Stretch heißt die Abteilung **Abläufe** (statt „Workoutkatalog“).
- **Verweise**: unter der Liste in Mobility „Mehr Übungen im Workout-Katalog“ (öffnet den Übungskatalog), im Übungskatalog des Workouts „Aufwärmen und Dehnen: Mobility & Stretch“. Fassung 2026-10-12-16.

## 2026-10-12 · Baukasten: Art folgt dem Ort

- Im Baukasten läuft **Freiluft mit „Mit Timer“, Fitnessstudio mit „Mit Gewicht“** (zuerst als Standard, siehe oben: der Schalter ist inzwischen entfallen). Fassung 2026-10-12-15.

## 2026-10-12 · Mobility & Stretch mit der Katalog-Logik des Workouts

- **Reiter Katalog | Baukasten**; im Katalog die gleichrangigen Abteilungen **Meine · Workoutkatalog · Übungskatalog**, darunter wie beim Ort die Art **Aufwärmen | Dehnen** (Körperregionen und Körperkarte als Filter bleiben). Das Plus ist weg, „Eigene Übung anlegen“ steht im Übungskatalog.
- **Baukasten**: **Überrasch mich** (Dauer 5–30 Min, bei Dehnen mit Körperregionen; ergibt einen Ablauf mit „Neu würfeln“) und **Selber bauen**.
- Alte Einstellung (Reiter Übungen/Meine) wird als Abteilung übernommen. Schnelltest 33 Prüfungen. Fassung 2026-10-12-14 (aktive Abteilung grün).

## 2026-10-12 · Beim Bauen immer nach Ort getrennt, Körpermodell bei „Plan nach Gewichtung“

- **Selber bauen und Überrasch mich unterscheiden immer zwischen Fitnessstudio und Freiluft**: ein Ort-Schalter (derselbe wie im Katalog, `settings.katOrt`) steht auf der Baukasten-Seite, im Timer-Baukasten, im Plan-Bau (Gewicht) und im Fenster „Überrasch mich“. Die Auswahl zeigt nur Übungen des gewählten Ortes, schon Gewähltes bleibt im Ablauf. Beim Öffnen eines Entwurfs bzw. Plans richtet sich der Ort einmal nach seinen Übungen. Der Ausrüstungs-Chip „Fitnessstudio“ entfällt (der Ort ersetzt ihn); Überrasch mich im Fitnessstudio braucht keine Ausrüstung.
- **Plan nach Gewichtung**: oben (und beim Scrollen mitlaufend) das Körpermodell, die Gruppen werden je nach Gewichtung kräftiger oder weniger rot; es folgt den Reglern und der gewählten Ansicht (grob/fein).
- Schnelltest 33 Prüfungen. Fassung 2026-10-12-12.

## 2026-10-12 · Workout umgebaut: Katalog (Meine · Workoutkatalog · Übungskatalog) und Baukasten

- **Zwei Reiter**: **Katalog** und **Baukasten**. Der Reiter „Meine“ ist weg: im Katalog stehen drei gleichrangige Abteilungen **Meine** (eigene Workouts mit Timer und Pläne), **Workoutkatalog** (Ort-Schalter, Filter) und **Übungskatalog** (alle Übungen nach Bereichen, oben „Eigene Übung anlegen“; `#uebungskatalog` führt dorthin).
- **Baukasten** (früher „Übungen“): groß und vorn **Überrasch mich** und **Selber bauen**, darüber der Schalter „Mit Timer · Mit Gewicht“ (Selber bauen öffnet den Baukasten bzw. den Plan-Bau).
- **Das Plus ist weg**. **Plan nach Gewichtung** steht im Fenster „Überrasch mich“ (Umschalter „Zufall · Nach Gewichtung“); eigene Übungen legt man im Übungskatalog an.
- Alte Einstellungen werden übernommen (`katTab` „meine“ → Katalog/Meine, „uebungen“ → Baukasten). Schnelltest 33 Prüfungen. Fassung 2026-10-12-10.

## 2026-10-12 · Liste abgearbeitet: Kontraste, Plan verschieben, Timer-Eintrag, Suche nach Ort, Aufräumen

- **Klein**: Schalter „Mobility · Stretch“ grün; Deckblatt-Text für eigene Workouts („Dauerhaft ändern: unter Meine öffnen“); Fitnessstudio-Rot **tiefer** (`#c9201a`, im Dunkeln `#ff4f45`) und damit von der Koralle abgesetzt; Plan-Name bis 60 Zeichen; Einführung in der Reihenfolge der Startseite (Workout, Mobility & Stretch, Summit).
- **Mittel**: Übungen lassen sich per langem Drücken **ausblenden** (Übungen und Suche); im Plan-Bau **verschieben** ◀ ▶ und entfernen direkt im klebenden Plan; im Timer **„Satz eintragen“** (Gewicht und Wiederholungen, schreibt ins Protokoll der Übungs-Karte); **Suche** mit Ort-Filter (Beide · Freiluft · Fitnessstudio) für Workouts und Übungen; Statistik-Karte „Workout“ im BLOC-Orange; Kodak-Design folgt der ruhigen Farbwelt (Gelb für Fitnessstudio und Grün für Mobility bleiben).
- **Kontrast**: neue `--accent-ink` (Koralle auf Weiß hatte 3,1:1, jetzt kleine Schrift 4,6:1); Fitnessstudio-Rot im Dunkeln 5,8:1. Die großen Hauptknöpfe bleiben in der Marken-Koralle (weiß auf Koralle 3,1:1, nur für große Schrift ausreichend).
- **Aufräumen**: `.gitattributes` (LF), 101 ungenutzte Texte entfernt (DE und EN), `repos\spiegeln.ps1` kopiert die Git-Dateien in `BLOC-main` bzw. `Vokabelkasten-main`.
- Schnelltest 33 Prüfungen. Fassung 2026-10-12-8.

## 2026-10-12 · Ruhige Farbwelt, Startseite ohne „vorausgewählt“-Look, Plan klebt oben

- **Weniger Farbe**: Symbole der Startseite, der Körperregionen (Brust, Rücken …) und der übrigen Bereiche (Timer, Summit, Run, Mobility & Stretch) sind schwarz/weiß (Textfarbe); die Bereichsfarben `--ti-color`, `--rep-color`, `--ws-color`, `--bl-color`, `--run-color` sind am Ende von `app.css` auf die Textfarbe gesetzt (Kodak behält seine Palette). Farbe tragen nur die Hauptaktion (Koralle) und die beiden Orte: **Freiluft blau, Fitnessstudio orange** (`--gym-color`, vorher hellgrün) - bei Ort-Schalter, Kacheln, Workout-Karten und in der Suche.
- **Startseite**: das erste Feld („Workout“) hat keine blaue Kontur und keinen blauen Symbolgrund mehr (sah vorausgewählt aus) - es ist nur größer; untere Leiste: aktiver Eintrag neutral.
- **Überrasch mich** in der Standardfarbe (wie „Workout planen“), nicht mehr im Akzent.
- **Suche**: Workouts tragen ein Ort-Zeichen (Freiluft blau, Fitnessstudio orange); Aufwärm-/Dehn-Workouts nicht.
- **Plan-Bau**: der Plan mit den gewählten Übungen (kleine Kacheln, nummeriert, antippen = herausnehmen) steht unter der Körperkarte und **bleibt beim Scrollen unter der Kopfzeile stehen**.
- Schnelltest 33 Prüfungen. Fassung 2026-10-12-3.
- **Nachtrag (Fassung 2026-10-12-5)**: Fitnessstudio-Orange ist jetzt **dasselbe Orange wie das BLOC-Logo** (`--gym-color` = `--accent`); das Symbol des gewählten Orts im Schalter ist orange (stand blau). **Bereiche stehen immer zugeklappt da**, auch mit Filter (nur eine Suche klappt Treffer auf). **Startseite**: Workout und direkt darunter **Mobility & Stretch** sind die zwei großen Felder, **Timer, Summit und Run** die Liste darunter (sortierbar); Mobility & Stretch ist wieder grün (Symbol, Übungen, Programme). Schnelltest 33 Prüfungen.
- **Nachtrag 2 (Fassung 2026-10-12-6)**: **Fitnessstudio im C60-Rot** (`#e1251b`, in allen Designs), dafür ist **Workout selbst im BLOC-Orange** (Symbol auf der Startseite, beim Sortieren und in „Was ist was?“, `--accent`). Freiluft bleibt blau, Mobility & Stretch grün.
- **Nachtrag 3 (Fassung 2026-10-12-7)**: „Überrasch mich“ steht wieder im **BLOC-Orange** (zarte Akzent-Tönung mit Akzent-Symbol), das Symbol ist ein **schlichter Würfel** statt des Zauberstabs mit Funken.

## 2026-10-10 · Fitnessstudio-Übungen überall, hellgrüne Symbole, einheitliche Namen

- **Fitnessstudio-Übungen gehen überall hinein**: Baukasten („Workout mit Timer bauen“, mit Chip „Fitnessstudio“ im Filter), Langdruck (bei Geräten steht „Zu Plan hinzufügen“ vorn), Tauschen (Fitnessstudio gegen Fitnessstudio), Timer-Workout aus Blöcken, **Überrasch mich** (Chip „Fitnessstudio“, Geräte nur wenn gewählt) und **Plan nach Gewichtung** (neuer Schalter Fitnessstudio · Freiluft, zieht aus dem jeweiligen Ort).
- **Gewicht × Wiederholungen bleibt vorn**: im Ablauf eines Workouts steht bei Geräten „40 kg · 3 × 12“ (letzter Satz, sonst das Ziel) statt der Sekunden; Tipp auf die Übung bietet „Gewicht & Wiederholungen eintragen“; das Deckblatt eines überwiegend aus Geräten bestehenden Workouts hat **„Mit Gewichten trainieren“** als großen Knopf (legt einen Plan an und öffnet ihn) und **„Mit Timer starten“** als zweiten; im Timer steht die Zeile „40 kg · 3 × 12“ unter dem Namen.
- **Farben, nur die Symbole**: Fitnessstudio hellgrün (`--gym-color`), Freiluft einheitlich blau; die bunten Bereichs-Symbole (Brust rot, Rücken blau …) sind weg, die Symbole stehen auf neutralem Grund. Studio-Übungen waren violett, jetzt hellgrün.
- **Namen**: „Workout mit Timer bauen“ überall (Suche, Plus, Langdruck-Auswahl), „Workouts mit Timer“ und „Pläne (Gewicht × Wiederholungen)“ unter Meine, in der Suche zusätzlich „Workout planen“ und „Plan nach Gewichtung“, „Timer-Workout aus Blöcken“ statt „Neues Workout“; Mobility & Stretch heißt jetzt auch „Katalog · Übungen · Meine“; Summit „Mit Stange“ statt „Alle Geräte“.
- Schnelltest 32 Prüfungen. Fassung 2026-10-10-39.

## 2026-10-10 · Durchsicht: Statistik und Wortlaut passend zum Workout-Bereich

- **Statistik**: Air und Studio stehen jetzt auf **einer** Karte „Workout“ (ein Besuch aus beiden zählt einmal, ein Block „Muskelgruppen – letzte 7 Tage“). Gespeichert wird weiter getrennt (`b` = lib/timer), nur die Anzeige fasst zusammen; Statistik-Karten: Workout · Timer · Summit · Run · Mobility & Stretch.
- **Wortlaut**: „In der Bibliothek ausblenden“ → „Im Katalog ausblenden“, „Aus der Bibliothek“ → „Aus dem Katalog“, Einführung „im Fitnessstudio“, `quellen.html` und README ohne „Studio/Air“ als Bereichsnamen; ungenutzte Texte (Air/Studio-Namen, `in2`, `in3`, `zpHint` …) entfernt.
- Schnelltest: Statistik prüft fünf (mit Fokus ohne Run: vier) Karten und dass ein Studio-Eintrag zur Karte „Workout“ zählt. Fassung 2026-10-10-37.

## 2026-10-10 · Workout: 13 Programme fürs Fitnessstudio, „Fitnessstudio“ zusammengefasst, untere Leiste

- **Ausrüstung zusammengefasst**: „Fitnessstudio“ umfasst jetzt Geräte, Kabel, Langhantel und die Bank mit Kurzhanteln (vorher drei Chips: Gerät, Kabel, Langhantel). Fünf Chips: Fitnessstudio · Kurzhantel & Kettlebell · Stange & Barren · Widerstandsband · Körpergewicht. Gespeicherte Auswahl wird mitgenommen (`studioFilterAlt`). Der Ort-Schalter bleibt nur im Katalog.
- **13 Programme fürs Fitnessstudio** nach Online-Recherche (ACSM, Fachartikel; siehe `quellen.html`): Ganzkörper A und B (Einsteiger, 3 × 12, 2–3 Tage), Oberkörper und Unterkörper (4 Tage), Legday, **Brust & Trizeps**, **Rücken & Bizeps**, Schultern, Arme, Po & Beine, Bauch & Rumpf, Haltung & Rücken, Tiefenmuskulatur. Reihenfolge: große vor kleinen Muskeln, Drücken und Ziehen im Wechsel; Pausen je Übung aus der Bibliothek (60 s an Geräten, 90 s bei schweren Grundübungen). Auf dem Deckblatt steht ein kurzer Hinweis (`LIB_WORKOUT_INFO`): für wen, wie oft, wie.
- **Katalog ohne „Überrasch mich“ und „Workout planen“** (beides bleibt bei Übungen und Meine); „Überrasch mich“ ist flächig und ruhig statt mit Verlauf und Schatten.
- **Untere Leiste (Start · Suche · Statistik · Einstellungen)** steht jetzt auch im Katalog, bei Übungen und bei Meine; im Plan-Bau nicht (dort steht die Fertig-Leiste). Der Plus-Knopf sitzt darüber.
- Fassung 2026-10-10-36.

## 2026-10-10 · Workout: Politur (selbst speichern, Fitnessstudio · Freiluft, neue Programme, modernere Gestaltung)

- **Speichert selbst**: Der Baukasten („Workout mit Timer bauen“) sichert jede Änderung sofort, sobald eine Übung drin ist; kein Speichern-Knopf, keine Nachfrage beim Zurück (die Anzeige zeigt „Gespeichert“). Ein neues Workout ohne Übung bleibt unangelegt. Ein neuer Plan ist sofort da; bleibt er leer, wird er beim Verlassen wieder entfernt.
- **Katalog mit demselben Filter wie die Übungen** (Gruppe, Ausrüstung, Körperkarte, Detailansicht; die Auswahl gilt für beide Reiter). Gruppe und Körperkarte: mindestens ein Drittel der Übungen passt; Ausrüstung: jede Übung geht mit dem Gewählten (Körpergewicht braucht nichts). Die Workouts stehen unter denselben Bereichen wie die Übungen, dazu **Ganzkörper**.
- **Ganz vorn im Katalog der Schalter Fitnessstudio · Freiluft** (mit Anzahl; gemerkt in `settings.katOrt`, Standard Freiluft). Fitnessstudio = Workouts mit Geräten oder Langhantel, Freiluft = alles andere.
- **Vier neue Programme fürs Fitnessstudio**: Ganzkörper, Legday, Arme, Tiefenmuskulatur (3 × 40 s, 60 s Pause; Tiefenmuskulatur mit 4 Runden, damit Seitenübungen gleich oft laufen).
- **„Gerät“ heißt „Fitnessstudio“** in der Ausrüstung des Filters.
- **Moderner**: Kapsel-Reiter, größere Ort-Karten, farbige Bereiche (je Körperregion eine Farbe), ruhigere Karten, „Überrasch mich“ als gefüllter Knopf. Schnelltest 31 Prüfungen. Fassung 2026-10-10-35.

## 2026-10-10 · Workout: Air und Studio unter einem Dach (Katalog, Übungen, Meine)

- **Ein Bereich „Workout“** (intern `katalog`) ersetzt die Karten Air und Studio auf der Startseite (`js/11b-katalog.js`; gespeicherte Reihenfolge und Fokus werden gelesen, nichts wird umgeschrieben). Die Routen `#library` und `#timers` führen weiter hierher, die Statistik kennt Air und Studio weiter getrennt.
- **Drei Reiter**: **Katalog** (die fertigen Workouts nach Fokus: Cardio, Gewicht, Bodyweight, Calisthenics, Beine, Rücken, Bauch / Core, Arme, Gemischt) · **Übungen** (alle 204 Übungen nach Bereichen: Brust, Rücken, Schultern, Arme, Bauch & Rumpf, Beine & Po, Cardio & Ausdauer, Eigene) · **Meine** (eigene Workouts mit Timer und Pläne).
- **Zu Beginn nur die Überschriften**: Bereiche sind zugeklappt (mit Anzahl); mit Filter oder Suche stehen die Treffer offen, Antippen klappt auf und zu, beim nächsten Besuch ist wieder alles zu.
- **Zuordnung**: Studio-Übungen behalten ihre Gruppe, Air-Übungen kommen dorthin, wo ihr erster Hauptmuskel liegt, Ausdauerübungen in Cardio (`katGruppeVon`). Die Gruppen-Chips des Filters gelten damit für Air und Studio gemeinsam; der Filter ist der bekannte (Gruppe, Ausrüstung, Körperkarte, Detailansicht).
- **Zwei Einstiege** unter den Reitern: **Überrasch mich** (fragt wie bisher Zeit und Ausrüstung) und **Workout planen**.
- **Plan-Bau** auf den Bereichen: oben die Körperkarte des Plans (viel, am Rande, Lücken), zugeklappte Bereiche zeigen „n gewählt“. **Mit Timer starten** macht aus einem Plan ein Workout mit Timer (Air- und Studio-Übungen hintereinander; eine Kopie unter Meine, die beim erneuten Starten aktualisiert wird).
- Einführung auf vier Seiten (Air und Studio sind eine), „Was ist was?“, Suche und Einstellungen › Fokus kennen den Bereich. Schnelltest angepasst und um den Planer ergänzt (30/30). Fassung 2026-10-10-34 (auf Wunsch: Bereich „Workout“, erster Reiter „Katalog“).
- **Offen für den Feinschliff**: Plan nach Gewichtung zieht weiter nur Studio-Übungen; Übungen neu ausblenden geht noch nicht (schon ausgeblendete stehen unten bei „Ausgeblendet“ mit „Einblenden“); Texte mit „Air“/„Studio“ in Hinweisen und Statistik; Zuordnung einzelner Übungen zu Bereichen.

## 2026-10-10 · Rückmeldungen: Dehnen als Standbild, Detailansicht, verständlicher Installationshinweis

- **Dehnen**: Die 19 gehaltenen Dehnübungen zeigen nur noch die **Endstellung** als Standbild (kein Hin-und-her mehr). In Bewegung bleiben Katze-Kuh, Kobra, World's Greatest Stretch und Armkreisen. Die Halteübungen (Plank, Wandsitz, Dead Hang …) sind unverändert.
- **Körperkarte**: „Grob · Fein“ heißt jetzt **Detailansicht** und ist ein einzelner Schalter (aus = 10 Zonen, an = 21 Zonen; Einstellung `settings.kkFein` bleibt). Die Skala „selten – oft“ unter der Karte in Auswertung und Workout-Kopf entfällt.
- **Installationshinweis** (Startseite, Einstellungen, Anleitung): statt „Für dauerhaften Speicher installieren“ jetzt „Damit deine Daten nicht verloren gehen“ mit einem Satz, warum, und einem, wie.
- Schnelltest an den neuen Schalter angepasst (29/29). Fassung 2026-10-10-32.

## 2026-10-09 · Gesamtdurchgang (Inhalte, Texte, Bedienung, Figuren)

- **Inhalte geprüft (automatisch über alle 227 Übungen)**: Name, Hinweis, Anleitung (3 Schritte), Haltung, Muskeln in Deutsch und Englisch vollständig und gleich lang, keine Doppelleerzeichen, Wortdopplungen oder Zeichenfehler, keine deutschen Umlaute im Englischen; Workouts, Studio-Gruppen, Ketten, Aliase und Aufwärm-Listen verweisen nur auf vorhandene Übungen; Zeiten, Runden und Pausen plausibel.
- **Texte**: 897 Texte, Deutsch und Englisch haben dieselben Schlüssel und Platzhalter. „Air“ auf der Startseite heißt jetzt „Draußen und zu Hause“ (bisher „im Calisthenicspark“, passte seit Band und Kurzhanteln nicht mehr).
- **Bedienung**: Die Statistik hat jetzt wie Suche und Einstellungen einen Zurück-Pfeil.
- **Figuren (alle 227 durchgesehen)**: Kein Kopf mehr abgeschnitten (Wadenmaschine, Beinpresse 45°, einbeiniges Kreuzheben mit Band). L-Sit neu: Stütz auf zwei kleinen Parallettes, erst Beine unten, dann waagerecht (vorher sah es aus wie ein Sitz auf einem Hocker). Fassung 2026-10-09-31.
- Offen/optional: rund 100 ungenutzte Textschlüssel aus früheren Funktionen in `texte.js` (z. B. `fig…`) könnten gelöscht werden; sie schaden nicht.

## 2026-10-09 · Figuren: Dehnen und Halteübungen bewegen sich

- Alle **Dehnübungen** (19) und die **Halteübungen** Kniebeuge halten, Wandsitz, Dead Hang, Plank, Hollow Hold, Hängender L-Sit haben jetzt **zwei Posen: Ausgangsstellung → Dehnung bzw. Haltung**. Die Figur geht also in die Position hinein, statt nur zu stehen (vorher eine einzige Pose, bei manchen kaum zu erkennen).
- **Neu gezeichnet**: Nackendehnung (Kopf kippt zur Seite, Hand am Kopf), Schulter (Arm quer vor der Brust, andere Hand zieht), Trizeps (Ellbogen hoch, Hand im Nacken, andere Hand am Ellbogen), Seitbeuge (Oberkörper kippt über).
- **Nachgeschärft**: Plank Shoulder Taps (eine Hand hebt ab und tippt die Schulter), Scapular Push-ups (die Brust sinkt ab).
- Nur L-Sit und Stütz halten bleiben einzelne Posen (Reck und Barren lassen sich als Ausgangsstellung nicht klar zeichnen). Fassung 2026-10-09-29.
- **Suche**: Dehnübungen erscheinen jetzt ebenfalls als quadratische Kacheln (in der Farbe von Mobility & Stretch), nicht mehr als Zeilen. Fassung 2026-10-09-30.

## 2026-10-09 · Programmlogik in 20 Teile aufgeteilt

- `app.js` (fast 8.000 Zeilen) ist jetzt **`js/01-basis.js` … `js/20-walzen-start.js`**: ein Teil je Themenbereich (Basis/Speicher, Bibliothek, Router, Start, Suche, Studio, Körperkarte, Statistik, Editor, Lauf, Audio, Timer-Motor …), 100 bis 850 Zeilen. Kein Build nötig: gewöhnliche Skripte, die nacheinander im selben Gültigkeitsbereich laufen. Verhalten unverändert (Schnelltest 29/29).
- **Wichtig beim Aufteilen entdeckt:** `loadDB` ruft schon beim Laden `pruneHistory` auf. Stand das in einem späteren Teil, startete die App (wegen `try/catch` unbemerkt) mit leeren Daten. Die Verlauf-Hilfen (`pruneHistory`, `besuche`, `wocheKey` …) stehen deshalb am Ende von `01-basis.js`; die Regel steht in der README (Tabelle „Dateien“).
- `sw.js` listet alle Teile im Offline-Speicher; `?v=` in `index.html` gilt für jede Zeile. Fassung 2026-10-09-28.

## 2026-10-09 · Körperkarte grob/fein, im Workout-Kopf und in Mobility & Stretch; Studio-Ausrüstung

- **Grob · Fein**: überall, wo die Körperkarte steht (Übungsinfo, Workout-Kopf, Auswertung, Filter in Air, Studio, Baukasten, Suche, Mobility & Stretch), gibt es unter der Karte einen Schalter mit Unterstrich. **Grob** (Standard) = 10 Zonen, **Fein** = 21 Zonen und die Silhouetten größer, damit sich kleine Zonen am Handy antippen lassen. Die Wahl gilt für die ganze App (`settings.kkFein`); eine gewählte Zone wandert mit (z. B. „Hintere Schulter“ wird grob zu „Schultern“). Gerechnet wird immer fein, grob fasst zusammen (`KK_F2G`).
- **Workout-Kopf**: Deckblatt und Baukasten zeigen oben die Körperkarte mit **Viel**, **Nur am Rande** und **Lücken** (`kkKopfHTML`).
- **Mobility & Stretch**: dieselbe Körperkarte als Filter (Dehnen und Aufwärmen, `settings.wsZonen`) und im Kopf von Aufwärm- und Dehn-Workouts (dort zählen Dehnübungen mit).
- **Studio**: Langhantel, Kurzhantel & Kettlebell, Stange & Barren, Widerstandsband und Körpergewicht stehen jetzt bei **Ausrüstung**, nicht mehr bei den Gruppen. Die Gruppen sind nur noch die sechs Muskelgruppen; die Langhantel-Übungen stehen in ihrer Muskelgruppe (`STUDIO_GRUPPEN` in `daten.js`). Mit einem Ausrüstungs-Chip stehen die Air-Gruppen offen, sonst zugeklappt unter „Aus Air“ (jetzt vier, neu: Widerstandsband). Alte gespeicherte Gruppen-Chips ziehen automatisch in die Ausrüstung um (`studioFilterAlt`).
- Fassung 2026-10-09-24.
- **Filterkarte aufgeräumt** (alle Filter): Chips ohne Symbole und rund, klarer Abstand zwischen den Abschnitten, Fuß mit Trennlinie. Körper: Überschrift und Grob · Fein in einer Zeile, Silhouetten etwas kleiner, darunter die Auswahl bzw. „Zonen antippen“; die Zonen-Chips stehen unter „Als Liste wählen“ (zugeklappt, Zustand wird gemerkt, `settings.kkListeAuf`). Fassung 2026-10-09-25.
- **Einstellungen einheitlich**: jede Gruppe (Bereiche, Darstellung, Training, Daten) hat Symbol-Kachel + Titel wie die Zeilen unter „Mehr“; Quellen und Datenschutz sehen aus wie die anderen Zeilen (Symbol, gleicher Pfeil); die drei Sicherungs-Knöpfe haben alle ein Symbol; „Alle Daten löschen“ steht abgesetzt und rot am Ende.
- **Suche**: Wer eine Körperzone wählt, sieht auch die **Studio-Übungen als Kacheln** (antippen = Studio-Seite, lange drücken = in Plan legen). Fassung 2026-10-09-27.

## 2026-10-09 · Körperkarte auch im Studio, Unterer Rücken als eigene Zone

- **Studio**: die Filterkarte (Studio › Übungen und beim Zusammenstellen eines Plans) hat jetzt dieselbe Zeile „Körper“ wie Air: Zonen antippen, mehrere möglich; „Zurücksetzen“ löscht sie mit. Gespeichert in `settings.stZonen`.
- **Körperkarte jetzt 10 Zonen**: neu **Unterer Rücken** (hinten, eigene Zone neben Rücken).
- Schnelltest prüft den Studio-Zonenfilter. Fassung 2026-10-09-22.

## 2026-10-09 · Körperkarte zurück auf 17 Zonen, Band-Inhalte gegengeprüft, Figuren nachgeschärft

- **Körperkarte jetzt 9 Zonen** (17 und 21 waren am Handy zu fein). Neu bleibt: Tippen auf die Silhouetten in der Übungsinfo vergrößert sie und nennt die Zonen mit Namen.
- **Band-Inhalte gegen Quellen abgeglichen** (ACE-Übungsbibliothek und -Artikel, THERABAND, NHS Wales; Plausibilitätsprüfung, keine Fachprüfung): u. a. Hinweis zur Schulter beim Aufrechten Rudern, 45°-Grenze beim Beinheben, Hammer-Curl mit Brachialis zuerst, Hinweise beim Klimmzug mit Bandhilfe. Neuer Abschnitt **„Mit dem Band“** in jeder Band-Übungsinfo (Band prüfen, Befestigung, nie unter Spannung loslassen, Dehnungsgrenze). Quellen [12] und [13] in `quellen.html`, Liste der Änderungen in `docs/FACHPRUEFUNG.md`.
- **Figuren**: Band zwischen den Händen liegt bei Reverse Fly jetzt vor dem Körper (Klasse `gv`), Pull-Apart oben als V, Seitbeuge mit Hüftversatz, Muschel (Knie hebt sich deutlich), Beinstrecken im Liegen mit Fußspitze.
- Fassung 2026-10-09-19.

## 2026-10-09 · Körperkarte und Band-Animation

- **Körperkarte** (zwei Silhouetten vorn/hinten, 9 große Zonen (Schultern, Brust, Arme, Rücken, Bauch & Rumpf, Gesäß, Oberschenkel vorn/hinten, Waden), damit sie sich am Handy ohne Zoomen antippen lassen; die Balken der Auswertung bleiben bei den sechs Gruppen): in der **Übungsinfo** (Air und Studio) zeigt sie, was trainiert (kräftig) und unterstützt wird (hell); in der **Auswertung** eines Workouts, Plans und der Woche addieren sich die Gruppen – je öfter, desto kräftiger, darunter steht, was noch fehlt. Beim Workout-Bauen ist die Auswertung gleich aufgeklappt.
- **Filter nach Körperbereich**: in Air › Übungen und im Baukasten (Filterkarte, Zeile „Körper“) sowie in der **Suche** (aufklappbare Zeile): Gruppen antippen, mehrere möglich; es erscheinen Übungen, die diese Gruppen als Hauptmuskeln haben.
- **Band wird gedehnt**: in der Animation läuft das Band mit Händen, Füßen und Knien mit; je länger, desto dünner, kürzer als in Ruhe hängt es durch. Technik: Band-Linien tragen `data-bd` (Marken), `bandSplit` in `app.js` löst sie aus den festen Geräteteilen und zeichnet sie je Bild neu.
- **Suche**: Air-Übungen erscheinen als quadratische Kacheln wie unter Air › Übungen (antippen = Info, ▶, ☆, lange drücken); Studio-Übungen und alle anderen Treffer bleiben Zeilen.
- Schnelltest 29 Prüfungen (neu: Körperkarte in Info, Filter, Auswertung und Suche, Muskelnamen ohne Zone). Fassung 2026-10-09-17.

## 2026-10-09 · Air: Widerstandsband als Gerät

- Neues Gerät **Widerstandsband** (`band`) in der Ausrüstung (Filter in Air › Übungen, Gerät-Symbol auf der Kachel). Die Übung „Klimmzug mit Bandhilfe“ braucht zusätzlich die Stange.
- **38 neue Übungen** in Air (Rücken 5, Brust 5, Schultern 5, Bauch 5, Bizeps 4, Trizeps 5, Gesäß 5, Beine 4), jeweils mit Figur (Band als dünne Linie, Befestigung als Ring), „So geht's“, Haltung und Vermeiden, Hauptmuskeln und Hilfsmuskeln – Deutsch und Englisch. Liste der Übungen nach einem Übungsplakat für Widerstandsband-Training; Texte und Figuren sind eigene Zusammenstellungen.
- **4 Workouts**: Ganzkörper, Oberkörper, Beine & Po und Rumpf mit Band (je 3×40 s / 20 s).
- „Leichter / Schwerer“: Push-ups → Liegestütze mit Band, Klimmzug mit Bandhilfe → Pull-ups, Air Squats → Kniebeuge mit Band.
- **Zweite Ansichten** (Info-Karte): Rumpfdrehung im Sitzen und Kniende Rumpfdrehung von vorn, Kniebeuge von vorn, Hammer-Curl von vorn, Bizeps-Curl von der Seite. Band in der Akzentfarbe, Figuren nachgeschärft (Fassung 2026-10-09-6).
- Technik: Block „Widerstandsband“ am Ende von `daten.js` (Posen aus Winkeln gebaut, trägt sich in die bestehenden Tabellen ein); `EQUIP_ICON.band` in `app.js`, Linienstil `.gb` in `app.css`. Fachprüfung offen (siehe `docs/FACHPRUEFUNG.md`).

## 2026-10-05 · Run moderner, GPS-Vergleich entfernt

- **GPS-Vergleich (Beta-Test) entfernt**: kein zweiter „ungefährer“ Modus mehr, kein Schalter, keine Vergleichskarte, Texte und Test angepasst (bereits gespeicherte Läufe behalten ihre Daten, der Vergleich wird nur nicht mehr angezeigt)
- **Run neu gestaltet**: Startseite mit großer Kilometer-Summe und rundem Start-Knopf, Verlauf und Ansagen darunter; Live-Ansicht mit sehr großer Zeit, Kennzahlen als Kacheln und GPS-Status als Punkt (grün gut, gelb schwach, rot kein Signal, pulsierend bei Suche); größerer Countdown
- **Routenkarte minimalistisch**: eine ruhige Linie in der Textfarbe, Start als Ring, Ziel als Punkt (live mit sanftem Puls), keine Farben, kein Raster; Bestzeit-Kilometer nur fett. Fassung 2026-10-02-26

## 2026-10-05 · Bodyweight = alles ohne Gerät

- Der Filter **Bodyweight** zeigt jetzt jede Übung ohne Ausrüstung (`bwDazu`): auch Burpees, Jumping Jacks, Mountain Climbers, Planks, Sit-ups usw. – vorher nur die wenigen mit der Kategorie „Bodyweight“. Dehnübungen und Übungen mit Stange/Dip/Geräten zählen nicht dazu; eigene Übungen behalten ihre gewählten Kategorien. Fassung 2026-10-02-27

## 2026-10-05 · Summit: Plus auch bei Einheiten

- Im Reiter **Einheiten** gibt es jetzt unten rechts ein Plus: öffnet direkt „Neue Einheit“ (Programme antippen und hintereinander legen); die eigene Einheit steht danach oben in der Liste. Fassung 2026-10-02-28

## 2026-10-05 · Run: Name/Notiz, Intervall, Auto-Pause, Pace je Kilometer

- **Lauf bearbeiten**: im Detail Name (z. B. „Intervalle“) und Notiz (z. B. „Regen“), werden beim Tippen gespeichert; der Name steht in der Verlaufsliste hinter den Kilometern
- **Intervall-Lauf** (Run-Startseite): Laufen und Gehen in Sekunden einstellbar; im Lauf eine Anzeige „Laufen · 0:42 · Runde 3“, beim Wechsel Signalton, Vibration und Ansage („Laufen!“/„Gehen!“), Tick in den letzten 3 s; gespeichert als `iv`, im Detail „Intervall 1:00 / 1:00“
- **Auto-Pause** (Regler Aus bis 20 s, mindestens 5 s): ohne Bewegung (kein neuer GPS-Schritt, Gerät meldet Tempo <0,5 m/s) pausiert der Lauf, die Stehzeit wird herausgerechnet (Pause beginnt beim letzten Schritt); weiter von selbst bei ≥ 10 m Weg vom Pausenort oder ≥ 1,5 m/s. Herausgerechnete Pausen stehen im Detail (`pause`)
- **Pace je Kilometer** im Detail als Balken (schnellster kräftig), angefangener Rest-Kilometer ab 100 m zuletzt
- Schnelltest 21 Prüfungen (neu: Auto-Pause/Intervall, Name/Notiz). Fassung 2026-10-02-30

## 2026-10-06 · Run: Abdunkeln früher, Knöpfe 3 s halten

- **Abdunkeln** steht als eigener, breiter Knopf ganz oben (Mond-Symbol) und ist schon im Countdown möglich (die Zahl läuft im dunklen Bild weiter und geht nahtlos in Zeit und Kilometer über). Nach dem Lauf, auf der Startseite und im Detail ist der dunkle Bildschirm sicher weg (`runDunkelWeg`)
- **Im normalen Lauf-Bildschirm lösen alle Knöpfe (Abdunkeln, Pause/Weiter, Ansagen, Beenden) erst nach 3 s Gedrückthalten aus** (`runHalten`, `RUN_HALTEN`): der Knopf füllt sich dabei, ein kurzer Tipp tut nichts, Tastatur-Klick löst sofort aus. Hinweis unter den Knöpfen. Aufwecken aus dem Dunkel weiter 2 s halten. Schnelltest 22 Prüfungen. Fassung 2026-10-02-32

## 2026-10-06 · Leiste unten, Statistik, Fokus

- **Leiste unten** (`tabLeiste`, `#tabbar`): Start · Suche · Statistik · Einstellungen, nur auf diesen vier Hauptseiten (in Listen, Editoren und im Training ausgeblendet). Lupe und Zahnrad oben auf der Startseite entfallen
- **Statistik** (`#stats`, `renderStats`): Training (Trainings und Zeit der letzten 7 Tage, Trainings der letzten 30 Tage), Muskelgruppen der letzten 7 Tage (von der Startseite hierher verlegt) und Run (Läufe, Kilometer, km der letzten 7 Tage, längster Lauf, schnellste und Ø-Pace); alles lokal aus den gespeicherten Daten. Die Wochenzeile „Diese Woche“ bleibt auf der Startseite
- **Fokus** ganz oben in den Einstellungen: Schalter je Bereich (Air, Studio, Summit, Mobility & Stretch, Run) – ausgeblendete Bereiche verschwinden von der Startseite (`settings.fokusAus`), Daten und Suche bleiben; sind alle aus, zeigt die Startseite einen Hinweis mit Knopf zu den Einstellungen
- Schnelltest 23 Prüfungen (neu: Leiste, Statistik, Fokus). Fassung 2026-10-02-33

## 2026-10-06 · Statistik nach Fokus und Nutzung, Fokus kompakt

- **Statistik richtet sich nach dem Fokus**: nur eingeschaltete Bereiche erscheinen, der in den letzten 4 Wochen am meisten genutzte steht oben (bei Gleichstand die Reihenfolge der Startseite). Oben ein Überblick (Trainings und Zeit 7 Tage, Trainings 4 Wochen); je Bereich Trainings, Zeit und „Zuletzt“, bei Air und Studio die Muskelgruppen der letzten 7 Tage; Run mit Läufen, Kilometern, längstem Lauf, Paces und **Kilometern pro Woche** (4 Wochen als Balken). Alles ohne Server
- **Verlauf merkt sich den Bereich** (`b` = lib/timer/reps/warm/run in `state.db.history`, `bereichVonQuelle`); ältere Einträge ohne `b` werden geschätzt (Studio, sonst mit Übungen = Air, ohne Übungen = Run). Der Kurz-Verlauf hält jetzt 31 statt 14 Tage (`histKeepDays`), damit die 4-Wochen-Zahlen stimmen
- **Fokus in den Einstellungen kompakt**: fünf Chips in einer Zeile mit Bereichsfarbe statt fünf Schalterzeilen. Schnelltest 23 Prüfungen. Fassung 2026-10-02-34

## 2026-10-06 · Fokus wie Darstellung, Filter starten zugeklappt

- **Fokus** in den Einstellungen im Stil von „Darstellung“: Karte mit Beschriftung „Bereiche auf der Startseite“ und denselben Auswahl-Knöpfen (`.theme-pick`, ausgewählt = an), statt Chips
- **Filter beginnen zugeklappt**: Air-Filter (`libFilterOpen`), Studio-Filter (`stFilterZu`) und Studio-Timer (`stTimerAuf`) wurden bisher dauerhaft offen gemerkt; sie werden jetzt beim Besuch der Startseite zurückgesetzt, innerhalb eines Besuchs bleibt der Zustand. Fassung 2026-10-02-36

## 2026-10-06 · Statistik mit Diagrammen, neue Bereichs-Reihenfolge

- **Statistik einladender**: Kopf mit großer Zahl (Trainings in 7 Tagen), Vergleich zum Zeitraum davor und Wochen-Serie; **Verlauf** über 8 Wochen als Balken (umschaltbar Zeit/Trainings); **Kalender** der letzten 4 Wochen (Tage dunkler je Trainingszeit); je Bereich eine Karte mit Wochenbalken in der Bereichsfarbe; Run mit Kilometern pro Woche, **Pace-Verlauf** der letzten Läufe als Linie mit Trend-Satz und Rekorden (längster Lauf, schnellster Kilometer, schnellste Pace); Summit mit „Bestzeiten verbessert“; Muskelgruppen bei Air und Studio. Ohne Daten ein freundlicher Start mit Platzhalter-Balken
- **Wochensummen** (`settings.statW[Montag] = { n, s, a:{ bereich:{ n, s } } }`): was nach 31 Tagen aus dem Kurz-Verlauf fällt, wird als Wochensumme behalten (höchstens 60 Wochen), damit der Fortschritt über Monate sichtbar bleibt; nur lokal, in Sicherung und Schnappschuss enthalten; Datenschutzseite ergänzt
- **Reihenfolge der Bereiche**: Air, Studio, Summit, Run, Mobility & Stretch (Standard und einmalige Übernahme `bereicheV`); die Statistik stellt weiterhin den zuletzt am meisten genutzten Bereich nach oben. Schnelltest 23 Prüfungen. Fassung 2026-10-02-37

## 2026-10-06 · Run ohne Beta, Run unten in der Statistik

- **„[BETA]“ bei Run entfernt** (Titel, Kachel, Hinweise, Datenschutzseite, Schnelltest)
- **Statistik**: Run steht als zweitletzter Bereich, Mobility & Stretch als letzter; davor die übrigen nach Nutzung. Die Startseite bleibt unverändert (Air, Studio, Summit, Run, Mobility & Stretch). Fassung 2026-10-02-38

## 2026-10-06 · Statistik: Diagramme verschiebbar

- **Verlauf, Wochenbalken je Bereich, Kilometer pro Woche und Pace-Linie lassen sich nach links wischen**, solange Daten da sind (mindestens 8, höchstens 104 Wochen; startet bei „jetzt“ rechts; Balkenbreite fest, `.bscroll`). Pace-Linie zeigt bis zu 60 Läufe, der Trend-Satz nutzt die letzten 12. Fassung 2026-10-02-39

## 2026-10-06 · Statistik: Kalender einklappbar

- „Letzte 4 Wochen“ ist einklappbar (startet zugeklappt, Zeile zeigt die aktiven Tage), die Tage sind je nach Trainingszeit dunkler (Legende „weniger → mehr Trainingszeit“). Fassung 2026-10-02-40

## 2026-10-06 · Besuch-Regel, Statistik über die ganze Zeit, README, Texte ausgelagert

- **Ein Training = ein Besuch**: Timer-Einträge mit höchstens 60 Minuten Abstand zählen zusammen (`besuche()`, `besuchLuecke()`); die Trainingszeit läuft vom ersten Start bis zum Ende des letzten Timers. Gilt für Statistik und Wochenzeile; Läufe zählen einzeln
- **Statistik über die ganze Zeit**: Wochensummen (`settings.statW`) ohne 60-Wochen-Grenze (bis ca. 20 Jahre), jetzt als Besuche archiviert (`bn`/`bs`); Verlauf und Bereichs-Diagramme umschaltbar **Woche · Monat · Jahr** (nach links wischen, so weit Daten da sind; Woche zeigt bis zu 104 Wochen)
- **README neu** (aktueller Stand inkl. Run, Statistik, Leiste, Fokus, Grundsatz „lokal, ohne Server“), **VERLAUF.md gekürzt** (ältere Einträge in `docs/VERLAUF-Archiv.md`), neuer **`docs/TESTPLAN.md`** für Ton und GPS auf dem echten Handy
- **Texte in `texte.js`** (`window.BLOC_TEXTE`, ein Schlüssel pro Zeile statt zwei Zeilen mit je 7.000+ Zeichen); `app.js` nutzt `var I18N = window.BLOC_TEXTE`. `texte.js` steht im Service-Worker-Grundgerüst und in `index.html`. Schnelltest 24 Prüfungen (neu: Besuche, Monat/Jahr, Archiv). Fassung 2026-10-02-43

## 2026-10-06 · Statistik lebendiger

- **Wochenziel-Ring** statt großer Zahl: Trainings dieser Woche (ab Montag) von einem einstellbaren Ziel (1–7, `settings.wochenZiel`, Standard 3), Ring füllt sich animiert, bei erreichtem Ziel „Wochenziel geschafft!“; Vergleich mit der Vorwoche und Serie als Chips
- **Balken in Akzentfarbe** (laufende Woche kräftig, frühere zart) mit Aufbau-Animation, Kalender in Akzentfarbe, **Bereichskarten** mit Farbverlauf und drei Kennzahlen (Trainings, Zeit, Zuletzt; Run: Läufe, km, Zuletzt); Werte unter einer halben Minute zeigen „<1“ statt „0“. Fassung 2026-10-02-44

## 2026-10-06 · Favoriten tragen wieder die Farbe ihres Bereichs

- Favoriten auf der Startseite waren durch eine Designregel (`.list-item .playbtn.bl` → Air-Blau) wieder alle blau. Jetzt: **Air blau** (`tp`), **Studio-Pläne violett** (`st`), **Timer-Workouts und Blöcke hellblau** (`ti`), Summit gold, Mobility grün. Fassung 2026-10-02-45
- Neu im Ordner `promo/`: 30-Sekunden-Werbevideo als HTML (`promo-bloc.html`, gebaut mit `build.sh` aus `promo-template.html` und den Bildschirmfotos in `bilder/`; Musik wird im Browser erzeugt, Aufnahme als MP4/WebM direkt im Browser). Nicht Teil der App-Auslieferung

## 2026-10-06 · Quellen & Substanz, Skater-Figur

- **`quellen.html`** (aus Einstellungen › „Quellen & Hintergrund“, aus den Info-Hinweisen und aus der Statistik verlinkt): ehrliche Vorbemerkung (eigene Zusammenstellungen, nicht fachlich geprüft), Tabelle „woran sich BLOC orientiert“ und 11 geprüfte Quellen (WHO 2020, Nationale Empfehlungen 2016, ACSM 2009 und 2011, Schoenfeld 2016, Buchheit & Laursen 2013, Tabata 1996, Behm 2016, NHS, ACE). Deutsch und Englisch; im Service-Worker-Grundgerüst
- **Statistik › Bewegungsempfehlung**: Bewegung dieser Woche (Ziel 150 min) und Krafttage (Ziel 2) als Balken, mit Link zu den Quellen; Mobility & Stretch zählt nicht mit
- **`docs/FACHPRUEFUNG.md`**: Checkliste für eine Prüfung der Inhalte durch eine Fachperson
- **Figur Skater Jumps** neu nach dem seitlichen Ausfallschritt (Standbein gebeugt, anderes Bein seitlich gestreckt, Hand Richtung Fuß; Vorderansicht); **Pistol Squat**: Spielbein in der Ausgangshaltung nach vorn gestreckt. Entwicklungshilfe `?dev` (`window.BLOC_DEV`) zum Prüfen der Figuren. Fassung 2026-10-02-46

## 2026-10-06 · Wochenziel zählt Trainingstage

- Das Wochenziel (1–7) und der Ring zählen jetzt **verschiedene Tage mit Training**, nicht mehr Einheiten: mehrere Trainings am selben Tag sind ein Tag; der Vergleich mit der Vorwoche zählt ebenfalls Tage („In der Vorwoche: 4“). Beschriftungen angepasst („Trainingstage diese Woche“, „von 3 Tagen“, „Wochenziel (Tage)“). Fassung 2026-10-02-47

## 2026-10-06 · Drei kleine Hilfen (schlank)

- **„Was ist was?“**: Link neben „Bereiche“ auf der Startseite (`.sec-link`), öffnet fünf Zeilen Klartext zu Air, Studio, Summit, Run, Mobility; die Startseite selbst bleibt unverändert
- **Bestleistung bemerken** (Studio): trägt man einen Satz mit mehr als dem bisherigen Bestgewicht ein, zeigt die Karte eine ruhige Zeile „Neue Bestleistung · 120 kg × 10 · vorher 117,5 kg“ (`studioPR`); verschwindet bei „Letzten Satz löschen“ oder beim Verlassen der Karte. Der Verlauf selbst (Kurve, Bestwert, letzte Einheiten) gab es schon
- **Leichter / Schwerer** in der Übungsinfo („Passt es nicht?“): zwei Knöpfe zur nächst leichteren und nächst schwereren Übung (`LZ_KETTEN` in `daten.js`, 9 Ketten, ca. 35 Übungen; nicht fachlich geprüft, siehe `quellen.html`)
- Schnelltest 25 Prüfungen. Fassung 2026-10-02-49

## 2026-10-06 · Skater: ruhigere Bewegung

- Skater Jumps: die Bewegung lief über ein aufrechtes Stehen in der Mitte und wirkte wie hektisches Hüpfen. Jetzt: Landung (seitlicher Ausfallschritt) → **tiefer, breiter Stand in der Mitte** → Gegenseite, weich überblendet, Zyklus ca. 1,6 s. Fassung 2026-10-02-50

## 2026-10-06 · Timer-Ring repariert

- Beim laufenden Timer erschien außen ein zweiter, dicker Ring: meine Statistik-CSS (Wochenziel-Ring) nutzte dieselben Klassennamen (`.ring-bg`, `.ring-bar`) wie der Timer und überschrieb dessen dünnen Ring. Der Statistik-Ring heißt jetzt `.stat-ring` / `.sr-bg` / `.sr-bar` / `.sr-mitte`; der Timer sieht wieder aus wie vorher. Lehre: neue Klassen für Statistik/Hilfen mit eigenem Präfix. Fassung 2026-10-02-51

## 2026-10-06 · Suche mit Kategorien, „Figuren prüfen“ entfernt

- **Suche**: unter dem Suchfeld Kategorien als Chips (Alle · Übungen · Workouts · Challenges · Timer · Bereiche · Erstellen, nach links wischbar). Mit gewählter Kategorie und ohne Suchwort erscheinen alle Einträge dieser Kategorie, mit Suchwort wird darin gesucht; „Alle“ ohne Suchwort zeigt wie bisher den Hinweis (`suchKat`, `suchKategorie`)
- **„Figuren prüfen“ aus den Einstellungen entfernt** (Zeile, Seite `#figuren`, `renderFiguren`, Schnelltest dazu). Zum Prüfen der Figuren bleibt `index.html?dev` (`window.BLOC_DEV`). Schnelltest 25 Prüfungen. Fassung 2026-10-02-52

## 2026-10-06 · Skater komplett neu

- Skater Jumps neu gezeichnet nach Beschreibung und Zeichnung von WorkoutLabs (<https://workoutlabs.com/exercise-guide/skaters/>; nur als Vorlage für Haltung und Ablauf, Figur selbst gezeichnet): Landung auf einem Bein (Knie gebeugt), Oberkörper nach vorn, anderes Bein gebeugt hinter dem Körper, Gegenarm vor dem Körper; kurzer Flug mit beiden Füßen in der Luft. Der Blick bleibt nach rechts, Beine und Arme tauschen die Rollen (`qSwap`) – kein Umdrehen und kein Aufrichten dazwischen; Zyklus ca. 1,5 s. Fassung 2026-10-02-53

## 2026-10-07 · Eine Filterkarte für Air, Studio, Mobility & Stretch und Summit

- **Gemeinsame Filterkarte** (`filterKarteHTML`): zugeklappt eine Zeile „Filter“ mit Zusammenfassung (z. B. „Beine, Kurzhantel“) und Zahl der aktiven Filter; aufgeklappt Chips in Gruppen, unten „Zurücksetzen“ und „N … anzeigen“ (klappt die Karte zu, die Zahl entspricht der Liste). Aufgebaut wie die ältere Filteransicht, im aktuellen Layout.
- **Air**: die vier Kacheln (Kraft · Ausdauer · Rumpf · Stangenpark) entfallen; Filter über Training (Cardio … Calisthenics) und Ausrüstung (Ohne Geräte … Dip-Barren), dazu Sortierung. Auch im Workout-Baukasten dieselbe Karte.
- **Studio-Übungen nicht mehr in Air**: Übungen mit Ausrüstung „Fitnessstudio“ (Geräte, Langhantel, eigene Studio-Übungen) erscheinen in Air weder in der Übungsliste noch im Baukasten; der Chip „Fitnessstudio“ entfällt dort. Kein fertiger Air-Workout enthält solche Übungen. Die Suche über alles findet sie weiterhin.
- **Studio**: Gruppen, Ausrüstung und der Schalter „Air-Übungen“ liegen in derselben Karte. **Fehler behoben:** der Filter klappte nach jeder Auswahl zu, weil das Auf/Zu beim ersten Öffnen nicht gespeichert wurde - Mehrfachauswahl war dadurch mühsam. Jetzt bleibt die Karte offen, bis man sie schließt (beim Start der App wieder zu).
- **Mobility & Stretch** (Dehnen): Körperregionen als Chips in der Karte, auch im Baukasten. **Summit**: Stufe (Einheiten) bzw. Level (Programme) und Ausrüstung in der Karte; Zurücksetzen stellt „Mittel“/„Alle“/„Alle Geräte“ wieder her.
- Schnelltest: neuer Test zur Filterkarte (Air ohne Kacheln und ohne Studio-Übungen, Mehrfachwahl in Air, Studio, Dehnen, Summit), bestehende Tests öffnen die Karte vorher. 26 Prüfungen, alle grün. FASSUNG 2026-10-02-54.

## 2026-10-07 · Filterkarte: Summit-Stufe und Studio-Schalter wieder außerhalb

- **Summit**: Stufe (Einheiten) bzw. Level (Programme) stehen wieder sichtbar über der Filterkarte - das ist die Hauptwahl der Seite und gehört nicht hinter eine zugeklappte Karte. In der Karte bleibt nur die Ausrüstung („Alle Geräte“ / „Ohne Stange“); „Zurücksetzen“ betrifft nur diese.
- **Studio**: „Air-Übungen einbeziehen“ ist eine Einstellung, kein Filter - eigene Zeile über der Karte (auch im Plan-Bau). Die Karte enthält nur noch Gruppen und Ausrüstung.
- Schnelltest angepasst (Summit-Stufe ohne Aufklappen, Zurücksetzen nur für die Ausrüstung); 26 Prüfungen, alle grün. FASSUNG 2026-10-02-55.

## 2026-10-07 · Weniger Erklärtext: „?“ statt grauer Zeilen, leere Favoriten nur eine Zeile

- **Erklärtexte über den Listen** (Air › Übungen, Studio, Timer, Plan, Plan-Bau, Workout-Baukasten, Mobility & Stretch, Summit) stehen nur bei den ersten drei Besuchen einer Seite. Danach sitzt ein kleines „?“ neben der Lupe, das den Text in einem Fenster öffnet. Ein Besuch = die Seite von der Startseite aus betreten; Reiter, Filter und Zurück zählen nicht. Gezählt wird lokal in `settings.hinweise` (nichts verlässt das Gerät). Neu: `hinweise()`, `openHinweise()`.
- **Startseite**: leere Favoriten sind keine Box mehr, sondern eine Zeile neben der Überschrift („Favoriten – mit ☆ markieren, dann stehen sie hier“); mit dem ersten Favoriten verschwindet der Hinweis.
- Das „?“ ist kleiner als Zurück und Lupe, und der Titel wird mit „?“ etwas kleiner, damit „Mobility & Stretch“ nicht umbricht.
- Schnelltest: neuer Test zu den Erklärtexten (Zählung, „?“, Fenster, Startseite); 27 Prüfungen, alle grün. FASSUNG 2026-10-02-56.

## 2026-10-07 · Skater Jumps von vorn

- Skater Jumps jetzt in der **Vorderansicht**: man steht der Figur gegenüber, der Oberkörper bleibt zu uns gedreht, die Bewegung läuft seitlich über das Bild (Landung links → Flug → Landung rechts → Flug zurück). Die Profil-Fassung davor wirkte beim Wechsel der Seite wie eine Drehung um 180°.
- **Rücken tief**: in der Landung tief auf einem Bein, der Rücken stark nach unten gebeugt (von vorn: kurzer Rumpf, Kopf tief, bleibt auch im Flug tief), die Hand der Standseite reicht Richtung Boden, das andere Bein ist hinter dem Standbein gekreuzt, der andere Arm schwingt nach außen.
- Daten: `SK_L`/`SK_AIR` (frontal) vor `ILLU_POSES`, Landung rechts per `qMirror`. FASSUNG 2026-10-02-57; Schnelltest 27/27 grün.

## 2026-10-07 · Kleine graue Zusatztexte entfernt

- Startseite: „gedrückt halten zum Sortieren“ neben **Bereiche** entfällt; der Tipp steht jetzt am Ende von „Was ist was?“.
- „Mehrere möglich“ an den Filtergruppen (Air, Studio, Mobility & Stretch) und im Formular „Eigene Übung“ entfällt - die Chips lassen sich ohnehin einzeln an- und abschalten.
- Bleiben: die Zahlen hinter Gruppennamen (z. B. „Arme 8“, sie sind Information), die Erklärtexte der ersten drei Besuche mit „?“ und der Hinweis bei leeren Favoriten. FASSUNG 2026-10-02-58; Schnelltest 27/27 grün.

## 2026-10-07 · Übungen als quadratische Kacheln mit Muskeln

- **Air › Übungen** und **Mobility & Stretch › Übungen** zeigen die Übungen jetzt wie im Studio als quadratische Kacheln (drei pro Zeile auf dem Handy): Figur, Name und darunter in Kurzform die ersten zwei **Hauptmuskeln** (z. B. „Seitliches Gesäß, Oberschenkel vorn“). Tippen = Übungsinfo (eigene Übung: bearbeiten), ▶ unten links = starten, ☆ = merken, lange drücken = in Workout oder Plan legen. Ausgeblendete Übungen bleiben unten als Zeilen mit „Einblenden“.
- **Studio** (und Plan-Bau, Workout-Baukasten): dieselbe Muskelzeile unter dem Namen; der Strich „–“ ohne Gewicht entfällt, der letzte Satz steht erst, wenn er eingetragen ist.
- Die Übungsinfo hat neu den Knopf „Zu Programm hinzufügen“ (früher nur im ⋯-Menü der Zeile). Die Workout-Listen bleiben Zeilen.
- Schnelltest angepasst (Suche zählt Kacheln, Plan-Bau zählt Muskelzeilen); 27/27 grün. FASSUNG 2026-10-02-59.

## 2026-10-07 · Übungskacheln nachgebessert

- Die **Muskelzeile steht direkt unter dem Namen** (keine Lücke mehr für eine zweite Namenszeile), Schrift 12 px statt 11, bis zu drei Zeilen (auf dem 375-px-Raster passen 102 von 103 Texten vollständig).
- **▶ Start**: 30 px sichtbar, aber 44 px Tippbereich, damit man das ☆ daneben nicht trifft.
- **Gerät auf der Figur**: unten rechts ein kleines Symbol (Kettlebell, Kurzhantel, Stange, Dip-Barren), wenn die Übung ein Gerät braucht; ohne Geräte nichts. Das ersetzt die frühere Zeile „Ohne Geräte · Cardio …“ der Listenansicht.
- FASSUNG 2026-10-02-60; Schnelltest 27/27 grün.

## 2026-10-07 · Schlankere Kopfzone, „Überrasch mich“ in der Leiste, Timer als eigene Seite

- **Reiterzeile statt Karte**: Air, Studio, Mobility & Stretch und Summit haben schlanke Reiter mit Unterstrich in der Farbe des Bereichs (`reiterZeileHTML`, `.rz`) statt einer Karte mit Knöpfen. Das spart Höhe, der aktive Reiter ist eindeutig. Bei Mobility & Stretch bleibt der Umschalter Mobility | Stretch darüber.
- **„Überrasch mich“ in der ersten Leiste von Air**: ein Knopf mit Symbol und Text rechts neben dem Titel, in jedem Reiter erreichbar; die große Karte unter den Reitern entfällt. Steht rechts zusätzlich das „?“ (Erklärtext eingeklappt) oder ist das Handy sehr schmal, zeigt der Knopf nur das Symbol. Neues, klareres Symbol: Zauberstab mit Funken (statt der zwei Sterne).
- **Timer als eigene Seite** (`#intervall`, `renderIntervall`): der Reiter „Timer“ gab es in Air und Studio mit derselben Liste - jetzt je ein Reiter weniger (Air: Workouts · Übungen · Meine; Studio: Übungen · Mein Plan). Der Timer hat auf der Startseite eine schlanke **Schnellwahl** unter den Bereichen („Eigene Intervall-Timer · 3 Workouts · 5 Blöcke“); sie gehört nicht zu den sortierbaren Bereichen und nicht zum Fokus. Alte Adressen (`#blocks`, `#timers/workouts`) und gespeicherte Reiter führen dorthin; die Editoren für Blöcke und Timer-Workouts kehren zur Timer-Seite zurück.
- Filterkarte und Hinweiszeile bleiben unverändert. Schnelltest angepasst (Reiterzeile, Überrasch mich in jedem Reiter, Timer-Seite, Schnellwahl); 27/27 grün. FASSUNG 2026-10-02-61.

## 2026-10-07 · Timer wieder ein Bereich, schmale Überrasch-mich-Leiste, A–Z als Schalter

- **Timer ist wieder ein eigener Bereich** (Schlüssel `intervall`, Seite `#intervall`): auf der Startseite in der Reihenfolge Air · Studio · **Timer** · Summit · Run · Mobility & Stretch, wie die anderen Bereiche per langem Drücken sortierbar und in den Einstellungen unter „Fokus“ abschaltbar, mit eigener Zeile in „Was ist was?“, in der Suche und in der Statistik (eigene Karte „Timer“). Die Schnellwahl unter den Bereichen entfällt. Bestehende Reihenfolgen bekommen den Timer einmalig direkt nach Studio. Neu gestartete eigene Timer-Workouts und Blöcke zählen als Timer, frühere Einträge stehen weiter bei Air.
- **„Überrasch mich“ als schmale Leiste** (eine Zeile, 42 px, Zauberstab-Symbol) direkt unter den Reitern von Air in allen drei Reitern; der Knopf in der ersten Leiste entfällt.
- **Sortierung A–Z als kleiner Schalter** in der Kopfzeile der Filterkarte (rechts neben „Filter“); der Sortier-Block in der Karte entfällt, die Karte wird kürzer. Aus = Standardreihenfolge (Standard bzw. Dauer), an = alphabetisch; gilt auch im Workout-Baukasten.
- Schnelltest angepasst (sechs Bereiche, Reihenfolge, Leiste, A–Z, Fokus, Statistik); 27/27 grün. FASSUNG 2026-10-02-62.

## 2026-10-08 · Studio: Air-Übungen ohne Schalter

- **Der Schalter „Air-Übungen einbeziehen“ ist weg.** Die Air-Übungen (Kurzhantel & Kettlebell, Stange & Barren, Körpergewicht) sind im Studio immer da: Ohne Gruppenwahl stehen sie am Ende der Liste unter **„Aus Air“** als drei schmale, zugeklappte Zeilen mit Zahl (z. B. „Kurzhantel & Kettlebell · 16“). So bleibt die Studio-Liste kurz, und nichts ist versteckt. Antippen klappt eine Zeile auf (`studioAirBlockHTML`, `studioAirBinden`); der Zustand gilt nur für den Besuch und wird nicht gespeichert.
- **Suche** klappt alle Air-Gruppen mit Treffern auf und blendet die ohne Treffer aus; ohne Suchwort stehen sie wieder zugeklappt da. **Gruppen-Chips** (Kurzhantel & Kettlebell, Stange & Barren, Körpergewicht) zeigen die Gruppe offen als eigenen Abschnitt. Dasselbe gilt im Plan-Bau.
- „Plan nach Gewichtung“ zieht weiterhin nur echte Studio-Übungen (`gr.air` wird übersprungen). ★-markierte Air-Übungen folgen jetzt wie alle anderen der Gruppenwahl. Die alte Einstellung `settings.stAir` wird nicht mehr gelesen (bleibt in alten Ständen unbenutzt liegen). Gruppe „Air · Körpergewicht“ heißt jetzt „Körpergewicht“ (steht ja unter „Aus Air“).
- Schnelltest angepasst: kein Schalter, drei zugeklappte Zeilen, Auf-/Zuklappen, Suche, Chip „Stange & Barren“, Zurücksetzen. FASSUNG 2026-10-02-63.

## 2026-12-22 · Meine Woche klappt auf, Rumpf / Bauch eine Gruppe, Pause nach Übungswechsel

- **Meine Woche** führt nicht mehr in den Kalender: Ein Tipp klappt die **Wochenauswertung** auf (gestemmtes Gewicht, Intervalle, Laufen in km, Ziehen : Drücken - diese, letzte und beste Woche), noch einmal tippen klappt sie zu. In der zugeklappten Karte stehen Gewicht und Intervalle nicht mehr im Kopf. Die beste Woche merkt sich ihre Werte (`settings.besteWoche.d`); ältere Stände zeigen dort „–“.
- **Rumpf / Bauch** ist eine Gruppe (vorher Bauch und Rumpf/Core getrennt): Katalog, Baukasten-Filter, Muskelgruppen der Auswertung (7 statt 8), Körperkarte (Chip wählt Bauch, Schräge, Hüfte, unterer Rücken), Hauptkategorie und Workout-Kategorie heißen „Rumpf / Bauch“. Eigene Übungen mit „rumpf“ zählen zu Bauch.
- **Satz-Training**: Wer zur nächsten Übung wechselt, hat die Pause der vorigen hinter sich; sie läuft nicht mehr in der neuen Übung weiter.
- **Timer**: noch nicht geschaffte Sätze (Striche) sind dunkler.
- Schnelltest angepasst (7 Muskel-Chips, Meine Woche klappt auf/zu); 62/62 grün. FASSUNG 2026-12-22-1.

## 2026-12-22 · Ansagen lauter, „Los! Los!“ mit Nachdruck

- **Lautstärke der Ansagen** einstellbar (Run und Bike, Karte „Ansagen“ unter „Puls & Ansagen“): 60–250 %, Voreinstellung 160 % (vorher war es zu leise). Android verstärkt die fertige Ansage-Datei mit weichem Begrenzer (`Sprecher.verstaerken`), es übersteuert also nichts. Die Uhr-Ansagen nutzen den zuletzt gesetzten Wert.
- **Start**: statt „Los!“ jetzt „Los! Los!“ (englisch „Go! Go!“), zusätzlich um die Hälfte lauter.
- Die Auswahl, was angesagt wird (Strecke, Pace, Ø Pace, Zeit, kcal, Höhenmeter, Puls zum Abhaken), steht auch bei „Ansagen aus“ da (blass) und mit Hinweis, wie man sie einschaltet. FASSUNG 2026-12-22-2.
- **Sprache der Ansagen** (Einstellungen › Sprache): „Englisch“ (Voreinstellung, auch bei deutscher App) oder „Wie die App“. Gilt für Kilometer-, Intervall-, Start-, Schluss- und Coach-Ansagen (`ansLang()`, `tA()`, `settings.ansLang`).
- **Kacheln unter Run und Bike** mit Symbol links: Läufer bzw. Rad (Laufart), Routen-Symbol (Vorgabe), Lautsprecher (Puls & Ansagen). FASSUNG 2026-12-22-3.

## 2026-12-22-4
- Lautstärke der Ansagen wirkt jetzt hörbar: leiser über Player-Lautstärke, lauter über den Android-Loudness-Enhancer (vorher nur ein Faktor, den die schon ausgesteuerten Bausteine nicht hergaben; unter 100 % tat sich gar nichts). Web-Vorschau nutzt den Regler bis 100 %.
