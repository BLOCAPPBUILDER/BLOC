/* BLOC - Programmlogik, Teil 1: Daten-Aliase, Speicher, Sprache, Hilfsfunktionen. Alle Teile (js/*.js) laufen als gewöhnliche Skripte nacheinander im gemeinsamen Gültigkeitsbereich, Reihenfolge siehe index.html. */
"use strict";
/* Inhaltsdaten (Übungen, Workouts, Posen) stehen in daten.js - hier unter den gewohnten Namen */
var BLOC_DATEN = window.BLOC_DATEN;
var BAND_ARTEN = BLOC_DATEN.BAND_ARTEN, BAND_HOEHE = BLOC_DATEN.BAND_HOEHE, BAND_ANKER = BLOC_DATEN.BAND_ANKER, BAND_ANKER_EXTRA = BLOC_DATEN.BAND_ANKER_EXTRA;   // Befestigung des Widerstandsbands
var AUFWAERM_IDS = BLOC_DATEN.AUFWAERM_IDS, AUFWAERM_UEBUNGEN = BLOC_DATEN.AUFWAERM_UEBUNGEN, EX_INT = BLOC_DATEN.EX_INT || {}, EX_SP = BLOC_DATEN.EX_SP || {}, SP_FREI = BLOC_DATEN.SP_FREI || [], SP_TECHNIK = BLOC_DATEN.SP_TECHNIK || [], SP_HALTEN_GEWICHT = BLOC_DATEN.SP_HALTEN_GEWICHT || [], SP_FAMILIE = BLOC_DATEN.SP_FAMILIE || {}, SP_WDH_MITTEL = BLOC_DATEN.SP_WDH_MITTEL || [], SP_PULS_GEWICHT = BLOC_DATEN.SP_PULS_GEWICHT || [], SP_KLEIN = BLOC_DATEN.SP_KLEIN || /^$/,
    LIB_FOKUS_TAUSCH = BLOC_DATEN.LIB_FOKUS_TAUSCH || {}, LIB_WORKOUT_INFO = BLOC_DATEN.LIB_WORKOUT_INFO || {}, LIB_WORKOUT_ZIEL = BLOC_DATEN.LIB_WORKOUT_ZIEL || {}, HEIM_DING = BLOC_DATEN.HEIM_DING || {},
    STUDIO_GRUPPEN = BLOC_DATEN.STUDIO_GRUPPEN || [], STUDIO_ZIEL = BLOC_DATEN.STUDIO_ZIEL || {},
    STUDIO_GERAET = BLOC_DATEN.STUDIO_GERAET || {}, STUDIO_GERAETE = BLOC_DATEN.STUDIO_GERAETE || [];
var EX_ALIAS = BLOC_DATEN.EX_ALIAS, LIB_CATS = BLOC_DATEN.LIB_CATS, EXERCISE_ROWS = BLOC_DATEN.EXERCISE_ROWS,
    LIB_WORKOUT_ROWS = BLOC_DATEN.LIB_WORKOUT_ROWS, LIB_WORKOUT_WEG = BLOC_DATEN.LIB_WORKOUT_WEG || [], EX_LEVEL = BLOC_DATEN.EX_LEVEL, EX_EQUIP = BLOC_DATEN.EX_EQUIP, LZ_KETTEN = BLOC_DATEN.LZ_KETTEN || [], MAIN_CATS = BLOC_DATEN.MAIN_CATS,
    EX_MAIN_ROWS = BLOC_DATEN.EX_MAIN_ROWS, EQUIPS = BLOC_DATEN.EQUIPS, EX_SUCH_ALIAS = BLOC_DATEN.EX_SUCH_ALIAS, Q = BLOC_DATEN.Q,
    qSwap = BLOC_DATEN.qSwap, qMirror = BLOC_DATEN.qMirror, qShift = BLOC_DATEN.qShift, qWith = BLOC_DATEN.qWith, gHand = BLOC_DATEN.gHand,
    gDB = BLOC_DATEN.gDB, gKB = BLOC_DATEN.gKB, gBar = BLOC_DATEN.gBar, gBox = BLOC_DATEN.gBox, gWall = BLOC_DATEN.gWall, gPole = BLOC_DATEN.gPole,
    gBench = BLOC_DATEN.gBench, P_ST = BLOC_DATEN.P_ST, P_STF = BLOC_DATEN.P_STF, P_STH = BLOC_DATEN.P_STH, P_STUP = BLOC_DATEN.P_STUP,
    P_SQ = BLOC_DATEN.P_SQ, P_SQH = BLOC_DATEN.P_SQH, P_DSQ = BLOC_DATEN.P_DSQ, P_JUMP = BLOC_DATEN.P_JUMP, P_JUP = BLOC_DATEN.P_JUP,
    P_PH = BLOC_DATEN.P_PH, P_PL = BLOC_DATEN.P_PL, P_FP = BLOC_DATEN.P_FP, P_LB = BLOC_DATEN.P_LB, P_LBK = BLOC_DATEN.P_LBK, P_LF = BLOC_DATEN.P_LF,
    P_HG = BLOC_DATEN.P_HG, P_Q4 = BLOC_DATEN.P_Q4, P_F = BLOC_DATEN.P_F, P_HANG = BLOC_DATEN.P_HANG, P_PULL = BLOC_DATEN.P_PULL,
    P_L0 = BLOC_DATEN.P_L0, P_L1 = BLOC_DATEN.P_L1, P_WALK1 = BLOC_DATEN.P_WALK1, ILLU_POSES = BLOC_DATEN.ILLU_POSES, P_FLEGS = BLOC_DATEN.P_FLEGS,
    P_HANGS = BLOC_DATEN.P_HANGS, G_ROW = BLOC_DATEN.G_ROW, G_PB = BLOC_DATEN.G_PB, G_SB = BLOC_DATEN.G_SB, G_KB = BLOC_DATEN.G_KB,
    G_PT = BLOC_DATEN.G_PT, G_MONKEY = BLOC_DATEN.G_MONKEY, qScale = BLOC_DATEN.qScale, J_ST = BLOC_DATEN.J_ST, J_SQB = BLOC_DATEN.J_SQB,
    J_SQF = BLOC_DATEN.J_SQF, J_AIR = BLOC_DATEN.J_AIR, J_TUCK = BLOC_DATEN.J_TUCK, B_SQH = BLOC_DATEN.B_SQH, B_PL = BLOC_DATEN.B_PL,
    B_PUL = BLOC_DATEN.B_PUL, BP_HANG = BLOC_DATEN.BP_HANG, BP_PULL = BLOC_DATEN.BP_PULL, jSeq = BLOC_DATEN.jSeq, ILLU_SEQ = BLOC_DATEN.ILLU_SEQ,
    qSide = BLOC_DATEN.qSide, qTwist = BLOC_DATEN.qTwist, gBall = BLOC_DATEN.gBall, RT_SC = BLOC_DATEN.RT_SC, RT_ST = BLOC_DATEN.RT_ST,
    RT_BEINE = BLOC_DATEN.RT_BEINE, RT_FL = BLOC_DATEN.RT_FL, RT_FC = BLOC_DATEN.RT_FC, RT_FR = BLOC_DATEN.RT_FR, RT_FLC = BLOC_DATEN.RT_FLC,
    RT_FRC = BLOC_DATEN.RT_FRC, V_ARCH = BLOC_DATEN.V_ARCH, V_SNOW = BLOC_DATEN.V_SNOW, ILLU_VIEW2 = BLOC_DATEN.ILLU_VIEW2,
    EX_INFO = BLOC_DATEN.EX_INFO, EX_POSTURE = BLOC_DATEN.EX_POSTURE, EX_MUSCLES = BLOC_DATEN.EX_MUSCLES, EX_GRIFF = BLOC_DATEN.EX_GRIFF || {};

/* ============ Storage ============ */
var DB_KEY = "sporttimer-data-v1";

function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

function defaultDB(){
  return {
    v: DB_VERSION,
    blocks: [],
    workouts: [],
    myWorkouts: [],   // eigene Workouts aus Bibliotheksübungen - getrennt von den Timer-Workouts
    customEx: [],     // selbst angelegte Übungen
    history: [],      // nur Übungen der letzten 14 Tage { at, ex:[ids] } - für „Überrasch mich“
    settings: { theme:"system", sound:true, soundStyle:"klangschale", space:true, vibration:true, keepAwake:true, countIn:true, volume:0.6, voice:false, voiceMix:true, voiceV:1 }
  };
}
/* Frischer Start (nichts gespeichert, oder „Alles zurücksetzen“): Aussehen „New“ in Dunkel.
   Bestehende Stände und Sicherungen ohne diese Felder bleiben bei defaultDB() = Klassik, damit sich dort nichts verstellt. */
