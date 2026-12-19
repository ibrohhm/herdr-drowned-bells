# blocked.mp3: the bell, three rings. Another output path can be given as argument.
import math, pathlib, struct, subprocess, sys, wave
S = pathlib.Path(__file__).resolve().parent/"work"; S.mkdir(exist_ok=True)
out = sys.argv[1] if sys.argv[1:] else str(S.parent.parent/"herdr/mods/drowned-bells/sounds/blocked.mp3")
R, LENGTH, PITCH, DECAY, PEAK = 44100, 3.2, 392, .9, .75; RINGS = [(0, .85), (.5, 1), (1.0, 1)]    # start in seconds, loudness
# bell partials: ratio, loudness, decay in seconds
P = [(0.5,.35,1.0),(1,.8,.75),(1.19,.45,.6),(1.5,.3,.45),(2,.55,.4),(2.74,.25,.22),(3.76,.15,.12),(5.4,.08,.06)]
n = int(R*LENGTH); buf = [0.0]*n
for start, gain in RINGS:
    s0 = int(start*R)
    for i in range(s0, n):
        t = (i-s0)/R
        buf[i] += gain*min(1, t/.004)*sum(a*math.exp(-t/(d*DECAY))*math.sin(2*math.pi*PITCH*r*t) for r, a, d in P)
top = max(map(abs, buf)); fade = int(.15*R)
with wave.open(str(S/"bell.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes(b"".join(struct.pack("<h", int(v/top*PEAK*min(1, (n-i)/fade)*32767)) for i, v in enumerate(buf)))
subprocess.run(["ffmpeg","-v","error","-y","-i",str(S/"bell.wav"),"-b:a","160k",out], check=True)
