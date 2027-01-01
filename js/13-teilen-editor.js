"use strict";
/* ============ Workouts per Link teilen ============ */
/* Das Workout steckt komprimiert in der Adresse (#import/…): kein Server, kein Konto.
   Erstes Zeichen: "z" = deflate-komprimiert, "j" = reines JSON (Fallback für alte Browser). */
function b64urlFromBytes(bytes){
  var bin = "";
  for(var i=0;i<bytes.length;i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function bytesFromB64url(str){
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  while(str.length % 4) str += "=";
  var bin = atob(str), out = new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++) out[i] = bin.charCodeAt(i);
  return out;
}
function pipeBytes(bytes, stream){
  return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function(b){ return new Uint8Array(b); });
}
function encodeShare(obj){
  var raw = new TextEncoder().encode(JSON.stringify(obj));
  if(window.CompressionStream){
    return pipeBytes(raw, new CompressionStream("deflate-raw"))
      .then(function(b){ return "z"+b64urlFromBytes(b); })
      .catch(function(){ return "j"+b64urlFromBytes(raw); });
  }
  return Promise.resolve("j"+b64urlFromBytes(raw));
}
function decodeShare(str){
  try{
    var kind = str.charAt(0), bytes = bytesFromB64url(str.slice(1));
    var p = kind==="z"
      ? (window.DecompressionStream ? pipeBytes(bytes, new DecompressionStream("deflate-raw")) : Promise.reject(new Error("no-inflate")))
      : Promise.resolve(bytes);
    return p.then(function(b){ return JSON.parse(new TextDecoder().decode(b)); });
  }catch(e){ return Promise.reject(e); }
}
function customDefOf(ex){
  var c = findCustom(ex.id);
  if(c) return { id:c.id, name:c.name, cats:c.cats, equip:c.equip, perSide:!!c.perSide, reps:c.reps, work:c.work, rest:c.rest, hint:c.hint||"", art:c.art, wdh:c.wdh, muskeln:c.muskeln, ger:c.ger };
  return { id:ex.id, name:tplText(ex.name), cats:ex.cats, equip:ex.equip, perSide:ex.perSide, reps:ex.setReps, work:ex.workSec, rest:ex.restSec, hint:tplText(ex.hint) };
}
function sharePayload(d){
  var custom = [];
  d.items.forEach(function(it){
    var ex = findExercise(it.ex);
    if(ex && ex.custom && !custom.some(function(c){ return c.id===ex.id; })) custom.push(customDefOf(ex));
  });
  var p = { v:1, n:d.name, b:d.blockRest||0 };
  if(d.mode==="uniform"){ p.u = [d.reps, d.work, d.rest]; p.i = d.items.map(function(it){ return it.ex; }); }
  else p.i = d.items.map(function(it){ return [it.ex, it.reps, it.work, it.rest].concat(it.wdh ? [it.wdh] : []); });
  if(custom.length) p.c = custom;
  return p;
}
function copyText(text, okMsg){
  function ok(){ showToast(okMsg); }
  function fallback(){
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); ok(); }catch(e){}
    document.body.removeChild(ta);
  }
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
  else fallback();
}
function shareDraft(d){
  if(!d || !d.items.length) return;
  encodeShare(sharePayload(d)).then(function(code){
    var url = appUrl()+"#import/"+code, msg = t("shareMsg", { n:d.name });
    if(typeof IST_NATIV !== "undefined" && IST_NATIV){   // App: das Workout als Datei (die Gegenseite öffnet sie in BLOC über „Workout-Datei öffnen“), dazu der Link im Text
      dateiAusgeben("bloc-workout-"+String(d.name).replace(/[^\w\-]+/g, "_").slice(0, 40)+BLOC_ENDUNG, JSON.stringify({ bloc:"workout", v:1, n:d.name, code:code }), BLOC_MIME, msg+" "+url)
        .catch(function(err){ if(!nativAbbruch(err)) copyText(url, t("shareLinkCopied")); });
      return;
    }
    if(navigator.share){
      navigator.share({ title:d.name, text:msg, url:url }).catch(function(err){
        if(!err || err.name !== "AbortError") copyText(url, t("shareLinkCopied"));
      });
    } else copyText(msg+" "+url, t("shareLinkCopied"));
  });
}
/* BLOC-Dateien (Endung .bloc, Inhalt ist JSON): Dateiname und Typ beim Teilen. Alte .json-Dateien lassen sich weiter öffnen (gelesen wird nur der Inhalt). */
var BLOC_ENDUNG = ".bloc", BLOC_MIME = "application/x-bloc";
/* Workout-Datei öffnen (bloc-workout-….bloc oder ältere .json von Freunden, auch aus OneDrive/SharePoint über die Dateiauswahl) oder eine Textdatei mit dem Teilen-Link.
   Es wird nur der Code herausgelesen; alles Weitere läuft wie beim Link (Prüfung in draftFromShare). */
