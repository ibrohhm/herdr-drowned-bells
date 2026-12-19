# bright/<pirate>-<act>.webp from the PixelLab frames in crew-acts/. Run night.py and strips.py after it. Prints the box of each act for model.js.
import pathlib, subprocess, tempfile
from concurrent.futures import ProcessPoolExecutor
from night import B, P, S, read, sh, write
N, AT = 96, (8, 28)                                       # size of a frame, and where the 64x64 sprite lies in it
BEAT, HALF = 300, 150                                     # all frames stay a multiple of half a beat
# name: (frames, ms). Loose dots are removed where they disturb.
ACTS = {
    "tobb-call": (range(13), [600]+[HALF]*12), "tobb-rest": (range(12), [1200]+[BEAT]*3+[600]*3+[BEAT]*5),
    "isolde-work": (range(12), [HALF]*12), "isolde-call": (range(3, 13), [HALF]*10), "isolde-rest": ([0, 11, 10, 9, 8, 9, 10, 11], [1200]+[BEAT]*3+[900]+[BEAT]*3),
    "brine-work": (range(2, 10), [HALF, HALF, BEAT, HALF, HALF, HALF, HALF, BEAT]), "brine-call": (range(3, 13), [HALF]*10), "brine-rest": (range(8), [900]+[BEAT]*7),
    "ladle-work": (range(12), [HALF]*12), "ladle-call": (range(3, 13), [HALF]*10), "ladle-rest": (range(8), [900]+[BEAT]*7),
    "hodd-work": (range(16), [450]+[HALF]*6+[BEAT, 450, BEAT]+[HALF]*6), "hodd-call": (range(4, 13), [HALF]*9), "hodd-rest": (range(5, 17), [1200]+[BEAT]*10+[900]),
    "nix-call": (range(5, 13), [HALF]*8), "nix-rest": (range(12), [1200]+[BEAT]*4+[600, BEAT, 600]+[BEAT]*4),
}
CLEAN = {"isolde-rest": 0, "nix-rest": 0, "ladle-work": 18}    # drop loose parts that reach above this line; 0: drop them all
def clean(px, top):
    on = {(i % N, i//N) for i in range(N*N) if px[i*4+3]}; parts = []
    while on:
        q = [on.pop()]; part = []
        while q:
            x, y = q.pop(); part.append((x, y))
            for p in ((x+a, y+b) for a in (-1, 0, 1) for b in (-1, 0, 1)):
                if p in on: on.remove(p); q.append(p)
        parts.append(part)
    parts.sort(key=len); out = bytearray(px)
    for part in parts[:-1]:
        if not top or min(y for _, y in part) < top:
            for x, y in part: out[(y*N+x)*4:(y*N+x)*4+4] = bytes(4)
    return bytes(out)
def build(name):
    picks, times = ACTS[name]; picks = list(picks); assert len(picks) == len(times), name
    fs = [read(P/"crew-acts"/name/f"{k}.png", N, N) for k in picks]
    if name in CLEAN: fs = [clean(px, CLEAN[name]) for px in fs]
    on = [(i % N, i//N) for px in fs for i in range(N*N) if px[i*4+3]]; xs, ys = zip(*on)
    x0, y0 = min(xs)//4*4, min(ys)//4*4; w, h = (max(xs)//4+1)*4-x0, (max(ys)//4+1)*4-y0
    with tempfile.TemporaryDirectory(dir=S) as tmp:
        args = []
        for i, (px, ms) in enumerate(zip(fs, times)):
            rows = [b"".join(px[(y*N+x)*4:(y*N+x)*4+4]*4 for x in range(x0, x0+w)) for y in range(y0, y0+h)]
            f = pathlib.Path(tmp)/f"{i}.png"; write(f, b"".join(r*4 for r in rows), w*4, h*4); args += ["-d", str(ms), str(f)]
        sh(["img2webp", "-loop", "0", "-lossless", *args, "-o", str(B/f"{name}.webp")])
    return f'{name}: box [{x0-AT[0]}, {y0-AT[1]}, {w}, {h}] times {times}'
if __name__ == "__main__":
    with ProcessPoolExecutor(4) as ex:
        for line in ex.map(build, ACTS): print(line)