function frischDB(){
  var d = defaultDB();
  if(/[?&]schnelltest\b/.test(location.search)) return d;   // der Schnelltest klickt die klassischen Wege durch
  d.settings.theme = "dark";
  return d;
}
/* Frühere Designs landen beim nächsten Verwandten: System, Hell, Dunkel (Nacht entfällt seit 2026-10-23: gespeicherte Stände wechseln zu Dunkel).
   2026-10-15: C60 (intern "kodak", auch die alten Retro-Namen) entfällt und wird zu Hell. Der einmalige Hinweis darauf ist seit 2026-10-23 entfernt;
   migrateTheme bleibt, damit gespeicherte Stände und Sicherungen mit alten Werten weiter geladen werden. */
/* Weicher Verlauf für die Figuren-Übergänge (js/02-bibliothek.js); stand früher im Walzenzähler-Teil */
function easeInOutCubic(x){ return x<.5 ? 4*x*x*x : 1 - Math.pow(-2*x+2,3)/2; }
function migrateTheme(t){
  if(t==="kodak" || t==="retro" || t==="retro-light" || t==="retro-dark") return "light";
  if(t==="tapedeck" || t==="nacht") return "dark";
  if(t==="klar") return "system";
  return t;
}

var ICON_SAVE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>';
var ICON_TRASH = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';
var ICON_VOLUME = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 5V4L8 9H4z"/><path d="M16.2 8.8a5 5 0 0 1 0 6.4"/><path d="M19 6a9 9 0 0 1 0 12"/></svg>';
var ICON_DOWNLOAD = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/></svg>';
/* Handgezeichnete SVG-Icons statt Unicode-Glyphen: die sitzen unabhängig von
   Schriftart/Plattform immer exakt zentriert und bleiben bei jeder Größe klar erkennbar. */
var ICON_MOON = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>';
var ICON_PLAY = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor"><path d="M7.5 4.3v15.4c0 .8.9 1.3 1.6.9l12-7.7c.6-.4.6-1.4 0-1.8l-12-7.7c-.7-.4-1.6.1-1.6.9z"/></svg>';
var ICON_PAUSE = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor"><rect x="5.5" y="4.5" width="5" height="15" rx="1.2"/><rect x="13.5" y="4.5" width="5" height="15" rx="1.2"/></svg>';
var ICON_SKIP = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor"><path d="M5.5 5.2v13.6c0 .8.9 1.3 1.6.9l9.4-6.8c.6-.4.6-1.3 0-1.8L7.1 4.3c-.7-.4-1.6.1-1.6.9z"/><rect x="17" y="5" width="2.6" height="14" rx="1"/></svg>';
var ICON_RESTART = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>';
var ICON_SETTINGS = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2.1 2.1 0 1 1-3 3l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2.1 2.1 0 0 1-4.2 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2.1 2.1 0 1 1-3-3l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2.1 2.1 0 0 1 0-4.2h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2.1 2.1 0 1 1 3-3l.1.1a1.7 1.7 0 0 0 1.9.3H9.5a1.7 1.7 0 0 0 1-1.6V3a2.1 2.1 0 0 1 4.2 0v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1a2.1 2.1 0 1 1 3 3l-.1.1a1.7 1.7 0 0 0-.3 1.9V9c.2.7.8 1.2 1.6 1.2H21a2.1 2.1 0 0 1 0 4.2h-.1a1.7 1.7 0 0 0-1.5 1.6z"/></svg>';
var ICON_BACK = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
var ICON_CHEV = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
var ICON_BOOK = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>';
var ICON_PLUS = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>';
/* Workout = mehrere gestapelte Blöcke, Block = einzelne Stoppuhr */
var ICON_SHARE = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4"/></svg>';
var ICON_WORKOUT = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5l9 4.5 9-4.5"/></svg>';
var ICON_BLOCK = '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="7.5"/><path d="M12 14v-4"/><path d="M9.5 2.5h5"/><path d="M12 2.5v4"/></svg>';

/* Auswählbare Klänge: jeweils Liste von Tönen {f:Frequenz, d:Verzögerung(ms), dur:Dauer(ms), v:Lautstärke-Faktor, type:Wellenform} */
/* Bausteine für die natürlich klingenden Stile. Teiltöne als [Frequenzverhältnis, Lautstärke,
   Ausklingdauer relativ zur Notenlänge] - echte Glocken und Klangschalen haben unharmonische
   Obertöne, und die hohen klingen schneller aus als der Grundton. */
var SMALL_BELL_PARTIALS = [[1,1,1],[2.76,.45,.5],[5.4,.2,.28]];
var BOWL_PARTIALS = [[1,1,1],[2.71,.5,.6],[5.15,.22,.34],[8.4,.08,.2]];
/* Klangschale: weicher Anschlag, langes Ausklingen mit Schwebung */
function bowlHit(f, d, v, dur, pan){ return { f:f, d:d, v:v, dur:dur, att:18, partials:BOWL_PARTIALS, beat:1.6, pan:pan||0 }; }
/* Einfacher Zufallsgenerator mit festem Startwert: der Applaus klingt lebendig unregelmäßig, aber jedes Mal gleich */
function seededRandom(seed){
  return function(){ seed = (seed*16807) % 2147483647; return seed/2147483647; };
}
var TRIANGLE_PARTIALS = [[1,.45,1],[2.756,.75,.9],[5.404,1,.75],[8.933,.75,.55],[13.34,.5,.42],[18.64,.28,.3]];
/* Triangel: gebogener Stahlstab, sehr hell und lange klingend */
function triangleHit(f, d, v, dur, pan, beat){ return { f:f, d:d, v:v, dur:dur, att:1, partials:TRIANGLE_PARTIALS, strike:.28, beat:(beat==null ? 2.3 : beat), pan:pan||0 }; }
/* Triangel-Wirbel: der Schlegel schlägt schnell zwischen zwei Seiten hin und her, immer kräftiger */
function triangleRoll(){
  var notes = [];
  for(var i=0;i<18;i++) notes.push(triangleHit(640, i*40, .25 + .35*i/17, 420, (i%2 ? -.2 : .2), 0));
  notes.push(triangleHit(640, 760, .8, 3600));
  return notes;
}

var SOUND_STYLES = {
  /* ---- Natürlich: nachgebaute echte Klangquellen ---- */
  klangschale: { label:"Klangschale", natural:true,
    tick:[{ f:1175, d:0, v:.16, dur:600, att:4, partials:SMALL_BELL_PARTIALS }],
    work:[bowlHit(392, 0, .9, 5000)],
    rest:[bowlHit(294, 0, .75, 4500)],
    blockrest:[bowlHit(330, 0, .8, 4500)],
    prep:[bowlHit(330, 0, .8, 4500)],
    done:[bowlHit(392, 0, .8, 5000, -.2), bowlHit(523, 700, .75, 6000, .2)]
  },
  triangel: { label:"Triangel", natural:true,
    tick:[triangleHit(700, 0, .22, 500, 0, 0)],
    work:[triangleHit(640, 0, .9, 3200)],
    rest:[triangleHit(600, 0, .65, 2400)],
    blockrest:[triangleHit(640, 0, .6, 1200, -.15), triangleHit(640, 180, .6, 2600, .15)],
    prep:[triangleHit(640, 0, .6, 1200, -.15), triangleHit(640, 180, .6, 2600, .15)],
    done: triangleRoll()
  },

};
/* Es gibt nur noch Klangschale und Triangel (2026-10-19). Wer einen früheren Klang eingestellt hatte, bekommt die Klangschale;
   nur die ehemals schon auf Triangel verwiesenen Klänge (Xylophon, Glocke …) bleiben bei der Triangel. */
var REMOVED_SOUNDS = { xylophon:"triangel", kuechenwecker:"triangel", marimba:"triangel", kuhglocke:"triangel", glocke:"triangel" };
function migrateSound(key){
  if(SOUND_STYLES[key]) return key;
  return REMOVED_SOUNDS[key] || "klangschale";
}

/* Speicherformat: db.v zählt die Fassung des Formats (1 = bis zur Entfernung von Summit, 3 = ohne Summit).
   Jede Änderung am Format bekommt eine Stufe in dbMigrieren; die läuft beim Laden, beim Import und beim Wiederherstellen des Schnappschusses gleich. */
