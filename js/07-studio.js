"use strict";
/* ============ Studio ============
   Übungen an Geräten und mit freien Gewichten als Kacheln. Jede Übung hat „ihre Karte“ (#studio/<id>):
   Gewicht × Wiederholungen eintragen (vorausgefüllt), danach läuft die Pause, Verlauf, Notiz und
   Steigerung nach der doppelten Progression (Ziel zweimal hintereinander geschafft -> Gewicht hoch).
   Daten: settings.studio[id] = { kg, pause, notiz, zuletzt, log:[{ at, s:[[kg, wdh], …] }], ziel:{ saetze, wdh }, timer:{ reps, work, rest },
   modus:"timer" } - nur auf dem Gerät. kg, pause und ziel stellt man im Plan (Zeile je Übung) oder auf der Übungskarte ein, beides ist dasselbe. */
var studioQuery = "", studioPause = null;
function studioAlle(){ return state.db.settings.studio || (state.db.settings.studio = {}); }
function studioEintragAlle(id){ return (state.db.settings.studio || {})[id] || null; }   // die ganze Übung: Logbuch, Bestwerte, Statistik
/* Werte je BLOC (Test 10, V1, Entscheidung Kevin): steckt eine Übung in mehreren BLOCs, hat jeder BLOC eigene Ziele, Gewicht, Pause und eigenen Steigerungsstand (p.werte[id]).
   Die Runden tragen ihren BLOC (l.b): Vorschlag, „Letztes Mal“ und Steigerung vergleichen nur Trainings desselben BLOCs. Logbuch, Bestwerte und Pausen-Erkennung bleiben übungsweit.
   Ein BLOC ohne eigene Werte nutzt die Werte der Übung; beim ersten Ändern bekommen auch die anderen BLOCs ihren bisherigen Stand fest zugeordnet. */
/* STUDIO_JE_BLOC (die Felder je BLOC) steht in 01-basis.js: die Umstellung beim Laden braucht sie */
var STUDIO_GETEILT = ["log", "best", "notiz", "schritt", "einheit", "modus", "zuletzt", "rm1", "probe"];   // rm1/probe: Startgewicht beim ersten Mal (übungsweit)
function studioWertKopie(v){ return v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v; }
function studioWerteKopie(e){ var o = {}; STUDIO_JE_BLOC.forEach(function(k){ if(e[k] !== undefined) o[k] = studioWertKopie(e[k]); }); return o; }
function studioBlocPlan(id){   // der geöffnete BLOC (oder der erste folgende), in dem die Übung steht
  var p = stPlanAktiv ? stPlanFind(stPlanAktiv) : null; if(!p) return null;
  if(stPlanIds(p).indexOf(id) > -1) return p;
  return planFolge(p).filter(function(q){ return stPlanIds(q).indexOf(id) > -1; })[0] || null;
}
function studioBlocFuer(id){   // nur nötig, wenn die Übung in mehreren BLOCs steckt oder der BLOC schon eigene Werte hat
  var p = studioBlocPlan(id); if(!p) return null;
  if(p.werte && p.werte[id]) return p;
  if(studioErsatzFuer(p, id)) return p;
  return stPlaene().filter(function(q){ return stPlanIds(q).indexOf(id) > -1; }).length > 1 ? p : null;
}
/* Kevin 2026-12-23 (Test 31): Ein Ersatz wegen „Rücksicht auf“ übernimmt vom Original Sätze und Pause, bei zwei Übungen nach Zeit auch die Sekunden.
   Die Wiederholungen bringt er selbst mit, das Gewicht des Originals nie. Das gilt, bis er in diesem BLOC eigene Werte hat (p.werte[id]: selbst eingestellt oder trainiert). */
function studioErsatzFuer(p, id){   // das Original, wenn die Übung in diesem BLOC gerade als Ersatz steht, sonst null
  if(!p || typeof schonSig !== "function" || !(schonSig() || p.statt)) return null;   // p.statt: heute begonnen, auch wenn die Rücksicht inzwischen aus ist
  var it = stPlanSchonItems(p).filter(function(x){ return x.ex === id && x.schonStatt; })[0];
  return it ? it.schonStatt : null;
}
var studioErsatzRechnet = 0;   // 1: der Ersatz mit seinen eigenen Angaben, 2: der BLOC wie gespeichert (mit dem Original)
function studioErsatzWerte(p, id, q){
  var orig = !studioErsatzRechnet && !(p.werte && p.werte[id]) && studioErsatzFuer(p, id);
  if(!orig) return null;
  var alt = stPlanAktiv; stPlanAktiv = p.id;
  try{
    studioErsatzRechnet = 1; var zeit = studioNachZeit(id);
    studioErsatzRechnet = 2; var saetze = studioZiel(orig).saetze, pause = satzPauseSek(orig), tm = zeit && studioNachZeit(orig) ? studioTimer(orig) : null;
    return { ziel:Object.assign({}, q.ziel, { saetze:saetze }), pause:pause, timer:tm || Object.assign({}, q.timer, { reps:saetze, rest:pause }) };
  } finally { stPlanAktiv = alt; studioErsatzRechnet = 0; }
}
function studioEintrag(id){
  var e = studioEintragAlle(id), p = studioBlocFuer(id);
  if(p) return studioSicht(p, id, e);
  var log = e && rundenGetrennt(e.log, studioBlocPlan(id));
  if(!e || log === e.log) return e;
  var v = Object.assign({}, e); v.log = log;
  Object.defineProperty(v, "alleLog", { value:e.log || [], enumerable:false });
  return v;
}
/* Angefangener BLOC und Freies Training am selben Tag (31.12.) vermischen sich nicht: außerhalb eines BLOCs zählen dessen offene Runden nicht mit,
   in BLOC p zählt eine freie offene Runde nur, solange er für die Übung keine eigene offene hat und sie nicht aus „Freies Training“ kommt (l.f). Die eigene offene Runde steht am Ende (studioOffen sieht nur dort nach),
   auch wenn das andere Training danach angefangen und schon gespeichert wurde. Offen ist nur die letzte eigene Runde: eine ältere, auf die schon eine neue folgte, bleibt abgelöst. */
function rundenGetrennt(log, p){
  if(!log || !log.length) return log;
  var ende = log.slice(-6), offen = ende.filter(rundeNochOffen);
  if(!offen.length) return log;
  function eigen(l){ return !!l && (p ? l.b === p.id : l.b == null || !stPlanFind(l.b)); }
  var o = ende.filter(eigen).pop(); if(!rundeNochOffen(o)) o = null;
  function fremd(l){ return offen.indexOf(l) > -1 && !eigen(l) && (!p || !!o || !!l.f); }
  if(!offen.some(fremd) && (!o || log[log.length-1] === o)) return log;
  return log.filter(function(l){ return l !== o && !fremd(l); }).concat(o ? [o] : []);
}
function studioSicht(p, id, e){   // die Übung, wie dieser BLOC sie sieht
  var ers = studioErsatzWerte(p, id, (p.werte && p.werte[id]) || e || {});
  if(!e){ if(!ers) return null; e = { log:[] }; }
  var q = Object.assign({}, (p.werte && p.werte[id]) || e, ers), v = {};
  Object.keys(e).forEach(function(k){ if(k !== "log" && STUDIO_JE_BLOC.indexOf(k) < 0) v[k] = e[k]; });
  STUDIO_JE_BLOC.forEach(function(k){ if(q[k] !== undefined) v[k] = studioWertKopie(q[k]); });
  v.log = (e.log || []).filter(function(l){ return l.b == null || l.b === p.id; });
  /* Test 32, 4: Runden einer inzwischen ersetzten Übung (l.von) gelten auch in BLOCs, die noch keine eigene Runde haben */
  if(!v.log.some(function(l){ return l.s && l.s.length; })) v.log = (e.log || []).filter(function(l){ return l.b == null || l.b === p.id || (l.von && !rundeNochOffen(l)); });
  v.log = rundenGetrennt(v.log, p);
  Object.defineProperty(v, "alleLog", { value:e.log || [], enumerable:false });
  return v;
}
/* Bekommt eine Übung in BLOC p eigene Werte, behalten alle anderen BLOCs mit ihr ihren bisherigen Stand */
function studioAndereFest(p, id, e){
  stPlaene().forEach(function(q){ if(q !== p && stPlanIds(q).indexOf(id) > -1 && !(q.werte && q.werte[id])){ if(!q.werte) q.werte = {}; q.werte[id] = studioWerteKopie(studioSicht(q, id, e)); } });
}
/* Zum Schreiben: im BLOC dessen eigene Werte (gespeichert werden nur sie), Protokoll, Notiz und Schritt gehen weiter an die Übung */
function studioSchreib(id){
  var a = studioAlle(), e = a[id] || (a[id] = { log:[] }), p = studioBlocFuer(id);
  if(!p) return e;
  if(!p.werte) p.werte = {};
  if(!p.werte[id]){
    studioAndereFest(p, id, e);
    p.werte[id] = studioWerteKopie(studioSicht(p, id, e));
  }
  var w = p.werte[id];
  STUDIO_GETEILT.forEach(function(k){
    Object.defineProperty(w, k, { configurable:true, enumerable:false, get:function(){ return e[k]; }, set:function(x){ e[k] = x; } });
  });
  return w;
}
/* Die Übungswerte folgen dem zuletzt Eingestellten: Startwert für neue BLOCs und freies Training. Aus „Überrasch mich“ (p.einheit) kommt nur das Gewicht mit:
   Sätze und Pause gelten dort für das eine Training (1 × 60 s, 10 s Pause) und sollen nicht in neuen BLOCs auftauchen */
function studioSpiegeln(id){
  var p = studioBlocFuer(id), w = p && p.werte && p.werte[id], e = studioEintragAlle(id);
  if(w && e) (p.einheit ? ["kg"] : ["kg", "pause", "ziel"]).forEach(function(k){ if(w[k] !== undefined) e[k] = studioWertKopie(w[k]); });
}
/* Kevin 31.12.: Ein neues Gewicht ist der neue Standard der Übung - im Freien Training und in jedem BLOC. Gilt beim Speichern eines Trainings (studioStandardAus),
   beim Einstellen von Hand und beim Übernehmen eines Vorschlags. Ausnahme: BLOCs mit deutlich anderem Ziel (über STANDARD_WDH Wiederholungen Unterschied, Zeit statt
   Wiederholungen) behalten ihr Gewicht, sonst stünden 100 kg aus 5 × 5 im Volumentag mit 3 × 10. Sätze, Wiederholungen und Pause bleiben Sache des BLOCs. */
var STANDARD_WDH = 3;   // 10 und 12 gehören zusammen, 6 (Schwer) und 10 (Volumen) nicht
function studioStandard(id, l){   // im BLOC des Trainings aufrufen (stPlanAktiv), frei: ohne; l: die Runde, aus der das Gewicht kommt (von Hand: ohne)
  var hier = studioEintrag(id), kg = hier && hier.kg, e = studioEintragAlle(id), p = studioBlocPlan(id), ex = findExercise(id);
  if(!e || !ex || !(kg > 0) || studioNurBlock(ex)) return;
  var zeit = studioNachZeit(id), wdh = studioZiel(id).wdh, jetzt = Date.now();
  if(l && !p){   // Freies Training: es zählt, was wirklich gemacht wurde - sein Ziel kann noch vom zuletzt trainierten BLOC stammen
    var a = arbeitsSaetze(l).filter(function(s){ return s[0] === kg; }), n = a.map(function(s){ return s[1]; }).sort(function(x, y){ return x - y; });
    if(n.length){ zeit = a[0][4] === 1; wdh = n[Math.floor((n.length - 1)/2)]; }
  }
  function aehnlich(q){ return uhrMitBloc(q, function(){ return studioNachZeit(id) === zeit && (zeit || Math.abs(studioZiel(id).wdh - wdh) <= STANDARD_WDH); }); }
  if(!p || !(e.kg > 0) || aehnlich(null)) e.kg = kg;   // Freies Training: gleiche Regel, 5 schwere Wiederholungen sind kein Maß für 10
  stPlaene().forEach(function(q){
    var w = q.werte && q.werte[id]; if(!w || (p && q.id === p.id) || w.kg === kg) return;
    if((e.log || []).some(function(l){ return l.b === q.id && (l.s || []).length && rundeNochOffen(l); })) return;   // dort läuft gerade ein Training mit dieser Übung
    if(!aehnlich(q)) return;
    if(kg > w.kg && w.zielBasis){ w.ziel = { saetze:(w.ziel && w.ziel.saetze) || 3, wdh:w.zielBasis }; delete w.zielBasis; }   // wie nach einer Steigerung: Wiederholungen wieder unten
    delete w.ruecknahmeKg; delete w.ruecknahmeN;
    if(l) w.std = { at:l.at, vor:w.kg === undefined ? null : w.kg, kg:kg }; else delete w.std;   // wird das Training korrigiert oder gelöscht, folgt das Gewicht (studioStandardFolgt)
    w.kg = kg; w.manuell = jetzt;   // wie von Hand eingestellt: bis zum nächsten Training kein Vorschlag aus den alten Runden
  });
}
/* Vertippt (650 statt 65 kg): Wird das Training, aus dem der Standard kam, korrigiert oder gelöscht, ziehen die anderen BLOCs mit. Nicht, wenn dort seither etwas Eigenes gilt */
function studioStandardFolgt(id, betroffen){
  var e = studioEintragAlle(id), log = (e && e.log) || [];
  stPlaene().forEach(function(q){
    var w = q.werte && q.werte[id], d = w && w.std; if(!d) return;
    var l = betroffen.filter(function(x){ return x.at === d.at; })[0]; if(!l) return;
    delete w.std;
    if(w.kg !== d.kg || log.some(function(x){ return x.b === q.id && x.at > d.at && (x.s || []).length; })) return;
    var neu = log.indexOf(l) > -1 ? rundeArbeitsKg(l) : d.vor;
    if(neu == null) delete w.kg; else w.kg = neu;
    if(log.indexOf(l) > -1) w.std = { at:d.at, vor:d.vor, kg:w.kg };
  });
}
function studioStandardAus(ids){   // gespeichertes Training: seine Übungen mit Sätzen; Leichtwochen setzen keinen Standard
  ids.forEach(function(id){ var l = studioOffen(studioEintrag(id)); if(l && l.s.length && !l.leicht) studioStandard(id, l); });
}
/* Ziel einer Übung: Sätze × Wiederholungen. Voreinstellung aus STUDIO_ZIEL, überschrieben von dem, was im Plan oder auf der Karte eingestellt wurde
   (settings.studio[id].ziel = { saetze, wdh }) - es gilt überall gleich: Plan, Übungskarte, Timer und die Steigerung nach der doppelten Progression. */
function studioZiel(id){
  var ex = findExercise(id), e = studioEintrag(id), g = e && e.ziel;
  // Übungen ohne Gewicht (nur Block) bringen ihre Satzzahl aus Air mit; Wiederholungen sind dort frei wählbar (Voreinstellung 12)
  var z = STUDIO_ZIEL[id] || (ex && ex.custom && ex.art === "wdh" ? [ex.setReps || 3, ex.zielWdh || 10, studioGeraetSchritt(ex, e)] : null) || [studioNurBlock(ex) ? ((e && e.timer && e.timer.reps) || 3) : 3, 12, studioGeraetSchritt(ex, e)];   // Satz-Ziel 3 wie überall (Test 3: Plank stand auf 6)
  // schritt: Gewichtsschritt der +/−-Knöpfe, je Übung einstellbar (Karte), sonst die Voreinstellung; Sätze und Wiederholungen immer ganze Zahlen (Test 30, 13)
  return { saetze:g && g.saetze > 0 ? Math.max(1, Math.round(g.saetze)) : z[0], wdh:g && g.wdh > 0 ? Math.max(1, Math.round(g.wdh)) : z[1], schritt:e && e.schritt > 0 ? e.schritt : z[2] };
}
/* Runden (2026-11-12): ein Log-Eintrag ist eine zusammenhängende Runde. „Training speichern“ schließt die Runde (l.zu); ein weiterer Satz am selben Tag
   beginnt eine neue Runde - so wird ein zweites Training am selben Tag nicht mit dem ersten verschmolzen. Offen ist nur die heutige, nicht gespeicherte Runde. */
function studioOffen(e){
  var log = (e && e.log) || [], l = log.length ? log[log.length-1] : null;
  return l && rundeNochOffen(l) ? l : null;
}
/* Test 11, E: ein Training über Mitternacht bleibt eins - offen ist eine Runde am selben Tag oder bis 4 Stunden nach ihrem letzten Satz; sie behält ihren Starttag */
var RUNDE_OFFEN_MS = 4*3600000;
function rundeNochOffen(l){ return !!l && !l.zu && (studioTag(l.at) === studioTag(Date.now()) || Date.now() - (l.letzte || l.at) < RUNDE_OFFEN_MS); }
/* Höchstens 200 Runden; was aus dem Log fällt, bleibt in den Allzeit-Bestwerten (Test 11, B). Offene Runden bleiben immer. */
function studioLogKuerzen(en){
  var log = en && en.log; if(!log || log.length <= 200) return;
  var weg = log.slice(0, log.length - 200);
  if(weg.some(rundeNochOffen)) return;
  en.best = studioBestMerge(studioBestwerte(weg), studioBestAlt(en.best, weg.some(rundeNachZeit)));
  en.log = log.slice(-200);
}
/* Eine verworfene Runde: das Gewicht von vorher, im BLOC und im gemeinsamen Eintrag (Freies Training). Hat dort inzwischen ein anderes Training etwas gesetzt, bleibt das */
function studioRundeZurueck(id, l){
  var en = studioSchreib(id), g = studioEintragAlle(id), p = studioBlocFuer(id), meins = en.kg === g.kg;
  if(l.kgVor !== undefined) en.kg = l.kgVor; else delete en.kg;
  if(!p || !meins) return;
  if(l.gVor) ["kg", "ziel", "pause"].forEach(function(k){ if(l.gVor[k] === undefined) delete g[k]; else g[k] = studioWertKopie(l.gVor[k]); });
  else if(l.kgVor !== undefined) studioSpiegeln(id); else delete g.kg;
}
function studioRundeFuer(en, jetzt, id){   // die offene Runde der Übung (im BLOC: dieses BLOCs), sonst eine neue
  if(!en.log) en.log = [];
  var p = id ? studioBlocPlan(id) : null;
  var l = studioOffen({ log:rundenGetrennt(p ? en.log.filter(function(x){ return x.b == null || x.b === p.id; }) : en.log, p) });
  if(!l){
    l = { at:jetzt, s:[] }; if(p) l.b = p.id;
    var ge = p && studioBlocFuer(id) ? studioEintragAlle(id) : null;
    if(ge && ge.kg !== undefined) l.gVor = { kg:ge.kg, ziel:studioWertKopie(ge.ziel), pause:ge.pause };   // Stand fürs Freie Training: Verwerfen stellt auch ihn zurück
    if(en.kg !== undefined) l.kgVor = en.kg;   // zum Verwerfen des Trainings (Test 11, D)
    studioLogKuerzen(en);
    en.log.push(l);   // die neue Runde kostet noch keine alte: gekürzt wird beim Abschließen (Test 12, B: Verwerfen verliert nichts)
  }
  if(p) stPlanStattMerken(p, id);
  else if(freiAktiv()) l.f = 1;   // aus „Freies Training“: diese offene Runde übernimmt kein BLOC (rundenGetrennt)
  l.letzte = jetzt;
  return l;
}
/* Arbeitsgewicht einer Runde: das häufigste Gewicht der normalen Sätze, bei Gleichstand das höhere. Aufwärm- und Drop-Sätze zählen nicht -
   ein leichter Ausklang-Satz am Ende senkt das Gewicht fürs nächste Mal also nicht. */
function rundeArbeitsKg(l){   // mindestens die Hälfte der normalen Sätze mit diesem Gewicht, sonst der Median (Pyramide)
  var n = {}, best = null, alle = [];
  ((l && l.s) || []).forEach(function(x){ var ty = satzTyp(x); if(ty === "w" || ty === "d" || ty === "x") return; n[x[0]] = (n[x[0]] || 0) + 1; alle.push(x[0]); });
  if(!alle.length) return null;
  Object.keys(n).forEach(function(k){ if(best === null || n[k] > n[best] || (n[k] === n[best] && +k > +best)) best = k; });
  if(n[best]*2 >= alle.length) return +best;
  alle.sort(function(a, b){ return a - b; });
  return alle[Math.floor((alle.length - 1)/2)];   // Median; bei gerader Zahl das untere der beiden mittleren (eher zu leicht als zu schwer)
}
/* Gewichtsschritt je Gerät (Test 2, N3): Kurzhanteln gibt es meist in 1-kg- (bis 10 kg) bzw. 2-kg-Stufen, Kettlebells in 4-kg-Stufen,
   Langhantel, Multipresse, Kabel und Maschinen in 2,5 kg. Auf der Übungskarte bleibt der Schritt einstellbar (e.schritt). */
