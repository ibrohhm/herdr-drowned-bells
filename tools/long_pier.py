# Makes the pier 99 pixels longer: the deck's left part, Maren's pier and the stairs move left, three pier bays are repeated.
import pathlib, random, subprocess, math
P = pathlib.Path(__file__).resolve().parent.parent; S = pathlib.Path(__file__).resolve().parent/"work"; S.mkdir(exist_ok=True)
def load(p, w, h):
    r = subprocess.run(["ffmpeg","-v","error","-i",str(p),"-f","rawvideo","-pix_fmt","rgba","-"],capture_output=True,check=True).stdout
    assert len(r) == w*h*4
    return [[tuple(r[(y*w+x)*4:(y*w+x)*4+4]) for x in range(w)] for y in range(h)]
def save(img, p, up=1):
    w, h = len(img[0]), len(img)
    subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{w}x{h}","-i","-","-vf",f"scale={w*up}:{h*up}:flags=neighbor","-frames:v","1",str(p)],input=bytes(c for row in img for px in row for c in px),check=True)
N, CUT, JOIN, HORIZON, W = 99, 193, 227, 148, 512
old = load(P/"harbor.png", 512, 288); rnd = random.Random(5)
def water(row, a, b, n):
    out = []
    while len(out) < n:
        k = rnd.randint(4, b-a); s = rnd.randint(a, b-k); out += row[s:s+k]
    return out[:n]
src = [r[:] for r in old]
for y in range(186, 200): src[y][207:248] = water(old[y], 237, 247, 41)      # a rock that the cut would split
# objects that rise above the cut: (x0, x1, y0)
tall = [(191, 213, 147), (185, 192, 180), (112, 127, 186), (249, 269, 153)]
def warm(p): return p[0] > p[2] + 6
def mask(x0, x1, y0):
    on = {(x, y) for y in range(y0, CUT) for x in range(x0, x1) if warm(src[y][x])}
    grown = set(on)
    for y in range(y0, CUT):                                                # dark outline and glass
        for x in range(x0, x1):
            if (x, y) in on: continue
            l = any((x-k, y) in on for k in range(1, 6)); r = any((x+k, y) in on for k in range(1, 6))
            u = any((x, y-k) in on for k in range(1, 9)); d = any((x, y+k) in on for k in range(1, 9))
            near = any((x+a, y+b) in on for a in (-1,0,1) for b in (-1,0,1))
            if (l and r and u and d) or (near and sum(src[y][x][:3]) < 75): grown.add((x, y))
    for a, b, c, d in [(201,211,155,173), (192,198,153,CUT), (257,267,161,180)]:   # lanterns and the first pole, whole
        if x0 <= a and b <= x1: grown |= {(x, y) for x in range(a, b) for y in range(c, d)}
    return grown
new = []
for y in range(288):
    new.append([src[y][x+N] if x < JOIN else src[y][x] for x in range(W)] if y >= CUT else src[y][:])
for y in range(147, CUT):                                                    # wipe the old places
    a, b = (215, 247) if y < 186 else (237, 247)
    for x0, x1, y0 in tall[:3] + [(0, 38, 174)]:
        if y >= y0: new[y][x0:x1] = water(src[y], a, b, x1-x0)
for t in tall:
    for x, y in mask(*t): new[y][x-N] = src[y][x]
save(new, S/"harbor-long.png")
# the crew's ship, twice its drawn size, moored left of Maren's pier
OX, SEA, SINK = -300, 244, 200
small = load(P/"wreck-source.png", 176, 128)
for y in range(70, 128):
    for x in range(round(136-(y-50)*.33), 176): small[y][x] = (0,0,0,0)      # loose posts, right of the bow
def double(a):                                                               # Scale2x: twice as big, edges stay smooth
    H, W2 = len(a), len(a[0]); out = [[None]*(W2*2) for _ in range(H*2)]
    for y in range(H):
        for x in range(W2):
            e = a[y][x]; b = a[max(y-1,0)][x]; d = a[y][max(x-1,0)]; f = a[y][min(x+1,W2-1)]; g = a[min(y+1,H-1)][x]
            k = b != g and d != f
            out[y*2][x*2] = d if k and d == b else e; out[y*2][x*2+1] = f if k and b == f else e
            out[y*2+1][x*2] = d if k and d == g else e; out[y*2+1][x*2+1] = f if k and g == f else e
    return out
ship = double(small); SW = 352
def night(p):
    g = sum(p[:3])/3
    return tuple(round(((v*.78+g*.22)*.7)*.87 + t*.13) for v, t in zip(p[:3], (14,46,56)))+(255,)
