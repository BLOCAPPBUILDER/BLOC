/* ============ Protein-Tracker (Tools › Protein, 2026-10-24) ============
   Oben: Tagessumme in Gramm und Kalorienbedarf (Schätzung), darunter das Mengenfeld, die Favoriten (Sterne im Katalog), der Katalog nach Rubriken mit Suche (zugeklappt) und die heutigen Einträge.
   Seltenes (eigener Button, Kombi, Gramm eintippen, Woche, Bedarf, Erklärung) steht eingeklappt darunter.
   Beim ersten Öffnen fragt ein Bildschirm Gewicht, Größe, Alter, Geschlecht und Aktivität (dieselben Körperdaten wie unter Fortschritt, settings.koerper).
   Alles lokal in settings.protein - nichts verlässt das Gerät. Kein Barcode-Scanner: Er bräuchte eine Produktdatenbank im Netz und bräche das Versprechen.
   Keine Erinnerung ums Training, keine rote Warnung. Texte dieser Seite stehen in PROT_T (Deutsch und Englisch). */
var PROT_T = {
  de: {
    titel:"Protein-Tracker", kachelSub:"Tagesziel und Schnellbuttons", heute:"Heute", von:"von {g} g", noch:"noch {g} g", erreicht:"Ziel erreicht",
    rueck:"Rückgängig", schnell:"Schnellbuttons", schnellHint:"", katalog:"Katalog", favoriten:"Favoriten", favLeer:"Noch keine Favoriten. Tippe im Katalog auf ☆, dann steht das Lebensmittel hier.", favStern:"Als Favorit", katalogHint:"Ein Tipp trägt die Menge oben ein, ☆ macht das Lebensmittel zum Favoriten. Fleisch und Fisch: roh gewogen, wenn nichts anderes dabeisteht. „ca.“ heißt Richtwert, schau dort auf die Packung.",
    rub_milch:"Milch & Quark", rub_kaese:"Käse", rub_wurst:"Wurst & Aufschnitt", rub_fleisch:"Fleisch & Geflügel", rub_fisch:"Fisch", rub_eier:"Eier", rub_huelsen:"Hülsenfrüchte & vegan", rub_getreide:"Getreide & Brot", rub_nuss:"Nüsse & Samen", rub_shake:"Shakes & Riegel", rub_weitere:"Weitere", azTitel:"A–Z durchblättern",
    tabWoche:"Woche", tabBedarf:"Bedarf", koerper:"Körperdaten", eigenBtn:"＋ Eigenes", subGramm:"Gramm", subEigen:"Eigener Button", subKombi:"Kombi", kombiLeer:"Lege zuerst einen eigenen Button an.",
    bedarfOnb:"Trage deine Daten oben in der Einrichtung ein oder tippe auf „Später“.", keineBeratung:"Keine medizinische Beratung.", schliessen:"Schließen",
    onbTitel:"Dein Bedarf", onbText:"Für dein Proteinziel und deinen Kalorienbedarf.",
    onbFertig:"Fertig", onbSpaeter:"Später", onbFehl:"Bitte mindestens das Gewicht eintragen.", onbOffen:"Bedarf noch offen",
    kcal:"Kalorienbedarf", kcalWert:"Bedarf ca. {k} kcal pro Tag", kcalHint:"Schätzung, 10–20 % Abweichung möglich.",
    kcalZiel:"Ziel ca. {k} kcal pro Tag", kcalErhalt:"Erhaltung ca. {k} kcal · Schätzung, 10–20 % Abweichung möglich.",
    kcalMinder:"Unter 18: keine Kalorienschätzung. Bitte mit Ärztin oder Arzt besprechen.",
    kcalLeicht:"Unter BMI 18,5 rechnet BLOC kein Kaloriendefizit. Abnehmen bitte mit Ärztin oder Arzt besprechen.",
    zielTitel:"Ziel", zielAb:"Abnehmen", zielHalten:"Halten", zielAuf:"Aufbauen",
    sonder:"Schwangerschaft, Stillzeit, Nierenerkrankung oder Essstörung: Ziele bitte mit Ärztin oder Arzt klären.",
    kcalOffen:"Für den Kalorienbedarf fehlen Größe und Alter.", kcalOffenAlter:"Für den Kalorienbedarf fehlt noch dein Alter (Körperdaten).", kcalOffenGroesse:"Für den Kalorienbedarf fehlt noch deine Größe (Körperdaten).",
    bedarf:"Mein Bedarf", bedarfHint:"", stufeTitel:"Proteinziel pro kg Körpergewicht",
    manuell:"Gramm eintippen", manuellHint:"", manuellName:"Manuell",
    name:"Name (optional)", hinzu:"Hinzufügen", eigenDetails:"Eigenes hinzufügen", eigen:"Eigener Button",
    eigenHint:"Protein je 100 g steht auf der Packung.", portion:"Portion (g)",
    je100:"Protein je 100 g", vorschau:"ergibt {g} g Protein", anlegen:"Button anlegen", fehlEingabe:"Name, Portion und Protein eintragen.",
    liste:"Heute erfasst", leer:"Noch nichts erfasst.", loeschen:"Eintrag löschen",
    faktor:"Portion wählen", suche:"Lebensmittel suchen", sucheHint:"",
    sucheLeer:"Nicht in der Liste: eigenen Button anlegen oder Gramm eintippen.", suchePh:"z. B. Quark, Ei, Linsen", menge:"Menge (g)", je100kurz:"{g} g / 100 g", je100ca:"ca. {g} g / 100 g",
    alsButton:"Als Button speichern", angelegt:"Button angelegt.",
    kombi:"Kombi-Button", kombiHint:"", kombiWahl:"Buttons wählen",
    kombiAnlegen:"Kombi anlegen", kombiFehl:"Name und mindestens zwei Buttons wählen.",
    wocheDetails:"Woche und Verteilung", verteilung:"Verteilung heute", morgens:"Morgens", mittags:"Mittags", abends:"Abends",
    woche:"Letzte 7 Tage", schnitt:"Schnitt an erfassten Tagen", gkg:"g/kg",
    knapp:"Im Schnitt fehlen {g} g pro Tag. Das ist knapp am Ziel.", fehlt1:"Im Schnitt fehlen {g} g pro Tag, etwa eine Portion mit 25 g Eiweiß (z. B. 200 g Magerquark).", fehlt:"Im Schnitt fehlen {g} g pro Tag, etwa {n} Portionen mit je 25 g Eiweiß (z. B. 200 g Magerquark).",
     ok:"Ziel im Wochenschnitt erreicht.",
    viel:"Über 2,2 g/kg im Schnitt: Mehr bringt für den Muskelaufbau kaum etwas.",
    basis:"Basis", training:"Training", intensiv:"Intensiv", basisS:"0,83 g/kg · WHO/EFSA", trainS:"1,6 g/kg", intensivS:"2,0 g/kg",
    proMahl:"pro Mahlzeit (0,25–0,4 g/kg)",
    wegJung:"Unter 18 gilt der Referenzwert der DGE: {s} g/kg, ohne Zuschlag und ohne Abnehmziel.", wegAb:"Beim Abnehmen gerechnet mit {s} g/kg: Mehr Eiweiß kann helfen, Muskeln zu halten.", wegAlter:"Ab 65 gerechnet mit {s} g/kg.", wegBmi:"Ab BMI 30 zählen {k} kg statt deines vollen Gewichts.",
    quelle:"",
    info:"So rechnet die Seite",
    quellenTitel:"Quellen",
    infoListe:[
      "Die Tagessumme zählt am meisten. Für gesunde Erwachsene nennt die Deutsche Gesellschaft für Ernährung (DGE) 0,8 g/kg, ab 65 Jahren 1,0 g/kg; im Breitensport hält sie keinen Zuschlag für nötig.",
      "1,6 und 2,0 g/kg sind für regelmäßiges Krafttraining gedacht. Die Werte hat BLOC innerhalb der Spannen der Sportquellen gewählt (etwa 1,2 bis 2,0 g/kg).",
      "Kalorien: Grundumsatz (Mifflin-St-Jeor, erst ab 18) mal Aktivität. Das ist der Erhaltungsbedarf; bei einem einzelnen Menschen sind 10 bis 20 % Abweichung möglich. Abnehmen rechnet etwa 15 % weniger, aber nicht unter dem Grundumsatz und nicht unter 1.500 (Männer), 1.200 (Frauen) bzw. 1.350 kcal; liegt die Erhaltung schon darunter, bleibt es bei ihr. Aufbauen rechnet etwa 8 % mehr. Diese Zu- und Abschläge und Untergrenzen sind vorsichtige Festlegungen von BLOC. Ohne Angabe zum Geschlecht rechnet die Seite mit dem Mittelwert beider Formeln, die Aktivitätsfaktoren sind an FAO/WHO/UNU 2004 angelehnt.",
      "Verteilung: 3 bis 5 Mahlzeiten mit je etwa 0,25 bis 0,4 g/kg gelten als sinnvoll, die Belege dafür sind schwach.",
      "Timing: Ein enges Zeitfenster nach dem Training ist nicht nötig, die Tagessumme zählt am meisten.",
      "Beim Abnehmen kann mehr Eiweiß helfen, Muskeln zu halten: Training und Intensiv rechnen dann mit mindestens 2,0 g/kg, Basis mit mindestens 1,0 g/kg. Ab 65 Jahren gilt mindestens 1,0 g/kg. Ab BMI 30 rechnet die Seite mit dem Gewicht bei BMI 25.",
      "Kein Abnehmziel gibt es unter BMI 18,5 und unter 18 Jahren. Unter 18 gilt der Referenzwert der DGE (0,8 bis 0,9 g/kg).",
      "Über etwa 2,2 g/kg im Wochenschnitt zeigt die Studienlage kaum zusätzlichen Muskelzuwachs. Das ist das obere Ende der statistischen Spanne, kein fester Schwellenwert.",
      "Nieren, Schwangerschaft, Stillzeit, Essstörung und unter 18: Menge und Kalorien mit einer Ärztin oder einem Arzt klären, die Seite ist dafür nicht gedacht.",
      "Lebensmittelwerte: Eiweiß je 100 g aus dem Bundeslebensmittelschlüssel (BLS 4.0). Werte mit „ca.“ sind eigene Richtwerte für Produkte, die dort fehlen, etwa Riegel und Pulver. Lebensmittel schwanken, die Packungsangabe geht immer vor.",
      "Keine medizinische Beratung."
    ],
    quellen:[
      "Joint WHO/FAO/UNU Expert Consultation: Protein and amino acid requirements in human nutrition, WHO TRS 935 (2007)",
      "Jäger et al.: ISSN Position Stand: protein and exercise, J Int Soc Sports Nutr 14:20 (2017)",
      "Thomas, Erdman, Burke: Position of the Academy of Nutrition and Dietetics, Dietitians of Canada and the American College of Sports Medicine: Nutrition and athletic performance, J Acad Nutr Diet 116:501 (2016) – nur Zusammenfassung frei; frei lesbar zum Thema: Jäger et al. 2017 (oben)",
      "Morton et al.: Protein supplementation and resistance training-induced gains in muscle mass and strength, meta-analysis, Br J Sports Med 52:376 (2018)",
      "Schoenfeld, Aragon: How much protein can the body use in a single meal for muscle-building?, J Int Soc Sports Nutr 15:10 (2018)",
      "EFSA NDA Panel: Scientific Opinion on Dietary Reference Values for protein, EFSA Journal 10(2):2557 (2012)",
      "Mifflin et al.: A new predictive equation for resting energy expenditure in healthy individuals, Am J Clin Nutr 51:241 (1990) – nur Zusammenfassung frei; frei lesbar zum Thema: ten Haaf, Weijs, PLoS One 9:e108460 (2014)",
      "Frankenfield et al.: Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults, J Am Diet Assoc 105:775 (2005) – nur Zusammenfassung frei; frei lesbar zum Thema: O'Neill et al., Sports Med 53:2373 (2023)",
      "Helms et al.: Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation, J Int Soc Sports Nutr 11:20 (2014)",
      "Bauer et al.: Evidence-based recommendations for optimal dietary protein intake in older people (PROT-AGE), J Am Med Dir Assoc 14:542 (2013) – nur Zusammenfassung frei; frei lesbar mit derselben Aussage: Deutz et al., ESPEN, Clin Nutr 33:929 (2014)",
      "FAO/WHO/UNU: Human energy requirements, FAO Food and Nutrition Technical Report 1 (2004)",
      "Kokura et al.: Enhanced protein intake on maintaining muscle mass, strength, and physical function in adults with overweight/obesity, meta-analysis, Clin Nutr ESPEN 63:417 (2024) – nur Zusammenfassung frei",
      "Deutsche Gesellschaft für Ernährung: Referenzwert Protein; Fragen und Antworten zu Protein (Stand 10.09.2025), dge.de",
      "WHO: Obesity: preventing and managing the global epidemic, WHO TRS 894 (2000) – BMI-Grenzen 18,5, 25 und 30",
      "Lebensmittelwerte: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0 – Deutsche Nährstoffdatenbank, Karlsruhe, DOI 10.25826/Data20251217-134202-0, Lizenz CC BY 4.0 (creativecommons.org/licenses/by/4.0/deed.de). Auswahl von BLOC, Namen gekürzt, Werte gerundet; Werte mit „ca.“ sind eigene Richtwerte"
    ]
  },
  en: {
    titel:"Protein Tracker", kachelSub:"Daily goal and quick buttons", heute:"Today", von:"of {g} g", noch:"{g} g to go", erreicht:"Goal reached",
    rueck:"Undo", schnell:"Quick buttons", schnellHint:"", katalog:"Catalogue", favoriten:"Favourites", favLeer:"No favourites yet. Tap ☆ in the catalogue and the food appears here.", favStern:"Mark as favourite", katalogHint:"One tap logs the amount above, ☆ makes the food a favourite. Meat and fish: raw weight unless stated otherwise. “approx.” means guide value, check the pack there.",
    rub_milch:"Milk & quark", rub_kaese:"Cheese", rub_wurst:"Sausage & cold cuts", rub_fleisch:"Meat & poultry", rub_fisch:"Fish", rub_eier:"Eggs", rub_huelsen:"Legumes & vegan", rub_getreide:"Grains & bread", rub_nuss:"Nuts & seeds", rub_shake:"Shakes & bars", rub_weitere:"Other", azTitel:"Browse A–Z",
    tabWoche:"Week", tabBedarf:"Needs", koerper:"Body data", eigenBtn:"＋ Custom", subGramm:"Grams", subEigen:"Own button", subKombi:"Combo", kombiLeer:"Create your own button first.",
    bedarfOnb:"Enter your data in the setup above or tap “Later”.", keineBeratung:"No medical advice.", schliessen:"Close",
    onbTitel:"Your needs", onbText:"For your protein goal and calorie need.",
    onbFertig:"Done", onbSpaeter:"Later", onbFehl:"Please enter at least your weight.", onbOffen:"Needs not set yet",
    kcal:"Calorie need", kcalWert:"Need about {k} kcal per day", kcalHint:"Estimate, 10–20 % deviation possible.",
    kcalZiel:"Goal about {k} kcal per day", kcalErhalt:"Maintenance about {k} kcal · estimate, 10–20 % deviation possible.",
    kcalMinder:"Under 18: no calorie estimate. Please talk to a doctor.",
    kcalLeicht:"Below BMI 18.5 BLOC does not calculate a calorie deficit. Please talk to a doctor about losing weight.",
    zielTitel:"Goal", zielAb:"Lose weight", zielHalten:"Maintain", zielAuf:"Build",
    sonder:"Pregnancy, breastfeeding, kidney disease or an eating disorder: please clarify goals with a doctor.",
    kcalOffen:"Height and age are missing for the calorie need.", kcalOffenAlter:"Your age is still missing for the calorie need (body data).", kcalOffenGroesse:"Your height is still missing for the calorie need (body data).",
    bedarf:"My needs", bedarfHint:"", stufeTitel:"Protein goal per kg body weight",
    manuell:"Type in grams", manuellHint:"", manuellName:"Manual",
    name:"Name (optional)", hinzu:"Add", eigenDetails:"Add your own", eigen:"Own button",
    eigenHint:"Protein per 100 g is on the pack.", portion:"Portion (g)",
    je100:"Protein per 100 g", vorschau:"gives {g} g protein", anlegen:"Create button", fehlEingabe:"Enter a name, portion and protein.",
    liste:"Logged today", leer:"Nothing logged yet.", loeschen:"Delete entry",
    faktor:"Choose portion", suche:"Search foods", sucheHint:"",
    sucheLeer:"Not in the list: create your own button or type in grams.", suchePh:"e.g. chicken, egg, lentils", menge:"Amount (g)", je100kurz:"{g} g / 100 g", je100ca:"approx. {g} g / 100 g",
    alsButton:"Save as button", angelegt:"Button created.",
    kombi:"Combo button", kombiHint:"", kombiWahl:"Choose buttons",
    kombiAnlegen:"Create combo", kombiFehl:"Enter a name and choose at least two buttons.",
    wocheDetails:"Week and spread", verteilung:"Spread today", morgens:"Morning", mittags:"Midday", abends:"Evening",
    woche:"Last 7 days", schnitt:"Average on logged days", gkg:"g/kg",
    knapp:"On average {g} g a day are missing. That is close to the goal.", fehlt1:"On average {g} g a day are missing, about one portion with 25 g protein (e.g. 200 g low-fat quark).", fehlt:"On average {g} g a day are missing, about {n} portions with 25 g protein each (e.g. 200 g low-fat quark).",
     ok:"Weekly average reaches the goal.",
    viel:"Above 2.2 g/kg on average: more does little for muscle growth.",
    basis:"Basic", training:"Training", intensiv:"Intensive", basisS:"0.83 g/kg · WHO/EFSA", trainS:"1.6 g/kg", intensivS:"2.0 g/kg",
    proMahl:"per meal (0.25–0.4 g/kg)",
    wegJung:"Under 18 the DGE reference value applies: {s} g/kg, no extra and no weight-loss goal.", wegAb:"When losing weight, calculated with {s} g/kg: more protein can help keep muscle.", wegAlter:"From 65, calculated with {s} g/kg.", wegBmi:"From BMI 30, {k} kg count instead of your full weight.",
    quelle:"",
    info:"How the page calculates",
    quellenTitel:"Sources",
    infoListe:[
      "The daily total counts most. For healthy adults the German Nutrition Society (DGE) gives 0.8 g/kg, from 65 years 1.0 g/kg; for recreational sport it sees no need for extra.",
      "1.6 and 2.0 g/kg are meant for regular strength training. BLOC chose these values within the ranges of the sports sources (about 1.2 to 2.0 g/kg).",
      "Calories: basal rate (Mifflin-St Jeor, from 18) times activity. This is the maintenance need; for one person 10 to 20 % deviation is possible. Losing weight uses about 15 % less, but not below the basal rate and not below 1,500 (men), 1,200 (women) or 1,350 kcal; if maintenance is already lower, it stays there. Building uses about 8 % more. These steps and lower limits are cautious settings by BLOC. Without a sex entry the page uses the mean of both formulas; the activity factors follow FAO/WHO/UNU 2004.",
      "Spread: 3 to 5 meals with about 0.25 to 0.4 g/kg each are considered sensible, the evidence is weak.",
      "Timing: a narrow window after training is not necessary, the daily total counts most.",
      "When losing weight, more protein can help keep muscle: Training and Intensive then use at least 2.0 g/kg, Basic at least 1.0 g/kg. From 65 the minimum is 1.0 g/kg. From BMI 30 the page uses the weight at BMI 25.",
      "There is no weight-loss goal below BMI 18.5 and under 18. Under 18 the DGE reference value applies (0.8 to 0.9 g/kg).",
      "Above about 2.2 g/kg on average the studies show little extra muscle gain. That is the upper end of the statistical range, not a fixed threshold.",
      "Kidneys, pregnancy, breastfeeding, eating disorder and under 18: clarify amount and calories with a doctor, the page is not meant for this.",
      "Food values: protein per 100 g from the German Nutrient Database (BLS 4.0). Values with “approx.” are our own guide values for products missing there, such as bars and powders. Foods vary, the pack always comes first.",
      "No medical advice."
    ],
    quellen:[
      "Joint WHO/FAO/UNU Expert Consultation: Protein and amino acid requirements in human nutrition, WHO TRS 935 (2007)",
      "Jäger et al.: ISSN Position Stand: protein and exercise, J Int Soc Sports Nutr 14:20 (2017)",
      "Thomas, Erdman, Burke: Position of the Academy of Nutrition and Dietetics, Dietitians of Canada and the American College of Sports Medicine: Nutrition and athletic performance, J Acad Nutr Diet 116:501 (2016) – abstract only; free to read on the topic: Jäger et al. 2017 (above)",
      "Morton et al.: Protein supplementation and resistance training-induced gains in muscle mass and strength, meta-analysis, Br J Sports Med 52:376 (2018)",
      "Schoenfeld, Aragon: How much protein can the body use in a single meal for muscle-building?, J Int Soc Sports Nutr 15:10 (2018)",
      "EFSA NDA Panel: Scientific Opinion on Dietary Reference Values for protein, EFSA Journal 10(2):2557 (2012)",
      "Mifflin et al.: A new predictive equation for resting energy expenditure in healthy individuals, Am J Clin Nutr 51:241 (1990) – abstract only; free to read on the topic: ten Haaf, Weijs, PLoS One 9:e108460 (2014)",
      "Frankenfield et al.: Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults, J Am Diet Assoc 105:775 (2005) – abstract only; free to read on the topic: O'Neill et al., Sports Med 53:2373 (2023)",
      "Helms et al.: Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation, J Int Soc Sports Nutr 11:20 (2014)",
      "Bauer et al.: Evidence-based recommendations for optimal dietary protein intake in older people (PROT-AGE), J Am Med Dir Assoc 14:542 (2013) – abstract only; free to read, same finding: Deutz et al., ESPEN, Clin Nutr 33:929 (2014)",
      "FAO/WHO/UNU: Human energy requirements, FAO Food and Nutrition Technical Report 1 (2004)",
      "Kokura et al.: Enhanced protein intake on maintaining muscle mass, strength, and physical function in adults with overweight/obesity, meta-analysis, Clin Nutr ESPEN 63:417 (2024) – abstract only",
      "German Nutrition Society (DGE): reference value for protein; questions and answers on protein (as of 10 Sept 2025, in German), dge.de",
      "WHO: Obesity: preventing and managing the global epidemic, WHO TRS 894 (2000) – BMI limits 18.5, 25 and 30",
      "Food values: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), version 4.0 – German Nutrient Database, Karlsruhe, DOI 10.25826/Data20251217-134202-0, licence CC BY 4.0 (creativecommons.org/licenses/by/4.0/). Selection by BLOC, names shortened, values rounded; values with “approx.” are our own guide values"
    ]
  }
};
/* Mitgelieferte Lebensmittel: „Name|Protein in g je 100 g|englischer Name|BLS-Code“, getrennt mit „;“.
   Mit Code: Eiweißgehalt (Stickstoff × 6,25) aus dem Bundeslebensmittelschlüssel (BLS) 4.0, Max Rubner-Institut 2025, DOI 10.25826/Data20251217-134202-0, Lizenz CC BY 4.0;
   Auswahl von BLOC, Namen gekürzt, Werte auf eine Nachkommastelle gerundet. Ohne Code: eigener Richtwert für Produkte, die dort fehlen (Anzeige mit „ca.“).
   Der deutsche Name ist der Schlüssel der gespeicherten Favoriten (settings.protein.favs) und Einträge: nicht umbenennen. */
