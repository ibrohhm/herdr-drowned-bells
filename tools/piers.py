# Moves the piers in sea.png: the small one goes beside the ship for the captain, the long one gets two more bays, and the barrel and the
# crate make room for Hodd's boxes. Ties the ship's rope to the new place. Writes harbor.png and crate.png. Run it after ship_layers.py.
import pathlib, subprocess, sys
A = pathlib.Path(__file__).resolve().parent.parent/"mods/drowned-bells/assets"
W, H, OX, OY = 1800, 508, 803, 110                         # 0, 0 of the scene is this far into the picture
def read(name, w, h, form): return subprocess.run(["ffmpeg","-v","error","-i",str(A/name),"-vf",f"scale={w}:{h}:flags=neighbor","-f","rawvideo","-pix_fmt",form,"-"],capture_output=True,check=True).stdout
def write(name, px, w, h, form): subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt",form,"-s",f"{w}x{h}","-i","-","-vf",f"scale={w*2}:{h*2}:flags=neighbor,format=rgba","-frames:v","1",str(A/name)],input=bytes(px),check=True)
raw = read("sea.png", W, H, "rgb24"); out = bytearray(raw)
def o(x, y): i = ((y+OY)*W+x+OX)*3; return raw[i:i+3]
def put(x, y, c): i = ((y+OY)*W+x+OX)*3; out[i:i+3] = bytes(c)
def warm(c): return c[0] > c[2]+6 and c[0] >= c[1]-1
if sum(warm(o(x, 220)) for x in range(-50, 0)) > 10: sys.exit("The piers are already moved. Run ship_layers.py first.")
# lamps, posts, barrel and crate: taken as a whole
whole = [(101,112,155,173),(157,168,162,180),(256,267,162,180),(351,362,160,179),(331,342,200,218),(342,363,199,218),(13,27,187,218),(62,69,194,218),(87,94,181,214),(93,98,152,214)]
def mask(x0, x1, y0, y1):
    on = {(x,y) for y in range(y0,y1) for x in range(x0,x1) if warm(o(x,y))}
    # lone warm specks belong to the ruins
    on = {(x,y) for x,y in on if sum((x+a,y+b) in on for a in (-1,0,1) for b in (-1,0,1)) > 2}
    for a,b,c,d in whole:
        if x0 <= a and b <= x1: on |= {(x,y) for x in range(a,b) for y in range(c,min(d,y1))}
    return on | {(x+a,y+b) for x,y in on for a in (-1,0,1) for b in (-1,0,1) if y0 <= y+b < y1 and x0 <= x+a < x1 and sum(o(x+a,y+b)) < 62}

first = mask(82, 130, 146, 213); second = mask(148, 226, 146, 213); small = mask(8, 76, 186, 217)      # two lamps with their ropes, and the small pier
store = {(x,y) for a, b in ((331,342),(350,365)) for x in range(a,b) for y in range(197,213)}          # barrel and crate make room for the boxes
gone = {(x+a,y+b) for x,y in first|small for a in range(-4,5) for b in range(-2,3) if y+b < 217} | store
gone |= {(x,y) for x in range(89,114) for y in range(146,176)}
for y in range(146, 217):                  # repair: water runs sideways, so fill each gap from both sides
    xs = sorted(x for x,yy in gone if yy == y); i = 0
    while i < len(xs):
        j = i
        while j+1 < len(xs) and xs[j+1] == xs[j]+1: j += 1
        a, b = xs[i], xs[j]; n = b-a+1
        for k in range(n):
            l = r = None
            for d in range(1, 400):
                if l is None and (a-d-k, y) not in gone: l = o(a-d-k, y)
                if r is None and (b+d+(n-1-k), y) not in gone: r = o(b+d+(n-1-k), y)
                if l and r: break
            put(a+k, y, l if k < n/2 or b > 340 and y < 170 else r)
        i = j+1

for y in range(213, 302):
    for x in range(-64, 18): put(x, y, o(x-90, y) if x < 8 else o(64+x, y))
    for x in range(17, 377):                                # two more bays: everything from 168 on stays where it was
        q = x+66 if x < 168 else x
        if 328 <= q < 366 and y < 219: q -= 46
        put(x, y, o(q, y))
for y in range(217, 302):                                   # the captain's platform: the small pier as it is, 64 further left
    for x in range(0, 78): put(x-64, y, o(x, y))
for x, y in first: put(x-66, y, o(x, y))
for x, y in second: put(x-66, y, o(x, y))
for x, y in small: put(x-64, y, o(x, y))
write("sea.png", out, W, H, "rgb24")
w, h = 380, 148; water = bytearray(read("ship-water.png", w, h, "rgba"))
water[:w*70*4] = bytes(w*70*4)                             # the old rope; the reflection starts lower
def tie(x, y, c): i = ((y-140)*w+x+320)*4; water[i:i+4] = bytes((*c, 255))
for i in range(120):
    t = i/119; x, y = round(-44+4*t), round(158+44*t); tie(x+1, y, (44,34,28)); tie(x, y, (112,86,58))
write("ship-water.png", water, w, h, "rgba")
subprocess.run(["ffmpeg","-v","error","-y"]+[a for f in ("sea","ship","ship-water","ship-front") for a in ("-i", str(A/f"{f}.png"))]+["-filter_complex",
    "[0][1]overlay=966:220:format=gbrp[a];[a][3]overlay=1006:300:format=gbrp[b];[b][2]overlay=966:500:format=gbrp,format=rgba","-frames:v","1",str(A/"harbor.png")],check=True)
subprocess.run(["ffmpeg","-v","error","-y","-i",str(A/"hodd-work-strip.png"),"-vf","crop=104:80:180:212","-frames:v","1",str(A/"crate.png")],check=True)