var DB_VERSION = 3;
var SUMMIT_ARCHIV = "sporttimer-summit-archiv";   // früherer Zwischenspeicher für die Summit-Daten; wird beim Laden gelöscht, falls noch da
function dbMigrieren(db, vonV){
  if(vonV < 3) summitEntfernen(db);
  else { try{ localStorage.removeItem(SUMMIT_ARCHIV); }catch(e){} }   // Geräte, die den Zwischenspeicher schon angelegt hatten
  db.v = DB_VERSION;
}
/* Summit (Challenges) gibt es nicht mehr: alle Daten dazu werden gelöscht (der frühere Zwischenspeicher SUMMIT_ARCHIV ebenfalls). */
function summitEntfernen(db){
  var st = db.settings;
  try{ localStorage.removeItem(SUMMIT_ARCHIV); }catch(e){}
  ["myReps", "myRepUnits", "repBest", "repFilterOpen"].forEach(function(k){ delete st[k]; });
  var summitSchluessel = function(k){ return /^rep:/.test(k); };
  if(Array.isArray(st.favs)) st.favs = st.favs.filter(function(k){ return !summitSchluessel(k); });
  if(st.favUsed) Object.keys(st.favUsed).forEach(function(k){ if(summitSchluessel(k)) delete st.favUsed[k]; });
  if(Array.isArray(st.bereiche)) st.bereiche = st.bereiche.filter(function(k){ return k !== "reps"; });
  if(Array.isArray(st.fokusAus)) st.fokusAus = st.fokusAus.filter(function(k){ return k !== "reps"; });
  if(st.hinweise) delete st.hinweise.reps;
  if(st.tippAus) delete st.tippAus.summit;
  if(st.kalender && Array.isArray(st.kalender.e)) st.kalender.e = st.kalender.e.filter(function(e){ return e && e.art !== "summit"; });
  db.history = (db.history || []).filter(function(e){ return e && e.b !== "reps"; });
  if(st.statW) Object.keys(st.statW).forEach(function(w){ if(st.statW[w] && st.statW[w].a) delete st.statW[w].a.reps; });
}
/* Schutz beim Einlesen (Sicherungsdatei, Teilen-Link): Kennungen landen in Attributen von Oberflächen-Code. Alles außer Buchstaben, Ziffern und _ : . - fliegt raus,
   so kann eine fremde Datei kein Attribut verlassen. Laufstrecken bleiben reine Zahlenpaare. */
var ID_FELDER = { id:1, ex:1, ref:1, plan:1, parent:1, fromWo:1, fromPlan:1, key:1, src:1 }, ID_LISTEN = { ids:1, folge:1, ex:1 };
function idSauber(v){ return String(v).replace(/[^\w:.\-]/g, "").slice(0, 64); }
function idBereinigen(o, tiefe){
  if(!o || typeof o !== "object" || (tiefe || 0) > 12) return;
  if(Object.prototype.hasOwnProperty.call(o, "__proto__")) delete o.__proto__;
  Object.keys(o).forEach(function(k){
    var v = o[k];
    if(typeof v === "string" && ID_FELDER[k]) o[k] = idSauber(v);
    else if(Array.isArray(v) && ID_LISTEN[k]) o[k] = v.map(function(x){ return typeof x === "string" ? idSauber(x) : x; });
    else if(v && typeof v === "object") idBereinigen(v, (tiefe || 0) + 1);
  });
}
/* Einlesen: kaputte Abschnitte werden verworfen, der Lauf bleibt */
function abSauber(l){
  if(!Array.isArray(l)) return undefined;
  function z(v){ return typeof v === "number" && isFinite(v) && v >= 0; }
  var o = l.filter(function(q){ return q && typeof q === "object" && ["ein", "iv", "pause", "aus"].indexOf(q.a) > -1 && z(q.d) && z(q.t); }).slice(0, 100).map(function(q){
    var r = { a:q.a, d:Math.round(q.d), t:q.t, b:z(q.b) ? q.b : 0, acc:z(q.acc) ? q.acc : 0, ng:z(q.ng) ? Math.min(1, q.ng) : 1, gap:z(q.gap) ? q.gap : 0 };
    ["m", "s", "p"].forEach(function(k){ if(z(q[k]) && q[k] > 0) r[k] = q[k]; });
    if(q.g === "geh" || q.g === "trab") r.g = q.g;
    if(q.sk) r.sk = 1; if(q.teil) r.teil = 1;
    return r; });
  return o.length ? o : undefined;
}
function streckenSauber(r){
  if(!Array.isArray(r)) return;
  r.forEach(function(x){
    if(!x || typeof x !== "object") return;
    if(x.hm != null) x.hm = isFinite(x.hm) ? Math.max(0, Math.round(+x.hm)) : undefined;   // Höhenmeter
    /* Routenpunkte [lat, lon] (alt) oder [lat, lon, t, alt] (seit 2026-11-28): t = Sekunden ohne Pausen, alt = Höhe in m oder null */
    function zahl(v){ return typeof v === "number" && isFinite(v); }
    x.pts = (Array.isArray(x.pts) ? x.pts : []).filter(function(p){ return Array.isArray(p) && zahl(+p[0]) && zahl(+p[1]) && p[0] !== null && p[1] !== null; }).map(function(p){
      return zahl(p[2]) ? [+p[0], +p[1], Math.max(0, Math.round(p[2])), zahl(p[3]) ? Math.round(p[3]) : null] : [+p[0], +p[1]];
    });
    if(x.pz != null) x.pz = Array.isArray(x.pz) ? x.pz.filter(function(q){ return Array.isArray(q) && zahl(q[0]) && zahl(q[1]) && q[1] > 0; }).map(function(q){ return [Math.round(q[0]), Math.round(q[1])]; }) : undefined;
    if(x.abbr !== undefined && !zahl(x.abbr)) x.abbr = undefined;
    if(x.naht !== undefined) x.naht = x.naht && zahl(x.naht.t) && zahl(x.naht.s) && x.naht.s >= 0 ? { t:x.naht.t, s:x.naht.s } : undefined;   // Lücke eines verbundenen Laufs
    if(x.ab !== undefined) x.ab = abSauber(x.ab);   // Intervalle (js/16c-laufart.js)
    if(x.typ !== undefined && typeof x.typ !== "string") x.typ = undefined;
    if(x.uhrId !== undefined && typeof x.uhrId !== "string") x.uhrId = undefined;   // mit einem Uhr-Lauf zusammengeführt (js/26-uhr.js)
    if(x.termin !== undefined && typeof x.termin !== "string"){ x.termin = undefined; x.terminArt = undefined; }   // Test 23, H: Lauf-Termin an einem anderen Tag der Woche
    if(x.hr && x.hr.serie != null) x.hr.serie = Array.isArray(x.hr.serie) ? x.hr.serie.filter(function(q){ return Array.isArray(q) && zahl(q[0]) && zahl(q[1]) && q[1] >= 25 && q[1] <= 250; }).map(function(q){ return [Math.round(q[0]), Math.round(q[1])]; }) : undefined;
  });
}
/* Test 26, B1: ein einzelner kaputter Eintrag (null, Zahl, Text, {} ohne id) darf die App nicht lahmlegen.
   Listen behalten nur Objekte; was Seiten zwingend brauchen (id, ids, items, ex), wird ergänzt oder der Eintrag fällt weg.
   Läuft beim Einlesen einer Sicherung und bei jedem Start, sodass sich ein schon gespeicherter kaputter Stand selbst heilt. */
