# Sidebar captains: the light card pictures with the coat in the sail color. card-<sail>-maren-*.webp; the grey ship keeps card-maren-*.
import pathlib, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from card import GAMMA
from mates import COATS, HAT, REF
from night import A, S, frames, glows, sh, write
def build(name):
    with tempfile.TemporaryDirectory(dir=S) as tmp:
        a, b = pathlib.Path(tmp)/"n", pathlib.Path(tmp)/"c"; a.mkdir(); b.mkdir()
        w, h, dark = frames(A/f"{name}.webp", a); _, _, light = frames(A/f"card-{name}.webp", b)
        assert [ms for _, ms in dark] == [ms for _, ms in light], name
        for sail, coat in COATS.items():
            if not coat: continue
            args = []
            for i, ((px, ms), (card, _)) in enumerate(zip(dark, light)):
                out = bytearray(card)
                for k in range(0, len(px), 4):
                    r, g, bl, al = px[k:k+4]; x, y = (k//4) % w//4, k//4//w//4
                    if al < 255 or not HAT <= y < 73 or x >= 55: continue
                    l = .3*r+.59*g+.11*bl
                    if 14 < l < 62 and bl > r+3 and bl > g+2 and not glows(name, x, r, g, bl):
                        q = [v*.56*l/REF for v in coat]; m = .3*q[0]+.59*q[1]+.11*q[2] or 1; up = 255*(m/255)**GAMMA/m
                        out[k:k+3] = bytes(min(255, round(v*up)) for v in q)
                f = pathlib.Path(tmp)/f"{sail}{i}.png"; write(f, bytes(out), w, h); args += ["-d", str(ms), str(f)]
                if i == 4: write(S/f"cardcoat-{sail}-{name}.png", bytes(out), w, h)
            sh(["img2webp","-loop","0","-lossless",*args,"-o",str(A/f"card-{sail}-{name}.webp")])
    return name
if __name__ == "__main__":
    names = ["maren-watch","maren-shout-blocked","maren-shout-error"]
    with ProcessPoolExecutor(3) as ex: print(*ex.map(build, names))
