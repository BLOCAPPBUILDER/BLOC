# BLOC – offene Punkte der Rechtsprüfung

Stand: 31.12.2026. Arbeitsliste aus technischen Vorprüfungen, **keine Rechtsberatung**.

Lage: noch kein Gewerbe. Geplant ist eine kostenlose App; Trainingsplan und Kalender werden mit einem einmaligen Kauf freigeschaltet, ohne Abo. Der Kauf ist beschrieben, aber noch nicht eingebaut.

## 1. Vor dem Verkauf

- [ ] **Name „BLOC“** prüfen: Im Apple App Store gibt es „Bloc – Adaptive hypertrophy training“. In [DPMAregister](https://register.dpma.de), [EUIPO eSearch](https://euipo.europa.eu/eSearch/) und [TMview](https://www.tmdn.org/tmview/) nach BLOC, BLOCK, BLOK, BLOCS suchen (Klassen 9, 41, 42, 44). Bei Treffer Anwalt oder Namenszusatz.
- [ ] **Gewerbe anmelden**, bevor etwas verkauft wird. Danach im Impressum ergänzen: Umsatzsteuer-ID, falls vorhanden, und ggf. Geschäftsbezeichnung (Steuerberatung fragen).
- [ ] **Webhosting:** GitHub Pages ist nicht als kostenloses Hosting für ein Online-Geschäft erlaubt ([Regeln](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). Vor dem Verkauf eigenen Hoster wählen (am besten EU) oder klären; danach privacy.html anpassen.
- [ ] **Produkthaftung:** Laut Fachseiten gilt seit 09.12.2026 das neue Produkthaftungsgesetz, Software ist ausdrücklich ein Produkt. Am Gesetzestext noch nicht geprüft. Betriebshaftpflicht anfragen, die Apps und Personenschäden abdeckt.
- [ ] **Kauf einbauen**, dann erneut prüfen: Datenschutztext, Widerruf, Preisangaben, Rolle des Stores als Verkäufer.
- [ ] **Barrierefreiheit (BFSG):** Ausnahme für Kleinstunternehmen gilt nur bei Dienstleistungen; bei IHK oder Bundesfachstelle nachfragen.
- [ ] **Öffentliches Repository:** docs/, VERLAUF.md und Git-Historie sind öffentlich. Interne Notizen verlagern oder Repository privat stellen (dann ist auch das Hosting neu zu klären).

## 2. Google Play

- [ ] Entwicklerkonto und Identität, **Händlerstatus bis 01.02.2027**. Als Händler zeigt der Store Anschrift, Telefon und E-Mail.
- [ ] Geschlossener Test (neue private Konten): 12 Personen, 14 Tage am Stück.
- [ ] **Datensicherheit:** nicht blind „keine Daten“ ankreuzen. Die Übergabe an Garmin Connect kann als Teilen zählen.
- [ ] Erklärungen **Health Apps** und **Health Connect** (Herzfrequenz lesen).
- [ ] **Vordergrunddienste** begründen, mit Video: Handy `location`, `mediaPlayback`; Uhr `health`, `location`.
- [ ] Altersfreigabe, Zielgruppe 16+ oder 18+, Datenschutz-URL, Kontakt-E-Mail.
- [x] Ziel-API-Level 36.

## 3. Apple (später, iOS-Projekt fehlt)

- [ ] Support- und Datenschutz-URL, App-Datenschutzangaben, Privacy-Manifest, Händlerstatus, Altersfreigabe, Hintergrundmodi.

## 4. Erledigt

- [x] Impressum mit Name, Anschrift und E-Mail (öffentlich seit 06.12.2026).
- [x] Garmin erst nach Zustimmung, Puls-Erklärung auf der Wear-Uhr (Fassung 2026-12-31-2). Play-Formulare ausgefüllt (OneDrive, Ordner Store).
- [x] Datenschutz: Verantwortlicher, GitHub, Google Play, Kauf, Gesundheitsdaten, Wear OS, Garmin, Health Connect, Rechte. Auf main und capacitor gleich.
- [x] Sprachansagen: Clips in der Android-App und Rückfall auf die Sprachausgabe beschrieben (31.12.2026).
- [x] Lizenzen: Bibliotheken inkl. Wear Ongoing, Stimmen, Nährwerte, Garmin SDK (31.12.2026).
- [x] Bildnachweis DE und EN vollständig. Übungsbilder: Hinweis „mit KI erstellt“ genügt (Entscheidung des Betreibers, 29.11.2026).
- [x] Quellen mit Zugangsvermerk und frei lesbaren Alternativen; Faktencheck und Kalorien.
- [x] Haftungstext ohne pauschalen Ausschluss. Kein ODR-Hinweis nötig.

## 5. Anwalt fragen

1. Marke „BLOC“.
2. Haftungstext und Produkthaftung.
3. Plan-Assistent mit Einschränkungen: noch Fitness oder schon Medizinprodukt? (Therapie, Reha, Diagnose, Schmerzlinderung in App und Store meiden.)
4. Einwilligung bei Gesundheitsangaben: Reicht das freiwillige Eintragen, oder braucht es ein Häkchen?

## 6. Entwurf Store-Beschreibung (Schutztexte)

**DE:** BLOC ist ein Trainings-Timer mit Übungsbibliothek, Lauf-Aufzeichnung (GPS) und Protein-Übersicht. Die App ist kostenlos; Trainingsplan und Kalender schaltest du mit einem einmaligen Kauf frei, ohne Abo. Kein BLOC-Konto, keine Werbung, kein Tracking: Wir sammeln keine Trainingsdaten. Kalorien, Protein und Belastung sind grobe Orientierung, keine medizinische oder Ernährungsberatung. BLOC ist kein Medizinprodukt; es stellt keine Diagnosen und behandelt keine Krankheiten. Es ersetzt keinen Arzt, keine Physiotherapie und keinen Trainer. Bei Vorerkrankungen, Verletzungen, Schwangerschaft oder Beschwerden vorher ärztlich abklären. Training auf eigene Verantwortung. Die gesetzliche Haftung bleibt unberührt. Impressum und Datenschutz: [URL]. Kontakt: [E-Mail].

**EN:** BLOC is a workout timer with exercise library, GPS run tracking and protein overview. The app is free; you unlock the training plan and calendar with a one-time purchase, no subscription. No BLOC account, no ads, no tracking: we don't collect your training data. Calories, protein and load are rough guidance, not medical or nutrition advice. BLOC is not a medical device; it does not diagnose or treat any condition. It does not replace a doctor, physiotherapist or coach. If you have a medical condition, an injury, are pregnant or have symptoms, check with a doctor first. Train at your own risk. Statutory liability remains unaffected. Legal notice and privacy: [URL]. Contact: [email].
