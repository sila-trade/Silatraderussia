"""Sila 3D asset library: crystal icons and hero renders.

Clean, defined crystal: crisp bevelled edges, clear blue-tinted glass, studio light.
Run: blender -b --factory-startup --python sila_assets.py -- <outdir> <what> [size] [samples]
  what = all | icons | hero | <icon name>
"""
import bpy, bmesh, sys, math, os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUTDIR = argv[0] if argv else "/tmp/sila_assets"
WHAT = argv[1] if len(argv) > 1 else "all"
SIZE = int(argv[2]) if len(argv) > 2 else 384
SAMPLES = int(argv[3]) if len(argv) > 3 else 96
os.makedirs(OUTDIR, exist_ok=True)
DATAFILES = bpy.utils.system_resource("DATAFILES")

# ---------------------------------------------------------------- scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 14
    s.cycles.transmission_bounces = 14
    s.cycles.glossy_bounces = 6
    s.cycles.caustics_reflective = False
    s.cycles.caustics_refractive = False
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    return s

def world(strength=1.1, rot=0.0, ambient=None, ambient_mix=0.0):
    w = bpy.data.worlds.new("W")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(f"{DATAFILES}/studiolights/world/studio.exr")
    mp = nt.nodes.new("ShaderNodeMapping")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp.inputs["Rotation"].default_value = (0, 0, rot)
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nt.links.new(mp.outputs[0], env.inputs["Vector"])
    bg.inputs["Strength"].default_value = strength
    if ambient:
        # blend the studio HDRI with a bright, cool ambient so clear glass reads light on any background
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["Factor"].default_value = ambient_mix
        mix.inputs["B"].default_value = (*ambient, 1)
        nt.links.new(env.outputs["Color"], mix.inputs["A"])
        nt.links.new(mix.outputs["Result"], bg.inputs["Color"])
    else:
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs[0], out.inputs["Surface"])

def area(name, loc, target=(0, 0, 0), size=3.0, power=500, color=(1, 1, 1)):
    L = bpy.data.lights.new(name, "AREA")
    L.size, L.energy, L.color = size, power, color
    o = bpy.data.objects.new(name, L)
    o.location = loc
    bpy.context.scene.collection.objects.link(o)
    d = Vector(target) - Vector(loc)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o

def camera(loc, target=(0, 0, 0), lens=60):
    c = bpy.data.cameras.new("Cam")
    c.lens = lens
    o = bpy.data.objects.new("Cam", c)
    o.location = loc
    d = Vector(target) - Vector(loc)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o

def studio_lights(scale=1.0):
    area("Key", (-3.5 * scale, -4 * scale, 5 * scale), size=4 * scale, power=650 * scale * scale, color=(0.95, 0.97, 1))
    area("Rim", (4.5 * scale, 3 * scale, 2.5 * scale), size=2.5 * scale, power=520 * scale * scale, color=(0.62, 0.78, 1))
    area("Fill", (3 * scale, -5 * scale, 1 * scale), size=5 * scale, power=160 * scale * scale, color=(0.85, 0.9, 1))
    area("Top", (0, 0, 6 * scale), size=3 * scale, power=220 * scale * scale)

# ---------------------------------------------------------------- materials
def mat_crystal(name="Crystal", tint=(0.30, 0.56, 0.96), density=0.85, rough=0.015):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (0.92, 0.96, 1.0, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["IOR"].default_value = 1.5
    b.inputs["Transmission Weight"].default_value = 1.0
    b.inputs["Coat Weight"].default_value = 0.25
    if "Dispersion" in b.inputs:
        b.inputs["Dispersion"].default_value = 0.12
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    a = nt.nodes.new("ShaderNodeVolumeAbsorption")
    a.inputs["Color"].default_value = (*tint, 1)
    a.inputs["Density"].default_value = density
    nt.links.new(a.outputs[0], out.inputs["Volume"])
    return m

def mat_navy():
    return mat_crystal("Navy", tint=(0.06, 0.24, 0.72), density=1.7, rough=0.02)

def mat_frost():
    return mat_crystal("Frost", tint=(0.75, 0.86, 1.0), density=0.25, rough=0.22)

def mat_metal():
    m = bpy.data.materials.new("Metal")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.78, 0.86, 0.98, 1)
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = 0.12
    return m

# ---------------------------------------------------------------- geometry helpers
def finish(o, mat, bevel=0.03, segs=4, smooth=True):
    if bevel:
        mod = o.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = segs
        mod.limit_method = "ANGLE"
        mod.harden_normals = False
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
        o.modifiers.new("WN", "WEIGHTED_NORMAL").keep_sharp = True
    o.data.materials.clear()
    o.data.materials.append(mat)
    return o

def box(size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return finish(o, mat, bevel)

def cyl(r, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.03, verts=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    return finish(bpy.context.active_object, mat, bevel)

def sphere(r, loc=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=96, ring_count=48)
    return finish(bpy.context.active_object, mat, bevel=0)

def torus(R, r, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot,
                                     major_segments=128, minor_segments=32)
    return finish(bpy.context.active_object, mat, bevel=0)

def prism(poly, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.03):
    """Extrude a 2D polygon (list of (x, y)) along local Z."""
    me = bpy.data.meshes.new("prism")
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, -depth / 2)) for x, y in poly]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.z += depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("prism", me)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    return finish(o, mat, bevel)

def arc_poly(cx, cy, r, a0, a1, n=96):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

def crescent_poly(r1=24.0, d=10.0, open_deg=55.0, centre_angle=35.0, cy=37.0, n=160):
    """Same construction as the vector logo (y up here)."""
    c = math.cos(math.radians(open_deg))
    r2 = math.sqrt(r1 * r1 + d * d - 2 * r1 * d * c)
    ox, oy = d * math.cos(math.radians(centre_angle)), d * math.sin(math.radians(centre_angle))
    # tips on circle 1 at centre_angle +- open_deg
    t0, t1 = centre_angle + open_deg, centre_angle - open_deg + 360
    outer = arc_poly(50, cy, r1, t0, t1, n)                   # long way round
    # inner arc: angles on circle 2 for the tips
    def ang2(p):
        return math.degrees(math.atan2(p[1] - (cy + oy), p[0] - (50 + ox)))
    a_end, a_start = ang2(outer[-1]) % 360, ang2(outer[0]) % 360
    if a_start > a_end:
        a_start -= 360
    inner = arc_poly(50 + ox, cy + oy, r2, a_end, a_start, n)  # back along the inner circle, inside the outer one
    pts = outer + inner[1:-1]
    # SVG y-down -> y-up, centre on origin, scale to ~2 units tall
    return [((x - 50) / 30.0, -(y - 61) / 30.0) for x, y in pts]

