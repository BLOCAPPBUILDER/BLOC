"use strict";
/* ============ Install guide ============ */
function stepRow(n, text){
  return '<div class="step-row"><div class="step-num">'+n+'</div><div class="step-text">'+text+'</div></div>';
}
function renderInstallGuide(){
  var androidQuick = (isAndroid() && deferredInstallPrompt) ?
    '<div class="card" style="text-align:center;">'+
      '<button type="button" class="btn btn-primary" data-install-now>'+ICON_DOWNLOAD+' '+t("installNow")+'</button>'+
      '<div style="font-size:13px;color:var(--text-dim);margin-top:8px;">'+t("androidQuickNote")+'</div>'+
    '</div>' : "";
  function steps(list){ return list.map(function(text, i){ return stepRow(i+1, text); }).join(""); }
  app.innerHTML =
    topbar(t("installApp"), { back:"#settings" }) +
    '<div class="section-title">iPhone &amp; iPad (Safari)</div>'+
    '<div class="card">'+steps(t("iosSteps"))+'</div>'+
    '<div class="section-title">Android (Chrome)</div>'+
    androidQuick+
    '<div class="card">'+steps(t("androidSteps"))+'</div>'+
    '<div class="empty" style="padding:16px 8px;">'+t("installOutro")+'</div>';
  bindCommon();
}

/* ============ Confirm sheet ============ */
function confirmSheet(title, desc, actionLabel, onConfirm, onCancel, cancelLabel){   // onCancel (optional): bei „Abbrechen“ und Tippen daneben
  var root = document.getElementById("overlayRoot");
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet">'+
    '<h3>'+esc(title)+'</h3>'+(desc ? '<p>'+esc(desc)+'</p>' : '')+
    '<div class="btn-row"><button class="btn btn-secondary" data-cancel>'+esc(cancelLabel || t("cancel"))+'</button>'+
    '<button class="btn btn-danger" style="background:var(--danger);color:#fff" data-ok>'+esc(actionLabel)+'</button></div>'+
    '</div></div>';
  function close(){ root.innerHTML=""; }
  function abbrechen(){ close(); if(onCancel) onCancel(); }
  root.querySelector("[data-cancel]").addEventListener("click", abbrechen);
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) abbrechen(); });
  root.querySelector("[data-ok]").addEventListener("click", function(){ close(); onConfirm(); });
}

/* ============ Sound-Kachel-Menü ============ */
function openSoundSheet(onClose){
  var root = document.getElementById("overlayRoot");
  var current = state.db.settings.soundStyle;
  function tiles(){   // nur noch Klangschale und Triangel
    return Object.keys(SOUND_STYLES).map(function(key){
      return '<button type="button" class="sound-tile'+(key===current?" active":"")+'" data-pick="'+key+'">'+esc(soundLabel(key))+'</button>';
    }).join("");
  }
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet">'+
    '<h3>'+t("chooseSound")+'</h3>'+
    '<div class="sound-tiles">'+tiles()+'</div>'+
    '<button type="button" class="btn btn-secondary" data-cancel style="margin-top:4px;">'+t("close")+'</button>'+
    '</div></div>';
  function close(){ root.innerHTML=""; if(onClose) onClose(); }
  root.querySelector("[data-cancel]").addEventListener("click", close);
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) close(); });
  root.querySelectorAll("[data-pick]").forEach(function(btn){
    btn.addEventListener("click", function(){
      state.db.settings.soundStyle = btn.getAttribute("data-pick");
      save();
      phaseBeep("work");
      root.querySelectorAll(".sound-tile").forEach(function(t){ t.classList.remove("active"); });
      btn.classList.add("active");
    });
  });
}

/* ============ Audio & Haptics ============ */
var actx = null, audioBus = null;
function audioCtx(){
  tonStandard();
  if(!actx){ var AC = window.AudioContext || window.webkitAudioContext; if(AC) actx = new AC(); }
  return actx;
}
/* Musik anderer Apps (Spotify & Co.) soll weiterlaufen: Signaltöne und Ansagen mischen sich dazu.
   iPhone/iPad (Safari 16.4+): Audio-Sitzung "ambient" statt Wiedergabe, die andere Apps anhält.
   Nachteil dort: Bei eingeschaltetem Stumm-Schalter bleiben die Töne stumm.
   (Die frühere „Anzeige auf dem Sperrbildschirm“ spielte dafür eine stumme Endlosschleife ab -
   die hielt Spotify an und wurde deshalb 2026-09 ganz entfernt.) */
