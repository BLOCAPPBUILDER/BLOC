"use strict";
/* ============ Bibliothek ============ */
var EXERCISES = EXERCISE_ROWS.map(function(x){
  return { id:x[0], name:{ de:x[1], en:x[2] }, cats:x[3].split(" "), perSide:!!x[6],
           reps: x[6] ? x[4]*2 : x[4], setReps:x[4], workSec:x[5], restSec: x[9]!=null ? x[9] : 10, hint:{ de:x[7], en:x[8] } };
});
var LIB_WORKOUTS = LIB_WORKOUT_ROWS.map(function(x){
  var tm = x[6] ? x[6].split("/").map(Number) : null;   // einheitliche Zeiten, z. B. 3×40 s / 20 s
  return { id:x[0], name:{ de:x[1], en:x[2] }, focus:x[3], exercises:x[4].split(" "), restAfterSec:x[5],
           tm: tm ? { reps:tm[0], work:tm[1], rest:tm[2] } : null };
});
/* Aus dem Katalog genommene Workouts (LIB_WORKOUT_WEG): keine Liste zeigt sie mehr, findLibWorkout kennt sie weiter (Favoriten, Termine, Programme, alte Trainings) */
var LIB_WORKOUTS_WEG = LIB_WORKOUTS.filter(function(lw){ return LIB_WORKOUT_WEG.indexOf(lw.id) > -1; });
LIB_WORKOUTS = LIB_WORKOUTS.filter(function(lw){ return LIB_WORKOUT_WEG.indexOf(lw.id) < 0; });

function tplText(obj){ return obj ? (obj[currentLang()] || obj.de || "") : ""; }
function findExercise(id){
  if(EX_ALIAS[id]) id = EX_ALIAS[id];
  for(var i=0;i<EXERCISES.length;i++) if(EXERCISES[i].id===id) return EXERCISES[i];
  return null;
}
function findLibWorkout(id){
  for(var i=0;i<LIB_WORKOUTS.length;i++) if(LIB_WORKOUTS[i].id===id) return LIB_WORKOUTS[i];
  for(var j=0;j<LIB_WORKOUTS_WEG.length;j++) if(LIB_WORKOUTS_WEG[j].id===id) return LIB_WORKOUTS_WEG[j];
  return null;
}
function catName(id){
  for(var i=0;i<LIB_CATS.length;i++) if(LIB_CATS[i].id===id) return tplText(LIB_CATS[i]);
  return t("catMix");
}
/* Übung als Block in der Form, die Player und Dauerberechnung kennen */
function exBlock(ex){
  return { id:"ex-"+ex.id, ex:ex.id, name:tplText(ex.name), reps:ex.reps, workSec:ex.workSec,
           restSec:ex.restSec, sides:ex.perSide, hint:tplText(ex.hint) };
}
var libBlockCache = {};
function libQuickWorkout(blocks, rest, name, id){
  blocks.forEach(function(b){ libBlockCache[b.id] = b; });
  return { id:id, name:name, items: blocks.map(function(b, i){
    // b.after: eigene Pause nach dieser Übung (z. B. 10 s zwischen Dehnübungen), sonst die gemeinsame
    var nb = blocks[i+1];   // beginnt mit der nächsten Übung ein neuer BLOC (Workout-Planer), steht in der Pause die Frage danach
    return { blockId:b.id, restAfterSec: i < blocks.length-1 ? (b.after != null ? b.after : rest) : 0, nextBloc: nb && nb.bloc ? nb.bloc : "" };
  }) };
}
/* Übungen je Seite brauchen gerade Runden: bei „3 × 40 s“ für alle liefe sonst links, rechts, links. Aufgerundet auf 2 je Seite, wie es dasteht (timingText) */
function seitenGerade(ex, reps){ return ex && ex.perSide && reps % 2 ? reps + 1 : reps; }
/* Vorgabe einer Übung in einem fertigen Workout (LIB_WORKOUT_ZIEL) als { saetze, wdh, pause } bzw. als Zeiten für den Timer; ohne Vorgabe null */
function libZiel(lwId, exId){ var z = (LIB_WORKOUT_ZIEL[lwId] || {})[exId]; return z ? { saetze:z[0], wdh:z[1], pause:z[2], sek:z[3] || 0 } : null; }
function libDosis(lwId, ex){ var z = libZiel(lwId, ex.id); return z ? { reps:z.saetze*(ex.perSide ? 2 : 1), work:z.sek || ex.workSec, rest:z.pause } : null; }
function libWorkoutRun(lw){
  /* Zeiten wie auf dem Deckblatt (draftFromLib): eigene Zeiten des Programms, Vorgabe je Übung, Dehnübungen mit ihren Haltezeiten.
     Test 32, 1: ein Ersatz wegen „Rücksicht auf“ behält so auch beim Direktstart, im Kalender und auf der Uhr die Sätze und Zeiten des Originals */
  var d = draftFromLib(lw), bl = d.items.filter(function(it){ return !it.schonWeg; }).map(function(it){
    var b = exBlock(findExercise(it.ex)), tm = itemTiming(d, it);
    b.reps = tm.reps; b.workSec = tm.work; b.restSec = tm.rest;
    return b;
  });
  return libQuickWorkout(bl, lw.restAfterSec, tplText(lw.name), "lib-"+lw.id);
}
function exerciseRun(ex){ return libQuickWorkout([exBlock(ex)], 0, tplText(ex.name), "libex-"+ex.id); }

/* Blockangabe, z. B. „6×30s/10s“ oder „3×30s je Seite/10s“ */
function blockSpec(b){
  if(b.sides) return Math.ceil(b.reps/2)+'&times;'+b.workSec+'s '+t("perSide")+'/'+b.restSec+'s';
  return b.reps+'&times;'+b.workSec+'s/'+b.restSec+'s';
}

/* Ausblenden: Schlüssel "ex:<id>" bzw. "wo:<id>" */
function libHidden(key){ return (state.db.settings.hiddenLib||[]).indexOf(key) > -1; }
function libHide(key){
  var h = (state.db.settings.hiddenLib||[]).slice();
  if(h.indexOf(key) < 0) h.push(key);
  state.db.settings.hiddenLib = h; save();
}

/* Übung als eigenen Block übernehmen - gibt es schon einen Block aus derselben Übung, wird der genommen */
/* zwischen: Blöcke eines noch nicht gespeicherten Timer-Workouts - landen erst mit „Speichern“ unter Meine */
function adoptExercise(ex, zwischen){
  var alle = state.db.blocks.concat(zwischen || []);
  for(var i=0;i<alle.length;i++){
    var b = alle[i];
    if(b.ex===ex.id && b.reps===ex.reps && b.workSec===ex.workSec && b.restSec===ex.restSec) return b;
  }
  var nb = { id:uid(), ex:ex.id, name:tplText(ex.name), reps:ex.reps, workSec:ex.workSec, restSec:ex.restSec,
             sides:ex.perSide, hint:tplText(ex.hint), updatedAt:Date.now() };
  if(zwischen){ zwischen.push(nb); return nb; }
  state.db.blocks.push(nb);
  save();
  return nb;
}
EXERCISES.forEach(function(ex){ ex.level = EX_LEVEL[ex.id] || 2; ex.equip = (EX_EQUIP[ex.id] || "none").split(" "); });
/* Bodyweight = alles ohne GerÃ¤t: jede Ãbung ohne AusrÃ¼stung (auch Burpees, Jumping Jacks â¦) zÃ¤hlt dazu, nur DehnÃ¼bungen nicht */
function bwDazu(ex){ if(ex.equip.every(function(e){ return e === "none" || e === "heim"; }) && ex.cats.indexOf("stretch") < 0 && ex.cats.indexOf("bw") < 0) ex.cats.push("bw"); }
EXERCISES.forEach(bwDazu);

var EX_MAIN = {};
Object.keys(EX_MAIN_ROWS).forEach(function(k){ EX_MAIN_ROWS[k].split(" ").forEach(function(id){ EX_MAIN[id] = k; }); });
/* Eigene Übungen bekommen ihre Hauptkategorie aus Fokus und Ausrüstung */
function deriveMain(ex){
  if(ex.cats.indexOf("stretch") > -1) return "stretch";
  if(ex.equip.every(function(e){ return e==="bar" || e==="dip"; }) || ex.cats.indexOf("calis") > -1) return "stange";
  if(ex.cats.indexOf("cardio") > -1) return "ausdauer";
  if(ex.cats.length === 1 && ex.cats[0] === "core") return "rumpf";
  return "kraft";
}
EXERCISES.forEach(function(ex){ ex.main = EX_MAIN[ex.id] || "kraft"; });
function mainCat(id){ for(var i=0;i<MAIN_CATS.length;i++) if(MAIN_CATS[i].id===id) return MAIN_CATS[i]; return MAIN_CATS[0]; }
function mainMatch(sel, main){ sel = selArr(sel); return !sel.length || sel.indexOf(main) > -1; }
/* Dehn- und Mobility-Übungen stehen in gemischten Workouts immer am Ende (Reihenfolge sonst unverändert) */
/* fuerWorkout: ohne Fitnessstudio-Übungen (für die Air-Gruppen) und ohne Dehnen; Workouts mit Timer und Pläne nehmen alles außer Dehnen (fuerBau) */
var STUDIO_NUR = {};
/* Nur was wirklich Gerät, Hantel oder Kettlebell braucht: Übungen ohne Ausrüstung (Crunch, Judo Flip, erhöhte Liegestütze …) stehen zwar in einem Bereich der Studio-Liste,
   zählen aber nicht als Studio-Übung - sonst bekommen sie Gewichtseingabe und den roten Studio-Rahmen */
STUDIO_GRUPPEN.forEach(function(g){ g.ids.split(" ").forEach(function(id){ if(id && /(^| )(gym|db|kb)( |$)/.test(EX_EQUIP[id] || "")) STUDIO_NUR[id] = true; }); });
function fuerWorkout(ex){ return !STUDIO_NUR[ex.id] && ex.main !== "stretch"; }
/* Freiluft-Übungen (ohne Ausrüstung „Fitnessstudio“) */
function fuerAir(ex){ return fuerWorkout(ex) && ex.equip.indexOf("gym") < 0; }
/* Fitnessstudio-Übungen (Geräte, Kabel, Langhantel, alles mit Ausrüstung „Fitnessstudio“): hier stehen Gewicht × Wiederholungen vorn, ein Timer ist optional */
function exIstStudio(ex){ return !!ex && (!!STUDIO_NUR[ex.id] || (ex.equip || []).indexOf("gym") > -1 || (ex.equip || []).indexOf("db") > -1 || (ex.equip || []).indexOf("kb") > -1); }   // Kurzhantel und Kettlebell gehören zum Fitnessstudio (Gym)
/* Trainingsart einer Übung (Filter im Baukasten): Fitnessstudio (alles mit Gerät, Hantel, Kettlebell oder Widerstandsband), Calisthenic-Park (Stange, Barren)
   oder Körpergewicht (ganz ohne Ausrüstung). Jede Übung hat genau eine Art; ohne Gewichte und Geräte ist sie nie Fitnessstudio. */
var TRAIN_ARTEN = ["studio", "cali", "body"];
/* Skills (Kevin 29.12.): Übungen, die man erst Wochen bis Monate übt, bis sie gelingen. Sie stehen im Katalog in einem eigenen Bereich, getrennt von den klassischen
   Übungen, und in keinem fertigen Programm außer „Calisthenics Skills“. Nichts, was die App selbst auswählt (Überrasch mich, Plan-Assistent, Tauschen, Ersatz, Lücken,
   nächste Stufe), nimmt sie – hinzufügen kann man sie jederzeit von Hand. Reihenfolge hier = Reihenfolge im Katalog. */
var SKILL_IDS = ("frog-stand crow-pose wall-walk wall-handstand-hold freestanding-handstand handstand-push-up pseudo-planche-push-up tuck-planche-hold single-arm-push-up "+
  "l-sit hanging-l-sit windshield-wipers dragon-flags tuck-front-lever-hold skin-the-cat archer-pull-up muscle-ups pistol-squats shrimp-squat").split(" ");
function istSkill(x){ return SKILL_IDS.indexOf(x && x.id ? x.id : x) > -1; }
function exTrainArt(ex){
  var eq = (ex && ex.equip) || [];
  if(eq.some(function(e){ return e === "gym" || e === "db" || e === "kb" || e === "band"; })) return "studio";
  if(eq.some(function(e){ return e === "bar" || e === "dip"; })) return "cali";
  return "body";
}
/* Im Filter zählt eine Übung zu allen passenden Arten: Übungen mit Widerstandsband stehen zusätzlich im Calisthenic-Park (Band geht auch an der Stange und im Park);
   Farbe und Zuordnung der Kachel bleiben bei exTrainArt */
function exTrainArten(ex){
  var a = exTrainArt(ex);
  if(a === "body" && istSkill(ex)) return ["body", "cali"];   // Handstand & Co. gehören zu Calisthenics, auch ohne Stange
  return a === "studio" && ((ex && ex.equip) || []).indexOf("band") > -1 ? ["studio", "cali"] : [a];
}
/* Ausrüstung im Filter (Schritt 2): die fünf Geräte-Arten des Fitnessstudios plus Kettlebell und Widerstandsband */
var AUSR_IDS = ["smith", "kabel", "lh", "kh", "maschine", "kb", "band", "rope", "heim"];
function exAusr(ex){
  var out = [], g = ex && STUDIO_GERAET[ex.id], eq = (ex && ex.equip) || [];
  if(g) out.push(g);
  if(ex && ex.ger) ex.ger.forEach(function(x){ if(out.indexOf(x) < 0) out.push(x); });   // eigene Übung: selbst gewählte Geräte
  if(eq.indexOf("db") > -1 && out.indexOf("kh") < 0) out.push("kh");
  if(eq.indexOf("kb") > -1) out.push("kb");
  if(eq.indexOf("band") > -1) out.push("band");
  if(eq.indexOf("rope") > -1) out.push("rope");
  if(eq.indexOf("heim") > -1) out.push("heim");
  return out;
}
/* Was in Workouts mit Timer, Plänen und Überrasch mich vorkommen darf: alle Übungen außer Dehnen (die haben ihren eigenen Bereich) */
function fuerBau(ex){ return ex.main !== "stretch"; }
/* Farbe der Kachel: Fitnessstudio hellgrün, sonst Air blau (bzw. die Farbe des Bereichs, z. B. Mobility & Stretch) */
function exFarbe(ex){
  if(ex.main === "stretch") return 'var(--bereich, '+catVar(ex.cats[0])+')';
  var a = exTrainArt(ex);   // Trainingsart: Fitnessstudio rot, Calisthenic-Park blau, Körpergewicht gelb
  return a === "studio" ? "var(--gym-color)" : 'var(--bereich, '+(a === "cali" ? "var(--tp-color)" : "var(--train-gelb)")+')';
}
function exIsMobility(id){ var ex = id && findExercise(id); return !!(ex && ex.main === "stretch"); }
function stretchLast(items, idOf){
  var a = [], b = [];
  items.forEach(function(it){ (exIsMobility(idOf(it)) ? b : a).push(it); });
  return a.concat(b);
}
/* Hauptkategorien eines Workouts (für die Kacheln - ein Workout kann in mehreren stehen):
   jede Kategorie, die mindestens ein Viertel der Übungen stellt, sonst die häufigste */
function woMains(exs){
  var n = {}, out = [];
  exs.forEach(function(ex){ n[ex.main] = (n[ex.main]||0) + 1; });
  MAIN_CATS.forEach(function(c){ if(n[c.id] && n[c.id] >= exs.length/4) out.push(c.id); });
  if(!out.length && exs.length){
    var best = null;
    MAIN_CATS.forEach(function(c){ if(n[c.id] && (!best || n[c.id] > n[best])) best = c.id; });
    out.push(best);
  }
  return out;
}

/* Eigene Übungen (state.db.customEx) laufen überall mit, wo Bibliotheksübungen vorkommen:
   Sie werden als ganz normale Einträge an EXERCISES angehängt (custom:true).
   Gespeichert: { id, name, cats[], equip[], perSide, reps (pro Seite), work, rest, hint } */
function customToEx(c){
  var cats = c.cats && c.cats.length ? c.cats.slice() : ["bw"];
  var equip = c.equip && c.equip.length ? c.equip.slice() : ["none"];
  var ex = { id:c.id, custom:true, name:{ de:c.name, en:c.name }, cats:cats, perSide:!!c.perSide,
           setReps:c.reps, reps: c.perSide ? c.reps*2 : c.reps, workSec:c.work, restSec:c.rest,
           hint:{ de:c.hint||"", en:c.hint||"" }, level:2, equip:equip,
           art:c.art === "wdh" || c.art === "zeit" ? c.art : undefined, zielWdh:c.wdh > 0 ? c.wdh : undefined, muskeln:Array.isArray(c.muskeln) ? c.muskeln.slice() : [], ger:Array.isArray(c.ger) ? c.ger.slice() : [] };
  ex.main = deriveMain(ex);
  return ex;
}
function syncCustomEx(){
  for(var i=EXERCISES.length-1;i>=0;i--) if(EXERCISES[i].custom) EXERCISES.splice(i, 1);
  (state.db.customEx || []).forEach(function(c){ if(c && c.id && c.name) EXERCISES.push(customToEx(c)); });
}
function findCustom(id){
  var l = state.db.customEx || [];
  for(var i=0;i<l.length;i++) if(l[i].id===id) return l[i];
  return null;
}
syncCustomEx();
function equipName(id){ for(var i=0;i<EQUIPS.length;i++) if(EQUIPS[i].id===id) return tplText(EQUIPS[i]); return id; }
function exGeraetName(ex, g){ var d = g === "heim" && HEIM_DING[ex.id]; return d ? d[currentLang() === "en" ? 1 : 0] : equipName(g); }   // „Handtuch“ statt „Zuhause“
/* Ausrüstung einer Übung zum Anzeigen, mit denselben Namen und Symbolen wie im Filter: statt „Fitnessstudio“ steht das Gerät da (Kabelzug, Langhantel, Maschine …).
   „Fitnessstudio“ bleibt nur bei älteren eigenen Übungen ohne genaues Gerät (Kontrollgang 25.12.) */