function workoutDateiOeffnen(file){
  if(!file) return;
  if(file.size > 300000){ showToast(t("fileError")); return; }
  var reader = new FileReader();
  reader.onload = function(){ workoutDateiText(String(reader.result || ""), false); };
  reader.onerror = function(){ showToast(t("fileError")); };
  reader.readAsText(file);
}
/* Der Inhalt einer BLOC-Datei. extern = true: die Datei kam von außen (angetippt im Chat/Dateien); BLOC fragt dann ausdrücklich, ob gespeichert werden soll. */
function workoutDateiText(text, extern){
  var code = "";
  text = String(text || "").replace(/^﻿/, "");
  if(text.length > 300000){ showToast(t("fileError")); return; }
  try{
    var j = JSON.parse(text);
    if(j && j.bloc === "programm"){ programmDateiOeffnen(j, extern); return; }
    if(j && j.bloc === "plan"){ planDateiOeffnen(j, extern); return; }
    if(j && j.bloc === "uebung"){ uebungDateiOeffnen(j, extern); return; }
    if(j && typeof j === "object" && typeof j.code === "string") code = j.code;
  }catch(e){}
  if(!code){ var m = /#import\/([A-Za-z0-9_\-]+)/.exec(text); if(m) code = m[1]; }
  if(!/^[zj][A-Za-z0-9_\-]{2,200000}$/.test(code)){ showToast(t("fileError")); return; }
  go("#import/"+code);
}
/* ---------- Datei von außen: .bloc antippen ----------
   Android: BlocDateiPlugin (MainActivity) nimmt die Datei an (ACTION_VIEW/SEND, nur content://) und liefert den Text; Desktop-PWA: launchQueue (manifest file_handlers).
   BLOC landet auf „Workouts und BLOCs“ (Katalog › BLOCs) und fragt dort, ob gespeichert werden soll. Nichts wird vorher angelegt. */
function blocDateiVonAussen(r, versuch){
  versuch = versuch || 0;
  if(!r) return;
  if(typeof playerState !== "undefined" && playerState && document.getElementById("playerRoot").innerHTML){ showToast(t("blocDateiPlayer")); return; }   // Training läuft: nicht stören
  var ov = document.getElementById("overlayRoot");
  if(ov && ov.innerHTML && versuch < 20){ setTimeout(function(){ blocDateiVonAussen(r, versuch + 1); }, 1500); return; }   // z. B. die Einführung ist offen: kurz warten
  if(r.zuGross || r.fehler || typeof r.text !== "string"){ showToast(t("fileError")); return; }
  var s = state.db.settings;
  s.katTab = "blocs"; stPlanAktiv = null; stPlanBauen = false; stPlanQuery = "";
  if(ov) ov.innerHTML = "";
  navStack = ["#home"];
  go("#katalog");
  workoutDateiText(r.text, true);
}
function blocDateiAbholen(){
  var bd = nativPlugin("BlocDatei");
  if(!bd) return;
  bd.abholen().then(function(r){ if(r && (r.text !== undefined || r.zuGross || r.fehler)) blocDateiVonAussen(r); }).catch(function(){});
}
if(IST_NATIV) window.addEventListener("load", function(){
  var bd = nativPlugin("BlocDatei");
  if(!bd) return;
  try{ bd.addListener("blocDatei", function(){ blocDateiAbholen(); }); }catch(e){}
  setTimeout(blocDateiAbholen, 700);   // Kaltstart: die Seite steht erst nach dem Laden
});
if(window.launchQueue && typeof window.launchQueue.setConsumer === "function"){   // Desktop-Chrome: installierte BLOC-Web-App als Programm für .bloc
  window.launchQueue.setConsumer(function(p){
    var h = p && p.files && p.files[0];
    if(!h || typeof h.getFile !== "function") return;
    h.getFile().then(function(f){
      if(f.size > 300000) return { zuGross:true };
      return f.text().then(function(text){ return { text:text }; });
    }).then(function(r){ setTimeout(function(){ blocDateiVonAussen(r); }, 600); }).catch(function(){ showToast(t("fileError")); });
  });
}
/* ---------- Teilen als Datei: Trainingsplan (TrainingsBLOC), BLOC und eigene Übung ----------
   Eine Datei ist JSON mit „bloc“ als Art: "programm" (Trainingsplan), "plan" (BLOC mit Sätzen), "uebung" (eigene Übung). Das Öffnen läuft über
   „Workout- oder Plan-Datei öffnen“ (workoutDateiOeffnen); alles wird beim Einlesen geprüft und erst nach einem Tipp auf „hinzufügen“ angelegt. */
function dateiTeilenBloc(art, name, obj, msg){
  var text = JSON.stringify(obj), fname = "bloc-"+art+"-"+String(name).replace(/[^\w\-]+/g, "_").slice(0, 40)+BLOC_ENDUNG;
  function nurText(){ if(navigator.share) navigator.share({ title:name, text:msg }).catch(function(err){ if(!err || err.name !== "AbortError") copyText(msg, t("shareLinkCopied")); }); else copyText(msg, t("shareLinkCopied")); }
  if(typeof IST_NATIV !== "undefined" && IST_NATIV){
    dateiAusgeben(fname, text, BLOC_MIME, msg).catch(function(err){ if(!nativAbbruch(err)) nurText(); });
    return;
  }
  try{   // Browser: die Datei über das Teilen-Menü des Systems, sonst als Download
    // erst als .bloc; nimmt das Teilen-Menü des Browsers die Endung nicht an, geht die Datei mit gleichem Inhalt als .json
    var kand = [new File([text], fname, { type:BLOC_MIME }), new File([text], fname.replace(/\.bloc$/, ".json"), { type:"application/json" })];
    for(var k = 0; k < kand.length; k++){
      if(navigator.canShare && navigator.canShare({ files:[kand[k]] })){
        navigator.share({ files:[kand[k]], title:name, text:msg }).catch(function(err){ if(!err || err.name !== "AbortError") herunterladen(); });
        return;
      }
    }
  }catch(e){}
  herunterladen();
  // Download ohne Teilen-Menü: sagen, wo die Datei liegt, und den Text zum Einfügen kopieren
  function herunterladen(){ dateiAusgeben(fname, text, BLOC_MIME); copyText(msg, t("shareDateiGespeichert")); }
}
/* Eigene Übung: nur die Felder, die BLOC kennt, und gültige Werte (auch beim Einlesen aus einer fremden Datei) */
function customSauber(c){
  if(!c || typeof c !== "object" || typeof c.name !== "string" || !c.name.trim()) return null;
  var cats = (Array.isArray(c.cats) ? c.cats : []).filter(function(x){ return LIB_CATS.some(function(k){ return k.id === x; }); });
  var equip = (Array.isArray(c.equip) ? c.equip : []).filter(function(x){ return EQUIPS.some(function(k){ return k.id === x; }); });
  var id = typeof c.id === "string" && c.id && c.id === idSauber(c.id) && c.id !== "__proto__" ? c.id : "my-"+uid();
  var ger = (Array.isArray(c.ger) ? c.ger : []).filter(function(x, i, l){ return GERAET_GYM.indexOf(x) > -1 && l.indexOf(x) === i; });
  if(ger.length && equip.indexOf("gym") < 0) equip.push("gym");
  var mus = (Array.isArray(c.muskeln) ? c.muskeln : []).filter(function(x, i, l){ return MUSKEL_GRP.some(function(g){ return g.id === x; }) && l.indexOf(x) === i; });
  var mehr = { muskeln:mus, ger:ger };   // Kontrollgang 25.12.: Art, Wiederholungen und Muskeln gingen beim Teilen verloren
  if(c.art === "wdh" || c.art === "zeit") mehr.art = c.art;
  if(parseInt(c.wdh) > 0) mehr.wdh = clamp(parseInt(c.wdh), 1, 100);
  return Object.assign(mehr, { id:id, name:c.name.trim().slice(0, 40), cats:cats, equip:equip.length ? equip : ["none"], perSide:!!c.perSide,
           reps:clamp(parseInt(c.reps)||4, 1, 30), work:clamp(parseInt(c.work)||30, 5, 600), rest:clamp(parseInt(c.rest)||0, 0, 300), hint:String(c.hint || "").slice(0, 80) });
}
function uebungTeilen(id){
  var c = findCustom(id);
  if(!c) return;
  dateiTeilenBloc("uebung", c.name, { bloc:"uebung", v:1, c:customDefOf({ id:id }) }, t("shareExMsg", { n:c.name }));
}
function uebungDateiOeffnen(j, extern){
  var c = customSauber(j.c);
  if(!c){ showToast(t("fileError")); return; }
  if(findCustom(c.id)){ showToast(t("exSchonDa", { n:c.name })); return; }
  if(findExercise(c.id)) c.id = "my-"+uid();   // die Kennung gehört schon einer anderen Übung: als eigene, neue Übung anlegen
  openActionSheet(extern ? t("blocDateiFrage", { n:c.name }) : c.name, [{ ico:P_CHECK, label:t("exDateiOk"), fn:function(){
    if(!state.db.customEx) state.db.customEx = [];
    state.db.customEx.push(c); save(); syncCustomEx();
    showToast(t("exDateiOk2", { n:c.name })); go("#library");
  } }]);
}
/* BLOC (Plan aus Übungen mit Sätzen): Übungen, Art, Pause und je Übung die Ziele (Sätze, Wiederholungen, Pause, Einheit, Timer) - ohne Gewichte und Verlauf */
function planPayload(p){
  var ids = stPlanIdsRoh(p), custom = [], z = {}, m = {}, aktivAlt = stPlanAktiv;
  stPlanAktiv = p.id;   // die Werte dieses BLOCs teilen
  ids.forEach(function(id){
    var ex = findExercise(id), e = studioEintrag(id) || {}, r = {};
    if(ex && ex.custom) custom.push(customDefOf(ex));
    if(e.ziel && e.ziel.saetze > 0) r.s = e.ziel.saetze;
    if(e.ziel && e.ziel.wdh > 0) r.w = e.ziel.wdh;
    if(e.pause != null) r.p = e.pause;
    var pe = p.einheit && p.einheit[id]; if(pe === "wdh" || pe === "zeit"){ r.e = pe; r.u = 1; } else if(e.einheit === "wdh" || e.einheit === "zeit") r.e = e.einheit;   // u: gilt nur in diesem BLOC
    if(e.timer && typeof e.timer === "object") r.t = [e.timer.reps || 0, e.timer.work || 0, e.timer.rest != null ? e.timer.rest : -1].concat(e.timer.n > 1 || e.timer.np != null ? [e.timer.n || 1, e.timer.np != null ? e.timer.np : ZEIT_NP] : []);   // dazu Wiederholungen je Satz und ihre Pause
    if(Object.keys(r).length) z[id] = r;
    if(p.modus && (p.modus[id] === "timer" || p.modus[id] === "saetze")) m[id] = p.modus[id];
  });
  stPlanAktiv = aktivAlt;
  var o = { n:p.name, i:ids, b:p.blockRest != null ? p.blockRest : 60, s:planStartArt(p), m:m, z:z };
  if(custom.length) o.c = custom;
  return o;
}
function planTeilen(p){
  if(!p || !stPlanIdsRoh(p).length){ showToast(t("progTeilenLeer")); return; }
  var namen = stPlanIdsRoh(p).map(function(id){ return tplText(findExercise(id).name); });
  dateiTeilenBloc("plan", p.name, Object.assign({ bloc:"plan", v:1 }, planPayload(p)), t("shareBlocMsg", { n:p.name })+"\n"+namen.map(function(n, i){ return (i + 1)+". "+n; }).join("\n"));
}
/* Eingelesener BLOC: prüft alles; fremde eigene Übungen stehen vorläufig in EXERCISES (wie beim Link), angelegt wird erst mit planAnlegen */
function planAusShare(x){
  if(!x || typeof x !== "object" || !Array.isArray(x.i)) return null;
  (Array.isArray(x.c) ? x.c : []).forEach(function(raw){
    var c = customSauber(raw);
    if(c && raw.id === c.id && !findExercise(c.id)){ var ex = customToEx(c); ex.sharedDef = c; EXERCISES.push(ex); }
  });
  var ids = [], alt = {};   // alt: die ID in der Datei – eine ältere Fassung kann eine inzwischen ersetzte Übung schicken (Test 32, 4)
  x.i.slice(0, 80).forEach(function(q){ var id = exIdNeu(q); if(typeof id === "string" && findExercise(id) && ids.indexOf(id) < 0){ ids.push(id); alt[id] = q; } });
  if(!ids.length) return null;
  var d = { name:String(x.n || t("planDefault", { n:stPlaene().filter(function(q){ return !q.entwurf; }).length + 1 })).slice(0, 40), ids:ids,
            std:x.s === "timer" || x.s === "saetze" ? x.s : null, br:clamp(parseInt(x.b)||0, 0, 600), modus:{}, z:{}, fehlt:x.i.length - ids.length };
  ids.forEach(function(id){
    var m = x.m && x.m[alt[id]], r = x.z && x.z[alt[id]], o = {};
    if(m === "timer" || m === "saetze") d.modus[id] = m;
    if(!r || typeof r !== "object") return;
    if(parseInt(r.s) > 0) o.s = clamp(parseInt(r.s), 1, 30);
    if(parseInt(r.w) > 0) o.w = clamp(parseInt(r.w), 1, 100);
    if(r.p != null && isFinite(+r.p)) o.p = clamp(Math.round(+r.p), 0, 600);
    if(r.e === "wdh" || r.e === "zeit"){ if(r.u) (d.einheit || (d.einheit = {}))[id] = r.e; else o.e = r.e; }
    if(Array.isArray(r.t)) o.t = { reps:clamp(parseInt(r.t[0])||0, 0, 30), work:clamp(parseInt(r.t[1])||0, 0, 600), rest:clamp(parseInt(r.t[2]) >= 0 ? parseInt(r.t[2]) : -1, -1, 600), n:clamp(parseInt(r.t[3])||1, 1, 30), np:parseInt(r.t[4]) >= 0 ? clamp(parseInt(r.t[4]), 0, 300) : -1 };
    if(Object.keys(o).length) d.z[id] = o;
  });
  return d;
}
function planShareWdh(tm, o){ if(o.n > 1) tm.n = o.n; if(o.np >= 0) tm.np = o.np; }   // Sätze × Wiederholungen nach Zeit
function studioZielOhneBloc(id){ var alt = stPlanAktiv; stPlanAktiv = null; var z = studioZiel(id); stPlanAktiv = alt; return z; }
/* legt den eingelesenen BLOC an; eigene Werte des Empfängers (Ziele, Pause …) bleiben unberührt */
function planAnlegen(d){
  adoptSharedCustoms({ items:d.ids.map(function(id){ return { ex:id }; }) });
  var p = { id:uid(), name:d.name, ids:d.ids.slice(), blockRest:d.br, updatedAt:Date.now() };
  if(d.std) p.standard = d.std;
  if(Object.keys(d.modus).length) p.modus = d.modus;
  if(d.einheit) p.einheit = d.einheit;
  stPlaene().push(p);
  var a = studioAlle();
  d.ids.forEach(function(id){
    var o = d.z[id];
    if(!o) return;
    var e = a[id] || (a[id] = { log:[] });
    /* Test 13, B: Übung ist schon da: die Ziele aus der Datei gelten nur für diesen neuen BLOC, die eigenen Werte der Übung bleiben */
    if(e.ziel || e.kg != null || (e.log || []).length){
      var z0 = studioZielOhneBloc(id), w = { ziel:{ saetze:o.s || z0.saetze, wdh:o.w || z0.wdh }, manuell:Date.now() };
      if(e.kg != null) w.kg = e.kg;
      if(o.p != null) w.pause = o.p; else if(e.pause != null) w.pause = e.pause;
      if(o.t){ w.timer = {}; if(o.t.reps) w.timer.reps = o.t.reps; if(o.t.work) w.timer.work = o.t.work; if(o.t.rest >= 0) w.timer.rest = o.t.rest; planShareWdh(w.timer, o.t); } else if(e.timer) w.timer = JSON.parse(JSON.stringify(e.timer));
      if(!p.werte) p.werte = {};
      p.werte[id] = w;
      if(o.e && !e.einheit) e.einheit = o.e;
      return;
    }
    if((o.s || o.w) && !e.ziel){ e.ziel = {}; if(o.s) e.ziel.saetze = o.s; if(o.w) e.ziel.wdh = o.w; e.manuell = Date.now(); }
    if(o.p != null && e.pause == null) e.pause = o.p;
    if(o.e && !e.einheit) e.einheit = o.e;
    if(o.t && !e.timer){ e.timer = {}; if(o.t.reps) e.timer.reps = o.t.reps; if(o.t.work) e.timer.work = o.t.work; if(o.t.rest >= 0) e.timer.rest = o.t.rest; planShareWdh(e.timer, o.t); }
  });
  save();
  return p;
}
function planDateiOeffnen(j, extern){
  var d = planAusShare(j);
  if(!d){ showToast(t("fileError")); return; }
  /* Test 13, G: richtige Mehrzahl; fehlende Übungen und gleichnamige BLOCs werden genannt */
  var hinweis = (d.fehlt > 0 ? " · "+t("planDateiFehlt", { n:d.fehlt }) : "")+(stPlaene().some(function(x){ return !x.entwurf && x.name === d.name; }) ? " · "+t("planDateiGleich") : "");
  openActionSheet((extern ? t("blocDateiFrage", { n:d.name }) : d.name)+hinweis, [{ ico:P_CHECK, label:t("planDateiOkU", { u:planAnzahl(d.ids.length) }), fn:function(){
    var p = planAnlegen(d);
    stPlanAktiv = p.id; stPlanBauen = false; stPlanQuery = "";
    showToast(t("planDateiOk2", { n:p.name })); go("#katalog");
  } }]);
}
/* TrainingsBLOC (Programm): Einträge aus dem Katalog bleiben Verweise, eigene Workouts und BLOCs stecken mit allem Nötigen in der Datei
   ({ bloc:"programm", v:1, n:Name, w:Wochen, d:Tage, i:[„lib:…“ | „run“ | „zufall“ | { w:Workout wie beim Link } | { p:BLOC }] }). Timer-Workouts (tw:) gehen nicht mit. */
function programmTeilen(p){
  if(!p || !p.items.length) return;
  var i = [];
  p.items.forEach(function(ref){
    ref = String(ref || "");
    var mw = ref.indexOf("my:") === 0 ? findMy(ref.slice(3)) : null, sp = ref.indexOf("plan:") === 0 ? stPlanFind(ref.slice(5)) : null;
    if(mw) i.push({ w:sharePayload(draftFromMy(mw)) });
    else if(sp && stPlanIdsRoh(sp).length) i.push({ p:planPayload(sp) });   // geteilt wird das Original
    else if(ref.indexOf("ls:") === 0){ var lx = laufSetupFinde(ref); if(lx) i.push({ l:{ rad:lx.rad ? 1 : 0, typ:lx.typ, v:lx.v } }); }
    else if(ref.indexOf("lib:") === 0 || ref === "run" || ref === "rad" || ref === "zufall") i.push(ref);
  });
  if(!i.length){ showToast(t("progTeilenLeer")); return; }
  dateiTeilenBloc("trainingsplan", p.name, { bloc:"programm", v:1, n:p.name, w:p.wochen || null, d:p.tage || [], i:i }, t("shareProgMsg", { n:p.name })+"\n"+programmText(p));
}
/* Erhaltene Plan-Datei: erst fragen, dann als neuer TrainingsBLOC anlegen (eigene Workouts und BLOCs darin kommen unter Meine bzw. Katalog › Meine) */
function programmDateiOeffnen(j, extern){
  var liste = Array.isArray(j.i) ? j.i.slice(0, 60) : [], eintraege = [];
  liste.forEach(function(x){
    if(typeof x === "string"){
      if(x === "run" || x === "rad" || x === "zufall" || (x.indexOf("lib:") === 0 && x === idSauber(x) && findLibWorkout(x.slice(4)))) eintraege.push(x);
    } else if(x && typeof x === "object" && x.w){
      var d = draftFromShare(x.w);
      if(d) eintraege.push(d);
    } else if(x && typeof x === "object" && x.l){
      var lq = laufSetupSauber(x.l);
      if(lq) eintraege.push({ lauf:lq });
    } else if(x && typeof x === "object" && x.p){
      var pd = planAusShare(x.p);
      if(pd) eintraege.push({ plan:pd });
    }
  });
  if(!eintraege.length){ showToast(t("fileError")); return; }
  var name = String(j.n || t("progName", { n:programmListe().length + 1 })).slice(0, 40);
  openActionSheet(extern ? t("blocDateiFrage", { n:name }) : name, [{ ico:P_CHECK, label:t("progDateiOk", { n:eintraege.length }), fn:function(){
    var items = eintraege.map(function(e){
      if(typeof e === "string") return e;
      if(e.lauf) return "ls:"+laufSetupHolen(e.lauf).id;
      if(e.plan) return "plan:"+planAnlegen(e.plan).id;
      adoptSharedCustoms(e);
      return "my:"+createMyFromDraft(e).id;
    });
    var tage = (Array.isArray(j.d) ? j.d : []).filter(function(d, k, a){ return d === (d|0) && d >= 0 && d <= 6 && a.indexOf(d) === k; });
    programmListe().push({ id:uid(), name:name, items:items, tage:tage, wochen:KP_WOCHEN.indexOf(j.w) > -1 ? j.w : null, am:"alle", pos:0, updatedAt:Date.now() });
    save(); showToast(t("progDateiOk2", { n:name })); go("#koerper");
  } }]);
}
/* Link öffnen: Workout auf dem Deckblatt zeigen - speichern erst mit „Als Eigenes speichern“ */
function draftFromShare(p){
  if(!p || !Array.isArray(p.i)) return null;
  (p.c || []).forEach(function(c){
    if(c && typeof c.id === "string" && c.id === idSauber(c.id) && c.id && c.name && !findExercise(c.id)){
      var ex = customToEx(c); ex.sharedDef = c; EXERCISES.push(ex);
    }
  });
  var uni = Array.isArray(p.u);
  var items = [], missing = 0;
  p.i.forEach(function(x){
    var id = uni ? x : (x && x[0]);
    var ex = typeof id === "string" && findExercise(id);
    if(!ex){ missing++; return; }
    items.push(uni ? itemFromEx(id) : Object.assign({ ex:id, reps:clamp(parseInt(x[1])||ex.reps, 1, 60), work:clamp(parseInt(x[2])||ex.workSec, 5, 600), rest:clamp(parseInt(x[3])||0, 0, 300) }, parseInt(x[4]) > 0 ? { wdh:clamp(parseInt(x[4]), 1, 200) } : {}));
  });
  if(!items.length) return null;
  return { key:"shared:", src:"shared", name:String(p.n || t("myDefaultName")).slice(0, 40),
           mode: uni ? "uniform" : "individual",
           reps: uni ? clamp(parseInt(p.u[0])||6, 1, 60) : 6, work: uni ? clamp(parseInt(p.u[1])||30, 5, 600) : 30,
           rest: uni ? clamp(parseInt(p.u[2])||0, 0, 300) : 10, blockRest: clamp(parseInt(p.b)||0, 0, 600),
           items:items, _missing:missing };
}
function renderImport(code){
  app.innerHTML = topbar(t("kindShared"), { back:"#home" })+'<div class="empty" style="padding:40px 20px;">…</div>';
  bindCommon();
  decodeShare(code || "").then(function(p){
    var d = draftFromShare(p);
    if(!d) throw new Error("empty");
    coverDraft = d;
    if(navTop().indexOf("#import/") === 0){ navStack[navStack.length-1] = "#cover/shared"; setUrl("#cover/shared"); }
    render();
    if(d._missing) showToast(t("sharedMissing", { n:d._missing }));
  }).catch(function(){
    if(navTop().indexOf("#import/") !== 0) return;
    app.innerHTML = topbar(t("kindShared"), { back:"#home" })+'<div class="empty" style="padding:40px 20px;">'+t("shareBad")+'</div>';
    bindCommon();
  });
}
/* Eigene Übungen aus einem geteilten Link werden erst beim Speichern übernommen */
function adoptSharedCustoms(d){
  var changed = false;
  d.items.forEach(function(it){
    var ex = findExercise(it.ex);
    if(ex && ex.sharedDef && !findCustom(ex.id)){
      if(!state.db.customEx) state.db.customEx = [];
      state.db.customEx.push(ex.sharedDef); changed = true;
    }
  });
  if(changed){ save(); syncCustomEx(); }
}

/* ============ Eigenes Workout und Deckblatt: gemeinsamer Editor mit Drag & Drop ============ */
var ICON_GRIP = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg>';

/* Baukasten: Arbeitskopie, die sich selbst speichert - sobald mindestens eine Übung drin ist, wird jede Änderung sofort gesichert
   (kein „Speichern“-Knopf nötig). Ein neues Workout ohne Übung bleibt unangelegt (neu = noch nicht in der Liste). */
var bauEntwurf = null;
function renderMyBuild(id){
  if(!bauEntwurf || bauEntwurf.key !== id){
    if(id === "new"){
      bauEntwurf = { key:id, neu:true, d:{ id:uid(), name:t("myDefaultName"), mode:"uniform", reps:6, work:30, rest:10, blockRest:60, items:[] } };
      if(bauNeuWs){ bauEntwurf.d.ws = bauNeuWs; bauEntwurf.d.blockRest = 10; }   // Mobility & Stretch: ab Werk 10 s Pause (Kevin 29.12., vorher 60)
      bauNeuWs = "";
    }
    else { var mw = findMy(id); if(!mw){ goErsetze("#library"); return; } bauEntwurf = { key:id, d:draftCopy(mw) }; }
  }
  renderDraftPage(bauEntwurf.d, { cover:false, back:bauEntwurf.d.ws ? "#warmstretch" : "#library", id:bauEntwurf.d.id, bau:bauEntwurf });
}
/* Ein neues Workout steht erst mit „Speichern“ in Meine. Wer es mit Übungen verlässt (Pfeil oben oder Zurück-Geste), wird gefragt;
   gibt true zurück, wenn die Frage gezeigt wurde (dann wartet die Seite auf die Antwort). */
function bauVerlassenFrage(){
  var b = bauEntwurf;
  if(parseHash()[0] !== "mybuild" || !b || !b.neu || !b.d.items.length) return false;
  var zurueck = b.d.ws ? "#warmstretch" : "#library";
  openActionSheet(t("bauNichtGespeichert"), [
    { ico:P_CHECK, label:t("save"), fn:function(){ bauSpeichern(b); bauEntwurf = null; showToast(t("wbGespeichert")); goBack(zurueck); } },
    { ico:P_TRASH, label:t("verwerfen"), danger:true, fn:function(){ bauEntwurf = null; goBack(zurueck); } }
  ]);
  return true;
}
function bauSpeichern(b){
  var d = b.d, l = state.db.myWorkouts || (state.db.myWorkouts = []), mw = null;
  for(var i=0;i<l.length;i++) if(l[i].id === d.id) mw = l[i];
  if(!mw){ mw = { id:d.id }; l.push(mw); }
  mw.name = d.name; mw.mode = d.mode; mw.reps = d.reps; mw.work = d.work; mw.rest = d.rest; mw.blockRest = d.blockRest;
  mw.items = draftCopy(d.items); mw.updatedAt = Date.now();
  if(d.fromPlan) mw.fromPlan = d.fromPlan;   // aus einem Plan („Nach Zeit“) entstanden: bleibt mit ihm verknüpft
  if(d.ws) mw.ws = d.ws; else delete mw.ws;
  save();
  if(b.neu){   // ab jetzt ein normales Workout: Adresse und Zurück-Verlauf zeigen darauf
    b.neu = false; b.key = d.id;
    navStack[navStack.length-1] = "#mybuild/"+d.id; setUrl(navTop());
  }
  b.dirty = false;
}
function renderCover(kind, id){
  var key = kind+":"+(id||"");
  if(!coverDraft || coverDraft.key !== key || (coverDraft.rsSig != null && coverDraft.rsSig !== schonSig())){   // Rücksicht geändert: neu anpassen
    if(kind==="lib"){ var lw = findLibWorkout(id); if(!lw){ goErsetze("#library"); return; } coverDraft = draftFromLib(lw); }
    else if(kind==="my"){ var mw = findMy(id); if(!mw){ goErsetze("#library"); return; } coverDraft = draftFromMy(mw); }
    else { goErsetze("#library"); return; }
  }
  renderDraftPage(coverDraft, { cover:true, back:coverDraft.ws ? "#warmstretch" : "#library" });
}

/* cfg.cover: Deckblatt (Änderungen nur für dieses Training) - sonst Baukasten (speichert sofort).
   Aufbau (2026-09): Übungen als große Kacheln mit Figur und Namen. Antippen = hinzufügen (Kachel wird blau und
   zeigt ihre Position), nochmal antippen = entfernen. Der Ablauf steht als schmaler Streifen oben; ein Tipp auf
   eine Übung darin öffnet Zeiten, Verschieben, Tauschen, Entfernen. „Sinnvoll ordnen“ sortiert fachlich:
   große Übungen zuerst, Unter- und Oberkörper und Rumpf im Wechsel, Dehnen am Ende. */
function wbSinnvollOrdnen(items){
  var dehn = [], topf = { full:[], lower:[], upper:[], core:[] };
  items.forEach(function(it){
    var ex = findExercise(it.ex);
    if(!ex || exIsMobility(it.ex)){ dehn.push(it); return; }
    var r = exProfile(ex).region;
    (topf[r] || topf.full).push(it);
  });
  // schwere Übungen (Stufe) innerhalb jeder Gruppe zuerst - solange die Kraft noch frisch ist
  Object.keys(topf).forEach(function(k){ topf[k].sort(function(a, b){ return (findExercise(b.ex).level||2) - (findExercise(a.ex).level||2); }); });
  var aus = topf.full.slice(), reihe = ["lower", "upper", "core"], i = 0;
  while(topf.lower.length || topf.upper.length || topf.core.length){
    var k = reihe[i++ % 3];
    if(topf[k].length) aus.push(topf[k].shift());
  }
  return aus.concat(dehn);
}
function wbTauschKandidat(d, i){
  var alt = findExercise(d.items[i].ex);
  if(!alt) return null;
  var drin = {}; d.items.forEach(function(it){ drin[it.ex] = true; });
  var p = d._params, reg = exProfile(alt).region;
  var pool = EXERCISES.filter(function(ex){
    return !drin[ex.id] && !istSkill(ex) && fuerBau(ex) && !ruecksichtAus(ex) && exTrainArt(ex) === exTrainArt(alt) && !libHidden("ex:"+ex.id) && (ex.main === alt.main || (p && p.level === 3 && spIstPuls(alt) && spIstPuls(ex))) && (!p || !p.train || ((spAusrOk(ex, p) || spPulsDazu(ex, p) || (!spAusrOk(alt, p) && spGehtImmer(ex) && spIstPuls(ex) === spIstPuls(alt))) && (p.einheit === "wdh" || p.anzahl > 0 || spMitGewicht(ex) === spMitGewicht(alt))));   // jede Trainingsart tauscht gegen dieselbe, Ausrüstung wie bei der Auswahl
  });
  if(p && p.level === 3) pool = pool.filter(function(ex){ return !SP_KLEIN.test(ex.id); });   // Gelenk- und Griffübungen nie bei Intensiv, auch nicht als letzter Ausweg
  if(p && p.train){   // auch getauscht wird nur gegen Passendes für die gewählte Intensität; ein zweiter Burpee kommt bei Mittel nicht dazu
    var sonst = {};   // Bereiche, die der Rest des Trainings schon abdeckt
    d.items.forEach(function(it, k){ var e = k !== i && findExercise(it.ex); if(e) spZonen(e).forEach(function(z){ sonst[z] = true; }); });
    var luecke = !spStufeOk(alt, p.level) || (!spAusrOk(alt, p) && !spPulsDazu(alt, p)) ? spZonen(alt).filter(function(z){ return !sonst[z]; }) : [],   // eine Lückenfüllerin: am liebsten gegen eine andere für denselben Bereich
        statt = luecke.length ? pool.filter(function(ex){ return spFuellRang(ex, p.level) <= spFuellRang(alt, p.level) && luecke.every(function(z){ return spZonen(ex).indexOf(z) > -1; }); }) : [];
    pool = statt.length ? statt : spVorrat(pool, p.level, 1);
    if(p.level === 2 && pool.some(function(ex){ return !istBurpee(ex); })) pool = pool.filter(function(ex){ return !istBurpee(ex); });
  }
  var rest = d.items.map(function(it, k){ return k !== i && findExercise(it.ex); }).filter(Boolean), neu = pool.filter(function(ex){ return !spFamilieDoppelt(rest, ex); });
  if(neu.length) pool = neu;
  var einer = pool.filter(function(ex){ return !spZweiterBurpee(rest, ex); });
  if(einer.length) pool = einer;
  var gleich = pool.filter(function(ex){ return exProfile(ex).region === reg; });
  var wahl = gleich.length ? gleich : pool;
  return wahl.length ? wahl[Math.floor(Math.random()*wahl.length)] : null;
}
function renderDraftPage(d, cfg){
  var s = state.db.settings;
  // Dehn- und Mobility-Übungen stehen immer am Ende
  var geordnet = stretchLast(d.items, function(it){ return it.ex; });
  if(geordnet.some(function(it, i){ return it !== d.items[i]; })){
    d.items = geordnet;
  }
  function ohne(l, x){ return l.filter(function(v){ return v !== x; }); }
  var cat = selArr(s.buildCats || s.buildCat).filter(function(c){ return c === "cardio"; }), sort = s.libSort === "az" ? "az" : "std";
  var equip = selArr(s.buildEquips).filter(function(e){ return e !== "gym"; });   // „Fitnessstudio“ regelt die Trainingsart darüber
  var zonen = kkNorm(s.buildZonen);
  var run = draftRun(d);
  var exs = d.items.filter(function(it){ return !it.schonWeg; }).map(function(it){ return findExercise(it.ex); }).filter(Boolean);
  var cats = [];
  exs.forEach(function(ex){ ex.cats.forEach(function(c){ if(cats.indexOf(c)<0) cats.push(c); }); });
  var hasSides = exs.some(function(ex){ return ex.perSide; });
  var dauer = fmtDuration(workoutDuration(run));

  // Position(en) jeder Übung im Ablauf - für die blaue Markierung der Kacheln
  var pos = {};
  d.items.forEach(function(it, i){ (pos[it.ex] = pos[it.ex] || []).push(i+1); });
  function kachel(ex, kurz){
    if(kurz) return uebKachel({ kurz:true, bild:ex.id, name:tplText(ex.name), attr:'data-wbex="'+ex.id+'"', q:exSearchText(ex), cat:exFarbe(ex), nr:pos[ex.id] || [] });
    return uebKachel({ bild:ex.id, name:tplText(ex.name), attr:'data-wbex="'+ex.id+'"', q:exSearchText(ex), cat:exFarbe(ex), nr:pos[ex.id] || [],
      unter:kachelMuskel(ex)+(gymSatzKachel(ex.id) ? '<span class="st-sub an">'+esc(gymSatzKachel(ex.id))+'</span>' : ''),   // Fitnessstudio-Übung: nur was eingetragen bzw. selbst als Ziel gesetzt wurde
      innen:'<span class="wb-i" aria-hidden="true">i</span>'+exFavBtn(ex.id) });   // das i zeigt nur: lange drücken = Info
  }
  // Ablauf: Deckblatt = große Kacheln in Reihenfolge, Baukasten = schmaler Streifen
  function ablaufKachel(it, i){
    var ex = findExercise(it.ex);
    if(!ex) return "";
    var tm = itemTiming(d, it);
    var satz = exIstStudio(ex) ? (gymSatzKachel(ex.id) ? '<span class="st-sub an">'+esc(gymSatzKachel(ex.id))+'</span>' : '') : '<span class="st-sub">'+timingText(tm, ex.perSide)+'</span>';   // Fitnessstudio: Gewicht × Wiederholungen nur nach Eintrag oder eigenem Ziel
    if(it.schonWeg) return uebKachel({ bild:ex.id, name:tplText(ex.name), attr:'data-rsweg-item="'+i+'"', cat:exFarbe(ex), klasse:"wb-ablauf rs-weg",
      innen:'<span class="wb-nr">×</span>', unter:'<span class="rs-statt">'+schonIHTML(it, i)+'</span>' });
    if(it.schonStatt) return uebKachel({ bild:ex.id, name:tplText(ex.name), attr:'data-wbitem="'+i+'"', cat:exFarbe(ex), klasse:"wb-ablauf rs-getauscht",
      innen:'<span class="wb-nr">'+(i+1)+'</span>',
      unter:'<span class="rs-statt"><s lang="'+(currentLang() === "en" ? "en" : "de")+'">'+esc(schonNameKurz(it.schonStatt, it.ex))+'</s>'+schonIHTML(it, i)+'</span>'+satz });   // Test 25b, H; mit der Zeit wie jede andere Kachel (Test 32, 5)
    return uebKachel({ bild:ex.id, name:tplText(ex.name), attr:'data-wbitem="'+i+'"', cat:exFarbe(ex), klasse:"wb-ablauf",
      innen:'<span class="wb-nr">'+(i+1)+'</span>',
      unter:satz });
  }
  var streifen = d.items.map(function(it, i){
    var ex = findExercise(it.ex);
    if(!ex) return "";
    return '<button type="button" class="wb-mini" data-wbitem="'+i+'" style="--cat:'+exFarbe(ex)+'" aria-label="'+esc((i+1)+". "+tplText(ex.name))+'">'+
      (ILLU[ex.id] ? illuStillHTML(ex.id, "wb-mini-illu") : (ex.custom ? '<span class="ex-symbol mini">'+exSymbol(ex)+'</span>' : ''))+'<span class="wb-mini-nr">'+(i+1)+'</span>'+
      '<span class="wb-mini-name">'+esc(tplText(ex.name))+'</span></button>';
  }).join("");

  // Zeiten: Vorlagen, einheitlich/individuell, Pause zwischen Übungen (auf dem Deckblatt zugeklappt)
  var rests = [0,10,15,30,45,60,90,120];
  if(rests.indexOf(d.blockRest) < 0) rests.push(d.blockRest);
  var optInner =
    '<label>'+t("timesLabel")+'</label>'+
    '<div class="seg-row">'+
      '<button type="button" data-mode="uniform" class="'+(d.mode==="uniform"?"active":"")+'">'+t("modeUniform")+'</button>'+
      '<button type="button" data-mode="individual" class="'+(d.mode==="individual"?"active":"")+'">'+t("modeIndividual")+'</button>'+
    '</div>'+
    (d.mode==="uniform"
      ? '<div class="tm-grid"><div><label>'+t("tmReps")+'</label>'+stepperHTML("d-reps", d.reps, 1, 30, 1)+'</div>'+
        '<div><label>'+t("tmWork")+'</label>'+stepperHTML("d-work", d.work, 5, 600, 5)+'</div>'+
        '<div><label>'+t("tmRest")+'</label>'+stepperHTML("d-rest", d.rest, 0, 300, 5)+'</div></div>'
      : '<div class="tm-hint">'+t("modeIndividualHint")+'</div>')+
    (hasSides ? '<div class="tm-hint">'+t("sidesNote")+'</div>' : '')+
    '<label for="d-br">'+t("myRest")+'</label>'+
    '<select id="d-br">'+rests.sort(function(a,b){return a-b;}).map(function(v){
      return '<option value="'+v+'"'+(v===d.blockRest?' selected':'')+'>'+v+' s</option>'; }).join("")+'</select>'+
    (cfg.cover ? '<div class="opt-sep"></div>'+toggleRow("c-voice", t("voice"), t("voiceDesc"), s.voice === true) : '');
  var optOpen = !!s.coverOpts;
  var optSummary = (d.mode==="uniform" ? t("modeUniform")+' '+timingText({ reps:d.reps, work:d.work, rest:d.rest }, false) : t("modeIndividual"))+
    SEP+t("optRestShort", { n:d.blockRest })+(cfg.cover ? SEP+t(s.voice === true ? "optVoiceOn" : "optVoiceOff") : '');
  var optionsHTML = '<div class="card opt-card">'+
      '<div class="opt-head" data-opttoggle role="button" tabindex="0" aria-expanded="'+optOpen+'">'+
        '<div><div class="opt-title">'+t("optTitle")+'</div><div class="opt-sum">'+optSummary+'</div></div>'+
        '<span class="tpl-chev'+(optOpen?'':' zu')+'" aria-hidden="true">&#9662;</span></div>'+
      (optOpen ? '<div class="opt-body">'+optInner+'</div>' : '')+
    '</div>';

  // Übungsauswahl: große Kacheln, gefiltert wie in der Bibliothek
  var palOpen = !cfg.cover || d._pal;
  var palHTML = "", hw = hinweise("", []);
  if(palOpen && d.ws){   // Mobility & Stretch: nur Aufwärm- bzw. Dehnübungen, bei Dehnen mit Körperregionen
    var wsSel = selArr(s.wsRegionen), wsAlle = wsUebungen(d.ws);
    var wsZon = kkNorm(s.wsZonen);
    var wsListe = wsAlle.filter(function(ex){ return (d.ws !== "dehn" || wsRegionOk(ex.id, wsSel)) && zonePasst(ex, wsZon); })
      .sort(function(a, b){ return (isExFav(b.id) ? 1 : 0) - (isExFav(a.id) ? 1 : 0); });
    hw = hinweise("bau", ["wbTippen"].concat(d.ws === "dehn" ? ["wsRegionHint"] : []));
    // Kevin 29.12.: nach Körperbereichen geordnet und aufklappbar, wie die Auswahl beim Krafttraining
    var wsJe = {};
    wsListe.forEach(function(ex){ var r = wsBereichVon(ex.id, d.ws === "dehn" ? wsSel : []); (wsJe[r] = wsJe[r] || []).push(ex); });
    var wsHTML = WS_REGIONEN.concat(["eigene"]).filter(function(r){ return wsJe[r]; }).map(function(r){
      var id = "w-"+r, offen = katOffenStd(id, false), gew = wsJe[r].filter(function(ex){ return pos[ex.id]; }).length;
      return katZeileHTML(id, r === "eigene" ? katIcon(r) : wsRegionIcon(r), r === "eigene" ? t("stOwn") : t("rg_"+r), wsJe[r].length,
        '<div class="fig-grid">'+wsJe[r].map(function(ex){ return kachel(ex, !offen); }).join("")+'</div>', offen,
        (gew ? '<span class="kat-n">'+esc(t("katGewaehlt", { n:gew }))+'</span>' : ''));
    }).join("");
    palHTML = '<div class="section-title">'+t("wbWaehlen")+'</div>'+
      tippZeileHTML("info", "tippInfo")+hw.z(0, "page-hint")+
      suchFeldHTML(buildQuery, "b")+
      (d.ws === "dehn" ? hw.z(1, "page-hint") : '')+wsRegionFilterHTML(wsSel, wsListe.length, "Ex", wsZon, d.ws === "dehn")+
      '<div id="dz-pal" style="--bereich:var(--ws-color);--hue:var(--ws-color)">'+(wsHTML || '<div class="empty" style="padding:20px;">'+t("libEmpty")+'</div>')+'</div>'+
      '<div class="empty" data-noresult style="display:none;padding:20px;">'+t("noResult")+'</div>';
  } else if(palOpen){
    // nur Übungen der gewählten Trainingsarten (nichts gewählt = alle), schon Gewähltes bleibt im Ablauf
    var palTrain = studioTrainWahl(), palSchw = studioSchwWahl();
    var palListe = sortedExercises(cat, sort, equip, [], zonen).filter(function(ex){ return fuerBau(ex) && trainPasst(ex, palTrain) && schwPasst(ex, palSchw); });
    hw = hinweise("bau", ["wbTippen"]);
    // Nach Körperregionen geordnet wie im Katalog und im Plan-Bau: Brust, Rücken, Schultern, Arme, Bauch & Rumpf, Beine & Po, Cardio, Eigene
    var je = {};
    palListe.forEach(function(ex){ var g = istSkill(ex) ? "skills" : katGruppeVon(ex); (je[g] = je[g] || []).push(ex); });
    var bereiche = KAT_GRUPPEN.map(function(g){ return { id:g.id, name:t(g.key) }; }).concat([{ id:"eigene", name:t("stOwn") }, { id:"skills", name:t("katSkills") }]);
    var bereichHTML = bereiche.filter(function(b){ return je[b.id]; }).map(function(b){
      var gew = je[b.id].filter(function(ex){ return pos[ex.id]; }).length;
      return katZeileHTML("b-"+b.id, katIcon(b.id), b.name, je[b.id].length,
        '<div class="fig-grid">'+je[b.id].map(function(ex){ return kachel(ex, !katOffenStd("b-"+b.id, false)); }).join("")+'</div>', katOffenStd("b-"+b.id, false),
        (gew ? '<span class="kat-n">'+esc(t("katGewaehlt", { n:gew }))+'</span>' : '')+katSkillI(b.id), je[b.id].every(exIstStudio));
    }).join("");
    palHTML = '<div class="section-title">'+t("wbWaehlen")+'</div>'+
      bauTrainHTML()+
      (cfg.cover ? '' : bauArtHTML("timer", false))+
      tippZeileHTML("info", "tippInfo")+hw.z(0, "page-hint")+
      airFilterHTML("b", !!s.buildFilterOpen, cat, equip, sort, [["std", t("sortStd")], ["az", "A&ndash;Z"]], palListe.length, true, zonen)+
      suchFeldHTML(buildQuery, "b", "", true)+
      '<div id="dz-pal">'+(bereichHTML || '<div class="empty" style="padding:20px;">'+t("libEmpty")+'</div>')+'</div>'+
      '<div class="empty" data-noresult style="display:none;padding:20px;">'+t("noResult")+'</div>';
  }

  /* Deckblatt-Aktionen: nur „Los geht's“ ist groß; bei „Überrasch mich“ zusätzlich groß „Nochmal mischen“ */
  function coverAct(attrs, ico, label, cls){
    return '<button type="button" class="cover-act'+(cls?' '+cls:'')+'" '+attrs+(exs.length?'':' disabled')+'><span class="ca-ico">'+ico+'</span><span>'+esc(label)+'</span></button>';
  }
  var ICON_MISCHEN = svgIcon('<path d="M3 7h3c2.6 0 4 1.6 5.2 3.9l1.6 3C14 16.3 15.5 17 18 17h3M3 17h3c1.5 0 2.6-.5 3.4-1.5M14.3 7.9C15.2 7.3 16.4 7 18 7h3M18 4l3 3-3 3M18 14l3 3-3 3"/>');
  var favOn = isFav(d.key);
  /* „Überrasch mich“ und geteilte Workouts sind noch nicht gespeichert: Speichern legt (einmal) eine Kopie unter Meine an, der Stern speichert bei Bedarf
     und markiert diese Kopie als Favorit (d._myId merkt sich die Kopie) */
  var entwurfsArt = d.src === "surprise" || d.src === "shared";
  var meineId = entwurfsArt && d._myId && findMy(d._myId) ? d._myId : null;
  var gespeichert = !!meineId && !d._nachSpeichern;
  var sternAn = entwurfsArt ? !!meineId && isFav("my:"+meineId) : favOn;
  var coverActs = '<div class="cover-acts">'+
    (d.src!=="neu" ? coverAct(entwurfsArt ? 'data-favdraft aria-pressed="'+sternAn+'"' : 'data-fav="'+d.key+'" aria-pressed="'+favOn+'"', sternAn ? '★' : '☆', t("favorite"), sternAn ? 'on' : '') : '')+
    (entwurfsArt && gespeichert ? coverAct('data-savemy', '✓', t("wbGespeichert"), 'on')
      : coverAct('data-savemy', svgIcon(ICON_COPY), t(d.src==="my" ? "actCopy" : "actSave")))+
    coverAct('data-share', ICON_SHARE, t("share"))+
    (d.src==="lib" ? coverAct('data-coverhide', svgIcon(ICON_EYE_OFF), t("hideShort")) : '')+
  '</div>';
  var kind = d.src==="lib" ? "kindLib" : d.src==="surprise" ? "kindSurprise" : d.src==="shared" ? "kindShared" : "kindMy";
  var warmDehn = d.src==="lib" && libIstWarmDehn(findLibWorkout(d.key.slice(4)));
  /* Überwiegend Fitnessstudio-Übungen: Gewicht × Wiederholungen steht vorn (Plan), der Timer ist ein zweiter, optionaler Knopf */
  var gymLastig = !d.ws && !warmDehn && exs.length > 0 && exs.filter(exIstStudio).length*2 >= exs.length;
  var rsLeer = !!cfg.cover && !exs.length && d.items.some(function(it){ return it.schonWeg; });   // Test 25, F: alles weggeschont
  var head = cfg.cover
    ? '<div class="card cover-hero">'+
        '<div class="cover-kicker">'+t(kind)+'</div>'+
        '<h2 class="cover-name">'+esc(d.name)+'</h2>'+
        /* Test 25, F: alles weggeschont - sagen warum, und ein passendes Workout anbieten (Überrasch mich hält die Rücksicht ein) */
        (rsLeer
          ? '<p class="cover-rsleer">'+esc(t("rsAllesWeg"))+'</p><button type="button" class="btn btn-primary" data-rssurprise>'+esc(t("surprise"))+'</button>'
          : '<div class="cover-meta">'+t("exCount", { n:exs.length })+SEP+dauer+'</div>')+
        (exs.length ? '<div class="cat-tags">'+catTags(cats)+'</div>' : '')+
        (exs.length ? '<div class="cover-equip">'+esc(t("equipLabel"))+': '+esc(woEquipText(exs))+'</div>' : '')+
        (d.src === "lib" && LIB_WORKOUT_INFO[d.key.slice(4)] ? '<details class="cover-info-klapp"><summary>'+esc(t("coverUeber"))+'<span class="tpl-chev" aria-hidden="true">&#9662;</span></summary><p class="cover-info">'+esc(LIB_WORKOUT_INFO[d.key.slice(4)][currentLang() === "en" ? 1 : 0])+'</p></details>' : '')+
        (exs.length ? kkKopfHTML(d.items.map(function(it){ return it.ex; }), !!(warmDehn || d.ws)) : '')+
        (rsLeer ? '' : gymLastig
          ? '<button class="btn btn-primary" data-goplan'+(exs.length?'':' disabled')+'>'+svgIcon(CAT_ICON.weight)+' '+t("coverGewichte")+'</button>'+
            '<button class="btn btn-secondary" data-go'+(exs.length?'':' disabled')+'>'+ICON_PLAY+' '+t("katPlanStart")+'</button>'
          : '<button class="btn btn-primary" data-go'+(exs.length?'':' disabled')+'>'+ICON_PLAY+' '+t("letsGo")+'</button>')+
        (d.src==="surprise" ? '<button class="btn btn-secondary wb-mischen" data-reroll>'+ICON_MISCHEN+' '+t("wbMischen")+'</button>' : '')+
        coverActs+
        (exs.length ? '<div class="cover-langhinweis">'+esc(t("coverLangHint"))+'</div>' : '')+
      '</div>'
    : '<div class="card"><label for="m-name">'+t("name")+'</label>'+
        '<input type="text" id="m-name" value="'+esc(d.name)+'" maxlength="40">'+
        (exs.length ? kkKopfHTML(d.items.map(function(it){ return it.ex; }), !!d.ws) : '')+'</div>';

  var ablaufHTML = cfg.cover
    ? '<div class="section-title wb-kopf"><span>'+t("myInWorkout", { n:exs.length, d:dauer })+'</span>'+
        (exs.length > 2 ? '<button type="button" class="sec-link" data-wbordnen>'+esc(t("wbOrdnen"))+'</button>' : '')+'</div>'+
      '<div class="fig-grid">'+d.items.map(ablaufKachel).join("")+'</div>'+
      (palOpen ? '' : '<button type="button" class="my-new" data-palopen>'+ICON_PLUS+' '+t("myAdd")+'</button>')
    : d.items.length
      // Der Ablauf bleibt beim Scrollen unter der Kopfzeile stehen: beim Wählen sieht man immer, was schon im Workout ist
      ? '<div class="plan-sticky" id="plan-sticky"><div class="plan-sticky-kopf"><b>'+esc(t("wbAblauf"))+'</b><span>'+esc(t("exCount", { n:exs.length })+" · "+dauer)+'</span>'+
          (exs.length > 2 ? '<button type="button" class="sec-link" data-wbordnen>'+esc(t("wbOrdnen"))+'</button>' : '')+'</div>'+
          '<div class="wb-streifen">'+streifen+'</div></div>'
      : '<div class="section-title wb-kopf"><span>'+t("wbAblauf")+'</span></div><div class="fav-empty">'+esc(t("wbLeer"))+'</div>';

  app.innerHTML =
    topbar(cfg.cover ? t("coverTitle") : t("myWorkout"), { back:cfg.back, right: hw.knopf + (palOpen ? lupeHTML("b", buildQuery) : "") + (cfg.cover ? "" :
      '<button class="iconbtn" data-share title="'+t("shareWo")+'" aria-label="'+t("shareWo")+'" '+(d.items.length?'':'disabled style="opacity:.35"')+'>'+ICON_SHARE+'</button>') }) +
    // Aufwärm- und Dehnprogramme: Überschrift, Kacheln und Figuren in der Farbe von Aufwärmen & Dehnen
    (warmDehn ? '<div style="--bereich:var(--ws-color)">' : '<div>') + head + ablaufHTML + (warmDehn || !exs.length ? '' : auswertungHTML(d.items.map(function(it){ return it.ex; }), { offen:palOpen })) + optionsHTML + palHTML + '</div>' +
    (cfg.cover || cfg.bau.neu ? '' : '<button class="btn btn-danger" data-mydel style="margin-top:18px;">'+ICON_TRASH+' '+t("myDelete")+'</button>')+
    '<div style="height:'+(cfg.cover ? 40 : 96)+'px"></div>'+
    (cfg.cover ? '' : '<div class="wb-leiste"><div class="wb-leiste-in"><span><b>'+t("exCount", { n:exs.length })+'</b><br>'+dauer+'</span>'+
      '<span class="wb-knoepfe">'+speicherKnopf()+
      '<button type="button" class="btn '+(cfg.bau.neu ? 'btn-secondary' : 'btn-primary')+'" data-tocover'+(d.items.length ? '' : ' disabled')+'>'+ICON_PLAY+' '+t("start")+'</button></span></div></div>');
  function speicherKnopf(){   // neues Workout: „Speichern“ nimmt es in Meine auf; ein gespeichertes sichert jede Änderung selbst und zeigt nur „Gespeichert“
    return cfg.bau.neu
      ? '<button type="button" class="btn btn-primary" data-wbsave'+(d.items.length ? '' : ' disabled')+'>'+ICON_SAVE+' '+t("save")+'</button>'
      : '<button type="button" class="btn btn-secondary" data-wbsave disabled>'+ICON_SAVE+' '+t("wbGespeichert")+'</button>';
  }
  if(!cfg.cover){   // Zurück: ein neues, nicht gespeichertes Workout fragt erst nach (Speichern · Verwerfen)
    var zur = app.querySelector("[data-back]");
    if(zur){ zur.removeAttribute("data-back"); zur.addEventListener("click", function(){ if(!bauVerlassenFrage()){ bauEntwurf = null; goBack(cfg.back); } }); }
  }
  bindCommon();
  var stK = app.querySelector("#plan-sticky"), tbK = app.querySelector(".topbar");   // der Ablauf klebt direkt unter der Kopfzeile
  if(stK && tbK) stK.style.top = Math.max(0, Math.round(tbK.getBoundingClientRect().height) - 2)+"px";
  if(d._streifenEnde){ d._streifenEnde = false; var strK = app.querySelector(".wb-streifen"); if(strK) strK.scrollLeft = strK.scrollWidth; }   // neu Gewähltes steht am Ende

  function speichern(){
    if(cfg.cover){ d._dirty = true; d._nachSpeichern = true; return; }   // nach dem Speichern geändert: ein neues Speichern legt eine neue Kopie an
    if(cfg.bau.neu){ cfg.bau.dirty = true; return; }   // neues Workout: erst mit „Speichern“ in Meine
    bauSpeichern(cfg.bau);
  }
  function sichern(){ bauSpeichern(cfg.bau); showToast(t("wbGespeichert")); neu(); }
  function neu(){ var y = window.scrollY; renderDraftPage(d, cfg); window.scrollTo(0, y); }
  function on(sel, fn){ app.querySelectorAll(sel).forEach(function(el){ el.addEventListener("click", function(e){ fn(el, e); }); }); }

  var nameIn = app.querySelector("#m-name");
  if(nameIn) nameIn.addEventListener("input", function(){ d.name = nameIn.value.trim() || t("myDefaultName"); speichern(); });
  on("[data-mode]", function(el){ d.mode = el.getAttribute("data-mode"); speichern(); neu(); });
  bindSteppers(app, function(){
    var r = app.querySelector("#d-reps"), w = app.querySelector("#d-work"), rs = app.querySelector("#d-rest");
    if(r) d.reps = parseInt(r.value)||d.reps;
    if(w) d.work = parseInt(w.value)||d.work;
    if(rs) d.rest = parseInt(rs.value)||0;
    speichern(); neu();
  });
  var brSel = app.querySelector("#d-br");
  if(brSel) brSel.addEventListener("change", function(){ d.blockRest = parseInt(this.value)||0; speichern(); neu(); });
  var optT = app.querySelector("[data-opttoggle]");
  function optUm(){ s.coverOpts = !s.coverOpts; save(); neu(); }
  if(optT){
    optT.addEventListener("click", optUm);
    optT.addEventListener("keydown", function(e){ if(e.key==="Enter" || e.key===" "){ e.preventDefault(); optUm(); } });
  }
  if(cfg.cover && app.querySelector("#c-voice")) bindToggle("c-voice", function(v){ s.voice = v; save(); neu(); });

  // Kachel antippen: hinzufügen bzw. wieder herausnehmen
  function kachelTipp(el){
    var id = el.getAttribute("data-wbex");
    if(pos[id]){ d.items = d.items.filter(function(it){ return it.ex !== id; }); }
    else {
      d.items.push(itemFromEx(id)); d._streifenEnde = true;
      var neuOrd = stretchLast(d.items, function(it){ return it.ex; }); d.items = neuOrd;
    }
    speichern(); ankerNeuZeichnen("data-wbex", id, neu);   // die angetippte Kachel bleibt, wo sie ist (oben kommt der Ablauf dazu)
  }
  kachelKlick(app, "[data-wbex]", kachelTipp);
  app.querySelectorAll("[data-wbex]").forEach(function(el){   // Info nur per Langdruck - ein Tipp fügt die Übung hinzu bzw. nimmt sie heraus
    var id = el.getAttribute("data-wbex");
    langDruck(el, function(){ openExInfo(id, false); });
    el.addEventListener("keydown", function(e){ if(e.target === el && (e.key === "i" || e.key === "I")){ e.preventDefault(); openExInfo(id, false); } });
  });
  function sternTipp(e){ e.stopPropagation(); exFavTipp(e.currentTarget.getAttribute("data-exfav"), neu); }
  on("[data-exfav]", function(el, e){ e.stopPropagation(); exFavTipp(el.getAttribute("data-exfav"), neu); });   // Stern: steht dann oben

  // Übung im Ablauf: Aktionen
  function ablaufMenue(i){
    var it = d.items[i], ex = findExercise(it.ex);
    if(!ex) return;
    var acts = [];
    if(exIstStudio(ex)) acts.push({ ico:ICON_EDIT, label:t("gymEintragen"), fn:function(){ go("#studio/"+ex.id); } });   // Fitnessstudio: Gewicht × Wiederholungen eintragen
    if(d.mode === "individual" || exIsStretch(it.ex)) acts.push({ ico:ICON_TIMERBLOCK, label:t("wbZeiten"), fn:function(){ openTimingSheet(d, i, function(){ speichern(); neu(); }); } });
    if(i > 0) acts.push({ ico:'<path d="M12 19V5M5 12l7-7 7 7"/>', label:t("wbNachVorn"), fn:function(){ var x = d.items.splice(i, 1)[0]; d.items.splice(i-1, 0, x); speichern(); neu(); } });
    if(i < d.items.length-1) acts.push({ ico:'<path d="M12 5v14M5 12l7 7 7-7"/>', label:t("wbNachHinten"), fn:function(){ var x = d.items.splice(i, 1)[0]; d.items.splice(i+1, 0, x); speichern(); neu(); } });
    if(cfg.cover) acts.push({ ico:'<path d="M3 7h3c2.6 0 4 1.6 5.2 3.9l1.6 3C14 16.3 15.5 17 18 17h3M18 14l3 3-3 3M3 17h3c1.5 0 2.6-.5 3.4-1.5M14.3 7.9C15.2 7.3 16.4 7 18 7h3M18 4l3 3-3 3"/>', label:t("wbTauschen"), fn:function(){
      var nx = wbTauschKandidat(d, i);
      if(!nx){ showToast(t("wbKeinTausch")); return; }
      var alt = d.items[i], neuIt = itemFromEx(nx.id);
      if(d._params && (alt.wdh || spWdhZiel(nx, d._params))) neuIt = spItems([nx], d._params, 1, d.gemischt)[0];
      else if(d.mode === "individual" && !exIsStretch(nx.id)){ neuIt.reps = alt.reps; neuIt.work = alt.work; neuIt.rest = alt.rest; }
      d.items[i] = neuIt; speichern(); neu();
    } });
    if(cfg.cover && EX_INFO[ex.id]) acts.push({ ico:ICON_INFO, label:t("infoLong"), fn:function(){ openExInfo(ex.id, false); } });
    acts.push({ ico:P_TRASH, label:t("del"), danger:true, fn:function(){ d.items.splice(i, 1); speichern(); neu(); } });
    openActionSheet((i+1)+". "+tplText(ex.name), acts);
  }
  app.querySelectorAll("[data-wbitem]").forEach(function(el){
    function los(){ ablaufMenue(parseInt(el.getAttribute("data-wbitem"))); }
    el.addEventListener("click", function(e){ if(e.target.closest(".info-i")) return; los(); });
    el.addEventListener("keydown", function(e){ if(e.target.closest(".info-i")) return; if(e.key==="Enter" || e.key===" "){ e.preventDefault(); los(); } });
  });
  on("[data-wbordnen]", function(){ d.items = wbSinnvollOrdnen(d.items); speichern(); neu(); showToast(t("wbGeordnet")); });

  on("[data-btoggle]", function(){ s.buildFilterOpen = !s.buildFilterOpen; save(); neu(); });
  bauTrainBinden(neu);
  if(!cfg.cover) bauArtBinden("timer", function(){ bauNachSaetzen(cfg.bau); });   // nach Sätzen: dieselben Übungen als Plan (Gewicht × Wiederholungen)
  on("[data-bfcat]", function(el){ s.buildCats = selToggle(cat, el.getAttribute("data-bfcat")); save(); neu(); });
  on("[data-bfequip]", function(el){ s.buildEquips = selToggle(equip, el.getAttribute("data-bfequip")); save(); neu(); });
  on("[data-bfgrp]", function(el){ s.buildZonen = kkGrpToggle(zonen, el.getAttribute("data-bfgrp")); save(); neu(); });
  on("[data-bfzone]", function(el){ s.buildZonen = selToggle(zonen, el.getAttribute("data-bfzone")); save(); neu(); });
  on("[data-bfsort]", function(el){ s.libSort = el.getAttribute("data-bfsort"); save(); neu(); });
  on("[data-bfreset]", function(){ s.buildCats = []; s.buildEquips = []; s.buildZonen = []; save(); neu(); });
  wsRegionBinden(neu);
  var bq = app.querySelector("#b-q");
  katBinden(function(){ return buildQuery; }, function(el){ return kachel(findExercise(el.getAttribute("data-wbex"))); },
    function(el){ el.querySelectorAll("[data-exfav]").forEach(function(b){ b.addEventListener("click", sternTipp); }); });   // die Körperregionen der Übungsauswahl klappen auf und zu
  function bSuchen(){ applySearch(app.querySelector("#dz-pal") || app, buildQuery); katSuche(buildQuery, false); }
  if(bq){
    bSuchen();
    bq.addEventListener("input", function(){ buildQuery = bq.value; bSuchen(); });
  }
  on("[data-palopen]", function(){ d._pal = true; neu(); });
  on("[data-share]", function(){ shareDraft(d); });
  var hero = app.querySelector(".cover-hero");   // sichtbar bleibt nur der Stern; Speichern/Kopieren, Teilen, Ausblenden per langem Drücken auf die Karte
  if(hero) langDruck(hero, function(){
    var acts = [], sm = hero.querySelector("[data-savemy]"), sh = hero.querySelector(".cover-acts [data-share]"), hi = hero.querySelector("[data-coverhide]");
    if(sm && !sm.classList.contains("on")) acts.push({ ico:ICON_COPY, label:sm.textContent.trim() || t("actSave"), fn:function(){ sm.click(); } });
    if(sh) acts.push({ ico:ICON_SHARE, label:t("share"), fn:function(){ sh.click(); } });
    if(hi) acts.push({ ico:ICON_EYE_OFF, label:t("hideShort"), fn:function(){ hi.click(); } });
    if(acts.length) openActionSheet(d.name, acts);
  });
  on("[data-wbsave]", sichern);
  on("[data-tocover]", function(){
    if(!d.items.length) return;
    if(cfg.bau.neu){   // noch nicht gespeichert: das Deckblatt zeigt eine Kopie, dort steht „Speichern“
      var cd = draftCopy(d); cd.key = "neu:"+d.id; cd.src = "neu"; coverDraft = cd;
      go("#cover/neu"); return;
    }
    if(cfg.bau.dirty) bauSpeichern(cfg.bau);
    coverDraft = null; go("#cover/my/"+cfg.id);
  });
  on("[data-mydel]", function(){
    confirmSheet(t("myDeleteQ"), t("cantUndo"), t("del"), function(){
      deleteMyNow(cfg.id); bauEntwurf = null; go("#library");
    });
  });
  if(cfg.cover){
    on("[data-fav]", function(el){ toggleFav(el.getAttribute("data-fav")); neu(); });
    on("[data-coverhide]", function(){ libHide("wo:"+d.key.slice(4)); showToast(t("hiddenToast")); go("#library"); });
    on("[data-go]", function(){
      if(!d.items.length) return;
      // Sprachausgabe im Tipp freischalten (iOS erlaubt sie sonst nicht)
      if(window.speechSynthesis && s.voice === true){
        tonMischen(true);   // erst mischen, dann sprechen - sonst hält iOS die Musik an
        try{ var u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); }catch(e){}
      }
      go("#playdraft");
    });
    on("[data-goplan]", function(){ katPlanAusDraft(d); });
    /* legt (einmal je Entwurf, solange er unverändert ist) die Kopie unter Meine an; gibt ihre Id zurück */
    function entwurfSpeichern(){
      if(meineId && !d._nachSpeichern) return meineId;
      if(d.src==="shared") adoptSharedCustoms(d);
      var gesp = createMyFromDraft(d);
      d._myId = gesp.id; d._nachSpeichern = false;
      return gesp.id;
    }
    on("[data-favdraft]", function(){
      if(!d.items.length) return;
      var id = entwurfSpeichern();
      toggleFav("my:"+id);
      neu();
    });
    on("[data-savemy]", function(){
      if(!d.items.length) return;
      if(entwurfsArt){
        if(gespeichert){ showToast(t("savedMy")); return; }
        entwurfSpeichern();
        showToast(t("savedMy"));
        neu();
        return;
      }
      var gesp = createMyFromDraft(d);
      if(d.src === "neu"){   // das Gebaute ist jetzt gespeichert: Zurück führt zum gespeicherten Workout, nicht zu einem leeren Entwurf
        var iNeu = navStack.lastIndexOf("#mybuild/new");
        if(iNeu > -1) navStack[iNeu] = "#mybuild/"+gesp.id;
        bauEntwurf = null;
      }
      showToast(t("savedMy"));
    });
    on("[data-rssurprise]", function(){ openSurprise(); });   // Test 25, F
    on("[data-reroll]", function(){
      var nd = d.ws ? buildWsSurprise(d._params) : spNochmal(d._params);
      if(nd && nd.gemischt){ spZeigen(nd, nd._params); return; }
      if(nd){ coverDraft = nd; renderDraftPage(nd, cfg); window.scrollTo(0,0); }
    });
  }
}