function studioGeraetSchritt(ex, e){
  var g = ex ? exAusr(ex) : [], kg = e && e.kg > 0 ? e.kg : 0;
  if(g.indexOf("kh") > -1 && !g.some(function(x){ return x === "lh" || x === "smith" || x === "kabel" || x === "maschine"; })) return kg && kg < 10 ? 1 : 2;
  if(g.indexOf("kb") > -1 && g.length === 1) return 4;
  return 2.5;
}
/* Arbeitsgewicht: was eingestellt wurde (Plan, Karte, Tipp, sonst das Arbeitsgewicht der letzten Runde), sonst 0 */
function studioArbeitsKg(id){
  var e = studioEintrag(id) || {};
  if(e.kg != null) return e.kg;
  var l = e.log && e.log.length ? e.log[e.log.length-1] : null, k = rundeArbeitsKg(l);
  return k != null ? k : (l && l.s.length ? l.s[0][0] : 0);
}
/* Wiederholungsbereich (doppelte Progression): Ziel ± 2, z. B. Ziel 10 → 8–12. Steigern, wenn alle Ziel-Sätze den oberen Rand schaffen; danach wieder unten beginnen.
   Die Untergrenze liegt nicht unter 5 (fachliche Prüfung 2026-11-12), außer das Ziel selbst ist kleiner. */
function studioBereich(id){ var z = studioZiel(id); return { min:Math.max(Math.min(5, z.wdh), z.wdh - 2), max:z.wdh + 2 }; }
/* Jüngste Runde mit Sätzen; mitHeute = false überspringt die offene Runde („Letztes Mal“ auf der Karte, wo „Heute“ schon dasteht) -
   ein schon gespeichertes Training von heute ist damit das letzte Mal */
function studioLetzte(id, mitHeute){
  var e = studioEintrag(id), log = (e && e.log) || [], offen = studioOffen(e);
  for(var i = log.length-1; i >= 0; i--){
    if(log[i].s.length && (mitHeute || log[i] !== offen)) return log[i];
  }
  return null;
}
function studioLetzteText(l){   // „40×12 · 40×11 · 38×10“
  return l.s.map(satzText).join(" · ");
}
function studioTagText(ts){
  return new Date(ts).toLocaleDateString(currentLang(), { weekday:"short", day:"numeric", month:"numeric" });
}
/* Fortschritt je Woche: aus [[Zeitpunkt, Wert], …] wird je Kalenderwoche (Montag) der beste Wert -
   beim Gewicht der höchste, bei Zeiten der niedrigste. Die Kurve zeigt echte Wochenabstände. */
function wochenWerte(liste, niedrigGut, summe){   // summe: je Woche zusammenzählen (Volumen) statt den besten Wert nehmen
  var je = {};
  liste.forEach(function(x){
    var d = new Date(x[0]); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    var w = Math.round(d.getTime() / 6048e5);
    if(summe) je[w] = (je[w] || 0) + x[1];
    else je[w] = w in je ? (niedrigGut ? Math.min(je[w], x[1]) : Math.max(je[w], x[1])) : x[1];
  });
  return Object.keys(je).map(Number).sort(function(a, b){ return a - b; }).map(function(w){ return { w:w, v:je[w] }; });
}
function wochenKurve(pts, cls){
  if(pts.length < 2) return "";
  var vs = pts.map(function(q){ return q.v; }), mx = Math.max.apply(null, vs), mn = Math.min.apply(null, vs), sp = mx - mn || 1;
  var w0 = pts[0].w, wb = pts[pts.length-1].w - w0 || 1;
  return '<svg class="wo-kurve '+(cls || "")+'" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+
    pts.map(function(q){ return ((q.w - w0)/wb*100).toFixed(1)+","+(mx === mn ? 15 : 26 - (q.v - mn)/sp*22).toFixed(1); }).join(" ")+'"/></svg>';
}
/* Wochenwerte je Sicht: "kg" bestes Gewicht, "rm" geschätztes 1RM, "vol" Volumen (Gewicht × Wiederholungen, alle Arbeitssätze der Woche) */
function studioWochen(id, sicht){
  var e = studioEintragAlle(id), log = (e && e.log || []).filter(function(l){ return arbeitsSaetze(l).length; });
  if(!sicht && studioNurBlock(findExercise(id))) sicht = logNachZeit(log) ? "sek" : "wdh";   // ohne Gewicht zählen die Wiederholungen: "wdh" beste Wiederholungen je Satz, "wsum" alle der Woche; nach Zeit "sek" und "zsum"
  if(sicht === "sek" || sicht === "zsum") log = log.filter(rundeNachZeit); else if(sicht === "wdh" || sicht === "wsum") log = log.filter(function(l){ return !rundeNachZeit(l); });
  if(sicht === "zsum") return wochenWerte(log.map(function(l){ return [l.at, studioZeitSumme(l)]; }), false, true).slice(-16);
  if(sicht === "vol") return wochenWerte(log.map(function(l){ return [l.at, studioVolumen(l, id)]; }), false, true).slice(-16);
  if(sicht === "wsum") return wochenWerte(log.map(function(l){ return [l.at, studioWdhSumme(l)]; }), false, true).slice(-16);
  return wochenWerte(log.map(function(l){
    var a = arbeitsSaetze(l);
    return [l.at, Math.max.apply(null, a.map(function(x){ return sicht === "rm" ? satzSchaetzung1RM(x) : sicht === "wdh" || sicht === "sek" ? satzJeWdh(x) : x[0]; }))];
  }), false).slice(-16);
}
/* Satz nach Zeit: [kg, Sekunden, typ, rpe, 1, Wiederholungen, Soll]. Sekunden = ganzer Satz (je Seite), Wiederholungen nur ab 2, Soll nur bei typ "x".
   typ "x" = nicht bestanden (Kevin 23.12.): mindestens die Hälfte gehalten, aber nicht die ganze Zeit. Steht mit der echten Zeit da und gilt als gemacht,
   zählt aber nicht als Arbeitssatz (Bestwert, Volumen, Steigerung). */
/* Satztypen: ein Satz ist [kg, wdh] oder [kg, wdh, typ] mit typ "w" (Aufwärmen), "d" (Drop) oder "f" (bis Versagen). Aufwärmsätze zählen nicht
   in Bestgewicht, Volumen, geschätztes 1RM und die Steigerung. */
var SATZ_TYPEN = ["n", "w", "d", "f"];   // normal · Aufwärmen · Drop · bis Versagen
function satzTyp(x){ return x[2] === "w" || x[2] === "d" || x[2] === "f" || x[2] === "x" ? x[2] : "n"; }
function arbeitsSaetze(l){ return (l.s || []).filter(function(x){ var ty = satzTyp(x); return ty !== "w" && ty !== "x"; }); }
function gemachteSaetze(l){ return (l.s || []).filter(function(x){ return satzTyp(x) !== "w"; }); }   // Arbeitssätze und die nicht bestandenen
function satzVerfehlt(x){ return satzTyp(x) === "x"; }
function satzReps(x){ return x[4] === 1 && x[5] > 1 ? x[5] : 1; }   // Wiederholungen im Zeit-Satz
function satzJeWdh(x){ return x[1]/satzReps(x); }   // Sekunden je Wiederholung
function satzSoll(x, id){ return x[6] > 0 ? x[6] : studioTimer(id).work*satzReps(x); }   // volle Zeit eines nicht bestandenen Satzes
function satzArbeitS(x){ return Math.max(1, Math.round((x[6] > 0 ? x[6] : x[1])/satzReps(x))); }   // vorgegebene Zeit je Wiederholung (Vorbelegung des nächsten Satzes)
/* Satz ändern (Satz-Training, Logbuch): ein nicht bestandener Satz ist mit der vollen Zeit wieder bestanden */
function satzSetzen(x, kg, w, id){
  x[0] = kg; x[1] = w;
  if(satzVerfehlt(x) && w >= satzSoll(x, id)){ x[2] = "n"; x.length = satzReps(x) > 1 ? 6 : 5; }
}
/* Was ein Satz nach Zeit wert ist: ganz gehalten (bis 0,5 s Rest) = bestanden, ab der Hälfte = nicht bestanden mit der echten Zeit, darunter kein Satz (null).
   istMs/sollMs: alle Wiederholungen und beide Seiten zusammen; das Ergebnis steht je Seite. */
function zeitSatzWert(istMs, sollMs, seiten, n){
  if(!(sollMs > 0) || istMs < sollMs/2) return null;
  var s = seiten || 1, soll = Math.round(sollMs/1000/s), voll = istMs >= sollMs - 500;
  return { sek:voll ? soll : Math.max(1, Math.floor(istMs/1000/s)), typ:voll ? "n" : "x", n:n || 1, soll:soll };
}
/* „5×10“ bei ganzen Wiederholungen, sonst die Sekunden des Satzes */
function satzZeitZahl(x){ var n = satzReps(x); return n > 1 && !satzVerfehlt(x) && x[1] % n === 0 ? n+"×"+x[1]/n : String(x[1]); }
function satzSchaetzung1RM(x){ return x[1] <= 1 ? x[0] : x[0]*(1 + Math.min(x[1], 10)/30); }   // Epley, ab 10 Wiederholungen gedeckelt: darüber wird die Schätzung unzuverlässig
/* Test 6 P7: bei assistierten Geräten ist das Gewicht die Unterstützung - gehoben wird Körpergewicht minus Unterstützung (nur mit eingetragenem Körpergewicht, sonst zählt nur die Wiederholungszahl). id: die Übung; ohne id wie bisher. */
function studioVolumen(l, id){
  var assist = id && typeof studioAssistiert === "function" && studioAssistiert(id), kd = assist && typeof koerperDaten === "function" ? koerperDaten() : null;
  return arbeitsSaetze(l).reduce(function(a, x){
    if(x[4] === 1) return a;   // Sekunden sind kein Gewicht (Test 30, 3)
    if(assist) return a + (kd ? Math.max(0, kd.kg - x[0])*x[1] : 0);
    return a + x[0]*x[1];
  }, 0);
}
function studioWdhSumme(l){ return arbeitsSaetze(l).reduce(function(a, x){ return a + (x[4] === 1 ? 0 : x[1]); }, 0); }   // Sekunden sind keine Wiederholungen (Test 30, 2)
/* Zeit unter Spannung: Sekunden der bestandenen Sätze nach Zeit, wie eingetragen (bei Übungen je Seite die Zeit einer Seite) */
function studioZeitSumme(l){ return arbeitsSaetze(l).reduce(function(a, x){ return a + (x[4] === 1 ? x[1] : 0); }, 0); }
function einheitZeit(ex){ return (ex || []).reduce(function(a, x){ return a + studioZeitSumme({ s:x.s || [] }); }, 0); }
function zeitSummeKurz(sek){ return sek < 120 ? Math.round(sek)+" s" : (Math.round(sek/6)/10).toLocaleString(currentLang() === "en" ? "en" : "de")+" min"; }
function rundeNachZeit(l){ return arbeitsSaetze(l).some(function(x){ return x[4] === 1; }); }
function logNachZeit(log){ return !!log.length && rundeNachZeit(log[log.length-1]); }   // zählt die Übung gerade nach Zeit? (letzte Runde)
/* RPE/RIR je Satz (Einstellungen › Training, settings.anstrengung = "rpe" | "rir" | ""): der Satz trägt als vierte Stelle die RPE (6–10; RIR = 10 − RPE) */
/* Kevin 28.12.: das i erklärt RPE und RIR überall dort, wo man sie sieht (Einstellungen, Satz-Training, Übungskarte) */
function rpeInfoHTML(id){ return infoIHTML(id, t("rpeInfo")); }
function anstrengungModus(){ var a = state.db.settings.anstrengung; return a === "rpe" || a === "rir" ? a : ""; }
function anstrengungText(rpe){ return anstrengungModus() === "rir" ? "RIR "+(10 - rpe) : "RPE "+rpe; }
function satzText(x){   // „40×12“, ohne Gewicht „12 Wdh.“, bei besonderen Sätzen mit Kürzel davor („Aufw. 20×10“), mit Anstrengung „40×12 @ RPE 8“
  var ty = satzTyp(x);
  var zeit = x[4] === 1, w = zeit ? satzZeitZahl(x) : x[1];
  return (ty === "n" ? "" : t("satzTyp_"+ty)+" ")+(x[0] > 0 ? studioKg(x[0])+"×"+w+(zeit ? " s" : "") : w+" "+(zeit ? "s" : t("wdhKurz")))+(x[3] > 0 ? " @ "+anstrengungText(x[3]) : "");
}
/* Geschätztes 1RM und Bestgewicht über alle Einheiten (nur Arbeitssätze); davor = nur Einheiten vor dem Index i.
   wdh: die meisten Wiederholungen in einem Satz, wsum: die meisten in einer Einheit (für Übungen ohne Gewicht),
   wBest: die meisten Wiederholungen beim Bestgewicht (mehr Wiederholungen bei gleichem Gewicht ist ein Fortschritt, auch über 10 Wdh.) */
/* kg3, wBest3: dasselbe nur aus Sätzen mit mindestens 5 Wiederholungen (REKORD_MIN_WDH), rm3 aus Sätzen mit 5 bis 12 (REKORD_MAX_RM) -
   daran messen Rekorde und „gesteigert“, damit ein schwereres Gewicht mit 1 Wiederholung nicht als Fortschritt zählt (fachliche Prüfung 2026-11-12) */
var REKORD_MIN_WDH = 5, REKORD_MAX_RM = 12;
function studioBestwerte(log, bis){
  var kg = 0, rm = 0, vol = 0, wdh = 0, wsum = 0, wBest = 0, kg3 = 0, rm3 = 0, wBest3 = 0, sek = 0, zsum = 0;
  log.forEach(function(l, i){
    if(bis != null && i >= bis) return;
    arbeitsSaetze(l).forEach(function(x){
      if(x[4] === 1){ kg = Math.max(kg, x[0]); sek = Math.max(sek, satzJeWdh(x)); return; }   // nach Zeit: längste Zeit je Wiederholung, getrennt von den Wiederholungen
      if(x[0] > kg){ kg = x[0]; wBest = x[1]; } else if(x[0] === kg){ wBest = Math.max(wBest, x[1]); }
      rm = Math.max(rm, satzSchaetzung1RM(x)); wdh = Math.max(wdh, x[1]);
      if(x[1] >= REKORD_MIN_WDH){
        if(x[0] > kg3){ kg3 = x[0]; wBest3 = x[1]; } else if(x[0] === kg3){ wBest3 = Math.max(wBest3, x[1]); }
        rm3 = Math.max(rm3, satzSchaetzung1RM([x[0], Math.min(x[1], REKORD_MAX_RM)]));   // über 12 Wdh. gedeckelt, nie weggelassen (Test 2, N2)
      }
    });
    vol = Math.max(vol, studioVolumen(l)); wsum = Math.max(wsum, studioWdhSumme(l)); zsum = Math.max(zsum, studioZeitSumme(l));
  });
  return { kg:kg, rm:rm, vol:vol, wdh:wdh, wsum:wsum, wBest:wBest, kg3:kg3, rm3:rm3, wBest3:wBest3, sek:sek, zsum:zsum };
}
/* studioBestAlt und studioBestMerge (Allzeit-Bestwerte) stehen in 01-basis.js: die Umstellung beim Laden braucht sie */
function studioBestwerteGesamt(id, log, bis){ var e = studioEintragAlle(id); return studioBestMerge(studioBestwerte(log, bis), studioBestAlt(e && e.best, logNachZeit(log))); }
/* Neuer Rekord einer Einheit gegenüber allem davor: mit Gewicht Bestgewicht, 1RM oder mehr Wiederholungen beim Bestgewicht - jeweils nur aus Sätzen
   mit mindestens 5 Wiederholungen (1RM: 5 bis 12); ohne Gewicht die meisten Wiederholungen in einem Satz */
function studioIstRekord(jetzt, vor){
  if(jetzt.kg > 0 || vor.kg > 0)
  {
    var f = function(o, k){ return o[k+"3"] != null ? o[k+"3"] : (o[k] || 0); };   // Werte aus studioBestwerte (mit kg3 …) oder einfache { kg, rm, wBest }
    // nur mehr Last oder mehr Wiederholungen beim gleichen Gewicht (fachliche Prüfung Test 2) - das geschätzte 1RM allein ist kein Rekord
    // Test 6 P9: mehr Wiederholungen beim gleichen Gewicht zählen nur bis 12 (darüber wäre mehr Last der Fortschritt)
    return f(jetzt, "kg") > f(vor, "kg") || (f(vor, "kg") > 0 && f(jetzt, "kg") === f(vor, "kg") && f(jetzt, "wBest") > f(vor, "wBest") && f(vor, "wBest") < 12);
  }
  return (jetzt.wdh > vor.wdh && (vor.wdh > 0 || !(vor.sek > 0))) || (vor.sek > 0 && jetzt.sek > vor.sek);   // Wiederholungen gegen Wiederholungen, Zeit gegen Zeit
}
function studioTag(ts){ var d = new Date(ts); return d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate(); }
function studioNurBlock(ex){
  return !!ex && !STUDIO_NUR[ex.id] && !ex.custom && ex.equip.every(function(q){ return ["db", "kb", "gym"].indexOf(q) < 0; });
}
/* Zeitwerte einer Übung: reps Sätze aus n Wiederholungen zu je work Sekunden; np Pause zwischen den Wiederholungen, rest Pause nach dem Satz.
   Die Satzzahl kommt immer aus studioZiel - so läuft der Timer genau so oft, wie es dasteht (Test 30, C). Ohne eigene Wahl eine Wiederholung. */
function studioTimer(id){
  var e = studioEintrag(id) || {}, tm = e.timer || {}, ex = findExercise(id);
  return { reps:studioZiel(id).saetze, work:tm.work || (studioEinheit(id) === "wdh" ? studioWdhDauer(id) : studioNurBlock(ex) ? halteSek(id) || ex.workSec : 40),
           rest:tm.rest != null && (studioNurBlock(ex) || e.pause == null) ? tm.rest : (e.pause != null ? e.pause : 60), n:tm.n > 1 ? tm.n : 1, np:tm.np != null ? tm.np : ZEIT_NP };
}
/* Pause nach dem Satz: 0 heißt ohne Pause, nur ohne Angabe gelten 60 s (Test 30, 6) */
function satzPauseSek(id){ var e = studioEintrag(id) || {}; return satzZeitArt(id) ? studioTimer(id).rest : e.pause != null ? e.pause : 60; }
var ZEIT_NP = 5, SEITEN_WECHSEL = 5;   // Voreinstellung: Pause zwischen Wiederholungen; Wechsel zwischen links und rechts
/* Zeit-Übung als Block für den Timer: je Satz erst alle Wiederholungen links, kurz wechseln, dann rechts (js/01-basis.js, blockPauseNach) */
function zeitBlock(ex, saetze, tm){
  var b = exBlock(ex);
  b.id = "st-"+ex.id; b.reps = saetze*tm.n*(ex.perSide ? 2 : 1); b.workSec = tm.work; b.restSec = tm.rest;
  b.je = tm.n; b.jePause = tm.np; b.wechsel = SEITEN_WECHSEL;
  return b;
}
/* „2 × 5 × 10 s“, bei einer Wiederholung „3 × 30 s“; dazu „je Seite“. Vor dem „s“ ein geschütztes Leerzeichen, damit die Zeile dort nicht umbricht (Test 31, 6) */
function zeitFormel(saetze, tm, seite){ return saetze+" × "+(tm.n > 1 ? tm.n+" × " : "")+tm.work+"\u00a0s"+(seite ? " "+t("perSide") : ""); }
function zeitPausen(tm){ return tm.n > 1 ? t("stPause")+" "+tm.np+"\u00a0s · "+t("zkSatzpause")+" "+tm.rest+"\u00a0s" : t("stPause")+" "+tm.rest+"\u00a0s"; }
function studioRun(ex){
  var b = zeitBlock(ex, studioTimer(ex.id).reps, studioTimer(ex.id));
  var r = libQuickWorkout([b], 0, tplText(ex.name), "studio-"+ex.id);
  r.mitGewicht = !studioNurBlock(ex);   // Übung mit Gewicht: nach jedem Satz Gewicht und Wiederholungen eintragen (auch Freiluft-Hanteln)
  return r;
}
function studioKg(v){ return (Math.round(v*100)/100).toLocaleString(currentLang()==="en" ? "en" : "de"); }
/* Ausrüstung einer Übung - für die Chips im Filter. „Fitnessstudio“ fasst alles zusammen, was es dort gibt (Geräte, Kabel, Langhantel,
   Bank mit Kurzhanteln); die übrigen Arten sind das, was man auch zuhause oder draußen hat. */