function tonMischen(mischen){
  try{
    var soll = mischen ? "ambient" : "playback";
    if(navigator.audioSession && navigator.audioSession.type !== soll) navigator.audioSession.type = soll;
  }catch(e){}
}
/* Vor JEDEM Ton und jeder Ansage: mischen.
   Wichtig: auch vor der stummen Freischalt-Ansage beim Tipp auf „Los geht's“ - die kam früher
   vor dem Einstellen der Audio-Sitzung und hielt dadurch Spotify an. */
function tonStandard(){ tonMischen(true); }
/* Gemeinsamer Ausgang aller Klänge: trockenes Signal + Raumhall, am Ende ein Begrenzer,
   der nur kurz vor Übersteuern eingreift (normale Lautstärke bleibt unverändert) */
function soundOut(ctx){
  if(audioBus) return audioBus.input;
  var input = ctx.createGain();
  var wet = ctx.createGain();
  var limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3; limiter.knee.value = 0; limiter.ratio.value = 20;
  limiter.attack.value = 0.002; limiter.release.value = 0.12;
  input.connect(limiter);
  if(ctx.createConvolver){
    var room = ctx.createConvolver();
    room.buffer = roomImpulse(ctx);
    input.connect(room); room.connect(wet); wet.connect(limiter);
  }
  limiter.connect(ctx.destination);
  audioBus = { input:input, wet:wet };
  applySpace();
  return input;
}
/* 0.6: Nachhall kurzer Töne etwa 11 dB unter dem Direktschall - hörbarer Raum, noch nicht verwaschen */
function applySpace(){ if(audioBus) audioBus.wet.gain.value = state.db.settings.space ? 0.6 : 0; }
/* Künstlicher Raum als Impulsantwort: kurze Vorverzögerung, einzelne frühe Reflexionen, dann
   abklingendes Rauschen, das mit der Zeit dumpfer wird. Links und rechts verschieden - das
   ergibt die räumliche Breite. */
function roomImpulse(ctx){
  var rate = ctx.sampleRate, len = Math.floor(rate*1.8), pre = Math.floor(rate*0.012);
  var ir = ctx.createBuffer(2, len, rate);
  for(var ch=0; ch<2; ch++){
    var data = ir.getChannelData(ch), lp = 0;
    for(var i=pre; i<len; i++){
      var t = (i-pre)/(len-pre);
      lp += (0.8 - 0.65*t) * ((Math.random()*2-1) - lp);
      data[i] = lp * Math.pow(1-t, 3.2);
    }
    [0.017, 0.026, 0.039, 0.052, 0.071].forEach(function(s, j){
      var idx = Math.floor(rate*(s + ch*0.0035));
      if(idx < len) data[idx] += (j%2 ? -1 : 1) * 0.6 * Math.pow(0.78, j);
    });
  }
  return ir;
}
function withPan(ctx, dest, pan){
  if(!pan || !ctx.createStereoPanner) return dest;
  var p = ctx.createStereoPanner();
  p.pan.value = pan;
  p.connect(dest);
  return p;
}
/* Ein Teilton mit eigenem Ausklingen; mit "beat" zwei leicht verstimmte Töne, die schweben */
function addPartial(ctx, dest, freq, amp, att, decayS, now, beat, pan){
  var g = ctx.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(amp, now + att);
  g.gain.exponentialRampToValueAtTime(0.0001, now + att + decayS);
  g.connect(withPan(ctx, dest, pan));
  var freqs = beat ? [freq, freq + beat] : [freq];
  freqs.forEach(function(fr){
    var o = ctx.createOscillator();
    var share = ctx.createGain();
    o.frequency.value = fr;
    share.gain.value = 1/freqs.length;
    o.connect(share); share.connect(g);
    o.start(now); o.stop(now + att + decayS + 0.05);
  });
}
/* Anschlaggeräusch: metallisch (Hammer auf Glocke) oder weich (Schlegel auf Holz) */
function strikeNoise(ctx, dest, amp, now, soft){
  var len = soft ? 0.02 : 0.035;
  var g = ctx.createGain();
  g.gain.setValueAtTime(amp, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + len);
  g.connect(dest);
  noiseBurst(ctx, g, soft ? { f:1400, dur:len*1000, filterType:"bandpass", q:.9 }
                          : { f:2600, dur:len*1000, filterType:"highpass", q:.7 }, now);
}
/* Wellenformen alter Spielkonsolen: Rechteck mit schmalem Puls (12,5 / 25 / 50 %) und das
   stufige 4-Bit-Dreieck des Bass-Kanals (als Fourier-Reihe, damit nichts klirrt) */
