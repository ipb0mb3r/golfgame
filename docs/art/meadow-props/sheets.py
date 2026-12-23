# Puts rig.cjs pictures together into phone look sheets: python3 sheets.py <folder with the pngs>   — Agent: artist
import sys, os
from PIL import Image, ImageDraw, ImageFont
src, here = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
font = lambda s, b=True: ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-%s.otf' % ('Bold' if b else 'Medium'), s)
W, G, INK, SUB, BG = 1170, 12, '#24343c', '#51636b', '#faf6ec'
im = lambda n: Image.open(f'{src}/{n}.png').convert('RGB')
def fit(p, w, h, box=None):
    if box: p = p.crop(box)
    k = max(w / p.width, h / p.height); q = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
    x, y = (q.width - w) // 2, (q.height - h) // 2
    return q.crop((x, y, x + w, y + h))
def tag(img, t):
    d = ImageDraw.Draw(img, 'RGBA'); f = font(26, False); w = d.textlength(t, font=f)
    d.rounded_rectangle((12, img.height - 54, 36 + w, img.height - 12), 20, fill=(36, 52, 60, 205)); d.text((24, img.height - 49), t, font=f, fill='white'); return img
def sheet(out, title, options):
    rows = []
    for name, sub, pics in options:
        head = Image.new('RGB', (W, 118), BG); d = ImageDraw.Draw(head); d.text((24, 14), name, font=font(46), fill=INK); d.text((24, 72), sub, font=font(29, False), fill=SUB); rows.append(head)
        for line in pics:
            n = len(line); w = (W - G * (n - 1)) // n; h = line[0][2]; r = Image.new('RGB', (W, h + G), BG)
            for i, (p, t, _, box) in enumerate(line): r.paste(tag(fit(im(p), w, h, box), t), (i * (w + G), 0))
            rows.append(r)
    head = Image.new('RGB', (W, 110), INK); ImageDraw.Draw(head).text((24, 26), title, font=font(48), fill='white'); rows.insert(0, head)
    o = Image.new('RGB', (W, sum(r.height for r in rows)), BG); y = 0
    for r in rows: o.paste(r, (0, y)); y += r.height
    o.save(f'{here}/{out}', quality=86); print(out, o.size)
if not os.path.exists(f'{src}/close-hayA.png'): sheet_old, sheet = sheet, lambda *a: None  # round 1 pictures not in this folder
play = (0, 330, 780, 1010)
sheet('01-hay-options.jpg', '1 · Haymaking: which shapes?', [(f'{k} · {n}', s, [[('close-hay' + k, 'close up', 560, (0, 60, 1280, 600))], [('p03' + k, 'hole 3, from the tee', 500, play), ('p18' + k, 'hole 18, approach', 500, play)]]) for k, n, s in [
  ('A', 'Round and soft', 'rounded tiers like our trees, big round bales, a pyramid'), ('B', 'Tall and old-style', 'pointed haycocks on a pole, a long rick with a ladder, a cart'), ('C', 'Square and stacked', 'tied bundles, square bales, a stepped stack')]])
sheet('02-wall-options.jpg', '2 · Field walls: which shapes?', [(f'{k} · {n}', s, [[('close-wall' + k, 'close up: wall, stile, gate, wall, broken end', 560, (0, 60, 1280, 600))], [('p01' + k, 'hole 1, from the tee', 620, (0, 400, 780, 820))]]) for k, n, s in [
  ('A', 'Dry stone, red-roofed gate', 'big blocks with leaning cap stones; matches the windmill'), ('B', 'Field stones, log gate', 'round boulders in two rows, a bowed log, an open field gate'), ('C', 'Neat wall, stone arch', 'smooth wall with a flat pale top, an arch with red tiles')]])
sheet('03-oak-options.jpg', '3a · The great oak and the stump', [(f'{k} · {n}', s, [[('close-oak' + k, 'close up', 560, (0, 60, 1280, 600))], [('p13' + k, 'hole 13, inside the bend', 620, (0, 380, 780, 800))]]) for k, n, s in [
  ('A', 'The wide umbrella', 'low and very broad, limbs in view; hollow stump'), ('B', 'The round king', 'our round tree grown huge, fat trunk; snapped stump'), ('C', 'The crooked old one', 'forked, two crowns, one bare branch; low sawn stump')]])
sheet('04-trunk-options.jpg', '3b · The fallen trunk (hole 11)', [(f'{k} · {n}', s, [[('p11' + k, 'hole 11, from the fairway', 560, (0, 440, 780, 830))], [('close-trunk' + k, 'close up', 440, (100, 150, 1180, 560))]]) for k, n, s in [
  ('A', 'One whole giant', 'roots in the air; you must play over it'), ('B', 'Broken in two', 'a gap in the middle: go through or over'), ('C', 'The hollow log', 'short and fat, open ends; go over or round the right')]])
if os.path.exists(f'{src}/flA.png'):
    sheet('05-flower-options.jpg', '4 · Flowers on the yellow land', [('Today', 'yellow buttercups vanish, only a few reds show', [[('flnow', 'today', 480, (0, 480, 780, 1100))]])] + [(f'{k} · {n}', s, [[('fl' + k, k, 480, (0, 480, 780, 1100))]]) for k, n, s in [('A', 'Poppies', 'red only (drawn denser than final, to compare colours)'), ('B', 'Poppies and daisies', 'red and cream white (denser than final)'), ('C', 'Cornflowers and daisies', 'blue and cream white (denser than final)')]])
if not os.path.exists(f'{src}/close-hayA.png'): sheet = sheet_old
# the chosen set (jobs2.cjs pictures)
if os.path.exists(f'{src}/f18.png'):
    full = (0, 0, 1280, 600)
    sheet('06-chosen-set.jpg', 'The chosen set', [
        ('Haymaking (A) and the stump', 'haycock, round bale, stack, loaded cart, hollow stump', [[('setHay', 'Meadow', 520, full)], [('setHayIsland', 'colour test: Island', 270, full), ('log', 'the hollow log (C)', 270, full)]]),
        ('Field walls (A)', 'wall, stile, gate, broken end', [[('setWall', 'Meadow', 520, full)], [('setWallAlpine', 'colour test: Alpine', 270, full), ('oak', 'the great oak (A)', 270, full)]])])
    t = (0, 330, 780, 1130)
    sheet('07-on-the-holes.jpg', 'The chosen set on the holes', [
        ('Holes 1 and 13', 'the gate ahead on the left; the oak inside the bend', [[('f01', 'hole 1, tee', 600, t), ('f13', 'hole 13, first leg', 600, t)]]),
        ('Holes 16 and 18', 'bales on the field beside the hole; the harvest is home', [[('f16', 'hole 16, looking left', 600, t), ('f18', 'hole 18, approach', 600, t)]]),
        ('Hole 11: keep the right bunker?', 'left: no front bunkers. right: the log plus the right bunker', [[('f11', 'log only', 600, t), ('f11k', 'log + right bunker', 600, t)]])])
