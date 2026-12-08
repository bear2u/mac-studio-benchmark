import bpy, bmesh, math
from mathutils import Vector, Matrix

# ================= scene reset =================
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
for me in list(bpy.data.meshes):
    bpy.data.meshes.remove(me)
for m in list(bpy.data.materials):
    bpy.data.materials.remove(m)

# ================= materials =================
def make_mat(name, color, metallic=0.0, roughness=0.5):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    b = mat.node_tree.nodes.get("Principled BSDF")
    if b:
        b.inputs["Base Color"].default_value = (*color, 1.0)
        b.inputs["Metallic"].default_value = metallic
        b.inputs["Roughness"].default_value = roughness
    return mat

M = {}
M['hull_top']  = make_mat("Hull_Top_Green",      (0.05, 0.23, 0.12), 0.15, 0.45)
M['boot']      = make_mat("Boot_Topping_White",  (0.92, 0.92, 0.88), 0.00, 0.50)
M['hull_bot']  = make_mat("Hull_Bottom_Red",     (0.42, 0.07, 0.05), 0.00, 0.60)
M['deck']      = make_mat("Deck_Teak",           (0.55, 0.41, 0.24), 0.00, 0.75)
M['white']     = make_mat("Superstructure_White",(0.87, 0.88, 0.86), 0.05, 0.40)
M['glass']     = make_mat("Window_Glass",        (0.04, 0.07, 0.09), 0.60, 0.12)
M['steel']     = make_mat("Steel_Grey",          (0.42, 0.44, 0.47), 0.85, 0.35)
M['steeldark'] = make_mat("Steel_Dark",          (0.13, 0.13, 0.15), 0.70, 0.45)
M['black']     = make_mat("Black_Rubber",        (0.03, 0.03, 0.03), 0.00, 0.85)
M['yellow']    = make_mat("Boom_Yellow",         (0.85, 0.65, 0.08), 0.20, 0.50)
M['net']       = make_mat("Net_Brown",           (0.38, 0.28, 0.16), 0.00, 0.90)
M['crate']     = make_mat("Crate_Wood",          (0.50, 0.35, 0.18), 0.00, 0.80)
M['bronze']    = make_mat("Propeller_Bronze",    (0.62, 0.42, 0.18), 0.90, 0.30)
M['orange']    = make_mat("Lifebuoy_Orange",     (0.90, 0.30, 0.04), 0.00, 0.60)
M['red']       = make_mat("Rudder_Red",          (0.45, 0.08, 0.06), 0.10, 0.50)
M['brass']     = make_mat("Porthole_Brass",      (0.65, 0.55, 0.25), 0.90, 0.35)
M['navred']    = make_mat("NavLight_Red",        (0.80, 0.02, 0.02), 0.00, 0.30)
M['navgreen']  = make_mat("NavLight_Green",      (0.02, 0.60, 0.08), 0.00, 0.30)

# ================= generic helpers =================
def new_obj(name, bm, mats=(), smooth=None):
    """smooth: None = flat, 'all' = every face, 'sides' = only quad faces."""
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    for m in mats:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            if smooth == 'all' or len(p.vertices) == 4:
                p.use_smooth = True
    return ob

def add_box(bm, center, size, rot=None):
    ret = bmesh.ops.create_cube(bm, size=1.0)
    Mx = Matrix.Translation(center)
    if rot is not None:
        Mx = Mx @ rot
    Mx = Mx @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    bmesh.ops.transform(bm, matrix=Mx, verts=ret['verts'])

def _cone(bm, r1, r2, depth, segs, matrix):
    try:
        return bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False,
                                     segments=segs, radius1=r1, radius2=r2,
                                     depth=depth, matrix=matrix)
    except TypeError:
        return bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False,
                                     segments=segs, diameter1=2*r1, diameter2=2*r2,
                                     depth=depth, matrix=matrix)

def add_cyl(bm, center, r, depth, axis='Z', segs=16, r2=None):
    Mx = Matrix.Translation(center)
    if axis == 'X':
        Mx = Mx @ Matrix.Rotation(math.pi/2, 4, 'Y')
    elif axis == 'Y':
        Mx = Mx @ Matrix.Rotation(math.pi/2, 4, 'X')
    _cone(bm, r, (r if r2 is None else r2), depth, segs, Mx)

