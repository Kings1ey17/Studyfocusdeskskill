"""Render from repo root with Blender 4.3's bpy. See tools/studio/README.md."""

import os
import random

import bpy as b
from pathlib import Path
from math import cos, sin, pi, radians as rad
from mathutils import Vector

random.seed(11)
b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
root = Path(__file__).resolve().parents[2] / "public"
out = Path(os.environ.get("STUDIO_OUT", root / "studio"))
out.mkdir(exist_ok=True)
r = s.render
r.engine = "CYCLES"
r.resolution_x = int(os.getenv("WIDTH", 1840))
r.resolution_y = int(r.resolution_x * 0.625)
r.resolution_percentage = 100
r.film_transparent = True
r.image_settings.file_format = "WEBP"
r.image_settings.quality = 96
r.image_settings.color_mode = "RGBA"
r.threads_mode = "FIXED"
r.threads = 2
s.cycles.samples = int(os.getenv("SPP", 8))
s.cycles.use_denoising = True
s.cycles.max_bounces = 7
s.cycles.diffuse_bounces = 2
s.cycles.glossy_bounces = 3
s.cycles.transmission_bounces = 7
s.cycles.sample_clamp_indirect = 5
s.cycles.caustics_reflective = False
s.cycles.caustics_refractive = False
s.cycles.blur_glossy = 0.6
s.view_settings.view_transform = "AgX"
s.view_settings.look = "AgX - Medium High Contrast"
s.world = b.data.worlds.new("Surround")
s.world.use_nodes = True
s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.14, 0.16, 0.20, 1)