/* Zeiten einer einzelnen Übung anpassen */
function openTimingSheet(d, i, onDone){
  var it = d.items[i], ex = findExercise(it.ex);
  if(!ex) return;
  var root = document.getElementById("overlayRoot");
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet tm-sheet">'+
    '<h3>'+esc(tplText(ex.name))+'</h3>'+
    '<label>'+t("reps")+'</label>'+stepperHTML("t-reps", it.reps, 1, 30, 1)+
    (ex.perSide ? '<div class="tm-hint">'+t("repsBothSides")+'</div>' : '')+
    '<label>'+t("workSec")+'</label>'+stepperHTML("t-work", it.work, 5, 600, 5)+
    '<label>'+t("restSec")+'</label>'+stepperHTML("t-rest", it.rest, 0, 300, 5)+
    '<div class="btn-row" style="margin-top:16px;"><button class="btn btn-secondary" data-reco>'+t("recommended")+'</button>'+
    '<button class="btn btn-primary" data-ok>'+t("timeDone")+'</button></div>'+
    '</div></div>';
  function lesen(){
    it.reps = parseInt(root.querySelector("#t-reps").value)||1;
    it.work = parseInt(root.querySelector("#t-work").value)||5;
    it.rest = parseInt(root.querySelector("#t-rest").value)||0;
    delete it.je; delete it.jePause; delete it.wechsel;   // von Hand gestellte Zeiten: einfache Intervalle
  }
  function close(){ lesen(); root.innerHTML = ""; onDone(); }
  bindSteppers(root, lesen);
  root.querySelector("[data-reco]").addEventListener("click", function(){
    root.querySelector("#t-reps").value = ex.reps;
    root.querySelector("#t-work").value = ex.workSec;
    root.querySelector("#t-rest").value = ex.restSec;
  });
  root.querySelector("[data-ok]").addEventListener("click", close);
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) close(); });
}

