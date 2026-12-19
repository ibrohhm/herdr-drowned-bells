# left-*.png: what lies on the right side of the sea, turned around so it looks at the harbor: the small ships, their captains and their resting crew.
# Run it after strips.py, mates.py and everything that draws the small ships.
import pathlib, subprocess
from concurrent.futures import ThreadPoolExecutor
A = pathlib.Path(__file__).resolve().parent.parent/"mods/drowned-bells/assets"; CREW = ["tobb","isolde","brine","ladle","nix","hodd"]
def turn(f):
    w, h = map(int, subprocess.run(["ffprobe","-v","error","-show_entries","stream=width,height","-of","csv=p=0",str(f)],capture_output=True,check=True,text=True).stdout.strip().split(",")[:2])
    px = memoryview(subprocess.run(["ffmpeg","-v","error","-i",str(f),"-f","rawvideo","-pix_fmt","rgba","-"],capture_output=True,check=True).stdout).cast("I")
    n = 1
    if f.stem.endswith("-strip"):                          # every picture of a strip for itself: the gap stays behind it
        name = f.stem.removesuffix("-strip"); n = FRAMES[name[name.index("maren-"):] if "maren-" in name else name]
    cell = w//n; wide = cell*16//17 if n > 1 else w; out = bytearray(); gap = bytes((cell-wide)*4)
    for y in range(h):
        for k in range(n): out += bytes(px[y*w+k*cell:y*w+k*cell+wide][::-1])+gap
    subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{w}x{h}","-i","-","-frames:v","1",str(A/f"left-{f.name}")],input=bytes(out),check=True)
def count(name): return subprocess.run(["webpmux","-info",str(A/f"{name}.webp")],capture_output=True,check=True,text=True).stdout.split("Number of frames: ")[1].split()[0]
FRAMES = {name: int(count(name)) for name in ["maren-watch","maren-shout-blocked","maren-shout-error"]+[f"{who}-rest" for who in CREW]}
if __name__ == "__main__":
    files = sorted(A.glob("far-*.png"))+[A/f"{who}{end}.png" for who in CREW for end in ("", "-rest-strip")]
    with ThreadPoolExecutor(4) as ex: list(ex.map(turn, files))
    print(len(files), "pictures turned around")
