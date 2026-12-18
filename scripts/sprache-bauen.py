# -*- coding: utf-8 -*-
"""
Baut die Sprach-Bausteine für die BLOC-Ansagen (Lauf, Rad, Intervalle, Coach, Player).
Aufruf (einmalig, braucht Piper und ffmpeg; die Clips liegen danach im Repo):
  python scripts/sprache-bauen.py --piper-voices C:/Users/kevin/piper-tts/voices [--sprache de|en]
Stimmen (beide frei nutzbar):
  Deutsch  Thorsten high  (CC0)           de_DE-thorsten-high
  Englisch Alba medium    (CC BY 4.0)     en_GB-alba-medium  -> Namensnennung nötig (lizenzen.html)
Ausgabe: android/app/src/main/assets/sprache/<de|en>/cNNNN.ogg + manifest.txt (Zeilen: Schlüssel<TAB>Datei<TAB>Millisekunden)

Schlüssel: Wörter und Sätze in Kleinbuchstaben. Ohne Satzzeichen am Ende = „mittendrin“ (die Stimme bleibt oben, gerendert mit Komma),
mit „.“ oder „!“ = „am Satzende“ (die Stimme fällt ab). Zahlen sind eigene Clips (0–99), Hunderter und Tausender werden zusammengesetzt.
Der Zerleger in Java (Klangbau.java) arbeitet mit genau diesen Schlüsseln.
"""
import argparse, os, subprocess, sys, tempfile, wave
import numpy as np

PACE_VON, PACE_BIS = 180, 540   # Pace-Sätze am Stück: 3:00 bis 9:00 je Kilometer (wie in Klangbau.java)
TEMPO = 0.85   # Länge der Laute: kleiner = schneller gesprochen
TEMPO_PACE = 1.0   # die Pace-Sätze am Stück bleiben im normalen Tempo
TEMPO_EN = 0.95   # Englisch etwas ruhiger: bei 0,85 wirkten manche Wörter gehetzt

# ---------------------------------------------------------------- Zahlwörter
DE_E = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn"]
DE_Z = {20: "zwanzig", 30: "dreißig", 40: "vierzig", 50: "fünfzig", 60: "sechzig", 70: "siebzig", 80: "achtzig", 90: "neunzig"}
EN_E = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
EN_Z = {20: "twenty", 30: "thirty", 40: "forty", 50: "fifty", 60: "sixty", 70: "seventy", 80: "eighty", 90: "ninety"}

