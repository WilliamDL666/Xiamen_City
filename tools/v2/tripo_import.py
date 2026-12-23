# Tripo 地标模型导入（生图建模 2026-12-03）
# 把 assets/tripo/ 里用户丢进来的 GLB 整理成游戏能直接用的样子，输出到 assets/tripo/out/：
#   1. 读 GLB，所有网格并成一个；按配置表（v2/data/tripo_landmarks.json）转正面、缩放到真实高度
#   2. 原点挪到底面中心；单位米；正面朝 +Z（glTF）
#   3. 减面：超高层（≥150 米）≤ 4 万三角面，其余 ≤ 3 万
#   4. 贴图 ≤ 2048（法线贴图 ≤ 1024），材质改哑光（金属 0、粗糙 ≥ .8，去掉金属/粗糙贴图和自发光）
#   5. 另做一份远景版 <id>_lo.glb（≤ 3000 面、贴图 512、不带法线贴图）
#   6. 渲染正面 / 顶视两张对照图 <id>_front.png、<id>_top.png（看朝向对不对）
#   7. 写 out/<id>.json（面数、尺寸）和 out/index.json（游戏按这个清单加载）
#
# 用法（项目根目录）：
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b -P tools/v2/tripo_import.py
#   ... -- --only kempinski          只处理这一个（文件名或配置 id 都行）
#   ... -- --force                   已经处理过、原件没变的也重做（默认跳过）
#   ... -- --norender                不渲染对照图（快一点）
#   ... -- --measure a.glb b.glb     只量模型尺寸（不输出）
# 也可以双击根目录的「导入Tripo模型.bat」。
#
# 文件名：lm_<id>.glb / bld_<id>.glb / <id>.glb 都认，按配置表的 id 或「别名」对上。
# 配置表里没有的文件照样处理（不缩放，原样大小），但游戏里不会摆出来，导入时会提示。
# 道具（12-04，总策划第三批提示词 42_Tripo建模提示词_第三批_道具.md）：文件名 prop_*.glb，配置表里「类」= 道具、没有坐标：
#   照样转正、缩放到 h、按 tris 减面（远景版 = 1/4），输出 out/prop_*.glb 给地编按需摆；index.json 里标 prop，tripo_lm.js 不会自动摆
# 新邮轮航站楼 lm_cruise_new.glb → 配置 id cruise_new（先登记名字，位置等地编的新航站楼方案）
# 船和车（12-05，文件名 veh_*.glb）：配置表里「类」= 道具、L = 真实长度（米，水平最长边），不给 h；导出后由各模块按需摆（seafun.js、airliner.js、boats.js）
import bpy, bmesh, json, math, os, re, sys, hashlib, time
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'assets', 'tripo')
OUT = os.path.join(SRC, 'out')
CFG = os.path.join(ROOT, 'v2', 'data', 'tripo_landmarks.json')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

HI_TALL, HI_NORM, LO_TRIS = 40000, 30000, 3000
TALL_H = 150.0
TEX_MAX, NRM_MAX, LO_TEX = 2048, 1024, 512


def log(*a):
    print('[tripo]', *a, flush=True)


# ------------------------------------------------------------------ 配置
def load_cfg():
    try:
        with open(CFG, encoding='utf-8') as f:
            return json.load(f).get('items', {})
    except Exception as e:
        log('配置表读不到：', CFG, e)
        return {}


def match_id(fname, items):
    """文件名 → 配置 id。lm_kempinski / bld_kempinski / kempinski 都对到 kempinski"""
    base = os.path.splitext(os.path.basename(fname))[0]
    low = base.lower()
    for k, v in items.items():
        if low == k.lower() or low in [a.lower() for a in v.get('别名', [])]:
            return k
    for p in ('lm_', 'bld_', 'tripo_'):
        if low.startswith(p) and low[len(p):] in items:
            return low[len(p):]
    for p in ('lm_', 'bld_'):
        if low.startswith(p):
            return low[len(p):]
    return low


# ------------------------------------------------------------------ 场景
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


