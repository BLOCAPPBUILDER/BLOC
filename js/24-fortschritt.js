"use strict";
/* ============ Fortschritt: frei zusammenstellbare Auswertungen (dritter Reiter der unteren Leiste) ============
   Fortschritt und Deep Dive stehen hier zusammen. Jede Auswertung ist eine Kachel; welche zu sehen sind und in welcher Reihenfolge, steht in
   settings.fortschrittKacheln (Liste von Schlüsseln, Standard: Tage am Stück, gehobenes Gewicht, Gewichte & Verläufe). Unten steht „Weitere Auswertungen hinzufügen“.
   Kachel lange drücken und ziehen verschiebt sie (wie auf Tools); auf die Fläche „Entfernen“ gezogen oder nach dem Halten ohne Ziehen im Menü verschwindet sie.
   Die Inhalte kommen aus statModule (js/12-uebung-statistik.js) und ddModule (js/21-koerper.js). Alles lokal, nichts wird geladen oder gesendet. */
var FK_STANDARD = ["logbuch"];
/* g = Gruppe im Auswahlfenster, gross = ganze Breite (sonst halbe Breite im versetzten Raster) */
var FK_MODULE = [
  { id:"logbuch", g:"gewichte", gross:1 },
  { id:"woche", g:"training", gross:1 }, { id:"who", g:"training", gross:1 }, { id:"verlauf", g:"training", gross:1 }, { id:"rueckblick", g:"training", gross:1 },
  { id:"kalender", g:"training", gross:1 }, { id:"blocs", g:"training", gross:1 }, { id:"trainings", g:"training", gross:1 }, { id:"einblicke", g:"training", gross:1 },
  { id:"lauf_best", g:"lauf", gross:1 }, { id:"lauf_pacing", g:"lauf", gross:1 }, { id:"lauf_regel", g:"lauf", gross:1 }, { id:"lauf_trend", g:"lauf", gross:1 }, { id:"lauf_puls", g:"lauf", gross:1 }, { id:"lauf_mh", g:"lauf", gross:1 },
  { id:"rad_fahrten", g:"rad", gross:1 }, { id:"rad_best", g:"rad", gross:1 }, { id:"rad_puls", g:"rad", gross:1 },
  { id:"b-katalog", g:"bereiche", gross:1 }, { id:"b-warm", g:"bereiche", gross:1 }, { id:"b-intervall", g:"bereiche", gross:1 }, { id:"b-run", g:"bereiche", gross:1 },
  { id:"dd_freq", g:"muskeln", gross:1 }, { id:"dd_woche", g:"muskeln", gross:1 }, { id:"dd_balance", g:"muskeln", gross:1 }, { id:"dd_anteil", g:"muskeln", gross:1 }, { id:"dd_idee", g:"muskeln", gross:1 }
];
var FK_GRUPPEN = ["gewichte", "training", "lauf", "rad", "bereiche", "muskeln"];
function fkDef(id){ for(var i = 0; i < FK_MODULE.length; i++) if(FK_MODULE[i].id === id) return FK_MODULE[i]; return null; }
function fkName(id){
  if(id.indexOf("b-") === 0){ var d = bereichDaten(id.slice(2)); return d ? d[1] : id; }
  return t("fk_"+id);
}
/* gespeicherte Auswahl, bereinigt (nur bekannte Schlüssel, jeder einmal); ohne Eintrag gilt der Standard */
function fkWahl(){
  var roh = state.db.settings.fortschrittKacheln, l = [];
  (Array.isArray(roh) ? roh : FK_STANDARD).forEach(function(id){ if(typeof id === "string" && fkDef(id) && l.indexOf(id) < 0) l.push(id); });
  return l;
}
/* ---------- Rubriken (2026-11-29, Kevin) ----------
   Generell ist die eigene Seite: genau die bisherige Auswahl (settings.fortschrittKacheln) samt Zahlen auf einen Blick. Kraft, Run und Bike zeigen von selbst alle
   passenden Kacheln mit Daten („Weitere Auswertungen hinzufügen“ ändert das je Rubrik, angeboten wird nur, was in den Bereich gehört: module und mehr); der Stern heftet eine Kachel an Generell an (oder nimmt sie dort weg). Sichtbar sind nur Rubriken im Fokus; bleibt neben Generell nur
   eine, entfällt die Reihe. Die zuletzt geöffnete Rubrik steht in settings.fkRubrik (Standard Generell). */
