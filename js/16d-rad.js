"use strict";
/* ============ Rad im Run-Bereich: Fahrtart, Vorgabe, Intervalle, Auswertung (2026-11-29) ============
   Aufbau wie beim Laufen (js/16c-laufart.js): settings.radTyp (frei | locker | lang | intervall | huegel | tempo) und settings.radVorgabe (je Fahrtart); die Fahrt merkt x.typ und x.ab.
   Der Intervall-Motor (abNeu, abPruefen, …) ist derselbe. Unterschiede: Intervalle nur nach Zeit und nach Gefühl (Wind, Anstiege und Ampeln bestimmen das Tempo mit),
   keine Zielgeschwindigkeit, keine Bestzeiten, kein Pacing, kein Tempo-Trend, keine Entkopplung und kein Meter pro Herzschlag.
   Vorlagen, Dauer und Gefühl: Praxisfestlegungen aus der Fachprüfung vom 2026-11-29, nicht aus Studien. */
var RAD_TYPEN = ["frei", "locker", "lang", "intervall", "huegel", "tempo"];
/* Vorlagen: [Anzahl, Sekunden, Pause s, Blöcke, Blockpause s]; Ein- und Ausfahren je Niveau */
var RAD_VORLAGEN = {
  intervall:{ einsteiger:[[4, 120, 120], [4, 60, 120]], fortgeschritten:[[5, 180, 180], [4, 120, 120]], erfahren:[[6, 180, 180], [4, 240, 240], [8, 30, 30, 2, 300]] },
  huegel:{ einsteiger:[[3, 60, 120], [3, 120, 120]], fortgeschritten:[[4, 180, 180], [5, 180, 180]], erfahren:[[6, 180, 180], [6, 240, 240]] },
  tempo:{ einsteiger:[[2, 300, 180]], fortgeschritten:[[2, 600, 240]], erfahren:[[3, 600, 300], [3, 900, 300]] }
};
var RAD_EIN = { einsteiger:[600, 300], fortgeschritten:[720, 480], erfahren:[900, 600] };
var RAD_GEFUEHL = { intervall:{ einsteiger:"6–7", fortgeschritten:"7–8", erfahren:"8" }, huegel:"6–8", tempo:"6–7" };
var RAD_MIN = { locker:{ einsteiger:30, fortgeschritten:60, erfahren:90 }, lang:{ einsteiger:60, fortgeschritten:120, erfahren:180 } };
function radNiveau(){ var n = trainerNiveau(); return RAD_EIN[n] ? n : "einsteiger"; }
function radIstIv(typ){ return !!RAD_VORLAGEN[typ]; }
function radGefuehl(typ){ var g = RAD_GEFUEHL[typ]; return typeof g === "string" ? g : g ? g[radNiveau()] : ""; }
function radAusVorlage(q){ var e = RAD_EIN[radNiveau()]; return { n:q[0], wert:q[1], pWert:q[2], bl:q[3] || 1, blP:q[4] || 300, ein:e[0], aus:e[1] }; }
function radSauber(typ, o){
  var d = radAusVorlage(RAD_VORLAGEN[typ][radNiveau()][0]);
  if(!o || typeof o !== "object") return d;
  function z(v, lo, hi, st){ v = v == null ? NaN : Math.round(+v); return v >= lo && v <= hi ? v : st; }
  return { n:z(o.n, 1, 30, d.n), wert:z(o.wert, 15, 3600, d.wert), pWert:z(o.pWert, 15, 1800, d.pWert), bl:z(o.bl, 1, 4, 1), blP:z(o.blP, 60, 1800, 300), ein:z(o.ein, 0, 3600, d.ein), aus:z(o.aus, 0, 3600, d.aus) };
}
function radTyp(){
  var s = state.db.settings;
  if(RAD_TYPEN.indexOf(s.radTyp) > -1) return s.radTyp;
  return s.runArt === "rad" && runZielEinst().km > 0 ? "lang" : "frei";   // vor dem Update eingestellte Strecke bleibt
}
function radVorgabe(typ){
  var v = (state.db.settings.radVorgabe || {})[typ] || {}, z = runZielEinst();
  if(typ === "locker" || typ === "lang"){
    var alt = typ === "lang" && state.db.settings.runArt === "rad" && z.km > 0 && v.km == null && !v.art;
    return { art:alt || v.art === "km" ? "km" : "min", min:clamp(Math.round(+v.min) || RAD_MIN[typ][radNiveau()], 5, 480), km:clamp(+v.km || (alt ? z.km : typ === "lang" ? 40 : 20), 1, 200) };
  }
  return radIstIv(typ) ? radSauber(typ, v) : {};
}
function radVorgabeSetzen(typ, v){ var s = state.db.settings; s.radTyp = typ; (s.radVorgabe || (s.radVorgabe = {}))[typ] = v; save(); }
function radTypSetzen(typ){ state.db.settings.radTyp = typ; save(); }
function radMin(v){ return Math.round((v.ein + v.aus + v.bl*(v.n*v.wert + (v.n - 1)*v.pWert) + (v.bl - 1)*v.blP)/60); }
function radIvName(v){ return (v.bl > 1 ? v.bl+" × " : "")+v.n+" × "+ivStrecke("s", v.wert); }
function radIvText(v){ return radIvName(v)+" · "+t("ivPauseKurz", { z:fmtUhr(v.pWert*1000) })+" · "+t("radCa", { m:radMin(v) }); }
function radVorgabeText(typ){
  var v = radVorgabe(typ);
  return radIstIv(typ) ? radIvText(v) : typ === "frei" ? "" : v.art === "min" ? v.min+" min" : runZielText(v.km, true);
}
/* Beim Start ohne Kalendertermin: das Ziel der Fahrt (wie runZielAusTyp) */
function radZielAusTyp(){
  var typ = radTyp(), v = radVorgabe(typ);
  if(typ === "frei" || radIstIv(typ)) return null;
  return v.art === "min" ? { name:"", km:0, min:v.min, rad:true, t:Date.now(), eigen:1 } : { name:"", km:v.km, pace:0, rad:true, t:Date.now(), eigen:1 };
}
/* Abschnitte für den Intervall-Motor: nur Zeit; zwischen Blöcken die lange Pause */
function radPlan(v){
  var l = [], i, n = v.n*v.bl;
  if(v.ein > 0) l.push({ a:"ein", s:v.ein });
  for(i = 1; i <= n; i++){
    l.push({ a:"iv", s:v.wert, n:i });
    if(i < n) l.push({ a:"pause", s:i % v.n === 0 ? v.blP : v.pWert });
  }
  if(v.aus > 0) l.push({ a:"aus", s:v.aus });
  return l;
}
function radAbNeu(typ, geplant){   // ein Kalendertermin gibt seine Fahrt selbst vor (riv), sonst gilt die Vorgabe
  var v = geplant && !geplant.eigen ? radRiv(geplant.riv) : radIstIv(typ) ? radVorgabe(typ) : null;
  return v ? { plan:radPlan(v), n:v.n*v.bl, i:0, d0:0, t0:0, st:abGuete(), log:[], sperre:0, gef:v.gef || radGefuehl(typ) } : null;
}
function radAbAnsage(r, c){ return !c ? tA("ivSagFertig") : c.a === "iv" ? tA("ivSagIv", { n:c.n, m:r.ab.n }) : tA(c.a === "pause" ? "radSagPause" : c.a === "ein" ? "radSagEin" : "radSagAus"); }
/* Live: groß steht die Restzeit, darunter das Gefühl statt der Pace */
function radAbAnzeige(r, c, setze){
  var b = r.ab, nx = b.plan[b.i+1];
  if(!c){ setze("ab-kopf", t("ivFertig")); setze("ab-gross", runTempoJetzt(r)); setze("ab-unter", t("runPaceNow")+" "+runTempoEinheit(r)); return; }
  setze("ab-kopf", c.a === "iv" ? t("ivKopf", { n:c.n, m:b.n }) : t(c.a === "pause" ? "radPause" : c.a === "ein" ? "radEin" : "radAus")+(nx && nx.a === "iv" ? " · "+t("ivDann", { n:nx.n, m:b.n }) : ""));
  setze("ab-gross", fmtUhr(Math.max(0, Math.ceil((b.t0 + c.s*1000 - runZeit(r))/1000))*1000));
  setze("ab-unter", c.a === "iv" && b.gef ? t("radGefuehl", { g:b.gef }) : t("ivNoch"));
}