var chipWaves = {};
function chipWave(ctx, name){
  if(chipWaves[name]) return chipWaves[name];
  var N = 64, real = new Float32Array(N), imag = new Float32Array(N), k;
  if(name === "tri4"){
    var M = 512, steps = [];
    for(var j=0;j<M;j++){ var s = Math.floor(j/16); steps.push(((s < 16 ? 15 - s : s - 16)/7.5) - 1); }
    for(k=1;k<N;k++){
      var re = 0, im = 0;
      for(j=0;j<M;j++){ re += steps[j]*Math.cos(2*Math.PI*k*j/M); im += steps[j]*Math.sin(2*Math.PI*k*j/M); }
      real[k] = re*2/M; imag[k] = im*2/M;
    }
  } else {
    var duty = name === "pulse12" ? .125 : name === "pulse25" ? .25 : .5;
    for(k=1;k<N;k++) real[k] = 2/(k*Math.PI) * Math.sin(k*Math.PI*duty);
  }
  chipWaves[name] = ctx.createPeriodicWave(real, imag);
  return chipWaves[name];
}
function noiseBurst(ctx, gain, n, now){
  var durSec = n.dur/1000;
  var buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate*(durSec+0.05)), ctx.sampleRate);
  var data = buf.getChannelData(0);
  for(var i=0;i<data.length;i++){ data[i] = Math.random()*2-1; }
  var src = ctx.createBufferSource();
  src.buffer = buf;
  var filter = ctx.createBiquadFilter();
  filter.type = n.filterType || "bandpass";
  filter.frequency.value = n.f || 1200;
  filter.Q.value = n.q || 1;
  src.connect(filter); filter.connect(gain);
  src.start(now);
  src.stop(now + durSec + 0.05);
}
/* Spielt eine Notiz {f,dur,v,type,sweepTo,noise,filterType,q}: einfacher Ton, Pitch-Sweep oder
   gefiltertes Rauschen. Für die natürlichen Klänge zusätzlich:
   partials (Teiltöne mit eigenem Ausklingen), beat (Schwebung), strike (metallischer Anschlag),
   mallet (weicher Schlegel-Anschlag), att (Anschlagzeit ms), hold (Ton halten ms),
   trill (Flattern/Vibrato), breath (Atemrauschen), lp (Tiefpass gegen Schärfe),
   bursts (mehrere schnelle Rauschstöße, z.B. Klatschen), wave (Soundchip-Wellenform),
   pan (Position im Stereobild).
   at: Startzeit im Audio-Takt (ctx.currentTime-Skala) - so lassen sich Töne im Voraus einplanen.
   Rückgabe: der Ausgangsregler des Tons; disconnect() darauf bringt einen geplanten Ton zum Schweigen. */