def add_tube(bm, p1, p2, r, segs=8):
    p1, p2 = Vector(p1), Vector(p2)
    d = p2 - p1
    L = d.length
    if L < 1e-6:
        return
    Mx = Matrix.Translation((p1 + p2) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    _cone(bm, r, r, L, segs, Mx)

def add_torus(bm, center, major, minor, axis='Z', maj_seg=28, min_seg=12):
    R = Matrix.Identity(4)
    if axis == 'X':
        R = Matrix.Rotation(math.pi/2, 4, 'Y')
    elif axis == 'Y':
        R = Matrix.Rotation(math.pi/2, 4, 'X')
    rows = []
    for i in range(maj_seg):
        a = 2*math.pi*i/maj_seg
        ca, sa = math.cos(a), math.sin(a)
        row = []
        for j in range(min_seg):
            b = 2*math.pi*j/min_seg
            r = major + minor*math.cos(b)
            p = R @ Vector((r*ca, r*sa, minor*math.sin(b))) + Vector(center)
            row.append(bm.verts.new(p))
        rows.append(row)
    for i in range(maj_seg):
        i2 = (i+1) % maj_seg
        for j in range(min_seg):
            j2 = (j+1) % min_seg
            bm.faces.new((rows[i][j], rows[i][j2], rows[i2][j2], rows[i2][j]))

def add_sphere(bm, center, r):
    try:
        bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=1.0,
                                  matrix=Matrix.Translation(center) @ Matrix.Scale(r, 4))
    except (TypeError, AttributeError):
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r,
                                   matrix=Matrix.Translation(center))

# ================= hull definition =================
# (t, half_beam, keel_z, deck_z, deck_flare)  t=0 stern, t=1 bow; x = -10 + 20t
ST = [
    (0.00, 2.10, -1.55, 2.20, 0.00),
    (0.06, 2.45, -1.80, 2.22, 0.00),
    (0.15, 2.80, -1.95, 2.28, 0.02),
    (0.28, 2.95, -2.00, 2.34, 0.05),
    (0.40, 3.00, -2.00, 2.40, 0.08),
    (0.52, 2.92, -1.92, 2.48, 0.12),
    (0.64, 2.72, -1.80, 2.58, 0.18),
    (0.75, 2.40, -1.58, 2.72, 0.22),
    (0.85, 1.98, -1.28, 2.90, 0.26),
    (0.93, 1.45, -0.90, 3.10, 0.30),
    (0.98, 0.75, -0.50, 3.28, 0.32),
    (1.00, 0.15, -0.25, 3.35, 0.34),
]

WL = 0.35   # waterline height
BT = 0.85   # boot-top stripe top
NB = 6      # segments in bottom band
NT = 9      # segments in topsides band

def hull_params(x):
    t = max(0.0, min(1.0, (x + 10.0) / 20.0))
    for i in range(len(ST) - 1):
        if t <= ST[i+1][0]:
            t0, t1 = ST[i][0], ST[i+1][0]
            f = (t - t0) / (t1 - t0)
            a, b = ST[i], ST[i+1]
            return (a[1]+(b[1]-a[1])*f, a[2]+(b[2]-a[2])*f,
                    a[3]+(b[3]-a[3])*f, a[4]+(b[4]-a[4])*f)
    return ST[-1][1:]

def deck_z(x):
    return hull_params(x)[2]

def prof(hb, flare, v):
    return hb * (math.sin(v * math.pi / 2) ** 0.75) * (1.0 + flare * v**3)

def half_width_at(x, z):
    hb, keel, deck, fl = hull_params(x)
    v = max(0.0, min(1.0, (z - keel) / (deck - keel)))
    return prof(hb, fl, v)

