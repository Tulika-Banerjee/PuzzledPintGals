"""Build the street-level Fox Theatre from original geometry and textures.

Run with Blender's Python: python build-fox-pilot.py <output.glb> [preview.png] [browser-camera.json].
The preview is optional and renders a street-level view in Cycles.
"""
from collections import defaultdict
from pathlib import Path
import json
import math
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

rng = random.Random(318)
bpy.ops.wm.read_factory_settings(use_empty=True)
batches = defaultdict(list)


def material(name, color, roughness=.65, metalness=0):
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    node = result.node_tree.nodes.get("Principled BSDF")
    node.inputs["Base Color"].default_value = (*color, 1)
    node.inputs["Roughness"].default_value = roughness
    node.inputs["Metallic"].default_value = metalness
    return result


def glow(name, color, energy):
    result = material(name, color, .28)
    inputs = result.node_tree.nodes.get("Principled BSDF").inputs
    inputs["Emission Color"].default_value = (*color, 1)
    inputs["Emission Strength"].default_value = energy
    return result


def image_node(mat, name, pixels, *, data=False):
    height, width, channels = pixels.shape
    image = bpy.data.images.new(name, width=width, height=height, alpha=channels == 4)
    if data:
        image.colorspace_settings.name = "Non-Color"
    rgba = np.ones((height, width, 4), dtype=np.float32)
    rgba[:, :, :channels] = np.clip(pixels, 0, 1)
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    node = mat.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    return node


def aged_surface(name, base, *, brick=False, roughness=.81):
    mat = material(name, base, roughness)
    size = 512
    y, x = np.indices((size, size))
    generator = np.random.default_rng(392)
    grain = generator.normal(0, .027, (size, size))
    weather = .027 * np.sin(x / 63 + np.sin(y / 27)) + .022 * np.cos(y / 31 + x / 121)
    height = grain * .08
    values = np.clip(np.array(base) + (grain+weather)[:, :, None], .02, .95)
    if brick:
        row, local_y = np.divmod(y, 32)
        col, local_x = np.divmod(x + row % 2 * 64, 128)
        material_variation = generator.uniform(-.041, .065, (16, 5))[row, col]
        values += material_variation[:, :, None]
        edge = np.minimum(np.minimum(local_x, 127-local_x), np.minimum(local_y, 31-local_y))
        height += np.minimum(edge, 3) * .035
        mortar = edge <= 1
        values[mortar] = np.array([.32,.27,.20]) + grain[mortar, None] * .28
    normal_y, normal_x = np.gradient(height)
    normal = np.dstack((-.95*normal_x, -.95*normal_y, np.ones((size,size))))
    normal /= np.linalg.norm(normal, axis=2)[:, :, None]
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    links.new(image_node(mat, name + " color", values).outputs["Color"], bsdf.inputs["Base Color"])
    rough = np.repeat(np.clip(roughness + grain * 2.2,.25,.98)[:, :, None], 3, axis=2)
    links.new(image_node(mat, name + " roughness", rough, data=True).outputs["Color"], bsdf.inputs["Roughness"])
    normal_map = nodes.new("ShaderNodeNormalMap")
    links.new(image_node(mat, name + " normal", normal * .5 + .5, data=True).outputs["Color"], normal_map.inputs["Color"])
    links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


brick = aged_surface("Buff brick", (.45,.29,.17), brick=True)
limestone = aged_surface("Carved sandstone", (.55,.42,.27))
snow = aged_surface("Compressed snow", (.81,.85,.87), roughness=.89)
iron = material("Patinated bronze", (.23,.125,.063), .35, .7)
copper = material("Weathered copper", (.14,.24,.19), .49, .63)
trim = material("Marquee brass", (.63,.33,.077), .32, .62)
maroon = material("Oxide red enamel", (.26,.023,.027), .29, .35)
dark = material("Arcade recess and roof", (.048,.032,.027))
glass = material("Smoked blue glass", (.09,.13,.17), .19, .52)
entry_glass = glow("Tinted arcade glass", (.32,.139,.057), .61)
letter = glow("Backlit ivory lettering", (1,.82,.54), 1.1)
bulb = glow("Amber marquee bulbs", (1,.61,.29), 2.75)


