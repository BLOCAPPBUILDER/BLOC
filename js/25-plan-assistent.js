"use strict";
/* ============ Plan-Assistent (Workout-Builder › „Trainingsplan erstellen lassen“) ============
   Ein paar Fragen und BLOC baut daraus eigene BLOCs und Trainingspläne und legt sie in den Kalender. Die Fragen nutzen die Attribute, die BLOC schon hat:
   Ziele, Muskelgruppen, Trainingsart (Fitnessstudio · Calisthenic-Park · Körpergewicht), Ausrüstung (Geräte), Schwierigkeit, Bereiche (Workout, Run, Mobility & Stretch, Timer).
   Aufbau: Übung → BLOC → TrainingsBLOC (ein Trainingstag, enthält die BLOCs des Tages) → Plan (alle TrainingsBLOCs einer Gruppe). Jeder Trainingstag wird ein ganz normaler,
   danach frei editierbarer TrainingsBLOC (settings.programme) mit Wochentag und Wochenzahl; seine Teile sind Verweise auf vorhandene Aufwärm- und Dehn-Workouts
   (lib:…), eigene BLOCs (plan:…, settings.stPlaene, gen = Plan-Gruppe) und „run“. Alle gehören über p.gruppe zusammen; p.assi (nur am ersten Tag) hält die Antworten für „Plan anpassen“.
   Läuft als Fenster über dem Baukasten, jederzeit abbrechbar. Alles lokal, nichts wird geladen oder gesendet. Regeln und Quellen: docs/PLAN-ASSISTENT.md. Orientierung, keine Beratung. */

/* ---------- Texte ---------- */
var PAT = {
  de:{
    titel:"Trainingsplan erstellen", abbrechen:"Abbrechen", zurueck:"Zurück", weiter:"Weiter", ueberspringen:"Überspringen", fertigBtn:"Plan erstellen", fertig:"Fertig",
    frageVon:"Frage {n} von {m}", uebersicht:"Übersicht", aendern:"ändern", erstellt:"Dein Plan ist fertig", erstelltSub:"Er liegt im Kalender.",
    ansehen:"Ansehen", ausKalender:"Aus Kalender nehmen", ausKalenderOk:"Plan aus dem Kalender genommen: {n} Termine entfernt", inKalenderOk:"{n} Termine im Kalender", inKalenderOk2:"{n} Termine im Kalender",
    angepasst:"Plan angepasst", planAnpassen:"Plan anpassen", planKalAus:"Ganzen Plan aus dem Kalender nehmen", planKalEin:"Ganzen Plan in den Kalender übertragen", planWeg:"Ganzen Plan löschen",
    planWegQ:"Ganzen Plan löschen?", planWegT:"Alle Trainings des Plans mit ihren BLOCs und Terminen.", abbruchQ:"Abbrechen?", abbruchT:"Deine Antworten gehen verloren.", verwerfen:"Verwerfen", weiterMachen:"Weitermachen",
    eintrag:"Plan erstellen lassen", eintragSub:"Ein paar Fragen, dann baut BLOC deinen Plan aus Trainings und legt ihn in den Kalender",
    q_ziele:"Was sind deine Ziele?", h_ziele:"Mehrere möglich. Das erste, das du antippst, ist dein Hauptziel.",
    q_fokus:"Welche Muskeln sollen mehr Aufmerksamkeit bekommen?", h_fokus:"Optional. Tippe auf die Figur oder die Gruppen, mehrere möglich. Der Plan bleibt ausgewogen, diese Muskeln bekommen etwas mehr Gewicht.",
    q_niveau:"Wie aktiv bist du aktuell?", h_niveau:"Das bestimmt Startumfang und Tempo der Steigerung.",
    q_schwer:"Wie intensiv willst du trainieren?", h_schwer:"Von Anfänger bis schwer. Du kannst das später im Plan ändern.",
    q_tage:"An welchen Tagen willst du trainieren?", h_tage:"Tippe die Wochentage an. Jeder Tag wird ein eigenes Training. Zwei Krafttage pro Woche sind ein guter Start.",
    q_dauer:"Wie viel Zeit hast du pro Einheit?", h_dauer:"Das Aufwärmen zählt mit.",
    q_train:"Welche Trainingsart passt zu dir?", h_train:"Wie im Katalog, mehrere möglich. Körpergewicht geht immer dazu.",
    q_ausr:"Welche Geräte hast du?", h_ausr:"Mehrere möglich. So kommen nur Übungen vor, die du auch ausführen kannst.", g_keine:"Keine Geräte", geraetFehltN:"Hinweis: {g} kommen im Plan nicht vor. Zur gewählten Trainingsart gibt es dafür keine passenden Übungen. Ergänze Fitnessstudio oder Calisthenic-Park als Trainingsart oder nimm die Geräte heraus.", geraetFehlt:"Hinweis: {g} kommt im Plan nicht vor. Zur gewählten Trainingsart gibt es dafür keine passende Übung. Ergänze Fitnessstudio oder Calisthenic-Park als Trainingsart oder nimm das Gerät heraus.",
    q_bereiche:"Welche BLOC-Bereiche sollen im Plan vorkommen?", h_bereiche:"Mehrere möglich. Workout ist die Basis, dazu Run, Bike und Mobility & Stretch als eigener Tag.",
    q_einschr:"Gibt es etwas, worauf wir Rücksicht nehmen sollen?", h_einschr:"Betroffene Bewegungen werden durch Alternativen ersetzt. Das ersetzt keine ärztliche Beratung.",
    q_impact:"Wie sieht es mit Sprüngen aus?", h_impact:"Sprünge und harte Landungen belasten Gelenke.",
    q_sport:"Machst du schon einen anderen Sport?", h_sport:"Optional. Er kommt als fester Termin in den Kalender und zählt als Belastung: Rund um den Sport wird nicht an den Beinen trainiert.",
    q_fertig:"Alles bereit?", h_fertig:"Prüfe die Übersicht. Antippen ändert eine Antwort.",
    z_muskel:"Muskelaufbau", z_muskel_s:"Kräftiger und definierter", z_kraft:"Kraft", z_kraft_s:"Stärker werden", z_abnehmen:"Gewicht verlieren", z_abnehmen_s:"Aktiver, mehr Energieumsatz",
    z_ausdauer:"Ausdauer", z_ausdauer_s:"Länger durchhalten", z_allgemein:"Fitter werden", z_allgemein_s:"Von allem etwas", z_beweglich:"Beweglichkeit", z_beweglich_s:"Locker und beweglich",
    f_ausgew:"Ausgewogen",
    n_gar:"Gerade gar nicht", n_gar_s:"Ich fange neu an", n_unreg:"Unregelmäßig", n_unreg_s:"Mal ja, mal nein", n_n12:"1–2× pro Woche", n_n12_s:"Regelmäßig, aber wenig", n_n3:"3× oder öfter", n_n3_s:"Ich trainiere regelmäßig",
    d_20:"20 min", d_30:"30 min", d_45:"45 min", d_60:"60 min oder mehr",
    t_studio:"Hanteln, Geräte, Kabel", t_cali:"Stange, Barren, Körpergewicht", t_body:"Ohne Geräte, überall",
    e_huefte:"Hüfte", e_ellbogen:"Ellbogen", e_nacken:"Nacken",
    e_keine:"Keine", e_knie:"Knie", e_schulter:"Schulter", e_ruecken:"Rücken", e_handgelenk:"Handgelenk", e_sprung:"Sprunggelenk",
    i_gerne:"Gerne mit Sprüngen", i_gerne_s:"Auch explosiv und mit Cardio-Sprüngen", i_schonend:"Lieber gelenkschonend", i_schonend_s:"Ohne Sprünge und harte Landungen",
    sp_name:"Sportart, z. B. Fußball", sp_tag:"An welchem Tag?", sp_keiner:"Kein anderer Sport",
    b_workout:"Workout", b_workout_s:"Kraft, Calisthenics, Körpergewicht", b_run:"Run", b_run_s:"Laufen mit Aufzeichnung", b_bike:"Bike", b_bike_s:"Radfahren mit Aufzeichnung", rad:"Bike", infoRad:"Bike-Tage sind locker: ganze Sätze gehen noch (Gefühl 3–4 von 10). Die Minuten sind deine gewählte Trainingszeit, ein Vorschlag von BLOC.", infoRadNein:"Bike hat bei deinen Tagen keinen eigenen Platz bekommen. Mit einem Tag mehr passt es hinein.", b_mobility:"Mobility & Stretch", b_mobility_s:"Zusätzlich ein eigener Mobility-Tag an einem freien Wochentag", b_timer:"Timer-Intervalle", b_timer_s:"Cardio-Zirkel mit Timer",
    l_ein:"Einsteiger (Geh-Lauf)", l_reg:"Ich laufe regelmäßig", m_nach:"Nach jeder Einheit", m_tag:"Eigener Tag", m_beide:"Beides",
    s_anfaenger:"Anfänger", s_anfaenger_s:"Ruhig und sicher starten", s_leicht:"Leicht", s_leicht_s:"Sanft und machbar", s_mittel:"Mittel", s_mittel_s:"Fordernd, aber fair", s_schwer:"Schwer", s_schwer_s:"Hart, für Geübte",
    schwerTitel:"Wie intensiv?", mehr:"Weitere Optionen", alter:"Altersbereich", a_u50:"unter 50", a_50:"50–64", a_65:"65+", wochenT:"Planlänge", wochenN:"{n} Wochen",
    k_ziele:"Ziele", k_fokus:"Fokus", k_niveau:"Aktivität", k_schwer:"Intensität", k_tage:"Tage", k_dauer:"Zeit", k_train:"Trainingsart", k_ausr:"Geräte", k_bereiche:"Bereiche", k_einschr:"Einschränkungen", k_impact:"Impact", k_sport:"Anderer Sport",
    tagePro:"{n} Tage pro Woche", einheitenSumme:"{n} Trainings pro Woche · {m} Wochen", keinFokus:"ausgewogen", alles:"alle",
    gk:"Ganzkörper", ok:"Oberkörper", uk:"Unterkörper", cardio:"Intervall-Cardio", mob:"Mobility", erh:"Aktive Erholung", lauf:"Run", lauf_ein:"Run: Geh-Lauf", sportName:"Sport", sportSub:"Fester Termin",
    planName:"{z} · {n}× pro Woche", planName2:"{z} + {y} · {n}× pro Woche", tagName:"{z} · Tag {n} · {p}", blocName:"{z} {t}", blocZusatz:"{b} · {z}", blocNr:"{b} ({n})", blocPlan:"{b} · Plan {n}", aufwaermen:"Aufwärmen", dehnen:"Dehnen", mainBloc:"{z} {t}",
    einEinheit:"Mit nur einem Trainingstag pro Woche bleibt jede Muskelgruppe bei einmal pro Woche. Zwei Tage sind besser (WHO: mindestens zwei Tage Krafttraining).",
    info0:"Starte mit 5 bis 10 Minuten Aufwärmen. Dehnen kannst du in den Trainings von Hand ergänzen.",
    info1:"Höre jeden Satz {r} Wiederholungen vor dem Muskelversagen auf; bis zum Versagen musst du nicht gehen. Schaffst du zweimal in allen Sätzen die obere Wiederholungszahl, schlägt BLOC die nächste Gewichtsstufe vor (meist 2 bis 10 % mehr), danach beginnst du wieder unten im Bereich. Ohne Gewicht: eine schwerere Variante oder mehr Wiederholungen.",
    info2:"Leichtwoche in Woche {n}: etwa 60 % der Sätze, Gewicht gleich oder etwas leichter und bis zu 4 Wiederholungen in Reserve, damit du dich erholst.",
    info3:"Laufen für Einsteiger: im Wechsel 1 Minute laufen und 1,5 bis 2 Minuten gehen, bis zu dreimal pro Woche mit Ruhetag dazwischen, jede Woche etwas länger laufen.",
    info3b:"Laufumfang langsam steigern. „Etwa 10 % pro Woche“ ist eine bekannte Faustregel, Studien zeigen aber nicht, dass sie vor Verletzungen schützt. Achte vor allem darauf, einzelne Läufe nicht plötzlich deutlich länger zu machen als deine längsten der letzten Wochen.",
    infoLaufKraft:"Der Kraftteil ist bei Ausdauer mit Run bewusst etwas schwerer mit weniger Wiederholungen und längeren Pausen. Das kann das Laufen unterstützen; die Studien stammen vor allem von trainierten Läufern.",
    info4:"Bei Schmerzen (nicht bei Muskelbrennen), Schwindel oder Druck auf der Brust sofort abbrechen. Bei Vorerkrankungen vorher ärztlich abklären. Orientierung, keine medizinische Beratung.",
    info5:"Ab 65: dazu eine Gleichgewichts-Übung (sicher an Wand oder Stuhl), langsam und kontrolliert, feste Standfläche.",
    info6:"Nach dem Sport „{s}“ bleibt der Unterkörper zwei Tage ohne schwere Belastung.",
    fokusSport:"Fokus {g} fehlt im Plan: Rund um {s} schont BLOC diesen Bereich, und alle Krafttage liegen zu nah daran. Ein Krafttag mit einem Tag Abstand holt ihn zurück.",
    fokusTage:"Fokus {g} fehlt im Plan: Dafür reichen die Krafttage nicht. Ein Tag mehr holt ihn zurück.",
    fokusEinschr:"Fokus {g}: Mit Rücksicht auf {e} bleibt keine passende Übung. Nimm die Rücksicht oder den Fokus heraus.",
    planAnpassen:"Plan anpassen",
    info7:"Knie: Wenn es schmerzfrei geht, kannst du zusätzlich Sitzen-Aufstehen auf einer hohen Bank üben (kontrolliert hinsetzen und wieder aufstehen). Erst eine hohe Sitzfläche, später niedriger, dann mit Gewicht. Bei Schmerz oder Schwellung aufhören und ärztlich abklären lassen.",
    quelle:"Grundlage: WHO-Leitlinien 2020, ACSM Position Stand 2026 und weitere offene Studien (quellen.html). Zahlen für Sätze, Pausen und Steigerung sind Empfehlungen von BLOC.",
    infoTitel:"Hinweise zum Plan",
    mehrere:"Mehrere möglich", waehleMind:"Wähle mindestens eine Option.", bauen:"Plan wird zusammengestellt …", lokal:"Wird nur auf deinem Gerät erstellt.", spaeter:"Du kannst jedes Training danach wie gewohnt bearbeiten, auch durch langes Drücken auf die Karte.", uebernehmen:"Änderungen übernehmen", zurueckPfeil:"Zurück zur vorigen Frage",
    leichtwoche:"Leichtwoche", lauf_w:"Geh-Lauf: {a} Min laufen, {b} Min gehen · {n}×", kraftTag1:"1 Krafttag", kraftTagN:"{k} Krafttage", who:"Etwa {m} Minuten Training pro Woche, {kt}. WHO: 150 bis 300 Minuten moderate Aktivität und mindestens zwei Krafttage pro Woche.", schwerNein:"Für dein Niveau nicht vorgesehen",
    ohneZug:"Für echtes Rudern fehlt dir Stange, Band oder Gerät – deshalb trainieren Übungen im Liegen den oberen Rücken. Mit einem Widerstandsband (unter „Geräte“ wählen) baut BLOC Rudern ein.",
    whoRest:"Den Rest bis 150 Minuten schaffst du nebenbei, z. B. mit zügigen Spaziergängen, Radfahren oder Treppen im Alltag.",
    endeTitel:"Plan geschafft", endeText:"{p}: {n} von {m} Trainings erledigt. Weiter mit denselben Übungen und deinen aktuellen Gewichten?",
    endeLang:"{p} ist seit dem {d} beendet. Fortsetzen oder neu erstellen?", endeVerlaengern:"Plan fortsetzen", endeTage:"Dein Plan mit {n} Trainings", endeAlle:"Alle {n} Trainings fortsetzen", endeWeiter:"Plan fortsetzen", endeWiederholen:"Plan fortsetzen", endeTitelBeendet:"Plan beendet", endeTextBeendet:"{p}: {n} von {m} Trainings erledigt. Den Plan fortsetzen?", endeTextNull:"{p}: Noch kein Training erledigt. Plan fortsetzen?", endeNeu:"Neuen Plan erstellen", endeAus:"Ausblenden", endeOk:"{n} Termine für die nächsten {w} Wochen im Kalender",
    gehen:"Zügiges Gehen · {m} Min", infoGehen:"An Ausdauertagen ist zügiges Gehen vorgesehen, aufzuzeichnen im Bereich Run. Das Tempo passt, wenn du dabei noch sprechen kannst.",
    tageListe:"Trainings"
  },
  en:{
    titel:"Create a training plan", abbrechen:"Cancel", zurueck:"Back", weiter:"Next", ueberspringen:"Skip", fertigBtn:"Create plan", fertig:"Done",
    frageVon:"Question {n} of {m}", uebersicht:"Overview", aendern:"change", erstellt:"Your plan is ready", erstelltSub:"It is in your calendar.",
    ansehen:"View", ausKalender:"Remove from calendar", ausKalenderOk:"Plan removed from the calendar: {n} sessions", inKalenderOk:"{n} sessions in the calendar", inKalenderOk2:"{n} sessions in the calendar",
    angepasst:"Plan updated", planAnpassen:"Adjust plan", planKalAus:"Remove whole plan from calendar", planKalEin:"Add whole plan to calendar", planWeg:"Delete whole plan",
    planWegQ:"Delete whole plan?", planWegT:"All sessions of the plan with their BLOCs and dates.", abbruchQ:"Cancel?", abbruchT:"Your answers will be lost.", verwerfen:"Discard", weiterMachen:"Keep going",
    eintrag:"Have a plan created", eintragSub:"A few questions, then BLOC builds your plan from sessions and puts it in the calendar",
    q_ziele:"What are your goals?", h_ziele:"Several possible. The first one you tap is your main goal.",
    q_fokus:"Which muscles should get more attention?", h_fokus:"Optional. Tap the figure or the groups, several possible. The plan stays balanced; these muscles get a bit more weight.",
    q_niveau:"How active are you right now?", h_niveau:"This sets the starting volume and how fast it builds.",
    q_schwer:"How intensely do you want to train?", h_schwer:"From beginner to hard. You can change it in the plan later.",
    q_tage:"Which days do you want to train?", h_tage:"Tap the weekdays. Each day becomes its own session. Two strength days a week are a good start.",
    q_dauer:"How much time per session?", h_dauer:"The warm-up is included.",
    q_train:"Which type of training suits you?", h_train:"As in the catalogue, several possible. Bodyweight is always included.",
    q_ausr:"Which equipment do you have?", h_ausr:"Several possible. Only exercises you can actually do will appear.", g_keine:"No equipment", geraetFehltN:"Note: {g} do not appear in the plan. There are no matching exercises for the chosen training type. Add gym or calisthenics park as a training type, or remove the equipment.", geraetFehlt:"Note: {g} does not appear in the plan. There is no matching exercise for the chosen training type. Add gym or calisthenics park as a training type, or remove the equipment.",
    q_bereiche:"Which BLOC areas should the plan include?", h_bereiche:"Several possible. Workout is the base, plus Run, Bike and Mobility & Stretch as its own day.",
    q_einschr:"Is there anything we should take into account?", h_einschr:"Affected movements are swapped for alternatives. This does not replace medical advice.",
    q_impact:"How about jumps?", h_impact:"Jumps and hard landings load the joints.",
    q_sport:"Do you already do another sport?", h_sport:"Optional. It goes into the calendar as a fixed date and counts as load: no leg training around it.",
    q_fertig:"All set?", h_fertig:"Check the overview. Tap an answer to change it.",
    z_muskel:"Build muscle", z_muskel_s:"Stronger and more defined", z_kraft:"Strength", z_kraft_s:"Get stronger", z_abnehmen:"Lose weight", z_abnehmen_s:"More active, more energy use",
    z_ausdauer:"Endurance", z_ausdauer_s:"Last longer", z_allgemein:"Get fitter", z_allgemein_s:"A bit of everything", z_beweglich:"Mobility", z_beweglich_s:"Loose and flexible",
    f_ausgew:"Balanced",
    n_gar:"Not at all right now", n_gar_s:"I am starting fresh", n_unreg:"Irregularly", n_unreg_s:"Sometimes yes, sometimes no", n_n12:"1–2× a week", n_n12_s:"Regular, but little", n_n3:"3× or more", n_n3_s:"I train regularly",
    d_20:"20 min", d_30:"30 min", d_45:"45 min", d_60:"60 min or more",
    t_studio:"Dumbbells, machines, cable", t_cali:"Bar, dips, bodyweight", t_body:"No equipment, anywhere",
    e_huefte:"Hip", e_ellbogen:"Elbow", e_nacken:"Neck",
    e_keine:"None", e_knie:"Knee", e_schulter:"Shoulder", e_ruecken:"Back", e_handgelenk:"Wrist", e_sprung:"Ankle",
    i_gerne:"Jumps are fine", i_gerne_s:"Explosive moves and jumping cardio too", i_schonend:"Easy on the joints", i_schonend_s:"No jumps or hard landings",
    sp_name:"Sport, e.g. football", sp_tag:"On which day?", sp_keiner:"No other sport",
    b_workout:"Workout", b_workout_s:"Strength, calisthenics, bodyweight", b_run:"Run", b_run_s:"Running with tracking", b_bike:"Bike", b_bike_s:"Cycling with tracking", rad:"Bike", infoRad:"Bike days are easy: full sentences still work (effort 3–4 out of 10). The minutes are your chosen training time, a suggestion by BLOC.", infoRadNein:"Bike did not get its own slot with your days. It fits with one more day.", b_mobility:"Mobility & Stretch", b_mobility_s:"Plus its own mobility day on a free weekday", b_timer:"Timer intervals", b_timer_s:"Cardio circuit with timer",
    l_ein:"Beginner (walk-run)", l_reg:"I run regularly", m_nach:"After every session", m_tag:"Its own day", m_beide:"Both",
    s_anfaenger:"Beginner", s_anfaenger_s:"Start calm and safe", s_leicht:"Easy", s_leicht_s:"Gentle and doable", s_mittel:"Medium", s_mittel_s:"Demanding but fair", s_schwer:"Hard", s_schwer_s:"Tough, for experienced",
    schwerTitel:"How intense?", mehr:"More options", alter:"Age range", a_u50:"under 50", a_50:"50–64", a_65:"65+", wochenT:"Plan length", wochenN:"{n} weeks",
    k_ziele:"Goals", k_fokus:"Focus", k_niveau:"Activity", k_schwer:"Intensity", k_tage:"Days", k_dauer:"Time", k_train:"Training type", k_ausr:"Equipment", k_bereiche:"Areas", k_einschr:"Limitations", k_impact:"Impact", k_sport:"Other sport",
    tagePro:"{n} days a week", einheitenSumme:"{n} sessions a week · {m} weeks", keinFokus:"balanced", alles:"all",
    gk:"Full body", ok:"Upper body", uk:"Lower body", cardio:"Interval cardio", mob:"Mobility", erh:"Active recovery", lauf:"Run", lauf_ein:"Run: walk-run", sportName:"Sport", sportSub:"Fixed date",
    planName:"{z} · {n}× a week", planName2:"{z} + {y} · {n}× a week", tagName:"{z} · Day {n} · {p}", blocName:"{z} {t}", blocZusatz:"{b} · {z}", blocNr:"{b} ({n})", blocPlan:"{b} · plan {n}", aufwaermen:"Warm-up", dehnen:"Stretching", mainBloc:"{z} {t}",
    einEinheit:"With one training day a week every muscle group is trained once. Two days are better (WHO: at least two days of strength training).",
    info0:"Start with 5 to 10 minutes of warm-up. You can add stretching to the sessions by hand.",
    info1:"Stop every set {r} reps before muscle failure; you do not have to go to failure. If you reach the upper rep number in all sets twice, BLOC suggests the next weight step (usually 2 to 10 % more), then you start again at the bottom of the range. Without weight: a harder variation or more reps.",
    info2:"Easy week in week {n}: about 60 % of the sets, same weight or a little lighter and up to 4 reps in reserve so you recover.",
    info3:"Running for beginners: alternate 1 minute running and 1.5 to 2 minutes walking, up to three times a week with a rest day between, run a little longer each week.",
    info3b:"Increase your running volume slowly. “About 10 % a week” is a well-known rule of thumb, but studies do not show that it protects against injury. Above all, avoid suddenly making single runs much longer than your longest ones of recent weeks.",
    infoLaufKraft:"For endurance with running, the strength part is deliberately a bit heavier with fewer reps and longer rests. This can support your running; the studies are mainly from trained runners.",
    info4:"Stop at once if you feel pain (not muscle burn), dizziness or chest pressure. Check with a doctor first if you have a medical condition. Guidance, not medical advice.",
    info5:"From 65: add a balance exercise (safe at a wall or chair), slow and controlled, stable stance.",
    info6:"After your sport “{s}” the lower body stays free of heavy loads for two days.",
    fokusSport:"Focus {g} is missing from the plan: BLOC spares this area around {s}, and every strength day is too close to it. A strength day one day apart brings it back.",
    fokusTage:"Focus {g} is missing from the plan: there are not enough strength days for it. One more day brings it back.",
    fokusEinschr:"Focus {g}: with care for your {e}, no suitable exercise is left. Remove the restriction or the focus.",
    planAnpassen:"Adjust plan",
    info7:"Knees: if it is pain-free, you can also practise sitting down onto a high bench and standing up again, under control. Start with a high seat, go lower later, then add weight. Stop if there is pain or swelling and get it checked by a doctor.",
    quelle:"Basis: WHO guidelines 2020, ACSM position stand 2026 and further open studies (quellen.html). Numbers for sets, rest and progression are BLOC recommendations.",
    infoTitel:"Notes on the plan",
    mehrere:"Several possible", waehleMind:"Choose at least one option.", bauen:"Putting your plan together …", lokal:"Created on your device only.", spaeter:"You can edit every session as usual afterwards, also by long-pressing its card.", uebernehmen:"Apply changes", zurueckPfeil:"Back to the previous question",
    leichtwoche:"Easy week", lauf_w:"Walk-run: {a} min run, {b} min walk · {n}×", kraftTag1:"1 strength day", kraftTagN:"{k} strength days", who:"About {m} minutes of training per week, {kt}. WHO: 150 to 300 minutes of moderate activity and at least two strength days per week.", schwerNein:"Not planned for your level",
    ohneZug:"Real rows need a bar, band or machine – so exercises lying face down train your upper back. With a resistance band (choose it under equipment) BLOC adds rows.",
    whoRest:"You can cover the rest up to 150 minutes on the side, e.g. with brisk walks, cycling or taking the stairs.",
    endeTitel:"Plan completed", endeText:"{p}: {n} of {m} sessions done. Carry on with the same exercises and your current weights?",
    endeLang:"{p} ended on {d}. Continue it or create a new one?", endeVerlaengern:"Continue plan", endeTage:"Your plan with {n} sessions", endeAlle:"Continue all {n} sessions", endeWeiter:"Continue plan", endeWiederholen:"Continue plan", endeTitelBeendet:"Plan ended", endeTextBeendet:"{p}: {n} of {m} sessions done. Continue the plan?", endeTextNull:"{p}: No sessions done yet. Continue the plan?", endeNeu:"Create a new plan", endeAus:"Hide", endeOk:"{n} sessions for the next {w} weeks in your calendar",
    gehen:"Brisk walk · {m} min", infoGehen:"Endurance days use brisk walking, recorded in the Run area. The pace is right if you can still talk.",
    tageListe:"Sessions"
  }
};
function pt(k, v, lang){
  var l = PAT[(lang || currentLang()) === "en" ? "en" : "de"], s = l[k] !== undefined ? l[k] : (PAT.de[k] !== undefined ? PAT.de[k] : k);
  if(v) Object.keys(v).forEach(function(x){ s = s.split("{"+x+"}").join(v[x]); });
  return s;
}
/* Test 8 T5: vom Assistenten erzeugte Namen merken sich ihr „Rezept“ ({ k:Textschlüssel, v:{ Teil: Rezept oder fester Wert } }) und werden beim Sprachwechsel
   neu beschriftet - aber nur, solange der Name noch genau dem erzeugten entspricht (selbst vergebene Namen bleiben). */