def solid(sx, sy): return 0 <= sx < SW and 0 <= sy < SINK and ship[sy][sx][3] >= 128
edge = {}
ex = 0
while ex < SW:                                                               # a broken, uneven waterline
    n, lift = rnd.randint(5, 19), rnd.choice((0, 0, 1, -1, 2))
    for k in range(ex, min(SW, ex+n)): edge[k] = (lift, k-ex < n-rnd.randint(1, 5))
    ex += n
def wrecked(c, x, y, d):
    sx, sy = x-OX, y-(SEA-SINK)
    if not 0 <= sx < SW or sy < 0: return c
    lift, bright = edge[sx]
    if solid(sx, sy): 
        c2 = dim(night(ship[sy][sx]), d*.3)
        return mix(c2, c, (sy-(SINK-9))/14) if sy < SINK+lift else c
    if x >= 0: return c
    depth = sy-SINK
    if depth == lift and bright and solid(sx, SINK-3): return dim((78,124,130), d*.5)
    if 0 <= depth < 40:
        wave = (0, 1, 2, 1, 0, -1, -2, -1)[depth % 8]
        if depth % 4 != 3 and solid(sx+wave, SINK-1-depth*2): return mix(c, night(ship[SINK-1-depth*2][sx+wave]), .4*(1-depth/40))
    return c
def moor(x):                                                                 # rope from the bow to Maren's post
    k = (x+44)/60
    return round(158 + (200-158)*k + 22*4*k*(1-k)/2) if 0 <= k <= 1 else None
h = new; deep = (8,18,24)
def side(y):
    row = []
    while len(row) < 900:
        a, b = (216,248) if y < 185 else (237,247) if y < 200 else (173,181) if rnd.random() < .5 else (87,99)
        k = rnd.randint(4, b-a); s = rnd.randint(a, b-k); row += src[y][s:s+k]
    mid = sorted(row, key=lambda q: sum(q[:3]))[len(row)//2]                 # keep few of the bright specks
    return [mid if sum(q[:3]) > sum(mid[:3])+36 and rnd.random() < .85 else q for q in row[:900]]
def dim(p, d): k = .8*min(1, d/420); return tuple(round(v+(t-v)*k) for v,t in zip(p[:3],deep))+(255,)
def mix(p, q, k): k = max(0, min(1, k)); return tuple(round(a+(b-a)*k) for a,b in zip(p[:3],q[:3]))+(255,)
LEFT, RIGHT, MORE = 803, 485, 110
wide = []
for y in range(288):
    w1, w2 = side(y), side(y); left, right = [], []
    for d in range(LEFT):
        m = d % 720; far = m if m < 360 else 719-m
        if y < HORIZON: c = h[y][far]
        elif y < 174: c = mix(h[y][min(d,40)], w1[d], (d-28)/12)
        else: c = mix(h[y][0], w1[d], d/8)
        c = wrecked(dim(c, max(0, d-300)), -1-d, y, d*.5)
        if moor(-1-d) in (y, y-1): c = (112,86,58,255) if moor(-1-d) == y else (44,34,28,255)
        left.append(c)
        c = h[y][far] if y < HORIZON else w2[d]
        right.append(dim(mix(h[y][511-min(d,3)], c, d/24), d))
    front = [wrecked(c, x, y, 0) if y < 186 else c for x, c in enumerate(h[y])]
    for x in range(17):
        if moor(x) in (y, y-1): front[x] = (112,86,58,255) if moor(x) == y else (44,34,28,255)
    wide.append(left[::-1] + front + right[:RIGHT])
def roll(r): k = rnd.randint(0, 60); return r[k:]+r[:k]
def fade(r, k): return [mix(p, deep+(255,), k) for p in r]
above = [fade(roll(wide[rnd.randint(0, 2)]), k/MORE) for k in range(MORE)]
below = []
for k in range(MORE):
    y = rnd.randint(268, 287); r = (side(y)+side(y)+side(y))[:len(wide[0])]
    below.append(fade([mix(p, q, k/14) for p, q in zip(wide[287-k % 3], r)], k/MORE))
save(above[::-1] + wide + below, S/"harbor-wide.png", 2)
# hull and crow's nest again, to draw in front of the crew on board
RAIL = [(0,77),(40,77),(41,86),(58,84),(75,74),(92,62),(101,60),(125,54),(176,54)]
def rail(x): return next(b+(e-b)*(x-a)/(c-a) for (a,b),(c,e) in zip(RAIL, RAIL[1:]) if a <= x <= c)
def ahead(sx, sy): return solid(sx, sy) and (sy >= rail(sx/2)*2 and sx < 270 or sy < 26 and 92 <= sx <= 134)
save([[wide[y][LEFT+OX+sx] if ahead(sx, y-(SEA-SINK)) else (0,0,0,0) for sx in range(276)] for y in range(40, 246)], S/"ship-front.png", 2)
save(new, S/"long-view.png", 4)