def join_meshes(objs):
    """所有网格烘好变换、并成一个对象（空物体、骨骼、灯、相机删掉）"""
    meshes = [o for o in objs if o.type == 'MESH']
    if not meshes:
        raise RuntimeError('GLB 里没有网格')
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    # 先去掉父子关系，保留世界变换
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(meshes) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    for o in list(bpy.data.objects):
        if o != ob:
            bpy.data.objects.remove(o, do_unlink=True)
    for m in ob.modifiers:
        ob.modifiers.remove(m)
    ob.name = 'tripo'
    return ob


def tri_count(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


def bbox(ob):
    vs = [ob.matrix_world @ v.co for v in ob.data.vertices]
    mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    return mn, mx


def normalize(ob, h, yaw_deg):
    """转正面（绕 Z 转 yaw）→ 缩放到高度 h → 底面中心挪到原点"""
    if yaw_deg:
        ob.data.transform(Matrix.Rotation(math.radians(yaw_deg), 4, 'Z'))
    mn, mx = bbox(ob)
    s = h / max(mx.z - mn.z, 1e-6) if h else 1.0
    c = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
    ob.data.transform(Matrix.Scale(s, 4) @ Matrix.Translation(-c))
    ob.data.update()
    ob.matrix_world = Matrix.Identity(4)
    return s


def weld_mod(ob, dist):
    bpy.context.view_layer.objects.active = ob
    md = ob.modifiers.new('weld', 'WELD'); md.merge_threshold = dist
    bpy.ops.object.modifier_apply(modifier=md.name)


def decimate(ob, target, weld=0.0):
    """减到 target 面以内。weld > 0（远景版用）：减不动时先把 weld 米以内的点焊在一起再减——Tripo 原件 UV 缝多、碎块多，
    碎块之间不能合并，光靠 COLLAPSE 会卡在一万多面；远景版 350 米外才用，缝边贴图稍微错一点看不出来"""
    n = tri_count(ob)
    if n <= target:
        return n
    bpy.context.view_layer.objects.active = ob
    # 先把重合的点合掉（Tripo 原件 UV 缝两边常有重复点，不合的话减面会裂缝）
    #   12-03：原来用 bmesh.remove_doubles，500 万面的原件整个转 bmesh 会内存不够直接崩（EXCEPTION_ACCESS_VIOLATION，崩在 BM_mesh_bm_from_me）
    #   → 改用「焊接」修改器（C 里做，省内存）
    weld_mod(ob, 1e-5)
    n = tri_count(ob)
    for k in range(6):  # 减面比例是近似的，差得多就再来一轮（UV 缝多的模型一轮减不到位）
        if n <= target:
            break
        if weld and k >= 2 and n > target * 1.3:
            weld_mod(ob, weld * (k - 1))
        md = ob.modifiers.new('dec', 'DECIMATE')
        md.decimate_type = 'COLLAPSE'
        md.ratio = max(.002, target / n * .98)
        md.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=md.name)
        n = tri_count(ob)
    return n


def split_far(ob):
    """把材质名是 zf_ / pf_ / bf_ 开头的面拆成单独一个物体；没有就返回 None"""
    ids = {i for i, q in enumerate(ob.material_slots) if q.material and re.match(r'[zpb]f_', q.material.name)}
    if not any(f.material_index in ids for f in ob.data.polygons):
        return None
    k = ob.copy(); k.data = ob.data.copy(); bpy.context.scene.collection.objects.link(k)
    for o, drop in ((ob, True), (k, False)):
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.material_index in ids) == drop], context='FACES'); bm.to_mesh(o.data); bm.free()
    return k


def rejoin(ob, k):
    bpy.ops.object.select_all(action='DESELECT'); k.select_set(True); ob.select_set(True)
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.join(); ob.select_set(False)
    return ob


# ------------------------------------------------------------------ 材质
def bsdf_of(m):
    if not m or not m.use_nodes:
        return None
    return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)


def unlink(m, inp):
    for l in list(inp.links):
        m.node_tree.links.remove(l)


def shrink(img, cap, suffix=None):
    """图片最长边压到 cap；suffix 不为空时复制一份再压（远景版用，不动原图）"""
    if img is None or img.size[0] == 0:
        return img
    w, h = img.size
    if suffix:
        img = img.copy(); img.name = img.name + suffix
    if max(w, h) > cap:
        k = cap / max(w, h)
        img.scale(max(1, int(w * k)), max(1, int(h * k)))
    return img