function paRezText(r, lang){
  if(r == null || typeof r !== "object") return r == null ? "" : String(r);
  if(r.k === "paTage"){   // Test 23, G: Wochentage eines Plans, kurz („Di/Do“), in der Sprache der App; 0 = Montag
    var en = (lang || currentLang()) === "en";
    return (Array.isArray(r.d) ? r.d : []).map(function(d){ return new Date(2024, 0, 1 + (+d || 0), 12).toLocaleDateString(en ? "en-GB" : "de-DE", { weekday:"short" }).replace(".", ""); }).join("/");
  }
  var v = null; if(r.v){ v = {}; Object.keys(r.v).forEach(function(x){ v[x] = paRezText(r.v[x], lang); }); }
  return pt(r.k, v, lang);
}
function paNameNeu(obj, feld, rezFeld){
  var r = obj && obj[rezFeld]; if(!r) return false;
  var jetzt = paRezText(r), alt = obj[feld];
  if(alt === jetzt || (alt !== paRezText(r, "de") && alt !== paRezText(r, "en"))) return false;
  obj[feld] = jetzt; return true;
}
function paNamenSprache(){
  var s0 = state && state.db && state.db.settings, n = 0; if(!s0) return;
  (s0.programme || []).forEach(function(p){ if(paNameNeu(p, "name", "nameRez")) n++; if(paNameNeu(p, "gruppeName", "gruppeNameRez")) n++; });
  (s0.stPlaene || []).forEach(function(b){ if(paNameNeu(b, "name", "nameRez")) n++; });
  if(n) save();
}

/* ---------- Regeln (Zahlen): Sätze, Wiederholungen, Pause (s) je Ziel und Intensität ---------- */
var PA_REGELN = {
  muskel:    { anfaenger:[2, 12, 75], leicht:[2, 12, 60], mittel:[3, 10, 75], schwer:[4, 8, 90]  },
  kraft:     { anfaenger:[2, 10, 90], leicht:[3, 8, 90],  mittel:[3, 6, 120], schwer:[4, 5, 150] },
  abnehmen:  { anfaenger:[2, 12, 60], leicht:[2, 12, 45], mittel:[3, 12, 40], schwer:[3, 15, 30] },
  ausdauer:  { anfaenger:[2, 15, 50], leicht:[2, 15, 40], mittel:[3, 15, 35], schwer:[3, 15, 30] },
  allgemein: { anfaenger:[2, 10, 75], leicht:[2, 10, 60], mittel:[3, 10, 60], schwer:[3, 8, 75]  },
  beweglich: { anfaenger:[2, 8, 60],  leicht:[2, 8, 45],  mittel:[2, 10, 45], schwer:[3, 10, 45] }
};
/* Test 17, G (Fachregel 2026-11-28): Ausdauer als Hauptziel - Kraftteil je Rolle [Sätze, Wdh., Pause s] statt überall 15 Wdh. mit 35 s.
   lauf (Run im Plan): schwerer mit längeren Pausen (PA16, PA17: hohe Lasten verbessern Laufökonomie und Laufleistung); plain (ohne Run): milder Mittelweg. Einzelwerte Praxis. */
var PA_AUSDAUER = {
  lauf:  { anfaenger:{ haupt:[2, 10, 75], neben:[2, 12, 60], iso:[2, 12, 45] }, leicht:{ haupt:[2, 8, 90], neben:[2, 10, 75], iso:[2, 12, 45] },
           mittel:{ haupt:[3, 6, 90], neben:[2, 8, 75], iso:[2, 12, 45] },     schwer:{ haupt:[3, 5, 120], neben:[3, 8, 90], iso:[2, 12, 45] } },
  plain: { anfaenger:{ haupt:[2, 12, 60], neben:[2, 12, 45], iso:[2, 15, 40] }, leicht:{ haupt:[2, 12, 60], neben:[2, 12, 45], iso:[2, 15, 40] },
           mittel:{ haupt:[3, 10, 75], neben:[2, 12, 60], iso:[2, 15, 40] },   schwer:{ haupt:[3, 8, 75], neben:[3, 10, 60], iso:[2, 15, 35] } }
};
var PA_CARDIO = { anfaenger:[2, 25, 35], leicht:[3, 30, 30], mittel:[3, 40, 20], schwer:[4, 45, 15] };   // Runden, Arbeit s, Pause s im Intervall-Cardio
var PA_RIR = { anfaenger:"4", leicht:"3 bis 4", mittel:"2 bis 3", schwer:"1 bis 2" };   // Einsteiger schätzen die Reserve zu knapp (ACSM 2026, Halperin 2022), darum mehr Reserve
/* Übungen, die je Einschränkung wegfallen (Teilwörter der Übungs-Kennung); Alternativen kommen aus dem Rest des Katalogs.
   Fachprüfung 17.12.2026 (Test25-Fachpruefung-Ersatz.md): Ersatz durfte die geschonte Stelle selbst belasten - ergänzt: Brücke (Handgelenk, Schulter, Ellbogen),
   Ringe, einarmige und Archer-Liegestütze, Pike/Handstand, Körpergewichts-Curl, High Pull, Dragon Flag (Ellbogen), Windmill, Untergriff- und Sphinx-Liegestütz,
   Long-Arm, Dragon Flag (Schulter), High Pull und Push Press (Handgelenk), Abdruck von der Stufe (Sprunggelenk), Sprint, Fast Feet, Butt Kicks (Knie).
   Zu Unrecht gesperrt und freigegeben: Brücke mit Fersengang (Handgelenk), Mountain Climbers (Keine Sprünge), Schattenboxen (Sprunggelenk), Plank Burpees ohne Sprung.
   Test 25b (Fachregel 17.12.): Seitlicher Shuffle ist bei „Keine Sprünge“ frei (Seitschritte ohne Flugphase, stehender Cardio-Ersatz statt nur Stützübungen);
   Knie sperrt High Knees wie Butt Kicks und Fast Feet (wiederholte Bodenkontakte) und Nordic Curl (kniend, sehr hohe exzentrische Last).
   Alle Listen sind Praxisregeln, keine Studienaussage (Leitlinien raten zu angepasstem Training, nicht zu einer Meid-Liste). */
var PA_AUS = {
  impact:/jump|(^|-)hops?(-|$)|burpee|skater|plyo|tuck-jump|frogs($|-)|sprint|high-knees|fast-feet|star-|(^|-)jacks?($|-)|jumping|butt-kick|box-jump|broad|bound|stand-up|pogo|clap|double-under|boxer/,
  knie:/bulgarian|(^|-)leg-extension$|hack-squat|overhead-squat|single-leg-squat|plyo|lunge|split-squat|hindu-squat|pistol|sissy|cossack|shrimp|wall-sit|step-up|push-off|stair|jump|(^|-)hops?(-|$)|burpee|skater|box-jump|boxer|frogs($|-)|bound|squat-hold|deep|duck|(^|-)jacks?($|-)|double-under|sprint|fast-feet|butt-kick|high-knees|nordic|towel-adductor/,
  schulter:/overhead|military|pike|handstand|(^|[^p]-)dips?($|-)|upright|high-pull|arnold|snatch|thruster|clap|archer|planche|muscle-up|hang|skin-the-cat|jerk|clean|push-press|(^|-)rings?(-|$)|burpee|shoulder-press|alternating-press|palms-in-press|db-w-press|one-arm-press|kb-press|bottoms-up-press|cuban-press|jammer|triceps-curls|(^|db-)one-arm-triceps-extension|kneeling-cable-triceps|incline-cable-triceps|halo|turkish|waiters|pullover|support-hold|(^|-)l-sit|lever|bar-knee-raise|pull-?ups?|chin-ups?|monkey|toes-to-bar|windshield|wall-walk|hindu-push|crab-walk|deficit-push|decline-push|single-arm-push-up|bridge-hold|windmill|reverse-grip-push|sphinx-push|long-arm|dragon|towel-(rollout|plank-slide|straight-leg-tuck|slide-push|chest-fly|prone-pull)|backpack-triceps/,
  ruecken:/deadlift|good-morning|rdl|bent-over|back-extension|hyper|superman|jackknife|v-sit|sit-up|russian-twist|burpee|jump|clean|snatch|swing|windshield|toes-to-bar|leg-raise|rack-pull|pullover|towel-(rollout|knee-tuck|straight-leg-tuck)/,
  handgelenk:/push-up|plank|bear|crawl|handstand|burpee|(^|[^p]-)dips?($|-)|pike|mountain|climber|(^|-)rings?(-|$)|(^|[^g]-)walkout|inchworm|downward|archer|clap|planche|support-hold|crow|frog-stand|crab-walk|wall-walk|(^|tuck-)l-sit|wrist-curl|clean|snatch|(^|barbell-)front-squat|turkish|bridge-hold|high-pull|push-press|towel-(rollout|knee-tuck|straight-leg-tuck|chest-fly)/,
  /* Schonbereiche 14.12.2026 (BLOC-Schonen-Vorschlag.md): Hüfte nach VA/DoD-Leitlinie Arthrose 2020 (keine tiefen Kniebeugen, Ausfallschritte, Sprünge),
     Ellbogen nach Raman 2012 (keine schweren Griff-, Hang- und Schwungübungen), Nacken als vorsichtige BLOC-Auswahl (keine Last auf dem Kopf, kein schweres Überkopfdrücken) */
  huefte:/deep-squat|hindu-squat|pistol|cossack|overhead-squat|shrimp|sissy|lunge|split-squat|bulgarian|single-leg-squat|squat-hold|duck|jump|(^|-)hops?(-|$)|burpee|skater|plyo|tuck-jump|frogs($|-)|sprint|bound|box-jump|broad|pogo|star-jump|(^|-)jacks?($|-)|double-under|boxer|towel-adductor/,
  ellbogen:/pull-?ups?|chin-ups?|muscle-up|(^|-)hang|dead-hang|monkey|rung|toes-to-bar|reverse-curl|reverse-preacher|zottman|reverse-grip-push|wrist-curl|skull|lying-triceps|lying-cable-triceps|lying-one-arm-triceps|incline-(cable-)?triceps-extension|overhead-cable-triceps|kneeling-cable-triceps|triceps-curls|one-arm-triceps-extension|jm-press|tate-press|sphinx-push|diamond-push|clap|(^|[^g]-)swing|snatch|clean|farmer|suitcase-carry|pinch|(^|[^p]-)dips?($|-)|support-hold|(^|-)l-sit|bar-knee-raise|lever|skin-the-cat|windshield|crow|frog-stand|planche|bridge-hold|(^|-)rings?(-|$)|single-arm-push|archer|pike|handstand|bodyweight-curl|high-pull|dragon|towel-slide-push|backpack-triceps/,
  nacken:/handstand|headstand|neck-bridge|wrestler|zercher|barbell-overhead-press|smith-overhead-press|push-press|military|jerk/,
  sprung:/jump|(^|-)hops?(-|$)|skater|sprint|fast-feet|high-knees|butt-kick|burpee|box-jump|boxer|double-under|calf-raise|calf-press|calf-machine|seated-calf|lateral-(hop|shuffle|box)|bound|plyo|tuck-jump|star-jump|frogs($|-)|(^|-)jacks?($|-)|mountain|stair|push-off/
};
/* B-10: „Rücksicht auf“ im Profil (settings.ruecksicht) - gilt überall: Überrasch mich (auch die Burpee-Regel), Gewichtung, Tauschen,
   Kraft für Läufer und als Vorauswahl im Plan-Assistenten. Die Regeln bleiben PA_AUS; "impact" = keine Sprünge. */
/* Kevin 14.12.: Rücken und Nacken stehen nicht mehr zur Wahl (Beschwerden dort gehören zuerst ärztlich abgeklärt, Meiden allein ist zu wenig).
   Die Regeln dafür bleiben im Code, gespeicherte Werte werden beim Lesen herausgefiltert. */
/* Kevin 15.12.: alle 607 Katalog-Übungen gegen die Regeln geprüft (Maßstab: weglassen, was den Bereich unter hoher Last oder in Endstellung belastet).
   Ergänzt, was durch die Benennung durchrutschte (Support Hold, L-Sit, Klimmzüge, Schulterdrücken, Überkopf-Trizeps, Liegestütz mit erhöhten Füßen bei der Schulter, Dips, Diamant- und Klatsch-Liegestütze beim Ellbogen, Umsetzen beim Handgelenk …);
   Fehlgriffe durch Wortteile entfernt (hamstring ≠ ring, woodchop ≠ hop, lateral-raise ≠ seitliche Sprünge, Box-Kniebeuge, Hip Dips, Unterarmstütz beim Handgelenk). */
var RUECKSICHT_IDS = ["knie", "huefte", "schulter", "ellbogen", "handgelenk", "sprung", "impact"];
function ruecksichtListe(){
  var s = state.db.settings;
  if(!Array.isArray(s.ruecksicht)){   // einmalig: vorhandene Antworten aus dem Plan-Assistenten übernehmen
    var a = programmListe().filter(function(p){ return p && p.assi; }).map(function(p){ return p.assi; }).pop() || {};
    s.ruecksicht = selArr(a.einschr).filter(function(e){ return RUECKSICHT_IDS.indexOf(e) > -1 && e !== "impact"; }).concat(a.impact === "schonend" ? ["impact"] : []);
    save();
  }
  return s.ruecksicht.filter(function(e){ return RUECKSICHT_IDS.indexOf(e) > -1; });
}
var PA_OHNE_SPRUNG_OK = ["impact", "knie", "huefte", "sprung"];
function ruecksichtAus(ex, liste){
  var l = liste || ruecksichtListe();
  if(!ex || !l.length) return false;
  var id = ex.id;
  return l.some(function(e){
    if(e === "ruecken" && ex.main !== "stretch" && PA_RUECKEN_DREH.test(id)) return true;
    var re = PA_AUS[e];
    if(id === "plank-burpees" && PA_OHNE_SPRUNG_OK.indexOf(e) > -1) return false;   // Fachprüfung 17.12.: geht ohne Sprung (Beschreibung „Ohne Liegestütz und Sprung möglich“)
    return !!re && re.test(id) && !(e === "handgelenk" && PA_AUSNAHME.test(id));
  });
}
/* Chips „Rücksicht auf“ zum An- und Abwählen (Einstellungen, Körperdaten) und ihr Klick */
function ruecksichtWahlHTML(){
  var l = ruecksichtListe();
  return '<div class="pa-chips rs-chips">'+RUECKSICHT_IDS.map(function(e){ var an = l.indexOf(e) > -1; return '<button type="button" class="pa-chip'+(an ? ' an' : '')+'" data-rs="'+e+'" aria-pressed="'+an+'">'+esc(t("rs_" + e))+'</button>'; }).join("")+'</div>';
}
function ruecksichtSetzen(e, an){
  var l = ruecksichtListe().filter(function(x){ return x !== e; });
  if(an) l.push(e);
  state.db.settings.ruecksicht = RUECKSICHT_IDS.filter(function(x){ return l.indexOf(x) > -1; }); save();
  return ruecksichtPlaeneAnpassen();
}
/* Kevin 14.12.: Ändert sich die Rücksicht, rechnete BLOC die Pläne aus dem Plan-Assistenten neu. Seit Test 25 (17.12.) schonen die BLOCs des Plans beim Training,
   der Plan mit Terminen und Fortschritt bleibt; nachgezogen werden nur die Antworten (einschr, impact).
   Überrasch mich liest die Rücksicht ohnehin bei jedem Zusammenstellen. Gibt die Zahl der angepassten Pläne zurück. */
/* Kevin 14.12.: BLOCs (Katalog, eigene, Timer) passen sich beim Anzeigen und Starten an die Rücksicht an.
   Gespeichert bleibt das Original - ohne Rücksicht ist der BLOC wieder wie vorher. Der Ersatz ist fest (gleiche Übung bei jedem Öffnen):
   gleiche Art (Kraft/Ausdauer), gleiche Trainingsart, keine zusätzliche Ausrüstung; bevorzugt gleiches Muster, Region und Muskelgruppe.
   Kevin 15.12.: Im Park (Stange, Barren) gehen auch Übungen ganz ohne Ausrüstung, und eine Stangen-Übung darf durch eine Kraft- oder Bauch-Übung
   ersetzt werden. Sonst blieben bei Schulter und Ellbogen nur Rudern und Curls übrig, und aus „Brust Kraft (Park)“ wurden Curls statt Liegestütze.
   Bei Gleichstand gewinnt die Stufe, die näher am Original liegt, dann gleiche Art und gleiche Trainingsart, zuletzt das Alphabet. */
function schonArtPasst(alt, ex){ return ex.main === alt.main || (alt.main === "stange" && (ex.main === "kraft" || ex.main === "rumpf")); }
/* Test 25, G: Stufe, Kasten, Bank und Treppe zählen im Ausrüstungsmodell nicht - als Ersatz nur, wenn das Original selbst eine braucht */
var SCHON_STUFE = /(^|-)(box|step|steps|stair|stairs|bench|stufe)(-|$)|step-up|push-off|Stufe|Kasten|Treppe|Bank\b/;
/* Kevin 17.12. (Fachregel, Test 25b): bei „Keine Sprünge“ darf Treppensteigen leichtes Cardio ersetzen, obwohl die Treppe sonst nicht als Ausrüstung zählt -
   sonst bliebe für Jumping Jacks, High Knees & Co. (Stufe 1) kaum ein stehender Ersatz ohne Sprung */
function schonTreppeOk(ex, liste){ return ex.id === "stair-climbing" && liste.indexOf("impact") > -1; }
function schonBrauchtStufe(ex){ return SCHON_STUFE.test(ex.id + " " + JSON.stringify(ex.name)); }   // Name auf Deutsch und Englisch mitprüfen
/* Test 25, fachlich: die Schwierigkeit zählt bis 3 Punkte (vorher 1); mehr als eine Stufe Unterschied nur, wenn es sonst nichts gibt */
/* Kevin 17.12.: Mittelweg zwischen „immer ein Ersatz“ (46 Übungen fielen weg, viele Musterbrüche) und „im Zweifel streichen“ (242 fielen weg).
   Ein Ersatz muss passen, sonst fällt die Übung weg (Fachprüfung Regeln 1, 4):
   - nie schwerer als das Original; leichter ist erlaubt (Rückschritt, z. B. Diamant- → Knie-Liegestütz)
   - Drücken nie durch Ziehen und umgekehrt; hat der Ersatz ein Grundmuster, muss es das des Originals sein (kein Liegestütz → Kniebeuge)
   - ohne gleiches Muster: gleiche Hauptmuskelgruppe oder gleiche Körperregion; Ausdauer bleibt Ausdauer (schonArtPasst)
   Grundübung nur durch dasselbe Muster, Isolation nur für denselben Muskel; bei Ellbogen fällt Arm-Isolation weg. */
function schonPasst(alt, ex, muster, grp, stufe){
  if((ex.level || 2) > stufe) return false;
  var pa = exProfile(alt).pattern, pe = exProfile(ex).pattern;
  if(pa && pe && pa !== pe) return false;
  var me = exGrundMuster(ex);
  if(muster) return me === muster;   // Grundübung nur durch dasselbe Muster (kein Dip → Muscle-up)
  if(exIsoGruppe(alt)) return ((EX_MUSCLES[alt.id] || [])[0] || "x") === ((EX_MUSCLES[ex.id] || [])[0] || "y");   // Isolation nur für denselben Muskel (kein Trizeps → Curl, kein Beinstrecken → Abspreizen)
  if(alt.main === "ausdauer") return true;
  return (!!grp && paTopGruppe(ex) === grp) || exProfile(ex).region === exProfile(alt).region;
}
/* Wunsch-Ersatz aus der Fachprüfung 17.12. (Test25-Fachpruefung-Ersatz.md): steht vor der Punktewertung; genommen wird der erste,
   der die Rücksicht einhält, nicht schon im BLOC steht, keine neue Ausrüstung braucht und nicht schwerer ist */
var SCHON_WUNSCH = {
  "burpee-pull-ups":["chin-ups", "inverted-rows", "burpees", "jump-squats"], "burpee-squat-jumps":["jump-squats", "mountain-climbers"],
  "wall-sit":["chair-squat", "glute-bridge"], "leg-extension":["leg-press"], "bear-crawl":["reverse-lunges"],
  "mountain-climbers":["high-knees", "jumping-jacks"], "plank-burpees":["high-knees"], "inchworm":["hamstring-stretch"], "downward-dog":["hamstring-stretch", "calf-stretch"],
  "side-lunges":["side-lying-hip-adduction"], "lateral-lunge-pulses":["side-lying-hip-adduction", "single-leg-glute-bridge"],
  "cossack-squats":["side-lying-hip-adduction", "sumo-squat", "single-leg-glute-bridge"], "shrimp-squat":["sumo-squat", "single-leg-glute-bridge"],
  "reverse-plank":["single-leg-glute-bridge"], "hanging-leg-raise":["leg-raises", "hollow-rock"], "toes-to-bar":["leg-raises", "hollow-rock"], "hanging-leg-raise-twist":["leg-raises", "hollow-rock"],
  "farmer-carry":["side-plank"], "suitcase-carry":["side-plank"], "triceps-dips":["push-ups", "incline-push-up"], "parallel-bar-dips":["push-ups", "incline-push-up"],
  "weighted-dip":["floor-press", "push-ups"], "clap-push-ups":["push-ups"], "kb-clean":["kb-swing", "kb-deadlift"], "triceps-curls":["triceps-pushdown", "close-grip-push-ups"],
  "band-lunge-squat":["band-lying-leg-press"], "long-arm-crunch":["cross-body-crunch"], "crunch-hands-overhead":["cross-body-crunch"]
};
/* Kevin 17.12.: Schattenboxen ist als Ersatz zu mittelmäßig; ohne Sprünge bzw. bei Sprunggelenk dürfen Bear Crawl und Plank Steps
   den Cardio-Platz übernehmen (Fachprüfung Teil 5), wenn sonst kein Ausdauer-Ersatz passt */
var SCHON_NIE_ERSATZ = /^shadow-boxing$/;
var SCHON_CARDIO_ERSATZ = ["bear-crawl", "plank-steps", "plank-shoulder-taps"];
function schonErsatz(alt, liste, belegt){
  var art = exTrainArt(alt), ausr = exAusr(alt), muster = exGrundMuster(alt), reg = exProfile(alt).region, grp = paTopGruppe(alt), stufe = alt.level || 2, best = null, bestP = -Infinity;
  var stufeOk = exIstStudio(alt) || schonBrauchtStufe(alt);   // im Fitnessstudio gibt es Bank und Kasten
  if(liste.indexOf("ellbogen") > -1 && exIsoGruppe(alt) === "arme") return null;   // Fachprüfung: Arm-Isolation bei Ellbogen ersatzlos
  var wunsch = (SCHON_WUNSCH[alt.id] || []).map(findExercise).filter(function(ex){
    return ex && !belegt[ex.id] && !ex.custom && !ruecksichtAus(ex, liste) && !libHidden("ex:"+ex.id) && (ex.level || 2) <= stufe
      && !exAusr(ex).some(function(g){ return ausr.indexOf(g) < 0; }) && (stufeOk || !schonBrauchtStufe(ex) || schonTreppeOk(ex, liste))
      && !(liste.indexOf("ellbogen") > -1 && paTopGruppe(ex) === "arme");
  })[0];
  if(wunsch) return wunsch;
  EXERCISES.forEach(function(ex){
    var art2 = exTrainArt(ex);
    if(belegt[ex.id] || istSkill(ex) || !schonArtPasst(alt, ex) || (art2 !== art && !(art === "cali" && art2 === "body")) || ex.custom || ruecksichtAus(ex, liste) || libHidden("ex:"+ex.id)) return;
    if(exAusr(ex).some(function(g){ return ausr.indexOf(g) < 0; })) return;
    if(!stufeOk && schonBrauchtStufe(ex) && !schonTreppeOk(ex, liste)) return;
    if(liste.indexOf("ellbogen") > -1 && paTopGruppe(ex) === "arme") return;   // Fachprüfung 17.12.: bei Ellbogen keine Arm-Übung als Ersatz (Curl statt Trizeps fordert den Ellbogen genauso), sonst fällt sie weg
    if(liste.indexOf("knie") > -1 && /squat|jack/.test(ex.id) && !/chair|box|bench/.test(ex.id)) return;   // wie im Plan-Assistenten: bei Knie als Ersatz keine freie Kniebeuge
    if(!schonPasst(alt, ex, muster, grp, stufe) || SCHON_NIE_ERSATZ.test(ex.id)) return;
    var p = (muster && exGrundMuster(ex) === muster ? 4 : 0) + (exProfile(ex).region === reg ? 2 : 0) + (paTopGruppe(ex) === grp ? 2 : 0)
      + (ex.main === alt.main ? 1 : 0) + (art2 === art ? 1 : 0) + 3*Math.max(0, 1 - Math.abs((ex.level || 2) - stufe) / 2) - (Math.abs((ex.level || 2) - stufe) >= 2 ? 6 : 0);
    if(p > bestP || (p === bestP && ex.id < best.id)){ best = ex; bestP = p; }
  });
  if(!best && alt.main === "ausdauer" && (liste.indexOf("sprung") > -1 || liste.indexOf("impact") > -1)) best = SCHON_CARDIO_ERSATZ.map(findExercise).filter(function(ex){
    return ex && (ex.level || 2) <= stufe && !belegt[ex.id]   /* Test 25b, N5 (Fachregel): auch der Notersatz ist nie schwerer - Stufe-1-Cardio fällt sonst weg */ && !ruecksichtAus(ex, liste) && !libHidden("ex:"+ex.id) && !exAusr(ex).some(function(g){ return ausr.indexOf(g) < 0; });
  })[0] || null;
  return best;
}
function schonGrund(ex, liste){
  for(var i = 0; i < liste.length; i++) if(ruecksichtAus(ex, [liste[i]])) return liste[i];
  return liste[0];
}
/* Test 32, 1: reps zählt bei „je Seite“ beide Seiten. Läuft nur eine der beiden Übungen je Seite, bleiben die Sätze gleich und nicht die Runden
   (3 Sätze Bankdrücken = 6 Runden links/rechts beim einarmigen). BLOC-Einträge ohne eigene Zeiten haben kein reps. */