var GERAET_GYM = ["smith", "kabel", "lh", "maschine"];
function exGeraete(ex){
  var out = [], da = {};
  function dazu(id, name, ico){ if(da[name]) return; da[name] = 1; out.push({ id:id, name:name, ico:ico || "" }); }
  ((ex && ex.equip) || []).forEach(function(g){
    var gym = g === "gym" ? exAusr(ex).filter(function(a){ return GERAET_GYM.indexOf(a) > -1 || a === "kh"; }) : [];
    if(gym.length) gym.forEach(function(a){ dazu(a, t("stGer_" + a), STUDIO_GERAET_ICON[a]); });
    else dazu(g, exGeraetName(ex, g), EQUIP_ICON[g]);
  });
  return out;
}
function exEquipText(ex){ return exGeraete(ex).map(function(x){ return x.name; }).join(" / "); }
/* Geräte-Chips unter der Figur im Info-Fenster: Symbol (EQUIP_ICON) + Name der Ausrüstung; nicht im Timer (live), dort bleibt die Figur frei */
/* Griff / Aufsatz (Kabelzug, Stange): nur bei Übungen, für die es eine Angabe gibt */
function griffHTML(id){ var g = EX_GRIFF[id]; return g ? '<div class="info-griff"><b>'+esc(t("griff"))+':</b> '+esc(g[currentLang() === "en" ? 1 : 0])+'</div>' : ""; }
function gearChipsHTML(ex, live){
  if(live || !ex || !ex.equip || !ex.equip.length) return "";
  return '<div class="info-gear">'+exGeraete(ex).map(function(x){ return '<span class="gchip">'+svgIcon(x.ico, "ico")+esc(x.name)+'</span>'; }).join("")+'</div>';
}
/* passt eine Übung zu Ausrüstung und Level? "all" = egal */
/* Mehrfachauswahl: leere Liste = alles */
function selArr(v){ return Array.isArray(v) ? v.slice() : (v && v!=="all" ? [v] : []); }
function selToggle(arr, id){ var a = selArr(arr), i = a.indexOf(id); if(i > -1) a.splice(i, 1); else a.push(id); return a; }
function catMatch(sel, cats){ sel = selArr(sel); return !sel.length || cats.some(function(c){ return sel.indexOf(c) > -1; }); }
/* Übungen, die nur an Stange oder Barren gehen, tauchen bei einem anderen Fokus (z. B. Rücken,
   Bauch) nur auf, wenn man Stange/Barren bei der Ausrüstung ausgewählt hat - oder Calisthenics
   im Fokus ist. Sonst rutschen bei „Rücken“ lauter Klimmzug-Varianten in die Liste. */
function needsBar(ex){ return ex.equip.every(function(e){ return e==="bar" || e==="dip"; }); }
function gearOk(ex, cat, equip, mains){
  cat = selArr(cat); equip = selArr(equip);
  if(!needsBar(ex) || !cat.length || cat.indexOf("calis") > -1 || selArr(mains).indexOf("stange") > -1) return true;
  return ex.equip.some(function(e){ return equip.indexOf(e) > -1; });
}
function equipMatch(sel, ex){ sel = selArr(sel); return !sel.length || ex.equip.some(function(e){ return sel.indexOf(e) > -1; }); }
/* Workout geht mit der gewählten Ausrüstung, wenn jede Übung mit einem der gewählten Dinge machbar ist */
function woEquipText(exs){
  var need = [];
  exs.forEach(function(ex){
    if(ex.equip.indexOf("none") > -1) return;
    var txt = exEquipText(ex);
    if(need.indexOf(txt) < 0) need.push(txt);
  });
  /* S4: „Fitnessstudio / Kurzhantel · Kurzhantel“ nennt Kurzhantel doppelt. „/“ heißt „oder“: wer die engere Angabe (Kurzhantel) erfüllt, erfüllt auch die weitere - die weitere fällt weg */
  function teile(x){ return x.split(" / "); }
  need = need.filter(function(x, i){ var a = teile(x); return !need.some(function(y, j){ if(j === i) return false; var b = teile(y); return b.length < a.length && b.every(function(q){ return a.indexOf(q) > -1; }); }); });
  return need.length ? need.join(" \u00b7 ") : equipName("none");
}

/* Entwurf (Draft): ein Workout aus Übungen, das man anpassen kann.
   mode "uniform" = alle Übungen mit denselben Zeiten (reps/work/rest),
   mode "individual" = jede Übung mit eigenen Zeiten (Start: Empfehlung aus der Bibliothek). */
function itemFromEx(id){
  var ex = findExercise(id);
  return { ex:id, reps:ex.reps, work:ex.workSec, rest:ex.restSec };
}
/* „Für alle gleich“ gilt nicht für Dehnübungen - die behalten ihre Haltezeiten */
function itemTiming(d, it){
  return d.mode==="uniform" && !exIsStretch(it.ex) ? { reps:seitenGerade(findExercise(it.ex), d.reps), work:d.work, rest:d.rest } : { reps:it.reps, work:it.work, rest:it.rest, je:it.je, jePause:it.jePause, wechsel:it.wechsel, wdh:it.wdh };
}
/* „50 Wdh.“ bzw. „50 Wdh. (25 je Seite)“: Übungen, die auf Wiederholungen statt auf Zeit laufen */
function wdhZielText(wdh, sides){ return wdh+"\u00a0"+t("wdhKurz")+(sides ? " ("+Math.ceil(wdh/2)+" "+t("perSide")+")" : ""); }
function timingText(tm, sides){
  if(tm.wdh) return esc(wdhZielText(tm.wdh, sides));
  if(tm.je) return Math.ceil(tm.reps/(tm.je*(sides ? 2 : 1)))+'&times;'+(tm.je > 1 ? tm.je+'&times;' : '')+tm.work+'s'+(sides ? ' '+t("perSide") : '')+'/'+tm.rest+'s';   // Zeit-Übung aus einem BLOC
  if(sides) return Math.ceil(tm.reps/2)+'&times;'+tm.work+'s '+t("perSide")+'/'+tm.rest+'s';
  return tm.reps+'&times;'+tm.work+'s/'+tm.rest+'s';
}
function draftBlocks(d){
  var items = stretchLast(d.items.filter(function(it){ return findExercise(it.ex) && !it.schonWeg; }), function(it){ return it.ex; });
  return items.map(function(it, i){
    var ex = findExercise(it.ex), tm = itemTiming(d, it), next = items[i+1];
    // zwischen zwei Dehnübungen reichen 10 s zum Umsetzen
    var after = it.after != null ? it.after : (next && exIsStretch(it.ex) && exIsStretch(next.ex) ? Math.min(10, d.blockRest||0) : null);
    var b = { id:"dr-"+i+"-"+ex.id, ex:ex.id, name:tplText(ex.name), reps:tm.reps, workSec:tm.work, restSec:tm.rest,
             sides:ex.perSide, hint:tplText(ex.hint), after:after, bloc:it.bloc || "" };
    if(tm.je){ b.je = tm.je; b.jePause = tm.jePause; b.wechsel = tm.wechsel; }   // Sätze × Wiederholungen (zeitBlock)
    if(tm.wdh){ b.wdh = tm.wdh; b.sides = false; b.name += " · "+wdhZielText(tm.wdh, ex.perSide); }   // die Zeit ist nur der Rahmen; die Seiten teilt man sich selbst ein
    return b;
  });
}
function draftRun(d){ return libQuickWorkout(draftBlocks(d), d.blockRest||0, d.name, "draft"); }
function draftCopy(d){ return JSON.parse(JSON.stringify(d)); }
function draftFromLib(lw){
  if(lw.tm) return { key:"lib:"+lw.id, src:"lib", name:tplText(lw.name), mode:"uniform", reps:lw.tm.reps, work:lw.tm.work, rest:lw.tm.rest,
           blockRest:lw.restAfterSec, items:schonItems(lw.exercises.filter(findExercise).map(itemFromEx)), rsSig:schonSig() };
  return { key:"lib:"+lw.id, src:"lib", name:tplText(lw.name), mode:"individual", reps:6, work:30, rest:10,
           blockRest:lw.restAfterSec, items:schonItems(lw.exercises.filter(findExercise).map(function(id){ var it = itemFromEx(id), z = libDosis(lw.id, findExercise(id)); return z ? Object.assign(it, z) : it; })), rsSig:schonSig() };
}
/* eigene Workouts aus früheren Fassungen (nur Übungs-IDs + "rest") auf das neue Format bringen */
function normMy(mw){
  if(mw.mode) return mw;
  mw.blockRest = mw.rest != null ? mw.rest : 60;
  mw.mode = "individual"; mw.reps = 6; mw.work = 30; mw.rest = 10;
  mw.items = (mw.items||[]).filter(function(x){ return typeof x==="string" ? findExercise(x) : x && findExercise(x.ex); })
    .map(function(x){ return typeof x==="string" ? itemFromEx(x) : x; });
  return mw;
}
function draftFromMy(mw){
  var d = draftCopy(normMy(mw));
  d.key = "my:"+mw.id; d.src = "my"; d.items = schonItems(d.items); d.rsSig = schonSig();
  return d;
}
function findMy(id){
  var l = state.db.myWorkouts || [];
  for(var i=0;i<l.length;i++) if(l[i].id===id) return normMy(l[i]);
  return null;
}
/* mitGewicht: das Workout stammt aus einem Plan (Sätze × Wiederholungen) - im Timer wird nach jedem Satz Gewicht und Wiederholungen eingetragen,
   auch bei Freiluft-Übungen mit Kurzhantel oder Kettlebell, und fließt in die Statistik */
function myRun(mw){ var k = draftCopy(normMy(mw)); k.items = schonItems(k.items); var r = draftRun(k); if(mw.fromPlan) r.mitGewicht = true; return r; }
function createMyFromDraft(d){
  var mw = { id:uid(), name:d.name, mode:d.mode, reps:d.reps, work:d.work, rest:d.rest, blockRest:d.blockRest,
             items:schonSauber(d.items), updatedAt:Date.now() };
  if(d.ws) mw.ws = d.ws;   // „warm“ / „dehn“: gehört zu Mobility & Stretch (Reiter Meine dort), nicht zu Air
  if(!state.db.myWorkouts) state.db.myWorkouts = [];
  state.db.myWorkouts.push(mw); save();
  return mw;
}
/* Fertiges Workout übernehmen: Kopie unter „Eigene“, danach im Baukasten öffnen (ws: aus Mobility & Stretch) */
function adoptLibWorkout(lw, ws){
  var d = draftFromLib(lw);
  if(ws) d.ws = ws;
  var mw = createMyFromDraft(d);
  go("#mybuild/"+mw.id);
}
var bauNeuWs = "";   // beim Anlegen aus Mobility & Stretch: „warm“ bzw. „dehn“
/* Körperregionen der Dehnübungen (Attribute für Filter in Mobility & Stretch) */
var WS_REGIONEN = ["nacken", "schulter", "arme", "brust", "ruecken", "rumpf", "huefte", "beine"];
var WS_REGION_VON = {
  "neck-stretch":["nacken"], "chin-tuck":["nacken"], "thoracic-rotation":["ruecken", "brust"], "shoulder-stretch":["schulter"], "triceps-stretch":["arme", "schulter"], "biceps-stretch":["arme", "brust"],
  "chest-stretch":["brust", "schulter"], "wrist-stretch":["arme"], "side-bend":["rumpf"], "cat-cow":["ruecken", "rumpf"],
  "childs-pose":["ruecken", "huefte"], "sphinx-stretch":["rumpf", "ruecken"], "cobra-lift":["rumpf", "ruecken"],
  "downward-dog":["ruecken", "beine", "schulter"], "spinal-twist":["ruecken", "huefte", "rumpf"], "forward-fold":["ruecken", "beine"],
  "hip-flexor-stretch":["huefte", "beine"], "quad-stretch":["beine", "huefte"], "hamstring-stretch":["beine"], "calf-stretch":["beine"],
  "figure-four":["huefte"], "pigeon-stretch":["huefte"], "butterfly-stretch":["huefte"], "worlds-greatest":["huefte", "beine", "schulter", "ruecken"],
  /* 29.12.: die 28 neueren Dehnungen und die Aufwärmübungen fehlten, die Auswahl nach Region ließ sie aus */
  "chin-to-chest-stretch":["nacken"], "ceiling-look-stretch":["nacken"], "neck-rotation":["nacken"], "neck-isometric":["nacken"], "wall-angel":["schulter", "ruecken"], "sleeper-stretch":["schulter"],
  "stick-external-rotation":["schulter"], "stick-internal-rotation":["schulter"], "thread-the-needle":["ruecken", "schulter"], "lat-stretch":["ruecken", "schulter"], "high-plank-thoracic-rotation":["ruecken", "rumpf"],
  "seated-trunk-rotation":["ruecken", "rumpf"], "upward-facing-dog":["rumpf", "ruecken"], "seated-rotation-stretch":["huefte", "ruecken"], "knee-to-chest-stretch":["huefte", "ruecken"], "leg-swing":["huefte", "beine"],
  "hip-90-90-switch":["huefte"], "hip-airplane":["huefte"], "thomas-stretch":["huefte"], "couch-stretch":["beine", "huefte"], "standing-it-band-stretch":["huefte", "beine"], "seated-straddle-stretch":["beine", "huefte"],
  "warrior-i":["beine", "huefte"], "supine-hamstring-stretch":["beine"], "side-lying-quad-stretch":["beine"], "soleus-stretch":["beine"], "ankle-circles":["beine"], "knee-to-wall-ankle-mobilization":["beine"],
  "jumping-jacks":["beine", "schulter"], "high-knees":["beine", "huefte"], "fast-feet":["beine"], "lateral-hops":["beine"], "skater-jumps":["beine", "huefte"], "air-squats":["beine", "huefte"], "reverse-lunges":["beine", "huefte"],
  "good-mornings":["ruecken", "beine"], "bird-dog":["ruecken", "rumpf"], "glute-bridge":["huefte"], "scapular-push-ups":["schulter", "brust"], "plank-steps":["rumpf", "schulter", "arme"], "arm-circles":["schulter", "arme"]
};
/* Mobilisation, kein Dehnen: Armkreisen erscheint nur unter Aufwärmen, nicht in den Dehn-Auswahlen */
var WS_NICHT_DEHNEN = ["arm-circles"];
function wsRegionenVon(id){ return WS_REGION_VON[id] || []; }
/* Der eine Bereich, unter dem eine Übung in der Auswahl steht: ihr erster; ist nach Regionen gefiltert, der erste davon, der gewählt ist. Ohne Zuordnung (selbst angelegt): „eigene“ */
function wsBereichVon(id, sel){
  var l = wsRegionenVon(id);
  return l.filter(function(r){ return sel.indexOf(r) > -1; })[0] || l[0] || "eigene";
}
function wsRegionOk(id, sel){ return !sel.length || wsRegionenVon(id).some(function(r){ return sel.indexOf(r) > -1; }); }
/* Übungen eines Mobility-Bereichs: Aufwärmen (feste Liste) bzw. alle Dehnübungen */
function wsUebungen(art){
  var l = art === "warm" ? AUFWAERM_UEBUNGEN.map(findExercise) : EXERCISES.filter(function(ex){ return ex.main === "stretch" && WS_NICHT_DEHNEN.indexOf(ex.id) < 0; });
  return l.filter(function(ex){ return ex && !libHidden("ex:"+ex.id); });
}
function wsRegionIcon(r){
  return { nacken:'<circle cx="12" cy="7" r="3"/><path d="M8 21v-5a4 4 0 0 1 8 0v5"/>', schulter:STUDIO_GRUPPEN_ICON.schulter, arme:CAT_ICON.arms, brust:STUDIO_GRUPPEN_ICON.brust,
    ruecken:CAT_ICON.back, rumpf:CAT_ICON.core, huefte:'<path d="M6 5c0 6 2 8 6 8s6-2 6-8M9 13l-2 8M15 13l2 8"/>', beine:CAT_ICON.legs }[r];
}
/* Filterkarte der Körperregionen (Dehnen), dieselbe Karte wie in Air. anzahl: wie viele Einträge gerade zu sehen sind; art: Wo (Workouts) oder Ex (Übungen) */
function wsRegionFilterHTML(sel, anzahl, art, zonen, dehn){
  zonen = kkNorm(zonen);
  var namen = sel.map(function(r){ return t("rg_"+r); }).concat(zonen.map(kkName));
  return filterKarteHTML({ offen:!!state.db.settings.wsFilterOpen, toggle:"data-wstoggle", reset:"data-wsfreset", n:namen.length,
    summe:namen.length ? namen.join(", ") : t(art === "Ex" ? "afAlleEx" : "afAlleWo"),
    zeigen:filterZeigenText(anzahl, art),
    inhalt:(dehn ? filterChipsHTML(t("afRegion"), "", WS_REGIONEN.map(function(r){
      return filterChip("data-wsreg", r, sel.indexOf(r) > -1, svgIcon(wsRegionIcon(r)), t("rg_"+r)); }).join("")) : '')+
      kkFilterHTML("data-wszone", zonen) });
}
function wsRegionBinden(neu){
  app.querySelectorAll("[data-wsreg]").forEach(function(b){
    b.addEventListener("click", function(e){ e.stopPropagation(); var s = state.db.settings; s.wsRegionen = selToggle(s.wsRegionen, b.getAttribute("data-wsreg")); save(); neu(); });
  });
  app.querySelectorAll("[data-wszone]").forEach(function(b){
    b.addEventListener("click", function(e){ e.stopPropagation(); var s = state.db.settings; s.wsZonen = selToggle(kkNorm(s.wsZonen), b.getAttribute("data-wszone")); save(); neu(); });
  });
  app.querySelectorAll("[data-wstoggle]").forEach(function(b){
    b.addEventListener("click", function(e){ e.stopPropagation(); var s = state.db.settings; s.wsFilterOpen = !s.wsFilterOpen; save(); neu(); });
  });
  var zur = app.querySelector("[data-wsfreset]");
  if(zur) zur.addEventListener("click", function(e){ e.stopPropagation(); state.db.settings.wsRegionen = []; state.db.settings.wsZonen = []; save(); neu(); });
}
var coverDraft = null;   // das Workout auf dem Deckblatt - Änderungen gelten nur für dieses Training

