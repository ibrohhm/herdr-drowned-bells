# done.mp3: four beeps of an old game console, straight up. Another output path can be given as argument.
import math, pathlib, struct, subprocess, sys, wave
S = pathlib.Path(__file__).resolve().parent/"work"; S.mkdir(exist_ok=True)
out = sys.argv[1] if sys.argv[1:] else str(S.parent.parent/"mods/drowned-bells/sounds/done.mp3")
R, LENGTH, PEAK = 44100, .52, .32; NOTES = [(587.33, .06), (739.99, .06), (880, .06), (1174.66, .2)]    # pitch, seconds
n = int(R*LENGTH); buf = [0.0]*n; start = 0
for pitch, long in NOTES:
    s0, hold = int(start*R), long*.85; start += long
    for i in range(s0, min(n, s0+int((hold+.15)*R))):
        t = (i-s0)/R
        buf[i] += min(1, t/.001)*(1 if t < hold else math.exp(-(t-hold)/.018))*sum(math.sin(math.pi*k/2)/k*math.sin(2*math.pi*pitch*k*t) for k in range(1, 20, 2) if pitch*k < 14000)
top = max(map(abs, buf)); fade = int(.12*R)
with wave.open(str(S/"done.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes(b"".join(struct.pack("<h", int(v/top*PEAK*min(1, (n-i)/fade)*32767)) for i, v in enumerate(buf)))
subprocess.run(["ffmpeg","-v","error","-y","-i",str(S/"done.wav"),"-b:a","160k",out], check=True)
