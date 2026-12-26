#!/usr/bin/env python3
# Cuts the takes ElevenLabs made (one file per take, named <id>.mp3) into the game's sounds.
#   python3 tools/cutsounds.py <folder with the takes>
# One take holds several goes at the same sound with silence between them: each becomes its own small file, levelled so that they all sit alike.
# A take that goes round for ever is folded into itself so that the seam cannot be heard. Writes sfx/*.mp3 and src/samples.js.
import json, re, subprocess, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
R = 44100


def load(f):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).astype(np.float64)


def save(f, x, rate='64k'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', rate, str(f)], input=x.astype(np.float32).tobytes(), check=True)


# how loud it is, every five milliseconds
def level(x, hop=220, win=882):
    c = np.concatenate([[0], np.cumsum(x * x)])
    at = np.arange(0, max(1, len(x) - win), hop)
    return np.sqrt((c[np.minimum(at + win, len(x))] - c[at]) / win), hop


# where one goes and the next begins
def pieces(x, n, long):
    e, hop = level(x)
    top, floor = np.percentile(e, 99.5), np.percentile(e, 10)
    on, off = max(top * .10, floor * 3), max(top * .035, floor * 1.6)
    out, i = [], 0
    while i < len(e):
        if e[i] < on:
            i += 1
            continue
        a = i
        while a > 0 and i - a < 24 and e[a - 1] > off:
            a -= 1
        b, quiet = i, 0
        while b < len(e) and quiet < 26 and (b - a) * hop < long * R:
            quiet = quiet + 1 if e[b] < off else 0
            b += 1
        # one that goes on for too long ends where the voice is weakest, and the next begins there
        cut = b < len(e) and quiet < 26
        if cut:
            m = a + (b - a) // 2
            b = m + int(np.argmin(np.convolve(e[m:b], np.ones(9) / 9, 'same')[4:-4])) + 4
        out.append((a * hop, min(len(x), b * hop + (0 if cut else 882)), cut))
        i = b + 1
    # a leftover much weaker than the rest would only be blown up by the levelling
    out = [(max(0, a - 220), b, c) for a, b, c in out if b - a > .035 * R and np.max(e[a // hop:b // hop + 1]) > top * .22 and b - a > (.3 * long * R if long > 1 else 0)]
    # the fullest ones, in the order they came
    loud = sorted(out, key=lambda q: -np.sqrt(np.mean(x[q[0]:q[1]] ** 2)))[:n]
    return sorted(loud)


def fade(x, a=.003, b=.05):
    x = x.copy()
    i, j = int(a * R), min(len(x) // 2, int(b * R))
    x[:i] *= np.linspace(0, 1, i)
    x[-j:] *= np.linspace(1, 0, j) ** 1.5
    return x


# the loudest tenth of a second decides, and nothing clips
def steady(y):
    """An engine that is to run evenly: takes the swell out of a loop, over half a second, right round the seam"""
    k = R // 2
    z = np.concatenate([y[-k:], y, y[:k]])
    g = np.sqrt(np.convolve(z * z, np.hanning(k) / np.hanning(k).sum(), 'same')[k:-k]) + 1e-5
    return y * (np.median(g) / g).clip(.25, 4)


def even(x, rms=.2):
    e, _ = level(x, 441, min(len(x) // 2, 4410))
    return np.clip(x * min(rms / max(1e-6, e.max()), .97 / max(1e-6, np.abs(x).max())), -1, 1)


# brings what is quiet up towards what is loud, at most so many times
def lift(x, most):
    e, hop = level(x)
    e = np.convolve(e, np.ones(9) / 9, 'same')
    g = np.minimum(most, np.sqrt(e.max() / np.maximum(e, 1e-6)))
    return x * np.interp(np.arange(len(x)), np.arange(len(g)) * hop + 441, g)


# the end is laid over the beginning, and a little more of the round is put on either side,
# because a browser may cut a few hundredths off a file when it opens it
PAD = .15


def round_(x, lap=.6):
    x = x[int(.15 * R):len(x) - int(.15 * R)]
    k = min(int(lap * R), len(x) // 3)
    t = np.linspace(0, np.pi / 2, k)
    y = x[:len(x) - k].copy()
    y[:k] = y[:k] * np.sin(t) + x[-k:] * np.cos(t)
    p = int(PAD * R)
    return np.concatenate([y[-p:], y, y[:p]]), len(y) / R


# how often the engine fires, from how well the sound fits over itself
def beat(x):
    e = np.abs(x)
    n = 441
    e = np.convolve(e, np.ones(64) / 64, 'same')[::8]
    r = R / 8
    e = e - np.convolve(e, np.ones(n) / n, 'same')
    f = np.abs(np.fft.rfft(e, 2 * len(e))) ** 2
    ac = np.fft.irfft(f)[:len(e)]
    lo, hi = int(r / 170), int(r / 4)
    top = lo + int(np.argmax(ac[lo:hi]))
    # two beats fit over two beats just as well as one over one: take the shortest that fits nearly as well
    best = next((i for i in range(lo + 1, top) if ac[i] > .8 * ac[top] and ac[i] >= ac[i - 1] and ac[i] >= ac[i + 1]), top)
    return r / best, float(ac[best] / ac[0])


def main():
    src = Path(sys.argv[1])
    book = json.loads((HERE / 'sounds.json').read_text())
    out = ROOT / 'sfx'
    out.mkdir(exist_ok=True)
    keep, one, loops = set(), {}, {}
    # the takes may come in several lots: what an earlier lot gave stays until there is a new take of it
    old = re.findall(r'= (\{.*\});', (ROOT / 'src' / 'samples.js').read_text()) if (ROOT / 'src' / 'samples.js').exists() else []
    was, went = (json.loads(o.replace("'", '"')) for o in old) if len(old) == 2 else ({}, {})
    for t in book['takes']:
        f = next((p for p in (src / (t['id'] + e) for e in ('.mp3', '.wav', '.ogg')) if p.exists()), None)
        if not f:
            if t.get('loop'):
                q = next((q for q in went.get(t['key'], []) if q['f'] == t['id']), None)
                if q:
                    loops.setdefault(t['key'], []).append(q)
                    keep.add(f'{t["id"]}.mp3')
            elif t['key'] in was:
                one[t['key']] = {**was[t['key']], 'g': t['g']}
                keep.update(f'{t["key"]}{i + 1}.mp3' for i in range(was[t['key']]['n']))
            continue
        x = load(f)
        if t.get('loop'):
            y, d = round_(x)
            if t['key'] in ('twin', 'single', 'car', 'gen'):
                y = steady(y)
            y = even(y, .16)
            name = t['id']
            save(out / f'{name}.mp3', y, '80k')
            keep.add(f'{name}.mp3')
            q = {'f': name, 'd': round(d, 5), 'g': t['g']}
            if t['key'] in ('twin', 'single', 'car'):
                hz, sure = beat(y)
                # a twin fires twice in two turns, a single once, a four four times
                q['rpm'] = t.get('rpm') or round(hz * 60 * {'twin': 1, 'single': 2, 'car': .5}[t['key']])
                print(f'{name}: {hz:.1f} beats a second, sure {sure:.2f}, {q["rpm"]} rpm')
            loops.setdefault(t['key'], []).append(q)
            print(f'{name}: goes round every {d:.2f} s')
            continue
        # a take can name the piece to use itself, in seconds: 'at': [from, to]
        at = t.get('at')
        cut = [(int(at[0] * R), int(at[1] * R), False)] if at else pieces(x, t['n'], t['long'])
        for i, (a, b, c) in enumerate(cut):
            name = f'{t["key"]}{i + 1}.mp3'
            y = lift(x[a:b], t['lift']) if 'lift' in t else x[a:b]
            save(out / name, even(fade(y, *((.004, .02) if at and t['long'] < 1 else (.03, .3) if c or t['long'] > 2.5 else ()))))
            keep.add(name)
        if cut:
            one[t['key']] = {'n': len(cut), 'g': t['g']}
        print(f'{t["id"]}: {len(cut)} of {t["n"]}, ' + ' '.join(f'{(b - a) / R:.2f}' for a, b, _ in cut))
    for k in loops:
        loops[k].sort(key=lambda q: q.get('rpm', 0))
    for p in out.glob('*.mp3'):
        if p.name not in keep:
            p.unlink()
    js = lambda o: json.dumps(o, separators=(', ', ': ')).replace('"', "'")
    (ROOT / 'src' / 'samples.js').write_text('// Written by tools/cutsounds.py. Sounds made with ElevenLabs, in sfx/. What is not listed here is still synthesised in audio.js.\n// n: how many different ones. g: how loud. d: seconds once round. rpm: the engine speed it was taken at\n' + f'export const ONCE = {js(one)};\nexport const LOOPS = {js(loops)};\n')
    size = sum(p.stat().st_size for p in out.glob('*.mp3'))
    print(f'{len(keep)} files, {size / 1024:.0f} KB')


main()
