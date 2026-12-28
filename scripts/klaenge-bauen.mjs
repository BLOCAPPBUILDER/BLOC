/* Baut die Signaltöne der Android-App: rechnet jeden Klang (Stil × Raum × Art) mit der Klangerzeugung der App (js/18-audio.js) in einem Browser vor
   und legt ihn als Ogg-Datei nach android/app/src/main/assets/klaenge/. Dort spielt ihn Klaenge.java ab, unabhängig von der Webansicht des Handys.
   Nur nötig, wenn sich SOUND_STYLES (js/01-basis.js) oder tone() ändert.
   Aufruf: node scripts/klaenge-bauen.mjs <Pfad zu playwright-core> [Pfad zu msedge.exe]   (ffmpeg mit libvorbis im Pfad) */
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)(path.resolve(process.argv[2]));
const edge = process.argv[3] || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", ziel = "android/app/src/main/assets/klaenge";
const typ = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const srv = createServer((q, r) => { const f = "." + decodeURIComponent(q.url.split("?")[0]); if (f === "./sw.js" || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": typ[path.extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((o) => srv.listen(0, "127.0.0.1", o));
const b = await chromium.launch({ executablePath: edge }), p = await b.newPage();
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
await p.waitForFunction(() => typeof klangRechnen === "function");
mkdirSync(ziel, { recursive: true });
for (const stil of await p.evaluate(() => Object.keys(SOUND_STYLES))) for (const raum of [0, 1]) for (const art of await p.evaluate(() => KLANG_ARTEN)) {
  const d = await p.evaluate(async ([stil, raum, art]) => {
    const s = state.db.settings; s.soundStyle = stil; s.space = !!raum;
    const buf = await klangRechnen(art, 44100), n = buf.length, x = new Int16Array(n * 2), l = buf.getChannelData(0), r = buf.getChannelData(1);
    for (let i = 0; i < n; i++) { x[2 * i] = Math.max(-1, Math.min(1, l[i])) * 32767; x[2 * i + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; }
    const u = new Uint8Array(x.buffer); let t = ""; for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(t);
  }, [stil, raum, art]);
  const roh = path.join(tmpdir(), "bloc-klang.pcm"), out = `${ziel}/${stil}-${raum}-${art}.ogg`, daten = Buffer.from(d, "base64");
  writeFileSync(roh, daten);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "s16le", "-ar", "44100", "-ac", "2", "-i", roh, "-c:a", "libvorbis", "-q:a", "5", "-map_metadata", "-1", out]);
  rmSync(roh);
  console.log(out, (daten.length / 4 / 44100).toFixed(2) + " s", (daten.length / 1048576).toFixed(2) + " MB entpackt", (statSync(out).size / 1024).toFixed(0) + " KB");
}
await b.close(); srv.close();