/* Farbe einer Kategorie */
function exIsStretch(id){ var ex = id && findExercise(id); return !!(ex && ex.cats.indexOf("stretch") > -1); }
function catVar(id){ return id==="mix" || id==="all" ? "var(--tp-color)" : "var(--c-"+id+")"; }
/* Farbe einer Übung im Studio: Geräte und eigene Studio-Übungen violett, Air-Übungen (z. B. mit ★) in Air-Blau */
function studioFarbe(ex){ return ex.main === "stretch" ? catVar(ex.cats[0]) : exFarbe(ex); }
var CAT_ICON = {
  cardio:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  weight:'<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>',
  bw:'<circle cx="12" cy="4.5" r="2"/><path d="M12 7v7M7.5 10h9M12 14l-3.5 6M12 14l3.5 6"/>',
  back:'<path d="M12 3v18M8.5 6.5h7M8 10.5h8M8.5 14.5h7M9.5 18.5h5"/>',
  legs:'<path d="M9.5 3v9l-1.5 8h3.5M14.5 3v9l1 8h3.5"/>',
  core:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r=".6"/>',
  arms:'<path d="M4 18c1.5-4 3.5-7 6.5-8.5M10.5 9.5c1-2.5 3.5-4.5 6-4.5 1.5 0 2.5 1.5 1.5 3l-2.5 3.5M15.5 11c2 .5 4 2.5 4 5-3 2.5-9 3-15.5 2"/>',
  stretch:'<circle cx="12" cy="4.5" r="2"/><path d="M5 5.5l7 3 7-3M12 8.5v5M12 13.5l-5 6.5M12 13.5l5 6.5"/>',
  mix:'<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  calis:'<path d="M3 5h18M7 5v3M17 5v3"/><circle cx="12" cy="9.5" r="2"/><path d="M8 8l4 4 4-4M12 12v5M12 17l-2.5 4M12 17l2.5 4"/>'
};
var EQUIP_ICON = {
  none:'<circle cx="12" cy="4.5" r="2"/><path d="M12 7v7M7.5 10h9M12 14l-3.5 6M12 14l3.5 6"/>',
  db:'<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>',
  kb:'<circle cx="12" cy="15" r="5.5"/><path d="M8.5 11V8.5a3.5 3.5 0 0 1 7 0V11"/>',
  band:'<path d="M4 12c0-3.5 3.5-6 8-6s8 2.5 8 6-3.5 6-8 6-8-2.5-8-6z"/><path d="M8 12c2-2 6-2 8 0"/>',
  bar:'<path d="M3 6h18M7 6v4M17 6v4M7 10v9M17 10v9"/>',
  dip:'<path d="M3 9h7M14 9h7M5 9v10M8 9v10M16 9v10M19 9v10"/>',
  gym:'<path d="M5 21V3M5 7h9M14 3v10M10 13h8v3h-8zM5 17h6"/>',
  rope:'<path d="M6 4v5M18 4v5"/><path d="M6 9c-2 5 0 11 6 11s8-6 6-11"/>',   /* Sprungseil: zwei Griffe, Seil im Bogen */
  heim:'<path d="M3.5 11.5L12 4l8.5 7.5"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5.5h4V20"/>'
};
function svgIcon(inner, cls){
  return '<svg class="'+(cls||"ico")+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+inner+'</svg>';
}
/* Eigene Übungen haben keine Figur: stattdessen das Symbol ihrer ersten Kategorie (Rücken, Beine, Cardio ...) */
function exSymbol(ex){ return catIcon((ex && ex.cats && ex.cats[0]) || "weight") || catIcon("weight"); }
function catIcon(c){ return CAT_ICON[c] ? svgIcon(CAT_ICON[c]) : ""; }
function catTags(cats){
  return cats.map(function(c){ return '<span class="cat-tag">'+catIcon(c)+esc(catName(c))+'</span>'; }).join("");
}
/* Stern für einzelne Übungen - markierte stehen in Listen immer oben */
function isExFav(id){ return (state.db.settings.exFavs || []).indexOf(id) > -1; }
function toggleExFav(id){ state.db.settings.exFavs = selToggle(state.db.settings.exFavs || [], id); save(); }
/* Stern antippen (überall gleich, Kevin 31.12.): setzen geht sofort und legt die Übung in „Freies Training“; wegnehmen fragt erst nach. nachher: Seite neu zeichnen */
function exFavTipp(id, nachher){
  if(!isExFav(id)){ toggleExFav(id); if(nachher) nachher(); showToast(t("frDrin")); return; }
  var ex = findExercise(id);
  confirmSheet(t("frWegQ"), t("frWegText", { n:ex ? tplText(ex.name) : "" }), t("favEntfernenOk"), function(){ if(isExFav(id)) toggleExFav(id); if(nachher) nachher(); });
}
function exFavBtn(id){
  var on = isExFav(id);
  return '<button type="button" class="fav-btn ex-fav'+(on?' on':'')+'" data-exfav="'+id+'" aria-pressed="'+on+'" title="'+t("favorite")+'" aria-label="'+t("favorite")+'">'+(on?'\u2605':'\u2606')+'</button>';
}
/* Suche: Name (de/en), Muskeln, Hinweis - gefiltert wird im DOM, damit die Tastatur offen bleibt */
function exSearchText(ex){
  var m = EX_MUSCLES[ex.id] || [];
  return [ex.name.de, ex.name.en, m[0], m[1], m[2], m[3], ex.hint.de, ex.hint.en, EX_SUCH_ALIAS[ex.id] || ""].join(" ").toLowerCase();
}
function searchHTML(q, pre, ph){
  ph = ph || t("searchPh");
  return '<div class="lib-search">'+svgIcon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>', "ico s-ico")+
    '<input type="search" id="'+pre+'-q" value="'+esc(q||"")+'" placeholder="'+esc(ph)+'" autocomplete="off" aria-label="'+esc(ph)+'"></div>';
}
/* Suche überall wie in Air: Lupe oben rechts in der Leiste klappt das Suchfeld auf (bleibt offen, solange etwas gesucht wird) */
function lupeHTML(pre, q){
  return '<button type="button" class="iconbtn lib-lupe'+(q ? ' an' : '')+'" data-lupe="'+pre+'" title="'+esc(t("search"))+'" aria-label="'+esc(t("search"))+'">'+
    svgIcon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>')+'</button>';
}
function suchFeldHTML(q, pre, ph, immer){   // immer: Suchfeld steht dauerhaft da (unter dem Filter), nicht erst nach der Lupe
  return '<div class="lib-suche'+(q || immer ? ' offen' : '')+'" data-lsw="'+pre+'">'+searchHTML(q, pre, ph)+'</div>';
}
/* Suche tolerant: Groß/klein, Bindestriche, Leerzeichen und Umlaute egal („pull ups“ = „Pull-ups“ = „pullups“,
   „liegestutz“ = „Liegestütz“), jedes Wort für sich (Reihenfolge egal), Mehrzahl-s egal („pullups“ findet „Pull-Up“) */
function suchNorm(x){
  return String(x || "").toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, " ").trim();
}
function suchPasst(text, q){
  var n = suchNorm(text), nz = n.replace(/ /g, ""), w = suchNorm(q);
  if(!w) return true;
  function ohneS(x){ return x.length > 3 ? x.replace(/s$/, "") : x; }
  if(nz.indexOf(ohneS(w.replace(/ /g, ""))) > -1) return true;
  return w.split(" ").every(function(x){ return n.indexOf(x) > -1 || nz.indexOf(ohneS(x)) > -1; });
}
/* Test 30, 22: Reihenfolge der Treffer: 0 genauer Name, 1 Name beginnt so, 2 Wortanfang, 3 irgendwo im Namen, 4 nur in Muskeln oder Hinweisen */
function suchRang(titel, q){
  var n = suchNorm(titel), w = suchNorm(q);
  if(!w) return 0;
  function kurz(x){ x = x.replace(/ /g, ""); return x.length > 3 ? x.replace(/s$/, "") : x; }
  if(n === w || kurz(n) === kurz(w)) return 0;
  if((n+" ").indexOf(w) === 0) return 1;
  if(w.split(" ").every(function(x){ return (" "+n).indexOf(" "+x) > -1; })) return 2;
  return suchPasst(titel, q) ? 3 : 4;
}
/* Übungs-Kachel für alle Auswahlen: Figur groß, Name darunter; nr = Position(en) im Ablauf -> blau markiert.
   o: { bild (Figur-ID), name, attr, q, cat, nr, innen (im Bild), unter (unter dem Namen), klasse } */
function uebKachel(o){
  var gewaehlt = o.nr && o.nr.length;
  return '<div class="fig-karte wb-kachel'+(gewaehlt ? ' gewaehlt' : '')+(o.klasse ? ' '+o.klasse : '')+(/^(weighted-)?russian-twists?$/.test(o.bild || "") ? ' ua-kachel' : '')+'" role="button" tabindex="0" '+o.attr+
      (o.q ? ' data-q="'+esc(o.q)+'"' : '')+' style="--cat:'+(o.cat || 'var(--accent)')+'"'+(o.nr ? ' aria-pressed="'+!!gewaehlt+'"' : '')+(o.kurz ? ' data-spaet="1"><span class="fig-name">'+esc(o.name)+'</span></div>' : '>'+
    '<span class="fig-bild">'+(ILLU[o.bild] ? illuHTML(o.bild, "fig-illu") : '<span class="st-ohne">'+(o.ico || svgIcon(EQUIP_ICON.none))+'</span>')+
      (gewaehlt ? '<span class="wb-nr">'+o.nr.join("·")+'</span>' : '')+(o.innen || '')+'</span>'+
    '<span class="fig-name">'+esc(o.name)+'</span>'+(o.unter || '')+'</div>');   // kurz: nur die Hülle für einen zugeklappten Bereich (katFuellen, js/11b-katalog.js)
}
/* Antippen und Enter/Leertaste für Kacheln (Knöpfe in der Kachel, z. B. Info und Stern, zählen nicht) */
function kachelKlick(root, sel, fn){
  root.querySelectorAll(sel).forEach(function(el){
    el.addEventListener("click", function(e){ if(e.target.closest("[data-exinfo], [data-exfav], .info-i")) return; fn(el); });
    el.addEventListener("keydown", function(e){ if(e.target === el && (e.key==="Enter" || e.key===" ")){ e.preventDefault(); fn(el); } });
  });
}
/* Neu zeichnen und dabei die angetippte Kachel an ihrem Platz auf dem Bildschirm lassen: beim ersten Auswählen kommt oben etwas dazu (Ablauf,
   Körperkarte) und schöbe die Liste nach unten - die Seite wird um den Unterschied nachgeführt, man tippt einfach die nächste Übung an.
   attr/wert: Attribut und Wert der Kachel (z. B. "data-planex", "air-squats"); neuZeichnen: die Zeichenfunktion der Seite (sie hält die Scrollposition).
   kachel (optional): die angetippte Kachel - dieselbe Übung kann zweimal dastehen (unter „Freies Training“ und bei ihrem Muskel), gemeint ist die im selben Bereich */
function ankerNeuZeichnen(attr, wert, neuZeichnen, kachel){
  function bereich(k){ var d = k && k.closest("details[data-katgr]"); return d ? d.getAttribute("data-katgr") : ""; }
  var hier = bereich(kachel);
  function finden(){
    var l = app.querySelectorAll("["+attr+"]");
    for(var i = 0; i < l.length; i++) if(l[i].getAttribute(attr) === wert && (!kachel || bereich(l[i]) === hier)) return l[i];
    return null;
  }
  var el = finden(), top = el ? el.getBoundingClientRect().top : null;
  neuZeichnen();
  var neu = finden();
  if(top != null && neu){ var d = neu.getBoundingClientRect().top - top; if(d) window.scrollBy(0, d); }
}
function applySearch(root, q){
  q = (q || "").trim().toLowerCase();
  var shown = 0;
  root.querySelectorAll("[data-q]").forEach(function(el){
    var ok = !q || suchPasst(el.getAttribute("data-q"), q);
    el.style.display = ok ? "" : "none";
    if(ok) shown++;
  });
  var leer = root.querySelector("[data-noresult]");
  if(leer) leer.style.display = shown ? "none" : "";
}
var libQuery = "", buildQuery = "";
/* Übungen gefiltert und sortiert (Standard = Reihenfolge der Liste, A–Z = alphabetisch) */
/* Filterreihenfolge: erst die Hauptkategorie (Kacheln), dann Fokus und Ausrüstung */
function exPasses(ex, cat, equip, mains, zonen){
  return mainMatch(mains, ex.main) && catMatch(cat, ex.cats) && equipMatch(equip, ex) && gearOk(ex, cat, equip, mains) && zonePasst(ex, zonen);
}
function sortedExercises(cat, sort, equip, mains, zonen){
  var list = EXERCISES.filter(function(ex){ return !libHidden("ex:"+ex.id) && exPasses(ex, cat, equip, mains, zonen); });
  if(sort==="az") list = list.slice().sort(function(a, b){
    return tplText(a.name).localeCompare(tplText(b.name), currentLang());
  });
  // markierte Übungen immer oben, danach die eigenen, Reihenfolge sonst unverändert
  var fav = list.filter(function(ex){ return isExFav(ex.id); });
  var own = list.filter(function(ex){ return !isExFav(ex.id) && ex.custom; });
  return fav.concat(own, list.filter(function(ex){ return !isExFav(ex.id) && !ex.custom; }));
}

/* Figur zeichnen: Rumpf kräftiger als die Glieder, schmaler Hals, Hände als Punkte.
   Der vordere Arm bekommt eine Maske (schmale Lücke im Körper dahinter) - so bleibt er
   auch vor dem Rumpf erkennbar, egal auf welchem Hintergrund. "@M@" wird pro Bild durch eine eindeutige Id ersetzt. */
/* Ferse: kurzes Stück hinter dem Knöchel, entgegen der Fußspitze */
function fersePunkt(ankle, toe){ return [ +(ankle[0] + (ankle[0]-toe[0])*.55).toFixed(1), +(ankle[1] + (ankle[1]-toe[1])*.55).toFixed(1) ]; }
function haloStart(s, e){ return [ +(s[0] + (e[0]-s[0])*.45).toFixed(1), +(s[1] + (e[1]-s[1])*.45).toFixed(1) ]; }
/* Vorderansicht (f): Beide Arme werden gleich behandelt. Früher bekam nur der vordere Arm die Lücke, schon ab der Mitte des Oberarms –
   in der Vorderansicht schnitt sie schräg in die Brust, und der Rumpf wirkte verdreht („man schaut auf die Schulter“).
   Jetzt hat jeder Arm die Lücke erst ab dem Ellbogen (ein Unterarm vor dem Körper bleibt erkennbar), beide Arme liegen über dem Körper,
   und der vordere Arm (Index 0) bleibt vor dem anderen. HALO_VORN_AB: ab welchem Anteil des Unterarms die Lücke beginnt (-1 = alte Darstellung, nur zum Vergleichen). */
var HALO_VORN_AB = 0;
function haloVornStart(e, h){ return [ e[0] + (h[0]-e[0])*HALO_VORN_AB, e[1] + (h[1]-e[1])*HALO_VORN_AB ]; }
/* Bänder mit der Klasse gv (z. B. Band zwischen den Händen vor der Brust) werden über dem Körper gezeichnet, nicht dahinter */
function qSVG(q){
  var vorn = "", x = (q.x || "").replace(/<path class="ip gb gv"[^>]*\/>/g, function(m){ vorn += m; return ""; });
  if(!vorn) return qSVG0(q);
  var c = {}; for(var k in q) c[k] = q[k];
  c.x = x;
  return qSVG0(c) + vorn;
}
/* Rumpfpunkte einer Pose: Becken p → Rückenknick m → Schulter s → Nacken n → Kopf h.
   Ohne m/s liegen alle auf einer Geraden (Schulter bei 85 %, Knick in der Mitte Becken–Schulter) - alte Posen bleiben unverändert.
   Mit m knickt der Oberkörper gegen das Becken (Rundrücken / aufgerichtete Brust), mit s neigt sich der Hals eigenständig. */
function rumpfPunkte(q){
  var n = q.n, p = q.p, dx = n[0]-p[0], dy = n[1]-p[1], len = Math.sqrt(dx*dx+dy*dy) || 1, s = q.s;
  if(!s){
    if(q.m){ var mx = q.m[0]-n[0], my = q.m[1]-n[1], ml = Math.sqrt(mx*mx+my*my) || 1, k = len*.15/ml; s = [ n[0] + mx*k, n[1] + my*k ]; }
    else s = [ n[0] - dx*.15, n[1] - dy*.15 ];
  }
  var m = q.m || [ (p[0]+s[0])/2, (p[1]+s[1])/2 ];
  var hx = n[0]-s[0], hy = n[1]-s[1], hl = Math.sqrt(hx*hx+hy*hy) || 1;
  var h = q.h || [ n[0] + hx/hl*9, n[1] + hy/hl*9 ];
  return { p:p, m:m, s:s, n:n, h:h };
}
/* Brustkorb: vom Schulterpunkt 90 % Richtung Rückenknick (ohne Knick = 45 % Richtung Becken, wie früher) */
function brustBis(s, m){ return [ +(s[0] + (m[0]-s[0])*.9).toFixed(1), +(s[1] + (m[1]-s[1])*.9).toFixed(1) ]; }
function qSVG0(q){
  function r(v){ return [ +v[0].toFixed(1), +v[1].toFixed(1) ]; }
  var R = rumpfPunkte(q), n = q.n, p = q.p, s = r(R.s), m = r(R.m), h = q.h || r(R.h);
  function limb(start, pts, hinten){
    var d = "M"+start[0]+" "+start[1];
    for(var i=0;i<pts.length;i+=2) d += "L"+pts[i]+" "+pts[i+1];
    var out = '<path'+(hinten ? ' class="lb"' : '')+' d="'+d+'"/>';
    if(start === p && pts.length >= 6){   // Bein mit Fußspitze: Ferse ergänzen
      var f = fersePunkt([pts[2], pts[3]], [pts[4], pts[5]]);
      out += '<path class="fs'+(hinten ? ' lb' : '')+'" d="M'+pts[2]+' '+pts[3]+'L'+f[0]+' '+f[1]+'"/>';
    }
    return out;
  }
  function hand(a, hinten){ return '<circle class="hd'+(hinten ? ' lb' : '')+'" cx="'+a[a.length-2]+'" cy="'+a[a.length-1]+'" r="3.3"/>'; }
  var b = brustBis(s, m);
  var rumpf = '<path class="tr" d="M'+p[0]+' '+p[1]+'L'+m[0]+' '+m[1]+'L'+s[0]+' '+s[1]+'"/><path class="br" d="M'+s[0]+' '+s[1]+'L'+b[0]+' '+b[1]+'"/>'+
    '<path class="nk" d="M'+s[0]+' '+s[1]+'L'+n[0]+' '+n[1]+'"/>';
  var MASKE = '<mask id="@M@" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140"><rect x="-20" y="-20" width="140" height="140" fill="#fff"/>';
  if(q.f && HALO_VORN_AB >= 0){
    var beine = "";
    q.l.forEach(function(l, i){ if(i>0) beine += limb(p, l, false); });
    if(q.l[0]) beine += limb(p, q.l[0], false);
    var kopfV = '<circle cx="'+h[0]+'" cy="'+h[1]+'" r="7"/>';
    if(!q.a.length) return q.x + rumpf + beine + kopfV;
    var haloV = function(a){
      if(a.length < 4) return "";
      var st = haloVornStart([a[0], a[1]], [a[2], a[3]]), d = "M"+(+st[0].toFixed(1))+" "+(+st[1].toFixed(1));
      for(var k=2;k<a.length;k+=2) d += "L"+a[k]+" "+a[k+1];
      return '<path d="'+d+'" stroke="#000" stroke-width="9" fill="none"/>';
    };
    var halos = "", hinterArme = "";
    q.a.forEach(function(a, i){ halos += haloV(a); if(i>0) hinterArme += limb(s, a, false) + hand(a, false); });
    var a0v = q.a[0], zweite = q.a.length > 1;
    return q.x + MASKE + halos + '</mask>' + (zweite ? MASKE.replace("@M@", "@M@b") + haloV(a0v) + '</mask>' : '') +
      '<g mask="url(#@M@)">'+rumpf+beine+'</g>'+kopfV+(zweite ? '<g mask="url(#@M@b)">'+hinterArme+'</g>' : '')+limb(s, a0v, false)+hand(a0v, false);
  }
  var koerper = q.f ? rumpf : "";
  q.l.forEach(function(l, i){ if(i>0) koerper += limb(p, l, !q.f); });
  q.a.forEach(function(a, i){ if(i>0) koerper += limb(s, a, !q.f) + hand(a, !q.f); });
  if(!q.f) koerper += rumpf;
  if(q.l[0]) koerper += limb(p, q.l[0], false);
  var kopf = '<circle cx="'+h[0]+'" cy="'+h[1]+'" r="7"/>';
  var a0 = q.a[0];
  if(!a0) return q.x + koerper + kopf;
  var hs = haloStart(s, a0), halo = "M"+hs[0]+" "+hs[1];
  for(var i=0;i<a0.length;i+=2) halo += "L"+a0[i]+" "+a0[i+1];
  return q.x + MASKE +
    '<path d="'+halo+'" stroke="#000" stroke-width="9" fill="none"/></mask><g mask="url(#@M@)">'+koerper+'</g>'+kopf+limb(s, a0, false)+hand(a0, false);
}
var illuMaskSeq = 0;
function illuIds(svg){ var id = "im"+(illuMaskSeq++); return svg.replace(/@M@/g, id); }

