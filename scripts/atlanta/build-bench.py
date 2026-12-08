"""Export a beveled oak and cast-iron bench shared by the park and museum."""
from pathlib import Path
import sys
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, metal, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = roughness
    return mat


oak = [material("Oak %s" % i, (0.28 + i*.023,0.15 + i*.014,.065+i*.008),0,.55)
       for i in range(4)]
iron = material("Powder-coated cast iron",(.065,.071,.061),.54,.29)
brass = material("Bronze bolt heads",(.47,.29,.10),.61,.39)


def piece(location, size, material, bevel, tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler.x = tilt
    edges = obj.modifiers.new("Rounded edges", "BEVEL")
    edges.width, edges.segments = bevel, 2
    bpy.ops.object.modifier_apply(modifier=edges.name)
    obj.data.materials.append(material)


for row in range(5):
    y = -.202 + row*.097
    piece((0,y,.465),(1.61,.087,.038),oak[row % 4],.012)
    if row in (0,4):
        for x in (-.68,.68):
            piece((x,y,.486),(.025,.025,.009),brass,.004)
for row in range(3):
    y = .216 + .021*row
    piece((0,y,.59+.09*row),(1.61,.032,.075),oak[(row+2) % 4],.011,.20)
for x in (-.61,.61):
    for y in (-.157,.164):
        piece((x,y,.22),(.045,.059,.44),iron,.012)
        piece((x,y,.017),(.082,.102,.031),iron,.009)
    piece((x,0,.408),(.052,.53,.047),iron,.013)
    piece((x,.241,.599),(.044,.049,.34),iron,.011,-.20)
    piece((x,-.141,.565),(.045,.04,.21),iron,.01)
    piece((x,.015,.663),(.061,.35,.043),iron,.014)

# Batch the bench by finish before export.
for mat in (*oak,iron,brass):
    group = [obj for obj in bpy.context.scene.objects if obj.data.materials[0] == mat]
    bpy.ops.object.select_all(action="DESELECT")
    for obj in group:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    if len(group)>1:
        bpy.ops.object.join()
    group[0].name = mat.name
bpy.ops.export_scene.gltf(filepath=str(Path(sys.argv[1]).resolve()), export_format="GLB")
