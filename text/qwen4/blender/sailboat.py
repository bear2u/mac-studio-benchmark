import bpy, bmesh, math
from mathutils import Vector, Matrix

# ---------------------------------------------------------------- utilities
def make_mat(name, color, rough=0.5, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1.0)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    return m

def obj_from_bm(name, bm, mat, smooth=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if mat:
        me.materials.append(mat)
    return ob

def add_cyl(bm, p1, p2, r, segs=10):
    p1, p2 = Vector(p1), Vector(p2)
    d = p2 - p1
    L = d.length
    if L < 1e-6:
        return
    mat = Matrix.Translation((p1 + p2) / 2.0) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs,
                          radius1=r, radius2=r, depth=L, matrix=mat)

def add_box(bm, cx, cy, cz, sx, sy, sz):
    v = []
    for dz in (-sz / 2, sz / 2):
        for dy in (-sy / 2, sy / 2):
            for dx in (-sx / 2, sx / 2):
                v.append(bm.verts.new((cx + dx, cy + dy, cz + dz)))
    for idx in [(0,1,3,2),(4,6,7,5),(0,2,6,4),(1,5,7,3),(0,4,5,1),(2,3,7,6)]:
        bm.faces.new([v[i] for i in idx])

def add_sphere(bm, center, scale, segs=16, rings=10):
    mat = Matrix.Translation(center) @ Matrix.Diagonal((*scale, 1.0))
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings,
                              radius=1.0, matrix=mat)

def interp(table, t):
    if t <= table[0][0]:
        return table[0][1]
    if t >= table[-1][0]:
        return table[-1][1]
    for i in range(len(table) - 1):
        t0, v0 = table[i]
        t1, v1 = table[i + 1]
        if t0 <= t <= t1:
            f = (t - t0) / (t1 - t0)
            f = f * f * (3 - 2 * f)
            return v0 + (v1 - v0) * f

def make_prism(name, poly_xz, thickness, mat):
    bm = bmesh.new()
    t = thickness / 2.0
    front = [bm.verts.new((x, -t, z)) for x, z in poly_xz]
    back  = [bm.verts.new((x,  t, z)) for x, z in poly_xz]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    n = len(poly_xz)
    for i in range(n):
        a, b = i, (i + 1) % n
        bm.faces.new([front[a], front[b], back[b], back[a]])
    return obj_from_bm(name, bm, mat)

# ---------------------------------------------------------------- materials
mat_hull  = make_mat("Hull_White",  (0.93, 0.93, 0.95), rough=0.28)
mat_deck  = make_mat("Deck_Teak",   (0.42, 0.26, 0.12), rough=0.60)
mat_cabin = make_mat("Cabin_White", (0.88, 0.88, 0.90), rough=0.38)
mat_glass = make_mat("Window_Glass",(0.03, 0.06, 0.10), rough=0.08)
mat_keel  = make_mat("Keel_Dark",   (0.10, 0.13, 0.22), rough=0.45)
mat_sail  = make_mat("Sail_Cloth",  (0.96, 0.94, 0.88), rough=0.75)
mat_metal = make_mat("Metal_Stainless",(0.72, 0.73, 0.75), rough=0.28, metallic=1.0)
mat_cockpit = make_mat("Cockpit_Floor",(0.30, 0.22, 0.14), rough=0.70)

# ---------------------------------------------------------------- hull tables
L = 9.0
HB    = [(0.00,0.80),(0.10,1.00),(0.25,1.22),(0.45,1.40),
         (0.60,1.38),(0.75,1.18),(0.88,0.80),(0.96,0.35),(1.00,0.05)]
SHEER = [(0.00,0.90),(0.30,0.95),(0.60,1.02),(0.85,1.10),(1.00,1.20)]
DP    = [(0.00,0.70),(0.15,0.95),(0.35,1.15),(0.55,1.30),
         (0.75,1.20),(0.90,0.80),(1.00,0.35)]
FINE  = [(0.00,1.00),(0.50,0.85),(1.00,1.25)]

def station(t):
    x = -4.5 + L * t
    return x, interp(HB, t), interp(SHEER, t), interp(DP, t), interp(FINE, t)

# ---------------------------------------------------------------- hull shell
NST, NSEC = 56, 18
bm = bmesh.new()
rings = []
for i in range(NST + 1):
    x, hb, zd, dp, p = station(i / NST)
    ring = []
    for j in range(NSEC + 1):
        th = -math.pi / 2 + math.pi * j / NSEC
        y = hb * math.sin(th)
        z = zd - dp * (math.cos(th) ** p)
        ring.append(bm.verts.new((x, y, z)))
    rings.append(ring)