# profile point list with identical index layout on every station so the
# waterline / boot-top bands stay perfectly horizontal.
# band codes: 0 = topsides, 1 = boot stripe, 2 = bottom
def station_profile(hb, keel, deck, flare):
    def yv(z):
        v = (z - keel) / (deck - keel)
        return prof(hb, flare, v)
    pts = []
    for i in range(NT, -1, -1):                      # port topsides deck -> BT
        z = BT + (deck - BT) * i / NT
        pts.append((-yv(z), z, 0))
    pts[-1] = (-yv(BT), BT, 1)                       # interval to WL = stripe
    pts.append((-yv(WL), WL, 2))                     # port waterline point
    for i in range(NB - 1, -1, -1):                  # port bottom WL -> keel
        z = keel + (WL - keel) * i / NB
        pts.append((-yv(z), z, 2))
    for i in range(1, NB + 1):                       # stbd bottom keel -> WL
        z = keel + (WL - keel) * i / NB
        pts.append((yv(z), z, 2))
    pts[-1] = (pts[-1][0], pts[-1][1], 1)            # stbd waterline -> stripe
    pts.append((yv(BT), BT, 0))                      # stbd boot-top point
    for i in range(1, NT + 1):                       # stbd topsides BT -> deck
        z = BT + (deck - BT) * i / NT
        pts.append((yv(z), z, 0))
    return pts

# ================= hull shell with clean horizontal bands =================
bm = bmesh.new()
rings = []
for (t, hb, keel, deck, flare) in ST:
    x = -10.0 + 20.0 * t
    pts = station_profile(hb, keel, deck, flare)
    rings.append([bm.verts.new((x, y, z)) for (y, z, b) in pts])
bands = [p[2] for p in station_profile(*ST[0][1:])]
# number of quads between two consecutive rings = number of points - 1
nseg = len(bands) - 1
for i in range(len(ST) - 1):
    for j in range(nseg):
        f = bm.faces.new((rings[i][j], rings[i][j+1],
                          rings[i+1][j+1], rings[i+1][j]))
        f.material_index = bands[j]

# index landmarks (identical on every ring)
i_pBT, i_pWL = NT, NT + 1
i_keel = NT + 1 + NB
i_sWL = NT + 1 + 2 * NB
i_sBT = NT + 2 + 2 * NB
i_sDeck = 2 * NT + 2 + 2 * NB

# per-band transom (stern) and stem (bow) caps
for ring, mat in ((rings[0], None), (rings[-1], None)):
    top_loop = list(range(0, i_pBT + 1)) + list(range(i_sBT, i_sDeck + 1))
    f = bm.faces.new([ring[k] for k in top_loop]); f.material_index = 0
    f = bm.faces.new([ring[i_pBT], ring[i_pWL], ring[i_sWL], ring[i_sBT]])
    f.material_index = 1
    bot_loop = list(range(i_pWL, i_sWL + 1))
    f = bm.faces.new([ring[k] for k in bot_loop]); f.material_index = 2

bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
hull = new_obj("Hull", bm, [M['hull_top'], M['boot'], M['hull_bot']])
for p in hull.data.polygons:
    if len(p.vertices) == 4:
        p.use_smooth = True

# ================= deck =================
bm = bmesh.new()
Mn = 7
rows = []
for (t, hb, keel, deck, flare) in ST:
    x = -10.0 + 20.0 * t
    yd = prof(hb, flare, 1.0)
    row = []
    for j in range(Mn + 1):
        y = -yd + 2.0 * yd * j / Mn
        z = deck + (0.08 * (1.0 - (y / yd) ** 2) if yd > 1e-3 else 0.0)
        row.append(bm.verts.new((x, y, z)))
    rows.append(row)
for i in range(len(rows) - 1):
    for j in range(Mn):
        bm.faces.new((rows[i][j], rows[i][j+1], rows[i+1][j+1], rows[i+1][j]))
new_obj("Deck", bm, [M['deck']])