function tone(n, at){
  if(!state.db.settings.sound) return null;
  var ctx = audioCtx();
  if(!ctx) return null;
  if((ctx.state==="suspended" || ctx.state==="interrupted") && !ctx.startRendering) try{ ctx.resume(); }catch(e){}   // „interrupted“: iOS nach App-Wechsel oder Anruf
  var level = (n.v==null?0.7:n.v) * (state.db.settings.volume!=null ? state.db.settings.volume : 1);
  if(level<=0) return null;
  var now = at != null ? Math.max(at, ctx.currentTime) : ctx.currentTime, durS = n.dur/1000, att = (n.att||8)/1000, end = now + durS;
  var gain = ctx.createGain();
  gain.connect(withPan(ctx, soundOut(ctx), n.pan));

  if(n.partials){
    gain.gain.value = level;
    if(n.strike) strikeNoise(ctx, gain, n.strike, now);
    if(n.mallet) strikeNoise(ctx, gain, n.mallet, now, true);
    var sum = n.partials.reduce(function(a, p){ return a + p[1]; }, 0);
    n.partials.forEach(function(p, i){
      /* Obertöne leicht links/rechts verteilt: der Klang bekommt Breite */
      var spread = i ? (i%2 ? -1 : 1) * Math.min(.3, .1*i) : 0;
      addPartial(ctx, gain, n.f*p[0], p[1]*1.4/sum, att, durS*p[2], now, n.beat||0, spread);
    });
    return gain;
  }

  if(n.bursts){
    /* Stöße sample-genau im Audio-Takt geplant - ein Timer wäre für 9 ms Abstand zu ungenau */
    n.bursts.forEach(function(ms, i){
      var t0 = now + ms/1000, last = i === n.bursts.length-1, len = last ? durS : 0.011;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(level*(last ? 1 : .8), t0 + 0.001);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      g.connect(gain);
      noiseBurst(ctx, g, { f:n.f, q:n.q, filterType:n.filterType, dur:len*1000 }, t0);
    });
    return gain;
  }

  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(level, now+att);
  if(n.hold) gain.gain.setValueAtTime(level, now + n.hold/1000);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  if(n.noise){
    noiseBurst(ctx, gain, n, now);
    return gain;
  }
  var osc = ctx.createOscillator();
  if(n.wave) osc.setPeriodicWave(chipWave(ctx, n.wave));
  else osc.type = n.type || "sine";
  osc.frequency.setValueAtTime(n.f, now);
  if(n.sweepTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1,n.sweepTo), end);
  if(n.trill){
    var lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = n.trill.rate;
    depth.gain.value = n.trill.depth;
    lfo.connect(depth); depth.connect(osc.frequency);
    lfo.start(now); lfo.stop(end + 0.05);
  }
  if(n.lp){
    var soft = ctx.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.value = n.lp;
    osc.connect(soft); soft.connect(gain);
  } else {
    osc.connect(gain);
  }
  osc.start(now);
  osc.stop(end + 0.02);
  if(n.breath){
    var air = ctx.createGain();
    air.gain.value = n.breath;
    air.connect(gain);
    noiseBurst(ctx, air, { f:n.f, dur:n.dur, filterType:"bandpass", q:2.5 }, now);
  }
  return gain;
}
function currentSoundStyle(){
  return SOUND_STYLES[state.db.settings.soundStyle] || SOUND_STYLES.klangschale;
}
function playNotes(notes){
  tonStandard();
  if(!notes) return;
  notes.forEach(function(n){
    setTimeout(function(){ tone(n); }, n.d);
  });
}
/* Countdown-Töne (3, 2, 1) etwa so laut wie der Signalton danach: je Klangstil einmal hochgerechnet
   (lauteste Note des Starttons ÷ lauteste Note des Ticks, höchstens ×3, nie leiser als vorher) */
function tickNotes(style){
  style = style || currentSoundStyle();
  if(!style._tickLaut){
    function maxV(ns){ return (ns || []).reduce(function(m, n){ return Math.max(m, n.v == null ? .7 : n.v); }, 0); }
    var tv = maxV(style.tick), f = tv ? clamp(maxV(style.work)*.9/tv, 1, 3) : 1;
    style._tickLaut = (style.tick || []).map(function(n){ return Object.assign({}, n, { v:(n.v == null ? .7 : n.v)*f }); });
  }
  return style._tickLaut;
}
/* Ein Signalton sofort: in der App spielt ihn Android (Klaenge.java), im Browser der vorgerechnete Klang, solange der noch fehlt die Live-Erzeugung.
   art: work, rest, blockrest, prep, done, tick, dong */