def finish(obj, mat):
    obj.data.materials.append(mat)
    batches[mat.name].append(obj)
    return obj


def project_uv(obj, uv_scale):
    if not obj.data.uv_layers:
        obj.data.uv_layers.new()
    uv = obj.data.uv_layers.active.data
    for face in obj.data.polygons:
        axis = max(range(3), key=lambda i: abs(face.normal[i]))
        a, b = ((1,2),(0,2),(0,1))[axis]
        for i in face.loop_indices:
            co = obj.location + obj.data.vertices[obj.data.loops[i].vertex_index].co
            uv[i].uv = (co[a] / uv_scale, co[b] / uv_scale)


def box(name, xyz, dimensions, mat, bevel=0, uv_scale=5.6):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    project_uv(obj, uv_scale)
    if bevel:
        modifier = obj.modifiers.new("Rounded edges", "BEVEL")
        modifier.width, modifier.segments = bevel, 2
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    return finish(obj, mat)


def cylinder(name, xyz, radius, depth, mat, count=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=count, radius=radius, depth=depth, location=xyz)
    obj = bpy.context.object
    obj.name = name
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return finish(obj, mat)


def sphere(name, xyz, radius, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=radius, location=xyz)
    obj = bpy.context.object
    obj.name = name
    return finish(obj, mat)


def text(name, value, xyz, size, mat):
    curve = bpy.data.curves.new(name, "FONT")
    curve.body, curve.align_x, curve.align_y = value, "CENTER", "CENTER"
    curve.size, curve.extrude = size, .023
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.location = xyz
    obj.rotation_euler.x = math.pi / 2
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    return finish(bpy.context.object, mat)


def arch(x, y, width, spring):
    # Recessed opening with cut stone voussoirs and a shallow pointed crown.
    radius = width / 2
    for side in (-1, 1):
        box("Sandstone jamb", (x + side * radius,y,spring/2), (.62,1.14,spring), limestone,.05)
        box("Bronze door frame", (x + side * (radius-.52),y+.62,spring/2), (.14,.17,spring), iron,.03)
    for i in range(13):
        step = math.pi / 13
        angles = (i*step+.009, (i+.5)*step, (i+1)*step-.009)
        vertices = [
            (x+r*math.cos(angle), depth, spring+r*1.17*math.sin(angle))
            for depth in (y-.59,y+.57)
            for r in (radius+.37,radius-.31)
            for angle in angles
        ]
        faces = [
            (0,1,4,3), (1,2,5,4), (9,10,7,6), (10,11,8,7),
            (0,6,7,1), (1,7,8,2), (5,11,10,4), (4,10,9,3),
            (0,3,9,6), (2,8,11,5),
        ]
        mesh = bpy.data.meshes.new("Cut stone")
        mesh.from_pydata(vertices,[],faces)
        mesh.update()
        block = bpy.data.objects.new("Arch voussoir",mesh)
        bpy.context.collection.objects.link(block)
        project_uv(block,5.6)
        finish(block,limestone)
    box("Recessed backing",(x,y+2.4,spring*.58),(width,.15,spring*1.68),dark,.04)
    for side in (-1, 1):
        leaf = x+side*(width*.25-.10)
        box("Bronze double doors",(leaf,y+1.7,spring*.5),(width*.46,.23,spring),iron,.052)
        box("Warm door glazing",(leaf,y+1.54,spring*.60),(width*.38,.08,spring*.68),entry_glass,.034)
        box("Door push bar",(leaf,y+1.46,spring*.46),(width*.39,.12,.12),trim,.02)
        box("Center mullion",(leaf,y+1.47,spring*.64),(.085,.13,spring*.62),iron,.013)


