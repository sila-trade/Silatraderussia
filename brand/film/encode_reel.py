#!/usr/bin/env python3
"""
Encode the hero film's web reels from the seamless-loop frames that brand/blender/sila_assets.py renders
(brand/renders/<job>-work/loop/0001.png ...): one H.264 file that every
browser plays, an AV1 file for devices that decode it smoothly, and a poster for first paint.

  - H.264 High, CRF 20, 24 fps, a keyframe every 2 s, +faststart (the index sits at the front, so playback starts
    while the file is still downloading instead of after it)
  - AV1 (libaom), same frames, about half the size
  - poster: the first frame as JPEG
  - the film's own frames for where the browser refuses to autoplay video (iOS Low Power Mode refuses every <video>):
    the same frames as an H.264 stream without B-frames, cut into access units with an index, which the page decodes
    itself (WebCodecs) and paints on a canvas at 24 fps, so the film looks and moves exactly as the video does; and the
    same as AV1, for a browser that decodes AV1 but not H.264

Usage: encode_reel.py <loop-frames-dir> <out-dir> <name> [width height]
Needs ffmpeg: either on PATH or from the imageio-ffmpeg package (pip install imageio-ffmpeg).
"""
import os, shutil, subprocess, sys

def ffmpeg():
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    import imageio_ffmpeg  # pip install imageio-ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()

def run(args):
    print(" ".join(args[-3:]), flush=True)
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

