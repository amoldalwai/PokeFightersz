# Fetches the Gen 4 (#387-493) sprites the game uses, from the same sources as #1-386, and builds the BW strip and PMD data.
# Run from anywhere: python tools/build_gen4_assets.py   (needs Pillow). Files already present are not downloaded again.
import io, json, os, re, sys, time, urllib.request, urllib.error, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageSequence

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = lambda *p: os.path.join(ROOT, 'assets', *p)
FIRST, LAST = 387, 493
dex = json.loads(re.search(r'const POKEDEX = (\[.*?\]);\r?\n', open(os.path.join(ROOT, 'data', 'pokedex.js'), encoding='utf-8').read()).group(1))
MONS = [(p['id'], p['name']) for p in dex if FIRST <= p['id'] <= LAST]
DB = 'https://img.pokemondb.net/sprites/'
PS = 'https://play.pokemonshowdown.com/sprites/'
SC = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite/'
problems = []


def get(url):
    for t in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
        except Exception:
            pass
        time.sleep(1 + t)
    return None


def save(url, path, alt=None):
    if os.path.exists(path):
        return True
    data = get(url) or (alt and get(alt))
    if not data:
        problems.append(os.path.relpath(path, ROOT))
        return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(data)
    return True


def sprites(mon):
    pid, n = mon
    ps = n.replace('-', '')
    save(f'{DB}black-white/anim/normal/{n}.gif', A('front', n + '.gif'))
    save(f'{DB}black-white/anim/back-normal/{n}.gif', A('pose', 'back', n + '.gif'))
    save(f'{PS}ani/{ps}.gif', A('ani', n + '.gif'))
    save(f'{PS}ani-back/{ps}.gif', A('aniback', n + '.gif'))
    save(f'{DB}black-white/normal/{n}.png', A('icon', n + '.png'))
    save(f'{DB}heartgold-soulsilver/normal/{n}.png', A('pose', 'hg', n + '.png'))
    save(f'{DB}heartgold-soulsilver/back-normal/{n}.png', A('pose', 'hgb', n + '.png'))
    save(f'{DB}platinum/normal/{n}.png', A('pose', 'p4', n + '.png'))
    save(f'{DB}diamond-pearl/normal/{n}.png', A('pose', 'p3', n + '.png'))  # no Emerald sprite exists for Gen 4: Diamond/Pearl is the hit pose