var ILLU_MATTE = '<rect class="illu-matte" x="14" y="3" width="72" height="94" rx="8"/>';
/* Gelenkprüfung: Ellbogen und Knie beugen nur in eine Richtung. Knickt in einer Seitenansicht ein Gelenk falsch herum
   (Ellbogen zum Kopf statt Richtung Füße usw.), wird es an der Linie Schulter–Hand bzw. Hüfte–Knöchel gespiegelt:
   Hand und Fuß bleiben, wo sie sind, Ober- und Unterarm behalten ihre Länge. Die Blickrichtung kommt aus blickRichtung.
   Ausgenommen sind Übungen, bei denen die Seitenansicht ein eingedrehtes Bein zeigt (Figure Four, Thomas-Dehnung). */
/* Tipp im Infofenster nur, wenn er etwas Neues sagt (2026-11-13, Kevin): ausgeblendet, wenn mindestens drei Viertel seiner Wörter schon in Anleitung,
   Haltung oder „Vermeiden“ stehen, oder wenn er nichtssagend ist (TIPP_LEER). Im Timer bleibt der Tipp als kurzes Stichwort. */
var TIPP_LEER = /^(alternierend|alternate legs|seitliche belastung|lateral loading|mobilität und kraft|mobility and strength|seitliche bauchmuskeln|side abs|obliques|klimmzug im untergriff|chin-up with underhand grip|gleichmäßiger rhythmus|steady rhythm|kontrolliertes tempo|controlled pace|controlled tempo|am boden, kontrolliert|on the floor, controlled|kontrollierte schritte|controlled steps|spannung halten|hold the tension|keep tension|aufrechte haltung|upright posture|stand tall|ganzkörper, kontrolliertes tempo|full body, controlled pace|rumpf stabil|keep your core stable|stabiler stand|stable stance)\.?$/i;
var TIPP_STOP = { und:1, oder:1, nicht:1, kein:1, keine:1, mit:1, ohne:1, der:1, die:1, das:1, den:1, dem:1, ein:1, eine:1, einen:1, auf:1, zum:1, zur:1, bei:1, vom:1, von:1, bis:1, nur:1, dann:1, sehr:1, auch:1, wie:1, bleibt:1, bleiben:1,
  and:1, the:1, your:1, with:1, without:1, not:1, don:1, for:1, from:1, only:1, then:1, very:1, also:1, stays:1, stay:1, keep:1, into:1, onto:1 };
function exTippZeigen(ex, lang){
  var h = ex.hint && typeof ex.hint === "object" ? (lang ? ex.hint.en : ex.hint.de) || tplText(ex.hint) : tplText(ex.hint); if(!h) return false;
  if(TIPP_LEER.test(String(h).trim())) return false;
  function woerter(s){ return String(s || "").toLowerCase().replace(/[^a-zäöüß ]/g, " ").split(/\s+/).filter(function(x){ return x.length >= 3 && !TIPP_STOP[x]; }); }
  function stamm(x){ return x.slice(0, Math.max(4, x.length - 2)); }
  var info = EX_INFO[ex.id], post = EX_POSTURE[ex.id];
  var ctx = woerter((info ? info[lang] : "")+" "+(post ? post[lang*2]+" "+post[lang*2+1] : "")).map(stamm);
  var hw = woerter(h); if(!hw.length) return false;
  var gedeckt = hw.filter(function(x){ return ctx.indexOf(stamm(x)) > -1; }).length/hw.length;
  return gedeckt < 0.75;
}
var GELENK_AUSNAHMEN = { "figure-four":1, "thomas-stretch":1, "chest-stretch":1, "spinal-twist":1, "butterfly-stretch":1, "wall-angel":1 };   // chest-stretch: die Korrektur klappte den Ellbogen nach oben an den Kopf (2026-11-13)
/* Hang-Übungen an der Stange schweben frei: ohne Bodenlinie, sonst wirkt der Hang wie Stehen (2026-12-13) */
var ILLU_OHNE_BODEN = { "muscle-ups":1, "neutral-grip-pull-up":1, "pull-ups":1, "chin-ups":1, "commando-pull-ups":1, "dead-hang":1, "active-hang":1, "scapular-pull-ups":1, "negative-pull-ups":1,
  "rung-pull-ups":1, "wide-grip-pull-up":1, "archer-pull-up":1, "chest-to-bar-pull-up":1, "weighted-pull-up":1, "hanging-knee-raise":1, "hanging-leg-raise":1,
  "hanging-leg-raise-twist":1, "hanging-l-sit":1, "toes-to-bar":1, "windshield-wipers":1, "monkey-bar-traverse":1, "skin-the-cat":1, "tuck-front-lever-hold":1 };
function illuBoden(id){ return ILLU_OHNE_BODEN[id] ? "" : '<path class="illu-floor" d="M6 91h88"/>'; }
/* Beide Seiten (2026-12-14, Seitenansicht 2026-12-15, Kacheln 2026-12-15 abends): Bei Übungen je Seite zeigen Übungsansicht und Kacheln beide Seiten im Wechsel, der Timer
   die Seite, die gerade dran ist (zuerst links).
   Seitenansicht: Die andere Seite ist der andere Arm bzw. das andere Bein - die Figur bleibt stehen, wie sie steht (vorderes und hinteres
   Glied tauschen, qTausch). Kevin: seitlich umdrehen ist fachlich falsch, man nimmt nur den anderen Arm.
   Vorder- und Draufsicht sowie Übungen, bei denen man sich für die andere Seite wirklich umdreht (ILLU_DREHT: auf der anderen Seite
   liegen, Anker seitlich): gespiegelt. Der Wechsel in der Übungsansicht blendet über statt zu klappen.
   ILLU_LINKS: Die Figur zeigt ungespiegelt die linke Seite (arbeitender, gedehnter oder belasteter Arm bzw. Bein; bei Seitstütz die
   Seite, auf der man liegt; bei Kabel- und Bandzug von der Seite die Seite des Geräts). Alle anderen zeigen ungespiegelt die rechte.
   ILLU_BEIDE: Der Ablauf wechselt die Seite schon selbst, dort wird nicht gespiegelt. */
var ILLU_LINKS = { "glute-kickback-cable":1, "glute-machine":1, "cable-lateral-raise":1, "hip-flexor-stretch":1, "calf-stretch":1, "neck-stretch":1,
  "shoulder-stretch":1, "triceps-stretch":1, "side-bend":1, "spinal-twist":1, "band-one-arm-press":1, "band-kneeling-twist":1, "band-side-triceps":1,
  "band-leg-abduction":1, "band-prone-leg-curl":1, "lean-away-lateral-raise":1, "one-arm-rear-delt-fly":1, "lateral-step-up":1, "fire-hydrant":1,
  "cable-hip-abduction":1, "kb-windmill":1, "db-one-arm-curl":1, "db-one-arm-lateral-raise-supported":1, "db-one-arm-shoulder-press":1,
  "db-one-arm-upright-row":1, "archer-pull-up":1, "suitcase-carry":1, "couch-stretch":1, "single-arm-db-snatch":1, "standing-hip-abduction":1,
  "clamshell":1, "reverse-clamshell":1, "band-standing-leg-curl":1, "band-hip-adduction":1, "kb-bottoms-up-press":1, "band-external-rotation":1,
  "standing-it-band-stretch":1, "thomas-stretch":1, "single-arm-plank":1, "single-arm-single-leg-plank":1 };
var ILLU_BEIDE = { "rotary-torso":1, "push-up-rotation":1, "db-walking-lunge":1, "single-leg-push-up":1 };
var ILLU_DREHT = { "pallof-press":1, "band-kneeling-twist":1, "band-clamshell":1, "clamshell":1, "reverse-clamshell":1, "side-lying-leg-raise":1,
  "side-lying-hip-adduction":1, "side-lying-external-rotation":1, "side-lying-internal-rotation":1, "sleeper-stretch":1, "side-lying-quad-stretch":1 };
function illuTauscht(id, view2){   // true: Seitenansicht - die andere Seite heißt anderes Glied, nicht umdrehen
  if(ILLU_DREHT[id]) return false;
  if(view2){ var V = ILLU_VIEW2[id]; return !!V && V.typ === "side"; }
  var k = ILLU_SEQ[id] ? ILLU_SEQ[id].k : ILLU_POSES[id];
  return !!(k && k[0] && !k[0].f);
}
/* Andere Seite in der Seitenansicht: vorderes und hinteres Glied tauschen; Marken der Bänder und Seile (h0/h1, f0/f1, k0/k1) gehen mit */
function qTausch(q){
  var r = qSwap(q);
  r.x = (q.x || "").replace(/data-bd="([^"]*)"/g, function(m, d){ return 'data-bd="'+d.replace(/\b([hfk])([01])\b/g, function(m2, g, i){ return g+(1 - +i); })+'"'; });
  return r;
}
var illuTauschCache = {};
function illuTauschSVG(id, view2){
  var key = id+(view2 ? "/2" : "");
  if(!illuTauschCache[key]){ var V = view2 ? ILLU_VIEW2[id] : null, q0 = V ? V.p[0] : ILLU_POSES[id][0]; illuTauschCache[key] = qSVG(qTausch(q0)); }
  return illuTauschCache[key];
}
var ILLU_WENDE = .5, ILLU_SPIEGEL = "matrix(-1 0 0 1 100 0)";   // Dauer des Seitenwechsels (s); Spiegelung um die Bildmitte
/* seite: "wechsel" (Übungsansicht) oder "left"/"right" (Timer). Ergebnis: "" (wie gezeichnet), andere Seite als "tausch" (Seitenansicht)
   oder "spiegel", im Wechsel "wechselT" (Seitenansicht) oder "wechsel" (gespiegelt, mit Überblendung) */
function illuSeitenModus(id, seite, view2){
  if(!seite || ILLU_BEIDE[id] || !ILLU_POSES[id]) return "";
  var tausch = illuTauscht(id, view2);
  if(seite === "wechsel"){ var ex = findExercise(id); return ex && ex.perSide ? (tausch ? "wechselT" : "wechsel") : ""; }
  return (seite === "left") !== !!ILLU_LINKS[id] ? (tausch ? "tausch" : "spiegel") : "";
}
/* Bildausschnitt (2026-12-13): Ragt bei einer Figur oben etwas an den Bildrand – Kopf mit dem Kinn über der Stange, Hantel oder
   Kettlebell über dem Kopf, Band-Anker, Springseil –, rutscht der ganze Ausschnitt samt Gerät und Boden so weit nach unten, dass oben
   1,5 Einheiten Luft bleiben. Die Figur bleibt gleich groß, unten bleibt alles im Bild. Werte aus der Prüfung aller Animationen
   (Kopf, Glieder mit Strichbreite, Geräte im echten SVG gemessen); Schlüssel "id/2" = zweite Ansicht. Absichtlich aus dem Bild
   laufende Teile (Kabeltürme, Latzug-Seile, Schienen der Multipresse) zählen nicht. */
var ILLU_TIEFER = {
  "active-hang":1.5, "alternate-leg-push-off":1.5, "arnold-press":0.5, "assisted-pullup":3.5, "band-assisted-pull-up":2.5, "band-calf-raise":2.5,
  "band-kneeling-crunch":5, "band-one-arm-press":1.5, "band-pull-down":4, "band-shoulder-press":1.5, "band-side-triceps":4,
  "band-triceps-pressdown":4, "barbell-overhead-press":6.5, "barbell-push-press":5.5, "barbell-thruster":3.5, "boxer-skip":1.5,
  "burpee-pull-ups":4.5, "cable-single-arm-shoulder-press":1.5, "calf-machine":1.5, "calf-raises":2.5, "chest-to-bar-pull-up":2.5, "chin-tuck":0.5,
  "chin-ups":2.5, "clean-and-press":4.5, "commando-pull-ups":2.5, "commando-pull-ups/2":4, "db-alternating-press":1.5, "db-calf-raise":2.5,
  "db-front-raise-overhead":2.5, "db-one-arm-shoulder-press":1.5, "db-one-arm-triceps-extension":1.5, "db-step-ups":1.5, "db-thruster":2.5,
  "double-unders":1.5, "front-raise-overhead":2.5, "hanging-leg-raise-twist":3, "jump-rope":1.5, "jump-rope-high-knees":1.5, "kb-bottoms-up-press":1,
  "kb-double-push-press":3, "kb-halo":3.5, "kb-overhead-squat":2, "kb-press":3.5, "kb-snatch":4.5, "kb-windmill":1.5, "lateral-shuffle":0.5,
  "monkey-bar-traverse":1.5, "neck-stretch":2, "negative-pull-ups":2.5, "neutral-grip-pull-up":3.5, "overhead-squat":1, "pogo-hops":0.5,
  "pull-ups":2.5, "push-press":2.5, "reverse-snow-angels/2":1, "rung-pull-ups":2, "shoulder-press":2.5,
  "shoulder-press/2":2.5, "shrugs":1.5, "single-arm-db-snatch":1.5, "single-leg-calf-raise":2.5, "single-leg-hop":3.5, "single-leg-push-off":1.5,
  "smith-calf-raise":1.5, "smith-overhead-press":5.5, "smith-shrug":1.5, "standing-it-band-stretch":2, "star-jumps":1, "stick-internal-rotation":0.5,
  "triceps-curls":2.5, "turkish-get-up":3.5, "waiters-carry":4, "wall-angel":3, "wall-angel/2":3, "warrior-i":1, "weighted-pull-up":3.5,
  "wide-grip-pull-up":3.5 };
function illuViewBox(exId, view2){ var d = ILLU_TIEFER[exId + (view2 ? "/2" : "")] || 0; return d ? "0 " + (-d) + " 100 100" : "0 0 100 100"; }
function gelenkeRichten(qs){
  if(!qs.length || qs[0].f) return qs;
  var P = qs.map(function(q){ var r = rigFromPose(q); return rigPoints(r, r, 0); });
  var blick = blickRichtung(P);
  if(!blick) return qs;
  function w(o, a, b){ var ux = a[0]-o[0], uy = a[1]-o[1], vx = b[0]-a[0], vy = b[1]-a[1]; return Math.atan2(ux*vy-uy*vx, ux*vx+uy*vy); }
  function spiegel(o, e, h){
    var dx = h[0]-o[0], dy = h[1]-o[1], L = dx*dx + dy*dy || 1, k = ((e[0]-o[0])*dx + (e[1]-o[1])*dy)/L;
    return [ +(2*(o[0] + dx*k) - e[0]).toFixed(1), +(2*(o[1] + dy*k) - e[1]).toFixed(1) ];
  }
  var grenze = 12*Math.PI/180;
  return qs.map(function(q){
    var s = rumpfPunkte(q).s, neu = null;
    function kopie(){ if(!neu) neu = qWith(q, { a:q.a.map(function(x){ return x.slice(); }), l:q.l.map(function(x){ return x.slice(); }) }); return neu; }
    q.a.forEach(function(a, i){
      if(a.length !== 4) return;
      var g = w(s, [a[0], a[1]], [a[2], a[3]]);
      if(Math.sign(g) !== blick && Math.abs(g) > grenze){ var e = spiegel(s, [a[0], a[1]], [a[2], a[3]]); var z = kopie().a[i]; z[0] = e[0]; z[1] = e[1]; }
    });
    q.l.forEach(function(l, i){
      if(l.length < 4) return;
      var g = w(q.p, [l[0], l[1]], [l[2], l[3]]);
      if(Math.sign(g) !== -blick && Math.abs(g) > grenze){ var e = spiegel(q.p, [l[0], l[1]], [l[2], l[3]]); var z = kopie().l[i]; z[0] = e[0]; z[1] = e[1]; }
    });
    return neu || q;
  });
}
Object.keys(ILLU_POSES).forEach(function(id){
  if(GELENK_AUSNAHMEN[id]) return;
  var seq = ILLU_SEQ[id], pp = ILLU_POSES[id];
  if(seq){
    var alt = seq.k.slice(), neu = gelenkeRichten(alt);
    seq.k = neu;
    ILLU_POSES[id] = pp.map(function(q){ var i = alt.indexOf(q); return i < 0 ? q : neu[i]; });
  } else {
    var r = gelenkeRichten(pp.filter(Boolean));
    ILLU_POSES[id] = [ r[0], pp[1] ? r[1] : pp[1] ];
  }
});
Object.keys(ILLU_VIEW2).forEach(function(id){
  if(GELENK_AUSNAHMEN[id]) return;
  var v = ILLU_VIEW2[id];
  if(v.seq) v.seq.k = gelenkeRichten(v.seq.k.slice());
  if(v.p){ var r = gelenkeRichten(v.p.filter(Boolean)); v.p = [ r[0], v.p[1] ? r[1] : v.p[1] ]; }
});
var ILLU = {}, ILLU2 = {};
/* Kevin 28.12. („läuft stockend“): die Figuren aller 620 Übungen zu zeichnen war der größte Brocken beim Öffnen der App. Jede entsteht jetzt erst, wenn sie zum ersten Mal gebraucht wird. */
function illuFaul(o, id, bauen){
  Object.defineProperty(o, id, { configurable:true, enumerable:true, get:function(){
    var v = bauen(); Object.defineProperty(o, id, { value:v, writable:true, enumerable:true, configurable:true }); return v;
  } });
}
Object.keys(ILLU_POSES).forEach(function(id){
  illuFaul(ILLU, id, function(){ var pp = ILLU_POSES[id]; return [ qSVG(pp[0]), pp[1] ? qSVG(pp[1]) : null ]; });
});
Object.keys(ILLU_VIEW2).forEach(function(id){
  illuFaul(ILLU2, id, function(){ var v = ILLU_VIEW2[id]; return [ qSVG(v.p[0]), v.p[1] ? qSVG(v.p[1]) : null ]; });
});
function illuStillHTML(exId, cls){
  var p = ILLU[exId];
  if(!p) return "";
  return '<svg class="illu still '+(cls||"")+'" viewBox="'+illuViewBox(exId)+'" aria-hidden="true">'+
    illuBoden(exId)+'<g class="pose-a">'+illuIds(p[0])+'</g></svg>';
}
/* Bewegte Figur: zunächst Pose A als Standbild; sobald das SVG im Dokument hängt, baut
   illuSetup() daraus ein Skelett, das zwischen den Posen nur die Gelenkwinkel dreht. */
var illuReduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
/* Entwicklungshilfe zum Prüfen der Figuren: nur mit ?dev in der Adresse (kein Einfluss auf die App) */
if(/[?&](dev|schnelltest)\b/.test(location.search)) window.BLOC_DEV = { qSVG:qSVG, illuIds:illuIds, POSES:ILLU_POSES, SEQ:ILLU_SEQ, kkUnbekannt:function(){ return kkUnbekannt(); } };   // schnelltest: der Test prüft damit die Muskelnamen
function illuHTML(exId, cls, view2, seite){
  var p = view2 ? ILLU2[exId] : ILLU[exId];
  if(!p) return "";
  if(seite === undefined && /(^|\s)(fig-illu|lib-illu|pg-fig)(\s|$)/.test(cls || "")) seite = "wechsel";   // Kacheln zeigen beide Seiten wie die Übungsansicht (Kevin 15.12.)
  var modus = illuSeitenModus(exId, seite, view2);   // Übungen je Seite: siehe ILLU_LINKS
  var anim = (p[1] || modus === "wechsel" || modus === "wechselT") && !illuReduced, oben = view2 && ILLU_VIEW2[exId].typ === "top";
  var figur = '<g class="pose-a">'+illuIds(modus === "tausch" ? illuTauschSVG(exId, view2) : p[0])+'</g>';
  if(modus === "spiegel") figur = '<g class="illu-seite" transform="'+ILLU_SPIEGEL+'">'+figur+'</g>';
  return '<svg class="illu '+(cls||"")+(anim ? " illu-anim" : " still")+'"'+(anim ? ' data-ex="'+exId+'"'+(view2 ? ' data-view="2"' : '')+(modus ? ' data-seite="'+modus+'"' : '') : '')+' viewBox="'+illuViewBox(exId, view2)+'" aria-hidden="true">'+
    (oben ? ILLU_MATTE : illuBoden(exId))+figur+'</svg>';
}

/* ---------- Skelett-Animation ----------
   Jede Pose wird in ein Skelett zerlegt: Wurzel in der Hüfte, Wirbelsäule mit absolutem Winkel,
   daran Kopf, Beine (Oberschenkel → Unterschenkel → Fuß) und Arme ab der Schulter (Oberarm →
   Unterarm), jeweils mit Winkel relativ zum Elternknochen. Animiert werden nur diese Winkel
   (auf dem kürzesten Weg) - so bleiben Gliedmaßen gleich lang und drehen natürlich um ihre
   Gelenke, statt zwischen zwei Posen überzublenden. Geräte in der Hand wandern mit der Hand. */
function rigFromPose(q){
  var R = rumpfPunkte(q), p = q.p, m = R.m, s = R.s, n = q.n, h = R.h;
  function wl(a, b){ return [ Math.atan2(b[1]-a[1], b[0]-a[0]), Math.sqrt(Math.pow(b[0]-a[0],2)+Math.pow(b[1]-a[1],2)) ]; }
  /* Gelenkkette des Rumpfs: Lendenwirbelsäule (absolut), Brustwirbelsäule, Hals, Kopf (jeweils relativ zum Vorgänger) */
  var lo = wl(p, m), up = wl(m, s), nk = wl(s, n), hd = wl(n, h);
  var sa = lo[0], ua = up[0];
  function kette(start, pts, pa0){
    var out = [], prev = start, pa = pa0;
    for(var i=0;i+1<pts.length;i+=2){
      var a = Math.atan2(pts[i+1]-prev[1], pts[i]-prev[0]);
      out.push({ rel:a-pa, len:Math.sqrt(Math.pow(pts[i]-prev[0],2)+Math.pow(pts[i+1]-prev[1],2)) });
      pa = a; prev = [pts[i], pts[i+1]];
    }
    return out;
  }
  return { p:p.slice(), sa:sa, sl:lo[1], up:{ rel:ua-sa, len:up[1] }, neck:{ rel:nk[0]-ua, len:nk[1] },
           head:{ rel:hd[0]-nk[0], len:hd[1] },
           legs:q.l.map(function(l){ return kette(p, l, sa); }), arms:q.a.map(function(a){ return kette(s, a, ua); }) };
}
/* Fehlt in einer Pose ein Glied, liegt es wie im Standbild deckungsgleich auf dem ersten (beide Beine bzw. Arme zusammen).
   Früher kam es aus der anderen Pose - dann stand z. B. im Ausfallschritt das hintere Bein schon im Stand hinten,
   oder ein Bein bewegte sich gar nicht (2026-12-13). Fehlt nur ein Fuß, kommt er weiter aus der anderen Pose. */
function rigAlign(A, B){
  function glieder(la, lb){
    var n = Math.max(la.length, lb.length), a = [], b = [];
    for(var i=0;i<n;i++){
      var ka = la[i] || la[0] || lb[i], kb = lb[i] || lb[0] || la[i], m = Math.max(ka.length, kb.length), xa = [], xb = [];
      for(var j=0;j<m;j++){ xa.push(ka[j] || kb[j]); xb.push(kb[j] || ka[j]); }
      a.push(xa); b.push(xb);
    }
    return [a, b];
  }
  var l = glieder(A.legs, B.legs), r = glieder(A.arms, B.arms);
  A.legs = l[0]; B.legs = l[1]; A.arms = r[0]; B.arms = r[1];
}
function angLerp(a, b, t){
  var d = b - a;
  d = ((d + Math.PI) % (2*Math.PI) + 2*Math.PI) % (2*Math.PI) - Math.PI;
  return a + d*t;
}
/* Ellbogen und Knie knicken nur in eine Richtung. Ist bekannt, wohin die Figur schaut (A.face, siehe blickRichtung),
   wird der Gelenkwinkel nicht auf dem kürzesten Weg überblendet, sondern über die Beugeseite - so klappt ein Arm,
   der in einer Pose fast ganz gebeugt ist, beim Übergang nicht über die Streckung nach hinten durch. */
function gelenkLerp(a, b, t, sg){
  if(!sg) return angLerp(a, b, t);
  function v(x){ x = sg*x; while(x < -Math.PI/2) x += 2*Math.PI; while(x >= Math.PI*1.5) x -= 2*Math.PI; return x; }
  var va = v(a), vb = v(b);
  if(Math.abs(vb - va) > 3.5) return angLerp(a, b, t);   // über 200°: eine Pose ist ungenau gezeichnet - lieber der kurze Weg als ein Überschlag
  return sg*(va + (vb-va)*t);
}
/* Blickrichtung einer Seitenansicht aus den Punkten aller Phasen: +1 / -1 (Vorzeichen der Ellbogenbeugung), 0 = unbekannt.
   Erste Wahl ist ein deutlich gebeugtes Knie (zeigt nach vorn), sonst die Fußspitze (zeigt ebenfalls nach vorn;
   bei gestreckten Füßen im Liegen ist sie unsicher, darum nur zweite Wahl). */
function blickRichtung(Ps){
  function w(o, a, b){ var ux = a[0]-o[0], uy = a[1]-o[1], vx = b[0]-a[0], vy = b[1]-a[1]; return Math.atan2(ux*vy-uy*vx, ux*vx+uy*vy); }
  var knie = 0, fuss = 0;
  Ps.forEach(function(P){ P.legs.forEach(function(l){
    if(l.length >= 2){ var k = w(P.p, l[0], l[1]); if(Math.abs(k) > .45) knie -= k; }
    if(l.length >= 3){ var a = w(l[0], l[1], l[2]); if(Math.abs(a) > .6) fuss += Math.sign(a); }
  }); });
  return Math.sign(knie) || Math.sign(fuss);
}
function rigPoints(A, B, t){
  function L(a, b){ return a + (b-a)*t; }
  var p = [ L(A.p[0], B.p[0]), L(A.p[1], B.p[1]) ];
  function vor(o, a, l){ return [ o[0] + Math.cos(a)*l, o[1] + Math.sin(a)*l ]; }
  var sa = angLerp(A.sa, B.sa, t), m = vor(p, sa, L(A.sl, B.sl));
  var ua = sa + angLerp(A.up.rel, B.up.rel, t), s = vor(m, ua, L(A.up.len, B.up.len));
  var na = ua + angLerp(A.neck.rel, B.neck.rel, t), n = vor(s, na, L(A.neck.len, B.neck.len));
  var ha = na + angLerp(A.head.rel, B.head.rel, t), hl = L(A.head.len, B.head.len);
  /* i 1 = Knie/Ellbogen; i 2 = Fuß: das Sprunggelenk knickt nur nach vorn (Fußspitze nie Richtung Wade), darum dort das umgekehrte Vorzeichen */
  function kette(start, ka, kb, pa0, sg, bein){
    var pts = [], prev = start, pa = pa0;
    for(var i=0;i<ka.length;i++){
      var a = pa + (i === 1 ? gelenkLerp(ka[i].rel, kb[i].rel, t, sg) : i === 2 && bein ? gelenkLerp(ka[i].rel, kb[i].rel, t, -sg) : angLerp(ka[i].rel, kb[i].rel, t)), l = L(ka[i].len, kb[i].len);
      prev = [ prev[0] + Math.cos(a)*l, prev[1] + Math.sin(a)*l ];
      pts.push(prev); pa = a;
    }
    return pts;
  }
  return { p:p, m:m, n:n, s:s, h:vor(n, ha, hl),
           legs:A.legs.map(function(k, i){ return kette(p, k, B.legs[i], sa, -(A.face || 0), true); }),
           arms:A.arms.map(function(k, i){ return kette(s, k, B.arms[i], ua, A.face || 0); }) };
}
/* Geräte, die die Hand hält (Hantel, Kettlebell), stecken in <g class="gh" data-at="x,y">,
   Polster und Platten am Fuß (Beinstrecker, Schlitten) in <g class="gf" data-at="x,y"> */
function gearSplit(x){
  var hand = [], fest = (x || "").replace(/<g class="(gh|gf)" data-at="([\d.\-]+),([\d.\-]+)">([\s\S]*?)<\/g>/g, function(m, art, gx, gy, inner){
    hand.push({ at:[+gx, +gy], svg:m, fuss:art === "gf" });
    return "";
  });
  return { fest:fest, hand:hand };
}
function ptsD(start, pts){
  var d = "M"+start[0].toFixed(1)+" "+start[1].toFixed(1);
  pts.forEach(function(q){ d += "L"+q[0].toFixed(1)+" "+q[1].toFixed(1); });
  return d;
}
/* Widerstandsband in der Animation: Linien mit data-bd (Marken: h = Hand, f = Fuß, k = Knie, sonst fester Punkt) werden aus den festen Geräteteilen
   gelöst und in jedem Bild neu gezeichnet. Je länger das Band, desto dünner (gedehnt); ist es kürzer als in Ruhe, hängt es leicht durch. */
function bandSplit(gs){
  var re = /<path class="ip gb( gv| gk)?" d="[^"]*" data-bd="([^"]+)"\/>/g, alle = [];
  gs.forEach(function(g){
    var l = [];
    g.fest.replace(re, function(m, v, d){
      var arr = d.split("|").map(function(s){
        var m2 = /^([hfk])(\d)$/.exec(s);
        if(m2) return { a:m2[1], i:+m2[2] };
        var xy = s.split(","); return { x:+xy[0], y:+xy[1] };
      }); arr.v = v === " gv"; arr.kabel = v === " gk"; l.push(arr);
      return m;
    });
    alle.push(l);
  });
  var n = alle[0].length;
  if(!n || alle.some(function(l){ return l.length !== n || l.some(function(b, i){ return b.length !== alle[0][i].length; }); })) return null;
  gs.forEach(function(g){ g.fest = g.fest.replace(re, ""); });
  return alle;   // alle[Pose][Band] = Marken
}
function bandPunkte(spez, P){
  return spez.map(function(m){
    if(m.a === "h"){ var a = P.arms[m.i] || P.arms[0]; return a[a.length-1]; }
    if(m.a === "f"){ var l = P.legs[m.i] || P.legs[0]; return l[Math.min(1, l.length-1)]; }
    if(m.a === "k"){ var l2 = P.legs[m.i] || P.legs[0]; return l2[0]; }
    return [m.x, m.y];
  });
}
function bandLaenge(pts){ var L = 0; for(var i=1;i<pts.length;i++) L += Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]); return L; }
function bandPfad(pts, ruhe){
  var L = bandLaenge(pts), hang = Math.max(0, ruhe*1.08 - L)*.5, d = "M"+pts[0][0].toFixed(1)+" "+pts[0][1].toFixed(1);
  for(var i=1;i<pts.length;i++){
    var a = pts[i-1], b = pts[i], sl = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1;
    if(hang > .6){
      var nx = -(b[1]-a[1])/sl, ny = (b[0]-a[0])/sl, s = hang*sl/(L || 1);
      if(ny < 0){ nx = -nx; ny = -ny; }   // Durchhang nach unten
      d += "Q"+((a[0]+b[0])/2 + nx*s).toFixed(1)+" "+((a[1]+b[1])/2 + ny*s).toFixed(1)+" "+b[0].toFixed(1)+" "+b[1].toFixed(1);
    } else d += "L"+b[0].toFixed(1)+" "+b[1].toFixed(1);
  }
  return { d:d, w:Math.max(1.5, Math.min(2.8, 2.6*Math.pow(ruhe*1.08/Math.max(L, 1), .9))) };
}
var illuFigs = [], illuRaf = 0, illuIO = null, illuSeq = 0;
function illuSetup(svg){
  svg.setAttribute("data-rig", "1");
  var id = svg.getAttribute("data-ex"), view2 = svg.getAttribute("data-view") === "2", seite = svg.getAttribute("data-seite") || "";   // seite: siehe illuSeitenModus
  var seq = view2 ? (ILLU_VIEW2[id] || {}).seq : ILLU_SEQ[id];
  var pp = view2 ? (ILLU_VIEW2[id] || {}).p : ILLU_POSES[id];
  if(!seq && (!pp || (!pp[1] && seite !== "wechsel" && seite !== "wechselT"))) return;   // Standbild je Seite: wechselt trotzdem die Seite
  /* Phasen: zwei Posen pendeln hin und her; Abläufe (ILLU_SEQ) laufen reihum durch */
  var qs = seq ? seq.k : [pp[0], pp[1] || pp[0]];
  var times = seq ? seq.t : pp[1] ? [[ILLU_HOLD_A, ILLU_MOVE], [ILLU_HOLD_B, ILLU_MOVE]] : [[1.2, 0], [1.2, 0]];   // Standbild: 2,4 s je Seite
  if(seite === "tausch") qs = qs.map(qTausch);   // Seitenansicht, andere Seite: vorderes und hinteres Glied tauschen (die Figur dreht sich nicht um)
  var wechsel = seite === "wechsel" || seite === "wechselT", huelle = wechsel || seite === "spiegel", lagen = seite === "wechselT";
  var rig = illuRig(qs, !ILLU_OHNE_BODEN[id] && !(view2 && ILLU_VIEW2[id].typ === "top"), !!GELENK_AUSNAHMEN[id]), R = rig.R, P = rig.P;
  var gs = qs.map(function(q){ return gearSplit(q.x); });
  var bands = bandSplit(gs);   // Band-Linien laufen mit den Gliedern mit (siehe bandSplit)
  function naechsteHand(pts, at){
    var best = 0, bd = Infinity;
    pts.arms.forEach(function(k, i){
      var e = k[k.length-1], d = Math.pow(e[0]-at[0],2) + Math.pow(e[1]-at[1],2);
      if(d < bd){ bd = d; best = i; }
    });
    return best;
  }
  function naechsterFuss(pts, at){
    var best = [0, 0], bd = Infinity;
    pts.legs.forEach(function(k, i){ k.forEach(function(e, j){
      var d = Math.pow(e[0]-at[0],2) + Math.pow(e[1]-at[1],2);
      if(d < bd){ bd = d; best = [i, j]; }
    }); });
    return best;
  }
  function anker(pt, g){ if(g.leg != null){ return pt.legs[g.leg][g.pt]; } var hk = pt.arms[g.arm]; return hk[hk.length-1]; }
  var gears = gs[0].hand.map(function(g, i){
    var gg = { at:g.at, svg:g.svg };
    if(g.fuss){ var f = naechsterFuss(P[0], g.at); gg.leg = f[0]; gg.pt = f[1]; gg.arm = -1; }
    else gg.arm = naechsteHand(P[0], g.at);
    var o = P.map(function(pt, k){
      var e = anker(pt, gg), at = gs[k].hand[i] ? gs[k].hand[i].at : null;
      return at ? [ at[0]-e[0], at[1]-e[1] ] : null;
    });
    gg.o = o.map(function(v){ return v || o[0]; });
    return gg;
  });
  var frontal = !!qs[0].f;
  var boden = view2 && ILLU_VIEW2[id].typ === "top" ? ILLU_MATTE : illuBoden(id), html = "";   // Boden und Matte bleiben beim Seitenwechsel stehen
  var gleich = gs.every(function(g){ return g.fest === gs[0].fest; });
  if(gleich || gs.length > 2) html += gs[0].fest;
  else html += '<g class="gx-a">'+gs[0].fest+'</g><g class="gx-b" style="opacity:0">'+gs[1].fest+'</g>';
  var bandVorn = "";   // Bänder mit gv liegen vor dem Körper (z. B. zwischen den Händen vor der Brust)
  if(bands) bands[0].forEach(function(b, i){ var el = '<path class="ip gb'+(b.kabel ? ' gk' : '')+'" data-band="'+i+'"/>'; if(b.v) bandVorn += el; else html += el; });
  var vorn = "", vornAndere = "", gleichVorn = frontal && HALO_VORN_AB >= 0;   // Vorderansicht: Geräte beider Hände/Füße vor dem Körper (sonst lag eine Hantel davor, die andere dahinter)
  var gHinten = "";   // wechselT: Geräte hinter dem Körper in eigener Lage (illuGeraeteLage)
  gears.forEach(function(g, i){
    var el = '<g class="gear" data-g="'+i+'">'+g.svg+'</g>';
    if(g.arm === 0 || g.leg === 0) vorn += el; else if(gleichVorn && (g.arm > 0 || g.leg > 0)) vornAndere += el; else if(lagen) gHinten += el; else html += el;
  });
  if(lagen){ html += '<g class="gl-h">'+gHinten+'</g>'; vorn = '<g class="gl-v">'+vorn+'</g>'; }
  vorn = vornAndere + vorn + bandVorn;
  var A = R[0];
  var hinten = frontal ? '' : ' class="lb"', hintenHand = frontal ? ' class="hd"' : ' class="hd lb"';
  var mid = "im"+(illuMaskSeq++), rumpf = '<path class="tr" data-spine="1"/><path class="br" data-brust="1"/><path class="nk" data-neck="1"/>';
  var koerper = frontal ? rumpf : "";
  var hintenFerse = frontal ? ' class="fs"' : ' class="fs lb"';
  var vornNeu = frontal && HALO_VORN_AB >= 0, hinterArme = "";   // Vorderansicht: siehe HALO_VORN_AB
  A.legs.forEach(function(k, i){ if(i>0) koerper += '<path'+hinten+' data-leg="'+i+'"/>'+(k.length >= 3 ? '<path'+hintenFerse+' data-ferse="'+i+'"/>' : ''); });
  A.arms.forEach(function(k, i){ if(i>0){ var el = '<path'+hinten+' data-arm="'+i+'"/><circle'+hintenHand+' r="3.3" data-hand="'+i+'"/>'; if(vornNeu) hinterArme += el; else koerper += el; } });
  if(!frontal) koerper += rumpf;
  if(A.legs.length) koerper += '<path data-leg="0"/>'+(A.legs[0].length >= 3 ? '<path class="fs" data-ferse="0"/>' : '');
  var kopf = '<circle data-head="1" r="7"/>';
  var maske = function(id, inhalt){ return '<mask id="'+id+'" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140"><rect x="-20" y="-20" width="140" height="140" fill="#fff"/>'+inhalt+'</mask>'; };
  var haloEl = function(i){ return '<path data-halo="'+i+'" stroke="#000" stroke-width="9" fill="none"/>'; };
  if(A.arms.length && vornNeu){
    html += maske(mid, A.arms.map(function(k, i){ return haloEl(i); }).join("")) + (hinterArme ? maske(mid+"b", haloEl(0)) : "") +
      '<g mask="url(#'+mid+')">'+koerper+'</g>'+kopf+(hinterArme ? '<g mask="url(#'+mid+'b)">'+hinterArme+'</g>' : '')+
      '<path data-arm="0"/><circle class="hd" r="3.3" data-hand="0"/>' + vorn;
  } else if(A.arms.length){
    html += maske(mid, haloEl(0)) + '<g mask="url(#'+mid+')">'+koerper+'</g>'+kopf+
      '<path data-arm="0"/><circle class="hd" r="3.3" data-hand="0"/>' + vorn;
  } else html += koerper + kopf + vorn;
  svg.innerHTML = boden + (huelle ? '<g class="illu-seite"'+(seite === "spiegel" ? ' transform="'+ILLU_SPIEGEL+'"' : '')+'>'+html+'</g>' : html);
  var fig = { svg:svg, R:R, times:times, gears:gears, vis:true, seq:illuSeq++,
              speed: seq ? 1 : (findExercise(id) || {}).main === "ausdauer" ? .7 : 1,
              legs:[], arms:[], gearEls:[],
              spine:svg.querySelector("[data-spine]"), head:svg.querySelector("[data-head]"),
              neck:svg.querySelector("[data-neck]"), brust:svg.querySelector("[data-brust]"), fersen:[], halos:[].slice.call(svg.querySelectorAll("[data-halo]")), vornNeu:vornNeu, hands:[],
              gxa:svg.querySelector(".gx-a"), gxb:svg.querySelector(".gx-b"), bands:bands, bandEls:[], bandRuhe:[],
              seiteEl:wechsel ? svg.querySelector(".illu-seite") : null, wechsel:wechsel, tauschW:lagen, seiteJetzt:1, seiteGesetzt:1, blende:-1,
              permA:A.arms.map(function(k, i){ return A.arms.length-1-i; }), permL:A.legs.map(function(k, i){ return A.legs.length-1-i; }),
              glV:lagen ? svg.querySelector(".gl-v") : null, glH:lagen ? svg.querySelector(".gl-h") : null };
  A.legs.forEach(function(k, i){ fig.legs[i] = svg.querySelector('[data-leg="'+i+'"]'); fig.fersen[i] = svg.querySelector('[data-ferse="'+i+'"]'); });
  A.arms.forEach(function(k, i){ fig.arms[i] = svg.querySelector('[data-arm="'+i+'"]'); fig.hands[i] = svg.querySelector('[data-hand="'+i+'"]'); });
  gears.forEach(function(g, i){ fig.gearEls[i] = svg.querySelector('[data-g="'+i+'"]'); });
  if(bands) bands[0].forEach(function(b, i){
    fig.bandEls[i] = svg.querySelector('[data-band="'+i+'"]');
    fig.bandRuhe[i] = Math.min.apply(null, bands.map(function(sp, k){ return bandLaenge(bandPunkte(sp[i], P[k])); }));
  });
  /* Hände und Füße mit festem Halt (Stange, Bank, Boden) folgen ihrem Weg, statt mitzudrehen; Boden: siehe illuPunkte */
  fig.wege = rig.wege; fig.boden = rig.boden; fig.sgArm = rig.sgArm; fig.sgBein = rig.sgBein;
  illuDraw(fig, { i:0, j:1 % R.length, t:0 });
  illuFigs.push(fig);
  if(illuIO) illuIO.observe(svg);
  if(!illuRaf) illuRaf = requestAnimationFrame(illuFrame);
}
/* Hand festhalten: Die Winkel-Überblendung lässt die Hand zwischen zwei Posen vom Griffpunkt abweichen (z. B. an der Klimmzugstange).
   Liegt die Hand an beiden Enden eines Übergangs am selben Punkt (siehe illuRig), wird der Ellbogen per Zwei-Gelenk-Rechnung (Oberarm/Unterarm-Länge bleiben)
   so gesetzt, dass die Hand genau dort bleibt; von den zwei möglichen Ellbogen-Lagen gewinnt die, die der Überblendung am nächsten ist. */