function phaseBeep(art){
  var s = state.db.settings;
  if(!s.sound || lautstaerke() <= 0) return;
  if(klangNativ("klangSpiele", { art:art })) return;
  if(!klangWeb(art)) playNotes(klangNoten(art));
}
function lautstaerke(){ var v = state.db.settings.volume; return v != null ? v : 1; }
function vibrate(pattern){
  if(!state.db.settings.vibration) return;
  if(navigator.vibrate) try{ navigator.vibrate(pattern); }catch(e){}
}

/* ============ Vorausgeplante Signaltöne ============
   Browser drosseln Timer, sobald die App im Hintergrund ist oder der Bildschirm aus geht -
   ein Signalton per setTimeout käme dann zu spät oder gar nicht. Deshalb werden alle Töne
   der nächsten Minuten (Phasenwechsel + Countdown-Piepsen) direkt im Audio-Takt eingeplant.
   Die Audio-Engine spielt sie pünktlich ab, auch wenn die Seite selbst gerade nicht rechnet.
   Pause, Weiter, "Phase neu", Lautstärke: Plan verwerfen und neu erstellen.
   In der App (Kevin 28.12.: auf schwächeren Handys knackte es oder blieb still) bekommt Android die Liste mit allen Zeiten und spielt sie selbst. */
var AUDIO_HORIZON_MS = 10*60*1000;
var sched = { list:[], upto:-1 };   // list: { at, node }; upto: letzter eingeplanter Schritt
function schedCancel(){
  if(sched.nativ){ sched.nativ = false; klangNativ("klangPlan", { toene:[] }); }
  var now = actx ? actx.currentTime : 0;
  sched.list.forEach(function(x){ if(x.at > now + 0.02) try{ x.node.disconnect(); }catch(e){} });
  sched.list = [];
  sched.upto = -1;
}
function schedNotes(notes, wallMs){
  var ctx = audioCtx();
  if(!ctx || !notes) return;
  var base = ctx.currentTime + (wallMs - Date.now())/1000;
  notes.forEach(function(n){
    var at = base + (n.d||0)/1000;
    if(at < ctx.currentTime - 0.08) return;   // schon vorbei
    var g = tone(n, at);
    if(g) sched.list.push({ at:at, node:g });
  });
}
/* Einen Klang zur Wanduhr-Zeit einplanen: der vorgerechnete ist ein einziger Baustein, live sind es je Ton Dutzende */
function schedKlang(art, wallMs){ if(!klangWeb(art, wallMs)) schedNotes(klangNoten(art), wallMs); }
/* Töne mit Wanduhr-Zeit [{ at, art }] übergeben (Satzpause); true = Android spielt sie */
function schedNativ(toene){
  if(!klangNativ("klangPlan", { toene:toene })) return false;
  sched.nativ = toene.length > 0;
  return true;
}
function schedCountdown(endMs, step){
  if(step.phase==="done") return;   // Countdown-Pieps sind immer an (nicht mehr einstellbar)
  for(var k=3;k>=1;k--){
    var at = endMs - k*1000;
    if(step.duration > k && at >= Date.now() - 50) schedKlang("tick", at);
  }
}
/* full=true: alles Künftige neu planen (Countdown des laufenden Schritts inklusive);
   full=false: nur hinten anhängen, wenn der Plan zur Neige geht */
function planAudio(full){
  if(!playerState || playerState.paused) return;
  if(IST_NATIV){   // ein Plan bis zum Ende des Trainings; neu nur, wenn sich etwas ändert
    if(!full && sched.nativ) return;
    if(!state.db.settings.sound || lautstaerke() <= 0) schedCancel(); else schedNativ(timerToene());
    return;
  }
  if(!state.db.settings.sound || !audioCtx()) return;
  klangVorrechnen();
  var steps = playerState.steps, i = playerState.idx;
  if(full) schedCancel();
  else if(sched.upto > -1 && sched.upto - i >= 4) return;
  var horizon = Date.now() + (klangDa() ? AUDIO_HORIZON_MS : 60000);   // live erzeugte Töne kosten auch vor ihrem Einsatz Rechenzeit: nur die nächste Minute
  if(full) schedCountdown(playerState.endAt, steps[i]);
  var tEnd = playerState.endAt;
  for(var j=i+1; j<steps.length; j++){
    var st = steps[j];
    if(j > sched.upto){
      schedKlang(st.phase, tEnd);
      schedCountdown(tEnd + st.duration*1000, st);
      sched.upto = j;
    }
    if(st.phase==="done") break;
    tEnd += st.duration*1000;
    if(tEnd > horizon && j > i+4) break;
  }
  if(full) sched.ref = { ct:actx.currentTime, wall:Date.now() };   // Bezugspunkt, an dem sich Audio-Takt und Wanduhr gleichen
  // abgespielte Einträge vergessen
  var now = actx.currentTime;
  sched.list = sched.list.filter(function(x){ return x.at > now - 5; });
}
/* Der Audio-Takt (currentTime) steht still, solange der Context angehalten ist (App im Hintergrund, Bildschirm gesperrt, Mail-Check);
   die Anzeige läuft über die Wanduhr weiter. Danach käme jeder vorab eingeplante Ton um die Standzeit zu spät.
   audioAbweichung: Sekunden, um die der Audio-Takt seit dem letzten vollen Plan hinter (negativ) der Wanduhr liegt. */
