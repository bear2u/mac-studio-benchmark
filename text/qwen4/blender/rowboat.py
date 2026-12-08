import bpy, bmesh, math
from mathutils import Vector

for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
for coll in (bpy.data.meshes, bpy.data.materials):
    for d in list(coll):
        if d.users == 0:
            coll.remove(d)

COL = bpy.context.collection


def make_mat(name, color, rough=0.55):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    if b:
        b.inputs["Base Color"].default_value = (color[0], color[1], color[2], 1.0)
        b.inputs["Roughness"].default_value = rough
    return m


def obj_from_bmesh(name, bm, mat=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    COL.objects.link(ob)
    if mat:
        ob.data.materials.append(mat)
    return ob


def smooth_by_angle(ob, angle=math.radians(38.0)):
    me = ob.data
    for p in me.polygons:
        p.use_smooth = True
    bm = bmesh.new()
    bm.from_mesh(me)
    for e in bm.edges:
        try:
            e.smooth = (len(e.link_faces) == 2 and e.calc_face_angle() <= angle)
        except Exception:
            e.smooth = False
    bm.to_mesh(me)
    bm.free()


def apply_modifiers(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    new = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    old = ob.data
    ob.data = new
    ob.modifiers.clear()
    if old.users == 0:
        bpy.data.meshes.remove(old)


def loft(bm, rings):
    n = len(rings[0])
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bm.faces.new(list(rings[0])[::-1])
    bm.faces.new(list(rings[-1]))


def tube(bm, pts, radii, segs=12):
    rings = []
    n = len(pts)
    for i in range(n):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == n - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[i + 1] - pts[i - 1]
        t.normalize()
        up = Vector((0, 0, 1))
        if abs(t.dot(up)) > 0.95:
            up = Vector((1, 0, 0))
        side = t.cross(up).normalized()
        up2 = side.cross(t).normalized()
        r = radii[i]
        rings.append([bm.verts.new(pts[i] + side * (r * math.cos(2 * math.pi * k / segs))
                                   + up2 * (r * math.sin(2 * math.pi * k / segs)))
                      for k in range(segs)])
    for i in range(n - 1):
        a, b = rings[i], rings[i + 1]
        for k in range(segs):
            bm.faces.new((a[k], a[(k + 1) % segs], b[(k + 1) % segs], b[k]))
    bm.faces.new(list(rings[0])[::-1])
    bm.faces.new(list(rings[-1]))
    return rings


def box(bm, cx, cy, cz, sx, sy, sz):
    for v in bmesh.ops.create_cube(bm, size=1.0)["verts"]:
        v.co.x = v.co.x * sx + cx
        v.co.y = v.co.y * sy + cy
        v.co.z = v.co.z * sz + cz


MAT_HULL  = make_mat("Wood_Hull",     (0.36, 0.19, 0.09), 0.55)
MAT_RAIL  = make_mat("Wood_Gunwale",  (0.23, 0.12, 0.05), 0.45)
MAT_SEAT  = make_mat("Wood_Seat",     (0.50, 0.31, 0.15), 0.60)
MAT_OAR   = make_mat("Wood_Oar",      (0.58, 0.40, 0.21), 0.50)
MAT_BLADE = make_mat("Wood_OarBlade", (0.26, 0.14, 0.06), 0.45)

# hull parameters: s=0 flat transom stern, s=1 pointed bow
L, HALF_W, DEPTH, THICK = 3.60, 0.62, 0.60, 0.035
NST, NP = 55, 27


def section_params(s):
    w = HALF_W * (0.75 + 0.25 * math.sin(math.pi * s)) * (1.0 - s ** 6) ** 0.6
    w = max(w, 0.004)
    zt = 0.06 + 0.26 * (max(0.0, (s - 0.50) / 0.50) ** 2.0) \
             + 0.06 * (max(0.0, (0.30 - s) / 0.30) ** 2.0)
    zb0 = -DEPTH + 0.30 * (max(0.0, (s - 0.85) / 0.15) ** 2.0)
    df = 1.0 if s < 0.70 else max(0.06, 1.0 - ((s - 0.70) / 0.30) ** 2.0)
    zb = zt - (zt - zb0) * df
    return w, zt, zb


def local_width(x):
    return section_params(max(0.0, min(1.0, (x + L * 0.5) / L)))[0]


# ---------------------------------------------------------------- hull shell
bm = bmesh.new()
grid, stations = [], []
for i in range(NST):
    s = i / (NST - 1)
    x = -L * 0.5 + L * s
    w, zt, zb = section_params(s)
    stations.append((x, w, zt))
    ring = []
    for j in range(NP):
        u = -1.0 + 2.0 * j / (NP - 1)
        drop = (1.0 - u * u) ** 0.7          # round bilge
        ring.append(bm.verts.new(Vector((x, w * u, zt - (zt - zb) * drop))))
    grid.append(ring)
for i in range(NST - 1):
    for j in range(NP - 1):
        bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
bm.faces.new(list(grid[0]))
hull = obj_from_bmesh("Hull", bm, MAT_HULL)
sol = hull.modifiers.new("Plank", 'SOLIDIFY')
sol.thickness, sol.offset = THICK, -1.0
apply_modifiers(hull)
smooth_by_angle(hull)

# ------------------------------------------------------------ cap rail (gunwale)
bm = bmesh.new()
rail_pts = [Vector((x, -w, zt)) for (x, w, zt) in stations] \
         + [Vector((x, w, zt)) for (x, w, zt) in reversed(stations)]
n = len(rail_pts)
rings = []
for i in range(n):
    t = (rail_pts[(i + 1) % n] - rail_pts[(i - 1) % n]).normalized()
    side = t.cross(Vector((0, 0, 1))).normalized()
    c = rail_pts[i] + Vector((0, 0, 0.015))
    rings.append([bm.verts.new(c + side * 0.035 + Vector((0, 0, 0.02))),
                  bm.verts.new(c - side * 0.035 + Vector((0, 0, 0.02))),
                  bm.verts.new(c - side * 0.035 - Vector((0, 0, 0.02))),
                  bm.verts.new(c + side * 0.035 - Vector((0, 0, 0.02)))])
for i in range(n):
    a, b = rings[i], rings[(i + 1) % n]
    for k in range(4):
        bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
rail = obj_from_bmesh("Gunwale_Rail", bm, MAT_RAIL)
smooth_by_angle(rail, math.radians(30))

RAIL_TOP_OFF = 0.035          # rail top above sheer line
PIN_H = 0.11

# ------------------------------------------------------------- bench seats
BENCH_Z = -0.05
for idx, bx in enumerate((-0.75, 0.75), start=1):
    bm = bmesh.new()
    box(bm, bx, 0.0, BENCH_Z, 0.30, 2.0 * (local_width(bx) - 0.03), 0.045)
    seat = obj_from_bmesh("Bench_Seat_%d" % idx, bm, MAT_SEAT)
    bev = seat.modifiers.new("Edge", 'BEVEL')
    bev.width, bev.segments = 0.008, 2
    apply_modifiers(seat)
    smooth_by_angle(seat, math.radians(30))

# ------------------------------------------------------------- thole pins
PIN_X = 0.05
pin_xy = [(PIN_X, -1), (PIN_X, 1)]
bm = bmesh.new()
for px, sgn in pin_xy:
    py = sgn * (local_width(px) - 0.02)
    zt = section_params((px + L * 0.5) / L)[1]
    base = zt + RAIL_TOP_OFF - 0.03
    top = zt + RAIL_TOP_OFF + PIN_H
    ring_lo, ring_hi = [], []
    for k in range(12):
        a = 2 * math.pi * k / 12
        ring_lo.append(bm.verts.new(Vector((px + 0.018 * math.cos(a),
                                            py + 0.018 * math.sin(a), base))))
        ring_hi.append(bm.verts.new(Vector((px + 0.018 * math.cos(a),
                                            py + 0.018 * math.sin(a), top))))
    for k in range(12):
        bm.faces.new((ring_lo[k], ring_lo[(k + 1) % 12],
                      ring_hi[(k + 1) % 12], ring_hi[k]))
    bm.faces.new(ring_lo[::-1])
    bm.faces.new(ring_hi)
pins = obj_from_bmesh("Thole_Pins", bm, MAT_RAIL)
smooth_by_angle(pins)

# ---------------------------------------------------------------- oars
OAR_Z = section_params((PIN_X + L * 0.5) / L)[1] + RAIL_TOP_OFF + PIN_H + 0.024


def build_oar():
    bm = bmesh.new()
    # shaft
    pts = [Vector((x, 0, 0)) for x in (-0.85, -0.4, 0.0, 0.35, 0.55)]
    tube(bm, pts, [0.024, 0.024, 0.024, 0.025, 0.026], segs=12)
    # handle grip + end knob
    tube(bm, [Vector((-1.15, 0, 0)), Vector((-0.85, 0, 0))], [0.032, 0.032], segs=12)
    tube(bm, [Vector((-1.19, 0, 0)), Vector((-1.15, 0, 0))], [0.036, 0.036], segs=12)
    # collar between shaft and blade
    tube(bm, [Vector((0.53, 0, 0)), Vector((0.60, 0, 0))], [0.030, 0.030], segs=12)
    # blade
    secs = [(0.58, 0.020, 0.008), (0.70, 0.060, 0.012), (0.85, 0.095, 0.014),
            (1.00, 0.105, 0.014), (1.15, 0.080, 0.012), (1.25, 0.035, 0.009),
            (1.30, 0.010, 0.006)]
    loft(bm, [[bm.verts.new(Vector((x, -hw, -th))), bm.verts.new(Vector((x, hw, -th))),
               bm.verts.new(Vector((x, hw, th))), bm.verts.new(Vector((x, -hw, th)))]
              for (x, hw, th) in secs])
    ob = obj_from_bmesh("tmp_oar", bm, MAT_OAR)
    ob.data.materials.append(MAT_BLADE)
    for p in ob.data.polygons:
        if p.center.x > 0.56:
            p.material_index = 1
    smooth_by_angle(ob)
    return ob


FEATHER = math.radians(12)
for name, (px, sgn) in (("Oar_1", pin_xy[0]), ("Oar_2", pin_xy[1])):
    oar = build_oar()
    oar.name = name
    py = sgn * (local_width(px) - 0.02)
    oar.location = (px, py, OAR_Z)
    oar.rotation_euler = (0.0, 0.0, sgn * (math.radians(90) + FEATHER))

# lift so keel rests on z = 0
for ob in bpy.data.objects:
    ob.location.z += DEPTH