function handFest(s, arm, ziel, sg){
  var el = arm[0], a = Math.hypot(el[0]-s[0], el[1]-s[1]), b = Math.hypot(arm[1][0]-el[0], arm[1][1]-el[1]);
  var dx = ziel[0]-s[0], dy = ziel[1]-s[1], d = Math.hypot(dx, dy) || 1e-6;
  d = Math.max(Math.abs(a-b) + 1e-3, Math.min(a + b - 1e-3, d));
  var ux = dx/Math.hypot(dx, dy || 1e-6), uy = dy/Math.hypot(dx || 1e-6, dy);
  var x = (a*a - b*b + d*d)/(2*d), h = Math.sqrt(Math.max(0, a*a - x*x));
  var bx = s[0] + ux*x, by = s[1] + uy*x;
  var e1 = [ bx - uy*h, by + ux*h ], e2 = [ bx + uy*h, by - ux*h ];
  var e = Math.hypot(e1[0]-el[0], e1[1]-el[1]) <= Math.hypot(e2[0]-el[0], e2[1]-el[1]) ? e1 : e2;
  /* sg: Beugeseite aus der Blickrichtung (Ellbogen und Knie knicken nur in eine Richtung) - ohne sg die Lage, die der Überblendung am nächsten ist */
  if(sg){ var k1 = (e1[0]-s[0])*(ziel[1]-e1[1]) - (e1[1]-s[1])*(ziel[0]-e1[0]); e = Math.sign(k1) === sg ? e1 : e2; }
  return [ e, [ ziel[0], ziel[1] ] ];
}
/* Glied mit festem Halt: Hand bzw. Knöchel läuft auf einer Geraden von Pose zu Pose (auf dem Boden mit kleinem Bogen, wenn der Fuß
   umgesetzt wird - Schritt, Sprung), Ellbogen bzw. Knie per Zwei-Gelenk-Rechnung. Die Fußspitze bleibt liegen oder dreht
   zwischen den beiden Fußstellungen. Ohne das drehten Fuß und Unterschenkel zwischen zwei Bodenposen durch den Boden (Burpee, Ausfallschritt). */
function gliedWeg(s, k, z, t, sg){
  var ziel = [ z.a[0] + (z.b[0]-z.a[0])*t, z.a[1] + (z.b[1]-z.a[1])*t - z.hub*Math.sin(Math.PI*t) ];
  var e = handFest(s, [k[0], k[1]], ziel, sg), out = [e[0], e[1]];
  if(k.length > 2){
    if(z.fs) out.push([z.fs[0], z.fs[1]]);
    else if(z.va){
      var wi = angLerp(Math.atan2(z.va[1], z.va[0]), Math.atan2(z.vb[1], z.vb[0]), t);
      var la = Math.hypot(z.va[0], z.va[1]), l = la + (Math.hypot(z.vb[0], z.vb[1]) - la)*t;
      out.push([ e[1][0] + Math.cos(wi)*l, e[1][1] + Math.sin(wi)*l ]);
    } else out.push([ k[2][0] + e[1][0] - k[1][0], k[2][1] + e[1][1] - k[1][1] ]);
  }
  return out;
}
var ILLU_BODEN_Y = 89.6;
/* Rig einer Figur aus ihren Phasen (App und Prüfseiten rechnen gleich): Winkelgerüste, Blickrichtung und je Übergang die Wege
   der Hände und Füße, die festen Halt haben - an beiden Enden am selben Punkt (Stange, Bank) oder an beiden Enden auf dem Boden. */
function illuRig(qs, boden, frei){
  var R = qs.map(rigFromPose);
  for(var pass=0; pass<2; pass++) for(var k=1; k<R.length; k++) rigAlign(R[0], R[k]);
  var P = R.map(function(r){ return rigPoints(r, r, 0); }), face = 0;
  if(!qs[0].f){ face = blickRichtung(P); R.forEach(function(r){ r.face = face; }); }
  function gleich(a, b){ return !!a && !!b && Math.abs(a[0]-b[0]) < .6 && Math.abs(a[1]-b[1]) < .6; }
  function unten(pt){ return !!pt && pt[1] >= 87.5; }
  function weg(ca, cb, bein){
    if(!ca || !cb || (bein ? ca.length < 2 : ca.length !== 2)) return null;
    var ea = ca[1], eb = cb[1], fa = bein ? ca[2] : null, fb = bein ? cb[2] : null, fest = gleich(ea, eb);
    if(!fest && !(boden && (unten(ea) || unten(fa)) && (unten(eb) || unten(fb)))) return null;
    var d = Math.hypot(eb[0]-ea[0], eb[1]-ea[1]), z = { a:ea, b:eb, hub:0 };
    if(!fest && d > 2 && !(fa && gleich(fa, fb))) z.hub = Math.min(bein ? 6 : 4, d*(bein ? .2 : .15));
    if(fa && fb){ z.fs = gleich(fa, fb) ? fa : null; z.va = [fa[0]-ea[0], fa[1]-ea[1]]; z.vb = [fb[0]-eb[0], fb[1]-eb[1]]; }
    return z;
  }
  var K = R.length;
  var wege = P.map(function(pa, k){
    var pb = P[(k+1) % K];
    return { arms:pa.arms.map(function(a, i){ return weg(a, pb.arms[i], false); }),
             legs:pa.legs.map(function(l, i){ return weg(l, pb.legs[i], true); }) };
  });
  return { R:R, P:P, wege:wege, boden:!!boden, sgArm: frei ? 0 : face, sgBein: frei ? 0 : -face };
}
/* Punkte einer Figur zum Zeitpunkt b = { i: Phase, j: nächste Phase, t: 0..1 }: Überblendung, Wege der Hände/Füße mit Halt,
   zuletzt der Boden: was die Überblendung noch unter die Bodenlinie drehen würde, bleibt auf ihr liegen. */
function illuPunkte(f, b){
  var t = b.t, P = rigPoints(f.R[b.i], f.R[b.j], t), w = f.wege && b.j === (b.i + 1) % f.R.length ? f.wege[b.i] : null;
  if(w){
    w.arms.forEach(function(z, i){ if(z && P.arms[i]) P.arms[i] = gliedWeg(P.s, P.arms[i], z, t, f.sgArm); });
    w.legs.forEach(function(z, i){ if(z && P.legs[i]) P.legs[i] = gliedWeg(P.p, P.legs[i], z, t, f.sgBein); });
  }
  if(f.boden){
    var hoch = function(k){ return k.map(function(q){ return q[1] > ILLU_BODEN_Y ? [q[0], ILLU_BODEN_Y] : q; }); };
    P.legs = P.legs.map(hoch); P.arms = P.arms.map(hoch);
  }
  return P;
}
/* Nur schreiben, was sich geändert hat: ruhende Glieder (Beine beim Bankdrücken, der Kopf im Stütz) lösen sonst bei jedem Bild ein Neuzeichnen aus */
function illuSetz(el, name, wert){ var k = "_"+name; if(el[k] === wert) return; el[k] = wert; el.setAttribute(name, wert); }
function illuDraw(f, b){
  var t = b.t, P = illuPunkte(f, b), Z = P;
  if(f.tauschW && f.seiteGesetzt === 2) Z = { arms:f.permA.map(function(i){ return P.arms[i]; }), legs:f.permL.map(function(i){ return P.legs[i]; }) };   // andere Seite: anderes Glied (illuSeitenwahl)
  illuSetz(f.spine, "d", ptsD(P.p, [P.m, P.s]));
  illuSetz(f.brust, "d", ptsD(P.s, [brustBis(P.s, P.m)]));
  illuSetz(f.neck, "d", ptsD(P.s, [P.n]));
  illuSetz(f.head, "cx", P.h[0].toFixed(1)); illuSetz(f.head, "cy", P.h[1].toFixed(1));
  Z.legs.forEach(function(k, i){
    illuSetz(f.legs[i], "d", ptsD(P.p, k));
    if(f.fersen[i] && k.length >= 3) illuSetz(f.fersen[i], "d", ptsD(k[1], [fersePunkt(k[1], k[2])]));
  });
  Z.arms.forEach(function(k, i){
    illuSetz(f.arms[i], "d", ptsD(P.s, k));
    var e = k[k.length-1];
    if(f.hands[i]){ illuSetz(f.hands[i], "cx", e[0].toFixed(1)); illuSetz(f.hands[i], "cy", e[1].toFixed(1)); }
  });
  f.halos.forEach(function(el){
    var k = Z.arms[+el.getAttribute("data-halo")]; if(!k) return;
    illuSetz(el, "d", f.vornNeu ? (k.length > 1 ? ptsD(haloVornStart(k[0], k[1]), k.slice(1)) : "") : ptsD(haloStart(P.s, k[0]), k));
  });
  f.gears.forEach(function(g, i){
    var hand = g.leg != null ? P.legs[g.leg][g.pt] : P.arms[g.arm][P.arms[g.arm].length-1], oa = g.o[b.i], ob = g.o[b.j];
    var ox = oa[0] + (ob[0]-oa[0])*t, oy = oa[1] + (ob[1]-oa[1])*t;
    illuSetz(f.gearEls[i], "transform", "translate("+(hand[0]+ox-g.at[0]).toFixed(1)+" "+(hand[1]+oy-g.at[1]).toFixed(1)+")");
  });
  if(f.bands) f.bandEls.forEach(function(el, n){
    var a = bandPunkte(f.bands[b.i][n], P), c = bandPunkte(f.bands[b.j][n], P), pts = a.map(function(p, m){ return [p[0] + (c[m][0]-p[0])*t, p[1] + (c[m][1]-p[1])*t]; });
    if(f.bands[0][n].kabel){ illuSetz(el, "d", ptsD(pts[0], pts.slice(1))); return; }   // Kabel: immer gerade gespannt, gleich dick (Stärke aus .gk)
    var r = bandPfad(pts, f.bandRuhe[n]);
    illuSetz(el, "d", r.d); el.style.strokeWidth = r.w.toFixed(2);
  });
  if(f.gxa){ var x = b.i === 0 ? t : 1-t; f.gxa.style.opacity = (1-x).toFixed(2); f.gxb.style.opacity = x.toFixed(2); }
}
/* Ablauf: jede Phase kurz halten, dann weiter zur nächsten. Zwei Posen: A halten, nach B, B halten, zurück.
   Ausdauerübungen etwas flotter. Easing je Übergang: "o" = abbremsen (Absprung nach oben),
   "i" = beschleunigen (Fallen/Landen), "l" = gleichmäßig (Zwischenpunkte), sonst weich an beiden Enden. */
var ILLU_HOLD_A = .38, ILLU_MOVE = .78, ILLU_HOLD_B = .26;
function illuBlend(now, f){
  var total = 0, K = f.times.length;
  f.times.forEach(function(x){ total += x[0] + x[1]; });
  var zeit = now/1000 + f.seq*.37, x;
  if(f.wechsel){
    /* Seitenwechsel: ein Durchlauf wie gezeichnet, Überblendung (ILLU_WENDE) zur anderen Seite, ein Durchlauf, zurück. Während der
       Überblendung steht die Figur in der Ausgangspose (illuSeitenwahl). */
    var runde = total + ILLU_WENDE, y = (zeit % (2*runde*f.speed))/f.speed, zweite = y >= runde;
    if(zweite) y -= runde;
    if(y >= total){
      f.seiteJetzt = zweite ? 1 : 2; f.blende = (y - total)/ILLU_WENDE;
      return { i:0, j:1 % K, t:0 };
    }
    f.seiteJetzt = zweite ? 2 : 1; f.blende = -1;
    x = y;
  } else x = (zeit % (total*f.speed))/f.speed;
  for(var k=0; k<K; k++){
    var h = f.times[k][0], m = f.times[k][1], e = f.times[k][2], j = (k+1) % K;
    if(x < h) return { i:k, j:j, t:0 };
    x -= h;
    if(x < m){ var u = x/m; return { i:k, j:j, t: e === "o" ? 1-(1-u)*(1-u) : e === "i" ? u*u : e === "l" ? u : easeInOutCubic(u) }; }
    x -= m;
  }
  return { i:0, j:1 % K, t:0 };
}
/* Seite der Übungsansicht einstellen (vor illuDraw): 2 = andere Seite - in der Seitenansicht getauschte Glieder (illuDraw), sonst
   gespiegelt. Beim Wechsel bleibt eine Momentaufnahme der alten Seite stehen und blendet aus, während die neue einblendet
   (Kevin 2026-12-15: das Klappen wirkte wie Umdrehen). */