function audioAbweichung(){
  if(!actx || !sched.ref || actx.state !== "running") return 0;
  return (actx.currentTime - sched.ref.ct) - (Date.now() - sched.ref.wall)/1000;
}
/* Erst planen, wenn der Audio-Takt wirklich läuft (nach 1,5 s trotzdem, falls resume() hängt - iOS ohne neue Berührung) */
function audioBereit(fn){
  if(IST_NATIV){ fn(); return; }
  var ctx = audioCtx();
  if(!ctx || ctx.state === "running"){ fn(); return; }
  var fertig = false;
  function los(){ if(!fertig){ fertig = true; fn(); } }
  try{ var p = ctx.resume(); if(p && p.then) p.then(los, los); }catch(e){}
  setTimeout(los, 1500);
}

/* ============ Wake Lock ============ */
var wakeLock = null;
function requestWakeLock(){
  if(nativWach("timer", true)) return;   // App: Display-an-Dienst statt Wake Lock des Browsers
  if(!("wakeLock" in navigator)) return;
  navigator.wakeLock.request("screen").then(function(wl){ wakeLock = wl; }).catch(function(){});
}
function releaseWakeLock(){
  if(nativWach("timer", false)) return;
  if(wakeLock){ wakeLock.release().catch(function(){}); wakeLock = null; }
}
document.addEventListener("visibilitychange", function(){
  if(document.visibilityState==="visible" && playerState && playerState.running) requestWakeLock();
});


/* ============ Vorgerechnete Klänge ============
   Jeder Klang besteht aus vielen Teiltönen mit Hall. Live erzeugt kostet das auf schwächeren Handys so viel Rechenzeit, dass es knackt oder still bleibt.
   Deshalb wird jeder Klang einmal fertig gerechnet (dieselbe Klangerzeugung, tone) und danach nur noch abgespielt:
   im Browser hier (klangVorrechnen), in der App liegen dieselben Klänge als Dateien bei (scripts/klaenge-bauen.mjs → assets/klaenge) und Android spielt sie. */