function studioArt(id){
  var eq = (findExercise(id) || {}).equip || [];
  if(eq.indexOf("gym") > -1) return "geraet";
  if(eq.indexOf("band") > -1) return "band";
  if(eq.indexOf("bar") > -1 || eq.indexOf("dip") > -1) return "stange";
  return (eq.indexOf("db") > -1 || eq.indexOf("kb") > -1) ? "frei" : "koerper";
}
/* Passt die Übung zu den gewählten Ausrüstungs-Chips? Nach den Ausrüstungs-Angaben der Übung (auch Hantel-Übungen im Studio zählen als Kurzhantel), nicht nur nach der einen Art */
function studioArtPasst(id, fArt){
  if(!fArt.length) return true;
  var eq = (findExercise(id) || {}).equip || [];
  return fArt.some(function(a){
    if(a === "frei") return eq.indexOf("db") > -1 || eq.indexOf("kb") > -1;
    if(a === "stange") return eq.indexOf("bar") > -1 || eq.indexOf("dip") > -1;
    if(a === "band") return eq.indexOf("band") > -1;
    if(a === "koerper") return !eq.some(function(e){ return e !== "none" && e !== "heim"; });
    return studioArt(id) === a;
  });
}
var STUDIO_ARTEN = ["geraet", "frei", "stange", "band", "koerper"];
/* Filter im Baukasten, auf der Übungsseite und im Plan-Bau: 1 Trainingsart (Fitnessstudio · Calisthenic-Park · Körpergewicht, Mehrfachwahl),
   2 Ausrüstung (Geräte, Kurzhantel, Kettlebell, Widerstandsband), 3 Muskel. Gespeichert in settings.stTrain und settings.stAusr; leer = alles. */
function studioTrainWahl(){ return selArr(state.db.settings.stTrain).filter(function(a){ return TRAIN_ARTEN.indexOf(a) > -1; }); }
function studioAusrWahl(){ return selArr(state.db.settings.stAusr).filter(function(a){ return AUSR_IDS.indexOf(a) > -1; }); }
function trainPasst(ex, fTrain){ return !fTrain.length || exTrainArten(ex).some(function(a){ return fTrain.indexOf(a) > -1; }); }
function ausrPasst(ex, fAusr){ return !fAusr.length || exAusr(ex).some(function(a){ return fAusr.indexOf(a) > -1; }); }
/* Schwierigkeit (Filter, Mehrfachwahl, leer = alles): leicht, mittel, schwer nach der Stufe der Übung (EX_LEVEL 1, 2, 3) */
var SCHW_IDS = ["leicht", "mittel", "schwer"];
function exSchw(ex){ return SCHW_IDS[Math.min(3, Math.max(1, ex.level || 2)) - 1]; }
/* Schwierigkeit eines fertigen Workouts: die Pläne tragen sie im Namen der ID (-leicht, -mittel, -schwer); alle anderen nach dem Durchschnitt der Übungs-Stufen
   (bis 1,5 leicht, ab 2,5 schwer, dazwischen mittel). Dauer und Anzahl zählen nicht: ein langes Workout mit leichten Übungen bleibt leicht. */
function woSchw(lw, exs){
  var m = /-(leicht|mittel|schwer)(-\d+)?$/.exec(lw.id || "");
  if(m) return m[1];
  var l = (exs || []).filter(Boolean);
  if(!l.length) return "mittel";
  var avg = l.reduce(function(a, ex){ return a + (ex.level || 2); }, 0) / l.length;
  return avg <= 1.5 ? "leicht" : (avg >= 2.5 ? "schwer" : "mittel");
}
function studioSchwWahl(){ return selArr(state.db.settings.stSchw).filter(function(a){ return SCHW_IDS.indexOf(a) > -1; }); }
function schwPasst(ex, fSchw){ return !fSchw || !fSchw.length || fSchw.indexOf(exSchw(ex)) > -1; }
function schwChipsHTML(attr, fSchw){ return '<div class="fc-chips af-schw">'+SCHW_IDS.map(function(a){ return filterChip(attr, a, fSchw.indexOf(a) > -1, '', t("schw_"+a)); }).join("")+'</div>'; }
/* Trainingsart und Ausrüstung zusammen (Kevin 15.12.): Geräte grenzen die Trainingsart ein (innerhalb einer Gruppe genügt eins).
   Sondertools (Widerstandsband, Sprungseil) gehören zu keiner Trainingsart: ihre Übungen kommen nur, wenn man sie wählt, dann aber bei jeder Trainingsart dazu.
   Nur Sondertools gewählt (keine Trainingsart, kein Gerät): nur deren Übungen. Gar nichts gewählt: alles. */
var AUSR_SONDER = ["band", "rope", "heim"];
function istSonder(g){ return AUSR_SONDER.indexOf(g) > -1; }
/* „Zuhause“ (Kevin 25.12.): wie Band und Sprungseil nie vorausgewählt und nur auf Wunsch dabei, anders als die beiden aber nur bei Körpergewicht:
   ohne Körpergewicht in der Auswahl ist der Chip grau (Antippen nimmt es dazu) und zählt nicht. Ohne Trainingsart gewählt: wie Band und Sprungseil. */
function sonderGilt(g, fTrain){ fTrain = selArr(fTrain); return istSonder(g) && (g !== "heim" || !fTrain.length || fTrain.indexOf("body") > -1); }
function ausrGrau(g, fAusr, fTrain, frei){ return !!frei && fAusr.indexOf(g) < 0 && !frei[g] && !sonderGilt(g, fTrain); }
function ausrTrainPasst(ex, fTrain, fAusr){
  fTrain = selArr(fTrain); fAusr = selArr(fAusr);
  var g = exAusr(ex), son = fAusr.filter(function(x){ return sonderGilt(x, fTrain); }), ger = fAusr.filter(function(x){ return !istSonder(x); });
  if(g.some(function(x){ return son.indexOf(x) > -1; })) return true;   // gewähltes Sondertool: immer dabei
  if(!fTrain.length && !ger.length) return !son.length;   // nur Sondertools gewählt: nur deren Übungen; nichts gewählt: alles
  if(g.some(istSonder)) return false;   // sonst Übungen mit Sondertool nur, wenn es gewählt ist
  return trainPasst(ex, fTrain) && (!ger.length || g.some(function(x){ return ger.indexOf(x) > -1; }));
}
function studioFilterOk(id, fTrain, fAusr, fSchw){ var ex = findExercise(id); return !!ex && ausrTrainPasst(ex, fTrain, fAusr) && schwPasst(ex, fSchw); }
/* Ausrüstung je Trainingsart (Filter Schritt 2, Kevin 2026-12-14): Chips, die es in den gewählten Trainingsarten nicht gibt, werden grau.
   So sieht man, wozu sie gehören: Multipresse, Kabelzug, Hanteln, Maschine und Kettlebell zum Fitnessstudio. Die Sondertools Band und Sprungseil
   gehören zu keiner Trainingsart: nie grau, eigene Reihe (Kevin 15.12.). Grau heißt nicht gesperrt: Antippen wählt die Ausrüstung und nimmt ihre
   Trainingsart dazu (Mehrfachwahl bleibt).
   Ändert sich die Trainingsart, fällt Ausrüstung heraus, die es in der neuen Auswahl nicht gibt. Nichts gewählt = alles. Gemeinsam für Baukasten,
   Übungs- und Workoutkatalog, Suche und „Überrasch mich“. */
function ausrFrei(fTrain){
  var frei = {};
  EXERCISES.forEach(function(ex){
    if(ex.main === "stretch" || libHidden("ex:"+ex.id) || !trainPasst(ex, fTrain) || exAusr(ex).some(istSonder)) return;   // Sondertools zählen zu keiner Trainingsart
    exAusr(ex).forEach(function(g){ frei[g] = 1; });
  });
  return frei;
}
function ausrHeimat(g){   // Trainingsart mit den meisten Übungen für diese Ausrüstung
  var n = {};
  EXERCISES.forEach(function(ex){ if(ex.main !== "stretch" && exAusr(ex).indexOf(g) > -1){ var a = exTrainArt(ex); n[a] = (n[a] || 0) + 1; } });
  return TRAIN_ARTEN.reduce(function(a, b){ return (n[b] || 0) > (n[a] || 0) ? b : a; });
}
function ausrChipsHTML(attr, fAusr, fTrain){
  var frei = fTrain.length ? ausrFrei(fTrain) : null;
  var chips = AUSR_IDS.map(function(g, i){
    var an = fAusr.indexOf(g) > -1, aus = ausrGrau(g, fAusr, fTrain, frei), heim = aus ? ausrHeimat(g) : "", name = t("stGer_"+g);
    return (istSonder(g) && !istSonder(AUSR_IDS[i-1]) ? '<span class="af-umbruch" aria-hidden="true"></span>' : '')+   // Sondertools in eigener Reihe
      '<button type="button" class="fc-chip'+(an ? ' on' : '')+(aus ? ' grau' : '')+'" '+attr+'="'+g+'"'+(aus ? ' data-heimat="'+heim+'" aria-label="'+esc(name+" · "+t("ausrGrauArt", { art:t("trArt_"+heim) }))+'"' : '')+
      ' aria-pressed="'+an+'">'+svgIcon(STUDIO_GERAET_ICON[g] || STUDIO_AUSR_ICON[g])+esc(name)+'</button>';
  }).join("");
  return '<div class="fc-chips af-ausr">'+chips+'</div>';
}
/* Kopf von Schritt „Ausrüstung“ mit kleinem i statt Textzeile (Kevin 14.12.): erklärt das Grau, sobald etwas grau ist; einmal gelesen, verschwindet es */
function ausrSchrittHTML(nr, fAusr, fTrain){
  var frei = fTrain.length ? ausrFrei(fTrain) : null;
  var grau = AUSR_IDS.some(function(g){ return ausrGrau(g, fAusr, fTrain, frei); });
  return filterSchrittHTML(nr, t("stGerKopf")).replace(/<\/div>$/, ((grau && infoIHTML("ausr-grau", t("ausrGrauHint"), { einmal:true })) || infoIHTML("ausr-heim", t("ausrHeimHint"), { einmal:true }))+'</div>');
}
/* Antippen im Schritt 2: eine graue Ausrüstung nimmt ihre Trainingsart mit dazu */
function ausrTipp(fTrain, fAusr, g, heimat){
  var tr = selArr(fTrain).slice();
  if(heimat && tr.length && tr.indexOf(heimat) < 0) tr.push(heimat);
  return { train:tr, ausr:selToggle(fAusr, g) };
}
/* Nach dem Wechsel der Trainingsart: Ausrüstung, die es dort nicht gibt, fällt heraus (Sondertools bleiben) */
function ausrBereinigt(fTrain, fAusr){ fAusr = selArr(fAusr); if(!selArr(fTrain).length) return fAusr; var frei = ausrFrei(fTrain); return fAusr.filter(function(g){ return frei[g] || sonderGilt(g, fTrain); }); }
/* Gerät im Fitnessstudio: Smith, Kabelzug, Langhantel, Kurzhantel, Maschine; Auswahl in settings.stGeraete (nur noch für die Suche und Tests) */
function studioGeraetOk(id, fGer){ return !fGer.length || fGer.indexOf(STUDIO_GERAET[id]) > -1; }
/* Ausrüstung und Studio-Geräte zusammen: wer beides wählt, bekommt Übungen, die zu einer der Wahlen passen */
function studioAusrOk(id, fArt, fGer){
  if(!fArt.length && !fGer.length) return true;
  return (fArt.length > 0 && studioArtPasst(id, fArt)) || (fGer.length > 0 && studioGeraetOk(id, fGer));
}
var STUDIO_GERAET_ICON = { smith:'<path d="M6 3v18M18 3v18M6 10h12"/>', kabel:'<path d="M12 3v6M8 3h8"/><circle cx="12" cy="12" r="3"/><path d="M12 15v6"/>', lh:EQUIP_ICON.bar, kh:EQUIP_ICON.db, maschine:EQUIP_ICON.gym };
var STUDIO_AUSR_ICON = { kb:EQUIP_ICON.kb, band:EQUIP_ICON.band, rope:EQUIP_ICON.rope, heim:EQUIP_ICON.heim };
var STUDIO_ART_ICON = { geraet:CAT_ICON.weight, frei:EQUIP_ICON.kb, stange:EQUIP_ICON.bar, band:EQUIP_ICON.band, koerper:EQUIP_ICON.none };
/* Frühere Gruppen-Chips, die jetzt zur Ausrüstung gehören (Langhantel, Kurzhantel & Kettlebell, Stange & Barren, Körpergewicht), in die Ausrüstung umziehen;
   die früheren Chips „Kabel“ und „Langhantel“ stehen jetzt unter „Fitnessstudio“ */
