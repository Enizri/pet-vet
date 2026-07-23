# Renders the client dial's tab icons as small 3D objects.
# Run: /Applications/Blender.app/Contents/MacOS/Blender -b -P tools/render-tab-icons.py
#
# Why 3D: the icons sit bare on the screen wash with no orb behind them, so they
# carry the whole visual weight. Real lighting (soft key + fill + rim, beveled
# edges, contact shading) reads as depth at 48pt in a way stacked flat planes
# never did. Output is one transparent PNG per tab, tinted with that tab's hue —
# re-run this after any palette change (TAB_COLORS in PagerTabBar.tsx).
import math
import os
import sys

import bpy
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images", "tabIcons3d")
PX = 256

# Keep in sync with TAB_COLORS in src/components/ui/PagerTabBar.tsx.
HUES = {
    "home": "#C96453",
    "pets": "#B37A57",
    "appointments": "#B75F74",
    "messages": "#785070",
    "more": "#9F7186",
}


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgba(hexstr, mix_white=0.0, mix_black=0.0):
    r, g, b = (int(hexstr[i : i + 2], 16) / 255 for i in (1, 3, 5))
    r, g, b = (c + (1 - c) * mix_white for c in (r, g, b))
    r, g, b = (c * (1 - mix_black) for c in (r, g, b))
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)


def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.lights):
        for item in list(block):
            block.remove(item)


def material(name, color, rough=0.42):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = rough
    # A touch of coat: the specular sheen is what sells "molded object" over
    # "flat shape with a gradient".
    bsdf.inputs["Coat Weight"].default_value = 0.25
    bsdf.inputs["Coat Roughness"].default_value = 0.35
    return m


def finish(obj, mat, bevel=0.045, segments=4):
    obj.data.materials.append(mat)
    b = obj.modifiers.new("bevel", "BEVEL")
    b.width = bevel
    b.segments = segments
    b.limit_method = "ANGLE"
    b.angle_limit = math.radians(35)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()
    bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    return obj


def cube(loc, scale, mat, bevel=0.045):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = scale
    return finish(o, mat, bevel)


def ball(loc, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, segments=48, ring_count=24, location=loc)
    o = bpy.context.object
    o.scale = scale
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def cylinder(loc, radius, depth, mat, rot=(math.pi / 2, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, vertices=48, location=loc, rotation=rot)
    o = bpy.context.object
    return finish(o, mat, bevel=0.02, segments=3)


def cone(loc, r1, r2, depth, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=depth, vertices=4, location=loc, rotation=rot)
    o = bpy.context.object
    return finish(o, mat, bevel=0.035, segments=3)


# --- icons ---------------------------------------------------------------
# Depth is on the Y axis (away from camera); X is width, Z is height.


def build_home(hue):
    body = material("body", rgba(hue))
    roof = material("roof", rgba(hue, mix_white=0.30))
    deep = material("deep", rgba(hue, mix_black=0.42))
    cube((0, 0, -0.30), (1.30, 1.05, 1.05), body)
    # 4-sided cone = a hip roof; rotated 45° so a flat face points at the camera.
    cone((0, 0, 0.52), 1.15, 0.0, 0.85, roof, rot=(0, 0, math.radians(45)))
    cube((0, -0.55, -0.52), (0.52, 0.10, 0.62), deep, bevel=0.06)  # door


def build_pets(hue):
    pad = material("pad", rgba(hue))
    toe = material("toe", rgba(hue, mix_white=0.22))
    ball((0, 0, -0.46), (1.42, 0.95, 0.92), pad)
    for x, z, s in ((-0.72, 0.30, 0.46), (-0.25, 0.60, 0.48), (0.25, 0.60, 0.48), (0.72, 0.30, 0.46)):
        ball((x, -0.05, z), (s, s * 0.8, s * 1.15), toe)


def build_appointments(hue):
    body = material("body", rgba(hue))
    head = material("head", rgba(hue, mix_white=0.28))
    deep = material("deep", rgba(hue, mix_black=0.40))
    cube((0, 0, -0.22), (1.55, 0.42, 1.35), body)
    cube((0, -0.02, 0.62), (1.58, 0.44, 0.42), head)
    for x in (-0.45, 0.45):
        cylinder((x, -0.06, 0.88), 0.11, 0.30, deep, rot=(0, 0, 0))
    cube((0, -0.24, -0.30), (0.52, 0.06, 0.42), deep, bevel=0.03)  # date block


def build_messages(hue):
    body = material("body", rgba(hue))
    deep = material("deep", rgba(hue, mix_black=0.42))
    cube((0, 0, 0.12), (1.72, 0.46, 1.18), body, bevel=0.22)
    cone((-0.42, 0, -0.66), 0.38, 0.0, 0.48, body, rot=(math.radians(180), 0, math.radians(45)))
    for x in (-0.42, 0.0, 0.42):
        ball((x, -0.24, 0.16), (0.26, 0.14, 0.26), deep)


def build_more(hue):
    body = material("body", rgba(hue))
    for x in (-0.72, 0.0, 0.72):
        ball((x, 0, 0), (0.62, 0.62, 0.62), body)


BUILDERS = {
    "home": build_home,
    "pets": build_pets,
    "appointments": build_appointments,
    "messages": build_messages,
    "more": build_more,
}


# --- scene ---------------------------------------------------------------
def light(name, loc, energy, size, color=(1, 1, 1)):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    bpy.context.collection.objects.link(obj)
    obj.rotation_euler = _aim(loc)
    return obj


def _aim(loc):
    x, y, z = loc
    return (math.atan2(math.hypot(x, y), z), 0, math.atan2(y, x) + math.pi / 2)


def setup():
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 128
    scene.eevee.use_raytracing = True
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = PX
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"  # keep the brand hues literal

    bpy.ops.object.camera_add(location=(2.1, -6.4, 2.3))
    cam = bpy.context.object
    cam.data.type = "ORTHO"
    cam.rotation_euler = _aim(cam.location)
    scene.camera = cam

    # Key from the upper left, cool fill from the right, rim from behind: the
    # three-point setup that gives each face its own value.
    light("key", (-3.4, -3.6, 5.2), 900, 6, (1.0, 0.97, 0.93))
    light("fill", (4.6, -3.0, 0.6), 260, 7, (0.93, 0.95, 1.0))
    light("rim", (-1.4, 4.4, 3.4), 420, 4)

    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.55, 0.58, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    scene.world = world
    return cam


# Fit the camera to whatever was just built, so five differently-shaped icons
# land at the same visual weight without hand-tuned zoom per icon.
def frame(cam, margin=1.06):
    inv = cam.matrix_world.inverted()
    half = 0.0
    for o in bpy.context.scene.objects:
        if o.type != "MESH":
            continue
        for corner in o.bound_box:
            v = inv @ (o.matrix_world @ Vector(corner))
            half = max(half, abs(v.x), abs(v.y))
    cam.data.ortho_scale = half * 2 * margin


os.makedirs(OUT, exist_ok=True)
only = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
for name, build in BUILDERS.items():
    if only and name not in only:
        continue
    clear()
    cam = setup()
    build(HUES[name])
    frame(cam)
    bpy.context.scene.render.filepath = os.path.join(OUT, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", name)
