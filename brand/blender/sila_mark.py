"""Sila logo mark: a glass S-stroke that curls like a wave.
Run: blender -b --factory-startup --python sila_mark.py -- <theme dark|light> <size px> <samples> <out.png>
"""
import bpy, sys, math
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
THEME = argv[0] if len(argv) > 0 else "dark"
SIZE = int(argv[1]) if len(argv) > 1 else 800
SAMPLES = int(argv[2]) if len(argv) > 2 else 64
OUT = argv[3] if len(argv) > 3 else "/tmp/sila_mark.png"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- the S-stroke ----------
# A high-contrast serif S in glass: thin top and bottom arcs, heavy diagonal spine, ball terminals.
# (x, depth, z, thickness)
PTS = [
    (0.80, 0.26, 0.90, 0.26),
    (0.62, 0.22, 1.30, 0.30),
    (0.02, 0.16, 1.48, 0.36),
    (-0.64, 0.08, 1.00, 0.62),
    (-0.02, 0.00, 0.02, 1.00),
    (0.64, -0.08, -0.98, 0.62),
    (0.00, -0.16, -1.48, 0.36),
    (-0.62, -0.22, -1.30, 0.30),
    (-0.82, -0.26, -0.88, 0.26),
]
BEVEL = 0.36
curve = bpy.data.curves.new("SilaS", "CURVE")
curve.dimensions = "3D"
curve.resolution_u = 48
curve.bevel_depth = BEVEL
curve.bevel_resolution = 16
curve.use_fill_caps = True
sp = curve.splines.new("BEZIER")
sp.bezier_points.add(len(PTS) - 1)
for bp, (x, y, z, r) in zip(sp.bezier_points, PTS):
    bp.co = (x, y, z)
    bp.radius = r
    bp.handle_left_type = bp.handle_right_type = "AUTO"
s_obj = bpy.data.objects.new("SilaS", curve)
scene.collection.objects.link(s_obj)
bpy.context.view_layer.objects.active = s_obj
s_obj.select_set(True)
bpy.ops.object.convert(target="MESH")

# ball terminals, like a Didone S
for (x, y, z, r) in (PTS[0], PTS[-1]):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=BEVEL * r * 1.55, location=(x, y, z), segments=48, ring_count=24)
bpy.ops.object.select_all(action="DESELECT")
for o in scene.objects:
    if o.type == "MESH":
        o.select_set(True)
bpy.context.view_layer.objects.active = s_obj
bpy.ops.object.join()
# fuse into one smooth solid of glass
rm = s_obj.modifiers.new("Remesh", "REMESH")
rm.mode = "VOXEL"
rm.voxel_size = 0.012
sm = s_obj.modifiers.new("Smooth", "CORRECTIVE_SMOOTH")
sm.iterations = 12
bpy.ops.object.modifier_apply(modifier="Remesh")
bpy.ops.object.modifier_apply(modifier="Smooth")
bpy.ops.object.shade_smooth()
s_obj.rotation_euler = (math.radians(4), math.radians(-10), math.radians(-6))

# ---------- glass material: clear at the thin ends, deep blue where thick ----------
glass = bpy.data.materials.new("Glass")
glass.use_nodes = True
nt = glass.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
bsdf.inputs["Base Color"].default_value = (0.86, 0.93, 1.0, 1)
bsdf.inputs["Roughness"].default_value = 0.0
bsdf.inputs["IOR"].default_value = 1.47
bsdf.inputs["Transmission Weight"].default_value = 1.0
bsdf.inputs["Coat Weight"].default_value = 0.3
if "Dispersion" in bsdf.inputs:
    bsdf.inputs["Dispersion"].default_value = 0.35  # faint rainbow at the edges
nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
absorb = nt.nodes.new("ShaderNodeVolumeAbsorption")
absorb.inputs["Color"].default_value = (0.18, 0.42, 0.92, 1) if THEME == "dark" else (0.30, 0.55, 0.95, 1)
absorb.inputs["Density"].default_value = 0.9
nt.links.new(absorb.outputs[0], out.inputs["Volume"])
s_obj.data.materials.append(glass)