/* Intervalle eines Kalendertermins: geprüft oder null */
function radRiv(o){
  if(!o || typeof o !== "object" || !(+o.n > 0) || !(+o.wert > 0)) return null;
  var v = radSauber("intervall", o);
  if(/^[0-9]{1,2}(–[0-9]{1,2})?$/.test(o.gef || "")) v.gef = o.gef;
  return v;
}

/* ---------- 6-Wochen-Einstieg (Praxisfestlegung aus der Fachprüfung, keine Studie) ----------
   Je Woche [A, B, C] in Minuten, dazu zügige Stücke [Anzahl, Sekunden, Pause s, Gefühl]; bei zwei Fahrten A (mit den Stücken) und C. */
var R6 = [
  { m:[30, 30, 30] }, { m:[30, 35, 45] }, { m:[35, 40, 50], z:[4, 60, 120, "6"] }, { m:[30, 30, 40], leicht:1 }, { m:[40, 45, 60], z:[5, 120, 120, "6–7"] }, { m:[35, 45, 60], z:[4, 180, 180, "7"], bis:75 }
];
/* Fahrten der Woche w (0–5) bei n Fahrten: [{ min, riv }] */
function r6Woche(w, n){
  var q = R6[w];
  return (n === 2 ? [0, 2] : [0, 1, 2]).map(function(k){
    var min = q.m[k], o = { min:min, bis:k === 2 ? q.bis || 0 : 0, riv:null };
    if(q.z && k === (n === 2 ? 0 : 1)){
      var iv = q.z[0]*q.z[1] + (q.z[0] - 1)*q.z[2];
      o.riv = { n:q.z[0], wert:q.z[1], pWert:q.z[2], bl:1, blP:300, ein:600, aus:Math.max(0, min*60 - iv - 600), gef:q.z[3] };
    }
    return o;
  });
}
function r6Text(w, n){ return r6Woche(w, n).map(function(o){ return (o.bis ? o.min+"–"+o.bis : o.min)+(o.riv ? " "+t("r6Mit", { z:o.riv.n+" × "+ivStrecke("s", o.riv.wert) }) : ""); }).join(" · ")+" min"; }
function r6Start(){ var mo = kalMontag(new Date()); return new Date().getDay() === 1 ? mo : kalPlus(mo, 7); }   // heute, wenn Montag ist, sonst der nächste Montag
/* Termine anlegen; tage = Wochentage (0 = Mo); was an dem Tag schon gleich eingetragen ist, entsteht nicht doppelt */
function r6Anlegen(tage, start){
  var l = tage.slice().sort(function(a, b){ return a - b; }), neu = 0;
  R6.forEach(function(q, w){
    r6Woche(w, l.length).forEach(function(o, i){
      var tag = kalTagKey(kalPlus(start, 7*w + l[i])), name = t("r6Name", { w:w + 1 });
      if(kalAn(tag).some(function(e){ return e.art === "run" && e.rad && e.name === name; })) return;
      kalHinzu(tag, { art:"run", rad:true, name:name, min:o.min, riv:o.riv }); neu++;
    });
  });
  return neu;
}
function r6KarteHTML(){ return '<button type="button" class="card run-laeufer" data-r6><span><b>'+esc(t("r6Titel"))+'</b><small>'+esc(t("r6Zeile"))+'</small></span><i aria-hidden="true">&#8250;</i></button>'; }
function r6Binden(){ var b = app.querySelector("[data-r6]"); if(b) b.addEventListener("click", r6Sheet); }
function r6Sheet(){
  var root = document.getElementById("overlayRoot"), n = 3, tage = [1, 3, 6], start = r6Start(), offen = false;
  var namen = [0, 1, 2, 3, 4, 5, 6].map(function(i){ return kalPlus(start, i).toLocaleDateString(currentLang() === "en" ? "en-GB" : "de-DE", { weekday:"short" }).replace(".", ""); });
  function zu(){ root.innerHTML = ""; }
  function chip(attr, an, text){ return '<button type="button" class="pa-chip'+(an ? ' an' : '')+'" '+attr+' aria-pressed="'+an+'">'+esc(text)+'</button>'; }
  function zeichnen(){
    var sh = root.querySelector(".confirm-sheet"), y = sh ? sh.scrollTop : 0;
    root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet lk-sheet" role="dialog" aria-label="'+esc(t("r6Titel"))+'"><h3>'+esc(t("r6Titel"))+'</h3>'+infoKopf(t("r6Kurz"), t("r6Info"))+
      '<div class="pa-label">'+esc(t("r6Fahrten"))+'</div><div class="pa-chips">'+chip('data-r6n="2"', n === 2, "2")+chip('data-r6n="3"', n === 3, "3")+'</div>'+
      '<div class="pa-label">'+esc(t("r6Tage"))+'</div><div class="pa-chips">'+namen.map(function(x, i){ return chip('data-r6t="'+i+'"', tage.indexOf(i) > -1, x); }).join("")+'</div>'+
      '<div class="lk-teil"><b>'+esc(t("r6Start", { d:start.toLocaleDateString(currentLang() === "en" ? "en-GB" : "de-DE", { weekday:"short", day:"numeric", month:"short" }) }))+'</b><ul>'+R6.map(function(q, w){ return '<li><span>'+esc(t(q.leicht ? "r6WocheL" : "r6Woche", { w:w + 1 }))+'</span><small>'+esc(r6Text(w, n))+'</small></li>'; }).join("")+'</ul></div>'+
      '<p class="la-h">'+esc(t("radVerkehr"))+'</p>'+
      '<div class="btn-row"><button type="button" class="btn btn-secondary" data-cancel>'+esc(t("cancel"))+'</button><button type="button" class="btn btn-primary" data-ok'+(tage.length === n ? '' : ' disabled')+'>'+esc(tage.length === n ? t("r6Ok") : t("r6Noch", { n:n - tage.length }))+'</button></div></div></div>';
    sh = root.querySelector(".confirm-sheet"); sh.scrollTop = y;
    var d = root.querySelector(".ik"); d.open = offen; d.addEventListener("toggle", function(){ offen = d.open; });
    root.querySelectorAll("[data-r6n]").forEach(function(b){ b.addEventListener("click", function(){ n = +b.getAttribute("data-r6n"); tage = n === 2 ? [1, 6] : [1, 3, 6]; zeichnen(); }); });
    root.querySelectorAll("[data-r6t]").forEach(function(b){ b.addEventListener("click", function(){
      var i = +b.getAttribute("data-r6t"), k = tage.indexOf(i);
      if(k > -1) tage.splice(k, 1); else { if(tage.length >= n) tage.shift(); tage.push(i); }
      zeichnen(); var x = root.querySelector('[data-r6t="'+i+'"]'); if(x) x.focus({ preventScroll:true });
    }); });
    root.querySelector("[data-cancel]").addEventListener("click", zu);
    root.querySelector(".confirm-overlay").addEventListener("click", function(ev){ if(ev.target.classList.contains("confirm-overlay")) zu(); });
    root.querySelector("[data-ok]").addEventListener("click", function(){ if(tage.length !== n) return; var z = r6Anlegen(tage, start); zu(); showToast(z ? t("r6Da", { n:z, d:start.toLocaleDateString(currentLang() === "en" ? "en-GB" : "de-DE", { weekday:"short", day:"numeric", month:"short" }) }) : t("r6Schon")); if(z) go("#kalender"); });
  }
  zeichnen();
}