# ================= bulwarks =================
def bulwark(name, s):
    bm = bmesh.new()
    pts = []
    for (t, hb, keel, deck, flare) in ST:
        pts.append((-10.0 + 20.0 * t, prof(hb, flare, 1.0) * s, deck, t))
    ib, it, ob, ot = [], [], [], []
    for i, (x, y, z, t) in enumerate(pts):
        x0, y0 = pts[max(i-1, 0)][0], pts[max(i-1, 0)][1]
        x1, y1 = pts[min(i+1, len(pts)-1)][0], pts[min(i+1, len(pts)-1)][1]
        tx, ty = x1 - x0, y1 - y0
        L = math.hypot(tx, ty) or 1.0
        tx, ty = tx / L, ty / L
        nx, ny = -s * ty, s * tx
        h = 0.55 + 0.45 * t
        ib.append(bm.verts.new((x, y, z)))
        it.append(bm.verts.new((x, y, z + h)))
        ob.append(bm.verts.new((x + nx*0.09, y + ny*0.09, z)))
        ot.append(bm.verts.new((x + nx*0.09, y + ny*0.09, z + h)))
    for i in range(len(pts) - 1):
        bm.faces.new((ib[i], ib[i+1], it[i+1], it[i]))
        bm.faces.new((ob[i], ob[i+1], ot[i+1], ot[i]))
        bm.faces.new((it[i], it[i+1], ot[i+1], ot[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return new_obj(name, bm, [M['hull_top']])

bulwark("Bulwark_Port", 1)
bulwark("Bulwark_Starboard", -1)

# ================= wheelhouse =================
bm = bmesh.new()
add_box(bm, (2.5, 0, 3.5), (3.4, 4.2, 2.3))
new_obj("Wheelhouse", bm, [M['white']])

frame_bm, glass_bm = bmesh.new(), bmesh.new()
for yc in (-1.3, 0.0, 1.3):                      # front windows
    add_box(frame_bm, (4.21, yc, 3.95), (0.12, 1.15, 1.00))
    add_box(glass_bm, (4.23, yc, 3.95), (0.10, 0.95, 0.85))
for xc in (2.3, 3.5):                            # side windows
    for s in (1, -1):
        add_box(frame_bm, (xc, s*2.11, 3.95), (1.00, 0.12, 0.90))
        add_box(glass_bm, (xc, s*2.13, 3.95), (0.85, 0.10, 0.75))
add_box(frame_bm, (1.15, 2.11, 3.30), (0.95, 0.10, 1.95))   # door frame
new_obj("Window_Frames", frame_bm, [M['white']])
new_obj("Window_Glass", glass_bm, [M['glass']])

bm = bmesh.new()
add_box(bm, (1.15, 2.15, 3.30), (0.80, 0.06, 1.80))
new_obj("Wheelhouse_Door", bm, [M['steel']])
bm = bmesh.new()
add_box(bm, (1.15, 2.17, 3.95), (0.50, 0.04, 0.40))
new_obj("Door_Window", bm, [M['glass']])

bm = bmesh.new()
add_box(bm, (2.4, 0, 4.72), (3.9, 4.6, 0.12))
new_obj("Wheelhouse_Roof", bm, [M['white']])

# roof railings
bm = bmesh.new()
rz0, rz1 = 4.78, 5.45
corners = [(0.55, 2.2), (4.25, 2.2), (4.25, -2.2), (0.55, -2.2)]
for i in range(4):
    x0, y0 = corners[i]
    x1, y1 = corners[(i+1) % 4]
    for h in (0.35, 0.67):
        add_tube(bm, (x0, y0, rz0 + h), (x1, y1, rz0 + h), 0.015, 8)
for (x, y) in corners:
    add_tube(bm, (x, y, rz0), (x, y, rz1), 0.018, 8)
new_obj("Roof_Railings", bm, [M['steel']], smooth='sides')

# radar + antennas + nav lights
bm = bmesh.new()
add_cyl(bm, (1.3, 0, 4.95), 0.07, 0.35, 'Z', 12)
add_box(bm, (1.3, 0, 5.18), (0.30, 1.90, 0.16))
new_obj("Radar_Scanner", bm, [M['white']])
bm = bmesh.new()
add_cyl(bm, (3.3, 0.9, 4.87), 0.16, 0.18, 'Z', 16)
new_obj("Radar_2", bm, [M['white']], smooth='sides')
bm = bmesh.new()
for (x, y, h) in ((0.7, 2.1, 1.5), (0.7, -2.1, 1.1), (4.0, 2.1, 1.8), (4.0, -2.1, 1.3)):
    add_cyl(bm, (x, y, 4.78 + h/2), 0.018, h, 'Z', 8)
new_obj("Antennas", bm, [M['steeldark']], smooth='sides')
bm = bmesh.new()
add_sphere(bm, (4.05,  2.20, 4.95), 0.07)
new_obj("NavLight_Port_Red", bm, [M['navred']], smooth='all')
bm = bmesh.new()
add_sphere(bm, (4.05, -2.20, 4.95), 0.07)
new_obj("NavLight_Stbd_Green", bm, [M['navgreen']], smooth='all')

# ================= funnel =================
bm = bmesh.new()
add_cyl(bm, (-0.8, 0, 3.75), 0.62, 2.9, 'Z', 24, r2=0.50)
new_obj("Funnel", bm, [M['white']], smooth='sides')
bm = bmesh.new()
add_cyl(bm, (-0.8, 0, 5.26), 0.51, 0.18, 'Z', 24)
new_obj("Funnel_Top", bm, [M['black']], smooth='sides')
bm = bmesh.new()
add_cyl(bm, (-0.8, 0, 4.60), 0.585, 0.24, 'Z', 24)
new_obj("Funnel_Band", bm, [M['yellow']], smooth='sides')
bm = bmesh.new()
add_cyl(bm, (-0.8, 0.22, 5.55), 0.09, 0.60, 'Z', 12)
new_obj("Funnel_Exhaust", bm, [M['steeldark']], smooth='sides')

# ================= mast, boom, rigging =================
bm = bmesh.new()
add_cyl(bm, (-3.2, 0, 4.8), 0.11, 5.2, 'Z', 16)
add_cyl(bm, (-3.2, 0, 6.3), 0.045, 1.7, 'Y', 12)
new_obj("Mast", bm, [M['steel']], smooth='sides')

bm = bmesh.new()
add_tube(bm, (-3.2, 0, 6.45), (-7.55, 0, 4.30), 0.085, 12)
add_cyl(bm, (-7.55, 0, 4.30), 0.11, 0.25, 'Z', 12)
new_obj("Cargo_Boom", bm, [M['yellow']], smooth='sides')

bow_anchor = (9.0, 0.0, deck_z(9.0) + 0.55)
bm = bmesh.new()
add_tube(bm, (-3.2, 0, 7.35), (-7.55, 0, 4.42), 0.015, 6)    # topping lift
add_tube(bm, (-3.2, 0, 7.35), bow_anchor, 0.015, 6)          # forestay
add_tube(bm, (-3.2, 0, 7.35), (-9.4, 0, deck_z(-9.4) + 0.35), 0.015, 6)  # backstay
for s in (1, -1):
    add_tube(bm, (-3.2, 0, 6.9), (-3.2, s*2.0, 2.70), 0.015, 6)
    add_tube(bm, (-3.2, 0, 7.1), (-5.6, s*1.3, 2.50), 0.015, 6)
new_obj("Rigging", bm, [M['steeldark']], smooth='sides')

# ================= net drum + winch at stern =================
bm = bmesh.new()
add_cyl(bm, (-7.3, 0, 3.15), 0.80, 2.6, 'Y', 24)
new_obj("Net_Drum_Core", bm, [M['net']], smooth='sides')
bm = bmesh.new()
add_cyl(bm, (-7.3,  1.34, 3.15), 0.95, 0.08, 'Y', 28)
new_obj("Net_Drum_Flange_Port", bm, [M['steel']], smooth='sides')
bm = bmesh.new()
add_cyl(bm, (-7.3, -1.34, 3.15), 0.95, 0.08, 'Y', 28)
new_obj("Net_Drum_Flange_Starboard", bm, [M['steel']], smooth='sides')
bm = bmesh.new()
add_cyl(bm, (-7.3, 0, 3.15), 0.07, 3.2, 'Y', 12)
new_obj("Net_Drum_Shaft", bm, [M['steeldark']], smooth='sides')
bm = bmesh.new()
add_box(bm, (-7.3,  1.50, 2.70), (0.55, 0.09, 1.05))
add_box(bm, (-7.3, -1.50, 2.70), (0.55, 0.09, 1.05))
new_obj("Net_Drum_Supports", bm, [M['steeldark']])

bm = bmesh.new()
add_box(bm, (-5.6, 0, 2.50), (0.80, 1.60, 0.40))
new_obj("Winch_Base", bm, [M['steeldark']])
bm = bmesh.new()
add_cyl(bm, (-5.6, 0, 2.85), 0.26, 1.15, 'Y', 16)
new_obj("Winch_Drum", bm, [M['steel']], smooth='sides')
bm = bmesh.new()
add_cyl(bm, (-5.6,  0.60, 2.85), 0.38, 0.06, 'Y', 20)
add_cyl(bm, (-5.6, -0.60, 2.85), 0.38, 0.06, 'Y', 20)
new_obj("Winch_Flanges", bm, [M['steel']], smooth='sides')

# ================= deck hatches =================
def hatch(name, x, y, sx, sy):
    dz = deck_z(x)
    bm = bmesh.new()
    add_box(bm, (x, y, dz + 0.12), (sx, sy, 0.34))
    new_obj(name + "_Coaming", bm, [M['steel']])
    bm = bmesh.new()
    add_box(bm, (x, y, dz + 0.33), (sx + 0.14, sy + 0.14, 0.07))
    add_box(bm, (x + sx*0.3, y, dz + 0.40), (0.12, 0.12, 0.08))
    new_obj(name + "_Cover", bm, [M['hull_top']])

hatch("Hatch_Fwd",  5.8, 0, 1.4, 1.1)
hatch("Hatch_Fwd2", 8.0, 0, 1.0, 0.9)
hatch("Hatch_Aft", -4.6, 0, 1.1, 1.3)

# ================= deck cargo / fittings =================
bm = bmesh.new()
add_box(bm, (-4.4,  1.35, deck_z(-4.4) + 0.32), (0.85, 0.65, 0.60))
add_box(bm, (-4.4, -1.35, deck_z(-4.4) + 0.32), (0.85, 0.65, 0.60))
add_box(bm, (-4.4,  1.35, deck_z(-4.4) + 0.66), (0.70, 0.55, 0.12))
new_obj("Deck_Crates", bm, [M['crate']])

bm = bmesh.new()
add_box(bm, (-6.2, -1.30, deck_z(-6.2) + 0.28), (1.20, 0.80, 0.50),
        rot=Matrix.Rotation(math.radians(8), 4, 'Z'))
new_obj("Net_Pile", bm, [M['net']])

bm = bmesh.new()
add_torus(bm, (6.8, 0.85, deck_z(6.8) + 0.07), 0.30, 0.06, 'Z')
add_torus(bm, (6.8, 0.85, deck_z(6.8) + 0.16), 0.24, 0.05, 'Z')
new_obj("Rope_Coil", bm, [M['black']], smooth='all')

bm = bmesh.new()
add_cyl(bm, (7.4, 0, deck_z(7.4) + 0.20), 0.18, 0.40, 'Z', 16)
add_cyl(bm, (7.4, 0, deck_z(7.4) + 0.44), 0.24, 0.08, 'Z', 16)
new_obj("Capstan", bm, [M['steel']], smooth='sides')

bm = bmesh.new()
for y in (-0.9, 0.9):
    add_cyl(bm, (0.9, y, deck_z(0.9) + 0.25), 0.09, 0.5, 'Z', 12)
new_obj("Vent_Pipes", bm, [M['steeldark']], smooth='sides')

# ================= bollards + bow windlass =================
bm = bmesh.new()
for x in (5.0, 8.6):
    hb, keel, deck, fl = hull_params(x)
    for s in (1, -1):
        y = s * hb * (1 + fl) * 0.75
        add_cyl(bm, (x, y, deck + 0.16), 0.075, 0.34, 'Z', 12)
        add_cyl(bm, (x, y, deck + 0.35), 0.100, 0.05, 'Z', 12)
new_obj("Bollards", bm, [M['steeldark']], smooth='sides')

dz = deck_z(9.0)
bm = bmesh.new()
add_box(bm, (9.0, 0, dz + 0.08), (0.5, 0.9, 0.2))
add_cyl(bm, (9.0, 0, dz + 0.25), 0.13, 1.1, 'Y', 16)
add_cyl(bm, (9.0,  0.45, dz + 0.25), 0.19, 0.12, 'Y', 16)
add_cyl(bm, (9.0, -0.45, dz + 0.25), 0.19, 0.12, 'Y', 16)
new_obj("Windlass", bm, [M['steel']], smooth='sides')

# ================= cylinder fenders hanging on the hull side =================
bm = bmesh.new()
for x in (-5.0, -1.5, 5.2):
    hb, keel, deck, fl = hull_params(x)
    z0 = deck - 0.55
    y = half_width_at(x, z0)
    for s in (1, -1):
        add_cyl(bm, (x, s * (y + 0.10), z0), 0.11, 0.90, 'Z', 12)
new_obj("Fenders", bm, [M['black']], smooth='sides')

# ================= portholes =================
rim_bm, glass_bm = bmesh.new(), bmesh.new()
for x in (-6.5, -5.0, -3.5, -2.0, 5.5, 7.0, 8.3):
    y = half_width_at(x, 1.45)
    for s in (1, -1):
        add_cyl(rim_bm,   (x, s*(y - 0.01), 1.45), 0.14, 0.08, 'Y', 16)
        add_cyl(glass_bm, (x, s*(y + 0.01), 1.45), 0.10, 0.14, 'Y', 16)
new_obj("Porthole_Rims", rim_bm, [M['brass']], smooth='sides')
new_obj("Porthole_Glass", glass_bm, [M['glass']], smooth='sides')

# ================= foredeck railings =================
bm = bmesh.new()
for s in (1, -1):
    pts = []
    x = 5.0
    while x <= 9.51:
        hb, keel, deck, fl = hull_params(x)
        t = (x + 10.0) / 20.0
        pts.append((x, s * prof(hb, fl, 1.0) * 0.86, deck + 0.55 + 0.45 * t))
        x += 0.625
    for (x, y, zb) in pts:
        add_tube(bm, (x, y, zb), (x, y, zb + 0.72), 0.020, 8)
    for i in range(len(pts) - 1):
        x0, y0, z0 = pts[i]
        x1, y1, z1 = pts[i+1]
        for h in (0.38, 0.72):
            add_tube(bm, (x0, y0, z0 + h), (x1, y1, z1 + h), 0.015, 8)
new_obj("Railings_Foredeck", bm, [M['steel']], smooth='sides')

# ================= lifebuoys =================
bm = bmesh.new()
add_torus(bm, (4.32, 0.0, 2.95), 0.32, 0.08, 'X')
new_obj("Lifebuoy_Front", bm, [M['orange']], smooth='all')
bm = bmesh.new()
add_torus(bm, (2.9, -2.22, 3.10), 0.32, 0.08, 'Y')
new_obj("Lifebuoy_Side", bm, [M['orange']], smooth='all')

# ================= propeller + rudder =================
bm = bmesh.new()
add_tube(bm, (-8.4, 0, -1.78), (-9.6, 0, -1.78), 0.07, 12)
add_cyl(bm, (-8.55, 0, -1.78), 0.13, 0.5, 'X', 16)
new_obj("Propeller_Shaft", bm, [M['steeldark']], smooth='sides')

bm = bmesh.new()
add_cyl(bm, (-9.5, 0, -1.78), 0.15, 0.40, 'X', 16)
for k in range(4):
    ret = bmesh.ops.create_cube(bm, size=1.0)
    Mx = (Matrix.Translation((-9.5, 0, -1.78)) @
          Matrix.Rotation(k * math.pi / 2, 4, 'X') @
          Matrix.Translation((0, 0, 0.42)) @
          Matrix.Rotation(math.radians(32), 4, 'Z') @
          Matrix.Diagonal((0.05, 0.36, 0.66, 1.0)))
    bmesh.ops.transform(bm, matrix=Mx, verts=ret['verts'])
new_obj("Propeller", bm, [M['bronze']])

bm = bmesh.new()
add_box(bm, (-10.05, 0, -0.65), (0.80, 0.10, 2.20))
add_cyl(bm, (-10.0, 0, -0.45), 0.05, 2.4, 'Z', 12)
new_obj("Rudder", bm, [M['red']])

print("Trawler built:", len(bpy.data.objects), "objects")
