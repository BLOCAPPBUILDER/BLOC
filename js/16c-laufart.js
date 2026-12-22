"use strict";
/* ============ Run Schritt 1 und 2: Maximalpuls, Laufart, Intervalle (2026-11-29) ============
   Laufart: settings.runTyp (frei | locker | lang | tempo | intervall | gehen) und settings.runVorgabe (je Laufart). Der Lauf merkt x.typ; Läufe ohne Feld gelten als Frei.
   Geh-Lauf bleibt settings.runIv / x.iv (Lauf- und Gehzeiten im Wechsel). Intervalle nach Strecke oder Zeit stehen am Lauf als x.ab:
     [{ a:"ein"|"iv"|"pause"|"aus", m:Soll (m) oder s:Soll (s), p:Zielpace (s/km), g:"trab"|"geh", d:Ist (m), t:Ist (s), b:Beginn (s ohne Pausen), acc:Ø Genauigkeit (m),
        ng:Anteil ungenauer Punkte (0–1), gap:größte Lücke (s), sk:1 übersprungen, teil:1 nicht zu Ende gelaufen }].
   Werte aus der Fachprüfung vom 2026-11-29; fast alle sind Praxisfestlegungen von BLOC und so benannt. */

/* ---------- Maximalpuls ---------- */
var HF_MIN = 120, HF_MAX = 220, HF_WEIT = 25;
function runHrEigen(){ var v = +((state.db.settings.koerper || {}).hfmax) || 0; return v >= HF_MIN && v <= HF_MAX ? v : 0; }
function runHrFormel(){ var kd = koerperDaten(), alter = kd ? kd.alter : 0; return alter >= 14 && alter <= 100 ? Math.round(208 - 0.7*alter) : 0; }   // ganze Schläge: Zonen, Coach und Anzeige rechnen mit demselben Wert (Test 20, H)
function runHrQuelle(){ return runHrEigen() ? t("hfEigen", { n:runHrEigen() }) : runHrFormel() ? t("hfGeschaetzt", { n:Math.round(runHrFormel()) }) : ""; }
/* Höchster gehaltener Puls eines Laufs: größtes Minimum dreier aufeinanderfolgender 10-s-Mittel (30 s) nach Minute 5; 0 bei Zweifel (Praxisregel gegen Ausreißer) */
function hfKandidat(x){
  var hr = x && x.hr, s = hr && hr.serie, best = 0, i, k;
  if(!runIstLauf(x) || !Array.isArray(s) || s.length < 60 || !hr.h || !Array.isArray(hr.h.s)) return 0;
  for(i = 2; i < s.length; i++){
    var w = [s[i-2], s[i-1], s[i]], v = w.map(function(q){ return q[1]; });
    if(w[0][0] < 300 || w[1][0] - w[0][0] !== 10 || w[2][0] - w[1][0] !== 10) continue;
    var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), ruhig = hi - lo <= 12;
    for(k = i; ruhig && k > 0 && s[k-1][0] >= w[0][0] - 60; k--) if(Math.abs(s[k][1] - s[k-1][1]) > 20) ruhig = false;
    if(ruhig && lo > best) best = lo;
  }
  if(best < HF_MIN || best > HF_MAX || Math.max(hr.max, hr.h.a + hr.h.s.length - 1) > best + 15) return 0;   // hr.h reicht bis zum höchsten Einzelwert
  var sek = 0; hr.h.s.forEach(function(n, j){ if(hr.h.a + j >= best - 3) sek += n; });
  if(sek < 30) return 0;
  var n = s.filter(function(q){ return q[0] >= 300; }).map(function(q){ return q[1]; }), m = runMittel(n);
  if(best >= 150 && best <= 195 && Math.sqrt(runMittel(n.map(function(v){ return (v - m)*(v - m); }))) < 3) return 0;   // fast unveränderter Wert: Vorsicht, nicht belegt
  return best;
}
/* Vorschlag aus einem Lauf (bpm) oder 0: bis 10 über dem bisherigen Wert genügt ein Lauf, bis 20 braucht es einen zweiten aus 60 Tagen.
   Ohne Vergleichswert (kein Maximalpuls, kein Alter) kein Vorschlag (Test 20, B): auch ein lockerer Lauf hat einen höchsten Puls. Dann fragt hfKarte nach dem Alter. */
function hfVorschlag(x){
  var p = hfKandidat(x), r = runHrMax(), nein = +state.db.settings.hfNein || 0, z = 0;
  if(!p || !r) return 0;
  function zweiter(){
    (state.db.settings.runs || []).forEach(function(o){ if(o && o.id !== x.id && Math.abs(o.at - x.at) <= 60*86400000){ var k = hfKandidat(o); if(k >= p - 5) z = Math.max(z, Math.min(k, p)); } });
    return z;
  }
  var v = p <= r + 2 || p > r + 20 ? 0 : p <= r + 10 ? p : zweiter();
  return v && v > nein && v > r + 2 ? Math.round(v) : 0;
}
function hfKarte(x){
  var v = hfVorschlag(x);
  if(!runHrMax() && hfKandidat(x)) return '<div class="card mh-angebot" id="hf-karte">'+infoKopf(t("hfAlterFrage"), t("hfAlterInfo"))+'<button type="button" class="btn btn-secondary" data-koerper>'+esc(t("runPuAlter"))+'</button></div>';
  return v ? '<div class="card mh-angebot" id="hf-karte">'+infoKopf(t("hfFrage", { n:v }), t("hfInfo"))+'<div class="btn-row"><button type="button" class="btn btn-secondary" data-hfnein="'+v+'">'+esc(t("hfNein"))+'</button><button type="button" class="btn btn-primary" data-hfja="'+v+'">'+esc(t("hfJa"))+'</button></div></div>' : "";
}
function hfBinden(x){
  var ja = app.querySelector("[data-hfja]"), nein = app.querySelector("[data-hfnein]"), s = state.db.settings;
  if(ja) ja.addEventListener("click", function(){ s.koerper = s.koerper || {}; s.koerper.hfmax = +ja.getAttribute("data-hfja"); save(); showToast(t("hfGesetzt", { n:s.koerper.hfmax })); renderRunDetail(x.id); });
  if(nein) nein.addEventListener("click", function(){ s.hfNein = +nein.getAttribute("data-hfnein"); save(); app.querySelector("#hf-karte").remove(); });
}

