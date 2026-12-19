# Sketchfab araçlarını siteye hazırlayan Blender yardımcıları (Blender 5.x).
# Blender MCP ya da Blender'ın Python konsolunda: exec(open(r'<bu dosya>').read())
# Adımlar: sifirla → ice_al → duzlestir → yerlestir → sil → malzeme_birlestir → hafiflet → doku_kucult
#          → teker_ayir → govde_birlestir → golge_pisir → disa_aktar / kaydet
import bpy, bmesh, math, os, re
import numpy as np
from mathutils import Vector, Matrix

KOK = r'C:\Users\HP\Desktop\sahne-iskelet\sahne-iskelet\src\projeler\galeri'
KAYNAK = os.path.join(KOK, 'kaynak')
CIKTI = os.path.join(KOK, 'kaynak', 'glb')  # sıkıştırılmamış; npm run model public/models'a yazar
GORSEL = os.path.join(KOK, 'docs', 'blender')
BOY = 4.5  # metre


def sifirla():
    bpy.ops.wm.read_homefile(use_empty=True)
    for b in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.actions):
        for x in list(b):
            if x.users == 0:
                b.remove(x)


def ice_al(dosya):
    import contextlib, io, logging
    logging.disable(logging.INFO)
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        bpy.ops.import_scene.gltf(filepath=os.path.join(KAYNAK, 'arabalar', dosya))
    logging.disable(logging.NOTSET)
    # Her parçaya üst gruplarının adını yaz: düzleştirince hiyerarşi kaybolur
    for o in meshler():
        zincir, p = [], o.parent
        while p:
            zincir.append(p.name)
            p = p.parent
        o['yol'] = '/'.join(reversed(zincir)) + '/' + o.name


def yol(o):
    return o.get('yol', o.name) + ' ' + ' '.join(m.name for m in o.data.materials if m)


def nokta(ad):
    """İçe aktarılmış bir boş objenin (pivot) dünya konumu: düzleştirmeden önce okunmalı."""
    return bpy.data.objects[ad].matrix_world.translation.copy()


def meshler():
    return [o for o in bpy.context.scene.objects if o.type == 'MESH']


def ucgen(objs=None):
    dg = bpy.context.evaluated_depsgraph_get()
    t = 0
    for o in objs or meshler():
        e = o.evaluated_get(dg)
        m = e.to_mesh()
        m.calc_loop_triangles()
        t += len(m.loop_triangles)
        e.to_mesh_clear()
    return t