/* „Überrasch mich“: Dauer, Körperbereiche, Schwierigkeit, Ausrüstung */
/* Kevin 28.12.: Zeiten und Wiederholungen wählt man selbst (Schritt 4 „Zeiten & Sprachansagen“); voreingestellt sind 1 Minute mit 10 s Pause (29.12., vorher 15) bzw. 3 × 12 mit 60 s Pause.
   Bei „Zeit“ kommt jede Übung ab Werk einmal (je Seite einmal), nicht 3 × hintereinander; die Dauer füllen mehr verschiedene Übungen, ab 19 Plätzen in Runden. Mehr Sätze stellt man ein.
   Kevin 29.12.: Bei „Zeit“ laufen Übungen mit Gewicht trotzdem in Wiederholungen (spMitGewicht), alle anderen nach Zeit. Kommt beides vor, entsteht ein BLOC: nur dort trägt man Gewichte ein.
   Die Intensität bestimmt nur die Auswahl der Übungen. */
var SP_UEB_MAX = 18, SP_ZEIT = { saetze:1, work:60, rest:10 }, SP_WDH = { saetze:3, wdh:12, pause:60 };
function spZahl(v, std, min, max){ v = Math.round(+v); return isFinite(v) ? clamp(v, min, max) : std; }
function spWerte(p){   // die eingestellten Werte, fehlende oder unmögliche durch die Voreinstellung ersetzt
  var z = p.zeit || {}, w = p.wdh || {};
  return { zeit:{ saetze:spZahl(z.saetze, SP_ZEIT.saetze, 1, 20), work:spZahl(z.work, SP_ZEIT.work, 5, 600), rest:spZahl(z.rest, SP_ZEIT.rest, 0, 300) },
           wdh:{ saetze:spZahl(w.saetze, SP_WDH.saetze, 1, 20), wdh:spZahl(w.wdh, SP_WDH.wdh, 1, 100), pause:spZahl(w.pause, SP_WDH.pause, 0, 600) } };
}
function spWdhSek(wdh){ return clamp(wdh*3, 15, 120); }   // etwa 3 s je Wiederholung, wie im BLOC
function spGewichtSek(ex, w){ return w.saetze*(spWdhSek(w.wdh)*(ex.perSide ? 2 : 1) + (ex.perSide ? SEITEN_WECHSEL : 0) + w.pause); }   // eine Übung mit Gewicht samt Pausen
/* Läuft bei „Zeit“ trotzdem in Wiederholungen: Hanteln, Kabel, Maschinen. Halten, Tragen und Cardio-Geräte bleiben bei der Zeit; bei eigenen Übungen gilt die beim Anlegen gewählte Art */
function spMitGewicht(ex){
  if(!ex || ex.main === "stretch" || ex.main === "ausdauer" || HALTE_UEBUNG.test(String(ex.id))) return false;
  if(ex.custom && ex.art) return ex.art === "wdh" && exAusr(ex).some(function(g){ return ["band", "rope", "heim"].indexOf(g) < 0; });
  return !studioNurBlock(ex);
}
/* Die einzige Übung mit Gewicht bleibt: wer eine Hantel wählt, bekommt auch eine */
function spLetztesGewicht(picked, ex){ return spMitGewicht(ex) && picked.filter(spMitGewicht).length === 1; }
/* Was die Auswahl hergibt: { mit, ohne } Gewicht. Danach zeigt Schritt 4 beide Wertegruppen oder nur eine. „Intensiv“ mischt zu Gewichten immer Pulstreiber auf Zeit */
function spGewichtWahl(p){
  var o = { mit:false, ohne:false };
  EXERCISES.forEach(function(ex){ if((!o.mit || !o.ohne) && !libHidden("ex:"+ex.id) && spErlaubt(ex, p)) o[spMitGewicht(ex) ? "mit" : "ohne"] = true; });
  if(p.level === 3) o.ohne = true;
  return o;
}
function spTiming(p){
  var w = spWerte(p);
  if(p.einheit === "wdh") return { reps:w.wdh.saetze, work:spWdhSek(w.wdh.wdh), rest:w.wdh.pause, blockRest:w.wdh.pause };
  return { reps:w.zeit.saetze, work:w.zeit.work, rest:w.zeit.rest, blockRest:w.zeit.rest, einmal:true };
}
function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j = Math.floor(Math.random()*(i+1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
/* Einordnung jeder Übung für den Generator, abgeleitet aus den Hauptmuskeln (EX_MUSCLES):
   Bereich "lower" / "upper" / "core" / "full" und Bewegungsmuster "push" / "pull" / "". */
var EX_PROFILE = {};
function exProfile(ex){
  if(EX_PROFILE[ex.id]) return EX_PROFILE[ex.id];
  var m = ((EX_MUSCLES[ex.id] || [])[0] || "").toLowerCase(), region = "", first = 999;
  [["lower", /gesäß|oberschenkel|waden|adduktor/], ["core", /bauch|rumpf/],
   ["upper", /brust|trizeps|schulter|rücken|bizeps|trapez|rauten|unterarm|nacken/]].forEach(function(r){
    var i = m.search(r[1]);
    if(i > -1 && i < first){ first = i; region = r[0]; }
  });
  if(!region){
    region = ex.cats.indexOf("legs") > -1 ? "lower" : ex.cats.indexOf("core") > -1 ? "core"
      : (ex.cats.indexOf("back") > -1 || ex.cats.indexOf("arms") > -1) ? "upper" : "full";
  }
  if(ex.cats.indexOf("cardio") > -1 && region !== "lower") region = "full";
  // Hauptmuskeln aus Unter- und Oberkörper (z. B. Burpees: Beine, Brust, Schultern) = Ganzkörper
  if(/gesäß|oberschenkel|waden/.test(m) && /brust|trizeps|schulter|rücken|bizeps/.test(m)) region = "full";
  var pull = /breiter rückenmuskel|oberer rücken|bizeps|rauten|trapez|hintere schulter|unterarme \(griff\)/.test(m) ||
             (!m && ex.cats.indexOf("back") > -1);
  var push = /brust|trizeps|vordere schulter|^schultern/.test(m);
  var prof = { region:region, pattern: pull && !push ? "pull" : push && !pull ? "push" : "" };
  if(!ex.custom) EX_PROFILE[ex.id] = prof;
  return prof;
}
/* „Überrasch mich“ mit Regeln statt reinem Würfeln:
   - erst nach Hauptkategorie eingrenzen (nichts gewählt = Kraft, Ausdauer, Rumpf), dann Fokus und Ausrüstung
   - Stangen- und Barrenübungen nur, wenn Stangenpark gewählt ist
   - alle gewählten Fokus-Bereiche bzw. Kategorien kommen reihum vor
   - direkt aufeinander folgende Übungen trainieren möglichst verschiedene Bereiche
   - Drücken und Ziehen halten sich die Waage
   - Übungen aus den Trainings der letzten 7 Tage kommen nur, wenn sonst zu wenig passt
   - zum Einstieg lieber etwas Leichteres
   - Stretch zusammen mit anderem gewählt: Dehnübungen (mit ihren eigenen Haltezeiten) immer am Ende */
function spNormalize(p){
  if(!p.mains){   // gespeichert von einer älteren Fassung: damals gab es nur den Fokus
    var alt = selArr(p.cats);
    p.mains = alt.indexOf("calis") > -1 ? ["stange"] : [];
    p.cats = alt.filter(function(c){ return c !== "calis" && c !== "stretch"; });
  }
  if([1, 2, 3].indexOf(p.level) < 0) p.level = 2;
  p.mains = [];   // die Kategorie-Kacheln gibt es nicht mehr: gewählt wird nach Muskel (Zonen), Cardio und Ausrüstung
  p.cats = selArr(p.cats).filter(function(c){ return c === "cardio"; });
  p.zonen = selArr(p.zonen);
  if(!Array.isArray(p.train)){   // ältere Fassungen: Ort + Ausrüstung -> Trainingsart + Ausrüstung
    if(!p.equips) p.equips = selArr(p.equip && p.equip!=="all" ? [p.equip] : ["none"]);
    var orte = Array.isArray(p.orte) && p.orte.length ? p.orte : (p.ort === "studio" || p.ort === "frei" ? [p.ort] : ["frei"]), eq = selArr(p.equips), tr = [], au = [];
    if(orte.indexOf("studio") > -1) tr.push("studio");
    if(orte.indexOf("frei") > -1){
      if(!eq.length || eq.indexOf("none") > -1) tr.push("body");
      if(eq.indexOf("bar") > -1 || eq.indexOf("dip") > -1) tr.push("cali");
      if(eq.indexOf("db") > -1){ if(tr.indexOf("studio") < 0) tr.push("studio"); au.push("kh"); }
      if(eq.indexOf("kb") > -1){ if(tr.indexOf("studio") < 0) tr.push("studio"); au.push("kb"); }
      if(eq.indexOf("band") > -1){ if(tr.indexOf("studio") < 0) tr.push("studio"); au.push("band"); }
    }
    p.train = tr.length ? tr : ["body"]; p.ausr = au;
  }
  p.train = selArr(p.train).filter(function(a){ return TRAIN_ARTEN.indexOf(a) > -1; });
  p.ausr = selArr(p.ausr).filter(function(a){ return AUSR_IDS.indexOf(a) > -1; });
  return p;
}
/* Welche Übungen „Überrasch mich“ ziehen darf: alles außer Dehnen, was zur gewählten Trainingsart und Ausrüstung passt (nichts gewählt = alles).
   Stangen- und Barrenübungen (Calisthenic-Park) nur, wenn der Park gewählt ist - sonst rutschen bei „Rücken“ lauter Klimmzug-Varianten herein. */
/* Kevin 15.12.: Ausrüstung heißt beim Ziehen „das habe ich dabei“ (Überrasch mich, Nach Gewichtung, Tauschen):
   - Übungen ohne Gerät kommen zur gewählten Trainingsart immer mit; gewählte Ausrüstung kommt dazu, statt sie zu ersetzen
     (vorher: Sprungseil gewählt = nur noch Seil-Übungen).
   - Übungen mit Gerät nur, wenn das Gerät gewählt ist. So kommen Seil (zählt zu Körpergewicht) und Band (zählt auch zum Park) nicht mehr ungefragt.
   - Gewählte Ausrüstung zählt unabhängig von der Trainingsart (Körpergewicht + Kurzhantel bringt auch Kurzhantel-Übungen).
   - Ausnahme Fitnessstudio ohne Ausrüstungswahl: dort ist alles da, außer den Sondertools Band und Sprungseil. Antippen von Fitnessstudio wählt dessen Geräte ohnehin mit.
   - Band und Sprungseil sind Sondertools (Kevin 15.12.): nie vorausgewählt, ihre Übungen nur, wenn man sie selbst wählt.
   - Gar nichts gewählt: nur Übungen ohne Gerät mit Körpergewicht, die gehen überall. */
function spAusrOk(ex, p){
  var tr = selArr(p.train), aus = selArr(p.ausr), g = exAusr(ex);
  if(g.some(function(x){ return aus.indexOf(x) > -1 && (!istSonder(x) || sonderGilt(x, tr)); })) return true;   // „Zuhause“ nur bei Körpergewicht
  if(!trainPasst(ex, tr)) return false;
  if(!g.length) return tr.length ? true : exTrainArt(ex) === "body";
  return !aus.length && tr.indexOf("studio") > -1 && exTrainArten(ex).indexOf("studio") > -1 && !g.some(function(x){ return istSonder(x); });
}
/* Zahlen auf den Kacheln der Trainingsart: so viele Übungen dieser Art zieht Überrasch mich mit der gewählten Ausrüstung.
   Nur die eigenen Übungen der Art: gewählte Geräte anderer Arten zählen auf der Kachel nicht mit (sonst Park 328 statt 35 nach Fitnessstudio, 15.12.).
   Gewählte Sondertools (Band, Sprungseil) gehören zu keiner Art und kommen zu jeder dazu, also auch auf jede Kachel. */
function spTrainZahlenFuer(ausr){
  var n = {}, sonder = selArr(ausr).filter(function(g){ return istSonder(g) && g !== "heim"; });   // „Zuhause“ zählt nur bei Körpergewicht
  function eigene(ex, a){ return exTrainArten(ex).indexOf(a) > -1 || exAusr(ex).some(function(g){ return sonder.indexOf(g) > -1; }); }
  TRAIN_ARTEN.forEach(function(a){
    var q = { train:[a], ausr:ausr, cats:[] };
    n[a] = EXERCISES.filter(function(ex){ return ex.main !== "stretch" && !libHidden("ex:"+ex.id) && eigene(ex, a) && spErlaubt(ex, q); }).length;
  });
  return n;
}
/* Auswahl von „Überrasch mich“: beginnt jedes Mal von vorn, nichts wird gemerkt (Kevin 28.12.; vorher blieb die letzte Wahl stehen) */
function spStandard(level){
  delete state.db.settings.surprise; delete state.db.settings.surpriseAnzahl;
  return spNormalize({ dur:20, mains:[], cats:[], level:level || 2, train:[], ausr:[], einheit:"zeit", zeit:Object.assign({}, SP_ZEIT), wdh:Object.assign({}, SP_WDH) });
}
/* Liegengebliebene Ergebnisse (das Handy hat BLOC beendet, bevor die Frage „Speichern oder verwerfen“ kam) macht das nächste „Überrasch mich“ weg –
   nur Entwürfe ohne eingetragenen Satz, ohne Termin und ohne Stern */
function spEntwuerfeWeg(){
  var s = state.db.settings, alle = studioAlle();
  function gebraucht(id){
    return (s.favs || []).indexOf("plan:"+id) > -1 || kalListe().some(function(e){ return e && e.ref === id; }) || planVerwendung(id).length > 0 ||
      Object.keys(alle).some(function(x){ return ((alle[x] && alle[x].log) || []).some(function(l){ return l && l.b === id; }); });
  }
  var weg = {}; stPlaene().forEach(function(x){ if(x.entwurf && x.einheit && !gebraucht(x.id)) weg[x.id] = true; });
  if(!Object.keys(weg).length) return;
  s.stPlaene = stPlaene().filter(function(x){ return !weg[x.id]; });
  planKopienWeg(function(pid){ return weg[pid]; });   // auch die Fassungen „Mit Timer“ davon
}
/* Ergebnis zeigen: Wiederholungen und Gemischtes als BLOC, reine Zeit als Workout mit Timer */
function spZeigen(d, p){
  if(p.einheit === "wdh" || d.gemischt) return spPlanErstellen(d, p);
  coverDraft = d; go("#cover/surprise");
  return true;
}
/* Wahl „Wiederholungen“ (oder Zeit mit Gewichtsübungen, d.gemischt): das Ergebnis ist ein neuer BLOC mit Sätzen (Entwurf, gespeichert wird er dort). Halteübungen bleiben bei der Zeit. */
function spPlanErstellen(d, p){
  var w = spWerte(p).wdh, z = spWerte(p).zeit, ids = [], q = { id:uid(), name:d.name, ids:ids, updatedAt:Date.now(), entwurf:true, standard:"saetze", werte:{}, einheit:{} }, alt = stPlanAktiv;
  if(d.gemischt) q.zeitModus = "je";   // „Mit Timer“ nimmt dann die Werte jeder Übung statt einer Zeit für alle
  d.items.forEach(function(it){ var ex = findExercise(it.ex); if(ex && ex.main !== "stretch" && ids.indexOf(it.ex) < 0) ids.push(it.ex); });
  if(!ids.length) return false;
  katPlanAufraeumen(); spEntwuerfeWeg();
  stPlaene().push(q); stPlanAktiv = q.id;
  try{
    ids.forEach(function(id){
      var e = studioAlle()[id] || (studioAlle()[id] = { log:[] }), v = studioWerteKopie(e), halt = HALTE_UEBUNG.test(String(id));
      studioAndereFest(q, id, e);
      var zielW = spWdhZiel(findExercise(id), p);
      if(zielW){ v.ziel = { saetze:d.gemischt ? z.saetze : 1, wdh:zielW }; v.pause = z.rest; q.einheit[id] = "wdh"; q.werte[id] = v; return; }
      if(d.gemischt && !spMitGewicht(findExercise(id))){   // ohne Gewicht: Sätze × Zeit mit der kurzen Pause
        v.ziel = { saetze:z.saetze, wdh:w.wdh }; v.pause = z.rest; q.einheit[id] = "zeit"; v.timer = { reps:z.saetze, work:z.work, rest:z.rest };
        q.werte[id] = v; return;
      }
      v.ziel = { saetze:w.saetze, wdh:w.wdh }; v.pause = w.pause; q.einheit[id] = halt ? "zeit" : "wdh";
      if(halt) v.timer = { reps:w.saetze, work:halteSek(id) || findExercise(id).workSec || 30, rest:w.pause };
      q.werte[id] = v;
    });
  } finally { stPlanAktiv = alt; }
  save();
  stPlanHerkunft = planHerkunftVon(); stPlanAktiv = q.id; stPlanBauen = false; stPlanSel = -1; stPlanQuery = "";
  go("#katalog");
  return true;
}
/* Fitnessstudio antippen wählt dessen Geräte gleich mit, ohne die Sondertools Band und Sprungseil; abwählen, was fehlt. Erspart das Durchklicken (Kevin 15.12.) */
function spStudioGeraete(trAlt, tr, ausr){
  if(trAlt.indexOf("studio") > -1 || tr.indexOf("studio") < 0) return ausr;
  var frei = ausrFrei(["studio"]), neu = selArr(ausr).slice();
  AUSR_IDS.forEach(function(g){ if(frei[g] && !istSonder(g) && neu.indexOf(g) < 0) neu.push(g); });
  return neu;
}
function spErlaubt(ex, p){
  if(istSkill(ex) || !fuerBau(ex) || !spAusrOk(ex, p) || ruecksichtAus(ex)) return false;   // B-10: Rücksicht aus dem Profil (auch für die Burpee-Regel)
  return exTrainArt(ex) !== "cali" || p.train.indexOf("cali") > -1 || selArr(p.cats).indexOf("calis") > -1;
}
/* B-07: Nach dem Auswählen bleibende Lücken der Muskelkarte schließen: eine Übung tauschen, wenn danach weniger wichtige Zonen fehlen
   und weiter mindestens vier der fünf Grundmuster vorkommen (bzw. so viele wie vorher). Keine Sternchen-Übung, keine doppelte Isolation. */
function spLueckenSchliessen(picked, pool, recent, avoidRecent, gr){
  var wichtig = kkReihe().filter(kkWichtig);
  function offen(ids){ var s = kkSumme(ids); return wichtig.filter(function(z){ return (s[z] || 0) < .3; }); }
  function grundZahl(exs){ var g = {}; exs.forEach(function(ex){ var m = exGrundMuster(ex); if(m) g[m] = 1; }); return Object.keys(g).length; }
  var umweg = false;   // schließt kein einzelner Tausch die Lücke, darf sie einmal wandern: der nächste Tausch schließt sie dann meist (25.12.: ohne Handtuch und Rucksack gibt es weniger Rückenübungen)
  for(var runde = 0; runde < 5; runde++){
    var ids = picked.map(function(ex){ return ex.id; }), alteL = offen(ids), jetzt = alteL.length;
    if(!jetzt) return;
    var musterVorher = grundZahl(picked), musterMin = Math.min(4, musterVorher);
    var best = null, quer = null;
    picked.forEach(function(alt, i){
      if(isExFav(alt.id) || istBurpee(alt) || spLetztesGewicht(picked, alt) || (pool.puls && spIstPuls(alt))) return;   // Sternchen, der Burpee der Burpee-Regel und dazugemischte Pulstreiber bleiben
      var isoAndere = {};
      picked.forEach(function(ex, k){ var g = exIsoGruppe(ex); if(k !== i && g) isoAndere[g] = true; });
      pool.forEach(function(ex){
        if(picked.indexOf(ex) > -1 || (avoidRecent && recent[ex.id])) return;
        var probe = picked.slice(); probe[i] = ex;
        if(grundZahl(probe) < musterMin || spFamilieDoppelt(probe, ex) || spZweiterBurpee(probe, ex)) return;
        var ig = exIsoGruppe(ex);
        if(ig && isoAndere[ig]) return;
        var neu = ids.slice(); neu[i] = ex.id;
        var o = offen(neu), l = o.length, sc = l + Math.random()*.5 + (gr ? Math.min(.45, Math.abs(gr(ex) - gr(alt))*.15) : 0);   // am liebsten gleich lang, dann bleibt die Dauer
        if(l < jetzt && (!best || sc < best.sc)) best = { i:i, ex:ex, sc:sc };
        else if(!umweg && !best && l === jetzt && (!quer || sc < quer.sc) && o.every(function(z){ return alteL.indexOf(z) < 0; })) quer = { i:i, ex:ex, sc:sc };
      });
    });
    if(!best){ if(!quer) return; best = quer; umweg = true; }
    picked[best.i] = best.ex;
  }
}
/* Bei „Zeit“ belegt eine Übung je Seite zwei Plätze, eine mit Gewicht so viele, wie sie dauert. Burpee-Regel und Lückenschluss tauschen ohne genau darauf zu achten:
   hier kommen fehlende Plätze dazu, überzählige fallen weg, sonst wird gegen eine kürzere oder längere getauscht (nie Sternchen, Burpee, das einzige Grundmuster
   oder eine Übung, die eine Lücke der Muskelkarte schließt). gr(ex): Plätze einer Übung, tol: so viel darf es danebenliegen */
function spPlaetzeAngleichen(picked, pool, n, recent, level, gr, tol){
  gr = gr || function(ex){ return ex.perSide ? 2 : 1; }; tol = tol || 0;
  function luecken(exs){ var s = kkSumme(exs.map(function(ex){ return ex.id; })); return kkReihe().filter(function(z){ return kkWichtig(z) && (s[z] || 0) < .3; }).length; }
  function muster(exs){ var g = {}; exs.forEach(function(ex){ var m = exGrundMuster(ex); if(m) g[m] = 1; }); return Object.keys(g).length; }
  function fest(ex){ return isExFav(ex.id) || istBurpee(ex) || spLetztesGewicht(picked, ex) || (pool.puls && spIstPuls(ex) && picked.filter(spIstPuls).length < 2); }
  function stufe(ex){ return level === 1 && (EX_INT[ex.id] || 2) === 3 ? 1 : 0; }
  function isoVon(ohne){ var iso = {}; picked.forEach(function(ex, k){ var g = exIsoGruppe(ex); if(g && k !== ohne) iso[g] = true; }); return iso; }
  for(var lauf = 0; lauf < 8; lauf++){
    var diff = n - picked.reduce(function(m, ex){ return m + gr(ex); }, 0), best = null, vorher = luecken(picked), mu = muster(picked);
    if(Math.abs(diff) <= tol) return;
    if(diff > 0){
      var iso = isoVon(-1), letzte = exProfile(picked[picked.length - 1]).region;
      pool.forEach(function(ex){
        if(picked.indexOf(ex) > -1 || spZweiterBurpee(picked, ex) || gr(ex) > diff + tol || iso[exIsoGruppe(ex)]) return;
        var sc = Math.random() - (spFamilieDoppelt(picked, ex) ? 20 : 0) - (recent[ex.id] ? 4 : 0) - (exProfile(ex).region === letzte && letzte !== "full" ? 2 : 0) - 6*stufe(ex) - 3*luecken(picked.concat(ex));
        if(!best || sc > best.sc) best = { ex:ex, sc:sc };
      });
      if(best){ picked.push(best.ex); continue; }
    } else {
      picked.forEach(function(ex, i){
        if(gr(ex) > tol - diff || fest(ex) || picked.length < 3) return;
        var ohne = picked.filter(function(_, k){ return k !== i; }), ab = Math.abs(diff + gr(ex));
        if((!best || ab < best.ab) && muster(ohne) >= mu && luecken(ohne) <= vorher) best = { i:i, ab:ab };
      });
      if(best){ picked.splice(best.i, 1); continue; }
    }
    // weder dazu noch weg: gegen eine passend lange tauschen
    var paare = [];
    picked.forEach(function(alt, i){
      if(fest(alt)) return;
      var iso2 = isoVon(i);
      pool.forEach(function(ex){
        var ab = Math.abs(diff - gr(ex) + gr(alt));
        if(ab < Math.abs(diff) - .1 && picked.indexOf(ex) < 0 && !spZweiterBurpee(picked, ex) && !spFamilieDoppelt(picked.filter(function(_, k){ return k !== i; }), ex) && !recent[ex.id] && !stufe(ex) && !iso2[exIsoGruppe(ex)]) paare.push({ i:i, ex:ex, sc:ab + Math.random()*.4 });
      });
    });
    paare.sort(function(a, b){ return a.sc - b.sc; });
    var gut = null, lk = 99;   // am liebsten ohne neue Lücke; bei sehr kurzen Trainings geht die Dauer vor, dann mit möglichst wenigen
    paare.slice(0, 80).forEach(function(q){
      var neu = picked.slice(); neu[q.i] = q.ex;
      var l = Math.max(0, luecken(neu) - vorher) + Math.max(0, mu - muster(neu));
      if(l < lk){ lk = l; gut = q; }
    });
    if(lk > 0 && Math.abs(diff) <= (tol ? 1.5*tol : .9)) return;
    if(!gut){   // kein Tausch hilft und es ist deutlich zu lang: eine Übung weniger, möglichst ohne neue Lücke
      var raus = -1, rk = 99;
      if(diff < 0 && picked.length > 2) picked.forEach(function(ex, i){
        var ab = Math.abs(diff + gr(ex)), ohne = picked.filter(function(_, k){ return k !== i; });
        if(fest(ex) || ab > Math.abs(diff) - .1) return;
        var v = Math.max(0, luecken(ohne) - vorher) + Math.max(0, mu - muster(ohne)) + ab/10;
        if(v < rk){ rk = v; raus = i; }
      });
      if(raus < 0) return;
      picked.splice(raus, 1); continue;
    }
    picked[gut.i] = gut.ex;
  }
}
function spDuration(it){ return it.reps*it.work + Math.max(0, it.reps-1)*it.rest; }
/* Welche Übung kommt bei welcher Intensität? (Kevin 29.12., zweite Runde; Einteilung: SP_KLASSEN in daten.js)
   Mit einstellbarem Widerstand: überall, denn dort entscheidet das Gewicht. Geführte Geräte (Maschine, Multipresse) nur bei „Leicht“.
   Ohne Gerät: nach Puls und Anstrengung. „Intensiv“ mischt auch zu Geräten Pulstreiber wie Burpees und Bear Crawls (spPulsDazu), etwa jede dritte Übung.
   Skills zieht der Zufall nie, auch nicht mit Stern (spErlaubt). */
function spGefuehrt(ex){ return !ex.custom && SP_FREI.indexOf(ex.id) < 0 && exAusr(ex).some(function(g){ return g === "maschine" || g === "smith"; }); }
function spKlasse(ex){   // Ziffern = Stufen, auf denen sie regulär kommt; "g" geführt, übrige Buchstaben siehe SP_KLASSEN
  if(ex.custom) return "123";
  if(exTrainArt(ex) !== "studio") return EX_SP[ex.id] || "12";
  if(SP_HALTEN_GEWICHT.indexOf(ex.id) > -1) return "h";
  if(SP_TECHNIK.indexOf(ex.id) > -1) return "23";
  return spGefuehrt(ex) ? "g" : SP_KLEIN.test(ex.id) ? "12" : (ex.level || 2) === 3 || ex.id === "band-push-ups" ? "23" : "123";
}
function istBurpee(ex){ return /burpee/.test(ex.id); }
/* Höchstens ein Burpee je Training, auf jeder Stufe (Kevin 01.01.2027: bei „Intensiv“ kam selten ein zweiter dazu) – gilt beim Ziehen, Auffüllen, Tauschen und bei „Nach Schwerpunkt“ */
function spZweiterBurpee(liste, ex){ return istBurpee(ex) && liste.some(function(o){ return o !== ex && istBurpee(o); }); }
/* Bei Mittel laufen die einfachen Grundübungen auf 50 Wiederholungen; die Zeit dazu ist ein großzügiger Rahmen (etwa 2 s je Wiederholung, Hampelmänner 1 s) */
var SP_WDH_ZIEL = 50;
function spWdhZiel(ex, p){ return p.level === 2 && !(p.anzahl > 0) && SP_WDH_MITTEL.indexOf(ex.id) > -1 ? SP_WDH_ZIEL : 0; }
function spZielSek(ex){ return /jacks/.test(ex.id) ? 60 : 100; }
function spZielPlatz(ex, tm){ return tm.reps*spZielSek(ex) + (tm.reps - 1)*tm.rest + tm.blockRest; }   // mit den eingestellten Sätzen
function spFamilieDoppelt(liste, ex){ var f = SP_FAMILIE[ex.id]; return !!f && liste.some(function(o){ return o !== ex && SP_FAMILIE[o.id] === f; }); }
/* Ein Stern hebt nur „selten“ auf. Was auf einer Stufe nicht vorkommen soll (Burpees bei Leicht, Halten und Geführtes ab Mittel, Leichtes bei Intensiv), kommt auch mit Stern nicht */
function spStufeOk(ex, level){
  var k = spKlasse(ex), fav = level < 3 && isExFav(ex.id);
  if(level === 1) return /[1hg]/.test(k) || (fav && !istBurpee(ex));
  // Kevin 29.12.: die Leichten bleiben für sich und gehen nicht nach oben; Mittel und Intensiv mischen sich (bei Mittel ohne die Übungen, die man erst lange übt: „x“)
  var passt = /[23]/.test(k) && (level === 2 ? k.indexOf("x") < 0 : k !== "12");
  return passt || (fav && k !== "1" && !/[hg]/.test(k));
}
function spIstPuls(ex){ return !ex.custom && exTrainArt(ex) === "body" && /3x?$/.test(spKlasse(ex)); }
function spPulsTeil(andere){ return andere.every(function(ex){ return exTrainArt(ex) === "body" && !ex.custom; }) ? .6 : 1/3; }
/* Braucht nichts und geht deshalb überall, auch wenn nur Geräte oder der Park gewählt sind: bei „Intensiv“ die Pulstreiber, sonst zum Füllen leerer Muskelbereiche */
function spGehtImmer(ex){ return !ex.custom && exTrainArt(ex) === "body" && !exAusr(ex).length && fuerBau(ex) && !istSkill(ex) && !ruecksichtAus(ex) && !libHidden("ex:"+ex.id); }
function spPulsDazu(ex, p){ return p.level === 3 && spIstPuls(ex) && spGehtImmer(ex); }
/* Bleibt ein Muskelbereich ganz leer, kommt dafür genau eine Übung aus den anderen Bereichen dazu (Kevin 29.12.: „Dort wo es Lücken gibt nehmen wir welche aus den anderen Bereichen“),
   im Park für die Beine eine ohne Gerät. Leichtes geht dabei nicht nach oben („Die Leichten bleiben für sich“): ohne Gerät bleibt der Rücken ab „Mittel“ deshalb frei. */
function spZonen(ex){ var s = kkSumme([ex.id]); return Object.keys(s).filter(function(z){ return s[z] >= .3 && kkWichtig(z); }); }
function spFuellRang(ex, level){ var k = spKlasse(ex); if(level === 1) return /1/.test(k) ? 0 : 9; return !istBurpee(ex) && (spStufeOk(ex, level) || k === "k") ? 0 : 9; }
function spFuellen(vorrat, alle, level){
  var da = {}, aus = [];
  function merke(ex){ spZonen(ex).forEach(function(z){ da[z] = true; }); }
  vorrat.forEach(merke);
  kkReihe().filter(kkWichtig).forEach(function(z){
    if(da[z]) return;
    var l = alle.filter(function(ex){ return spFuellRang(ex, level) < 9 && spZonen(ex).indexOf(z) > -1; }), r = Math.min.apply(null, l.map(function(ex){ return spFuellRang(ex, level); }));
    l = l.filter(function(ex){ return spFuellRang(ex, level) === r; });
    if(l.length){ var ex = l[Math.floor(Math.random()*l.length)]; aus.push(ex); merke(ex); }
  });
  return aus;
}
/* Der Vorrat für die gewählte Intensität. Bleibt bei enger Auswahl (z. B. nur Waden ohne Gerät) fast nichts übrig, zählt die Auswahl mehr als die Intensität,
   und zwar in Schritten: erst die Nachbarstufe, ganz zuletzt alles */
var SP_NOTNAGEL = { 1:[/[12hg]/], 2:[/[23sk]/, /[123sk]/], 3:[/^[2k]$|3/, /[23sk]/] };
function spVorrat(alle, level, mindestens){   // mindestens: beim Tauschen reicht schon eine passende Übung
  mindestens = mindestens || 4;
  var freiDa = alle.some(function(ex){ return spMitGewicht(ex) && exAusr(ex).some(function(g){ return g !== "maschine" && g !== "smith"; }); });   // sonst sind nur geführte Geräte gewählt: dann gelten sie überall
  if(!SP_NOTNAGEL[level]) level = 2;
  function eine(l){ return l.length ? [l[Math.floor(Math.random()*l.length)]] : []; }
  var gut = alle.filter(function(ex){ return spStufeOk(ex, level) || (!freiDa && spGefuehrt(ex)); });
  if(level === 2){   // höchstens ein Burpee; ganz selten die Übung, die nur hierher gehört („s“)
    var rest = alle.filter(function(ex){ return gut.indexOf(ex) < 0; });
    gut = gut.concat(Math.random() < .15 ? eine(rest.filter(function(ex){ return spKlasse(ex) === "s"; })) : []);
    var bur = gut.filter(istBurpee), stern = bur.filter(function(ex){ return isExFav(ex.id); }), bleibt = eine(stern.length ? stern : bur);
    gut = gut.filter(function(ex){ return !istBurpee(ex) || bleibt.indexOf(ex) > -1; });
  }
  for(var i = 0; gut.length < mindestens && i < SP_NOTNAGEL[level].length; i++){
    var mehr = alle.filter(function(ex){ return (SP_NOTNAGEL[level][i].test(spKlasse(ex)) || (!freiDa && spGefuehrt(ex))) && (level > 1 || !istBurpee(ex)); });
    if(mehr.length > gut.length) gut = mehr;
  }
  return gut.length >= Math.min(2, mindestens) ? gut : alle;
}
function buildSurprise(p){
  p = spNormalize(p);
  var tm = spTiming(p);
  var mains = p.mains.length ? p.mains.slice() : ["kraft","ausdauer","rumpf","stange"];   // ohne Kategorie-Wahl: alles außer Dehnen (Stange nur mit passender Ausrüstung)
  var fokus = p.cats.filter(function(c){ return c !== "stretch"; });   // nur noch Cardio
  var zonen = kkNorm(p.zonen);   // gewählte Muskel-Zonen (Figur und Chips)
  var wantStretch = mains.indexOf("stretch") > -1 || p.cats.indexOf("stretch") > -1;
  var trainMains = mains.filter(function(m){ return m !== "stretch"; });
  var recent = p.avoid === false ? {} : recentExercises(7);
  var total = p.dur*60;

  /* Dehnteil: nur Stretch gewählt = das ganze Training, sonst etwa ein Sechstel (mindestens zwei Übungen) */
  var stretchPool = !wantStretch ? [] : EXERCISES.filter(function(ex){ return ex.main === "stretch" && WS_NICHT_DEHNEN.indexOf(ex.id) < 0 && !libHidden("ex:"+ex.id); });
  var stretchBudget = !stretchPool.length ? 0 : (trainMains.length ? Math.max(140, Math.round(total/6)) : total);
  // feste Anzahl (Timer-Workout füllen): Dehnübungen zählen mit, etwa jede fünfte
  var anzahl = p.anzahl > 0 ? p.anzahl : 0;
  var stretchAnzahl = !anzahl || !stretchPool.length ? 0 : (trainMains.length ? Math.max(2, Math.round(anzahl/5)) : anzahl);

  var picked = [];
  if(trainMains.length){
    var block = tm.reps*tm.work + (tm.reps-1)*tm.rest;
    var trainSec = Math.max(block, total - stretchBudget);
    var plaetze = Math.max(2, Math.round((trainSec + tm.blockRest) / (block + tm.blockRest)));
    // Zeit: ein Platz = alle Sätze einer Übung mit Pause. Eine Übung je Seite braucht zwei. Mehr als SP_UEB_MAX Plätze ergeben Runden über dieselben Übungen
    var n = anzahl ? Math.max(1, anzahl - stretchAnzahl) : tm.einmal ? Math.round(plaetze / Math.ceil(plaetze / SP_UEB_MAX)) : plaetze;
    var platz1 = block + tm.blockRest, gew = false, tol = 0, gew1 = spWerte(p).wdh;   // gew: Übungen mit Gewicht sind dabei, sie laufen in Wiederholungen und belegen so viele Plätze, wie sie dauern
    var gr = function(ex){ return !anzahl && spWdhZiel(ex, p) ? spZielPlatz(ex, tm) / platz1 : !tm.einmal || anzahl ? 1 : gew && spMitGewicht(ex) ? spGewichtSek(ex, gew1) / platz1 : ex.perSide ? 2 : 1; };
    var belegt = function(){ return picked.reduce(function(m, ex){ return m + gr(ex); }, 0); };
    var pool = EXERCISES.filter(function(ex){
      return !libHidden("ex:"+ex.id) && (spErlaubt(ex, p) || spPulsDazu(ex, p)) && trainMains.indexOf(ex.main) > -1 && ((!zonen.length && !fokus.length) || (zonen.length && zonePasst(ex, zonen)) || (fokus.length && catMatch(fokus, ex.cats)));
    });
    var fuell = [];
    var alle = pool; pool = spVorrat(alle, p.level, Math.max(4, anzahl ? 0 : Math.ceil(plaetze/5)));   // lange Trainings brauchen mehr verschiedene Übungen, sonst werden es zu viele Runden
    if(!zonen.length && !fokus.length && trainMains.indexOf("kraft") > -1){   // ein Bereich ohne passende Übung bekommt eine aus den anderen Stufen; dann ist sie die einzige leichte
      var sicher = pool.filter(function(ex){ return p.level !== 2 || spKlasse(ex) !== "s" || isExFav(ex.id); });   // das seltene „s“ zählt nicht; Geführtes, das nur gewählt ist, schon
      fuell = spFuellen(sicher, alle.concat(EXERCISES.filter(function(ex){ return spGehtImmer(ex) && trainMains.indexOf(ex.main) > -1 && alle.indexOf(ex) < 0; })), p.level);
      if(fuell.length) pool = sicher.concat(fuell.filter(function(ex){ return sicher.indexOf(ex) < 0; }));
    }
    if(!pool.length && !stretchPool.length) return null;
    gew = !!tm.einmal && !anzahl && pool.some(spMitGewicht);
    if(gew){ n = (trainSec + tm.blockRest) / platz1; tol = Math.min(1, 75 / platz1); }   // keine Runden (im BLOC steht jede Übung einmal), dafür zählt die echte Dauer; gut eine Minute daneben ist in Ordnung
    if(tm.einmal && !anzahl && !gew){   // reicht der Vorrat nicht für alle Plätze, gibt es Runden: dann so viele Übungen, dass die Runden aufgehen
      var platzMax = pool.reduce(function(m, ex){ return m + gr(ex); }, 0);
      if(platzMax < n) n = Math.max(2, Math.round(plaetze / Math.ceil(plaetze / platzMax)));
    }
    var schnittGr = function(l){ return l.reduce(function(m, ex){ return m + gr(ex); }, 0) / Math.max(1, l.length); };
    var nUeb = gew ? Math.max(2, Math.round(n / schnittGr(pool))) : n;   // so viele Übungen werden es ungefähr
    // Intensiv: mit Geräten, Band oder Stange treibt etwa jede dritte Übung den Puls (Burpees, Bear Crawls …), nur mit dem Körpergewicht gut die Hälfte, der Rest aus „Mittel“
    var andere = p.level === 3 ? pool.filter(function(ex){ return !spIstPuls(ex); }) : [], pulsDrin = 0;
    pool.puls = andere.length > 0 && andere.length < pool.length;
    if(pool.puls && gew) nUeb = Math.max(2, Math.round(1.5*n / (schnittGr(andere) + .5)));
    var pulsZiel = pool.puls ? Math.min(pool.length - andere.length, Math.max(1, Math.round(nUeb*spPulsTeil(andere)))) : 0;
    var fresh = pool.filter(function(ex){ return !recent[ex.id]; }).length;
    var avoidRecent = fresh >= Math.min(n, pool.length);   // nur meiden, wenn genug andere da sind
    // reihum: bei mehreren Fokus-Bereichen über den Fokus, sonst über die Kategorien
    var rotate = zonen.length > 1 ? zonen : fokus.length > 1 ? fokus : trainMains.length > 1 ? trainMains : [];
    function keys(ex){ return zonen.length > 1 ? Object.keys(kkTeile(ex).haupt) : fokus.length > 1 ? ex.cats : [ex.main]; }
    var push = 0, pull = 0, covered = {};
    // B-07: ohne gewählte Zonen zuerst die Grundmuster abdecken (Kniebeuge, Hüftbeuge, Drücken, Ziehen, Rumpf), höchstens eine Isolationsübung je Muskelgruppe
    var grundAn = !zonen.length && !fokus.length && trainMains.indexOf("kraft") > -1, grund = {}, isoGr = {};
    var kkWichtigeZonen = kkReihe().filter(kkWichtig), pickedIds = [], sumNow = null;
    // Sternchen-Übungen: immer etwa ein Drittel des Workouts (soweit genug passende markiert sind)
    var favZiel = Math.min(pool.filter(function(ex){ return isExFav(ex.id); }).length, Math.round(nUeb/3)), favDrin = 0;
    shuffle(pool);
    while(n - belegt() > tol && picked.length < pool.length){
      var offen = n - belegt(), schnitt = gew ? offen / Math.max(1, SP_UEB_MAX - picked.length) : 0, ohneGew = gew && !picked.some(spMitGewicht);
      var prev = picked.length ? exProfile(picked[picked.length-1]) : null;
      var prev2 = picked.length > 1 ? exProfile(picked[picked.length-2]) : null;
      var best = null, bestScore = -Infinity;
      pool.forEach(function(ex){
        if(picked.indexOf(ex) > -1 || spZweiterBurpee(picked, ex)) return;
        var pr = exProfile(ex), sc = Math.random()*1.5;
        var treiber = pool.puls && spIstPuls(ex);   // Pulstreiber wechseln sich ab: für sie zählen weder Drücken gegen Ziehen noch Grundmuster und Muskelkarte
        if(prev && pr.region === prev.region && pr.region !== "full") sc -= 3;
        if(prev2 && pr.region === prev2.region && pr.region !== "full") sc -= 1;
        if(!treiber && pr.pattern === "push") sc += push > pull ? -2 : push < pull ? 1.5 : 0;
        if(!treiber && pr.pattern === "pull") sc += pull > push ? -2 : pull < push ? 1.5 : 0;
        if(avoidRecent && recent[ex.id]) sc -= 5;
        var gm = grundAn && !treiber ? exGrundMuster(ex) : "", ig = exIsoGruppe(ex);
        if(treiber) sc += Math.random()*5;
        if(spFamilieDoppelt(picked, ex)) sc -= 40;
        if(gm) sc += grund[gm] ? -1 : 6;
        if(grundAn) sc += Math.random()*3;   // mehr Abwechslung innerhalb der Regeln
        if(grundAn && sumNow && !treiber){   // danach die Lücken der Muskelkarte schließen (wichtige Zonen unter 0,3)
          var sumMit = kkSumme(pickedIds.concat(ex.id));
          kkWichtigeZonen.forEach(function(z){ if((sumNow[z] || 0) < .3 && (sumMit[z] || 0) >= .3) sc += 2; });
        }
        if(ig && isoGr[ig]) sc -= 20;
        if(gr(ex) > offen + tol) sc -= 25;   // passt nicht mehr hinein (z. B. nur noch ein Platz: keine Übung je Seite)
        if(gew && !spMitGewicht(ex)) sc -= (schnitt > 1.2 ? 2*(schnitt - 1) : 0) + (ohneGew && offen < 10 ? 8 : 0);   // lange Trainings nicht mit lauter kurzen Übungen füllen; ein Gewicht ist immer dabei
        if(!treiber && rotate.length && keys(ex).some(function(c){ return rotate.indexOf(c) > -1 && !covered[c]; })) sc += 2;
        if(!picked.length) sc += ex.level === 1 ? 1 : ex.level === 3 ? -1.5 : 0;
        // Intensität: Leicht meidet auch mit Gewicht, was den Puls treibt; Intensiv nimmt es gern
        if(p.level === 1) sc += (EX_INT[ex.id] || 2) === 3 ? -7 : spGefuehrt(ex) ? 1.6 : 0;   // Kevin 29.12.: bei „Einfach“ gern die üblichen Studio-Geräte
        if(p.level === 3 && SP_PULS_GEWICHT.indexOf(ex.id) > -1) sc += .8;
        if(pulsZiel){   // wie bei den Sternchen über das Training verteilt
          var pulsOffen = pulsZiel - pulsDrin, plaetzeFrei = offen * nUeb / n;
          if(spIstPuls(ex)) sc += pulsOffen <= 0 ? -30 : pulsOffen >= plaetzeFrei ? 30 : pulsDrin < pulsZiel*(picked.length + 1)/nUeb - .5 ? 7 : -2;
        }
        if(favZiel){
          // über das Workout verteilt: Bonus nur, wenn die Sternchen hinter ihrem Anteil bis zu dieser Stelle liegen
          var favOffen = favZiel - favDrin, platzFrei = offen * nUeb / n, favSoll = favZiel * (picked.length + 1) / nUeb;
          if(isExFav(ex.id)) sc += favOffen <= 0 ? -50 : favOffen >= platzFrei ? 50 : favDrin < favSoll - .5 ? 4 : 0;
          else if(favOffen >= platzFrei) sc -= 50;   // die restlichen Plätze gehören den Sternchen
        }
        if(sc > bestScore){ bestScore = sc; best = ex; }
      });
      if(!best || (gew && picked.length > 1 && gr(best) > 2*offen)) break;   // würde weiter über die Dauer hinausgehen, als jetzt fehlt
      picked.push(best);
      if(isExFav(best.id)) favDrin++;
      if(spIstPuls(best)) pulsDrin++;
      var bgm = exGrundMuster(best), big = exIsoGruppe(best);
      if(grundAn){ pickedIds.push(best.id); sumNow = kkSumme(pickedIds); }
      if(bgm) grund[bgm] = (grund[bgm] || 0) + 1;
      if(big) isoGr[big] = true;
      var bp = exProfile(best);
      if(bp.pattern === "push") push++;
      if(bp.pattern === "pull") pull++;
      keys(best).forEach(function(c){ covered[c] = true; });
      if(rotate.every(function(c){ return covered[c]; })) covered = {};   // nächste Runde reihum
    }
  }
  /* Jedes zweite „Überrasch mich“ enthält eine Burpee-Variante (passend zu Ausrüstung und Stufe), bei „Leicht“ keines */
  if(picked.length && !anzahl && p.level > 1){
    var st = state.db.settings;
    st.spZahl = (st.spZahl || 0) + 1; save();
    if(st.spZahl % 2 === 0 && !zonen.length && !picked.some(istBurpee)){
      var bur = EXERCISES.filter(function(ex){
        return istBurpee(ex) && (spErlaubt(ex, p) || spPulsDazu(ex, p)) && !libHidden("ex:"+ex.id) && spStufeOk(ex, p.level);
      });
      var frisch = bur.filter(function(ex){ return !recent[ex.id]; });
      bur = frisch.length ? frisch : bur;
      if(bur.length){
        var neuB = bur[Math.floor(Math.random()*bur.length)];
        // ersetzt am liebsten eine Ausdauer- oder Ganzkörperübung, sonst die zweite - nie eine Sternchen-Übung und nie das einzige Grundmuster (B-07)
        var gZahl = {};
        picked.forEach(function(ex){ var g = exGrundMuster(ex); if(g) gZahl[g] = (gZahl[g] || 0) + 1; });
        var frei = picked.map(function(ex, i){ var g = exGrundMuster(ex); return isExFav(ex.id) || spLetztesGewicht(picked, ex) || (g && gZahl[g] < 2) ? -1 : i; }).filter(function(i){ return i > -1; }), platz = -1;
        frei.forEach(function(i){ if(platz < 0 && (picked[i].main === "ausdauer" || exProfile(picked[i]).region === "full")) platz = i; });
        if(platz < 0 && frei.length) platz = frei[Math.min(1, frei.length - 1)];
        if(platz > -1) picked[platz] = neuB;
        else picked.splice(Math.min(2, picked.length), 0, neuB);   // alles ist nötig: der Burpee kommt dazu
      }
    }
  }
  pool = pool.filter(function(ex){ return picked.indexOf(ex) > -1 || !(spFamilieDoppelt(picked, ex) || spZweiterBurpee(picked, ex)); });
  if(grundAn) spLueckenSchliessen(picked, pool, recent, avoidRecent, gr);   // nach der Burpee-Regel, damit sie keine Lücke mehr reißt
  if(tm.einmal && !anzahl && picked.length) spPlaetzeAngleichen(picked, pool, n, recent, p.level, gr, tol);   // Tausch „je Seite“ gegen einfach lässt einen Platz frei: sonst wäre das Workout zu kurz
  // der Lückenfüller muss auch wirklich drankommen: er ersetzt eine Übung, ohne die kein Bereich leer wird
  function leer(l){ var sum = kkSumme(l.map(function(ex){ return ex.id; })); return kkReihe().filter(function(z){ return kkWichtig(z) && (sum[z] || 0) < .3; }); }
  if(picked.length && !anzahl) fuell.forEach(function(f){
    var vorher = leer(picked);
    if(picked.indexOf(f) > -1 || !spZonen(f).some(function(z){ return vorher.indexOf(z) > -1; })) return;
    for(var i = picked.length - 1; i >= 0; i--){
      var neu = picked.slice(); neu[i] = f;
      if(!isExFav(picked[i].id) && !istBurpee(picked[i]) && !spLetztesGewicht(picked, picked[i]) && leer(neu).every(function(z){ return vorher.indexOf(z) > -1; })){ picked[i] = f; return; }
    }
    picked.push(f);
  });
  // Park auf Leicht (Kevin 29.12.: „Ja, dazumischen“): reichen Stange und Barren nicht für verschiedene Bewegungen, ersetzt eine Bodenübung die doppelte Variante
  if(p.level === 1 && !anzahl && picked.length && p.train && p.train.indexOf("cali") > -1){
    var boden = shuffle(EXERCISES.filter(function(ex){
      return spGehtImmer(ex) && spStufeOk(ex, 1) && trainMains.indexOf(ex.main) > -1 && (EX_INT[ex.id] || 2) < 3 && !istBurpee(ex) && !SP_KLEIN.test(ex.id) &&
        ((!zonen.length && !fokus.length) || (zonen.length && zonePasst(ex, zonen)) || (fokus.length && catMatch(fokus, ex.cats)));
    }));
    var rang = function(ex, i){ var neu = picked.slice(); neu[i] = ex; return 10*leer(neu).length + (spKlasse(ex) === "h" ? 2 : 0) + (recent[ex.id] ? 1 : 0) + (gr(ex) === gr(picked[i]) ? 0 : 5); };
    picked.forEach(function(alt, i){
      if(isExFav(alt.id) || !spFamilieDoppelt(picked.slice(0, i), alt)) return;
      var best = null, wert = 1e9;
      boden.forEach(function(ex){
        if(picked.indexOf(ex) > -1 || spFamilieDoppelt(picked, ex)) return;
        var r = rang(ex, i); if(r < wert){ wert = r; best = ex; }
      });
      if(best) picked[i] = best;
    });
  }
  var gemischt = !!gew && picked.some(spMitGewicht), runden = tm.einmal && !anzahl && picked.length && !gemischt ? clamp(Math.round(plaetze / belegt()), 1, 8) : 1, items = [];
  items = spItems(picked, p, runden, gemischt);

  /* Dehnübungen: passend zu den trainierten Bereichen, jede nur einmal, 10 s zum Umsetzen */
  if(stretchPool.length && stretchBudget > 0){
    var regions = {};
    picked.forEach(function(ex){ regions[exProfile(ex).region] = true; });
    var sp = shuffle(stretchPool.slice()), used = 0, sItems = [];
    sp.sort(function(a, b){
      var ra = regions[exProfile(a).region] ? 1 : 0, rb = regions[exProfile(b).region] ? 1 : 0;
      return (rb - ra) + ((recent[a.id] ? 1 : 0) - (recent[b.id] ? 1 : 0))*.5;
    });
    for(var i=0;i<sp.length;i++){
      var it = itemFromEx(sp[i].id), d = spDuration(it) + 10;
      if(anzahl ? sItems.length >= stretchAnzahl : (sItems.length >= 2 && used + d > stretchBudget)) break;
      it.after = 10;
      sItems.push(it); used += d;
    }
    items = items.concat(sItems);
  }
  if(!items.length) return null;
  var d = { key:"surprise:", src:"surprise", name:"", mode:"individual",
            reps:tm.reps, work:tm.work, rest:tm.rest, blockRest:tm.blockRest,
            items:items, _params:p };
  if(gemischt) d.gemischt = true;
  d.name = t("spName", { n:Math.max(1, Math.round(workoutDuration(draftRun(d))/60)) });
  return d;
}
/* Aus den gezogenen Übungen die Einträge des Trainings (Zufall und Schwerpunkt) */
function spItems(picked, p, runden, gemischt){
  var tm = spTiming(p), w = spWerte(p).wdh, items = [];
  for(var ru = 0; ru < runden; ru++) picked.forEach(function(ex){
    var ziel = spWdhZiel(ex, p);
    if(ziel){ items.push({ ex:ex.id, reps:tm.reps, work:spZielSek(ex), rest:tm.rest, wdh:ziel }); return; }   // je Satz 50, die Seiten zusammen
    items.push(gemischt && spMitGewicht(ex) ? { ex:ex.id, reps:w.saetze*(ex.perSide ? 2 : 1), work:spWdhSek(w.wdh), rest:w.pause, after:w.pause, je:1, jePause:0, wechsel:SEITEN_WECHSEL }   // links, kurz wechseln, rechts, dann die Satzpause
      : { ex:ex.id, reps:tm.reps*(tm.einmal && ex.perSide ? 2 : 1), work:tm.work, rest:tm.rest });
  });
  return items;
}
/* „Nach Schwerpunkt“ (Kevin 29.12.: „muss ähnlich wie bei Random auch ein Zeitschieber sein“): die Regler sagen, welchen Teil der Zeit jede Muskelgruppe bekommt.
   Dauer, Werte aus Schritt 4 und Intensität gelten wie bei „Zufall“; auch das Ergebnis folgt derselben Regel (spZeigen). w: { gruppe:0–100 } */
function buildFokus(w, p){
  p = spNormalize(p);
  var gruppen = MUSKEL_GRP.filter(function(g){ return (w[g.id] || 0) > 0; }), tot = gruppen.reduce(function(a, g){ return a + w[g.id]; }, 0);
  if(!tot) return null;
  var tm = spTiming(p), gw = spWerte(p).wdh, platz = tm.reps*tm.work + (tm.reps - 1)*tm.rest + tm.blockRest, recent = p.avoid === false ? {} : recentExercises(7);
  function sek(ex){ return spWdhZiel(ex, p) ? spZielPlatz(ex, tm) : tm.einmal && spMitGewicht(ex) ? spGewichtSek(ex, gw) : platz*(tm.einmal && ex.perSide ? 2 : 1); }
  var topf = {}, mitGewicht = false, je = {}, iso = {}, picked = [], zeit = 0;
  var dabei = stGenPool(p);
  if(p.level === 3) EXERCISES.forEach(function(ex){ if(spPulsDazu(ex, p) && dabei.indexOf(ex) < 0) dabei.push(ex); });
  function haupt(ex){ var v = mgVerteilung(ex), best = null; Object.keys(v).forEach(function(g){ if(best === null || v[g] > v[best]) best = g; }); return best; }
  shuffle(spVorrat(dabei, p.level)).sort(function(a, b){ return (recent[a.id] ? 1 : 0) - (recent[b.id] ? 1 : 0); }).forEach(function(ex){
    var best = haupt(ex);
    if(!best || !(w[best] > 0)) return;
    (topf[best] = topf[best] || []).push(ex); if(spMitGewicht(ex)) mitGewicht = true;
  });
  // ein gewählter Regler zählt mehr als die Intensität: gibt es für die Gruppe fast nichts, kommt Leichteres dazu (ohne Gerät: der Rücken)
  gruppen.forEach(function(g){
    var l = topf[g.id] || [], mehr = l.length > 2 ? [] : shuffle(dabei.filter(function(ex){ return haupt(ex) === g.id && l.indexOf(ex) < 0 && !istBurpee(ex) && !/[hg]/.test(spKlasse(ex)) && (p.level === 1 || !l.length); }));
    mehr.sort(function(a, b){ return (/[23]/.test(spKlasse(b)) ? 1 : 0) - (/[23]/.test(spKlasse(a)) ? 1 : 0); });
    if(mehr.length) topf[g.id] = l.concat(mehr.slice(0, 3 - l.length));
  });
  // Intensiv: in jeder Muskelgruppe ist etwa jede dritte Übung ein Pulstreiber (nur mit Körpergewicht: zwei von drei); Leicht: jede zweite ein geführtes Gerät
  var nurKoerper = p.level === 3 && spPulsTeil(Object.keys(topf).reduce(function(l, g){ return l.concat(topf[g]); }, []).filter(function(ex){ return !spIstPuls(ex); })) > .5;
  if(p.level !== 2) Object.keys(topf).forEach(function(g){
    var vor = p.level === 1 ? spGefuehrt : nurKoerper ? function(ex){ return !spIstPuls(ex); } : spIstPuls, je = p.level === 1 ? 2 : 3,
        gern = topf[g].filter(vor), rest = topf[g].filter(function(ex){ return !vor(ex); }), aus = [], start = Math.floor(Math.random()*2) + je - 2;
    while(gern.length || rest.length) aus.push((aus.length % je === start && gern.length) || !rest.length ? gern.shift() : rest.shift());
    topf[g] = aus;
  });
  /* nur nach Zeit: wie beim Zufall höchstens SP_UEB_MAX verschiedene Übungen, danach Runden */
  var gesamt = p.dur*60 + tm.blockRest, ziel = tm.einmal && !mitGewicht ? gesamt / Math.ceil(gesamt / platz / SP_UEB_MAX) : gesamt;
  function passt(ex){ return sek(ex) < 2*(ziel - zeit) && !spZweiterBurpee(picked, ex); }   // dazu nur, was die Dauer näher ans Ziel bringt
  for(;;){
    var offen = gruppen.filter(function(g){ return (topf[g.id] || []).some(passt); });
    if(!offen.length) break;
    offen.sort(function(a, b){ return (w[b.id]/tot*ziel - (je[b.id] || 0)) - (w[a.id]/tot*ziel - (je[a.id] || 0)); });   // zuerst, wem am meisten Zeit fehlt
    var g = offen[0].id, l = topf[g].filter(passt), andere = l.filter(function(x){ return !spFamilieDoppelt(picked, x); });
    if(andere.length) l = andere;
    var ex = l.filter(function(x){ return sek(x) <= ziel - zeit && !(iso[exIsoGruppe(x)]); })[0] || l.filter(function(x){ return sek(x) <= ziel - zeit; })[0] || l[0];
    topf[g].splice(topf[g].indexOf(ex), 1);
    picked.push(ex); zeit += sek(ex); je[g] = (je[g] || 0) + sek(ex);
    if(exIsoGruppe(ex)) iso[exIsoGruppe(ex)] = true;
  }
  if(!picked.length) return null;
  var gemischt = !!tm.einmal && picked.some(spMitGewicht), runden = tm.einmal && !gemischt ? clamp(Math.round(gesamt / zeit), 1, 5) : 1;
  p.fokus = Object.assign({}, w);
  var d = { key:"surprise:", src:"surprise", name:"", mode:"individual", reps:tm.reps, work:tm.work, rest:tm.rest, blockRest:tm.blockRest, items:spItems(picked, p, runden, gemischt), _params:p };
  if(gemischt) d.gemischt = true;
  d.name = t("genName", { n:Math.max(1, Math.round(workoutDuration(draftRun(d))/60)) });
  return d;
}
function spNochmal(p){ return p.fokus ? buildFokus(p.fokus, p) : buildSurprise(p); }   // „Neu würfeln“
var spFeinZeigen = false;   // nach dem Aufklappen einmal an die Feinauswahl scrollen
var spFeinOffen = false;   // Feinauswahl in „Überrasch mich“ aufgeklappt (beginnt bei jedem Öffnen zugeklappt)
/* Das Zusammenstell-Fenster des Baukastens („Überrasch mich“): zwei Wege mit je eigenem Inhalt - Zufall (Dauer, Bereiche, Ausrüstung)
   und Nach Gewichtung (Regler je Muskelgruppe, ergibt einen Plan). „Selber bauen“ hat kein Fenster: es führt gleich in die Übungsauswahl
   (renderKatalogBaukasten, Ort und Art stehen dort schon). twId: ein Timer-Workout wird gefüllt (nur Zufall, mit Anzahl der Übungen).
   modusStart: "zufall" | "gewicht". */
function openSurprise(twId, modusStart){
  var s = state.db.settings, tw = twId ? findWorkout(twId) : null;
  var pn = s.niveau;   // Vorbelegung aus dem Profil, solange noch nichts eigenes gespeichert ist: nur das Niveau → Intensität; sonst ist nichts vorausgewählt
  var p = spStandard(pn === "einsteiger" ? 1 : pn === "erfahren" ? 3 : 2);
  if(tw) p.anzahl = 8;
  spFeinOffen = false;
  var modus = !tw && modusStart === "gewicht" ? "gewicht" : "zufall";
  var g = { w:{ brust:15, ruecken:15, schulter:10, arme:10, bauch:14, beine:24, po:12 } };   // Regler von „Nach Schwerpunkt“
  var root = document.getElementById("overlayRoot");
  var fokusCats = LIB_CATS.filter(function(c){ return c.id!=="stretch" && c.id!=="calis"; });
  function spTrainZahlen(){ return spTrainZahlenFuer(p.ausr); }
  function feinText(){   // Zusammenfassung der zugeklappten Feinauswahl
    return t("int"+p.level)+(p.avoid === false ? "" : " · "+t("spAvoid"));
  }
  function schliessen(){
    root.innerHTML = "";
    if(!tw && parseHash()[0] === "katalog" && !stPlanAktiv) renderKatalog();   // die Seite dahinter zeigt den evtl. geänderten Ort
    syncGuard();   // auf Heute: Wächter wieder weg, das nächste Zurück verlässt die App wie sonst auch
  }
  /* Trainingsart (Fotokarten, Mehrfachwahl) und Ausrüstung: dieselben Schritte 1 und 2 wie im Filter des Baukastens (Ausrüstung außerhalb der gewählten Trainingsart grau, ausrChipsHTML in js/07-studio.js) */
  /* B-02: gewählte Ausrüstung, die es in den gewählten Trainingsarten nicht gibt (z. B. Körpergewicht + Kurzhantel aus einer älteren Wahl) */
  function ausrFremd(){ return []; }   // seit 15.12. zählt gewählte Ausrüstung immer (spAusrOk): kein Hinweis „gehört zu …“ mehr nötig
  function fremdIHTML(){
    var f = ausrFremd();
    if(!f.length) return "";
    var heim = ausrHeimat(f[0]), art = t("trArt_" + heim);
    return infoIHTML("sp-ausrfremd", t("spAusrFremd", { g:f.map(function(g){ return t("stGer_" + g); }).join(", "), art:art }),
      { akut:true, links:true, knopf:t("spArtDazu", { art:art }), aktion:function(){ if(p.train.indexOf(heim) < 0) p.train.push(heim); draw(); } });
  }
  function trainAusrHTML(){
    return filterSchrittHTML(1, t("trSchritt1"))+trainFotosHTML("data-sptrain", p.train, spTrainZahlen())+
      ausrSchrittHTML(2, p.ausr, p.train).replace(/<\/div>$/, fremdIHTML()+'</div>')+ausrChipsHTML("data-spausr", p.ausr, p.train);   // mit dem kleinen i zum Grau (js/07-studio.js)
  }
  /* Schritt 4 wie die Karte „Zeiten & Sprachansagen“ eines BLOCs: Zeit oder Wiederholungen, je mit eigenen Werten für alle Übungen. Ein Timer-Workout kennt nur Zeit */
  function werteHTML(){
    var w = spWerte(p), zeit = tw || p.einheit !== "wdh";
    var gw = tw ? { ohne:true } : spGewichtWahl(p), zeigZeit = zeit && (gw.ohne || !gw.mit), zeigWdh = !zeit || (gw.mit && !tw);
    function gruppe(art, titel, html){ return '<div class="sp-gruppe" data-spwerte="'+art+'">'+(zeigZeit && zeigWdh ? '<div class="sp-gr-titel">'+esc(t(titel))+'</div>' : '')+html+'</div>'; }
    return filterSchrittHTML(4, t("optTitle"))+'<div class="sp-werte">'+
      (tw ? '' : '<div class="seg-row" role="group" aria-label="'+esc(t("planEinheit"))+'">'+["zeit", "wdh"].map(function(m){ var an = (m === "zeit") === zeit;
        return '<button type="button" data-speinheit="'+m+'" class="'+(an ? 'active' : '')+'" aria-pressed="'+an+'">'+esc(t(m === "zeit" ? "planEinheitZeit" : "planEinheitWdh"))+'</button>'; }).join("")+'</div>')+
      (zeigZeit ? gruppe("zeit", "spOhneGewicht", tpZeile(t("planSaetze"), "sp-zsaetze", w.zeit.saetze, 1, 20, 1, "saetze")+tpZeile(t("timerZeitS"), "sp-work", w.zeit.work, 5, 600, 5, "work")+tpZeile(t("timerPauseS"), "sp-rest", w.zeit.rest, 0, 300, 5, "rest")) : '')+
      (zeigWdh ? gruppe("wdh", "spMitGewicht", tpZeile(t("planSaetze"), "sp-saetze", w.wdh.saetze, 1, 20, 1, "saetze")+tpZeile(t("planEinheitWdh"), "sp-wdh", w.wdh.wdh, 1, 100, 1, "wdh")+tpZeile(t("timerPauseS"), "sp-pause", w.wdh.pause, 0, 600, 15, "pause")) : '')+
      (zeit ? toggleRow("sp-voice", t("voice"), t("voiceDesc"), s.voice === true) : '')+'</div>';
  }
  function werteLesen(){
    root.querySelectorAll(".sp-werte [data-spwerte]").forEach(function(g){ var z = p[g.getAttribute("data-spwerte")]; g.querySelectorAll("[data-feld]").forEach(function(el){ z[el.getAttribute("data-feld")] = el.querySelector("input").value; }); });
    var w = spWerte(p); p.zeit = w.zeit; p.wdh = w.wdh;
  }
  /* Dauer oben als Schieberegler, unten die Feinauswahl: gleich bei Zufall und Schwerpunkt */
  function dauerHTML(){
    return '<div class="sp-dur"><div class="sp-dur-kopf"><label for="sp-dur">'+t("spDur")+'</label><b id="sp-dur-wert">'+p.dur+' Min</b></div><input type="range" id="sp-dur" min="10" max="60" step="5" value="'+p.dur+'" aria-label="'+esc(t("spDur"))+'"><div class="run-ziel-marken" aria-hidden="true"><span>10</span><span>30</span><span>60 Min</span></div></div>';
  }
  function gewichtHTML(){ return dauerHTML()+trainAusrHTML()+filterSchrittHTML(3, t("trSchritt3"))+genReglerHTML(g)+werteHTML()+feinHTML(); }
  function zufallHTML(){
    return (tw ? '<div class="tm-hint" style="margin-top:0">'+esc(t("spFillHint", { n:tw.name || t("untitled") }))+'</div>'+
            '<label>'+t("spCount")+'</label><div class="sp-chips">'+[4,6,8,10,12,15].map(function(v){
        return '<button type="button" class="fc-chip'+(p.anzahl===v?' on':'')+'" data-spanz="'+v+'">'+v+' '+t("spCountUnit")+'</button>'; }).join("")+'</div>'
          : dauerHTML())+
      trainAusrHTML()+filterSchrittHTML(3, t("trSchritt3"))+
      kkMuskelHTML("data-spzone", "data-spgrp", p.zonen, { glow:p.cats.indexOf("cardio") > -1, ohneLabel:true,
        extra:filterChip("data-spcat", "cardio", p.cats.indexOf("cardio") > -1, catIcon("cardio"), t("katCardio")) })+werteHTML()+feinHTML();
  }
  function feinHTML(){
      // Fokus, Intensität und die Regeln sind selten nötig: zugeklappt, die Zusammenfassung zeigt die aktuelle Wahl
    return '<button type="button" class="sp-more'+(spFeinOffen?' open':'')+'" data-spmore aria-expanded="'+spFeinOffen+'">'+
        '<span><b>'+t("spMore")+'</b><small>'+esc(feinText())+'</small></span>'+ICON_CHEV+'</button>'+
      (spFeinOffen ? '<div class="sp-more-body">'+
        '<label>'+t("spLevel")+infoIHTML("sp-stufe", t("spStufeInfo"), { einmal:true })+'</label><div class="seg-row">'+[1,2,3].map(function(l){
          return '<button type="button" class="'+(p.level===l?'active':'')+'" data-splevel="'+l+'">'+esc(t("int"+l))+'</button>'; }).join("")+'</div>'+
        '<div class="sp-avoid">'+toggleRow("sp-avoid", t("spAvoid"), t("spAvoidDesc"), p.avoid !== false)+'</div>'+
        '<div class="tm-hint">'+esc(t("spRules"))+'</div>'+
      '</div>' : '');
  }
  function draw(){
    // Neu zeichnen ohne Springen: die Scrollposition im Fenster bleibt erhalten
    var alt = root.querySelector(".sp-sheet"), scrollAlt = alt ? alt.scrollTop : 0;
    var wege = [["zufall", "spArtZufall"], ["gewicht", "spArtGewichtung"]];
    root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet sp-sheet sp-'+modus+'">'+
      '<h3>'+svgIcon(ICON_UEBERRASCH, "ico sp-h-ico")+' '+esc(t(tw ? "surprise" : "bauFensterTitel"))+'</h3>'+
      (ruecksichtText() ? '<div class="sp-ruecksicht">'+esc(ruecksichtText())+infoIHTML("sp-ruecksicht", t("ruecksichtInfo"), { einmal:true })+'</div>' : '')+   // B-10
      (tw ? '' : '<div class="seg-row sp-art sp-wege" role="group">'+wege.map(function(m){
        return '<button type="button" data-spmodus="'+m[0]+'" class="'+(modus === m[0] ? 'active' : '')+'" aria-pressed="'+(modus === m[0])+'">'+esc(t(m[1]))+'</button>'; }).join("")+'</div>')+
      (modus === "gewicht" ? gewichtHTML() : zufallHTML())+
      '<div class="btn-row sp-foot"><button class="btn btn-secondary" data-cancel>'+t("cancel")+'</button>'+
      '<button class="btn btn-primary" data-spgo>'+esc(t(modus === "gewicht" ? "genMake" : "spGo"))+'</button></div>'+
    '</div></div>';
    root.querySelector(".sp-sheet").scrollTop = scrollAlt;
    if(spFeinZeigen){   // gerade aufgeklappt: die Feinauswahl nach oben holen, damit man den neuen Inhalt sieht (er steht sonst unter dem Fuß der Leiste)
      spFeinZeigen = false;
      var sh = root.querySelector(".sp-sheet"), mb = root.querySelector("[data-spmore]");
      if(sh && mb) sh.scrollTop += mb.getBoundingClientRect().top - sh.getBoundingClientRect().top - 72;
    }
    function on(sel, fn){ root.querySelectorAll(sel).forEach(function(b){ b.addEventListener("click", function(){ fn(b); draw(); }); }); }
    var spw = root.querySelector(".sp-werte");
    if(spw){
      bindSteppers(spw, werteLesen); spw.querySelectorAll(".stepper input").forEach(function(i){ i.addEventListener("change", werteLesen); });
      var spv = spw.querySelector("#sp-voice"); if(spv) spv.addEventListener("change", function(){ s.voice = spv.checked; save(); });
    }
    on("[data-speinheit]", function(b){ p.einheit = b.getAttribute("data-speinheit"); });
    root.querySelectorAll("[data-kkmodus]").forEach(function(b){ b.addEventListener("click", function(){ setTimeout(draw, 0); }); });   // Detailansicht: erst speichert der globale Handler, dann zeichnet das Fenster neu
    on("[data-spmodus]", function(b){ modus = b.getAttribute("data-spmodus"); });
    on("[data-spmore]", function(){ spFeinOffen = !spFeinOffen; spFeinZeigen = spFeinOffen; });
    on("[data-spdur]", function(b){ p.dur = parseInt(b.getAttribute("data-spdur")); });
    var sd = root.querySelector("#sp-dur");   // Dauer als Schieberegler: nur die Zahl mitlaufen lassen, nichts neu zeichnen
    if(sd) sd.addEventListener("input", function(){ p.dur = parseInt(sd.value); root.querySelector("#sp-dur-wert").textContent = p.dur + " Min"; });
    on("[data-spanz]", function(b){ p.anzahl = parseInt(b.getAttribute("data-spanz")); });
    on("[data-spgrp]", function(b){ p.zonen = kkGrpToggle(p.zonen, b.getAttribute("data-spgrp")); });
    on("[data-spzone]", function(b){ p.zonen = selToggle(kkNorm(p.zonen), b.getAttribute("data-spzone")); });
    on("[data-spcat]", function(b){ p.cats = selToggle(p.cats, b.getAttribute("data-spcat")); });
    on("[data-splevel]", function(b){ p.level = parseInt(b.getAttribute("data-splevel")); });
    on("[data-sptrain]", function(b){ var vorher = p.train.slice(); p.train = selToggle(p.train, b.getAttribute("data-sptrain")); p.ausr = spStudioGeraete(vorher, p.train, ausrBereinigt(p.train, p.ausr)); });
    on("[data-spausr]", function(b){ var r = ausrTipp(p.train, p.ausr, b.getAttribute("data-spausr"), b.getAttribute("data-heimat")); p.train = r.train; p.ausr = r.ausr; });
    if(modus === "gewicht") genReglerBinden(root, g);
    var avoid = root.querySelector("#sp-avoid");
    if(avoid) avoid.addEventListener("change", function(e){ p.avoid = e.target.checked; });
    root.querySelector("[data-cancel]").addEventListener("click", schliessen);
    root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) schliessen(); });
    root.querySelector("[data-spgo]").addEventListener("click", function(){
      werteLesen(); delete p.fokus;
      if(modus === "gewicht" && !Object.keys(g.w).some(function(k){ return g.w[k] > 0; })){ showToast(t("genZero")); return; }
      var d = modus === "gewicht" ? buildFokus(g.w, p) : buildSurprise(p);
      if(!d && ausrFremd().length){   // B-02: statt der stummen Meldung das i aufziehen, mit „Fitnessstudio dazunehmen“
        var ii = root.querySelector('[data-infoi="sp-ausrfremd"] .ii-knopf');
        if(ii){ ii.scrollIntoView({ block:"center", behavior:"smooth" }); if(!ii.parentNode.classList.contains("offen")) ii.click(); }
        return;
      }
      if(!d){ showToast(t("spNone")); return; }
      if(tw){ root.innerHTML = ""; timerWorkoutFuellen(tw, d); return; }
      root.innerHTML = "";
      spZeigen(d, p);
    });
  }
  draw();
  syncGuard();   // Wächter im Verlauf, auch wenn das Fenster direkt über Heute liegt: Zurück schließt es, statt die Web-App zu verlassen (Test 21, A)
}

