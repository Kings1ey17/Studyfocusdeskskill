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
    else:
        {"cup": cup, "speaker": speaker, "mouse": mouse, "phone": phone}[kind](x, y)
    a, c = (0.04, 0.3) if rear else (0.005, 0.299)
    top = (0.265 if kind.startswith("lamp") else 0.435) if rear else 0.515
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
    for slot in os.getenv(
        "SLOTS", "rearLeft,rearRight,frontLeft,frontRight,center"
    ).split(","):
        choices = (
            "lamp,lampOff,phone,speaker"
            if slot.startswith("rear")
            else ("keyboard" if slot == "center" else "phone,speaker,mouse,cup")
        )
        for kind in choices.split(","):
            if not blend and os.getenv("PROPS") not in ["all", kind]:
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
