# Showroom binasının ışığını ve ortam kapanmasını (AO) Cycles ile dokuya pişirir.
#
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python bina_pisir.py -- [deneme]
#
# Girdi : kaynak/glb/bina-ham.glb   (modeller/bina.mjs, npm run model üretir)
# Çıktı : kaynak/glb/bina.glb       (npm run model sıkıştırıp public/models/bina.glb yapar)
#         kaynak/bina.blend         (pişirme sahnesi: ışıklar ve dokular içinde)
#
# Pişirilen parçalar iki ağ olur, ikisinde de taban rengi dokusu "ışık haritası"dır (renksiz ışınım):
#   pisir_bina  : duvar, tavan, kaplama, banko... tek atlas. Sitede MeshBasicMaterial + lightMap (canlı ışık yok)
#   pisir_zemin : yalnızca zeminin üst yüzü, kendi dokusu. Sitede cilalı zemin malzemesine lightMap olur
# Doku değerleri ÖLÇEK ile bölünerek kaydedilir; sitede lightMapIntensity = π × ÖLÇEK (sahne/Yapilar.jsx).
# Cam, ışıklı şeritler, kayıtlar, kapı kanatları ve garaj kapısı pişirilmez, sitede canlı çizilir.
import bpy, bmesh, os, sys, math, json
import numpy as np

KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HAM = os.path.join(KOK, 'kaynak', 'glb', 'bina-ham.glb')
CIKTI = os.path.join(KOK, 'kaynak', 'glb', 'bina.glb')
BLEND = os.path.join(KOK, 'kaynak', 'bina.blend')
GORSEL = os.path.join(KOK, 'docs', 'blender')

DENEME = 'deneme' in sys.argv
ATLAS = 512 if DENEME else 2048
ZEMIN = (512, 384) if DENEME else (2048, 1536)
ORNEK = 16 if DENEME else 256
OLCEK = 2.0   # dokuya yazılan = ışınım / OLCEK (8 bitte parlak yerler kesilmesin)

PISIR = {'duvar', 'kaplama', 'beton', 'uyari', 'koyu', 'lift'}
# Pişirmede ışık saçan malzemeler (W/m² gibi düşün; sitede bu yüzeyler MeshBasicMaterial ile parlak çizilir)
ISIK = {'isik': 16.0, 'tabela': 3.0, 'vurgu': 4.0, 'ekran': 2.0}
GIZLE_GRUP = {'kanat', 'tabela'}  # cam kanatlar ve tabela harfleri ışığı kesmesin


def parca(o):
    for ad in (o.name, o.parent.name if o.parent else ''):
        if '__' in ad:
            g, m, *_ = ad.split('__')
            return g, m
    return None, None


def gpu_ac():
    pref = bpy.context.preferences.addons['cycles'].preferences
    for tur in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            pref.compute_device_type = tur
            pref.get_devices()
            cihaz = [d for d in pref.devices if d.type == tur]
            if cihaz:
                for d in pref.devices:
                    d.use = d.type == tur
                bpy.context.scene.cycles.device = 'GPU'
                return tur
        except TypeError:
            continue
    bpy.context.scene.cycles.device = 'CPU'
    return 'CPU'


def bsdf(mat):
    return next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)


def isik_yap(mat, guc):
    b = bsdf(mat)
    if not b:
        return
    renk = b.inputs['Base Color'].default_value
    b.inputs['Emission Color'].default_value = renk
    b.inputs['Emission Strength'].default_value = guc


def birlestir(objs, ad):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = ad
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def gereksiz_yuz_sil(o, ust):
    # Hiç görünmeyen yüzler: çatının üstü ve her şeyin zemine oturan alt yüzü
    bm = bmesh.new(); bm.from_mesh(o.data)
    sil = [f for f in bm.faces if (f.normal.z > 0.9 and f.calc_center_median().z > ust) or (f.normal.z < -0.9 and f.calc_center_median().z < 0.02)]
    bmesh.ops.delete(bm, geom=sil, context='FACES')
    bm.to_mesh(o.data); bm.free()


def zemin_hazirla(o):
    while o.data.uv_layers:
        o.data.uv_layers.remove(o.data.uv_layers[0])
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not (f.normal.z > 0.9 and f.calc_center_median().z > -0.01)], context='FACES')
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops:
            l[uv].uv = ((l.vert.co.x + 20) / 40, l.vert.co.y / 30)
    bm.to_mesh(o.data); bm.free()


def uv_ac(o):
    while o.data.uv_layers:
        o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap')
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    # Tavan (aşağı bakan geniş yüzler) içeriden ancak uzaktan görünür: atlasta daha az yer kaplasın
    bm = bmesh.new(); bm.from_mesh(o.data)
    uv = bm.loops.layers.uv.active
    tavan = [f for f in bm.faces if f.normal.z < -0.9 and f.calc_area() > 4]
    for f in tavan:
        f.select = True
    if tavan:
        ort = sum((l[uv].uv for f in tavan for l in f.loops), start=type(tavan[0].loops[0][uv].uv)((0, 0))) / sum(len(f.loops) for f in tavan)
        for f in tavan:
            for l in f.loops:
                l[uv].uv = ort + (l[uv].uv - ort) * 0.4
    bm.to_mesh(o.data); bm.free()
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=0.003, rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT')


def resim(ad, w, h):
    if ad in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[ad])
    im = bpy.data.images.new(ad, w, h, alpha=True, float_buffer=True)
    return im


def hedef_ayarla(o, im):
    for slot in o.material_slots:
        nt = slot.material.node_tree
        n = nt.nodes.get('pisir') or nt.nodes.new('ShaderNodeTexImage')
        n.name = 'pisir'; n.image = im
        nt.nodes.active = n


