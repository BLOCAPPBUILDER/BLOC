# BLOC – offene Punkte der Rechtsprüfung

Stand: 06.12.2026. Arbeitsliste aus zwei technischen Vorprüfungen, **keine Rechtsberatung**. Erinnerung ist für den **11.12.2026, 9 Uhr** eingestellt (geplante Aufgabe „BLOC: Impressum-Angaben und Rechtsprüfung“).

Aktueller Fall: **privat, kein Kleingewerbe**. Pflicht ist schon jetzt ein Impressum nach § 18 Abs. 1 MStV (Name und Anschrift), weil die App öffentlich ist. § 5 DDG (vollständiges Impressum) kommt mit einem Gewerbe dazu, ebenso der Händlerstatus in den Stores.

## 0. Neu am 06.12.2026: BLOC wird verkauft (einmaliger Preis)

- [x] Impressum mit Name, Anschrift und E-Mail, nach § 5 DDG und § 18 MStV; Datenschutz nennt den Verantwortlichen, den Kauf über Google Play und Garmin.
- [ ] **Gewerbe anmelden, bevor die App etwas kostet.** Wer regelmäßig verkauft, handelt gewerblich. Danach im Impressum ergänzen: Umsatzsteuer-ID oder Hinweis „Kleinunternehmer nach § 19 UStG“ (mit Steuerberatung klären).
- [ ] **Händlerstatus** in Google Play (und später bei Apple) als **Händler** erklären. Dann zeigen die Stores Anschrift, Telefon und E-Mail öffentlich an.
- [ ] **Telefon:** Das Impressum nennt nur die E-Mail. Google verlangt als Händler eine Telefonnummer; im Impressum reicht nach gängiger Ansicht die E-Mail, wenn Anfragen schnell beantwortet werden.
- [ ] **Widerruf und Preisangaben** wickelt beim Kauf im Store der Store ab; eigene AGB sind nicht nötig, solange nur dort verkauft wird.
- [ ] **Produkthaftung:** Mit Verkauf gilt die neue Produkthaftungsrichtlinie (Software ist Produkt) voll; der Haftungstext lässt die gesetzliche Haftung unberührt.
- [ ] **Barrierefreiheit (BFSG):** Für Kleinstunternehmen gilt eine Ausnahme bei Dienstleistungen; beim Verkauf einer App über Stores kurz klären lassen.

## 1. Vom Betreiber auszufüllen

Die Platzhalter stehen gelb markiert (`class="luecke"`) in:

- `impressum.html` (DE und EN): Vorname Nachname, Straße Hausnummer, PLZ Ort, E-Mail, zweiter Kontaktweg (Telefon oder Kontaktformular), „Verantwortlich für den Inhalt“, Name in der Urheberzeile.
- `privacy.html` (DE und EN), Kasten „Verantwortlich“ / „Controller“: Name, Anschrift, E-Mail.

Regeln: kein Postfach, keine Packstation; die Anschrift ist danach öffentlich. Am besten eine eigene E-Mail-Adresse für BLOC anlegen, die auch in den Stores steht. Finden: `grep -n "luecke" impressum.html privacy.html`.

## 2. Erledigt am 27.11.2026

