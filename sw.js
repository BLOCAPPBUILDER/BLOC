/* BLOC (Sport Timer) - Offline-Unterstuetzung
 *
 * Strategie: zuerst das Netz (höchstens 2,5 s, wenn eine gespeicherte Fassung da ist), dann der Zwischenspeicher.
 * Online siehst du immer sofort die neueste Fassung,
 * ohne Verbindung startet die zuletzt geladene aus dem Speicher.
 * Die App nutzt nur Systemschriften und laedt nichts von fremden Servern.
 */

/* Einzige Stelle für die Versionsnummer - die App fragt sie per postMessage ab (Einstellungen, ganz unten) */
var FASSUNG = "2027-01-02-1";
var NETZ_WARTEN = 2500;   // ms - so lange wartet der Start höchstens aufs Netz, wenn es eine gespeicherte Fassung gibt
var SPEICHER = "sporttimer-" + FASSUNG;
var GRUNDGERUEST = ["./", "./index.html", "./texte.js", "./quellen.html", "./impressum.html", "./lizenzen.html", "./daten.js", "./fotos.js", "./faq.js", "./js/00-geraet.js", "./js/00-native.js", "./js/rechtsseiten.js", "./js/01-basis.js", "./js/02-bibliothek.js", "./js/03-router.js", "./js/04-start.js", "./js/05-suche.js", "./js/06-timer-listen.js", "./js/07-studio.js", "./js/08-koerperkarte.js", "./js/09-studio-karte.js", "./js/10-gemeinsam.js", "./js/11-bibliothek-seite.js", "./js/11b-katalog.js", "./js/12-uebung-statistik.js", "./js/12b-nachtragen.js", "./js/13-teilen-editor.js", "./js/14-einfuehrung-sicherung.js", "./js/16-lauf.js", "./js/16b-laeufer.js", "./js/16c-laufart.js", "./js/16d-rad.js", "./js/16e-coach.js", "./js/16f-taktgeber.js", "./js/17-aufwaermen-einstellungen.js", "./js/18-audio.js", "./js/19-timer-motor.js", "./js/19a-kalender.js", "./js/20-walzen-start.js", "./js/21-koerper.js", "./js/22-satz-training.js", "./js/23-protein.js", "./js/24-fortschritt.js", "./js/25-plan-assistent.js", "./js/26-uhr.js", "./js/27-freies-training.js", "./img/neu-protein-pfanne.jpg", "./app.css", "./layout-new.css", "./design-ivory.css", "./img/hoehenlinien-hell.svg", "./img/hoehenlinien-dunkel.svg", "./img/hoehenlinien-hell-kachel.webp", "./img/hoehenlinien-dunkel-kachel.webp", "./img/hoehenlinien-foto.svg", "./img/hoehenlinien-foto-zart.svg", "./img/neu-builder.webp", "./img/bg-hell.webp", "./img/bg-dunkel.webp", "./img/bg-lauf.webp", "./img/bg-timer.webp", "./img/neu-p-freiluft-meer.jpg", "./img/neu-wissen.jpg", "./img/neu-h-hanteln-orange.jpg", "./img/neu-p-dehnung-silhouette.jpg", "./img/neu-freiluft.jpg", "./img/neu-p-frau-kniebeuge.jpg", "./img/neu-p-mobility-sitz.jpg", "./manifest.json", "./icon.png", "./icon-180.png", "./privacy.html", "./img/ort-fitnessstudio.jpg", "./img/ort-freiluft.jpg", "./img/bereich-run.jpg", "./img/bereich-bike.jpg", "./img/fav-timer-1.jpg", "./img/fav-timer-2.jpg", "./img/fav-timer-3.jpg", "./img/fav-misch-1.jpg", "./img/fav-misch-2.jpg", "./img/fav-studio-1.jpg", "./img/fav-studio-2.jpg", "./img/fav-cali-1.jpg", "./img/fav-body-1.jpg", "./img/fav-body-2.jpg", "./img/fav-mobility-1.jpg", "./img/fav-mobility-2.jpg", "./img/fav-run-1.jpg", "./img/fav-bike-1.jpg"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(SPEICHER)
      .then(function (c) { return c.addAll(GRUNDGERUEST); })
      .then(function () { return self.skipWaiting(); })
      /* Test 20, A: klappt das Vorladen nicht ganz, wird diese Fassung nicht aktiv – der alte Speicher bleibt, der Browser versucht es später erneut */
      .catch(function (e) { return caches.delete(SPEICHER).then(function () { throw e; }); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (namen) {
      // alte Fassungen und den frueheren Schriften-Speicher aufraeumen
      return Promise.all(namen.map(function (n) {
        if (n !== SPEICHER) return caches.delete(n);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* Anfrage der App nach der Fassung: Antwort über den mitgeschickten Kanal (sonst an den Absender) */
self.addEventListener("message", function (e) {
  if (!e.data || e.data.frage !== "fassung") return;
  var antwort = { fassung: FASSUNG };
  if (e.ports && e.ports[0]) e.ports[0].postMessage(antwort);
  else if (e.source) e.source.postMessage(antwort);
});

self.addEventListener("fetch", function (e) {
  var anfrage = e.request;
  if (anfrage.method !== "GET") return;

  var ziel;
  try { ziel = new URL(anfrage.url); } catch (err) { return; }
  if (ziel.origin !== self.location.origin) return;

  // "no-cache": immer beim Server nachfragen (GitHub Pages erlaubt Browsern sonst 10 Minuten
  // lang die alte Fassung aus dem HTTP-Zwischenspeicher). Unverändertes kommt trotzdem schnell (304).
  var frisch = anfrage.mode === "navigate"
    ? new Request(anfrage.url, { cache: "no-cache", credentials: "same-origin" })
    : new Request(anfrage, { cache: "no-cache" });

  function speichern(antwort) {
    return antwort && antwort.status === 200 && antwort.type === "basic";
  }
  // Netz zuerst - aber höchstens NETZ_WARTEN lang, wenn eine gespeicherte Fassung da ist (Keller-Gym, Funkloch):
  // dann startet die App aus dem Speicher, und die frische Fassung landet im Hintergrund trotzdem im Speicher.
  var ausDemNetz = fetch(frisch).then(function (antwort) {
    if (speichern(antwort)) {
      var kopie = antwort.clone();
      return caches.open(SPEICHER).then(function (c) { return c.put(anfrage, kopie); }).then(function () { return antwort; }, function () { return antwort; });
    }
    return antwort;
  });
  // locker = offline: dann notfalls auch eine andere Fassung (?v=…). Beim bloßen Zeitlimit nur genau diese,
  // damit nie eine alte app.js zu einer neuen index.html kommt
  function ausSpeicher(locker) {
    return caches.match(anfrage, { ignoreSearch: !!locker && anfrage.mode !== "navigate" }).then(function (treffer) {
      if (treffer || anfrage.mode !== "navigate") return treffer || null;
      return caches.match("./index.html").then(function (t) { return t || caches.match("./"); });
    });
  }
  e.respondWith(new Promise(function (fertig) {
    var erledigt = false;
    function nimm(a) { if (!erledigt && a) { erledigt = true; fertig(a); } }
    var uhr = setTimeout(function () { ausSpeicher().then(nimm, function () {}); }, NETZ_WARTEN);
    ausDemNetz.then(function (a) { clearTimeout(uhr); nimm(a); }, function () {
      clearTimeout(uhr);
      ausSpeicher(true).then(function (t) { nimm(t || new Response("", { status: 504, statusText: "offline" })); },
                         function () { nimm(new Response("", { status: 504, statusText: "offline" })); });
    });
  }));
  e.waitUntil(ausDemNetz.catch(function () {}));   // Hintergrund-Aktualisierung zu Ende bringen
});
