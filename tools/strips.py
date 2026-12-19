# <name>-strip.png: the frames of every animated picture side by side, each followed by an empty gap of 1/16 of its width. Run after anything that writes a .webp.
import pathlib, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from night import A, frames, write
EVERY = {"wake": 3}                                       # the foam keeps every third frame: 3 steps a second
def one(name):
    with tempfile.TemporaryDirectory() as tmp: W, H, fs = frames(A/f"{name}.webp", tmp)
    fs = [f[0] for f in fs][::EVERY.get(name, 1)]; assert W % 16 == 0; gap = bytes(W//16*4)
    write(A/f"{name}-strip.png", b"".join(f[y*W*4:(y+1)*W*4]+gap for y in range(H) for f in fs), W*17//16*len(fs), H)
    if name == "wake": write(A/"wake.png", bytes(fs[0]), W, H)                # a ship under way: the foam stretches with it, so it stays still
    return f"{name}: {len(fs)} frames"
if __name__ == "__main__":
    with ProcessPoolExecutor(4) as ex:
        for line in ex.map(one, sys.argv[1:] or sorted(f.stem for f in A.glob("*.webp"))): print(line)