def kutu(objs=None):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in (objs or meshler()) for c in o.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def sec(objs, aktif=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = aktif or objs[0]


def duzlestir():
    """İskeleti uygular, hiyerarşiyi açar, dönüşümleri mesh verisine işler; mesh olmayanları siler."""
    for o in meshler():
        for md in list(o.modifiers):
            if md.type == 'ARMATURE':
                with bpy.context.temp_override(object=o, active_object=o):
                    bpy.ops.object.modifier_apply(modifier=md.name)
        o.vertex_groups.clear()
    sec(meshler())
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH':
            bpy.data.objects.remove(o)
    sec(meshler())
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in meshler():
        o.data.shape_keys and o.shape_key_clear()


def yerlestir(on='+x', noktalar=None, ters=False):
    """Önü +x'e çevirir, boyu BOY metre yapar, orijini alt ortaya alır. on: aracın önünün şu anki yönü.
    ters: model baş aşağıysa uzun eksen etrafında 180° çevirir. Teker objelerinin pivotu korunur.
    noktalar: {ad: Vector} sözlüğü aynı dönüşümle taşınır (pivotlar için)."""
    # Pivotu olan objelerde dönüşümü veriye işle, sonra tekerlerin pivotunu yeniden merkeze al
    for o in meshler():
        if o.matrix_basis != Matrix.Identity(4):
            o.data.transform(o.matrix_basis)
            o.matrix_basis = Matrix.Identity(4)
    aci = {'+x': 0, '-x': math.pi, '+y': -math.pi / 2, '-y': math.pi / 2}[on]
    R = Matrix.Rotation(aci, 4, 'Z')
    if ters:
        R = Matrix.Rotation(math.pi, 4, 'X') @ R
    for o in meshler():
        o.data.transform(R)
    mn, mx = kutu()
    s = BOY / (mx.x - mn.x)
    merkez = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
    M = Matrix.Scale(s, 4) @ Matrix.Translation(-merkez)
    for o in meshler():
        o.data.transform(M)
        o.data.update()
    if noktalar:
        for k in noktalar:
            noktalar[k] = M @ (R @ noktalar[k])
    for o in meshler():
        if o.name.startswith('teker_'):
            a, b = kutu([o])
            c = (a + b) / 2
            o.data.transform(Matrix.Translation(-c))
            o.location = c
    return kutu()


def sil(desen, haric=None):
    """Adı desene uyan mesh objelerini siler (büyük/küçük harf duyarsız)."""
    n = 0
    for o in list(meshler()):
        ad = yol(o)
        if re.search(desen, ad, re.I) and not (haric and re.search(haric, ad, re.I)):
            bpy.data.objects.remove(o)
            n += 1
    return n


def _imza(m):
    """Aynı görünen malzemeleri bulmak için: düğüm türleri, değerler ve doku adları."""
    if not m.use_nodes:
        return ('renk', tuple(round(c, 3) for c in m.diffuse_color))
    p = []
    for n in sorted(m.node_tree.nodes, key=lambda n: n.bl_idname):
        if n.type == 'TEX_IMAGE' and n.image:
            p.append(('img', n.image.name))
        elif n.type == 'BSDF_PRINCIPLED':
            for i in n.inputs:
                if not i.is_linked and hasattr(i, 'default_value'):
                    v = i.default_value
                    p.append((i.name, tuple(round(x, 3) for x in v) if hasattr(v, '__len__') else round(v, 3)))
    return tuple(p) + (m.blend_method if hasattr(m, 'blend_method') else '',)


def malzeme_birlestir():
    """Görünüşü aynı malzemeleri tek malzemeye indirir."""
    ilk = {}
    for o in meshler():
        for s in o.material_slots:
            if not s.material:
                continue
            k = _imza(s.material)
            ilk.setdefault(k, s.material)
            s.material = ilk[k]
    for m in list(bpy.data.materials):
        if m.users == 0:
            bpy.data.materials.remove(m)
    return len(ilk)


def kaynakla(o, mesafe=0.0005):
    """Ayrık üçgenleri birleştirir (Sketchfab dışa aktarımları çoğu zaman kaynaksız gelir)."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    n = len(bm.verts)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=mesafe)
    bm.to_mesh(o.data)
    bm.free()
    o.data.update()
    return n - len(o.data.vertices)


def _azalt(o, oran, normal=True, simetri=None):
    """Decimate uygular; normal=True ise gölgelemeyi orijinal yüzeyden aktarır (kararma olmaz)."""
    kopya = None
    if normal:
        kopya = o.copy()
        kopya.data = o.data.copy()
        bpy.context.scene.collection.objects.link(kopya)
    kaynakla(o)
    md = o.modifiers.new('hafif', 'DECIMATE')
    md.ratio = oran
    md.use_collapse_triangulate = True
    if simetri:
        md.use_symmetry = True
        md.symmetry_axis = simetri
    with bpy.context.temp_override(object=o, active_object=o):
        bpy.ops.object.modifier_apply(modifier=md.name)
    if kopya:
        o.data.shade_smooth()
        dt = o.modifiers.new('normal', 'DATA_TRANSFER')
        dt.object = kopya
        dt.use_loop_data = True
        dt.data_types_loops = {'CUSTOM_NORMAL'}
        dt.loop_mapping = 'POLYINTERP_NEAREST'
        with bpy.context.temp_override(object=o, active_object=o):
            bpy.ops.object.modifier_apply(modifier=dt.name)
        bpy.data.objects.remove(kopya)


def oranla(kurallar, kucuk=200, normal=True, simetri=None):
    """kurallar: [(desen, oran), ...]; ilk uyan desenin oranıyla decimate. Küçük parçalar kalır."""
    for o in list(meshler()):
        if ucgen([o]) < kucuk:
            continue
        for desen, oran in kurallar:
            if re.search(desen, yol(o), re.I):
                if oran < 1:
                    _azalt(o, oran, normal, simetri)
                break
    return ucgen()


def hafiflet(hedef, koru=None, kucuk=300):
    """Toplam üçgeni hedefe indirir. Küçük parçalar ve koru desenine uyanlar olduğu gibi kalır."""
    objs = meshler()
    say = {o.name: ucgen([o]) for o in objs}
    sabit = [o for o in objs if say[o.name] < kucuk or (koru and re.search(koru, o.name, re.I))]
    azal = [o for o in objs if o not in sabit]
    kalan = hedef - sum(say[o.name] for o in sabit)
    toplam = sum(say[o.name] for o in azal)
    if toplam == 0 or kalan >= toplam:
        return ucgen()
    oran = max(0.01, kalan / toplam)
    for o in azal:
        md = o.modifiers.new('hafif', 'DECIMATE')
        md.ratio = oran
        md.use_collapse_triangulate = True
        with bpy.context.temp_override(object=o, active_object=o):
            bpy.ops.object.modifier_apply(modifier=md.name)
    return ucgen()


def doku_kucult(sinir):
    out = []
    for im in bpy.data.images:
        if im.size[0] == 0:
            continue
        w, h = im.size
        if max(w, h) > sinir:
            k = sinir / max(w, h)
            im.scale(max(1, int(w * k)), max(1, int(h * k)))
            im.pack()
            out.append((im.name, (w, h), tuple(im.size)))
    for im in list(bpy.data.images):
        if im.users == 0:
            bpy.data.images.remove(im)
    return out


def birlestir_obje(objs, ad, orijin=None):
    """Objeleri tek objede birleştirir; orijin verilirse pivotu oraya taşır."""
    objs = [o for o in objs if o and o.name in bpy.data.objects]
    if not objs:
        return None
    sec(objs)
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = ad
    if orijin is not None:
        o.data.transform(Matrix.Translation(-Vector(orijin)))
        o.location = Vector(orijin)
    return o


def teker_ayir(desen, aks=None):
    """Adı desene uyan parçaları dört köşeye göre dört teker objesine toplar; pivot aks merkezinde.
    Teker adları: teker_on_sol, teker_on_sag, teker_arka_sol, teker_arka_sag (sol = +y)."""
    adaylar = [o for o in meshler() if re.search(desen, yol(o), re.I)]
    kova = {}
    for o in adaylar:
        mn, mx = kutu([o])
        c = (mn + mx) / 2
        kova.setdefault(('on' if c.x > 0 else 'arka', 'sol' if c.y > 0 else 'sag'), []).append(o)
    sonuc = {}
    for (a, b), l in kova.items():
        mn, mx = kutu(l)
        merkez = (mn + mx) / 2
        sonuc[f'teker_{a}_{b}'] = birlestir_obje(l, f'teker_{a}_{b}', merkez)
    return {k: tuple(round(x, 3) for x in v.location) for k, v in sonuc.items()}


def ayir_gevsek(o):
    """Tek parça modeli gevşek parçalara böler (teker ayırmak için)."""
    sec([o])
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.separate(type='LOOSE')
    bpy.ops.object.mode_set(mode='OBJECT')
    return meshler()


def govde_birlestir(haric=r'^teker_|^kapi_|^golge'):
    l = [o for o in meshler() if not re.search(haric, o.name)]
    return birlestir_obje(l, 'govde')


def golge_pisir(boyut=256, pay=0.5, mesafe=1.2, ornek=64, guc=0.72, us=1.6, bulanik=7):
    """Aracın altına AO'dan yumuşak zemin gölgesi pişirir: siyah renk, alfa = gölge."""
    for o in [o for o in meshler() if o.name.startswith('golge')]:
        bpy.data.objects.remove(o)
    for im in [i for i in bpy.data.images if i.name.startswith('golge')]:
        bpy.data.images.remove(im)
    araba = meshler()
    mn, mx = kutu(araba)
    bpy.ops.mesh.primitive_plane_add(size=1, location=((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, 0.004))
    p = bpy.context.active_object
    p.name = p.data.name = 'golge'
    p.scale = (mx.x - mn.x + pay * 2, mx.y - mn.y + pay * 2, 1)
    bpy.ops.object.transform_apply(scale=True)
    img = bpy.data.images.new('golge', boyut, boyut, alpha=True)
    m = bpy.data.materials.new('golge')
    m.use_nodes = True
    nt = m.node_tree
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    nt.nodes.active = tex
    p.data.materials.append(m)
    sc = bpy.context.scene
    if not sc.world:
        sc.world = bpy.data.worlds.new('dunya')
    sc.world.light_settings.distance = mesafe
    eski = sc.render.engine
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = ornek
    sc.cycles.device = 'CPU'
    sec([p])
    bpy.ops.object.bake(type='AO', margin=2)
    sc.render.engine = eski
    px = np.array(img.pixels[:], dtype=np.float32).reshape(boyut, boyut, 4)
    ao = px[..., 0]
    a = np.clip(1 - ao, 0, 1) ** us * guc
    # Kenarları yumuşat: birkaç geçiş kutu bulanıklığı
    def kutu_bulanik(x, r, eksen):
        p = np.pad(x, [(r + 1, r)] * 2 if False else [((r + 1, r) if e == eksen else (0, 0)) for e in range(2)], mode='edge')
        c = np.cumsum(p, axis=eksen)
        if eksen == 0:
            return (c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1)
        return (c[:, 2 * r + 1:] - c[:, :-2 * r - 1]) / (2 * r + 1)
    for _ in range(3):  # üç geçiş kutu ≈ gauss
        a = kutu_bulanik(kutu_bulanik(a, bulanik, 0), bulanik, 1)
    # Kenara yakın yerler sıfıra insin ki düzlemin sınırı görünmesin
    y, x = np.mgrid[0:boyut, 0:boyut] / (boyut - 1)
    kenar = np.clip(np.minimum.reduce([x, 1 - x, y, 1 - y]) * 8, 0, 1)
    out = np.zeros_like(px)
    out[..., 3] = a * kenar
    img.pixels[:] = out.ravel()
    img.pack()
    # Dışa aktarılacak malzeme: siyah, alfa dokudan
    nt.nodes.clear()
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    cikis = nt.nodes.new('ShaderNodeOutputMaterial')
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    nt.links.new(bsdf.outputs[0], cikis.inputs[0])
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
    bsdf.inputs['Roughness'].default_value = 1
    m.surface_render_method = 'BLENDED'
    return p


def gorsel(ad, yon=(1, -1, 0.45), boyut=(960, 540), mesafe=1.0):
    """Aracı 3/4 açıdan Eevee ile çizip docs/blender/<ad>.png olarak kaydeder."""
    os.makedirs(GORSEL, exist_ok=True)
    sc = bpy.context.scene
    objs = [o for o in meshler() if o.name != 'golge'] or meshler()
    mn, mx = kutu(objs)
    c = (mn + mx) / 2
    r = (mx - mn).length * 0.62 * mesafe
    d = Vector(yon).normalized()
    cam_v = bpy.data.cameras.new('_cam')
    cam_v.lens = 50
    cam = bpy.data.objects.new('_cam', cam_v)
    sc.collection.objects.link(cam)
    cam.location = c + d * r * 2.0
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sun_v = bpy.data.lights.new('_gunes', 'SUN')
    sun_v.energy = 3
    sun = bpy.data.objects.new('_gunes', sun_v)
    sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    sc.collection.objects.link(sun)
    if not sc.world:
        sc.world = bpy.data.worlds.new('dunya')
    sc.world.use_nodes = True
    bg = next((n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bg:
        bg.inputs[0].default_value = (0.35, 0.37, 0.4, 1)
        bg.inputs[1].default_value = 1.0
    sc.camera = cam
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = boyut
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = 'PNG'
    yol = os.path.join(GORSEL, f'{ad}.png')
    sc.render.filepath = yol
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)
    bpy.data.objects.remove(sun)
    bpy.data.cameras.remove(cam_v)
    bpy.data.lights.remove(sun_v)
    return yol


def disa_aktar(no):
    yol = os.path.join(CIKTI, f'arac-{no}.glb')
    sec(meshler())
    bpy.ops.export_scene.gltf(
        filepath=yol, export_format='GLB', use_selection=False,
        export_cameras=False, export_lights=False, export_apply=True,
        export_animations=True, export_animation_mode='NLA_TRACKS', export_yup=True,
        export_image_format='AUTO', export_extras=False,
    )
    return yol, round(os.path.getsize(yol) / 1024)


def kaydet(no):
    yol = os.path.join(KAYNAK, f'arac-{no}.blend')
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=yol, compress=True)
    return yol


def ozet():
    mn, mx = kutu()
    return {
        'obje': len(meshler()), 'ucgen': ucgen(), 'malzeme': len([m for m in bpy.data.materials if m.users]),
        'doku': [(i.name[:30], tuple(i.size)) for i in bpy.data.images if i.users][:20],
        'boyut': tuple(round(v, 3) for v in (mx - mn)), 'alt': round(mn.z, 3),
    }


# ---- Ortak bitirme adımları ----
KORU = {'boya', 'cam', 'cam_ic', 'far', 'stop', 'golge'}


def _bsdf(m):
    return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m and m.use_nodes else None


def adlandir(harita):
    """{desen: yeni_ad}: adı desene uyan malzemeyi yeniden adlandırır (sitede adla bulunur)."""
    for m in list(bpy.data.materials):
        for desen, ad in harita.items():
            if re.search(desen, m.name) and m.users:
                eski = bpy.data.materials.get(ad)
                if eski and eski != m:
                    for o in meshler():
                        for s in o.material_slots:
                            if s.material == m:
                                s.material = eski
                else:
                    m.name = ad
                break


def yumusat(aci=35):
    for o in meshler():
        if o.data.has_custom_normals:
            continue
        o.data.shade_smooth()
        o.data.set_sharp_from_angle(angle=math.radians(aci))


def _ort_renk(m):
    b = _bsdf(m)
    s = b.inputs['Base Color']
    if s.is_linked:
        t = s.links[0].from_node
        if t.type == 'TEX_IMAGE' and t.image and t.image.size[0]:
            px = np.array(t.image.pixels[:], dtype=np.float32).reshape(-1, 4)
            return px[:, :3].mean(0)
        return np.array([0.5, 0.5, 0.5])
    return np.array(s.default_value[:3])


def malzeme_sadelestir(esik=60):
    """Az üçgen taşıyan malzemeleri en yakın renkteki büyük malzemeye katar, yuvaları birleştirir."""
    say = {}
    for o in meshler():
        for p in o.data.polygons:
            if p.material_index < len(o.material_slots) and o.material_slots[p.material_index].material:
                n = o.material_slots[p.material_index].material.name
                say[n] = say.get(n, 0) + len(p.vertices) - 2
    buyuk = [bpy.data.materials[k] for k, v in say.items()
             if v >= esik and k not in KORU and _bsdf(bpy.data.materials[k])]
    es = {}
    if buyuk:
        for k, v in say.items():
            m = bpy.data.materials[k]
            if v < esik and k not in KORU and _bsdf(m):
                r = _ort_renk(m)
                mt = _bsdf(m).inputs['Metallic'].default_value
                es[k] = min(buyuk, key=lambda x: float(np.abs(_ort_renk(x) - r).sum()) + abs(_bsdf(x).inputs['Metallic'].default_value - mt) * 0.5)
    for o in meshler():
        for s in o.material_slots:
            if s.material and s.material.name in es:
                s.material = es[s.material.name]
        ilk = {}
        for i, s in enumerate(o.material_slots):
            ilk.setdefault(s.material.name if s.material else '', i)
        harita = [ilk[s.material.name if s.material else ''] for s in o.material_slots]
        for p in o.data.polygons:
            if p.material_index < len(harita):
                p.material_index = harita[p.material_index]
        sec([o])
        bpy.ops.object.material_slot_remove_unused()
    for b in (bpy.data.materials, bpy.data.images):
        for x in list(b):
            if x.users == 0:
                b.remove(x)
    return len(es)


def isikli_yap(ad, guc=1.0):
    """Malzemeye kendi renginde (ya da dokusunda) emisyon verir; sitede şiddeti kod ayarlar."""
    m = bpy.data.materials.get(ad)
    b = _bsdf(m)
    if not b:
        return
    nt = m.node_tree
    if b.inputs['Base Color'].is_linked:
        nt.links.new(b.inputs['Base Color'].links[0].from_socket, b.inputs['Emission Color'])
    elif not b.inputs['Emission Color'].is_linked and tuple(b.inputs['Emission Color'].default_value[:3]) == (0, 0, 0):
        b.inputs['Emission Color'].default_value = b.inputs['Base Color'].default_value
    b.inputs['Emission Strength'].default_value = guc


def once_gorsel(dosya, ad, on='+x', ters=False):
    """Sahneyi sıfırlar, ham modeli açıp yerleştirir ve 'önce' görüntüsünü alır. İşlemeden önce çağır."""
    sifirla()
    ice_al(dosya)
    duzlestir()
    yerlestir(on, ters=ters)
    bilgi = (len(meshler()), ucgen())
    return gorsel(ad), bilgi


def temizle():
    """Hafifletmenin bıraktığı sıfır alanlı üçgenleri ve bozuk verileri temizler."""
    once = ucgen()
    for o in meshler():
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.0008)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_area() < 2e-7], context='FACES')
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        bm.free()
        o.data.validate(verbose=False)
        o.data.update()
    return once, ucgen()


