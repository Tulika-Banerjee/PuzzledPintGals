"""Shape PenGPT words as OpenType ligatures so journal text stays HTML.

Use the official inference script and handwriting checkpoint (Sam Greydanus,
https://github.com/greydanus/pengpt). Install numpy, fonttools and brotli, then run:
  python scripts/atlanta/build-journal-hand.py /path/to/pen.py /path/to/hand.npz
"""
import importlib.util
import json
import math
from pathlib import Path
import subprocess
import sys

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

root = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("pengpt_inference", sys.argv[1])
inference = importlib.util.module_from_spec(spec)
spec.loader.exec_module(inference)
model = inference.Pen(sys.argv[2])

copy = """
import { archivePlaces } from './src/components/atlanta/archivePlaces.js';
import { giftHuntRules, giftStops } from './src/components/atlanta/cityBonus.js';
console.log(JSON.stringify([
  ...Object.values(archivePlaces).flatMap(entry=>[
    entry.title, entry.label, entry.studyLabel, entry.marginNote, entry.annotation, ...entry.notes,
  ]),
  ...giftHuntRules, ...giftStops.map(stop=>stop.clue),
  'Hunt', 'Archive notes', 'How to follow the trail',
  'Visit a landmark to add its sketch and notes here.',
].filter(Boolean)));
"""
texts = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", copy], cwd=root))
words = sorted(set(" ".join(texts).split()), key=lambda word: (-len(word), word))
characters = sorted(set("".join(words) + "0123456789"))
tokens = [*characters, *[word for word in words if len(word)>1]]
aliases = str.maketrans({"’":"'", "‘":"'", "é":"e", "ç":"c"})
drawings = model.write(" ".join(unit.translate(aliases) for unit in tokens), writer="sam")
if len(drawings) != len(tokens):
    raise RuntimeError("PenGPT returned an unexpected number of glyphs")

scale = 3600
ink_width = 25


def path_outline(pen, points):
    # Build a filled outline around each centerline from the model.
    line = []
    for point in points:
        if not line or point != line[-1]:
            line.append(point)
    if len(line) < 2:
        if line:
            x, y = line[0]
            ring = [(x+ink_width*math.cos(-i*math.tau/12),y+ink_width*math.sin(-i*math.tau/12)) for i in range(12)]
            contour(pen, ring)
        return

    normals = []
    for (x,y),(u,v) in zip(line,line[1:]):
        length = math.hypot(u-x,v-y)
        normals.append(((y-v)/length,(u-x)/length))

    left, right = [], []
    for index,(x,y) in enumerate(line):
        a = normals[max(0,index-1)]
        b = normals[min(index,len(normals)-1)]
        nx, ny = a[0]+b[0], a[1]+b[1]
        length = math.hypot(nx,ny)
        if length<.2:
            nx,ny,length=b[0],b[1],1
        left.append((x+ink_width*nx/length,y+ink_width*ny/length))
        right.append((x-ink_width*nx/length,y-ink_width*ny/length))
    contour(pen,left+right[::-1])


def contour(pen, points):
    pen.moveTo(tuple(map(round,points[0])))
    for point in points[1:]:
        pen.lineTo(tuple(map(round,point)))
    pen.closePath()


def make_glyph(drawing, unit):
    pen = TTGlyphPen(None)
    ink = drawing[drawing[:,2]>0]
    if not len(ink):
        return pen.glyph(), (360,0)
    offset = float(ink[:,0].min())
    width = (float(ink[:,0].max())-offset)*scale
    for first,last in inference.strokes(drawing):
        line = [((x-offset)*scale+45,-y*scale) for x,y in drawing[first:last,:2]]
        path_outline(pen,line)
    if unit.endswith("é"):
        x = width - 87
        path_outline(pen,[(x,525),(x+92,647)])
    if "ç" in unit:
        x = 45 + width*(unit.index("ç")+.52)/len(unit)
        path_outline(pen,[(x,-18),(x+43,-84),(x+21,-138),(x-41,-145)])
    glyph = pen.glyph()
    glyph.recalcBounds(None)
    return glyph,(round(width+102),glyph.xMin)


def char_name(char):
    return f"u{ord(char):04X}"


font = FontBuilder(1000,isTTF=True)
glyphs = {".notdef":TTGlyphPen(None).glyph(),"space":TTGlyphPen(None).glyph()}
metrics = {".notdef":(0,0),"space":(305,0)}
rules = []
for index,(unit,drawing) in enumerate(zip(tokens,drawings)):
    name = char_name(unit) if len(unit)==1 else f"word{index:04}"
    glyphs[name],metrics[name]=make_glyph(drawing,unit)
    if len(unit)>1:
        rules.append(f"sub {' '.join(map(char_name,unit))} by {name};")

font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap({32:"space",**{ord(char):char_name(char) for char in characters}})
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=1020,descent=-395)
font.setupNameTable({
    "familyName":"Atlanta Journal Hand","styleName":"Regular",
    "uniqueFontIdentifier":"Atlanta Journal Hand 1.0","psName":"AtlantaJournalHand-Regular",
    "description":"Original journal letterforms generated offline using Sam Greydanus's PenGPT, writer sam.",
    "vendorURL":"https://github.com/greydanus/pengpt",
})
font.setupOS2(sTypoAscender=1020,sTypoDescender=-395,usWinAscent=1160,usWinDescent=500)
font.setupPost()
addOpenTypeFeaturesFromString(font.font,"feature liga {\n"+"\n".join(rules)+"\n} liga;")
font.font.flavor="woff2"
font.save(root/"public/art/journal-hand.woff2")
print(f"Saved the journal font with {len(rules)} handwritten word forms.")
