"""Builds the README GIF from frames recorded by demo-frames.mjs.
usage: python3 scripts/make-gif.py <frames-dir> <out.gif>"""
import json, sys
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
timing = json.load(open(f"{src}/timing.json"))
frames, durations = [], []
for f in timing:
    im = Image.open(f["file"]).convert("RGB")
    # drop near-identical consecutive frames, folding their time into the previous one
    if frames and im.tobytes() == frames[-1][1]:
        durations[-1] += f["ms"]
        continue
    frames.append((im, im.tobytes()))
    durations.append(f["ms"])
# keep every other frame (~10 fps): half the size, still smooth for pixel art
frames2, durations2 = [], []
for i in range(0, len(frames), 2):
    frames2.append(frames[i]); durations2.append(sum(durations[i:i + 2]))
frames, durations = frames2, durations2
# one shared palette: pixel art has few colours, so this stays sharp and small
palette_src = frames[len(frames) // 2][0].quantize(colors=128, method=Image.MEDIANCUT)
pal = [im.quantize(palette=palette_src, dither=Image.NONE) for im, _ in frames]
durations = [max(40, round(d / 10) * 10) for d in durations]
pal[0].save(out, save_all=True, append_images=pal[1:], duration=durations, loop=0, optimize=True, disposal=1)
print(f"{len(pal)} frames, {sum(durations)/1000:.1f} s -> {out}")