function rohSaeubern(p){
  function ob(x){ return !!x && typeof x === "object" && !Array.isArray(x); }
  function liste(o, k, mehr){ if(o && Array.isArray(o[k])) o[k] = o[k].filter(function(x){ return ob(x) && (!mehr || mehr(x)); }); else if(o && o[k] != null) delete o[k]; }
  function mitId(x){ return typeof x.id === "string" && x.id !== ""; }
  function strListe(x, k){ x[k] = Array.isArray(x[k]) ? x[k].filter(function(v){ return typeof v === "string"; }) : []; return true; }
  function objListe(x, k){ x[k] = Array.isArray(x[k]) ? x[k].filter(ob) : []; return true; }
  liste(p, "workouts", function(x){ return mitId(x) && objListe(x, "items"); });   // Timer und eigene Workouts: ohne id nicht zu öffnen, items muss eine Liste sein
  liste(p, "myWorkouts", function(x){ return mitId(x) && objListe(x, "items"); });
  ["blocks", "customEx", "history"].forEach(function(k){ liste(p, k); });
  if(p.settings == null) return;
  if(!ob(p.settings)){ delete p.settings; return; }
  var s = p.settings;
  liste(s, "stPlaene", function(x){ return mitId(x) && strListe(x, "ids"); });
  liste(s, "programme", function(x){   // Test 27, G1: auch Wochentage und Name - ohne tage[] lässt sich „Trainingsplan“ nicht öffnen
    if(typeof x.name !== "string") x.name = "";
    x.tage = Array.isArray(x.tage) ? x.tage.filter(function(d){ return typeof d === "number" && d >= 0 && d <= 6; }) : [];
    return mitId(x) && strListe(x, "items");
  });
  liste(s, "einheiten", function(x){ if(!Array.isArray(x.ex)) x.ex = []; x.ex = x.ex.filter(function(u){ if(!ob(u)) return false; if(!Array.isArray(u.s)) u.s = []; return true; }); return true; });
  liste(s, "runs");
  if(s.kalender != null && !ob(s.kalender)) delete s.kalender;
  if(s.kalender) liste(s.kalender, "e");
  if(s.studio != null && !ob(s.studio)) delete s.studio;
  if(s.studio) Object.keys(s.studio).forEach(function(k){ if(!ob(s.studio[k])) delete s.studio[k]; else if(s.studio[k].log != null && !Array.isArray(s.studio[k].log)) delete s.studio[k].log; });
}
/* Felder einer Übung, die jeder BLOC für sich haben kann (p.werte[id], siehe 07-studio.js) */
var STUDIO_JE_BLOC = ["kg", "pause", "ziel", "timer", "erhoeht", "manuell", "tippRuhe", "zielBasis", "ruecknahmeKg", "ruecknahmeN", "satzPlus", "vorStufe", "kalibriert", "kalibriertRunde"];
/* Allzeit-Bestwerte (Test 11, B): e.best hält die Werte der Runden, die aus dem Log gefallen sind.
   Vor Test 30 standen dort auch Sekunden unter „wdh“: bei Übungen nach Zeit gehören sie zu sek und zsum */
function studioBestAlt(b, zeit){ return b && zeit && b.sek == null ? Object.assign({}, b, { sek:b.wdh || 0, zsum:b.wsum || 0, wdh:0, wsum:0 }) : b; }
function studioBestMerge(a, b){
  if(!b) return a;
  var o = Object.assign({}, a);
  if((b.kg || 0) > (o.kg || 0)){ o.kg = b.kg; o.wBest = b.wBest || 0; } else if(b.kg === o.kg) o.wBest = Math.max(o.wBest || 0, b.wBest || 0);
  if((b.kg3 || 0) > (o.kg3 || 0)){ o.kg3 = b.kg3; o.wBest3 = b.wBest3 || 0; } else if(b.kg3 === o.kg3) o.wBest3 = Math.max(o.wBest3 || 0, b.wBest3 || 0);
  ["rm", "vol", "wdh", "wsum", "rm3", "sek", "zsum"].forEach(function(f){ o[f] = Math.max(o[f] || 0, b[f] || 0); });
  return o;
}
/* Aus einem gelesenen Stand (localStorage, Sicherungsdatei, Schnappschuss) die Datenbank bauen */
function dbAusRoh(parsed){
  var db = defaultDB();
  if(!parsed || typeof parsed !== "object" || Array.isArray(parsed)) parsed = {};
  rohSaeubern(parsed);
  if(parsed && typeof parsed === "object"){ idBereinigen(parsed); if(parsed.settings) streckenSauber(parsed.settings.runs); }
  db.blocks = Array.isArray(parsed.blocks) ? parsed.blocks : [];
  db.workouts = Array.isArray(parsed.workouts) ? parsed.workouts : [];
  db.myWorkouts = Array.isArray(parsed.myWorkouts) ? parsed.myWorkouts : [];
  db.customEx = Array.isArray(parsed.customEx) ? parsed.customEx : [];
  db.history = Array.isArray(parsed.history) ? parsed.history : [];
  if(parsed.settings) Object.assign(db.settings, parsed.settings);
  pruneHistory(db);
  if(db.settings.bereicheV !== 3){   // einmalig: der Timer ist wieder ein eigener Bereich - bei bestehender Reihenfolge direkt nach Studio einsortieren, sonst Standard
    /* kein selArr: die Funktion steht erst in 02-bibliothek.js, beim Laden gibt es sie hier noch nicht */
    var br0 = db.settings.bereicheV === 2 && Array.isArray(db.settings.bereiche) ? db.settings.bereiche.slice() : [];
    if(!br0.length) br0 = ["lib", "timer", "intervall", "run", "warm"];
    else if(br0.indexOf("intervall") < 0){ var nach = br0.indexOf("timer") > -1 ? br0.indexOf("timer") : br0.indexOf("lib"); br0.splice(nach + 1, 0, "intervall"); }
    db.settings.bereiche = br0; db.settings.bereicheV = 3;
  }
  if(db.settings.bereicheV !== 4){   // einmalig: Mobility & Stretch ist eine Listenkachel wie die anderen (sortierbar); sie bleibt zunächst direkt unter Workout
    /* kein selArr: die Funktion steht erst in 02-bibliothek.js, beim Laden gibt es sie hier noch nicht */
    var br4 = (Array.isArray(db.settings.bereiche) ? db.settings.bereiche : []).filter(function(k){ return k !== "warm"; }), pos4 = -1;
    br4.forEach(function(k, i){ if(k === "lib" || k === "timer" || k === "katalog") pos4 = i; });
    br4.splice(pos4 + 1, 0, "warm");
    db.settings.bereiche = br4; db.settings.bereicheV = 4;
  }
  db.settings.theme = migrateTheme(db.settings.theme);
  db.settings.soundStyle = migrateSound(db.settings.soundStyle);
  /* Sprachansagen halten auf den meisten Handys Musik anderer Apps (Spotify) an -
     deshalb einmalig aus; wer sie will, schaltet sie bewusst wieder ein */
  if(!db.settings.voiceMix){ db.settings.voice = false; db.settings.voiceMix = true; }
  if(!db.settings.voiceV){ db.settings.voice = false; db.settings.voiceV = 1; }   // Kevin 28.12.: Ansagen der Übungen sind ab Werk aus (vorher bei neuen Geräten an)
  delete db.settings.lockScreen;   // „Anzeige auf dem Sperrbildschirm“ gibt es nicht mehr
  migrateExIds(db);
  dbMigrieren(db, +parsed.v || 1);
  blocWerteMigrieren(db);
  blocKopienZusammen(db);
  return db;
}
/* Test 10, V1: einmalig die vorhandenen Runden ihrem BLOC zuordnen (l.b), soweit ein gespeichertes Training das belegt; der Rest bleibt ohne Zuordnung und gilt für alle BLOCs */
function blocWerteMigrieren(db){
  var s = db.settings; if(s.blocWerteV === 2) return;
  function tag(ts){ var d = new Date(ts); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); }
  var plaene = {}; (Array.isArray(s.stPlaene) ? s.stPlaene : []).forEach(function(p){ if(p && p.id) plaene[p.id] = 1; });
  if(s.blocWerteV !== 1) (Array.isArray(s.einheiten) ? s.einheiten : []).slice().sort(function(a, b){ return (a.at || 0) - (b.at || 0); }).forEach(function(x){
    if(!x || !x.plan || !plaene[x.plan]) return;
    (x.ex || []).forEach(function(u){
      var e = s.studio && s.studio[u.id]; if(!e || !Array.isArray(e.log) || !(u.s || []).length) return;
      for(var i = 0; i < e.log.length; i++){ var l = e.log[i]; if(l && l.b == null && tag(l.at) === x.tag){ l.b = x.plan; break; } }
    });
  });
  /* Test 11, A: steckt eine Übung in mehreren BLOCs, bekommt jeder BLOC Gewicht und Ziel aus seiner eigenen letzten Runde (nicht die Werte des zuletzt trainierten BLOCs) */
  var st = s.studio && typeof s.studio === "object" && !Array.isArray(s.studio) ? s.studio : {}, pl = (Array.isArray(s.stPlaene) ? s.stPlaene : []).filter(function(p){ return p && Array.isArray(p.ids); });
  Object.keys(st).forEach(function(id){
    var e = st[id], drin = pl.filter(function(p){ return p.ids.indexOf(id) > -1; });
    if(!e || !Array.isArray(e.log) || drin.length < 2) return;
    drin.forEach(function(p){
      if(p.werte && p.werte[id]) return;
      var w = blocWerteAusLog(e, p.id); if(!w) return;
      if(!p.werte || typeof p.werte !== "object") p.werte = {};
      p.werte[id] = w;
    });
  });
  s.blocWerteV = 2;
}
/* Test 12, A: beim Start eines geplanten BLOCs entstandene stille Kopien einmalig zurückführen. Nur unveränderte Kopien (gleicher Name, keine neue Übung);
   Runden, Trainings, Termine, Pläne und Favoriten zeigen danach auf das Original, dessen eigene Werte bleiben. */
