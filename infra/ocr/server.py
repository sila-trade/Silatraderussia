# Sila's OCR: the text of a scan or a photo, where it stands on the page, for Sila's reader (server/src/reader/ocr.ts).
# Two fixed OCR engines on each page, run on Sila's own machines: PaddleOCR's PP-OCR models (RapidOCR, ONNX Runtime) for
# Latin letters and figures, and Tesseract (its Arabic and English models) for Arabic and as a second reading of the rest.
# Nothing leaves the machine, and the engines only turn pixels into text: which text is which field stays Sila's fixed
# rules (server/src/reader/rules.ts). A photo's page is squared up first; what the two engines read alike is sure, what
# they read differently is not, so the rules leave it for the sender to check rather than fill it with a wrong value.
#
#   POST /ocr?pages=1,3     the file's bytes (a PDF or an image); answers {"pages": n, "words": [{page, s, x, y, w, h, c}]}
#                           in PDF points from the page's bottom left, c being how sure the reading is (0 to 1)
#   GET  /health
#
# Uploaded files are untrusted: at most MAX_BYTES and MAX_PAGES, one file at a time, and only the bearer of OCR_TOKEN
# (when set) is served.
import hmac, io, json, math, os, re, subprocess, sys, tempfile, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

import cv2
import numpy as np
import pymupdf
from rapidocr import RapidOCR

MAX_BYTES = int(os.environ.get("OCR_MAX_BYTES", 25 * 1024 * 1024))
MAX_PAGES = int(os.environ.get("OCR_MAX_PAGES", 12))
DPI = int(os.environ.get("OCR_DPI", 200))
TOKEN = os.environ.get("OCR_TOKEN", "")
# what one page is rendered at, at most: a page of any size reads at about 200 dpi on A3, never a vast canvas
MAX_PIXELS = int(os.environ.get("OCR_MAX_PIXELS", 16_000_000))
engine = RapidOCR()
one_at_a_time = threading.Semaphore(1)


def tilt(boxes) -> float:
    """How far the page's lines slope, in radians: the median slope of its longer boxes' top edges (each box's corners
    run from its top left, clockwise). Nothing under a fifth of a degree, and nothing past ten (a page turned on its side
    is not a tilt)."""
    slopes = sorted(math.atan2(float(b[1][1]) - float(b[0][1]), float(b[1][0]) - float(b[0][0])) for b in boxes if float(b[1][0]) - float(b[0][0]) > 60)
    if len(slopes) < 5:
        return 0.0
    a = slopes[len(slopes) // 2]
    return a if math.radians(0.2) < abs(a) < math.radians(10) else 0.0


def squared(png: bytes) -> bytes:
    """A photo of a page squared up: the page's four corners found against what is round it (its largest four-sided
    outline, over half the picture and not all of it), the page drawn straight from them and its light evened out. A
    scan, or a photo whose page edges can't be found, stays as it is. Plain image arithmetic, no model."""
    img = cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_COLOR)
    g = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (5, 5), 0)
    _, bw = cv2.threshold(g, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    outlines, _ = cv2.findContours(bw, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not outlines:
        return png
    c = max(outlines, key=cv2.contourArea)
    h, w = g.shape
    if not 0.5 * w * h < cv2.contourArea(c) < 0.98 * w * h:
        return png
    q = cv2.approxPolyDP(c, 0.02 * cv2.arcLength(c, True), True)
    if len(q) != 4:
        return png
    q = q.reshape(4, 2).astype("float32")
    s, d = q.sum(1), np.diff(q, axis=1).ravel()
    tl, br, tr, bl = q[np.argmin(s)], q[np.argmax(s)], q[np.argmin(d)], q[np.argmax(d)]
    W, H = int(max(np.linalg.norm(tr - tl), np.linalg.norm(br - bl))), int(max(np.linalg.norm(bl - tl), np.linalg.norm(br - tr)))
    m = cv2.getPerspectiveTransform(np.array([tl, tr, br, bl]), np.array([[0, 0], [W, 0], [W, H], [0, H]], dtype="float32"))
    g = cv2.cvtColor(cv2.warpPerspective(img, m, (W, H)), cv2.COLOR_BGR2GRAY)
    # the light evened out across the page (a photo's falls off to one side): each pixel against the paper round it
    bg = cv2.morphologyEx(g, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    return cv2.imencode(".png", cv2.divide(g, bg, scale=255))[1].tobytes()


ARABIC = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")
# the marks Tesseract puts round a run of the other direction: they print nothing
MARKS = re.compile(r"[\u200e\u200f\u202a-\u202e\u2066-\u2069]")


def tesseract(png: bytes) -> list:
    """Tesseract's reading of a page (Arabic and English) as phrases, the way a PaddleOCR box holds them: the words of
    one of its lines that stand a space apart (under 0.8 of their height), never Arabic and Latin words in one phrase.
    Each phrase [x0, y0, x1, y1, text, score] in pixels, as sure as its least sure word."""
    with tempfile.NamedTemporaryFile(suffix=".png") as f:
        f.write(png)
        f.flush()
        tsv = subprocess.run(["tesseract", f.name, "stdout", "-l", "ara+eng", "--psm", "3", "tsv"], capture_output=True, text=True,
                             timeout=120, env={**os.environ, "OMP_THREAD_LIMIT": "1"}).stdout
    lines = {}
    for row in tsv.splitlines()[1:]:
        c = row.split("\t")
        if len(c) < 12 or c[0] != "5":
            continue
        text = MARKS.sub("", c[11]).strip()
        if text:
            x, y, w, h = int(c[6]), int(c[7]), int(c[8]), int(c[9])
            lines.setdefault((c[2], c[3], c[4]), []).append([x, y, x + w, y + h, text, max(0.0, float(c[10])) / 100])
    side = lambda w: "R" if ARABIC.search(w[4]) else "L" if re.search(r"[A-Za-z]", w[4]) else ""
    out = []
    for ws in lines.values():
        cur = [ws[0]]
        for w in ws[1:]:
            h = max(1, min(w[3] - w[1], cur[-1][3] - cur[-1][1]))
            # (the gap to the word before, in either direction: an Arabic line reads right to left)
            gap = max(w[0] - cur[-1][2], cur[-1][0] - w[2])
            if gap <= 0.8 * h and len({side(x) for x in cur + [w]} - {""}) <= 1:
                cur.append(w)
            else:
                out.append(cur)
                cur = [w]
        out.append(cur)
    return [[min(w[0] for w in p), min(w[1] for w in p), max(w[2] for w in p), max(w[3] for w in p), " ".join(w[4] for w in p), min(w[5] for w in p)] for p in out]


def figures(s: str) -> set:
    return set(re.findall(r"\d+", re.sub(r"(?<=\d)[,.](?=\d)", "", s)))


def overlap(a: list, b: list) -> float:
    """The share of the smaller of two boxes [x0, y0, x1, y1, …] that they cover together."""
    w, h = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
    return 0.0 if w <= 0 or h <= 0 else w * h / max(1e-6, min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1])))