# The solid mass begins behind the storefront so the entrances have real depth.
box("Main brick theatre", (0, .8, 12.1), (40,25,24.2), brick,.13)
box("Capped parapet", (0,.65,24.21),(40.6,25.6,.69),limestone,.13)
box("Arcade header", (0,-13,14),(34,5.4,7),brick,.14)
for x in (-17.8,17.8):
    box("Arcade end piers",(x,-13.7,5.8),(5,5.2,11.6),brick,.10)
for z in (4,11.52,17.7,21.6,23.1):
    box("Belt course",(0,-13.05,z),(40.3,.42,.25),limestone,.055)
for x in (-9.3,0,9.3):
    arch(x,-16.2,6.4,6.6)
    box("Recessed entry sill",(x,-15.45,.28),(6.48,3.1,.21),limestone,.045)
for x in (-14.15,-4.65,4.65,14.15):
    box("Stone pilaster",(x,-15.3,5.72),(.66,1.24,11.4),limestone,.06)
    box("Pilaster capital",(x,-15.39,10.3),(1.04,1.49,.57),limestone,.055)
for x in (-14,-7,0,7,14):
    box("Upper window surround",(x,-13.32,19.54),(2.3,.43,3.14),limestone,.12)
    box("Deep upper window",(x,-13.57,19.64),(1.76,.16,2.51),glass,.07)
    for z in (19.2,19.98):
        box("Window transom",(x,-13.68,z),(1.8,.14,.09),iron,.018)
    box("Window mullion",(x,-13.69,19.64),(.09,.17,2.49),iron,.017)

for x in (-16,16):
    box("Minaret base",(x,-9.6,29.1),(4.88,5.15,10),brick,.16)
    for z, side in ((24.2,5.7),(30.3,5.35),(33.8,5.5)):
        box("Minaret cornice",(x,-9.6,z),(side,side,.51),limestone,.12)
    cylinder("Copper dome ring",(x,-9.6,34),2.54,.49,copper)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=1, location=(x,-9.6,35.42))
    obj = bpy.context.object
    obj.name = "Onion dome"
    obj.scale = (2.5,2.5,2.58)
    for face in obj.data.polygons:
        face.use_smooth = True
    finish(obj,copper)
    cylinder("Dome finial",(x,-9.6,38.5),.11,1.7,trim,12)
    sphere("Finial bead",(x,-9.6,39.37),.25,trim)

box("Box canopy",(0,-19.3,11.98),(31.3,8.6,2.81),maroon,.33)
box("Canopy brass edges",(0,-19.35,13.47),(32.06,8.88,.47),trim,.15)
box("Canopy metal underside",(0,-19.25,10.5),(31.72,8.75,.21),iron,.066)
text("Marquee wordmark","FOX THEATRE",(0,-23.65,12.05),1.78,letter)
for row in range(4):
    for i in range(45):
        sphere("Marquee incandescent",(-15.45+i*.70,-23.73+row*1.96,10.36),.107,bulb)
for side in (-1,1):
    x = side*15.76
    for i in range(12):
        sphere("Rounded canopy border",(x,-23.56+i*.69,10.57),.11,bulb)

box("Vertical sign brass casing",(-13.9,-17.45,25.4),(5.1,2.3,18.9),trim,.31)
box("Vertical red lit panel",(-13.9,-18.64,25.4),(4.45,.27,18.19),maroon,.19)
for i, char in enumerate("FOX"):
    text("Vertical "+char,char,(-13.9,-18.83,31.18-i*5.75),4.9,letter)
for x in (-16.04,-11.76):
    for i in range(30):
        sphere("Marquee edge lamp",(x,-18.83,16.93+i*.586),.081,bulb)

# Surface variation and compressed snow are generated locally and embedded in the GLB.
walk = aged_surface("Winter paving", (.29,.29,.29), roughness=.79)
box("Sidewalk slab", (0,-19.9,.30),(41.6,13.5,.32),walk,.05,uv_scale=6.9)
box("Granite curb",(0,-26.65,.29),(41.7,.35,.37),limestone,.047)
for x in range(-20,21,4):
    box("Pavement expansion joint",(x,-20.2,.465),(.024,12.64,.006),dark)