/* ---------- Laufart und Vorgabe ---------- */
var RUN_TYPEN = ["frei", "locker", "lang", "tempo", "intervall", "gehen"];
/* Vorlagen je Niveau (Praxisfestlegung): [Anzahl, "m"|"s", Wert, Pause s, Gang, Einlaufen s, Auslaufen s]; Zielpace bleibt leer */
var IV_VORLAGEN = {
  einsteiger:[[6, "s", 60, 120, "geh", 600, 300], [5, "s", 120, 120, "geh", 600, 300], [4, "m", 400, 120, "geh", 600, 300]],
  fortgeschritten:[[6, "m", 400, 90, "trab", 600, 600], [5, "s", 180, 120, "trab", 600, 600], [4, "m", 800, 120, "trab", 600, 600]],
  erfahren:[[6, "m", 800, 120, "trab", 900, 600], [5, "m", 1000, 120, "trab", 900, 600], [4, "s", 300, 150, "trab", 900, 600]]
};
function ivAusVorlage(v){ return { n:v[0], art:v[1], wert:v[2], pace:0, pArt:"s", pWert:v[3], gang:v[4], eArt:"s", ein:v[5], aArt:"s", aus:v[6] }; }
function ivSauber(o){
  var d = ivAusVorlage((IV_VORLAGEN[trainerNiveau()] || IV_VORLAGEN.einsteiger)[0]);
  if(!o || typeof o !== "object") return d;
  function z(v, lo, hi, st){ v = Math.round(+v); return v >= lo && v <= hi ? v : st; }
  var art = o.art === "m" ? "m" : "s", p = o.pArt === "m" ? "m" : "s", e = o.eArt === "m" ? "m" : "s", a = o.aArt === "m" ? "m" : "s";
  return { n:z(o.n, 1, 30, d.n), art:art, wert:z(o.wert, art === "m" ? 100 : 15, art === "m" ? 10000 : 3600, art === "m" ? 400 : 60), pace:z(o.pace, 0, 900, 0), pArt:p, pWert:z(o.pWert, p === "m" ? 50 : 10, p === "m" ? 2000 : 900, p === "m" ? 200 : 120),
    gang:o.gang === "geh" ? "geh" : "trab", eArt:e, ein:z(o.ein, 0, e === "m" ? 10000 : 3600, 0), aArt:a, aus:z(o.aus, 0, a === "m" ? 10000 : 3600, 0) };
}
function runTyp(){
  var s = state.db.settings;
  if(RUN_TYPEN.indexOf(s.runTyp) > -1) return s.runTyp;
  if(runIvEinst().an) return "gehen";   // vor dem Update eingestellt: Geh-Lauf bzw. eigener Lauf bleiben
  var z = runZielEinst(); return z.km > 0 ? (z.pace > 0 ? "tempo" : "lang") : "frei";
}
function runVorgabe(typ){
  var v = (state.db.settings.runVorgabe || {})[typ] || {}, z = runZielEinst();
  if(typ === "locker") return { art:v.art === "km" ? "km" : "min", min:clamp(Math.round(+v.min) || 30, 5, 300), km:clamp(+v.km || 5, 1, RUN_MARATHON) };
  if(typ === "lang") return { art:v.art === "min" ? "min" : "km", min:clamp(Math.round(+v.min) || 60, 10, 360), km:clamp(+v.km || (z.km > 0 ? z.km : 10), 1, RUN_MARATHON) };
  if(typ === "tempo") return { pace:clamp(Math.round(v.pace != null ? +v.pace : z.pace) || 330, 180, 900) };   // nur das Tempo, keine Strecke (Kevin 2026-12)
  if(typ === "intervall") return ivSauber(v);
  if(typ === "gehen") return { art:runIvEinst().an ? "gehlauf" : v.art === "gehlauf" ? "gehlauf" : "gehen", min:clamp(Math.round(+v.min) || 30, 5, 300) };
  return {};
}
function runVorgabeSetzen(typ, v){ var s = state.db.settings; s.runTyp = typ; (s.runVorgabe || (s.runVorgabe = {}))[typ] = v; if(typ === "gehen"){ var e = runIvEinst(); s.runIv = { an:v.art === "gehlauf", lauf:e.lauf, geh:e.geh }; } save(); }
function runTypSetzen(typ){
  var s = state.db.settings, e = runIvEinst(), vor = runVorgabe(typ);
  s.runTyp = typ; s.runIv = { an:typ === "gehen" && vor.art === "gehlauf", lauf:e.lauf, geh:e.geh }; save();
}
function ivStrecke(art, w){ return art === "m" ? (w >= 1000 && w % 100 === 0 ? (w/1000).toString().replace(".", currentLang() === "en" ? "." : ",")+" km" : w+" m") : (w >= 60 && w % 60 === 0 ? w/60+" min" : fmtUhr(w*1000)); }
function ivGesamt(v){   // geschätzte Strecke in m (ohne Pace: 6:00 je km; Pause und Ein-/Auslaufen 7:00, Gehen 11:00)
  var p = v.pace || 360, q = v.gang === "geh" ? 660 : 420;
  function m(art, w, pace){ return art === "m" ? w : w/pace*1000; }
  return v.n*m(v.art, v.wert, p) + Math.max(0, v.n - 1)*m(v.pArt, v.pWert, q) + m(v.eArt, v.ein, 420) + m(v.aArt, v.aus, 420);
}
function ivText(v){ return v.n+" × "+ivStrecke(v.art, v.wert)+(v.pace ? " · "+fmtUhr(v.pace*1000) : "")+" · "+t("ivPauseKurz", { z:v.pArt === "s" ? fmtUhr(v.pWert*1000) : ivStrecke("m", v.pWert) })+" · "+t("ivCa", { km:(ivGesamt(v)/1000).toFixed(1).replace(".", currentLang() === "en" ? "." : ",") }); }
function runVorgabeText(typ){
  var v = runVorgabe(typ);
  if(typ === "intervall") return ivText(v);
  if(typ === "gehen"){ var e = runIvEinst(); return v.art === "gehlauf" ? t("rtGehLauf")+" · "+fmtUhr(e.lauf*1000)+" / "+fmtUhr(e.geh*1000) : t("rtNurGehen")+" · "+v.min+" min"; }
  if(typ === "tempo") return fmtUhr(v.pace*1000)+" /km";
  return v.art === "min" ? v.min+" min" : runZielText(v.km || 0);
}
/* Beim Start ohne Kalendertermin: aus Laufart und Vorgabe wird das Ziel des Laufs (wie bisher runGeplant). ziel.eigen = kein Termin */
function runZielAusTyp(){
  var typ = runTyp(), v = runVorgabe(typ);
  if(typ === "frei" || typ === "intervall" || (typ === "gehen" && v.art === "gehlauf")) return null;
  if(typ === "gehen") return { name:"", km:0, min:v.min, gehen:true, t:Date.now(), eigen:1 };
  if(typ === "tempo") return { name:"", km:0, pace:v.pace, t:Date.now(), eigen:1 };
  return v.art === "min" ? { name:"", km:0, min:v.min, t:Date.now(), eigen:1 } : { name:"", km:v.km, pace:0, t:Date.now(), eigen:1 };
}
/* Laufart des startenden Laufs; ein Kalendertermin ohne eigene Laufart ist Frei mit Ziel bzw. Gehen */
function runTypStart(geplant, art){
  if(art === "rad") return geplant && !geplant.eigen ? (geplant.riv ? "intervall" : "frei") : radTyp();   // js/16d-rad.js
  if(geplant && !geplant.eigen) return RUN_TYPEN.indexOf(geplant.typ) > -1 ? geplant.typ : geplant.gehen ? "gehen" : "frei";
  return runTyp();
}