function blocKopienZusammen(db){
  var s = db.settings; if(s.blocKopienV === 1) return;
  s.blocKopienV = 1;
  if(!Array.isArray(s.stPlaene)) return;
  var pl = s.stPlaene, my = Array.isArray(db.myWorkouts) ? db.myWorkouts : [], karte = {}, n = 0;
  var st = s.studio && typeof s.studio === "object" && !Array.isArray(s.studio) ? s.studio : {};
  pl.forEach(function(q){
    if(!q || !Array.isArray(q.ids) || String(q.fromWo || "").indexOf("my:") !== 0) return;
    var mw = my.filter(function(m){ return m && m.id === q.fromWo.slice(3); })[0];
    var o = mw && mw.fromPlan ? pl.filter(function(x){ return x && x.id === mw.fromPlan; })[0] : null;
    if(!o || o === q || !Array.isArray(o.ids) || o.name !== q.name || !q.ids.every(function(id){ return o.ids.indexOf(id) > -1; })) return;
    o.ids.forEach(function(id){   // das Original behält seine Werte, auch wenn danach die Runden der Kopie dazukommen
      var e = st[id]; if(!e || !Array.isArray(e.log) || (o.werte && o.werte[id])) return;
      var w = blocWerteAusLog(e, o.id); if(w){ if(!o.werte || typeof o.werte !== "object") o.werte = {}; o.werte[id] = w; }
    });
    karte[q.id] = o.id; n++;
  });
  if(!n) return;
  function neu(id){ return karte[id] || id; }
  Object.keys(st).forEach(function(id){ ((st[id] && st[id].log) || []).forEach(function(l){ if(l && karte[l.b]) l.b = karte[l.b]; }); });
  (Array.isArray(s.einheiten) ? s.einheiten : []).forEach(function(x){ if(x && karte[x.plan]) x.plan = karte[x.plan]; });
  ((s.kalender && Array.isArray(s.kalender.e)) ? s.kalender.e : []).forEach(function(e){ if(e && e.art === "plan" && karte[e.ref]) e.ref = karte[e.ref]; });
  (Array.isArray(s.programme) ? s.programme : []).forEach(function(p){
    if(!p || !Array.isArray(p.items)) return;
    p.items = p.items.map(function(r){ var a = String(r); return a.indexOf("plan:") === 0 ? "plan:"+neu(a.slice(5)) : r; }).filter(function(r, i, l){ return l.indexOf(r) === i; });
  });
  if(Array.isArray(s.favs)) s.favs = s.favs.map(function(f){ var a = String(f); return a.indexOf("plan:") === 0 ? "plan:"+neu(a.slice(5)) : f; }).filter(function(f, i, l){ return l.indexOf(f) === i; });
  my.forEach(function(m){ if(m && karte[m.fromPlan]) m.fromPlan = karte[m.fromPlan]; });
  s.stPlaene = pl.filter(function(q){ return !(q && karte[q.id]); });
  s.stPlaene.forEach(function(q){ if(Array.isArray(q.folge)) q.folge = q.folge.map(neu).filter(function(x, i, l){ return x !== q.id && l.indexOf(x) === i; }); });
}
/* Eigene Werte eines BLOCs aus seinen Runden: Arbeitsgewicht und Wiederholungen der letzten Runde, die meisten Sätze der letzten drei. Passt das bisherige Ziel, bleibt es.
   w.manuell = letzte eigene Runde: bis zum nächsten Training gibt es aus den übernommenen Werten keinen Runter-Tipp. */
function blocWerteAusLog(e, pid){
  function arbeit(l){ return ((l && l.s) || []).filter(function(x){ return Array.isArray(x) && x[2] !== "w" && x[2] !== "d" && x[2] !== "x"; }); }
  var r = e.log.filter(function(l){ return l && l.b === pid && arbeit(l).length; });
  if(!r.length) return null;
  var l = r[r.length-1], a = arbeit(l);
  if(a.some(function(x){ return x[4] === 1; })) return null;   // Übung nach Zeit: dort gibt es kein Gewichts-/Wdh.-Ziel abzuleiten
  var n = {}, kg = null;
  a.forEach(function(x){ n[x[0]] = (n[x[0]] || 0) + 1; });
  Object.keys(n).forEach(function(q){ if(kg === null || n[q] > n[kg] || (n[q] === n[kg] && +q > +kg)) kg = q; });
  kg = +kg;
  var w0 = a.filter(function(x){ return x[0] === kg; }).map(function(x){ return x[1]; }).sort(function(p, q){ return p - q; }), wdh = w0[Math.floor((w0.length - 1)/2)];
  var saetze = Math.max.apply(null, r.slice(-3).map(function(x){ return arbeit(x).length; })), alt = e.ziel || {};
  if(alt.wdh > 0 && wdh >= Math.max(Math.min(5, alt.wdh), alt.wdh - 2) && wdh <= alt.wdh + 2) wdh = alt.wdh;
  var o = {};
  ["pause", "timer", "kalibriert", "kalibriertRunde"].forEach(function(f){ if(e[f] !== undefined) o[f] = JSON.parse(JSON.stringify(e[f])); });
  if(kg > 0) o.kg = kg; else if(e.kg !== undefined) o.kg = e.kg;
  o.ziel = { saetze:Math.min(20, saetze), wdh:wdh };
  o.manuell = Math.max(+e.manuell || 0, l.at || 0);
  return o;
}
function loadDB(){
  try{
    var raw = localStorage.getItem(DB_KEY);
    if(!raw) return frischDB();
    return dbAusRoh(JSON.parse(raw));
  }catch(e){
    /* Nicht lesbar: den Rohtext beiseitelegen, bevor der nächste save() ihn überschreibt (nur die erste Rettung bleibt liegen) */
    try{
      var roh0 = localStorage.getItem(DB_KEY);
      if(roh0 && !localStorage.getItem(DB_KEY + "-defekt")){ localStorage.setItem(DB_KEY + "-defekt", roh0); DB_GERETTET = true; }
    }catch(e2){}
    return defaultDB();
  }
}var DB_GERETTET = false;   // true: der gespeicherte Stand war nicht lesbar; der Rohtext liegt unter DB_KEY + "-defekt"

/* Erster Start auf diesem Gerät = noch nichts gespeichert. Nur dann zeigt BLOC die Einführung von selbst;
   wer die App schon eingerichtet hat, findet sie in den Einstellungen. */
var ERSTER_START = (function(){ try{ return !localStorage.getItem(DB_KEY); }catch(e){ return false; } })();
/* Test 28, M3: zwei Fenster (Browser-Tab und installierte App, zwei Tabs) – ein Stempel neben dem Stand zeigt, ob ein anderes Fenster inzwischen gespeichert hat.
   Dann nie still überschreiben: ruhige Seiten übernehmen den neuen Stand, sonst fragt BLOC vor dem Speichern (fensterKonflikt in 03-router.js). */
var DB_STAND_KEY = DB_KEY + "-stand", FENSTER_SYNC = true;
function standLesen(){ try{ return localStorage.getItem(DB_STAND_KEY) || ""; }catch(e){ return ""; } }
function standNeu(){ try{ var s0 = Date.now().toString(36)+"-"+Math.random().toString(36).slice(2, 8); localStorage.setItem(DB_STAND_KEY, s0); dbStand = s0; }catch(e){ dbStand = standLesen(); } }
var dbStand = standLesen();
var state = { db: loadDB() };

/* Speichern kann scheitern (Speicher voll, privates Fenster): dann nicht still „gespeichert“ vortäuschen, sondern warnen
   (höchstens alle 30 s, der Lauf schreibt alle paar Sekunden). Gibt true zurück, wenn es geklappt hat. */
var speichernWarnung = 0, saveOk = true;   // saveOk: hat das letzte save() geklappt? (Test 23, E: keine Erfolgsmeldung, wenn nicht)
function save(){
  var st0 = FENSTER_SYNC ? standLesen() : "";   // Test 28, M3: ein anderes Fenster hat gespeichert – erst fragen (kein Stempel, z. B. nach „Alle Daten löschen“: nichts Fremdes)
  if(st0 && st0 !== dbStand && typeof fensterKonflikt === "function"){ fensterKonflikt(); return true; }
  try{ localStorage.setItem(DB_KEY, JSON.stringify(state.db)); saveOk = true; standNeu(); return true; }
  catch(e){
    saveOk = false;
    if(Date.now() - speichernWarnung > 30000 && !document.querySelector(".toast-knopf")){   // eine Meldung mit Knopf (z. B. „Jetzt als Datei sichern“) nicht überdecken (Test 24, B)
      speichernWarnung = Date.now();
      if(typeof showToast === "function") showToast(t("speichernFehler"));
    }
    return false;
  }
}
var speichereDB = save;   // für Stellen, die ein eigenes lokales save() haben (renderWorkoutEdit)
/* IDs zusammengelegter Übungen (EX_ALIAS) überall umschreiben: Favoriten, Ausblendungen, eigene Workouts und Blöcke, seit Test 32 auch
   BLOCs, Logbuch, gespeicherte Trainings, Verlauf und Merker der Uhr. Trainingspläne und Kalender verweisen nur auf BLOCs und Workouts.
   Läuft bei jedem Laden und beim Einlesen einer Sicherung; ohne alte IDs ändert sich nichts. */
