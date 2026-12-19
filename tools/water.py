# wake.webp: moving water along the waterline of the ship. ripple.webp: rings that spread from a sinking pirate. Both loop without a seam.
import math, pathlib, random, subprocess
S = pathlib.Path(__file__).resolve().parent/"work"; S.mkdir(exist_ok=True); A = pathlib.Path(__file__).resolve().parent.parent/"herdr/mods/drowned-bells/assets"; T = 2*math.pi
def build(name, frames, w, h, up, ms):
    D = S/name; D.mkdir(exist_ok=True); args = []
    for f in D.glob("*.png"): f.unlink()
    for i, px in enumerate(frames):
        f = D/f"{i}.png"; raw = bytes(c for y in range(h) for x in range(w) for c in px.get((x, y), (0,0,0,0)))
        subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{w}x{h}","-i","-","-vf",f"scale={w*up}:{h*up}:flags=neighbor","-frames:v","1",str(f)],input=raw,check=True); args += ["-d",str(ms),str(f)]
    subprocess.run(["img2webp","-loop","0","-lossless",*args,"-o",str(A/f"{name}.webp")],check=True,capture_output=True)
W, H, CUT, N = 312, 30, 8, 24; rnd = random.Random(8)
bub = [(rnd.randint(34, W-36), rnd.random(), rnd.choice((1,1,2)), rnd.randint(9, 17)) for _ in range(26)]
def soft(x): return max(0, min(1, x/34, (W-1-x)/34))
def wake(n):
    t = T*n/N; px = {}
    def put(x, y, c, a):
        a = round(a*soft(x)*5)/5                                             # few steps of see-through, like the rest of the art
        if a > 0 and 0 <= y < H: px[x, y] = c+(round(255*a),)
    for x in range(W):
        e = CUT+1.5*math.sin(x*.19+t)+1.3*math.sin(x*.083-t+1)+.7*math.sin(x*.41+2*t); y = round(e)
        foam = math.sin(x*.13-t)+.8*math.sin(x*.31+t+2)+.5*math.sin(x*.71-2*t)
        for k in range(y+1, CUT+6): put(x, k, (20,56,66), .8-.13*(k-y))
        put(x, y, (176,228,222) if foam > .7 else (112,178,180) if foam > -.5 else (58,112,120), .95)
        if foam > 1.1: put(x, y-1, (208,242,236), .6)
        for j in range(1, 6):
            v = math.sin(x*(.16-.013*j)+(1 if j % 2 else -1)*t+j*1.9)+.45*math.sin(x*.37+t*(2 if j % 2 else -2)+j)
            if v > .75+.06*j: put(x, round(CUT+2+j*3.3+math.sin(x*.07+t+j)), (96,160,166) if v > 1.15 else (62,118,126), .75-.11*j)
    for x, p, r, rise in bub:
        k = (n/N+p) % 1; y = round(CUT+rise-k*(rise+3)); cx = x+round(math.sin(T*k*2+p*9))
        for dx, dy in (((0,0),) if r == 1 else ((0,-1),(1,0),(0,1),(-1,0))): put(cx+dx, y+dy, (164,226,220), .85*math.sin(math.pi*k))
    return px
def rings(n):
    px = {}
    for p in (0, .5):
        k = (n/14+p) % 1; rx = 5+18*k; ry = 1.2+4.6*k; a = round(.9*math.sin(math.pi*min(1, k*1.02))*5)/5
        if a <= 0: continue
        for d in range(1440):
            q = math.radians(d/4)
            if math.sin(q*3+p*9) < -.7: continue
            px[round(23.5+rx*math.cos(q)), round(17+ry*math.sin(q))] = ((176,232,226) if k < .5 else (112,178,180))+(round(255*a),)
    return px
build("wake", [wake(n) for n in range(N)], W, H, 2, 100); build("ripple", [rings(n) for n in range(14)], 48, 24, 4, 85)
