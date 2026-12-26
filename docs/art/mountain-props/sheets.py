# Puts rig.cjs pictures together into phone look sheets: python3 sheets.py <folder with the pngs>   — Agent: artist
import sys, os
from PIL import Image, ImageDraw, ImageFont
src, here = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
font = lambda s, b=True: ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-%s.otf' % ('Bold' if b else 'Medium'), s)
W, G, INK, SUB, BG = 1170, 12, '#24343c', '#51636b', '#faf6ec'
def fit(n, w, h, box):
    p = Image.open(f'{src}/{n}.png').convert('RGB').crop(box); k = max(w / p.width, h / p.height); q = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
    x, y = (q.width - w) // 2, (q.height - h) // 2; return q.crop((x, y, x + w, y + h))
def tag(img, t):
    d = ImageDraw.Draw(img, 'RGBA'); f = font(26, False); w = d.textlength(t, font=f)
    d.rounded_rectangle((12, img.height - 54, 36 + w, img.height - 12), 20, fill=(36, 52, 60, 205)); d.text((24, img.height - 49), t, font=f, fill='white'); return img
def sheet(out, title, options):
    rows = [Image.new('RGB', (W, 110), INK)]; ImageDraw.Draw(rows[0]).text((24, 26), title, font=font(48), fill='white')
    for name, sub, lines in options:
        head = Image.new('RGB', (W, 118), BG); d = ImageDraw.Draw(head); d.text((24, 14), name, font=font(46), fill=INK); d.text((24, 72), sub, font=font(29, False), fill=SUB); rows.append(head)
        for line in lines:
            w = (W - G * (len(line) - 1)) // len(line); r = Image.new('RGB', (W, line[0][2] + G), BG)
            for i, (p, t, h, box) in enumerate(line): r.paste(tag(fit(p, w, h, box), t), (i * (w + G), 0))
            rows.append(r)
    o = Image.new('RGB', (W, sum(r.height for r in rows)), BG); y = 0
    for r in rows: o.paste(r, (0, y)); y += r.height
    o.save(f'{here}/{out}', quality=86); print(out, o.size)
full, play = (0, 0, 1280, 660), (0, 300, 780, 1010)
if os.path.exists(f'{src}/close-cableA.png'):
    sheet('01-cableway-options.jpg', '1 · The cableway: which shapes?', [(f'{k} · {n}', s, [[('close-cable' + k, 'close up', 600, full)], [('p01' + k, 'hole 1, from the tee', 620, (0, 470, 780, 885))]]) for k, n, s in [
        ('A', 'Timber and stone', 'chalet-style station, wooden towers, square red cabins'), ('B', 'Clean and modern', 'open white station, white column, wide cabins'), ('C', 'Toy gondolas', 'round stone tower, lattice mast, little egg cabins')]])
    sheet('02-rock-options.jpg', '2 · Rocks: which shapes?', [(f'{k} · {n}', s, [[('close-rock' + k, 'close up: boulder, slab, needle, cliff', 600, full)], [('p05' + k, 'hole 5, over the corner', 620, (0, 440, 780, 855))]]) for k, n, s in [
        ('A', 'Round and fat', 'soft outlines, moss on top; bounces are easiest to read'), ('B', 'Sharp and cut', 'broken blocks, pointed needles, a tilted slab'), ('C', 'Stacked layers', 'flat plates piled up, a balancing stone')]])
    sheet('03-hut-options.jpg', '3 · Mountain huts: which shapes?', [(f'{k} · {n}', s, [[('close-hut' + k, 'close up: shelter, hay hut, hay rack, chapel', 600, full)], [('p07' + k, 'hole 7, approach', 520, play), ('p08' + k, 'hole 8, approach', 520, play)]]) for k, n, s in [
        ('A', 'Low and broad', 'stone feet, wide roofs, roofed hay rack, pointed spire'), ('B', 'Tall and steep', 'tent-shaped hut, hay on poles, onion dome'), ('C', 'All stone', 'round hut, grass roof, stone posts, open bell wall')]])
# round 2: the picks (jobs2.cjs)
if os.path.exists(f'{src}/setCable.png'):
    t = (0, 330, 780, 1130)
    sheet('04-picks-on-the-holes.jpg', 'Your picks on the holes', [
        ('Cableway A, moving cabins', 'mountain station, tower, valley station with a waiting room', [[('setCable', 'close up', 600, full)], [('c01', 'hole 1, tee', 400, t), ('c06', 'hole 6, tee', 400, t), ('c09', 'hole 9, approach', 400, t)]]),
        ('Rocks A', 'the tall stone now has a ledge; every rock is round from above', [[('setRock', 'close up', 600, full)], [('r05', 'hole 5, over the corner', 620, (0, 440, 780, 855))]])])
if os.path.exists(f'{src}/setHut1.png'):  # the round 2 question, for history
    sheet('05-hut-mix.jpg', 'Huts, round 2: with or without hay?', [
        ('Mix 1 · with hay', 'A-frame, hay hut, roofed hay rack, pointed church', [[('setHut1', 'close up', 600, full)]]),
        ('Mix 2 · no hay', 'A-frame, log hut, stacked firewood, pointed church', [[('setHut2', 'close up', 600, full)]])])
if os.path.exists(f'{src}/h02.png'):
    t = (0, 300, 780, 1100)
    sheet('06-huts-and-village.jpg', 'The huts and the village', [
        ('Huts, mix 2', 'A-frame, log hut, stacked firewood, church', [[('setHut', 'close up', 600, full)]]),
        ('On the way down', 'one kind per hole', [[('h02C', 'hole 2, approach', 400, t), ('h07', 'hole 7, approach', 400, t), ('h08', 'hole 8, approach', 400, t)]]),
        ('Hole 9: everything together', 'church, chalets and the valley station', [[('c09', 'approach', 600, t), ('c09w', 'from closer by', 600, t)]]),
        ('Hole 6: the cable car and a real cliff', 'the cliff needs a camera fix first', [[('c06', 'from the tee', 600, t), ('k06', 'the cliff, looking back at the tee', 600, t)]])])
if os.path.exists(f'{src}/h02A.png'):
    sheet('07-hole-2-stones.jpg', 'Hole 2: which rocks on the left?', [(f'{k} · {n}', s, [[('h02' + k, 'hole 2, approach', 560, (0, 380, 780, 755))]]) for k, n, s in [
        ('A', 'No rocks', 'the A-frame stands alone'), ('B', 'Round boulders', 'low and soft, like on hole 5'), ('C', 'A rocky peak', 'wide at the foot, steps up to a point')]])
if os.path.exists(f'{src}/h04.png'):
    t = (0, 300, 780, 1100)
    sheet('08-hole-4-and-5.jpg', 'Holes 4 and 5', [
        ('Hole 4: boulders at the creek', 'no huts; two boulders make a gate for the shot over the water', [[('h04', 'from the lay-up', 600, t), ('h04d', 'from the drive', 600, t)], [('h04w', 'the creek from the side', 560, (0, 560, 780, 940))]]),
        ('Hole 5: with or without the tall stone?', 'left with, right without', [[('r05', 'with', 600, t), ('r05n', 'without', 600, t)]])])