def rgb(hexval):
    return tuple((int(hexval[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)


def mat(name, col, rough=0.45, metal=0, bump=0, scale=500, emission=0, glass=0):
    m = b.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    node = nt.nodes.get("Principled BSDF")
    inp = node.inputs
    inp["Base Color"].default_value = rgb(col)
    inp["Metallic"].default_value = metal
    inp["Roughness"].default_value = rough
    if emission:
        inp["Emission Color"].default_value = rgb(col)
        inp["Emission Strength"].default_value = emission
    if glass:
        inp["Transmission Weight"].default_value = 1
        inp["IOR"].default_value = glass
    if bump:
        tex = nt.nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = scale
        tex.inputs["Detail"].default_value = 2
        coords = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(coords.outputs["Object"], tex.inputs["Vector"])
        n = nt.nodes.new("ShaderNodeBump")
        n.inputs["Strength"].default_value = bump
        n.inputs["Distance"].default_value = 0.001
        nt.links.new(tex.outputs["Fac"], n.inputs["Height"])
        nt.links.new(n.outputs["Normal"], inp["Normal"])
        mix = nt.nodes.new("ShaderNodeMixRGB")
        mix.inputs[1].default_value = tuple(c * (1 - bump * 1.77) for c in rgb(col))
        mix.inputs[2].default_value = tuple(c * (1 + bump * 1.77) for c in rgb(col))
        nt.links.new(tex.outputs["Fac"], mix.inputs[0])
        nt.links.new(mix.outputs[0], inp["Base Color"])
    return m


def obj(name, data, loc):
    o = b.data.objects.new(name, data)
    s.collection.objects.link(o)
    o.location = loc
    return o


def mesh(name, verts, faces, loc, m):
    d = b.data.meshes.new(name)
    d.from_pydata(verts, [], faces)
    d.update()
    d.materials.append(m)
    return obj(name, d, loc)


def finish(o, edge, segments=4):
    if edge:
        for face in o.data.polygons:
            face.use_smooth = True
        mod = o.modifiers.new("Machined edge", "BEVEL")
        mod.width = edge
        mod.segments = segments
        mod.harden_normals = True
        o.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return o


def block(loc, size, m, edge=0.001, ang=0, name=None):
    a, c, d = [v * 0.5 for v in size]
    v = [
        (x * a, y * c, z * d)
        for z in (-1, 1)
        for x, y in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    ]
    f = [(3, 2, 1, 0), (4, 5, 6, 7)] + [
        (i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)
    ]
    o = finish(mesh(name or m.name, v, f, loc, m), edge)
    o.rotation_euler[2] = ang
    return o


def lathe(loc, profile, m, n=48, axis="Z", name=None):
    v = [
        (a * cos(j * 2 * pi / n), a * sin(j * 2 * pi / n), h)
        for a, h in profile
        for j in range(n)
    ]
    last = len(v) - n
    f = [tuple(reversed(range(n))), tuple(range(last, len(v)))]
    for i in range(0, last, n):
        for j in range(n):
            a = i + j
            c = i + (j + 1) % n
            f.append((a, c, c + n, a + n))
    o = mesh(name or m.name, v, f, loc, m)
    for p in list(o.data.polygons)[2:]:
        p.use_smooth = True
    if axis == "Y":
        o.rotation_euler[0] = pi / 2
    if axis == "X":
        o.rotation_euler[1] = pi / 2
    return o


def cyl(loc, a, h, m, edge=0.0005, axis="Z", n=48):
    return finish(lathe(loc, [(a, -h / 2), (a, h / 2)], m, n, axis), edge, 3)


def rod(p, q, a, m):
    t = Vector(q) - Vector(p)
    o = cyl((Vector(q) + Vector(p)) * 0.5, a, t.length, m, 0.0003, n=24)
    o.rotation_euler = t.to_track_quat("Z", "Y").to_euler()
    return o


def ellipsoid(loc, dim, m):
    o = lathe(
        loc,
        [
            (cos(j * pi / 28) * dim[0], sin(j * pi / 28) * dim[2])
            for j in range(-14, 15)
        ],
        m,
    )
    o.scale.y = dim[1] / dim[0]
    return o


fonts = {}


def font(name):
    if name not in fonts:
        fonts[name] = b.data.fonts.load(
            os.getenv("FONT_DIR", "/usr/share/fonts/truetype/liberation")
            + "/Liberation"
            + name
            + ".ttf"
        )
    return fonts[name]


def label(txt, loc, size, m, face="Sans-Bold", align="CENTER", top=False):
    d = b.data.curves.new("Print", "FONT")
    d.body = txt
    d.size = size
    d.align_x = align
    d.align_y = "CENTER"
    d.font = font(face)
    d.resolution_u = 5
    d.materials.append(m)
    o = obj(txt, d, loc)
    if not top:
        o.rotation_euler[0] = pi / 2
    return o


def light(name, loc, target, power, color, w, h):
    d = b.data.lights.new(name, "AREA")
    d.energy = power
    d.color = rgb(color)[:3]
    d.shape = "RECTANGLE"
    d.size = w
    d.size_y = h
    o = obj(name, d, loc)
    o.rotation_euler = (
        (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    )
    return o


def texplane(loc, width, height):
    m = mat("Daylight reflection", "ffffff")
    nt = m.node_tree
    t = nt.nodes.new("ShaderNodeTexImage")
    n = nt.nodes.new("ShaderNodeEmission")
    n.inputs[1].default_value = 1.4
    nt.links.new(t.outputs[0], n.inputs[0])
    nt.links.new(n.outputs[0], nt.nodes["Material Output"].inputs[0])
    o = mesh(
        "Exterior",
        [
            (-width, 0, -height),
            (width, 0, -height),
            (width, 0, height),
            (-width, 0, height),
        ],
        [(0, 1, 2, 3)],
        loc,
        m,
    )
    uv = o.data.uv_layers.new()
    for j, p in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[j].uv = p
    o.visible_camera = False
    o.visible_shadow = False
    o.visible_diffuse = False
    return t


black = mat("Anodised black", "191c22", 0.32, 0.6)
rubber = mat("Rubber", "101017", 0.56)
absblack = mat("ABS graphite", "26272b", 0.4)
al = mat("Satin aluminium", "b6bcc1", 0.32, 0.83)
silver = mat("Silver", "e1e4e8", 0.24, 0.74)
chrome = mat("Chrome", "dadfe4", 0.12, 1)
ceramic = mat("Ivory ABS", "eeede8", 0.31)
wall = mat("Warm plaster", "a7a7a6", 0.87, 0, 0.1, 344)
desk = mat("Fenix graphite", "424244", 0.48, 0.14, 0.1, 390)
felt = mat("Marl felt", "aaa9a7", 0.88, 0, 0.56, 425)
ink = mat("Ink", "0d0e13", 0.7)
paper = mat("Uncoated", "f0efe9", 0.65, 0, 0.045, 240)
blue = mat("Ultramarine", "153489", 0.61)
opal = mat("Diffuser", "fff9ee", 0.33, 0, emission=6)
gl = mat("Smoked glass", "e4e8ea", 0.04, 0, glass=1.5)
led = mat("Signal", "39ff33", 0.26, 0, emission=0.64)
# A perspective camera with lens shift keeps the verticals parallel.
cam = obj("Seated", b.data.cameras.new("Seated"), (0, -1.58, 0.525))
s.camera = cam
cam.rotation_euler[0] = pi / 2
cam.data.lens = 36
cam.data.shift_y = -0.134
# plaster return and floor-to-ceiling glazing
block((0.822, 0.54, 0.5), (2.726, 0.10, 3), wall, 0.004)
block((1.31, 0, 0.5), (0.06, 3, 3), wall)
block((0, 0, -0.8), (4, 4, 0.05), wall)
for x, y, w, d, m in [
    (-0.566, 0.528, 0.052, 0.108, black),
    (-0.595, 0.50, 0.008, 0.06, al),
    (-0.604, 0.541, 0.015, 0.05, black),
    (-0.551, 0.479, 0.018, 0.027, absblack),
    (-1.072, 0.53, 0.032, 0.084, black),
]:
    block((x, y, 0.35), (w, d, 2.4), m, 0.0015)
block((-0.97, 0.51, 0.055), (0.83, 0.12, 0.042), black, 0.002)
block((-0.97, 0.45, 0.076), (0.83, 0.04, 0.007), al)
reflection = texplane((-0.65, 0.71, 0.41), 1.1, 0.62)
# Table, dense felt desk pad
block((0, 0, -0.021), (1.96, 0.87, 0.042), desk, 0.007)
block((0, -0.147, 0.0026), (1.008, 0.456, 0.0052), felt, 0.0024)
# Monitor, suspended light, riser
block((0, 0.233, 0.34), (0.776, 0.042, 0.455), black, 0.009)
block((0, 0.209, 0.34), (0.771, 0.009, 0.448), ink, 0.004)
block(
    (0, 0.203, 0.34),
    (0.750, 0.004, 0.427),
    mat("Panel", "eaeae8", 0.34, emission=0.46),
    0.002,
)
block((0, 0.334, 0.308), (0.066, 0.047, 0.577), al, 0.005)
block((0, 0.349, 0.618), (0.033, 0.038, 0.27), al, 0.003)
block((0, 0.178, 0.743), (0.033, 0.353, 0.023), al, 0.004)
block((0, 0.021, 0.734), (0.927, 0.091, 0.016), al, 0.006)
block((0, 0.020, 0.725), (0.914, 0.080, 0.005), opal, 0.002)
block((0, 0.227, 0.011), (0.658, 0.215, 0.017), al, 0.007)
block((0, 0.227, 0.004), (0.644, 0.205, 0.008), rubber, 0.003)
block((0, 0.157, 0.053), (0.184, 0.054, 0.067), black, 0.006)
block((0, 0.129, 0.053), (0.172, 0.004, 0.053), led, 0.002)
for x in (-0.225, 0.225):
    block((x, 0.201, 0.064), (0.10, 0.11, 0.091), absblack, 0.022)
    for a, dep, m in [
        (0.039, 0.144, black),
        (0.036, 0.142, rubber),
        (0.029, 0.14, black),
        (0.024, 0.139, rubber),
        (0.014, 0.138, absblack),
    ]:
        cyl((x, dep, 0.065), a, 0.004, m, 0.001, "Y")
# Lighting sources
window = light(
    "Window", (-0.86, 0.442, 0.61), (0.02, -0.11, 0.215), 29, "fff0de", 0.85, 1.22
)
soft = light("Bounce", (0.76, -1.12, 1.1), (0.12, 0.2, 0.13), 12, "edf3ff", 1.42, 1.12)
practical = light("Task", (0, 0.02, 0.718), (0, -0.28, 0.0), 9, "fff8ed", 0.83, 0.069)
sun = light("Low sun", (-1.4, 1.5, 1), (0.13, -0.4, 0.05), 75, "ffe2b6", 0.18, 0.18)


# Typographic prints sit at three different distances from the wall.
def print_frame(x, y, z, w, h):
    block((x, y + 0.012, z), (w + 0.018, 0.022, h + 0.018), black, 0.002)
    block((x, y - 0.0005, z), (w, 0.004, h), paper)


print_frame(-0.324, 0.459, 0.608, 0.389, 0.547)
label("”", (-0.49, 0.454, 0.646), 0.32, ink, align="LEFT")
for j, word in enumerate(("make", "time", "count")):
    z = 0.57 - 0.034 * j
    label(word, (-0.503, 0.453, z), 0.021, ink, align="LEFT")
    block((-0.38, 0.454, z), (0.091, 0.001, 0.016), ink, 0)
label(
    "STUDIES   IN   TIME       /       01",
    (-0.48, 0.454, 0.843),
    0.011,
    ink,
    align="LEFT",
)
print_frame(0.357, 0.448, 0.347, 0.384, 0.525)
block((0.357, 0.444, 0.376), (0.325, 0.002, 0.407), blue, 0)
label("Bleu  de  nuit", (0.362, 0.444, 0.154), 0.029, ink, "Serif-Italic")
label("M U S É E    D E S    A R T S", (0.362, 0.444, 0.124), 0.009, ink)
print_frame(0.744, 0.426, 0.43, 0.346, 0.501)
block((0.735, 0.421, 0.57), (0.236, 0.002, 0.133), ink, 0)
block((0.735, 0.419, 0.565), (0.148, 0.002, 0.078), paper, 0.001)
block((0.735, 0.416, 0.555), (0.136, 0.002, 0.047), absblack, 0)
for a, m in [
    (0.042, ink),
    (0.037, paper),
    (0.033, black),
    (0.028, absblack),
    (0.02, ink),
    (0.014, black),
]:
    cyl((0.755, 0.410 + a * 0.11, 0.563), a, 0.001, m, 0.0001, "Y")
cyl((0.696, 0.413, 0.588), 0.008, 0.001, ink, 0, "Y")
label("IN FOCUS", (0.735, 0.421, 0.46), 0.061, ink)
label("Observations on light", (0.735, 0.421, 0.412), 0.034, ink, "Serif-Italic")
label("AND   THE   PASSAGE   OF   TIME", (0.735, 0.421, 0.377), 0.017, ink)
label("N° 04", (0.735, 0.421, 0.308), 0.094, ink, "Serif-Regular")


# Compact mechanical keyboard. Each row has actual gaps, stepped keycaps and legends.
def keyboard(x, y, z, body, cap):
    block((x, y, z + 0.006), (0.372, 0.142, 0.012), body, 0.004)
    block((x, y, z + 0.011), (0.366, 0.135, 0.005), rubber, 0.002)
    rows = [
        "esc 1 2 3 4 5 6 7 8 9 0 - = back del",
        "tab Q W E R T Y U I O P [ ] / ins",
        "caps A S D F G H J K L ; ' enter pg",
        "shift Z X C V B N M , . ? shift ^ end",
        "ctrl alt cmd _ cmd alt fn < v >",
    ]
    units = {
        "back": 2,
        "tab": 1.5,
        "/": 1.5,
        "caps": 1.85,
        "enter": 2.15,
        "shift": 1.5,
        "_": 6.25,
        "ctrl": 1.5,
        "alt": 1.25,
        "cmd": 1.5,
        "fn": 1.25,
    }
    for j, line in enumerate(rows):
        keys = line.split()
        unit = 0.357 / sum(units.get(k, 1) for k in keys)
        left = x - 0.1785
        for k in keys:
            w = units.get(k, 1) * unit
            u = left + w / 2
            left += w
            p = y + 0.051 - j * 0.0255
            h = z + 0.022 - j * 0.0009
            block((u, p, h - 0.005), (w - 0.0018, 0.023, 0.011), cap, 0.002)
            if k != "_" and body == al:
                label(
                    k,
                    (u, p, h + 0.00055),
                    0.007 if len(k) > 1 else 0.009,
                    paper,
                    top=True,
                )


keyboard(-0.014, -0.173, 0.0053, al, absblack)
# Sculpted mouse with a recessed scroll wheel.
x, y = 0.289, -0.197
for z, m, scale in [(0.0052, rubber, 0.985), (0.010, al, 1)]:
    o = lathe(
        (x, y, z),
        [
            (0.031, 0),
            (0.035, 0.003),
            (0.036, 0.009),
            (0.035, 0.014),
            (0.032, 0.02),
            (0.027, 0.026),
            (0.018, 0.031),
            (0.001, 0.034),
        ],
        m,
    )
    o.scale = (scale, 1.78 * scale, 1 if m == al else 0.32)
    o.rotation_euler[2] = -0.11
ellipsoid((x + 0.002, y + 0.023, 0.04), (0.005, 0.015, 0.003), rubber)
cyl((x + 0.002, y + 0.023, 0.038), 0.008, 0.005, absblack, 0.001, "X")
# Tablet, stylus and a glass surface reflecting the task lamp.
x, y = -0.351, -0.151
block((x, y, 0.0105), (0.212, 0.292, 0.01), black, 0.004, ang=-0.082)
block(
    (x, y, 0.016),
    (0.21, 0.29, 0.003),
    mat("Display glass", "10121a", 0.095, 0.49),
    0.0014,
    ang=-0.082,
)
rod((-0.256, -0.251, 0.022), (-0.241, -0.073, 0.022), 0.0043, ceramic)
block((x - 0.009, y - 0.117, 0.0177), (0.056, 0.0017, 0.0003), al, 0.0001, -0.082)
# Silver stacked Hi-Fi separates, platter, drive, dials, small pilot LEDs.
x, y = -0.567, 0.238
for z, h in [(0.011, 0.079), (0.097, 0.089)]:
    for dx in [-0.119, 0.119]:
        cyl((x + dx, 0.147, z - 0.0055), 0.012, 0.012, rubber)
    block((x, y, z + h * 0.5), (0.296, 0.237, h), al, 0.006)
    block((x, 0.118, z + h * 0.5), (0.294, 0.007, h - 0.003), silver, 0.003)
for j in range(2):
    for k in range(10):
        block(
            (x - 0.108 + j * 0.154 + k * 0.006, y, 0.186),
            (0.002, 0.165, 0.001),
            black,
            0.0004,
        )
block((x - 0.041, 0.112, 0.145), (0.185, 0.007, 0.062), black, 0.003)
block((x - 0.043, 0.108, 0.146), (0.142, 0.002, 0.006), rubber, 0)
label("D I G I T A L      /      A U D I O", (x - 0.055, 0.106, 0.161), 0.007, ceramic)
for dx, z, a in [
    (0.093, 0.145, 0.027),
    (0.093, 0.052, 0.034),
    (-0.118, 0.05, 0.012),
    (-0.072, 0.051, 0.016),
    (-0.027, 0.051, 0.016),
    (0.018, 0.051, 0.016),
]:
    for radius, dy, h, m in [
        (a, 0.113, 0.004, black),
        (a * 0.93, 0.103, 0.018, al),
        (a * 0.89, 0.093, 0.002, silver),
    ]:
        cyl((x + dx, dy, z), radius, h, m, 0.00065, "Y")
    block((x + dx, 0.091, z + 0.62 * a), (0.001, 0.001, 0.41 * a), black, 0)
cyl((x + 0.131, 0.113, 0.143), 0.002, 0.004, led, 0.0003, "Y")
label("STEREO   AMPLIFIER      A  /  02", (x - 0.054, 0.113, 0.079), 0.007, black)
# Clear acrylic drawers and keyboard collection
rack_offset = 0.046 if os.getenv("CAMERA") == "side" else 0
x, y = 0.577 + rack_offset, 0.218
for j in range(2):
    z = 0.004 + j * 0.105
    for u in [z, z + 0.102]:
        block((x, y, u), (0.387, 0.225, 0.005), black, 0.001)
    for dx in [0.191, -0.191]:
        block((x + dx, y, z + 0.051), (0.004, 0.224, 0.101), gl)
    block((x, 0.105, z + 0.051), (0.38, 0.003, 0.097), gl)
    keyboard(x, 0.215, z + 0.008, black, absblack if j == 0 else ceramic)
    cyl((x, 0.095, z + 0.077), 0.012, 0.019, chrome, 0.001, "Y")
    cyl((x, 0.085, z + 0.077), 0.009, 0.003, al, 0.001, "Y")
    for dx in (-0.135, 0.135):
        block((x + dx, 0.099, z + 0.011), (0.044, 0.009, 0.018), black, 0.0015)
        for v in (-0.014, 0.014):
            cyl((x + dx + v, 0.094, z + 0.011), 0.002, 0.002, al, 0.0004, "Y")
# Gamepad, two tapered palm rests, analog controls and D-pad
x, y, z = 0.518 + rack_offset, 0.183, 0.272
block((x, y, z), (0.15, 0.077, 0.066), ceramic, 0.029)
for sign in (-1, 1):
    o = ellipsoid((x + sign * 0.064, y, z - 0.005), (0.033, 0.044, 0.054), ceramic)
    o.rotation_euler[1] = -sign * 0.33
for dx, dz in [(-0.061, 0.013), (0.025, -0.009)]:
    cyl((x + dx, y - 0.039, z + dz), 0.015, 0.008, black, 0.001, "Y")
    cyl((x + dx, y - 0.045, z + dz), 0.007, 0.013, rubber, 0.001, "Y")
    cyl((x + dx, y - 0.053, z + dz), 0.012, 0.005, absblack, 0.002, "Y")
for a in [0, pi / 2, pi, pi * 1.5]:
    ellipsoid(
        (x + 0.059 + 0.012 * cos(a), y - 0.042, z + 0.011 + 0.012 * sin(a)),
        (0.005, 0.005, 0.005),
        black,
    )
for w, h in [(0.026, 0.009), (0.009, 0.026)]:
    block((x - 0.025, y - 0.04, z - 0.009), (w, 0.009, h), black, 0.001)
cyl((x, y - 0.039, z + 0.017), 0.006, 0.004, al, 0.0005, "Y")
# Double-wall glass tumbler with liquid, coaster and a pencil cup.
x, y = 0.576, -0.09
cyl((x, y, 0.003), 0.062, 0.006, black, 0.002)
lathe(
    (x, y, 0.006),
    [
        (0.036, 0),
        (0.041, 0.003),
        (0.044, 0.147),
        (0.043, 0.149),
        (0.041, 0.149),
        (0.04, 0.148),
        (0.037, 0.016),
        (0.032, 0.013),
    ],
    mat("Clear", "f4f7ff", 0.024, glass=1.48),
)
cyl((x, y, 0.055), 0.038, 0.073, mat("Water", "e4f2fb", 0.02, glass=1.333), 0.002)
x, y = -0.563, -0.025
lathe(
    (x, y, 0),
    [
        (0.039, 0),
        (0.044, 0.004),
        (0.041, 0.102),
        (0.04, 0.103),
        (0.038, 0.103),
        (0.037, 0.003),
    ],
    al,
)
for j in range(6):
    dx, dy = [random.uniform(-0.032, 0.032) for i in range(2)]
    rod(
        (x - dx * 0.5, y - dy * 0.5, 0.004),
        (x + dx * 1.51, y + dy * 1.5, random.uniform(0.145, 0.199)),
        0.0046,
        [black, chrome, ceramic][j % 3],
    )
# Bound notebook in the near left corner.
for z, h, m in [(0.002, 0.004, black), (0.014, 0.02, paper), (0.026, 0.004, black)]:
    block((-0.609, -0.255, z), (0.173, 0.213, h), m, 0.002, 0.125)
label("NOTES", (-0.587, -0.216, 0.0282), 0.028, paper, top=True).rotation_euler[2] = (
    0.125
)


# Vertical softbox for narrow highlights on the glass and polished edges.
light("Rim", (1.19, -0.33, 0.59), (0.48, 0.1, 0.15), 4, "e9efff", 0.075, 1.1)
for dx in [-0.225, 0.225]:
    cyl((dx, 0.134, 0.046), 0.001, 0.002, al, 0.0002, "Y")
for j in range(2):
    z = 0.004 + j * 0.105
    for dx in [-0.188, 0.188]:
        block(
            (0.577 + rack_offset + dx, 0.103, z + 0.05),
            (0.002, 0.003, 0.096),
            chrome,
            0.0005,
        )
    block((0.577 + rack_offset, 0.103, z + 0.095), (0.38, 0.002, 0.001), chrome, 0.0003)
for j in range(4):
    cyl((-0.593 + j * 0.011, 0.106, 0.131), 0.0017, 0.003, al, 0.0003, "Y")


# Window key, fill, sunlight position, emitter diameter and energy
presets = {
    "alpine_morning": ("fff4dc", 29, 14, (-1.51, 1.75, 1.07), 0.24, 90, "ffd197"),
    "kyoto_rain": ("def4d8", 17, 10, (-1, 1.4, 1.3), 1.25, 6, "e6ffde"),
    "coastal_sunset": ("ffbd88", 19, 8, (-1.14, 1.7, 0.76), 0.15, 123, "ffac61"),
    "nordic_snow": ("a6caff", 18, 5, (-1.31, 1.6, 1.34), 1.5, 3, "b1ceff"),
    "sakura_lake": ("ffe5e7", 26, 15, (-1.32, 1.6, 1.16), 0.69, 25, "ffe0d7"),
}
side = os.getenv("CAMERA") == "side"
if side:
    cam.location = (0.88, -1.44, 0.59)
    cam.rotation_euler[2] = rad(29.5)
    cam.data.lens = 37
    cam.data.shift_y = -0.177
    # Finish the left wall return visible from beside the desk.
    block((-1.98, 0.51, 0.055), (1.21, 0.12, 0.042), black, 0.002)
    block((-1.98, 0.45, 0.076), (1.21, 0.04, 0.007), al)
    block((-1.55, 0.53, -0.53), (2.0, 0.08, 1.13), wall)
    block((-1.755, 0.51, 0.51), (0.036, 0.09, 2), black, 0.003)
    # A compact tower under the window. Red rings sit behind smoked glazing.
    x, y = -0.832, 0.224
    block((x, y, 0.161), (0.189, 0.313, 0.3), black, 0.005)
    block((x, 0.064, 0.161), (0.187, 0.01, 0.297), absblack, 0.002)
    for z in [0.098, 0.229]:
        cyl((x, 0.056, z), 0.064, 0.005, rubber, 0.001, "Y")
        cyl(
            (x, 0.051, z),
            0.055,
            0.004,
            mat("Rotor light", "f02539", 0.24, 0.5, emission=0.8),
            0.001,
            "Y",
        )
        cyl((x, 0.046, z), 0.05, 0.008, absblack, 0.001, "Y")
        for j in range(10):
            a = j * pi * 0.2
            o = ellipsoid(
                (x + 0.034 * cos(a), 0.04, z + 0.034 * sin(a)),
                (0.02, 0.004, 0.009),
                black,
            )
            o.rotation_euler[1] = -0.41 - a
        cyl((x, 0.034, z), 0.018, 0.007, black, 0.001, "Y")
    block((x, 0.028, 0.162), (0.191, 0.004, 0.301), gl)
    for dx in (-0.086, 0.086):
        block((x + dx, 0.04, 0.161), (0.011, 0.049, 0.3), black)
    for j in range(16):
        block(
            (x + 0.095, y - 0.058 + j * 0.009, 0.161), (0.001, 0.004, 0.212), rubber, 0
        )
    block((x, y, 0.007), (0.17, 0.275, 0.014), rubber, 0.004)
    # Foreground chair back, separated from the desk edge.
    upholstered = mat("Chair", "222327", 0.77, 0, 0.31, 480)
    o = block((-0.21, -0.665, -0.122), (0.53, 0.139, 0.65), upholstered, 0.065, -0.42)
    o.rotation_euler[0] = 0.13
    o = block((-0.237, -0.699, 0.18), (0.32, 0.16, 0.116), rubber, 0.05, -0.42)
b.context.view_layer.update()
for name in os.getenv("VIEWS", "alpine_morning").split(","):
    color, key, fill, pos, size, energy, tint = presets[name]
    reflection.image = b.data.images.load(str(root / "wallpapers" / (name + ".jpg")))
    window.data.energy = key
    window.data.color = rgb(color)[:3]
    soft.data.energy = fill
    sun.location = pos
    sun.rotation_euler = (
        (Vector((0.1, -0.45, 0)) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    )
    sun.data.size = sun.data.size_y = size
    sun.data.energy = energy
    sun.data.color = rgb(tint)[:3]
    for state in os.getenv("LIGHTS", "on").split(","):
        is_on = state == "on"
        practical.data.energy = 10 if is_on else 0
        opal.node_tree.nodes["Principled BSDF"].inputs[
            "Emission Strength"
        ].default_value = (6 if is_on else 0)
        r.filepath = str(
            out / (("side-" if side else "") + name + "-" + state + ".webp")
        )
        b.ops.render.render(write_still=True)