- [x] `impressum.html` DE/EN nach § 18 Abs. 1 und 2 MStV mit Platzhaltern; Zeile „Impressum & Lizenzen“ in den Einstellungen.
- [x] `privacy.html`: Verantwortlich, „Deine Eingaben: nur auf deinem Gerät“, Speicherdauer, GitHub Pages mit Rechtsgrundlage, Empfänger und USA-Übermittlung (Standardvertragsklauseln und DPF laut GitHub-Datenschutzerklärung vom 27.04.2026), Google Play, „Deine Rechte“ mit Beschwerderecht, Art. 22.
- [x] Haftung: kein pauschaler Ausschluss mehr; gesetzliche Haftung bleibt (Leben, Körper, Gesundheit, Produkthaftung, Vorsatz, grobe Fahrlässigkeit).
- [x] `lizenzen.html`: alle Bibliotheken der Android-App mit MIT- und Apache-2.0-Text und Cordova-NOTICE.
- [x] Kein ODR-Hinweis nötig (EU-Plattform seit 20.07.2025 abgeschaltet), es gab auch keinen.
- [x] Kalorien: Code, App-Texte, FAQ und Quellen-Seite stimmen überein (netto; Gehen, Laufen, Rad; Aufstieg; Plausibilitätsgrenzen).
- [x] Faktencheck FAQ und Hinweise; Verzehrsstudie II am Original geprüft (Median 85 g / 64 g).
- [x] Quellen-Seite: Zugang je Quelle gekennzeichnet; für jede nicht frei lesbare Quelle eine frei lesbare Alternative oder der Hinweis, dass es keine gleichwertige gibt (7 Einträge, 6 Studien). Autor, Jahr, Zeitschrift und PMC-Eintrag der Alternativen mit Europe PMC abgeglichen; inhaltlich überwiegend anhand der Zusammenfassungen beurteilt.
- [x] Übungsbilder auf der Quellen-Seite als „mit KI erstellt“ gekennzeichnet; Bildnachweis korrigiert.

**Gut zu wissen:** Eine Studie hinter einer Bezahlschranke zu zitieren (Autor, Titel, DOI) ist rechtlich kein Problem. Die frei lesbaren Alternativen dienen der Nachprüfbarkeit, nicht dem Rechtsschutz.

## 3. Wichtig vor jedem Store-Start

