"""Build the street-level Tech Tower and its independently animated TECH letters."""
from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path
import random
import sys

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(1888)
meshes = defaultdict(lambda: ([], []))


def finish(name, color, roughness=.78, metal=0, emission=0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    if emission:
        shader.inputs["Emission Color"].default_value = (1, .49, .16, 1)
        shader.inputs["Emission Strength"].default_value = emission
    return material


brick = finish("Tower brick", (.37, .115, .071))
mortar = finish("Tower mortar", (.34, .233, .152))
stone = finish("Tower limestone", (.67, .53, .36))
foundation = finish("Tower foundation", (.41, .39, .32))
wood = finish("Tower frames", (.064, .037, .027))
glass = finish("Tower glass", (.085, .092, .103), .29, .16, .40)
lantern_glass = finish("Tower lantern glass", (.47, .28, .12), .25, .12, .79)
snow = finish("Tower snow", (.86, .91, .92), .89)
gold = finish("Tower sign", (.78, .45, .153), .32, .37, 2.1)
iron = finish("Tower lanterns", (.054, .037, .022), .34, .5)
slates = [finish(f"Slate {i}", (.059 + i*.014, .086 + i*.016, .103 + i*.017)) for i in range(4)]
tower_y = -3.5


def append(name, material, vertices, faces):
    points, faces_out = meshes[name, material]
    offset = len(points)
    points.extend(vertices)
    faces_out.extend(tuple(offset + index for index in face) for face in faces)


def shape(name, material, nodes, near, far, origin=(0, 0), angle=0):
    # Extrude an elevation in the horizontal direction. -Y is the first facade.
    if sum(x*v-u*z for (x,z), (u,v) in zip(nodes,nodes[1:]+nodes[:1])) < 0:
        nodes = nodes[::-1]
    x0, y0 = origin
    c, s = cos(angle), sin(angle)
    vertices = [(x0 + x*c + depth*s, y0 + x*s - depth*c, z)
                for depth in (near, far) for x, z in nodes]
    n = len(nodes)
    faces = [tuple(reversed(range(n))), tuple(range(n, n*2))]
    faces.extend((i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n))
    append(name, material, vertices, faces)


def box(name, material, x, y, z, width, depth, height):
    nodes = [(x-width/2, z-height/2), (x+width/2, z-height/2),
             (x+width/2, z+height/2), (x-width/2, z+height/2)]
    shape(name, material, nodes, -(y+depth/2), -(y-depth/2))


def face_box(material, x, z, width, height, near, far, origin, angle):
    shape("Facade trim", material, [(x-width/2, z-height/2), (x+width/2, z-height/2),
          (x+width/2, z+height/2), (x-width/2, z+height/2)], near, far, origin, angle)


def arch(material, x, z, radius, rim, near, far, origin, angle, segments=10):
    for i in range(segments):
        a, b = i*pi/segments + .012, (i+1)*pi/segments - .012
        nodes = [(x+r*cos(t), z+r*sin(t)) for r, t in
                 ((radius, a), (radius+rim, a), (radius+rim, b), (radius, b))]
        shape("Arched trim", material, nodes, near, far, origin, angle)


def window(x, bottom, width, height, depth, origin, angle):
    r = width/2
    spring = bottom + height - r
    opening = [(x-r, bottom), (x+r, bottom)]
    opening.extend((x+r*cos(i*pi/12), spring+r*sin(i*pi/12)) for i in range(13))
    shape("Recessed windows", wood, opening, depth-.08, depth+.08, origin, angle)
    glazing = [(x+(u-x)*.81, bottom+(v-bottom)*.94+.10) for u, v in opening]
    shape("Recessed windows", glass, glazing, depth+.085, depth+.11, origin, angle)
    arch(stone, x, spring, r, .35, depth, depth+.33, origin, angle)
    for side in (-1, 1):
        face_box(stone, x+side*(r+.17), (spring+bottom)/2, .34, spring-bottom,
                 depth, depth+.33, origin, angle)
    face_box(stone, x, bottom-.19, width+.90, .40, depth, depth+.65, origin, angle)
    face_box(wood, x, bottom+height*.46, .17, height*.86, depth+.11, depth+.20, origin, angle)
    face_box(wood, x, bottom+height*.58, width*.84, .17, depth+.11, depth+.20, origin, angle)


def roof(name, x0, y0, half_width, half_depth, base, rise, gabled=False):
    # Short modeled slate courses provide relief at the ledges and silhouettes.
    ridge = [(-half_width, 0, base+rise), (half_width, 0, base+rise)] if gabled else [(0, 0, base+rise)]*2
    corners = [(-half_width, -half_depth), (half_width, -half_depth),
               (half_width, half_depth), (-half_width, half_depth)]
    for side, (a, b) in enumerate(zip(corners, corners[1:]+corners[:1])):
        top_a, top_b = ((ridge[0], ridge[1]) if side == 0 else
                        (ridge[1], ridge[1]) if side == 1 else
                        (ridge[1], ridge[0]) if side == 2 else (ridge[0], ridge[0]))

        def at(u, v, lift=0):
            low_x, low_y = (a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u)
            high_x = top_a[0]+(top_b[0]-top_a[0])*u
            high_y = top_a[1]+(top_b[1]-top_a[1])*u
            return (x0+low_x*(1-v)+high_x*v, y0+low_y*(1-v)+high_y*v, base+rise*v+lift)

        append(name, slates[0], [at(0,0), at(1,0), at(1,1), at(0,1)], [(0,1,2,3)])
        for row in range(11):
            lo, hi = row/11, (row+1)/11
            columns = max(2, round(12*(1-lo))) if top_a == top_b else 13
            for col in range(columns):
                u, v = col/columns+.002, (col+1)/columns-.002
                append(name, random.choice(slates), [at(u,lo,.13),at(v,lo,.13),at(v,hi,.035),at(u,hi,.035)], [(0,1,2,3)])
            if row in (0,1,2):
                for start in (.02, .52):
                    end = start + random.uniform(.23,.44)
                    if end <= .98 and (row == 0 or random.random() > .28):
                        mid = (start+end)/2
                        patch = [at(start,lo,.25),at(mid,lo+.005,.38),at(end,lo,.24),
                                 at(end-.035,hi-.018,.23),at(mid,hi+.012,.33),at(start+.022,hi-.031,.22)]
                        append("Settled roof snow", snow, patch, [(0,1,5),(1,4,5),(1,2,3),(1,3,4)])


box("Campus steps", foundation, 0, 0, .81, 55, 31, 1.62)
box("Campus steps", stone, 0, -12.8, 1.53, 13.4, 4.8, .84)
box("Campus steps", stone, 0, -13.4, .59, 14.4, 5, .92)
for side in (-1,1):
    box("Entrance lanterns", iron, side*5.5, -11.59, 9.5, .75, .81, 1.6)
    box("Entrance lantern glass", lantern_glass, side*5.5, -12.01, 9.48, .49, .08, 1.12)
    roof("Lantern caps",side*5.5,-11.59,.56,.52,10.24,.63)
    for x0 in (8.8,14.8,21.2):
        x=x0*side
        points=[(x-2.8,-15.2,1.67),(x+.8,-15.42,1.73),(x+2.45,-14.88,1.67),
                (x+1.95,-12.72,1.68),(x-.53,-12.06,1.65),(x-2.3,-12.58,1.66),(x,-13.87,1.87)]
        append("Shoveled edge snow",snow,points,[(i,(i+1)%6,6) for i in range(6)])
box("Academic building", brick, 0, 0, 10.4, 49, 22.3, 17.4)
for z, w, d, h in [(3.7,50,23.2,1.6),(11.5,49.4,22.7,.42),(18.4,50.3,23.5,1)]:
    box("Wing courses", stone, 0, 0, z, w, d, h)
for x in (-17.2,17.2):
    roof("Wing slate", x, 0, 11.9, 11.9, 18.8, 7.3, True)
    for side in (0, pi):
        for col in (-5.6,0,5.6):
            for bottom in (5.0,12.6):
                window(col,bottom,2.05,4.3,11.18,(x,0),side)
for x, side in ((-24.5,-pi/2),(24.5,pi/2)):
    for col in (-6,0,6):
        for bottom in (5,12.6):
            window(col,bottom,2.35,4.25,0,(x,0),side)

center = (0,tower_y)
box("Tower masonry", brick, 0, tower_y, 19.35, 15.2,13.6,36.3)
for z,w,d,h in [(4.0,15.7,14,.76),(19.1,15.8,14.1,.64),(23.4,16.4,14.9,.57),
                (31.6,16.7,15,.70),(37.7,18.7,16.6,1.15),(39.5,18.4,16.2,.8)]:
    box("Tower cornices", stone, 0, tower_y, z,w,d,h)
for direction, angle in enumerate((0, pi/2, pi, 3*pi/2)):
    depth = 6.8 if direction % 2 == 0 else 7.6
    width = 15.2 if direction % 2 == 0 else 13.6
    face_box(mortar,0,35.24,width+.10,3.5,depth,depth+.17,center,angle)
    for corner in (-1,1):
        for row in range(9):
            offset = .70 if row % 2 else .92
            face_box(stone,corner*(width/2-offset),19.9+row*1.34,offset*2,.78,
                     depth,depth+.27,center,angle)
    for x in (-width*.40,-width*.25,-width*.1,width*.1,width*.25,width*.40):
        face_box(stone,x,36.85,.46,.8,depth,depth+.34,center,angle)
    upper = [(-3.1,3.1),(-3.1,3.1),(0,),(-4.3,0,4.3)][direction]
    for x in upper:
        window(x,24,2.5,5.75,depth,center,angle)
    if direction in (0,3):
        arch(stone,0,30.0,1.35,.50,depth,depth+.31,center,angle,8)
    if direction == 0:
        window(0,2,5.72,10.9,8.07,center,angle)

    letters = [
        [(-1.22,1.10),(-1.22,1.56),(1.22,1.56),(1.22,1.10),(.33,1.10),(.33,-1.48),(-.33,-1.48),(-.33,1.10)],
        [(-1.01,-1.48),(1.02,-1.48),(1.02,-.99),(-.39,-.99),(-.39,-.23),(.72,-.23),(.72,.25),(-.39,.25),(-.39,1.02),(1.02,1.02),(1.02,1.52),(-1.01,1.52)],
        [(.98,-1.49),(-.42,-1.49),(-1.11,-.83),(-1.11,.83),(-.42,1.52),(.98,1.52),(.98,1.02),(-.18,1.02),(-.50,.64),(-.50,-.61),(-.18,-.98),(.98,-.98)],
        [(-1.06,-1.48),(-.46,-1.48),(-.46,-.24),(.49,-.24),(.49,-1.48),(1.08,-1.48),(1.08,1.52),(.49,1.52),(.49,.27),(-.46,.27),(-.46,1.52),(-1.06,1.52)],
    ]
    for i, (letter,nodes) in enumerate(zip("TECH",letters)):
        x = (i-1.5)*2.98
        name = f"Letter_T_{'NESW'[direction]}" if i == 0 else "TECH signs"
        shape(name,gold,[(x+u,35.1+v) for u,v in nodes],depth+.24,depth+.53,center,angle)

roof("Tower slate",0,tower_y,8.6,7.8,39.9,10.3)
for x in (-7.7,7.7):
    for y in (tower_y-6.9,tower_y+6.9):
        box("Corner turrets",brick,x,y,38.4,1.45,1.45,3.9)
        roof("Turret slate",x,y,1,1,40.3,2.9)
box("Finial",gold,0,tower_y,50.65,.47,.47,1.3)

for (name, material), (vertices, faces) in meshes.items():
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(material)

bpy.ops.export_scene.gltf(filepath=str(Path(sys.argv[1]).resolve()), export_format="GLB")