var KLANG_ARTEN = ["work", "rest", "blockrest", "prep", "done", "tick", "dong"], KLANG_MAX_S = 5.8;   // 5,8 s Stereo passen in SoundPool (1 MB je Klang); der Rest ist unhörbar leise
function klangSchluessel(){ var s = state.db.settings; return (SOUND_STYLES[s.soundStyle] ? s.soundStyle : "klangschale") + "-" + (s.space ? 1 : 0); }
function klangNoten(art){ var st = currentSoundStyle(); return art === "dong" ? [bowlHit(294, 0, .85, 2600)] : art === "tick" ? tickNotes(st) : (st[art] || st.work || []); }
/* Einen Klang bei voller Lautstärke in einen Puffer rechnen (Stereo); am Ende 0,3 s ausgeblendet */
function klangRechnen(art, rate){
  var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, noten = klangNoten(art), s = state.db.settings;
  var ende = noten.reduce(function(m, n){ return Math.max(m, (n.d || 0)/1000 + (n.dur || 500)/1000); }, 0) + (s.space ? 1.2 : .1);
  var len = Math.ceil(rate*Math.min(KLANG_MAX_S, ende)), off = new OAC(2, len, rate);
  var alt = { c:actx, b:audioBus, w:chipWaves, v:s.volume, t:s.sound };
  actx = off; audioBus = null; chipWaves = {}; s.volume = 1; s.sound = true;
  try{ noten.forEach(function(n){ tone(n, (n.d || 0)/1000); }); }
  finally{ actx = alt.c; audioBus = alt.b; chipWaves = alt.w; s.volume = alt.v; s.sound = alt.t; }
  return new Promise(function(ok, nein){
    off.oncomplete = function(e){ ok(e.renderedBuffer); };   // ältere Browser kennen nur dieses Ereignis
    var p = off.startRendering(); if(p && p.catch) p.catch(nein);
  }).then(function(buf){
    var aus = Math.min(buf.length, Math.round(rate*.3));
    for(var k = 0; k < 2; k++){ var d = buf.getChannelData(k); for(var i = 0; i < aus; i++) d[buf.length - 1 - i] *= i/aus; }
    return buf;
  });
}
var klangPuffer = { k:"", fertig:{}, laeuft:"" };
function klangDa(){ return klangPuffer.k === klangSchluessel() && KLANG_ARTEN.every(function(a){ return klangPuffer.fertig[a]; }); }
/* Browser: alle Klänge des gewählten Stils nacheinander rechnen, danach den Tonplan darauf umstellen */
function klangVorrechnen(){
  var k = klangSchluessel(), ctx = audioCtx();
  if(IST_NATIV || !ctx || klangDa() || klangPuffer.laeuft === k || !(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return;
  var p = klangPuffer = { k:k, fertig:{}, laeuft:k };
  KLANG_ARTEN.reduce(function(v, art){
    return v.then(function(){ return klangPuffer === p && k === klangSchluessel() ? klangRechnen(art, ctx.sampleRate).then(function(b){ p.fertig[art] = b; }) : null; });
  }, Promise.resolve()).then(function(){
    p.laeuft = "";
    if(klangPuffer === p && klangDa() && playerState && !playerState.paused) planAudio(true);
  }).catch(function(e){ console.error("BLOC: Klänge vorrechnen", e); });   // laeuft bleibt gesetzt: kein zweiter Versuch, die Live-Erzeugung springt ein
}
/* Vorgerechneten Klang abspielen (jetzt oder zur Wanduhr-Zeit); false = noch nicht da */
function klangWeb(art, wallMs){
  var ctx = audioCtx(), buf = klangPuffer.k === klangSchluessel() && klangPuffer.fertig[art];
  if(!ctx || !buf){ klangVorrechnen(); return false; }
  if(ctx.state === "suspended" || ctx.state === "interrupted") try{ ctx.resume(); }catch(e){}
  var at = wallMs == null ? 0 : ctx.currentTime + (wallMs - Date.now())/1000;
  if(wallMs != null && at < ctx.currentTime - 0.08) return true;   // schon vorbei
  var q = ctx.createBufferSource(), g = ctx.createGain();
  g.gain.value = lautstaerke(); q.buffer = buf; q.connect(g); g.connect(ctx.destination); q.start(Math.max(0, at));
  if(wallMs != null) sched.list.push({ at:at, node:g });
  return true;
}
/* App: Android spielt (BlocTimerPlugin → Klaenge.java). Stil, Raum und Lautstärke gehen jedes Mal mit. Liefert false im Browser. */
var klangLeiseGesagt = false;
function klangNativ(was, d){
  var bt = IST_NATIV ? nativPlugin("BlocTimer") : null;
  if(!bt) return false;
  d.klang = klangSchluessel(); d.laut = lautstaerke();
  try{
    bt[was](d).then(function(r){   // Medienlautstärke des Handys steht auf null: dann hört man trotz allem nichts
      if(r && r.stumm && !klangLeiseGesagt && (was === "klangSpiele" || (d.toene && d.toene.length))){ klangLeiseGesagt = true; showToast(t("tonHandyStumm")); }
      else if(r && r.stumm === false) klangLeiseGesagt = false;
    }).catch(function(e){ console.error("BLOC: Töne", e); });
  }catch(e){}
  return true;
}
