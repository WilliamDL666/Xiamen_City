# 导出前减面（生图建模 2026-12-11）：sedan_parts.build 出来的车 2 万面上下，街上的车要压到 1 万以内
# 用法：import carlib as C, slim; slim.install(C, 9000, inter=1800)，之后照常 SP.build(...)，导出那一下先减面
# 不减：轮子（一减就成锯齿）、车灯 / 灯带、玻璃、小于 150 面的小件；内饰单独一个预算；剩下的（主要是车身笼子）按比例减
import bpy
import street_lib as SL

PROTECT = ('light', 'lamp', 'glass', 'chrome', 'lens', 'tail', 'head')


def _anc(o):
    while o is not None:
        yield o.name
        o = o.parent


def _is(o, word): return any(n.startswith(word) for n in _anc(o))


MIN_R = .45
PLANAR = 2.0                                  # 并平面的角度（度），车型脚本可以改：slim.PLANAR = 3.5


def _planar(objs, deg):
    import math
    for o in objs:
        m = o.modifiers.new('pl', 'DECIMATE'); m.decimate_type = 'DISSOLVE'; m.angle_limit = math.radians(deg); m.use_dissolve_boundaries = False
        t = o.modifiers.new('tri', 'TRIANGULATE')
    SL._apply_all(objs)


def _dec(objs, r):
    for o in objs:
        m = o.modifiers.new('dec', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = max(.12, min(1, r))
        try: m.use_collapse_triangulate = True
        except Exception: pass
    SL._apply_all(objs)


def run(C, total, inter):
    ms = [o for o in bpy.data.objects if o.type == 'MESH']; SL._apply_all(ms)
    n0 = C.tris(ms)
    ins = [o for o in ms if _is(o, 'interior') and not _is(o, 'steer')]
    ni = C.tris(ins)
    if ni > inter: _dec([o for o in ins if C.tris([o]) > 150], (inter - (ni - C.tris([o for o in ins if C.tris([o]) > 150]))) / max(1, C.tris([o for o in ins if C.tris([o]) > 150])))
    st = [o for o in bpy.data.objects if o.type == 'MESH' and _is(o, 'steer') and C.tris([o]) > 150]
    if st: _dec(st, .5)                       # 方向盘 500 多面，减一半看不出来
    ms = [o for o in bpy.data.objects if o.type == 'MESH']
    cand = [o for o in ms if not _is(o, 'interior') and not _is(o, 'steer') and not _is(o, 'wheel-') and C.tris([o]) > 150
            and not any(w in o.name or any(w in s.material.name for s in o.material_slots if s.material) and len(o.material_slots) == 1 for w in PROTECT)]
    n = C.tris(ms)
    if n > total and cand:
        _planar(cand, PLANAR)                  # 先把几乎平的地方并掉（侧面、车顶），外形和折痕不动
        n = C.tris(ms); nc = C.tris(cand)
        if n > total and nc: _dec(cand, max(MIN_R, (total - (n - nc)) / nc))   # 还多就再收一点，但最多减到一半，不然 A 柱、轮拱会碎
    n1 = C.tris([o for o in bpy.data.objects if o.type == 'MESH'])
    print(f'SLIM {n0} -> {n1}（内饰 {ni} -> {C.tris([o for o in bpy.data.objects if o.type == "MESH" and _is(o, "interior")])}）', flush=True)


def install(C, total, inter=1800, wheel_seg=14):
    import parts2 as P2                       # 轮子分段 20 → 14（看不出来，四个轮子省 1000 多面）
    w2 = P2.wheel2
    P2.wheel2 = lambda *a, **kw: w2(*a, **{**kw, 'seg': kw.get('seg', wheel_seg)})
    exp = C.export

    def export(key, *a, **kw):
        run(C, total, inter)
        return exp(key, *a, **kw)
    C.export = export
