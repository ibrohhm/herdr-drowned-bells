# sky-0.png to sky-2.png: only the warm cloud pixels of sea.png, brighter. Each layer holds other patches of the sky, so the light wanders when they pulse at their own pace.
import math, pathlib, subprocess
A = pathlib.Path(__file__).resolve().parent.parent/"herdr/mods/drowned-bells/assets"; S = pathlib.Path(__file__).resolve().parent/"work"; S.mkdir(exist_ok=True)
W, H, TOP, BAND = 1800, 508, 100, 120; TOWER = range(1190, 1306)            # the near bell tower is warm too, but it is stone
sea = subprocess.run(["ffmpeg","-v","error","-i",str(A/"sea.png"),"-vf",f"scale={W}:{H}:flags=neighbor","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
assert len(sea) == W*H*3
def share(i, x, y):                                                           # soft patches, about 150 to 300 pixels wide; the three add up to 1
    v = [math.exp(1.9*(math.sin(x/47+k*2.1+y/31)+math.sin(x/83-k*2.1+1.3))) for k in range(3)]; return v[i]/sum(v)
for i in range(3):
    px = bytearray()
    for y in range(TOP, TOP+BAND):
        for x in range(W):
            r, g, b = sea[(y*W+x)*3:(y*W+x)*3+3]; warm = max(0, min(1, (r-b-4)/34)) if r > 50 and r > g and x not in TOWER else 0
            a = round(6*warm*share(i, x, y)**.8)/6
            px += bytes((min(255, round(r*1.45+26)), min(255, round(g*1.5+16)), min(255, round(b*1.15)), round(235*a)))
    subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{W}x{BAND}","-i","-","-vf",f"scale={W*2}:{BAND*2}:flags=neighbor","-frames:v","1",str(A/f"sky-{i}.png")],input=bytes(px),check=True)
crop = "crop=1400:240:1000:200"; base = f"[0]{crop},split=4[a][b][c][d];"+"".join(f"[{i+1}]crop=1400:240:1000:0[l{i}];" for i in range(3))
subprocess.run(["ffmpeg","-v","error","-y","-i",str(A/"sea.png"),*[x for i in range(3) for x in ("-i", str(A/f"sky-{i}.png"))],"-filter_complex",base+"[b][l0]overlay[e];[c][l1]overlay[f];[d][l2]overlay[g];[a][e][f][g]vstack=inputs=4","-frames:v","1",str(S/"sky-preview.png")],check=True)
