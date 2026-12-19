# The captains: Maren's night pictures with a coat in the sail color. near-<sail>-* for the big ship, far-<sail>-* (half size, misty) for the small ones.
# The grey ship is Maren's own: navy coat, so it has no near-grey.
import pathlib, subprocess, tempfile
from concurrent.futures import ProcessPoolExecutor
from night import A, S, frames, glows, sh, write
COATS = {"grey": None, "red": (176,84,70), "gold": (180,140,66), "blue": (82,120,176), "bone": (196,188,162), "green": (84,146,88)}
HAT, REF, FOG = 31, 46, (18,56,68)
def paint(name, px, w, coat, fog):
    W, H = w//4, len(px)//w//16; out = bytearray(W*H*4)
    for y in range(H):
        for x in range(W):
            i = ((y*4+1)*w+x*4+1)*4; r, g, b, a = px[i:i+4]; q = (r, g, b)
            if a == 255 and not glows(name, x, r, g, b):
                l = .3*r+.59*g+.11*b
                if coat and HAT <= y < 73 and x < 55 and 14 < l < 62 and b > r+3 and b > g+2: q = tuple(min(255, v*(.62 if fog else .56)*l/REF) for v in coat)
                if fog: q = tuple(v*.82+f*.18 for v, f in zip(q, FOG))
            out[(y*W+x)*4:(y*W+x)*4+4] = bytes(round(v) for v in q)+bytes([a])
    return bytes(out), W, H
def build(name):
    with tempfile.TemporaryDirectory(dir=S) as tmp:
        w, h, fs = frames(A/f"{name}.webp", tmp)
        for kind, up in (("far", 2), ("near", 4)):
            for sail, coat in COATS.items():
                if kind == "near" and not coat: continue
                args = []
                for i, (px, ms) in enumerate(fs):
                    small, W, H = paint(name, px, w, coat, kind == "far"); big = b"".join(b"".join(small[(y*W+x)*4:(y*W+x)*4+4]*up for x in range(W))*up for y in range(H))
                    f = pathlib.Path(tmp)/f"{kind}{sail}{i}.png"; write(f, big, W*up, H*up); args += ["-d", str(ms), str(f)]
                    if i == 4: write(S/f"mate-{kind}-{sail}-{name}.png", big, W*up, H*up)
                sh(["img2webp","-loop","0","-lossless",*args,"-o",str(A/f"{kind}-{sail}-{name}.webp")])
    return name
if __name__ == "__main__":
    names = ["maren-watch","maren-shout-blocked","maren-shout-error"]
    with ProcessPoolExecutor(3) as ex: print(*ex.map(build, names))