def crosschecked(paddle: list, tess: list, unsure: float = 0.5) -> list:
    """The two engines' readings of a page, each [x0, y0, x1, y1, text, score]: what both read alike is sure, what they
    read differently or only one of them saw is unsure (at most `unsure`). Each Tesseract phrase goes with the PaddleOCR
    box it lies most within (a third of it at least). Arabic is Tesseract's (PaddleOCR reads none), at its own score where
    the page is Arabic, its figures checked against PaddleOCR's like any others; on a page mostly in Latin letters, Arabic
    Tesseract sees in a PaddleOCR box stands only where Tesseract is surer of it (Tesseract with Arabic loaded sometimes
    takes Latin print for Arabic). A mark only Tesseract saw, under two letters or figures, is a speck and left out."""
    norm = lambda s: re.sub(r"\s+", "", s).upper()
    text = "".join(w[4] for w in tess)
    ar, la = len(ARABIC.findall(text)), len(re.findall(r"[A-Za-z]", text))
    arabic_page = ar >= 0.3 * max(1, ar + la)
    of, placed = {}, set()
    for i, w in enumerate(tess):
        best = max(((overlap(w, b), j) for j, b in enumerate(paddle)), default=(0.0, -1))
        if best[0] >= 0.3:
            of.setdefault(best[1], []).append(w)
            placed.add(i)
    out = []
    for j, b in enumerate(paddle):
        ts = of.get(j, [])
        over = [w for w in ts if ARABIC.search(w[4])]
        if over and (arabic_page or min(w[5] for w in over) > b[5]):
            for w in ts:
                alike = figures(w[4]) <= figures(b[4]) if ARABIC.search(w[4]) else norm(w[4]) in norm(b[4])
                out.append(w[:5] + [(w[5] if ARABIC.search(w[4]) else max(w[5], b[5])) if alike else min(w[5], unsure)])
            continue
        ts = sorted((w for w in ts if not ARABIC.search(w[4])), key=lambda w: w[0])
        alike = bool(ts) and norm(" ".join(w[4] for w in ts)) == norm(b[4])
        out.append(b[:5] + [max(b[5], min(w[5] for w in ts)) if alike else min(b[5], unsure)])
    for i, w in enumerate(tess):
        if i in placed or len(re.findall(r"\w", w[4])) < 2:
            continue
        out.append(w if ARABIC.search(w[4]) and not figures(w[4]) and arabic_page else w[:5] + [min(w[5], unsure)])
    return out