def pisir(o, im):
    hedef_ayarla(o, im)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=8, margin_type='EXTEND', use_clear=True)


def yumusat(im, olcek):
    # Gürültüyü alır: yalnızca pişmiş piksellerle (alfa > 0) normalize edilmiş 5x5 bulanıklaştırma
    w, h = im.size
    a = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)
    m = (a[..., 3] > 0).astype(np.float32)
    k = np.array([1, 4, 6, 4, 1], dtype=np.float32); k /= k.sum()
    def bul(x):
        x = np.pad(x, ((2, 2), (2, 2)) + ((0, 0),) * (x.ndim - 2), mode='edge')
        x = sum(k[i] * x[i:i + h, :] for i in range(5))
        return sum(k[i] * x[:, i:i + w] for i in range(5))
    c = bul(a[..., :3] * m[..., None]); n = bul(m)[..., None]
    c = np.where(n > 1e-4, c / np.maximum(n, 1e-4), 0)
    out = np.concatenate([np.clip(c / olcek, 0, 1), np.ones((h, w, 1), np.float32)], axis=2)
    im.pixels.foreach_set(out.ravel())
    return float(np.percentile(c[m > 0], 99)) if m.any() else 0


def kaydet_png(im, ad):
    yol = os.path.join(KOK, 'kaynak', 'pisir', ad + '.png')
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    im.filepath_raw = yol; im.file_format = 'PNG'
    im.save()
    # Kalıcı 8 bit sRGB kopya: glTF'e bu gömülür
    k = bpy.data.images.load(yol, check_existing=False)
    k.name = ad + '_8'
    k.colorspace_settings.name = 'sRGB'
    return k


def disa_malzeme(o, im):
    # Taban rengi = ışık haritası. Malzeme adları korunur (sitede renk bu addan gelir)
    for slot in o.material_slots:
        mat = slot.material
        nt = mat.node_tree
        b = bsdf(mat)
        n = nt.nodes['pisir']; n.image = im
        nt.links.new(n.outputs['Color'], b.inputs['Base Color'])
        b.inputs['Emission Strength'].default_value = 0


def calis():
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=HAM)
    sc = bpy.context.scene
    try:
        sc.render.engine = 'CYCLES'
    except TypeError as e:
        print(e)
    cihaz = gpu_ac()
    sc.cycles.samples = ORNEK
    sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4; sc.cycles.glossy_bounces = 1; sc.cycles.transmission_bounces = 0
    sc.render.bake.margin = 8

    pisirilecek, zemin, gizli = [], None, []
    for o in list(sc.objects):
        if o.type != 'MESH':
            continue
        g, m = parca(o)
        if m in ISIK and o.active_material:
            isik_yap(o.active_material, ISIK[m])
        if g in GIZLE_GRUP or m == 'cam':
            o.hide_render = True; gizli.append(o.name)
        elif g == 'sabit' and m == 'zemin':
            zemin = o
        elif g == 'sabit' and m in PISIR:
            pisirilecek.append(o)

    # Gece: koyu mavi gök, sokak lambaları (sahne/Cevre.jsx ile aynı yerler), platform spotu ve lift lambası.
    # Sahne koordinatı (x, y, z) → Blender (x, -z, y)
    w = bpy.data.worlds.new('gece'); sc.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.02, 0.03, 0.06, 1); bg.inputs['Strength'].default_value = 1.0

    def lamba(ad, tur, konum, guc, renk=(1, 0.93, 0.82), boy=0.3, aci=None):
        L = bpy.data.lights.new(ad, tur); L.energy = guc; L.color = renk
        if tur in ('POINT', 'SPOT'):
            L.shadow_soft_size = boy
        if aci:
            L.spot_size = aci; L.spot_blend = 0.7
        ob = bpy.data.objects.new(ad, L); sc.collection.objects.link(ob)
        ob.location = konum
        return ob
    for i in range(12):
        x = -68 + i * 16
        if abs(x) < 45:
            lamba(f'sokak{i}', 'POINT', (x, -16.0, 6.2), 2500, (1, 0.78, 0.55), 0.4)
    lamba('spot', 'SPOT', (0, 11, 6.8), 3000, (1, 0.96, 0.9), 0.5, math.radians(72))
    lamba('lift', 'POINT', (11.5, 19, 4.5), 900, (1, 0.94, 0.86), 0.5)

    bina = birlestir(pisirilecek, 'pisir_bina')
    gereksiz_yuz_sil(bina, 7.3)
    uv_ac(bina)
    zemin = birlestir([zemin], 'pisir_zemin')
    zemin_hazirla(zemin)

    sonuc = {'cihaz': cihaz, 'ornek': ORNEK}
    for o, ad, (w_, h_) in ((zemin, 'zemin_isik', ZEMIN), (bina, 'bina_isik', (ATLAS, ATLAS))):
        im = resim(ad, w_, h_)
        pisir(o, im)
        sonuc[ad + '_p99'] = yumusat(im, OLCEK)
        disa_malzeme(o, kaydet_png(im, ad))

    # Işık saçan malzemeleri eski haline getir (sitede kendi malzemeleri var)
    for ad in gizli:
        sc.objects[ad].hide_render = False
    print('PISIRME', json.dumps(sonuc))

    if not DENEME:
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
    bpy.ops.export_scene.gltf(filepath=CIKTI if not DENEME else CIKTI.replace('.glb', '-deneme.glb'), export_format='GLB',
                              export_cameras=False, export_lights=False, export_apply=True, export_yup=True,
                              export_texcoords=True, export_normals=True, export_materials='EXPORT', export_image_format='AUTO')
    print('BITTI', CIKTI)


calis()