- [x] **Übungsbilder, Herkunft:** Der Betreiber hat am 29.11.2026 bestätigt: alle selbst mit KI erstellt, ohne fremde Vorlagen.
- [x] **Übungsbilder, Kennzeichnung:** Entscheidung des Betreibers (29.11.2026): Der Hinweis „mit KI erstellt“ auf der Quellen-Seite genügt, keine weitere Prüfung.
- [ ] **Name „BLOC“:** Im Apple App Store gibt es schon „Bloc – Adaptive hypertrophy training“ (Health & Fitness, Krafttraining, mit Abo). Selbst suchen in [DPMAregister](https://register.dpma.de), [EUIPO eSearch](https://euipo.europa.eu/eSearch/) und [TMview](https://www.tmdn.org/tmview/) nach BLOC, BLOCK, BLOK, BLOCS in den Klassen 9, 41, 42, 44. Bei Treffer: Namenszusatz oder neuer Name, Anwalt.
- [ ] **Pexels-Nachweise** einzeln öffnen und mit Datei, Motiv und Fotograf abgleichen.
- [ ] **Puls über Health Connect** (andere Sitzung, nur Android): Der Abschnitt dazu steht bisher nur in `privacy.html` auf dem Branch capacitor. Die öffentliche Datenschutz-URL (GitHub Pages, Branch main) braucht ihn auch, bevor die App mit dieser Funktion in den Store geht. Dazu in Google Play die Erklärung für Health-Connect-Berechtigungen ausfüllen.
- [ ] **Öffentliches Repository:** `BLOCAPPBUILDER/BLOC` ist öffentlich, also auch `VERLAUF.md`, `docs/` und die Git-Historie. Prüfen, ob das gewollt ist (Vorname, interne Entwürfe).

## 4. Google Play (Stand Ende 2026)

- [ ] Entwicklerkonto anlegen und Identität verifizieren.
- [ ] **Händlerstatus (DSA) bis 01.02.2027** erklären. Privat und kostenlos: „Nicht-Händler“ möglich. Mit Gewerbe: Händler, dann werden Anschrift und Telefon im Store angezeigt (ab 01.03.2027).
- [ ] **Geschlossener Test:** Neue private Konten brauchen 12 Tester über 14 Tage am Stück, bevor die App öffentlich gehen darf. Etwa 3 Wochen einplanen.
- [ ] Formular **Datensicherheit:** nicht blind „keine Daten erfasst oder geteilt“ ankreuzen (Stand 25.12.2026). Rein lokale und Ende-zu-Ende-verschlüsselte Daten (Wear OS) nimmt Google aus; die Übergabe an eine andere App auf dem Gerät (Garmin Connect) zählt bei Google als Teilen, außer sie beruht auf einer bewussten Handlung der Person. Für Garmin vor dem Ausfüllen klären. Standort läuft über die Google Play-Dienste; wahrheitsgemäß beantworten.
- [ ] Erklärung **Health Apps** (Pflicht für alle Apps): Fitness.
- [ ] **Vordergrunddienste** je Typ mit Beschreibung und Video: `location` (Lauf aufzeichnen) und `mediaPlayback` (Timer-Töne). `mediaPlayback` für Signaltöne ist ein Prüfrisiko; bei Ablehnung Alternative prüfen.
- [ ] Altersfreigabe (IARC) ehrlich ausfüllen; Zielgruppe 16+ oder 18+, damit die Familien-Richtlinie nicht greift.
- [ ] Datenschutz-URL: `https://blocappbuilder.github.io/BLOC/privacy.html`, Kontakt-E-Mail wie im Impressum.
- [x] Ziel-API-Level 36 erfüllt (Pflicht seit 31.08.2026).
- [ ] Prüfen, ob die Android-App ohne die Berechtigung `INTERNET` läuft (würde „sendet nichts“ technisch absichern).

## 5. Apple App Store (später, iOS-Projekt fehlt)

- [ ] Support-URL (Impressum geht), Datenschutz-URL, Copyright-Feld.
- [ ] App-Datenschutzangaben, Privacy-Manifest für die Plugins.
- [ ] Händlerstatus nach DSA (auch für Nicht-Händler Pflichtangabe), Altersfreigabe (Stufen 4+ bis 18+).
- [ ] Hintergrundmodi `audio` und `location` begründen.

## 6. Bei Kleingewerbe zusätzlich

- [ ] Impressum nach § 5 DDG (Überschrift ändern, ggf. USt-IdNr. oder Hinweis § 19 UStG).
- [ ] Händlerstatus in beiden Stores auf „Händler“.
- [ ] Haftung: neue Produkthaftungsrichtlinie (Software ist Produkt) gilt dann voll.
- [ ] Erst bei Verkauf oder Abo: Preisangaben, Widerruf, Kündigungsbutton, Verbraucherschlichtung (§ 36 VSBG), Barrierefreiheit (BFSG) neu prüfen.

## 7. Anwalt fragen

1. Impressum: reicht § 18 MStV, solange privat?
2. Haftungstext.
3. Marke „BLOC“ und die iOS-App „Bloc“.
4. Händlerstatus bei Hobby mit späterem Gewerbe.
5. Plan-Assistent mit Einschränkungen: noch Fitness oder schon Medizinprodukt? (In App und Store die Wörter Therapie, Reha, Diagnose, Schmerzlinderung meiden.)

## 8. Entwurf Store-Beschreibung (Schutztexte)

**DE:** BLOC ist ein kostenloser Trainings-Timer mit Übungsbibliothek, Plan-Assistent, Lauf-Aufzeichnung (GPS) und Protein-Übersicht. Kein BLOC-Konto, keine Werbung, kein Tracking: Wir sammeln keine Trainingsdaten. Kalorien, Protein und Belastung sind grobe Orientierung, keine medizinische oder Ernährungsberatung. BLOC ist kein Medizinprodukt; es stellt keine Diagnosen und behandelt keine Krankheiten. Es ersetzt keinen Arzt, keine Physiotherapie und keinen Trainer. Bei Vorerkrankungen, Verletzungen, Schwangerschaft oder Beschwerden vorher ärztlich abklären. Training auf eigene Verantwortung. Impressum und Datenschutz: [URL]. Kontakt: [E-Mail].

**EN:** BLOC is a free workout timer with exercise library, plan assistant, GPS run tracking and protein overview. No BLOC account, no ads, no tracking: we don't collect your training data. Calories, protein and load are rough guidance, not medical or nutrition advice. BLOC is not a medical device; it does not diagnose or treat any condition. It does not replace a doctor, physiotherapist or coach. If you have a medical condition, an injury, are pregnant or have symptoms, check with a doctor first. Train at your own risk. Legal notice and privacy: [URL]. Contact: [email].