var FK_RUBRIKEN = [
  { id:"generell", foto:"img/neu-kopf-meer.webp", pos:"50% 62%" },
  { id:"kraft", foto:"img/neu-p-frau-kniebeuge.jpg", pos:"50% 40%", fokus:"katalog", module:["logbuch", "b-katalog", "einblicke", "dd_freq", "dd_woche", "dd_balance", "dd_anteil", "dd_idee"], mehr:["blocs", "trainings"] },
  { id:"run", foto:"img/bereich-run.jpg", pos:"66% 50%", fokus:"run", module:["b-run", "lauf_mh", "lauf_best", "lauf_pacing", "lauf_trend", "lauf_puls", "lauf_regel"] },
  { id:"bike", foto:"img/bereich-bike.jpg", pos:"30% 58%", fokus:"bike", module:["rad_fahrten", "rad_best", "rad_puls", "lauf_regel"] }
];
function fkRubriken(){
  var l = FK_RUBRIKEN.filter(function(r){ return !r.fokus || !fokusAus(r.fokus); });
  return l.length > 2 ? l : l.slice(0, 1);
}
function fkRubrik(){
  var id = state.db.settings.fkRubrik;
  return fkRubriken().filter(function(r){ return r.id === id; })[0] || FK_RUBRIKEN[0];
}
/* Was eine Rubrik anbietet (module stehen von selbst da, sobald es Daten gibt; mehr erst auf Wunsch) */
function fkRubrikAlle(rub){ return rub.module.concat(rub.mehr || []).filter(fkDef); }
/* Abweichungen von der Vorgabe: settings.fkBereich[Rubrik] = { dazu:[…], weg:[…] }; alles Übrige bleibt automatisch */
function fkBereich(rub){
  var b = (state.db.settings.fkBereich || {})[rub.id] || {}, alle = fkRubrikAlle(rub);
  function rein(l){ return Array.isArray(l) ? alle.filter(function(id){ return l.indexOf(id) > -1; }) : []; }
  return { dazu:rein(b.dazu), weg:rein(b.weg) };
}
function fkRubrikWahl(rub, M){
  var b = fkBereich(rub);
  return fkRubrikAlle(rub).filter(function(id){ return b.dazu.indexOf(id) > -1 || (b.weg.indexOf(id) < 0 && rub.module.indexOf(id) > -1 && !!M[id]); });
}
function fkRubrikSchalten(rub, id, an, M){
  var b = fkBereich(rub), s = state.db.settings, auto = rub.module.indexOf(id) > -1 && !!M[id];
  b.dazu = b.dazu.filter(function(x){ return x !== id; }); b.weg = b.weg.filter(function(x){ return x !== id; });
  if(an && !auto) b.dazu.push(id);
  if(!an && auto) b.weg.push(id);
  s.fkBereich = s.fkBereich || {}; s.fkBereich[rub.id] = b; save();
}
function fkRubrikenHTML(){
  var l = fkRubriken(), akt = fkRubrik();
  if(l.length < 2) return "";
  return '<nav class="fk-rubriken" aria-label="'+esc(t("fkRubriken"))+'">'+l.map(function(r){
    return '<button type="button" data-fkrub="'+r.id+'" class="'+(r === akt ? 'an' : '')+'" aria-pressed="'+(r === akt)+'"><i style="background-image:url('+r.foto+');background-position:'+r.pos+'" aria-hidden="true"></i><span>'+esc(t("fkR_"+r.id))+'</span></button>'; }).join("")+'</nav>';
}
function fkSternHTML(id){
  var an = fkWahl().indexOf(id) > -1, n = t(an ? "fkLoesen" : "fkAnheften", { n:fkName(id) });
  return '<button type="button" class="fk-stern'+(an ? ' an' : '')+'" data-fkstern="'+esc(id)+'" aria-pressed="'+an+'" aria-label="'+esc(n)+'" title="'+esc(n)+'">'+(an ? '★' : '☆')+'</button>';
}
function fkSpeichern(ids){ state.db.settings.fortschrittKacheln = ids; save(); }
/* Zahlen auf einen Blick: feste Reihe oben (nicht verschiebbar); jede Zahl ist eine Fläche, Antippen zeigt ihren Verlauf */
function fkZahlenHTML(Z){
  Z = Z.filter(function(z){ return z.id !== "serie"; });   // die Plan-Wochen am Stück stehen groß in der Kopfkarte (fkKurveHTML)
  if(!Z.length) return "";
  return '<section class="fk-blick" aria-label="'+esc(t("fkBlick"))+'"><h2 class="fk-blick-titel">'+esc(t("fkBlick"))+'</h2><div class="fk-blick-raster">'+Z.map(function(z){
    // Idee 1: ohne Daten keine große Null, sondern ein Satz, wie sich die Kachel füllt
    if(z.leer) return '<button type="button" class="card fz-mini fz-leer" data-zahl="'+esc(z.id)+'" aria-label="'+esc(z.titel+": "+z.leer)+'"><span class="fz-ico">'+svgIcon(z.ico)+'</span><span class="fz-leertext">'+esc(z.leer)+'</span><small>'+esc(z.titel)+'</small></button>';
    var m = z.marke, mText = m ? ", "+t(m.da ? "fkMarkeDa" : "fkMarkeNoch", { m:m.text }) : "";
    return '<button type="button" class="card fz-mini'+(m && m.da ? ' fz-gold' : '')+'" data-zahl="'+esc(z.id)+'" aria-label="'+esc(z.titel+": "+z.wert+" "+z.einheit+mText)+'"><span class="fz-ico">'+svgIcon(z.ico)+'</span><span class="fz-wert"><b>'+esc(z.wert)+'</b><span>'+esc(z.einheit)+'</span></span><small>'+esc(z.titel)+'</small>'+
      (m ? '<span class="fz-weg"><i><u style="width:'+m.p+'%"></u></i><em>'+(m.da ? '★ ' : '')+esc(m.text)+'</em></span>' : '')+'</button>';
  }).join("")+'</div></section>';
}
/* Verlauf zu einer Zahl: gibt es ihn schon als Kachel auf der Seite (Tage und Zeit im Verlauf, Kilometer im Run-Bereich), springt die Seite dorthin; sonst öffnet sich ein Fenster mit dem Diagramm */
var FK_SCHON = { tage:"verlauf", zeit:"verlauf", km:"b-run", radkm:"rad_fahrten" };
function fkZahlTippen(id, st, Z){
  var ziel = FK_SCHON[id], el = ziel && app.querySelector('[data-fk="'+ziel+'"]');
  if(el){
    if(id === "tage" || id === "zeit"){ statModus = id === "tage" ? "n" : "zeit"; renderFortschritt(); el = app.querySelector('[data-fk="'+ziel+'"]'); }
    var det = el.querySelector("details"); if(det) det.open = true;
    el.scrollIntoView({ behavior:"smooth", block:"center" });
    el.classList.add("fk-blitz"); setTimeout(function(){ el.classList.remove("fk-blitz"); }, 1400);
    return;
  }
  fkZahlSheet(id, st, Z);
}
function fkZahlSheet(id, st, Z){
  var root = document.getElementById("overlayRoot"), z = Z.filter(function(x){ return x.id === id; })[0], gran = "woche";
  if(!z) return;
  function zeichnen(){
    var g = st.graph(id, gran);
    root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet fk-sheet fk-graphsheet" role="dialog" aria-label="'+esc(z.titel)+'"><h3>'+esc(z.titel)+'</h3>'+
      '<div class="fz-wert fk-gross-wert"><b>'+esc(z.wert)+'</b><span>'+esc(z.einheit)+'</span></div><p class="fk-gsub">'+esc(z.sub)+(z.sub2 ? " · "+esc(z.sub2) : "")+'</p>'+
      '<div class="sk-kopf stat-gran"><span class="stat-seg">'+[["woche", "statGranWoche"], ["monat", "statGranMonat"], ["jahr", "statGranJahr"]].map(function(q){
        return '<button type="button" data-fkg="'+q[0]+'" class="'+(gran === q[0] ? "active" : "")+'">'+esc(t(q[1]))+'</button>'; }).join("")+'</span></div>'+
      (g.hatDaten ? g.html+'<div class="sk-unter">'+esc(g.hinweis+" – "+t("statWischen"))+'</div>' : '<div class="sk-unter">'+esc(t("fkNoData"))+'</div>')+
      '<div class="btn-row"><button class="btn btn-primary" data-ok>'+esc(t("fkFertig"))+'</button></div></div></div>';
    root.querySelectorAll(".bscroll").forEach(function(b){ b.scrollLeft = b.scrollWidth; });
    root.querySelectorAll("[data-fkg]").forEach(function(b){ b.addEventListener("click", function(){ gran = b.getAttribute("data-fkg"); zeichnen(); }); });
    root.querySelector("[data-ok]").addEventListener("click", zu);
    root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) zu(); });
  }
  function zu(){ root.innerHTML = ""; }
  zeichnen();
}
function fkKachelHTML(id, M){
  var d = fkDef(id), inhalt = M[id];
  if(!inhalt) inhalt = '<div class="card stat-karte fk-leerkarte"><div class="sk-kopf"><b>'+esc(fkName(id))+'</b></div><div class="sk-unter">'+esc(t("fkNoData"))+'</div></div>';
  var stern = fkRubriken().length > 1;
  return '<div class="fk '+(d && d.gross ? 'fk-gross' : 'fk-klein')+(stern ? ' mit-stern' : '')+'" data-fk="'+esc(id)+'">'+inhalt+(stern ? fkSternHTML(id) : '')+'</div>';
}
function renderFortschritt(ruhig){   // ruhig: nur neu gezeichnet (Umschalten, Stern), ohne Einblenden
  var st = statModule(), dd = ddModule(), M = {}, rub = fkRubrik(), eigen = rub.id === "generell", wahl;
  Object.keys(st.M).forEach(function(k){ M[k] = st.M[k]; });
  Object.keys(dd.M).forEach(function(k){ M[k] = dd.M[k]; });
  wahl = eigen ? fkWahl() : fkRubrikWahl(rub, M);   // in einer Rubrik stehen von selbst nur Kacheln mit Daten
  function neu(){ var y = window.scrollY; renderFortschritt(true); window.scrollTo(0, y); }
  app.innerHTML =
    topbar(t("tabFortschritt"), { back:"#home", right:kopfSymboleNeu() }).replace('class="topbar', 'class="topbar fk-topbar') +   // Kopfzeile ohne Streifen: scrollt mit, damit Inhalte nicht darunter durchlaufen
    fkRubrikenHTML()+
    (eigen ? '<div class="fk-kopf'+(ruhig === true ? '' : ' fk-auftritt')+'">'+fkKurveHTML(st.wochen, st.ziel, st.zahlen.filter(function(z){ return z.id === "serie"; })[0])+fkZahlenHTML(st.zahlen)+'</div>' : "")+
    (wahl.length ? '<div class="fk-raster">'+wahl.map(function(id){ return fkKachelHTML(id, M); }).join("")+'</div>'
                 : '<div class="card fk-leerseite">'+svgIcon('<path d="M4 4v16h16"/><path d="M8 15l3.5-4.5 3 2.5L20 7"/>')+'<p>'+esc(t(eigen ? "fkLeer" : "fkNoData"))+'</p></div>')+
    '<button type="button" class="btn btn-secondary fk-hinzu" data-fkhinzu>'+ICON_PLUS+' '+esc(t("fkHinzu"))+'</button>'+
    '<div style="height:90px"></div>';
  var zurueck = app.querySelector(".topbar .back"); if(zurueck) zurueck.classList.add("zeigen");
  bindCommon();
  st.bind(neu); dd.bind(neu);
  app.querySelectorAll("[data-fkkurve]").forEach(function(b){ b.addEventListener("click", function(){ state.db.settings.fkKurveN = +b.getAttribute("data-fkkurve"); save(); neu(); }); });
  app.querySelectorAll("[data-zahl]").forEach(function(b){ b.addEventListener("click", function(){ fkZahlTippen(b.getAttribute("data-zahl"), st, st.zahlen); }); });
  var hinzu = app.querySelector("[data-fkhinzu]"); if(hinzu) hinzu.addEventListener("click", function(){ fkWaehlenSheet(eigen ? null : rub, M); });
  app.querySelectorAll("[data-fkrub]").forEach(function(b){ b.addEventListener("click", function(){
    var id = b.getAttribute("data-fkrub");
    if(id === fkRubrik().id) return;
    state.db.settings.fkRubrik = id; save(); renderFortschritt(); window.scrollTo(0, 0);
    var nb = app.querySelector('[data-fkrub="'+id+'"]'); if(nb) nb.focus({ preventScroll:true });
  }); });
  app.querySelectorAll("[data-fkstern]").forEach(function(b){
    ["pointerdown", "touchstart", "mousedown"].forEach(function(ev){ b.addEventListener(ev, function(e){ e.stopPropagation(); }, { passive:true }); });   // nicht als Ziehen der Kachel werten
    b.addEventListener("click", function(e){
      e.stopPropagation();
      var id = b.getAttribute("data-fkstern"), w = fkWahl(), i = w.indexOf(id);
      if(i > -1) w.splice(i, 1); else w.push(id);
      fkSpeichern(w); showToast(t(i > -1 ? "fkGeloest" : "fkAngeheftet")); neu();
    });
  });
  var raster = app.querySelector(".fk-raster");
  if(raster && eigen) kachelZiehen(raster, {
    tile:".fk", id:"data-fk",
    speichern:fkSpeichern,
    loeschen:function(id){ fkSpeichern(fkWahl().filter(function(x){ return x !== id; })); neu(); },
    menue:function(el, id){
      openActionSheet(fkName(id), [
        { ico:P_TRASH, label:t("fkEntfernen"), danger:true, fn:function(){ fkSpeichern(fkWahl().filter(function(x){ return x !== id; })); neu(); } }
      ]);
    }
  });
}
/* Auswahlfenster: alle Auswertungen nach Gruppen (in Kraft und Run nur die der Rubrik, ohne Daten mit Hinweis); Antippen schaltet an oder aus, „Fertig“ zeichnet die Seite neu */
function fkWaehlenSheet(rub, M){
  var root = document.getElementById("overlayRoot"), alle = rub ? fkRubrikAlle(rub) : null, titel = t("fkWaehlen")+(rub ? " · "+t("fkR_"+rub.id) : "");
  function zeichnen(){
    var wahl = rub ? fkRubrikWahl(rub, M) : fkWahl(), alt = root.querySelector(".fk-liste"), oben = alt ? alt.scrollTop : 0;
    root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet fk-sheet" role="dialog" aria-label="'+esc(titel)+'"><h3>'+esc(titel)+'</h3><p>'+esc(t("fkWaehlenText"))+'</p><div class="fk-liste">'+
      FK_GRUPPEN.map(function(g){
        var mods = FK_MODULE.filter(function(m){ return m.g === g && (!alle || alle.indexOf(m.id) > -1); });
        return !mods.length ? '' : '<div class="fk-gruppe">'+esc(t("fkG_"+g))+'</div>'+mods.map(function(m){
          var an = wahl.indexOf(m.id) > -1;
          return '<button type="button" class="fk-zeile'+(an ? ' an' : '')+'" data-fkw="'+esc(m.id)+'" aria-pressed="'+an+'"><span>'+esc(fkName(m.id))+(rub && !M[m.id] ? '<small>'+esc(t("fkNoData"))+'</small>' : '')+'</span><i aria-hidden="true">'+(an ? '✓' : '+')+'</i></button>';
        }).join("");
      }).join("")+'</div><div class="btn-row"><button class="btn btn-primary" data-ok>'+esc(t("fkFertig"))+'</button></div></div></div>';
    var liste = root.querySelector(".fk-liste"); if(liste) liste.scrollTop = oben;
    root.querySelectorAll("[data-fkw]").forEach(function(b){
      b.addEventListener("click", function(){
        var id = b.getAttribute("data-fkw"), w = fkWahl(), i = w.indexOf(id);
        if(rub) fkRubrikSchalten(rub, id, b.getAttribute("aria-pressed") !== "true", M);
        else { if(i > -1) w.splice(i, 1); else w.push(id); fkSpeichern(w); }
        zeichnen();
      });
    });
    root.querySelector("[data-ok]").addEventListener("click", zu);
    root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) zu(); });
  }
  function zu(){ root.innerHTML = ""; renderFortschritt(); }
  zeichnen();
}
