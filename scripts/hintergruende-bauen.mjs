/* Rechnet die verwischten Hintergrundfotos einmal fertig (img/bg-*.webp). Vorher hat jedes Handy sie bei jedem Bild neu verwischt (filter: blur …),
   das hat schwächere Geräte zum Stocken gebracht. Weil das Bild ohnehin unscharf ist, genügt eine kleine Datei.
   Aufruf: node scripts/hintergruende-bauen.mjs <Pfad zu playwright-core> [Pfad zu msedge.exe] */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { statSync } from "node:fs";
import path from "node:path";
const r = createRequire(import.meta.url), { chromium } = r(path.resolve(process.argv[2])), sharp = r("sharp");
const edge = process.argv[3] || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", bild = (n) => pathToFileURL(path.resolve("img/" + n)).href;
const MEER = `background:url(${bild("neu-p-freiluft-meer.jpg")}) center/cover no-repeat`, HELL = `background:url(${bild("neu-hell-hintergrund.jpg")}) 50% 100%/240% auto no-repeat`;
const liste = {   // Name: [Grundfarbe, Stil des Fotos] – die Werte standen vorher in layout-new.css und design-ivory.css
  "bg-dunkel": ["#0b0d10", `inset:-30px;${MEER};filter:blur(11px) brightness(.52) saturate(1.25);opacity:.95`],
  "bg-lauf": ["#0b0d10", `inset:-30px;${MEER};filter:blur(11px) brightness(.66) saturate(1.25);opacity:.95`],
  "bg-timer": ["#0b0d10", `inset:-30px;${MEER};filter:blur(24px) brightness(.66) saturate(1.25);opacity:.95`],
  "bg-hell": ["#f3ede2", `inset:-60px;${HELL};filter:blur(30px) sepia(.35) saturate(.7);opacity:.8`],
};
const b = await chromium.launch({ executablePath: edge }), p = await b.newPage({ viewport: { width: 412, height: 892 } });
await p.goto(bild("neu-p-freiluft-meer.jpg"));   // gleiche Herkunft (file:), sonst lädt die Seite die Bilder nicht
for (const [n, [grund, stil]] of Object.entries(liste)) {
  await p.evaluate(([grund, stil]) => { document.body.innerHTML = `<div style="position:fixed;inset:0;overflow:hidden;background:${grund}"><i style="position:absolute;${stil}"></i></div>`; }, [grund, stil]);
  await p.waitForTimeout(400);
  await sharp(await p.screenshot()).resize(309).webp({ quality: 90, smartSubsample: true }).toFile(`img/${n}.webp`);
  console.log(n, statSync(`img/${n}.webp`).size, "Bytes");
}
await b.close();