def main():
    frames, out, name = sys.argv[1:4]
    size = sys.argv[4:6]
    os.makedirs(out, exist_ok=True)
    ff = ffmpeg()
    src = ["-framerate", "24", "-i", os.path.join(frames, "%04d.png")]
    vf = ["-vf", f"scale={size[0]}:{size[1]}:flags=lanczos,format=yuv420p"] if size else ["-vf", "format=yuv420p"]
    common = ["-an", "-r", "24", "-g", "48", "-movflags", "+faststart"]
    run([ff, "-y", *src, *vf, "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "20",
         "-tune", "film", *common, os.path.join(out, f"{name}.mp4")])
    run([ff, "-y", *src, *vf, "-c:v", "libaom-av1", "-crf", "32", "-b:v", "0", "-cpu-used", "6", "-row-mt", "1",
         "-tiles", "2x2", "-threads", "4", *common, os.path.join(out, f"{name}.av1.mp4")])
    run([ff, "-y", "-i", os.path.join(frames, "0001.png"), *(["-vf", f"scale={size[0]}:{size[1]}:flags=lanczos"] if size else []),
         "-q:v", "3", os.path.join(out, f"{name}.jpg")])
    elementary(ff, src, vf, os.path.join(out, name))
    elementary_av1(ff, src, vf, os.path.join(out, name))
    for f in (f"{name}.mp4", f"{name}.av1.mp4", f"{name}.jpg", f"{name}.frames.bin", f"{name}.frames-av1.bin"):
        print(f, os.path.getsize(os.path.join(out, f)) // 1024, "KB")

def elementary(ff, src, vf, base):
    """
    The frames for the page to decode itself: H.264 High at the video's quality (CRF 20), no B-frames (so frames come
    out of the decoder in the order they go in), an IDR every 2 s, an access unit delimiter before each frame. The
    stream is cut into frames here: each frame's NAL units length-prefixed (AVCC), the SPS and PPS as the decoder's
    description (avcC), and an index of the frames' sizes and which are keyframes.
    """
    import base64, json
    raw = base + ".h264"
    run([ff, "-y", *src, *vf, "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "20", "-tune", "film",
         "-level:v", "4.1", "-bf", "0", "-g", "48", "-x264-params", "aud=1", "-an", "-r", "24", "-f", "h264", raw])
    data = open(raw, "rb").read()
    os.remove(raw)
    # NAL units between start codes (00 00 01 or 00 00 00 01)
    starts, i = [], 0
    while True:
        j = data.find(b"\x00\x00\x01", i)
        if j < 0:
            break
        starts.append(j + 3)
        i = j + 3
    nals = []
    for k, a in enumerate(starts):
        b = starts[k + 1] - 3 if k + 1 < len(starts) else len(data)
        nal = data[a:b].rstrip(b"\x00") if k + 1 < len(starts) else data[a:b]
        nals.append(nal)
    sps = next(n for n in nals if n[0] & 0x1F == 7)
    pps = next(n for n in nals if n[0] & 0x1F == 8)
    # frames: an access unit delimiter (type 9) opens each
    frames, cur = [], None
    for n in nals:
        t = n[0] & 0x1F
        if t == 9:
            cur = []
            frames.append(cur)
            continue
        if t in (7, 8, 6):
            continue
        cur.append(n)
    frames = [f for f in frames if f]
    samples = [b"".join(len(n).to_bytes(4, "big") + n for n in f) for f in frames]
    keys = [k for k, f in enumerate(frames) if any(n[0] & 0x1F == 5 for n in f)]
    avcc = bytes([1, sps[1], sps[2], sps[3], 0xFF, 0xE1]) + len(sps).to_bytes(2, "big") + sps + bytes([1]) + len(pps).to_bytes(2, "big") + pps
    if sps[1] in (100, 110, 122, 144):
        # High profiles: 4:2:0, 8-bit, no SPS extensions (ISO/IEC 14496-15)
        avcc += bytes([0xFD, 0xF8, 0xF8, 0x00])
    with open(base + ".frames.bin", "wb") as fh:
        for x in samples:
            fh.write(x)
    json.dump({"codec": "avc1.%02x%02x%02x" % (sps[1], sps[2], sps[3]), "fps": 24, "description": base64.b64encode(avcc).decode(),
               "sizes": [len(x) for x in samples], "keys": keys}, open(base + ".frames.json", "w"), separators=(",", ":"))
    print(base + ".frames", len(samples), "frames", len(keys), "keyframes", flush=True)

def leb128(b, i):
    v = n = 0
    while True:
        x = b[i + n]
        v |= (x & 0x7F) << (7 * n)
        n += 1
        if not x & 0x80:
            return v, n

def elementary_av1(ff, src, vf, base):
    """
    The same frames as AV1 (libaom, the AV1 reel's settings), for a browser that decodes AV1 but not H.264: the OBU
    stream cut into temporal units (one shown frame each, opened by a temporal delimiter), keyframes being the units that
    carry a sequence header.
    """
    import json
    raw = base + ".obu"
    run([ff, "-y", *src, *vf, "-c:v", "libaom-av1", "-crf", "32", "-b:v", "0", "-cpu-used", "6", "-row-mt", "1", "-tiles", "2x2",
         "-threads", "4", "-g", "48", "-an", "-r", "24", "-f", "obu", raw])
    data = open(raw, "rb").read()
    os.remove(raw)
    units, i = [], 0
    while i < len(data):
        h = data[i]
        kind, ext, sized = (h >> 3) & 0xF, (h >> 2) & 1, (h >> 1) & 1
        size, n = leb128(data, i + 1 + ext) if sized else (len(data) - i - 1 - ext, 0)
        end = i + 1 + ext + n + size
        if kind == 2:
            units.append([])
        units[-1].append((kind, data[i:end]))
        i = end
    samples = [b"".join(o for _, o in u) for u in units]
    keys = [k for k, u in enumerate(units) if any(t == 1 for t, _ in u)]
    with open(base + ".frames-av1.bin", "wb") as fh:
        for x in samples:
            fh.write(x)
    json.dump({"codec": "av01.0.08M.08", "fps": 24, "sizes": [len(x) for x in samples], "keys": keys}, open(base + ".frames-av1.json", "w"), separators=(",", ":"))
    print(base + ".frames-av1", len(samples), "frames", len(keys), "keyframes", flush=True)

if __name__ == "__main__":
    main()