def tex_inputs(m, inp):
    """inp 上游接的图片节点（隔着法线贴图节点、分离颜色节点也找得到）"""
    out, stack = [], [l.from_node for l in inp.links]
    while stack:
        n = stack.pop()
        if n.type == 'TEX_IMAGE':
            out.append(n)
        else:
            for i in n.inputs:
                stack += [l.from_node for l in i.links]
    return out


def matte(ob, lo=False):
    """哑光：金属 0、粗糙 ≥ .8；去掉金属/粗糙/自发光/透明贴图；贴图压尺寸；远景版另外复制材质、不要法线贴图"""
    for i, slot in enumerate(ob.material_slots):
        m = slot.material
        if m is None:
            continue
        if lo:
            m = m.copy(); m.name = m.name + '_lo'; slot.material = m
        b = bsdf_of(m)
        if b is None:
            continue
        def I(*names):
            return next((b.inputs[n] for n in names if n in b.inputs), None)
        met, rou = I('Metallic'), I('Roughness')
        if met is not None:
            unlink(m, met); met.default_value = 0.0
        if rou is not None:
            unlink(m, rou); rou.default_value = max(.8, rou.default_value)
        for n in ('Emission Color', 'Emission', 'Emission Strength', 'Alpha', 'Specular IOR Level', 'Coat Weight', 'Sheen Weight'):
            inp = I(n)
            if inp is not None:
                unlink(m, inp)
        es = I('Emission Strength')
        if es is not None:
            es.default_value = 0.0
        al = I('Alpha')
        if al is not None:
            al.default_value = 1.0
        try:
            m.blend_method = 'OPAQUE'
        except Exception:
            pass
        m['toy'] = 0
        m['tripo'] = 1
        base = I('Base Color')
        if base is not None:
            for t in tex_inputs(m, base):
                t.image = shrink(t.image, LO_TEX if lo else TEX_MAX, '_lo' if lo else None)
        nrm = I('Normal')
        if nrm is not None:
            if lo:
                unlink(m, nrm)
            else:
                for t in tex_inputs(m, nrm):
                    t.image = shrink(t.image, NRM_MAX)
    # 没用到的图片节点删掉（金属/粗糙贴图），省得导出器还把它们打进去
    for slot in ob.material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        used = True
        while used:
            used = False
            for n in list(m.node_tree.nodes):
                if n.type in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL'):
                    continue
                if not any(o.links for o in n.outputs):
                    m.node_tree.nodes.remove(n); used = True


# ------------------------------------------------------------------ 导出
def export(ob, path):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
              export_extras=True, export_animations=False, export_cameras=False, export_lights=False)
    for extra in (*(({'export_image_format': 'AUTO'},) if '--png' in sys.argv else ()),      # --png：贴图保持原格式。色块贴图存 PNG 比 JPEG 小一半，边也干净（中华城外壳用）
                  {'export_image_format': 'JPEG', 'export_image_quality': 85},
                  {'export_image_format': 'JPEG', 'export_jpeg_quality': 85},
                  {'export_image_format': 'JPEG'}, {}):
        try:
            bpy.ops.export_scene.gltf(**kw, **extra)
            return
        except TypeError:
            continue


def render_views(ob, base, h):
    """正面（从 -Y 看，glTF 的 +Z 一侧）和顶视两张对照图（Workbench，带贴图颜色）"""
    sc = bpy.context.scene
    try:
        sc.render.engine = 'BLENDER_WORKBENCH'
    except TypeError:
        return
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'TEXTURE'
    sc.render.resolution_x = sc.render.resolution_y = 640
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = 'PNG'
    mn, mx = bbox(ob)
    span = max(mx.x - mn.x, mx.y - mn.y, mx.z - mn.z) * 1.15
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = span
    cam.data.clip_end = span * 10
    # 正面：相机在 -Y，朝 +Y 看
    cam.location = (0, mn.y - span * 2, (mn.z + mx.z) / 2)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    sc.render.filepath = base + '_front.png'
    bpy.ops.render.render(write_still=True)
    # 顶视：上为 +Y（glTF 的 -Z，背面），下为 -Y（正面）
    cam.location = ((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mx.z + span * 2)
    cam.rotation_euler = (0, 0, 0)
    sc.render.filepath = base + '_top.png'
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam, do_unlink=True)