/* ---------- Dock und Fenster ---------- */
/* Symbole der Kacheln unten: Läufer, Rad, Vorgabe, Lautsprecher (Kevin 2026-12-22) */
var DOCK_ICO = { lauf:'<circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l3-6 3 2.5V22M6 12.5l3-3.5 4 1 3 3.5 3 .5M13 10l-2 5"/>', rad:'<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l3.5-7h5.5l3 7M9.5 9l5.5 7M8.5 6h3"/>' };
function runDockHTML(geplant){
  var typ = runTypStart(geplant, "lauf"), e = runAnsageEinst(), hf = runHrQuelle();
  function k(attr, a, b, an, ico){ return '<button type="button" class="run-kachel reihe'+(an ? ' an' : '')+'" '+attr+'>'+(ico ? '<em class="rk-i" aria-hidden="true">'+svgIcon(ico)+'</em>' : '')+'<span><small>'+esc(a)+'</small><b>'+esc(b)+'</b></span><i aria-hidden="true">&#8250;</i></button>'; }
  var vt = geplant && !geplant.eigen ? runZielZeile(geplant) : typ === "frei" ? "" : runVorgabeText(typ);
  return '<div class="run-kacheln reihen">'+k("data-runtyp", t("rtTitel"), t("rt_"+typ), false, DOCK_ICO.lauf)+(vt ? k("data-runvorgabe", t("rtVorgabe"), vt, false, RK_ICO.eigen) : "")+
    k('data-runkachel="ans" aria-expanded="'+!!runKlapp.ans+'"', t("rtPulsAns"), (hf ? t(runHrEigen() ? "rtZonenEigen" : "rtZonenGesch")+" · " : "")+(e.every ? t("runAlleKm", { n:e.every }) : t("runAus")), runKlapp.ans, RK_ICO.ans)+'</div>';
}
function laufSheet(titel, html, bind){
  var root = document.getElementById("overlayRoot");
  /* B-01 / U6: sichtbarer Ausgang ohne Zurück-Taste (iPhone) */
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet la-sheet" role="dialog" aria-label="'+esc(titel)+'"><button type="button" class="info-x sheet-x" data-sheetzu aria-label="'+esc(t("close"))+'">&times;</button>'+html+'</div></div>';
  function zu(neu){ root.innerHTML = ""; if(neu){ var y = window.scrollY; renderRun(); window.scrollTo(0, y); } }
  root.querySelector("[data-sheetzu]").addEventListener("click", function(){ zu(true); });
  root.querySelector(".confirm-overlay").addEventListener("click", function(ev){ if(ev.target.classList.contains("confirm-overlay")) zu(true); });
  bind(root, zu);
}
/* ⓘ der Lauf- und Fahrtarten: erst der Pulsbereich (leicht/moderat/intensiv in % des Maximalpulses wie im Wissensaustausch „Schwitzen und Puls“, [F43]), dann der Sprechtest; mit Maximalpuls auch in Schlägen */
function laufInfo(key){
  var hf = runHrMax();
  function z(lo, hi){ return (lo ? lo+"–" : t("rtInfoBis")+" ")+hi+" %"+(hf ? " ("+(lo ? Math.round(lo*hf/100)+"–" : t("rtInfoBis")+" ")+Math.round(hi*hf/100)+")" : ""); }
  return t(key, { g:z(57, 76), m:z(64, 76), h:z(77, 95) })+"\n\n"+(hf ? t(runHrEigen() ? "rtInfoEigen" : "rtInfoSch", { n:Math.round(hf) }) : t("rtInfoOhne"))+" "+t("rtInfoEnde");
}
function laufartSheet(){
  var akt = runTyp();
  laufSheet(t("rtTitel"), infoKopf(t("rtTitel"), laufInfo("rtInfo"))+RUN_TYPEN.map(function(k){ return laufArtZeile(false, k, akt); }).join(""), function(root, zu){
    laufArtSterne(root, false);
    root.querySelectorAll("[data-typ]").forEach(function(b){ b.addEventListener("click", function(){ var k = b.getAttribute("data-typ"); runGeplant = null; runTypSetzen(k); zu(true); if(k === "intervall" && !(state.db.settings.runVorgabe || {}).intervall) vorgabeSheet(); }); });
  });
}
function vorgabeSheet(){
  var typ = runTyp(), v = JSON.parse(JSON.stringify(runVorgabe(typ))), e = runIvEinst(), lauf = e.lauf, geh = e.geh;
  if(typ === "frei") return;
  function chip(attr, an, txt){ return '<button type="button" class="pa-chip'+(an ? ' an' : '')+'" '+attr+' aria-pressed="'+an+'">'+esc(txt)+'</button>'; }
  function zeile(k, name, wert){ return '<div class="la-z"><span>'+esc(name)+'</span><button type="button" data-minus="'+k+'" aria-label="'+esc(name)+' −">−</button><b>'+esc(wert)+'</b><button type="button" data-plus="'+k+'" aria-label="'+esc(name)+' +">+</button></div>'; }
  function wahl(k, l, akt){ return '<div class="pa-chips la-wahl">'+l.map(function(q){ return chip('data-wahl="'+k+":"+q[0]+'"', akt === q[0], q[1]); }).join("")+'</div>'; }
  var SZ = [["m", t("ivStreckeW")], ["s", t("ivZeitW")]];
  function html(){
    var h = "", hf = runHrMax();
    if(typ === "locker" || typ === "lang"){
      h = wahl("art", [["min", t("ivZeitW")], ["km", t("ivStreckeW")]], v.art)+(v.art === "min" ? zeile("min", t("ivZeitW"), v.min+" min") : zeile("km", t("ivStreckeW"), runZielText(v.km)));
      if(typ === "locker" && hf) h += '<p class="la-h">'+esc(t("rtLockerPuls", { n:Math.round(0.76*hf) }))+'</p>';
    } else if(typ === "tempo") h = zeile("pace", t("ivPace"), runPaceText(v.pace))+'<p class="la-h">'+esc(t("rtTempoHint"))+'</p>';
    else if(typ === "gehen") h = wahl("art", [["gehen", t("rtNurGehen")], ["gehlauf", t("rtGehLauf")]], v.art)+(v.art === "gehen" ? zeile("min", t("ivZeitW"), v.min+" min") : zeile("lauf", t("runIvLaufS"), fmtUhr(lauf*1000))+zeile("geh", t("runIvGehS"), fmtUhr(geh*1000)));
    else {
      var vl = (IV_VORLAGEN[trainerNiveau()] || IV_VORLAGEN.einsteiger), ei = state.db.settings.runIvVorlagen || [];
      h = '<div class="pa-chips">'+vl.map(function(q, i){ return chip('data-vl="'+i+'"', v.n === q[0] && v.art === q[1] && v.wert === q[2], q[0]+" × "+ivStrecke(q[1], q[2])); }).join("")+ei.map(function(q, i){ return '<span class="la-eigen">'+chip('data-ve="'+i+'"', JSON.stringify(q) === JSON.stringify(v), q.n+" × "+ivStrecke(q.art, q.wert)+(q.pace ? " · "+fmtUhr(q.pace*1000) : ""))+'<button type="button" data-vx="'+i+'" aria-label="'+esc(t("del"))+'">×</button></span>'; }).join("")+'</div>'+
        zeile("n", t("ivAnzahl"), String(v.n))+zeile("wert", t("ivJe"), ivStrecke(v.art, v.wert))+wahl("art", SZ, v.art)+zeile("pace", t("ivPace"), runPaceText(v.pace))+
        zeile("pWert", t("ivPause"), ivStrecke(v.pArt, v.pWert))+wahl("pArt", SZ, v.pArt)+wahl("gang", [["trab", t("ivTraben")], ["geh", t("ivGehen")]], v.gang)+
        zeile("ein", t("ivEin"), v.ein ? ivStrecke(v.eArt, v.ein) : t("runAus"))+(v.ein ? wahl("eArt", SZ, v.eArt) : "")+zeile("aus", t("ivAus"), v.aus ? ivStrecke(v.aArt, v.aus) : t("runAus"))+(v.aus ? wahl("aArt", SZ, v.aArt) : "")+
        '<p class="la-h la-vor">'+esc(ivText(v))+'</p><button type="button" class="ghost" data-vsp>'+esc(t("ivMerken"))+'</button>';
    }
    return (typ === "intervall" ? infoKopf(t("rt_intervall"), t("ivInfo")) : '<h3>'+esc(t("rt_"+typ))+'</h3>')+h+'<button type="button" class="btn btn-primary" data-ok>'+esc(t("ivOk"))+'</button>';
  }
  function runWoHTML(){ var l = runWorkouts().filter(function(w){ return !w.rad; }); return '<button type="button" class="ghost" data-wosp>'+esc(t("runWoSpeichern"))+'</button>'+(l.length ? '<div class="run-wos">'+l.map(function(w){ return '<div class="run-wo"><button type="button" class="run-wo-go" data-runwostart="'+esc(w.id)+'">'+ICON_PLAY+'<b>'+esc(runWoName(w))+'</b></button><button type="button" class="run-wo-weg" data-wodel="'+esc(w.id)+'" aria-label="'+esc(t("del"))+'">&times;</button></div>'; }).join("")+'</div>' : ''); }
  function schritt(k, r){
    function in_(x, lo, hi, st){ return clamp(Math.round((x + r*st)/st)*st, lo, hi); }
    function wz(art, x, lo0){ return art === "m" ? in_(x, lo0, 10000, x + r*100 > 2000 ? 500 : 100) : in_(x, lo0, 3600, x + r*15 > 120 ? (x + r*30 > 600 ? 60 : 30) : 15); }
    if(k === "n") v.n = in_(v.n, 1, 30, 1); else if(k === "min") v.min = in_(v.min, 5, 300, 5);
    else if(k === "km"){ var i = clamp(runReglerVonKm(v.km) + r, 1, 42); v.km = runZielVonRegler(i); }
    else if(k === "pace") v.pace = typ === "tempo" ? clamp(v.pace + r*5, 180, 900) : runPaceVonRegler(clamp(runPaceRegler(v.pace) ? runPaceRegler(v.pace) + r : r > 0 ? 35 : 0, 0, 85));
    else if(k === "lauf") lauf = in_(lauf, 10, 900, 10); else if(k === "geh") geh = in_(geh, 10, 900, 10);
    else if(k === "wert") v.wert = wz(v.art, v.wert, v.art === "m" ? 100 : 15); else if(k === "pWert") v.pWert = clamp(wz(v.pArt, v.pWert, v.pArt === "m" ? 100 : 15), 0, v.pArt === "m" ? 2000 : 900);
    else if(k === "ein") v.ein = wz(v.eArt, v.ein, 0); else if(k === "aus") v.aus = wz(v.aArt, v.aus, 0);
  }
  function merken(){ if(typ === "gehen") state.db.settings.runIv = { an:v.art === "gehlauf", lauf:lauf, geh:geh }; runVorgabeSetzen(typ, typ === "intervall" ? ivSauber(v) : v); }
  laufSheet(t("rtVorgabe"), '<div class="la-inhalt"></div>', function(root, zu){
    var box = root.querySelector(".la-inhalt"), offen = false;
    function zeichnen(){
      var sh = root.querySelector(".confirm-sheet"), y = sh.scrollTop, d = box.querySelector(".ik"); if(d) offen = d.open;
      box.innerHTML = html(); d = box.querySelector(".ik"); if(d) d.open = offen; sh.scrollTop = y;
      box.querySelectorAll("[data-plus],[data-minus]").forEach(function(b){ b.addEventListener("click", function(){ var k = b.getAttribute("data-plus"), r = k ? 1 : -1; k = k || b.getAttribute("data-minus"); schritt(k, r); zeichnen(); var n = box.querySelector('[data-'+(r > 0 ? 'plus' : 'minus')+'="'+k+'"]'); if(n) n.focus({ preventScroll:true }); }); });
      box.querySelectorAll("[data-wahl]").forEach(function(b){ b.addEventListener("click", function(){
        var q = b.getAttribute("data-wahl").split(":"), k = q[0], alt = v[k]; v[k] = q[1];
        if(alt !== q[1] && typ === "intervall"){ if(k === "art") v.wert = q[1] === "m" ? 400 : 120; if(k === "pArt") v.pWert = q[1] === "m" ? 200 : 120; if(k === "eArt") v.ein = q[1] === "m" ? 1000 : 600; if(k === "aArt") v.aus = q[1] === "m" ? 1000 : 600; }
        zeichnen(); }); });
      box.querySelectorAll("[data-vl]").forEach(function(b){ b.addEventListener("click", function(){ v = ivAusVorlage((IV_VORLAGEN[trainerNiveau()] || IV_VORLAGEN.einsteiger)[+b.getAttribute("data-vl")]); zeichnen(); }); });
      box.querySelectorAll("[data-ve]").forEach(function(b){ b.addEventListener("click", function(){ v = ivSauber(state.db.settings.runIvVorlagen[+b.getAttribute("data-ve")]); zeichnen(); }); });
      box.querySelectorAll("[data-vx]").forEach(function(b){ b.addEventListener("click", function(){ state.db.settings.runIvVorlagen.splice(+b.getAttribute("data-vx"), 1); save(); zeichnen(); }); });
      var sp = box.querySelector("[data-vsp]"); if(sp) sp.addEventListener("click", function(){ var s = state.db.settings, l = s.runIvVorlagen || (s.runIvVorlagen = []), j = JSON.stringify(ivSauber(v)); if(!l.some(function(q){ return JSON.stringify(q) === j; })) l.push(JSON.parse(j)); if(l.length > 12) l.shift(); save(); showToast(t("ivGemerkt")); zeichnen(); });
      var ws = box.querySelector("[data-wosp]"); if(ws) ws.addEventListener("click", function(){ var z = runZielEinst(); z.km = v.km; z.pace = v.pace; var w = runWoSpeichern(); if(w) showToast(t("runWoGespeichert", { n:runWoName(w) })); zeichnen(); });
      box.querySelectorAll("[data-wodel]").forEach(function(b){ b.addEventListener("click", function(){ state.db.settings.runWorkouts = runWorkouts().filter(function(w){ return w.id !== b.getAttribute("data-wodel"); }); save(); zeichnen(); }); });
      box.querySelectorAll("[data-runwostart]").forEach(function(b){ b.addEventListener("click", function(){ var w = runWoFind(b.getAttribute("data-runwostart")); if(!w) return; zu(false); runGeplant = { name:runWoName(w), km:w.km, pace:w.pace || 0, t:Date.now(), eigen:1 }; runStart(); }); });
      box.querySelector("[data-ok]").addEventListener("click", function(){ merken(); zu(true); });
    }
    zeichnen();
  });
}
function laufartBinden(){
  var a = app.querySelector("[data-runtyp]"), b = app.querySelector("[data-runvorgabe]");
  var rad = runArt() === "rad";
  if(a) a.addEventListener("click", rad ? radTypSheet : laufartSheet);
  if(b) b.addEventListener("click", function(){ if(runGeplant && !runGeplant.eigen) return; (rad ? radVorgabeSheet : vorgabeSheet)(); });
}