/* ---------- Dock und Fenster ---------- */
function radDockHTML(geplant){
  var typ = runTypStart(geplant, "rad"), e = runAnsageEinst(), hf = runHrQuelle();
  function k(attr, a, b, an, ico){ return '<button type="button" class="run-kachel reihe'+(an ? ' an' : '')+'" '+attr+'>'+(ico ? '<em class="rk-i" aria-hidden="true">'+svgIcon(ico)+'</em>' : '')+'<span><small>'+esc(a)+'</small><b>'+esc(b)+'</b></span><i aria-hidden="true">&#8250;</i></button>'; }
  var vt = geplant && !geplant.eigen ? (geplant.riv ? radIvText(geplant.riv) : runZielZeile(geplant)) : radVorgabeText(typ);
  return '<div class="run-kacheln reihen">'+k("data-runtyp", t("radTitel"), t("rad_"+typ), false, DOCK_ICO.rad)+(vt ? k("data-runvorgabe", t("rtVorgabe"), vt, false, RK_ICO.eigen) : "")+
    k('data-runkachel="ans" aria-expanded="'+!!runKlapp.ans+'"', t("rtPulsAns"), (hf ? t(runHrEigen() ? "rtZonenEigen" : "rtZonenGesch")+" · " : "")+(e.every ? t("runAlleKm", { n:e.every }) : t("runAus")), runKlapp.ans, RK_ICO.ans)+'</div>';
}
function radTypSheet(){
  var akt = radTyp();
  laufSheet(t("radTitel"), infoKopf(t("radTitel"), laufInfo("radTypInfo"))+RAD_TYPEN.map(function(k){ return laufArtZeile(true, k, akt); }).join(""), function(root, zu){
    laufArtSterne(root, true);
    root.querySelectorAll("[data-typ]").forEach(function(b){ b.addEventListener("click", function(){ var k = b.getAttribute("data-typ"); runGeplant = null; radTypSetzen(k); zu(true); if(radIstIv(k) && !(state.db.settings.radVorgabe || {})[k]) radVorgabeSheet(); }); });
  });
}
function radVorgabeSheet(){
  var typ = radTyp(), v = JSON.parse(JSON.stringify(radVorgabe(typ)));
  if(typ === "frei") return;
  function chip(attr, an, txt){ return '<button type="button" class="pa-chip'+(an ? ' an' : '')+'" '+attr+' aria-pressed="'+an+'">'+esc(txt)+'</button>'; }
  function zeile(k, name, wert){ return '<div class="la-z"><span>'+esc(name)+'</span><button type="button" data-minus="'+k+'" aria-label="'+esc(name)+' −">−</button><b>'+esc(wert)+'</b><button type="button" data-plus="'+k+'" aria-label="'+esc(name)+' +">+</button></div>'; }
  function zeit(s){ return s ? ivStrecke("s", s) : t("runAus"); }
  function merkliste(){
    var l = runWorkouts().filter(function(w){ return w.rad; });
    return (v.art === "km" ? '<button type="button" class="ghost" data-wosp>'+esc(t("runWoSpeichern"))+'</button>' : '')+(l.length ? '<div class="run-wos">'+l.map(function(w){ return '<div class="run-wo"><button type="button" class="run-wo-go" data-runwostart="'+esc(w.id)+'">'+ICON_PLAY+'<b>'+esc(runWoName(w))+'</b></button><button type="button" class="run-wo-weg" data-wodel="'+esc(w.id)+'" aria-label="'+esc(t("del"))+'">&times;</button></div>'; }).join("")+'</div>' : '');
  }
  function html(){
    var h;
    if(!radIstIv(typ)) h = '<h3>'+esc(t("rad_"+typ))+'</h3><div class="pa-chips la-wahl">'+chip('data-wahl="min"', v.art === "min", t("ivZeitW"))+chip('data-wahl="km"', v.art === "km", t("ivStreckeW"))+'</div>'+
      (v.art === "min" ? zeile("min", t("ivZeitW"), v.min+" min") : zeile("km", t("ivStreckeW"), runZielText(v.km, true)))+'<p class="la-h">'+esc(t("radLocker"))+'</p>'+(typ === "lang" ? merkliste() : '');
    else h = infoKopf(t("rad_"+typ), t("radInfo"))+'<div class="pa-chips">'+RAD_VORLAGEN[typ][radNiveau()].map(function(q, i){ return chip('data-vl="'+i+'"', v.n === q[0] && v.wert === q[1] && v.bl === (q[3] || 1), radIvName(radAusVorlage(q))); }).join("")+'</div>'+
      (v.bl > 1 ? zeile("bl", t("radBloecke"), String(v.bl)) : '')+zeile("n", t("ivAnzahl"), String(v.n))+zeile("wert", t("ivJe"), zeit(v.wert))+zeile("pWert", t("radPauseL"), zeit(v.pWert))+(v.bl > 1 ? zeile("blP", t("radBlockPause"), zeit(v.blP)) : '')+
      zeile("ein", t("radEin"), zeit(v.ein))+zeile("aus", t("radAus"), zeit(v.aus))+
      '<p class="la-h">'+esc(t("radG_"+typ, { g:radGefuehl(typ) }))+'</p><p class="la-h la-vor">'+esc(radIvText(v))+'</p><p class="la-h">'+esc(t("radVerkehr"))+'</p>';
    return h+'<button type="button" class="btn btn-primary" data-ok>'+esc(t("ivOk"))+'</button>';
  }
  function schritt(k, r){
    function in_(x, lo, hi, st){ return clamp(Math.round((x + r*st)/st)*st, lo, hi); }
    function wz(x, lo){ return in_(x, lo, 3600, x + r*15 > 120 ? (x + r*30 > 600 ? 60 : 30) : 15); }
    if(k === "n") v.n = in_(v.n, 1, 30, 1); else if(k === "bl") v.bl = in_(v.bl, 2, 4, 1); else if(k === "min") v.min = in_(v.min, 5, 480, v.min + r*5 > 120 ? 15 : 5);
    else if(k === "km") v.km = in_(v.km, 5, 200, 5);
    else if(k === "wert") v.wert = wz(v.wert, 15); else if(k === "pWert") v.pWert = clamp(wz(v.pWert, 15), 15, 1800); else if(k === "blP") v.blP = clamp(wz(v.blP, 60), 60, 1800);
    else if(k === "ein") v.ein = wz(v.ein, 0); else if(k === "aus") v.aus = wz(v.aus, 0);
  }
  laufSheet(t("rtVorgabe"), '<div class="la-inhalt"></div>', function(root, zu){
    var box = root.querySelector(".la-inhalt"), offen = false;
    function zeichnen(){
      var sh = root.querySelector(".confirm-sheet"), y = sh.scrollTop, d = box.querySelector(".ik"); if(d) offen = d.open;
      box.innerHTML = html(); d = box.querySelector(".ik"); if(d) d.open = offen; sh.scrollTop = y;
      box.querySelectorAll("[data-plus],[data-minus]").forEach(function(b){ b.addEventListener("click", function(){ var k = b.getAttribute("data-plus"), r = k ? 1 : -1; k = k || b.getAttribute("data-minus"); schritt(k, r); zeichnen(); var n = box.querySelector('[data-'+(r > 0 ? 'plus' : 'minus')+'="'+k+'"]'); if(n) n.focus({ preventScroll:true }); }); });
      box.querySelectorAll("[data-wahl]").forEach(function(b){ b.addEventListener("click", function(){ v.art = b.getAttribute("data-wahl"); zeichnen(); }); });
      box.querySelectorAll("[data-vl]").forEach(function(b){ b.addEventListener("click", function(){ v = radAusVorlage(RAD_VORLAGEN[typ][radNiveau()][+b.getAttribute("data-vl")]); zeichnen(); }); });
      var ws = box.querySelector("[data-wosp]"); if(ws) ws.addEventListener("click", function(){ var z = runZielEinst(), alt = z.km; z.km = v.km; z.pace = 0; var w = runWoSpeichern(); z.km = alt; save(); if(w) showToast(t("runWoGespeichert", { n:runWoName(w) })); zeichnen(); });
      box.querySelectorAll("[data-wodel]").forEach(function(b){ b.addEventListener("click", function(){ state.db.settings.runWorkouts = runWorkouts().filter(function(w){ return w.id !== b.getAttribute("data-wodel"); }); save(); zeichnen(); }); });
      box.querySelectorAll("[data-runwostart]").forEach(function(b){ b.addEventListener("click", function(){ var w = runWoFind(b.getAttribute("data-runwostart")); if(!w) return; zu(false); runGeplant = { name:runWoName(w), km:w.km, pace:0, rad:true, t:Date.now(), eigen:1 }; runStart(); }); });
      box.querySelector("[data-ok]").addEventListener("click", function(){ radVorgabeSetzen(typ, radIstIv(typ) ? radSauber(typ, v) : v); zu(true); });
    }
    zeichnen();
  });
}

