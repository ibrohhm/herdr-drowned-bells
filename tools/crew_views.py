# <pirate>-views-strip.png: how the crew looks on the moving boat, from the PixelLab pictures in crew-views/. Looking left, left from behind, from behind,
# right from behind, right. The feet stand where they stand in the still picture. 80 pixels wide, so 8 more on each side.
import pathlib
from night import A, P, night, read, write
N, WIDE = 64, 80; FEET = {"tobb": 31, "isolde": 31, "brine": 28, "ladle": 30, "nix": 33, "hodd": 31}
def build(who):
    cells = []
    for name, left in (("side", 1), ("side-back", 1), ("back", 0), ("side-back", 0), ("side", 0)):
        px = read(P/"crew-views"/who/f"{name}.png", N, N); dots = {(N-1-i % N if left else i % N, i//N): px[i*4:i*4+4] for i in range(N*N) if px[i*4+3]}
        low = max(y for _, y in dots); feet = [x for x, y in dots if y > low-5]; move = 8+FEET[who]-round((min(feet)+max(feet))/2)
        move = min(WIDE-1-max(x for x, _ in dots), max(-min(x for x, _ in dots), move))
        cells.append({(x+move, y): c for (x, y), c in dots.items()})
    rows = [b"".join(b"".join(bytes(f.get((x, y), bytes(4)))*4 for x in range(WIDE)) for f in cells) for y in range(N)]
    flat, _ = night(who+"-views", b"".join(r*4 for r in rows), WIDE*4*5); w = WIDE*4; out = b""
    for y in range(N*4): out += b"".join(flat[(y*5+k)*w*4:(y*5+k+1)*w*4]+bytes(w//16*4) for k in range(5))
    write(A/f"{who}-views-strip.png", out, w*17//16*5, N*4)
if __name__ == "__main__":
    for who in FEET: build(who)