/* ---------- Intervall-Motor ----------
   r.ab = { plan:[Abschnitte], i, d0, t0, st:Messgüte, log:[fertige], sperre }. Wechsel nach Strecke über die gemessene Distanz, nach Zeit über die Laufzeit ohne Pausen,
   beide zwischen zwei Messungen anteilig gerechnet. Nach dem letzten Abschnitt läuft der Lauf frei weiter. */
function abPlan(v){
  var l = [], i;
  function z(a, art, w, mehr){ var o = { a:a }; o[art] = w; for(var k in mehr || {}) o[k] = mehr[k]; return o; }
  if(v.ein > 0) l.push(z("ein", v.eArt, v.ein));
  for(i = 1; i <= v.n; i++){
    l.push(z("iv", v.art, v.wert, v.pace ? { n:i, p:v.pace } : { n:i }));
    if(i < v.n) l.push(z("pause", v.pArt, v.pWert, { g:v.gang }));
  }
  if(v.aus > 0) l.push(z("aus", v.aArt, v.aus));
  return l;
}
function abNeu(v){ return { plan:abPlan(v), n:v.n, i:0, d0:0, t0:0, st:abGuete(), log:[], sperre:0 }; }
function abGuete(){ return { n:0, s:0, u:0, ts:0, gap:0 }; }
function abAkt(r){ return r && r.ab ? r.ab.plan[r.ab.i] || null : null; }
function abFix(r, acc, ts){   // jede Messung zählt für die Güte des Abschnitts
  if(!abAkt(r) || r.pauseAb) return;
  var g = r.ab.st; g.n++; g.s += acc; if(acc > 20) g.u++;
  if(g.ts) g.gap = Math.max(g.gap, (ts - g.ts)/1000);
  g.ts = ts;
}
function abZu(r, d, tms, mehr){
  var b = r.ab, c = b.plan[b.i], g = b.st, o = { a:c.a, d:Math.round(d - b.d0), t:Math.round((tms - b.t0)/100)/10, b:Math.round(b.t0/1000), acc:g.n ? Math.round(g.s/g.n*10)/10 : 0, ng:g.n ? Math.round(g.u/g.n*100)/100 : 1, gap:Math.round(g.gap) };
  ["m", "s", "p", "g"].forEach(function(k){ if(c[k] != null) o[k] = c[k]; });
  for(var k in mehr || {}) o[k] = mehr[k];
  b.log.push(o); b.i++; b.d0 = d; b.t0 = tms; var ts = g.ts; b.st = abGuete(); b.st.ts = ts; b.n100 = 0; b.t100 = 0; b.warn = 0;
}
/* von (d0, t0) nach (d1, t1): alle fälligen Wechsel */
function abPruefen(r, d0, t0, d1, t1){
  var c, n = 0;
  while((c = abAkt(r)) && n++ < 50){
    var b = r.ab, f, d, tm;
    if(c.m){ d = b.d0 + c.m; if(d1 < d) break; f = d1 > d0 ? clamp((d - d0)/(d1 - d0), 0, 1) : 1; tm = Math.max(b.t0, t0 + f*(t1 - t0)); }
    else { tm = b.t0 + c.s*1000; if(t1 < tm) break; f = t1 > t0 ? clamp((tm - t0)/(t1 - t0), 0, 1) : 1; d = Math.max(b.d0, d0 + f*(d1 - d0)); }
    abZu(r, d, tm);
    abMelden(r);
  }
}
function abMelden(r){
  if(r.nachtrag) return;   // Lauf der Uhr wird nachgerechnet: keine Töne
    // Ton, Vibration und Ansage beim Wechsel; stumm schaltet Ton und Ansage aus
  var c = abAkt(r);
  r.lastMove = Date.now();   // nach einer Gehpause im Stand nicht sofort in die Auto-Pause
  vibrate(c && c.a === "iv" ? [150, 80, 150] : 250);
  if(r.stumm) return;
  try{ phaseBeep(c && c.a === "iv" ? "work" : "rest"); }catch(e){}
  if(runAnsageEinst().every) runSag(abAnsage(r, c));
}
function abAnsage(r, c){ if(runIstRad(r)) return radAbAnsage(r, c); return !c ? tA("ivSagFertig") : c.a === "iv" ? tA("ivSagIv", { n:c.n, m:r.ab.n }) : c.a === "pause" ? tA(c.g === "geh" ? "ivSagGeh" : "ivSagTrab") : tA(c.a === "ein" ? "ivSagEin" : "ivSagAus"); }
function abWeiter(r){   // „Nächster Abschnitt“; ein Doppeltipp überspringt nur einen
  if(!abAkt(r) || Date.now() < r.ab.sperre) return false;
  r.ab.sperre = Date.now() + 1500;
  abZu(r, r.dist, Math.max(r.ab.t0, runZeit(r)), { sk:1 });
  abMelden(r); runAnzeige();
  return true;
}
function abTick(r){
  if(!abAkt(r) || r.pauseAb) return;
  abPruefen(r, r.dist, r.tZ, r.dist, runZeit(r));
  var c = abAkt(r); if(!c) return;
  var rest = c.s ? Math.ceil((r.ab.t0 + c.s*1000 - runZeit(r))/1000) : 0, m = c.m ? r.ab.d0 + c.m - r.dist : 0;
  if(c.s && rest <= 3 && rest > 0 && r.ab.warn !== rest){ r.ab.warn = rest; if(!r.stumm) try{ phaseBeep("tick"); }catch(e){} }
  if(c.m && c.m > 100 && m <= 50 && !r.ab.warn){ r.ab.warn = 1; if(!r.stumm) try{ phaseBeep("tick"); }catch(e){} }
}
/* Zielpace im Intervall: alle 100 m ab Beginn des Abschnitts; nie in Pause, Ein- und Auslaufen */
function abTeilHinweis(r, vor, nun){
  var c = abAkt(r), b = r.ab;
  if(!c || c.a !== "iv" || !c.p) return;
  while(r.dist - b.d0 >= ((b.n100 || 0) + 1)*100){
    var k = (b.n100 || 0) + 1, d = b.d0 + k*100, tc = r.dist > vor ? r.tZ + clamp((d - vor)/(r.dist - vor), 0, 1)*(nun - r.tZ) : nun, seg = (tc - (b.t100 || b.t0))/100;
    b.n100 = k; b.t100 = tc;
    if(k > 1 && !r.stumm && Math.round(seg - c.p) > RUN_TEIL_TOL) runTeilDong();
  }
}
function abEnde(r){   // beim Beenden: der angefangene Abschnitt gehört dazu
  if(!r.ab) return null;
  var tm = runZeit(r);
  if(abAkt(r) && (tm - r.ab.t0 > 5000 || r.dist - r.ab.d0 > 20)) abZu(r, r.dist, Math.max(tm, r.ab.t0), { teil:1 });
  return r.ab.log;
}
function abLiveHTML(ring){ return '<div class="ab-live'+(ring ? ' mit-ring' : '')+'" id="ab-live"><div class="ab-kopf" id="ab-kopf"></div><div class="ab-gross" id="ab-gross"></div><div class="ab-unter" id="ab-unter"></div><div class="ab-balken" id="ab-balken"></div><div class="ab-gps" id="ab-gps" hidden></div>'+(ring ? '' : '<button type="button" class="btn btn-secondary" data-abweiter>'+esc(t("ivWeiter"))+'</button>')+'</div>'; }   // ring: Live-Seite mit Linse, „Nächster Abschnitt“ steht dort unter den Kreisen
function abAnzeige(r){
  if(!r || !r.ab) return;
  var c = abAkt(r), b = r.ab;
  function setze(id, txt){ var el = document.getElementById(id); if(el && el.textContent !== txt) el.textContent = txt; }
  var rest = !c ? "" : c.m ? t("ivNochM", { m:Math.max(0, Math.round((b.d0 + c.m - r.dist)/10)*10) }) : t("ivNochZ", { z:fmtUhr(Math.max(0, Math.ceil((b.t0 + c.s*1000 - runZeit(r))/1000))*1000) });
  if(runIstRad(r)) radAbAnzeige(r, c, setze);
  else if(!c){ setze("ab-kopf", t("ivFertig")); setze("ab-gross", runTempoJetzt(r)); setze("ab-unter", t("runPaceNow")+" /km"); }
  else if(c.a === "iv"){ setze("ab-kopf", t("ivKopf", { n:c.n, m:b.n })+" · "+rest); setze("ab-gross", runTempoJetzt(r)); setze("ab-unter", t("runPaceNow")+" /km"+(c.p ? " · "+t("ivZiel", { p:fmtUhr(c.p*1000) }) : "")); }
  else {
    var nx = b.plan[b.i+1];
    setze("ab-kopf", t(c.a === "pause" ? (c.g === "geh" ? "ivGehpause" : "ivTrabpause") : c.a === "ein" ? "ivEin" : "ivAus")+(nx && nx.a === "iv" ? " · "+t("ivDann", { n:nx.n, m:b.n }) : ""));
    setze("ab-gross", c.s ? fmtUhr(Math.max(0, Math.ceil((b.t0 + c.s*1000 - runZeit(r))/1000))*1000) : Math.max(0, Math.round((b.d0 + c.m - r.dist)/10)*10)+" m"); setze("ab-unter", t("ivNoch"));
  }
  var bal = document.getElementById("ab-balken"), sig = b.i+"";
  if(bal && bal.getAttribute("data-sig") !== sig){ bal.setAttribute("data-sig", sig); bal.innerHTML = b.plan.filter(function(q){ return q.a === "iv"; }).map(function(q){ var k = b.plan.indexOf(q); return '<i class="'+(k < b.i ? "w" : k === b.i ? "an" : "")+'"></i>'; }).join(""); }
  var g = document.getElementById("ab-gps"); if(g){ var schlecht = !r.pauseAb && !runIstRad(r) && (r.fehler || r.gps == null || r.gps > 20 || Date.now() - (r.fixAm || 0) > 10000); g.hidden = !schlecht; if(schlecht) setze("ab-gps", t("ivGps")); }
  var w = document.querySelector("[data-abweiter]"); if(w) w.hidden = !c;
}

