"""Render from repo root with Blender 4.3's bpy. See tools/studio/README.md."""

import os

import bpy as b
from pathlib import Path
from math import cos, sin, pi, radians as rad
from mathutils import Vector

b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
root = Path(__file__).resolve().parents[2] / "public"
out = Path(os.environ.get("STUDIO_OUT", root / "studio"))
out.mkdir(exist_ok=True)
r = s.render
r.engine = "CYCLES"
r.resolution_x = int(os.getenv("WIDTH", 1920))
r.resolution_y = int(r.resolution_x * 0.625)
r.resolution_percentage = 100
r.film_transparent = True
r.image_settings.file_format = "WEBP"
r.image_settings.quality = 96
r.image_settings.color_mode = "RGBA"
r.threads_mode = "FIXED"
r.threads = int(os.getenv("THREADS", 4))
s.cycles.samples = int(os.getenv("SPP", 8))
s.cycles.use_adaptive_sampling = True
s.cycles.adaptive_threshold = float(os.getenv("NOISE_THRESHOLD", 0.02))
s.cycles.use_denoising = os.getenv("NO_DENOISE", "0") != "1"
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
s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.052, 0.060, 0.074, 1)


def rgb(hexval):
    return tuple((int(hexval[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)


def mat(name, col, rough=0.45, metal=0, bump=0, scale=500, emission=0):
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


def label(txt, loc, size, m):
    d = b.data.curves.new("Print", "FONT")
    d.body = txt
    d.size = size
    d.align_x = "CENTER"
    d.align_y = "CENTER"
    d.font = font("Sans-Bold")
    d.resolution_u = 5
    d.materials.append(m)
    o = obj(txt, d, loc)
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
al = mat("Satin aluminium", "b6bcc1", 0.32, 0.83)
silver = mat("Silver", "e1e4e8", 0.24, 0.74)
chrome = mat("Chrome", "dadfe4", 0.12, 1)
ceramic = mat("Ivory ABS", "eeede8", 0.31)
presets = {
    "alpine_morning": ("fff4dc", 29, 14, (-1.51, 1.75, 1.07), 0.24, 90, "ffd197"),
    "kyoto_rain": ("def4d8", 17, 10, (-1, 1.4, 1.3), 1.25, 6, "e6ffde"),
    "coastal_sunset": ("ffbd88", 19, 8, (1.14, 1.7, 0.76), 0.15, 123, "ffac61"),
    "nordic_snow": ("a6caff", 18, 5, (-1.31, 1.6, 1.34), 1.5, 3, "b1ceff"),
    "sakura_lake": ("ffe5e7", 26, 15, (-1.32, 1.6, 1.16), 0.69, 25, "ffe0d7"),
}

# Right-handed world in metres. A shifted lens keeps the window jambs vertical.
cam = obj("Seated", b.data.cameras.new("Seated"), (0, -0.985, 0.33))
s.camera = cam
cam.rotation_euler[0] = pi / 2
cam.data.lens = 36
cam.data.shift_y = -0.21875
reflection = texplane((0, 0.61, 0.22), 0.80, 0.45)
window = light(
    "Overcast", (-0.4, 0.45, 0.53), (0, -0.13, 0.05), 10, "fff0de", 1.25, 0.8
)
soft = light("Bounce", (0.29, -1, 0.96), (0, 0.05, 0.13), 10, "fffaf4", 1.3, 1.2)
sun = light("Direct", (-1.5, 1.7, 1), (0, 0, 0), 85, "ffdcba", 0.2, 0.2)
light("Edge", (-0.76, -0.47, 0.4), (0, 0, 0.14), 2.7, "ffead4", 0.16, 0.75)
light("Ceiling", (0, 0.0, 1.05), (0, -0.05, 0), 3.6, "ffefeb", 0.95, 0.3)


def daylight(name):
    color, key, fill, pos, size, energy, tint = presets[name]
    reflection.image = b.data.images.load(
        str(root / "wallpapers" / (name + ".jpg")), check_existing=True
    )
    window.location.x = pos[0] * 0.28
    window.data.energy = key * 0.54
    window.data.color = rgb(color)[:3]
    soft.data.energy = fill * 0.69
    soft.data.color = rgb(color)[:3]
    sun.location = pos
    sun.rotation_euler = (
        (Vector((0, -0.18, 0)) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    )
    sun.data.size = sun.data.size_y = size
    sun.data.energy = energy * 0.71
    sun.data.color = rgb(tint)[:3]


def slab(loc, w, d, h, radius, m, fillet=0.00035, vertical=False):
    # Corner radius is independent of the much smaller polished edge bevel.
    loop = []
    for k, (a, c) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for j in range(11):
            angle = (k + j / 10) * pi / 2
            loop.append(
                (
                    (w / 2 - radius) * a + radius * cos(angle),
                    (d / 2 - radius) * c + radius * sin(angle),
                )
            )
    n = len(loop)
    verts = [(x, y, z) for z in (-h / 2, h / 2) for x, y in loop]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [
        (i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)
    ]
    o = finish(mesh(m.name, verts, faces, loc, m), fillet)
    if vertical:
        o.rotation_euler.x = pi / 2
    return o


def table():
    m = mat("Walnut", "663a26", 0.31)
    nt = m.node_tree
    bs = nt.nodes["Principled BSDF"].inputs
    bs["Specular IOR Level"].default_value = 0.31
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = b.data.images.load(str(root / "desks" / "desk_walnut.jpg"))
    coords = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(coords.outputs["Generated"], tex.inputs["Vector"])
    mul = nt.nodes.new("ShaderNodeMixRGB")
    mul.blend_type = "MULTIPLY"
    mul.inputs[0].default_value = 1
    mul.inputs[2].default_value = (0.54, 0.313, 0.204, 1)
    nt.links.new(tex.outputs[0], mul.inputs[1])
    nt.links.new(mul.outputs[0], bs["Base Color"])
    n = nt.nodes.new("ShaderNodeBump")
    n.inputs["Distance"].default_value = 0.00028
    n.inputs["Strength"].default_value = 0.32
    nt.links.new(tex.outputs[0], n.inputs["Height"])
    nt.links.new(n.outputs["Normal"], bs["Normal"])
    return block((0, -0.04, -0.021), (1.58, 0.844, 0.042), m, 0.003)


def glazing():
    bronze = mat("Blackened bronze", "49413a", 0.31, 0.77)
    for x in [-0.543, 0.543]:
        block((x, 0.469, 0.45), (0.021, 0.071, 1.4), bronze, 0.0015)
        block((x, 0.43, 0.45), (0.017, 0.008, 1.4), black, 0.001)
        block((x, 0.509, 0.45), (0.031, 0.011, 1.4), rubber)
    block((0, 0.473, 0.014), (2, 0.118, 0.038), black, 0.002)
    block((0, 0.428, 0.035), (2, 0.043, 0.008), bronze)
    block((0, 0.4, 0.010), (2, 0.028, 0.021), bronze, 0.0015)


alloy = mat("Starlight", "e5e1da", 0.335, 0.81, 0.025, 2000)
glass = mat("Black glass", "090b0d", 0.157, 0.1)
ink = mat("Graphite ink", "55534f", 0.56)


def keys(y, z, w, d):
    rows = [
        "esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 power",
        "` 1 2 3 4 5 6 7 8 9 0 - = delete",
        "tab Q W E R T Y U I O P [ ] /",
        "caps A S D F G H J K L ; ' return",
        "shift Z X C V B N M , . ? shift",
        "fn control option command _ command option < ^ >",
    ]
    units = {
        "esc": 1.5,
        "power": 1.5,
        "delete": 2,
        "tab": 1.5,
        "/": 1.5,
        "caps": 1.76,
        "return": 2.24,
        "shift": 2.5,
        "_": 5.5,
        "command": 1.25,
    }
    slab((0, y, z), w + 0.001, d + 0.001, 0.001, 0.005, ink)
    spacing = d / 6
    for row, line in enumerate(rows):
        unit = w / sum(units.get(k, 1) for k in line.split())
        left = -w * 0.5
        for key in line.split():
            width = units.get(key, 1) * unit
            x = left + width / 2
            left += width
            p = y + (2.5 - row) * spacing
            slab(
                (x, p, z + 0.0014),
                width - 0.0022,
                spacing - 0.0022,
                0.0028,
                0.0025,
                ceramic,
                0.00076,
            )
            if key == "power":
                cyl((x, p, z + 0.00282), 0.006, 0.00022, alloy, 0.00008)
            elif key != "_":
                label(key, (x, p, z + 0.00289), 0.0051 if len(key) > 1 else 0.0078, ink)


def laptop():
    # Unibody, milled palm rest, hinge, speaker perforations and etched trackpad.
    slab((0, -0.066, 0.00165), 0.369, 0.234, 0.0032, 0.016, rubber)
    slab((0, -0.066, 0.0078), 0.394, 0.256, 0.012, 0.016, alloy, 0.0041)
    slab((0, -0.066, 0.0135), 0.393, 0.255, 0.0012, 0.0155, silver, 0.00041)
    slab((0, -0.066, 0.0140), 0.392, 0.254, 0.0006, 0.015, alloy, 0.00026)
    slab((0, -0.1932, 0.013), 0.062, 0.004, 0.002, 0.0019, al)
    slab((0, -0.138, 0.01432), 0.161, 0.096, 0.00042, 0.006, ink, 0.00015)
    slab(
        (0, -0.138, 0.01454),
        0.1594,
        0.0945,
        0.00036,
        0.0055,
        mat("Etched glass", "c4c0bd", 0.41, 0.56),
        0.00013,
    )
    for x in (-0.1825, 0.1825):
        for j in range(7):
            block(
                (x + 0.00155 * (j - 3), -0.02, 0.01436),
                (0.0009, 0.109, 0.00009),
                ink,
                0,
            )
    keys(-0.020, 0.0144, 0.340, 0.122)
    cyl((0, 0.053, 0.016), 0.0055, 0.356, black, 0.0008, "X")
    for x in (-0.151, 0.151):
        cyl((x, 0.0525, 0.016), 0.0057, 0.05, alloy, 0.0006, "X")
    # Lid leans six degrees away. The same transform is applied to the live display.
    pivot = obj("Hinge", None, (0, 0.056, 0.016))
    pivot.rotation_euler.x = -rad(6)
    for o in [
        slab((0, 0.000, 0.126), 0.394, 0.252, 0.006, 0.014, alloy, 0.0023, True),
        slab((0, -0.0032, 0.126), 0.392, 0.25, 0.0013, 0.013, black, 0.00051, True),
        slab((0, -0.004, 0.126), 0.39, 0.248, 0.00073, 0.012, glass, 0.00032, True),
        cyl((0, -0.00442, 0.2465), 0.002, 0.00024, black, 0.00009, "Y"),
        cyl(
            (0, -0.00461, 0.2465),
            0.00114,
            0.0002,
            mat("Lens", "203243", 0.07, 0.65),
            0.00006,
            "Y",
        ),
    ]:
        o.parent = pivot


def render(name):
    r.filepath = str(out / (name + ".webp"))
    b.ops.render.render(write_still=True)


blend = os.getenv("STUDIO_BLEND")
if not blend and not os.getenv("PROPS"):
    glazing()
    table()
    room = set(s.objects)
    laptop()
    parts = set(s.objects) - room
    lid = {o for o in parts if o.parent}
    for name in os.getenv("VIEWS", "alpine_morning").split(","):
        daylight(name)
        # Preserve material bounces between the two halves, but split their
        # primary visibility so the app can move the computer on the table.
        for o in parts:
            o.hide_render = True
        for o in room:
            if o.type == "MESH" and o.name != "Exterior":
                o.visible_camera = True
        r.use_border = False
        render("room-" + name)
        for o in room:
            if o.type == "MESH":
                o.visible_camera = False
        for o in parts:
            o.hide_render = False
        r.use_border = r.use_crop_to_border = True
        for label_id, show, bounds in [
            ("lid", lid, (0.30, 0.225, 0.70, 0.65)),
            ("base", parts - lid, (0.24, 0.60, 0.76, 0.84)),
        ]:
            for o in parts:
                o.visible_camera = o in show
            a, top, c, bottom = bounds
            r.border_min_x, r.border_max_x = a, c
            r.border_min_y, r.border_max_y = 1 - bottom, 1 - top
            render(f"{label_id}-{name}")


brass = mat("Champagne", "c39d68", 0.25, 0.79)
porcelain = mat("Bisque", "dad3c2", 0.34, 0.06, 0.08, 500)


def lamp(x, y, lit):
    cyl((x, y, 0.002), 0.045, 0.003, rubber)
    lathe(
        (x, y, 0),
        [
            (0.046, 0.003),
            (0.047, 0.005),
            (0.047, 0.008),
            (0.045, 0.011),
            (0.02, 0.014),
            (0.012, 0.016),
            (0.008, 0.024),
            (0.006, 0.032),
            (0.006, 0.145),
        ],
        brass,
    )
    cyl((x, y, 0.125), 0.017, 0.02, brass)
    opal = mat(
        "Opaline", "ffbe6b" if lit else "eee5d2", 0.37, emission=3.8 if lit else 0
    )
    shell = mat(
        "Folded silk", "ffd99c" if lit else "f9f6ee", 0.49, emission=2.2 if lit else 0
    )
    lathe((x, y, 0), [(0.075, 0.114), (0.074, 0.119), (0.025, 0.124)], opal)
    rib = [(0.076, 0.114), (0.078, 0.115)]
    for j in range(48):
        z = 0.116 + j * 0.00189
        a = 0.078 * (1 - ((z - 0.117) / 0.094) ** 2) ** 0.5
        rib.append((a, z))
        rib.append((a + 0.00085, z + 0.0005))
    rib.extend([(0.02, 0.207), (0.014, 0.209), (0.009, 0.209)])
    lathe((x, y, 0), rib, shell, 112)
    cyl((x, y, 0.209), 0.009, 0.002, brass)
    if lit:
        light("Lamp", (x, y, 0.107), (x, y, 0), 1.05, "ffab46", 0.109, 0.102)


def phone(x, y):
    slab((x, y, 0.006), 0.095, 0.075, 0.011, 0.012, alloy, 0.002)
    slab((x, y + 0.01, 0.027), 0.066, 0.019, 0.048, 0.005, al, 0.002)
    slab((x, y, 0.069), 0.159, 0.081, 0.009, 0.014, silver, 0.0014, True)
    slab((x, y - 0.004, 0.069), 0.1575, 0.0795, 0.002, 0.013, black, 0.0007, True)
    slab((x, y - 0.005, 0.069), 0.155, 0.077, 0.001, 0.012, glass, 0.0004, True)
    for dx in (-0.045, -0.03):
        block((x + dx, y, 0.1099), (0.012, 0.002, 0.0011), chrome)
    slab(
        (x - 0.069, y - 0.0056, 0.069),
        0.005,
        0.023,
        0.0005,
        0.0024,
        black,
        0.0001,
        True,
    )
    cyl((x - 0.069, y - 0.006, 0.074), 0.0013, 0.00029, glass, 0.0001, "Y")


def speaker(x, y):
    knit = mat("Knit", "595856", 0.82, 0, 0.54, 558)
    cyl((x, y, 0.004), 0.039, 0.008, rubber)
    lathe(
        (x, y, 0),
        [
            (0.034, 0.005),
            (0.041, 0.006),
            (0.045, 0.009),
            (0.05, 0.015),
            (0.053, 0.024),
            (0.054, 0.042),
            (0.054, 0.076),
            (0.053, 0.089),
            (0.05, 0.10),
            (0.046, 0.105),
            (0.04, 0.109),
            (0.035, 0.110),
        ],
        knit,
        96,
    )
    cyl((x, y, 0.110), 0.036, 0.0025, black, 0.001)
    cyl((x, y, 0.1116), 0.033, 0.0008, glass, 0.00035)
    for dx, txt in [(-0.021, "-"), (0.021, "+")]:
        label(txt, (x + dx, y, 0.1121), 0.011, ceramic)


def mouse(x, y):
    for m, profile in [
        (black, [(0.024, 0.001), (0.026, 0.002), (0.029, 0.004), (0.031, 0.012)]),
        (al, [(0.031, 0.011), (0.032, 0.013), (0.032, 0.015)]),
        (
            ceramic,
            [
                (0.032, 0.015),
                (0.032, 0.017),
                (0.03, 0.02),
                (0.026, 0.023),
                (0.02, 0.025),
                (0.012, 0.0265),
                (0.003, 0.027),
            ],
        ),
    ]:
        o = lathe((x, y, 0), profile, m)
        o.scale.y = 1.81
        o.rotation_euler.z = 0.1 if x < 0 else -0.1


def cup(x, y):
    lathe(
        (x, y, 0),
        [
            (0.027, 0.0005),
            (0.03, 0.001),
            (0.034, 0.006),
            (0.037, 0.02),
            (0.04, 0.088),
            (0.039, 0.09),
            (0.037, 0.09),
            (0.036, 0.088),
            (0.032, 0.012),
        ],
        porcelain,
        80,
    )
    cyl((x, y, 0.078), 0.036, 0.002, mat("Tea", "55270d", 0.095))
    direction = 1 if x > 0 else -1
    points = [
        (
            x + direction * (0.032 + 0.028 * sin(pi * j / 24)),
            y,
            0.049 + 0.027 * cos(pi * j / 24),
        )
        for j in range(25)
    ]
    for a, c in zip(points, points[1:]):
        rod(a, c, 0.0045, porcelain)
        ellipsoid(a, (0.0045, 0.0045, 0.0045), porcelain)


def keyboard():
    y = -0.265
    slab((0, y, 0.0015), 0.301, 0.109, 0.003, 0.009, rubber)
    slab((0, y, 0.006), 0.308, 0.117, 0.009, 0.010, alloy, 0.002)
    keys(y, 0.0106, 0.298, 0.107)


def walnut_mat():
    return mat("Walnut Prop", "7a4f34", 0.36, 0.0, 0.10, 360)


def penbox(x, y):
    wood = walnut_mat()
    lining = mat("Felt Interior", "201c1a", 0.88)
    sage_pen = mat("Sage Lacquer", "6f8b75", 0.28, 0.12)
    w, d, h, t = 0.074, 0.066, 0.088, 0.0065
    block((x, y, 0.0045), (w + 0.001, d + 0.001, 0.009), brass, 0.0012)
    block((x, y, 0.0095), (w - 0.002, d - 0.002, 0.005), lining, 0.0005)
    for sy in (-1, 1):
        block((x, y + sy * (d - t) * 0.5, h * 0.5 + 0.004), (w, t, h - 0.008), wood, 0.0016)
    for sx in (-1, 1):
        block((x + sx * (w - t) * 0.5, y, h * 0.5 + 0.004), (t, d - t * 2, h - 0.008), wood, 0.0016)
    for sy in (-1, 1):
        block((x, y + sy * (d - 0.004) * 0.5, h + 0.0005), (w + 0.0006, 0.0045, 0.0026), brass, 0.0006)
    for sx in (-1, 1):
        block((x + sx * (w - 0.004) * 0.5, y, h + 0.0005), (0.0045, d - 0.006, 0.0026), brass, 0.0006)
    block((x, y, 0.044), (0.003, d - t * 2.1, 0.068), brass, 0.0006)
    lean = -1 if x < 0 else 1
    # Fountain pen, ivory mechanical pencil, sage lacquer pen
    rod((x - 0.015, y - 0.005, 0.018), (x - 0.015 - 0.012 * lean, y + 0.008, 0.132), 0.0047, black)
    rod((x - 0.015 - 0.010 * lean, y + 0.006, 0.116), (x - 0.015 - 0.012 * lean, y + 0.008, 0.133), 0.0050, chrome)
    rod((x + 0.003, y + 0.006, 0.018), (x + 0.003 + 0.009 * lean, y + 0.011, 0.125), 0.0039, ceramic)
    rod((x + 0.003 + 0.0075 * lean, y + 0.010, 0.112), (x + 0.003 + 0.009 * lean, y + 0.011, 0.126), 0.0042, brass)
    rod((x + 0.017, y - 0.008, 0.018), (x + 0.017 + 0.014 * lean, y - 0.012, 0.118), 0.0042, sage_pen)
    rod((x + 0.017 + 0.012 * lean, y - 0.011, 0.107), (x + 0.017 + 0.014 * lean, y - 0.012, 0.119), 0.0044, alloy)


def leaf_blade(origin, target, width, length, m, roll=0):
    v = []
    segs = 10
    for i in range(segs + 1):
        t = i / segs
        # Broad heart-like alocasia silhouette tapering to a graceful drip tip
        w = width * (sin(pi * (t ** 0.58)) ** 0.85) * (1 - 0.12 * t)
        arch_z = sin(pi * t) * 0.008 - (t ** 2.2) * 0.016
        y = t * length
        v.extend([(-w, y, arch_z + 0.003), (0, y, arch_z - 0.0025), (w, y, arch_z + 0.003)])
    f = []
    for i in range(segs):
        a = i * 3
        f.append((a, a + 1, a + 4, a + 3))
        f.append((a + 1, a + 2, a + 5, a + 4))
    o = mesh("Leaf", v, f, origin, m)
    for p in o.data.polygons:
        p.use_smooth = True
    solid = o.modifiers.new("Thickness", "SOLIDIFY")
    solid.thickness = 0.0018
    direction = Vector(target) - Vector(origin)
    o.rotation_euler = direction.to_track_quat("Y", "Z").to_euler()
    o.rotation_euler.rotate_axis("Y", roll)
    return o


def plant(x, y):
    pot_mat = mat("Stoneware Pot", "dbd3c7", 0.50, 0.02, 0.10, 420)
    soil = mat("Soil", "2a2019", 0.94, 0, 0.45, 480)
    stem_mat = mat("Plant Stem", "3c5a37", 0.52)
    leaf_mat = mat("Alocasia Leaf", "32593a", 0.30, 0.04, 0.06, 300)
    lathe(
        (x, y, 0),
        [(0.046, 0.0005), (0.056, 0.004), (0.060, 0.013), (0.057, 0.014), (0.053, 0.006), (0.044, 0.004)],
        pot_mat,
        72,
    )
    rib = [(0.039, 0.006), (0.043, 0.012)]
    for j in range(16):
        z = 0.017 + j * 0.0052
        a = 0.044 + 0.015 * sin(pi * (j / 22))
        rib.append((a, z))
        rib.append((a + 0.0007, z + 0.0016))
    rib.extend([(0.054, 0.100), (0.053, 0.103), (0.048, 0.103), (0.046, 0.092)])
    lathe((x, y, 0), rib, pot_mat, 80)
    cyl((x, y, 0.090), 0.047, 0.008, soil, 0.003)
    turn = 1 if x < 0 else -1
    # Aim leaves gently outward and upward toward the viewer so green faces catch light
    stems = [
        ((x, y, 0.090), (x - 0.020 * turn, y - 0.010, 0.158), (x - 0.060 * turn, y - 0.050, 0.184), 0.031, 0.064, 0.10),
        ((x, y, 0.090), (x + 0.020 * turn, y - 0.006, 0.172), (x + 0.055 * turn, y - 0.045, 0.205), 0.033, 0.068, -0.14),
        ((x, y, 0.090), (x + 0.002, y + 0.012, 0.190), (x + 0.008 * turn, y - 0.028, 0.236), 0.032, 0.066, 0.04),
        ((x, y, 0.090), (x - 0.028 * turn, y + 0.006, 0.140), (x - 0.068 * turn, y - 0.022, 0.158), 0.027, 0.055, -0.20),
        ((x, y, 0.090), (x + 0.026 * turn, y - 0.016, 0.136), (x + 0.058 * turn, y - 0.056, 0.144), 0.026, 0.052, 0.16),
    ]
    for base, tip, aim, lw, ll, roll in stems:
        rod(base, tip, 0.0026, stem_mat)
        leaf_blade(tip, aim, lw, ll, leaf_mat, roll)


def book(loc, size, cover_hex, ang):
    cover = mat("Linen " + cover_hex, cover_hex, 0.78, 0, 0.16, 620)
    pages = mat("Paper Block", "ebe5d8", 0.72, 0, 0.08, 700)
    w, d, h = size
    block((loc[0], loc[1], loc[2] - h * 0.44), (w, d, h * 0.12), cover, 0.0011, ang)
    block((loc[0], loc[1], loc[2]), (w - 0.006, d - 0.004, h * 0.78), pages, 0.0005, ang)
    block((loc[0], loc[1], loc[2] + h * 0.44), (w, d, h * 0.12), cover, 0.0011, ang)
    dx, dy = -sin(ang) * (-d * 0.49), cos(ang) * (-d * 0.49)
    block((loc[0] + dx, loc[1] + dy, loc[2]), (w, 0.0055, h), cover, 0.0018, ang)
    block((loc[0] + dx, loc[1] + dy - cos(ang) * 0.0028, loc[2]), (0.016, 0.0012, h * 0.72), brass, 0.0004, ang)


def books(x, y):
    yaw = 0.07 if x < 0 else -0.07
    book((x, y, 0.013), (0.172, 0.120, 0.026), "333d4a", yaw)
    book((x + 0.006 * (-1 if x < 0 else 1), y - 0.003, 0.036), (0.158, 0.112, 0.020), "cbc2b2", -yaw * 0.7)
    book((x - 0.004 * (-1 if x < 0 else 1), y + 0.002, 0.055), (0.146, 0.104, 0.018), "49564e", yaw * 1.15)


def vinyl(x, y):
    wood = walnut_mat()
    record_mat = mat("Vinyl Grooves", "0f1114", 0.14, 0.12, 0.05, 900)
    label_mat = mat("Record Label", "7c8e7d", 0.48)
    led = mat("Power LED", "ffd9a0", 0.25, emission=3.5)
    for fx in (-0.088, 0.088):
        for fy in (-0.072, 0.072):
            cyl((x + fx, y + fy, 0.0035), 0.012, 0.007, rubber, 0.001)
    slab((x, y, 0.022), 0.218, 0.186, 0.030, 0.010, wood, 0.0022)
    slab((x, y, 0.0385), 0.210, 0.178, 0.005, 0.008, al, 0.0011)
    px, py = x - 0.022, y + 0.002
    cyl((px, py, 0.044), 0.076, 0.007, black, 0.0012, n=72)
    cyl((px, py, 0.0485), 0.074, 0.0022, record_mat, 0.0005, n=80)
    cyl((px, py, 0.0499), 0.025, 0.0007, label_mat, 0.0002, n=56)
    cyl((px, py, 0.054), 0.0026, 0.010, brass, 0.0005, n=24)
    ax, ay = x + 0.078, y + 0.052
    cyl((ax, ay, 0.046), 0.017, 0.013, black, 0.0015)
    cyl((ax, ay, 0.056), 0.009, 0.011, chrome, 0.001)
    rod((ax + 0.004, ay + 0.014, 0.058), (x + 0.042, y - 0.038, 0.054), 0.0022, chrome)
    cyl((ax + 0.006, ay + 0.018, 0.058), 0.0075, 0.012, alloy, 0.001, "Y")
    block((x + 0.040, y - 0.044, 0.052), (0.011, 0.022, 0.006), black, 0.0012, -0.52)
    cyl((x + 0.080, y - 0.060, 0.046), 0.0095, 0.010, alloy, 0.0012)
    cyl((x + 0.060, y - 0.062, 0.0415), 0.0023, 0.0012, led, 0.0004)


def cat(x, y):
    bisque = mat("Matte Bisque Cat", "ece6dc", 0.54, 0.02, 0.03, 480)
    clay = mat("Nose Clay", "c4a393", 0.45)
    turn = 1 if x < 0 else -1
    # Curled body lying flush on desk
    body = ellipsoid((x, y, 0.019), (0.046, 0.033, 0.020), bisque)
    body.rotation_euler.z = 0.12 * turn
    # Soft tucked head resting closer to shoulder
    hx, hy = x + 0.028 * turn, y - 0.012
    ellipsoid((hx, hy, 0.026), (0.021, 0.020, 0.018), bisque)
    # Minimalist sleeping face details facing front
    ellipsoid((hx + 0.004 * turn, hy - 0.0195, 0.024), (0.0026, 0.0018, 0.0018), clay)
    for ex in (-0.0065, 0.0075):
        rod(
            (hx + (ex - 0.0025) * turn, hy - 0.0182, 0.0285),
            (hx + (ex + 0.0025) * turn, hy - 0.0185, 0.0272),
            0.0009,
            ink,
        )
    # Two soft triangular ceramic ears
    for ex, ey, rz in [(-0.009, -0.003, 0.22), (0.009, 0.004, -0.22)]:
        ear = lathe(
            (hx + ex * turn, hy + ey, 0.038),
            [(0.0072, 0.0), (0.0056, 0.0075), (0.0025, 0.0135), (0.0007, 0.0155)],
            bisque,
            28,
        )
        ear.rotation_euler.y = 0.28 * (-1 if ex < 0 else 1) * turn
        ear.rotation_euler.x = -0.14
        ear.rotation_euler.z = rz
    # Gently tapered wrapped ceramic tail
    tail_pts = [
        ((x - 0.037 * turn, y - 0.002, 0.009), 0.0075),
        ((x - 0.033 * turn, y - 0.022, 0.0085), 0.0070),
        ((x - 0.013 * turn, y - 0.030, 0.0075), 0.0062),
        ((x + 0.012 * turn, y - 0.027, 0.0065), 0.0048),
    ]
    for (a, ra), (c, rc) in zip(tail_pts, tail_pts[1:]):
        rod(a, c, (ra + rc) * 0.5, bisque)
        ellipsoid(a, (ra, ra, ra * 0.85), bisque)
    ellipsoid(tail_pts[-1][0], (0.0050, 0.0050, 0.0042), bisque)


def candle(x, y, lit):
    amber = mat("Amber Vessel", "82481f", 0.12, 0.05)
    amber_nt = amber.node_tree.nodes.get("Principled BSDF").inputs
    amber_nt["Transmission Weight"].default_value = 0.58
    amber_nt["Coat Weight"].default_value = 0.7
    wax = mat("Soy Wax", "f5e7ca" if lit else "e5decb", 0.40, emission=0.85 if lit else 0)
    lathe(
        (x, y, 0),
        [
            (0.031, 0.001),
            (0.034, 0.003),
            (0.036, 0.014),
            (0.036, 0.080),
            (0.035, 0.082),
            (0.031, 0.082),
            (0.030, 0.014),
        ],
        amber,
        72,
    )
    cyl((x, y, 0.062), 0.0305, 0.012, wax, 0.002)
    rod((x, y, 0.067), (x, y, 0.075), 0.0011, black)
    if lit:
        flame_mat = mat("Flame", "ffc45e", 0.08, emission=13.0)
        lathe(
            (x, y, 0.073),
            [(0.0008, 0.0), (0.0052, 0.006), (0.0046, 0.013), (0.0021, 0.020), (0.0004, 0.024)],
            flame_mat,
            24,
        )
        light("CandleLight", (x, y, 0.095), (x, y, 0), 0.85, "ffaa44", 0.035, 0.035)


# Angle samples share the original camera. Crop bounds use top-left origin.
def accessory(slot, kind):
    left = slot.endswith("Left")
    rear = slot.startswith("rear")
    x = (0.36 if rear else 0.29) * (-1 if left else 1)
    y = 0.145 if rear else -0.129
    if kind == "keyboard":
        keyboard()
        return 0.24, 0.76, 0.76, 1
    if kind.startswith("lamp"):
        lamp(x, y, kind == "lamp")
    elif kind.startswith("candle"):
        candle(x, y, kind == "candle")
    else:
        {
            "cup": cup,
            "speaker": speaker,
            "mouse": mouse,
            "phone": phone,
            "penbox": penbox,
            "plant": plant,
            "books": books,
            "vinyl": vinyl,
            "cat": cat,
        }[kind](x, y)
    a, c = (0.04, 0.3) if rear else (0.005, 0.299)
    if kind == "plant":
        top = 0.18 if rear else 0.20
    elif kind == "penbox":
        top = 0.42
    elif kind.startswith("lamp"):
        top = 0.265
    else:
        top = 0.435 if rear else 0.515
    if not left:
        a, c = 1 - c, 1 - a
    return a, top, c, 0.75 if rear else 0.925


def group(name, objects, hidden=False):
    collection = b.data.collections.new(name)
    s.collection.children.link(collection)
    for o in objects:
        collection.objects.link(o)
        s.collection.objects.unlink(o)
    b.context.view_layer.layer_collection.children[name].exclude = hidden


if blend:
    daylight(os.getenv("VIEWS", "alpine_morning").split(",")[0])
    s.objects["Exterior"].visible_camera = True
    group("Camera and daylight", list(s.objects))
    for name, make in [("Window", glazing), ("Walnut", table), ("Notebook", laptop)]:
        make()
        group(name, list(s.collection.objects))
elif os.getenv("PROPS"):
    desk = table()
    desk.visible_camera = False
    r.use_border = True
    r.use_crop_to_border = True
if blend or os.getenv("PROPS"):
    wanted = set(os.getenv("PROPS", "").split(","))
    for slot in os.getenv(
        "SLOTS", "rearLeft,rearRight,frontLeft,frontRight,center"
    ).split(","):
        choices = (
            "lamp,lampOff,phone,speaker,vinyl,plant,books"
            if slot.startswith("rear")
            else (
                "keyboard"
                if slot == "center"
                else "phone,speaker,mouse,cup,penbox,cat,candle,candleOff"
            )
        )
        for kind in choices.split(","):
            if not blend and "all" not in wanted and kind not in wanted:
                continue
            baseline = set(s.objects)
            a, top, c, bottom = accessory(slot, kind)
            if blend:
                group(f"{slot} - {kind}", list(s.collection.objects), hidden=True)
                continue
            r.border_min_x, r.border_max_x = a, c
            r.border_min_y, r.border_max_y = 1 - bottom, 1 - top
            for name in os.getenv("VIEWS", "alpine_morning").split(","):
                daylight(name)
                render(f"{slot}-{kind}-{name}")
            for o in set(s.objects) - baseline:
                b.data.objects.remove(o, do_unlink=True)

if blend:
    for screen in b.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
                area.spaces.active.overlay.show_overlays = False
                area.spaces.active.shading.color_type = "MATERIAL"
    b.ops.file.pack_all()
    b.ops.wm.save_as_mainfile(filepath=str(Path(blend).resolve()), compress=True)
