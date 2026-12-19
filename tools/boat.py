# Takes the small boat out of sea.png, so it can sail: boat.png is the whole boat with its reflection, boat-front.png the near side that hides
# the legs, boat-rope.png the rope to the pier. boat_acts.py makes the boat's trip. The water behind it is filled in. Also writes harbor.png, all layers together. Run it after piers.py.
import pathlib, random, subprocess, sys
A = pathlib.Path(__file__).resolve().parent.parent/"mods/drowned-bells/assets"
W, H, OX, OY = 1800, 508, 803, 110                         # 0, 0 of the scene is this far into the picture
X, Y, BW, BH, FRONT = 376, 184, 136, 92, 204               # the box of the boat; the near side starts at FRONT
raw = subprocess.run(["ffmpeg","-v","error","-i",str(A/"sea.png"),"-vf",f"scale={W}:{H}:flags=neighbor","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
out = bytearray(raw); rnd = random.Random(7)
def o(x, y): i = ((y+OY)*W+x+OX)*3; return tuple(raw[i:i+3])
def put(x, y, c): i = ((y+OY)*W+x+OX)*3; out[i:i+3] = bytes(c)
def mix(a, b, k): return tuple(round(p+(q-p)*k) for p, q in zip(a, b))
def save(name, px, w, h, form): subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt",form,"-s",f"{w}x{h}","-i","-","-vf",f"scale={w*2}:{h*2}:flags=neighbor,format=rgba","-frames:v","1",str(A/name)],input=bytes(px),check=True)
if o(460, 198)[1] < 50: sys.exit("The boat is already cut out. Run ship_layers.py and piers.py first.")
def on(line, x):                                           # height of a drawn line at x
    for (a, p), (b, q) in zip(line, line[1:]):
        if a <= x <= b: return p+(q-p)*(x-a)/(b-a)
roof = [(397,202),(398,199.5),(406.5,191),(412,189.5),(428,189.5),(453,191),(489,192),(489.1,186),(500.5,186),(500.6,192),(506.5,196),(508.5,202)]
bottom = [(387,221),(388,226),(391,232),(394,240),(397,246),(403,249),(410,251),(420,252.8),(432,254),(445,255.3),(457,256),(470,257),(481,258),(487,258.3),(491,257.3),(500,254),(506,251.5),(508.5,247),(510.5,233)]
rim = [(387,220),(395,224),(400,224.5),(427,227),(472,230),(483,231.5),(510.5,233)]
def water(c): return c[0] <= 18 and c[2] >= 34
def solid(x, y):
    low = on(bottom, x+.5)
    if low is None or y+.5 > low: return False
    if y+.5 >= on(rim, x+.5): return True
    high = on(roof, x+.5)
    if x < 396: return y >= 220
    beam = on([(397,203),(420,205.5),(482,210.5)], x+.5)        # the roof has no holes
    return (y+.5 >= (high if high is not None else 999)) and (beam is not None and high is not None and y+.5 < beam or not water(o(x, y)))
boat = {(x, y): (*o(x, y), 255) for x in range(X, X+BW) for y in range(Y, Y+BH) if solid(x, y)}
rope = {(x, y): (*o(x, y), 255) for x in range(377, 391) for y in range(228, 243) if (x, y) not in boat and o(x, y)[0] > o(x, y)[2]}
for x in range(388, 510):                                  # the reflection: the hull upside down, darker with every row
    low = int(on(bottom, x+.5) or 0)
    for d in range(1, 17):
        s = (x+(0, 1, 2, 1, 0, -1, -2, -1)[d % 8], low-1-d); y = low+d
        if d % 4 != 3 and s in boat and y < Y+BH and (x, y) not in boat: boat[x, y] = (*mix(boat[s][:3], (2,14,22), .6), round(190*(1-d/17)))
    if low and x % 5 < 3 and (x, low) not in boat: boat[x, low] = (70,125,130,150)      # foam on the waterline
def clear(y, n):                                           # water from the open sea on the right, same height
    row = []
    while len(row) < n: k = rnd.randint(8, 40); s = rnd.randint(560, 740-k); row += [o(x, y) for x in range(s, s+k)]
    return row[:n]
for y in range(186, 302):
    a, b = (391, 545) if y < 191 else (378, 545); row = clear(y, b-a)
    for x in range(a, b):
        if y < 191 and (x, y) not in boat and x < 512: continue                        # the tower's feet stay
        put(x, y, mix(o(x, y), row[x-a], min(1, (x-a+1)/6, (b-x)/24)))
for x in range(418, 426): put(x, 190, (48,92,98) if x % 3 else (90,140,142))            # foam where the roof hid a foot of the tower
def sheet(dots, x0, y0, w, h): return [c for y in range(y0, y0+h) for x in range(x0, x0+w) for c in dots.get((x, y), (0,0,0,0))]
save("boat.png", sheet(boat, X, Y, BW, BH), BW, BH, "rgba"); save("boat-rope.png", sheet(rope, X, Y, BW, BH), BW, BH, "rgba")
near = [(389,229),(392,232),(396,234.5),(401,236),(406,237),(412,238.5),(416,239),(426,240.5),(436,241),(445,243),(466,243),(476,242.5),(481,242),(488,241),(494,239.5),(500,237),(506,234),(509,233.5)]
save("boat-front.png", sheet({p: c for p, c in boat.items() if c[3] == 255 and on(near, p[0]+.5) is not None and p[1]+.5 >= on(near, p[0]+.5)}, X, FRONT, BW, 72), BW, 72, "rgba")
save("sea.png", out, W, H, "rgb24")
layers = [("ship", 966, 220), ("ship-front", 1006, 300), ("ship-water", 966, 500), ("boat-rope", (X+OX)*2, (Y+OY)*2), ("boat", (X+OX)*2, (Y+OY)*2)]
subprocess.run(["ffmpeg","-v","error","-y","-i",str(A/"sea.png")]+[a for f, *_ in layers for a in ("-i", str(A/f"{f}.png"))]+["-filter_complex",
    ";".join(f"[{'s'+str(i) if i else '0'}][{i+1}]overlay={x}:{y}:format=gbrp[s{i+1}]" for i, (_, x, y) in enumerate(layers))+f";[s{len(layers)}]format=rgba[o]","-map","[o]","-frames:v","1",str(A/"harbor.png")],check=True)