for i in range(NST):
    for j in range(NSEC):
        bm.faces.new([rings[i][j], rings[i+1][j],
                      rings[i+1][j+1], rings[i][j+1]])
bm.faces.new(list(reversed(rings[0])))
bm.faces.new(list(reversed(rings[-1])))
obj_from_bm("Hull", bm, mat_hull, smooth=True)

# ---------------------------------------------------------------- deck (cambered)
bm = bmesh.new()
K = 14
drows = []
for i in range(NST + 1):
    x, hb, zd, dp, p = station(i / NST)
    row = []
    for j in range(K + 1):
        y = -hb + 2 * hb * j / K
        camber = 0.06 * (1.0 - (y / hb) ** 2)
        row.append(bm.verts.new((x, y, zd + 0.02 + camber)))
    drows.append(row)
for i in range(NST):
    for j in range(K):
        bm.faces.new([drows[i][j], drows[i+1][j],
                      drows[i+1][j+1], drows[i][j+1]])
obj_from_bm("Deck", bm, mat_deck)

# ---------------------------------------------------------------- cockpit
bm = bmesh.new()
add_box(bm, -2.7, 0.0, 0.93, 1.7, 1.30, 0.06)          # recessed floor
for s in (-1, 1):                                       # coaming sides
    add_box(bm, -2.7, s * 0.68, 1.06, 1.7, 0.08, 0.22)
add_box(bm, -3.52, 0.0, 1.06, 0.08, 1.44, 0.22)         # aft coaming
obj_from_bm("Cockpit", bm, mat_cockpit)

# ---------------------------------------------------------------- cabin
bm = bmesh.new()
bot = [bm.verts.new(p) for p in [(-1.7,-0.70,0.92),( 1.30,-0.70,0.92),
                                 ( 1.30, 0.70,0.92),(-1.7, 0.70,0.92)]]
top = [bm.verts.new(p) for p in [(-1.55,-0.58,1.48),( 1.15,-0.58,1.48),
                                 ( 1.15, 0.58,1.48),(-1.55, 0.58,1.48)]]
bm.faces.new(list(reversed(bot)))
bm.faces.new(top)
for i in range(4):
    a, b = i, (i + 1) % 4
    bm.faces.new([bot[a], bot[b], top[b], top[a]])
obj_from_bm("Cabin", bm, mat_cabin)

# cambered cabin top + hatches
bm = bmesh.new()
add_box(bm, -0.2, 0.0, 1.52, 2.4, 1.05, 0.10)
add_box(bm, -0.9, 0.0, 1.60, 0.55, 0.55, 0.08)          # fore hatch
add_box(bm,  0.5, 0.0, 1.60, 0.45, 0.45, 0.08)          # aft hatch
obj_from_bm("Cabin_Top", bm, mat_cabin)

# longer, lower windows: sides + windshield
bm = bmesh.new()
for wx in (-1.15, -0.40, 0.35, 0.95):
    for s in (-1, 1):
        add_box(bm, wx, s * 0.665, 1.24, 0.58, 0.06, 0.24)
add_box(bm, 1.24, 0.0, 1.24, 0.06, 1.05, 0.28)          # windshield
obj_from_bm("Windows", bm, mat_glass)

# ---------------------------------------------------------------- keel (swept fin + bulb)
make_prism("Keel", [(1.30,0.20),(0.90,-0.70),(0.20,-1.45),
                    (-0.60,-1.45),(-0.95,-0.55),(-0.85,0.20)], 0.15, mat_keel)
bm = bmesh.new()
add_sphere(bm, (-0.20, 0.0, -1.48), (0.68, 0.085, 0.085))
obj_from_bm("Keel_Bulb", bm, mat_keel, smooth=True)

# ---------------------------------------------------------------- rudder (swept, rooted in hull)
make_prism("Rudder", [(-3.65,0.75),(-3.85,-0.90),(-4.05,-1.35),
                      (-4.32,-1.35),(-4.38,-0.40),(-4.32,0.75)], 0.10, mat_keel)

# ---------------------------------------------------------------- mast & boom
MAST_X = 1.45
bm = bmesh.new()
add_cyl(bm, (MAST_X, 0, 0.95), (MAST_X, 0, 8.80), 0.065, segs=14)   # mast
add_cyl(bm, (MAST_X, 0, 8.80), (MAST_X, 0, 8.92), 0.045, segs=10)   # masthead cap
add_cyl(bm, (MAST_X - 0.02, 0, 1.95), (-3.30, 0, 1.95), 0.05, segs=12)  # boom
add_cyl(bm, (MAST_X, 0, 1.95), (MAST_X - 0.18, 0, 1.95), 0.075, segs=10) # gooseneck
add_cyl(bm, (MAST_X, 0, 5.60), (MAST_X, -1.05, 5.45), 0.030, segs=8)     # spreader
add_cyl(bm, (MAST_X, 0, 5.60), (MAST_X,  1.05, 5.45), 0.030, segs=8)
obj_from_bm("Mast_Boom", bm, mat_metal)