function studioFilterAlt(){
  var s = state.db.settings, umzug = { lh:"geraet", frei:"frei", stange:"stange", air:"koerper" }, gr = selArr(s.stGruppen), neu = [], arten = selArr(s.stArten), geaendert = false;
  var muskel = { brust:1, ruecken:1, schulter:1, arme:1, bauch:1, beine:1 }, zonen = selArr(s.stZonen);
  gr.forEach(function(id){
    if(umzug[id]){ if(arten.indexOf(umzug[id]) < 0) arten.push(umzug[id]); geaendert = true; }
    else if(muskel[id]){   // Muskelgruppen sind jetzt Teil der Muskel-Auswahl (Chips + Figur): in Zonen umrechnen
      var z = KK_GRUPPE_ZONEN[muskel[id] === 1 ? id : muskel[id]] || [];
      z.forEach(function(x){ if(zonen.indexOf(x) < 0) zonen.push(x); });
      s.stZonen = zonen; geaendert = true;
    } else neu.push(id);
  });
  var arten2 = [];
  arten.forEach(function(a){ var n = (a === "kabel" || a === "lh") ? "geraet" : a; if(n !== a) geaendert = true; if(arten2.indexOf(n) < 0) arten2.push(n); });
  if(geaendert){ s.stGruppen = neu; s.stArten = arten2; save(); }
  if(!s.stFilterV2){   // früher: Ausrüstungs-Chips und Studio-Geräte -> jetzt Trainingsart und Ausrüstung
    var tr = selArr(s.stTrain), au = selArr(s.stAusr);
    function dazu(l, x){ if(l.indexOf(x) < 0) l.push(x); }
    arten2.forEach(function(a){
      if(a === "geraet") dazu(tr, "studio"); else if(a === "stange") dazu(tr, "cali"); else if(a === "koerper") dazu(tr, "body");
      else if(a === "band") dazu(au, "band"); else if(a === "frei"){ dazu(au, "kh"); dazu(au, "kb"); }
    });
    selArr(s.stGeraete).forEach(function(g){ dazu(au, g); });
    s.stTrain = tr; s.stAusr = au; s.stArten = []; s.stGeraete = []; s.stFilterV2 = 1; save();
  }
}
var STUDIO_GRUPPEN_ICON = { beine:CAT_ICON.legs, brust:'<path d="M4 8c2.5-2 5.5-2 8 0 2.5-2 5.5-2 8 0v5c-2 3-5.5 4-8 1.5C9.5 17 6 16 4 13z"/>',
  ruecken:CAT_ICON.back, schulter:'<circle cx="12" cy="6" r="2.5"/><path d="M4 18c0-5 3.5-8.5 8-8.5s8 3.5 8 8.5"/>', arme:CAT_ICON.arms,
  bauch:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12h7M12 8.5v7"/>', rumpf:CAT_ICON.core, po:'<path d="M5 14c0-4 3-7 7-7s7 3 7 7c0 3-3 5-7 3-4 2-7 0-7-3z"/>', lh:CAT_ICON.weight, frei:EQUIP_ICON.kb, stange:EQUIP_ICON.bar, band:EQUIP_ICON.band, air:HOME_ICON.lib, eigene:'<path d="M12 5v14M5 12h14"/>' };
/* Karte einer Übung im Katalog und im Freien Training: dieselbe Kachel wie in „BLOC bauen“ (uebKachel, Kevin 31.12.), ohne farbiges Feld hinter der Figur */
function studioKachel(id, kurz, innen){   // kurz: nur die Hülle für einen zugeklappten Bereich (katFuellen, js/11b-katalog.js); innen: Zusatz im Bild (Freies Training)
  var ex = findExercise(id);
  if(!ex) return "";
  var o = { bild:id, name:tplText(ex.name), attr:'data-studio="'+id+'"', q:exSearchText(ex), cat:studioFarbe(ex) };
  if(kurz) o.kurz = true;
  else { o.ico = ex.custom ? exSymbol(ex) : svgIcon(EQUIP_ICON.gym || EQUIP_ICON.db); o.innen = (innen || '')+exFavBtn(id); o.unter = studioUnter(id); }
  return uebKachel(o);
}
/* Anzahl der Übungen, die der Studio-Filter gerade zeigt (ohne Doppelte aus Favoriten/Zuletzt) */
function studioAnzahl(gruppen, fGr, artOk){
  var n = 0;
  gruppen.forEach(function(g){ if(!fGr.length || fGr.indexOf(g.id) > -1) n += g.ids.filter(artOk).length; });
  return n;
}
/* Filter der Übungen (Baukasten-Plan, Übungsseite, Workoutkatalog): in der Karte 1 Trainingsart · 2 Ausrüstung · 3 Muskel (Chips + Figur).
   opt.art: "Wo" für die fertigen Workouts (Katalog, dort ohne Trainingsart: das regelt der Ort oben), opt.extra: Schalter neben der Kopfzeile (A–Z) */
var TRAIN_FOTO = { studio:"img/ort-fitnessstudio.jpg", cali:"img/ort-freiluft.jpg", body:"img/neu-h-brust-2.jpg" };
function trainZahlen(){   // so viele Übungen zeigt die Trainingsart allein (ohne Sondertools, die kommen erst, wenn man sie wählt)
  var n = { studio:0, cali:0, body:0 };
  EXERCISES.forEach(function(ex){ if(ex.main === "stretch" || libHidden("ex:"+ex.id)) return; TRAIN_ARTEN.forEach(function(a){ if(ausrTrainPasst(ex, [a], [])) n[a]++; }); });
  return n;
}
/* Die drei Trainingsarten als Fotokarten nebeneinander (Mehrfachwahl); attr = Attribut der Knöpfe (data-sttrain im Filter) */
function trainFotosHTML(attr, fTrain, n, textKey){
  n = n || trainZahlen();
  return '<div class="ort-fotos kompakt drei" role="group" aria-label="'+esc(t("trSchritt1"))+'">'+TRAIN_ARTEN.map(function(a){
    var an = fTrain.indexOf(a) > -1;
    return '<button type="button" '+attr+'="'+a+'" class="ort-foto'+(an ? ' on' : '')+'" aria-pressed="'+an+'">'+
      '<img class="of-bild" src="'+TRAIN_FOTO[a]+'" alt="" draggable="false">'+
      '<span class="of-haken" aria-hidden="true">'+svgIcon('<path d="M5 12.5l4.5 4.5L19 7.5"/>')+'</span>'+
      '<span class="of-t"><b>'+esc(t("trArt_"+a))+'</b><small>'+esc(t(textKey || "katOrtUebAnz", { n:n[a] }))+'</small></span></button>';
  }).join("")+'</div>';
}
function filterSchrittHTML(nr, titel){ return '<div class="bau-schritt af-schritt"><span>'+nr+'</span>'+esc(titel)+'</div>'; }
function studioFilterHTML(gruppen, fGr, fTrain, fAusr, anzahl, zonen, opt){
  var s = state.db.settings;
  opt = opt || {};
  var mitTrain = true, fSchw = studioSchwWahl(), nrV = opt.nrVor || "";
  var namen = fGr.map(function(id){ var g = gruppen.filter(function(x){ return x.id === id; })[0]; return g ? g.name : id; })
    .concat(mitTrain ? fTrain.map(function(a){ return t("trArt_"+a); }) : [], fAusr.map(function(g){ return t("stGer_"+g); }), zonen.map(kkName), fSchw.map(function(a){ return t("schw_"+a); }));
  /* Muskel (Chips + Figur, eine Auswahl); außer Muskeln gibt es nur noch Cardio & Ausdauer (orangenes Leuchten hinter der Figur) und Eigene Übungen */
  var extra = gruppen.filter(function(g){ return g.ids.length && !g.air && (g.id === "cardio" || g.id === "eigene"); }).map(function(g){
    return filterChip("data-stgr", g.id, fGr.indexOf(g.id) > -1, svgIcon(STUDIO_GRUPPEN_ICON[g.id] || CAT_ICON.weight), g.name); }).join("");
  return filterKarteHTML({ offen:!!s.stFilterOpen, toggle:"data-sttoggle", reset:"data-streset", n:namen.length,
    summe:namen.length ? namen.join(", ") : t(opt.art === "Wo" ? "afAlleWo" : "afAlleEx"),
    zeigen:filterZeigenText(anzahl, opt.art || "Ex"), extra:opt.extra,
    inhalt:(mitTrain ? filterSchrittHTML(nrV+1, t("trSchritt1"))+trainFotosHTML("data-sttrain", fTrain, opt.trainZahlen, opt.art === "Wo" ? "katOrtAnz" : "") : '')+
      ausrSchrittHTML(nrV+(mitTrain ? 2 : 1), fAusr, fTrain)+
      ausrChipsHTML("data-stausr", fAusr, fTrain)+
      filterSchrittHTML(nrV+(mitTrain ? 3 : 2), t("trSchritt3"))+
      kkMuskelHTML("data-stzone", "data-stgrp", zonen, { extra:extra, glow:fGr.indexOf("cardio") > -1, ohneLabel:true })+
      filterSchrittHTML(nrV+(mitTrain ? 4 : 3), t("schwSchritt"))+schwChipsHTML("data-stschw", fSchw) });
}
function studioFilterBinden(fGr, fTrain, fAusr, zonen, neuZeichnen){
  var s = state.db.settings;
  app.querySelectorAll("[data-stzone]").forEach(function(b){ b.addEventListener("click", function(){ s.stZonen = selToggle(zonen, b.getAttribute("data-stzone")); save(); neuZeichnen(); }); });
  app.querySelectorAll("[data-stgrp]").forEach(function(b){ b.addEventListener("click", function(){ s.stZonen = kkGrpToggle(zonen, b.getAttribute("data-stgrp")); save(); neuZeichnen(); }); });
  app.querySelectorAll("[data-stgr]").forEach(function(b){ b.addEventListener("click", function(){ s.stGruppen = selToggle(fGr, b.getAttribute("data-stgr")); save(); neuZeichnen(); }); });
  app.querySelectorAll("[data-sttrain]").forEach(function(b){ b.addEventListener("click", function(){ s.stTrain = selToggle(fTrain, b.getAttribute("data-sttrain")); s.stAusr = ausrBereinigt(s.stTrain, fAusr); save(); neuZeichnen(); }); });
  app.querySelectorAll("[data-stausr]").forEach(function(b){ b.addEventListener("click", function(){ var r = ausrTipp(fTrain, fAusr, b.getAttribute("data-stausr"), b.getAttribute("data-heimat")); s.stTrain = r.train; s.stAusr = r.ausr; save(); neuZeichnen(); }); });
  app.querySelectorAll("[data-stschw]").forEach(function(b){ b.addEventListener("click", function(){ s.stSchw = selToggle(studioSchwWahl(), b.getAttribute("data-stschw")); save(); neuZeichnen(); }); });
  // Auf/zu steht in den Einstellungen, damit die Karte beim Neuzeichnen (nach jedem Antippen) offen bleibt - Mehrfachauswahl ohne ständiges Aufklappen
  app.querySelectorAll("[data-sttoggle]").forEach(function(b){ b.addEventListener("click", function(){ s.stFilterOpen = !s.stFilterOpen; save(); neuZeichnen(); }); });
  var zur = app.querySelector("[data-streset]");
  if(zur) zur.addEventListener("click", function(){ s.stGruppen = []; s.stTrain = []; s.stAusr = []; s.stZonen = []; s.stSchw = []; save(); neuZeichnen(); });
}
/* Studio und Air sind der Katalog (js/11b-katalog.js): renderStudio zeigt den Reiter bzw. die Plan-Seite, die gerade dran ist */
function renderStudio(){ return renderKatalog(); }

/* ============ Timer ============
   Blöcke und Timer-Workouts haben eine eigene Seite (renderIntervall, Schnellwahl auf der Startseite); die Liste baut timerPanelHTML. */
/* ============ Neuer Timer (das einzige Plus auf der Timer-Seite) ============
   Zwei Stufen: Sätze (Anzahl, Zeit, Pause dazwischen) in Runden (Anzahl, Pause danach); der Zirkel ist entfallen.
   Daraus entsteht ein Timer-Workout aus einem Block mit den Sätzen, das sich wie jedes andere abspielen und im Editor ändern lässt. */
function timerPlusWerte(){
  var p = state.db.settings.timerPlus || {};
  function z(v, std, min, max){ v = parseInt(v); return clamp(isNaN(v) ? std : v, min, max); }
  return { zn:1, zp:0, rn:z(p.rn, 3, 1, 20), rp:z(p.rp, 30, 0, 600), en:z(p.en, 6, 1, 30), ew:z(p.ew, 30, 5, 600), ep:z(p.ep, 10, 0, 300) };   // Zirkel gibt es nicht mehr: Sätze (en, ew, ep) und Runden (rn, rp)
}
function timerPlusSekunden(p){
  var runde = p.en*p.ew + (p.en - 1)*p.ep;   // ein Durchgang aller Sätze
  return p.rn*runde + (p.rn - 1)*p.rp;
}
/* Test 9 U3: der automatische Name nennt die genaue Dauer („Timer · 12:30 Min“), ganze Minuten ohne Sekunden („Timer · 12 Min“) */
function timerNameDauer(sek){ sek = Math.max(0, Math.round(sek)); var m = Math.floor(sek/60), s = sek%60; return s ? m+":"+String(s).padStart(2, "0") : String(Math.max(1, m)); }
function timerPlusBauen(p, name){
  var now = Date.now(), items = [], r;
  var b = { id:uid(), name:t("timerSatzBlock", { s:p.ew }), reps:p.en, workSec:p.ew, restSec:p.ep, updatedAt:now };   // die Sätze: oben im Timer die Runden (Kreise), unten die Sätze (Kästchen)
  state.db.blocks.push(b);
  for(r = 1; r <= p.rn; r++) items.push({ blockId:b.id, restAfterSec:r < p.rn ? p.rp : 0 });
  var w = { id:uid(), name:(name || "").trim() || t("timerAuto", { m:timerNameDauer(timerPlusSekunden(p)) }), items:items, updatedAt:now };   // eigener Name, sonst „Timer · 12 Min“
  state.db.workouts.push(w); save();
  return w;
}
/* Werte eines Timers aus „Neuer Timer“ (ein Block, gleichmäßige Pausen zwischen den Runden); sonst null, dann öffnet sich der Editor */
function timerPlusAus(w){
  var its = w && w.items || [], b = its.length ? findBlock(its[0].blockId) : null, i;
  if(!b) return null;
  for(i = 0; i < its.length; i++){
    if(its[i].blockId !== b.id) return null;
    if(i < its.length - 1 && (its[i].restAfterSec || 0) !== (its[0].restAfterSec || 0)) return null;
  }
  return { rn:its.length, rp:its.length > 1 ? (its[0].restAfterSec || 0) : timerPlusWerte().rp, en:b.reps, ew:b.workSec, ep:b.restSec };
}
/* Timer nachträglich ändern: immer im selben schlanken Fenster wie beim Anlegen (keine Übungen, nur Intervalle).
   Ältere Timer aus mehreren Blöcken nehmen die Werte des ersten Blocks; erst Speichern macht daraus einen einfachen Timer. */
function timerBearbeiten(id){
  var w = findWorkout(id); if(!w) return;
  var p = timerPlusAus(w);
  if(!p){
    var its = w.items || [], b = its.length ? findBlock(its[0].blockId) : null;
    if(!b){ go("#play/"+id); return; }
    p = { rn:its.length, rp:its.length > 1 ? (its[0].restAfterSec || 0) : timerPlusWerte().rp, en:b.reps, ew:b.workSec, ep:b.restSec };
  }
  openTimerPlus(w, p);
}
function timerPlusAendern(w, p, name){
  var b = findBlock(w.items[0].blockId), now = Date.now(), r;
  var autoAlt = b.name === t("timerSatzBlock", { s:b.workSec });   // eigener Blockname bleibt erhalten
  b.reps = p.en; b.workSec = p.ew; b.restSec = p.ep; b.updatedAt = now;
  if(autoAlt) b.name = t("timerSatzBlock", { s:p.ew });
  w.items = []; for(r = 1; r <= p.rn; r++) w.items.push({ blockId:b.id, restAfterSec:r < p.rn ? p.rp : 0 });
  w.name = (name || "").trim() || t("timerAuto", { m:timerNameDauer(timerPlusSekunden(p)) });
  w.updatedAt = now; save();
}
/* Bausteine der Zeit-Eingabe: „Neuer Timer“, Zeit-Übungen im BLOC, „Für alle gleich“ und die Übungskarte sehen gleich aus */
function tpZeile(label, id, v, min, max, schritt, feld){ return '<div class="tp-zeile"'+(feld ? ' data-feld="'+feld+'"' : '')+'><label for="'+id+'">'+esc(label)+'</label>'+stepperHTML(id, v, min, max, schritt)+'</div>'; }
function tpGruppe(nr, titel, sub, zeilen){ return '<div class="tp-gruppe"><div class="tp-kopf"><i>'+nr+'</i><span><b>'+esc(titel)+'</b><small>'+esc(sub)+'</small></span></div>'+zeilen+'</div>'; }
/* Zeit-Übung (Kevin 23.12.): 1 Wiederholungen (Anzahl, Zeit, Pause), 2 Sätze (Anzahl, Pause), Summe darunter. w: Werte aus studioTimer; runden: im Supersatz heißen die Sätze Runden */
function zeitKastenHTML(pre, w, seite, runden){
  return '<div class="zk" data-zk="'+pre+'"'+(seite ? ' data-zkseite' : '')+'>'+
    tpGruppe(1, t("planEinheitWdh"), t(seite ? "zkWdhSubSeite" : "zkWdhSub"), tpZeile(t("timerAnzahl"), pre+"-en", w.n, 1, 30, 1, "n")+tpZeile(t("timerZeitS"), pre+"-ew", w.work, 5, 600, 5, "work")+tpZeile(t("timerPauseS"), pre+"-ep", w.np, 0, 300, 5, "np"))+
    tpGruppe(2, t(runden ? "blkRunden" : "planSaetze"), t("zkSaetzeSub"), tpZeile(t("timerAnzahl"), pre+"-rn", w.reps, 1, 20, 1, "saetze")+tpZeile(t("timerPauseS"), pre+"-rp", w.rest, 0, 600, 5, "pause"))+
    '<div class="tp-summe" data-zksumme>'+esc(zeitSummeText(w, seite))+'</div></div>';
}
function zeitSekunden(w, seite){ return blockDuration({ reps:w.reps*w.n*(seite ? 2 : 1), workSec:w.work, restSec:w.rest, sides:!!seite, je:w.n, jePause:w.np, wechsel:SEITEN_WECHSEL }); }
function zeitSummeText(w, seite){ return t("zkGesamt", { w:w.reps*w.n, s:satzName(w.reps), d:fmtDuration(zeitSekunden(w, seite)) }); }
function zeitKastenLesen(zk){
  var pre = zk.getAttribute("data-zk");
  function z(k, std, min, max){ var v = parseInt(zk.querySelector("#"+pre+"-"+k).value); return clamp(isNaN(v) ? std : v, min, max); }
  return { n:z("en", 1, 1, 30), work:z("ew", 30, 5, 600), np:z("ep", ZEIT_NP, 0, 300), reps:z("rn", 3, 1, 20), rest:z("rp", 60, 0, 600) };
}
function zeitKastenBinden(zk, fn){   // fn(Werte) nach jeder Änderung, die Summe läuft mit
  function neu(speichern){ var w = zeitKastenLesen(zk); zk.querySelector("[data-zksumme]").textContent = zeitSummeText(w, zk.hasAttribute("data-zkseite")); if(speichern) fn(w); }
  bindSteppers(zk, function(){ neu(true); });
  zk.querySelectorAll("input").forEach(function(i){ i.addEventListener("input", function(){ neu(false); }); });
}
function openTimerPlus(bearb, vorgabe){
  var p = vorgabe ? { zn:1, zp:0, rn:vorgabe.rn, rp:vorgabe.rp, en:vorgabe.en, ew:vorgabe.ew, ep:vorgabe.ep } : timerPlusWerte(), root = document.getElementById("overlayRoot");
  if(bearb && bearb.target) bearb = null;   // als Klick-Handler aufgerufen: neuer Timer
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet tp-sheet" role="dialog" aria-label="'+esc(t("fabTimer"))+'"><h3>'+esc(bearb ? t("timerBearbeiten") : t("fabTimer"))+'</h3>'+
    '<div class="tp-name"><label for="tp-name">'+esc(t("name"))+'</label><input type="text" id="tp-name" maxlength="60" value="'+esc(bearb ? (bearb.name || "") : "")+'" placeholder="'+esc(t("timerNamePh"))+'"></div>'+
    tpGruppe(1, t("timerUebungen"), t("timerUebungenSub"), tpZeile(t("timerAnzahl"), "tp-en", p.en, 1, 30, 1)+tpZeile(t("timerZeitS"), "tp-ew", p.ew, 5, 600, 5)+tpZeile(t("timerPauseS"), "tp-ep", p.ep, 0, 300, 5))+
    tpGruppe(2, t("timerRunden"), t("timerRundenSub"), tpZeile(t("timerAnzahl"), "tp-rn", p.rn, 1, 20, 1)+tpZeile(t("timerPauseS"), "tp-rp", p.rp, 0, 600, 5))+
    '<div class="tp-summe" id="tp-summe"></div>'+
    '<div class="btn-row"><button class="btn btn-secondary" data-cancel>'+esc(t("cancel"))+'</button><button class="btn btn-primary" data-tpok>'+esc(bearb ? t("save") : t("create"))+'</button></div></div></div>';
  function lesen(){
    var q = {}; ["rn", "rp", "en", "ew", "ep"].forEach(function(k){ q[k] = root.querySelector("#tp-"+k).value; });
    if(bearb){   // beim Bearbeiten bleiben die Vorgaben für neue Timer unverändert
      var alt = state.db.settings.timerPlus; state.db.settings.timerPlus = q; p = timerPlusWerte(); state.db.settings.timerPlus = alt; return p;
    }
    state.db.settings.timerPlus = q; p = timerPlusWerte(); return p;
  }
  function summe(){ var q = lesen(); root.querySelector("#tp-summe").textContent = t("timerGesamt", { d:fmtDuration(timerPlusSekunden(q)), n:q.rn*q.en, r:q.rn }); }
  bindSteppers(root, summe); root.querySelectorAll(".stepper input").forEach(function(i){ i.addEventListener("input", summe); });
  summe();
  function zu(){ root.innerHTML = ""; }
  root.querySelector("[data-cancel]").addEventListener("click", zu);
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) zu(); });
  root.querySelector("[data-tpok]").addEventListener("click", function(){
    var q = lesen(), nm = root.querySelector("#tp-name").value;
    if(bearb){ timerPlusAendern(bearb, q, nm); zu(); render(); return; }
    save(); zu(); timerPlusBauen(q, nm); go("#intervall");
  });
}
function timerPanelHTML(hw){
  var tws = state.db.workouts.slice().sort(function(a,b){ return (b.updatedAt||0)-(a.updatedAt||0); });
  return '<div class="timer-panel">'+hw.z(0, "page-hint")+
    '<div class="section-title">'+t("mineTimer")+'</div>'+(tws.length ? tws.map(timerWorkoutRow).join("") : '<div class="fav-empty">'+esc(t("timerNoWo"))+'</div>')+'</div>';
}
function timerFabHTML(){
  return fabMenuHTML([{ key:"timerplus", label:t("fabTimer"), ico:ICON_PLUS, cls:"ti" }]);   // ein einziges Plus
}
/* Timer: eigene Seite (früher je ein Reiter in Air und Studio, mit derselben Liste). Erreichbar über die Schnellwahl auf der Startseite.
   Blöcke (eine Übung mit Runden, Arbeit, Pause) und Timer-Workouts (mehrere Blöcke hintereinander) in der Timer-Farbe (--ti-color);
   angelegt werden sie über das Plus. */
/* Test 24, D: nach dem Neuladen in einem laufenden Timer – bleibt stehen (kein kurzer Toast), mit „Neu starten“ */
function timerUnterbrochenHTML(){
  var u = typeof timerUnterbrochen !== "undefined" ? timerUnterbrochen : null;
  if(!u) return "";
  var w = u.route === "play" ? findWorkout(u.id) : null, b = u.route === "playblock" ? findBlock(u.id) : null, d = u.route === "playdraft" && coverDraft && coverDraft.items.length ? coverDraft : null;
  if(!w && !b && !d && /^play(my|lib|ex|st)$/.test(u.route)) w = timerLaufWorkout(state.db.settings.timerLauf);   // Kevin 15.12.: auch Trainingsplan, Übung und Studio lassen sich fortsetzen
  var name = w ? (w.name || t("untitled")) : b ? b.name : d ? (d.name || t("untitled")) : "", stil = 'style="margin:0;width:auto;min-height:44px;padding:10px 16px;font-size:14px;"';
  /* B-03, wenig Text: Titel mit Name, darunter Fortsetzen · Neu starten; × verwirft (die schon trainierte Zeit zählt trotzdem) */
  return '<div class="installtip timer-unterbrochen" role="status"><div><b>'+esc(t("timerUnterbrochenTitel"))+'</b>'+(name ? '<br>'+esc(name) : '')+
    ((w || b || d) ? '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">'+
      (u.lauf ? '<button type="button" class="btn btn-primary" '+stil+' data-tuweiter>▶ '+esc(t("timerFortsetzen"))+'</button>' : '')+
      '<button type="button" class="btn '+(u.lauf ? 'btn-secondary' : 'btn-primary')+'" '+stil+' data-tuneu>↺ '+esc(t("timerNeuStartenKurz"))+'</button></div>' : '')+
    '</div><button data-tuweg aria-label="'+esc(t("timerVerwerfen"))+'">&times;</button></div>';
}
function renderIntervall(){
  var hw = hinweise("timer", ["timerHint"]);
  app.innerHTML = (themeIstDunkel() ? runHintergrundHTML("timer-bg") : "") + bereichKopfNeuHTML("intervall", t("tabTimer"), t("timerKicker"), hw.knopf, { klar:true }) +   // Zurück führt zu Training
    timerUnterbrochenHTML() + timerPanelHTML(hw) + '<div style="height:90px"></div>' + timerFabHTML();
  bindCommon();
  var tuNeu = app.querySelector("[data-tuneu]"), tuWeg = app.querySelector("[data-tuweg]");
  var tuWeiter = app.querySelector("[data-tuweiter]");
  if(tuWeiter) tuWeiter.addEventListener("click", function(){ timerUnterbrochen = null; if(!timerLaufFortsetzen()) neu(); });
  if(tuNeu) tuNeu.addEventListener("click", function(){ var u = timerUnterbrochen; timerUnterbrochen = null; timerLaufVerbuchen(); go("#"+u.route+(u.id ? "/"+u.id : "")); });
  if(tuWeg) tuWeg.addEventListener("click", function(){ timerUnterbrochen = null; timerLaufVerbuchen(); neu(); });
  function neu(){ var y = window.scrollY; renderIntervall(); window.scrollTo(0, y); }
  function on(sel, fn){ app.querySelectorAll(sel).forEach(function(el){ el.addEventListener("click", function(e){ e.stopPropagation(); fn(el, e); }); }); }
  on("[data-play]", function(el){ if(!el.disabled) go("#play/"+el.getAttribute("data-play")); });
  on("[data-playblock]", function(el){ go("#playblock/"+el.getAttribute("data-playblock")); });
  on("[data-twedit]", function(el){ timerBearbeiten(el.getAttribute("data-twedit")); });
  on("[data-fav]", function(el){ toggleFav(el.getAttribute("data-fav")); neu(); });
  bindTrash(neu);
  bindFabMenu({ "timerplus": openTimerPlus });
}

/* ============ Studio: Mein Plan ============
   Mehrere eigene Pläne aus Studio-Übungen: settings.stPlaene = [{ id, name, ids:[Übungs-IDs in Reihenfolge], updatedAt }].
   Das Plus legt einen neuen Plan an; Übungen werden wie im Workout-Baukasten von Air durch Antippen gewählt (Nummer = Reihenfolge,
   nochmal antippen = raus). Ein Tipp auf eine Übung im fertigen Plan öffnet ihre Karte zum Eintragen. */