var PROT_FOODS = [
  "Magerquark|11,9|Low-fat quark|M713100;Quark 20 % Fett|12,2|Quark, 20% fat|M713300;Quark 40 % Fett|10,9|Quark, 40% fat|M713500;Skyr|10,4|Skyr|M710100;Griechischer Joghurt 10 %|6|Greek yogurt, 10% fat;Naturjoghurt 3,5 %|4|Plain yogurt, 3.5% fat|M141300",
  "Joghurt fettarm|5|Low-fat yogurt|M141200;Joghurt 1,5 %|5|Yogurt, 1.5% fat|M141200;Hüttenkäse|13,3|Cottage cheese|M711300;Cottage Cheese|13,3|Cottage cheese (UK/US style)|M711300;Frischkäse|6,6|Cream cheese|M710800;Frischkäse light|8|Cream cheese, light",
  "Milch 1,5 %|3,5|Milk, 1.5% fat|M111200;Milch 3,5 %|3,6|Milk, 3.5% fat|M111300;Vollmilch|3,6|Whole milk|M111300;Laktosefreie Milch|3,5|Lactose-free milk|M114200;Buttermilch|3,2|Buttermilk|M150000;Kefir|3,2|Kefir|M130300",
  "Kondensmilch|6,4|Evaporated milk|M182400;Milchreis|4,9|Rice pudding|X810033;Sahne|2,3|Cream|M173800;Schmand|2,8|Sour cream (Schmand)|M172700;Butter|1,2|Butter|Q611000;Margarine|0,1|Margarine|Q400000",
  "Gouda|22,5|Gouda|M402600;Emmentaler|27,5|Emmental|M304600;Mozzarella|17,1|Mozzarella|M032100;Mozzarella light|19,9|Mozzarella, light|M0A1000;Parmesan|35,6|Parmesan|M306400;Feta|15,7|Feta|M012200",
  "Harzer Käse|30|Harzer (sour milk cheese)|M730100;Camembert|19,6|Camembert|M602600;Appenzeller|26,6|Appenzeller|M301700;Bergkäse|28,9|Mountain cheese (Bergkäse)|M302600;Brie|22,1|Brie|M601700;Butterkäse|23,6|Butterkäse (mild semi-soft)|M501600",
  "Cheddar|23|Cheddar|M303700;Edamer|24,3|Edam|M401600;Halloumi|21,5|Halloumi|M524500;Hirtenkäse|16,4|Shepherd’s cheese (cow’s milk)|M052000;Mascarpone|4,5|Mascarpone|M7A6800;Ricotta|8,6|Ricotta|M741600",
  "Schafskäse|15,4|Sheep’s cheese|M6A6800;Schmelzkäse|11,8|Processed cheese|M810600;Schweizer Käse|28|Swiss cheese;Tilsiter|25,8|Tilsit|M403600;Ziegenkäse|17,9|Goat’s cheese|M6A9600;Veganer Käse|0,2|Vegan cheese|Q590000",
  "Proteinpudding|10|Protein pudding;Sojadrink|3,2|Soy drink|H841100;Haferdrink|0,7|Oat drink|C660000;Whey-Pulver|75|Whey powder;Casein-Pulver|80|Casein powder;Erbsenprotein-Pulver|78|Pea protein powder",
  "Proteinriegel|35|Protein bar;Proteinriegel Schoko|25|Protein bar, chocolate;Proteinriegel Erdnuss|27|Protein bar, peanut;Eiweißriegel|35|High-protein bar;Protein-Shake fertig|10|Protein shake, ready to drink;Protein-Waffel|20|Protein waffle",
  "Protein-Chips|30|Protein crisps;Müsliriegel|8,4|Muesli bar|S830000;Haferriegel|8|Oat bar;Reiswaffel|8|Rice cake|C532700;Beef Jerky|33|Beef jerky;Ei|13,2|Egg|E111100",
  "Eiklar|9,9|Egg white|E113100;Eigelb|15,6|Egg yolk|E112100;Ei gekocht|14,1|Egg, boiled|E111132;Rührei|12,9|Scrambled eggs|Y720143;Hähnchenbrust, roh|23,3|Chicken breast, raw|V416100;Hähnchenbrust gekocht|26,2|Chicken breast, boiled|V416132",
  "Hähnchenschnitzel|23,3|Chicken escalope, plain|V416100;Hähnchenschenkel|17,2|Chicken thigh with skin|V4A5100;Hühnchenkeule ohne Haut|18|Chicken leg without skin;Putenbrust|24,1|Turkey breast|V486100;Putenschnitzel|24,1|Turkey escalope, plain|V486100;Putenhack|20|Turkey mince",
  "Rinderhack, mager|22|Beef mince, lean|U070100;Rindersteak|22,5|Beef steak|U131100;Rinderfilet|21,2|Beef fillet|U211100;Rindergulasch|20,2|Beef goulash meat|U151100;Rinderbraten|20,2|Beef roasting joint|U171100;Rinderleber|19,2|Beef liver|V531100",
  "Schweinefilet|22,8|Pork fillet|U611100;Schweinehack|17,9|Pork mince|U020100;Schweinebraten|21,8|Pork roasting joint|U575100;Schweinenacken|19,2|Pork neck|U632100;Kasseler|22|Kasseler (smoked pork)|W510000;Hackfleisch gemischt|18,8|Mixed mince (beef and pork)|U050100",
  "Lammfleisch|20,8|Lamb|U807000;Kalbfleisch|20,7|Veal|U402000;Kalbsschnitzel|20,7|Veal escalope, plain|U342100;Hirsch|20,6|Venison|V212100;Wildschwein|19,5|Wild boar|V250100;Entenbrust|19|Duck without skin|V463000",
  "Gänsebrust|22,8|Goose without skin|V471100;Schinken, gekocht|19,2|Ham, cooked|W423000;Kochschinken mager|22,5|Ham, cooked, lean|W424000;Rohschinken|28,5|Cured ham|U681700;Serranoschinken|28|Serrano ham;Putenaufschnitt|23|Turkey cold cuts|W561000",
  "Geflügelwurst|12,6|Poultry sausage|W288100;Putenwurst|12,6|Turkey sausage|W288100;Salami|23,5|Salami|W140000;Leberkäse|11,8|Leberkäse (Bavarian meat loaf)|W256100;Fleischkäse|11,8|Fleischkäse (German meat loaf)|W256100;Bratwurst|12,6|Bratwurst|Y021312",
  "Bierschinken|16,6|Bierschinken (ham sausage)|W271000;Bockwurst|13,1|Bockwurst|W211100;Cervelatwurst|20,3|Cervelat sausage|W132000;Chorizo|24|Chorizo;Corned Beef|21,7|Corned beef|W520000;Fleischwurst|12,1|Fleischwurst (bologna style)|W234000",
  "Frikadelle|18,7|Meatball, fried (Frikadelle)|Y036122;Gelbwurst|11,6|Gelbwurst (mild veal sausage)|W241000;Krakauer|15,8|Krakow sausage|W252100;Landjäger|22,3|Landjäger (dried sausage)|W191000;Leberwurst|12,3|Liver sausage|W310000;Lyoner|12,3|Lyoner sausage|W245000",
  "Mettwurst|19,3|Mettwurst (cured sausage)|W114000;Mortadella|13,5|Mortadella|W231200;Teewurst|12,7|Teewurst (spreadable sausage)|W121100;Wiener Würstchen|12,9|Vienna sausages|W211200;Lachs|19,9|Salmon|T410100;Lachs geräuchert|21,3|Salmon, smoked|T410600",
  "Thunfisch, abgetropft|22,9|Tuna, canned, drained|T121902;Thunfisch in Öl|28,3|Tuna in oil, drained|T121702;Forelle|21,6|Trout|T422100;Forelle geräuchert|21,2|Trout, smoked|T422600;Kabeljau|17,8|Cod|T204100;Seelachs|19,3|Coley (saithe)|T207100",
  "Garnelen|18,6|Prawns|T753100;Shrimps gekocht|19,1|Shrimp, boiled|T753132;Scampi|20|Scampi;Hering|17,2|Herring|T102100;Heringsfilet|17,2|Herring fillet|T102100;Makrele|18,6|Mackerel|T107100",
  "Sardinen, Dose|24,1|Sardines, canned|T105702;Hecht|18,4|Pike|T064100;Zander|20|Zander (pikeperch)|T603100;Karpfen|18|Carp|T501100;Dorade|19|Sea bream;Pangasius|14,9|Pangasius|T507100",
  "Saibling|21,2|Char|T403100;Rotbarsch|15,3|Redfish|T615100;Muscheln|10,5|Mussels|T792100;Tintenfisch|16,1|Squid|T020100;Sardellen|20,1|Anchovies|T104100;Tofu|15,5|Tofu|H861000",
  "Tofu seidig|4,6|Tofu, silken|H861100;Räuchertofu|16|Tofu, smoked;Tempeh|19|Tempeh;Seitan|28,4|Seitan|C558000;Sojagranulat, trocken|50,2|Soy granules, dry|H765000;Sojaschnetzel, trocken|50,2|Soy chunks, dry|H765000",
  "Sojageschnetzeltes|13|Soy strips, ready to eat;Edamame|13|Edamame|G750100;Sojabohnen, gekocht|15,4|Soybeans, boiled|G750432;Quorn|14|Quorn;Linsen, gekocht|9,1|Lentils, boiled|H730132;Linsen, trocken|23,4|Lentils, dry|H725100",
  "Linsen rot trocken|25,6|Red lentils, dry|H730000;Kichererbsen, gekocht|8,4|Chickpeas, boiled|G770432;Kichererbsen trocken|18,6|Chickpeas, dry|G770400;Kidneybohnen, gekocht|8,6|Kidney beans, boiled|H742132;Kidneybohnen trocken|22,8|Kidney beans, dry|H742100;Bohnen rot gekocht|8,6|Red beans, boiled|H742132",
  "Weiße Bohnen, gekocht|9,1|White beans, boiled|H740132;Schwarze Bohnen gekocht|8|Black beans, boiled;Erbsen|5,9|Peas|G760100;Hummus|5,9|Hummus|H960000;Falafel|8,9|Falafel|Y9A1050;Lupinen, gekocht|16|Lupin beans, boiled",
  "Lupinenjoghurt|10|Lupin yogurt;Lupinen-Aufschnitt|15|Lupin cold cuts;Sojajoghurt|4,2|Soy yogurt|H844000;Veganer Quark|8|Vegan quark;Vegane Wurst|16,8|Vegan sausage (cold cuts)|H930000;Veggie-Aufschnitt|16,8|Veggie cold cuts|H930000",
  "Vegane Salami|15|Vegan salami;Vegane Mortadella|13|Vegan mortadella;Sojawurst|13|Soy sausage;Seitan-Aufschnitt|18|Seitan cold cuts;Tofu-Würstchen|13|Tofu sausages;Veggie-Frikadelle|12|Veggie patty",
  "Vegane Bratwurst|18,4|Vegan bratwurst|H910300;Veganes Hack|16|Vegan mince;Haferflocken|13,2|Oats|C133000;Müsli|9|Muesli|C512300;Vollkornbrot|7,2|Wholemeal bread|B101000;Weißbrot|8,7|White bread|B311000",
  "Toast|8,3|Toast bread|B314000;Brötchen|10,1|Bread roll|B511000;Vollkornbrötchen|9,9|Wholemeal roll|B401000;Roggenbrot|6|Rye bread|B221000;Knäckebrot|9,4|Crispbread|B6A2000;Pumpernickel|4,8|Pumpernickel|B780500",
  "Protein-Brot|23,4|Protein bread|B881100;Nudeln, trocken|12,4|Pasta, dry|E401000;Nudeln, gekocht|5,4|Pasta, boiled|E401032;Vollkornnudeln, gekocht|5,4|Wholemeal pasta, boiled|E500032;Hartweizennudeln, gekocht|5,4|Durum wheat pasta, boiled|E401032;Lasagneplatten, gekocht|5,4|Lasagne sheets, boiled|E401032",
  "Dinkelnudeln, gekocht|5,8|Spelt pasta, boiled|E632032;Eiernudeln, gekocht|5,2|Egg pasta, boiled|E432032;Linsennudeln, gekocht|9|Lentil pasta, boiled;Kichererbsennudeln, gekocht|8|Chickpea pasta, boiled;Protein-Nudeln, gekocht|14|Protein pasta, boiled;Reisnudeln, gekocht|1,9|Rice noodles, boiled|C559032",
  "Glasnudeln, gekocht|0,1|Glass noodles, boiled|H030432;Spätzle, gekocht|6|Spaetzle, boiled;Reis, gekocht|3,3|Rice, boiled|C352032;Quinoa, gekocht|3,5|Quinoa, boiled|C118032;Couscous, gekocht|4,9|Couscous, boiled|C119232;Bulgur gekocht|5,5|Bulgur, boiled|C119132",
  "Buchweizen gekocht|4,4|Buckwheat, boiled|C320032;Hirse gekocht|4,7|Millet, boiled|C334032;Polenta|1,7|Polenta|C526000;Haferbrei|2,7|Porridge|X9A2120;Haferbrei mit Milch|6,1|Porridge made with milk|X9A2060;Haferkleie|15,6|Oat bran|C138000",
  "Weizenkleie|17,2|Wheat bran|C217000;Kartoffeln|1,9|Potatoes|K110100;Brokkoli|3,6|Broccoli|G312100;Spinat|2,1|Spinach|G211100;Mais|3,3|Sweetcorn|G570100;Erdnüsse|29|Peanuts|H110600",
  "Erdnussmus|29|Peanut butter|H110800;Mandeln|22,3|Almonds|H210100;Mandelmus|25,3|Almond butter|H212800;Walnüsse|16,1|Walnuts|H120100;Cashews|21|Cashews|H170100;Haselnüsse|16,3|Hazelnuts|H130100",
  "Kürbiskerne|35,5|Pumpkin seeds|H310100;Sonnenblumenkerne|26,1|Sunflower seeds|H430100;Chiasamen|22,1|Chia seeds|H480100;Leinsamen|22,3|Linseed (flaxseed)|H410100;Hanfsamen|32|Hemp seeds;Tahini|18|Tahini|Q901000",
  "Pistazien|20,8|Pistachios|H250100;Paranüsse|17|Brazil nuts|H180100;Pinienkerne|16,4|Pine nuts|H320100"
].join(";").split(";").map(function(z){
  var x = z.split("|"); return [x[0], parseFloat(x[1].replace(",", ".")), x[2], x[3] || ""];
}).sort(function(a, b){ return a[0].localeCompare(b[0], "de"); });
/* Name in der Sprache der App; gespeichert wird immer der deutsche */
function protName(f){ return currentLang() === "en" ? f[2] : f[0]; }
/* Katalog in der Reihenfolge der angezeigten Namen: [{ f:Lebensmittel, idx:Stelle in PROT_FOODS }, …] */
function protReihe(){
  var en = currentLang() === "en", l = PROT_FOODS.map(function(f, idx){ return { f:f, idx:idx }; });
  return en ? l.sort(function(a, b){ return a.f[2].localeCompare(b.f[2], "en"); }) : l;
}
/* Eintrag des Tages: Lebensmittel aus dem Katalog (k = 1) in der Sprache der App, eigene Namen wie eingegeben */
function protEintragName(e){
  var f = e.k && currentLang() === "en" ? PROT_FOODS.filter(function(x){ return x[0] === e.n; })[0] : null;
  return f ? f[2] : e.n;
}
var protOffen = {};
var protMengeMerk = 100;   // „Menge (g)“ im Katalog bleibt beim Neuzeichnen erhalten   // eingeklappte Karten, die der Nutzer geöffnet hat (bleiben beim Neuzeichnen offen)
function protT(key, vars){
  var s = (PROT_T[currentLang()] || PROT_T.de)[key];
  if(s == null) s = PROT_T.de[key];
  if(vars && typeof s === "string") s = s.replace(/\{(\w+)\}/g, function(m, k){ return vars[k] != null ? vars[k] : m; });
  return s;
}
/* Einstellungen des Protein-Trackers: Version, Stufe (g/kg), Schnellbuttons, Einträge je Tag, „später“ (Onboarding übersprungen) */
function protDaten(){
  var s = state.db.settings;
  if(!s.protein || typeof s.protein !== "object"){
    s.protein = { v:1, stufe:1.6, kg:0, knoepfe:[], favs:[], tage:{} };
    save();
  } else if(!s.protein.v){ s.protein.v = 1; save(); }
  if(!Array.isArray(s.protein.favs)){ s.protein.favs = []; save(); }
  return s.protein;
}
function protKg(){
  var kd = koerperDaten();
  return kd ? kd.kg : (protDaten().kg || null);
}
/* Ziel: "ab" abnehmen, "halten", "auf" aufbauen (Standard halten) */
function protZielArt(){ var z = protDaten().ziel; return z === "ab" || z === "auf" ? z : "halten"; }
/* Kein Abnehmziel: "jung" unter 18, "leicht" unter BMI 18,5 (WHO-Grenze für Untergewicht); sonst "". Der Wunsch bleibt gespeichert, gerechnet wird dann mit „Halten“. */
function protAbSperre(){
  var kd = koerperDaten();
  if(!kd) return "";
  if(kd.alter > 0 && kd.alter < 18) return "jung";
  if(kd.cm >= 120 && kd.cm <= 230 && kd.kg / Math.pow(kd.cm / 100, 2) < 18.5) return "leicht";
  return "";
}
function protZielGilt(){ var z = protZielArt(); return z === "ab" && protAbSperre() ? "halten" : z; }
/* Gewicht als Bezug fürs Proteinziel: ab BMI 30 das Gewicht bei BMI 25 (sonst wird der Bedarf überschätzt) */
function protBezugKg(){
  var kd = koerperDaten(), kg = protKg();
  if(kd && kd.cm >= 120 && kd.cm <= 230){ var m = kd.cm / 100; if(kg / (m*m) > 30) return Math.round(25 * m*m * 10) / 10; }
  return kg;
}
/* Gramm pro kg: gewählte Stufe. Unter 18 der DGE-Referenzwert (4 bis unter 15 J. 0,9; 15 bis unter 19 J. männlich 0,9, weiblich 0,8).
   Beim Abnehmen: Training/Intensiv mindestens 2,0 (Quellen für Krafttrainierte), Basis mindestens 1,0 (Kokura 2024: darunter geht eher Muskelmasse verloren). Ab 65 mindestens 1,0. */