function exIdNeu(id){ return typeof id === "string" && Object.prototype.hasOwnProperty.call(EX_ALIAS, id) ? EX_ALIAS[id] : id; }
function migrateExIds(db){
  var neu = exIdNeu;
  function uniq(a){ return a.filter(function(x, i){ return a.indexOf(x) === i; }); }
  var st = db.settings;
  if(Array.isArray(st.exFavs)) st.exFavs = uniq(st.exFavs.map(neu));
  if(Array.isArray(st.hiddenLib)) st.hiddenLib = uniq(st.hiddenLib.map(function(k){ return k.indexOf("ex:")===0 ? "ex:"+neu(k.slice(3)) : k; }));
  (db.myWorkouts || []).forEach(function(mw){
    (mw.items || []).forEach(function(it, i){
      if(typeof it === "string") mw.items[i] = neu(it);
      else if(it && it.ex) it.ex = neu(it.ex);
    });
  });
  (db.blocks || []).forEach(function(b){ if(b.ex) b.ex = neu(b.ex); });
  exVerlaufUmschreiben(db, neu);
}
/* Test 32, 4: eine ersetzte Übung nimmt ihren Verlauf mit. Hat die neue Übung schon ein Logbuch, werden beide nach Datum zusammengelegt.
   Die Werte der neuen Übung bleiben; BLOCs, die bisher mit den Werten der alten liefen, behalten diese als eigene Werte (p.werte). */
function exVerlaufUmschreiben(db, neu){
  var s = db.settings, st = s.studio && typeof s.studio === "object" ? s.studio : {}, plaene = Array.isArray(s.stPlaene) ? s.stPlaene : [];
  function ob(x){ return !!x && typeof x === "object" && !Array.isArray(x); }
  function kopie(v){ return v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v; }
  function saetze(l){ return (l && Array.isArray(l.s) && l.s) || []; }
  function jeBloc(e){ var o = {}; STUDIO_JE_BLOC.forEach(function(k){ if(e[k] !== undefined) o[k] = kopie(e[k]); }); return o; }
  function leer(o){ return !Object.keys(o).length; }
  function stufe(e, id){ if(ob(e) && e.vorStufe){ e.vorStufe = neu(e.vorStufe); if(e.vorStufe === id) delete e.vorStufe; } }
  function zeit(e){ var l = (e.log || []).filter(function(x){ return saetze(x).length; }).pop(); return saetze(l).some(function(x){ return x[4] === 1; }); }
  var quellen = {}; Object.keys(st).forEach(function(id){ if(ob(st[id])) quellen[neu(id)] = (quellen[neu(id)] || 0) + 1; });
  /* BLOCs: Reihenfolge, Werte, Modus und Verbindungen. Steht die neue Übung schon im selben BLOC, bleibt sie nur einmal, an der ersten Stelle */
  plaene.forEach(function(p){
    if(!p || !Array.isArray(p.ids)) return;
    var war = p.ids.slice(), ids = [], blk = {};
    if(!war.some(function(id){ return neu(id) !== id; })) return;
    war.forEach(function(id){
      var n = neu(id); if(ids.indexOf(n) > -1) return;
      ids.push(n); if(ob(p.blk) && p.blk[id]) blk[n] = p.blk[id];
      if(n === id || war.indexOf(n) > -1) return;   // die neue Übung ist schon im BLOC: ihre Werte gelten
      var eigen = ob(p.werte) && ob(p.werte[id]) ? p.werte[id] : quellen[n] > 1 && ob(st[id]) ? jeBloc(st[id]) : null;   // haben beide Übungen Werte, behält der BLOC die, mit denen er bisher lief
      if(eigen && (!leer(eigen) || eigen === (p.werte || {})[id])){ if(!ob(p.werte)) p.werte = {}; p.werte[n] = eigen; } else if(ob(p.werte)) delete p.werte[n];   // auch leere eigene Werte bleiben: der BLOC lief mit der Vorgabe
      if(ob(p.modus)){ if(p.modus[id]) p.modus[n] = p.modus[id]; else delete p.modus[n]; }
      if(ob(p.einheit)){ if(p.einheit[id]) p.einheit[n] = p.einheit[id]; else delete p.einheit[n]; }
    });
    p.ids = ids;
    if(ob(p.blk)) p.blk = blk;
    ["werte", "modus", "einheit"].forEach(function(f){ if(ob(p[f])) Object.keys(p[f]).forEach(function(id){ if(neu(id) !== id) delete p[f][id]; }); });
  });
  plaene.forEach(function(p){ if(p && ob(p.werte)) Object.keys(p.werte).forEach(function(id){ stufe(p.werte[id], id); }); });
  /* Logbuch, Bestwerte und Notiz */
  Object.keys(st).forEach(function(id){
    var n = neu(id); if(n === id || !ob(st[id])) return;
    var a = st[id], b = ob(st[n]) ? st[n] : null;
    (a.log || []).forEach(function(l){ if(l && !l.von) l.von = id; });
    delete st[id];
    if(!b){ st[n] = a; return; }
    var neuLog = Array.isArray(b.log) ? b.log : [], trainiert = neuLog.some(function(l){ return saetze(l).length; }), best = a.best || b.best;
    if(best) b.best = studioBestMerge(studioBestAlt(b.best, zeit(b)) || {}, studioBestAlt(a.best, zeit(a)));
    b.log = neuLog.concat(a.log || []).map(function(l, i){ return [l, i]; }).sort(function(x, y){ return ((x[0] && x[0].at) || 0) - ((y[0] && y[0].at) || 0) || x[1] - y[1]; }).map(function(x){ return x[0]; });
    if(a.zuletzt > (b.zuletzt || 0)) b.zuletzt = a.zuletzt;
    var na = String(a.notiz || "").trim(), nb = String(b.notiz || "").trim();
    if(na && nb.indexOf(na) < 0) b.notiz = nb ? nb+"\n"+na : a.notiz;
    if(leer(jeBloc(b))) Object.assign(b, jeBloc(a));   // die neue Übung hat noch keine Werte: die der alten gelten weiter
    if(!trainiert) Object.keys(a).forEach(function(k){ if(b[k] === undefined && STUDIO_JE_BLOC.indexOf(k) < 0) b[k] = a[k]; });
  });
  Object.keys(st).forEach(function(id){ stufe(st[id], id); });
  /* Gespeicherte Trainings: stand beides drin, werden die Sätze aneinandergehängt */
  (Array.isArray(s.einheiten) ? s.einheiten : []).forEach(function(x){
    if(!x || !Array.isArray(x.ex) || !x.ex.some(function(u){ return u && neu(u.id) !== u.id; })) return;
    var da = {};
    x.ex = x.ex.filter(function(u){
      if(!u || !u.id) return !!u;
      u.id = neu(u.id);
      if(!da[u.id]){ da[u.id] = u; return true; }
      da[u.id].s = saetze(da[u.id]).concat(saetze(u)); if(u.rekord) da[u.id].rekord = true;
      return false;
    });
  });
  (Array.isArray(db.history) ? db.history : []).forEach(function(e){ if(e && Array.isArray(e.ex) && e.ex.some(function(x){ return neu(x) !== x; })) e.ex = e.ex.map(neu).filter(function(x, i, l){ return l.indexOf(x) === i; }); });
  /* Merker des Tages und der Uhr: sonst zählt ein Satz doppelt, wenn die Uhr ihn noch einmal liefert */
  if(ob(s.satzBasis)) Object.keys(s.satzBasis).forEach(function(id){
    var n = neu(id), a = s.satzBasis[id], b = s.satzBasis[n]; if(n === id) return;
    if(ob(a) && ob(b) && a.tag === b.tag) b.n = (+b.n || 0) + (+a.n || 0); else if(!ob(b)) s.satzBasis[n] = a;
    delete s.satzBasis[id];
  });
  if(Array.isArray(s.uhrEin)) s.uhrEin.forEach(function(e){
    if(!Array.isArray(e) || typeof e[0] !== "string") return;
    var k = e[0].split("|"); if(k.length > 3 && neu(k[1]) !== k[1]){ k[1] = neu(k[1]); e[0] = k.join("|"); }
  });
}