var stPlanHerkunft = null;   // '''#koerper''', wenn der BLOC aus einem Trainingsplan der Arena geöffnet wurde: Zurück führt dorthin
var stPlanAktiv = null, stPlanBauen = false, stPlanQuery = "", stPlanSel = -1;   // stPlanSel: im Plan-Bau ausgewählte Übung des Plans (zum Verschieben)
function stPlaene(){ var s = state.db.settings; if(!Array.isArray(s.stPlaene)) s.stPlaene = []; return s.stPlaene; }
function stPlanFind(id){ var l = stPlaene(); for(var i=0;i<l.length;i++) if(l[i].id === id) return l[i]; return null; }
function stPlanIdsRoh(p){   // nur Übungen, die es noch gibt, jede nur einmal - so wie gespeichert (Bearbeiten, Teilen)
  var da = {};
  return (Array.isArray(p.ids) ? p.ids : []).filter(function(id){ if(da[id] || !findExercise(id)) return false; da[id] = true; return true; });
}
/* Test 25, B: Satz-BLOCs, Satz-Training, Kalender und Uhr folgen „Rücksicht auf“ wie Katalog und Timer: gesperrte Übungen werden fest ersetzt
   (schonIds, gleicher Ersatz bei jedem Aufruf) oder fallen weg. Gespeichert bleibt das Original; im Bearbeiten-Modus des BLOCs sieht man es. */
var stPlanSchonCache = {};
/* Test 25b, N3: die geschonten Einträge des BLOCs mit Merkern (schonStatt = Original, schonWeg = fällt weg, schonGrund), wie schonItems im Cover.
   Test 25b, N1: hat eine gesperrte Übung heute schon Sätze in diesem BLOC (z. B. Knie mitten im Training eingeschaltet), bleibt sie mit dem Merker
   „begonnen“ drin, damit beim Speichern, Zählen und in der Auswertung keine Sätze verloren gehen. Ihr Ersatz kommt erst beim nächsten Mal
   (Kevin 26.12., Test 32: sonst wurden aus 4 Sätzen 6) - außer er hat heute selbst schon Sätze, dann bleiben beide. ohneErsatz: es gibt keinen.
   Andersherum genauso (Kevin 26.12.): Ist der Ersatz begonnen und die Rücksicht wird aus- oder umgeschaltet, bleibt er bis zum Ende des Trainings
   (begonnen + schonStatt); dann = was beim nächsten Mal an seiner Stelle steht. */
function stPlanSchonItems(p){
  var roh = stPlanIdsRoh(p);
  if(typeof schonItems !== "function" || studioErsatzRechnet === 2 || (stPlanBauen && stPlanAktiv === p.id)) return roh.map(function(id){ return { ex:id }; });
  var sig = schonSig(), statt = stPlanStattHeute(p);
  if(!sig && !statt) return roh.map(function(id){ return { ex:id }; });
  var k = sig+"|"+roh.join(",");
  if(sig && !stPlanSchonCache[k]){ if(Object.keys(stPlanSchonCache).length > 300) stPlanSchonCache = {}; stPlanSchonCache[k] = schonItems(roh.map(function(id){ return { ex:id }; })); }
  var out = [];
  (sig ? stPlanSchonCache[k] : roh.map(function(id){ return { ex:id }; })).forEach(function(it){
    var orig = it.schonStatt || it.ex, origDa = !!(it.schonStatt || it.schonWeg) && stPlanSatzHeute(p, orig);
    var andere = ((statt && statt[orig]) || []).filter(function(id){ return id !== it.ex && roh.indexOf(id) < 0; });   // begonnener Ersatz, der jetzt nicht mehr gilt
    if(origDa) out.push({ ex:orig, begonnen:true, schonGrund:it.schonGrund, ohneErsatz:!!it.schonWeg });
    andere.forEach(function(id){ out.push({ ex:id, schonStatt:orig, begonnen:true, schonGrund:it.schonGrund, dann:it.schonWeg ? null : it.ex }); });
    if((origDa || andere.length) && (it.schonWeg || !stPlanSatzHeute(p, it.ex))) return;
    out.push(JSON.parse(JSON.stringify(it)));
  });
  return out;
}
/* Für welche Übung ein Ersatz eingesprungen ist (p.statt = { Ersatz: Original }): beim Eintragen gemerkt, solange die Runde offen ist */
function stPlanStattMerken(p, id){
  var orig = studioErsatzFuer(p, id), o = {}, alt = p.statt || {};
  if(!orig) return;
  Object.keys(alt).forEach(function(x){ if(stPlanSatzHeute(p, x)) o[x] = alt[x]; });
  o[id] = orig; p.statt = o;
}
function stPlanStattHeute(p){   // { Original: [heute begonnene Ersatz-Übungen] } oder null
  var o = null;
  Object.keys(p.statt || {}).forEach(function(x){
    if(!findExercise(x) || !stPlanSatzHeute(p, x)) return;
    var orig = exIdNeu(p.statt[x]); o = o || {}; (o[orig] = o[orig] || []).push(x);
  });
  return o;
}
function stPlanSatzHeute(p, id){   // hat die Übung in diesem BLOC eine noch offene Runde mit Sätzen?
  var e = studioEintragAlle(id), log = (e && e.log) || [];
  for(var i = log.length - 1; i >= 0; i--){
    if(log[i].b !== p.id) continue;
    return !!(rundeNochOffen(log[i]) && log[i].s && log[i].s.length);
  }
  return false;
}
function stPlanIds(p){
  var da = {};
  return stPlanSchonItems(p).filter(function(it){ if(it.schonWeg || da[it.ex]) return false; da[it.ex] = true; return true; }).map(function(it){ return it.ex; });
}
/* Merker zu einer Übung des BLOCs (auch in folgenden BLOCs) für die Anzeige: getauscht (schonStatt), begonnen trotz Rücksicht */
function stPlanSchonItem(p, id){
  var l = [p].concat(planFolge(p));
  for(var i = 0; i < l.length; i++){ var f = stPlanSchonItems(l[i]).filter(function(it){ return it.ex === id && (it.schonStatt || it.begonnen); })[0]; if(f) return f; }
  return null;
}
/* Wie eine Übung gerade gemacht wird: "saetze" (Satz für Satz eintragen) oder "timer". Im geöffneten Plan gilt die Wahl des Plans: die Einstellung der Übung
   in diesem Plan (p.modus[id]), sonst die Art, mit der der Plan angelegt wurde (p.standard = Nach Zeit → Timer, Nach Sätzen → Satz für Satz).
   Außerhalb eines Plans gilt die Wahl der Übung selbst (studio[id].modus); ohne Wahl starten Übungen mit Gewicht mit Sätzen, Übungen ohne Gewicht
   (nur Block, aus Air) mit dem Timer. */
function studioModusPlan(id){
  var p = stPlanAktiv ? stPlanFind(stPlanAktiv) : null;
  return p && stPlanIds(p).indexOf(id) > -1 ? p : null;
}
function studioModus(id){
  var p = studioModusPlan(id);
  if(p){
    var pm = (p.modus && p.modus[id]) || p.standard;
    if(pm === "timer" || pm === "saetze") return pm;
  }
  var e = studioEintrag(id);
  if(e && (e.modus === "timer" || e.modus === "saetze")) return e.modus;
  return studioNurBlock(findExercise(id)) ? "timer" : "saetze";
}
function studioModusSetzen(id, m){
  m = m === "timer" ? "timer" : "saetze";
  var p = studioModusPlan(id);
  if(p){ p.modus = p.modus || {}; p.modus[id] = m; p.updatedAt = Date.now(); }
  else { var a = studioAlle(); (a[id] || (a[id] = { log:[] })).modus = m; }
  save();
}
/* Einheit einer Übung im Plan: "wdh" (Sätze × Wiederholungen) oder "zeit" (Sätze × Sekunden); Übungen mit Gerät kommen mit Gewicht dazu (Gewicht tracken).
   Ohne eigene Wahl (settings.studio[id].einheit): Übungen ohne Gewicht und Pläne mit Timer rechnen in Zeit, sonst in Wiederholungen. */
/* Halteübungen (Plank, Seitstütz, Hollow Hold, Tragen …) laufen standardmäßig nach Zeit - auch im eigenen BLOC (Test 5, R2) */
var HALTE_UEBUNG = /carry|farmer|plate-pinch-hold|boat-hold|bridge-hold|active-hang|dead-hang|(^|-)plank$|hollow-hold|superman-hold|squat-hold|wall-sit|support-hold|^l-sit$|^single-leg-stand$|^(tuck|hanging)-l-sit$|^v-sit$|^frog-stand$|^crow-pose$|^side-plank-knees$|^tuck-(front-lever|planche)-hold$|^(wall-handstand-hold|freestanding-handstand)$/;
/* Test 32, 2: anspruchsvolle Halteübungen starten kürzer als der Plank. Sekunden für [Einsteiger und leicht, mittel, schwer] (Praxisfestlegung, wie in den fertigen Park-Workouts) */
var HALTE_SEK = { "frog-stand":[10, 15, 20], "crow-pose":[10, 15, 20], "tuck-l-sit":[10, 15, 20], "v-sit":[10, 15, 20], "hanging-l-sit":[10, 10, 15], "side-plank-knees":[20, 25, 30],
  "tuck-front-lever-hold":[10, 10, 15], "tuck-planche-hold":[10, 10, 15], "wall-handstand-hold":[15, 20, 30], "freestanding-handstand":[10, 10, 15] };
function halteSek(id, sw){ var s = HALTE_SEK[id]; return s ? s[sw === "schwer" ? 2 : sw === "anfaenger" || sw === "leicht" ? 0 : 1] : 0; }
/* Test 30, 23: Cardio (Jumping Jacks …) startet nach Zeit. Wer schon Wiederholungen eingestellt oder eingetragen hat, behält sie */
function cardioNachZeit(ex, e){
  if(!ex || ex.main !== "ausdauer" || ex.custom) return false;
  var l = ((e && e.log) || []).filter(function(x){ return x && x.s && x.s.length; }).pop();
  return l ? l.s[l.s.length - 1][4] === 1 : !(e && e.ziel && e.ziel.wdh > 0);
}
/* Einheit nur für diesen BLOC (p.einheit[id], Kevin 29.12.: „Überrasch mich“ mischt Zeit und Wiederholungen). Sie geht der Wahl der Übung vor, damit andere BLOCs mit
   derselben Übung bleiben, wie sie sind. „Mit Timer“ rechnet weiter alles in Zeit. */
function planEinheitVon(id){
  var p = studioBlocPlan(id), u = p && p.einheit && p.einheit[id];
  return (u === "zeit" || u === "wdh") && planStartArt(p) !== "timer" ? u : "";
}
/* Wiederholungen oder Zeit umstellen (BLOC-Karte und erste Karte im Satz-Training): hat der BLOC eine eigene Einheit, ändert sich nur diese */
function einheitSetzen(id, u){
  if(planEinheitVon(id)) studioBlocPlan(id).einheit[id] = u; else studioSchreib(id).einheit = u;
  save();
}
function studioEinheit(id){
  var pe = planEinheitVon(id); if(pe) return pe;
  var e = studioEintrag(id);
  if(e && (e.einheit === "wdh" || e.einheit === "zeit")) return e.einheit;
  var ex0 = findExercise(id); if(ex0 && ex0.custom && ex0.art) return ex0.art;   // eigene Übung: die beim Anlegen gewählte Art
  if(HALTE_UEBUNG.test(String(id)) || cardioNachZeit(ex0, e)) return "zeit";
  var p = studioModusPlan(id);
  if(p) return planStartArt(p) === "timer" ? "zeit" : "wdh";   // im Plan: Satz für Satz = Wiederholungen, Mit Timer = Zeit
  return studioNurBlock(findExercise(id)) ? "zeit" : "wdh";
}
/* Läuft eine Übung in Wiederholungen mit dem Timer, rechnet er etwa 3 Sekunden je Wiederholung */
function studioWdhDauer(id){ return clamp(studioZiel(id).wdh*3, 15, 120); }
/* So heißen Sätze überall: „3 Sätze × 12“ (Wiederholungen) bzw. „3 Sätze × 40 s“ (Timer); nach einem Eintrag „40 kg · 3 Sätze × 12“ */
function satzName(n){ return n === 1 ? t("satzEins") : t("satzMehr", { n:n }); }
function satzZiel(id){
  var ex = findExercise(id);
  if(studioEinheit(id) === "zeit"){ var tb = studioTimer(id); return satzName(tb.reps)+" × "+(tb.n > 1 ? tb.n+" × " : "")+tb.work+"\u00a0s"; }
  var z = studioZiel(id);
  return satzName(z.saetze)+" × "+z.wdh;
}
function satzKurz(id){   // „3×12“ bzw. „3×40 s“ für die kleinen Plan-Kacheln
  var ex = findExercise(id);
  if(studioEinheit(id) === "zeit"){ var tb = studioTimer(id); return tb.reps+"×"+(tb.n > 1 ? tb.n+"×" : "")+tb.work+"\u00a0s"; }
  var z = studioZiel(id);
  return z.saetze+"×"+z.wdh;
}
function satzLetzter(id){
  var e = studioEintragAlle(id), last = e && e.log && e.log.length ? e.log[e.log.length-1] : null;
  var la = last ? arbeitsSaetze(last) : [];
  if(!la.length) return "";
  return (la[0][0] > 0 ? studioKg(la[0][0])+" kg · " : "")+satzName(la.length)+" × "+(la[0][4] === 1 ? satzZeitZahl(la[0]).replace("×", " × ")+"\u00a0s" : la[0][1]);
}
/* Ein Ziel steht nur auf Kacheln, wenn man es selbst eingestellt hat (Sätze oder Wiederholungen im Plan oder auf der Übungskarte) - die
   Voreinstellung „3 × 12“ erscheint dort nicht, die trägt man ja selbst ein; der Timer rechnet intern weiter mit ihr. */
function zielGesetzt(id){
  var e = studioEintrag(id), z = e && e.ziel;
  return !!(z && (z.saetze > 0 || z.wdh > 0));
}
function satzZielAnzeige(id){ return zielGesetzt(id) ? satzZiel(id) : ""; }
function studioSub(id){
  return satzLetzter(id) || satzZielAnzeige(id) || t("stNoData");
}
/* Kachel in Übersicht und Baukasten (Fitnessstudio): letzter Satz bzw. selbst gesetztes Ziel, sonst leer */
function gymSatzKachel(id){
  var ex = findExercise(id);
  if(!ex || !exIstStudio(ex)) return "";
  return satzLetzter(id) || satzZielAnzeige(id);
}
/* Fitnessstudio-Übung in einem Workout mit Timer: vorn steht Gewicht × Wiederholungen („40 kg · 3 × 12“, ohne Eintrag das Ziel „3 × 12“);
   leer bei allen anderen Übungen */
function gymSatzText(id, auchFrei){   // auchFrei: im Plan-Workout zählen auch Freiluft-Übungen mit Gewicht (Kurzhantel, Kettlebell)
  var ex = findExercise(id);
  if(!exIstStudio(ex) && !(auchFrei && ex && !studioNurBlock(ex) && ex.main !== "stretch")) return "";
  return satzLetzter(id) || satzZiel(id);
}
/* Unter dem Namen einer Kachel: wofür die Übung da ist - die ersten zwei Hauptmuskeln in Kurzform, klein. Ohne Muskeldaten (eigene Übungen) entfällt die Zeile. */
function kachelMuskel(ex){ var m = ex && musclesMain(ex); return m ? '<span class="st-mus">'+esc(m.split(", ").slice(0, 2).join(", "))+'</span>' : ''; }
/* Studio-Kacheln im Plan: Muskeln und - falls schon eingetragen - der letzte Satz bzw. die Zeit (kein „–“ mehr ohne Daten) */
function studioUnter(id){
  var sub = studioSub(id);   // letzter Satz oder selbst gesetztes Ziel; ohne beides nur die Muskeln
  return kachelMuskel(findExercise(id))+(sub === t("stNoData") ? '' : '<span class="st-sub">'+esc(sub)+'</span>');
}
function planAnzahl(n){ return n === 1 ? t("planOne") : t("planN", { n:n }); }
/* ---------- Supersätze und Zirkel ----------
   Aufeinanderfolgende Übungen eines Plans können zu einem Block verbunden werden (p.blk = { Übungs-ID: Block-ID }): zwei Übungen = Supersatz,
   drei und mehr = Zirkel. Ein Block läuft abwechselnd: eine Runde = je ein Satz jeder Übung, die Pause kommt erst nach der Runde; die Sätze
   (Runden) sind für alle Übungen des Blocks gleich. */
function planBloecke(p){
  var blk = p.blk || {}, out = [], cur = null;
  stPlanIds(p).forEach(function(id){
    var b = blk[id] || null;
    if(b && cur && cur.b === b) cur.ids.push(id);
    else { cur = { b:b, ids:[id] }; out.push(cur); }
  });
  return out;
}
function blockArt(n){ return n >= 3 ? "zirkel" : "super"; }
function planBlockVon(p, id){   // der Block (mit mindestens zwei Übungen), zu dem die Übung gehört, sonst null
  var l = planBloecke(p);
  for(var i = 0; i < l.length; i++) if(l[i].ids.length > 1 && l[i].ids.indexOf(id) > -1) return l[i];
  return null;
}
/* Übung i und i+1 verbinden bzw. - wenn sie schon im selben Block stehen - dort trennen */
function planVerbinden(p, i){
  var ids = stPlanIds(p), a = ids[i], b = ids[i+1];
  if(!a || !b) return;
  var blk = p.blk = p.blk || {};
  if(blk[a] && blk[a] === blk[b]){   // trennen: alles ab i+1 bekommt einen neuen Block
    var alt = blk[a], neu = uid();
    for(var j = i+1; j < ids.length && blk[ids[j]] === alt; j++) blk[ids[j]] = neu;
  } else {                            // verbinden: auch der ganze Block der nächsten Übung kommt mit
    var bid = blk[a] || uid(), bb = blk[b];
    blk[a] = bid;
    ids.forEach(function(id){ if(id === b || (bb && blk[id] === bb)) blk[id] = bid; });
    var runden = studioZiel(a).saetze;   // alle Übungen des Blocks gehen gleich viele Runden
    planBloecke(p).forEach(function(bl){
      if(bl.b !== bid) return;
      bl.ids.forEach(function(id){ var en = studioSchreib(id); en.ziel = en.ziel || {}; en.ziel.saetze = runden; studioSpiegeln(id); });
    });
  }
  // Einzelne Übungen brauchen keine Block-ID
  var noch = {};
  planBloecke(p).forEach(function(bl){ if(bl.ids.length > 1) bl.ids.forEach(function(id){ noch[id] = bl.b; }); });
  Object.keys(blk).forEach(function(id){ if(!noch[id]) delete blk[id]; });
  p.updatedAt = Date.now(); save();
}
/* Timer-Workout aus einem Plan: Einzelübungen laufen mit allen Sätzen hintereinander, Blöcke abwechselnd (je Runde ein Satz jeder Übung, die Pause
   erst nach der Runde); beide Seiten einer einseitigen Übung gehören zu einem Satz */
function zeitItem(id, saetze, tm){   // Übung im Ablauf mit Timer: dieselben Werte wie zeitBlock
  var b = zeitBlock(findExercise(id), saetze, tm);
  return { ex:id, reps:b.reps, work:b.workSec, rest:b.restSec, je:b.je, jePause:b.jePause, wechsel:b.wechsel };
}
function planTimerItems(p){
  var out = [];
  planBloecke(p).forEach(function(bl){
    if(bl.ids.length < 2){
      var id = bl.ids[0], tm = studioTimer(id);
      out.push(zeitItem(id, tm.reps, tm));
      return;
    }
    var runden = Math.max.apply(null, bl.ids.map(function(id){ return studioTimer(id).reps; }));
    for(var r = 0; r < runden; r++){
      bl.ids.forEach(function(id, k){
        var tm = studioTimer(id), it = zeitItem(id, 1, tm);
        it.after = k === bl.ids.length-1 ? tm.rest : 0;
        out.push(it);
      });
    }
  });
  return out;
}
/* Der Plan als Programm (wie in Heavy): je Übung eine Zeile mit Sätzen, Wiederholungen, Gewicht und Pause zum schnellen Einstellen, darunter das letzte Mal.
   Die Werte stehen je Übung (studioZiel, Arbeitsgewicht, Pause) und gelten damit auch auf der Übungskarte und im Timer. Übungen ohne Gewicht (nur Block)
   haben Sätze, Arbeitszeit und Pause. */
function planFeldHTML(feld, label, wert, min, max, schritt){
  return '<div class="st-feld"><label>'+esc(label)+'</label><div class="stepper st-step pz-step" data-feld="'+feld+'" data-min="'+min+'" data-max="'+max+'" data-schritt="'+schritt+'">'+
    '<button type="button" data-dec aria-label="&minus;">&minus;</button>'+
    '<input type="text" inputmode="'+(feld === "kg" ? "decimal" : "numeric")+'" value="'+esc(studioKg(feld === "kg" ? wert : Math.round(wert)))+'" aria-label="'+esc(label)+'">'+
    '<button type="button" data-inc aria-label="&plus;">&plus;</button></div></div>';
}
/* Zug : Druck eines BLOCs - ein freundlicher Hinweis, wenn deutlich mehr gedrückt als gezogen wird (ab 2 mehr). Nur ein Hinweis, nichts wird erzwungen;
   × blendet ihn für diesen BLOC aus (p.balanceAus). Ein reiner Drück-Tag ist erlaubt, der Text verweist auf die Woche. */
