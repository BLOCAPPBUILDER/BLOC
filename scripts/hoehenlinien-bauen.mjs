/* Höhenlinien der Übungskacheln als fertiges Bild (img/hoehenlinien-*-kachel.webp). Als SVG hat das Handy die 42 langen Pfade hinter jeder Kachel
   bei jedem Bild der Figuren neu gezeichnet (Pixel 10a: 300 ms je Bild, Kevin 01.01.2027). Die Kachel zeigt sie 3 × so breit wie sich selbst (rund 370 px), 1080 reicht für 2,6-fache Auflösung.
   Aufruf: node scripts/hoehenlinien-bauen.mjs */
import { createRequire } from "node:module";
import { statSync } from "node:fs";
const sharp = createRequire(import.meta.url)("sharp");
for (const n of ["hell", "dunkel"]) {
  const ziel = `img/hoehenlinien-${n}-kachel.webp`;
  await sharp(`img/hoehenlinien-${n}.svg`, { density: 72 * 1080 / 390 }).resize(1080).webp({ quality: 88, alphaQuality: 90 }).toFile(ziel);
  console.log(ziel, statSync(ziel).size, "Bytes");
}