function protStufe(){
  var st = protDaten().stufe, kd = koerperDaten();
  if(protAbSperre() === "jung") return kd.alter >= 15 && kd.sex === "w" ? 0.8 : 0.9;
  if(protZielGilt() === "ab") st = Math.max(st, st >= 1.6 ? 2 : 1);
  if(kd && kd.alter >= 65) st = Math.max(st, 1);
  return st;
}
function protZahl(n){ return n.toLocaleString(currentLang() === "en" ? "en-GB" : "de-DE", { maximumFractionDigits:2 }); }
/* Weicht die Rechnung von der gewählten Stufe oder dem Gewicht ab, sagt die Seite in einem Satz, warum */
function protWeg(){
  var st = protStufe(), kd = koerperDaten(), sperre = protAbSperre(), z = [], v = { s:st.toLocaleString(currentLang() === "en" ? "en-GB" : "de-DE", { minimumFractionDigits:1 }) };
  if(sperre === "jung") z.push(protT("wegJung", v));
  else if(st !== protDaten().stufe) z.push(protT(protZielGilt() === "ab" ? "wegAb" : "wegAlter", v));
  if(sperre === "leicht" && protZielArt() === "ab") z.push(protT("kcalLeicht"));
  if(kd && protBezugKg() !== protKg()) z.push(protT("wegBmi", { k:protZahl(protBezugKg()) }));
  return z.join(" ");
}
function protZiel(){
  var kg = protBezugKg();
  return kg ? Math.round(kg * protStufe()) : 0;
}
/* Grundumsatz nach Mifflin-St-Jeor (an Erwachsenen geprüft: erst ab 18); ohne Angabe zum Geschlecht der Mittelwert beider Formeln. Ohne Größe und Alter: 0 */
function protGrundumsatz(kd){
  if(!kd || !(kd.cm >= 120 && kd.cm <= 230) || !(kd.alter >= 18)) return 0;
  return grundumsatzMifflin(kd, kd.alter);   // dieselbe Formel wie die Kalorien-Schätzung für Läufe (js/12-uebung-statistik.js)
}
/* Erhaltungsbedarf = Grundumsatz × Aktivität (ohne Angabe 1,55), auf 100 kcal gerundet - eine Schätzung, 10 bis 20 % Abweichung sind möglich */
function protKcal(){
  var kd = koerperDaten(), b = protGrundumsatz(kd);
  return b > 0 ? Math.round(b * (kd.pal || 1.55) / 100) * 100 : 0;
}
/* Tagesziel in kcal: halten = Erhaltung, aufbauen +8 %, abnehmen −15 % (nie unter dem Grundumsatz und nie unter 1.500 / 1.200 / 1.350 kcal, nie über der Erhaltung; die Untergrenze wird aufgerundet) */
function protKcalZiel(){
  var e = protKcal(), art = protZielGilt(), kd = koerperDaten();
  if(!e || art === "halten") return e;
  if(art === "auf") return Math.round(e * 1.08 / 100) * 100;
  var boden = Math.max(protGrundumsatz(kd), kd.sex === "m" ? 1500 : kd.sex === "w" ? 1200 : 1350);
  return Math.min(e, Math.max(Math.round(e * 0.85 / 100) * 100, Math.ceil(boden / 100) * 100));
}
function protTag(key){ var p = protDaten(); return p.tage[key] || []; }
function protSumme(eintraege){ return eintraege.reduce(function(a, e){ return a + e.p; }, 0); }
/* Schnellbuttons: die häufig genutzten zuerst (gleiche Nutzung bleibt in der angelegten Reihenfolge) */
function protKnoepfe(){
  return protDaten().knoepfe.map(function(b, i){ return { b:b, i:i }; })
    .sort(function(x, y){ return (y.b.nutz || 0) - (x.b.nutz || 0) || x.i - y.i; }).map(function(x){ return x.b; });
}
function protEintragen(n, g, a, k){   // k: Lebensmittel aus dem Katalog (Name wird in der Sprache der App angezeigt)
  var p = protDaten(), key = kalTagKey(Date.now());
  var e = { id:uid(), n:n, p:Math.round(g), a:a || 0, at:Date.now() };
  if(k) e.k = 1;
  (p.tage[key] || (p.tage[key] = [])).push(e);
  save();
}
function protZeit(at){
  return new Date(at).toLocaleTimeString(currentLang() === "en" ? "en-GB" : "de-DE", { hour:"2-digit", minute:"2-digit" });
}
/* Kopfkarte: Protein von Ziel, Balken, Kalorienbedarf - wird auch nach Änderung der Körperdaten allein neu gezeichnet */
function protKopfHTML(summe){
  var ziel = protZiel(), rest = ziel - summe, proz = ziel ? Math.min(100, Math.round(summe / ziel * 100)) : 0, kcal = protKcalZiel(), erh = protKcal(), kd = koerperDaten();
  var zahl = function(n){ return n.toLocaleString(currentLang() === "en" ? "en-GB" : "de-DE"); };
  return '<div class="prot-gross"><b>'+summe+' g</b>'+(ziel ? '<span>'+esc(protT("von", { g:ziel }))+'</span>' : '')+'</div>'+
    '<div class="prot-bar"><i style="width:'+proz+'%"></i></div>'+
    '<div class="prot-zeile">'+esc(ziel ? (rest > 0 ? protT("noch", { g:rest }) : protT("erreicht")) : protT("onbOffen"))+'</div>'+
    (kcal ? '<div class="prot-kcal"><b>'+esc(protT(protZielGilt() === "halten" ? "kcalWert" : "kcalZiel", { k:zahl(kcal) }))+'</b>'+
              '<small>'+esc(protZielArt() === "ab" && protAbSperre() === "leicht" ? protT("kcalLeicht") : protZielGilt() === "halten" ? protT("kcalHint") : protT("kcalErhalt", { k:zahl(erh) }))+'</small></div>'
          : kd ? '<div class="prot-kcal"><small>'+esc(protT(kd.alter > 0 && kd.alter < 18 ? "kcalMinder" : !(kd.cm >= 120) && !(kd.alter >= 18) ? "kcalOffen" : !(kd.alter >= 18) ? "kcalOffenAlter" : "kcalOffenGroesse"))+'</small></div>' : '');
}
/* Favoriten: Namen aus dem Katalog (settings.protein.favs), per Stern im Katalog gesetzt */
function protIstFav(name){ return protDaten().favs.indexOf(name) > -1; }
function protFavWechseln(name){
  var f = protDaten().favs, i = f.indexOf(name);
  if(i > -1) f.splice(i, 1); else f.push(name);
  save();
}
/* Suche: Groß/klein egal, ß = ss, ä/ö/ü = a/o/u und ae/oe/ue = a/o/u (so findet „Kaese“ den Käse). Gilt für Suchtext und Namen gleich */
function protFold(s){
  return String(s).toLowerCase().replace(/ß/g, "ss").replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u");
}
/* Rubriken des Katalogs in Anzeigereihenfolge. Jedes Lebensmittel steht in mindestens einer Rubrik (eine darf in mehreren stehen,
   Hüttenkäse etwa in Milch und Käse). Was in keiner Liste steht, landet in „weitere“. Vegetarisches und Veganes steht nur in „huelsen“, nicht in Käse oder Wurst. */
