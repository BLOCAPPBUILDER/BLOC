# Erzeugt die kleinen BLOC-Schriften (BMFont .fnt + .png) je Uhr aus Roboto Condensed Bold (Apache-2.0, siehe LIZENZEN.md).
# Grund: Die kleinste Garmin-Systemschrift ist z. B. auf der fēnix 5S Plus 26 px hoch – auf Wear sind die Beschriftungen
# im Verhältnis etwa halb so groß. Mit eigenen Schriften stimmen die Proportionen wie auf Wear (Raster 192).
# Aufruf: python -I werkzeuge/schriften.py <Pfad zu RobotoCondensed-Bold.ttf>
import os, sys
from PIL import Image, ImageDraw, ImageFont

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.dirname(HIER)
# Ordner -> (kürzere Bildschirmseite in px, kleinste lesbare Schrift in px, hart: ohne Kantenglättung – PIL zerlegt dabei kleine Buchstaben, daher aus)
GERAETE = {
    "resources": (240, 11, False),          # fēnix 5S Plus (MIP) und Grundwert
    "resources-fenix7": (260, 11, False),
    "resources-venusq2": (320, 11, False),
    "resources-venu2s": (360, 12, False),
    "resources-fr165": (390, 12, False),
    "resources-venu2": (416, 13, False),
}
# Schriftgrößen in Rastereinheiten (Em-Größe auf 192er-Raster), Ids S0..S4
GROESSEN = [5.5, 6.5, 8, 10, 12.5]
MARKE = 9.5   # Wear 8,5 – auf Garmin eine Spur größer, weil die Uhren kleiner sind
ZEILE = 1.32   # Zeilenhöhe / Em, passt zu R.schrift()
ZEICHEN = [chr(c) for c in range(32, 127)] + list("ÄÖÜäöüß·×–—…’‘‚„“”°✓↻½€‹›«»Ø±àáâãåæçèéêëìíîïñòóôõùúûýÿÀÁÂÃÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÙÚÛÝœŒ")


def schrift(ttf, px, ziel, name, mip, zeichen=None):
    f = ImageFont.truetype(ttf, px)
    modus = "1" if mip else "L"
    asc, desc = f.getmetrics()
    zeile = max(round(px * ZEILE), asc + desc)
    oben = (zeile - asc - desc) // 2
    glyphen = []
    kappe = -f.getbbox("H", anchor="ls")[1]
    for ch in (zeichen or ZEICHEN):
        ff = f
        if ch == "✓" and zeichen is None:   # fehlt in allen freien Schriften: selbst gezeichnet, so hoch wie Großbuchstaben
            glyphen.append((ch, 0, -kappe, round(kappe * 1.15), kappe, round(kappe * 1.15) + 1, None))
            continue
        if ch != " " and f.getmask(ch, mode=modus).getbbox() is None:
            continue
        l, t, r, b = ff.getbbox(ch, anchor="ls", mode=modus)   # Grundlinie = 0
        vor = round(ff.getlength(ch))
        glyphen.append((ch, l, t, max(r - l, 0), max(b - t, 0), vor, ff))
    breite, x, y, reihe = 256, 1, 1, 0
    pos = []
    for g in glyphen:
        w, h = g[3], g[4]
        if x + w + 1 > breite:
            x, y, reihe = 1, y + reihe + 1, 0
        pos.append((x, y))
        x += w + 1
        reihe = max(reihe, h)
    hoehe = 1
    while hoehe < y + reihe + 1:
        hoehe *= 2
    bild = Image.new("RGBA", (breite, hoehe), (0, 0, 0, 0))
    d = ImageDraw.Draw(bild)
    if mip:
        d.fontmode = "1"   # MIP mischt keine Graustufen sauber: harte, gehintete Pixel wie Garmins eigene Schriften
    zeilen = []
    for (ch, l, t, w, h, vor, ff), (gx, gy) in zip(glyphen, pos):
        if ff is None:
            dk = max(1.5, kappe * 0.2)
            d.line([(gx + dk / 2, gy + h * 0.55), (gx + w * 0.38, gy + h - dk / 2), (gx + w - dk / 2, gy + dk / 2)], fill=(255, 255, 255, 255), width=round(dk), joint="curve")
        elif w and h:
            d.text((gx - l, gy - t), ch, font=ff, fill=(255, 255, 255, 255), anchor="ls")
        zeilen.append(f"char id={ord(ch)} x={gx} y={gy} width={w} height={h} xoffset={l} yoffset={oben + asc + t} xadvance={vor} page=0 chnl=15")
    # Garmin liest die Helligkeit: Kantenglättung nur, wenn auch RGB abgestuft ist (vormultipliziert)
    px_ = bild.load()
    for yy in range(hoehe):
        for xx in range(breite):
            a = px_[xx, yy][3]
            px_[xx, yy] = (a, a, a, a)
    bild.save(os.path.join(ziel, name + ".png"))
    with open(os.path.join(ziel, name + ".fnt"), "w", encoding="utf-8", newline="\n") as o:
        o.write(f'info face="BLOC" size={px} bold=1 italic=0 charset="" unicode=1 stretchH=100 smooth=1 aa=1 padding=0,0,0,0 spacing=1,1\n')
        o.write(f"common lineHeight={zeile} base={oben + asc} scaleW={breite} scaleH={hoehe} pages=1 packed=0\n")
        o.write(f'page id=0 file="{name}.png"\n')
        o.write(f"chars count={len(zeilen)}\n")
        o.write("\n".join(zeilen) + "\n")


def main():
    ttf = sys.argv[1]
    schwarz = os.path.join(os.path.dirname(ttf), "Roboto-Black.ttf")   # Wortmarke wie Zeichner.marke (Roboto Black)
    for ordner, (m, mini, mip) in GERAETE.items():
        ziel = os.path.join(WURZEL, ordner, "fonts")
        os.makedirs(ziel, exist_ok=True)
        s = m / 192.0
        xml = ['<fonts>']
        for i, g in enumerate(GROESSEN):
            px = max(round(g * s), mini)
            schrift(ttf, px, ziel, f"s{i}", mip)
            xml.append(f'    <font id="S{i}" filename="s{i}.fnt" antialias="{"false" if mip else "true"}"/>')
        px = max(round(MARKE * s), mini)
        schrift(schwarz, px, ziel, "marke", mip, "BLOC")
        xml.append(f'    <font id="Marke" filename="marke.fnt" antialias="{"false" if mip else "true"}"/>')
        xml.append('</fonts>')
        with open(os.path.join(ziel, "fonts.xml"), "w", encoding="utf-8", newline="\n") as o:
            o.write("\n".join(xml) + "\n")
        print(ordner, [max(round(g * s), mini) for g in GROESSEN])


main()