function planZugDruck(ids){
  var c = { p:0, z:0 };
  ids.forEach(function(id){ var ex = findExercise(id); if(!ex) return; var pr = exProfile(ex).pattern; if(pr === "push") c.p++; else if(pr === "pull" && !/carry|farmer|upright|hang/.test(id)) c.z++; });
  return c;
}
function planBalanceHTML(p, ids){
  if(!p || p.balanceAus || !tippsAn()) return "";
  var c = planZugDruck(ids);
  if(c.p < c.z + 2) return "";
  return '<div class="tm-hint plan-balance"><span>'+esc(t("planBalance", { p:c.p, z:c.z }))+'</span><button type="button" class="pb-aus" data-pbaus aria-label="'+esc(t("close"))+'">&times;</button></div>';
}
/* Variante A (2026-11-22, Kevin): in der zugeklappten Auswertung steht nur das Etikett, der Text kommt beim Aufklappen */
function planBalanceChipHTML(p, ids){
  if(!planBalanceHTML(p, ids)) return "";
  var c = planZugDruck(ids);
  return '<span class="ausw-chip"><i aria-hidden="true"></i>'+esc(t("planBalanceChip", { p:c.p, z:c.z }))+'</span>';
}
/* Tipps der Plan-Ansicht: dieselbe Regel und dieselbe Grenze (höchstens zwei) wie im Satz-Training, in der Leichtwoche keine */
function planTipps(p){ return studioTipps(stPlanIds(p), planLeichtHeute(p.id), false); }
var pzOffen = {};   // welche Übungen im gespeicherten BLOC aufgeklappt sind („BLOC|Übung“), nur bis zum Neustart
function planZeileHTML(id, nr, bl, p){   // bl: { art, k, n, bid } - die Übung steht in einem Supersatz oder Zirkel
  var ex = findExercise(id);
  if(!ex) return "";
  var block = studioNurBlock(ex), z = studioZiel(id), tm = studioTimer(id), e = studioEintrag(id) || {}, l = studioLetzte(id, true);
  var zeit = studioEinheit(id) === "zeit";   // je Übung: Sätze × Zeit oder Sätze × Wiederholungen (Übungen mit Gerät dazu mit Gewicht)
  // Sätze, dann Wiederholungen bzw. Arbeitszeit, Gewicht (nur Übungen mit Gewicht) und Pause
  var kgFeld = block ? '' : planFeldHTML("kg", t("planKg"), studioArbeitsKg(id), 0, 500, z.schritt);
  // Nach Zeit (Kevin 23.12.): dieselben Kästen wie „Neuer Timer“ mit Wiederholungen und Sätzen, das Gewicht steht darüber
  var felder = zeit ? kgFeld : planFeldHTML("saetze", t(bl ? "blkRunden" : "planSaetze"), z.saetze, 1, 20, 1)+planFeldHTML("wdh", t("stReps"), z.wdh, 1, 100, 1)+kgFeld+
    (block ? planFeldHTML("pause", t("planPause"), tm.rest, 0, 600, 5) : planFeldHTML("pause", t("planPause"), e.pause != null ? e.pause : 60, 0, 600, 15));
  /* Gespeicherter BLOC (Kevin 19.12.): die Werte liegen hinter einer Klappe, die eine Zeile darunter fasst sie zusammen. Beim neuen BLOC mit „Für alle gleich“ auch die Zeit-Übungen */
  var klappbar = !!p && (!p.entwurf || !!p.einheit || (zeit && planStartArt(p) === "timer" && planZeitModus(p) === "alle")), zu = klappbar && !pzOffen[p.id+"|"+id];
  var kurz = (zeit ? zeitFormel(z.saetze, tm, ex.perSide) : z.saetze+" × "+z.wdh)+(block ? "" : " · "+studioKg(studioArbeitsKg(id))+" kg")+" · "+(zeit ? zeitPausen(tm) : t("stPause")+" "+(block ? tm.rest : (e.pause != null ? e.pause : 60))+"\u00a0s");
  return '<div class="pz-zeile'+(zu ? ' pz-zu' : '')+(bl ? ' pz-imblock' : '')+'" data-pz="'+id+'"'+(bl ? ' data-pzblk="'+esc(bl.bid)+'"' : '')+' style="--cat:'+studioFarbe(ex)+'">'+
    '<div class="pz-kopf" role="button" tabindex="0" data-studio="'+id+'" aria-label="'+esc(tplText(ex.name))+'">'+
      '<span class="pz-bild">'+(ILLU[id] ? illuStillHTML(id, "pz-illu") : '<span class="st-ohne">'+(findExercise(id) && findExercise(id).custom ? exSymbol(findExercise(id)) : svgIcon(EQUIP_ICON.gym || EQUIP_ICON.db))+'</span>')+'</span>'+
      '<span class="pz-text"><span class="pz-name"><i>'+nr+'</i> '+esc(tplText(ex.name))+'</span>'+(function(){ var it = p ? stPlanSchonItem(p, id) : null; return it ? schonZeileHTML(it, "pz"+nr, "pz-rs") : ""; })()+kachelMuskel(ex)+
        (bl ? '<span class="pz-bm">'+esc(t(bl.art === "zirkel" ? "blkZirkel" : "blkSuper"))+' · '+bl.k+'/'+bl.n+'</span>' : '')+
        '<span class="pz-letzte'+(l ? ' an' : '')+'">'+(l ? esc(t("planZuletzt", { d:studioTagText(l.at), s:studioLetzteText(l) })) : esc(t(p && ((studioEintragAlle(id) || {}).log || []).some(function(x){ return x.s && x.s.length; }) ? "planNochNieHier" : "planNochNie")))+'</span>'+
        (function(){ var tp = p ? planTipps(p)[id] : null; return tp ? vorschlagZeileHTML(tp, { ja:'data-pzup="'+id+'"', nein:'data-pznein="'+id+'"', info:'data-pztippinfo="'+id+'"' }) : ''; })()+
        (e.notiz && e.notiz.trim() ? '<span class="pz-notiz">'+esc(e.notiz.trim())+'</span>' : '')+'</span>'+   // die Notiz der Übung erscheint beim nächsten Mal wieder
      '<span class="pz-pfeil" aria-hidden="true">'+ICON_CHEV+'</span></div>'+
    '<div class="seg-row pz-einheit" role="group" aria-label="'+esc(t("planEinheit"))+'">'+
      '<button type="button" data-pzeinheit="wdh" class="'+(zeit ? '' : 'active')+'" aria-pressed="'+!zeit+'">'+esc(t("planEinheitWdh"))+'</button>'+
      '<button type="button" data-pzeinheit="zeit" class="'+(zeit ? 'active' : '')+'" aria-pressed="'+zeit+'">'+esc(t("planEinheitZeit"))+'</button></div>'+
    (felder ? '<div class="st-eingabe pz-felder'+(zeit ? ' eins' : block ? ' drei' : '')+'">'+felder+'</div>' : '')+
    (zeit ? zeitKastenHTML("zk-"+id, tm, ex.perSide, !!bl) : '')+
    (klappbar ? '<button type="button" class="pz-klappe" data-pzklappe aria-expanded="'+!zu+'"><span>'+esc(zu ? kurz : t("planZuklappen"))+'</span>'+ICON_CHEV+'</button>' : '')+'</div>';
}
/* Die Zeilen des Plans: Einzelübungen und Blöcke (Supersatz, Zirkel) mit einem Knopf zwischen je zwei Übungen zum Verbinden bzw. Trennen */
function planListeHTML(p){
  var ids = stPlanIds(p), i = 0, teile = [];
  var ICON_LINK = '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>';
  function verbinder(von, verbunden){
    return '<div class="pz-verbinder"><button type="button" class="pz-link'+(verbunden ? ' an' : '')+'" data-pzlink="'+von+'" aria-label="'+esc(t(verbunden ? "blkTrennen" : "blkVerbindenTitel"))+'">'+
      svgIcon(ICON_LINK)+' '+esc(t(verbunden ? "blkTrennen" : "blkVerbinden"))+'</button></div>';
  }
  planBloecke(p).forEach(function(b){
    var art = blockArt(b.ids.length), im = b.ids.length > 1, zeilen = [];
    b.ids.forEach(function(id, k){
      zeilen.push(planZeileHTML(id, i+1, im ? { art:art, k:k+1, n:b.ids.length, bid:b.b } : null, p));
      if(k < b.ids.length-1) zeilen.push(verbinder(i, true));
      i++;
    });
    var runden = im ? studioZiel(b.ids[0]).saetze : 0;
    teile.push({ html: im ? '<div class="pz-block pz-'+art+'"><div class="pz-blockkopf"><b>'+esc(t(art === "zirkel" ? "blkZirkel" : "blkSuper"))+'</b><span>'+
        esc(t("blkRundenN", { n:runden })+" · "+t("blkAbwechselnd"))+'</span></div>'+zeilen.join("")+'</div>' : zeilen.join(""), letzte:i-1 });
  });
  /* Test 25b, N3: weggefallene Übungen ausgegraut am Ende, mit i */
  var weg = stPlanSchonItems(p).filter(function(it){ return it.schonWeg; }).map(function(it, k){
    var ex = findExercise(it.ex);
    return '<div class="pz-zeile pz-weg" data-pzweg="'+esc(it.ex)+'"><div class="pz-kopf"><span class="pz-bild">'+(ILLU[it.ex] ? illuStillHTML(it.ex, "pz-illu") : '')+'</span>'+
      '<span class="pz-text"><span class="pz-name">'+esc(tplText(ex.name))+'</span><span class="rs-statt pz-rs">'+esc(t("rsFaelltWeg"))+schonIHTML(it, "pzw"+k, true)+'</span></span></div></div>';
  }).join("");
  return teile.map(function(x, k){ return x.html+(k < teile.length-1 ? verbinder(x.letzte, false) : ""); }).join("")+weg;
}
/* Oben auf der Plan-Seite: „Für alle gleich“ - alle Übungen auf einmal Satz für Satz oder mit Timer stellen - und die Zeiten des Timers wie im
   Workout-Baukasten (Für alle gleich: Runden, Arbeit, Pause für alle Timer-Übungen; Je Übung: die Werte der Zeilen; Pause zwischen den Übungen).
   Die Voreinstellung je Übung kommt aus der Art, mit der der Plan angelegt wurde (p.standard); einzelne Zeilen lassen sich umstellen (p.modus). */
/* Oben auf der Plan-Seite nur noch: Pause zwischen den Übungen (es gibt ein einziges „Los geht’s“, das alle Übungen im Training-Bereich laufen lässt) */
function planKopfKarteHTML(p, ids){
  var rests = [0, 15, 30, 45, 60, 90, 120], br = p.blockRest != null ? p.blockRest : 60;
  if(rests.indexOf(br) < 0) rests.push(br);
  return '<div class="card pz-kopfkarte"><label for="pk-br">'+esc(t("myRest"))+'</label>'+
    '<select id="pk-br">'+rests.sort(function(a, b){ return a - b; }).map(function(v){
      return '<option value="'+v+'"'+(v === br ? ' selected' : '')+'>'+v+' s</option>'; }).join("")+'</select></div>';
}
/* Seite 2 mit Timer (2026-11-23, Kevin): einmal für alle Übungen einstellen; einzelne Übungen bleiben darunter frei änderbar, auch zurück auf Wiederholungen */
function planZeitModus(p){ return p.zeitModus === "alle" || p.zeitModus === "je" ? p.zeitModus : (p.entwurf ? "alle" : "je"); }
function planZeitWerte(p){
  if(p.zeitAlle) return Object.assign({ n:1, np:ZEIT_NP }, p.zeitAlle);   // ältere BLOCs: eine Wiederholung je Satz
  var ids = stPlanIds(p), id = ids.filter(function(x){ return studioEinheit(x) === "zeit"; })[0] || ids[0], tm = id ? studioTimer(id) : { reps:3, work:40, rest:60, n:1, np:ZEIT_NP };
  return { reps:tm.reps, work:tm.work, rest:tm.rest, n:tm.n, np:tm.np };
}
function planZeitAnwenden(p, w){
  p.zeitAlle = w;
  stPlanIds(p).forEach(function(id){
    if(!findExercise(id) || studioEinheit(id) !== "zeit") return;   // auf Wiederholungen gestellte Übungen bleiben, wie sie sind
    var en = studioSchreib(id);
    en.ziel = en.ziel || {}; en.ziel.saetze = w.reps; en.pause = w.rest; en.timer = { reps:w.reps, work:w.work, n:w.n, np:w.np }; en.manuell = Date.now();
    studioSpiegeln(id);
  });
  p.updatedAt = Date.now(); save();
}
function planZeitKarteHTML(p){
  var m = planZeitModus(p), w = planZeitWerte(p);
  return '<div class="card pz-zeiten"><div class="opt-title">'+esc(t("optTitle"))+'</div>'+
    '<div class="seg-row" role="group" aria-label="'+esc(t("timesLabel"))+'">'+
      '<button type="button" data-pzzeit="alle" class="'+(m === "alle" ? 'active' : '')+'" aria-pressed="'+(m === "alle")+'">'+esc(t("modeUniform"))+'</button>'+
      '<button type="button" data-pzzeit="je" class="'+(m === "je" ? 'active' : '')+'" aria-pressed="'+(m === "je")+'">'+esc(t("modeIndividual"))+'</button></div>'+
    (m === "alle" ? zeitKastenHTML("pa", w) : '<div class="tm-hint">'+esc(t("planZeitJeHint"))+'</div>')+
    '<div class="opt-sep"></div>'+toggleRow("pa-voice", t("voice"), t("voiceDesc"), state.db.settings.voice === true)+'</div>';
}
function planZeitKarteBinden(p, neu){
  var k = app.querySelector(".pz-zeiten"); if(!k) return;
  k.querySelectorAll("[data-pzzeit]").forEach(function(b){ b.addEventListener("click", function(){
    var m = b.getAttribute("data-pzzeit"); if(m === planZeitModus(p)) return;
    p.zeitModus = m;
    if(m === "alle") planZeitAnwenden(p, planZeitWerte(p)); else { p.updatedAt = Date.now(); save(); }
    neu();
  }); });
  var zk = k.querySelector(".zk");
  if(zk) zeitKastenBinden(zk, function(w){ planZeitAnwenden(p, w); neu(); });
  bindToggle("pa-voice", function(v){ state.db.settings.voice = v; save(); });
}
function planKopfKarteBinden(p, ids, neu){
  var br = app.querySelector("#pk-br");
  if(br) br.addEventListener("change", function(){ p.blockRest = parseInt(br.value) || 0; p.updatedAt = Date.now(); save(); neu(); });
}
/* ---------- Workout-Planer: ein BLOC (die Übungen mit Sätzen, Gewicht, Pause) oder mehrere hintereinander, ein „Los geht’s“ ----------
   p.folge = [BLOC-IDs]: weitere BLOCs, die nach diesem kommen. Zwischen zwei BLOCs fragt das Training „Bereit für …?“ (Pause mit Überspringen). */
/* Wie das Training läuft: nach Sätzen (Gewicht × Wiederholungen je Übung eintragen) oder mit Timer; ohne Wahl gilt die Art, mit der der BLOC angelegt wurde */
function planStartArt(p){
  if(p.startArt === "saetze" || p.startArt === "timer") return p.startArt;
  if(p.standard === "saetze" || p.standard === "timer") return p.standard;
  /* ohne Wahl: Übungen mit Gewicht laufen Satz für Satz, reine Körpergewichts-Pläne mit dem Timer */
  return stPlanIds(p).some(function(id){ var ex = findExercise(id); return ex && !studioNurBlock(ex); }) ? "saetze" : "timer";
}
function planFolge(p){ return (Array.isArray(p.folge) ? p.folge : []).map(stPlanFind).filter(function(q){ return q && q !== p; }); }
function planKetteIds(p){   // alle Übungen des BLOCs und der folgenden, jede nur einmal (für Training speichern)
  var out = stPlanIds(p).slice();
  planFolge(p).forEach(function(q){ stPlanIds(q).forEach(function(id){ if(out.indexOf(id) < 0) out.push(id); }); });
  return out;
}
/* Entwurf zum festen BLOC machen (erscheint dann unter BLOCs) */
function planSpeichernStill(p){
  if(!p.entwurf) return;
  delete p.entwurf; p.updatedAt = Date.now(); save();
}
function planKopie(p){
  var q = JSON.parse(JSON.stringify(p));
  q.id = uid(); q.name = t("planKopieName", { n:p.name }); q.updatedAt = Date.now(); delete q.entwurf; delete q.fromWo; delete q.parent; q.folge = [];
  stPlaene().push(q); save();
  return q;
}
/* Test 10, V2: BLOC löschen sagt, wo er verwendet wird, und nimmt ihn dort heraus (TrainingsBLOCs, folgende BLOCs, offene Einzeltermine) */
function planVerwendung(id){ return programmListe().filter(function(q){ return (q.items || []).indexOf("plan:"+id) > -1; }); }
/* Test 30, 10: „Mit Timer“ legt eine Kopie des BLOCs unter myWorkouts an (planMw). Mit dem BLOC geht auch sie, samt offenen Terminen, Favorit und Platz im Trainingsplan;
   erledigte Termine behalten ihren Namen. weg(fromPlan) = true: diese Kopien entfernen. Gespeichert wird beim Aufrufer. */