def read(data: bytes, pages: list[int] | None):
    doc = pymupdf.open(stream=data)
    image = not doc.is_pdf
    if image:
        # an image's declared size, read from its header before anything is decoded
        from PIL import Image
        w, h = Image.open(io.BytesIO(data)).size
        if w * h > 4 * MAX_PIXELS:
            raise ValueError("image too large")
        doc = pymupdf.open("pdf", doc.convert_to_pdf())
    words, n = [], doc.page_count
    for no in range(1, min(n, MAX_PAGES) + 1):
        if pages and no not in pages:
            continue
        page = doc[no - 1]
        r = page.rect
        zoom = min(DPI / 72, math.sqrt(MAX_PIXELS / max(1.0, r.width * r.height)))
        png = squared(page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom)).tobytes("png"))
        pw, ph = cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_GRAYSCALE).shape[::-1]
        # (Tesseract reads the page while PaddleOCR does)
        tess, t = [], threading.Thread(target=lambda: tess.extend(tesseract(png)))
        t.start()
        out = engine(png)
        t.join()
        # a page scanned or photographed a little askew: its boxes turned back level about the page's centre, so a
        # line's words stand on one line and a column's under its heading (the text itself the OCR reads as it is)
        a = tilt(out.boxes) if out.boxes is not None else 0.0
        cx, cy, cos, sin = pw / 2, ph / 2, math.cos(a), math.sin(a)
        level = lambda pts: [(cx + (x - cx) * cos + (y - cy) * sin, cy - (x - cx) * sin + (y - cy) * cos) for x, y in pts] if a else pts
        def box(pts, text, score):
            pts = level([(float(x), float(y)) for x, y in pts])
            xs, ys = [p[0] for p in pts], [p[1] for p in pts]
            return [min(xs), min(ys), max(xs), max(ys), " ".join(str(text).split()), float(score)]
        paddle = [box(b, t, s) for b, t, s in zip(out.boxes, out.txts, out.scores)] if out.boxes is not None else []
        tess = [box([(w[0], w[1]), (w[2], w[1]), (w[2], w[3]), (w[0], w[3])], w[4], w[5]) for w in tess]
        # a photo's page is as wide as an A4 page (595 points), so its words measure as a PDF's do
        k = 595 / page.rect.width if image else 1
        height = page.rect.height * k
        sx, sy = page.rect.width * k / pw, height / ph
        for x0, y0, x1, y1, s, c in crosschecked([b for b in paddle if b[4]], [w for w in tess if w[4]]):
            words.append({"page": no, "s": s, "x": round(x0 * sx, 2), "y": round(height - y1 * sy, 2), "w": round((x1 - x0) * sx, 2),
                          "h": round(max(1.0, (y1 - y0) * sy), 2), "c": round(c, 3)})
    return {"pages": n, "words": words}


class Handler(BaseHTTPRequestHandler):
    def reply(self, code: int, body: dict):
        raw = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        self.reply(200, {"ok": True}) if urlparse(self.path).path == "/health" else self.reply(404, {"error": "not_found"})

    def do_POST(self):
        url = urlparse(self.path)
        if url.path != "/ocr":
            return self.reply(404, {"error": "not_found"})
        if TOKEN and not hmac.compare_digest(self.headers.get("Authorization", "").encode(), f"Bearer {TOKEN}".encode()):
            return self.reply(401, {"error": "unauthorized"})
        size = int(self.headers.get("Content-Length") or 0)
        if size <= 0 or size > MAX_BYTES:
            return self.reply(413, {"error": "too_large"})
        data = self.rfile.read(size)
        try:
            pages = [int(p) for p in parse_qs(url.query).get("pages", [""])[0].split(",") if p.strip()] or None
        except ValueError:
            return self.reply(400, {"error": "bad_pages"})
        started = time.time()
        with one_at_a_time:
            try:
                body = read(data, pages)
            except Exception as e:  # a file MuPDF can't open, or one that breaks while read
                return self.reply(422, {"error": "unreadable", "detail": str(e)[:200]})
        body["ms"] = int((time.time() - started) * 1000)
        self.reply(200, body)

    def log_message(self, fmt, *args):
        sys.stderr.write("ocr %s\n" % (fmt % args))


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8090))
    # never open to anyone: a token always, unless the service listens only on this machine
    bind = os.environ.get("OCR_BIND", "0.0.0.0")
    if not TOKEN and bind != "127.0.0.1":
        sys.exit("OCR_TOKEN is required (or OCR_BIND=127.0.0.1)")
    ThreadingHTTPServer((bind, port), Handler).serve_forever()