function schonRunden(reps, alt, neu){
  if(!(reps > 0) || !!alt.perSide === !!neu.perSide) return reps;
  return neu.perSide ? reps*2 : Math.ceil(reps/2);
}
/* Items eines BLOCs anpassen: Ersatz bekommt schonStatt (Original), ohne Ersatz schonWeg (fällt in diesem Durchgang weg) */
function schonItems(items){
  var liste = ruecksichtListe();
  if(!liste.length) return items;
  var belegt = {};
  items.forEach(function(it){ belegt[it.ex] = true; });
  return items.map(function(it){
    var ex = findExercise(it.ex);
    if(!ex || !ruecksichtAus(ex, liste)) return it;
    var neu = schonErsatz(ex, liste, belegt), k = JSON.parse(JSON.stringify(it));
    k.schonGrund = schonGrund(ex, liste);
    if(neu){ belegt[neu.id] = true; k.schonStatt = it.ex; k.ex = neu.id; if(k.reps != null) k.reps = schonRunden(k.reps, ex, neu); } else k.schonWeg = true;
    return k;
  });
}
function schonIds(ids){ return schonItems(ids.map(function(id){ return { ex:id }; })).filter(function(it){ return !it.schonWeg; }).map(function(it){ return it.ex; }); }
/* Beim Speichern als eigener BLOC: das, was man sieht - ohne die Merker */
function schonSauber(items){
  return JSON.parse(JSON.stringify(items.filter(function(it){ return !it.schonWeg; }))).map(function(it){ delete it.schonStatt; delete it.schonGrund; return it; });
}
function schonSig(){ return ruecksichtListe().join(","); }
/* Durchgestrichener Name des Originals. Test 25b, H: trägt der Ersatz denselben Klammerzusatz („(Kurzhantel)“), fällt er weg */
function schonNameKurz(statt, ersatz){
  var a = tplText(findExercise(statt).name), b = ersatz && findExercise(ersatz) ? tplText(findExercise(ersatz).name) : "", m = a.match(/\s*(\([^)]*\))\s*$/);
  return m && b.indexOf(m[1]) > -1 ? a.slice(0, m.index) : a;
}
/* Test 25b, N3: eine Zeile „statt ~~Original~~ i“ bzw. „schon begonnen i“ (Satz-Karte, BLOC-Seite) */
function schonZeileHTML(it, key, kl){
  return '<span class="rs-statt'+(kl ? ' '+kl : '')+'">'+(it.begonnen ? '<span class="satz-rs-b">'+esc(t("rsBegonnen"))+'</span>'
    : '<s lang="'+(currentLang() === "en" ? "en" : "de")+'">'+esc(schonNameKurz(it.schonStatt, it.ex))+'</s>')+schonIHTML(it, key, true)+'</span>';
}
/* Test 25b, N3: Kopf der BLOC-Seite - „6 von 7 Übungen · Rücksicht auf Knie“, wenn die Rücksicht etwas weglässt */
function schonKopfText(p, ids){
  var roh = stPlanIdsRoh(p), weg = stPlanSchonItems(p).filter(function(it){ return it.schonWeg; });
  if(!weg.length) return planSummeText(ids);
  var gr = []; weg.forEach(function(it){ var r = t("rs_"+it.schonGrund); if(gr.indexOf(r) < 0) gr.push(r); });
  return t("rsVonUebungen", { n:ids.length, m:ids.length + weg.length, r:gr.join(", ") })+(ids.length ? " · "+satzName(planSaetzeSumme(ids)) : "");
}
/* Test 25b, N3: im Baukasten markiert ein kleiner Punkt gesperrte Übungen (wählbar bleiben sie): wird getauscht oder fällt weg */
function schonKachelHTML(ex){
  var l = ruecksichtListe();
  if(!ex || !l.length || !ruecksichtAus(ex, l)) return "";
  var r = t("rs_"+schonGrund(ex, l)), txt = t(schonErsatz(ex, l, {}) ? "rsKachelTausch" : "rsKachelWeg", { r:r });
  return '<span class="rs-punkt" role="img" title="'+esc(txt)+'" aria-label="'+esc(txt)+'"></span>';
}
function schonIHTML(it, i, links){
  if(it.begonnen && it.schonStatt)   // der Ersatz ist begonnen, die Rücksicht wurde inzwischen aus- oder umgeschaltet
    return infoIHTML("rs-t-" + i, t("rsErsatzBleibt", { a:tplText(findExercise(it.schonStatt).name), b:tplText(findExercise(it.ex).name) })+(it.dann ? " "+t("rsErsatzDann", { n:tplText(findExercise(it.dann).name) }) : ""), { klasse:"geaendert", links:!!links });
  var r = t("rs_" + it.schonGrund);
  var halte = !it.begonnen && !it.schonWeg && PA_ZEIT.test(it.schonStatt) && !PA_ZEIT.test(it.ex);   // Test 25b, N8: Halteübung durch Wiederholungsübung - Richtwert dazu
  var txt = it.begonnen ? t(it.ohneErsatz ? "rsBegonnenW" : "rsBegonnenI", { r:r, a:tplText(findExercise(it.ex).name) }) : it.schonWeg ? t("rsTauschWeg", { r:r, a:tplText(findExercise(it.ex).name) })
    : t("rsTauschStatt", { r:r, a:tplText(findExercise(it.schonStatt).name), b:tplText(findExercise(it.ex).name) });
  return infoIHTML("rs-t-" + i, txt + (halte ? " " + t("rsHalteRichtwert") : ""), { klasse:"geaendert", links:!!links });   // links: klappt nach links auf (i weit rechts)
}

function ruecksichtPlaeneAnpassen(){
  var l = ruecksichtListe(), gruppen = {}, n = 0;
  programmListe().forEach(function(p){ if(p && p.assi && p.gruppe && !gruppen[p.gruppe]) gruppen[p.gruppe] = p.assi; });
  Object.keys(gruppen).forEach(function(gid){
    var a = paSauber(JSON.parse(JSON.stringify(gruppen[gid])));
    var neuE = l.filter(function(e){ return e !== "impact"; }), neuI = l.indexOf("impact") > -1 ? "schonend" : (a.impact === "schonend" ? "gerne" : a.impact);
    if(a.einschr.slice().sort().join() === neuE.slice().sort().join() && a.impact === neuI) return;   // passt schon
    /* Test 25b, N4: wurde der Plan mit dieser Rücksicht erstellt und sie ist jetzt aus, einmal fragen (ruecksichtPlanFragen) */
    var weg = a.einschr.filter(function(e){ return neuE.indexOf(e) < 0; });
    if(a.impact === "schonend" && neuI !== "schonend") weg.push("impact");
    if(weg.length) ruecksichtPlanOffen = { gid:gid, r:weg };
    /* Test 25, A: nicht mehr neu anlegen - das löschte Termine, Häkchen und Fortschritt. Die BLOCs des Plans schonen jetzt beim Training selbst
       (stPlanIds); hier werden nur die Antworten nachgezogen, damit „Plan anpassen“ später mit der aktuellen Rücksicht startet. Gibt 0 zurück. */
    programmListe().forEach(function(p){ if(p && p.gruppe === gid && p.assi){ p.assi.einschr = neuE.slice(); p.assi.impact = neuI; } });
    save();
  });
  return n;
}
/* Test 25b, N4: Plan mit Rücksicht angelegt, Rücksicht aus. Das Original des Plans gibt es nicht (er wurde schon schonend zusammengestellt),
   darum einmal fragen: „Jetzt neu zusammenstellen? Erledigtes bleibt.“ Ja befüllt die BLOCs des Plans neu - gleiche BLOCs, Namen und Termine,
   Vergangenes bleibt. Später: ein i auf der Plan-Karte mit „Plan anpassen“ (assi.rsAlt). */
var ruecksichtPlanOffen = null;
function ruecksichtPlanFragen(nachher){
  var o = ruecksichtPlanOffen; ruecksichtPlanOffen = null;
  if(!o || !paGruppe(o.gid).length) return;
  var r = o.r.map(function(e){ return t("rs_"+e); }).join(", ");
  var root = document.getElementById("overlayRoot");
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet" role="dialog" aria-label="'+esc(t("rsPlanFrage", { r:r }))+'"><h3>'+esc(t("rsPlanFrage", { r:r }))+'</h3><p>'+esc(t("rsPlanFrageT"))+'</p>'+
    '<div class="btn-row"><button type="button" class="btn btn-secondary" data-cancel>'+esc(t("rsPlanSpaeter"))+'</button><button type="button" class="btn btn-primary" data-ok>'+esc(t("rsPlanJa"))+'</button></div></div></div>';
  function spaeter(){ root.innerHTML = ""; var erster = paGruppe(o.gid)[0]; if(erster && erster.assi){ erster.assi.rsAlt = o.r; save(); } if(nachher) nachher(); }
  root.querySelector("[data-cancel]").addEventListener("click", spaeter);
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) spaeter(); });
  root.querySelector("[data-ok]").addEventListener("click", function(){ root.innerHTML = ""; ruecksichtPlanNeu(o.gid); showToast(t("ruecksichtPlan")); if(nachher) nachher(); });
}
function ruecksichtPlanNeu(gid){
  var grp = paGruppe(gid), erster = grp[0];
  if(!erster || !erster.assi) return 0;
  var a = paSauber(JSON.parse(JSON.stringify(erster.assi))), sp = paErzeuge(a), studio = studioAlle(), sw = paSchwerLevel(a), neuB = [], altB = [], n = 0;
  sp.tage.forEach(function(t0){ t0.teile.forEach(function(tl){ if(tl.bloc) neuB.push(tl.bloc); }); });
  grp.forEach(function(p){ p.items.forEach(function(r){ var b = /^plan:/.test(r) ? stPlanFind(String(r).slice(5)) : null; if(b && b.gen === gid && altB.indexOf(b) < 0) altB.push(b); }); });
  altB.forEach(function(bl, k){
    var b = neuB[k]; if(!b) return;
    bl.ids = b.ids.slice(); bl.standard = b.std; if(Object.keys(b.modus).length) bl.modus = b.modus; else delete bl.modus;
    bl.updatedAt = Date.now(); paZieleSetzen(b, sp, studio, sw); n++;
  });
  delete erster.assi.rsAlt; stPlanSchonCache = {}; save();
  return n;
}
function ruecksichtBinden(wurzel, nachher){
  wurzel.querySelectorAll("[data-rs]").forEach(function(b){
    b.addEventListener("click", function(){
      var e = b.getAttribute("data-rs"), an = ruecksichtListe().indexOf(e) < 0;
      var n = ruecksichtSetzen(e, an);
      b.classList.toggle("an", an); b.setAttribute("aria-pressed", an ? "true" : "false");
      if(nachher) nachher();
      ruecksichtPlanFragen(nachher);
    });
  });
  wurzel.querySelectorAll("[data-rsweg]").forEach(function(b){   // Heute: × nimmt eine Rücksicht heraus
    b.addEventListener("click", function(){ ruecksichtSetzen(b.getAttribute("data-rsweg"), false); showToast(t("ruecksichtWeg", { r:t("rs_" + b.getAttribute("data-rsweg")) })); if(nachher) nachher(); ruecksichtPlanFragen(nachher); });
  });
}
/* Heute, ganz unten (Kevin 14.12.): alle Bereiche zum Antippen - an = geschont; Plan, Zufall und Vorschläge passen sich an.
   Kevin 14.12. (Variante C): Glas-Kugeln wie im Favoriten-Rondell, darin die BLOC-Figur mit dem Gelenk in Orange; an = oranger Ring und Punkt wie der vordere Favorit */
var RS_GELENK = { knie:[[43,146],[57,146]], huefte:[[41,104],[59,104]], schulter:[[33,47],[67,47]], ellbogen:[[27,75],[73,75]], nacken:[[50,37]], ruecken:[[50,78]], handgelenk:[[24,101],[76,101]], sprung:[[43,184],[57,184]] };
function rsFigurSVG(e){
  if(e === "impact") return '<svg class="rs-fig" viewBox="0 0 100 200" aria-hidden="true"><circle class="rs-kopf" cx="50" cy="40" r="13"/>'+
    '<path class="rs-k" d="M50 56 L50 110 M50 66 L30 46 M50 66 L70 46 M50 110 L40 146 L44 168 M50 110 L60 146 L56 168"/>'+
    '<path class="rs-gl-l" d="M18 186 L82 186 M26 162 L74 122"/></svg>';
  return '<svg class="rs-fig" viewBox="0 0 100 200" aria-hidden="true"><circle class="rs-kopf" cx="50" cy="17" r="13"/>'+
    '<path class="rs-k" d="M50 34 L50 100 M33 47 L67 47 M33 47 L27 75 L24 101 M67 47 L73 75 L76 101 M50 100 L41 104 L43 146 L43 184 L37 190 M50 100 L59 104 L57 146 L57 184 L63 190"/>'+
    (RS_GELENK[e] || []).map(function(p){ return '<circle class="rs-gl" cx="'+p[0]+'" cy="'+p[1]+'" r="9"/>'; }).join("")+'</svg>';
}
function ruecksichtKugelnHTML(){
  var l = ruecksichtListe();
  return '<div class="rs-kugeln">'+RUECKSICHT_IDS.map(function(e){ var an = l.indexOf(e) > -1, name = t("rs_" + e);
    return '<button type="button" class="rs-kg'+(an ? ' an' : '')+'" data-rs="'+e+'" aria-pressed="'+an+'"><span class="rs-kugel">'+rsFigurSVG(e)+'<i class="rs-punkt"></i></span>'+
      '<span class="rs-name">'+esc(name).replace(/(.)(gelenk)$/, "$1&shy;$2")+'</span></button>'; }).join("")+'</div>';
}
/* Heute, ganz unten (Kevin 17.12., Entwurf „BLOC Rücksicht auf“, Vorschlag 1): einklappbare Karte. Zu: Titel und eine Zeile, was gerade geschont wird.
   Auf: große Figur, die Gelenke links und rechts mit Beschriftung zum Antippen (an = orange mit Höhenlinien-Ringen), darunter „Keine Sprünge“ als Schalter
   und „Auswahl zurücksetzen“. Auf/zu merkt sich settings.rsZu (Voreinstellung: zu). Antippen ändert nur die Karte, Heute wird nicht neu gezeichnet. */
/* Figur (Kevin 17.12.): dieselbe wie bei der Muskelgruppen-Auswahl (KK_ZONEN_G vorn, js/08-koerperkarte.js), 1,4-fach in die Bühne 360 × 300 gesetzt.
   Die Gelenke sitzen an den Fugen der Zonen; ändert sich die Muskelfigur, zieht diese mit. */
function rskX(x){ return 110 + 1.4*x; }
function rskY(y){ return 2 + 1.4*y; }
var RSK_GELENKE = [   // Reihenfolge wie im Text; p = linkes Gelenk (rechts gespiegelt), s = Seite der Beschriftung, y = ihre Höhe, k = Knick der Linie
  { e:"schulter", p:[rskX(19), rskY(41)], s:"left", y:42, k:112 }, { e:"ellbogen", p:[rskX(17.5), rskY(75)], s:"right", y:rskY(75) },
  { e:"handgelenk", p:[rskX(15.5), rskY(103)], s:"left", y:rskY(103) }, { e:"huefte", p:[rskX(42), rskY(97)], s:"right", y:rskY(118), k:218 },
  { e:"knie", p:[rskX(42.5), rskY(145)], s:"left", y:rskY(145) }, { e:"sprung", p:[rskX(43), rskY(190)], s:"right", y:rskY(184), k:212 }];
/* Rücken (Kevin 31.12.): rot in der Figur, aber keine Auswahl. Ein Tipp zeigt den Hinweis: bei akuten Rückenschmerzen gibt es bewusst keinen schonenden Ersatz.
   Darum weder in RUECKSICHT_IDS noch data-rs; nichts wird gespeichert oder getauscht. */