/* ============ Sprache (Deutsch / Englisch) ============ */
var I18N = window.BLOC_TEXTE;   // Texte stehen in texte.js (ein Schlüssel pro Zeile)
var SOUND_LABELS_EN = {
  klangschale:"Singing bowl", triangel:"Triangle"
};
/* Ohne eigene Einstellung gilt die Sprache des Geräts */
function currentLang(){
  var l = state.db.settings.lang;
  if(l === "de" || l === "en") return l;
  var q = /[?&]lang=(de|en)(?:&|#|$)/.exec(location.search);   // ?lang=de: feste Sprache ohne Einstellung (z. B. für den Schnelltest)
  if(q) return q[1];
  return /^de/i.test(navigator.language || "") ? "de" : "en";
}
/* Sprache der Ansagen (Lauf, Rad, Coach): Voreinstellung Englisch, auch bei deutscher App (Kevin 2026-12-22); settings.ansLang = "en" | "app" */
function ansLang(){ return state.db.settings.ansLang === "app" ? currentLang() : "en"; }
function tA(key, vars){ return tIn(ansLang(), key, vars); }
function t(key, vars){ return tIn(currentLang(), key, vars); }
function tIn(lang, key, vars){
  var s = I18N[lang][key];
  if(s == null) s = I18N.de[key];
  if(vars && typeof s === "string") s = s.replace(/\{(\w+)\}/g, function(m, k){ return vars[k] != null ? vars[k] : m; });
  return s;
}
function soundLabel(key){
  var st = SOUND_STYLES[key] || SOUND_STYLES.klangschale;
  return (currentLang() === "en" && SOUND_LABELS_EN[key]) || st.label;
}
function applyLang(){
  document.documentElement.lang = currentLang();
  try{ if(typeof paNamenSprache === "function") paNamenSprache(); }catch(e){}   // Test 8 T5: erzeugte Plannamen in der neuen Sprache
}

/* ============ Helpers ============ */
/* Millisekunden als Uhrzeit: „1:05“, ab einer Stunde „1:02:05“ (Lauf, Statistik) */
function fmtUhr(ms){
  var s = Math.max(0, Math.floor(ms/1000)), h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60;
  return (h ? h+":"+(m<10?"0":"")+m : m)+":"+(x<10?"0":"")+x;
}
/* Test 16, F: Pace und Kilometerzeiten runden kaufmännisch wie die Ansage; die laufende Uhr bleibt bei fmtUhr */
function fmtUhrRund(ms){ return fmtUhr(Math.round(ms/1000)*1000); }
function fmtTime(totalSec){
  totalSec = Math.max(0, Math.round(totalSec));
  var m = Math.floor(totalSec/60), s = totalSec%60;
  return m + ":" + (s<10?"0":"") + s;
}
/* Kurzform für Karten: „12:20 Min“ bricht nicht mehr mit einem einzelnen „Sek“ um (ab einer Stunde wie fmtDuration) */
function fmtDauerKurz(totalSec){
  totalSec = Math.max(0, Math.round(totalSec));
  if(totalSec >= 3600) return fmtDuration(totalSec);
  var s = totalSec%60;
  return Math.floor(totalSec/60) + ":" + (s<10?"0":"") + s + " " + t("unitMin");   // geschütztes Leerzeichen: „12:20 Min“ bricht nie in der Mitte um
}
function fmtDuration(totalSec){
  totalSec = Math.max(0, Math.round(totalSec));
  var h = Math.floor(totalSec/3600), m = Math.floor((totalSec%3600)/60), s = totalSec%60;
  if(h>0) return h+" "+t("unitH")+" " + m + " "+t("unitMin");
  if(m>0) return m + " "+t("unitMin") + (s>0? " "+s+" "+t("unitSec") : "");
  return s + " "+t("unitSec");
}
function blockDuration(b){
  var n = b.reps * b.workSec;
  for(var q = 0; q < b.reps - 1; q++) n += blockPauseNach(b, q);
  return n;
}
/* Pause nach Intervall q (ab 0). Zeit-Übung im BLOC (b.je = Wiederholungen je Satz und Seite, siehe zeitBlock): im Satz die kurze Pause,
   zwischen links und rechts der Seitenwechsel, erst nach dem ganzen Satz die Satzpause. Alle anderen Blöcke: immer restSec. */
function blockPauseNach(b, q){
  if(!b.je || (q + 1) % (b.je*(b.sides ? 2 : 1)) === 0) return b.restSec;
  return (q + 1) % b.je === 0 ? b.wechsel : b.jePause;
}
function findBlock(id){
  for(var i=0;i<state.db.blocks.length;i++) if(state.db.blocks[i].id===id) return state.db.blocks[i];
  var zw = (typeof neuEntwurf!=="undefined" && neuEntwurf && neuEntwurf.bloecke) || [];
  for(var j=0;j<zw.length;j++) if(zw[j].id===id) return zw[j];
  return (typeof libBlockCache!=="undefined" && libBlockCache[id]) || null;
}
function findWorkout(id){
  for(var i=0;i<state.db.workouts.length;i++) if(state.db.workouts[i].id===id) return state.db.workouts[i];
  return null;
}
/* Einträge eines Timer-Workouts mit Wiederholungen („3 × Block A, 2 × Block B“): jeder Eintrag steht `times`-mal hintereinander (1 bis 99);
   die „Pause nach dem Block“ gilt auch zwischen den Wiederholungen, nach der letzten Wiederholung des letzten Eintrags gibt es keine. */
function workoutItems(w){
  var out = [];
  (w.items || []).forEach(function(it){
    var n = Math.max(1, Math.min(99, Math.round(+it.times) || 1));
    for(var k = 0; k < n; k++) out.push(it);
  });
  return out;
}
function workoutDuration(w){
  var total = 0, items = workoutItems(w);
  for(var i=0;i<items.length;i++){
    var b = findBlock(items[i].blockId);
    if(!b) continue;
    total += blockDuration(b);
    if(i < items.length-1) total += (items[i].restAfterSec||0);
  }
  return total;
}
function esc(str){
  return String(str==null?"":str).replace(/[&<>"']/g, function(c){
    return ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c];
  });
}


/* Verlauf-Hilfen: loadDB (oben) ruft pruneHistory schon beim Laden auf. Alles, was dafür gebraucht wird, steht deshalb in diesem ersten Teil -
   in einem späteren Teil wäre es beim Laden noch nicht da, und loadDB würde (wegen try/catch unbemerkt) mit leeren Standarddaten starten. */
/* Achtung: pruneHistory läuft schon in loadDB, also bevor diese Zeile ausgeführt wird - deshalb eine Funktion
   statt einer Variablen (eine var wäre dann noch undefined, und der ganze Verlauf fiele beim Laden weg) */
function histKeepDays(){ return 31; }   // für die Statistik der letzten Wochen; „Überrasch mich“ schaut nur auf wenige Tage zurück
/* Bereich eines Eintrags: b = "lib" (Air) | "intervall" (Timer) | "timer" (Studio) | "warm" (Mobility & Stretch) | "run". Ältere Einträge ohne b werden geschätzt
   (Timer-Workouts und Blöcke, die vor 2026-10-07 gelaufen sind, stehen als Air). */
