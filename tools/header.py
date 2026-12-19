# docs/header.png: the cast strip at the top of the README, from the pictures in bright/.
import pathlib, subprocess
P = pathlib.Path(__file__).resolve().parent.parent; D = P/"docs"; D.mkdir(exist_ok=True)
CAST = ["maren", "tobb", "isolde", "brine", "ladle", "nix", "hodd"]; SIZE = 192; W = SIZE*len(CAST)+64
cmd = ["ffmpeg","-v","error","-y","-f","lavfi","-i",f"color=0x0b1a1f:s={W}x{SIZE+48}"]
for n in CAST: cmd += ["-i", str(P/f"bright/{n}.png")]
fc = "".join(f"[{i+1}]scale={SIZE}:{SIZE}:flags=neighbor[c{i}];" for i in range(len(CAST))); last = "0"
for i in range(len(CAST)): fc += f"[{last}][c{i}]overlay={32+i*SIZE}:24:format=rgb[o{i}];"; last = f"o{i}"
subprocess.run(cmd+["-filter_complex",fc.rstrip(";"),"-map",f"[{last}]","-frames:v","1",str(D/"header.png")],check=True)
