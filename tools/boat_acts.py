# The boat under way, from the PixelLab frames in boat-acts/. boat-turn-strip.png: 19 pictures turn it around until it is seen from the side, 4 bring it from the
# side back to how it lies at the pier. boat-turn-front-strip.png is what hides the crew meanwhile (roof and near side). boat-sail-strip.png and
# boat-sail-away-strip.png: from the side, with a moving lantern and foam; boat-side-front.png and boat-side-front-away.png hide the crew. Run it after boat.py.
import pathlib, subprocess
P = pathlib.Path(__file__).resolve().parent.parent; A, B = P/"mods/drowned-bells/assets", P/"boat-acts"
W, H = 136, 92                                             # the box of the boat; the PixelLab frames have 4 more on the left and 2 on top
def read(p, filters): return subprocess.run(["ffmpeg","-v","error","-i",str(p),"-vf",filters,"-f","rawvideo","-pix_fmt","rgba","-"],capture_output=True,check=True).stdout
def dots(raw): return {(i % W, i//W): tuple(raw[i*4:i*4+4]) for i in range(W*H) if raw[i*4+3]}
def still(name): return dots(read(A/name, f"scale={W}:{H}:flags=neighbor"))
def act(name, n): return dots(read(B/name/f"{n}.png", f"crop={W}:{H}:4:2"))
def mirrored(f): return {(W-1-x, y): c for (x, y), c in f.items()}
def mix(a, b, k): return tuple(round(p+(q-p)*k) for p, q in zip(a, b))
def strip(name, fs):                                       # side by side, each followed by a gap of 1/16, twice the size
    wide = W*2*17//16; gap = wide-W*2; out = bytearray()
    for y in range(H):
        row = b"".join(b"".join(bytes(f.get((x, y), (0,0,0,0)))*2 for x in range(W))+bytes(gap*4) for f in fs); out += row*2
    subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{wide*len(fs)}x{H*2}","-i","-","-frames:v","1",str(A/name)],input=bytes(out),check=True)
def still_out(name, f): subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{W}x{H}","-i","-","-vf",f"scale={W*2}:{H*2}:flags=neighbor","-frames:v","1",str(A/name)],input=b"".join(bytes(f.get((x, y), (0,0,0,0))) for y in range(H) for x in range(W)),check=True)
def clean(f):                                              # no pale specks along the outline
    edge = lambda x, y: any((x+a, y+b) not in f for a, b in ((1,0),(-1,0),(0,1),(0,-1)))
    return {(x, y): c for (x, y), c in f.items() if not (edge(x, y) and min(c[:3]) > 62)}
def light(f): return [sum(c[k] for c in f.values())/len(f) for k in range(3)]
def floats(f):                                             # on the water: the hull upside down, darker with every row, and foam, as boat.py does it
    out = dict(f)
    for x in range(W):
        low = max((y for y in range(H) if (x, y) in f), default=0)+1
        if low < 60: continue
        for d in range(1, 17):
            s = (x+(0, 1, 2, 1, 0, -1, -2, -1)[d % 8], low-1-d); y = low+d
            if d % 4 != 3 and s in f and y < H: out.setdefault((x, y), (*mix(f[s][:3], (2,14,22), .6), round(190*(1-d/17))))
        if x % 5 < 3 and low < H: out.setdefault((x, low), (70,125,130,150))
    return out
def front(f):                                              # the roof, and everything from the near rail down
    out = {}; rail = {}
    for x in range(W):
        ys = [y for y in range(H) if (x, y) in f]
        if not ys: continue
        for y in range(ys[0], ys[0]+24):
            if (x, y) not in f: break
            out[x, y] = f[x, y]
        if ys[-1] < 56: continue
        rail[x] = next((y for y in range(ys[-1], 40, -1) if (x, y) in f and f[x, y][0] >= 58 and f[x, y][0] > f[x, y][2]*1.4), None)
    smooth = {}
    for x in rail:                                         # a nail or a gap in the rail does not matter
        near = sorted(v for k in range(x-4, x+5) if (v := rail.get(k)))
        if near: smooth[x] = near[len(near)//2]
    mid = (min(smooth)+max(smooth))//2                     # from the middle outwards it never jumps: higher up is the far rail
    for side in (range(mid, max(smooth)+1), range(mid, min(smooth)-1, -1)):
        last = smooth[mid]
        for x in side:
            last = max(smooth.get(x, last), last-1); out |= {(x, y): f[x, y] for y in range(last, H) if (x, y) in f}
    return out
if __name__ == "__main__":
    boat = still("boat.png"); hull = {p: c for p, c in boat.items() if c[3] == 255}
    def lit(fs, like):                                     # as bright as the boat itself. like: the picture that shows the same as boat.png
        gain = [a/b for a, b in zip(light(hull), light(like))]
        return [{p: (*(min(255, round(v*g)) for v, g in zip(c, gain)), 255) for p, c in f.items()} for f in fs]
    turn = [clean(act("turn", n)) for n in range(1, 16)]; swing = [clean(act("side", n)) for n in (1, 2, 3, 4)]
    turn, swing, (side, *sail) = lit(turn, turn[0]), lit(swing, swing[0]), lit([clean(act("side", "still"))]+[act("sail", n) for n in range(1, 9)], swing[0])
    trip = turn+[mirrored(f) for f in swing]+swing[::-1]   # around to the right, and at the end from the side back to how it lies at the pier
    strip("boat-turn-strip.png", [floats(f) for f in trip]); strip("boat-turn-front-strip.png", [front(f) for f in trip])
    under, moved = floats(side), []
    for f in sail:
        now = dict(under); lantern = lambda x, y: x >= 123 and 8 <= y <= 43
        for x in range(W):
            for y in range(H):
                if lantern(x, y):
                    now.pop((x, y), None)
                    if (x, y) in f: now[x, y] = f[x, y]
                elif y > 62 and (x, y) in f and min(f[x, y][:3]) > 60: now[x, y] = (*f[x, y][:3], 190)        # foam
        moved.append(now)
    strip("boat-sail-strip.png", moved); strip("boat-sail-away-strip.png", [mirrored(f) for f in moved])
    for name, f in (("boat-side-front.png", front(side)), ("boat-side-front-away.png", mirrored(front(side)))): still_out(name, f)