/* Test 28, M4: Name für Listen – ein leerer Plan- oder BLOC-Name (z. B. aus einer fremden Sicherung) erscheint als „Plan ohne Namen“ bzw. „BLOC ohne Namen“ */
function nameOder(n, k){ return typeof n === "string" && n.trim() ? n : t(k || "planOhneNamen"); }
function bereichVonEintrag(e){ return e.b || (e.studio ? "timer" : (e.ex && e.ex.length ? "lib" : "run")); }
function wocheKey(ts){
  var d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);
}
function pruneHistory(db){
  var since = Date.now() - histKeepDays()*86400000;
  var sw = db.settings && (db.settings.statW || (db.settings.statW = {}));
  if(sw){
    var alt = (db.history || []).filter(function(e){ return e && e.at < since; });
    /* Test 19, A: Timer- und Katalog-Workouts bleiben schlank erhalten (Zeit, Dauer, Bereich, Quelle, Prozent, Termin), damit erledigte Termine und Trainingstage nicht nach einem Monat verschwinden.
       Läufe und Satz-Trainings haben ihre eigenen dauerhaften Listen. histAltAb: seit wann aufbewahrt wird; davor ist nichts bekannt (kalUnklar). */
    if(!(+db.settings.histAltAb > 0)) db.settings.histAltAb = since;
    alt.forEach(function(e){ if(!e.studio && bereichVonEintrag(e) !== "run") (Array.isArray(db.settings.histAlt) ? db.settings.histAlt : (db.settings.histAlt = [])).push([e.at, Math.round(+e.dur || 0), bereichVonEintrag(e), e.q || "", e.p == null ? 100 : e.p, e.tm || ""]); });
    if(Array.isArray(db.settings.histAlt) && db.settings.histAlt.length > 6000) db.settings.histAlt.splice(0, db.settings.histAlt.length - 6000);   // gut 20 Jahre bei 5 in der Woche
    if(alt.length){
      var woche = function(ts){ var k = wocheKey(ts); return sw[k] || (sw[k] = { bn:0, bs:0, a:{} }); };
      // bn/bs: Besuche aller Bereiche außer Run zusammen; a[bereich]: Besuche je Bereich (Run: jeder Lauf einzeln)
      besuche(alt.filter(function(e){ return bereichVonEintrag(e) !== "run"; })).forEach(function(b){ var w = woche(b.von); w.bn = (w.bn || 0) + 1; w.bs = (w.bs || 0) + b.s; });
      ["lib", "intervall", "timer", "warm", "run"].forEach(function(k){
        var l = alt.filter(function(e){ return bereichVonEintrag(e) === k; });
        (k === "run" ? l.map(function(e){ return besuche([e])[0]; }) : besuche(l)).forEach(function(b){
          var w = woche(b.von), a = w.a[k] || (w.a[k] = { n:0, s:0 }); a.n++; a.s += b.s;
        });
      });
    }
    var keys = Object.keys(sw).sort();
    while(keys.length > 1040) delete sw[keys.shift()];   // gut 20 Jahre; eine Woche ist nur wenige Byte groß
  }
  db.history = (db.history || []).filter(function(e){ return e && e.at >= since; })
    .map(function(e){ var x = { at:e.at, ex:e.ex || [], dur:+e.dur || 0 }; if(e.studio) x.studio = e.studio; if(e.b) x.b = e.b; if(e.q) x.q = e.q; if(e.p != null) x.p = e.p; if(e.tm) x.tm = e.tm; if(e.f) x.f = 1; if(e.iv >= 0) x.iv = e.iv; return x; });   // iv: Intervalle für Meine Woche
}
/* Alle Timer-Einträge (ohne Läufe und Satz-Trainings): Kurz-Verlauf und Archiv. q = Quelle (lib:, my:, tw:, plan:, „?“ = ohne), p = geschaffte Prozent (fehlt: alles), tm = Termin, aus dem gestartet wurde */
function timerAlle(){
  var alt = state.db.settings.histAlt;
  return (Array.isArray(alt) ? alt : []).map(function(a){ return { at:a[0], dur:a[1], b:a[2], q:a[3], p:a[4], tm:a[5], ex:[] }; })
    .concat((state.db.history || []).filter(function(x){ return x && !x.studio && bereichVonEintrag(x) !== "run"; }));
}
function besuchLuecke(){ return 2*60*60*1000; }   // bis 2 Stunden Abstand zählt die Zwischenzeit mit (Kevin 2026-12-17); Funktion statt Variable: loadDB läuft vor dieser Stelle
function eintragSpanne(e){
  var b = bereichVonEintrag(e), d = (+e.dur || 0)*1000;
  return (b === "timer" || b === "run") ? [e.at, e.at + d] : [e.at - d, e.at];
}
function besuche(list){
  var sp = list.map(function(e){ var x = eintragSpanne(e); return { von:x[0], bis:x[1], b:bereichVonEintrag(e) }; }).sort(function(a, b){ return a.von - b.von; }), out = [];
  sp.forEach(function(x){
    var l = out[out.length-1];
    if(l && x.von - l.bis <= besuchLuecke()){ l.bis = Math.max(l.bis, x.bis); l.n++; l.areas[x.b] = true; }
    else { var a = {}; a[x.b] = true; out.push({ von:x.von, bis:x.bis, n:1, areas:a }); }
  });
  out.forEach(function(b){ b.s = Math.max(0, (b.bis - b.von)/1000); });
  return out;
}

/* ---------- Das kleine i (Kevin 14.12.2026): Infos nicht als Textbalken, sondern als kleines i zum Aufziehen ----------
   Normalfall: dezent im Hintergrund, ohne Leuchten. Nur wenn etwas Akutes ansteht, das zu einer Handlung führt (opt.akut), pulsiert es.
   opt.einmal: reine Erklärung - ist sie einmal gelesen, verschwindet das i (settings.infoGelesen[id]).
   opt.knopf / opt.aktion: ein Knopf im aufgezogenen Teil; die Aktion läuft über infoIAktionen[id].
   Aufbau: <span class="info-i"> mit Knopf und Lasche; ein Tipp zieht die Lasche heraus, ein zweiter oder ein Tipp daneben schiebt sie zurück. */
var infoIAktionen = {};
function infoIGelesen(id){ var g = state.db.settings.infoGelesen; return !!(g && g[id]); }
function infoIHTML(id, text, opt){
  opt = opt || {};
  if(opt.einmal && infoIGelesen(id)) return "";
  if(opt.aktion) infoIAktionen[id] = opt.aktion;
  return '<span class="info-i'+(opt.akut ? ' akut' : '')+(opt.links ? ' links' : '')+(opt.klasse ? ' '+opt.klasse : '')+'" data-infoi="'+esc(id)+'"'+(opt.einmal ? ' data-infoeinmal' : '')+'>'+
    '<button type="button" class="ii-knopf" aria-expanded="false" aria-label="'+esc(t("infoI"))+'"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg></button>'+
    '<span class="ii-lasche" role="note">'+(text ? '<span class="ii-text">'+esc(text)+'</span>' : '')+
      (opt.knopf ? '<button type="button" class="ii-aktion" data-infoiaktion>'+esc(opt.knopf)+'</button>' : '')+'</span></span>';
}
function infoIZu(ausser){
  document.querySelectorAll(".card.hat-lasche").forEach(function(el){ el.classList.remove("hat-lasche"); });
  document.querySelectorAll(".info-i.offen").forEach(function(el){ if(el === ausser) return; el.classList.remove("offen"); var k = el.querySelector(".ii-knopf"); if(k) k.setAttribute("aria-expanded", "false"); });
}
document.addEventListener("click", function(e){
  var ii = e.target.closest ? e.target.closest(".info-i") : null;
  if(!ii){ infoIZu(null); return; }
  var id = ii.getAttribute("data-infoi");
  if(e.target.closest("[data-infoiaktion]")){
    e.stopPropagation(); infoIZu(null);
    if(infoIAktionen[id]) infoIAktionen[id]();
    return;
  }
  if(!e.target.closest(".ii-knopf")) return;
  e.stopPropagation(); e.preventDefault();
  infoIZu(ii);
  var auf = !ii.classList.contains("offen");
  ii.classList.toggle("offen", auf); ii.classList.remove("akut");
  var ka = ii.closest(".card"); if(ka) ka.classList.toggle("hat-lasche", auf);   // die Karte mit der offenen Lasche liegt über der nächsten
  var la = ii.querySelector(".ii-lasche");   // die Lasche bleibt ganz im Bild
  if(la){ la.style.translate = ""; if(auf){ var links = ii.getBoundingClientRect().left + la.offsetLeft, rechts = links + la.offsetWidth, rand = 12, dx = 0, bw = document.documentElement.clientWidth || window.innerWidth; if(rechts > bw - rand) dx = bw - rand - rechts; if(links + dx < rand) dx = rand - links; if(dx) la.style.translate = dx + "px 0"; } }   // ohne Skalierung gemessen (die Lasche zieht gerade auf)
  e.target.closest(".ii-knopf").setAttribute("aria-expanded", auf ? "true" : "false");
  if(auf && ii.hasAttribute("data-infoeinmal")){ var s = state.db.settings; (s.infoGelesen || (s.infoGelesen = {}))[id] = 1; save(); }
}, true);

/* Vor dem Sprung zu Quellen, Impressum & Co. merken, wo man war: „Zur App“ führt dorthin zurück (js/rechtsseiten.js) */
document.addEventListener("click", function(e){
  var a = e.target.closest ? e.target.closest("a[href]") : null;
  if(a && /^(quellen|impressum|privacy|lizenzen)\.html/.test(a.getAttribute("href"))){ try{ localStorage.setItem("bloc-zurueck", JSON.stringify({ h:location.hash, at:Date.now() })); }catch(x){} }
}, true);
