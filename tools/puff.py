# mist.png: the pirates' puff of mist in the colors of the ships' fog (fogbank.py), same canvas as before.
import math, pathlib, random, subprocess
P = pathlib.Path(__file__).resolve().parent.parent/"herdr/mods/drowned-bells/assets"
OW, OH = 224, 192
W = 72; H = round(W*OH/OW); rnd = random.Random(5); puffs = []
for _ in range(60):
    y = rnd.uniform(.2, .88)*H; half = (.20+.16*y/H)*W                        # a standing cloud: as tall as a pirate, wider at the feet
    puffs.append((W/2+rnd.uniform(-half, half), y, rnd.uniform(.11, .19)*W, rnd.uniform(.22, .42)))
px = bytearray()
for y in range(H):
    for x in range(W):
        clear = 1
        for cx, cy, r, a in puffs:
            d = math.hypot(x-cx, y-cy)/r
            if d < 1: clear *= 1-a*(1-d*d)
        edge = max(0, min(1, x/7, (W-1-x)/7, y/7, (H-1-y)/6)); k = math.floor((1-clear)*edge*7+(.35 if (x+y) % 2 else 0))/7
        light = max(0, min(1, 1-y/(H*.8))); px += bytes(round(a+(b-a)*light) for a, b in zip((62,96,106), (112,146,152)))+bytes([round(255*max(0, min(.94, k)))])
subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{W}x{H}","-i","-","-vf",f"scale={OW}:{OH}:flags=neighbor","-frames:v","1",str(P/"mist.png")],input=bytes(px),check=True)