/* ---------- Auswertung: nur Beschreibung, keine Wertung ---------- */
function radSatz(x){
  var n = (x.ab || []).filter(function(q){ return q.a === "iv" && !q.sk && !q.teil; }).length;
  return n ? { art:"ab", satz:t(n === 1 ? "radGefahren1" : "radGefahren", { n:n }), text:[t("radGefahrenT")] } : null;
}
/* Ø-Puls eines Abschnitts aus der 10-s-Reihe (mindestens 2 Werte), sonst 0 */
function radAbPuls(x, q){
  var l = (x.hr && Array.isArray(x.hr.serie) ? x.hr.serie : []).filter(function(w){ return w[0] >= q.b && w[0] < q.b + q.t; }).map(function(w){ return w[1]; });
  return l.length > 1 ? Math.round(runMittel(l)) : 0;
}
function radAbKarte(x){
  var l = (x.ab || []).filter(function(q){ return q.a === "iv"; });
  if(!l.length) return "";
  return '<div class="card ab-karte"><b>'+esc(t(radIstIv(x.typ) ? "rad_"+x.typ : "rad_intervall"))+'</b><small>'+esc(t("ivSoll", { z:ivStrecke("s", l[0].s || Math.round(l[0].t)) }))+'</small>'+l.map(function(q, i){
    var ende = q.sk ? t("ivSk") : q.teil ? t("ivTeil") : "", p = radAbPuls(x, q);
    return '<div class="ab-li"><small>'+(i + 1)+'</small><span>'+esc(t("ivCaKurz")+" "+q.d+" m"+(ende ? " · "+ende : ""))+'</span><span>'+esc(fmtUhr(Math.round(q.t)*1000))+'</span><b>'+esc(p ? "Ø "+p+" bpm" : "–")+'</b></div>'; }).join("")+'</div>';
}
/* Fortschritt: rad_fahrten, rad_best, rad_puls (Aufbau wie die Läufer-Kacheln) */
function radFahrten(){ return (state.db.settings.runs || []).filter(function(x){ return runIstRad(x) && x.dist > 0 && x.dur > 0; }).sort(function(a, b){ return a.at - b.at; }); }
function radAuswFahrten(){
  var l = radFahrten();
  if(!l.length) return "";
  var m = l.filter(function(x){ return x.at >= Date.now() - 28*86400000; }), jetzt = runMontag(Date.now()), vals = [], labels = [], i;
  function summe(a, f){ return a.reduce(function(s, x){ return s + (f(x) || 0); }, 0); }
  var mitHm = m.filter(function(x){ return x.hm != null; });
  for(i = 11; i >= 0; i--){
    var mo = runWocheVor(jetzt, -i), d = new Date(mo);
    vals.push(Math.round(summe(l.filter(function(x){ return runMontag(x.at) === mo; }), function(x){ return x.dur/60000; }))); labels.push(d.getDate()+"."+(d.getMonth()+1)+".");
  }
  var chips = [[String(m.length), t("radKFahrten")], [runKm(summe(m, function(x){ return x.dist; }))+" km", t("radK4")], [mitHm.length ? Math.round(summe(mitHm, function(x){ return x.hm; })).toLocaleString(runAuswLang())+" m" : "–", t("runElev")]];
  return runAuswKarte(t("radFTitel"), '<div class="chips-stat">'+chips.map(function(c){ return '<span><b>'+esc(c[0])+'</b><small>'+esc(c[1])+'</small></span>'; }).join("")+'</div>'+
    '<div class="sk-unter titel">'+esc(t("runRegMinuten"))+'</div>'+statBalken(vals, labels, String, bereichDaten("run")[3]), t("radFHint"));
}
function radAuswBest(){
  var l = radFahrten(), rows = [];
  if(!l.length) return "";
  function best(f){ var b = null; l.forEach(function(x){ if(f(x) > 0 && (!b || f(x) > f(b))) b = x; }); return b; }
  var a = best(function(x){ return x.dist; }), z = best(function(x){ return x.dur; }), h = best(function(x){ return x.hm; });
  if(a) rows.push(runAuswZeile(esc(t("radBStrecke")), esc(runKm(a.dist)+" km"), esc(runAuswDatum(a.at))));
  if(z) rows.push(runAuswZeile(esc(t("radBZeit")), esc(fmtUhr(z.dur)), esc(runAuswDatum(z.at))));
  if(h) rows.push(runAuswZeile(esc(t("radBHm")), esc(h.hm+" m"), esc(runAuswDatum(h.at))));
  return runAuswKarte(t("radBTitel"), '<div class="rekorde">'+rows.join("")+'</div>');
}
function radAuswPuls(){
  if(!runHrMax()) return "";
  var von = Date.now() - 28*86400000, sek = [0, 0, 0, 0, 0], hfmax = Math.round(runHrMax());
  radFahrten().forEach(function(x){ var z = x.at >= von ? runHrZonen(x.hr) : null; if(z) z.forEach(function(s, i){ if(i < 5) sek[i] += +s || 0; }); });
  var summe = sek.reduce(function(a, b){ return a + b; }, 0);
  if(!(summe > 0)) return "";
  return runAuswKarte(t("radPTitel"), '<div class="sk-unter" style="margin-top:0">'+esc(runHrEigen() ? runHrQuelle() : t("runPuMax", { n:hfmax }))+'</div><div class="sk-unter titel">'+esc(t("runPuDaten"))+'</div>'+RUN_ZONEN.map(function(z, i){
    var p = Math.round(100*sek[i]/summe);
    return '<div class="who-zeile"><span>'+esc("Z"+(i + 1)+" "+t(z[2])+" · "+Math.round(hfmax*z[0]/100)+"–"+Math.round(hfmax*z[1]/100))+'</span><b>'+p+' %</b><i class="who-bar"><u style="width:'+p+'%"></u></i></div>'; }).join(""), t("runPuHint"));
}

