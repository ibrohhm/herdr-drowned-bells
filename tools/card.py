# Card-only pictures of the captain: the night colors with the dark parts lifted. The black outline and the glow stay.
import pathlib, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from night import A, B, S, frames, glows, night, sh, write
GAMMA = .68
def lift(name, src, w, gamma):
    out = bytearray(night(name, src, w)[0])
    for i in range(0, len(src), 4):
        r, g, b, a = src[i:i+4]
        if a < 255 or max(r, g, b) < 30 or glows(name, (i//4)%w//4, r, g, b): continue
        y = (.3*out[i]+.59*out[i+1]+.11*out[i+2]) or 1; k = 255*(y/255)**gamma/y
        for c in range(3): out[i+c] = min(255, round(out[i+c]*k))
    return bytes(out)
def build(name):
    with tempfile.TemporaryDirectory(dir=S) as tmp:
        W, H, fs = frames(B/f"{name}.webp", tmp); args = []
        for i, (px, ms) in enumerate(fs):
            f = pathlib.Path(tmp)/f"c{i}.png"; write(f, lift(name, px, W, GAMMA), W, H); args += ["-d",str(ms),str(f)]
        sh(["img2webp","-loop","0","-lossless",*args,"-o",str(A/f"card-{name}.webp")])
    return f"card-{name}: {len(fs)} frames"
if __name__ == "__main__":
    if sys.argv[1:] == ["try"]:
        with tempfile.TemporaryDirectory(dir=S) as tmp:
            cmd, n = [], 0
            for name, k in (("maren-watch", 0), ("maren-shout-blocked", 4)):
                W, H, fs = frames(B/f"{name}.webp", tmp)
                for g in (1, .8, .68, .56):
                    f = S/f"card-try-{n}.png"; write(f, lift(name, fs[k][0], W, g), W, H); cmd += ["-i",str(f)]; n += 1
            fc = "".join(f"[{i}]scale=91:100:flags=area,scale=364:400:flags=neighbor[s{i}];" for i in range(n))
            fc += "".join(f"[s{i}]" for i in range(n))+f"xstack=inputs={n}:layout="+"|".join(f"{364*(i%4)}_{400*(i//4)}" for i in range(n))+":fill=none[r];color=0x13272c:s=1456x800:r=1[c];[c][r]overlay=shortest=1"
            sh(["ffmpeg","-v","error","-y",*cmd,"-filter_complex",fc,"-frames:v","1",str(S/"card-try.png")])
    else:
        with ProcessPoolExecutor(3) as ex:
            for l in ex.map(build, ["maren-watch","maren-shout-blocked","maren-shout-error"]): print(l)
