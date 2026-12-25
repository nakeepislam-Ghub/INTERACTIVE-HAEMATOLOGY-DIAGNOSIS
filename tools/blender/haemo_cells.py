# Blender script: builds the haematopoiesis cell models and exports one GLB.
# Run: blender -b -P haemo_cells.py -- <out.glb> [preview.png]
import bpy, bmesh, math, random, sys
from mathutils import Vector, noise

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else 'haemo_cells.glb'
PREV = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
col = scn.collection

def link(o):
    col.objects.link(o); return o

def finish(o, name):
    o.name = name; o.data.name = name
    for p in o.data.polygons: p.use_smooth = True
    return o

def ico(r, sub=4):
    me = bpy.data.meshes.new('ico'); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    bm.to_mesh(me); bm.free()
    return link(bpy.data.objects.new('ico', me))

def displace(o, fn):
    for v in o.data.vertices:
        n = v.co.normalized()
        v.co = v.co + n * fn(v.co, n)
    o.data.update()

def fbm(p, s, oct=4):
    return noise.fractal(p * s, 0.5, 2.0, oct, noise_basis='PERLIN_ORIGINAL')

def membrane(r, seed, amp=.035, freq=2.2, villi=0, villi_len=.12, blebs=0):
    """Cell membrane: soft wobble, optional microvilli and blebs."""
    o = ico(r, 5)
    off = Vector((seed * 3.1, seed * 1.7, seed * 2.3))
    rnd = random.Random(seed)
    tips = [Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized() for _ in range(villi)]
    bl = [(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized(), rnd.uniform(.25, .45)) for _ in range(blebs)]
    def f(p, n):
        d = fbm(p + off, freq) * amp * r / .7 + fbm(p + off * 2, freq * 4, 2) * amp * .35
        for t in tips:
            c = n.dot(t)
            if c > .992: d += villi_len * ((c - .992) / .008) ** 1.5
        for t, s in bl:
            c = n.dot(t)
            if c > .93: d += r * s * .35 * math.sin((c - .93) / .07 * math.pi / 2)
        return d
    displace(o, f)
    return o

def metaball_mesh(elems, res=.06, thresh=.6):
    """elems: list of (type, co, radius, extra) -> meshed metaball."""
    mb = bpy.data.metaballs.new('mb'); mb.resolution = res; mb.render_resolution = res; mb.threshold = thresh
    o = link(bpy.data.objects.new('mb', mb))
    for e in elems:
        el = mb.elements.new(type=e[0]); el.co = e[1]; el.radius = e[2]
        if e[0] == 'CAPSULE':
            el.size_x = e[3].get('sx', .2)
            if 'rot' in e[3]: el.rotation = e[3]['rot']
        if e[0] == 'ELLIPSOID':
            el.size_x, el.size_y, el.size_z = e[3]['s']
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o); bpy.data.metaballs.remove(mb)
    return link(bpy.data.objects.new('m', me))

def chromatin(o, seed, amp=.018, freq=7):
    off = Vector((seed, seed * .5, -seed))
    displace(o, lambda p, n: fbm(p + off, freq, 3) * amp + abs(fbm(p - off, freq * 2.3, 2)) * amp * .6)

def decimate(o, ratio):
    if ratio >= 1: return
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.modifier_apply(modifier='d'); o.select_set(False)

def fit(o, target):
    """Scale a mesh so its mean radius is `target`."""
    vs = o.data.vertices; c = sum((v.co for v in vs), Vector()) / len(vs)
    mr = sum((v.co - c).length for v in vs) / len(vs)
    for v in vs: v.co = (v.co - c) * (target / mr)
    o.data.update()

def round_nuc(r, seed, squash=(1, 1, 1), notch=0, amp=.02):
    o = ico(r, 4)
    for v in o.data.vertices:
        v.co.x *= squash[0]; v.co.y *= squash[1]; v.co.z *= squash[2]
        if notch and v.co.x > 0:  # shallow indentation (kidney hint)
            v.co.x -= notch * max(0, v.co.x / r) ** 3 * (1 - abs(v.co.y) / r)
    o.data.update(); chromatin(o, seed, amp)
    return o

def nucleolus(at, r):
    o = ico(r, 2); o.location = at
    bpy.context.view_layer.update()
    o.data.transform(o.matrix_world); o.location = (0, 0, 0)
    return o

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    return finish(objs[0], name)

CELLS = {}
def cell(key, body, nuc, extra=None, dec=1):
    decimate(body, dec)
    CELLS[key] = (finish(body, key + '_body'), nuc if isinstance(nuc, bpy.types.Object) else join(nuc, key + '_nuc'), extra)
    if isinstance(nuc, bpy.types.Object): finish(nuc, key + '_nuc')
    if extra: finish(extra, key + '_gran')

# ---- stem cell and progenitors: large round nucleus with nucleoli, few villi ----
def blast(key, br, nr, seed, villi=10):
    b = membrane(br, seed, amp=.03, villi=villi, villi_len=.08)
    n = round_nuc(nr, seed, squash=(1, .94, 1.02), amp=.018)
    cell(key, b, [n, nucleolus((nr * .3, nr * .25, nr * .55), nr * .2), nucleolus((-nr * .35, -nr * .1, nr * .5), nr * .14)], dec=.55)

blast('hsc', .85, .62, 1, villi=16)
blast('mpp', .74, .52, 2)
blast('cmp', .74, .52, 3)
blast('clp', .74, .54, 4, villi=14)
blast('mep', .74, .52, 5)
blast('gmp', .74, .52, 6)