function illuSeitenwahl(f, now){
  var frisch = now - (f.zuletzt == null ? -1e9 : f.zuletzt) < 250;   // nur wenn die alte Seite gerade erst gezeichnet wurde
  f.zuletzt = now;
  if(f.seiteJetzt !== f.seiteGesetzt){
    if(f.alt){ f.alt.remove(); f.alt = null; }
    if(f.blende >= 0 && frisch) f.alt = illuMomentaufnahme(f.seiteEl);
    f.seiteGesetzt = f.seiteJetzt;
    if(f.tauschW) illuGeraeteLage(f);
    else if(f.seiteGesetzt === 2) f.seiteEl.setAttribute("transform", ILLU_SPIEGEL);
    else f.seiteEl.removeAttribute("transform");
  }
  var u = f.alt && f.blende >= 0 ? Math.min(1, f.blende) : 1;
  if(u >= 1 && f.alt){ f.alt.remove(); f.alt = null; }
  var w = easeInOutCubic(u)*Math.PI/2;   // Sinus/Kosinus: wo sich alte und neue Seite decken, bleibt die Figur fast gleich hell
  f.seiteEl.style.opacity = u < 1 ? Math.sin(w).toFixed(3) : "";
  if(f.alt) f.alt.style.opacity = Math.cos(w).toFixed(3);
}
function illuMomentaufnahme(el){
  var k = el.cloneNode(true);
  k.setAttribute("class", "illu-alt");
  [].forEach.call(k.querySelectorAll("mask[id]"), function(m){   // eigene Masken, die der laufenden Figur ändern sich weiter
    var alt = m.id; m.id = alt + "a";
    [].forEach.call(k.querySelectorAll('[mask="url(#'+alt+')"]'), function(e){ e.setAttribute("mask", "url(#"+alt+"a)"); });
  });
  el.parentNode.insertBefore(k, el);
  return k;
}
/* Seitenansicht: Geräte in der Hand bzw. am Fuß liegen vor dem Körper, wenn ihr Glied vorn gezeichnet wird, sonst dahinter */
function illuGeraeteLage(f){
  if(!f.glV) return;
  var zwei = f.seiteGesetzt === 2, a0 = zwei ? f.permA[0] : 0, l0 = zwei ? f.permL[0] : 0;
  f.gears.forEach(function(g, i){ (g.arm === a0 || g.leg === l0 ? f.glV : f.glH).appendChild(f.gearEls[i]); });
}
/* Kevin 01.01.2027 („Freies Training läuft weniger smooth“): Solange die Seite scrollt, stehen die Figuren, danach geht es an derselben Stelle weiter. illuVersatz = angehaltene Zeit in ms */
var illuHaltBis = 0, illuHaltAb = 0, illuVersatz = 0, illuLetzt = 0;
window.addEventListener("scroll", function(){ illuHaltBis = performance.now() + 140; }, { passive:true });
function illuFrame(now){
  illuRaf = 0; illuLetzt = now; now -= illuVersatz;
  illuFigs = illuFigs.filter(function(f){
    if(f.svg.isConnected) return true;
    if(illuIO) illuIO.unobserve(f.svg);
    return false;
  });
  if(!illuFigs.length) return;
  illuFigs.forEach(function(f){
    if(!f.vis) return;
    var b = illuBlend(now, f); if(f.wechsel) illuSeitenwahl(f, now);
    f.stand = illuStand(b, f); illuDraw(f, b);
  });
  illuWeiter();
}
/* Nächstes Bild: 60 je Sekunde, bei data-ruhig (js/00-geraet.js) 30 gleichmäßige. Steht jede Figur gerade (Haltezeit) oder ist keine zu sehen, wird kein Bild
   angefordert, nur nachgesehen – sonst rechnet der Browser auch ohne Änderung bei jedem Bild die ganze Seite durch. */
function illuStand(b, f){ return b.i+"|"+b.j+"|"+b.t.toFixed(3)+"|"+(f.wechsel ? f.seiteJetzt+"|"+f.blende.toFixed(3) : ""); }
function illuWeiter(){
  illuRaf = setTimeout(function nachsehen(){
    var jetzt = performance.now();
    if(jetzt < illuHaltBis){ if(!illuHaltAb) illuHaltAb = illuLetzt; illuRaf = setTimeout(nachsehen, illuHaltBis - jetzt + 1); return; }
    if(illuHaltAb){ illuVersatz += jetzt - illuHaltAb; illuHaltAb = 0; }
    jetzt -= illuVersatz;
    if(illuFigs.some(function(f){ return !f.svg.isConnected || (f.vis && illuStand(illuBlend(jetzt, f), f) !== f.stand); })) illuRaf = requestAnimationFrame(illuFrame);
    else { illuFigs.forEach(function(f){ if(f.vis) f.zuletzt = jetzt; }); illuRaf = setTimeout(nachsehen, 33); }   // steht sichtbar still: gilt als gezeichnet, damit der Seitenwechsel weich überblendet (illuSeitenwahl)
  }, GERAET_RUHIG ? 26 : 9);
}
if(window.IntersectionObserver){
  illuIO = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      for(var i=0;i<illuFigs.length;i++) if(illuFigs[i].svg === e.target){ illuFigs[i].vis = e.isIntersecting; break; }
    });
  });
}
/* Kacheln (fig-illu) zeigen zuerst das Standbild. Das bewegliche Skelett entsteht erst kurz bevor sie ins Bild kommen, wenige je Bild und nicht beim Scrollen:
   Freies Training und aufgeklappte Katalogbereiche bauten sonst alle Figuren auf einmal, auch die weit unten (Kevin 01.01.2027) */
var illuWarte = [], illuWarteUhr = 0, illuErstAb = 0, illuNah = window.IntersectionObserver ? new IntersectionObserver(function(entries){
  entries.forEach(function(e){
    if(!e.isIntersecting) return;
    illuNah.unobserve(e.target); illuWarte.push(e.target);
  });
  if(illuWarte.length && !illuWarteUhr) illuWarteUhr = setTimeout(illuNachbauen, 0);
}, { rootMargin:"160px 0px" }) : null;
function illuNachbauen(){
  illuWarteUhr = 0;
  var rest = Math.max(illuHaltBis, illuErstAb) - performance.now(), n = 0;   // illuErstAb: Freies Training öffnet erst fertig, dann werden die Figuren beweglich
  if(rest <= 0) while(illuWarte.length && n < 1){ var svg = illuWarte.shift(); if(svg.isConnected){ illuSetup(svg); n++; } }
  if(illuWarte.length) illuWarteUhr = setTimeout(illuNachbauen, rest > 0 ? rest + 1 : 16);
}
/* neue Figuren im Dokument automatisch in Bewegung setzen */
new MutationObserver(function(){
  var neu = document.querySelectorAll("svg.illu-anim:not([data-rig])");
  for(var i=0;i<neu.length;i++){
    if(illuNah && neu[i].classList.contains("fig-illu")){ neu[i].setAttribute("data-rig", "0"); illuNah.observe(neu[i]); }
    else illuSetup(neu[i]);
  }
}).observe(document.body, { childList:true, subtree:true });

function musclesMain(ex){ var m = EX_MUSCLES[ex.id]; return m ? m[currentLang()==="en" ? 2 : 0] : ""; }
function musclesAssist(ex){ var m = EX_MUSCLES[ex.id]; return m ? m[currentLang()==="en" ? 3 : 1] : ""; }
function musclesLabel(ex){ return t(ex.cats.indexOf("stretch") > -1 ? "musStretched" : "musWorked"); }

/* Info-Fenster: großes Piktogramm, Anleitung, Tipp. Im Timer läuft die Zeit sichtbar weiter. */
var infoTimer = null;
/* Farbe des Bereichs, in dem man gerade ist - Figuren in Einblendfenstern passen sich an */
function bereichsFarbe(){
  var h = navTop(), m = h.match(/^#cover\/lib\/(.+)$/);
  if(/^#warmstretch/.test(h) || (m && libIstWarmDehn(findLibWorkout(m[1])))) return "var(--ws-color)";
  return "";
}
/* Nachbarn in den Leichter/Schwerer-Ketten (Daten: LZ_KETTEN in daten.js) */
function leichterSchwerer(id){
  /* Test 16, H: alle Ketten der Übung; Band-Stufen nur mit Band (eigene Übung mit Band oder Band in den Plan-Antworten), dann haben sie Vorrang */
  var ich = findExercise(id), a = typeof paAntwortenFuer === "function" ? paAntwortenFuer(id) : null;
  var mitBand = !!(ich && ich.equip.indexOf("band") > -1) || !!(a && a.ausr.indexOf("band") > -1);
  function istBand(x){ var e = findExercise(x); return !!e && e.equip.indexOf("band") > -1; }
  function gut(x){ return !!x && !!findExercise(x) && !!EX_INFO[x] && (mitBand || !istBand(x)); }
  var ketten = LZ_KETTEN.filter(function(k){ return k.indexOf(id) > -1; });
  if(mitBand) ketten = ketten.filter(function(k){ return k.some(istBand); }).concat(ketten.filter(function(k){ return !k.some(istBand); }));
  var l = null, s = null;
  ketten.forEach(function(k){
    var j = k.indexOf(id);
    if(!l && j > 0 && gut(k[j-1])) l = k[j-1];
    if(!s && j < k.length-1 && gut(k[j+1])) s = k[j+1];
  });
  return l || s ? { l:l, s:s } : null;
}
/* ---------- Befestigung des Widerstandsbands ----------
   Aufklappbare Karte unter den bewegten Figuren (Info-Fenster und Übungskarte): wo und wie das Band befestigt wird - eine kleine Skizze, die Schritte
   und bei Bedarf ein besonderer Hinweis. Daten: BAND_ARTEN, BAND_HOEHE, BAND_ANKER, BAND_ANKER_EXTRA in daten.js. */
function bandSkizze(art, h){
  var B = ' class="bs-b"', K = ' class="bs-k"', s = "";
  function hand(x, y){ return '<circle'+B+' cx="'+x+'" cy="'+y+'" r="3.4"/>'; }
  function person(x){ return '<circle'+K+' cx="'+x+'" cy="13" r="5"/><path'+K+' d="M'+x+' 18V42M'+x+' 42l-6 16M'+x+' 42l6 16"/>'; }
  if(art === "tuer"){
    var ay = { hoch:10, brust:26, huefte:38, knie:45, tief:52 }[h] || 26, hy = { hoch:28, brust:26, huefte:36, knie:40, tief:42 }[h] || 26;
    // Calisthenics-Park: zwei feste Pfosten mit Querstange; das Band ist in der gewünschten Höhe um den vorderen Pfosten gelegt
    s = '<path'+K+' d="M10 58V5M40 58V5M6 5H44"/>'+
        '<circle'+B+' cx="40" cy="'+ay+'" r="3.4"/><path'+B+' d="M43 '+ay+'L88 '+hy+'"/>'+hand(90, hy)+person(100)+'<path'+K+' d="M100 24L91 '+hy+'"/>';
  } else if(art === "stange"){
    s = '<path'+K+' d="M18 58V10H102V58"/><ellipse'+B+' cx="60" cy="10" rx="4.5" ry="9"/><path'+B+' d="M56 19V40M64 19V40M54 40a6 6 0 0 0 12 0"/>';
  } else if(art === "fuss"){
    s = '<rect'+K+' x="30" y="51" width="20" height="7" rx="3"/><rect'+K+' x="70" y="51" width="20" height="7" rx="3"/>'+
        '<path'+B+' d="M16 12L36 50H84L104 12"/>'+hand(16, 12)+hand(104, 12);
  } else if(art === "fuss1"){
    s = '<rect'+K+' x="30" y="51" width="20" height="7" rx="3"/><path'+B+' d="M26 50H78L94 14M26 50L16 38"/>'+hand(94, 14);
  } else if(art === "haende"){
    s = hand(30, 32)+hand(90, 32)+'<path'+B+' d="M34 32H86"/><path'+K+' d="M24 32H10M14 27l-5 5 5 5M96 32H110M106 27l5 5-5 5"/>';
  } else if(art === "knie"){
    s = '<rect'+K+' x="38" y="4" width="16" height="42" rx="7"/><rect'+K+' x="66" y="4" width="16" height="42" rx="7"/>'+
        '<rect'+B+' x="34" y="24" width="52" height="12" rx="6"/><path'+K+' d="M28 30H16M20 26l-4 4 4 4M92 30H104M100 26l4 4-4 4"/>';
  } else if(art === "knoechel"){
    s = '<path'+K+' d="M46 4V50M74 4V50M38 56H54M66 56H82"/><rect'+B+' x="40" y="40" width="40" height="11" rx="5.5"/>';
  } else if(art === "fussloop"){
    s = '<path'+K+' d="M20 8V40H54"/><ellipse'+B+' cx="44" cy="40" rx="9" ry="7"/><path'+B+' d="M50 36L90 14M52 42L96 30"/>'+hand(90, 14)+hand(96, 30);
  } else if(art === "ruecken"){
    s = '<circle'+K+' cx="62" cy="10" r="5"/><path'+K+' d="M60 16V50M60 50l-4 8M60 50l6 8"/>'+
        '<path'+B+' d="M92 28H55a5 5 0 0 0 0 10H92"/>'+hand(92, 28)+hand(92, 38);
  } else if(art === "sitzfuss"){
    s = '<circle'+K+' cx="24" cy="18" r="5"/><path'+K+' d="M24 24V52H70V40"/><rect'+B+' x="66" y="38" width="11" height="15" rx="4"/>'+
        '<path'+B+' d="M70 40L44 26M72 48L44 32"/>'+hand(44, 26)+hand(44, 32);
  }
  return '<svg class="band-skizze" viewBox="0 0 120 64" aria-hidden="true"><path'+K+' d="M3 59H117" opacity=".35"/>'+s+'</svg>';
}
function bandAnkerHTML(exId){
  return "";   // Karte „Band befestigen“ ist entfernt (Wunsch Kevin); die Daten (BAND_ANKER, bandSkizze) bleiben für eine spätere Verwendung bestehen
  var a = BAND_ANKER[exId];
  if(!a) return "";
  var lang = currentLang() === "en" ? 1 : 0, art = BAND_ARTEN[a[0]], h = a[1] && BAND_HOEHE[a[1]], extra = BAND_ANKER_EXTRA[exId];
  return '<details class="info-anker"><summary><span class="ia-t"><b>'+esc(t("bandAnkerTitel"))+'</b><small>'+esc(art.titel[lang]+(h ? " – "+h[lang] : ""))+'</small></span>'+
      '<span class="tpl-chev" aria-hidden="true">&#9662;</span></summary>'+
    '<div class="ia-body">'+bandSkizze(a[0], a[1])+
      '<ol class="info-steps">'+art.schritte[lang].map(function(x){ return '<li>'+esc(x)+'</li>'; }).join("")+'</ol>'+
      (extra ? '<div class="info-tip">'+esc(extra[lang])+'</div>' : '')+'</div></details>';
}
/* Übersicht aller Befestigungsarten mit den Bildern (aus der Band-Info erreichbar); Texte stehen hier, nicht in texte.js */
function bandUebersichtOeffnen(exId){
  var lang = currentLang() === "en" ? 1 : 0, root = document.getElementById("overlayRoot");
  var txt = lang
    ? { titel:"Attaching the band – overview", sub:"All the ways to attach the band, with pictures. Each exercise shows its own way in the “Anchor the band” card." }
    : { titel:"Band befestigen – Übersicht", sub:"Alle Arten, das Band zu befestigen, mit Bildern. Jede Übung zeigt ihre eigene Art in der Karte „Band befestigen“." };
  var reihe = ["tuer", "stange", "fuss", "fuss1", "haende", "knie", "knoechel", "fussloop", "ruecken", "sitzfuss"];
  var karten = reihe.filter(function(k){ return BAND_ARTEN[k]; }).map(function(k){
    var a = BAND_ARTEN[k];
    return '<div class="bu-art"><div class="bu-t">'+esc(a.titel[lang])+'</div>'+bandSkizze(k, k === "tuer" ? "brust" : null)+
      '<ol class="info-steps">'+a.schritte[lang].map(function(s){ return '<li>'+esc(s)+'</li>'; }).join("")+'</ol></div>';
  }).join("");
  var sicher = ["bandS1", "bandS2", "bandS3", "bandS4", "bandS6"].map(function(k){ return '<li>'+esc(t(k))+'</li>'; }).join("");
  root.innerHTML = '<div class="confirm-overlay info-overlay"><div class="confirm-sheet info-sheet band-uebersicht" role="dialog" aria-label="'+esc(txt.titel)+'">'+
    '<div class="info-head"><div><h3>'+esc(txt.titel)+'</h3><div class="info-sub">'+esc(txt.sub)+'</div></div>'+
      '<button type="button" class="info-x" data-close aria-label="'+esc(t("close"))+'">&times;</button></div>'+
    karten+
    '<div class="info-title">'+esc(t("bandTitel"))+'</div><ul class="info-posture info-band">'+sicher+'</ul>'+
    '<button class="btn btn-secondary" data-close>'+esc(t("close"))+'</button></div></div>';
  function zu(){ root.innerHTML = ""; if(exId) openExInfo(exId); }
  root.querySelectorAll("[data-close]").forEach(function(b){ b.addEventListener("click", zu); });
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) zu(); });
}
document.addEventListener("click", function(e){
  var b = e.target.closest && e.target.closest("[data-bandalle]");
  if(b){ e.preventDefault(); bandUebersichtOeffnen(b.getAttribute("data-bandalle")); }
});
/* Hinweise für Geräteübungen im Fitnessstudio (Info-Fenster und Übungskarte) */
function gymHinweisHTML(ex){
  if(!ex || !ex.equip || ex.equip.indexOf("gym") < 0) return "";
  return '<div class="info-title">'+t("gymTitel")+'</div><ul class="info-posture info-band">'+["gymS1", "gymS2", "gymS3"].map(function(k){ return '<li>'+esc(t(k))+'</li>'; }).join("")+'</ul>';
}
/* Übungsbilder (img/ex/<id>.webp): nur im Info-Fenster. Umschalter „Figur | Bild“ über der Bühne; das Bild ersetzt die Strichfigur (volle Breite),
   die Wahl merkt sich die App (settings.infoBild). Die Karte hinter dem Bild folgt dem Thema (dunkel / weiß), die Bilder selbst sind transparent.
   Ohne Bild (oder wenn es nicht lädt) gibt es keinen Umschalter und die Strichfigur bleibt. Tippen auf das Bild zeigt es größer. */