def join(objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    return bpy.context.active_object

# ---------------------------------------------------------------- models (all ~2 units, centred)
def m_crescent(M, mats=("crystal", "crystal")):
    poly = crescent_poly()
    a = prism(poly, 0.42, mat=M[mats[0]], bevel=0.035)
    b = prism(poly, 0.42, rot=(0, 0, math.pi), mat=M[mats[1]], bevel=0.035)
    return [a, b]

def m_globe(M):
    s = sphere(0.78, mat=M["crystal"])
    r1 = torus(1.12, 0.035, rot=(math.radians(72), 0, math.radians(-20)), mat=M["metal"])
    n = sphere(0.1, loc=(1.05, -0.2, 0.36), mat=M["navy"])
    return [s, r1, n]

def m_inbox(M):
    tray = box((1.9, 1.4, 0.34), (0, 0, -0.35), mat=M["crystal"], bevel=0.08)
    sheet = box((1.3, 0.95, 0.05), (0.05, 0.05, 0.02), rot=(0, 0, math.radians(-6)), mat=M["frost"], bevel=0.02)
    sheet2 = box((1.3, 0.95, 0.05), (-0.05, 0.1, 0.12), rot=(0, 0, math.radians(5)), mat=M["navy"], bevel=0.02)
    return [tray, sheet, sheet2]

def m_document(M, pen=False):
    s = box((1.25, 0.1, 1.65), (0, 0, 0), mat=M["crystal"], bevel=0.04)
    lines = [box((0.8 - 0.25 * (i == 3), 0.03, 0.06), (-0.12 + 0.12 * (i == 3), -0.06, 0.45 - i * 0.28), mat=M["navy"], bevel=0.01) for i in range(4)]
    out = [s] + lines
    if pen:
        out.append(cyl(0.07, 1.6, (0.55, -0.25, -0.05), rot=(0, math.radians(38), 0), mat=M["navy"], bevel=0.02, verts=48))
    return out

def m_stack(M):
    return [box((1.25, 0.08, 1.6), (i * 0.16 - 0.16, i * 0.28, i * 0.14 - 0.14), mat=M["crystal"] if i != 2 else M["frost"], bevel=0.035) for i in range(3)]

def m_plane(M):
    # paper plane seen from the front-left: two wings meeting along a folded keel
    up = (math.radians(90), 0, 0)
    a = prism([(1.05, 0.8), (-1.05, 0.02), (-0.12, -0.18)], 0.07, loc=(0, 0.05, 0), rot=up, mat=M["crystal"], bevel=0.02)
    b = prism([(1.05, 0.8), (-0.12, -0.18), (-0.5, -0.9)], 0.07, loc=(0, -0.05, 0), rot=(math.radians(90), math.radians(-8), 0), mat=M["navy"], bevel=0.02)
    return [a, b]

def m_archive(M):
    body = box((1.8, 1.2, 1.0), (0, 0, -0.25), mat=M["crystal"], bevel=0.07)
    lid = box((1.95, 1.3, 0.28), (0, 0, 0.42), mat=M["navy"], bevel=0.06)
    handle = box((0.5, 0.06, 0.1), (0, -0.62, -0.05), mat=M["metal"], bevel=0.02)
    return [body, lid, handle]

def m_containers(M, ridge="frost"):
    out = []
    spots = [(-0.5, 0, -0.35, "crystal"), (0.5, 0, -0.35, "navy"), (0, 0, 0.3, "crystal")]
    for x, y, z, m in spots:
        c = box((0.95, 1.7, 0.6), (x, y, z), mat=M[m], bevel=0.04)
        out.append(c)
        for k in range(5):  # corrugation ridges
            out.append(box((0.97, 0.05, 0.5), (x, y - 0.6 + k * 0.3, z), mat=M[ridge], bevel=0.012))
    return out

def m_seal(M):
    base = cyl(0.95, 0.22, (0, 0, -0.55), mat=M["crystal"], bevel=0.06)
    stem = cyl(0.26, 0.9, (0, 0, 0.0), mat=M["navy"], bevel=0.04)
    knob = sphere(0.38, (0, 0, 0.62), mat=M["crystal"])
    ring = torus(0.72, 0.03, (0, 0, -0.43), mat=M["metal"])
    return [base, stem, knob, ring]

def m_network(M):
    pts = [(-0.8, 0, -0.45), (0.85, 0.1, -0.35), (0, -0.1, 0.8)]
    nodes = [sphere(0.34 if i == 2 else 0.28, p, mat=M["crystal"] if i != 1 else M["navy"]) for i, p in enumerate(pts)]
    rods = []
    for i in range(3):
        a, b = Vector(pts[i]), Vector(pts[(i + 1) % 3])
        mid, d = (a + b) / 2, (b - a)
        o = cyl(0.045, d.length, tuple(mid), mat=M["metal"], bevel=0, verts=32)
        o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        rods.append(o)
    return nodes + rods

def m_pillars(M):
    base = box((2.0, 1.1, 0.18), (0, 0, -0.85), mat=M["navy"], bevel=0.04)
    roof = prism([(-1.05, 0), (1.05, 0), (0, 0.5)], 1.1, (0, 0, 0.72), rot=(math.radians(90), 0, 0), mat=M["crystal"], bevel=0.03)
    cols = [cyl(0.14, 1.25, (x, 0, -0.1), mat=M["crystal"], bevel=0.02, verts=48) for x in (-0.7, -0.23, 0.23, 0.7)]
    return [base, roof] + cols

def m_coins(M):
    out = []
    for i in range(4):
        out.append(cyl(0.8, 0.2, (0.06 * (i % 2), 0, -0.6 + i * 0.23), mat=M["crystal"] if i % 2 == 0 else M["navy"], bevel=0.05))
    out.append(cyl(0.8, 0.2, (0.95, -0.4, -0.72), rot=(0, 0, 0), mat=M["frost"], bevel=0.05))
    return out

def m_link(M):
    a = torus(0.62, 0.17, (-0.38, 0, 0), rot=(math.radians(90), 0, 0), mat=M["crystal"])
    b = torus(0.62, 0.17, (0.38, 0, 0), rot=(0, 0, 0), mat=M["navy"])
    return [a, b]

def m_shield(M):
    pts = [(-0.85, 0.85), (0, 1.1), (0.85, 0.85), (0.8, -0.1)] + [
        (0.8 * math.cos(math.radians(a)), -0.1 + 1.1 * math.sin(math.radians(a))) for a in range(-10, -171, -10)] + [(-0.8, -0.1)]
    sh = prism(pts, 0.36, rot=(math.radians(90), 0, 0), mat=M["crystal"], bevel=0.05)
    check = prism([(-0.42, 0.05), (-0.12, -0.25), (0.45, 0.4), (0.33, 0.52), (-0.12, 0.0), (-0.3, 0.17)], 0.16,
                  loc=(0, -0.24, 0.05), rot=(math.radians(90), 0, 0), mat=M["navy"], bevel=0.02)
    return [sh, check]

def m_bars(M):
    base = box((2.0, 1.0, 0.1), (0, 0, -0.9), mat=M["navy"], bevel=0.03)
    bars = [box((0.42, 0.42, h), (x, 0, -0.85 + h / 2), mat=M["crystal"] if i != 2 else M["navy"], bevel=0.05)
            for i, (x, h) in enumerate([(-0.62, 0.7), (0, 1.15), (0.62, 1.6)])]
    return [base] + bars

def m_hourglass(M):
    top = cyl(0.8, 0.12, (0, 0, 1.0), mat=M["navy"], bevel=0.04)
    bot = cyl(0.8, 0.12, (0, 0, -1.0), mat=M["navy"], bevel=0.04)
    bpy.ops.mesh.primitive_cone_add(radius1=0.62, radius2=0.06, depth=0.92, location=(0, 0, 0.47), vertices=96)
    g1 = finish(bpy.context.active_object, M["crystal"], 0.02)
    bpy.ops.mesh.primitive_cone_add(radius1=0.06, radius2=0.62, depth=0.92, location=(0, 0, -0.47), vertices=96)
    g2 = finish(bpy.context.active_object, M["crystal"], 0.02)
    bpy.ops.mesh.primitive_cone_add(radius1=0.5, radius2=0.02, depth=0.4, location=(0, 0, -0.73), vertices=96)
    sand = finish(bpy.context.active_object, M["navy"], 0)
    rods = [cyl(0.035, 1.9, (0.72 * math.cos(a), 0.72 * math.sin(a), 0), mat=M["metal"], bevel=0, verts=24)
            for a in (math.radians(30), math.radians(150), math.radians(270))]
    return [top, bot, g1, g2, sand] + rods

def m_layers(M):
    return [box((1.8, 1.8, 0.16), (0, 0, -0.5 + i * 0.42), rot=(0, 0, math.radians(45)),
                mat=[M["navy"], M["crystal"], M["frost"]][i], bevel=0.05) for i in range(3)]

def m_server(M):
    out = []
    for i in range(3):
        out.append(box((1.8, 1.1, 0.42), (0, 0, -0.5 + i * 0.5), mat=M["crystal"] if i != 1 else M["navy"], bevel=0.05))
        out.append(sphere(0.06, (0.65, -0.56, -0.5 + i * 0.5), mat=M["metal"]))
    return out

def m_compass(M):
    base = cyl(1.0, 0.18, mat=M["crystal"], bevel=0.05)
    ring = torus(0.98, 0.05, (0, 0, 0.1), mat=M["metal"])
    n = prism([(0, 0.8), (0.16, 0), (-0.16, 0)], 0.1, (0, 0, 0.16), mat=M["navy"], bevel=0.01)
    s = prism([(0, -0.8), (0.16, 0), (-0.16, 0)], 0.1, (0, 0, 0.16), mat=M["frost"], bevel=0.01)
    for o in (base, ring, n, s):
        o.rotation_euler.x += math.radians(70)
    return [base, ring, n, s]

ICONS = {
    "overview": m_globe, "inbox": m_inbox, "drafts": lambda M: m_document(M, pen=True),
    "sent": m_plane, "archive": m_archive, "ebl": m_containers, "filings": m_seal,
    "contacts": m_network, "company": m_pillars, "billing": m_coins, "api": m_link,
    "verify": m_shield, "stats": m_bars, "queue": m_hourglass, "documents": m_stack,
    "tenants": m_layers, "health": m_server, "compass": m_compass, "document": m_document,
}

def materials():
    return {"crystal": mat_crystal(), "navy": mat_navy(), "frost": mat_frost(), "metal": mat_metal()}

# ---------------------------------------------------------------- renders
def normalise(root, objs, extent=2.35):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    size = max(hi - lo)
    k = extent / size
    root.scale = (k, k, k)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    mid = Vector(((min(p.x for p in pts) + max(p.x for p in pts)) / 2,
                  (min(p.y for p in pts) + max(p.y for p in pts)) / 2,
                  (min(p.z for p in pts) + max(p.z for p in pts)) / 2))
    root.location -= mid

def render_icon(name):
    s = reset()
    world(1.2, rot=0.6, ambient=(0.74, 0.84, 1.0), ambient_mix=0.5)
    M = materials()
    objs = ICONS[name](M)
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in objs:
        o.parent = root
    root.rotation_euler = (math.radians(12), 0, math.radians(-28))
    normalise(root, objs)
    studio_lights(1.0)
    camera((0, -7.6, 3.2), (0, 0, 0), lens=88)
    s.render.film_transparent = True
    s.cycles.samples = SAMPLES
    s.render.resolution_x = s.render.resolution_y = SIZE
    s.render.filepath = f"{OUTDIR}/icon-{name}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

def backdrop(theme):
    """Gradient backdrop plane behind the hero, like the reference slides."""
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 9, 0), rotation=(math.radians(90), 0, 0))
    p = bpy.context.active_object
    m = bpy.data.materials.new("BG")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sub = nt.nodes.new("ShaderNodeVectorMath")
    sub.operation = "DISTANCE"
    sub.inputs[1].default_value = (4.5, 5.5, 0)   # glow up and to the right
    div = nt.nodes.new("ShaderNodeMath")
    div.operation = "DIVIDE"
    div.inputs[1].default_value = 13.0
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    inv.use_clamp = True
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    if theme == "dark":
        cols = [(0.0, (0.003, 0.008, 0.02)), (0.55, (0.03, 0.09, 0.2)), (1.0, (0.2, 0.42, 0.78))]
    else:
        cols = [(0.0, (0.45, 0.6, 0.82)), (0.6, (0.78, 0.86, 0.96)), (1.0, (0.97, 0.98, 1.0))]
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = cols[0][0], (*cols[0][1], 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = cols[2][0], (*cols[2][1], 1)
    e = ramp.color_ramp.elements.new(cols[1][0])
    e.color = (*cols[1][1], 1)
    nt.links.new(tc.outputs["Object"], sub.inputs[0])
    nt.links.new(sub.outputs["Value"], div.inputs[0])
    nt.links.new(div.outputs[0], inv.inputs[1])
    nt.links.new(inv.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    p.data.materials.append(m)

def render_hero(theme="dark", w=1400, h=1600, name=None):
    s = reset()
    world(1.0, rot=0.9)
    M = materials()
    objs = m_crescent(M, ("navy", "crystal") if theme == "light" else ("crystal", "crystal"))
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in objs:
        o.parent = root
    root.scale = (1.55, 1.55, 1.55)
    root.rotation_euler = (math.radians(78), math.radians(-14), math.radians(-24))
    root.location = (0.35, 0, -0.1)
    backdrop(theme)
    studio_lights(1.4)
    camera((0, -12, 0.4), (0.2, 0, 0), lens=58)
    s.render.film_transparent = False
    s.cycles.samples = max(SAMPLES, 160)
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.filepath = f"{OUTDIR}/{name or 'hero-' + theme}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

def render_logo3d():
    """Transparent 3D crescent-S, front-on, for UI use."""
    s = reset()
    world(1.2, rot=0.4)
    M = materials()
    objs = m_crescent(M)
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in objs:
        o.parent = root
    root.rotation_euler = (math.radians(90), math.radians(-6), math.radians(-12))
    studio_lights(1.0)
    camera((0, -8.5, 0.6), (0, 0, 0), lens=70)
    s.render.film_transparent = True
    s.cycles.samples = SAMPLES
    s.render.resolution_x = s.render.resolution_y = SIZE
    s.render.filepath = f"{OUTDIR}/logo-3d.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

if WHAT in ("all", "icons"):
    for n in ICONS:
        render_icon(n)
if WHAT in ("all", "hero"):
    render_hero("dark")
    render_logo3d()
if WHAT in ICONS:
    render_icon(WHAT)
if WHAT == "logo3d":
    render_logo3d()
if WHAT == "hero-dark":
    render_hero("dark", SIZE, int(SIZE * 1.14))
if WHAT == "hero-light":
    render_hero("light", SIZE, int(SIZE * 1.14))

# ---------------------------------------------------------------- satin mark (classy, enamel-like, matches the vector gradient)
def mat_satin(ref, stops, metallic=0.45, rough=0.3):
    """Lacquered satin with a diagonal gradient measured in the shared root's space, so both crescents
    carry one continuous gradient like the vector mark (top-left light -> bottom-right deep)."""
    m = bpy.data.materials.new("Satin")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 0.7
    b.inputs["Coat Roughness"].default_value = 0.04
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.object = ref
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = (0.2, -0.38, 0.0)
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    add.inputs[1].default_value = 0.5
    add.use_clamp = True
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.0, (*stops[0], 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 1.0, (*stops[1], 1)
    nt.links.new(tc.outputs["Object"], dot.inputs[0])
    nt.links.new(dot.outputs["Value"], add.inputs[0])
    nt.links.new(add.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    return m

def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

def render_logo_satin(tone="navy"):
    s = reset()
    world(0.9, rot=0.5, ambient=(0.86, 0.92, 1.0), ambient_mix=0.15)
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    stops = (srgb("#3f76bd"), srgb("#081d3c")) if tone == "navy" else (srgb("#eef4fc"), srgb("#7aa3d6"))
    M = {"satin": mat_satin(root, stops, metallic=0.55, rough=0.22)}
    poly = crescent_poly()
    a = prism(poly, 0.3, mat=M["satin"], bevel=0.055)
    b = prism(poly, 0.3, rot=(0, 0, math.pi), mat=M["satin"], bevel=0.055)
    for o in (a, b):
        o.modifiers["Bevel"].segments = 8
        o.parent = root
    root.rotation_euler = (math.radians(90), math.radians(-4), math.radians(-24))
    studio_lights(1.0)
    camera((0, -8.5, 0.5), (0, 0, 0), lens=72)
    s.render.film_transparent = True
    s.cycles.samples = SAMPLES
    s.render.resolution_x = s.render.resolution_y = SIZE
    s.render.filepath = f"{OUTDIR}/logo-satin-{tone}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

if WHAT == "logo-satin":
    render_logo_satin("navy")
    render_logo_satin("ice")

# ---------------------------------------------------------------- glass mark, locked to the vector silhouette
def lin(h):
    return srgb(h)

def mat_glass_mark(stops, density=18.0, thick=0.34):
    """Clear glass; the colour lives in the volume, so thin edges and tips glow lighter and the body deepens
    like real crystal. The absorption gradient uses each crescent's own space, matching the SVG's
    objectBoundingBox gradient (x1 .15 y1 0 -> x2 .85 y2 1). Absorption is solved so the full-thickness
    body transmits exactly the brand stops."""
    m = bpy.data.materials.new("GlassMark")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (0.97, 0.985, 1.0, 1)
    b.inputs["Roughness"].default_value = 0.0
    b.inputs["IOR"].default_value = 1.5
    b.inputs["Transmission Weight"].default_value = 1.0
    if "Dispersion" in b.inputs:
        b.inputs["Dispersion"].default_value = 0.15
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    tc = nt.nodes.new("ShaderNodeTexCoord")
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = (0.2936, -0.4195, 0.0)
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    add.inputs[1].default_value = 0.8355
    add.use_clamp = True
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cols = [tuple(max(0.0, 1 + math.log(max(c, 1e-4)) / (density * thick)) for c in st) for st in stops]
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.0, (*cols[0], 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 1.0, (*cols[1], 1)
    nt.links.new(tc.outputs["Object"], dot.inputs[0])
    nt.links.new(dot.outputs["Value"], add.inputs[0])
    nt.links.new(add.outputs[0], ramp.inputs["Fac"])
    a = nt.nodes.new("ShaderNodeVolumeAbsorption")
    a.inputs["Density"].default_value = density
    nt.links.new(ramp.outputs["Color"], a.inputs["Color"])
    nt.links.new(a.outputs[0], out.inputs["Volume"])
    return m

def crescent_arcs(n=240, r1=24.0, d=10.0, open_deg=55.0, centre_angle=35.0, cy=37.0):
    """Outer and inner arcs of the vector crescent, both running tip0 -> tip1 (y up, centred on the S)."""
    c = math.cos(math.radians(open_deg))
    r2 = math.sqrt(r1 * r1 + d * d - 2 * r1 * d * c)
    ox, oy = d * math.cos(math.radians(centre_angle)), d * math.sin(math.radians(centre_angle))
    t0, t1 = centre_angle + open_deg, centre_angle - open_deg + 360
    outer = arc_poly(50, cy, r1, t0, t1, n)
    ang2 = lambda p: math.degrees(math.atan2(p[1] - (cy + oy), p[0] - (50 + ox)))
    a0, a1 = ang2(outer[0]) % 360, ang2(outer[-1]) % 360
    if a0 > a1:
        a0 -= 360
    inner = arc_poly(50 + ox, cy + oy, r2, a0, a1, n)
    k = lambda p: ((p[0] - 50) / 30.0, -(p[1] - 61) / 30.0)
    return [k(p) for p in outer], [k(p) for p in inner]

def lens_crescent(mat, depth=0.36, rim=0.075, m=48, rot=0.0):
    """Solid glass crescent: exact vector outline, flat faces, quarter-round glass edges, tips taper to a point."""
    outer, inner = crescent_arcs()
    bm = bmesh.new()
    half = depth / 2
    rows = []
    for i, (po, pi) in enumerate(zip(outer, inner)):
        seg = math.dist(po, pi)
        front, back = [], []
        for j in range(m + 1):
            u = 0.5 - 0.5 * math.cos(math.pi * j / m)
            x, y = po[0] + (pi[0] - po[0]) * u, po[1] + (pi[1] - po[1]) * u
            dist = min(u, 1 - u) * seg
            q = min(dist / rim, 1.0)
            z = half * math.sqrt(max(0.0, 1 - (1 - q) ** 2))
            front.append(bm.verts.new((x, y, z)))
            back.append(front[-1] if j in (0, m) else bm.verts.new((x, y, -z)))
        rows.append((front, back))
    for i in range(len(rows) - 1):
        (f0, b0), (f1, b1) = rows[i], rows[i + 1]
        for j in range(m):
            for q in ([f0[j], f1[j], f1[j + 1], f0[j + 1]], [b0[j + 1], b1[j + 1], b1[j], b0[j]]):
                if len({v.index if v.index >= 0 else id(v) for v in q}) == 4:
                    try:
                        bm.faces.new(q)
                    except ValueError:
                        pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("lens")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("lens", me)
    bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = (0, 0, rot)
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    return o

def see_through_backdrop(top, bottom):
    """Ice gradient plane behind the mark. Hidden from camera rays, visible through the glass, so the glass
    refracts the same ice the UI sits on while the PNG keeps a transparent background."""
    bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 3, 0), rotation=(math.radians(90), 0, 0))
    p = bpy.context.active_object
    p.visible_camera = False
    m = bpy.data.materials.new("Backdrop")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 1.0
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.2, (*bottom, 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.8, (*top, 1)
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Y"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    p.data.materials.append(m)

def strip(name, loc, target, length=6, width=0.12, power=900, color=(1, 1, 1)):
    L = bpy.data.lights.new(name, "AREA")
    L.shape, L.size, L.size_y, L.energy, L.color = "RECTANGLE", width, length, power, color
    o = bpy.data.objects.new(name, L)
    o.location = loc
    bpy.context.scene.collection.objects.link(o)
    d = Vector(target) - Vector(loc)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o

def sheen_plane(strength=6.0):
    """A diagonal light band behind the camera. The flat glass face mirrors it as one clean sheen that runs
    across both crescents (hidden from camera rays, so it only appears in the reflection)."""
    bpy.ops.mesh.primitive_plane_add(size=14, location=(0, -10, 0), rotation=(math.radians(90), 0, 0))
    p = bpy.context.active_object
    p.visible_camera = False
    p.visible_shadow = False
    m = bpy.data.materials.new("Sheen")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = strength
    tc = nt.nodes.new("ShaderNodeTexCoord")
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = (0.8, 0.6, 0.0)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.52, (0, 0, 0, 1)
    els[1].position, els[1].color = 0.62, (1, 1, 1, 1)
    e = els.new(0.70); e.color = (0, 0, 0, 1)
    e = els.new(0.76); e.color = (0.25, 0.25, 0.25, 1)
    e = els.new(0.80); e.color = (0, 0, 0, 1)
    nt.links.new(tc.outputs["Generated"], dot.inputs[0])
    nt.links.new(dot.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    p.data.materials.append(m)

def render_logo_glass(tone="light", w=600, rim=1.0):
    """Front-on orthographic render framed exactly like the SVG viewBox (100 x 122): the PNG replaces the
    vector mark one-for-one, same silhouette, same gradient placement."""
    s = reset()
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    world(0.9, rot=0.7, ambient=(0.9, 0.94, 1.0), ambient_mix=0.08)
    stops = (lin("#3c6fb0"), lin("#0e2a4f")) if tone == "light" else (lin("#dbe8f8"), lin("#6e98cf"))
    M = mat_glass_mark(stops)
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in (lens_crescent(M), lens_crescent(M, rot=math.pi)):
        o.parent = root
    root.rotation_euler = (math.radians(90), 0, 0)
    see_through_backdrop(lin("#f6f9fd"), lin("#cfdff2"))
    sheen_plane()
    # crisp edge light: key from top-left, cool rim from bottom-right, two thin strips for clean highlights
    area("Key", (-4, -6, 5), size=3, power=900 * rim, color=(1, 1, 1))
    area("Rim", (5, -3, -4), size=2, power=700 * rim, color=(0.7, 0.82, 1))
    strip("StripA", (-2.5, -7, 1.5), (0, 0, 0), power=500 * rim)
    strip("StripB", (3, -7, 2.5), (0, 0, 0), power=300 * rim, color=(0.8, 0.88, 1))
    c = camera((0, -20, 0), (0, 0, 0))
    c.data.type = "ORTHO"
    c.data.ortho_scale = 122 / 30.0
    s.render.film_transparent = True
    s.cycles.samples = SAMPLES
    s.render.resolution_x, s.render.resolution_y = w, int(w * 1.22)
    s.render.filepath = f"{OUTDIR}/logo-glass-{tone}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

if WHAT == "logo-glass":
    render_logo_glass("light", SIZE)

# ---------------------------------------------------------------- 3D glass mark (product shot)
def flag(name, loc, size=(3, 8), rot=(0, 0, 0)):
    """Black card outside the frame: glass refracts it into dark edge lines, the way glass is shot on white."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    p = bpy.context.active_object
    p.name = name
    p.scale = (size[0], size[1], 1)
    p.visible_camera = False
    p.visible_shadow = False
    p.visible_diffuse = False
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.004, 0.008, 0.02, 1)
    bsdf.inputs["Roughness"].default_value = 0.6
    p.data.materials.append(m)
    return p

def mat_clear_glass(tint=(0.36, 0.6, 0.96), density=1.9):
    m = bpy.data.materials.new("ClearGlass")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (1, 1, 1, 1)
    b.inputs["Roughness"].default_value = 0.0
    b.inputs["IOR"].default_value = 1.52
    b.inputs["Transmission Weight"].default_value = 1.0
    if "Dispersion" in b.inputs:
        b.inputs["Dispersion"].default_value = 0.22
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    a = nt.nodes.new("ShaderNodeVolumeAbsorption")
    a.inputs["Color"].default_value = (*tint, 1)
    a.inputs["Density"].default_value = density
    nt.links.new(a.outputs[0], out.inputs["Volume"])
    return m

def render_glass3d(w=900, name="logo-glass", yaw=-18, pitch=6, tint=(0.32, 0.56, 0.95), density=2.8, floor=True):
    s = reset()
    s.cycles.max_bounces = 24
    s.cycles.transmission_bounces = 24
    world(0.55, rot=1.1)
    M = mat_clear_glass(tint, density)
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in (lens_crescent(M, depth=0.52, rim=0.055), lens_crescent(M, depth=0.52, rim=0.055, rot=math.pi)):
        o.parent = root
    root.rotation_euler = (math.radians(90), 0, math.radians(yaw))
    # the S stands on a shadow-catcher floor
    if floor:
        bpy.ops.mesh.primitive_plane_add(size=7, location=(0, 0.6, -1.62))
        bpy.context.active_object.is_shadow_catcher = True
    # bright ice backdrop seen only through the glass
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 8, 2), rotation=(math.radians(90), 0, 0))
    bd = bpy.context.active_object
    bd.visible_camera = False
    bd.visible_shadow = False
    bd.visible_diffuse = False
    bm = bpy.data.materials.new("BD")
    bm.use_nodes = True
    nt = bm.node_tree
    nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*lin("#eef4fb"), 1)
    em.inputs["Strength"].default_value = 1.0
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], o.inputs["Surface"])
    bd.data.materials.append(bm)
    # black cards left and right give the glass its defining dark edges
    flag("FlagL", (-4.2, 1.5, 0.5), (2.2, 9), (0, math.radians(90), math.radians(-20)))
    flag("FlagR", (4.2, 1.5, 0.5), (2.2, 9), (0, math.radians(90), math.radians(20)))
    flag("FlagTop", (0, 1, 5.5), (6, 3), (0, 0, 0))
    # soft key from above-left, cool rim strips behind for bright edge lines
    key = area("Key", (-3.5, -4.5, 5.5), size=4, power=650)
    key.data.use_shadow = False
    area("Soft", (0.3, 0.6, 6.5), size=6, power=420)
    strip("RimL", (-2.2, 4, 1.2), (0, 0, 0), length=5, width=0.25, power=900, color=(0.85, 0.92, 1))
    strip("RimR", (2.6, 4, 0.6), (0, 0, 0), length=5, width=0.25, power=700, color=(0.75, 0.85, 1))
    area("Fill", (3.5, -6, 1.0), size=5, power=180, color=(0.9, 0.94, 1))
    cam = camera((0, -11.5, -0.4 + 11.5 * math.tan(math.radians(pitch))), (0, 0, -0.1), lens=92)
    s.render.film_transparent = True
    s.cycles.samples = SAMPLES
    s.render.resolution_x, s.render.resolution_y = w, int(w * 1.22)
    s.render.filepath = f"{OUTDIR}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

if WHAT == "glass3d":
    render_glass3d(SIZE)
    render_glass3d(max(256, SIZE // 2), name="logo-glass-mark", floor=False)

# ---------------------------------------------------------------- hero: glass S rising from a digital sea
def mat_sea(dots=True, base="#0b2a5c", rough=0.1, scale=2.2, radius=0.04, strength=3.5, centre=(2.1, -3.2), reach=11.0):
    """Glossy navy water. A faint grid of light points rides the surface like a digital nautical chart,
    fading out with distance from the mark."""
    m = bpy.data.materials.new("Sea")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (*lin(base), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 0.5
    b.inputs["Coat Roughness"].default_value = 0.02
    b.inputs["Specular IOR Level"].default_value = 0.7
    if dots:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (scale, scale, 1)
        fr = nt.nodes.new("ShaderNodeVectorMath"); fr.operation = "FRACTION"
        sb = nt.nodes.new("ShaderNodeVectorMath"); sb.operation = "SUBTRACT"; sb.inputs[1].default_value = (0.5, 0.5, 0)
        mul = nt.nodes.new("ShaderNodeVectorMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = (1, 1, 0)
        ln = nt.nodes.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"
        dot = nt.nodes.new("ShaderNodeMath"); dot.operation = "LESS_THAN"; dot.inputs[1].default_value = radius
        # fade: strongest near the mark, gone by the horizon
        dist = nt.nodes.new("ShaderNodeVectorMath"); dist.operation = "DISTANCE"; dist.inputs[1].default_value = (*centre, 0)
        fade = nt.nodes.new("ShaderNodeMapRange")
        fade.inputs["From Min"].default_value = 1.0
        fade.inputs["From Max"].default_value = reach
        fade.inputs["To Min"].default_value = 1.0
        fade.inputs["To Max"].default_value = 0.0
        k = nt.nodes.new("ShaderNodeMath"); k.operation = "MULTIPLY"
        st = nt.nodes.new("ShaderNodeMath"); st.operation = "MULTIPLY"; st.inputs[1].default_value = strength
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs[0], fr.inputs[0])
        nt.links.new(fr.outputs[0], sb.inputs[0])
        nt.links.new(sb.outputs[0], mul.inputs[0])
        nt.links.new(mul.outputs[0], ln.inputs[0])
        nt.links.new(ln.outputs["Value"], dot.inputs[0])
        nt.links.new(tc.outputs["Object"], dist.inputs[0])
        nt.links.new(dist.outputs["Value"], fade.inputs["Value"])
        nt.links.new(dot.outputs[0], k.inputs[0])
        nt.links.new(fade.outputs[0], k.inputs[1])
        nt.links.new(k.outputs[0], st.inputs[0])
        b.inputs["Emission Color"].default_value = (*lin("#9dc4f2"), 1)
        nt.links.new(st.outputs[0], b.inputs["Emission Strength"])
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    return m

def sea_plane(z=-1.25, mat=None, y=14, spatial=60, res=18, alignment=0.6, direction=20.0, wave_scale=0.35):
    bpy.ops.mesh.primitive_plane_add(size=2, location=(0, y, z))
    o = bpy.context.active_object
    try:
        oc = o.modifiers.new("Ocean", "OCEAN")
        oc.geometry_mode = "GENERATE"
        oc.spatial_size = spatial
        oc.repeat_x = oc.repeat_y = 1
        oc.resolution = res
        oc.viewport_resolution = 6
        oc.wave_scale = wave_scale
        oc.choppiness = 0.9
        oc.wind_velocity = 7.0
        oc.wave_alignment = alignment
        oc.wave_direction = math.radians(direction)
        oc.time = 3.0
        oc.random_seed = 7
    except Exception as e:  # build without the ocean simulator: fall back to noise displacement
        print("OCEAN FALLBACK", e)
        o.scale = (12, 12, 1)
        bpy.ops.object.transform_apply(scale=True)
        sub = o.modifiers.new("Sub", "SUBSURF"); sub.subdivision_type = "SIMPLE"; sub.levels = sub.render_levels = 8
        tex = bpy.data.textures.new("Waves", "CLOUDS"); tex.noise_scale = 0.9
        d = o.modifiers.new("Disp", "DISPLACE"); d.texture = tex; d.strength = 0.12
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(mat)
    return o

def gradient_backdrop(stops, centre=(4.5, 3.5), radius=12.0, loc=(0, 40, 6)):
    bpy.ops.mesh.primitive_plane_add(size=160, location=loc, rotation=(math.radians(90), 0, 0))
    p = bpy.context.active_object
    m = bpy.data.materials.new("Backdrop")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    d = nt.nodes.new("ShaderNodeVectorMath"); d.operation = "DISTANCE"; d.inputs[1].default_value = (*centre, 0)
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = 0; mr.inputs["From Max"].default_value = radius
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], (*lin(stops[0][1]), 1)
    els[1].position, els[1].color = stops[-1][0], (*lin(stops[-1][1]), 1)
    for pos, col in stops[1:-1]:
        e = els.new(pos); e.color = (*lin(col), 1)
    nt.links.new(tc.outputs["Object"], d.inputs[0])
    nt.links.new(d.outputs["Value"], mr.inputs["Value"])
    nt.links.new(mr.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    p.data.materials.append(m)
    return p

def render_hero_sea(w=1920, h=1200, name="hero-sea"):
    s = reset()
    s.cycles.max_bounces = 24
    s.cycles.transmission_bounces = 24
    world(0.45, rot=1.1)
    glass = mat_clear_glass((0.30, 0.55, 0.95), 2.4)
    mark = bpy.data.collections.new("Mark")
    s.collection.children.link(mark)
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in (lens_crescent(glass, depth=0.56, rim=0.06), lens_crescent(glass, depth=0.56, rim=0.06, rot=math.pi)):
        o.parent = root
        s.collection.objects.unlink(o)
        mark.objects.link(o)
    root.location = (2.15, 0.9, 0.78)
    root.scale = (1.4, 1.4, 1.4)
    root.rotation_euler = (math.radians(90), math.radians(8), math.radians(-24))
    sea_plane(-1.35, mat_sea())
    # ice at the upper left where the headline sits, deepening to sea blue and navy at the lower right
    gradient_backdrop([(0.0, "#f4f8fd"), (0.3, "#d3e2f4"), (0.62, "#5d88c2"), (1.0, "#0c2b5a")], centre=(-16, 10), radius=44.0)
    # mark-only lights (light linking): they sculpt the glass but never streak across the water
    for L in (area("Key", (-4, -5, 6), size=5, power=1100),
              strip("RimL", (0.4, 4.5, 3.0), (2.15, 0.9, 0.5), length=6, width=0.3, power=1400, color=(0.85, 0.92, 1)),
              strip("RimR", (5.2, 3.2, 1.4), (2.15, 0.9, 0.5), length=6, width=0.3, power=1100, color=(0.62, 0.78, 1))):
        L.light_linking.receiver_collection = mark
        L.data.use_shadow = False
    area("Sky", (-2, 2, 9), size=14, power=900, color=(0.86, 0.92, 1))
    camera((0, -12.5, 2.0), (0.9, 0, 0.1), lens=40)
    s.render.film_transparent = False
    s.cycles.samples = SAMPLES
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.filepath = f"{OUTDIR}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

if WHAT == "hero-sea":
    render_hero_sea(SIZE, int(SIZE * 0.625))

# ================================================================ v2: neat glass mark, logo tile, SILA hero
# The film's lettering font comes from brand/'s own dependencies (the web app no longer ships a serif face).
FONT_DIR = next((d for d in (os.path.abspath(os.path.join(os.path.dirname(__file__), rel, "node_modules/@fontsource/cormorant-garamond/files"))
                             for rel in ("..", "../../web")) if os.path.isdir(d)),
                os.path.abspath(os.path.join(os.path.dirname(__file__), "../node_modules/@fontsource/cormorant-garamond/files")))

def neat_crescent(mat, depth=0.5, r=0.045, m=36, n=360, rot=0.0):
    """Precise glass crescent: the exact vector outline, flat faces, straight side walls and a small
    rounded edge. Nothing warps the silhouette, so the S reads as cleanly as the vector mark."""
    outer, inner = crescent_arcs(n)
    half, wall = depth / 2, depth / 2 - r
    bm = bmesh.new()
    F, B = [], []
    for po, pi in zip(outer, inner):
        seg = math.dist(po, pi)
        fr, bk = [], []
        for j in range(m + 1):
            u = 0.5 - 0.5 * math.cos(math.pi * j / m)
            x, y = po[0] + (pi[0] - po[0]) * u, po[1] + (pi[1] - po[1]) * u
            dist = min(min(u, 1 - u) * seg, r)
            z = wall + math.sqrt(max(0.0, r * r - (r - dist) ** 2))
            fr.append(bm.verts.new((x, y, z)))
            bk.append(bm.verts.new((x, y, -z)))
        F.append(fr)
        B.append(bk)
    def face(vs):
        if len(set(vs)) == len(vs):
            try:
                bm.faces.new(vs)
            except ValueError:
                pass
    for i in range(n):
        for j in range(m):
            face([F[i][j], F[i + 1][j], F[i + 1][j + 1], F[i][j + 1]])
            face([B[i][j + 1], B[i + 1][j + 1], B[i + 1][j], B[i][j]])
        face([F[i][0], B[i][0], B[i + 1][0], F[i + 1][0]])      # outer wall
        face([F[i][m], F[i + 1][m], B[i + 1][m], B[i][m]])      # inner wall
    # close the two tips
    face([F[0][j] for j in range(m + 1)][::1] and [F[0][0], F[0][m], B[0][m], B[0][0]])
    face([F[n][0], B[n][0], B[n][m], F[n][m]])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-7, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("neat")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("neat", me)
    bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = (0, 0, rot)
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    return o

def emissive_plane(size, loc, rot, stops, centre, radius, name="BG", camera_visible=True):
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc, rotation=rot)
    p = bpy.context.active_object
    p.name = name
    p.visible_camera = camera_visible
    p.visible_shadow = False
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    d = nt.nodes.new("ShaderNodeVectorMath"); d.operation = "DISTANCE"; d.inputs[1].default_value = (*centre, 0)
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Max"].default_value = radius
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = stops[0][0], (*lin(stops[0][1]), 1)
    els[1].position, els[1].color = stops[-1][0], (*lin(stops[-1][1]), 1)
    for pos, col in stops[1:-1]:
        e = els.new(pos); e.color = (*lin(col), 1)
    nt.links.new(tc.outputs["Object"], d.inputs[0])
    nt.links.new(d.outputs["Value"], mr.inputs["Value"])
    nt.links.new(mr.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    p.data.materials.append(m)
    return p

def render_logo_tile(w=1024, name="logo-glass-tile", yaw=-14):
    """The logo alone: one neat glass S on a navy-to-ice field."""
    s = reset()
    s.cycles.max_bounces = 24
    s.cycles.transmission_bounces = 24
    world(0.35, rot=1.1)
    glass = mat_clear_glass((0.40, 0.62, 0.97), 2.6)
    col = bpy.data.collections.new("Mark")
    s.collection.children.link(col)
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in (neat_crescent(glass), neat_crescent(glass, rot=math.pi)):
        o.parent = root
        s.collection.objects.unlink(o)
        col.objects.link(o)
    root.rotation_euler = (math.radians(90), 0, math.radians(yaw))
    # navy field with an icy glow at the upper right (the glass refracts it into its body)
    emissive_plane(24, (0, 3.2, 0), (math.radians(90), 0, 0),
                   [(0.0, "#dbe8f8"), (0.18, "#6e98cf"), (0.5, "#16335f"), (1.0, "#040c1a")], centre=(3.2, 3.4), radius=9.5)
    for L in (area("Key", (-3.5, -5, 5), size=4, power=520),
              strip("RimL", (-2.4, 2.4, 2.0), (0, 0, 0), length=5, width=0.2, power=700, color=(0.86, 0.93, 1)),
              strip("RimR", (2.6, 2.4, -1.2), (0, 0, 0), length=5, width=0.2, power=560, color=(0.66, 0.8, 1)),
              area("Front", (1.5, -7, 0.5), size=3, power=160, color=(0.85, 0.9, 1))):
        L.light_linking.receiver_collection = col
        L.data.use_shadow = False
    camera((0, -13, 0.25), (0, 0, 0), lens=110)
    s.render.film_transparent = False
    s.cycles.samples = SAMPLES
    s.render.resolution_x = s.render.resolution_y = w
    s.render.filepath = f"{OUTDIR}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

def glass_word(text, mat, size=1.5, spacing=1.55, weight=600, extrude=0.09, bevel=0.012):
    font = bpy.data.fonts.load(f"{FONT_DIR}/cormorant-garamond-latin-{weight}-normal.woff")
    cu = bpy.data.curves.new("Word", "FONT")
    cu.body = text
    cu.font = font
    cu.size = size
    cu.space_character = spacing
    cu.align_x = "CENTER"
    cu.extrude = extrude
    cu.bevel_depth = bevel
    cu.bevel_resolution = 4
    cu.resolution_u = 24
    o = bpy.data.objects.new("Word", cu)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.active_object
    for p in o.data.polygons:
        p.use_smooth = False
    return o

def render_hero_sila(w=1920, h=1080, name="hero-sila", size=1.75, x=-2.3):
    """Website hero: the full SILA wordmark in glass, standing on the digital sea (the liked framing)."""
    s = reset()
    s.cycles.max_bounces = 24
    s.cycles.transmission_bounces = 24
    world(0.45, rot=1.1)
    glass = mat_clear_glass((0.32, 0.56, 0.96), 2.6)
    col = bpy.data.collections.new("Mark")
    s.collection.children.link(col)
    word = glass_word("SILA", glass, size=size, spacing=1.45, extrude=0.16, bevel=0.016)
    s.collection.objects.unlink(word)
    col.objects.link(word)
    word.rotation_euler = (math.radians(90), 0, math.radians(-9))
    word.location = (x, 0.4, -1.27)
    sea_plane(-1.25, mat_sea(base="#0a2550", rough=0.06, scale=3.2, radius=0.055, strength=3.0, centre=(x + 1.2, -3.6), reach=9.0), y=4, spatial=24, res=14)
    gradient_backdrop([(0.0, "#f4f8fd"), (0.35, "#d6e4f5"), (0.7, "#6f97cc"), (1.0, "#123a72")], centre=(-6.5, 7.0), radius=17.0, loc=(0, 11, 2))
    key = area("Key", (-4, -5, 6), size=5, power=900)
    key.data.use_shadow = False
    strip("RimL", (x - 1.4, 4.5, 2.2), (x, 0.4, -0.4), length=5, width=0.3, power=1100, color=(0.85, 0.92, 1))
    strip("RimR", (x + 3.2, 3.2, 1.0), (x, 0.4, -0.4), length=5, width=0.3, power=900, color=(0.62, 0.78, 1))
    area("Fill", (5, -6, 0.8), size=6, power=220, color=(0.72, 0.84, 1))
    camera((0, -12.5, 0.55), (0.55, 0, -0.05), lens=46)
    s.render.film_transparent = False
    s.cycles.samples = SAMPLES
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.filepath = f"{OUTDIR}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

if WHAT == "logo-tile":
    render_logo_tile(SIZE)
if WHAT == "hero-sila":
    render_hero_sila(SIZE, int(SIZE * 0.5625))

# ================================================================ v3: formal cut-crystal mark
def cut_crescent(mat, depth=0.6, r=0.05, m=24, n=360, rot=0.0):
    """Cut-crystal crescent: exact vector outline, flat faces, straight walls, one flat 45-degree chamfer.
    The chamfer sits on its own vertex row so the facet lines are straight and crisp."""
    outer, inner = crescent_arcs(n)
    half, wall = depth / 2, depth / 2 - r
    bm = bmesh.new()
    F, B = [], []
    for po, pi in zip(outer, inner):
        seg = math.dist(po, pi)
        a = min(r / seg, 0.5) if seg > 1e-9 else 0.5
        us = [0.0] + [a + (1 - 2 * a) * k / (m - 2) for k in range(m - 1)] + [1.0]
        fr, bk = [], []
        for u in us:
            x, y = po[0] + (pi[0] - po[0]) * u, po[1] + (pi[1] - po[1]) * u
            z = wall + min(min(u, 1 - u) * seg, r)
            fr.append(bm.verts.new((x, y, z)))
            bk.append(bm.verts.new((x, y, -z)))
        F.append(fr)
        B.append(bk)
    def face(vs):
        try:
            bm.faces.new(vs)
        except ValueError:
            pass
    M = len(F[0]) - 1
    for i in range(n):
        for j in range(M):
            face([F[i][j], F[i + 1][j], F[i + 1][j + 1], F[i][j + 1]])
            face([B[i][j + 1], B[i + 1][j + 1], B[i + 1][j], B[i][j]])
        face([F[i][0], B[i][0], B[i + 1][0], F[i + 1][0]])
        face([F[i][M], F[i + 1][M], B[i + 1][M], B[i][M]])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-7, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("cut")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("cut", me)
    bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = (0, 0, rot)
    for p in me.polygons:
        p.use_smooth = True
    es = o.modifiers.new("Crisp", "EDGE_SPLIT")
    es.split_angle = math.radians(25)
    me.materials.append(mat)
    return o

def mat_sapphire(tint=(0.2, 0.42, 0.92), density=3.4):
    m = mat_clear_glass(tint, density)
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    if "Dispersion" in b.inputs:
        b.inputs["Dispersion"].default_value = 0.0
    return m

def render_logo_formal(w=1024, name="logo-crystal", yaw=-9, pitch=3):
    """The logo alone: one cut-crystal S, centred, on a light ice field (the light identity card)."""
    s = reset()
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    s.cycles.max_bounces = 24
    s.cycles.transmission_bounces = 24
    world(0.9, rot=1.1, ambient=(0.9, 0.94, 1.0), ambient_mix=0.3)
    glass = mat_sapphire((0.30, 0.50, 0.80), 3.4)
    col = bpy.data.collections.new("Mark")
    s.collection.children.link(col)
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in (cut_crescent(glass), cut_crescent(glass, rot=math.pi)):
        o.parent = root
        s.collection.objects.unlink(o)
        col.objects.link(o)
    root.rotation_euler = (math.radians(90), 0, math.radians(yaw))
    # light ice field: near-white at the top left, soft ice blue at the bottom right
    emissive_plane(30, (0, 3.5, 0), (math.radians(90), 0, 0),
                   [(0.0, "#f7fafd"), (0.45, "#e3ecf8"), (1.0, "#bfd3ee")], centre=(-3.5, 4.0), radius=11.0)
    # navy cards just outside the frame: the crystal refracts them into crisp navy edge lines
    for nm, loc, rz in (("CardL", (-3.0, 1.0, 0), -22), ("CardR", (3.0, 1.0, 0), 22)):
        c = flag(nm, loc, (2.4, 9), (0, math.radians(90), math.radians(rz)))
        c.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*lin("#0e2a4f"), 1)
    for L in (strip("SideL", (-3.2, -1.5, 0.3), (0, 0, 0), length=7, width=0.35, power=420, color=(1, 1, 1)),
              strip("BackR", (2.2, 3.0, 0.2), (0, 0, 0), length=7, width=0.25, power=420, color=(0.85, 0.92, 1)),
              area("Top", (0, -2.5, 6), size=4, power=300)):
        L.light_linking.receiver_collection = col
        L.data.use_shadow = False
    camera((0, -16, 16 * math.tan(math.radians(pitch))), (0, 0, 0), lens=140)
    s.render.film_transparent = False
    s.cycles.samples = SAMPLES
    s.render.resolution_x = s.render.resolution_y = w
    s.render.filepath = f"{OUTDIR}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

if WHAT == "logo-formal":
    render_logo_formal(SIZE)

# ================================================================ v4: front-on cut-crystal emblem (sharp, strict)
def world_bevel_light(top_left="#ffffff", mid="#dfe9f6", bottom_right="#0e2a4f", strength=1.0):
    """Directional world: white from the upper left, navy from the lower right. The 45-degree chamfer
    mirrors these directions, giving the classic emblem bevel: light top-left edge, navy bottom-right edge."""
    w = bpy.data.worlds.new("Bevel")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    tc = nt.nodes.new("ShaderNodeTexCoord")
    dot = nt.nodes.new("ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"; dot.inputs[1].default_value = (-0.62, 0.0, 0.78)
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = -1; mr.inputs["From Max"].default_value = 1
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.28, (*lin(bottom_right), 1)
    els[1].position, els[1].color = 0.72, (*lin(top_left), 1)
    e = els.new(0.5); e.color = (*lin(mid), 1)
    nt.links.new(tc.outputs["Generated"], dot.inputs[0])
    nt.links.new(dot.outputs["Value"], mr.inputs["Value"])
    nt.links.new(mr.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs[0], out.inputs["Surface"])

def mat_emblem(stops, density=10.0, thick=0.44):
    """Clear crystal, colour in the volume: the vector's per-crescent gradient (objectBoundingBox
    x1 .15 y1 0 -> x2 .85 y2 1), solved so the full thickness transmits the brand stops. No dispersion."""
    m = bpy.data.materials.new("Emblem")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (1, 1, 1, 1)
    b.inputs["Roughness"].default_value = 0.0
    b.inputs["IOR"].default_value = 1.5
    b.inputs["Transmission Weight"].default_value = 1.0
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    tc = nt.nodes.new("ShaderNodeTexCoord")
    dot = nt.nodes.new("ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"; dot.inputs[1].default_value = (0.2936, -0.4195, 0.0)
    add = nt.nodes.new("ShaderNodeMath"); add.operation = "ADD"; add.inputs[1].default_value = 0.8355; add.use_clamp = True
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cols = [tuple(max(0.0, 1 + math.log(max(c, 1e-4)) / (density * thick)) for c in st) for st in stops]
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.0, (*cols[0], 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 1.0, (*cols[1], 1)
    nt.links.new(tc.outputs["Object"], dot.inputs[0])
    nt.links.new(dot.outputs["Value"], add.inputs[0])
    nt.links.new(add.outputs[0], ramp.inputs["Fac"])
    a = nt.nodes.new("ShaderNodeVolumeAbsorption")
    a.inputs["Density"].default_value = density
    nt.links.new(ramp.outputs["Color"], a.inputs["Color"])
    nt.links.new(a.outputs[0], out.inputs["Volume"])
    return m

def render_emblem(w=1024, name="logo-emblem", transparent=False, viewbox=False):
    s = reset()
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    s.cycles.max_bounces = 32
    s.cycles.transmission_bounces = 32
    world_bevel_light()
    glass = mat_emblem((lin("#4f82c4"), lin("#123560")))
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in (cut_crescent(glass, depth=0.44, r=0.055, n=720), cut_crescent(glass, depth=0.44, r=0.055, n=720, rot=math.pi)):
        o.parent = root
    root.rotation_euler = (math.radians(90), 0, 0)
    if not transparent:
        # light ice field, like the light identity card
        emissive_plane(30, (0, 2.5, 0), (math.radians(90), 0, 0),
                       [(0.0, "#f7fafd"), (0.5, "#e4edf8"), (1.0, "#c6d8ef")], centre=(-3.0, 3.6), radius=10.0)
    else:
        emissive_plane(30, (0, 2.5, 0), (math.radians(90), 0, 0),
                       [(0.0, "#f3f7fc"), (1.0, "#dfe9f6")], centre=(0, 0), radius=6.0, camera_visible=False)
    # front-on, long lens: the silhouette is the vector mark
    cam = camera((0, -40, 0), (0, 0, 0), lens=200)
    s.render.film_transparent = transparent
    s.cycles.samples = SAMPLES
    s.render.resolution_x = s.render.resolution_y = w
    if viewbox:  # framed exactly like the SVG viewBox (100 x 122) so it drops into the UI like the vector mark
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = 122 / 30.0
        s.render.resolution_x, s.render.resolution_y = w, int(w * 1.22)
    s.render.filepath = f"{OUTDIR}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

def render_emblem_cover(w=1920, h=1080, name="hero-emblem-brand-right", height=0.84, at_x=0.77):
    """The brand emblem on its light ice field, framed wide for a cover: the mark on the right, room for text on the left."""
    s = reset()
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    s.cycles.max_bounces = 32
    s.cycles.transmission_bounces = 32
    world_bevel_light()
    glass = mat_emblem((lin("#4f82c4"), lin("#123560")))
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in (cut_crescent(glass, depth=0.44, r=0.055, n=720), cut_crescent(glass, depth=0.44, r=0.055, n=720, rot=math.pi)):
        o.parent = root
    root.rotation_euler = (math.radians(90), 0, 0)
    emissive_plane(40, (0, 2.5, 0), (math.radians(90), 0, 0),
                   [(0.0, "#f7fafd"), (0.5, "#e4edf8"), (1.0, "#c6d8ef")], centre=(-3.0, 3.6), radius=10.0)
    cam = camera((0, -40, 0), (0, 0, 0), lens=200)
    cam.data.type = "ORTHO"
    # the mark is 3.22 units tall (the viewBox crop of render_emblem); frame it at `height` of the picture, `at_x` across
    frame_h = 3.22 / height
    cam.data.ortho_scale = frame_h * w / h
    cam.data.shift_x = -(at_x - 0.5)
    s.render.film_transparent = False
    s.cycles.samples = SAMPLES
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.filepath = f"{OUTDIR}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

if WHAT == "emblem":
    render_emblem(SIZE)
if WHAT == "emblem-mark":
    render_emblem(SIZE, name="logo-emblem-mark", transparent=True, viewbox=True)
if WHAT == "emblem-cover":
    render_emblem_cover()

def render_variant(name, yaw=0.0, pitch=0.0, depth=0.36, r=0.07, density=2.2, tint=(0.36, 0.58, 0.9), w=640):
    """Clean glass S on light ice. Smooth directional world only (no cards), so edges stay crisp and calm."""
    s = reset()
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    s.cycles.max_bounces = 32
    s.cycles.transmission_bounces = 32
    world_bevel_light(top_left="#ffffff", mid="#dbe6f4", bottom_right="#29528c", strength=1.0)
    glass = mat_sapphire(tint, density)
    col = bpy.data.collections.new("Mark")
    s.collection.children.link(col)
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    for o in (cut_crescent(glass, depth=depth, r=r, n=720), cut_crescent(glass, depth=depth, r=r, n=720, rot=math.pi)):
        o.parent = root
        s.collection.objects.unlink(o)
        col.objects.link(o)
    root.rotation_euler = (math.radians(90), 0, math.radians(yaw))
    emissive_plane(40, (0, 3.0, 0), (math.radians(90), 0, 0),
                   [(0.0, "#f7fafd"), (0.5, "#e4edf8"), (1.0, "#c6d8ef")], centre=(-3.0, 3.6), radius=10.0)
    for L in (area("Key", (-5, -6, 6), size=6, power=260),
              strip("Edge", (-4.0, -0.5, 3.2), (0, 0, 0), length=8, width=0.5, power=260, color=(1, 1, 1))):
        L.light_linking.receiver_collection = col
        L.data.use_shadow = False
    dist = 40
    camera((0, -dist * math.cos(math.radians(pitch)), dist * math.sin(math.radians(pitch))), (0, 0, 0), lens=300)
    s.render.film_transparent = False
    s.cycles.samples = SAMPLES
    s.render.resolution_x = s.render.resolution_y = w
    s.render.filepath = f"{OUTDIR}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath)

if WHAT == "variants":
    render_variant("var-a-front", 0, 0, depth=0.3, r=0.085)
    render_variant("var-b-standing", 0, 9, depth=0.42, r=0.06)
    render_variant("var-c-turned", -12, 4, depth=0.4, r=0.06)

# ================================================================ hero animation: the picked SILA-on-sea backdrop, moving
def build_hero_v1(alignment=0.6, direction=20.0, ocean_res=18, wave_scale=0.35, lift=0.0, orient="landscape", word_on=True):
    """Exactly the scene that was picked (first SILA render): glass SILA on the digital sea."""
    s = reset()
    s.cycles.max_bounces = 24
    s.cycles.transmission_bounces = 24
    world(0.45, rot=1.1)
    glass = mat_clear_glass((0.34, 0.58, 0.96), 2.2)
    col = bpy.data.collections.new("Mark")
    s.collection.children.link(col)
    word = glass_word("SILA", glass)
    s.collection.objects.unlink(word)
    col.objects.link(word)
    if not word_on:  # a sea-only plate (for backgrounds behind text)
        word.hide_render = True
    word.rotation_euler = (math.radians(90), 0, math.radians(-8))
    word.location = (-1.2, 0.9, -1.33 + lift)
    sea = sea_plane(-1.35, mat_sea(), res=ocean_res, alignment=alignment, direction=direction, wave_scale=wave_scale)
    gradient_backdrop([(0.0, "#f4f8fd"), (0.3, "#d3e2f4"), (0.62, "#5d88c2"), (1.0, "#0c2b5a")], centre=(-16, 10), radius=44.0)
    for L in (area("Key", (-4, -5, 6), size=5, power=900),
              strip("RimL", (-2.5, 4.5, 2.6), (-1.2, 0.9, -0.5), length=8, width=0.3, power=1300, color=(0.85, 0.92, 1)),
              strip("RimR", (2.6, 4.0, 1.2), (-1.2, 0.9, -0.5), length=8, width=0.3, power=1000, color=(0.62, 0.78, 1))):
        L.light_linking.receiver_collection = col
        L.data.use_shadow = False
    area("Sky", (-2, 2, 9), size=14, power=900, color=(0.86, 0.92, 1))
    if orient == "portrait":
        # phones: SILA centred across the width in the upper-middle, sky above, a long run of sea below
        # (the sign-in sheet sits over the sea)
        camera((-1.2, -13.5, 0.76), (-1.2, 0, -3.16), lens=44)
    else:
        camera((0, -12.5, 1.6), (0.2, 0, -0.35), lens=40)
    return s, sea

def bake_ocean(sea, frames, speed, cache):
    """Drive the ocean clock from the frame number, then bake the simulation to disk for the whole range."""
    oc = sea.modifiers.get("Ocean")
    if not oc:
        print("NO OCEAN MODIFIER")
        return
    fps = bpy.context.scene.render.fps
    fc = oc.driver_add("time")
    fc.driver.type = "SCRIPTED"
    fc.driver.expression = f"3.0 + frame / {fps} * {speed}"
    oc.filepath = cache
    oc.frame_start, oc.frame_end = 1, frames
    os.makedirs(cache, exist_ok=True)
    try:
        with bpy.context.temp_override(object=sea, active_object=sea, selected_objects=[sea]):
            r = bpy.ops.object.ocean_bake(modifier="Ocean", free=False)
        print("OCEAN BAKE", r, "cached:", getattr(oc, "is_cached", "?"))
    except Exception as e:
        print("OCEAN BAKE SKIPPED, simulating live:", e)

def encode_mp4(frame_paths, out, w, h, fps, crf="MEDIUM", container="MPEG4", codec="H264"):
    """Encode a PNG sequence to H.264 MP4 with Blender's own sequencer (no ffmpeg on this machine)."""
    sc = bpy.data.scenes.new("Encode")
    se = sc.sequence_editor_create()
    strips = se.strips if hasattr(se, "strips") else se.sequences
    st = strips.new_image("seq", frame_paths[0], channel=1, frame_start=1)
    for pth in frame_paths[1:]:
        st.elements.append(os.path.basename(pth))
    st.directory = os.path.dirname(frame_paths[0]) + "/"
    sc.frame_start, sc.frame_end = 1, len(frame_paths)
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.render.fps = fps
    f = sc.render.image_settings
    f.media_type = "VIDEO"
    f.file_format = "FFMPEG"
    sc.render.ffmpeg.format = container
    sc.render.ffmpeg.codec = codec
    sc.render.ffmpeg.constant_rate_factor = crf
    sc.render.ffmpeg.gopsize = fps
    sc.render.ffmpeg.audio_codec = "NONE"
    root, ext = os.path.splitext(out)
    tmp = f"{root}.part{ext}"             # keeps the .mp4/.webm ending, so Blender adds no frame range to the name
    sc.render.filepath = tmp
    with bpy.context.temp_override(scene=sc):
        bpy.ops.render.render(animation=True, scene=sc.name)
    # Blender only logs a failed video write and carries on, so check: a missing film must fail the job, not pass it
    if not os.path.exists(tmp) or os.path.getsize(tmp) == 0:
        raise RuntimeError(f"encode wrote nothing: {tmp}")
    os.replace(tmp, out)                  # the site's media folder never holds a half-written film
    print("ENCODED", out)

RENDER_ROOT = os.environ.get("SILA_RENDER_ROOT") or os.path.abspath(os.path.join(os.path.dirname(__file__), "../renders"))

def png_complete(p):
    """True when a PNG has its signature and ends with the IEND chunk (a crash can leave a cut-off file)."""
    try:
        with open(p, "rb") as f:
            if f.read(8) != b"\x89PNG\r\n\x1a\n":
                return False
            f.seek(-12, os.SEEK_END)
            return f.read(12) == b"\x00\x00\x00\x00IEND\xaeB`\x82"
    except OSError:
        return False

def render_hero_anim(w, h, samples, loop_frames, fade, speed, outdir, name, crf="MEDIUM", alignment=0.6, direction=20.0, ocean_res=18, wave_scale=0.35, lift=0.0, orient="landscape"):
    """Seamless loop: render loop+fade frames, crossfade the tail over the head, encode MP4 + poster.
    Raw frames stay in brand/renders/<name>-work (kept for the future film cut, never shipped)."""
    import numpy as np
    s, sea = build_hero_v1(alignment, direction, ocean_res, wave_scale, lift, orient)
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    s.render.fps = 24
    total = loop_frames + fade
    s.frame_start, s.frame_end = 1, total
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.film_transparent = False
    s.cycles.samples = samples
    s.render.use_persistent_data = True
    s.render.image_settings.media_type = "IMAGE"
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGB"
    work = os.path.join(RENDER_ROOT, f"{name}-work")
    raw, loop = os.path.join(work, "raw"), os.path.join(work, "loop")
    os.makedirs(raw, exist_ok=True)
    os.makedirs(loop, exist_ok=True)
    import time
    for stale in os.listdir(raw):         # a frame interrupted mid-write (or cut off by a crash) never counts as done
        p = os.path.join(raw, stale)
        if stale.endswith(".part.png") or (stale.endswith(".png") and not png_complete(p)):
            os.remove(p)
    bake_ocean(sea, total, speed, os.path.join(work, "ocean-cache"))
    done = sum(1 for fr in range(1, total + 1) if os.path.exists(os.path.join(raw, f"{fr:04d}.png")))
    print(f"RESUME {done}/{total} frames already on disk", flush=True)
    times = []
    for fr in range(1, total + 1):
        path = os.path.join(raw, f"{fr:04d}.png")
        if os.path.exists(path):          # resumable: finished (and checked above) frames are kept
            continue
        t0 = time.time()
        s.frame_set(fr)
        tmp = path[:-4] + ".part.png"
        s.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        with open(tmp, "rb") as fh:
            os.fsync(fh.fileno())         # the frame's bytes reach the disk before its final name does
        os.replace(tmp, path)             # atomic: saved after every frame
        times.append(time.time() - t0)
        left = sum(1 for k in range(fr + 1, total + 1) if not os.path.exists(os.path.join(raw, f"{k:04d}.png")))
        avg = sum(times[-10:]) / len(times[-10:])
        print(f"FRAME {fr}/{total} {times[-1]:.1f}s  left {left}  eta {left * avg / 3600:.2f}h", flush=True)
    def load(p):
        im = bpy.data.images.load(p)
        a = np.empty(w * h * 4, dtype=np.float32)
        im.pixels.foreach_get(a)
        bpy.data.images.remove(im)
        return a.reshape(h, w, 4)
    paths = []
    for t in range(loop_frames):
        a = load(os.path.join(raw, f"{t + 1:04d}.png"))
        if t < fade:  # blend the frames that follow the loop's end into its start
            k = (t + 0.5) / fade
            a = a * k + load(os.path.join(raw, f"{loop_frames + t + 1:04d}.png")) * (1 - k)
        im = bpy.data.images.new(f"L{t}", w, h, alpha=False)
        im.pixels.foreach_set(a.ravel())
        im.filepath_raw = os.path.join(loop, f"{t + 1:04d}.png")
        im.file_format = "PNG"
        im.save()
        bpy.data.images.remove(im)
        paths.append(os.path.join(loop, f"{t + 1:04d}.png"))
    print("LOOP BUILT", len(paths), flush=True)
    poster = bpy.data.images.load(paths[0])
    poster.pixels[0]  # force the pixel buffer to load before saving
    s.render.image_settings.file_format = "JPEG"
    s.render.image_settings.quality = 88
    poster_path = os.path.join(outdir, f"{name}-poster.jpg")
    poster.save_render(poster_path[:-4] + ".part.jpg", scene=s)
    os.replace(poster_path[:-4] + ".part.jpg", poster_path)
    encode_mp4(paths, os.path.join(outdir, f"{name}.mp4"), w, h, 24, crf)
    encode_mp4(paths, os.path.join(outdir, f"{name}.webm"), w, h, 24, crf, container="WEBM", codec="WEBM")
    print("ANIM DONE", flush=True)
    if os.environ.get("FARM_DONE_FILE"):  # the render farm (brand/blender/farm) counts the job done even if its supervisor died
        open(os.environ["FARM_DONE_FILE"], "a").close()

if WHAT == "hero-anim":
    # args: <outdir> hero-anim <width> <samples> <loop_frames> <fade> <speed> <name> <crf>
    xs = argv[4:]
    _portrait = len(xs) > 10 and xs[10] == "portrait"
    _w, _h = (int(SIZE * 0.5625), SIZE) if _portrait else (SIZE, int(SIZE * 0.5625))
    render_hero_anim(_w, _h, SAMPLES, int(xs[0]) if xs else 72, int(xs[1]) if len(xs) > 1 else 24,
                     float(xs[2]) if len(xs) > 2 else 0.6, os.path.abspath(OUTDIR), xs[3] if len(xs) > 3 else "hero-sea",
                     xs[4] if len(xs) > 4 else "MEDIUM", float(xs[5]) if len(xs) > 5 else 0.6,
                     float(xs[6]) if len(xs) > 6 else 20.0, int(xs[7]) if len(xs) > 7 else 18,
                     float(xs[8]) if len(xs) > 8 else 0.35, float(xs[9]) if len(xs) > 9 else 0.0,
                     "portrait" if _portrait else "landscape")

if WHAT == "hero-check":
    # quick stills spread across the loop: <outdir> hero-check <width> <samples> <frames,csv> <speed> <align> <dir> <res> <wave_scale> <lift>
    xs = argv[4:]
    frames = [int(f) for f in xs[0].split(",")]
    orient = xs[7] if len(xs) > 7 else "landscape"
    s, sea = build_hero_v1(float(xs[2]), float(xs[3]), int(xs[4]), float(xs[5]), float(xs[6]), orient)
    oc = sea.modifiers["Ocean"]
    fc = oc.driver_add("time")
    fc.driver.type = "SCRIPTED"
    fc.driver.expression = f"3.0 + frame / 24 * {float(xs[1])}"
    s.render.fps = 24
    s.render.resolution_x, s.render.resolution_y = (int(SIZE * 0.5625), SIZE) if orient == "portrait" else (SIZE, int(SIZE * 0.5625))
    s.cycles.samples = SAMPLES
    for fr in frames:
        s.frame_set(fr)
        s.render.filepath = f"{OUTDIR}/check-{fr:04d}.png"
        bpy.ops.render.render(write_still=True)
        print("SAVED", s.render.filepath, flush=True)

if WHAT == "hero-plate":
    # <outdir> hero-plate <width> <samples>: the hero sea without the wordmark, one still
    s, sea = build_hero_v1(0.85, -127, 20, 0.24, 0.08, "landscape", word_on=False)
    sea.modifiers["Ocean"].time = 6.0
    s.render.resolution_x, s.render.resolution_y = SIZE, int(SIZE * 0.5625)
    s.cycles.samples = SAMPLES
    s.render.image_settings.file_format = "JPEG"
    s.render.image_settings.quality = 88
    s.render.image_settings.color_mode = "RGB"
    s.render.filepath = f"{OUTDIR}/sea-plate.jpg"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath, flush=True)

if WHAT == "onepager":
    # <outdir> onepager <width> <samples> <right|left> <height>: the film's SILA-on-sea scene for the printed one-pager.
    # The word sits in one third and clear sky fills the rest for the headline: "right" leaves the left for English,
    # "left" mirrors the whole scene (light, sky, camera) about the word so Arabic reads from the right.
    side = argv[4] if len(argv) > 4 else "right"
    s, sea = build_hero_v1(0.85, -127, 20, 0.24, 0.08, "landscape")
    sea.modifiers["Ocean"].time = 6.0
    X = -1.2  # the word's centre
    if side == "left":
        bpy.data.objects["Word"].rotation_euler.z = math.radians(8)
        for o in bpy.data.objects:
            if o.type != "LIGHT":
                continue
            d = o.rotation_euler.to_quaternion() @ Vector((0, 0, -1))
            o.location.x = 2 * X - o.location.x
            o.rotation_euler = Vector((-d.x, d.y, d.z)).to_track_quat("-Z", "Y").to_euler()
        for n in bpy.data.materials["Backdrop"].node_tree.nodes:
            if getattr(n, "operation", "") == "DISTANCE":
                n.inputs[1].default_value = (16, 10, 0)
        camera((2 * X + 3.6, -12.5, 1.6), (2 * X + 4.1, 0, 0.42), lens=40)
    else:
        camera((-3.6, -12.5, 1.6), (-4.1, 0, 0.42), lens=40)
    s.render.resolution_x = SIZE
    s.render.resolution_y = int(argv[5]) if len(argv) > 5 else int(SIZE * 0.45)
    s.cycles.samples = SAMPLES
    s.render.image_settings.file_format = "JPEG"
    s.render.image_settings.quality = 92
    s.render.image_settings.color_mode = "RGB"
    s.render.filepath = f"{OUTDIR}/onepager-{side}.jpg"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath, flush=True)

# ================================================================ deck heroes: big glass objects in the blue gradient world
def m_hourglass_lathe(M):
    """A smooth turned-glass hourglass (lathe profile), blue sand, crystal caps and three thin rods."""
    prof = [(0.06, 0.0), (0.12, 0.05), (0.3, 0.2), (0.55, 0.45), (0.72, 0.72), (0.78, 0.95), (0.74, 1.12), (0.62, 1.2)]
    prof = [(r, -z) for r, z in reversed(prof[1:])] + prof
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=128, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    me = bpy.data.meshes.new("hg")
    bm.to_mesh(me)
    bm.free()
    g = bpy.data.objects.new("hg", me)
    bpy.context.scene.collection.objects.link(g)
    sol = g.modifiers.new("Wall", "SOLIDIFY"); sol.thickness = 0.035
    sub = g.modifiers.new("Smooth", "SUBSURF"); sub.levels = sub.render_levels = 2
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(M["crystal"])
    top = cyl(0.95, 0.14, (0, 0, 1.3), mat=M["navy"], bevel=0.05)
    bot = cyl(0.95, 0.14, (0, 0, -1.3), mat=M["navy"], bevel=0.05)
    bpy.ops.mesh.primitive_cone_add(radius1=0.6, radius2=0.03, depth=0.42, location=(0, 0, -1.0), vertices=96)
    sand = finish(bpy.context.active_object, M["navy"], 0)
    bpy.ops.mesh.primitive_cone_add(radius1=0.03, radius2=0.5, depth=0.28, location=(0, 0, 0.62), vertices=96)
    sand2 = finish(bpy.context.active_object, M["navy"], 0)
    stream = cyl(0.012, 0.9, (0, 0, -0.35), mat=M["navy"], bevel=0, verts=16)
    rods = [cyl(0.03, 2.6, (0.88 * math.cos(a), 0.88 * math.sin(a), 0), mat=M["crystal"], bevel=0, verts=24) for a in (math.radians(40), math.radians(160), math.radians(280))]
    return [g, top, bot, sand, sand2, stream] + rods

def m_emblem(M):
    return [cut_crescent(M["crystal"], depth=0.5, r=0.05, n=720), cut_crescent(M["crystal"], depth=0.5, r=0.05, n=720, rot=math.pi)]

HEROES = {"hourglass": m_hourglass_lathe, "globe": m_globe, "shield": m_shield, "containers": lambda M: m_containers(M, "navy"),
          "seal": m_seal, "emblem": m_emblem}

HERO_POSE = {  # (x offset in frame, rotation xyz degrees, zoom)
    "hourglass": (1.35, (6, -16, 20), 1.95), "globe": (1.7, (14, 0, -30), 1.6), "shield": (1.65, (6, 0, -24), 1.5),
    "containers": (1.5, (18, 0, -34), 1.6), "seal": (1.7, (14, 0, -20), 1.55), "emblem": (1.65, (90, 0, -6), 1.5),
}

def render_deck_hero(name, w, side="right", out=None):
    s = reset()
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    s.cycles.max_bounces = 20
    s.cycles.transmission_bounces = 20
    world(0.6, rot=1.1)
    M = {"crystal": mat_crystal("Crystal", tint=(0.42, 0.62, 0.96), density=0.7), "navy": mat_crystal("Navy", tint=(0.12, 0.3, 0.78), density=1.6),
         "frost": mat_frost(), "metal": mat_metal()}
    col = bpy.data.collections.new("Hero")
    s.collection.children.link(col)
    root = bpy.data.objects.new("root", None)
    s.collection.objects.link(root)
    # "plate": the same lit world with no object, for slides that carry a full-width table or chart
    objs = [] if name == "plate" else HEROES[name](M)
    for o in objs:
        o.parent = root
        for c in list(o.users_collection):
            c.objects.unlink(o)
        col.objects.link(o)
    x, rot, zoom = HERO_POSE.get(name, (1.6, (0, 0, 0), 1.0))
    if objs:
        root.rotation_euler = tuple(math.radians(a) for a in rot)
        normalise(root, objs, extent=2.35 * zoom)
        root.location.x += x if side == "right" else -x
    # the slide's world: ice at the upper left deepening to royal blue and navy at the far corner
    emissive_plane(80, (0, 12, 0), (math.radians(90), 0, 0),
                   [(0.0, "#e9f0fa"), (0.3, "#bcd0ee"), (0.58, "#6f96d2"), (0.8, "#2d5ca7"), (1.0, "#0d2c63")],
                   centre=(-9 if side == "right" else 9, 7), radius=30.0)
    for L in (area("Key", (-3.5, -5, 5), size=5, power=700),
              strip("RimL", (x - 2.4, 3.5, 2.5), (x, 0, 0), length=7, width=0.35, power=1300, color=(0.88, 0.94, 1)),
              strip("RimR", (x + 2.6, 3.0, 0.5), (x, 0, 0), length=7, width=0.35, power=1000, color=(0.6, 0.76, 1)),
              area("Fill", (4, -6, -1), size=6, power=220, color=(0.78, 0.86, 1))):
        L.light_linking.receiver_collection = col
        L.data.use_shadow = False
    camera((0, -8.2, 0.4), (0, 0, 0), lens=48)
    s.render.film_transparent = False
    s.cycles.samples = SAMPLES
    s.render.resolution_x, s.render.resolution_y = w, int(w * 0.5625)
    s.render.image_settings.file_format = "JPEG"
    s.render.image_settings.quality = 90
    s.render.image_settings.color_mode = "RGB"
    s.render.filepath = out or f"{OUTDIR}/hero-{name}-{side}.jpg"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath, flush=True)

def render_cover_sea(w):
    """The approved SILA-on-sea scene, camera moved so the word sits in the right third (text goes left)."""
    s, sea = build_hero_v1(0.85, -127, 20, 0.24, 0.08, "landscape")
    sea.modifiers["Ocean"].time = 6.0
    camera((-3.6, -12.5, 1.6), (-2.7, 0, 0.2), lens=58)
    s.render.resolution_x, s.render.resolution_y = w, int(w * 0.5625)
    s.cycles.samples = SAMPLES
    s.render.image_settings.file_format = "JPEG"
    s.render.image_settings.quality = 90
    s.render.image_settings.color_mode = "RGB"
    s.render.filepath = f"{OUTDIR}/cover-sea.jpg"
    bpy.ops.render.render(write_still=True)
    print("SAVED", s.render.filepath, flush=True)

if WHAT == "deck-heroes":
    # <outdir> deck-heroes <width> <samples> [names csv]
    names = argv[4].split(",") if len(argv) > 4 else list(HEROES) + ["cover"]
    for n in names:
        if n == "cover":
            render_cover_sea(SIZE)
        else:
            side = "left" if n in ("hourglass", "containers") else "right"
            if n.startswith("plate"):  # plate-left, plate-right: which side the deep blue corner sits
                n, side = "plate", n.split("-")[1] if "-" in n else "right"
            render_deck_hero(n, SIZE, side)