def file_hash(p):
    st = os.stat(p)
    return hashlib.md5(f'{st.st_size}:{int(st.st_mtime)}'.encode()).hexdigest()[:12]


# ------------------------------------------------------------------ 主流程
def process(path, items, force, norender):
    cid = match_id(path, items)
    it = items.get(cid)
    src_hash = file_hash(path)
    meta_p = os.path.join(OUT, cid + '.json')
    if not force and os.path.exists(meta_p) and os.path.exists(os.path.join(OUT, cid + '.glb')):
        try:
            if json.load(open(meta_p, encoding='utf-8')).get('src_hash') == src_hash:
                log(cid, '原件没变，跳过（要重做加 --force）')
                return json.load(open(meta_p, encoding='utf-8'))
        except Exception:
            pass
    t0 = time.time()
    h = float(it['h']) if it and it.get('h') else 0.0
    yaw = float(it.get('yaw', 0)) if it else 0.0
    log(f'{os.path.basename(path)} → {cid}' + (f'（{it.get("名称", "")}，高 {h} 米）' if it else '（配置表里没有：不缩放，游戏里不摆）'))
    reset()
    ob = join_meshes(import_glb(path))
    n0 = tri_count(ob)
    s = normalize(ob, h, yaw)
    if it and it.get('L') and not h:   # 12-05 船和车（总策划：Tripo 模型最长边约 1）：按水平最长边缩放到真实长度 L 米
        mn, mx = bbox(ob); s2 = float(it['L']) / max(mx.x - mn.x, mx.y - mn.y, 1e-6)
        ob.data.transform(Matrix.Scale(s2, 4)); ob.data.update(); s *= s2
    elif it and it.get('L') and it.get('W') and h:   # 12-05 新邮轮航站楼：高度照 h，平面拉到占地长 L × 宽 W（不等比，Tripo 出的比例偏短胖）
        mn, mx = bbox(ob); dx, dy = mx.x - mn.x, mx.y - mn.y
        sx, sy = (float(it['L']) / dx, float(it['W']) / dy) if dx >= dy else (float(it['W']) / dx, float(it['L']) / dy)
        ob.data.transform(Matrix.Diagonal((sx, sy, 1, 1))); ob.data.update()
    mn, mx = bbox(ob)
    dims = [round(mx.x - mn.x, 2), round(mx.y - mn.y, 2), round(mx.z - mn.z, 2)]
    target = (HI_TALL if h >= TALL_H else HI_NORM) if it else HI_NORM
    if it and it.get('tris'):
        target = min(target, int(it['tris']))
    if it and it.get('weld'):   # 12-03：碎叶子多的模型（日光岩寺）先焊一遍再减，不然配额全被树叶占了，墙面塌成尖刺
        weld_mod(ob, float(it['weld']))
    n1 = decimate(ob, target)
    # 远景版：从高模复制再减
    lo = ob.copy(); lo.data = ob.data.copy(); lo.name = 'tripo_lo'
    bpy.context.scene.collection.objects.link(lo)
    matte(ob)
    matte(lo, lo=True)
    prop = cid.startswith('prop_') or bool(it and it.get('类') == '道具')   # 12-04 道具（总策划第三批）：不摆固定位置，导出给地编按需摆；远景版只要高模的 1/4
    keep = split_far(lo)   # 12-24：盖在商场门洞、橱窗洞口上的远处贴图（zf_/pf_/bf_）不参加减面，不然洞就露出来了
    n2 = decimate(lo, max(300, target // 4) if prop else LO_TRIS, weld=max(dims) * .004)
    if keep: n2 += tri_count(keep); lo = rejoin(lo, keep)
    for o in (ob, lo):
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        try:
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
        except Exception:
            pass
        o.select_set(False)
    os.makedirs(OUT, exist_ok=True)
    export(ob, os.path.join(OUT, cid + '.glb'))
    export(lo, os.path.join(OUT, cid + '_lo.glb'))
    if not norender:
        bpy.data.objects.remove(lo, do_unlink=True)
        try:
            render_views(ob, os.path.join(OUT, cid), h)
        except Exception as e:
            log('对照图没渲染出来：', e)
    meta = {'id': cid, 'src': os.path.basename(path), 'src_hash': src_hash, 'in_cfg': bool(it), 'prop': prop,
            'tris_src': n0, 'tris': n1, 'tris_lo': n2, 'scale': round(s, 5), 'size': dims,
            'kb': os.path.getsize(os.path.join(OUT, cid + '.glb')) // 1024,
            'kb_lo': os.path.getsize(os.path.join(OUT, cid + '_lo.glb')) // 1024,
            'time': time.strftime('%Y-%m-%d %H:%M')}
    warn = []
    if it and it.get('len') and it.get('wid'):
        a, b = sorted(dims[:2]), sorted([it['len'], it['wid']])
        if a[1] / b[1] > 1.35 or a[1] / b[1] < .74:
            warn.append(f'占地长边 {a[1]:.0f} 米，实际约 {b[1]:.0f} 米，差得较多：检查高度 h 或模型比例')
    if warn:
        meta['warn'] = warn
    json.dump(meta, open(meta_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    log(f'  面数 {n0} → {n1}（远景 {n2}），尺寸 {dims}，{meta["kb"]} KB，用时 {time.time() - t0:.0f} 秒')
    for w in warn:
        log('  ⚠', w)
    return meta


def write_index():
    L = []
    for f in sorted(os.listdir(OUT)):
        if f.endswith('.json') and f != 'index.json':
            try:
                m = json.load(open(os.path.join(OUT, f), encoding='utf-8'))
            except Exception:
                continue
            if os.path.exists(os.path.join(OUT, m['id'] + '.glb')):
                L.append({'id': m['id'], 'v': m['src_hash'], 'lo': os.path.exists(os.path.join(OUT, m['id'] + '_lo.glb')), **({'prop': True} if m.get('prop') else {})})
    json.dump(L, open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    return L


def measure(paths):
    for p in paths:
        reset()
        try:
            ob = join_meshes(import_glb(p))
        except Exception as e:
            log(p, e); continue
        mn, mx = bbox(ob)
        print(json.dumps({'f': os.path.basename(p), 'w': round(mx.x - mn.x, 1), 'd': round(mx.y - mn.y, 1), 'h': round(mx.z - mn.z, 1),
                          'zmin': round(mn.z, 1), 'tris': tri_count(ob)}, ensure_ascii=False), flush=True)


def main():
    if '--measure' in ARGS:
        measure([a for a in ARGS if a.lower().endswith('.glb')])
        return
    only = ARGS[ARGS.index('--only') + 1].lower() if '--only' in ARGS else None
    force, norender = '--force' in ARGS, '--norender' in ARGS
    items = load_cfg()
    os.makedirs(SRC, exist_ok=True)
    files = [os.path.join(SRC, f) for f in sorted(os.listdir(SRC)) if f.lower().endswith('.glb')]
    if only:
        files = [f for f in files if only in (os.path.splitext(os.path.basename(f))[0].lower(), match_id(f, items))]
    if not files:
        log('assets/tripo/ 里没有要处理的 .glb')
    ok, bad = 0, []
    for f in files:
        try:
            process(f, items, force, norender); ok += 1
        except Exception as e:
            import traceback; traceback.print_exc()
            bad.append((os.path.basename(f), str(e)))
    L = write_index()
    log(f'完成：处理 {ok} 个，失败 {len(bad)} 个；游戏清单里共 {len(L)} 个模型（assets/tripo/out/index.json）')
    for f, e in bad:
        log('  失败：', f, e)
    miss = [x['id'] for x in L if x['id'] not in items]
    if miss:
        log('  这些不在配置表里，游戏里不会摆：', ', '.join(miss), '→ 在 v2/data/tripo_landmarks.json 里加一条（或改文件名对上已有的 id）')


main()