# ---- late erythroblast: small dense pyknotic nucleus, eccentric ----
b = membrane(.7, 7, amp=.02); n = round_nuc(.4, 7, amp=.03);
for v in n.data.vertices: v.co.x += .12
n.data.update(); cell('ery', b, n, dec=.5)

# ---- megakaryocyte: big ruffled body, multilobed fused nucleus, demarcation granules ----
b = membrane(1.55, 8, amp=.06, freq=1.6, blebs=7)
lobes = [(-.45, .2, 0, .5), (.25, .5, .1, .5), (.5, -.2, -.1, .5), (-.2, -.45, .2, .48), (-.7, -.3, -.1, .4), (.05, .05, -.35, .42), (.6, .35, -.3, .36)]
n = metaball_mesh([('BALL', Vector(l[:3]), l[3] * 1.25, {}) for l in lobes], res=.05)
chromatin(n, 8, .025)
g = bpy.data.objects.new('g', bpy.data.meshes.new('g')); link(g)
bm = bmesh.new(); rnd = random.Random(8)
for i in range(60):
    p = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
    if p.length > 1: continue
    p = p.normalized() * rnd.uniform(1.0, 1.4)
    m = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rnd.uniform(.035, .06))
    bmesh.ops.translate(bm, verts=m['verts'], vec=p)
bm.to_mesh(g.data); bm.free()
cell('mk', b, n, g, dec=.45)

# ---- neutrophil: 3 lobes joined by thin chromatin bridges, ruffled membrane ----
b = membrane(.82, 9, amp=.022, freq=2.5, villi=0, blebs=0)
L = [Vector((-.4, .12, 0)), Vector((0, -.22, .1)), Vector((.4, .14, -.02))]
el = [('BALL', p, .44, {}) for p in L]
for a, c in ((L[0], L[1]), (L[1], L[2])):
    mid = (a + c) / 2; d = c - a
    el.append(('CAPSULE', mid, .13, {'sx': d.length / 2 * .9, 'rot': Vector((1, 0, 0)).rotation_difference(d.normalized())}))
n = metaball_mesh(el, res=.03, thresh=.6); chromatin(n, 9, .012, 6)
cell('neu', b, n, dec=.5)

# ---- monocyte: folded kidney / horseshoe nucleus, ruffled body with blebs ----
b = membrane(1.0, 10, amp=.028, freq=2.2, blebs=2)
el = []
for i in range(13):
    a = -2.5 + i * (5.0 / 12)
    el.append(('BALL', Vector((math.cos(a) * .44, math.sin(a) * .44, math.sin(i * 1.3) * .03)), .3, {}))
n = metaball_mesh(el, res=.03, thresh=.75); chromatin(n, 10, .012, 6)
for v in n.data.vertices:  # gentle fold
    v.co.z += .08 * math.sin(v.co.x * 5)
n.data.update(); n.rotation_euler = (0, 0, .5)
cell('mono', b, n, dec=.5)

# ---- lymphocytes: thin rim of cytoplasm, microvilli, dense nucleus ----
b = membrane(.64, 11, amp=.02, villi=46, villi_len=.11); n = round_nuc(.5, 11, amp=.022)
cell('b', b, n, dec=.6)
b = membrane(.64, 12, amp=.02, villi=34, villi_len=.09); n = round_nuc(.5, 12, squash=(1, .95, 1), notch=.06, amp=.022)
cell('t', b, n, dec=.6)
b = membrane(.68, 13, amp=.025, villi=20, villi_len=.08); n = round_nuc(.42, 13, notch=.1, amp=.02)
for v in n.data.vertices: v.co.x -= .08
n.data.update(); cell('nk', b, n, dec=.6)

# apply object transforms, export
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = CELLS['hsc'][0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in col.objects)
print('OBJECTS', len(col.objects), 'TRIS', tris)
kw = dict(filepath=OUT, export_format='GLB', use_selection=False, export_apply=True,
          export_normals=True, export_texcoord=False, export_materials='NONE', export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw)
except TypeError as e:
    print('retry without some options', e)
    for k in ('export_materials', 'export_texcoord'): kw.pop(k, None)
    bpy.ops.export_scene.gltf(**kw)
print('WROTE', OUT)

if PREV:  # quick look-dev render of all cells in a row
    keys = list(CELLS); x = -len(keys) * 1.1
    mats = {}
    def mt(name, c, a=1):
        m = bpy.data.materials.new(name); m.use_nodes = True
        p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = .45
        if a < 1: p.inputs['Alpha'].default_value = a
        return m
    mb, mn = mt('b', (.85, .7, .8), .45), mt('n', (.3, .12, .5))
    for k in keys:
        bo, no, go = CELLS[k]
        for o, m in ((bo, mb), (no, mn), (go, mn)):
            if o: o.data.materials.append(m); o.location.x = x
        x += 2.2
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); link(cam)
    cam.location = (0, -26, 3); cam.rotation_euler = (math.radians(84), 0, 0); scn.camera = cam
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); link(sun); sun.rotation_euler = (.6, .3, .4); sun.data.energy = 4
    w = bpy.data.worlds.new('w'); scn.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .03, .05, 1)
    scn.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
    scn.render.resolution_x, scn.render.resolution_y = 1800, 360
    scn.render.filepath = PREV; bpy.ops.render.render(write_still=True)
    print('PREVIEW', PREV)
