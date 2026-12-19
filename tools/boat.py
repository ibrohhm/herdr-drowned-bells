# boat-front.png: the near side of the small boat, cut from the finished harbor picture.
import pathlib, subprocess
P = pathlib.Path(__file__).resolve().parent.parent; S = pathlib.Path(__file__).resolve().parent/"work"; S.mkdir(exist_ok=True); A = P/"herdr/mods/drowned-bells/assets"
X, Y, W, H = 376, 204, 136, 72
def load(p, w, h, vf="null"):
    r = subprocess.run(["ffmpeg","-v","error","-i",str(p),"-vf",vf,"-f","rawvideo","-pix_fmt","rgba","-"],capture_output=True,check=True).stdout
    assert len(r) == w*h*4, (p, len(r))
    return [[tuple(r[(y*w+x)*4:(y*w+x)*4+4]) for x in range(w)] for y in range(h)]
rim = [(13,45),(16,48),(20,50.5),(25,52),(30,53),(36,54.5),(40,55),(50,56.5),(60,57),(69,59),(90,59),(100,58.5),(105,58),(112,57),(118,55.5),(124,53),(130,50),(133,49.5)]
def top(x):
    for (a, p), (b, q) in zip(rim, rim[1:]):
        if a <= x <= b: return p+(q-p)*(x-a)/(b-a)
def front(x, y):                                                             # in pixels of the crop that starts at 376, 184
    t = top(x)
    return t is not None and y >= t
src = load(A/"harbor.png", W*2, H*2, f"crop={W*2}:{H*2}:{(X+803)*2}:{(Y+110)*2}")
img = [[src[y][x] if front(x/2, y/2+20) else (0,0,0,0) for x in range(W*2)] for y in range(H*2)]
subprocess.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",f"{W*2}x{H*2}","-i","-","-frames:v","1",str(A/"boat-front.png")],input=bytes(c for r in img for q in r for c in q),check=True)
# preview: each pirate alone, then three together, with the boxes from the model
js = '''const m=await import(process.argv[1]);const f={scale:8,x:-376*8,y:-184*8};const ks=Object.keys(m.members);
const sets=[...ks.map(k=>[k]),["tobb","nix","brine"]];console.log(JSON.stringify(sets.map(s=>m.arrange(s.map((who,i)=>({address:"t"+i,status:"done",who,away:false,since:i})),f).placed.map(p=>[p.agent.who,p.x,p.y,p.w,p.h].map(v=>typeof v==="number"?Math.round(v):v)))))'''
import json
sets = json.loads(subprocess.run(["node","--input-type=module","-e",js,(P/"herdr/mods/drowned-bells/model.js").as_uri()],capture_output=True,check=True,text=True).stdout)
cmd = ["ffmpeg","-v","error","-y","-i",str(A/"harbor.png"),"-i",str(A/"boat-front.png")]; fc = ""; n = 2
for i, crew in enumerate(sets):
    fc += f"[0]crop=272:180:{(376+803)*2}:{(184+110)*2},scale=1088:720:flags=neighbor[b{i}];"; last = f"b{i}"
    for who, x, y, w, h in crew:
        cmd += ["-i", str(A/f"{who}.png")]; fc += f"[{n}]scale={w}:{h}[s{n}];[{last}][s{n}]overlay={x}:{y}[o{n}];"; last = f"o{n}"; n += 1
    fc += f"[1]scale=1088:576:flags=neighbor[f{i}];[{last}][f{i}]overlay=0:160,scale=640:-2[r{i}];"
fc += "".join(f"[r{i}]" for i in range(6))+"xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0"
subprocess.run(cmd+["-filter_complex",fc,"-frames:v","1",str(S/"boat-preview.png")],check=True)