def de_zahl(n):
    if n < 20: return DE_E[n]
    z, e = (n // 10) * 10, n % 10
    if e == 0: return DE_Z[z]
    ein = "ein" if e == 1 else DE_E[e]
    return ein + "und" + DE_Z[z]

def en_zahl(n):
    if n < 20: return EN_E[n]
    z, e = (n // 10) * 10, n % 10
    return EN_Z[z] if e == 0 else EN_Z[z] + " " + EN_E[e]

# ---------------------------------------------------------------- Wörterbuch
# BEIDE = mittendrin und am Satzende; MITTE = nur mittendrin; SATZ = feste Sätze, genau so geschrieben (Schlüssel = Text in Kleinbuchstaben)
# Eintrag: Schlüssel oder (Schlüssel, Sprechtext) – der Sprechtext ersetzt die Schreibweise (z. B. „Pace“ -> „Pehs“, damit die deutsche Stimme es englisch spricht).
DE = dict(
    BEIDE=["kilometer", "minute", "minuten", "sekunde", "sekunden", "stunde", "stunden", "kilokalorie", "kilokalorien", "höhenmeter",
           "pro kilometer", "kilometer pro stunde", "eine", "ein", "eins", "hundert", "tausend"],
    MITTE=[("pace", "Pehs"), "tempo", "durchschnitt", "zeit", ("puls", "Herzfrequenz"), "ziel bis", "intervall", "von", "komma", "und"],
    SATZ=["im plan.", "sekunden zu langsam.", "sekunden schneller als geplant.", "los!", "laufen!", "gehen!",
          "lauf beendet.", "gang beendet.", "fahrt beendet.", "trabpause.", "gehpause.", "einlaufen.", "auslaufen.", "intervalle geschafft.",
          "locker treten.", "einfahren.", "ausfahren.", ("hälfte geschafft.", "Halbzeit. Weiter so!"), "noch ein kilometer.", "noch fünf minuten.", "ziel erreicht.", "stark!",
          "etwas ruhiger.", "etwas ruhiger treten.", ("bloc geschafft.", "Block geschafft."), "mach dich bereit.", "pause.", "seite wechseln.",
          "letzte runde.", "linke seite.", "rechte seite."],
)
EN = dict(
    BEIDE=["kilometre", "kilometres", "minute", "minutes", "second", "seconds", "hour", "hours", "kilocalorie", "kilocalories", "metres climbed",
           "per kilometre", "kilometres per hour", "hundred", "thousand"],
    MITTE=["pace", "speed", "average", "time", "heart rate", "target up to", "interval", "of", "point", "and"],
    SATZ=["on target.", "seconds too slow.", "seconds faster than planned.", "go!", "run!", "walk!", "run finished.", "walk finished.", "ride finished.",
          "jog rest.", "walk rest.", "warm-up.", "cool-down.", "intervals done.", "easy pedalling.", ("half way there.", "Halfway. Keep going!"), "one kilometre to go.",
          "five minutes to go.", "goal reached.", "great!", "a little easier.", "pedal a little easier.", ("bloc complete.", "Block complete."), "well done!",
          "get ready.", "rest.", "switch sides.", "last round.", "left side.", "right side."],
)

def eintraege(sp):
    """Liste (Schlüssel, Sprechtext) für eine Sprache"""
    cfg, zahl = (DE, de_zahl) if sp == "de" else (EN, en_zahl)
    out = []
    def teil(x): return x if isinstance(x, tuple) else (x, x)
    for x in cfg["BEIDE"]:
        k, s = teil(x); out += [(k, s + ","), (k + ".", s + ".")]
    for x in cfg["MITTE"]:
        k, s = teil(x); out.append((k, s if isinstance(x, tuple) else s + ","))   # mit eigenem Sprechtext: genau so, ohne Komma
    for x in cfg["SATZ"]:
        k, s = teil(x); out.append((k, s[0].upper() + s[1:] if s == s.lower() else s))
    for n in range(100):
        if sp == "de" and n == 1: continue   # „ein“, „eine“, „eins“ stehen oben
        w = zahl(n); out += [(str(n), w + ","), (str(n) + ".", w + ".")]
    if sp == "de":
        for h in range(2, 10):
            w = de_zahl(h) + "hundert"; out += [(str(h * 100), w + ","), (str(h * 100) + ".", w + ".")]
    out += [("@%d" % t, pacesatz(sp, t)) for t in range(PACE_VON, PACE_BIS + 1)]   # Schlüssel „@Sekunden“
    return out

def pacesatz(sp, t):
    """Der ganze Satz nach „Pace“, am Stück gesprochen (klingt viel natürlicher als zusammengesetzt)"""
    m, s = divmod(t, 60)
    if sp == "de":
        x = de_zahl(m) + " Minuten"
        if s: x += " eine Sekunde" if s == 1 else " " + de_zahl(s) + " Sekunden"
        x += " pro Kilometer."
    else:
        x = en_zahl(m) + " minutes"
        if s: x += " one second" if s == 1 else " " + en_zahl(s) + " seconds"
        x += " per kilometre."
    return x[0].upper() + x[1:]

# ---------------------------------------------------------------- Ton
def trimmen(x, sr):
    """Stille an den Enden weg, Pegel angleichen (RMS des Sprechteils), kurze Ein-/Ausblendung"""
    f = x.astype(np.float32) / 32768.0
    hop = int(sr * 0.005)
    n = len(f) // hop
    if n < 4: return f
    pegel = np.sqrt((f[: n * hop].reshape(n, hop) ** 2).mean(axis=1) + 1e-12)
    laut = np.where(pegel > 10 ** (-42 / 20))[0]
    if len(laut) == 0: return f
    a, b = max(0, laut[0] - 1), min(n, laut[-1] + 2)
    f = f[a * hop: b * hop]
    rms = np.sqrt((f ** 2).mean() + 1e-12)
    f = f * (10 ** (-20 / 20) / rms)          # Ziel: -20 dBFS RMS
    spitze = np.abs(f).max()
    if spitze > 0.89: f = np.tanh(f / spitze * 1.2) / np.tanh(1.2) * 0.89   # weich begrenzen statt übersteuern
    e = int(sr * 0.008)
    if len(f) > 3 * e:
        r = np.linspace(0, 1, e); f[:e] *= r; f[-e:] *= r[::-1]
    return f

def als_wav(f, sr, pfad):
    with wave.open(pfad, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(f, -1, 1) * 32767).astype(np.int16).tobytes())

def bauen(sp, modell, ziel, ffmpeg, nur=None):
    try:
        from piper_tts import PiperVoice
    except ImportError:
        from piper import PiperVoice
    try:
        from piper_tts import SynthesisConfig
    except ImportError:
        from piper import SynthesisConfig
    stimme = PiperVoice.load(modell)
    tempo = SynthesisConfig(length_scale=TEMPO_EN if sp == "en" else TEMPO)
    langsam = SynthesisConfig(length_scale=TEMPO_PACE)
    os.makedirs(ziel, exist_ok=True)
    alt = {}
    if nur:   # nur die genannten Schlüssel neu sprechen, alle anderen Clips bleiben
        with open(os.path.join(ziel, "manifest.txt"), encoding="utf-8") as m:
            alt = {z.split("\t")[0]: z.rstrip("\n") for z in m if z.strip()}
    for dat in [] if nur else os.listdir(ziel):
        if dat.endswith((".opus", ".ogg")) or dat == "manifest.txt": os.remove(os.path.join(ziel, dat))
    zeilen = []
    with tempfile.TemporaryDirectory() as tmp:
        for i, (schl, text) in enumerate(eintraege(sp), 1):
            if nur and schl in alt and not any(schl == k or (k == "@" and schl.startswith("@")) for k in nur):
                zeilen.append(alt[schl]); continue
            teile = [c.audio_int16_array for c in stimme.synthesize(text, langsam if schl.startswith("@") else tempo)]
            sr = stimme.config.sample_rate
            f = trimmen(np.concatenate(teile), sr)
            w = os.path.join(tmp, "x.wav"); als_wav(f, sr, w)
            name = "c%04d.ogg" % i
            subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-i", w, "-ar", "24000", "-ac", "1", "-c:a", "libopus", "-b:a", "24k", "-application", "voip", os.path.join(ziel, name)], check=True)
            zeilen.append("%s\t%s\t%d" % (schl, name, round(len(f) / sr * 1000)))
    with open(os.path.join(ziel, "manifest.txt"), "w", encoding="utf-8", newline="\n") as m:
        m.write("\n".join(zeilen) + "\n")
    gr = sum(os.path.getsize(os.path.join(ziel, d)) for d in os.listdir(ziel))
    print(sp, len(zeilen), "Clips,", round(gr / 1024), "KB")

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--piper-voices", required=True)
    ap.add_argument("--sprache", choices=["de", "en"])
    ap.add_argument("--ffmpeg", default="ffmpeg")
    ap.add_argument("--nur", nargs="+", help="nur diese Schlüssel neu sprechen (\"@\" = alle Pace-Sätze)")
    a = ap.parse_args()
    wurzel = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "android", "app", "src", "main", "assets", "sprache")
    modelle = {"de": "de_DE-thorsten-high.onnx", "en": "en_GB-alba-medium.onnx"}
    for sp in ([a.sprache] if a.sprache else ["de", "en"]):
        bauen(sp, os.path.join(a.piper_voices, modelle[sp]), os.path.join(wurzel, sp), a.ffmpeg, a.nur)
