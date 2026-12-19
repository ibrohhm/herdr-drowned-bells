# The crew's ship in five sail colors: ship-<sail>.png (big, down to the waterline) and far-<sail>.png (small, misty, with reflection), plus far-front.png.
import pathlib, random, subprocess
P = pathlib.Path(__file__).resolve().parent.parent; S = pathlib.Path(__file__).resolve().parent/"work"; S.mkdir(exist_ok=True); A = P/"herdr/mods/drowned-bells/assets"
SAILS = {"grey": None, "red": (158,78,66), "gold": (164,128,62), "blue": (74,108,158), "bone": (178,170,146), "green": (78,136,84)}
def sh(c, d=None): return subprocess.run(c, input=d, capture_output=True, check=True).stdout
def load(p, w, h, vf="null"):
    r = sh(["ffmpeg","-v","error","-i",str(p),"-vf",vf,"-f","rawvideo","-pix_fmt","rgba","-"]); assert len(r) == w*h*4, p
    return [[tuple(r[(y*w+x)*4:(y*w+x)*4+4]) for x in range(w)] for y in range(h)]
def save(img, p, up=1):
    w, h = len(img[0]), len(img)
    sh(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{w}x{h}","-i","-","-vf",f"scale={w*up}:{h*up}:flags=neighbor","-frames:v","1",str(p)], bytes(c for r in img for q in r for c in q))
src = load(P/"wreck-source.png", 176, 128)
for y in range(70, 128):
    for x in range(round(136-(y-50)*.33), 176): src[y][x] = (0,0,0,0)
RAIL = [(0,77),(40,77),(41,86),(58,84),(75,74),(92,62),(101,60),(125,54),(176,54)]
def rail(x): return next(b+(e-b)*(x-a)/(c-a) for (a,b),(c,e) in zip(RAIL, RAIL[1:]) if a <= x <= c)
def cloth(x, y):
    r, g, b, a = src[y][x]; return a > 127 and (r+g+b)/3 > 46 and max(r,g,b)-min(r,g,b) < 46 and r <= g+6 and 14 < y < min(82, rail(x)+4)
sail, todo = set(), [(62, 48)]
assert cloth(62, 48), src[48][62]
while todo:                                                                  # everything that hangs together with the middle of the sail
    x, y = todo.pop()
    if (x, y) in sail or not (0 <= x < 176 and 0 <= y < 128) or not cloth(x, y): continue
    sail.add((x, y)); todo += [(x+1,y),(x-1,y),(x,y+1),(x,y-1)]
mean = sum(sum(src[y][x][:3])/3 for x, y in sail)/len(sail); print("sail pixels", len(sail), "x", min(x for x,_ in sail), max(x for x,_ in sail), "y", min(y for _,y in sail), max(y for _,y in sail))
def dye(p, c, ref):
    l = sum(p[:3])/3/ref; return tuple(min(255, round(v*l)) for v in c)+(p[3],)
big = load(A/"ship.png", 380, 246, "scale=380:246:flags=neighbor")
hit = [(x*2+i+20, y*2+j+44) for x, y in sail for i in (0,1) for j in (0,1)]; hit = [(x, y) for x, y in hit if y < 246 and big[y][x][3]]
ref = sum(sum(big[y][x][:3])/3 for x, y in hit)/len(hit); rnd = random.Random(3)
foam = [rnd.random() < .6 for _ in range(176)]
for name, c in SAILS.items():
    img = [r[:] for r in big]
    if c:
        night = tuple(v*.47+t*.13 for v, t in zip(c, (14,46,56)))
        for x, y in hit: img[y][x] = dye(big[y][x], night, ref)
    save(img, A/f"ship-{name}.png", 2)
    def tone(x, y):
        p = dye(src[y][x], c, mean) if c and (x, y) in sail else src[y][x]; m = sum(p[:3])/3
        return tuple(round(((v*.75+m*.25)*.62)*.74+t*.26) for v, t in zip(p[:3], (18,56,68)))+(255,)
    far = [[tone(x, y) if src[y][x][3] > 127 else (0,0,0,0) for x in range(176)] for y in range(100)]+[[(0,0,0,0)]*176 for _ in range(16)]
    for y in range(100, 116):
        for x in range(176):
            q = min(175, max(0, x+(0,1,0,-1)[y % 4])), 99-(y-100)*2
            if src[q[1]][q[0]][3] > 127 and y % 3: far[y][x] = tone(*q)[:3]+(round(95*(1-(y-100)/16)),)
    for x in range(176):
        if src[97][x][3] > 127 and foam[x]: far[100][x] = (84,132,138,200)
    save(far, A/f"far-{name}.png", 2)
    if not c: save([[far[y][x] if y < 100 and src[y][x][3] > 127 and y >= rail(x) and x < 135 else (0,0,0,0) for x in range(176)] for y in range(116)], A/"far-front.png", 2)