function planKopienWeg(weg){
  var my = (state.db.myWorkouts || []).filter(function(m){ return m && m.fromPlan && weg(m.fromPlan, m); }); if(!my.length) return 0;
  var ist = {}, s = state.db.settings; my.forEach(function(m){ ist[m.id] = m; });
  function termin(e){ return e.art === "workout" && ist[e.ref]; }
  var offen = kalListe().filter(function(e){ return termin(e) && !kalErledigt(e); }).map(function(e){ return e.id; });
  kalListe().forEach(function(e){ if(termin(e) && offen.indexOf(e.id) < 0 && !e.name) e.name = ist[e.ref].name; });
  if(offen.length) s.kalender = { e:kalListe().filter(function(e){ return offen.indexOf(e.id) < 0; }) };
  if(Array.isArray(s.favs)) s.favs = s.favs.filter(function(k){ return !(String(k).indexOf("my:") === 0 && ist[k.slice(3)]); });
  programmListe().forEach(function(q){
    var n = (q.items || []).length; if(!n) return;
    q.items = q.items.filter(function(x){ return !(String(x).indexOf("my:") === 0 && ist[x.slice(3)]); });
    if(q.items.length !== n){ q.pos = 0; q.updatedAt = Date.now(); if(!q.items.length) programmAusKalender(q); }
  });
  state.db.myWorkouts = state.db.myWorkouts.filter(function(m){ return !(m && ist[m.id]); });
  return my.length;
}
/* Einmalig beim Start: Kopien gelöschter BLOCs aufräumen - nur, wenn kein Termin, Favorit oder Trainingsplan an ihnen hängt */
function planKopienAufraeumen(){
  var s = state.db.settings; if(s.kopienAuf) return 0;
  var n = planKopienWeg(function(pid, m){
    return !stPlanFind(pid) && !kalListe().some(function(e){ return e.art === "workout" && e.ref === m.id; }) && (s.favs || []).indexOf("my:"+m.id) < 0 &&
      !programmListe().some(function(q){ return (q.items || []).indexOf("my:"+m.id) > -1; }) && !(s.timerLauf && s.timerLauf.id === m.id);
  });
  s.kopienAuf = 1; save();
  return n;
}
function planLoeschenFrage(pl, fertig){
  var v = planVerwendung(pl.id), wo = v.map(function(q){ return q.name; }).join(", ");
  // Test 15, D: Termine dieses BLOCs nennen; offene (auch vergangene) gehen mit, erledigte bleiben mit dem alten Namen
  var kopien = (state.db.myWorkouts || []).filter(function(m){ return m && m.fromPlan === pl.id; }).map(function(m){ return m.id; });   // Test 30, 10: auch die Termine der Timer-Kopie
  function terminOffen(e){ return (e.art === "plan" && e.ref === pl.id || e.art === "workout" && kopien.indexOf(e.ref) > -1) && !e.prog && !kalErledigt(e); }
  var nT = kalListe().filter(terminOffen).length;
  /* Test 27, G2: bleibt in einem Plan-Tag danach nur Aufwärmen/Dehnen übrig, ist das kein Training mehr – der Tag geht samt seinen offenen Terminen mit (und die Frage sagt das) */
  var heute = kalTagKey(Date.now());
  function tagLeer(q){ var rest = q.items.filter(function(x){ return x !== "plan:"+pl.id; }); return rest.every(function(x){ return progTeilNeben(x); }); }
  function tagTermine(q){ return kalListe().filter(function(e){ return e.prog && e.prog.id === q.id && e.tag >= heute && e.erledigt !== true; }).length; }
  var tageWeg = v.filter(tagLeer), tagText = tageWeg.map(function(q){ var n = tagTermine(q); return t(n === 1 ? "planDelTagWeg1" : "planDelTagWeg", { t:q.name, n:n }); }).join(" ");
  confirmSheet(t("planDelQ"), "„"+pl.name+"“ – "+(v.length ? t("planDelNutzung", { n:wo })+" " : "")+(tagText ? tagText+" " : "")+(nT ? t(nT === 1 ? "planDelTermin1" : "planDelTermine", { n:nT })+" " : "")+t("cantUndo"), t("del"), function(){
    v.forEach(function(q){ q.items = q.items.filter(function(x){ return x !== "plan:"+pl.id; }); q.pos = 0; q.updatedAt = Date.now(); if(!q.items.length) programmAusKalender(q); });
    tageWeg.forEach(function(q){
      programmAusKalender(q);
      state.db.settings.programme = programmListe().filter(function(x){ return x.id !== q.id; });
      state.db.settings.favs = (state.db.settings.favs || []).filter(function(k){ return k !== "prog:"+q.id; });
    });
    stPlaene().forEach(function(q){ if(Array.isArray(q.folge)) q.folge = q.folge.filter(function(x){ return x !== pl.id; }); });
    var weg = kalListe().filter(terminOffen).map(function(e){ return e.id; });
    kalListe().forEach(function(e){ if(e.art === "plan" && e.ref === pl.id && weg.indexOf(e.id) < 0 && !e.name) e.name = pl.name; });
    state.db.settings.kalender = { e:kalListe().filter(function(e){ return weg.indexOf(e.id) < 0; }) };
    state.db.settings.stPlaene = stPlaene().filter(function(x){ return x.id !== pl.id; });
    planKopienWeg(function(pid){ return pid === pl.id; });
    save(); fertig();
    showToast(t("deletedToast", { n:pl.name }));
  });
}
/* Neue Reihenfolge der angezeigten Übungen speichern. p.ids hält die Originale („Rücksicht auf“ zeigt ggf. einen Ersatz); weggefallene bleiben am Ende */
function planReiheSetzen(p, neu){
  var orig = {}, ids = [];
  stPlanSchonItems(p).forEach(function(it){ if(!it.schonWeg) orig[it.ex] = it.schonStatt || it.ex; });
  neu.forEach(function(id){ var o = orig[id] || id; if(ids.indexOf(o) < 0) ids.push(o); });
  stPlanIdsRoh(p).forEach(function(id){ if(ids.indexOf(id) < 0) ids.push(id); });
  p.ids = ids; p.updatedAt = Date.now(); save();
}
/* Reihenfolge ändern (Kevin 19.12.): Kopf einer Übung lange drücken und ziehen; ein Supersatz oder Zirkel wandert als Ganzes */
function planZiehenBinden(root, p, neu){
  function einheiten(){ return Array.prototype.slice.call(root.querySelectorAll(".pz-block, .pz-zeile:not(.pz-imblock):not(.pz-weg)")); }
  einheiten().forEach(function(el){
    el.querySelectorAll(".pz-kopf").forEach(function(kopf){
      var tm = 0, zieht = false, x0 = 0, y0 = 0, s0 = 0, y = 0, raf = 0, ziel = -1, andere = [], sc = document.scrollingElement;
      function stop(){ if(tm){ clearTimeout(tm); tm = 0; } }
      function marken(){ andere.forEach(function(a, k){ a.classList.toggle("pz-davor", k === ziel); a.classList.toggle("pz-danach", ziel === andere.length && k === andere.length - 1); }); }
      function lauf(){
        if(!zieht) return;
        if(y < 110) sc.scrollTop -= 9; else if(y > window.innerHeight - 130) sc.scrollTop += 9;
        el.style.transform = "translateY("+(y - y0 + sc.scrollTop - s0)+"px)";
        ziel = 0; andere.forEach(function(a){ var r = a.getBoundingClientRect(); if(y > r.top + r.height/2) ziel++; });
        marken();
        raf = requestAnimationFrame(lauf);
      }
      function bewegen(e){
        y = e.clientY;
        if(tm && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 10) stop();   // wischt der Finger vorher, scrollt die Seite wie gewohnt
      }
      function ende(e){
        stop();
        document.removeEventListener("pointermove", bewegen); document.removeEventListener("pointerup", ende); document.removeEventListener("pointercancel", ende);
        if(!zieht) return;
        zieht = false; cancelAnimationFrame(raf); langDruckSperre = Date.now() + 500;
        var alle = einheiten(), von = alle.indexOf(el);
        el.classList.remove("pz-zieht"); el.style.transform = ""; var nach = ziel; ziel = -1; marken();
        if(e.type === "pointercancel" || nach < 0 || nach === von) return;
        var reihe = andere.slice(); reihe.splice(nach, 0, el);
        var ids = [];
        reihe.forEach(function(u){
          if(u.hasAttribute("data-pz")) ids.push(u.getAttribute("data-pz"));
          else u.querySelectorAll(".pz-zeile").forEach(function(z){ ids.push(z.getAttribute("data-pz")); });
        });
        planReiheSetzen(p, ids); neu();
      }
      kopf.addEventListener("pointerdown", function(e){
        if((e.pointerType === "mouse" && e.button !== 0) || e.target.closest("button") || einheiten().length < 2) return;
        x0 = e.clientX; y0 = y = e.clientY; stop();
        document.addEventListener("pointermove", bewegen); document.addEventListener("pointerup", ende); document.addEventListener("pointercancel", ende);
        tm = setTimeout(function(){
          tm = 0; zieht = true; s0 = sc.scrollTop; langDruckSperre = Date.now() + 700;
          andere = einheiten().filter(function(u){ return u !== el; });
          el.classList.add("pz-zieht"); vibrate(15); raf = requestAnimationFrame(lauf);
        }, 450);
      });
      kopf.addEventListener("touchmove", function(e){ if(zieht) e.preventDefault(); }, { passive:false });
      kopf.addEventListener("contextmenu", function(e){ e.preventDefault(); });
    });
  });
}
/* „Dein Ablauf“ im Plan-Bau (Kevin 19.12.): Kachel lange drücken und seitlich ziehen */
function planStreifenZiehen(streifen, p, neu){
  Array.prototype.forEach.call(streifen.querySelectorAll(".wb-mini"), function(el){
    var tm = 0, zieht = false, x0 = 0, y0 = 0, s0 = 0, x = 0, raf = 0, ziel = -1, andere = [];
    function stop(){ if(tm){ clearTimeout(tm); tm = 0; } }
    function zielen(){ ziel = 0; andere.forEach(function(a){ var q = a.getBoundingClientRect(); if(x > q.left + q.width/2) ziel++; }); }
    function marken(){ andere.forEach(function(a, k){ a.classList.toggle("wb-davor", k === ziel); a.classList.toggle("wb-danach", ziel === andere.length && k === andere.length - 1); }); }
    function lauf(){
      if(!zieht) return;
      var r = streifen.getBoundingClientRect();
      if(x < r.left + 40) streifen.scrollLeft -= 7; else if(x > r.right - 40) streifen.scrollLeft += 7;
      el.style.transform = "translateX("+(x - x0 + streifen.scrollLeft - s0)+"px) scale(1.06)";
      zielen();
      marken();
      raf = requestAnimationFrame(lauf);
    }
    function bewegen(e){
      x = e.clientX;
      if(tm && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 10) stop();   // wischt der Finger vorher, rollt der Streifen wie gewohnt
    }
    function ende(e){
      stop();
      document.removeEventListener("pointermove", bewegen); document.removeEventListener("pointerup", ende); document.removeEventListener("pointercancel", ende);
      if(!zieht) return;
      zieht = false; cancelAnimationFrame(raf); langDruckSperre = Date.now() + 500;
      var alle = Array.prototype.slice.call(streifen.querySelectorAll(".wb-mini")), von = alle.indexOf(el);
      x = e.clientX; zielen(); var nach = ziel;   // Ziel aus der Loslass-Stelle, auch wenn noch kein Bild gezeichnet war
      el.classList.remove("wb-zieht"); el.style.transform = ""; ziel = -1; marken();
      if(e.type === "pointercancel" || nach < 0 || nach === von) return;
      var reihe = andere.slice(); reihe.splice(nach, 0, el);
      var ids = stPlanIds(p), links = streifen.scrollLeft;
      planReiheSetzen(p, reihe.map(function(k){ return ids[+k.getAttribute("data-plansel")]; }));
      stPlanSel = -1; neu();
      var s2 = app.querySelector("#plan-sticky .wb-streifen"); if(s2) s2.scrollLeft = links;
    }
    el.addEventListener("pointerdown", function(e){
      if((e.pointerType === "mouse" && e.button !== 0) || streifen.querySelectorAll(".wb-mini").length < 2) return;
      x0 = x = e.clientX; y0 = e.clientY; stop();
      document.addEventListener("pointermove", bewegen); document.addEventListener("pointerup", ende); document.addEventListener("pointercancel", ende);
      tm = setTimeout(function(){
        tm = 0; zieht = true; s0 = streifen.scrollLeft; langDruckSperre = Date.now() + 700;
        andere = Array.prototype.filter.call(streifen.querySelectorAll(".wb-mini"), function(k){ return k !== el; });
        el.classList.add("wb-zieht"); vibrate(15); raf = requestAnimationFrame(lauf);
      }, 450);
    });
    el.addEventListener("touchmove", function(e){ if(zieht) e.preventDefault(); }, { passive:false });
    el.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  });
}
function planSaetzeSumme(ids){
  return ids.reduce(function(a, id){ return findExercise(id) ? a + studioZiel(id).saetze : a; }, 0);
}
function planSummeText(ids){
  return planAnzahl(ids.length)+(ids.length ? " · "+satzName(planSaetzeSumme(ids)) : "");
}
/* fn() läuft nach jeder Änderung (Summe oben nachführen); gespeichert wird sofort. neuZeichnen: Seite neu aufbauen (nach dem Umschalten Satz ↔ Timer) */
function planZeilenBinden(root, fn, neuZeichnen, p){
  if(p && neuZeichnen) planZiehenBinden(root, p, neuZeichnen);
  if(p) root.querySelectorAll("[data-pzlink]").forEach(function(b){   // zwei Übungen zu Supersatz oder Zirkel verbinden bzw. wieder trennen
    b.addEventListener("click", function(){ planVerbinden(p, +b.getAttribute("data-pzlink")); if(neuZeichnen) neuZeichnen(); });
  });
  root.querySelectorAll(".pz-zeile").forEach(function(zeile){
    var id = zeile.getAttribute("data-pz");
    function tippNein(){ var m = studioTippAblehnen(id); if(m === "tippBehaltenOk") showToast(t(m)); if(neuZeichnen) neuZeichnen(); }
    function tippJa(){   // Vorschlag übernehmen: Arbeitsgewicht (bzw. Wiederholungsziel) wird gesetzt
      var tp = p ? planTipps(p)[id] : null; if(!tp) return;
      if(tp.naechste) planVarianteTauschen(p, id, tp.naechste, tp.art === "variante", tp.art === "stufeZurueck");   // nächste Stufe: Übung im BLOC tauschen
      studioTippUebernehmen(id, tp); if(neuZeichnen) neuZeichnen();
    }
    var klappe = zeile.querySelector("[data-pzklappe]");
    if(klappe) klappe.addEventListener("click", function(){
      var k = p.id+"|"+id; if(pzOffen[k]) delete pzOffen[k]; else pzOffen[k] = true;
      if(neuZeichnen) neuZeichnen();
    });
    var nein = zeile.querySelector("[data-pznein]");
    if(nein) nein.addEventListener("click", function(ev){ ev.stopPropagation(); tippNein(); });
    var up = zeile.querySelector("[data-pzup]");
    if(up) up.addEventListener("click", function(ev){ ev.stopPropagation(); tippJa(); });
    zeile.querySelectorAll("[data-pztippinfo]").forEach(function(b){ b.addEventListener("click", function(ev){
      ev.stopPropagation();
      var tp = p ? planTipps(p)[id] : null; if(tp) satzTippSheet(id, tp, tippJa, tippNein);
    }); });
    function eintrag(){ return studioSchreib(id); }
    function setzen(feld, v){
      var en = eintrag(); if(["saetze", "wdh", "kg", "work", "n"].indexOf(feld) > -1) en.manuell = Date.now();   // von Hand angepasst: gilt wieder, spätere Auto-Anhebung wertet nur neuere Einheiten aus
      if(feld === "saetze" || feld === "wdh"){ en.ziel = en.ziel || {}; en.ziel[feld] = v; }
      else if(feld === "kg") en.kg = v;
      else if(feld === "pause"){ en.pause = v; if(en.timer) delete en.timer.rest; }   // die Pause des Timers folgt der Pause der Übung
      else {   // Runden, Arbeit, Pause des Timers: nur was gesetzt wurde, der Rest folgt weiter den Voreinstellungen
        var alt = en.timer || {};
        en.timer = {};
        ["reps", "work", "rest", "n", "np"].forEach(function(k){ if(alt[k] != null) en.timer[k] = alt[k]; });
        en.timer[feld] = v;
      }
      if(feld === "saetze"){   // die Runden eines Blocks sind für alle seine Übungen gleich
        var bid = zeile.getAttribute("data-pzblk");
        if(bid) root.querySelectorAll('.pz-zeile[data-pzblk="'+bid+'"]').forEach(function(z2){
          var id2 = z2.getAttribute("data-pz");
          if(id2 === id) return;
          var e2 = studioSchreib(id2);
          e2.ziel = e2.ziel || {}; e2.ziel.saetze = v; e2.manuell = Date.now(); studioSpiegeln(id2);
          var inp = z2.querySelector('[data-feld="saetze"] input'), zk2 = z2.querySelector(".zk"); if(inp) inp.value = studioKg(v);
          if(zk2){ zk2.querySelector("[data-zksumme]").textContent = zeitSummeText(zeitKastenLesen(zk2), zk2.hasAttribute("data-zkseite")); }
        });
      }
      studioSpiegeln(id); if(feld === "kg") studioStandard(id);
      save();
      fn();
    }
    var zk = zeile.querySelector(".zk");   // Zeit-Übung: nur gespeichert, was sich geändert hat
    if(zk) (function(){
      var vor = zeitKastenLesen(zk);
      zeitKastenBinden(zk, function(w){ [["n", "n"], ["work", "work"], ["np", "np"], ["reps", "saetze"], ["rest", "pause"]].forEach(function(f){ if(w[f[0]] !== vor[f[0]]) setzen(f[1], w[f[0]]); }); vor = w; });
    })();
    zeile.querySelectorAll("[data-pzeinheit]").forEach(function(b){   // je Übung: Wiederholungen oder Zeit (mit Sätzen)
      b.addEventListener("click", function(){
        var u = b.getAttribute("data-pzeinheit") === "zeit" ? "zeit" : "wdh";
        if(studioEinheit(id) === u) return;
        einheitSetzen(id, u);
        if(neuZeichnen) neuZeichnen();
      });
    });
    zeile.querySelectorAll("[data-pzmodus]").forEach(function(b){   // je Übung: Satz für Satz oder mit Timer
      b.addEventListener("click", function(){
        var m = b.getAttribute("data-pzmodus") === "timer" ? "timer" : "saetze";
        if(studioModus(id) === m) return;
        studioModusSetzen(id, m);
        if(neuZeichnen) neuZeichnen();
      });
    });
    var start = zeile.querySelector("[data-pzstart]");   // nur diese Übung mit dem Timer starten
    if(start) start.addEventListener("click", function(){ go("#playst/"+id); });
    zeile.querySelectorAll(".pz-step").forEach(function(st){
      var feld = st.getAttribute("data-feld"), input = st.querySelector("input");
      var min = parseFloat(st.getAttribute("data-min")), max = parseFloat(st.getAttribute("data-max")), sch = parseFloat(st.getAttribute("data-schritt"));
      function wert(){ var x = parseFloat(String(input.value).replace(",", ".")); return isFinite(x) ? x : min; }
      function los(v){
        v = Math.min(max, Math.max(min, v)); v = feld === "kg" ? Math.round(v*100)/100 : Math.round(v);   // Test 30, 13: nur das Gewicht hat Nachkommastellen
        input.value = studioKg(v);
        setzen(feld, v);
      }
      st.querySelector("[data-dec]").addEventListener("click", function(){ los(wert() - sch); });
      st.querySelector("[data-inc]").addEventListener("click", function(){ los(wert() + sch); });
      input.addEventListener("change", function(){ los(wert()); });
      input.addEventListener("focus", function(){ input.select(); });
    });
  });
}
/* Plan als Workout mit Timer: Air- und Studio-Übungen laufen hintereinander (Studio-Übungen mit ihren Satz- und Pausenwerten);
   eine Kopie unter Meine, die beim erneuten Starten aktualisiert wird. Öffnet das Deckblatt mit „Los geht’s“ (auch aus dem Kalender) */
/* Der BLOC (mit allen folgenden) als Workout für den Training-Bereich: Übungen nacheinander, je Satz Gewicht und Wiederholungen eintragen (mitGewicht);
   eine Kopie unter Meine, die beim erneuten Starten aktualisiert wird. direkt: gleich ins Training (ohne Deckblatt); sonst das Deckblatt (aus dem Kalender) */
