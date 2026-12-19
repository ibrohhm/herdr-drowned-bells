# fogbank.png: a low bank of night fog, as large as a ship (176 x 116), soft in a few steps.
import math, pathlib, random, subprocess
A = pathlib.Path(__file__).resolve().parent.parent/"herdr/mods/drowned-bells/assets"; W, H = 176, 116; rnd = random.Random(11)
puffs = []
for _ in range(95):
    x = rnd.uniform(16, W-16); side = 1-abs(x-W/2)/(W/2); r = rnd.uniform(8, 13)+9*side
    top = 88-62*side**.7; puffs.append((x, rnd.uniform(top+r*.5, 98-r*.2), r, rnd.uniform(.16, .34)))
px = bytearray()
for y in range(H):
    for x in range(W):
        clear = 1
        for cx, cy, r, a in puffs:
            d = math.hypot(x-cx, (y-cy)*1.35)/r
            if d < 1: clear *= 1-a*(1-d*d)
        edge = max(0, min(1, x/14, (W-1-x)/14, (H-4-y)/12)); k = math.floor((1-clear)*edge*7+(.35 if (x+y) % 2 else 0))/7
        light = max(0, min(1, (70-y)/60)); px += bytes(round(a+(b-a)*light) for a, b in zip((62,96,106), (112,146,152)))+bytes([round(255*max(0, min(.92, k)))])
subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{W}x{H}","-i","-","-vf",f"scale={W*2}:{H*2}:flags=neighbor","-frames:v","1",str(A/"fogbank.png")],input=bytes(px),check=True)