var PROT_RUBRIKEN = ["milch", "kaese", "wurst", "fleisch", "fisch", "eier", "huelsen", "getreide", "nuss", "shake", "weitere"];
var PROT_RUBRIK_LISTEN = {
  milch:"Magerquark;Quark 20 % Fett;Skyr;Griechischer Joghurt 10 %;Naturjoghurt 3,5 %;Joghurt fettarm;Hüttenkäse;Cottage Cheese;Milch 1,5 %;Vollmilch;Buttermilch;Kefir;Kondensmilch;Milchreis;Sahne;Schmand;Butter;Margarine;Milch 3,5 %;Laktosefreie Milch;Joghurt 1,5 %;Quark 40 % Fett",
  kaese:"Gouda;Emmentaler;Mozzarella;Mozzarella light;Parmesan;Feta;Harzer Käse;Camembert;Hüttenkäse;Cottage Cheese;Frischkäse;Frischkäse light;Appenzeller;Bergkäse;Brie;Butterkäse;Cheddar;Edamer;Halloumi;Hirtenkäse;Mascarpone;Ricotta;Schafskäse;Schmelzkäse;Schweizer Käse;Tilsiter;Ziegenkäse",
  wurst:"Putenaufschnitt;Salami;Schinken, gekocht;Leberkäse;Bratwurst;Bierschinken;Bockwurst;Cervelatwurst;Chorizo;Corned Beef;Fleischkäse;Fleischwurst;Frikadelle;Geflügelwurst;Gelbwurst;Krakauer;Kochschinken mager;Landjäger;Leberwurst;Lyoner;Mettwurst;Mortadella;Putenwurst;Rohschinken;Serranoschinken;Teewurst;Wiener Würstchen",
  fleisch:"Hähnchenbrust, roh;Hähnchenschenkel;Putenbrust;Rinderhack, mager;Rindersteak;Schweinefilet;Schweinehack;Lammfleisch;Rinderfilet;Rindergulasch;Rinderbraten;Kalbfleisch;Kalbsschnitzel;Hirsch;Wildschwein;Entenbrust;Schweinebraten;Schweinenacken;Kasseler;Putenhack;Hähnchenbrust gekocht;Hähnchenschnitzel;Hühnchenkeule ohne Haut;Gänsebrust;Hackfleisch gemischt;Beef Jerky;Putenschnitzel;Rinderleber",
  fisch:"Lachs;Thunfisch, abgetropft;Forelle;Kabeljau;Seelachs;Garnelen;Hering;Makrele;Sardinen, Dose;Hecht;Zander;Karpfen;Dorade;Pangasius;Shrimps gekocht;Lachs geräuchert;Heringsfilet;Thunfisch in Öl;Forelle geräuchert;Saibling;Rotbarsch;Scampi;Muscheln;Tintenfisch;Sardellen",
  eier:"Ei;Eiklar;Ei gekocht;Eigelb;Rührei",
  huelsen:"Tofu;Räuchertofu;Tempeh;Seitan;Sojagranulat, trocken;Edamame;Sojabohnen, gekocht;Quorn;Linsen, gekocht;Linsen, trocken;Kichererbsen, gekocht;Kidneybohnen, gekocht;Weiße Bohnen, gekocht;Erbsen;Hummus;Kidneybohnen trocken;Kichererbsen trocken;Linsen rot trocken;Bohnen rot gekocht;Schwarze Bohnen gekocht;Falafel;Tofu seidig;Sojajoghurt;Veganer Quark;Lupinenjoghurt;Sojaschnetzel, trocken;Sojadrink;Haferdrink;Veganer Käse;Vegane Wurst;Vegane Salami;Vegane Mortadella;Veggie-Aufschnitt;Sojawurst;Seitan-Aufschnitt;Lupinen-Aufschnitt;Tofu-Würstchen;Veggie-Frikadelle;Vegane Bratwurst;Veganes Hack;Sojageschnetzeltes;Linsennudeln, gekocht;Kichererbsennudeln, gekocht;Lupinen, gekocht",
  getreide:"Haferflocken;Müsli;Vollkornbrot;Weißbrot;Toast;Brötchen;Nudeln, trocken;Nudeln, gekocht;Reis, gekocht;Quinoa, gekocht;Couscous, gekocht;Dinkelnudeln, gekocht;Vollkornnudeln, gekocht;Hartweizennudeln, gekocht;Eiernudeln, gekocht;Linsennudeln, gekocht;Kichererbsennudeln, gekocht;Protein-Nudeln, gekocht;Reisnudeln, gekocht;Glasnudeln, gekocht;Spätzle, gekocht;Lasagneplatten, gekocht;Roggenbrot;Knäckebrot;Vollkornbrötchen;Haferkleie;Weizenkleie;Buchweizen gekocht;Hirse gekocht;Bulgur gekocht;Polenta;Haferbrei;Haferbrei mit Milch;Pumpernickel;Protein-Brot",
  nuss:"Erdnüsse;Erdnussmus;Mandeln;Walnüsse;Cashews;Haselnüsse;Kürbiskerne;Sonnenblumenkerne;Chiasamen;Leinsamen;Hanfsamen;Mandelmus;Tahini;Pistazien;Paranüsse;Pinienkerne",
  shake:"Whey-Pulver;Casein-Pulver;Erbsenprotein-Pulver;Proteinriegel;Protein-Shake fertig;Proteinriegel Schoko;Proteinriegel Erdnuss;Eiweißriegel;Protein-Waffel;Müsliriegel;Haferriegel;Reiswaffel;Protein-Chips;Proteinpudding",
  weitere:"Kartoffeln;Brokkoli;Spinat;Mais"
};
/* Name → Rubriken, einmal beim Laden gebaut */
var PROT_RUBRIK_SATZ = {};
PROT_RUBRIKEN.forEach(function(k){
  PROT_RUBRIK_LISTEN[k].split(";").forEach(function(n){ (PROT_RUBRIK_SATZ[n] || (PROT_RUBRIK_SATZ[n] = [])).push(k); });
});
/* Liste aller Rubriken eines Lebensmittels (mindestens eine: sonst „weitere“) */
function protRubrik(name){ return PROT_RUBRIK_SATZ[name] || ["weitere"]; }
/* Katalog nach Rubriken, zugeklappt. Suche (protSuchText) prüft Name und Rubrik; passende Rubriken öffnen sich */
var protSuchText = "";
var protTab = "heute";   // sichtbarer Reiter (heute · woche · bedarf), nur im Arbeitsspeicher
/* Eine Zeile im Katalog: ein Tipp trägt die Menge aus „Menge (g)“ ein (Basis 100 g); der Stern macht ein Lebensmittel zum Favoriten */
function protKatalogZeile(f, idx){
  var an = protIstFav(f[0]);
  return '<div class="prot-eintrag"><button type="button" class="prot-treffer" data-pfood="'+idx+'"><b>'+esc(protName(f))+'</b><small>'+esc(protT(f[3] ? "je100kurz" : "je100ca", { g:protZahl(f[1]) }))+'</small></button>'+
    '<button type="button" class="prot-x prot-stern'+(an ? ' an' : '')+'" data-pstern="'+idx+'" aria-pressed="'+an+'" aria-label="'+esc(protT("favStern"))+'" title="'+esc(protT("favStern"))+'">'+(an ? '★' : '☆')+'</button></div>';
}
function protKatalogHTML(suche){
  var q = protFold(String(suche || "").trim()), html = "", reihe = protReihe();
  PROT_RUBRIKEN.forEach(function(r){
    var rubName = protFold(protT("rub_" + r)), treffer = reihe.filter(function(x){
      return protRubrik(x.f[0]).indexOf(r) > -1 && (!q || protFold(x.f[0]).indexOf(q) > -1 || protFold(x.f[2]).indexOf(q) > -1 || rubName.indexOf(q) > -1);   // Name in beiden Sprachen
    });
    if(q && !treffer.length) return;
    var offen = q ? true : protOffen["rub_" + r] === true;
    html += '<details class="prot-karte prot-rub" data-pdet="rub_'+r+'"'+(offen ? ' open' : '')+'><summary>'+esc(protT("rub_" + r))+'</summary>'+
      treffer.map(function(x){ return protKatalogZeile(x.f, x.idx); }).join("")+'</details>';
  });
  /* A–Z zum Durchblättern (ohne Suche): zugeklappt, je Buchstabe eine eigene Gruppe, steht vor den Rubriken */
  var az = "";
  if(!q){
    var buch = {}, folge = [];
    reihe.forEach(function(x){
      var b = protName(x.f).charAt(0).toUpperCase();
      if(!buch[b]){ buch[b] = []; folge.push(b); }
      buch[b].push(protKatalogZeile(x.f, x.idx));
    });
    az = '<details class="prot-karte prot-rub prot-az" data-pdet="az"'+(protOffen.az === true ? ' open' : '')+'><summary>'+esc(protT("azTitel"))+'</summary>'+
      folge.map(function(b){
        return '<details class="prot-karte prot-rub" data-pdet="az_'+b+'"'+(protOffen["az_" + b] === true ? ' open' : '')+'><summary>'+esc(b)+'</summary>'+buch[b].join("")+'</details>';
      }).join("")+'</details>';
  }
  return az + html;
}
/* Favoriten unter dem Katalog: Katalog-Favoriten (Menge aus „Menge (g)“) und eigene Buttons aus Kombi und Eigener Button */
function protFavoritenHTML(menge){
  var kat = protDaten().favs.map(function(n){ return PROT_FOODS.filter(function(f){ return f[0] === n; })[0]; }).filter(Boolean);
  var kacheln = kat.map(function(f){
    var idx = PROT_FOODS.indexOf(f), g = menge > 0 ? menge : 100;
    return '<button type="button" class="prot-kn" data-pfav="'+idx+'"><b>'+esc(protName(f))+'</b><small>'+g+' g</small><em>+'+Math.round(g * f[1] / 100)+' g</em></button>';
  }).concat(protKnoepfe().map(function(b){
    return '<button type="button" class="prot-kn" data-pbtn="'+esc(b.id)+'"><b>'+esc(b.n)+'</b><small>'+b.a+' g</small><em>+'+b.p+' g</em></button>';
  })).join("");
  return kacheln ? '<div class="prot-raster">'+kacheln+'</div>' : '<p class="prot-leer">'+esc(protT("favLeer"))+'</p>';
}
/* Lücke im Wochenschnitt: unter 15 g „knapp am Ziel“, sonst in Portionen zu je 25 g */
function protLuecke(g){
  var n = Math.max(1, Math.round(g / 25));
  return protT(g < 15 ? "knapp" : n === 1 ? "fehlt1" : "fehlt", { g:g, n:n });
}
/* Stufenknöpfe zeigen die gewählte Stufe (nicht die gerechnete); unter 18 entfallen sie, dort gilt der Referenzwert */
function protStufenHTML(){
  if(protAbSperre() === "jung") return "";
  var st = protDaten().stufe;
  return '<h4>'+esc(protT("stufeTitel"))+'</h4><div class="prot-stufen">'+[["basis", 0.83, "basisS"], ["training", 1.6, "trainS"], ["intensiv", 2, "intensivS"]].map(function(x){
    return '<button type="button" class="prot-stufe'+(st === x[1] ? ' an' : '')+'" data-pstufe="'+x[1]+'" aria-pressed="'+(st === x[1])+'">'+esc(protT(x[0]))+'<small>'+esc(protT(x[2]))+'</small></button>';
  }).join("")+'</div>';
}
function protWegHTML(){
  var weg = protWeg(), bezug = protBezugKg();
  return (weg ? '<p class="prot-hint-txt" data-pweg style="margin-top:10px">'+esc(weg)+'</p>' : '')+
    (bezug && protAbSperre() !== "jung" ? '<p class="prot-hint-txt">'+esc(protT("proMahl"))+': '+Math.round(bezug * 0.25)+'–'+Math.round(bezug * 0.4)+' g</p>' : '');
}
function renderProtein(){
  var p = protDaten(), heute = kalTagKey(Date.now()), eint = protTag(heute), summe = protSumme(eint);
  var kg = protKg(), lang = currentLang() === "en" ? "en-GB" : "de-DE", s = state.db.settings;
  var onboarding = !koerperDaten() && !p.spaeter;
  /* Wochenblick: die letzten sieben Tage, heute rechts */
  var tage = [], ziel = protZiel();
  for(var i = 6; i >= 0; i--){
    var k = kalTagKey(kalPlus(new Date(), -i)), e = protTag(k);
    tage.push({ key:k, sum:protSumme(e), n:e.length });
  }
  var max = Math.max.apply(null, [ziel, 1].concat(tage.map(function(x){ return x.sum; }))) * 1.1;
  var erfasst = tage.filter(function(x){ return x.n > 0; }), avg = erfasst.length ? Math.round(erfasst.reduce(function(a, x){ return a + x.sum; }, 0) / erfasst.length) : null;
  var bezug = protBezugKg(), avgKg = avg && bezug ? avg / bezug : null, hinweis = "";
  if(avgKg && avgKg > (protZielGilt() === "ab" ? 2.7 : 2.2)) hinweis = '<div class="prot-tip">'+esc(protT("viel"))+'</div>';
  else if(avg && ziel && avg >= ziel * 0.95) hinweis = '<div class="prot-tip">'+esc(protT("ok"))+'</div>';
  else if(avg && ziel) hinweis = '<div class="prot-tip">'+esc(protLuecke(ziel - avg))+'</div>';
  var saeulen = tage.map(function(x){
    var d = kalTagDatum(x.key);
    return '<div class="prot-saeule"><div class="prot-s-bal'+(x.n ? '' : ' leer')+'" style="height:calc((100% - 22px) * '+(x.sum / max).toFixed(3)+')"></div>'+
      '<small>'+esc(d.toLocaleDateString(lang, { weekday:"short" }).replace(/\.$/, ""))+'</small></div>';
  }).join("");
  var linie = ziel ? '<div class="prot-ziel" style="bottom:calc(22px + (100% - 22px) * '+(ziel / max).toFixed(3)+')"></div>' : "";
  var vt = [0, 0, 0];
  eint.forEach(function(e){ var h = new Date(e.at).getHours(); vt[h < 11 ? 0 : h < 16 ? 1 : 2] += e.p; });
  var verteil = eint.length > 1 ? '<section class="prot-karte"><h3>'+esc(protT("verteilung"))+'</h3><div class="prot-verteil">'+
    ["morgens", "mittags", "abends"].map(function(k2, i2){ return '<div><b>'+vt[i2]+' g</b><small>'+esc(protT(k2))+'</small></div>'; }).join("")+'</div></section>' : "";
  var favHTML = protFavoritenHTML(protMengeMerk), katHTML = protKatalogHTML(protSuchText);
  var liste = eint.length ? eint.slice().reverse().map(function(e){
    return '<div class="prot-eintrag"><div class="prot-e-links"><b>'+esc(protEintragName(e))+'</b><small>'+protZeit(e.at)+(e.a ? ' · '+e.a+' g' : '')+'</small></div>'+
      '<div class="prot-e-rechts">'+e.p+' g <button type="button" class="prot-x" data-pdel="'+esc(e.id)+'" aria-label="'+esc(protT("loeschen"))+'">×</button></div></div>';
  }).join("") : '<p class="prot-leer">'+esc(protT("leer"))+'</p>';
  var profilForm = koerperFormHTML(s, { ohneName:true });
  var zielChips = '<h4>'+esc(protT("zielTitel"))+'</h4><div class="prot-stufen">'+[["ab", "zielAb"], ["halten", "zielHalten"], ["auf", "zielAuf"]].map(function(x){
    return '<button type="button" class="prot-stufe'+(protZielArt() === x[0] ? ' an' : '')+'" data-pziel="'+x[0]+'" aria-pressed="'+(protZielArt() === x[0])+'">'+esc(protT(x[1]))+'</button>';
  }).join("")+'</div>';
  var sonder = '<p class="prot-hint-txt" style="margin-top:12px">'+esc(protT("sonder"))+'</p>';
  var onb = onboarding
    ? '<section class="prot-karte prot-onb"><h3>'+esc(protT("onbTitel"))+'</h3><p class="prot-hint-txt">'+esc(protT("onbText"))+'</p>'+profilForm+zielChips+sonder+
      '<div class="prot-onb-knoepfe"><button type="button" class="prot-btn" data-ponbfertig>'+esc(protT("onbFertig"))+'</button>'+
      '<button type="button" class="prot-btn ghost" data-ponbspaeter>'+esc(protT("onbSpaeter"))+'</button></div></section>' : '';
  /* „Eigenes hinzufügen“ liegt in einem Sheet mit drei Formularen (Gramm · Eigener Button · Kombi), immer nur eines sichtbar */
  var eiGramm = '<p class="prot-hint-txt">'+esc(protT("manuellHint"))+'</p>'+
    '<div class="prot-form"><div class="voll"><label>'+esc(protT("name"))+'</label><input id="pManN" maxlength="40"></div>'+
    '<div><label>g</label><input id="pManG" type="text" inputmode="decimal" placeholder="25"></div>'+
    '<button type="button" class="prot-btn" data-pmanu>'+esc(protT("hinzu"))+'</button></div>';
  var eiEigen = '<p class="prot-hint-txt">'+esc(protT("eigenHint"))+'</p>'+
    '<div class="prot-form"><div class="voll"><label>'+esc(protT("name"))+'</label><input id="pEN" maxlength="40"></div>'+
    '<div><label>'+esc(protT("portion"))+'</label><input id="pEA" type="text" inputmode="decimal" placeholder="200"></div>'+
    '<div><label>'+esc(protT("je100"))+'</label><input id="pEP" type="text" inputmode="decimal" placeholder="12"></div>'+
    '<div class="voll prot-zeile-flex"><span class="prot-hint-txt" id="pEVor" style="margin:0">'+esc(protT("vorschau", { g:"–" }))+'</span>'+
    '<button type="button" class="prot-btn" data-peneu>'+esc(protT("anlegen"))+'</button></div></div>';
  var eiKombi = '<p class="prot-hint-txt">'+esc(protT("kombiHint"))+'</p>'+
    '<div class="prot-form"><div class="voll"><label>'+esc(protT("name"))+'</label><input id="pKN" maxlength="40"></div></div>'+
    (p.knoepfe.length
      ? '<p class="prot-hint-txt" style="margin:10px 0 6px">'+esc(protT("kombiWahl"))+'</p>'+
        '<div class="prot-stufen" style="grid-template-columns:repeat(2,1fr)">'+p.knoepfe.map(function(b){
          return '<button type="button" class="prot-stufe" data-pkc="'+esc(b.id)+'" aria-pressed="false">'+esc(b.n)+'<small>+'+b.p+' g</small></button>'; }).join("")+'</div>'+
        '<button type="button" class="prot-btn" data-pkombi>'+esc(protT("kombiAnlegen"))+'</button>'
      : '<p class="prot-leer">'+esc(protT("kombiLeer"))+'</p>');
  /* Reiter: Heute (Standard) · Woche · Bedarf; alle drei Bereiche werden immer gezeichnet, nur einer ist sichtbar (so finden die Handler unten alle Felder) */
  if(onboarding) protTab = "heute";
  var reiter = [["heute", protT("heute")], ["woche", protT("tabWoche")], ["bedarf", protT("tabBedarf")]];
  function panel(k){ return ' data-ppanel="'+k+'" role="tabpanel"'+(protTab === k ? '' : ' hidden'); }
  var woche = '<section class="prot-karte"><h3>'+esc(protT("woche"))+'</h3><div class="prot-wochen">'+saeulen+linie+'</div>'+
    '<div class="prot-schnitt"><span>'+esc(protT("schnitt"))+'</span>'+
    '<div class="prot-gross"><b>'+(avg ? avg : '–')+' g</b>'+(avgKg ? '<span>'+protZahl(avgKg)+' '+esc(protT("gkg"))+'</span>' : '')+'</div></div>'+hinweis+'</section>'+verteil;
  var bedarf = '<section class="prot-karte"><h3>'+esc(protT("koerper"))+'</h3>'+(onboarding ? '<p class="prot-hint-txt">'+esc(protT("bedarfOnb"))+'</p>' : profilForm)+'</section>'+
    '<section class="prot-karte">'+(onboarding ? '' : zielChips)+
      '<div id="pStufen">'+protStufenHTML()+'</div><div id="pWeg">'+protWegHTML()+'</div>'+faqLinkHTML("eiweiss")+sonder+'</section>'+
    '<details class="prot-karte prot-info" data-pdet="info"'+(protOffen.info ? ' open' : '')+'><summary>'+esc(protT("info"))+'</summary>'+
      '<ul>'+protT("infoListe").map(function(z){ return '<li>'+esc(z)+'</li>'; }).join("")+'</ul><h4>'+esc(protT("quellenTitel"))+'</h4><ul>'+protT("quellen").map(function(z){ return '<li>'+esc(z)+'</li>'; }).join("")+'</ul></details>'+
    '<p class="prot-hint-txt prot-keine-beratung">'+esc(protT("keineBeratung"))+'</p>';
  app.innerHTML = topbar(protT("titel"), { back:"#training", right:kopfSymboleNeu() }) +
    '<div class="prot-seite">'+
      '<div class="seg-row prot-tabs" role="tablist" aria-label="'+esc(protT("titel"))+'">'+reiter.map(function(r){
        return '<button type="button" role="tab" data-ptab="'+r[0]+'" class="'+(protTab === r[0] ? 'active' : '')+'" aria-selected="'+(protTab === r[0])+'">'+esc(r[1])+'</button>'; }).join("")+'</div>'+
      '<div class="prot-panel"'+panel("heute")+'>'+
        onb+
        '<section class="prot-karte prot-heute" aria-label="'+esc(protT("heute"))+'">'+
          '<div class="prot-kopfzeile"><span class="prot-label">'+esc(protT("heute"))+'</span>'+
          '<button type="button" class="prot-rueck" data-prueck'+(eint.length ? '' : ' disabled')+'>'+esc(protT("rueck"))+'</button></div>'+
          '<div id="pKopf">'+protKopfHTML(summe)+'</div></section>'+
        '<section class="prot-karte prot-erfassen"><div class="prot-menge-zeile"><div class="prot-menge-feld"><label for="pFG">'+esc(protT("menge"))+'</label>'+
          '<input id="pFG" type="text" inputmode="decimal" value="'+studioKg(protMengeMerk)+'"></div>'+
          '<button type="button" class="prot-btn ghost" data-peigenauf aria-haspopup="dialog">'+esc(protT("eigenBtn"))+'</button></div>'+
          '<h3>'+esc(protT("favoriten"))+'</h3>'+favHTML+'</section>'+
        '<details class="prot-karte prot-katalog" data-pdet="katalog"'+(protOffen.katalog === true ? ' open' : '')+'><summary>'+esc(protT("katalog"))+'</summary>'+
          '<p class="prot-hint-txt">'+esc(protT("katalogHint"))+'</p>'+
          '<div class="prot-form"><div class="voll"><label for="pSuche">'+esc(protT("suche"))+'</label><div class="lib-search">'+svgIcon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>', "ico s-ico")+'<input id="pSuche" type="search" autocomplete="off" maxlength="40" placeholder="'+esc(protT("suchePh"))+'" value="'+esc(protSuchText)+'"></div></div></div>'+
          '<div id="pKat" style="margin-top:8px">'+(katHTML || '<p class="prot-leer">'+esc(protT("sucheLeer"))+'</p>')+'</div></details>'+
        '<section class="prot-karte"><h3>'+esc(protT("liste"))+'</h3>'+liste+'</section>'+
      '</div>'+
      '<div class="prot-panel"'+panel("woche")+'>'+woche+'</div>'+
      '<div class="prot-panel"'+panel("bedarf")+'>'+bedarf+'</div>'+
      '<div class="confirm-overlay prot-sheet" data-psheet hidden><div class="confirm-sheet" role="dialog" aria-modal="true" aria-label="'+esc(protT("eigenDetails"))+'">'+
        '<h3>'+esc(protT("eigenDetails"))+'</h3>'+
        '<div class="seg-row prot-sub" role="tablist">'+[["gramm", "subGramm"], ["eigen", "subEigen"], ["kombi", "subKombi"]].map(function(x, i){
          return '<button type="button" role="tab" data-psub="'+x[0]+'" class="'+(i ? '' : 'active')+'">'+esc(protT(x[1]))+'</button>'; }).join("")+'</div>'+
        '<div data-psubp="gramm">'+eiGramm+'</div><div data-psubp="eigen" hidden>'+eiEigen+'</div><div data-psubp="kombi" hidden>'+eiKombi+'</div>'+
        '<div class="btn-row"><button type="button" class="btn btn-secondary" data-peigenzu>'+esc(protT("schliessen"))+'</button></div>'+
      '</div></div>'+
    '</div>';
  bindCommon();
  function neu(){ var y = window.scrollY; renderProtein(); window.scrollTo(0, y); }
  /* Reiter wechseln, ohne neu zu zeichnen (Eingaben bleiben stehen) */
  app.querySelectorAll("[data-ptab]").forEach(function(b){
    b.addEventListener("click", function(){
      protTab = b.getAttribute("data-ptab");
      app.querySelectorAll("[data-ptab]").forEach(function(x){ var an = x === b; x.classList.toggle("active", an); x.setAttribute("aria-selected", an); });
      app.querySelectorAll("[data-ppanel]").forEach(function(pn){ pn.hidden = pn.getAttribute("data-ppanel") !== protTab; });
      window.scrollTo(0, 0);
    });
  });
  /* Sheet „Eigenes hinzufügen“ */
  var sheet = app.querySelector("[data-psheet]");
  function sheetZu(){ sheet.hidden = true; document.body.classList.remove("prot-sheet-offen"); }
  app.querySelector("[data-peigenauf]").addEventListener("click", function(){ sheet.hidden = false; document.body.classList.add("prot-sheet-offen"); });
  sheet.querySelector("[data-peigenzu]").addEventListener("click", sheetZu);
  sheet.addEventListener("click", function(e){ if(e.target === sheet) sheetZu(); });
  sheet.addEventListener("keydown", function(e){ if(e.key === "Escape") sheetZu(); });
  sheet.querySelectorAll("[data-psub]").forEach(function(b){
    b.addEventListener("click", function(){
      var k = b.getAttribute("data-psub");
      sheet.querySelectorAll("[data-psub]").forEach(function(x){ x.classList.toggle("active", x === b); });
      sheet.querySelectorAll("[data-psubp]").forEach(function(pn){ pn.hidden = pn.getAttribute("data-psubp") !== k; });
    });
  });
  app.querySelectorAll("[data-pdet]").forEach(function(d){ d.addEventListener("toggle", function(){ protOffen[d.getAttribute("data-pdet")] = d.open; }); });
  /* Körperdaten (Gewicht, Größe, Alter, Geschlecht, Aktivität): gemeinsam mit Fortschritt; nach jeder Änderung nur die Kopfkarte aktualisieren (Eingabe behält den Fokus) */
  koerperBinden(app);
  function kopfAktualisieren(){ var kopf = document.getElementById("pKopf"); if(kopf) kopf.innerHTML = protKopfHTML(protSumme(protTag(kalTagKey(Date.now()))));
    var w = document.getElementById("pWeg"), st = document.getElementById("pStufen");
    if(w) w.innerHTML = protWegHTML();
    /* Knöpfe nur neu zeichnen, wenn sie kommen oder gehen (Alter über/unter 18): sonst ginge ein Tipp verloren, der das Feld gerade verlässt */
    if(st && !!st.firstChild !== (protAbSperre() !== "jung")){ st.innerHTML = protStufenHTML(); stufenBinden(st); }
  }
  app.querySelectorAll(".koerper-form input, .koerper-form button").forEach(function(el){
    el.addEventListener("change", function(){ setTimeout(kopfAktualisieren, 0); });
    el.addEventListener("click", function(){ setTimeout(kopfAktualisieren, 0); });
    el.addEventListener("blur", function(){ setTimeout(kopfAktualisieren, 0); });
  });
  var fertig = app.querySelector("[data-ponbfertig]");
  if(fertig) fertig.addEventListener("click", function(){
    var kg2 = parseFloat(String(document.getElementById("k-kg").value).replace(",", "."));
    if(!(kg2 >= 30 && kg2 <= 250)){ showToast(protT("onbFehl")); return; }
    document.getElementById("k-kg").dispatchEvent(new Event("change"));   // speichert alle Felder über koerperBinden
    neu();
  });
  var spaeter = app.querySelector("[data-ponbspaeter]");
  if(spaeter) spaeter.addEventListener("click", function(){ p.spaeter = true; save(); neu(); });
  app.querySelectorAll("[data-pbtn]").forEach(function(b){
    b.addEventListener("click", function(){
      var id = b.getAttribute("data-pbtn"), kn = protDaten().knoepfe.filter(function(x){ return x.id === id; })[0];
      if(!kn) return;
      kn.nutz = (kn.nutz || 0) + 1;
      protEintragen(kn.n, kn.p, kn.a);
      neu();
    });
    /* Lange drücken: Portionsfaktor ½ × / 1 × / 1,5 × / 2 × */
    langDruck(b, function(){
      var kn = protDaten().knoepfe.filter(function(x){ return x.id === b.getAttribute("data-pbtn"); })[0];
      if(!kn) return;
      openActionSheet(kn.n+" · "+protT("faktor"), [[0.5, "½"], [1, "1"], [1.5, "1,5"], [2, "2"]].map(function(f){
        return { ico:'<path d="M12 5v14M5 12h14"/>', label:f[1]+" × · +"+Math.round(kn.p * f[0])+" g", fn:function(){
          kn.nutz = (kn.nutz || 0) + 1; protEintragen(kn.n, kn.p * f[0], Math.round(kn.a * f[0])); neu(); } };
      }));
    });
  });
  /* Katalog: Tipp trägt die Menge aus „Menge (g)“ ein; der Stern setzt einen Favoriten (erscheint unter dem Katalog) */
  var fG = document.getElementById("pFG");
  if(fG) fG.addEventListener("change", function(){ var g = kommaZahl(fG.value); if(g > 0 && g <= 2000) protMengeMerk = g; });
  /* Suche: der Text liegt in protSuchText, weil neu() die Seite neu zeichnet; das Feld bleibt mit Cursor am Ende fokussiert */
  var sIn = document.getElementById("pSuche");
  if(sIn) sIn.addEventListener("input", function(){
    protSuchText = sIn.value;
    var y = window.scrollY; renderProtein(); window.scrollTo(0, y);
    var s2 = document.getElementById("pSuche");
    if(s2){ s2.focus({ preventScroll:true }); s2.setSelectionRange(s2.value.length, s2.value.length); }
  });
  app.querySelectorAll("[data-pfood]").forEach(function(b){
    b.addEventListener("click", function(){
      var f = PROT_FOODS[+b.getAttribute("data-pfood")], g = kommaZahl(fG.value);
      if(!f || !(g > 0 && g <= 2000)) return;
      protMengeMerk = g;
      protEintragen(f[0], g * f[1] / 100, Math.round(g), true);
      neu();
    });
  });
  app.querySelectorAll("[data-pstern]").forEach(function(b){
    b.addEventListener("click", function(e){
      e.stopPropagation();
      var f = PROT_FOODS[+b.getAttribute("data-pstern")];
      if(f){ protFavWechseln(f[0]); neu(); }
    });
  });
  /* Favoriten aus dem Katalog: ein Tipp trägt die Menge aus „Menge (g)“ ein */
  app.querySelectorAll("[data-pfav]").forEach(function(b){
    b.addEventListener("click", function(){
      var f = PROT_FOODS[+b.getAttribute("data-pfav")], g = kommaZahl(fG.value);
      if(!f || !(g > 0 && g <= 2000)) return;
      protMengeMerk = g;
      protEintragen(f[0], g * f[1] / 100, Math.round(g), true);
      neu();
    });
  });
  /* Kombi-Button: Summe mehrerer Buttons als ein neuer */
  app.querySelectorAll("[data-pkc]").forEach(function(b){
    b.addEventListener("click", function(){ var an = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", an); b.classList.toggle("an", an); });
  });
  var kombi = app.querySelector("[data-pkombi]");
  if(kombi) kombi.addEventListener("click", function(){
    var n = document.getElementById("pKN").value.trim(), ids = [];
    app.querySelectorAll("[data-pkc].an").forEach(function(b){ ids.push(b.getAttribute("data-pkc")); });
    if(!n || ids.length < 2){ showToast(protT("kombiFehl")); return; }
    var teile = protDaten().knoepfe.filter(function(x){ return ids.indexOf(x.id) > -1; });
    protDaten().knoepfe.unshift({ id:uid(), n:n, a:teile.reduce(function(sum, x){ return sum + x.a; }, 0), p:teile.reduce(function(sum, x){ return sum + x.p; }, 0), nutz:0 });
    save(); neu(); showToast(protT("angelegt"));
  });
  app.querySelectorAll("[data-pdel]").forEach(function(b){
    b.addEventListener("click", function(){
      var id = b.getAttribute("data-pdel"), p2 = protDaten(), k2 = kalTagKey(Date.now());
      p2.tage[k2] = (p2.tage[k2] || []).filter(function(e){ return e.id !== id; });
      save(); neu();
    });
  });
  var rueck = app.querySelector("[data-prueck]");
  if(rueck) rueck.addEventListener("click", function(){
    var p2 = protDaten(), k2 = kalTagKey(Date.now());
    if(p2.tage[k2] && p2.tage[k2].length){ p2.tage[k2].pop(); save(); neu(); }
  });
  var manu = app.querySelector("[data-pmanu]");
  if(manu) manu.addEventListener("click", function(){
    var g = kommaZahl(document.getElementById("pManG").value), n = document.getElementById("pManN").value.trim();
    if(!(g > 0 && g <= 300)) return;
    protEintragen(n || protT("manuellName"), g, 0);
    neu();
  });
  var eN = document.getElementById("pEN"), eA = document.getElementById("pEA"), eP = document.getElementById("pEP"), vor = document.getElementById("pEVor");
  function eVorschau(){ var a = kommaZahl(eA.value), per = kommaZahl(eP.value); vor.textContent = protT("vorschau", { g:(a > 0 && per > 0 ? Math.round(a * per / 100) : "–") }); }
  if(eA && eP){ eA.addEventListener("input", eVorschau); eP.addEventListener("input", eVorschau); }
  var neuB = app.querySelector("[data-peneu]");
  if(neuB) neuB.addEventListener("click", function(){
    var a = kommaZahl(eA.value), per = kommaZahl(eP.value), n = eN.value.trim();
    if(!n || !(a > 0) || !(per > 0)){ showToast(protT("fehlEingabe")); return; }
    protDaten().knoepfe.unshift({ id:uid(), n:n, a:Math.round(a), p:Math.round(a * per / 100), nutz:0 });
    save(); neu(); showToast(protT("angelegt"));
  });
  app.querySelectorAll("[data-pziel]").forEach(function(b){
    b.addEventListener("click", function(){ protDaten().ziel = b.getAttribute("data-pziel"); save(); neu(); });
  });
  function stufenBinden(wo){ wo.querySelectorAll("[data-pstufe]").forEach(function(b){
    b.addEventListener("click", function(){ protDaten().stufe = +b.getAttribute("data-pstufe"); save(); neu(); });
  }); }
  stufenBinden(app);
}