var fotoOffen = null;
function hatFoto(exId){ return typeof EX_FOTO !== "undefined" && !!EX_FOTO[exId]; }
function fotoUmschalterHTML(an){
  return '<div class="media-seg" role="group" aria-label="'+esc(t("fotoAnsicht"))+'">'+
    '<button type="button" data-ansicht="figur" aria-pressed="'+!an+'">'+esc(t("fotoFigur"))+'</button>'+
    '<button type="button" data-ansicht="bild" aria-pressed="'+an+'">'+esc(t("fotoLabel"))+'</button></div>';
}
function fotoBuehneHTML(exId, name, an){
  return '<div class="info-pane-bild"'+(an ? '' : ' hidden')+'><button type="button" class="foto-stage" data-foto="'+exId+'" aria-label="'+esc(t("fotoGross"))+': '+esc(name)+'">'+
    '<img src="./img/ex/'+exId+'.webp" alt="'+esc(name)+'" loading="lazy" decoding="async" width="768" height="768"></button></div>';
}
function fotoGross(exId, name){
  fotoZu();
  var d = document.createElement("div");
  d.className = "foto-gross"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", name);
  d.innerHTML = '<div class="foto-box"><img src="./img/ex/'+exId+'.webp" alt="'+esc(name)+'" decoding="async"><div class="foto-name">'+esc(name)+'</div><button type="button" class="foto-x" aria-label="'+esc(t("close"))+'">&times;</button></div>';
  d.addEventListener("click", function(){ fotoZu(); });
  d.querySelector("img").addEventListener("error", function(){ fotoZu(); });
  document.body.appendChild(d); fotoOffen = d;
}
function fotoZu(){ if(fotoOffen){ fotoOffen.remove(); fotoOffen = null; } }
document.addEventListener("keydown", function(e){ if(e.key === "Escape" && fotoOffen){ fotoZu(); e.stopPropagation(); } }, true);
/* Umschalter Figur | Bild und Tippen = groß, für die Info-Karte und die Studio-Seite; lädt das Bild nicht, bleibt die Strichfigur (und der Umschalter verschwindet) */
function fotoBinden(root, name){
  root.querySelectorAll("[data-foto]").forEach(function(b){ b.addEventListener("click", function(e){ e.stopPropagation(); fotoGross(b.getAttribute("data-foto"), name); }); });
  var pf = root.querySelector(".info-pane-fig"), pb = root.querySelector(".info-pane-bild"), seg = root.querySelector(".media-seg");
  if(!pb) return;
  function zeige(bild){
    pf.hidden = bild; pb.hidden = !bild;
    root.querySelectorAll("[data-ansicht]").forEach(function(x){ x.setAttribute("aria-pressed", String((x.getAttribute("data-ansicht") === "bild") === bild)); });
  }
  var im = pb.querySelector("img");
  if(im) im.addEventListener("error", function(){ zeige(false); if(seg) seg.hidden = true; pb.remove(); });
  root.querySelectorAll("[data-ansicht]").forEach(function(b){ b.addEventListener("click", function(e){
    e.stopPropagation();
    var bild = b.getAttribute("data-ansicht") === "bild";
    state.db.settings.infoBild = bild; save(); zeige(bild);
  }); });
}
/* Einklappbarer Block „Einstellen & starten“ in der Info-Karte der Suche: Satz für Satz oder Mit Timer wählen (wie auf der Studio-Seite), der Knopf darunter öffnet die Studio-Seite
   mit allen Einstellungen (Gewicht, Wiederholungen, Pause bzw. Runden, Arbeit, Pause); auch die Übungen ohne Gewicht gehen so über diese Seite */
function infoStartHTML(exId){
  var m = studioModus(exId) === "timer" ? "timer" : "saetze";
  return '<details class="info-start"'+(state.db.settings.infoStartAuf ? ' open' : '')+'><summary><span>'+ICON_PLAY+' '+esc(t("infoEinst"))+'</span><b data-infomodusnow>'+esc(t(m === "timer" ? "stModusTimer" : "stModusSaetze"))+'</b><span class="tpl-chev" aria-hidden="true">&#9662;</span></summary>'+
    '<div class="seg-row st-modus" role="group" aria-label="'+esc(t("stModusTitel"))+'">'+
      '<button type="button" data-infomodus="saetze" class="'+(m === "saetze" ? 'active' : '')+'" aria-pressed="'+(m === "saetze")+'">'+esc(t("stModusSaetze"))+'</button>'+
      '<button type="button" data-infomodus="timer" class="'+(m === "timer" ? 'active' : '')+'" aria-pressed="'+(m === "timer")+'">'+ICON_PLAY+' '+esc(t("stModusTimer"))+'</button></div>'+
    '<button type="button" class="btn btn-primary info-play" data-infoplay>'+ICON_PLAY+' '+esc(t("infoStart"))+'</button></details>';
}
function openExInfo(exId, live, lib, opt){   // opt: { gew:true = Startgewicht-Zeile offen, nachher() nach „Übernehmen“ }
  opt = opt || {}; exId = EX_ALIAS[exId] || exId;   // ersetzte Übung: Info des Ersatzes
  var ex = findExercise(exId), info = EX_INFO[exId], farbe = bereichsFarbe() || (ex && studioFarbe(ex) === "var(--gym-color)" ? "var(--gym-color)" : "");
  if(!ex || !info) return;
  var lang = currentLang()==="en" ? 1 : 0;
  var steps = info[lang].split("|").map(function(s){ return '<li>'+esc(s)+'</li>'; }).join("");
  /* Übung je Seite: Aus dem laufenden Timer zeigt die Figur die Seite, die gerade dran ist, sonst wechselt sie die Seite (illuSeitenModus) */
  var plJetzt = live && typeof playerState !== "undefined" && playerState && playerState.steps ? playerState.steps[playerState.idx] : null;
  var seiteInfo = plJetzt && plJetzt.ex === exId && plJetzt.side ? plJetzt.side : "wechsel";
  var root = document.getElementById("overlayRoot");
  root.innerHTML = '<div class="confirm-overlay info-overlay"><div class="confirm-sheet info-sheet" role="dialog" aria-label="'+esc(tplText(ex.name))+'"'+(farbe ? ' style="--bereich:'+farbe+'"' : '')+'>'+
    '<div class="info-head"><div><h3>'+esc(tplText(ex.name))+'</h3>'+
      '<div class="info-sub">'+blockSpec(exBlock(ex))+SEP+esc(ex.cats.map(catName).join(" · "))+'</div></div>'+
      '<button type="button" class="info-x" data-close aria-label="'+t("close")+'">&times;</button></div>'+
    (live ? '<div class="info-live"><span id="info-live-text"></span><button type="button" class="tpl-adopt" data-infopause></button></div>' : '')+
    '<div class="info-fig">'+(hatFoto(exId) ? fotoUmschalterHTML(!!state.db.settings.infoBild) : '')+
    '<div class="info-pane-fig"'+(hatFoto(exId) && state.db.settings.infoBild ? ' hidden' : '')+'>'+
    (ILLU2[exId]
      ? '<div class="info-views"><figure>'+illuHTML(exId, "info-illu", false, seiteInfo)+'<figcaption>'+t(ILLU_VIEW2[exId].haupt === "front" ? "viewFront" : "viewSide")+'</figcaption></figure>'+
        '<figure>'+illuHTML(exId, "info-illu", true, seiteInfo)+'<figcaption>'+t({ top:"viewTop", side:"viewSide" }[ILLU_VIEW2[exId].typ] || "viewFront")+'</figcaption></figure></div>'
      : (ILLU[exId] ? illuHTML(exId, "info-illu", false, seiteInfo) : (ex.custom ? '<div class="info-views"><span class="ex-symbol big">'+exSymbol(ex)+'</span></div>' : "")))+'</div>'+
    (hatFoto(exId) ? fotoBuehneHTML(exId, tplText(ex.name), !!state.db.settings.infoBild) : '')+'</div>'+
    (lib && lib.play ? (lib.direkt ? '<button type="button" class="btn btn-primary info-play" data-infoplay>'+ICON_PLAY+' '+esc(t("infoStart"))+'</button>' : infoStartHTML(exId)) : '')+   // aus der Suche: erst die Karte, darin einklappbar „Einstellen & starten“
    gearChipsHTML(ex, live)+griffHTML(exId)+
    (live ? '' : sgZeileHTML(exId, "info", !!opt.gew))+   // Startgewicht: eingeklappt, beim ersten Mal aus dem Training offen (Kevin 17.12.)
    bandAnkerHTML(exId)+   // Band-Übungen: wo und wie das Band befestigt wird (aufklappbar, unter den Figuren)
    (EX_MUSCLES[exId] ? '<div class="info-mus"><div class="info-mus-t"><div><b>'+esc(musclesLabel(ex))+':</b> '+esc(musclesMain(ex))+'</div>'+
      (musclesAssist(ex) ? '<div class="info-mus-2">'+esc(t(ex.cats.indexOf("stretch") > -1 ? "musAlsoStretched" : "musAssist"))+': '+esc(musclesAssist(ex))+'</div>' : '')+'</div>'+
      kkInfoHTML(ex)+'</div>' : '')+
    '<div class="info-title">'+t("howTo")+'</div><ol class="info-steps">'+steps+'</ol>'+
    (function(){
      var p = EX_POSTURE[exId];
      if(!p) return "";
      var cues = p[lang*2].split("|").map(function(c){ return '<li>'+esc(c)+'</li>'; }).join("");
      return '<div class="info-title">'+t("posture")+'</div><ul class="info-posture">'+cues+'</ul>'+
        '<div class="info-avoid"><b>'+t("avoid")+':</b> '+esc(p[lang*2+1])+'</div>';
    })()+
    (exTippZeigen(ex, lang) ? '<div class="info-tip"><b>'+t("tip")+':</b> '+esc(tplText(ex.hint))+'</div>' : '')+
    (ex.equip.indexOf("band") > -1 ? '<div class="info-title">'+t("bandTitel")+'</div><ul class="info-posture info-band">'+["bandS1", "bandS2", "bandS3", "bandS4", "bandS5", "bandS6"].map(function(k){ return '<li>'+esc(t(k))+'</li>'; }).join("")+'</ul><button type="button" class="tpl-adopt" data-bandalle="'+exId+'">'+esc(lang ? "All ways to attach the band, with pictures" : "Alle Befestigungsarten mit Bildern")+'</button>' : '')+
    gymHinweisHTML(ex)+
    (function(){   // Passt es nicht? Eine Zeile mit der leichteren und der schwereren Variante
      var lz = live ? null : leichterSchwerer(exId);
      if(!lz) return "";
      function knopf(id, richtung){ return id ? '<button type="button" class="lz-btn '+richtung+'" data-lz="'+id+'"><small>'+(richtung === "l" ? '‹ '+esc(t("lzLeichter")) : esc(t("lzSchwerer"))+' ›')+'</small><b>'+esc(tplText(findExercise(id).name))+'</b></button>' : '<span class="lz-leer"></span>'; }
      return '<div class="info-title">'+esc(t("lzTitel"))+'</div><div class="info-lz">'+knopf(lz.l, "l")+knopf(lz.s, "s")+'</div>';
    })()+
    (lib ? '<div class="info-lib">'+
      '<button type="button" class="tpl-adopt" data-infoblock>'+ICON_PLUS+' '+t("adoptBlock")+'</button>'+
      (lib.zu ? '<button type="button" class="tpl-adopt" data-infozu>'+ICON_PLUS+' '+t("zpAdd")+'</button>' : '')+
      '<button type="button" class="tpl-hide" data-infohide>'+t("hideEx")+'</button></div>' : '')+
    '<p class="info-risk">'+esc(t("ownRisk"))+' <a href="privacy.html#haftung" target="_blank" rel="noopener">'+t("ownRiskMore")+'</a> · <a href="quellen.html" target="_blank" rel="noopener">'+t("sourcesLink")+'</a></p>'+
    '<button class="btn btn-secondary" data-close>'+t("close")+'</button>'+
  '</div></div>';
  if(lib){
    var pl = root.querySelector("[data-infoplay]"), sb = root.querySelector(".info-start");
    if(pl) pl.addEventListener("click", function(){ close(); lib.play(exId); });   // exId: nach „Leichter/Schwerer“ die gezeigte Übung
    if(sb){
      sb.addEventListener("toggle", function(){ var auf = sb.open; if(!!state.db.settings.infoStartAuf !== auf){ state.db.settings.infoStartAuf = auf; save(); } });   // „toggle“ feuert auch beim ersten Zeichnen: dann nichts speichern
      sb.querySelectorAll("[data-infomodus]").forEach(function(b){ b.addEventListener("click", function(){
        var m = b.getAttribute("data-infomodus"); studioModusSetzen(exId, m);
        sb.querySelectorAll("[data-infomodus]").forEach(function(x){ var an = x === b; x.classList.toggle("active", an); x.setAttribute("aria-pressed", String(an)); });
        sb.querySelector("[data-infomodusnow]").textContent = t(m === "timer" ? "stModusTimer" : "stModusSaetze");
      }); });
    }
    root.querySelector("[data-infoblock]").addEventListener("click", function(){
      adoptExercise(ex); showToast(t("adoptedBlock", { n:tplText(ex.name) }));
    });
    if(lib.zu) root.querySelector("[data-infozu]").addEventListener("click", function(){ close(); lib.zu(exId); });
    root.querySelector("[data-infohide]").addEventListener("click", function(){
      libHide("ex:"+exId); close(); if(lib.onChange) lib.onChange();
    });
  }
  function close(){
    if(infoTimer){ clearInterval(infoTimer); infoTimer = null; }
    root.innerHTML = "";
  }
  root.querySelectorAll("[data-close]").forEach(function(b){ b.addEventListener("click", close); });
  (function sgNeu(){   // nach „Übernehmen“: die Zeile zeigt das Maximum, die Karte dahinter wird neu gezeichnet
    sgBinden(root, exId, function(){
      var z = root.querySelector('.sg-zeile[data-sgid="'+exId+'"]'); if(z){ z.outerHTML = sgZeileHTML(exId, "info", false); sgNeu(); }
      if(opt.nachher) opt.nachher();
    });
  })();
  fotoBinden(root, tplText(ex.name));
  root.querySelectorAll("[data-lz]").forEach(function(b){ b.addEventListener("click", function(){ var nach = b.getAttribute("data-lz"); close(); openExInfo(nach, false, lib); }); });
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) close(); });
  if(live){
    var pauseBtn = root.querySelector("[data-infopause]");
    function aktualisieren(){
      if(!playerState){ close(); return; }
      var st = playerState.steps[playerState.idx];
      if(st.phase==="done"){ close(); return; }
      var rem = playerState.paused ? playerState.remainingMs : playerState.endAt - Date.now();
      var lt = document.getElementById("info-live-text"); if(!lt){ clearInterval(infoTimer); infoTimer = null; return; }   // Fenster schon weg
      lt.innerHTML =
        (playerState.paused ? t("infoPaused") : t("infoRunning"))+SEP+'<b>'+phaseVars(st.phase).label+' '+fmtTime(Math.ceil(Math.max(0,rem)/1000))+'</b>';
      pauseBtn.textContent = playerState.paused ? t("infoResume") : t("infoPause");
    }
    pauseBtn.addEventListener("click", function(){
      var pp = document.getElementById("pl-playpause");
      if(pp) pp.click();
      aktualisieren();
    });
    aktualisieren();
    infoTimer = setInterval(aktualisieren, 250);
  }
}


/* Bewegungsmuster, gemeinsam für Plan-Assistent und „Überrasch mich“ (B-07):
   knie (Kniebeuge & Co.), huefte (Hüftbeuge), vDruck/hDruck (Drücken senkrecht/waagerecht), vZug/hZug (Ziehen senkrecht/waagerecht).
   Erst die einzeln geprüften Übungen (Prüfliste 14.12.2026), dann die Regeln nach dem Namen. */
var EX_MUSTER = {
  "incline-db-press":"hDruck", "landmine-press":"vDruck", "db-alternating-press":"vDruck", "db-palms-in-press":"vDruck", "kb-press":"vDruck", "db-w-press":"vDruck",
  "db-thruster":"knie", "barbell-thruster":"knie", "clean-and-press":"huefte", "assisted-pullup":"vZug",
  "face-pull":"hZug", "band-pull-apart":"hZug", "towel-prone-pull":"vZug",
  "rack-pull":"huefte", "power-clean":"huefte", "hang-clean":"huefte", "kb-clean":"huefte", "kb-snatch":"huefte", "single-arm-db-snatch":"huefte",
  "kb-sumo-high-pull":"huefte", "hip-hinge-drill":"huefte", "hamstring-walkout":"huefte", "towel-sliding-leg-curl":"huefte", "sled-push":"knie", "pistol-assist":"knie"
};
function paMuster(id){
  if(EX_MUSTER[id]) return EX_MUSTER[id];
  if(/squat|lunge|split|step-up|leg-press|hack/.test(id)) return "knie";
  if(/deadlift|rdl|good-morning|hip-thrust|bridge|pull-through|swing|back-extension|hyperextension/.test(id)) return "huefte";
  if(/shoulder-press|overhead-press|military|arnold|push-press|pike/.test(id)) return "vDruck";
  if(/bench|chest-press|push-up|floor-press/.test(id) || (/(^|-)dips?(-|$)/.test(id) && !/hip-dips?/.test(id))) return "hDruck";   // Hüft-Dips im Stütz sind Rumpf
  if(/pull-?down|pull-ups?|chin-ups?/.test(id)) return "vZug";
  if(/(^|-)rows?(-|$)/.test(id)) return "hZug";
  return "";
}
/* Die fünf Grundmuster für ein ausgewogenes Workout: Kniebeuge, Hüftbeuge, Drücken, Ziehen, Rumpf (Rumpf über die Region „core“) */
var GRUND_MUSTER = ["knie", "huefte", "druck", "zug", "rumpf"];
function exGrundMuster(ex){
  if(!ex || ex.main === "ausdauer") return "";   // Sprungkniebeuge & Co. sind Ausdauer, kein Kraftmuster
  var m = paMuster(ex.id);
  if(m === "knie" || m === "huefte") return m;
  if(m === "vDruck" || m === "hDruck") return "druck";
  if(m === "vZug" || m === "hZug") return "zug";
  if(ex.main === "rumpf" || (ex.main === "kraft" && exProfile(ex).region === "core")) return "rumpf";
  return "";
}
/* Isolationsübung (Kraft, ein Gelenk, kein Muster): gibt ihre Muskelgruppe zurück, sonst "" */
function exIsoGruppe(ex){
  if(!ex || ex.main !== "kraft" || paMuster(ex.id) || exGrundMuster(ex) === "rumpf") return "";
  return PA_ISO_NAME.test(ex.id) || !paMehrgelenk(ex) ? (paTopGruppe(ex) || "") : "";
}
