# The captain with a hat, on an 80x80 canvas. The old 64x64 picture sits at (6, 15).
import pathlib, subprocess
P = pathlib.Path(__file__).resolve().parent.parent; S = pathlib.Path(__file__).resolve().parent/"work"; S.mkdir(exist_ok=True)
raw = subprocess.run(["ffmpeg","-v","error","-i",str(P/"base-ghost-dark.png"),"-f","rawvideo","-pix_fmt","rgba","-"],capture_output=True,check=True).stdout
assert len(raw) == 64*64*4
img = [[(0,0,0,0)]*80 for _ in range(80)]
for y in range(64):
    for x in range(64): img[y+15][x+6] = tuple(raw[(y*64+x)*4:(y*64+x)*4+4])
K, D, M, L, C, c, G, R = [(v)+(255,) for v in ((12,10,18),(34,32,50),(54,52,76),(82,82,108),(186,124,66),(122,74,42),(226,184,98),(250,226,156))]
CX, TOP = 30+6, 15                                                           # middle of the head, top of the old picture
def pirate_hat():
    inside = set()
    for dx in range(-16, 17):
        a = -9+.052*dx*dx - (1 if abs(dx) < 2 else 0); b = 6-.014*dx*dx
        for y in range(-11, 8):
            if a <= y <= b: inside.add((dx, y))
    px = {}
    for dx, y in inside:
        gap = min((k for k in range(1, 20) if (dx, y-k) not in inside))       # how far below the top edge
        edge = any(q not in inside for q in ((dx-1,y),(dx+1,y),(dx,y-1),(dx,y+1)))
        px[dx, y] = K if edge else C if gap == 2 and dx % 5 else c if gap == 2 else L if gap == 3 and dx < 4 else D if y > 3 or abs(dx) > 11 or dx > 8 else M
    for j, r in enumerate((".G.", "GRG", "GRG", "GGK", "GKGGG"[:0] or "GKG")):
        for i, q in enumerate(r):
            if q != ".": px[i-1, j-4] = {"G":G,"R":R,"K":K}[q]
    for i in range(-2, 3): px[i, 1] = G if i else K                          # rim of the cracked bell
    px[0, 2] = c
    for dx in range(-7, 8): px.setdefault((dx, 6), K); px.setdefault((dx, 7), K) if abs(dx) < 7 else None
    return px
for (dx, y), q in pirate_hat().items(): img[y+TOP][dx+CX] = q
def save(p, up, bg=None):
    raw = bytes(c for r in img for q in r for c in q)
    cmd = ["ffmpeg","-v","error","-y"]+(["-f","lavfi","-i",f"color={bg}:s=80x80:r=1"] if bg else [])+["-f","rawvideo","-pix_fmt","rgba","-s","80x80","-i","-"]
    f = f"scale={80*up}:{80*up}:flags=neighbor"
    cmd += ["-filter_complex", f"[0][1]overlay=shortest=1,{f}"] if bg else ["-vf", f]
    subprocess.run(cmd+["-frames:v","1",str(p)],input=raw,check=True)
if __name__ == "__main__": save(P/"maren-hat.png", 1); save(S/"hat-view.png", 10, "0x12303a")
