# Night colors for the whole crew. Always starts from the originals in bright/, so it can run again with other numbers.
import pathlib, re, shutil, subprocess, tempfile
from concurrent.futures import ProcessPoolExecutor
P = pathlib.Path(__file__).resolve().parent.parent; S = pathlib.Path(__file__).resolve().parent/"work"; S.mkdir(exist_ok=True)
A = P/"mods/drowned-bells/assets"; B = P/"bright"
SAT, LIGHT, TINT, MIX = .72, .80, (110,170,180), .28
STILL = ["maren","tobb","isolde","brine","ladle","nix","hodd"]; MOVING = ["tobb-fire","nix-scrub","maren-watch","maren-shout-blocked","maren-shout-error"]
MOVING += [f"{n}-{a}" for n in STILL[1:] for a in ("work", "call", "rest") if f"{n}-{a}" not in ("tobb-work", "nix-work")]
def sh(cmd, data=None): return subprocess.run(cmd,input=data,capture_output=True,check=True).stdout
def read(p, w, h):
    r = sh(["ffmpeg","-v","error","-i",str(p),"-f","rawvideo","-pix_fmt","rgba","-"]); assert len(r) == w*h*4, p; return r
def glows(name, x, r, g, b):
    if g-r > 70 and b-r > 50 and .3*r+.59*g+.11*b > 110: return True          # eyes, map, calm lantern
    if name == "tobb-fire": return x >= 54 and r > 190 and (r-b > 60 and g > 110 or r > 235)
    if name == "tobb-call": return x >= 46 and r > 190 and (r-b > 60 and g > 110 or r > 235)
    if name == "maren-shout-blocked": return x >= 54 and r > 170 and r-b > 45
    if name == "maren-shout-error": return x >= 54 and b > 130 and b-g > 35
    return False
def night(name, px, w):
    out = bytearray(px); kept = 0
    for i in range(0, len(px), 4):
        r, g, b, a = px[i:i+4]
        if not a: continue
        if a < 255 or glows(name, (i//4)%w//4, r, g, b): kept += 1; continue    # soft light stays as it is
        y = .3*r+.59*g+.11*b
        for k, (v, t) in enumerate(zip((r,g,b), TINT)): out[i+k] = min(255, round((y+(v-y)*SAT)*LIGHT*(1-MIX) + t*y*LIGHT/255*1.5*MIX))
    return bytes(out), kept/16
def write(p, px, w, h): sh(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{w}x{h}","-i","-","-frames:v","1",str(p)], px)
def frames(p, tmp):
    info = sh(["webpmux","-info",str(p)]).decode(); W, H = map(int, re.search(r"Canvas size: (\d+) x (\d+)", info).groups())
    canvas, clear, out = bytearray(W*H*4), None, []
    for n, w, h, ox, oy, ms, dispose, blend in re.findall(r"^\s*(\d+):\s+(\d+)\s+(\d+)\s+\w+\s+(\d+)\s+(\d+)\s+(\d+)\s+(\w+)\s+(\w+)", info, re.M):
        w, h, ox, oy = int(w), int(h), int(ox), int(oy)
        if clear:
            cw, ch, cx, cy = clear
            for y in range(ch): canvas[((cy+y)*W+cx)*4:((cy+y)*W+cx+cw)*4] = bytes(cw*4)
        f = pathlib.Path(tmp)/f"{n}.webp"; sh(["webpmux","-get","frame",n,str(p),"-o",str(f)]); sh(["dwebp",str(f),"-o",str(f.with_suffix(".png"))])
        px = read(f.with_suffix(".png"), w, h)
        for y in range(h):
            for x in range(w):
                q = px[(y*w+x)*4:(y*w+x)*4+4]; at = ((oy+y)*W+ox+x)*4
                if blend == "no" or q[3] == 255: canvas[at:at+4] = q
                elif q[3]: raise SystemExit(f"{p.name} {n}: soft pixel needs blending")
        out.append((bytes(canvas), int(ms))); clear = (w, h, ox, oy) if dispose == "background" else None
    return W, H, out
def one(name):
    with tempfile.TemporaryDirectory(dir=S) as tmp:
        if name in STILL:
            w, h = map(int, sh(["ffprobe","-v","error","-show_entries","stream=width,height","-of","csv=p=0",str(B/f"{name}.png")]).decode().strip().split(","))
            px, kept = night(name, read(B/f"{name}.png", w, h), w); write(A/f"{name}.png", px, w, h); return f"{name}: glow {kept:.0f}"
        W, H, fs = frames(B/f"{name}.webp", tmp); args, keeps = [], []
        for i, (px, ms) in enumerate(fs):
            px, kept = night(name, px, W); keeps.append(round(kept)); f = pathlib.Path(tmp)/f"n{i}.png"; write(f, px, W, H); args += ["-d",str(ms),str(f)]
        sh(["img2webp","-loop","0","-lossless",*args,"-o",str(A/f"{name}.webp")])
        W2, H2, again = frames(A/f"{name}.webp", tmp)
        assert (W2, H2) == (W, H) and sum(m for _, m in again) == sum(m for _, m in fs), name
        pick = sorted({round(k*(len(fs)-1)/5) for k in range(6)}); sheet = []
        for k in pick: sheet += ["-i", str(pathlib.Path(tmp)/f"n{k}.png")]
        sh(["ffmpeg","-v","error","-y",*sheet,"-filter_complex","".join(f"[{i}]" for i in range(len(pick)))+f"hstack=inputs={len(pick)}[r];color=0x12303a:s={W*len(pick)}x{H}:r=1[c];[c][r]overlay=shortest=1","-frames:v","1",str(S/f"night-{name}.png")])
        return f"{name}: {len(fs)} frames, glow {keeps}"
if __name__ == "__main__":
    B.mkdir(exist_ok=True)
    for f in [f"{n}.png" for n in STILL]+[f"{n}.webp" for n in MOVING]:
        if not (B/f).exists(): shutil.copy2(A/f, B/f)
    with ProcessPoolExecutor(4) as ex:
        for line in ex.map(one, STILL+MOVING): print(line)
    sh(["ffmpeg","-v","error","-y","-i",str(S/"night-tobb-fire.png"),"-i",str(S/"night-maren-shout-blocked.png"),"-i",str(S/"night-maren-shout-error.png"),"-i",str(S/"night-nix-scrub.png"),"-filter_complex","[0]scale=1600:-2[a];[1]scale=1600:-2[b];[2]scale=1600:-2[c];[3]scale=1600:-2[d];[a][b][c][d]vstack=inputs=4","-frames:v","1",str(S/"night-sheet.png")])
