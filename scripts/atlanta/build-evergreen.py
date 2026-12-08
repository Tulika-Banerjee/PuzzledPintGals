"""Build a winter spruce in Blender and export a browser-sized, instanced GLB.

Run with Blender's Python module:
    python scripts/atlanta/build-evergreen.py public/models/atlanta/winter-spruce.glb
    python scripts/atlanta/build-evergreen.py public/models/atlanta/christmas-spruce.glb --christmas
"""
import json
import math
from pathlib import Path
import random
import struct
import sys
import tempfile
import zlib

import bpy
from mathutils import Vector

TAU = math.tau
christmas = '--christmas' in sys.argv
random.seed(4812)
bpy.ops.wm.read_factory_settings(use_empty=True)


def write_png(path, width, height, rows):
    def chunk(kind, data):
        return struct.pack("!I", len(data)) + kind + data + struct.pack("!I", zlib.crc32(kind + data))

    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(b"".join(b"\0" + row for row in rows), 9))
        + chunk(b"IEND", b"")
    )


def needle_texture(path):
    """Paint layered twig and needle silhouettes into one transparent atlas tile."""
    width, height = 256, 384
    grid = bytearray(width * height * 4)
    rng = random.Random(35)

    def stroke(base, tip, radius, rgb):
        ax, ay = base
        bx, by = tip
        dx, dy = bx - ax, by - ay
        length = dx * dx + dy * dy
        for y in range(max(0, math.floor(min(ay, by) - radius - 1)), min(height, math.ceil(max(ay, by) + radius + 1))):
            for x in range(max(0, math.floor(min(ax, bx) - radius - 1)), min(width, math.ceil(max(ax, bx) + radius + 1))):
                t = max(0, min(1, ((x + .5 - ax) * dx + (y + .5 - ay) * dy) / length))
                distance = math.hypot(x + .5 - ax - t * dx, y + .5 - ay - t * dy)
                weight = min(1, max(0, radius * (1 - .66 * t) + .62 - distance))
                if not weight:
                    continue
                index = (y * width + x) * 4
                underneath = grid[index + 3] / 255 * (1 - weight)
                alpha = weight + underneath
                for channel in range(3):
                    grid[index + channel] = round((rgb[channel] * weight + grid[index + channel] * underneath) / alpha)
                grid[index + 3] = round(alpha * 255)

    def needles(base, tip, count, length, layered=False):
        ax, ay = base
        bx, by = tip
        dx, dy = bx - ax, by - ay
        size = math.hypot(dx, dy)
        ux, uy = dx / size, dy / size
        nx, ny = -uy, ux
        stroke(base, tip, 1.9 if layered else 1.2, (85, 83, 45))
        for index in range(count):
            progress = (index + rng.uniform(.1, .9)) / count
            px, py = ax + dx * progress, ay + dy * progress
            spread = length * rng.uniform(.55, 1.06) * (1 - .60 * progress ** 3)
            lean = spread * rng.uniform(.30, 1.02)
            side = -1 if index % 2 else 1
            green = rng.choice((53, 61, 73, 85, 97, 107))
            stroke(
                (px, py),
                (px + nx * spread * side + ux * lean, py + ny * spread * side + uy * lean),
                rng.uniform(.78, 1.43),
                (int(green * .62), green, int(green * .48)),
            )

    for i in range(13):
        progress = .10 + i * .060
        root = (128 + math.sin(progress * 7) * 6, 368 - 318 * progress)
        width_at_shoot = (100 - 64 * progress) * rng.uniform(.82, 1.13)
        for side in [-1, 1]:
            tip = (root[0] + side * width_at_shoot, root[1] - width_at_shoot * rng.uniform(.59, .92))
            needles(root, tip, int(52 - 22 * progress), 15 * (1 - .4 * progress))
    needles((129, 370), (127, 34), 125, 20, True)
    write_png(path, width, height, [grid[i:i + width * 4] for i in range(0, len(grid), width * 4)])


def bark_texture(path):
    width, height = 128, 256
    rng = random.Random(318)
    ridges = [rng.uniform(0, TAU) for _ in range(19)]
    rows = []
    for y in range(height):
        row = bytearray()
        for x in range(width):
            u = x / width * TAU
            warp = math.sin(y * .108 + math.sin(u * 5)) * .30 + math.sin(y * .038) * .17
            splits = sum(math.cos(u * (i + 4) + phase + warp * (i % 3 + 1)) for i, phase in enumerate(ridges))
            plate = math.sin(x * .71 + math.sin(y * .168) * 3)
            value = max(.46, min(1.32, 1 + splits * .075 + plate * .09 + rng.uniform(-.07, .07)))
            row.extend((int(106 * value), int(87 * value), int(69 * value), 255))
        rows.append(row)
    write_png(path, width, height, rows)