def bitir(no, doku=1024, golge=dict()):
    temizle()
    yumusat()
    n = malzeme_sadelestir()
    govde_birlestir()
    kucuk = doku_kucult(doku)
    golge_pisir(**{**dict(boyut=256, pay=0.5, mesafe=0.9, ornek=256, guc=0.72, us=1.7, bulanik=4), **golge})
    bpy.context.scene.frame_set(0)
    g = gorsel(f'arac{no}-sonra')
    oz = ozet()
    for o in meshler():
        o.data.validate(verbose=False)
    d = disa_aktar(no)
    k = kaydet(no)
    return {'katilan_malzeme': n, 'kucultulen_doku': kucuk, 'ozet': oz, 'glb': d, 'blend': k, 'gorsel': g}


def gizli_sil(hedefler, ortu, esik=0.012):
    """hedefler'deki yüzlerden, ortu yüzeylerinin hemen arkasında (esik metre içinde) kalanları siler.
    Üst üste binen kabuklar hafifletilince birbirinin içinden geçmesin diye (kamuflaj deseni)."""
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get()
    agaclar = []
    for o in ortu:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.transform(o.matrix_world)
        agaclar.append((o, BVHTree.FromBMesh(bm)))
        bm.free()
    toplam = 0
    for h in hedefler:
        M = h.matrix_world
        Mn = M.to_3x3().inverted().transposed()
        bm = bmesh.new()
        bm.from_mesh(h.data)
        bm.faces.ensure_lookup_table()
        sil_l = []
        for f in bm.faces:
            c = M @ f.calc_center_median()
            n = (Mn @ f.normal).normalized()
            for o, t in agaclar:
                if o is h:
                    continue
                q, qn, i, d = t.find_nearest(c, esik)
                if q is None:
                    continue
                # Yüz, örtü yüzeyinin arkasında mı (örtünün normali yönünde değil)?
                if (c - q).dot(qn) < 0.0005:
                    sil_l.append(f)
                    break
        bmesh.ops.delete(bm, geom=sil_l, context='FACES')
        bm.to_mesh(h.data)
        bm.free()
        h.data.update()
        toplam += len(sil_l)
    return toplam