/* ---------- Auswertung ---------- */
function runHatIv(x){ return !!(x && (x.iv || (x.ab && x.ab.length))); }
/* relative Unsicherheit der Strecke (Anteil) oder null, wenn BLOC nichts zur Pace sagen darf: unter 400 m, über 3 %, zu viele ungenaue Punkte, Lücke über 10 s */
function abUnsicher(q){
  if(!(q.d >= 395) || !(q.acc > 0) || q.ng > 0.2 || q.gap > 10) return null;
  var u = Math.sqrt(Math.pow(1.41*q.acc/q.d, 2) + 0.0004);
  return u <= 0.03 ? u : null;
}
function abPace(q){ return q.d > 20 && q.t > 5 ? q.t/(q.d/1000) : 0; }
function abSatz(x){
  var alle = (x.ab || []).filter(function(q){ return q.a === "iv" && !q.sk; }), l = alle.filter(function(q){ return !q.teil; }), n = l.length;
  if(!n) return null;
  var mitZiel = l.filter(function(q){ return q.p > 0; }), u = l.map(abUnsicher), sicher = u.every(function(v){ return v != null; });
  if(!sicher) return { art:"ab", satz:t("ivUnsicher"), text:[t("ivUnsicherT")] };
  var um = Math.max.apply(null, u), p = l.map(abPace), drin = mitZiel.filter(function(q){ return Math.abs(abPace(q) - q.p) <= q.p*(0.03 + abUnsicher(q)); }).length;
  if(mitZiel.length === n && drin === n) return { art:"ab", satz:t("ivAlle", { k:drin, n:n }), text:[t("ivZielT")] };
  if(n >= 4){ var a = runMittel(p.slice(0, -2)), b = runMittel(p.slice(-2)); if(b/a - 1 >= Math.max(0.03, 2*um)) return { art:"ab", satz:t("ivLangsamer"), text:[t("ivLangsamerT")] }; }
  if(mitZiel.length === n) return { art:"ab", satz:t("ivAlle", { k:drin, n:n }), text:[t("ivZielT")] };
  return { art:"ab", satz:t("ivGelaufen", { n:n }), text:[t("ivGelaufenT")] };
}
function abKarte(x){
  var l = (x.ab || []).filter(function(q){ return q.a === "iv"; });
  if(!l.length) return "";
  var z = l[0], soll = (z.m ? ivStrecke("m", z.m) : ivStrecke("s", z.s))+(z.p ? " · "+fmtUhr(z.p*1000)+" /km" : "");
  return '<div class="card ab-karte"><b>'+esc(t("rt_intervall"))+'</b><small>'+esc(t("ivSoll", { z:soll }))+'</small>'+l.map(function(q, i){
    var u = abUnsicher(q), ende = q.sk ? t("ivSk") : q.teil ? t("ivTeil") : "";
    return '<div class="ab-li"><small>'+(i + 1)+'</small><span>'+esc((u == null ? t("ivCaKurz")+" " : "")+q.d+" m"+(ende ? " · "+ende : ""))+'</span><span>'+esc(fmtUhr(Math.round(q.t)*1000))+'</span><b>'+esc(u != null && abPace(q) ? runPace(q.t, q.d)+" /km" : "–")+'</b></div>'; }).join("")+'</div>';
}
/* Einlesen: abSauber steht in js/01-basis.js (wird schon beim ersten Laden gebraucht) */