# ---------------------------------------------------------------- sails
def build_sail(name, T, H, C, belly, nu=16, nw=10):
    bm = bmesh.new()
    grid = []
    for i in range(nu + 1):
        u = i / nu
        Lp = T.lerp(H, u)
        Ep = C.lerp(H, u)
        row = []
        for j in range(nw + 1):
            w = j / nw
            p = Lp.lerp(Ep, w)
            p.y += belly * math.sin(math.pi * w) * (1.0 - 0.45 * u)
            row.append(bm.verts.new(p))
        grid.append(row)
    for i in range(nu):
        for j in range(nw):
            bm.faces.new([grid[i][j], grid[i+1][j],
                          grid[i+1][j+1], grid[i][j+1]])
    return obj_from_bm(name, bm, mat_sail, smooth=True)

# mainsail: foot on boom, luff on mast
build_sail("Mainsail", Vector((MAST_X - 0.04, 0, 2.00)),
           Vector((MAST_X - 0.04, 0, 8.55)),
           Vector((-3.20, 0, 2.00)), 0.55)

# jib: luff along the forestay (masthead 1.45,8.70 -> bow 4.40,1.20)
build_sail("Jib", Vector((4.30, 0, 1.10)),
           Vector((2.39, 0, 6.30)),
           Vector((1.75, 0, 1.60)), 0.45)

# ---------------------------------------------------------------- rigging
bm = bmesh.new()
add_cyl(bm, (MAST_X, 0, 8.70), (4.40, 0, 1.20), 0.018)          # forestay
add_cyl(bm, (MAST_X, 0, 8.70), (-4.40, 0, 1.00), 0.018)         # backstay
for s in (-1, 1):
    add_cyl(bm, (MAST_X, 0, 8.55), (MAST_X - 0.5, s * 1.28, 1.05), 0.014)  # shrouds
    add_cyl(bm, (MAST_X, 0, 8.55), (MAST_X + 0.3, s * 1.25, 1.05), 0.014)
    add_cyl(bm, (1.75, s * 0.06, 1.60), (0.60, s * 0.62, 1.05), 0.011)     # jib sheets
add_cyl(bm, (-3.25, 0.0, 1.98), (-2.30, 0.35, 1.02), 0.011)                 # mainsheet
obj_from_bm("Rigging", bm, mat_metal)

# ---------------------------------------------------------------- railing
bm = bmesh.new()
ts = [0.10,0.18,0.26,0.34,0.42,0.50,0.58,0.66,0.74,0.82,0.90]
for s in (-1, 1):
    tops, mids = [], []
    for t in ts:
        x, hb, zd, dp, p = station(t)
        base = Vector((x, s * hb * 0.95, zd + 0.04))
        top  = base + Vector((0, 0, 0.48))
        mid  = base + Vector((0, 0, 0.25))
        add_cyl(bm, base, top, 0.022, segs=8)
        tops.append(top)
        mids.append(mid)
    for i in range(len(tops) - 1):
        add_cyl(bm, tops[i], tops[i+1], 0.015, segs=6)   # top lifeline
        add_cyl(bm, mids[i], mids[i+1], 0.013, segs=6)   # lower lifeline
# bow pulpit
bx, hb, zd, dp, p = station(0.965)
pl, pr = Vector((bx, -0.30, zd + 0.05)), Vector((bx, 0.30, zd + 0.05))
add_cyl(bm, pl, pl + Vector((0,0,0.45)), 0.022, segs=8)
add_cyl(bm, pr, pr + Vector((0,0,0.45)), 0.022, segs=8)
add_cyl(bm, pl + Vector((0,0,0.45)), pr + Vector((0,0,0.45)), 0.015, segs=6)
# stern pushpit
sx, hb, zd, dp, p = station(0.02)
sl, sr = Vector((sx, -0.55, zd + 0.05)), Vector((sx, 0.55, zd + 0.05))
add_cyl(bm, sl, sl + Vector((0,0,0.45)), 0.022, segs=8)
add_cyl(bm, sr, sr + Vector((0,0,0.45)), 0.022, segs=8)
add_cyl(bm, sl + Vector((0,0,0.45)), sr + Vector((0,0,0.45)), 0.015, segs=6)
obj_from_bm("Railing", bm, mat_metal)