def strip(gif):
    """A looping GIF as a row of cells, sampled like the Gen 1-3 strips: durations are in 1/60 s."""
    im = Image.open(gif)
    frames, times = [], []
    for f in ImageSequence.Iterator(im):
        frames.append(f.convert('RGBA'))
        times.append(max(20, f.info.get('duration', 100)))
    total = sum(times)
    step = max(100, -(-total // 1500) * 50)
    cells, d, acc, i, last = [], [], times[0], 0, None
    for t in range(0, total, step):
        while t >= acc and i < len(frames) - 1:
            i += 1
            acc += times[i]
        key = frames[i].tobytes()
        ticks = round(min(step, total - t) * 60 / 1000)
        if key == last:
            d[-1] += ticks
        else:
            cells.append(frames[i])
            d.append(ticks)
            last = key
    w, h = im.size
    out = Image.new('RGBA', (w * len(cells), h))
    for k, c in enumerate(cells):
        out.paste(c, (k * w, 0))
    return out, {'w': w, 'h': h, 'd': d}


def read_js(name, var):
    text = open(os.path.join(ROOT, 'data', name), encoding='utf-8').read()
    start = text.index('{', text.index(f'const {var} ='))
    obj, end = json.JSONDecoder().raw_decode(text[start:])
    return text[:start], {k: v for k, v in obj.items() if int(k) < FIRST}, text[start + end:]


def write_js(name, parts, obj):
    open(os.path.join(ROOT, 'data', name), 'w', encoding='utf-8', newline='').write(parts[0] + json.dumps(obj, separators=(',', ':')) + parts[1])


def bwa():
    head, data, tail = read_js('bwa.js', 'BWA')
    os.makedirs(A('bwa'), exist_ok=True)
    for pid, n in MONS:
        entry = {}
        for side, gif in (('front', A('front', n + '.gif')), ('back', A('pose', 'back', n + '.gif'))):
            if os.path.exists(gif):
                img, entry[side] = strip(gif)
                img.save(A('bwa', f'{n}_{side}.png'), optimize=True)
        if len(entry) == 2:
            data[str(pid)] = entry
    write_js('bwa.js', (head, tail), data)
    print('bwa', len(data))


ACTIONS = ['Idle', 'Walk', 'Attack', 'Charge', 'Shoot', 'Hurt', 'Sleep', 'Double', 'Hop', 'Swing']


def pmd_one(mon):
    pid, n = mon
    base = f'{SC}{pid:04d}/'
    raw = get(base + 'AnimData.xml')
    if not raw:
        problems.append(f'pmd {pid}')
        return pid, None, None
    anims = {a.findtext('Name'): a for a in ET.fromstring(raw).iter('Anim')}
    sheets, out, out8 = {}, {}, {}

    def resolve(name):
        a = anims.get(name)
        for _ in range(3):
            if a is None or a.find('CopyOf') is None:
                break
            name = a.findtext('CopyOf')
            a = anims.get(name)
        return (name, a) if a is not None else (None, None)

    for action in ACTIONS:
        src, a = resolve(action)
        if not src:
            continue
        if src not in sheets:
            png = get(f'{base}{src}-Anim.png')
            sheets[src] = png and Image.open(io.BytesIO(png)).convert('RGBA')
        sheet = sheets[src]
        if not sheet:
            continue
        w, h = int(a.findtext('FrameWidth')), int(a.findtext('FrameHeight'))
        d = [int(x.text) for x in a.find('Durations')][:sheet.width // w]
        rows = sheet.height // h
        two = Image.new('RGBA', (sheet.width, h * 2))
        for r, row in enumerate((6, 2)):  # the sheets the battle uses: facing left, then right
            two.paste(sheet.crop((0, (row if rows >= 8 else 0) * h, sheet.width, ((row if rows >= 8 else 0) + 1) * h)), (0, r * h))
        os.makedirs(A('pmd'), exist_ok=True)
        two.save(A('pmd', f'{pid}_{action}.png'), optimize=True)
        out[action] = {'w': w, 'h': h, 'd': d}
        if action in ('Idle', 'Walk') and rows >= 8:
            os.makedirs(A('world', 'pmd8'), exist_ok=True)
            sheet.save(A('world', 'pmd8', f'{pid}_{action}.png'), optimize=True)
            boxes = [b for b in (sheet.crop((0, r * h, w, (r + 1) * h)).getchannel('A').getbbox() for r in range(8)) if b]
            box = [min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)] if boxes else [0, 0, w, h]
            out8[action] = {'w': w, 'h': h, 'd': d, 'bb': box}
    if 'Idle' in out:  # one box for every action, taken from the left-facing idle frames, so the feet stay put
        w, h = out['Idle']['w'], out['Idle']['h']
        idle = Image.open(A('pmd', f'{pid}_Idle.png'))
        boxes = [b for b in (idle.crop((i * w, 0, (i + 1) * w, h)).getchannel('A').getbbox() for i in range(idle.width // w)) if b]
        box = [min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)]
        for v in out.values():
            v['bb'] = box
    return pid, out, out8 if 'Idle' in out8 else None


def pmd():
    head, data, tail = read_js('pmd.js', 'PMD')
    head8, data8, tail8 = read_js('pmd8.js', 'PMD8')
    with ThreadPoolExecutor(6) as ex:
        for pid, out, out8 in ex.map(pmd_one, MONS):
            if out:
                data[str(pid)] = out
            if out8:
                data8[str(pid)] = out8
    write_js('pmd.js', (head, tail), data)
    write_js('pmd8.js', (head8, tail8), data8)
    print('pmd', len(data), 'pmd8', len(data8))


def animated():
    """The Diamond/Pearl, Platinum and HGSS animated sprites, fetched for tools/build_animsheets.js."""
    out = os.environ.get('ANIM_SRC', r'C:\pfbuild\apng_all')
    base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iv/'
    jobs = [(f'{base}{game}/animated/{pid}.png', os.path.join(out, k, f'{pid}.png')) for k, game in (('hgss', 'heartgold-soulsilver'), ('plat', 'platinum'), ('dp', 'diamond-pearl')) for pid, _ in MONS]
    with ThreadPoolExecutor(8) as ex:
        print('animated', sum(ex.map(lambda j: save(*j), jobs)))


if __name__ == '__main__':
    what = sys.argv[1:] or ['sprites', 'bwa', 'pmd', 'animated']
    if 'sprites' in what:
        with ThreadPoolExecutor(8) as ex:
            list(ex.map(sprites, MONS))
    if 'bwa' in what:
        bwa()
    if 'pmd' in what:
        pmd()
    if 'animated' in what:
        animated()
    print('problems', len(problems), problems[:60])