# ---------- backdrop: blue gradient the glass refracts ----------
if THEME == "dark":
    top, bottom, glow = (0.06, 0.15, 0.32), (0.004, 0.012, 0.03), (0.42, 0.64, 0.98)
else:
    top, bottom, glow = (0.86, 0.91, 0.97), (0.42, 0.58, 0.80), (0.97, 0.98, 1.0)

bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 6, 0), rotation=(math.radians(90), 0, 0))
back = bpy.context.active_object
bm = bpy.data.materials.new("Backdrop")
bm.use_nodes = True
bt = bm.node_tree
bt.nodes.clear()
bo = bt.nodes.new("ShaderNodeOutputMaterial")
em = bt.nodes.new("ShaderNodeEmission")
em.inputs["Strength"].default_value = 1.0
tex = bt.nodes.new("ShaderNodeTexCoord")
sep = bt.nodes.new("ShaderNodeSeparateXYZ")
ramp = bt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.interpolation = "EASE"
ramp.color_ramp.elements[0].position = 0.40
ramp.color_ramp.elements[0].color = (*bottom, 1)
ramp.color_ramp.elements[1].position = 0.62
ramp.color_ramp.elements[1].color = (*top, 1)
# radial glow up-left, like light through water
grad = bt.nodes.new("ShaderNodeTexGradient")
grad.gradient_type = "SPHERICAL"
mapn = bt.nodes.new("ShaderNodeMapping")
mapn.inputs["Location"].default_value = (0.43, 0.56, 0)
mapn.inputs["Scale"].default_value = (3.2, 3.2, 1)
mix = bt.nodes.new("ShaderNodeMix")
mix.data_type = "RGBA"
mix.blend_type = "SCREEN"
mix.inputs["B"].default_value = (*glow, 1)
bt.links.new(tex.outputs["UV"], sep.inputs[0])
bt.links.new(sep.outputs["Y"], ramp.inputs["Fac"])
bt.links.new(tex.outputs["UV"], mapn.inputs["Vector"])
bt.links.new(mapn.outputs[0], grad.inputs["Vector"])
bt.links.new(grad.outputs["Fac"], mix.inputs["Factor"])
bt.links.new(ramp.outputs["Color"], mix.inputs["A"])
bt.links.new(mix.outputs["Result"], em.inputs["Color"])
bt.links.new(em.outputs[0], bo.inputs["Surface"])
back.data.materials.append(bm)

# ---------- world: studio HDRI for reflections only ----------
world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
wt = world.node_tree
wt.nodes.clear()
wo = wt.nodes.new("ShaderNodeOutputWorld")
bg = wt.nodes.new("ShaderNodeBackground")
env = wt.nodes.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(f"{bpy.utils.system_resource('DATAFILES')}/studiolights/world/studio.exr")
bg.inputs["Strength"].default_value = 1.2 if THEME == "dark" else 1.6
wt.links.new(env.outputs["Color"], bg.inputs["Color"])
wt.links.new(bg.outputs[0], wo.inputs["Surface"])

# ---------- lights: soft key top-left, cool rim right ----------
def area(name, loc, rot, size, power, color):
    L = bpy.data.lights.new(name, "AREA")
    L.size = size
    L.energy = power
    L.color = color
    o = bpy.data.objects.new(name, L)
    o.location = loc
    o.rotation_euler = [math.radians(a) for a in rot]
    scene.collection.objects.link(o)

area("Key", (-4, -4, 5), (55, 0, -40), 4, 900, (0.92, 0.96, 1.0))
area("Rim", (5, 2, 1.5), (90, 0, 115), 3, 700, (0.55, 0.75, 1.0))
area("Top", (0, 0, 7), (0, 0, 0), 5, 300, (1, 1, 1))

# ---------- camera ----------
cam = bpy.data.cameras.new("Cam")
cam.lens = 75
co = bpy.data.objects.new("Cam", cam)
co.location = (0, -12.5, 0.05)
co.rotation_euler = (math.radians(90), 0, 0)
scene.collection.objects.link(co)
scene.camera = co

# ---------- render ----------
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 16
scene.cycles.transmission_bounces = 16
scene.cycles.volume_bounces = 2
scene.cycles.caustics_refractive = True
scene.cycles.caustics_reflective = True
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.render.filepath = OUT
scene.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)
print("SAVED", OUT)