def material(name, color, roughness, texture=None, foliage=False):
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    if texture:
        image = bpy.data.images.load(str(texture))
        image.pack()
        node = result.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        result.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
        if foliage:
            result.node_tree.links.new(node.outputs["Alpha"], shader.inputs["Alpha"])
            result.surface_render_method = 'DITHERED'
            result.use_backface_culling = False
    return result


class MeshParts:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.uvs = []
        self.colors = []

    def add(self, vertices, faces, uvs, color):
        offset = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(offset + i for i in face) for face in faces)
        self.uvs.extend(uvs)
        self.colors.extend([(*color, 1)] * len(vertices))

    def export(self, name, finish, smooth=False):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        uv = mesh.uv_layers.new(name="UVMap")
        for polygon, coords in zip(mesh.polygons, self.uvs):
            polygon.use_smooth = smooth
            for index, point in zip(polygon.loop_indices, coords):
                uv.data[index].uv = point
        colors = mesh.color_attributes.new(name="Tint", type='FLOAT_COLOR', domain='POINT')
        for entry, color in zip(colors.data, self.colors):
            entry.color = color
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(finish)


def branch(parts, centers, radii, sides, vertical=0):
    vertices = []
    for index, (center, radius) in enumerate(zip(centers, radii)):
        axis = (centers[min(index + 1, len(centers) - 1)] - centers[max(0, index - 1)]).normalized()
        across = axis.cross(Vector((0, 1, 0))).normalized()
        up = axis.cross(across).normalized()
        vertices += [
            center + radius * random.uniform(.88, 1.12) * (across * math.cos(i * TAU / sides) + up * math.sin(i * TAU / sides))
            for i in range(sides)
        ]
    faces, uvs = [], []
    for ring in range(len(centers) - 1):
        for i in range(sides):
            a = ring * sides + i
            b = ring * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
            bottom, top = vertical + ring * .36, vertical + (ring + 1) * .36
            uvs.append(((i / sides, bottom), ((i + 1) / sides, bottom), ((i + 1) / sides, top), (i / sides, top)))
    parts.add(vertices, faces, uvs, (.95, .94, .94))


def spray(parts, base, tip, half_width, shade, twin=True):
    along = (tip - base).normalized()
    transverse = along.cross(Vector((0, 0, 1))).normalized()
    normal = along.cross(transverse)
    # Crossed, tapered planes give each individual spray depth from any viewpoint.
    for spread in (transverse, (normal + transverse * .19).normalized()) if twin else (transverse,):
        vertices = [
            base - spread * half_width,
            base + spread * half_width,
            tip + spread * half_width,
            tip - spread * half_width,
        ]
        for point in vertices:
            radius = math.hypot(point.x, point.y)
            if radius > .281:
                point.x *= .281 / radius
                point.y *= .281 / radius
        parts.add(vertices, [(0, 1, 2, 3)], [((0, 0), (1, 0), (1, 1), (0, 1))], (shade * .97, shade, shade * .97))


def snow_patch(parts, start, direction, length, width):
    side = Vector((-direction.y, direction.x, 0)).normalized()
    vertices = []
    for i in range(5):
        t = i / 4
        spread = width * (.34 + .66 * math.sin(math.pi * (t * .87 + .085)))
        center = start + direction * (length * t)
        for offset in (-1, 0, 1):
            p = center + side * (spread * offset * random.uniform(.77, 1.12))
            p.z += (.082 + .40 * (1 - offset * offset)) * spread + .004 * math.sin(t * math.pi)
            vertices.append(p)
    faces = [(i * 3 + j, (i + 1) * 3 + j, (i + 1) * 3 + j + 1, i * 3 + j + 1) for i in range(4) for j in range(2)]
    parts.add(vertices, faces, [((0, 0), (1, 0), (1, 1), (0, 1))] * len(faces), (.94, .97, 1))


wood, needles, snow = MeshParts(), MeshParts(), MeshParts()
lights = []
heights = [0, .028, .09, .19, .31, .46, .60, .76, .89, 1]
trunk = [Vector((math.sin(z * 6) * .009 * z, math.sin(z * 11) * .007 * z, z)) for z in heights]
branch(wood, trunk, [.035, .027, .020, .018, .013, .010, .007, .005, .003, .0008], 9)
for root in range(6):
    angle=root*TAU/6
    direction=Vector((math.cos(angle), math.sin(angle), 0))
    branch(wood, [Vector((0,0,.045)), direction*.033+Vector((0,0,.020)),
                  direction*.055+Vector((0,0,.002))], [.015,.010,.0018], 5)