/* ============ Setups: Lauf- und Fahrtarten mit ihren Werten als Favorit und im Trainingsplan (Kevin, 2026-12) ============
   settings.laufSetups = [{ id, rad, typ, v }]: die Werte sind eine Kopie – wer danach bei Run oder Bike etwas anderes einstellt, ändert kein Setup.
   Schlüssel überall: „ls:ID“ (Favoriten, Einträge eines Trainingsplans). Gleiche Werte = dasselbe Setup. */
function laufSetups(){ var s = state.db.settings; if(!Array.isArray(s.laufSetups)) s.laufSetups = []; return s.laufSetups; }
function laufSetupFinde(ref){
  var id = String(ref || "").replace(/^ls:/, "");
  return laufSetups().filter(function(x){ return x && x.id === id && (x.rad ? RAD_TYPEN : RUN_TYPEN).indexOf(x.typ) > -1; })[0] || null;
}
/* „run“, „rad“ oder „“: welche Art Aufzeichnung ein Eintrag eines Trainingsplans ist */
function progLaufArt(ref){
  if(ref === "run" || ref === "rad") return ref;
  var x = /^ls:/.test(ref) ? laufSetupFinde(ref) : null;
  return x ? (x.rad ? "rad" : "run") : "";
}
/* fn mit den Werten des Setups statt der eingestellten (danach ist alles wie vorher) */
function laufSetupMit(x, fn){
  var s = state.db.settings, felder = ["runTyp", "radTyp", "runVorgabe", "radVorgabe", "runIv"], alt = {};
  felder.forEach(function(k){ alt[k] = s[k]; });
  try{
    laufSetupSetzen(x);
    return fn();
  } finally { felder.forEach(function(k){ if(alt[k] === undefined) delete s[k]; else s[k] = alt[k]; }); }
}
function laufSetupSetzen(x){   // ohne Speichern
  var s = state.db.settings, v = JSON.parse(JSON.stringify(x.v || {})), k = x.rad ? "radVorgabe" : "runVorgabe", w = {};
  s[x.rad ? "radTyp" : "runTyp"] = x.typ;
  w[x.typ] = v;
  s[k] = Object.assign({}, s[k] || {}, w);
  if(!x.rad){
    var e = runIvEinst();
    s.runIv = { an:x.typ === "gehen" && v.art === "gehlauf", lauf:clamp(Math.round(+v.lauf) || e.lauf, 10, 900), geh:clamp(Math.round(+v.geh) || e.geh, 10, 900) };
  }
}
/* Die gerade eingestellten Werte einer Art, ohne das, was nicht gilt (Zeitziel: keine Strecke und umgekehrt) */
function laufSetupJetzt(rad, typ){
  var v = JSON.parse(JSON.stringify(rad ? radVorgabe(typ) : runVorgabe(typ)));
  if(typ === "locker" || typ === "lang") v = v.art === "km" ? { art:"km", km:v.km } : { art:"min", min:v.min };
  else if(typ === "gehen"){ var e = runIvEinst(); v = v.art === "gehlauf" ? { art:"gehlauf", lauf:e.lauf, geh:e.geh } : { art:"gehen", min:v.min }; }
  return { rad:!!rad, typ:typ, v:v };
}
/* Aus einer Datei: durch dieselben Grenzen wie von Hand eingestellt; null, wenn es die Art nicht gibt */
function laufSetupSauber(o){
  if(!o || typeof o !== "object" || (o.rad ? RAD_TYPEN : RUN_TYPEN).indexOf(o.typ) < 0) return null;
  var x = { rad:!!o.rad, typ:o.typ, v:o.v && typeof o.v === "object" && !Array.isArray(o.v) ? o.v : {} };
  return laufSetupMit(x, function(){ return laufSetupJetzt(x.rad, x.typ); });
}
function laufSetupGleich(a, b){ return !!a.rad === !!b.rad && a.typ === b.typ && JSON.stringify(a.v) === JSON.stringify(b.v); }
function laufSetupDa(x){ return laufSetups().filter(function(q){ return q && laufSetupGleich(q, x); })[0] || null; }
function laufSetupHolen(x){   // vorhandenes oder neues
  var da = laufSetupDa(x);
  if(!da){ da = { id:uid(), rad:!!x.rad, typ:x.typ, v:JSON.parse(JSON.stringify(x.v)) }; laufSetups().push(da); }
  return da;
}
/* Setups, die weder Favorit sind noch in einem Trainingsplan stehen, fallen weg */
function laufSetupAufraeumen(){
  var s = state.db.settings, ok = {};
  (s.favs || []).forEach(function(k){ ok[k] = 1; });
  (Array.isArray(s.programme) ? s.programme : []).forEach(function(p){ ((p && p.items) || []).forEach(function(r){ ok[r] = 1; }); });
  s.laufSetups = laufSetups().filter(function(x){ return x && ok["ls:"+x.id]; });
}
function laufSetupText(x){ return laufSetupMit(x, function(){ return x.typ === "frei" ? t(x.rad ? "rads_frei" : "rts_frei") : x.rad ? radVorgabeText(x.typ) : runVorgabeText(x.typ); }); }
function laufSetupName(x){ return t((x.rad ? "rad_" : "rt_")+x.typ); }
/* Als eingestellte Art übernehmen (danach steht sie unter Run bzw. Bike startbereit) */
function laufSetupAnwenden(x){
  laufSetupSetzen(x);
  runBereich(x.rad);
  runGeplant = null;
  save();
}
function laufSetupOeffnen(ref){
  var x = laufSetupFinde(ref);
  if(!x) return;
  if(!run && !runVor){
    laufSetupAnwenden(x);
    var u = state.db.settings.favUsed || (state.db.settings.favUsed = {}); u["ls:"+x.id] = Date.now(); save();
  }
  go(x.rad ? "#bike" : "#run");
}
/* Für die Uhr: Art mit Feldern und Werten, dazu die Werte flach wie in Daten.werte (Zeit, Strecke, Intervalle) */
function laufSetupUhr(x){
  var a = laufSetupMit(x, function(){ return uhrLaufArt(x.rad, x.typ); }), w = {};
  a.f.forEach(function(f){
    if(f.w && !a.f.some(function(g){ return g.k === f.w[0] && g.v === f.w[1]; })) return;
    w[f.k] = f.v;
    if(f.f !== "wahl") w[f.k+"_f"] = f.f;
  });
  return { rad:x.rad ? 1 : 0, typ:x.typ, n:a.n, u:a.u, f:a.f, w:w };
}
/* Zeile im Fenster „Laufart“ / „Fahrtart“: Name, Werte und Stern */
function laufArtZeile(rad, k, akt){
  var x = laufSetupJetzt(rad, k), da = laufSetupDa(x), an = !!da && isFav("ls:"+da.id), vt = k === "frei" ? "" : laufSetupText(x);
  return '<div class="la-r"><button type="button" class="la-o'+(k === akt ? ' an' : '')+'" data-typ="'+k+'" aria-pressed="'+(k === akt)+'"><b>'+esc(t((rad ? "rad_" : "rt_")+k))+'</b><small>'+esc(t((rad ? "rads_" : "rts_")+k))+(vt ? '<br>'+esc(vt) : '')+'</small></button>'+
    '<button type="button" class="la-stern fav-btn'+(an ? ' on' : '')+'" data-lafav="'+k+'" aria-pressed="'+an+'" aria-label="'+esc(t("favorite")+": "+t((rad ? "rad_" : "rt_")+k))+'">'+(an ? "\u2605" : "\u2606")+'</button></div>';
}
function laufArtSterne(root, rad){
  root.querySelectorAll("[data-lafav]").forEach(function(b){ b.addEventListener("click", function(){
    var q = laufSetupHolen(laufSetupJetzt(rad, b.getAttribute("data-lafav"))), an = !isFav("ls:"+q.id);
    toggleFav("ls:"+q.id);
    b.classList.toggle("on", an); b.setAttribute("aria-pressed", an); b.textContent = an ? "\u2605" : "\u2606";
  }); });
}
