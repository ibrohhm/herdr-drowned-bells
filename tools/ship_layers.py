# Splits the harbor into the sea without the ship, the ship, its near side, and its reflection with the mooring rope.
import pathlib
from concurrent.futures import ProcessPoolExecutor
HERE = pathlib.Path(__file__).resolve().parent; S = pathlib.Path(__file__).resolve().parent/"work"; S.mkdir(exist_ok=True); A = pathlib.Path(__file__).resolve().parent.parent/"herdr/mods/drowned-bells/assets"
X, W, DECK, WY, WH = -320, 380, 246, 140, 148
def draw(kind):
    s = (HERE/"long_pier.py").read_text()
    for a, b in (("def wrecked(c, x, y, d):\n", "def wrecked(c, x, y, d):\n    if KIND == 'bare': return c\n"), ("def moor(x): ", "def moor(x):\n    if KIND != 'all': return None\n   ")):
        assert s.count(a) == 1, a; s = s.replace(a, b)
    s = "\n".join(l for l in s.split("\n") if not l.startswith("save("))
    g = {"KIND": kind, "__file__": str(HERE/"long_pier.py")}; exec(compile(s, "long_pier", "exec"), g)
    hull = {(sx+g["OX"], y) for y in range(288) for sx in range(g["SW"]) if g["solid"](sx, y-44) and y-44 < g["SINK"]+g["edge"][sx][0] and (sx+g["OX"] < 0 or y < 186)}
    near = {(sx+g["OX"], y) for y in range(288) for sx in range(276) if g["ahead"](sx, y-44)}
    return g["above"][::-1]+g["wide"]+g["below"], g["wide"], hull, near, g["LEFT"]
if __name__ == "__main__":
    g = {"__file__": str(HERE/"long_pier.py")}; exec((HERE/"long_pier.py").read_text().split("N, CUT")[0], g); save, load = g["save"], g["load"]
    with ProcessPoolExecutor(3) as ex: (allp, full, *_), (bare, sea, *_), (_, ship, hull, near, L) = ex.map(draw, ("all", "bare", "norope"))
    live = load(A/"harbor.png", 3600, 1016); assert all(live[y*2][x*2] == tuple(allp[y][x]) for y in range(0, 508) for x in range(1800)), "not the live harbor"
    none = (0,0,0,0)
    deck = [[ship[y][L+X+i] if (X+i, y) in hull else none for i in range(W)] for y in range(DECK)]
    def built(x, y): q = deck[y][x-X] if y < DECK and X <= x < X+W else none; return q if q[3] else sea[y][L+x]
    water = [[full[y][L+X+i] if full[y][L+X+i] != built(X+i, y) else none for i in range(W)] for y in range(WY, WY+WH)]
    for y in range(288):
        for x in range(-L, 997):
            q = water[y-WY][x-X] if WY <= y < WY+WH and X <= x < X+W else none
            assert (q if q[3] else built(x, y)) == full[y][L+x], ("the layers do not add up", x, y)
    save(bare, A/"sea.png", 2); save(deck, A/"ship.png", 2); save(water, A/"ship-water.png", 2)
    save([[ship[y][L-300+i] if (i-300, y) in near else none for i in range(276)] for y in range(40, 246)], A/"ship-front.png", 2)
    print("the layers add up to the old harbor, pixel for pixel")