function planMitItems(p){
  var items = planTimerItems(p);
  planFolge(p).forEach(function(q){
    var l = planTimerItems(q);
    if(l.length){ l[0].bloc = q.name; items = items.concat(l); }
  });
  return items;
}
function planMw(p){
  var alt = stPlanAktiv, items; stPlanAktiv = p.id;   // die Werte dieses BLOCs, auch beim Start aus dem Kalender
  try{ items = planMitItems(p); } finally { stPlanAktiv = alt; }
  var mw = (state.db.myWorkouts || []).filter(function(x){ return x.fromPlan === p.id; })[0];
  var br = p.blockRest != null ? p.blockRest : 60;   // Pause zwischen den Übungen
  if(mw){ mw.name = p.name; mw.items = items; mw.blockRest = br; mw.updatedAt = Date.now(); save(); }
  else { mw = createMyFromDraft({ name:p.name, mode:"individual", reps:6, work:30, rest:10, blockRest:br, items:items }); mw.fromPlan = p.id; save(); }
  return mw;
}
/* Test 25b, N2: einen BLOC starten (Kalender, Trainingsplan). Lässt die Rücksicht keine Übung übrig, kommt der Hinweis und die BLOC-Seite statt nichts */
/* Kevin 30.12.: ein Training mit Sätzen beginnt mit einem Dong (das Timer-Training hat seine eigenen Töne) */
function satzStartTon(){ try{ phaseBeep("dong"); }catch(e){} }
function planStartenOderHinweis(pl){
  if(!pl || !stPlanIdsRoh(pl).length) return false;
  if(!stPlanIds(pl).length){ showToast(t("rsAllesWeg")); go("#studioplan/"+pl.id); return true; }
  if(planStartArt(pl) === "timer") planAlsWorkout(pl, true); else { satzStartTon(); go("#satz/"+pl.id+"/0"); }
  return true;
}
function planAlsWorkout(p, direkt){
  var mw = planMw(p);
  coverDraft = null;
  go((direkt ? "#playmy/" : "#cover/my/")+mw.id);
}
function renderStudioPlan(){
  var p = stPlanAktiv && stPlanFind(stPlanAktiv);
  if(!p){ stPlanAktiv = null; stPlanBauen = false; return renderKatalog(); }
  var ids = stPlanIds(p), pos = {}, html;
  ids.forEach(function(id, i){ pos[id] = [i+1]; });
  var planKachelVoll = null;
  var hw = stPlanBauen ? hinweise("planbau", ["planTippen"]) : hinweise("planzeilen", ["planZeilenHint"]);
  html = topbar(p.name, { back:"#katalog", right:hw.knopf+(stPlanBauen ? lupeHTML("pl", stPlanQuery) : "") });
  if(stPlanBauen){
    /* Plan-Bau auf dem Katalog: dieselben Bereiche und Filter wie unter Übungen (Air und Studio gemeinsam), zugeklappt mit „n gewählt“;
       oben die Körperkarte des Plans (viel, am Rande, Lücken), damit man beim Antippen sieht, was noch fehlt */
    var gruppen = katalogGruppen(), da = katGruppeIds(gruppen), gueltig = {};
    gruppen.forEach(function(g){ gueltig[g.id] = true; });
    var s = state.db.settings; studioFilterAlt();
    var fGr = selArr(s.stGruppen).filter(function(id){ return gueltig[id]; });
    var fTrain = studioTrainWahl(), fAusr = studioAusrWahl(), fSchw = studioSchwWahl();
    var zonen = kkNorm(s.stZonen), filterAn = !!(fGr.length || fTrain.length || fAusr.length || fSchw.length || zonen.length);
    // Trainingsart, Ausrüstung und Muskel stehen im Filter (leer = alles)
    function artOk(id){ var ex = findExercise(id); return !!ex && studioFilterOk(id, fTrain, fAusr, fSchw) && (!zonen.length || zonePasst(ex, zonen)); }
    var rest = ids.filter(function(id){ return !da[id]; });   // Übungen im Plan, die in keinem Bereich stehen (z. B. ausgeblendete)
    html += bauNrHTML(1, t("name"))+'<div class="card"><label for="plan-name">'+t("name")+'</label><input type="text" id="plan-name" value="'+esc(p.name)+'" maxlength="60">'+
      (ids.length ? kkKopfHTML(ids) : '')+'</div>'+
      bauNrHTML(2, t("bauTrainFrage"))+tippZeileHTML("info", "tippInfo")+hw.z(0, "page-hint")+
      studioFilterHTML(gruppen, fGr, fTrain, fAusr, studioAnzahl(gruppen, fGr, artOk), zonen, { nrVor:"2." });
    /* Punkt 3 steht über Suche und Übungen und bleibt beim Wählen oben: die gewählten Übungen in ihrer Reihenfolge; antippen wählt eine aus, dann verschieben ◀ ▶ sie und ✕ nimmt sie heraus */
    html +=
      '<div class="plan-sticky plan-ablauf" id="plan-sticky"><div class="plan-sticky-kopf"><b>'+bauNrKopf(3, t("wbAblauf"))+'</b><span>'+esc(ids.length ? planAnzahl(ids.length) : t("planNochLeer"))+'</span></div>'+
        (ids.length ? '<div class="wb-streifen">'+ids.map(function(id, i){
          var ex = findExercise(id);
          return ex ? '<button type="button" class="wb-mini'+(stPlanSel === i ? ' sel' : '')+'" data-plansel="'+i+'" style="--cat:'+studioFarbe(ex)+'" aria-pressed="'+(stPlanSel === i)+'" aria-label="'+esc((i+1)+". "+tplText(ex.name)+", "+satzZiel(id))+'">'+
            (ILLU[id] ? illuStillHTML(id, "wb-mini-illu") : (ex.custom ? '<span class="ex-symbol mini">'+exSymbol(ex)+'</span>' : ''))+'<span class="wb-mini-nr">'+(i+1)+'</span><span class="wb-mini-name">'+esc(tplText(ex.name))+'</span>'+(zielGesetzt(id) ? '<span class="wb-mini-sub">'+esc(satzKurz(id))+'</span>' : '')+'</button>' : "";
        }).join("")+'</div>'+
          (stPlanSel > -1 && stPlanSel < ids.length ? '<div class="plan-ctrl"><button type="button" data-planmv="-1" aria-label="'+esc(t("moveLeft"))+'"'+(stPlanSel === 0 ? ' disabled' : '')+'>&#9664;</button>'+
            '<button type="button" class="del" data-plandelsel>'+ICON_TRASH+' '+esc(t("planRaus"))+'</button>'+
            '<button type="button" data-planmv="1" aria-label="'+esc(t("moveRight"))+'"'+(stPlanSel === ids.length-1 ? ' disabled' : '')+'>&#9654;</button></div>' : '') : '')+'</div>'+suchFeldHTML(stPlanQuery, "pl", t("stSearch"), true);
    if(rest.length) gruppen = gruppen.concat([{ id:"rest", name:t("planSonst"), ids:rest, immer:true }]);
    function planKachel(id, kurz){
      var ex = findExercise(id);
      // Angaben wie bei Übungen: letzter Satz bzw. Zeit unter dem Namen
      if(kurz && ex) return uebKachel({ kurz:true, bild:id, name:tplText(ex.name), attr:'data-planex="'+id+'"', q:exSearchText(ex), cat:studioFarbe(ex), nr:pos[id] || [] });
      return ex ? uebKachel({ bild:id, name:tplText(ex.name), attr:'data-planex="'+id+'"', q:exSearchText(ex), cat:studioFarbe(ex), nr:pos[id] || [], innen:schonKachelHTML(ex)+exFavBtn(id),
        unter:studioUnter(id) }) : "";
    }
    planKachelVoll = planKachel;
    /* Rubrik „Freies Training“ (Kevin 31.12.): die Übungen mit Stern stehen als erster Bereich da und zusätzlich bei ihrem Muskel */
    var favs = freiIds().filter(function(id){ return da[id] && (!fGr.length || fGr.indexOf(da[id]) > -1) && artOk(id); });
    if(favs.length){
      var favAuf = katOffenStd("pl-fav", false), favGew = favs.filter(function(id){ return pos[id]; }).length;
      html += katZeileHTML("pl-fav", ICON_STAR, t("trFrei"), favs.length, '<div class="fig-grid">'+favs.map(function(id){ return planKachel(id, !favAuf); }).join("")+'</div>', favAuf,
        (favGew ? '<span class="kat-n">'+esc(t("katGewaehlt", { n:favGew }))+'</span>' : ''));
    }
    gruppen.forEach(function(g){
      if(!g.immer && fGr.length && fGr.indexOf(g.id) < 0) return;
      var gids = g.immer ? g.ids : g.ids.filter(artOk);
      if(!gids.length) return;
      var gewaehlt = gids.filter(function(id){ return pos[id]; }).length;
      html += katZeileHTML("pl-"+g.id, katIcon(g.id), g.name, gids.length,
        '<div class="fig-grid">'+gids.map(function(id){ return planKachel(id, !katOffenStd("pl-"+g.id, !!g.immer)); }).join("")+'</div>', katOffenStd("pl-"+g.id, !!g.immer),
        (gewaehlt ? '<span class="kat-n">'+esc(t("katGewaehlt", { n:gewaehlt }))+'</span>' : '')+katSkillI(g.id),
        gids.every(function(id){ return exIstStudio(findExercise(id)); }));
    });
    html += '<div class="empty" data-noresult style="display:none;padding:30px 20px;">'+esc(t("stNone"))+'</div>'+
      (p.entwurf ? '' : '<button type="button" class="btn btn-danger" data-plandel style="margin-top:18px;">'+ICON_TRASH+' '+t("planDel")+'</button>')+
      '<div style="height:96px"></div>'+
      '<div class="wb-leiste"><div class="wb-leiste-in"><span><b>'+esc(planAnzahl(ids.length))+'</b></span>'+
      // neuer Plan: erst „Weiter“ zu Sätzen, Gewichten und Zeiten (Plan-Seite), gespeichert wird dort mit „Plan speichern“; bestehender Plan: „Fertig“
      '<span class="wb-knoepfe"><button type="button" class="btn btn-primary" data-plandone'+(p.entwurf && !ids.length ? ' disabled' : '')+'>'+(p.entwurf ? esc(t("planWeiter"))+' ›' : ICON_SAVE+' '+t("planDone"))+'</button></span></div></div>';
  } else {
    // Plan = Programm: je Übung Sätze, Wiederholungen, Gewicht und Pause gleich hier einstellen; das letzte Mal steht darunter
    html += '<div class="plan-kopf"><b id="plan-summe">'+esc(schonKopfText(p, ids))+'</b><span class="plan-kopf-re">'+favBtn("plan:"+p.id)+'<button type="button" class="ghost plan-edit" data-planedit>'+svgIcon(ICON_EDIT)+' '+t("planEdit")+'</button></span></div>'+
      (ids.length ? hw.z(0, "page-hint") : '')+
      (ids.length ? '<div class="seg-row pz-art" role="group" aria-label="'+esc(t("planArtFrage"))+'">'+
          ['saetze', 'timer'].map(function(m){ var an = planStartArt(p) === m; return '<button type="button" data-planart="'+m+'" class="'+(an ? 'active' : '')+'" aria-pressed="'+an+'">'+(m === 'timer' ? ICON_PLAY+' ' : '')+esc(t(m === 'timer' ? 'stModusTimer' : 'planArtWdh'))+'</button>'; }).join("")+'</div>'+
        '' : '')+
      (ids.length && planStartArt(p) === "timer" ? planKopfKarteHTML(p, ids) : '')+   // Test 30, 18: wirkt nur mit Timer
      (ids.length && planStartArt(p) === "timer" ? planZeitKarteHTML(p) : '')+
      (ids.length ? auswertungHTML(ids, { chip:planBalanceChipHTML(p, ids), hinweis:planBalanceHTML(p, ids) }) : '')+   // Seite 2: eingeklappt, der Druck-Zug-Hinweis steht darin
      (ids.length ? '<div class="pz-liste">'+planListeHTML(p)+'</div>' : stPlanIdsRoh(p).length ? '<p class="cover-rsleer">'+esc(t("rsAllesWeg"))+'</p>' : '<div class="fav-empty">'+esc(t("planEmpty"))+'</div>')+   // Test 25b, N2: gewählt, aber ganz weggeschont
      // dynamische Leiste: links „Plan speichern“ (beim gespeicherten BLOC „Training speichern“), rechts immer „LOS GEHTS!“
      (ids.length ? '<div class="wb-leiste tr-leiste"><div class="wb-leiste-in">'+
        (p.entwurf ? '<button type="button" class="btn btn-secondary" data-plansave>'+ICON_SAVE+' '+esc(t("planSpeichern"))+'</button>'
          : einheitHeute(p) || einheitAnhaengen(p) || trainingHeute(ids).ex.some(function(x){ return x.s && x.s.length; }) ? '<button type="button" class="btn btn-secondary" data-trsave>✓ '+esc(t(einheitHeute(p) || einheitAnhaengen(p) ? "trAktual" : "trSpeichern"))+'</button>' : '')+   // Test 30, 19: erst ab dem ersten Satz
        '<span class="wb-knoepfe"><button type="button" class="btn btn-primary" data-planlos>'+ICON_PLAY+' '+esc(t("letsGoBig"))+'</button></span></div></div>'
        : p.entwurf && stPlanIdsRoh(p).length ? '<div class="wb-leiste tr-leiste"><div class="wb-leiste-in"><button type="button" class="btn btn-secondary" data-plansave>'+ICON_SAVE+' '+esc(t("planSpeichern"))+'</button></div></div>' : '')+   // Test 25b, N2: speichern geht auch, wenn gerade alles weggeschont ist
      '<div style="height:'+(ids.length ? 96 : 40)+'px"></div>';
  }
  app.innerHTML = html;
  // Zurück führt zur Liste unter „Meine“, nicht aus dem Katalog heraus
  var zur = app.querySelector("[data-back]");
  if(zur){ zur.removeAttribute("data-back"); zur.addEventListener("click", function(){
    var neuE = !!p.entwurf;
    planVerlassen(p, function(){ var hk = stPlanHerkunft || (typeof programmKontextFuer === 'function' && programmKontextFuer('plan:'+p.id) ? '#koerper' : null); if(hk && (!stPlanBauen || (neuE && stPlanHerkunft))){ stPlanHerkunft = null; stPlanAktiv = null; stPlanBauen = false; goBack(hk); return; } stPlanAktiv = p.parent && stPlanFind(p.parent) ? p.parent : null; stPlanBauen = false; stPlanQuery = ""; katListeZeigen(); });   // ein neuer, nicht gespeicherter Plan fragt nach; ein weiterer BLOC führt zurück zum Workout-Planer
  }); }
  bindCommon();
  function neu(){ var y = window.scrollY; renderKatalog(); window.scrollTo(0, y); }
  function an(sel, fn){ var el = app.querySelector(sel); if(el) el.addEventListener("click", fn); }
  an("[data-planedit]", function(){ stPlanBauen = true; stPlanSel = -1; stPlanQuery = ""; renderKatalog(); window.scrollTo(0, 0); });
  if(!stPlanBauen && ids.length && !p.entwurf) trainingLeisteBinden({ plan:p, ids:ids }, neu);
  if(!stPlanBauen && ids.length){ planKopfKarteBinden(p, ids, neu); planZeitKarteBinden(p, neu); }
  var pba = app.querySelector("[data-pbaus]");
  if(pba) pba.addEventListener("click", function(){ p.balanceAus = true; p.updatedAt = Date.now(); save(); neu(); });
  if(!stPlanBauen) planZeilenBinden(app, function(){   // Summe der Sätze oben nachführen
    var su = app.querySelector("#plan-summe");
    if(su) su.textContent = schonKopfText(p, stPlanIds(p));
  }, neu, p);
  an("[data-plandone]", function(){   // Auswahl fertig: zur Plan-Seite (bei einem neuen Plan noch Entwurf - dort Sätze, Gewichte, Zeiten, dann „Plan speichern“)
    stPlanBauen = false; stPlanSel = -1; stPlanQuery = "";
    if(p.entwurf && planStartArt(p) === "timer" && planZeitModus(p) === "alle") planZeitAnwenden(p, planZeitWerte(p));
    renderKatalog(); window.scrollTo(0, 0);
  });
  an("[data-plansave]", function(){   // erst jetzt steht der neue BLOC unter BLOCs; nur kurzes Rütteln und ein Hinweis, man bleibt auf der Seite
    planSpeichernStill(p);
    vibrate(30);
    var pg = pgNachBau && typeof programmFinde === "function" ? programmFinde(pgNachBau) : null;   // aus einem TrainingsBLOC heraus gebaut: gleich dort hinein
    pgNachBau = null;
    if(pg){ pg.items.push("plan:"+p.id); pg.updatedAt = Date.now(); pgOffenLassen = pg.id; save(); showToast(t("pgNeuBauOk", { n:pg.name })); go("#koerper"); return; }
    showToast(t("blocGespeichert"));
    neu();
  });
  /* Plan als Workout mit Timer: Air- und Studio-Übungen laufen hintereinander (Studio-Übungen mit ihren Satz- und Pausenwerten);
     eine Kopie unter Meine, die beim erneuten Starten aktualisiert wird */
  app.querySelectorAll("[data-planart]").forEach(function(b){ b.addEventListener("click", function(){ p.startArt = b.getAttribute("data-planart"); stPlanIds(p).forEach(function(id){ var en = studioEintragAlle(id); if(en) delete en.einheit; }); if(p.startArt === "timer" && planZeitModus(p) === "alle") planZeitAnwenden(p, planZeitWerte(p)); p.updatedAt = Date.now(); save(); neu(); }); });   // Umschalten setzt alle Übungen auf die Einheit der Art zurück (Satz für Satz = Wiederholungen, Timer = Zeit)
  function planLos(){   // erst die Wahl darüber (nach Sätzen oder mit Timer), dann ein einziges Los geht’s in den passenden Bereich
    if(planStartArt(p) === "timer") planAlsWorkout(p, true);
    else { satzStartTon(); go("#satz/"+p.id+"/0"); }   // nach Sätzen: Glas-Bereich zum Wischen, je Satz Gewicht × Wiederholungen eintragen
  }
  an("[data-planlos]", function(){
    if(p.entwurf){ planSpeichernStill(p); vibrate(30); showToast(t("blocGespeichert")); }   // neuer BLOC: beim Start gleich speichern (Test 5, R3)
    planLos();
  });
  an(".plan-kopf [data-fav]", function(){ toggleFav("plan:"+p.id); neu(); });   // sichtbar nur der Stern; Kopieren, Teilen, Löschen per langem Drücken auf die Zeile
  var pk = app.querySelector(".plan-kopf");
  if(pk && !stPlanBauen) langDruck(pk, function(){
    openActionSheet(p.name, [
      { ico:ICON_EDIT, label:t("umbenennen"), fn:function(){ umbenennenSheet(p.name, function(v){ p.name = v; p.updatedAt = Date.now(); save(); neu(); }); } },
      { ico:ICON_COPY, label:t("actCopy"), fn:function(){ var q = planKopie(p); showToast(t("planKopiert", { n:q.name })); } },
      { ico:P_SHARE, label:t("share"), fn:function(){ planTeilen(p); } },
      { ico:P_TRASH, label:t("del"), danger:true, fn:function(){ var d = app.querySelector("[data-plandel]"); if(d) d.click(); else planLoeschen(); } }
    ]);
  });
  function planLoeschen(){
    planLoeschenFrage(p, function(){ stPlanAktiv = null; stPlanBauen = false; save(); renderKatalog(); window.scrollTo(0, 0); });
  }
  an("[data-plandel]", planLoeschen);
  var nm = app.querySelector("#plan-name");
  if(nm) nm.addEventListener("input", function(){ p.name = nm.value.trim() || t("planDefault", { n:stPlaene().indexOf(p)+1 }); p.updatedAt = Date.now(); save(); });
  kachelKlick(app, "[data-planex]", function(el){
    var id = el.getAttribute("data-planex"), l = stPlanIdsRoh(p), i = l.indexOf(id);
    if(i > -1) l.splice(i, 1); else l.push(id);
    stPlanSel = -1;
    p.ids = l; p.updatedAt = Date.now(); save(); ankerNeuZeichnen("data-planex", id, neu, el);   // die Kachel bleibt, wo sie ist (oben kommen Körperkarte und Plan dazu)
  });
  var streifen = stPlanBauen && app.querySelector("#plan-sticky .wb-streifen");
  if(streifen) planStreifenZiehen(streifen, p, neu);
  // Plan oben: Übung antippen = auswählen, ◀ ▶ verschieben, Papierkorb nimmt sie heraus
  app.querySelectorAll("[data-plansel]").forEach(function(b){
    b.addEventListener("click", function(){ var i = +b.getAttribute("data-plansel"); stPlanSel = stPlanSel === i ? -1 : i; neu(); });
  });
  app.querySelectorAll("[data-planmv]").forEach(function(b){
    b.addEventListener("click", function(){
      var l = stPlanIdsRoh(p), j = stPlanSel + (+b.getAttribute("data-planmv"));
      if(stPlanSel < 0 || j < 0 || j >= l.length) return;
      var x = l.splice(stPlanSel, 1)[0]; l.splice(j, 0, x);
      p.ids = l; p.updatedAt = Date.now(); stPlanSel = j; save(); neu();
    });
  });
  an("[data-plandelsel]", function(){
    var l = stPlanIdsRoh(p);
    if(stPlanSel > -1 && stPlanSel < l.length){ l.splice(stPlanSel, 1); p.ids = l; p.updatedAt = Date.now(); save(); }
    stPlanSel = -1; neu();
  });
  kachelKlick(app, "[data-studio]", function(el){   // im BLOC öffnet der Tipp auf eine Übung den Wisch-Bereich bei dieser Übung (nur beim Auswählen im Plan-Bau bleibt die Übungskarte)
    var sid = el.getAttribute("data-studio");
    if(!stPlanBauen && stPlanIds(p).indexOf(sid) > -1){ satzStartTon(); go("#satz/"+p.id+"/"+satzListe(p).indexOf(sid)); } else go("#studio/"+sid);
  });
  app.querySelectorAll("[data-planex]").forEach(function(el){ var id = el.getAttribute("data-planex"); langDruck(el, function(){ openExInfo(id, false); }); });   // Info nur per Langdruck
  if(stPlanBauen){
    var stPl = app.querySelector("#plan-sticky"), tbPl = app.querySelector(".topbar");   // Dein Ablauf klebt direkt unter der Kopfzeile
    if(stPl && tbPl) stPl.style.top = Math.max(0, Math.round(tbPl.getBoundingClientRect().height) - 2)+"px";
    var sb = state.db.settings, gb = katalogGruppen(), gv = {}, filterB;
    gb.forEach(function(g){ gv[g.id] = true; });
    var fgB = selArr(sb.stGruppen).filter(function(id){ return gv[id]; });
    filterB = !!(fgB.length || studioTrainWahl().length || studioAusrWahl().length || studioSchwWahl().length || kkNorm(sb.stZonen).length);
    studioFilterBinden(fgB, studioTrainWahl(), studioAusrWahl(), kkNorm(sb.stZonen), neu);
    function sternBinden(w){ w.querySelectorAll("[data-exfav]").forEach(function(b){ b.addEventListener("click", function(e){
      e.stopPropagation(); var sid = b.getAttribute("data-exfav"), k = b.closest("[data-planex]");
      exFavTipp(sid, function(){ ankerNeuZeichnen("data-planex", sid, neu, k); });
    }); }); }
    sternBinden(app);
    katBinden(function(){ return stPlanQuery; }, function(el){ return planKachelVoll(el.getAttribute("data-planex")); }, sternBinden);
    var q = app.querySelector("#pl-q");
    if(q){
      var suchen = function(){
        applySearch(app, stPlanQuery);
        katSuche(stPlanQuery, false);
      };
      q.addEventListener("input", function(){ stPlanQuery = q.value; suchen(); });
      if(stPlanQuery) suchen();
    }
  }
}