for y in (-15.2,-19.6,-23.9):
    box("Pavement cross joint",(0,y,.465),(41.48,.027,.006),dark)
for i in range(54):
    x = rng.uniform(-20.5,20.5)
    y = rng.choice((-25.95,-14.31))+rng.uniform(-.23,.23)
    patch = sphere("Irregular compressed snow",(x,y,.46),1,snow)
    patch.scale = (rng.uniform(.22,.87),rng.uniform(.12,.39),rng.uniform(.025,.075))
for x in (-18.7,18.7):
    cylinder("Iron bollard",(x,-24.6,.91),.15,.92,iron,12)
    sphere("Bollard cap",(x,-24.6,1.42),.16,trim)


def add_baked_pools():
    # Author an additive warm bounce layer under the canopy. The app fades it at dawn.
    y,x = np.mgrid[-27:-13:256j, -21:21:512j]
    values = np.zeros(x.shape)
    for center in (-10.2,0,10.2):
        values += np.exp(-((x-center)/6.0)**2-((y+20.4)/2.26)**2)*.24
    rgba = np.ones((*values.shape,4),dtype=np.float32)
    rgba[:,:,:3] = [.83,.415,.19]
    rgba[:,:,3] = values * np.clip((y+27)/1.8,0,1)*np.clip((-13-y)/1.5,0,1)
    rgba[:,:,3] *= np.clip((21-np.abs(x))/2.5,0,1)
    mat = glow("Pavement light pools", (1,.45,.12), .65)
    nodes,links = mat.node_tree.nodes,mat.node_tree.links
    texture = image_node(mat, "Marquee bounced-light mask", rgba)
    surface = nodes.get("Principled BSDF")
    links.new(texture.outputs["Color"],surface.inputs["Base Color"])
    links.new(texture.outputs["Alpha"],surface.inputs["Alpha"])
    mat.surface_render_method = "BLENDED"
    bpy.ops.mesh.primitive_plane_add(size=2,location=(0,-20,.478))
    obj = bpy.context.object
    obj.name = "Pavement light pools"
    obj.scale = (21,7,1)
    finish(obj,mat)


add_baked_pools()
# Keep the exported GLB inexpensive to draw by batching pieces by material.
for mat_name, objects in batches.items():
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects)>1:
        bpy.ops.object.join()
    bpy.context.object.name = mat_name

output = Path(sys.argv[1]).resolve()
output.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(output),export_format="GLB",export_image_format="JPEG",
                         export_jpeg_quality=88,export_yup=True)

if len(sys.argv)>2:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 960, 720
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(Path(sys.argv[2]).resolve())
    scene.world = bpy.data.worlds.new("Snowy dusk")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.15,.24,.42,1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .32
    def aim(obj,target):
        obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()
    bpy.ops.object.camera_add(location=(11,-59,15.5))
    scene.camera = bpy.context.object
    scene.camera.data.lens = 34
    aim(scene.camera,(0,-11,14.2))
    if len(sys.argv) > 3:
        view = json.loads(Path(sys.argv[3]).read_text())
        scene.camera.location = view["eye"]
        scene.camera.data.sensor_fit = "VERTICAL"
        scene.camera.data.lens = scene.camera.data.sensor_height / (2 * math.tan(math.radians(view["fov"]) / 2))
        scene.render.resolution_x, scene.render.resolution_y = view["width"], view["height"]
        aim(scene.camera,view["target"])
    for xyz, target, watts, color, size in (
        ((-9,-29,25),(0,-13,10),2900,(.49,.65,1),20),
        ((0,-20,10.4),(0,-20,0),790,(1,.6,.29),13),
        ((9,-34,17),(0,-15,10),980,(1,.8,.57),14),
    ):
        bpy.ops.object.light_add(type="AREA",location=xyz)
        light = bpy.context.object
        light.data.energy,light.data.color,light.data.size = watts,color,size
        aim(light,target)
    box("Snow under street",(0,-11,-.52),(155,145,.9),snow)
    scene.view_settings.view_transform = "AgX"
    bpy.ops.render.render(write_still=True)
