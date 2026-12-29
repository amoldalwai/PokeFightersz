"""Picks walk frames per Pokemon from the extra sprites (assets/xs) and writes data/walk.js.
Frames are chosen so the look (artist, colours) matches and the legs change a little between frames, ordered A-B-C-B.
Each Pokemon gets one set and, when other frames are also similar enough, up to two more as variations (sprites with attack effects are never used).

  python build_walk.py pick <rawDir> <firstId> <lastId> <out.json>   (slow: run several ranges in parallel)
  python build_walk.py merge <picks.json> [<picks.json> ...]         (writes data/walk.js)

rawDir = the 288 px downloads (<name>/<sid>.png, index.json) made by fetch_extrasprites.js"""
import os, sys, json, itertools
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
W, FEET = 288, 260


def good(r): return r['look'] <= .40 and r['step'] <= .40 and r['stay'] >= .58 and r['motion'] <= .5


def feats(im, ref_area):
    m = np.array(im)[:, :, 3] > 40
    ys, xs = np.where(m)
    if len(ys) < 50: return None
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    w, h = x1 - x0, y1 - y0
    s = (ref_area / m.sum()) ** .5
    nw, nh = max(1, int(round(w * s))), max(1, int(round(h * s)))
    crop = im.crop((x0, y0, x1, y1)).resize((nw, nh), Image.NEAREST)
    mm = np.array(crop)[:, :, 3] > 40
    low = mm[nh // 2:]
    cx = int(np.where(low.any(0))[0].mean()) if low.any() else nw // 2
    px, py = W // 2 - cx, FEET - nh
    if px < 0 or py < 0 or px + nw > W: return None
    cv = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    cv.paste(crop, (px, py), crop)
    arr = np.array(cv)
    return dict(nh=nh, aspect=w / h, arr=arr, mask=arr[:, :, 3] > 40)


def iou(a, b):
    u = (a | b).sum()
    return (a & b).sum() / u if u else 0


def pick(raw, lo_id, hi_id, out_json):
    xs_txt = open(os.path.join(here, '..', 'data', 'extrasprites.js'), encoding='utf-8').read()
    XS = json.loads(xs_txt[xs_txt.index('{'):xs_txt.rindex('}') + 1])
    idx = json.load(open(os.path.join(raw, 'index.json'), encoding='utf-8'))
    res = {}
    for pid in range(lo_id, hi_id + 1):
        rec = idx.get(str(pid))
        if not rec: continue
        name = rec['name']; art = rec.get('a', {})
        have = {r[0] for r in XS.get(str(pid), [])}
        d = os.path.join(raw, name)
        ids = [f[:-4] for f in sorted(os.listdir(d)) if f.endswith('.png') and f[:-4] in have]
        if len(ids) < 4:
            print(pid, name, 'too few sprites', flush=True); continue
        ims = {i: Image.open(os.path.join(d, i + '.png')).convert('RGBA') for i in ids}
        areas = [(np.array(im)[:, :, 3] > 40).sum() for im in ims.values()]
        stat = {}  # area and share of strongly coloured pixels: attack effects (swirls, flames, bolts) raise both against the Pokemon's own sprites
        for i, im in ims.items():
            a = np.array(im); m = a[:, :, 3] > 40; rgb = a[m][:, :3].astype(int)
            stat[i] = (int(m.sum()), float(((rgb.max(1) - rgb.min(1)) > 110).mean()) if len(rgb) else 0)
        med_area = float(np.median([s[0] for s in stat.values()])); med_sat = float(np.median([s[1] for s in stat.values()]))
        effect = {i for i, s in stat.items() if s[0] > 1.4 * med_area or s[1] > 1.4 * med_sat + .02}
        ref_area = float(np.median(areas)) * 0.9 / 9 * 0.5
        F = {}
        for i, im in ims.items():
            f = feats(im, ref_area)
            if f: F[i] = f
        if len(F) < 4:
            print(pid, name, 'too few usable', flush=True); continue
        asp = np.median([f['aspect'] for f in F.values()])
        hs = np.median([f['nh'] for f in F.values()])
        C = [i for i, f in F.items() if i not in effect and .7 * asp < f['aspect'] < 1.35 * asp and .8 * hs < f['nh'] < 1.2 * hs]
        top, mid = FEET - int(hs) - 10, FEET - int(hs * .42)
        D = {}
        for a, b in itertools.combinations(C, 2):
            A, B = F[a], F[b]
            inter = A['mask'] & B['mask']
            dmask = 1 - iou(A['mask'], B['mask'])
            dcol = float(np.abs(A['arr'][inter][:, :3].astype(int) - B['arr'][inter][:, :3].astype(int)).mean() / 255) if inter.sum() > 40 else .5
            ca = A['arr'][A['mask']][:, :3].mean(0); cb = B['arr'][B['mask']][:, :3].mean(0)
            dpal = float(np.abs(ca - cb).mean() / 255)
            dart = 0 if art.get(a) == art.get(b) else .12
            motion = 1 - iou(A['mask'][mid:FEET + 2], B['mask'][mid:FEET + 2])
            upper = iou(A['mask'][top:mid], B['mask'][top:mid])
            D[(a, b)] = D[(b, a)] = dict(look=dcol + dpal * .7 + dart, motion=motion, upper=upper, dmask=dmask)
        LO, HI = .12, .55
        found = []
        for a, b, c in itertools.permutations(C, 3):
            if a > c: continue
            ab, bc, ac = D[(a, b)], D[(b, c)], D[(a, c)]
            if ac['motion'] < LO or ac['motion'] > HI: continue
            if ab['motion'] < LO * .5 or bc['motion'] < LO * .5: continue
            if ab['dmask'] >= ac['dmask'] or bc['dmask'] >= ac['dmask']: continue
            look = max(ab['look'], bc['look'], ac['look'])
            step = max(ab['dmask'], bc['dmask'])
            stay = min(ab['upper'], bc['upper'])
            score = -(look * 2.0 + step) + stay * .8
            found.append(dict(score=round(float(score), 3), ids=[a, b, c], look=round(float(look), 3), step=round(float(step), 3), motion=round(float(ac['motion']), 3), stay=round(float(stay), 3)))
        found.sort(key=lambda r: -r['score'])
        sets = []
        for r in found:
            if not good(r): continue
            if all(not set(r['ids']) & set(s['ids']) for s in sets): sets.append(r)
            if len(sets) == 3: break
        if found and not sets: sets = [found[0]]  # kept so the numbers show why it was dropped
        res[pid] = dict(name=name, sets=sets)
        print(pid, name, len(C), [(s['ids'], s['look'], s['step'], s['stay']) for s in sets] or 'no triple', flush=True)
    json.dump(res, open(out_json, 'w'), indent=1)


def merge(files):
    res = {}
    for f in files:
        res.update({int(k): v for k, v in json.load(open(f)).items()})
    out = {}
    path = os.path.join(here, '..', 'data', 'walk.js')
    if os.path.exists(path):  # entries for Pokemon outside this run are kept
        text = open(path, encoding='utf-8').read()
        out = {int(k): v for k, v in json.loads(text[text.index('{', text.index('const WALK')):text.rindex('}') + 1]).items() if int(k) not in res}
    for pid in sorted(res):
        r = res[pid]
        if not r['sets'] or not good(r['sets'][0]): continue
        out[pid] = [s['ids'] for s in r['sets'] if good(s)]
    body = ',\n'.join('"%d":%s' % (k, json.dumps(out[k], separators=(',', ':'))) for k in sorted(out))
    open(os.path.join(here, '..', 'data', 'walk.js'), 'w', encoding='utf-8').write(
        '// generated by tools/build_walk.py: per Pokemon one to three sets of three walk frames (ids of assets/xs/<name>/<id>.webp), each cycled A-B-C-B; a new set is picked at random each time it starts walking\nconst WALK = {\n' + body + '\n};\n')
    print('walk.js:', len(out), 'Pokemon,', sum(len(v) >= 2 for v in out.values()), 'with 2+ sets,', sum(len(v) == 3 for v in out.values()), 'with 3')


if __name__ == '__main__':
    if sys.argv[1] == 'pick': pick(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5])
    else: merge(sys.argv[2:])
