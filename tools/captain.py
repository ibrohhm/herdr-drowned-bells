# The captain's animations: PixelLab's shout with the pirate hat put on every frame, and a calm watch drawn from maren-hat.png. Canvas 80x88.
import math, subprocess, sys
from hat import P, S, pirate_hat, img as calm
A = P/"herdr/mods/drowned-bells/assets"; W, H, UP = 80, 88, 8
HAT = pirate_hat(); BLACK = (12,10,18,255)
def load(p):
    r = subprocess.run(["ffmpeg","-v","error","-i",str(p),"-f","rawvideo","-pix_fmt","rgba","-"],capture_output=True,check=True).stdout
    assert len(r) == 80*80*4, p
    return [[tuple(r[(y*80+x)*4:(y*80+x)*4+4]) for x in range(80)] for y in range(80)]
def tall(a): return [[(0,0,0,0)]*W for _ in range(UP)] + [r[:] for r in a]
def is_eye(p): return p[3] > 200 and p[1] > 150 and p[2] > 140 and p[1]-p[0] > 55
def is_light(p): return p[3] > 60 and p[1] > 80 and p[1]-p[0] > 45 and p[2]-p[0] > 30
def shout(n):
    a = tall(load(P/f"maren-shout/{n}.png"))
    eye = [(x, y) for y in range(UP+14, UP+30) for x in range(26, 44) if is_eye(a[y][x])]
    top = min(y for _, y in eye); eye = [q for q in eye if q[1] <= top+2]
    ex, ey = round(sum(x for x, _ in eye)/len(eye)), round(sum(y for _, y in eye)/len(eye))
    tilt = .17 if 3 <= n <= 9 else 0
    for y in range(0, ey+2):                                                 # old hat off
        for x in range(16, 47):
            p = a[y][x]
            if y <= ey-2 or (p[3] and (p[2] > p[1]+6 or max(p[:3]) < 40) and abs(x-ex) > 4): a[y][x] = (0,0,0,0)
    for y in range(ey-2, ey+5):                                              # thin leftovers of the old brim
        for x in range(14, ex-5):
            if a[y][x][3] and max(a[y][x][:3]) < 60 and not a[y-1][x][3] and not a[y+1][x][3]: a[y][x] = (0,0,0,0)
    for x in range(ex-5, ex+7): a[ey-2][x] = BLACK
    for dx in range(-16, 17):                                                # new hat on, tilted with the head
        for y in range(-11, 8):
            q = HAT.get((dx, y))
            yy = ey-9+y-round(dx*tilt); xx = ex+dx
            if q and 0 <= yy < H and 0 <= xx < W: a[yy][xx] = q
    return a, (n, ex, ey)
def relight(a, rgb):
    out = [r[:] for r in a]; lit = [(x, y) for y in range(H) for x in range(54, W) if is_light(a[y][x])]
    if not lit: return out
    strong = [(x, y) for x, y in lit if a[y][x][1] > 190] or lit
    cx, cy = sum(x for x, _ in strong)/len(strong), sum(y for _, y in strong)/len(strong)
    for x, y in lit:
        k = a[y][x][1]/255; out[y][x] = tuple(min(255, round(c*k*1.08+(60 if k > .85 else 0))) for c in rgb)+(a[y][x][3],)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x-cx, y-cy)
            if out[y][x][3] < 40 and d < 13: out[y][x] = rgb+(round(150*math.floor((1-d/13)*5)/5),)
    return out
def move(a, box, dx, dy=0):
    """Moves the pixels of a box; what they leave behind becomes empty."""
    x0, y0, x1, y1 = box; cut = {(x, y): a[y][x] for y in range(y0, y1) for x in range(x0, x1) if a[y][x][3]}
    for x, y in cut: a[y][x] = (0,0,0,0)
    for (x, y), p in cut.items(): a[y+dy][x+dx] = p
def watch(breath, swing, look=0, blink=False):
    a = tall(calm)
    if blink:
        for y in range(UP+22, UP+27):
            for x in range(30, 42):
                if is_eye(a[y][x]) or (a[y][x][1]-a[y][x][0] > 50): a[y][x] = (74,94,82,255)
    for y in range(UP+33, UP+50):                                            # lantern swings from its hook
        row = {x: a[y][x] for x in range(58, 69)}; s = round(swing*(y-UP-32)/9)
        for x in row: a[y][x] = (0,0,0,0)
        for x, p in row.items():
            if p[3] and x+s < W: a[y][x+s] = p
    for y in range(UP+33, UP+43):                                            # beard tip follows
        s = round(swing*.6*(y-UP-32)/10)
        if s:
            row = a[y][33:43]
            for i, p in enumerate(row):
                if p[3] and p[1] > p[0]+8 and p[1] > p[2]: a[y][33+i+s] = p
    if look: move(a, (18, 0, 54, UP+23), look)
    if breath: move(a, (0, 0, 49, UP+46), 0, -1); a[UP+45][14:46] = a[UP+46][14:46]
    return a
def build(name, frames):
    D = S/name; D.mkdir(exist_ok=True); args = []
    for f in D.glob("*.png"): f.unlink()
    for i, (a, ms) in enumerate(frames):
        f = D/f"{i}.png"
        subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{W}x{H}","-i","-","-vf",f"scale={W*4}:{H*4}:flags=neighbor","-frames:v","1",str(f)],input=bytes(c for r in a for p in r for c in p),check=True)
        args += ["-d", str(ms), str(f)]
    subprocess.run(["img2webp","-loop","0","-lossless",*args,"-o",str(A/f"{name}.webp")],check=True,capture_output=True)
    subprocess.run(["ffmpeg","-v","error","-y","-f","lavfi","-i",f"color=0x12303a:s={W*4}x{H*4}:r=1","-framerate","1","-i",str(D/"%d.png"),"-filter_complex","[0][1]overlay=shortest=1,tile=5x2","-frames:v","1",str(S/f"{name}-sheet.png")],check=True)
poses = {}
for n in range(1, 11): poses[n], where = shout(n); print("frame, eye x, y:", where)
order = [(1,130),(2,90),(3,100),(4,170),(5,120),(6,130),(7,120),(8,170),(5,120),(6,130),(7,120),(8,200),(9,110),(10,130)]
for mood, rgb in (("blocked", (232,105,74)), ("error", (158,118,206))):
    lit = {n: relight(a, rgb) for n, a in poses.items()}
    build(f"maren-shout-{mood}", [(lit[n], ms) for n, ms in order])
calmly = []
for k in range(12):
    t = 2*math.pi*k/12
    calmly.append((watch(math.sin(t) > .2, 1.2*math.sin(t), 1 if 5 <= k <= 8 else 0, k == 10), 120 if k == 10 else 300))
build("maren-watch", calmly)
subprocess.run(["ffmpeg","-v","error","-y","-i",str(S/"maren-watch/0.png"),"-vf",f"crop={76*4}:{76*4}:{4*3}:{4*10}","-frames:v","1",str(A/"maren.png")],check=True)