def kirinti_sil(o, alan=0.0004):
    """Toplam alanı 'alan' m²'den küçük gevşek adaları siler (nokta baskılar, delikler, minik vidalar)."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.transform(o.matrix_world)
    bm.faces.ensure_lookup_table()
    ziyaret = set()
    sil_l = []
    for f in bm.faces:
        if f.index in ziyaret:
            continue
        ada, yig = [], [f]
        ziyaret.add(f.index)
        while yig:
            x = yig.pop()
            ada.append(x)
            for e in x.edges:
                for g in e.link_faces:
                    if g.index not in ziyaret:
                        ziyaret.add(g.index)
                        yig.append(g)
        if sum(x.calc_area() for x in ada) < alan:
            sil_l.extend(ada)
    bm.transform(o.matrix_world.inverted())
    bmesh.ops.delete(bm, geom=sil_l, context='FACES')
    bm.to_mesh(o.data)
    bm.free()
    o.data.update()
    return len(sil_l)


def bolge_malzeme(o, ad, kosul):
    """Tek dokulu (atlas) modelde koşula uyan yüzlere, dokuyu paylaşan ayrı bir malzeme verir.
    kosul(c, n) -> bool: c yüz merkezi (dünya), n normal. Malzeme kendi dokusuyla ışır (far / stop)."""
    asil = o.material_slots[0].material
    m = bpy.data.materials.get(ad) or asil.copy()
    m.name = ad
    b = _bsdf(m)
    if b.inputs['Base Color'].is_linked:
        m.node_tree.links.new(b.inputs['Base Color'].links[0].from_socket, b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 1.0
    if ad not in [s.material.name for s in o.material_slots if s.material]:
        o.data.materials.append(m)
    i = [s.material.name for s in o.material_slots].index(ad)
    Mn = o.matrix_world.to_3x3().inverted().transposed()
    n = 0
    for p in o.data.polygons:
        if kosul(o.matrix_world @ p.center, (Mn @ p.normal).normalized()):
            p.material_index = i
            n += 1
    return n