var RSK_RUECKEN_Y = 94;
function rskRueckenSVG(){
  return '<g class="rsk-ruecken" transform="translate(180 '+RSK_RUECKEN_Y+')"><path class="rsk-rflaeche" d="'+rskBlob(16, 1)+'"/><path class="rsk-rring" d="'+rskBlob(11, .4)+'"/><path class="rsk-rring rsk-rring2" d="'+rskBlob(16, 1)+'"/>'+
    '<circle class="rsk-rdot" r="5.5"/><circle class="rsk-hit" data-rskruecken r="18"/></g>';
}
function rskFigurHTML(){
  var z = KK_ZONEN_G.vorn, f = function(n){ return +n.toFixed(1); };
  return '<g class="rsk-fig rsk-kk"><circle cx="'+rskX(50)+'" cy="'+f(rskY(14))+'" r="14"/><rect x="'+rskX(45)+'" y="'+f(rskY(23))+'" width="14" height="11.2" rx="4.2"/>'+
    Object.keys(z).map(function(k){ return z[k].map(function(r){ return '<rect x="'+f(rskX(r[0]))+'" y="'+f(rskY(r[1]))+'" width="'+f(1.4*r[2])+'" height="'+f(1.4*r[3])+'" rx="'+f(1.4*r[4])+'"/>'; }).join(""); }).join("")+'</g>';
}
function rskBlob(r, s){   // unregelmäßige Höhenlinie um 0,0
  var d = "";
  for(var i = 0; i < 48; i++){ var a = i/48*2*Math.PI, q = r*(1 + .1*Math.sin(2*a + s) + .06*Math.sin(3*a + s*2)); d += (i ? "L" : "M")+(q*Math.cos(a)).toFixed(1)+" "+(q*Math.sin(a)).toFixed(1); }
  return d + "Z";
}
function rskListeText(a){ return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ")+t("rsUnd")+a[a.length-1]; }
function rskZusammenfassung(){
  var l = ruecksichtListe(), sp = l.indexOf("impact") > -1, a = RSK_GELENKE.filter(function(g){ return l.indexOf(g.e) > -1; }).map(function(g){ return t("rs_" + g.e); });
  return a.length ? t("rsSchont", { l:rskListeText(a) })+(sp ? ", "+t("rsOhneSprung") : "") : sp ? t("rsOhneSprungGross") : t("rsTippe");
}
function ruecksichtHeuteHTML(){
  var l = ruecksichtListe(), zu = state.db.settings.rsZu !== false;
  var linien = RSK_GELENKE.map(function(g, i){ var r = g.s === "right", x = r ? 360 - g.p[0] : g.p[0];
    return '<path class="rsk-lead" data-rskg="'+g.e+'" d="M'+x+' '+g.p[1]+(g.k ? 'L'+g.k+' '+g.y : '')+'L'+(r ? 320 : 40)+' '+g.y+'"/>'; }).join("")+'<path class="rsk-lead rsk-rlead" d="M180 '+RSK_RUECKEN_Y+'L40 '+RSK_RUECKEN_Y+'"/>';
  var gelenke = RSK_GELENKE.map(function(g, i){
    return '<g class="rsk-gl" data-rskg="'+g.e+'">'+[g.p[0], 360 - g.p[0]].map(function(x, k){
      return '<g transform="translate('+x+' '+g.p[1]+')"><path class="rsk-ring" d="'+rskBlob(11, i + k*2)+'"/><path class="rsk-ring rsk-ring2" d="'+rskBlob(16, i + k*2 + .5)+'"/>'+
        '<circle class="rsk-dot" r="5.5"/><circle class="rsk-hit" data-rsgl="'+g.e+'" r="15"/></g>'; }).join("")+'</g>'; }).join("");
  var figur = rskFigurHTML();
  var tags = RSK_GELENKE.map(function(g){ var an = l.indexOf(g.e) > -1;
    return '<button type="button" class="rsk-tag'+(an ? ' an' : '')+'" data-rs="'+g.e+'" aria-pressed="'+an+'" style="'+g.s+':0;top:'+(g.y/3).toFixed(2)+'%">'+esc(t("rs_" + g.e))+'</button>'; }).join("")+
    '<button type="button" class="rsk-tag rsk-rtag" data-rskruecken aria-expanded="false" aria-controls="rskRueckenText" style="left:0;top:'+(RSK_RUECKEN_Y/3).toFixed(2)+'%">'+esc(t("rs_ruecken"))+'<i aria-hidden="true">i</i></button>';
  var sp = l.indexOf("impact") > -1;
  return '<section class="rs-heute rsk'+(zu ? ' zu' : '')+'">'+
    '<div class="rsk-kopf"><button type="button" class="rsk-fold" data-rskfold aria-expanded="'+!zu+'" aria-controls="rskPanel"><span class="rsk-titel">'+esc(t("ruecksichtTitel"))+'</span>'+
      '<span class="rsk-sum" aria-live="polite">'+esc(rskZusammenfassung())+'</span></button>'+
      infoIHTML("rs-heute", t("ruecksichtSub"))+   /* Kevin 14.12.: enthält den Hinweis zu Verantwortung und ärztlicher Abklärung, darum bleibt das i dauerhaft */
      '<button type="button" class="rsk-chev" data-rskfold tabindex="-1" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg></button></div>'+
    '<div class="rsk-panel" id="rskPanel"><div class="rsk-stage"><svg viewBox="0 0 360 300" aria-hidden="true"><g>'+linien+'</g>'+figur+'<g>'+rskRueckenSVG()+gelenke+'</g></svg>'+tags+'</div>'+
      '<div class="rsk-rtext" id="rskRueckenText" role="note" hidden><b>'+esc(t("rsRueckenT"))+'</b><p>'+esc(t("rsRueckenText"))+'</p><p>'+esc(t("rsRueckenKein"))+'</p></div>'+
      '<button type="button" class="rsk-sprung'+(sp ? ' an' : '')+'" data-rs="impact" role="switch" aria-checked="'+sp+'"><span>'+esc(t("rs_impact"))+'</span><i></i></button>'+
      '<button type="button" class="rsk-reset" data-rskreset'+(l.length ? '' : ' hidden')+'>'+esc(t("rsReset"))+'</button></div></section>';
}
/* Klicks der Karte: Gelenk (Punkt oder Beschriftung) und „Keine Sprünge“ an/aus, zurücksetzen, auf-/zuklappen. Aktualisiert die Karte an Ort und Stelle. */
function ruecksichtKarteBinden(wurzel){
  var k = wurzel.querySelector(".rsk");
  if(!k) return;
  function zeichnen(){
    var l = ruecksichtListe();
    k.querySelectorAll("[data-rs]").forEach(function(b){ var an = l.indexOf(b.getAttribute("data-rs")) > -1; b.classList.toggle("an", an); b.setAttribute(b.getAttribute("role") === "switch" ? "aria-checked" : "aria-pressed", an ? "true" : "false"); });
    k.querySelectorAll("[data-rskg]").forEach(function(g){ g.classList.toggle("an", l.indexOf(g.getAttribute("data-rskg")) > -1); });
    k.querySelector(".rsk-sum").textContent = rskZusammenfassung();
    var r = k.querySelector("[data-rskreset]"); if(l.length) r.removeAttribute("hidden"); else r.setAttribute("hidden", "");
  }
  function umschalten(e){
    ruecksichtSetzen(e, ruecksichtListe().indexOf(e) < 0);
    zeichnen(); ruecksichtPlanFragen();
  }
  k.addEventListener("click", function(ev){
    var z = ev.target.closest("[data-rs], [data-rsgl], [data-rskreset], [data-rskfold], [data-rskruecken]");
    if(!z || !k.contains(z)) return;
    if(z.hasAttribute("data-rskruecken")){   // nur ein Hinweis, keine Auswahl
      var rt = k.querySelector(".rsk-rtext"), auf = rt.hidden;
      rt.hidden = !auf; k.querySelector(".rsk-rtag").setAttribute("aria-expanded", String(auf));
      if(auf) rt.scrollIntoView({ block:"center", behavior:window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return;
    }
    if(z.hasAttribute("data-rskfold")){
      var zu = !k.classList.contains("zu");
      k.classList.toggle("zu", zu); state.db.settings.rsZu = zu; save();
      k.querySelector(".rsk-fold").setAttribute("aria-expanded", String(!zu));
      return;
    }
    if(z.hasAttribute("data-rskreset")){
      state.db.settings.ruecksicht = []; save();
      ruecksichtPlaeneAnpassen();
      zeichnen(); ruecksichtPlanFragen(); return;
    }
    umschalten(z.getAttribute("data-rs") || z.getAttribute("data-rsgl"));
  });
  zeichnen();
}
function ruecksichtText(){ var l = ruecksichtListe(); return l.length ? t("ruecksichtKurz", { l:l.map(function(e){ return t("rs_" + e); }).join(", ") }) : ""; }
/* Test 9 U4a (Fachregel): bei Kraft/Muskelaufbau kein springender Rumpf (Plank Jacks, Mountain Climber) auf Krafttagen, sondern ruhige Rumpfübungen */
var PA_RUECKEN_DREH = /lunge-with-rotation|push-up-rotation|high-plank-thoracic-rotation|seated-trunk-rotation|rotational|shadow-box/;
var PA_KRAFT_RUHIG = /(^|-)jacks?($|-)|mountain-climb|climbers?($|-)|plank-jump|plank-hop/;
/* Hochleistungs-Fertigkeiten kommen in automatischen Plänen nie vor */
var PA_NIE = /planche|front-lever|back-lever|human-flag|one-arm|muscle-up|skin-the-cat|dragon-flag|handstand-push|ring-muscle|iron-cross/;
/* Fachliche Prüfung 2026-11-12: Spezialstangen (Trap-Bar u. a.) nicht in automatische Pläne - wer „Langhantel“ wählt, hat eine gerade Stange;
   Power-/Box-Übungen wie der drehende Aufwärtshaken nicht in Muskelaufbau- und Kraftpläne; Trage- und Halteübungen laufen nach Zeit statt Wiederholungen */
var PA_SPEZIAL = /trap-bar|hex-bar|safety-bar|swiss-bar|cambered|landmine|meadows-row|jammer|deficit-deadlift|box-squat/;
var PA_POWER = /uppercut|punch|jab|hook-punch|boxing|shadow-box|judo-flip|rotational-overhead-press|woodchop|clean|snatch|jerk|thruster|(kettlebell|kb|db|dumbbell|russian|american|single-arm|one-arm)-swing/;
/* Test 17, G: olympische und Schlag-Übungen sowie Thruster nie im Kraft-BLOC, bei keinem Ziel (ACSM 2026: Schnellkraft mit höchstens 24 Wdh. gesamt); im Cardio-Zirkel bleiben sie möglich */
/* Test 27, G9 (Fachregel): Technik- und Stabilitätsübungen – das Limit ist die Technik, nicht der Muskel; nicht als Muskel-/Kraftübung, nie für Einsteiger und ab 65 */
var PA_TECHNIK = /^(turkish-get-up|kb-half-turkish-get-up|kb-windmill|kb-figure-8|kb-halo|kb-bottoms-up-press|kb-overhead-squat|kb-sumo-high-pull)$/;
var PA_KRAFT_NIE = /uppercut|punch|(^|-)jab(-|$)|boxing|shadow-box|judo-flip|rotational-overhead-press|(^|-)cleans?(-|$)|snatch|jerk|thruster/;
var PA_ZEIT = HALTE_UEBUNG;   // eine Liste für Pläne und eigene BLOCs (js/07-studio.js)
var PA_ZEIT_SEK = 35, PA_ZEIT_SEK_JE = { "superman-hold":30, "single-leg-stand":20 };   // Startzeit; Rückenhalten für Einsteiger kürzer
/* Echte Zugübung (Rudern, Latzug, Klimmzug) - nicht Tragen, aufrechtes Rudern oder Rückenstrecker */
var PA_ZUG = /(^|-)rows?(-|$)|pull-?downs?(-|$)|chin-ups?|pull-ups?|^towel-prone-pull$/, PA_ZUG_NICHT = /upright|stretch|scapular|pull-apart|rear-delt|biceps|twist|renegade|weighted-pull/;
function paIstZug(ex){ return !!ex && PA_ZUG.test(ex.id) && !PA_ZUG_NICHT.test(ex.id) && !PA_ZEIT.test(ex.id); }
var PA_DRUCK_OHNE_ZUG = 3;
/* Fachliche Prüfung Test 4: Rollen je Übung (Haupt = die ersten zwei Mehrgelenkübungen des Tages, Neben = weitere Mehrgelenkübungen, Isolation/Rumpf = der Rest)
   mit eigenen Wiederholungen; die Satzzahl ist an die Trainingsdauer gekoppelt. Bei „Knie“ bevorzugte, knieschonende Bein-/Hüftübungen. */
var PA_SAETZE_MAX = { 20:8, 30:12, 45:16, 60:20 };
var PA_KNIE_GUT = { "glute-bridge":1, "hip-thrust":1, "romanian-deadlift":1, "leg-press":1, "lying-leg-curl":1, "bird-dog":1 };
var PA_MASCHINE_GRUND = { "leg-press":1, "chest-press-machine":1, "shoulder-press-machine":1, "lat-pulldown":1, "row-machine":1, "cable-row":1 };   // leicht zu lernen (Stufe 1), aber auch für Geübte Grundübungen
var PA_RUMPF_GUT = { "dead-bug":1, "bird-dog":1, "plank":1, "side-plank":1, "pallof-press":1 };   // Rumpf für Einsteiger
var PA_KNIE_WARM = ["glute-bridge", "bird-dog", "cat-cow"];
function paMehrgelenk(ex){ var v = mgVerteilung(ex, true); return Object.keys(v).filter(function(k){ return v[k] >= 0.25; }).length >= 2; }   // ohne Rudermöglichkeit höchstens so viele Druckübungen je Woche
var PA_RUECKEN_ERSATZ = ["superman-hold", "reverse-snow-angels", "prone-y-raise"];   // oberer Rücken ohne Geräte, wenn kein Rudern möglich ist
function paZiehtEx(ex){ return !!ex && (paIstZug(ex) || (exProfile(ex).pattern === "pull" && !PA_ZEIT.test(ex.id) && !/upright/.test(ex.id))); }   // zählt als Ziehen (Wochenbilanz)
function paDrueckt(ex){ return !!ex && exProfile(ex).pattern === "push"; }
/* Echte Druck-Hauptübung (Test 7 S3): Mehrgelenk und keine Fliegende/Isolation - Butterfly, Seitheben, Trizeps-Übungen zählen nicht */
var PA_DRUCK_ISO = /fly|butterfly|raise|pec-deck|crossover|pullover|kickback|extension|pushdown|skull|curl|shrug|pallof|rotation|stretch|walk|hold|carry|get-up|crawl|plank|lift$/;
var PA_VARIANTE = /close-grip|narrow|diamond|single-leg|one-leg|one-arm|bulgarian|goblet|sissy|pistol/;   // Varianten stehen hinter der Grundübung
function paDruckHaupt(ex){ return paDrueckt(ex) && paMehrgelenk(ex) && !PA_DRUCK_ISO.test(ex.id) && /brust|schulter/.test(paTopGruppe(ex)); }   // Beinpresse ist „Drücken“, aber nicht für den Oberkörper
/* Test 7 (Fachregel): höchstens eine Isolationsübung je Muskel und Tag. Gezählt wird der erste Hauptmuskel (EX_MUSCLES); seitliche, hintere und vordere Schulter
   sowie Bizeps und Trizeps zählen getrennt. Rumpf und Bauch sind ausgenommen. Mehr Volumen kommt über Sätze oder Mehrgelenkübungen, nicht über eine zweite Isolation. */
var PA_ISO_NAME = /fly|raise|curl|kickback|pushdown|skull|pullover|crossover|pec-deck|shrug|abductor|adductor|calf|leg-extension|triceps-extension|overhead-cable-triceps|triceps-machine/;   // eingelenkig, auch wenn die Daten zwei Gruppen nennen (Reverse Fly: Schulter + Rücken)
function paIsoMuskel(ex){
  if(!ex || (paMehrgelenk(ex) && !PA_ISO_NAME.test(ex.id))) return "";
  var m = String(((EX_MUSCLES[ex.id] || [])[0] || "").split(",")[0]).toLowerCase();
  var l = [[/hintere schulter/, "s-hinten"], [/seitliche schulter/, "s-seite"], [/vordere schulter|^schultern/, "s-vorn"], [/brust/, "brust"], [/bizeps|oberarmmuskel/, "bizeps"], [/trizeps/, "trizeps"],
    [/oberschenkel vorn/, "quad"], [/oberschenkel hinten/, "hams"], [/seitliche[sr]? gesäß|abduktor/, "abd"], [/gesäß/, "po"], [/wade/, "waden"], [/adduktor/, "add"], [/unterarm/, "unterarm"], [/oberer trapez|nacken/, "nacken"],
    [/rücken|latissimus|trapez|rauten/, "ruecken"]];
  for(var i = 0; i < l.length; i++) if(l[i][0].test(m)) return l[i][1];
  return "";
}
/* Test 7 S2 (Fachregel): Kraft/Muskelaufbau ab „mittel“ mit Langhantel und ohne Rücken-/Knie-Einschränkung: je Unterkörpertag eine Hüftstreckung mit
   Langhantel als Hauptübung (RDL vor Hip Thrust vor Kreuzheben, Kreuzheben höchstens einmal pro Woche); einbeinige Varianten danach. Einsteiger nicht. */
var PA_LH_HUEFTE = ["barbell-rdl", "hip-thrust", "barbell-deadlift"];
function paLhHuefteRegel(a, sw, haupt){
  var ziel = haupt === "kraft" || haupt === "muskel" || a.ziele.indexOf("kraft") > -1 || a.ziele.indexOf("muskel") > -1;
  return ziel && (sw === "mittel" || sw === "schwer") && a.ausr.indexOf("lh") > -1 && a.niveau !== "gar" && a.einschr.indexOf("ruecken") < 0 && a.einschr.indexOf("knie") < 0;
}
/* Test 8 T1 (Fachregel): die Rolle kommt aus der Übung, nicht aus der Stelle im Tag.
   3 = Langhantel-Mehrgelenk, Klimmzug/Dip mit Gewicht · 2 = Kurzhantel-/Maschinen-Mehrgelenk (beidseitig) · 1 = Kabel, einarmig, einbeinig, Varianten (nur Neben) · 0 = Isolation/Rumpf */
var PA_NIE_HAUPT = /single-arm|one-arm|single-leg|one-leg|cable|band|landmine|windmill|renegade|high-pull|figure-8|lunge|step-up|split-squat|bulgarian|sissy|pistol|goblet|kettlebell|(^|-)kb-|plank|carry|walk/;
function paRang(ex){
  if(!ex || PA_ISO_NAME.test(ex.id) || !(paMehrgelenk(ex) || paMuster(ex.id)) || PA_RUMPF_GUT[ex.id] || /rumpf|bauch/.test(paTopGruppe(ex))) return 0;   // Rudern & Co. zählen als Mehrgelenk, auch wenn die Daten nur eine Gruppe nennen (Pendlay-Rudern)
  if(PA_NIE_HAUPT.test(ex.id) || PA_VARIANTE.test(ex.id)) return 1;
  if(exAusr(ex).indexOf("lh") > -1 || /^barbell-|^bench-press$|^deadlift$|pendlay|yates|^weighted-(pull|chin|dip)/.test(ex.id)) return 3;
  return 2;
}
/* Bewegungsmuster: paMuster steht jetzt in js/02-bibliothek.js (gemeinsam mit „Überrasch mich“); höchstens zwei Übungen je Muster und Tag (Test 8 T1) */
function paUnterMuster(ex){ return /^(huefte|knie)$/.test(paMuster(ex.id)); }   // Kreuzheben, Good Mornings, Kniebeugen: nie am Oberkörpertag (am Tag danach kommen oft die Beine)
function paZugVertikal(ex){ return /pull-?downs?|pull-ups?|chin-ups?|^towel-prone-pull$/.test(ex.id); }   // sonst horizontal (Rudern)
var PA_AUSNAHME = /forearm|elbow|incline-push|wall-push|knee-push|^plank$|^side-plank|copenhagen-plank|plank-hip-dips/;   // Handgelenk: Unterarm-Varianten (auch Plank, Seitstütz, Copenhagen) und leichtere Stützformen bleiben erlaubt
/* Slots je Einheit: Muskelgruppen in Reihenfolge der Wichtigkeit (große Übungen zuerst; Drücken und Ziehen wechseln sich ab) */
var PA_SLOTS = {
  gk:[["beine", "brust", "ruecken", "po", "bauch", "schulter", "arme", "rumpf"], ["po", "ruecken", "schulter", "beine", "brust", "rumpf", "bauch", "arme"], ["beine", "schulter", "brust", "ruecken", "rumpf", "po", "arme", "bauch"]],
  ok:[["brust", "ruecken", "schulter", "ruecken", "arme", "brust", "arme", "bauch"], ["ruecken", "brust", "schulter", "brust", "arme", "ruecken", "rumpf", "arme"]],
  uk:[["beine", "po", "beine", "bauch", "rumpf", "beine", "po", "bauch"], ["po", "beine", "beine", "rumpf", "bauch", "po", "beine", "rumpf"]]
};
/* Tagestypen je Hauptziel und Zahl der Trainingstage (1 bis 6) */
var PA_TAGE = {
  muskel:    [null, ["gk"], ["gk", "gk"], ["gk", "gk", "gk"], ["ok", "uk", "ok", "uk"], ["ok", "uk", "gk", "erh", "cardio"], ["ok", "uk", "gk", "ok", "uk", "erh"]],
  kraft:     [null, ["gk"], ["gk", "gk"], ["gk", "gk", "gk"], ["ok", "uk", "ok", "uk"], ["ok", "uk", "gk", "erh", "cardio"], ["ok", "uk", "gk", "ok", "uk", "erh"]],
  allgemein: [null, ["gk"], ["gk", "gk"], ["gk", "cardio", "gk"], ["gk", "cardio", "gk", "erh"], ["gk", "cardio", "gk", "cardio", "gk"], ["gk", "cardio", "gk", "cardio", "gk", "erh"]],
  abnehmen:  [null, ["gk"], ["gk", "cardio"], ["gk", "cardio", "gk"], ["gk", "cardio", "gk", "cardio"], ["gk", "cardio", "gk", "cardio", "gk"], ["gk", "cardio", "gk", "cardio", "gk", "erh"]],
  ausdauer:  [null, ["cardio"], ["cardio", "gk"], ["cardio", "gk", "cardio"], ["cardio", "gk", "cardio", "gk"], ["cardio", "gk", "cardio", "cardio", "gk"], ["cardio", "gk", "cardio", "gk", "cardio", "erh"]],
  beweglich: [null, ["mob"], ["mob", "gk"], ["mob", "gk", "mob"], ["mob", "gk", "mob", "gk"], ["mob", "gk", "mob", "gk", "mob"], ["mob", "gk", "mob", "gk", "mob", "erh"]]
};
/* Dehnregionen je Muskelgruppe (WS_REGION_VON in js/02-bibliothek.js) */
var PA_REGION = { brust:["brust", "schulter"], ruecken:["ruecken"], schulter:["schulter", "nacken"], arme:["arme"], bauch:["rumpf", "ruecken"], rumpf:["rumpf", "ruecken"], beine:["beine", "huefte"], po:["huefte", "beine"] };
/* Vorhandene Aufwärm- und Dehn-Workouts als Bausteine der TrainingsBLOCs */
var PA_LIB_WARM = { kraft:"warmup-kraft", cardio:"warmup-hiit", ganz:"warmup-ganz" };
var PA_LIB_DEHN = { gk:"stretch-full", ok:"stretch-post-upper", uk:"stretch-post-legs", cardio:"stretch-post-legs", run:"stretch-post-legs", rad:"stretch-post-legs", kurz:"stretch-quick", mob:["stretch-back-hips", "stretch-hips"], erh:"stretch-evening" };

/* ---------- Antworten ---------- */
var PA_ZIELE = ["muskel", "kraft", "abnehmen", "ausdauer", "allgemein", "beweglich"], PA_BEREICHE = ["workout", "run", "bike", "mobility"];
/* Vorbelegung aus dem Profil (Körperdaten): Ziel fit → allgemein, Niveau → Intensität (Einsteiger anfaenger, Fortgeschritten mittel, Erfahren schwer; „schwer“ nur, wenn die Aktivität es erlaubt, siehe paSauber) */
function paProfilVorgabe(){
  var s = state.db.settings, z = typeof profilZiel === "function" ? profilZiel() : "", n = s.niveau;
  return { ziele:z ? [z === "fit" ? "allgemein" : z] : [], schwer:n === "einsteiger" ? "anfaenger" : n === "fortgeschritten" ? "mittel" : n === "erfahren" ? (z === "muskel" ? "schwer" : "mittel") : "" };   // Erfahren: schwer nur bei Muskelaufbau, sonst mittel (Fachprüfung 2026-11-16)
}
function paStandard(){
  var pv = paProfilVorgabe(), rs = ruecksichtListe();   // B-10: Rücksicht aus dem Profil als Vorauswahl
  return { ziele:pv.ziele.slice(), ziel:pv.ziele[0] || "", fokus:[], niveau:"", schwer:pv.schwer, tage:[], dauer:0, train:[], ausr:[], zonen:[], bereiche:["workout"], laufen:"", mobility:"",
    einschr:rs.filter(function(e){ return e !== "impact"; }), impact:rs.indexOf("impact") > -1 ? "schonend" : "", sport:null, alter:"u50", wochen:6 };
}
function paSchwerErlaubt(a){ return a.niveau !== "gar" && a.niveau !== "unreg" && a.alter !== "65"; }   // „Schwer“ nur ab 1–2× pro Woche aktiv und nicht ab 65
function paSchwerStandard(a){ return a.niveau === "gar" ? "anfaenger" : a.niveau === "unreg" ? "leicht" : "mittel"; }   // Vorgabe aus dem Aktivitätsniveau
function paSauber(a){   // gespeicherte oder fremde Antworten auf gültige Werte bringen
  var s = paStandard(), ok = function(v, l){ return l.indexOf(v) > -1; };
  if(!a || typeof a !== "object") return s;
  var z = selArr(a.ziele).concat(a.ziel && !selArr(a.ziele).length ? [a.ziel] : []).filter(function(x, i, l){ return ok(x, PA_ZIELE) && l.indexOf(x) === i; });
  s.ziele = z; s.ziel = z[0] || "";
  var gr = MUSKEL_GRP.map(function(g){ return g.id; });
  var zo = selArr(a.zonen).length ? selArr(a.zonen) : [];
  if(!zo.length) selArr(a.fokus).filter(function(x){ return ok(x, gr); }).forEach(function(g){ (KK_GRUPPE_ZONEN[g] || []).forEach(function(z){ if(zo.indexOf(z) < 0) zo.push(z); }); });   // ältere Antworten: Gruppen
  s.zonen = kkNorm(zo);
  s.fokus = gr.filter(function(g){ return (KK_GRUPPE_ZONEN[g] || []).some(function(z){ return s.zonen.indexOf(z) > -1; }); });
  if(ok(a.niveau, ["gar", "unreg", "n12", "n3"])) s.niveau = a.niveau;
  if(ok(a.schwer, ["anfaenger", "leicht", "mittel", "schwer"])) s.schwer = a.schwer;
  s.tage = selArr(a.tage).map(Number).filter(function(d, i, l){ return d >= 0 && d <= 6 && l.indexOf(d) === i; }).sort(function(x, y){ return x - y; }).slice(0, 6);
  if(ok(+a.dauer, [20, 30, 45, 60])) s.dauer = +a.dauer;
  s.train = selArr(a.train).filter(function(x){ return ok(x, TRAIN_ARTEN); });
  if(!s.train.length && Array.isArray(a.ort)) s.train = a.ort.map(function(o){ return o === "studio" || o === "heim1" ? "studio" : o === "draussen" ? "cali" : "body"; }).filter(function(x, i, l){ return l.indexOf(x) === i; });   // ältere Antworten (Ort)
  s.ausr = selArr(a.ausr).filter(function(x){ return x !== "heim" && (ok(x, AUSR_IDS) || x === "keine"); });
  if(s.ausr.indexOf("keine") > -1) s.ausr = ["keine"];
  var b = selArr(a.bereiche).filter(function(x){ return ok(x, PA_BEREICHE); });
  if(!b.length && (a.ziel || a.ziele)) b = ["workout"].concat(a.laufen && a.laufen !== "kein" ? ["run"] : [], a.mobility === "tag" ? ["mobility"] : []);   // ältere Antworten
  s.bereiche = b.length ? b : ["workout"];
  s.einschr = selArr(a.einschr).filter(function(x){ return PA_AUS[x] && x !== "impact"; });
  if(ok(a.impact, ["gerne", "schonend"])) s.impact = a.impact;
  if(a.sport && typeof a.sport.name === "string" && a.sport.name.trim() && a.sport.tag >= 0 && a.sport.tag <= 6) s.sport = { name:a.sport.name.trim().slice(0, 24), tag:+a.sport.tag };
  if(ok(a.laufen, ["ein", "reg"])) s.laufen = a.laufen;
  if(s.bereiche.indexOf("run") > -1 && !s.laufen) s.laufen = "ein";
  if(ok(a.alter, ["u50", "50", "65"])) s.alter = a.alter;
  if(ok(+a.wochen, [4, 6, 8])) s.wochen = +a.wochen;
  if(s.schwer === "schwer" && !paSchwerErlaubt(s)) s.schwer = "mittel";
  return s;
}
function paVollstaendig(a){ return !!(a.ziele.length && a.niveau && a.schwer && a.tage.length && a.dauer && a.ausr.length && a.train.length && a.bereiche.length && a.impact); }

/* ---------- Auswahl der Übungen ---------- */
function paHash(s){ var x = 7; for(var i = 0; i < s.length; i++) x = (x*31 + s.charCodeAt(i)) % 99991; return x/99991; }
function paTopGruppe(ex){ var v = mgVerteilung(ex, true), b = "", m = 0; Object.keys(v).forEach(function(k){ if(v[k] > m){ m = v[k]; b = k; } }); return b; }
function paAusgeschlossen(ex, a){
  var id = ex.id, imp = a.impact === "schonend" || a.niveau === "gar" || a.alter === "65", l = [];
  if(imp) l.push(PA_AUS.impact);
  a.einschr.forEach(function(e){ if(PA_AUS[e]) l.push(PA_AUS[e]); });
  if(istSkill(id) || (PA_NIE.test(id) && !PA_HEIM_OK[id]) || PA_SPEZIAL.test(id)) return true;
  if(ex.main !== "stretch" && a.einschr.indexOf("ruecken") > -1 && PA_RUECKEN_DREH.test(id)) return true;   // Test 16, J: vorsichtige Vorauswahl, kein Verbot von Rotation
  if(a.alter === "65" && id === "lunge-with-rotation") return true;
  if(a.einschr.indexOf("knie") > -1 && /squat/.test(id) && !/chair|box|bench/.test(id)) return true;   // Prüfliste Knie (Kevin 14.12.): Kniebeugen nur als Option (Hinweis info7), nicht automatisch im Plan
  if(PA_POWER.test(id) && a.ziele.some(function(z){ return z === "muskel" || z === "kraft"; })) return true;
  if(PA_TECHNIK.test(id) && (a.niveau === "gar" || a.alter === "65" || a.ziele.some(function(z){ return z === "muskel" || z === "kraft"; }))) return true;
  return l.some(function(re){ return re.test(id) && !(re !== PA_AUS.impact && PA_AUSNAHME.test(id) && re === PA_AUS.handgelenk); });
}
/* Passt die Übung zu Geräten und Trainingsart? Nur was man ausführen kann: Geräte-Übungen brauchen ein gewähltes Gerät (Fitnessstudio-Maschinen ein Studio-Gerät),
   Körpergewicht geht immer, Stangenübungen nur mit Calisthenic-Park, Geräteübungen nur mit Fitnessstudio */
var PA_HEIM_OK = { "backpack-one-arm-row":1, "towel-prone-pull":1, "backpack-row":1 };   // alle anderen Übungen mit Handtuch oder Rucksack nur, wenn man „Zuhause“ selbst wählt (Kevin 25.12.)
/* „Zuhause“ gehört nur zu Körpergewicht (Kevin 25.12.): im Park gibt es Stangen, im Studio Geräte zum Ziehen (nur Springseil oder Kettlebell reichen dafür nicht) */
function paHeimOk(ex, a, gear){ return !!PA_HEIM_OK[ex.id] && a.train.indexOf("cali") < 0 && (a.train.indexOf("studio") < 0 || !gear.some(function(x){ return x !== "rope" && x !== "kb"; })); }
function paGeraetOk(ex, a){
  var art = exTrainArt(ex), arten = exTrainArten(ex), gear = a.ausr.filter(function(x){ return x !== "keine"; });
  if(art !== "body" && !arten.some(function(x){ return a.train.indexOf(x) > -1; })) return false;
  var g = exAusr(ex).filter(function(x){ return x !== "heim" || !paHeimOk(ex, a, gear); });   // „Zuhause“ fragt der Assistent nicht ab: nur die drei Zugübungen kommen trotzdem vor, ohne Geräte sind es die einzigen
  if(g.length && !g.some(function(x){ return gear.indexOf(x) > -1; })) return false;
  /* Test 13, C: Übungen, die zusätzlich eine Stange oder einen Barren brauchen (Klimmzug mit Bandhilfe), nur mit Calisthenic-Park oder im Studio */
  if(ex.equip.some(function(q){ return q === "bar" || q === "dip"; }) && ex.equip.indexOf("none") < 0 && ex.equip.indexOf("gym") < 0 && a.train.indexOf("cali") < 0) return false;
  if(ex.equip.indexOf("gym") > -1 && !gear.some(function(x){ return ["smith", "kabel", "lh", "maschine"].indexOf(x) > -1; })) return false;   // Studio-Übungen (Bank, Rack, Maschine) nur mit einem Studio-Gerät
  return true;
}
function paSchwerLevel(a){ return a.schwer || paSchwerStandard(a); }
/* Test 16, I: sanfter Ausdauertag bei „gar nicht aktiv“, 65+ oder „gelenkschonend“: kein Abdruck, keine Stufe, nur Level 1; der Zirkel wird aus vorhandenen ruhigen Übungen ergänzt */
var PA_SANFT_RAUS = /push-off|box-step|stair/, PA_SANFT_ZIRKEL = ["chair-squat", "wall-push-up", "glute-bridge", "bird-dog", "dead-bug", "reverse-snow-angels", "prone-y-raise", "air-squats"];
function paSanft(a){ return a.niveau === "gar" || a.alter === "65" || a.impact === "schonend"; }
/* Test 16, K: Einstieg höchstens auf den ersten zwei Stufen einer Kette (Band-Ketten zählen nicht); Spezialvarianten erst über den Varianten-Vorschlag */
var PA_SPEZIAL_START = /hindu|pistol|bear-crawl|hand-release/, paKettenPosCache = null;
function paKettenPos(id){
  if(!paKettenPosCache){
    paKettenPosCache = {};
    LZ_KETTEN.forEach(function(k){
      if(k.some(function(x){ var e = findExercise(x); return e && e.equip.indexOf("band") > -1; })) return;
      k.forEach(function(x, i){ if(paKettenPosCache[x] === undefined || i < paKettenPosCache[x]) paKettenPosCache[x] = i; });
    });
  }
  return paKettenPosCache[id] || 0;
}
/* Test 16, H: gespeicherte Antworten des Plans, zu dem die Übung gehört, und ob eine nächste Stufe dazu passt */
function paAntwortenFuer(id){
  var l = stPlaene().filter(function(p){ return p.gen && (p.ids || []).indexOf(id) > -1; });
  for(var i = l.length - 1; i >= 0; i--){ var q = paGruppe(l[i].gen).filter(function(p){ return p.assi; })[0]; if(q) return paSauber(q.assi); }
  return null;
}
function paStufeOk(nid, a){
  var ex = findExercise(nid); if(!ex) return false;
  var einsteiger = a ? a.niveau === "gar" || a.niveau === "unreg" || a.alter === "65" || paSchwerLevel(a) === "anfaenger" : trainerNiveau() === "einsteiger";
  if(einsteiger && (ex.level > 2 || nid === "copenhagen-plank")) return false;
  return !a || (!paAusgeschlossen(ex, a) && paGeraetOk(ex, a));
}
/* Pool je Muskelgruppe für Kraft-Slots (ohne Cardio und Dehnen), je Cardio-Pool und Stretch-Pool */
function paPools(a){
  var sw = paSchwerLevel(a), nurLeicht = a.niveau === "gar" || a.alter === "65" || sw === "anfaenger";
  var kraft = {}, cardio = [], dehnen = [], sanft = paSanft(a), kStart = a.niveau === "gar" || a.niveau === "unreg" || a.niveau === "n12";
  EXERCISES.forEach(function(ex){
    if(ex.custom) return;
    if(ex.main === "stretch"){ if(!paAusgeschlossen(ex, a) && paGeraetOk(ex, a)) dehnen.push(ex); return; }
    if(!fuerBau(ex) || paAusgeschlossen(ex, a) || !paGeraetOk(ex, a)) return;
    if(nurLeicht && ex.level > 2) return;
    if(ex.main === "ausdauer" && sanft && (ex.level > 1 || PA_SANFT_RAUS.test(ex.id))) return;
    if(ex.main !== "ausdauer" && kStart && (PA_SPEZIAL_START.test(ex.id) || paKettenPos(ex.id) > 1)) return;
    if(ex.main !== "ausdauer" && PA_KRAFT_NIE.test(ex.id)) return;   // Test 17, G
    var lv = PA_MASCHINE_GRUND[ex.id] && sw !== "anfaenger" && sw !== "leicht" ? 2 : ex.level || 2, art = exTrainArt(ex);
    var sc = (sw === "anfaenger" ? (lv === 1 ? 3 : lv === 2 ? -1 : -5) : sw === "leicht" ? (lv === 1 ? 3 : lv === 2 ? 1 : -4) : sw === "mittel" ? (lv === 2 ? 3 : lv === 1 ? 2 : 0) : (lv === 3 ? 3 : lv === 2 ? 2 : 0));
    sc += paGrundUebung(ex) + paArtBonus(ex, art, a);
    if(a.niveau === "gar" && lv === 1) sc += 1.5;
    if(a.alter === "65" && (ex.id === "reverse-lunges" || ex.id === "chair-squat")) sc += 2;   // Test 16, J
    if(a.einschr.indexOf("knie") > -1 && PA_KNIE_GUT[ex.id]) sc += 3;
    var anf = nurLeicht || a.ziele.indexOf("allgemein") > -1;
    if(anf && /side-bend|kickback/.test(ex.id)) return;   // Seitbeugen und Kickback nicht für Einsteiger / „Allgemein fit“ (fachliche Prüfung Test 5)
    if(a.ziel === "ausdauer" && /side-bend/.test(ex.id)) sc -= 4;   // Test 17, G: Seitbeugen nur, wenn nichts Besseres für den Rumpf da ist
    if((anf || a.ziel === "ausdauer") && PA_RUMPF_GUT[ex.id]) sc += 3;   // knieschonende Bein-/Hüft-Grundübungen bevorzugen
    if(ex.main !== "ausdauer" && (a.ziele.indexOf("muskel") > -1 || a.ziele.indexOf("kraft") > -1) && (PA_AUS.impact.test(ex.id) || PA_KRAFT_RUHIG.test(ex.id) || /overhead-squat/.test(ex.id))) return;
    var o = { ex:ex, sc:sc };
    if(ex.main === "ausdauer") cardio.push(o); else { var g = paTopGruppe(ex); if(g) (kraft[g] = kraft[g] || []).push(o); }
  });
  if(sanft) PA_SANFT_ZIRKEL.forEach(function(id){
    var ex = findExercise(id);
    if(ex && !paAusgeschlossen(ex, a) && paGeraetOk(ex, a) && !(a.einschr.indexOf("knie") > -1 && /squat/.test(id))) cardio.push({ ex:ex, sc:2 });
  });
  return { kraft:kraft, cardio:cardio, dehnen:dehnen };
}
/* Gewählte Trainingsart und Geräte werden bevorzugt: Calisthenic-Park (Stange, Barren) deutlich, Fitnessstudio-Geräte, ausdrücklich gewählte Geräte */
function paArtBonus(ex, art, a){
  var sc = 0;
  if(a.train.indexOf("cali") > -1 && art === "cali") sc += a.train.length === 1 ? 3 : 2;
  if(a.train.indexOf("studio") > -1 && art === "studio") sc += 1.5;
  if(a.train.indexOf("body") > -1 && art === "body") sc += a.train.length === 1 ? 1.5 : 0.8;
  if(a.train.indexOf("body") < 0 && art === "body") sc -= 1;
  if(exAusr(ex).some(function(g){ return a.ausr.indexOf(g) > -1; })) sc += 2;
  var gerät = ex.equip.some(function(q){ return q === "gym" || q === "db" || q === "bar" || q === "dip"; }); if(gerät && art !== "body") sc += 0.5;
  if(ex.equip.indexOf("band") > -1) sc -= 0.8;
  return sc;
}
/* Mehrgelenkübungen (mehrere Muskelgruppen, mit Hilfsmuskeln) vor Isolationsübungen */
function paGrundUebung(ex){
  var v = mgVerteilung(ex, true), n = Object.keys(v).filter(function(k){ return v[k] >= 0.25; }).length, sek = (EX_MUSCLES[ex.id] || [])[1] ? 0.8 : 0;
  return Math.min(3, Math.max(0, n - 1)*1.2 + sek);
}
function paWaehle(liste, benutzt, seed, plan){
  var best = null, iso = benutzt.__iso;   // __iso: am Tag schon belegte Isolations-Muskeln
  (liste || []).forEach(function(o){
    if(benutzt[o.ex.id]) return;
    if(iso){ var mu = paIsoMuskel(o.ex); if(mu && iso[mu]) return; }
    var sc = o.sc + paHash(o.ex.id + seed)*0.9 - (plan[o.ex.id] ? 2 : 0);
    if(!best || sc > best.sc) best = { ex:o.ex, sc:sc };
  });
  return best ? best.ex : null;
}
/* Aufwärmen aus dem passenden Aufwärm-Workout, ohne Ausgeschlossenes (z. B. Sprünge bei gelenkschonend) */
function paAufwaermen(a, n, typ){
  var wid = typ === "cardio" ? PA_LIB_WARM.cardio : (a.ziel === "muskel" || a.ziel === "kraft" ? PA_LIB_WARM.kraft : PA_LIB_WARM.ganz), lw = findLibWorkout(wid);
  var knie = a.einschr.indexOf("knie") > -1;
  var l = (lw ? lw.exercises : AUFWAERM_UEBUNGEN).map(function(id){ return findExercise(id); }).filter(function(ex){ return ex && ex.main !== "stretch" && !paAusgeschlossen(ex, a) && !(knie && /squat/.test(ex.id)); });
  if(knie) PA_KNIE_WARM.forEach(function(id){ var ex = findExercise(id); if(ex && l.indexOf(ex) < 0 && !paAusgeschlossen(ex, a)) l.push(ex); });   // Knie: Kniebeuge im Aufwärmen ersetzt
  return l.slice(0, n).map(function(ex){ return ex.id; });
}
function paDehnen(pools, gruppen, n, seed, benutzt){
  var regionen = {}; gruppen.forEach(function(g){ (PA_REGION[g] || []).forEach(function(r){ regionen[r] = 1; }); });
  var l = pools.dehnen.filter(function(ex){ var r = WS_REGION_VON[ex.id] || []; return r.some(function(x){ return regionen[x]; }); });
  if(l.length < n) l = pools.dehnen.slice();
  l.sort(function(x, y){ return paHash(x.id + seed) - paHash(y.id + seed); });
  var out = []; l.forEach(function(ex){ if(out.length < n && !benutzt[ex.id]) out.push(ex.id); });
  return out;
}
/* Eingeschränkte Pläne (Einschränkungen, gelenkschonend, Neustart, 65+) bekommen eigene, gefilterte Aufwärm- und Dehn-BLOCs statt der fertigen Workouts */
function paGefiltert(a){ return a.einschr.length > 0 || a.impact === "schonend" || a.niveau === "gar" || a.alter === "65" || a.train.indexOf("studio") < 0 && false; }
function paLibRef(id){ return findLibWorkout(id) ? "lib:" + id : null; }

/* ---------- Plan erzeugen ---------- */
/* gibt { name, tage:[{ tag, typ, name, teile:[{ lib } | { bloc:{ name, ids, std, modus, cardio, ziele } } | { run }] }], sport, info, ... } zurück; legt noch nichts an */
function paErzeuge(a0){
  var a = paSauber(a0), sw = paSchwerLevel(a), haupt = a.ziel || "allgemein", r = (PA_REGELN[haupt] || PA_REGELN.allgemein)[sw];
  var hatW = a.bereiche.indexOf("workout") > -1, hatLauf = a.bereiche.indexOf("run") > -1, hatBike = a.bereiche.indexOf("bike") > -1, hatRun = hatLauf || hatBike, hatMob = a.bereiche.indexOf("mobility") > -1;
  var saetze = r[0], wdh = r[1], pause = r[2];
  if(a.niveau === "gar"){ saetze = Math.min(saetze, 2); pause += 15; }
  if(a.alter === "65"){ wdh = Math.max(wdh + 2, 10); pause += 15; } else if(a.alter === "50"){ wdh = Math.max(wdh, 8); pause += 10; }
  if(a.dauer <= 20) saetze = Math.max(2, saetze - 1);
  var days = a.tage.slice(), nTage = Math.max(1, Math.min(6, days.length)), pools = paPools(a), seedBase = haupt + sw + a.dauer + days.join("") + a.train.join("");
  var typen = ((PA_TAGE[haupt] || PA_TAGE.allgemein)[nTage] || ["gk"]).slice();
  var weitere = a.ziele.slice(1);
  /* weitere Ziele: Ausdauer/Abnehmen brauchen mindestens einen Cardio-Tag, Beweglichkeit einen Mobility-Teil */
  if((weitere.indexOf("ausdauer") > -1 || weitere.indexOf("abnehmen") > -1) && typen.indexOf("cardio") < 0 && nTage >= 2 && (hatRun || hatW)){
    for(var q = typen.length - 1; q >= 0; q--) if(typen[q] === "gk" || typen[q] === "erh"){ typen[q] = "cardio"; break; }
  }
  /* Bereiche: Cardio-Tage werden Run und/oder ein Cardio-Zirkel (Workout); ohne Workout werden Krafttage zu Run; ohne Mobility entfällt die aktive Erholung */
  var optC = []; if(hatRun) optC.push("run"); if(hatW) optC.push("cardio");
  var nC = 0, nRun = 0;
  typen = typen.map(function(t0){
    if(t0 === "cardio" || ((t0 === "gk" || t0 === "ok" || t0 === "uk") && !hatW)){
      if(!optC.length) return hatMob ? "mob" : hatW ? "gk" : "mob";
      var o = optC[nC % optC.length]; nC++;
      if(o === "run"){ if(nRun >= 3){ return hatW ? "cardio" : "mob"; } nRun++; }
      return o;
    }
    if(t0 === "erh" && !hatMob) return optC.length ? optC[(nC++) % optC.length] === "run" && nRun < 3 ? (nRun++, "run") : (hatW ? "cardio" : "mob") : (hatW ? "gk" : "mob");
    return t0;
  });
  /* Anderer Sport zählt als Belastung: am Tag davor, am Sporttag und am Tag danach keine Beine; zwei Tage danach kein reiner Unterkörpertag. Bei Klettern, Kampfsport oder Schwimmen
     schonen die Tage rundherum stattdessen Zug und Schulter. */
  if(a.sport){
    var oberSport = /klettern|boulder|kampf|box|judo|karate|ringen|schwimm/i.test(a.sport.name);
    days.forEach(function(d, i){
      var nah = d === a.sport.tag || (a.sport.tag + 1) % 7 === d || (a.sport.tag + 6) % 7 === d;
      if(nah){
        if(oberSport){ if(typen[i] === "ok" || typen[i] === "gk") typen[i] = "uk"; }
        else if(typen[i] === "uk" || typen[i] === "gk") typen[i] = hatW ? "ok" : "mob"; else if(typen[i] === "cardio" || typen[i] === "run") typen[i] = "erh";
      } else if((a.sport.tag + 2) % 7 === d && typen[i] === "uk" && !oberSport) typen[i] = "gk";   // nach intensivem Spiel sind die Beine nach 48 bis 72 Stunden noch nicht erholt (Silva 2018)
    });
  }
  /* Run gewünscht, aber kein Lauftag im Plan: ein Tag (nicht rund um den Sport) wird Lauftag */
  if(hatRun && typen.indexOf("run") < 0){
    var frei = function(i){ return !a.sport || (days[i] !== a.sport.tag && days[i] !== (a.sport.tag + 1) % 7 && days[i] !== (a.sport.tag + 6) % 7); }, wahl2 = -1;
    ["erh", "cardio", "gk", "uk", "mob"].forEach(function(t0){ for(var i = typen.length - 1; i >= 0; i--) if(wahl2 < 0 && typen[i] === t0 && frei(i)) wahl2 = i; });
    if(wahl2 >= 0) typen[wahl2] = "run";
  }
  /* Test 13, F (Fachprüfung, Praxiswerte): zwei Läufe nur für regelmäßig Laufende mit Ziel Ausdauer: bei Ausdauer als erstem Ziel ab 4 Tagen, sonst ab 5 Tagen (mindestens 2 bzw. 3 Krafttage bleiben).
     Muskelaufbau als erstes Ziel bei 4 Tagen: 3 Kraft, 1 Lauf. Der zweite Lauf liegt möglichst nicht direkt neben dem ersten. */
  var laufRegel = hatLauf && a.laufen === "reg" && (a.niveau === "n12" || a.niveau === "n3") && a.ziele.indexOf("ausdauer") > -1;
  if(laufRegel && hatW && (nTage >= 5 || (haupt === "ausdauer" && nTage >= 4)) && typen.filter(function(x){ return x === "run"; }).length === 1){
    var minKraft = nTage >= 5 ? 3 : 2, istKraft = function(x){ return x === "gk" || x === "ok" || x === "uk"; }, run1 = days[typen.indexOf("run")], best2 = -1, wert2 = -99;
    typen.forEach(function(x, i){
      if(x === "run" || (a.sport && (days[i] === a.sport.tag || days[i] === (a.sport.tag + 1) % 7 || days[i] === (a.sport.tag + 6) % 7))) return;
      if(istKraft(x) && typen.filter(istKraft).length <= minKraft) return;
      var ab = Math.min((days[i] - run1 + 7) % 7, (run1 - days[i] + 7) % 7), w2 = (istKraft(x) ? 0 : 4) + (ab >= 2 ? 2 : 0) + (x === "uk" ? -1 : 0);
      if(w2 > wert2){ wert2 = w2; best2 = i; }
    });
    if(best2 >= 0) typen[best2] = "run";
  }
  /* Bike (2026-11-29, Praxis): die Ausdauertage werden Fahrten; mit Run zusammen im Wechsel, bei nur einem Ausdauertag möglichst ein zweiter (Erholung, Zirkel, Mobility, sonst ein Krafttag, wenn drei bleiben) */
  if(hatBike){
    var slots = []; typen.forEach(function(x, i){ if(x === "run") slots.push(i); });
    if(!hatLauf) slots.forEach(function(i){ typen[i] = "rad"; });
    else if(slots.length > 1) slots.forEach(function(i, k){ if(k % 2 === 1) typen[i] = "rad"; });
    else if(slots.length === 1){
      var nahSport = function(i){ return a.sport && (days[i] === a.sport.tag || days[i] === (a.sport.tag + 1) % 7 || days[i] === (a.sport.tag + 6) % 7); }, krN = typen.filter(function(x){ return x === "gk" || x === "ok" || x === "uk"; }).length, bi = -1;
      ["erh", "cardio", "mob"].concat(krN > 3 ? ["gk", "uk"] : []).forEach(function(t0){ for(var i = typen.length - 1; i >= 0; i--) if(bi < 0 && typen[i] === t0 && !nahSport(i)) bi = i; });
      if(bi > -1) typen[bi] = "rad";
    }
  }
  var nLauf = typen.filter(function(x){ return x === "run"; }).length;
  var laufKm = hatLauf && a.laufen === "reg" ? (a.niveau === "n3" ? (haupt === "ausdauer" || nLauf < 2 ? 5 : 4) : a.niveau === "n12" ? (haupt === "ausdauer" || nLauf < 2 ? 4 : 3) : a.niveau === "unreg" ? 3 : 0) : 0;
  var warmN = a.dauer <= 20 ? 2 : 3, dehnN = a.dauer >= 45 ? 4 : 3;   // Dehnen hängt nicht an den Trainingstagen: wer will, ergänzt es im TrainingsBLOC von Hand
  var nMain = (a.dauer <= 20 ? 4 : a.dauer <= 30 ? 5 : a.dauer <= 45 ? 7 : 9) - (pause >= 120 ? 1 : 0) - ((sw === "leicht" || sw === "anfaenger") && a.dauer >= 60 ? 1 : 0);   // Übungen je Einheit (ohne Aufwärmen und Dehnen)
  var planBenutzt = {}, zaehl = { gk:0, ok:0, uk:0 }, tageSpecs = [], ziele = {}, eigen = paGefiltert(a), fokusGr = a.fokus.filter(function(f){ return f !== "ausgew"; });
  function warmTeil(typ, seed){
    var ref = !eigen && paLibRef(typ === "cardio" ? PA_LIB_WARM.cardio : (haupt === "muskel" || haupt === "kraft" ? PA_LIB_WARM.kraft : PA_LIB_WARM.ganz));
    if(ref) return { lib:ref };
    var ids = paAufwaermen(a, warmN, typ === "cardio" ? "cardio" : "kraft"); if(!ids.length) return null;
    var m = {}; ids.forEach(function(id){ m[id] = "timer"; });
    return { bloc:{ name:pt("aufwaermen"), nameRez:{ k:"aufwaermen" }, ids:ids, std:"timer", modus:m, warm:true } };
  }
  function dehnTeil(typ, gruppen, seed, idx){
    var lib = PA_LIB_DEHN[a.dauer <= 20 && (typ === "gk" || typ === "ok" || typ === "uk") ? "kurz" : typ];
    if(Array.isArray(lib)) lib = lib[idx % lib.length];
    var ref = !eigen && lib && paLibRef(lib);
    if(ref) return { lib:ref };
    var ids = paDehnen(pools, gruppen.length ? gruppen : ["brust", "ruecken", "beine", "po"], typ === "mob" ? 8 : dehnN, seed, {}); if(!ids.length) return null;
    var m = {}; ids.forEach(function(id){ m[id] = "timer"; });
    return { bloc:{ name:pt("dehnen"), nameRez:{ k:"dehnen" }, ids:ids, std:"timer", modus:m, dehn:true } };
  }
  var sanftCardio = 0, mobIdx = 0, cardioIdx = 0, ohneZug = false, lhKreuzheben = false, nBank = 0, kraftZiel = haupt === "kraft" || a.ziele.indexOf("kraft") > -1;
  /* Sätze, Wiederholungen, Pause je Rolle (auch für Übungen, die der Wochenausgleich später austauscht) */
  function paZielFuer(r, ex){
    if(haupt === "ausdauer"){
      var q = PA_AUSDAUER[hatLauf ? "lauf" : "plain"][sw][r], s1 = q[0], w1 = q[1], p1 = q[2];
      if(r !== "iso" && a.ziele.indexOf("muskel") > -1) w1 = Math.max(w1, 8);
      if(ex && studioNurBlock(ex) && !ex.equip.some(function(e0){ return e0 === "bar" || e0 === "dip"; })) w1 = Math.max(w1, 12);   // ohne Gewicht lässt sich die Last nicht erhöhen
      if(r === "haupt" && a.dauer <= 30) p1 = Math.min(p1, 90);
      if(a.niveau === "gar"){ s1 = Math.min(s1, 2); p1 += 15; }
      if(a.alter === "65"){ w1 = Math.max(w1 + 2, 10); p1 += 15; } else if(a.alter === "50"){ w1 = Math.max(w1, 8); p1 += 10; }
      if(a.dauer <= 20) s1 = Math.max(2, s1 - 1);
      return { s:s1, w:w1, p:p1 };
    }
    var kraft = haupt === "kraft", muskel = haupt === "muskel" || a.ziele.indexOf("muskel") > -1, jung = a.alter === "u50", w = wdh, sz = saetze, ps = pause;
    if(r === "haupt" && jung) w = kraft ? 5 : muskel ? 8 : wdh;
    else if(r === "neben" && jung) w = kraft || muskel ? 8 : wdh;
    else if(r === "iso"){ w = Math.max(wdh, 12); sz = Math.max(2, saetze - 1); ps = Math.min(pause, 75); }
    if(ex && studioNurBlock(ex) && !ex.equip.some(function(e0){ return e0 === "bar" || e0 === "dip"; })) w = Math.max(w, 12);   // Test 27, G8: ohne Gewicht wie im Ausdauer-Zweig mindestens 12 – die Last lässt sich nicht erhöhen
    return { s:sz, w:w, p:ps };
  }
  typen.forEach(function(typ, i){
    var tag = days[i], seed = seedBase + i, teile = [], tname = "", trez = null;
    if(typ === "gk" || typ === "ok" || typ === "uk"){
      var slots = PA_SLOTS[typ][zaehl[typ] % PA_SLOTS[typ].length].slice(); zaehl[typ]++;
      fokusGr.forEach(function(g){
        var passt = typ === "gk" || (typ === "ok" && ["brust", "ruecken", "schulter", "arme"].indexOf(g) > -1) || (typ === "uk" && ["beine", "po"].indexOf(g) > -1) || g === "rumpf" || g === "bauch";
        if(passt && slots.filter(function(x){ return x === g; }).length < 2) slots.splice(2, 0, g);
      });
      var benutzt = {}, gruppen = [], mainIds = [];
      Object.defineProperty(benutzt, "__iso", { value:{}, enumerable:false });   // Isolation je Muskel und Tag (Test 7)
      var wt = warmTeil("kraft", seed); if(wt && wt.bloc) wt.bloc.ids.forEach(function(id){ benutzt[id] = 1; });
      slots.slice(0, nMain).forEach(function(g, k){
        // Rücken-Slot: zuerst eine Zugübung, Ganzkörper A/C horizontal (Rudern), B vertikal (Latzug, Klimmzug); sonst die andere Richtung
        var vert = (zaehl[typ] - 1) % 2 === 1, zugAlle = g === "ruecken" ? (pools.kraft.ruecken || []).filter(function(o){ return paIstZug(o.ex); }) : null;
        var zugW = zugAlle ? zugAlle.filter(function(o){ return paZugVertikal(o.ex) === vert; }) : null, zug = zugW && zugW.length ? zugW : zugAlle;
        // Unterkörpertag: keine Druckübungen im Rumpf-/Bauch-Platz (Liegestütz zählt in den Daten zum Rumpf; Test 4)
        function pl(gr){ var l0 = pools.kraft[gr] || []; return typ === "uk" ? l0.filter(function(o){ return !paDrueckt(o.ex); }) : typ === "ok" ? l0.filter(function(o){ return !paUnterMuster(o.ex); }) : l0; }
        var ex = (zug && zug.length ? paWaehle(zug, benutzt, seed + k, planBenutzt) : null) || paWaehle(pl(g), benutzt, seed + k, planBenutzt) || paWaehle(pl(g === "po" ? "beine" : g === "bauch" ? "rumpf" : g === "rumpf" ? "bauch" : g), benutzt, seed + k, planBenutzt);
        if(ex){ benutzt[ex.id] = 1; planBenutzt[ex.id] = 1; mainIds.push(ex.id); gruppen.push(g); var mu0 = paIsoMuskel(ex); if(mu0) benutzt.__iso[mu0] = 1; }
      });
      /* Jeder Ganzkörper- und Oberkörpertag bekommt mindestens eine Zugübung (fachliche Prüfung 2026-11-12): fehlt sie, ersetzt sie die letzte Arm- bzw. Schulterübung */
      if((typ === "gk" || typ === "ok") && !mainIds.some(function(id){ return paIstZug(findExercise(id)); })){
        var zugPool = []; Object.keys(pools.kraft).forEach(function(g2){ (pools.kraft[g2] || []).forEach(function(o){ if(paIstZug(o.ex)) zugPool.push(o); }); });
        var zx = paWaehle(zugPool, benutzt, seed + "zug", planBenutzt);
        if(zx){
          var ersetz = -1; ["arme", "schulter", "rumpf", "bauch"].forEach(function(g3){ if(ersetz < 0) for(var q2 = gruppen.length - 1; q2 >= 0; q2--) if(gruppen[q2] === g3){ ersetz = q2; break; } });
          if(ersetz < 0 && mainIds.length >= nMain) ersetz = mainIds.length - 1;
          benutzt[zx.id] = 1; planBenutzt[zx.id] = 1;
          if(ersetz >= 0){ delete benutzt[mainIds[ersetz]]; mainIds[ersetz] = zx.id; gruppen[ersetz] = "ruecken"; } else { mainIds.push(zx.id); gruppen.push("ruecken"); }
        } else {
          /* Kein Rudern möglich (z. B. nur Körpergewicht ohne Stange und Band): eine Übung für den oberen Rücken im Liegen, dazu ein Hinweis im Plan */
          ohneZug = true;   // keine echte Zugübung möglich: Hinweis im Plan, auch wenn der Ersatz schon drin ist
          var ers = PA_RUECKEN_ERSATZ.map(findExercise).filter(function(x){ return x && !benutzt[x.id] && !paAusgeschlossen(x, a); });
          if(ers.length){
            var ex2 = ers[zaehl[typ] % ers.length], ers2 = -1;
            ["arme", "schulter", "brust", "rumpf", "bauch"].forEach(function(g3){ if(ers2 < 0) for(var q3 = gruppen.length - 1; q3 >= 0; q3--) if(gruppen[q3] === g3 && paDrueckt(findExercise(mainIds[q3]))){ ers2 = q3; break; } });
            benutzt[ex2.id] = 1; planBenutzt[ex2.id] = 1;
            if(ers2 >= 0){ delete benutzt[mainIds[ers2]]; mainIds[ers2] = ex2.id; gruppen[ers2] = "ruecken"; } else { mainIds.push(ex2.id); gruppen.push("ruecken"); }
          }
        }
      }
      /* Test 6 P11: jeder Ganzkörper- und Oberkörpertag hat eine Mehrgelenk-Druckübung (Brustpresse, Liegestütz geneigt, Schulterdrücken); fehlt sie, ersetzt sie die letzte Arm-/Rumpf-/Bauchübung */
      if((typ === "gk" || typ === "ok") && !mainIds.some(function(id){ return paDruckHaupt(findExercise(id)); })){
        var dPool = []; ["brust", "schulter"].forEach(function(g2){ (pools.kraft[g2] || []).forEach(function(o){ if(paDruckHaupt(o.ex) && !PA_ZEIT.test(o.ex.id)) dPool.push(o); }); });
        var dx = paWaehle(dPool, benutzt, seed + "druck", planBenutzt);
        if(dx){
          var dEr = -1; ["arme", "rumpf", "bauch"].forEach(function(g3){ if(dEr < 0) for(var q4 = gruppen.length - 1; q4 >= 0; q4--) if(gruppen[q4] === g3 && !paIstZug(findExercise(mainIds[q4]))){ dEr = q4; break; } });
          benutzt[dx.id] = 1; planBenutzt[dx.id] = 1;
          if(dEr >= 0){ delete benutzt[mainIds[dEr]]; mainIds[dEr] = dx.id; gruppen[dEr] = "brust"; } else { mainIds.push(dx.id); gruppen.push("brust"); }
        }
      }
      /* Test 6 P10: Reihenfolge Mehrgelenk (schwer) zuerst, dann Isolation und Rumpf; innerhalb davon bleibt die Reihenfolge der Slots (stabil) */
      (function(){
        var paare = mainIds.map(function(id, k){ var e1 = findExercise(id); return { id:id, g:gruppen[k], k:k, w:e1 && paMehrgelenk(e1) && !PA_RUMPF_GUT[id] ? (PA_VARIANTE.test(id) ? 1 : 0) : 2 }; });   // Test 7 S2: Grundübung vor ihrer Variante (Bankdrücken vor enges Bankdrücken), dann Isolation
        paare.sort(function(x, y){ return (x.w - y.w) || (x.k - y.k); });
        mainIds = paare.map(function(p0){ return p0.id; }); gruppen = paare.map(function(p0){ return p0.g; });
      })();
      var lhDa = typ === "uk" && paLhHuefteRegel(a, sw, haupt) ? mainIds.findIndex(function(id){ return PA_LH_HUEFTE.indexOf(id) > -1; }) : -1;
      if(lhDa > 1){   // schon im Plan, aber weiter hinten: als zweite Hauptübung nach vorn
        var lhId0 = mainIds.splice(lhDa, 1)[0], lhG0 = gruppen.splice(lhDa, 1)[0], st0 = mainIds.length && paMehrgelenk(findExercise(mainIds[0])) ? 1 : 0;
        mainIds.splice(st0, 0, lhId0); gruppen.splice(st0, 0, lhG0);
      }
      if(typ === "uk" && paLhHuefteRegel(a, sw, haupt) && lhDa < 0){
        var lhK = PA_LH_HUEFTE.filter(function(id){ var e0 = findExercise(id); return e0 && !benutzt[id] && !(id === "barbell-deadlift" && lhKreuzheben) && !paAusgeschlossen(e0, a) && paGeraetOk(e0, a); });
        var lhId = lhK.filter(function(id){ return !planBenutzt[id]; })[0] || lhK[0];
        if(lhId){
          if(lhId === "barbell-deadlift") lhKreuzheben = true;
          /* ersetzt: zuerst eine einbeinige Hüftübung, sonst die letzte Po-/Bein-Übung, die keine Kniebeuge/Beinpresse als einzige ist */
          var weg = -1;
          for(var q8 = mainIds.length - 1; q8 >= 0 && weg < 0; q8--) if(/po|beine/.test(gruppen[q8]) && PA_VARIANTE.test(mainIds[q8]) && /rdl|deadlift|hip|bridge|thrust/.test(mainIds[q8])) weg = q8;
          for(var q9 = mainIds.length - 1; q9 >= 0 && weg < 0; q9--) if(gruppen[q9] === "po") weg = q9;
          if(weg < 0 && mainIds.length >= nMain) weg = mainIds.length - 1;
          if(weg >= 0){ delete benutzt[mainIds[weg]]; mainIds.splice(weg, 1); gruppen.splice(weg, 1); }
          var stelle = mainIds.length && paMehrgelenk(findExercise(mainIds[0])) ? 1 : 0;   // als zweite Hauptübung nach der Kniebeuge/Beinpresse
          mainIds.splice(stelle, 0, lhId); gruppen.splice(stelle, 0, "po"); benutzt[lhId] = 1; planBenutzt[lhId] = 1;
        }
      }
      /* „Allgemein fit“ und Einsteiger (Test 5, R7): je Ganzkörpertag eine Druck-, Zug-, Bein-/Hüft- und Rumpfübung; fehlt eine, ersetzt sie die letzte Isolationsübung */
      if(typ === "gk" && (haupt === "allgemein" || a.niveau === "gar" || sw === "anfaenger")){
        var rollen7 = [
          { ok:function(x){ return paDruckHaupt(x); }, g:["brust", "schulter"] },
          { ok:function(x){ return paIstZug(x) || (paZiehtEx(x) && paMehrgelenk(x)); }, g:["ruecken"] },
          { ok:function(x){ return paMehrgelenk(x) && /beine|po/.test(paTopGruppe(x)); }, g:["beine", "po"] },
          { ok:function(x){ return !!PA_RUMPF_GUT[x.id]; }, g:["rumpf", "bauch"] }
        ];
        rollen7.forEach(function(r7, ri){
          if(mainIds.some(function(id){ return r7.ok(findExercise(id)); })) return;
          var kand = []; r7.g.forEach(function(g5){ (pools.kraft[g5] || []).forEach(function(o){ if(r7.ok(o.ex)) kand.push(o); }); });
          var nx = paWaehle(kand, benutzt, seed + "r7" + ri, planBenutzt); if(!nx) return;
          var ziel7 = -1; for(var q7 = mainIds.length - 1; q7 >= 0; q7--){ var e7 = findExercise(mainIds[q7]); if(!paMehrgelenk(e7) && !paIstZug(e7) && !PA_RUMPF_GUT[mainIds[q7]] && !PA_KNIE_GUT[mainIds[q7]] && !rollen7.some(function(rr, rj){ return rj !== ri && rr.ok(e7) && mainIds.filter(function(id){ return rr.ok(findExercise(id)); }).length === 1; })){ ziel7 = q7; break; } }
          benutzt[nx.id] = 1; planBenutzt[nx.id] = 1;
          if(ziel7 >= 0){ delete benutzt[mainIds[ziel7]]; mainIds[ziel7] = nx.id; gruppen[ziel7] = r7.g[0]; } else if(mainIds.length < nMain + 1){ mainIds.push(nx.id); gruppen.push(r7.g[0]); }
        });
      }
      /* Knie-Einschränkung: jeder Kraft-Tag mit Beinen bekommt eine knieschonende Bein-/Hüft-Grundübung (Glute Bridge, Hip Thrust, Rumänisches Kreuzheben, Beinpresse);
         sie ersetzt die erste Bein- bzw. Po-Isolationsübung (fachliche Prüfung Test 4) */
      if(a.einschr.indexOf("knie") > -1 && typ !== "ok" && !mainIds.some(function(id){ return PA_KNIE_GUT[id] && paMehrgelenk(findExercise(id)); })){
        var kniePool = []; ["beine", "po"].forEach(function(g4){ (pools.kraft[g4] || []).forEach(function(o){ if(PA_KNIE_GUT[o.ex.id] && paMehrgelenk(o.ex)) kniePool.push(o); }); });
        var kx = paWaehle(kniePool, benutzt, seed + "knie", planBenutzt);
        if(kx){
          var ki = -1; for(var q4 = 0; q4 < gruppen.length; q4++) if((gruppen[q4] === "beine" || gruppen[q4] === "po") && !paMehrgelenk(findExercise(mainIds[q4]))){ ki = q4; break; }
          benutzt[kx.id] = 1; planBenutzt[kx.id] = 1;
          if(ki >= 0){ delete benutzt[mainIds[ki]]; mainIds[ki] = kx.id; } else { mainIds.unshift(kx.id); gruppen.unshift("beine"); }
        }
      }
      var balance = a.alter === "65" && findExercise("single-leg-stand") && !benutzt["single-leg-stand"] ? ["single-leg-stand"] : [];   // ab 65: Gleichgewicht (WHO 2020, ICFSR 2021)
      var modus = {}; balance.forEach(function(id){ modus[id] = "timer"; ziele[id] = { s:2, w:1, p:45 }; });   // Test 27, G3 (Fachregel): 2 × 20 s je Bein an Wand oder Stuhl, Steigerung bis 3 × 30 s
      /* Test 8 T1 (Entscheidung Kevin): bei „Kraft“ mit Langhantel ist Bankdrücken die Hauptübung des Drucktags (Oberkörper-/Ganzkörpertag), höchstens zweimal pro Woche */
      if((typ === "ok" || typ === "gk") && kraftZiel && a.ausr.indexOf("lh") > -1 && a.einschr.indexOf("schulter") < 0 && nBank < 2 && mainIds.indexOf("bench-press") < 0){
        var bank = findExercise("bench-press");
        if(bank && !paAusgeschlossen(bank, a) && paGeraetOk(bank, a)){
          var bq = -1; mainIds.forEach(function(id, q){ if(bq < 0 && paMuster(id) === "hDruck") bq = q; });
          if(bq < 0) mainIds.forEach(function(id, q){ if(bq < 0 && paDruckHaupt(findExercise(id))) bq = q; });
          if(bq >= 0){ delete benutzt[mainIds[bq]]; mainIds[bq] = "bench-press"; gruppen[bq] = "brust"; benutzt["bench-press"] = 1; planBenutzt["bench-press"] = 1; }
        }
      }
      if(mainIds.indexOf("bench-press") > -1) nBank++;
      /* höchstens zwei Übungen je Bewegungsmuster und Tag: die dritte wird durch eine Übung derselben Gruppe mit anderem Muster ersetzt (sonst gestrichen) */
      (function(){
        var zahl = {};
        for(var q = 0; q < mainIds.length; q++){
          var m0 = paMuster(mainIds[q]); if(!m0) continue;
          zahl[m0] = (zahl[m0] || 0) + 1; if(zahl[m0] <= 2) continue;
          var g0 = gruppen[q], pool0 = (pools.kraft[g0] || []).filter(function(o){ var m1 = paMuster(o.ex.id); return !m1 || (zahl[m1] || 0) < 2; });
          if(typ === "uk") pool0 = pool0.filter(function(o){ return !paDrueckt(o.ex) || /beine|po/.test(paTopGruppe(o.ex)); });
          else if(typ === "ok") pool0 = pool0.filter(function(o){ return !paUnterMuster(o.ex); });
          var alt0 = mainIds[q]; delete benutzt[alt0];
          var ers0 = paWaehle(pool0, benutzt, seed + "muster" + q, planBenutzt);
          zahl[m0]--;
          if(ers0){ mainIds[q] = ers0.id; benutzt[ers0.id] = 1; planBenutzt[ers0.id] = 1; var mu2 = paIsoMuskel(ers0); if(mu2) benutzt.__iso[mu2] = 1; var m2 = paMuster(ers0.id); if(m2) zahl[m2] = (zahl[m2] || 0) + 1; }
          else { mainIds.splice(q, 1); gruppen.splice(q, 1); q--; }
        }
      })();
      (function(){   // Rollen: Haupt / Neben / Isolation-Rumpf aus der Übung (Test 8 T1), Sätze höchstens nach Dauer
        var nHmax = haupt === "kraft" ? 3 : 2;
        var info = mainIds.map(function(id, k){ var ex = findExercise(id), rumpf = gruppen[k] === "bauch" || gruppen[k] === "rumpf"; return { id:id, g:gruppen[k], k:k, r:rumpf ? 0 : paRang(ex) }; });
        var hauptK = info.filter(function(x){ return x.r >= 2; }).sort(function(x, y){ return (y.id === "bench-press") - (x.id === "bench-press") || (y.r - x.r) || (x.k - y.k); }).slice(0, nHmax).map(function(x){ return x.k; });
        info.forEach(function(x){ x.rolle = hauptK.indexOf(x.k) > -1 ? "haupt" : x.r >= 1 ? "neben" : "iso"; });
        var ordnung = { haupt:0, neben:1, iso:2 };
        info.sort(function(x, y){ return ordnung[x.rolle] - ordnung[y.rolle] || (x.rolle === "haupt" ? hauptK.indexOf(x.k) - hauptK.indexOf(y.k) : x.k - y.k); });
        mainIds = info.map(function(x){ return x.id; }); gruppen = info.map(function(x){ return x.g; });
        var rollen = info.map(function(x){ return x.rolle; });
        var z0 = mainIds.map(function(id, k){ return paZielFuer(rollen[k], findExercise(id)); });
        var max = PA_SAETZE_MAX[a.dauer] || 20, summe = function(){ return z0.reduce(function(x, q){ return x + q.s; }, 0) + balance.length*2; };
        /* Test 9 U4b (Fachregel): Hauptübungen behalten mindestens 3 Sätze; gekürzt wird zuerst bei Isolation und Neben, dann wird Isolation gestrichen */
        ["iso", "neben"].forEach(function(r){ for(var k = z0.length - 1; k >= 0 && summe() > max; k--) if(rollen[k] === r && z0[k].s > 2) z0[k].s--; });
        for(var kh = z0.length - 1; kh >= 0 && summe() > max; kh--) if(rollen[kh] === "haupt" && z0[kh].s > 3) z0[kh].s--;
        var rumpfPflicht = typ === "gk" && (haupt === "allgemein" || a.niveau === "gar" || sw === "anfaenger");   // Test 5, R7: die einzige Rumpfübung des Tages fällt erst weg, wenn sonst keine Isolation mehr da ist
        [rumpfPflicht, false].forEach(function(halten){ for(var k2 = z0.length - 1; k2 >= 0 && summe() > max; k2--) if(rollen[k2] === "iso" && !(halten && PA_RUMPF_GUT[mainIds[k2]])){ mainIds.splice(k2, 1); gruppen.splice(k2, 1); rollen.splice(k2, 1); z0.splice(k2, 1); } });
        mainIds.forEach(function(id, k){ ziele[id] = z0[k]; });
      })();
      var bname = pt("mainBloc", { z:pt(typ), t:String.fromCharCode(65 + (zaehl[typ] - 1)) });
      tname = bname; trez = { k:"mainBloc", v:{ z:{ k:typ }, t:String.fromCharCode(65 + (zaehl[typ] - 1)) } };
      if(wt) teile.push(wt);
      teile.push({ bloc:{ name:bname, nameRez:trez, ids:balance.concat(mainIds), std:"saetze", modus:modus, main:true } });
    } else if(typ === "run"){
      tname = a.laufen === "ein" ? pt("lauf_ein") : pt("lauf"); trez = { k:a.laufen === "ein" ? "lauf_ein" : "lauf" };
      teile.push({ run:true });
    } else if(typ === "rad"){
      tname = pt("rad"); trez = { k:"rad" };
      teile.push({ run:true, rad:true });
    } else if(typ === "cardio" && paSanft(a) && sanftCardio++ % 2 === 0){   // Test 16, I: zügiges Gehen als Standard, der Zirkel ergänzt jeden zweiten Ausdauertag
      typ = "geh"; trez = { k:"gehen", v:{ m:a.dauer } }; tname = pt("gehen", { m:a.dauer });
      teile.push({ run:true });
    } else if(typ === "cardio"){
      var nCd = a.dauer <= 20 ? 4 : a.dauer <= 30 ? 5 : a.dauer <= 45 ? 7 : 8, cb = {}, cids = [];
      for(var k2 = 0; k2 < nCd; k2++){ var ce = paWaehle(pools.cardio, cb, seed + "c" + k2, planBenutzt); if(!ce) break; cb[ce.id] = 1; planBenutzt[ce.id] = 1; cids.push(ce.id); }
      if(cids.length < 3){   // zu wenige Cardio-Übungen (gelenkschonend): mit Kraft-Übungen für Beine und Rumpf als Zirkel auffüllen
        ["beine", "rumpf", "po", "bauch"].forEach(function(g){ if(cids.length >= nCd) return; var ex2 = paWaehle(pools.kraft[g], cb, seed + g, planBenutzt); if(ex2){ cb[ex2.id] = 1; cids.push(ex2.id); } });
      }
      var m2 = {}; cids.forEach(function(id){ m2[id] = "timer"; });
      trez = { k:"mainBloc", v:{ z:{ k:"cardio" }, t:String.fromCharCode(65 + cardioIdx++) } }; tname = paRezText(trez);
      var wt2 = warmTeil("cardio", seed); if(wt2) teile.push(wt2);
      teile.push({ bloc:{ name:tname, nameRez:trez, ids:cids, std:"timer", modus:m2, cardio:true } });
    } else {   // mob, erh
      tname = typ === "erh" ? pt("erh") : pt("mob"); trez = { k:typ === "erh" ? "erh" : "mob" };
      var d1 = dehnTeil(typ, ["brust", "ruecken", "schulter", "arme", "bauch", "beine", "po", "rumpf"], seed, mobIdx++); if(d1) teile.push(d1);
      if(typ === "mob") paMobAuffuellen(teile, a, pools, seed, eigen);   // Test 27, G4: der Mobility-Tag füllt etwa die gewählte Dauer
    }
    tageSpecs.push({ tag:tag, typ:typ, name:tname, nameRez:trez, teile:teile });
  });
  /* Mobility als eigener Tag: ein freier Wochentag, nicht am Sporttag */
  if(hatMob && tageSpecs.filter(function(t0){ return t0.typ === "mob"; }).length === 0 && tageSpecs.length < 7){
    var frei2 = [0, 1, 2, 3, 4, 5, 6].filter(function(d){ return days.indexOf(d) < 0 && !(a.sport && a.sport.tag === d); });
    var wahl = frei2.filter(function(d){ return days.indexOf((d + 6) % 7) < 0 && days.indexOf((d + 1) % 7) < 0; })[0];
    if(wahl === undefined) wahl = frei2[0];
    if(wahl !== undefined){
      var teile3 = [], dm = dehnTeil("mob", ["brust", "ruecken", "schulter", "arme", "bauch", "beine", "po", "rumpf"], seedBase + "m", mobIdx++); if(dm) teile3.push(dm);
      tageSpecs.push({ tag:wahl, typ:"mob", name:pt("mob"), nameRez:{ k:"mob" }, teile:teile3, extra:true });
    }
  }
  /* Wochenbilanz (fachliche Prüfung 2026-11-12, Praxisregel für gesunde Schultern): über die Woche mindestens so viele Zug- wie Druckübungen.
     Überzählige Druckübungen werden ersetzt - zuerst Arme, dann Schulter, nur an Tagen mit mindestens zwei Druckübungen. Gilt nur für das, was der
     Assistent selbst aussucht; der fertige Plan bleibt frei änderbar. */
  (function(){
    var mains = [], okB = []; tageSpecs.forEach(function(t0){ t0.teile.forEach(function(tl){ if(tl.bloc && tl.bloc.main){ mains.push(tl.bloc); if(t0.typ === "ok") okB.push(tl.bloc); } }); });
    var zugPool = []; Object.keys(pools.kraft).forEach(function(g){ (pools.kraft[g] || []).forEach(function(o){ if(paZiehtEx(o.ex)) zugPool.push(o); }); });
    // echte Zugübung zählt 1, Rücken-Übungen im Liegen u. Ä. nur halb (fachliche Prüfung Test 2) - ohne Rudermöglichkeit bleiben so weniger Druckübungen
    function bilanz(){ var c = { p:0, z:0 }; mains.forEach(function(b){ b.ids.forEach(function(id){ var ex = findExercise(id); if(paDrueckt(ex)) c.p++; else if(paIstZug(ex)) c.z++; else if(paZiehtEx(ex) || PA_RUECKEN_ERSATZ.indexOf(id) > -1) c.z += 0.5; }); }); return c; }
    var c = bilanz(), runde = 0;
    while(c.p > c.z && runde++ < 20){
      var best = null;
      mains.forEach(function(b, bi){
        if(b.ids.filter(function(id){ return paDrueckt(findExercise(id)); }).length < 2) return;
        b.ids.forEach(function(id, k){
          var ex = findExercise(id); if(!paDrueckt(ex)) return;
          var g = paTopGruppe(ex), rang = (paDruckHaupt(ex) ? 0 : 10) + (g === "arme" ? 3 : g === "schulter" ? 2 : 1);   // Test 7 S3: zuerst Isolation (Butterfly) ersetzen, die Druck-Hauptübung bleibt
          if(!best || rang > best.rang || (rang === best.rang && (bi > best.bi || (bi === best.bi && k > best.k)))) best = { b:b, bi:bi, k:k, id:id, rang:rang };
        });
      });
      if(!best) break;
      var belegt = {}, isoB = {}; best.b.ids.forEach(function(id, k){ belegt[id] = 1; var mu = k !== best.k && paIsoMuskel(findExercise(id)); if(mu) isoB[mu] = 1; });
      Object.defineProperty(belegt, "__iso", { value:isoB, enumerable:false });   // auch hier höchstens eine Isolation je Muskel (Test 7)
      var hatVert = best.b.ids.some(function(id){ var ex = findExercise(id); return paIstZug(ex) && paZugVertikal(ex); });
      var lieber = zugPool.filter(function(o){ return !paIstZug(o.ex) || paZugVertikal(o.ex) !== hatVert; });   // die Zug-Richtung, die dem Tag noch fehlt
      var mz0 = {}; best.b.ids.forEach(function(id, k){ var m = k !== best.k && paMuster(id); if(m) mz0[m] = (mz0[m] || 0) + 1; });
      function musterFrei(o){ var m = paMuster(o.ex.id); if(okB.indexOf(best.b) > -1 && paUnterMuster(o.ex)) return false; return !m || (mz0[m] || 0) < 2; }   // auch hier höchstens zwei je Bewegungsmuster (Test 8 T1)
      var neu = paWaehle(lieber.filter(musterFrei), belegt, seedBase + "zd" + runde, planBenutzt) || paWaehle(zugPool.filter(musterFrei), belegt, seedBase + "zd2" + runde, planBenutzt);
      if(!neu) break;
      var zAlt = ziele[best.id]; ziele[neu.id] = paZielFuer(paRang(neu) >= 3 ? "haupt" : paRang(neu) >= 1 ? "neben" : "iso", neu);   // Test 8 T1: Rudern als Ersatz bekommt Neben-Ziele, nicht die der ersetzten Isolation
      if(zAlt && paRang(neu) < 3) ziele[neu.id] = { s:Math.min(ziele[neu.id].s, Math.max(zAlt.s, 2)), w:ziele[neu.id].w, p:ziele[neu.id].p };   // Satzsumme bleibt im Rahmen; Hauptübungen behalten ihre Sätze (Test 9 U4b)
      best.b.ids[best.k] = neu.id; planBenutzt[neu.id] = 1;
      /* Test 9 U4b: bekommt eine Hauptübung ihre vollen Sätze, werden an diesem Tag Isolation und Neben gekürzt (sonst gestrichen), damit die Satzzahl zur Dauer passt */
      (function(b){
        var maxS = PA_SAETZE_MAX[a.dauer] || 20, summe0 = function(){ return b.ids.reduce(function(x, id){ return x + ((ziele[id] && ziele[id].s) || 2); }, 0); };
        [0, 1].forEach(function(rg){ for(var q = b.ids.length - 1; q >= 0 && summe0() > maxS; q--){ var id = b.ids[q], z = ziele[id]; if(id !== neu.id && z && z.s > 2 && Math.min(paRang(findExercise(id)), 1) === rg){ ziele[id] = { s:z.s - 1, w:z.w, p:z.p }; } } });
        for(var q2 = b.ids.length - 1; q2 >= 0 && summe0() > maxS; q2--) if(b.ids[q2] !== neu.id && b.ids[q2] !== "single-leg-stand" && paRang(findExercise(b.ids[q2])) === 0) b.ids.splice(q2, 1);
      })(best.b);
      c = bilanz();
    }
    /* Ohne echte Zugübung (kein Rudern möglich): die Ersatzübungen gleichen das Drücken nicht wirklich aus - dann höchstens 3 Druckübungen
       pro Woche (fachliche Prüfung Test 2). Überzählige werden durch Rumpf- bzw. Beinübungen ersetzt, nur an Tagen mit mindestens zwei Druckübungen. */
    if(!zugPool.some(function(o){ return paIstZug(o.ex); })){
      var ersatzPool = []; ["rumpf", "bauch", "po", "beine"].forEach(function(g){ (pools.kraft[g] || []).forEach(function(o){ if(!paDrueckt(o.ex)) ersatzPool.push(o); }); });
      for(var r2 = 0; r2 < 20 && bilanz().p > PA_DRUCK_OHNE_ZUG; r2++){
        var opfer = null;
        mains.forEach(function(b, bi){
          if(b.ids.filter(function(id){ return paDrueckt(findExercise(id)); }).length < 2) return;
          b.ids.forEach(function(id, k){ var e8 = findExercise(id); if(paDrueckt(e8) && (!paDruckHaupt(e8) || !opfer || paDruckHaupt(findExercise(opfer.id)))) opfer = { b:b, k:k, id:id }; });
        });
        if(!opfer) break;
        var bel = {}; opfer.b.ids.forEach(function(id){ bel[id] = 1; });
        var ers = paWaehle(ersatzPool, bel, seedBase + "oz" + r2, planBenutzt);
        if(!ers) break;
        ziele[ers.id] = ziele[opfer.id]; opfer.b.ids[opfer.k] = ers.id; planBenutzt[ers.id] = 1;
      }
    }
    /* Test 8 T1: nach dem Ausgleich wieder Mehrgelenk vor Isolation/Rumpf (stabil, die Reihenfolge innerhalb bleibt) */
    mains.forEach(function(b){
      var r = b.ids.map(function(id, k){ return { id:id, k:k, iso:paRang(findExercise(id)) === 0 && b.ids.indexOf("single-leg-stand") !== k ? 1 : 0 }; });
      r.sort(function(x, y){ return x.iso - y.iso || x.k - y.k; }); b.ids = r.map(function(x){ return x.id; });
    });
  })();
  /* Test 17, G (Praxis): Ausdauer mit Run - je Woche mindestens eine Hüftstreckung und einmal Wadenheben im Kraftteil; sie ersetzen eine Isolation (keine Zugübung) */
  if(haupt === "ausdauer" && hatLauf) (function(){
    var mains = []; tageSpecs.forEach(function(t0){ if(t0.typ === "gk" || t0.typ === "uk") t0.teile.forEach(function(tl){ if(tl.bloc && tl.bloc.main) mains.push(tl.bloc); }); });
    if(!mains.length) return;
    var istWade = function(ex){ return /calf/.test(ex.id); }, istHuefte = function(ex){ return paMuster(ex.id) === "huefte" && paMehrgelenk(ex) || /glute-bridge|hip-thrust/.test(ex.id); };
    [{ ok:istHuefte, rolle:"neben" }, { ok:istWade, rolle:"iso" }].forEach(function(reg, ri){
      if(mains.some(function(b){ return b.ids.some(function(id){ return reg.ok(findExercise(id)); }); })) return;
      var pool = []; Object.keys(pools.kraft).forEach(function(g){ (pools.kraft[g] || []).forEach(function(o){ if(reg.ok(o.ex) && !PA_ZEIT.test(o.ex.id) && !/good-morning|swing/.test(o.ex.id)) pool.push(o); }); });
      var bel = {}; mains.forEach(function(m){ m.ids.forEach(function(id){ bel[id] = 1; }); });
      var neu = paWaehle(pool, bel, seedBase + "lauf" + ri, planBenutzt); if(!neu) return;
      /* Wochenbilanz Zug : Druck wie oben - eine Zug-Isolation darf nur weichen, wenn danach noch mindestens so viel gezogen wie gedrückt wird */
      var p0 = 0, z0 = 0; mains.forEach(function(m){ m.ids.forEach(function(id){ var ex = findExercise(id); if(paDrueckt(ex)) p0++; else if(paIstZug(ex)) z0++; else if(paZiehtEx(ex)) z0 += 0.5; }); });
      var best = null;
      mains.forEach(function(m, mi){ m.ids.forEach(function(id, k){
        var ex = findExercise(id), g = paTopGruppe(ex);
        if(paRang(ex) > 0 || PA_RUECKEN_ERSATZ.indexOf(id) > -1 || id === "single-leg-stand" || istWade(ex) || istHuefte(ex)) return;
        if(paZiehtEx(ex) && (paIstZug(ex) || z0 - 0.5 < p0)) return;
        var w = /arme|schulter|brust/.test(g) ? 3 : /beine|po/.test(g) ? 2 : m.ids.filter(function(x){ return /rumpf|bauch/.test(paTopGruppe(findExercise(x))); }).length > 1 ? 2.5 : paZiehtEx(ex) ? 1.5 : 1;
        if(/side-bend|shrug/.test(id)) w = 4;
        if(mi === ri % mains.length) w += 0.2;   // Hüfte und Wade möglichst an verschiedenen Tagen
        if(w >= 1.5 && (!best || w >= best.w)) best = { m:m, k:k, w:w };
      }); });
      var b = best ? best.m : mains[ri % mains.length];
      if(best) b.ids.splice(best.k, 1);
      else if(b.ids.reduce(function(x, id){ return x + ((ziele[id] && ziele[id].s) || 2); }, 0) + 2 > (PA_SAETZE_MAX[a.dauer] || 20)) return;   // kein Platz: lieber nichts streichen
      var z = paZielFuer(reg.rolle, neu); ziele[neu.id] = { s:2, w:z.w, p:z.p }; planBenutzt[neu.id] = 1;
      if(reg.rolle === "iso") b.ids.push(neu.id);
      else { var st = 0; b.ids.forEach(function(id, k){ if(paRang(findExercise(id)) > 0 || id === "single-leg-stand") st = k + 1; }); b.ids.splice(st, 0, neu.id); }   // nach den Grundübungen, vor Isolation und Rumpf
    });
  })();
  tageSpecs.sort(function(x, y){ return x.tag - y.tag; });
  var info = [pt("info0"), pt("info1", { r:PA_RIR[sw] })];
  info.push(pt("info2", { n:paLeichtWochen(a.wochen).map(function(i){ return i + 1; }).join(a.wochen >= 8 ? " und " : "") }));
  if(a.laufen === "ein" && hatLauf) info.push(pt("info3")); else if(a.laufen === "reg" && hatLauf) info.push(pt("info3b"));
  if(hatBike) info.push(pt(tageSpecs.some(function(t0){ return t0.typ === "rad"; }) ? "infoRad" : "infoRadNein"));
  if(haupt === "ausdauer" && hatLauf && tageSpecs.some(function(t0){ return t0.typ === "gk" || t0.typ === "uk" || t0.typ === "ok"; })) info.push(pt("infoLaufKraft"));
  if(a.sport) info.push(pt("info6", { s:a.sport.name }));
  if(a.alter === "65") info.push(pt("info5"));
  if(tageSpecs.some(function(t0){ return t0.typ === "geh"; })) info.push(pt("infoGehen"));
  if(a.einschr.indexOf("knie") > -1 && hatW) info.push(pt("info7"));   // Test 8 (Fachregel): Kniebeugen-Muster als Option mit Hinweis, nicht automatisch eingeplant
  if(ohneZug) info.push(pt("ohneZug"));
  if(nTage === 1 && haupt !== "beweglich" && haupt !== "ausdauer") info.push(pt("einEinheit"));
  info.push(pt("info4")); info.push(pt("quelle"));
  var kraftTage = tageSpecs.filter(function(t0){ return t0.typ === "gk" || t0.typ === "ok" || t0.typ === "uk"; }).length;
  /* B-04: Ein gewählter Fokus geht nicht still verloren - fehlt er in allen Kraft-BLOCs, sagt der Plan warum (Sport, zu wenig Tage, Einschränkung) */
  var fokusFehlt = [];
  fokusGr.forEach(function(g){
    var zon = KK_GRUPPE_ZONEN[g] || [];
    var drin = tageSpecs.some(function(t0){ return (t0.teile || []).some(function(tl){ return tl.bloc && tl.bloc.main && tl.bloc.ids.some(function(id){ return zonePasst(findExercise(id), zon); }); }); });
    if(drin) return;
    var leer = !(pools.kraft[g] || []).length && !(pools.kraft[g === "po" ? "beine" : g === "beine" ? "po" : g] || []).length;
    var amSport = a.sport && days.some(function(d, i){ var t1 = typen[i]; return (t1 === "gk" || t1 === "ok" || t1 === "uk" || t1 === "mob") && (d === a.sport.tag || d === (a.sport.tag + 1) % 7 || d === (a.sport.tag + 6) % 7); });
    fokusFehlt.push({ g:g, grund: leer ? "einschr" : amSport ? "sport" : "tage" });
  });
  var zweit = laufRegel && haupt !== "ausdauer" ? "ausdauer" : "";   // das Laufziel steht auch im Namen
  return { name:zweit ? pt("planName2", { z:pt("z_" + haupt), y:pt("z_" + zweit), n:nTage }) : pt("planName", { z:pt("z_" + haupt), n:nTage }),
    nameRez:zweit ? { k:"planName2", v:{ z:{ k:"z_" + haupt }, y:{ k:"z_" + zweit }, n:nTage } } : { k:"planName", v:{ z:{ k:"z_" + haupt }, n:nTage } }, laufKm:laufKm, tage:tageSpecs, ziele:ziele, sport:a.sport, info:info.join(" "), wochen:a.wochen, saetze:saetze, wdh:wdh, pause:pause, cardio:PA_CARDIO[sw], nTage:tageSpecs.length,
    kraftTage:kraftTage, minuten:tageSpecs.length*a.dauer, fokusFehlt:fokusFehlt };
}

/* ---------- Anlegen: BLOCs, TrainingsBLOCs je Trainingstag, Kalender ---------- */
var PA_LAUF = [[1, 2, 8], [2, 2, 6], [3, 2, 5], [4, 2, 4], [5, 1, 4], [8, 1, 3], [10, 1, 3], [10, 1, 3]];   // Wochen des Laufeinstiegs: Minuten laufen, Minuten gehen, Wiederholungen (Praxis, an Gehen-Laufen-Programme angelehnt)
/* Test 13, F: Distanz je Lauf: etwa 10 % mehr pro Woche (Faustregel), in der Leichtwoche etwa 20 % weniger; auf halbe Kilometer gerundet */
function paLaufKmWoche(km, wk, wochen, maxKm){
  if(!(km > 0)) return 0;
  /* Test 16, B: etwa 10 % je Woche; die Woche nach der Leichtwoche knüpft an die Woche davor an; die Zeit pro Training begrenzt die Distanz */
  var leicht = paLeichtWochen(wochen), stand = km;
  for(var i = 1; i <= wk; i++) if(leicht.indexOf(i) < 0 && leicht.indexOf(i - 1) < 0) stand *= 1.1;
  var x = Math.round(stand*(leicht.indexOf(wk) > -1 ? 0.8 : 1)*2)/2;
  return maxKm > 0 ? Math.min(x, Math.max(1, maxKm)) : x;
}
var PA_LAUF_PACE = 390;   // Sekunden je km ohne eigene Läufe (6:30, Praxiswert)
function paLaufPace(){
  var l = (state.db.settings.runs || []).filter(function(x){ return !runIstRad(x) && !runIstGeh(x) && x.dist >= 1000 && x.dur > 0; }).sort(function(a, b){ return a.at - b.at; }).slice(-3);
  if(!l.length) return PA_LAUF_PACE;
  var s = l.reduce(function(m, x){ return m + x.dur/x.dist; }, 0)/l.length;
  return Math.max(240, Math.min(600, s));
}
function paLaufMaxKm(p){
  var g = p.gruppe ? paGruppe(p.gruppe) : [p], q = g.filter(function(x){ return x.assi; })[0], d = q ? +q.assi.dauer : 0;
  return d > 0 ? Math.floor(d*60/paLaufPace()*2)/2 : 0;
}
function paLeichtWochen(wochen){ return wochen >= 8 ? [3, 7] : wochen >= 6 ? [5] : [3]; }
function paGruppe(gid){ return programmListe().filter(function(p){ return p.gruppe === gid; }); }
function paBlocLoeschen(gid){
  var weg = stPlaene().filter(function(x){ return x.gen === gid; }).map(function(x){ return x.id; });
  state.db.settings.stPlaene = stPlaene().filter(function(x){ return x.gen !== gid; });
  planKopienWeg(function(pid){ return weg.indexOf(pid) > -1; });   // Test 30, 10
}
/* Termine eines Trainingstags (TrainingsBLOC): ab heute an p.tage für p.wochen Wochen; frühere offene Termine dieses TrainingsBLOCs werden ersetzt. Lauftage bekommen den Laufeinstieg Woche für Woche,
   Leichtwochen sind markiert, der andere Sport hängt als fester Termin am ersten Tag des Plans. Liefert die Zahl der Termine. */
function paKalender(p){
  programmAusKalender(p);
  var start = new Date(); start.setHours(12, 0, 0, 0);
  var wochen = p.wochen || 6, n = 0, nurLauf = p.items.length === 1 && p.items[0] === "run", nurRad = p.items.length === 1 && p.items[0] === "rad";
  for(var d = 0; d < wochen*7; d++){
    var tag = kalPlus(start, d), wd = (tag.getDay() + 6) % 7, wk = Math.floor((d + (start.getDay() + 6) % 7)/7);   // Kalenderwochen (Mo–So): die Leichtwoche liegt nicht über zwei Wochen
    if(p.tage.indexOf(wd) > -1){
      var e;
      if(nurRad) e = kalHinzu(kalTagKey(tag), { art:"run", rad:true, name:pt("rad"), min:p.radMin ? Math.round(p.radMin*(paLeichtWochen(wochen).indexOf(wk) > -1 ? .8 : 1)/5)*5 : 0 });
      else if(nurLauf){
        var nm = pt("lauf"); if(p.laufStufe){ var st = PA_LAUF[Math.min(wk, PA_LAUF.length - 1)]; nm = pt("lauf_w", { a:st[0], b:st[1], n:st[2] }); }
        if(p.gehen) nm = pt("gehen", { m:p.gehen });
        e = kalHinzu(kalTagKey(tag), { art:"run", name:nm, km:paLaufKmWoche(p.laufKm, wk, wochen, paLaufMaxKm(p)), gehen:!!p.gehen, min:p.gehen || 0 });
      } else {
        e = kalHinzu(kalTagKey(tag), { art:"programm", ref:p.id });
        if(paLeichtWochen(wochen).indexOf(wk) > -1 && p.items.some(function(it){ return /^plan:/.test(it); })) e.leicht = true;   // Leichtwoche: weniger Sätze (nicht am reinen Mobility-Tag)
      }
      e.prog = { id:p.id, i:0 }; n++;
    }
    if(p.sport && p.sport.tag === wd){ var es = kalHinzu(kalTagKey(tag), { art:"sport", name:p.sport.name }); es.prog = { id:p.id, i:-1 }; n++; }
  }
  save();
  return n;
}
function paKalenderGruppe(gid){ var n = 0; paGruppe(gid).forEach(function(p){ n += paKalender(p); }); return n; }
function paKalenderGruppeAus(gid){ var n = 0; paGruppe(gid).forEach(function(p){ n += programmAusKalender(p); }); return n; }
function paGruppeLoeschen(gid){
  paKalenderGruppeAus(gid); paBlocLoeschen(gid);
  var ids = paGruppe(gid).map(function(p){ return p.id; });
  state.db.settings.programme = programmListe().filter(function(p){ return p.gruppe !== gid; });
  state.db.settings.favs = (state.db.settings.favs || []).filter(function(k){ return ids.indexOf(k.replace(/^prog:/, "")) < 0; });
  save();
}
/* Test 22, B: ein zweiter Plan legt keine BLOCs mit schon vergebenem Namen an: erst das Ziel anhängen („Ganzkörper A · Kraft“), sonst „(2)“, „(3)“ … */
/* Test 22, B / Test 23, G: gibt es den BLOC-Namen schon, kommen die Wochentage des Plans dazu („Ganzkörper A · Di/Do“), sonst „· Plan 2“, „· Plan 3“ … */
function paBlocNameFrei(name, rez, sp, tage){
  function frei(n){ return !stPlaene().some(function(x){ return x && !x.entwurf && x.name === n; }); }
  if(frei(name)) return [name, rez];
  var basis = rez || name;
  if(tage && tage.length){ var r2 = { k:"blocZusatz", v:{ b:basis, z:{ k:"paTage", d:tage.slice() } } }; if(frei(paRezText(r2))) return [paRezText(r2), r2]; }
  for(var nr = 2; nr < 100; nr++){ var r3 = { k:"blocPlan", v:{ b:basis, n:nr } }; if(frei(paRezText(r3))) return [paRezText(r3), r3]; }
  return [name, rez];
}
/* Ziele, Einheit und Timer der Übungen eines neuen Plan-BLOCs (nur, wo noch nichts gesetzt ist) - auch für Test 25b, N4 */
/* Test 27, G4: Mobility-Tag bis etwa zur gewählten Dauer (mindestens drei Viertel, höchstens gut 15 % drüber) aus weiteren Dehn-Workouts zusammensetzen;
   eigener Übungspool (keine Katalog-Workouts): den Dehn-BLOC entsprechend verlängern (etwa 50 s je Übung) */
var PA_MOB_EXTRA = ["stretch-full", "stretch-evening", "stretch-quick", "stretch-morning", "stretch-post-legs", "stretch-post-upper"];
function paTeilSek(tl){
  if(tl.lib){ var lw = findLibWorkout(tl.lib.slice(4)); return lw ? workoutDuration(libWorkoutRun(lw)) : 0; }
  return tl.bloc ? tl.bloc.ids.length*50 : 0;
}
function paMobAuffuellen(teile, a, pools, seed, eigen){
  var ziel = (a.dauer || 20)*60, sum = teile.reduce(function(x, tl){ return x + paTeilSek(tl); }, 0);
  if(sum >= ziel*0.75) return;
  var bl = teile.filter(function(tl){ return tl.bloc; })[0];
  if(eigen || (bl && !teile.some(function(tl){ return tl.lib; }))){
    if(!bl) return;
    var n = Math.max(bl.bloc.ids.length, Math.min(20, Math.round(ziel/50))), ids = paDehnen(pools, ["brust", "ruecken", "schulter", "arme", "bauch", "beine", "po", "rumpf"], n, seed + "m", {});
    if(ids.length > bl.bloc.ids.length){ bl.bloc.ids = ids; bl.bloc.modus = {}; ids.forEach(function(id){ bl.bloc.modus[id] = "timer"; }); }
    return;
  }
  var kand = PA_LIB_DEHN.mob.concat(PA_MOB_EXTRA);
  for(var i = 0; i < kand.length && sum < ziel*0.75 && teile.length < 6; i++){
    var ref = paLibRef(kand[i]); if(!ref || teile.some(function(tl){ return tl.lib === ref; })) continue;
    var sek = paTeilSek({ lib:ref }); if(sum + sek > ziel*1.15) continue;
    teile.push({ lib:ref }); sum += sek;
  }
}
function paZieleSetzen(b, sp, studio, sw){
  b.ids.forEach(function(id){
    var e = studio[id] || (studio[id] = { log:[] }), z = sp.ziele[id], ex0 = findExercise(id);
    if(z && !e.ziel){ e.ziel = { saetze:z.s, wdh:z.w }; if(e.pause == null) e.pause = z.p; }
    if(z && PA_ZEIT.test(id) && !e.einheit){ e.einheit = "zeit"; if(!e.timer) e.timer = { reps:z.s, work:halteSek(id, sw) || PA_ZEIT_SEK_JE[id] || PA_ZEIT_SEK, rest:z.p }; }   // Tragen und Halten: Sätze × Sekunden
    if(!e.timer && ex0 && ex0.main !== "stretch" && b.modus[id] === "timer"){   // Aufwärmen bzw. Cardio-Runde
      if(b.cardio){ var c = PA_CARDIO[sw]; e.timer = { reps:c[0], work:c[1], rest:c[2] }; } else e.timer = { reps:1, work:40, rest:10 };
    }
  });
}
function paAnlegen(a0, ersetzeGid){
  var a = paSauber(a0), sp = paErzeuge(a), gid = ersetzeGid || uid(), sw = paSchwerLevel(a), studio = studioAlle(), liste = programmListe(), pos = liste.length;
  if(ersetzeGid){
    var alt = paGruppe(ersetzeGid); if(alt.length) pos = liste.indexOf(alt[0]);
    paKalenderGruppeAus(ersetzeGid); paBlocLoeschen(ersetzeGid);
    state.db.settings.programme = liste = liste.filter(function(p){ return p.gruppe !== ersetzeGid; }); if(pos > liste.length) pos = liste.length;
  }
  var neue = [];
  sp.tage.forEach(function(t0, k){
    var items = [];
    t0.teile.forEach(function(tl){
      if(tl.lib){ items.push(tl.lib); return; }
      if(tl.run){ items.push(tl.rad ? "rad" : "run"); return; }
      var b = tl.bloc, nm = paBlocNameFrei(b.name, b.nameRez || null, sp, a.tage), bl = { id:uid(), name:nm[0], nameRez:nm[1], ids:b.ids.slice(), blockRest:60, updatedAt:Date.now(), gen:gid };
      bl.standard = b.std; if(Object.keys(b.modus).length) bl.modus = b.modus;
      stPlaene().push(bl);
      paZieleSetzen(b, sp, studio, sw);
      items.push("plan:" + bl.id);
    });
    var p = { id:uid(), name:pt("tagName", { p:sp.name, n:k + 1, z:t0.name }), nameRez:sp.nameRez && t0.nameRez ? { k:"tagName", v:{ p:sp.nameRez, n:k + 1, z:t0.nameRez } } : null, items:items, tage:[t0.tag], wochen:a.wochen, am:"alle", pos:0, gruppe:gid, gen:true, updatedAt:Date.now() };
    if(t0.typ === "geh") p.gehen = a.dauer;
    if(t0.typ === "rad") p.radMin = a.dauer;
    if(t0.typ === "run" && a.laufen === "ein") p.laufStufe = true;
    if(t0.typ === "run" && sp.laufKm > 0) p.laufKm = sp.laufKm;
    if(k === 0){ p.assi = a; p.info = sp.info; p.sport = sp.sport; p.gruppeName = sp.name; p.gruppeNameRez = sp.nameRez; }
    neue.push(p);
  });
  neue.forEach(function(p, k){ liste.splice(pos + k, 0, p); });
  state.db.settings.programme = liste;
  var n = 0; neue.forEach(function(p){ pgOffen[p.id] = false; n += paKalender(p); });
  save();
  return { gid:gid, progs:neue, n:n, sp:sp };
}

/* ---------- Planende (2026-11-12): Abschlusskarte auf der Startseite ----------
   Ein Plan aus dem Assistenten, dessen letzter Termin vorbei ist (höchstens 21 Tage), ohne Termine ab heute: „Plan geschafft“ mit
   „Nächsten Block starten“ (dieselben TrainingsBLOCs, neue Termine ab heute - die Gewichte gelten weiter, weil sie je Übung gespeichert sind),
   „Neuen Plan erstellen“ und „Ausblenden“ (gemerkt je Planende: p.endeGesehen = letzter Termin). */
/* Gruppen für das Planende: Pläne aus dem Assistenten je Gruppe, eigene TrainingsBLOCs mit Wochenplan einzeln („p:“ + ID) (Test 3, P3) */
function paEndeGruppen(){
  var g = {}, eigene = [];
  programmListe().forEach(function(p){
    if(p.gen && p.gruppe) (g[p.gruppe] = g[p.gruppe] || []).push(p);
    else if(!p.gen && p.items.length && p.tage && p.tage.length){
      var l = kalListe().reduce(function(m, e){ return e.prog && e.prog.id === p.id && e.art !== "sport" && e.tag > m ? e.tag : m; }, "");
      eigene.push({ p:p, l:l });
    }
  });
  /* Test 10, V3: eigene TrainingsBLOCs, die innerhalb derselben Woche enden, sind ein Programm und werden zusammen verlängert */
  eigene.sort(function(a, b){ return a.l < b.l ? -1 : a.l > b.l ? 1 : 0; });
  var c = null, cluster = [];
  eigene.forEach(function(x){
    if(c && x.l && c.l && (Date.parse(x.l) - Date.parse(c.l))/86400000 <= 6) c.ps.push(x.p);
    else { c = { l:x.l, ps:[x.p] }; cluster.push(c); }
  });
  cluster.forEach(function(q){ g["p:"+q.ps.map(function(p){ return p.id; }).join(",")] = q.ps; });
  return g;
}
function paEndeProgs(gid){ return gid.indexOf("p:") === 0 ? gid.slice(2).split(",").map(programmFinde).filter(Boolean) : paGruppe(gid); }
var PA_ENDE_QUOTE = 0.8, PA_ENDE_TAGE = 180;
function paPlanEnde(){
  /* Test 13, E: die Karte bleibt bis zu 180 Tage; nach mehr als 21 Tagen nur, wenn gerade kein anderer Plan läuft */
  var heute = kalTagKey(Date.now()), grenze = kalTagKey(Date.now() - PA_ENDE_TAGE*86400000), frisch = kalTagKey(Date.now() - 21*86400000), best = null, gruppen = paEndeGruppen(), laeuft = programmListe().some(progAktiv);
  Object.keys(gruppen).forEach(function(gid){
    var ids = gruppen[gid].map(function(p){ return p.id; });
    var ter = kalListe().filter(function(e){ return e.prog && ids.indexOf(e.prog.id) > -1 && e.art !== "sport"; });
    if(!ter.length || ter.some(function(e){ return e.tag > heute || (e.tag === heute && !kalErledigt(e)); })) return;   // auch am letzten Tag, sobald er erledigt ist
    var letzter = ter.reduce(function(m, e){ return e.tag > m ? e.tag : m; }, "");
    if(letzter < grenze || (letzter < frisch && laeuft) || gruppen[gid][0].endeGesehen === letzter) return;
    /* Test 6 P14: nur der aktuelle Block zählt (die letzten p.wochen Wochen), nicht alle Blöcke des Plans zusammen */
    var wo = gruppen[gid][0].wochen || 6, ab = kalTagKey(new Date(letzter).getTime() - wo*7*86400000), ter2 = ter.filter(function(e){ return e.tag > ab; });
    var ok = ter2.filter(kalErledigt).length;
    if(!best || letzter > best.letzter) best = { gid:gid, p:gruppen[gid][0], letzter:letzter, n:ok, m:ter2.length, tage:gid.indexOf("p:") === 0 ? gruppen[gid].length : 1 };
  });
  return best;
}
/* Ist heute der letzte Termin des Plans, zu dem dieser BLOC gehört? (Auswertung: „Letztes Training des Plans geschafft“) */
function paLetzterPlantag(planId){
  var heute = kalTagKey(Date.now()), gid = null, gr = paEndeGruppen();
  Object.keys(gr).forEach(function(k){ if(gr[k].some(function(p){ return p.items.indexOf("plan:"+planId) > -1; })) gid = k; });
  if(!gid) return false;
  var ids = gr[gid].map(function(p){ return p.id; });
  var ter = kalListe().filter(function(e){ return e.prog && ids.indexOf(e.prog.id) > -1 && e.art !== "sport"; });
  return ter.some(function(e){ return e.tag === heute; }) && !ter.some(function(e){ return e.tag > heute; });
}
function paPlanEndeHTML(){
  var en = paPlanEnde();
  if(!en) return "";
  var geschafft = en.m > 0 && en.n/en.m >= PA_ENDE_QUOTE;   // „geschafft“ erst ab 80 % (Test 4, Q6, Entscheidung Kevin)
  if(en.letzter < kalTagKey(Date.now() - 21*86400000)){   // länger her: sachlich „beendet“, verlängern oder neu erstellen
    var seit = kalTagDatum(en.letzter).toLocaleDateString(currentLang() === "en" ? "en-GB" : "de-DE", { day:"numeric", month:"numeric", year:"numeric" });
    return '<section class="card plan-ende" data-planende="'+esc(en.gid)+'"><div class="pe-kopf"><b>'+esc(pt("endeTitelBeendet"))+'</b></div>'+
      '<p>'+esc(pt("endeLang", { p:en.tage > 1 ? pt("endeTage", { n:en.tage }) : (en.p.gruppeName || en.p.name), d:seit }))+'</p>'+
      '<div class="pe-knoepfe"><button type="button" class="btn btn-primary" data-peweiter>'+esc(en.tage > 1 ? pt("endeAlle", { n:en.tage }) : pt("endeVerlaengern"))+'</button>'+
      '<button type="button" class="btn btn-secondary" data-peneu>'+esc(pt("endeNeu"))+'</button>'+
      '<button type="button" class="pe-aus" data-peaus>'+esc(pt("endeAus"))+'</button></div></section>';
  }
  return '<section class="card plan-ende" data-planende="'+esc(en.gid)+'"><div class="pe-kopf">'+(geschafft ? '<span class="pe-haken" aria-hidden="true">✓</span>' : '')+'<b>'+esc(pt(geschafft ? "endeTitel" : "endeTitelBeendet"))+'</b></div>'+
    '<p>'+esc(pt(geschafft ? "endeText" : en.n ? "endeTextBeendet" : "endeTextNull", { p:en.tage > 1 ? pt("endeTage", { n:en.tage }) : (en.p.gruppeName || en.p.name), n:en.n, m:en.m }))+'</p>'+
    '<div class="pe-knoepfe"><button type="button" class="btn btn-primary" data-peweiter>'+esc(en.tage > 1 ? pt("endeAlle", { n:en.tage }) : pt(geschafft ? "endeWeiter" : "endeWiederholen"))+'</button>'+
    '<button type="button" class="btn btn-secondary" data-peneu>'+esc(pt("endeNeu"))+'</button>'+
    '<button type="button" class="pe-aus" data-peaus>'+esc(pt("endeAus"))+'</button></div></section>';
}
/* Test 14, E: beim Verlängern knüpft die Laufdistanz an die zuletzt erledigten Läufe an (die höhere der letzten zwei, weil der letzte in einer Leichtwoche liegen kann) */
function paLaufAnknuepfen(p){
  if(!(p.laufKm > 0)) return;
  var l = kalListe().filter(function(e){ return e.art === "run" && e.prog && e.prog.id === p.id && e.km > 0 && kalErledigt(e); }).sort(function(a, b){ return a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0; });
  if(!l.length) return;
  var km = Math.max.apply(null, l.slice(-2).map(function(e){ return e.km; }));
  if(km > p.laufKm) p.laufKm = km;
}
function paPlanEndeBinden(neu){
  var box = app.querySelector("[data-planende]"), en = box ? paPlanEnde() : null;
  if(!en) return;
  function gesehen(){ paEndeProgs(en.gid).forEach(function(p){ p.endeGesehen = en.letzter; }); save(); }
  box.querySelector("[data-peweiter]").addEventListener("click", function(){
    var n = 0; paEndeProgs(en.gid).forEach(function(p){ paLaufAnknuepfen(p); n += programmUebernehmen(p); });   // Assistent: mit Leichtwoche (paKalender), eigener Plan: Wochenplan
    showToast(pt("endeOk", { n:n, w:en.p.wochen || 6 })); neu();
  });
  box.querySelector("[data-peneu]").addEventListener("click", function(){ gesehen(); paOeffnen(null); });
  box.querySelector("[data-peaus]").addEventListener("click", function(){ gesehen(); neu(); });
}

/* ---------- Fenster ---------- */
var paA = null, paIdx = 0, paEdit = null, paZurUebers = false, paRoot = null;
function paSchritte(){
  return [
    { id:"ziele", art:"multi", opt:[["muskel", "dumbbell"], ["kraft", "bolt"], ["abnehmen", "flame"], ["ausdauer", "run"], ["allgemein", "check"], ["beweglich", "stretch"]], pre:"z_", sub:1, spalten:2, key:"ziele" },
    { id:"fokus", art:"figur", opt_:1 },
    { id:"niveau", art:"eins", opt:[["gar", "zzz"], ["unreg", "wave"], ["n12", "one"], ["n3", "many"]], pre:"n_", sub:1, key:"niveau" },
    { id:"schwer", art:"eins", opt:[["anfaenger", "zzz"], ["leicht", "wave"], ["mittel", "one"], ["schwer", "many"]], pre:"s_", sub:1, key:"schwer" },
    { id:"tage", art:"tage" },
    { id:"dauer", art:"eins", opt:[[20, "t20"], [30, "t30"], [45, "t45"], [60, "t60"]], pre:"d_", spalten:2, key:"dauer" },
    { id:"train", art:"multi", opt:TRAIN_ARTEN.map(function(x){ return [x, "foto"]; }), pre:"trArt_", key:"train", foto:1, sub2:"t_" },   // vor den Geräten (Kevin 29.12.): die Trainingsart graut dort aus, was nicht dazugehört
    { id:"ausr", art:"multi", opt:[["keine", "no"]].concat(AUSR_IDS.filter(function(x){ return x !== "heim"; }).map(function(x){ return [x, "ausr"]; })), pre:"stGer_", exkl:"keine", chips:1, key:"ausr", t:1 },
    { id:"bereiche", art:"bereiche" },
    { id:"einschr", art:"multi", opt:[["keine", "ok"], ["knie", "knee"], ["huefte", "hip"], ["schulter", "shoulder"], ["ellbogen", "elbow"], ["handgelenk", "wrist"], ["sprung", "ankle"]], pre:"e_", exkl:"keine", chips:1, key:"einschr" },
    { id:"impact", art:"eins", opt:[["gerne", "jump"], ["schonend", "soft"]], pre:"i_", sub:1, key:"impact" },
    { id:"sport", art:"sport", opt_:1 },
    { id:"fertig", art:"fertig" }
  ].filter(function(s){ return s.id !== "sport" || (paA && paA.sport); });   // „Anderer Sport“ wird nicht mehr gefragt (Kevin 29.12.); ältere Pläne behalten ihn und können ihn hier entfernen
}
/* Geräte im Assistenten wie im Baukasten: grau, was zur gewählten Trainingsart nicht gehört. Antippen nimmt die passende Trainingsart dazu, die Mehrfachauswahl bleibt */
function paGrau(id, a, frei){
  if(!a.train.length) return "";
  if(id === "keine") return a.train.indexOf("body") < 0 && a.ausr.indexOf("keine") < 0 ? "body" : "";
  return ausrGrau(id, a.ausr, a.train, frei) ? ausrHeimat(id) : "";
}
var PA_ICO = {
  dumbbell:'<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>', bolt:'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', flame:'<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2.2 2 2.5C11 9 11 6 12 3z"/>',
  bike:'<circle cx="5.6" cy="16" r="4.1" stroke-width="1.5"/><circle cx="18.4" cy="16" r="4.1" stroke-width="1.5"/><path stroke-width="1.5" d="M5.6 16L9.4 9h5.8l3.2 7M9.4 9l2.8 7 3-7M8 8.8h2.8M15.2 9l-.9-3h2.4"/>',
  run:'<circle cx="14" cy="4.5" r="2"/><path d="M6 21l3-6 3 2v5M9 15l1-4 4-1 2 3 3 1M10 11L8 8"/>', check:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
  stretch:'<circle cx="12" cy="4.5" r="2"/><path d="M5 5.5l7 3 7-3M12 8.5v5M12 13.5l-5 6.5M12 13.5l5 6.5"/>', all:'<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  zzz:'<path d="M5 6h6l-6 6h6M13 13h6l-6 6h6"/>', wave:'<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>', one:'<path d="M12 5v14M9 8l3-3"/>', many:'<path d="M7 6v12M12 6v12M17 6v12"/>',
  t20:'<circle cx="12" cy="13" r="7"/><path d="M12 13V9M10 3h4"/>', t30:'<circle cx="12" cy="13" r="7"/><path d="M12 13V9M10 3h4"/>', t45:'<circle cx="12" cy="13" r="7"/><path d="M12 13V9M10 3h4"/>', t60:'<circle cx="12" cy="13" r="7"/><path d="M12 13V9M10 3h4"/>',
  ok:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>', knee:'<path d="M9 3l2 7-3 4 4 7M13 10l4 2"/>', hip:'<path d="M5 6c2 2 4.5 3 7 3s5-1 7-3"/><circle cx="12" cy="13" r="2.5"/><path d="M9.5 14l-2 7M14.5 14l2 7"/>', elbow:'<path d="M5 5l6 8h8"/><circle cx="11" cy="13" r="1.6"/>', neck:'<circle cx="12" cy="6" r="3"/><path d="M10.5 9v4M13.5 9v4M6 20c0-4 2.7-7 6-7s6 3 6 7"/>', shoulder:'<circle cx="12" cy="6" r="2.5"/><path d="M4 18c0-5 3.5-8.5 8-8.5s8 3.5 8 8.5"/>', wrist:'<path d="M7 20v-7l-2-3a2 2 0 0 1 3-2l2 2V5a1.5 1.5 0 0 1 3 0v4"/>', ankle:'<path d="M9 3v10l-4 3v4h12v-3l-5-2V3"/>',
  jump:'<path d="M12 19V7M7 11l5-5 5 5M6 21h12"/>', soft:'<path d="M4 17c3-5 6-5 8 0s5 5 8-2"/>', no:'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>', cal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  mg:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>'
};
function paIcoOpt(s, id, ico){
  if(ico === "ausr") return STUDIO_GERAET_ICON[id] || STUDIO_AUSR_ICON[id] || PA_ICO.dumbbell;
  return PA_ICO[ico] || PA_ICO.check;
}
function paOptName(s, id){ return s.t ? (id === "keine" ? pt("g_keine") : t(s.pre + id)) : (s.pre === "trArt_" ? t("trArt_" + id) : pt(s.pre + id)); }
/* B-04: Name einer Muskelgruppe (Fokus) */
function paGrpName(g){ var m = MUSKEL_GRP.filter(function(x){ return x.id === g; })[0]; return m ? t(m.key) : g; }
/* B-04: Fokus-Gruppen, für die nach den Einschränkungen keine Kraftübung bleibt (auch nicht über Beine/Po) */
function paFokusLeer(a){
  var gr = a.fokus.filter(function(f){ return f !== "ausgew"; });
  if(!gr.length || !paGefiltert(a)) return [];
  var k = paPools(a).kraft;
  return gr.filter(function(g){ return !(k[g] || []).length && !(k[g === "po" ? "beine" : g === "beine" ? "po" : g] || []).length; });
}
/* B-04: blinkendes i am Fokus vor dem Erstellen, wenn ein Fokus leer bleibt */
function paFokusLeerI(a){
  var leer = paFokusLeer(a);
  if(!leer.length) return "";
  var e = a.einschr.map(function(x){ return pt("e_" + x); }).join(", ") || pt("i_schonend");
  return '<div class="pa-zeile-i">'+infoIHTML("pa-fokusleer", leer.map(function(g){ return pt("fokusEinschr", { g:paGrpName(g), e:e }); }).join(" "), { akut:true })+'</div>';
}
/* B-04: Sätze für den Plan, wenn ein Fokus in allen Kraft-BLOCs fehlt */
function paFokusFehltText(sp, a){
  return (sp.fokusFehlt || []).map(function(f){
    var g = paGrpName(f.g);
    if(f.grund === "sport" && a.sport) return pt("fokusSport", { g:g, s:a.sport.name });
    if(f.grund === "einschr") return pt("fokusEinschr", { g:g, e:a.einschr.map(function(x){ return pt("e_" + x); }).join(", ") || pt("i_schonend") });
    return pt("fokusTage", { g:g });
  }).join(" ");
}
function paZusammen(a){
  var tn = a.tage.map(progTagName).join(" "), bereicheT = a.bereiche.map(function(b){
    var x = pt("b_" + b);
    if(b === "run" && a.laufen) x += " · " + pt("l_" + a.laufen);   // S4: keine doppelte Klammer („Run (Einsteiger (Geh-Lauf))“)
    return x; }).join(", ");
  return [
    ["ziele", pt("k_ziele"), a.ziele.map(function(z){ return pt("z_" + z); }).join(", ") || "–"],
    ["fokus", pt("k_fokus"), a.zonen.length ? a.zonen.map(kkName).join(", ") : pt("keinFokus")],
    ["niveau", pt("k_niveau"), a.niveau ? pt("n_" + a.niveau) : "–"],
    ["schwer", pt("k_schwer"), a.schwer ? pt("s_" + a.schwer) : "–"],
    ["tage", pt("k_tage"), tn || "–"],
    ["dauer", pt("k_dauer"), a.dauer ? pt("d_" + a.dauer) : "–"],
    ["train", pt("k_train"), a.train.map(function(x){ return t("trArt_" + x); }).join(", ") || "–"],
    ["ausr", pt("k_ausr"), a.ausr.map(function(x){ return x === "keine" ? pt("g_keine") : t("stGer_" + x); }).join(", ") || "–"],
    ["bereiche", pt("k_bereiche"), bereicheT || "–"],
    ["einschr", pt("k_einschr"), a.einschr.length ? a.einschr.map(function(e){ return pt("e_" + e); }).join(", ") : pt("e_keine")],
    ["impact", pt("k_impact"), a.impact ? pt("i_" + a.impact) : "–"],
    ["sport", pt("k_sport"), a.sport ? a.sport.name + " · " + progTagName(a.sport.tag) : pt("sp_keiner")]
  ].filter(function(z){ return z[0] !== "sport" || a.sport; });
}
function paOptHTML(s, o, an){
  var id = String(o[0]), name = paOptName(s, o[0]);
  if(s.foto) return '<button type="button" class="pa-opt pa-foto'+(an ? ' an' : '')+'" data-pa-opt="'+esc(id)+'" aria-pressed="'+an+'"><img src="'+TRAIN_FOTO[id]+'" alt="" draggable="false"><span class="pa-fotot"><b>'+esc(name)+'</b><small>'+esc(pt("t_" + id))+'</small></span><i class="pa-haken" aria-hidden="true">'+svgIcon('<path d="M5 12.5l4.5 4.5L19 7"/>')+'</i></button>';
  return '<button type="button" class="pa-opt'+(an ? ' an' : '')+'" data-pa-opt="'+esc(id)+'" aria-pressed="'+an+'"><span class="pa-ico">'+svgIcon(paIcoOpt(s, o[0], o[1]))+'</span><span class="pa-ot"><b>'+esc(name)+'</b>'+((s.sub || s.pre === "z_") ? '<small>'+esc(pt(s.pre + o[0] + "_s"))+'</small>' : "")+'</span><i class="pa-haken" aria-hidden="true">'+svgIcon('<path d="M5 12.5l4.5 4.5L19 7"/>')+'</i></button>';
}
function paZeichnen(){
  var steps = paSchritte(), idx = Math.max(0, Math.min(paIdx, steps.length - 1)), s = steps[idx], a = paA, sichtbar = steps.length;
  var h = '<div class="confirm-overlay pa-overlay"><div class="confirm-sheet pa-sheet" role="dialog" aria-label="'+esc(pt("titel"))+'">'+
    '<div class="pa-kopf">'+(idx > 0 && !paZurUebers ? '<button type="button" class="pa-x pa-zurueck" data-pa-zurueck2 aria-label="'+esc(pt("zurueckPfeil"))+'">'+svgIcon('<path d="M15 5l-7 7 7 7"/>')+'</button>' : '<span class="pa-x leer" aria-hidden="true"></span>')+'<span class="pa-zaehler">'+
    esc(s.art === "fertig" ? pt("uebersicht") : pt("frageVon", { n:idx + 1, m:sichtbar - 1 }))+'</span>'+
    '<button type="button" class="pa-x" data-pa-x aria-label="'+esc(pt("abbrechen"))+'">'+svgIcon('<path d="M6 6l12 12M18 6L6 18"/>')+'</button></div>'+
    '<div class="pa-balken" role="progressbar" aria-valuemin="1" aria-valuemax="'+(sichtbar - 1)+'" aria-valuenow="'+Math.min(idx + 1, sichtbar - 1)+'">'+steps.slice(0, sichtbar - 1).map(function(x, k){ return '<i class="'+(k < idx || s.art === "fertig" ? 'fertig' : k === idx ? 'jetzt' : '')+'"></i>'; }).join("")+'</div>'+
    '<h3 class="pa-titel">'+esc(pt("q_" + s.id))+'</h3><p class="pa-hinweis">'+esc(pt("h_" + s.id))+'</p><div class="pa-body" data-pa-body>';
  var weiterOk = true;
  if(s.art === "eins" || s.art === "multi"){
    var frei = s.id === "ausr" ? ausrFrei(a.train) : null, grauDa = !!frei && s.opt.some(function(o){ return paGrau(o[0], a, frei); });
    if(s.art === "multi") h += '<p class="pa-mehrere">'+esc(pt("mehrere"))+(grauDa ? ' '+infoIHTML("ausr-grau", t("ausrGrauHint"), { einmal:true }) : '')+'</p>';
    var gew = s.art === "eins" ? a[s.key] : selArr(a[s.key]).map(String);
    h += '<div class="pa-opts'+(s.chips ? ' chips' : '')+(s.spalten === 2 ? ' zwei' : '')+(s.foto ? ' fotos' : '')+'" role="'+(s.art === "eins" ? "radiogroup" : "group")+'">'+s.opt.map(function(o){
      var an = s.id === "einschr" && o[0] === "keine" ? !a.einschr.length : s.id === "fokus" && o[0] === "ausgew" ? (a.fokus.indexOf("ausgew") > -1 || !a.fokus.length) : (s.art === "eins" ? String(gew) === String(o[0]) : gew.indexOf(String(o[0])) > -1);
      var nein = s.id === "schwer" && o[0] === "schwer" && !paSchwerErlaubt(a);
      var b = paOptHTML(s, o, an), heimat = frei ? paGrau(o[0], a, frei) : "";
      if(heimat) b = b.replace('<button type="button" class="pa-opt', '<button type="button" data-heimat="'+heimat+'" aria-label="'+esc(paOptName(s, o[0])+" · "+t("ausrGrauArt", { art:t("trArt_"+heimat) }))+'" class="pa-opt grau');
      return nein ? b.replace('<button type="button" class="pa-opt', '<button type="button" disabled title="'+esc(pt("schwerNein"))+'" class="pa-opt aus') : b;
    }).join("")+'</div>';
    weiterOk = s.opt_ ? true : (s.art === "eins" ? !!gew && String(gew) !== "" : (s.id === "einschr" ? true : gew.length > 0));
  } else if(s.art === "figur"){
    h += kkMuskelHTML("data-pazone", "data-pagrp", a.zonen, { ohneLabel:true });
    weiterOk = true;
  } else if(s.art === "tage"){
    h += '<div class="pa-tage" role="group">'+[0, 1, 2, 3, 4, 5, 6].map(function(d){ var an = a.tage.indexOf(d) > -1; return '<button type="button" class="pa-tag'+(an ? ' an' : '')+'" data-pa-tag="'+d+'" aria-pressed="'+an+'">'+esc(progTagName(d))+'</button>'; }).join("")+'</div>'+
      '<p class="pa-summe">'+esc(a.tage.length ? pt("tagePro", { n:a.tage.length }) : "")+'</p>';
    weiterOk = a.tage.length > 0;
  } else if(s.art === "bereiche"){
    h += '<p class="pa-mehrere">'+esc(pt("mehrere"))+'</p><div class="pa-opts" role="group">'+[["workout", "dumbbell"], ["run", "run"], ["bike", "bike"], ["mobility", "stretch"]].map(function(o){
      var an = a.bereiche.indexOf(o[0]) > -1, sub = "";
      if(an && o[0] === "run") sub = '<div class="pa-sub" role="radiogroup">'+[["ein", "l_ein"], ["reg", "l_reg"]].map(function(x){ return '<button type="button" class="pa-chip'+(a.laufen === x[0] ? ' an' : '')+'" data-pa-lauf="'+x[0]+'" aria-pressed="'+(a.laufen === x[0])+'">'+esc(pt(x[1]))+'</button>'; }).join("")+'</div>';
      return '<div class="pa-grp"><button type="button" class="pa-opt'+(an ? ' an' : '')+'" data-pa-bereich="'+o[0]+'" aria-pressed="'+an+'"><span class="pa-ico">'+svgIcon(PA_ICO[o[1]])+'</span><span class="pa-ot"><b>'+esc(pt("b_" + o[0]))+'</b><small>'+esc(pt("b_" + o[0] + "_s"))+'</small></span><i class="pa-haken" aria-hidden="true">'+svgIcon('<path d="M5 12.5l4.5 4.5L19 7"/>')+'</i></button>'+sub+'</div>';
    }).join("")+'</div>';
    weiterOk = a.bereiche.length > 0;
  } else if(s.art === "sport"){
    var sp = a.sport || { name:"", tag:-1 };
    h += '<input type="text" class="pa-eingabe" data-pa-sportname maxlength="24" value="'+esc(sp.name)+'" placeholder="'+esc(pt("sp_name"))+'" autocomplete="off">'+
      '<div class="pa-tage kl" role="group" aria-label="'+esc(pt("sp_tag"))+'">'+[0, 1, 2, 3, 4, 5, 6].map(function(d){ var an = sp.tag === d; return '<button type="button" class="pa-tag'+(an ? ' an' : '')+'" data-pa-sporttag="'+d+'" aria-pressed="'+an+'">'+esc(progTagName(d))+'</button>'; }).join("")+'</div>';
    weiterOk = !a.sport || (a.sport.name && a.sport.tag >= 0) || !a.sport.name;
  } else if(s.art === "fertig"){
    var sp2 = null, geht = paVollstaendig(a);
    if(geht){ try { sp2 = paErzeuge(a); } catch(err){ sp2 = null; } }
    var fehlt = [];
    if(sp2 && a.bereiche.indexOf("workout") > -1){   // gewählte Geräte, die im fertigen Plan gar nicht vorkommen (z. B. Langhantel, aber nur Trainingsart Körpergewicht)
      var benutzt = {};
      (sp2.tage || []).forEach(function(tg){ (tg.teile || []).forEach(function(te){ ((te.bloc && te.bloc.ids) || []).forEach(function(id){ var ex = findExercise(id); if(ex) exAusr(ex).forEach(function(g){ benutzt[g] = true; }); }); }); });
      fehlt = a.ausr.filter(function(x){ return x !== "keine" && !benutzt[x]; });
    }
    h += (fehlt.length ? '<p class="pa-warn" role="note">'+esc(pt(fehlt.length > 1 ? "geraetFehltN" : "geraetFehlt", { g:fehlt.map(function(x){ return t("stGer_" + x); }).join(", ") }))+'</p>' : '')+
      (sp2 ? '<div class="pa-vorschau"><b>'+esc(sp2.name)+'</b><small>'+esc(pt("einheitenSumme", { n:sp2.nTage, m:a.wochen }))+'</small><small>'+esc(pt("who", { m:sp2.minuten, k:sp2.kraftTage, kt:pt(sp2.kraftTage === 1 ? "kraftTag1" : "kraftTagN", { k:sp2.kraftTage }) })+(sp2.minuten < 150 ? " "+pt("whoRest") : ""))+'</small></div>' : "")+
      '<div class="pa-liste">'+paZusammen(a).map(function(r){ return '<button type="button" class="pa-zeile" data-pa-sprung="'+r[0]+'"><span>'+esc(r[1])+'</span><b>'+esc(r[2])+'</b><i>'+esc(pt("aendern"))+'</i></button>'+(r[0] === "fokus" ? paFokusLeerI(a) : ""); }).join("")+'</div>'+
      '<details class="pa-mehr"'+(paEdit ? ' open' : '')+'><summary>'+esc(pt("mehr"))+'</summary><div class="pa-mehr-in"><div class="pa-label">'+esc(pt("alter"))+'</div><div class="pa-chips">'+
        [["u50", "a_u50"], ["50", "a_50"], ["65", "a_65"]].map(function(x){ return '<button type="button" class="pa-chip'+(a.alter === x[0] ? ' an' : '')+'" data-pa-alter="'+x[0]+'" aria-pressed="'+(a.alter === x[0])+'">'+esc(pt(x[1]))+'</button>'; }).join("")+
        '</div><div class="pa-label">'+esc(pt("wochenT"))+'</div><div class="pa-chips">'+[4, 6, 8].map(function(w){ return '<button type="button" class="pa-chip'+(a.wochen === w ? ' an' : '')+'" data-pa-wochen="'+w+'" aria-pressed="'+(a.wochen === w)+'">'+esc(pt("wochenN", { n:w }))+'</button>'; }).join("")+'</div></div></details>';
    weiterOk = geht;
  }
  var letzte = s.art === "fertig";
  h += '</div>'+(!weiterOk && !letzte ? '<p class="pa-sperre" role="status">'+esc(pt("waehleMind"))+'</p>' : "")+(letzte ? '<p class="pa-lokal">'+esc(pt("lokal"))+'</p>' : "")+'<div class="pa-fuss">'+
    '<button type="button" class="btn btn-secondary" data-pa-zurueck>'+esc(idx === 0 ? pt("abbrechen") : pt("zurueck"))+'</button>'+
    '<button type="button" class="btn btn-primary" data-pa-weiter'+(weiterOk ? '' : ' disabled')+'>'+esc(letzte ? (paEdit ? pt("uebernehmen") : pt("fertigBtn")) : (s.opt_ && !paHatAntwort(s, a) ? pt("ueberspringen") : pt("weiter")))+'</button></div></div></div>';
  paRoot.innerHTML = h;
  paBinden(s, idx, steps);
}
function paHatAntwort(s, a){
  if(s.id === "fokus") return a.zonen.length > 0;
  if(s.id === "sport") return !!(a.sport && a.sport.name);
  return true;
}
function paWeiter(){
  if(paZurUebers){ paZurUebers = false; paIdx = paSchritte().length - 1; }
  else paIdx = Math.min(paSchritte().length - 1, paIdx + 1);
  paZeichnen();
}
function paBinden(s, idx, steps){
  var a = paA;
  function schliessen(){ paRoot.innerHTML = ""; paA = null; paEdit = null; }
  function abbrechen(){
    var begonnen = a.ziele.length || a.tage.length || a.train.length;
    if(!begonnen || paEdit) return schliessen();
    confirmSheet(pt("abbruchQ"), pt("abbruchT"), pt("verwerfen"), schliessen, paZeichnen, pt("weiterMachen"));   // doch nicht: die Antworten bleiben
  }
  paRoot.querySelector("[data-pa-x]").addEventListener("click", abbrechen);
  paRoot.querySelector(".pa-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("pa-overlay")) abbrechen(); });
  paRoot.querySelector("[data-pa-zurueck]").addEventListener("click", function(){
    if(paZurUebers){ paZurUebers = false; paIdx = steps.length - 1; return paZeichnen(); }
    if(idx === 0) return abbrechen();
    paIdx = idx - 1; paZeichnen();
  });
  var zp = paRoot.querySelector("[data-pa-zurueck2]");
  if(zp) zp.addEventListener("click", function(){ paIdx = idx - 1; paZeichnen(); });
  paRoot.querySelector("[data-pa-weiter]").addEventListener("click", function(){
    if(s.art === "fertig") return paLaden();
    if(s.id === "sport" && a.sport && (!a.sport.name || a.sport.tag < 0)) a.sport = a.sport.name ? a.sport : null;
    if(s.id === "niveau" && !a.schwer) a.schwer = paSchwerStandard(a);
    paWeiter();
  });
  paRoot.querySelectorAll("[data-pa-opt]").forEach(function(b){
    b.addEventListener("click", function(){
      var v = b.getAttribute("data-pa-opt"), k = s.key;
      if(s.art === "eins"){
        a[k] = k === "dauer" ? +v : v;
        paZeichnen();   // Auswahl nur markieren: weiter geht es erst mit dem Knopf „Weiter“
        return;
      }
      var l = selArr(a[k]).map(String);
      if(s.exkl && v === s.exkl){ l = v === "keine" && s.id !== "ausr" ? [] : [v]; }   // Test 13, A
      else { l = l.filter(function(x){ return x !== s.exkl; }); var i = l.indexOf(v); if(i > -1) l.splice(i, 1); else l.push(v); }
      a[k] = l;
      if(k === "ziele") a.ziel = l[0] || "";
      var hm = b.getAttribute("data-heimat");
      if(hm && l.indexOf(v) > -1 && a.train.indexOf(hm) < 0) a.train = TRAIN_ARTEN.filter(function(x){ return x === hm || a.train.indexOf(x) > -1; });   // graues Gerät: seine Trainingsart kommt dazu
      if(k === "train") a.ausr = a.ausr.filter(function(x){ return x === "keine" ? l.indexOf("body") > -1 || !l.length : true; }).filter(function(x){ return x === "keine" || ausrBereinigt(l, [x]).length; });   // Geräte, die es in der neuen Auswahl nicht gibt, fallen heraus
      paZeichnen();
    });
  });
  paRoot.querySelectorAll("[data-pazone]").forEach(function(b){ b.addEventListener("click", function(){ a.zonen = kkNorm(selToggle(a.zonen, b.getAttribute("data-pazone"))); a.fokus = []; paZeichnen(); }); });
  paRoot.querySelectorAll("[data-pagrp]").forEach(function(b){ b.addEventListener("click", function(){ a.zonen = kkNorm(kkGrpToggle(a.zonen, b.getAttribute("data-pagrp"))); a.fokus = []; paZeichnen(); }); });
  paRoot.querySelectorAll("[data-kkmodus]").forEach(function(b){ b.addEventListener("click", function(){ setTimeout(paZeichnen, 0); }); });   // Figur: Grob/Fein
  paRoot.querySelectorAll("[data-pa-bereich]").forEach(function(b){ b.addEventListener("click", function(){
    var v = b.getAttribute("data-pa-bereich"), l = a.bereiche.slice(), i = l.indexOf(v);
    if(i > -1) l.splice(i, 1); else l.push(v);
    a.bereiche = l; if(v === "run" && l.indexOf("run") > -1 && !a.laufen) a.laufen = "ein"; paZeichnen();
  }); });
  paRoot.querySelectorAll("[data-pa-lauf]").forEach(function(b){ b.addEventListener("click", function(){ a.laufen = b.getAttribute("data-pa-lauf"); paZeichnen(); }); });
  paRoot.querySelectorAll("[data-pa-tag]").forEach(function(b){ b.addEventListener("click", function(){
    var d = +b.getAttribute("data-pa-tag"), i = a.tage.indexOf(d); if(i > -1) a.tage.splice(i, 1); else if(a.tage.length < 6) a.tage.push(d); a.tage.sort(function(x, y){ return x - y; }); paZeichnen();
  }); });
  var nm = paRoot.querySelector("[data-pa-sportname]");
  if(nm) nm.addEventListener("input", function(){ var v = nm.value.slice(0, 24); a.sport = { name:v, tag:a.sport ? a.sport.tag : -1 }; var wb = paRoot.querySelector("[data-pa-weiter]"); if(wb){ wb.textContent = v.trim() ? pt("weiter") : pt("ueberspringen"); wb.disabled = !!v.trim() && (!a.sport || a.sport.tag < 0); } });
  paRoot.querySelectorAll("[data-pa-sporttag]").forEach(function(b){ b.addEventListener("click", function(){
    var d = +b.getAttribute("data-pa-sporttag"), nme = nm ? nm.value.slice(0, 24) : (a.sport ? a.sport.name : ""); a.sport = { name:nme, tag:d }; paZeichnen();
    var n2 = paRoot.querySelector("[data-pa-sportname]"); if(n2) n2.value = nme;
  }); });
  var sw = paRoot.querySelector("[data-pa-weiter]");
  if(s.id === "sport" && sw){ sw.disabled = !!(a.sport && a.sport.name && a.sport.name.trim() && a.sport.tag < 0); }
  paRoot.querySelectorAll("[data-pa-alter]").forEach(function(b){ b.addEventListener("click", function(){ a.alter = b.getAttribute("data-pa-alter"); paZeichnen(); var o2 = paRoot.querySelector(".pa-mehr"); if(o2) o2.open = true; }); });
  paRoot.querySelectorAll("[data-pa-wochen]").forEach(function(b){ b.addEventListener("click", function(){ a.wochen = +b.getAttribute("data-pa-wochen"); paZeichnen(); var o2 = paRoot.querySelector(".pa-mehr"); if(o2) o2.open = true; }); });
  paRoot.querySelectorAll("[data-pa-sprung]").forEach(function(b){ b.addEventListener("click", function(){
    var id = b.getAttribute("data-pa-sprung"), st = paSchritte(), i = st.map(function(x){ return x.id; }).indexOf(id);
    if(i > -1){ paIdx = i; paZurUebers = true; paZeichnen(); }
  }); });
}
function paLaden(){   // kurzer Ladezustand, damit das Zusammenstellen spürbar ist
  var a = paSauber(paA);
  if(!paVollstaendig(a)) return;
  paRoot.innerHTML = '<div class="confirm-overlay pa-overlay"><div class="confirm-sheet pa-sheet pa-ende" role="status"><div class="pa-ring" aria-hidden="true"></div><h3 class="pa-titel">'+esc(pt("bauen"))+'</h3></div></div>';
  var kurz = false; try { kurz = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(err){}
  setTimeout(paFertig, kurz ? 0 : 700);
}
function paFertig(){
  var a = paSauber(paA), ersetze = paEdit;
  if(!paVollstaendig(a)) return;
  var res;
  try { res = paAnlegen(a, ersetze); } catch(err){ showToast(t("fileError")); return; }
  var fehlt = paFokusFehltText(res.sp, a);   // B-04
  state.db.settings.ruecksicht = a.einschr.filter(function(e){ return RUECKSICHT_IDS.indexOf(e) > -1; }).concat(a.impact === "schonend" ? ["impact"] : []); save();   // B-10: die Antwort gilt danach überall
  var tageText = res.progs.map(function(p){ return '<div class="pa-wz"><span>'+esc(progTagName(p.tage[0]))+'</span><b>'+esc(p.name.replace(/^(.*?) · (?:Tag|Day) (\d+) · .*$/, "$2 · $1"))+'</b></div>'; }).join("");
  paRoot.innerHTML = '<div class="confirm-overlay pa-overlay"><div class="confirm-sheet pa-sheet pa-ende" role="dialog" aria-label="'+esc(pt("erstellt"))+'">'+
    '<div class="pa-haken-gross" aria-hidden="true">'+svgIcon('<path d="M5 12.5l4.5 4.5L19 7"/>')+'</div><h3 class="pa-titel">'+esc(ersetze ? pt("angepasst") : pt("erstellt"))+'</h3>'+
    '<p class="pa-hinweis">'+esc(res.sp.name)+' · '+esc(pt("inKalenderOk", { n:res.n }))+
      (fehlt ? ' '+infoIHTML("pa-fokusfehlt", fehlt, { akut:true, knopf:pt("planAnpassen"), aktion:function(){ paRoot.innerHTML = ""; paOeffnen(a, res.gid); } }) : '')+'</p>'+
    '<div class="pa-punkte" aria-hidden="true">'+[0, 1, 2, 3, 4, 5, 6].map(function(d){ var an = res.progs.some(function(p){ return p.tage.indexOf(d) > -1; }); return '<span class="'+(an ? 'an' : '')+'"><i></i><small>'+esc(progTagName(d))+'</small></span>'; }).join("")+'</div>'+
    '<div class="pa-woche">'+tageText+'</div>'+
    '<p class="pa-lokal">'+esc(pt("spaeter"))+'</p>'+
    '<div class="pa-fuss stapel"><button type="button" class="btn btn-primary" data-pa-ansehen>'+esc(pt("ansehen"))+'</button>'+
    '<button type="button" class="btn btn-secondary" data-pa-kalaus>'+esc(pt("ausKalender"))+'</button>'+
    '<button type="button" class="btn btn-secondary" data-pa-ok>'+esc(pt("fertig"))+'</button></div></div></div>';
  function zu(){ paRoot.innerHTML = ""; paA = null; paEdit = null; var rt = parseHash()[0]; if(rt === "koerper") renderKoerper(); }
  paRoot.querySelector("[data-pa-ok]").addEventListener("click", zu);
  paRoot.querySelector("[data-pa-ansehen]").addEventListener("click", function(){ paRoot.innerHTML = ""; paA = null; paEdit = null; if(parseHash()[0] === "koerper") renderKoerper(); else go("#koerper"); });
  paRoot.querySelector("[data-pa-kalaus]").addEventListener("click", function(){ var n = paKalenderGruppeAus(res.gid); showToast(pt("ausKalenderOk", { n:n })); zu(); });
}
/* Test 20, J: System-Zurück (Android) im Assistenten = eine Frage zurück wie der Knopf; bei der ersten Frage wird gefragt. true = behandelt */
function paGeste(){
  var b = document.querySelector("#overlayRoot .pa-overlay [data-pa-zurueck]");
  if(!b || !paA) return false;
  b.click();
  return true;
}
/* Einstieg: neuer Plan (a = null) oder Anpassen (a = gespeicherte Antworten, ersetze = Gruppen-ID des Plans) */
function paOeffnen(a, ersetze){
  paRoot = document.getElementById("overlayRoot");
  paA = a ? paSauber(a) : paSauber(null); paEdit = ersetze || null; paZurUebers = false;
  paIdx = ersetze ? paSchritte().length - 1 : 0;
  paZeichnen();
}