levels = [
    (.19,.255,8),(.29,.254,8),(.39,.228,7),(.49,.198,7),(.59,.159,6),(.69,.123,6),
    (.78,.097,5),(.86,.065,4),(.925,.040,4),
]
if christmas:
    levels = [
        (.13,.25,11),(.20,.278,12),(.27,.271,11),(.34,.253,11),(.41,.237,10),(.48,.218,10),
        (.55,.191,9),(.62,.163,9),(.69,.137,8),(.76,.111,7),(.83,.083,6),(.89,.059,5),(.947,.035,4),
    ]
decorated_tips = []
for level, (z, reach, count) in enumerate(levels):
    for twig in range(count):
        angle = level * 1.72 + twig * TAU / count + random.uniform(-.18, .18)
        ray = Vector((math.cos(angle), math.sin(angle), 0))
        cross = Vector((-ray.y, ray.x, 0))
        up = Vector((0, 0, 1))
        h = z + random.uniform(-.028, .031)
        origin = Vector((0, 0, h))
        run = reach * random.uniform(.82, 1.03)
        bend = random.uniform(-.032, .012) + level * .0028
        middle = origin + ray * (run * .53) + up * bend
        tip = origin + ray * run + up * (bend + random.uniform(.016,.059) + level * .002)
        root_width = .0022 + run * .025
        branch(wood, [origin, middle, tip], [root_width, root_width * .58, .0006], 5, random.random())
        outer = tip + up * (.022 + run * .065)
        if christmas:
            decorated_tips.append((angle,outer.copy(),level,twig))
        spray(needles, middle - ray * (run * .14), outer, run * .22, random.uniform(.82,1.05))
        if level < 7 and twig in (0,count//2):
            lights.append(tip.lerp(outer,.65) - up * .003)
        for i in range(5):
            t = .12 + i * .151
            for side in (-1, 1):
                root = origin.lerp(tip, t) + up * bend * .51
                stretch = run * (.58 - .27 * t) * random.uniform(.82,1.11)
                end = root + ray * (stretch * .66) + cross * (side * stretch * .73)
                end += up * (stretch * random.uniform(.12,.70) + random.uniform(.018,.040))
                spray(needles, root, end, stretch * .39, random.uniform(.78,1.08))
        if random.random() < .50 and level<8:
            start = origin.lerp(tip, random.uniform(.26,.47)) + up * (.020 + run * .024)
            snow_patch(snow, start, ray + up * (.11 + bend), run * random.uniform(.34,.53), run * random.uniform(.074,.133))
# Short, upright secondary growth fills the space between the primary boughs.
for layer in range(9):
    z = .18 + layer * .082
    for shoot in range(6):
        angle = layer*2.27 + shoot*TAU/6
        direction = Vector((math.cos(angle), math.sin(angle), 0))
        base = direction * .014 + Vector((0,0,z+random.uniform(-.026,.024)))
        reach = (.178*(1-z) + .014) * random.uniform(.72,1.02)
        tip = direction * reach + Vector((0,0,base.z+random.uniform(.068,.108)))
        spray(needles,base,tip,reach*.30,random.uniform(.60,.88))

for i in range(6):
    angle=i*TAU/6
    axis=Vector((math.cos(angle),math.sin(angle),0))
    spray(needles, Vector((0,0,.90)),axis*.017+Vector((0,0,1.008-random.random()*.014)),.026,random.uniform(.9,1.10))

output = Path(sys.argv[1]).resolve()

def make_decorations():
    """Create batches of modeled ornaments and bulbs within the original tree envelope."""
    def festive_material(name, color, metal=0, emission=0):
        finish = material(name,color,.31)
        shader = finish.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Metallic"].default_value = metal
        if emission:
            shader.inputs["Emission Color"].default_value = (*color,1)
            shader.inputs["Emission Strength"].default_value = emission
        return finish

    red = festive_material("Cranberry baubles",(.57,.033,.065),.50)
    gold = festive_material("Champagne baubles",(.83,.49,.15),.60)
    pearl = festive_material("Ivory baubles",(.80,.76,.62),.39)
    bulbs = festive_material("Warm Christmas bulbs",(1,.57,.16),.12,2.35)
    honey = festive_material("Amber Christmas bulbs",(1,.37,.074),.12,1.7)
    topper = festive_material("Christmas star",(.92,.57,.14),.55,1.24)
    batches = {finish:([],[]) for finish in (red,gold,pearl,bulbs,honey)}

    def sphere(finish,x,y,z,r):
        vertices, faces = batches[finish]
        first = len(vertices)
        sides = 8
        rings = 5
        for row in range(1,rings):
            phi = math.pi * row/rings
            for column in range(sides):
                theta = TAU * column/sides
                vertices.append((x+r*math.sin(phi)*math.cos(theta),
                                 y+r*math.sin(phi)*math.sin(theta),z+r*math.cos(phi)))
        for row in range(rings-2):
            for column in range(sides):
                current = first+row*sides+column
                following = first+row*sides+(column+1)%sides
                faces.append((current,current+sides,following+sides,following))
        top,bottom=len(vertices),len(vertices)+1
        vertices.extend([(x,y,z+r),(x,y,z-r)])
        for column in range(sides):
            nxt=(column+1)%sides
            faces.extend([(top,first+column,first+nxt),
                          (bottom,first+(rings-2)*sides+nxt,first+(rings-2)*sides+column)])

    for angle,point,level,twig in decorated_tips:
        direction=(math.cos(angle),math.sin(angle))
        radius=min(.108,math.hypot(point.x,point.y)*.394)
        height=point.z*.55
        for offset,dy,finish in ((0,0,bulbs),(.19,-.008,honey),(-.14,.009,bulbs)):
            if level<10 or offset==0:
                spread=radius*(.97 if offset else 1)
                sphere(finish,math.cos(angle+offset)*spread,math.sin(angle+offset)*spread,
                       height+dy,.0027 if offset==0 else .00225)
        if (twig+level)%3!=1:
            ball=(red,gold,pearl)[(twig*2+level)%3]
            sphere(ball,direction[0]*radius*.967,direction[1]*radius*.967,height-.015,.0052+(twig%3)*.00055)
        if level<8 and (twig+level)%3==0:
            ball=(gold,pearl,red)[(twig+level)%3]
            spread=radius*.86
            sphere(ball,math.cos(angle-.27)*spread,math.sin(angle-.27)*spread,height+.013,.0045)

    for finish,(vertices,faces) in batches.items():
        mesh=bpy.data.meshes.new(finish.name)
        mesh.from_pydata(vertices,[],faces)
        mesh.update()
        for face in mesh.polygons:
            face.use_smooth=True
        obj=bpy.data.objects.new(finish.name,mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(finish)

    vertices,faces=[],[]
    for turn in (0,math.pi/2):
        first=len(vertices)
        for index in range(10):
            angle=math.pi/2+index*math.pi/5
            radius=.037 if index%2==0 else .016
            x=math.cos(angle)*radius
            vertices.append((x*math.cos(turn),x*math.sin(turn),.597+math.sin(angle)*radius))
        vertices.extend([(-.007*math.sin(turn),.007*math.cos(turn),.597),
                         (.007*math.sin(turn),-.007*math.cos(turn),.597)])
        for index in range(10):
            nxt=(index+1)%10
            faces.extend([(first+10,first+nxt,first+index),(first+11,first+index,first+nxt)])
    mesh=bpy.data.meshes.new("Five-point gold star")
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    star=bpy.data.objects.new("Christmas star topper",mesh)
    bpy.context.collection.objects.link(star)
    mesh.materials.append(topper)

with tempfile.TemporaryDirectory(prefix="spruce-") as temporary:
    textures = Path(temporary)
    needle_texture(textures / "spruce-needles.png")
    bark_texture(textures / "spruce-bark.png")
    wood.export("Spruce bark and branches", material("Bark", (.3,.2,.12), .93, textures / "spruce-bark.png"), True)
    needles.export("Spruce needle clusters", material("Needles", (.1,.2,.07), .80, textures / "spruce-needles.png", True))
    snow.export("Snow on boughs", material("Snow", (.86,.90,.93), .92), True)
    if christmas:
        for part in bpy.context.scene.objects:
            part.scale=(.401,.401,.55)
        make_decorations()
    else:
        for i, point in enumerate(lights):
            lamp = bpy.data.objects.new(f"SpruceLight{i:02}", None)
            lamp.location = point
            bpy.context.collection.objects.link(lamp)
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format='GLB', export_image_format='AUTO',
        export_vertex_color='ACTIVE', export_all_vertex_colors=False,
    )

# A cutout mask keeps overlapping sprays depth-sorted and cheap to instance.
glb = output.read_bytes()
json_length = struct.unpack_from("<I", glb, 12)[0]
asset = json.loads(glb[20:20 + json_length])
for finish in asset["materials"]:
    if finish["name"] == "Needles":
        finish.update(alphaMode="MASK", alphaCutoff=.36, doubleSided=True)
        break
else:
    raise RuntimeError("The spruce export is missing the needle material.")
packed = json.dumps(asset, separators=(",", ":")).encode()
packed += b" " * (-len(packed) % 4)
binary = glb[20 + json_length:]
output.write_bytes(struct.pack("<4sIII4s", b"glTF",2,20+len(packed)+len(binary),len(packed),b"JSON") + packed + binary)
