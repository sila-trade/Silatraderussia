"""Generates the Sila logo mark options as precise SVG geometry."""
import math

def pt(cx, cy, r, deg):
    a = math.radians(deg)
    return cx + r * math.cos(a), cy + r * math.sin(a)

# Shared S centreline: two circles stacked, 250-degree arcs each (y grows downward)
R = 22
TOP, BOT = (50, 36), (50, 80)
A0, A1 = -20, 160
p_start = pt(*TOP, R, A0)
p_end = pt(*BOT, R, A1)
S_PATH = (f"M{p_start[0]:.3f},{p_start[1]:.3f} "
          f"A{R},{R} 0 1,0 50,{TOP[1]+R} "
          f"A{R},{R} 0 1,1 {p_end[0]:.3f},{p_end[1]:.3f}")

def grad(gid, c1, c2):
    return (f'<linearGradient id="{gid}" x1="0.15" y1="0" x2="0.85" y2="1">'
            f'<stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>')

def trace(fill, gid="g", defs=""):
    """Option 1: monoline S; each end finishes in a separate node, like a signal path."""
    w = 8.5
    gap = 20  # degrees of arc left open before the end node
    s0, s1 = pt(*TOP, R, A0 - gap), pt(*BOT, R, A1 - gap)
    line = (f"M{s0[0]:.3f},{s0[1]:.3f} A{R},{R} 0 1,0 50,{TOP[1]+R} "
            f"A{R},{R} 0 1,1 {s1[0]:.3f},{s1[1]:.3f}")
    nodes = "".join(f'<circle cx="{x:.3f}" cy="{y:.3f}" r="{w*0.62:.2f}" fill="{fill}"/>'
                    for (x, y) in (pt(*TOP, R, A0 + 4), pt(*BOT, R, A1 + 4)))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><defs>{defs}</defs>'
            f'<path d="{line}" fill="none" stroke="{fill}" stroke-width="{w}" stroke-linecap="round"/>{nodes}</svg>')

def current(fill, gid="g", defs=""):
    """Option 2: the S as three parallel lines (currents / data lanes), cut with a mask so it works on any background."""
    mask = (f'<mask id="m{gid}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="120">'
            f'<path d="{S_PATH}" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/>'
            f'<path d="{S_PATH}" fill="none" stroke="#000" stroke-width="10.2" stroke-linecap="round"/>'
            f'<path d="{S_PATH}" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/></mask>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><defs>{defs}{mask}</defs>'
            f'<rect x="0" y="0" width="100" height="120" fill="{fill}" mask="url(#m{gid})"/></svg>')

def circle_intersections(c1, r1, c2, r2):
    (x1, y1), (x2, y2) = c1, c2
    d = math.hypot(x2 - x1, y2 - y1)
    a = (r1 * r1 - r2 * r2 + d * d) / (2 * d)
    h = math.sqrt(r1 * r1 - a * a)
    xm, ym = x1 + a * (x2 - x1) / d, y1 + a * (y2 - y1) / d
    return ((xm + h * (y2 - y1) / d, ym - h * (x2 - x1) / d),
            (xm - h * (y2 - y1) / d, ym + h * (x2 - x1) / d))

def crescent_path(c1, r1, off, r2):
    c2 = (c1[0] + off[0], c1[1] + off[1])
    p, q = circle_intersections(c1, r1, c2, r2)
    # outer boundary the long way round c1, inner boundary back along c2
    return (f"M{p[0]:.3f},{p[1]:.3f} A{r1},{r1} 0 1,0 {q[0]:.3f},{q[1]:.3f} "
            f"A{r2},{r2} 0 1,1 {p[0]:.3f},{p[1]:.3f} Z")

def crescent_geometry(r1=24.0, d=10.0, open_deg=55.0, centre_angle=35.0):
    """Inner circle offset so the crescent's tips sit exactly at the S's end (-20 deg) and the centre (90 deg)."""
    c = math.cos(math.radians(open_deg))
    r2 = math.sqrt(r1 * r1 + d * d - 2 * r1 * d * c)
    off = (d * math.cos(math.radians(centre_angle)), d * math.sin(math.radians(centre_angle)))
    return r1, off, r2

def crescent(fill, gid="g", defs=""):
    """Option 3: two crescent waves forming one S, pinching to a hairline at the centre."""
    r1, off, r2 = crescent_geometry()
    cy_top = 61 - r1
    top = crescent_path((50, cy_top), r1, off, r2)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 122"><defs>{defs}</defs>'
            f'<path d="{top}" fill="{fill}"/>'
            f'<path d="{top}" fill="{fill}" transform="rotate(180 50 61)"/></svg>')

OPTIONS = {"trace": trace, "current": current, "crescent": crescent}

if __name__ == "__main__":
    for name, fn in OPTIONS.items():
        open(f"sila-{name}-navy.svg", "w").write(fn("#0E2A4F"))
    print(S_PATH)
