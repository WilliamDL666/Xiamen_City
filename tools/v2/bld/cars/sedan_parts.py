# 三厢车（第二版外壳）组装：笼子车身 + 小件（后视镜、雨刮、门缝、门把手、顶灯盒、灯透镜、格栅横条）+ 轮子 + 内饰 / 方向盘 / eye（沿用 carlib）
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, bmesh
from mathutils import Vector, Matrix
import lib
from lib import mat, box, cyl, sph, bar
import cage as K
import carlib as C
import parts2 as P2


def materials(COL):
    return dict(
        body=mat('c_body', COL['body'], .55), body2=mat('c_body2', COL.get('body2', COL['body']), .5), roof=mat('c_roof', COL.get('roof', COL['body']), .5),
        frame=mat('c_frame', COL.get('frame', '#2c2f33'), .5), win=mat('c_glass', COL.get('glass', '#8fa9b4'), .08, .1, alpha=.38, glass=True),
        under=mat('c_under', '#2f3236', .8), lamp=mat('c_lamphouse', '#3b3f44', .3), trim=mat('c_trim', COL.get('trim', '#c9ced2'), .35),
        grille=mat('c_grille', COL.get('grille', '#33373b'), .6), black=mat('c_black', '#2a2c2f', .6),
        tail=mat('c_taillight', COL.get('tail', '#e2403a'), .35, 0, 1.4, lit=True), tailframe=mat('c_tailframe', '#6b2420', .4),
        head=mat('c_headlight', COL.get('head', '#fff6dc'), .3, 0, 1.6, lit=True),
        lens=mat('c_lens', '#e6ecef', .15), trim2=mat('c_trim2', COL.get('grille_bar', '#43474c'), .45),
    )


def shell(S, COL, split=None, spokes=10, style='spoke', rim=.7, tail_outline=False, bands=()):
    b = K.Body(S.spec()); M = materials(COL)
    cage_mats = {k: M[k] for k in ('body', 'body2', 'roof', 'frame', 'win', 'under', 'lamp', 'trim', 'grille', 'black', 'tail')}
    ob = b.cage(S.face_mat, cage_mats, S.CREASES); ob['L'] = b.Lc
    K.subdivide(ob, 1)
    K.cut_wheel_wells(ob, S.WELLS, mat('c_liner', '#26282b', .85))
    if bands: M['accent'] = mat('c_accent', COL.get('accent', '#2e4fa8'), .5)
    gob = K.finish(ob, M, split=split, tail_outline=tail_outline, bands=bands)
    cab = dict(ws=S.X['cowl'], rf=S.X['a_top'], rr=S.X['roof_end'], rw=S.X['deck'], roof=b.row_at('top', (S.X['a_top'] + S.X['roof_end']) / 2)[2])
    q = K.Query(b, ob, cab); q.M = M
    for nm, ax, sd in (('wheel-front-left', S.AXF, 1), ('wheel-front-right', S.AXF, -1), ('wheel-back-left', S.AXF + S.WB, 1), ('wheel-back-right', S.AXF + S.WB, -1)):
        lib.BMS.clear()
        P2.wheel2(S.WR, S.WW, mat('c_tire', '#26282b', .9), mat('c_rim', COL['rim'], .42), mat('c_wheelin', '#1c1e21', .7), spokes, style, rim, side=sd,
                  dish=COL.get('dish', .055), M_cal=mat('c_caliper', COL['caliper'], .5) if COL.get('caliper') else None)
        C.group(nm, loc=(sd * S.TRACK / 2, b.Y(ax), S.WR), bevel=0)
    return ob, gob, b, q


def ellip(c, r, m, seg=16):
    bm = lib.bm_of(m)
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=1, matrix=Matrix.Translation(c) @ Matrix.Diagonal((r[0], r[1], r[2], 1)))


def surf_pts(q, path, side):
    """path: [(x, z)...] → 车身侧面上的点和法线"""
    P, N = [], []
    for x, z in path:
        p, n = q.on_surface(x, z, side, 0)
        if p is not None: P.append(p); N.append(n)
    return P, N


def details(S, q, M, sign=False, police=False):
    X = S.X; Y = q.Y; Mb = M['body2'] if 'body2' in M else M['body']
    # 门缝：前门前沿、B 柱、后门后沿（只到轮拱上沿），车身两侧
    belt = lambda x: q.belt_z(x) - .03
    seams = [[(X['cowl'] + .06, z) for z in (.34, .5, .66, .8, belt(X['cowl'] + .06))],
             [((X['b0'] + X['b1']) / 2, z) for z in (.31, .5, .7, .85, belt(X['b0']))],
             [(X['c_glass'] - .02, z) for z in (S.WR + .43, .8, belt(X['c_glass']))]]
    for sd in (1, -1):
        for pth in seams:
            P_, N_ = surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .007, M['black'], out=.002)
        # 门把手：嵌入式（深色凹槽 + 把手条）
        for x in (X['b0'] - .32, X['c_glass'] - .3):
            p, n = q.on_surface(x, q.handle_z if hasattr(q, 'handle_z') else .9, sd, 0)
            if p is not None: P2.door_handle(p, n, sd, M['trim'] if M.get('handle_trim', True) else Mb, M['black'])
        # 后视镜：黑色底座 + 臂 + 圆角镜壳 + 镜面
        x = X['sail'] - .08; z = q.belt_z(x) + .01; p, n = q.on_surface(x, z, sd, 0)
        if p is not None: P2.mirror(p, sd, Mb, M['frame'], M['black'])
    # 雨刮
    zc = q.belt_z(X['cowl']) + .02
    for lat in (-.05, .48):
        bar((lat, Y(X['cowl'] + .05), zc), (lat - .52, Y(X['cowl'] + .12), zc + .05), .025, .012, M['black'])
    # 大灯透镜：每侧三颗
    for sd in (1, -1):
        for k in range(3):
            lat = .5 + k * .08; z = .755
            yv = q.end_y(z, True, sd * lat)
            cyl(sd * lat, yv + .004, z, .024, .02, M['trim'], 12, axis='Y')
    # 下格栅横条 + 雾灯（灯在两侧风口里）
    gz = getattr(S, 'GRILLE_Z', (.39, .43, .47)); gl = getattr(S, 'GRILLE_LAT', .48)
    if getattr(S, 'FRONT', 'closed') != 'grille': P2.bars_on_front(q, (-gl, gl), gz, .016, M['trim2'] if 'trim2' in M else M['black'], out=.026)
    for sd in (1, -1):
        fl = getattr(S, 'FOG_LAT', .72); fz = getattr(S, 'FOG_Z', .42)
        yv = q.end_y(fz, True, sd * fl); cyl(sd * fl, yv + .012, fz, .035, .02, M['lens'] if 'lens' in M else M['trim'], 14, axis='Y')
    # 尾箱盖下沿的缝（两个尾灯之间横一道）
    P_, N_ = [], []
    for k in range(13):
        lat = -.42 + k * .07; z = .8; yv = q.end_y(z, False, lat)
        P_.append(Vector((lat, yv, z))); N_.append(Vector((0, 1, 0)))
    K.ribbon(P_, N_, .007, M['black'], out=.002)
    if sign:   # 出租车顶灯盒（空白不写字，夜里亮）
        xs = (X['a_top'] + X['roof_end']) / 2 - .4; z = q.top_z(xs) - .015
        for dy in (-.09, .09): box(0, Y(xs + dy), z, .42, .045, .05, M['frame'])
        lib.bevel(M['sign'], .045); box(0, Y(xs), z + .045, .8, .28, .18, M['sign'])
    if police:   # 车顶警灯排：蓝 - 白 - 红（参考图），黑色底座
        xs = X['a_top'] + .32; z = q.top_z(xs) - .015
        for dy in (-.08, .08): box(0, Y(xs + dy), z, 1.0, .04, .04, M['frame'])
        for m_, l0 in ((M['siren_b'], -.56), (M['sign'], -.17), (M['siren_r'], .17)):
            lib.bevel(m_, .03); box(l0 + .195, Y(xs), z + .035, .39, .26, .11, m_)
    if getattr(S, 'FRONT', 'closed') == 'grille':   # 上格栅横条（镀铬 / 深色）
        P2.bars_on_front(q, (-.36, .36), getattr(S, 'UPPER_BARS', (.735, .758, .781)), .008, M['trim'] if getattr(S, 'UPPER_CHROME', True) else M['trim2'], out=.032)   # 细横条
        P2.bars_on_front(q, (-.42, .42), (.814,), .012, M['trim'], out=.004)     # 格栅上沿一道镀铬
        P2.bars_on_front(q, (-.44, .44), (.415,), .06, M['grille'], out=.004)      # 下进气口：一道深色横槽


def build(key, S, COL, split=None, spokes=10, style='spoke', rim=.7, sign=False, police=False, taxi=False, inner=None, det=None, tail_outline=False, bands=()):
    lib.reset(); random.seed(3)
    ob, gob, b, q = shell(S, COL, split, spokes, style, rim, tail_outline, bands)
    M = q.M
    M.update(sign=mat('c_sign', COL.get('sign', '#f4ecdc'), .5, 0, .6, lit=True), siren_r=mat('c_siren_r', '#ff3a30', .4, 0, 1.2, lit=True), siren_b=mat('c_siren_b', '#2f6bff', .4, 0, 1.2, lit=True))
    lib.BMS.clear()
    (det or details)(S, q, M, sign, police)
    body, bo = C.group('body', bevel=0)
    for o in (ob, gob): o.parent = body; o.name = 'body__' + o.name
    bo = bo + [ob, gob]
    # 内饰（沿用 carlib.interior：q 提供 surf_y / zt / roof_z / cab / Y / W）
    Mi = dict(dash=mat('i_dash', COL.get('dash', '#3d4146'), .7), seat=mat('i_seat', COL.get('seat', '#d9cfbf'), .9), seat2=mat('i_seat2', COL.get('seat2', COL.get('seat', '#d9cfbf')), .9),
              trim=mat('i_trim', COL.get('itrim', '#cfc6b8'), .85), floor=mat('i_floor', '#3a3c40', .95), head=mat('i_head', COL.get('ihead', COL.get('seat', '#d9cfbf')), .9),
              metal=mat('i_metal', '#aab2b8', .4), screen=mat('i_screen', '#5fb8e8', .2, 0, 1.2, lit=True), gauge=mat('i_gauge', '#7fe0ff', .2, 0, 1.4, lit=True), belt=mat('i_belt', '#2a2c30', .8))
    xm = S.xm
    io = inner or dict(seat_x=xm(2.5), hip=.5, floor=.3, rear_x=xm(3.38), lat=.38, dash_x=xm(1.75), steer_r=.18, rear_end=xm(3.95))
    lib.BMS.clear()
    info = C.interior(q, Mi, io)
    q.inner_dash_x = io['dash_x']
    if taxi:   # 计价器：仪表台中间偏右一个小盒子，红色数字
        dz = q.zt(q.cab['ws']) + .02
        box(-.12, q.Y(io['dash_x'] + .14), dz - .02, .2, .09, .07, Mi['dash']); box(-.12, q.Y(io['dash_x'] + .14) + .046, dz, .16, .005, .035, M['tail'])
    inter, io_objs = C.group('interior', bevel=.012)
    lat, sy, sz = info['steer']
    lib.BMS.clear()
    C.steer_geo(M['black'], Mi['dash'], io.get('steer_r', .18))
    st, so = C.group('steer', parent=inter, loc=(lat, sy, sz), rot=(math.radians(-io.get('steer_tilt', 64)), 0, 0), bevel=0)
    eye = bpy.data.objects.new('eye', None); bpy.context.scene.collection.objects.link(eye); eye.location = info['eye']
    nb = C.tris(bo); nw = C.tris([o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('wheel-')]); ni = C.tris(io_objs) + C.tris(so)
    fp = C.export(key)
    print(f'EXPORTED {key} body={nb} wheels={nw} interior={ni} L={b.L:.3f} -> {fp}', flush=True)
    print(f'EYE {key} blender={tuple(round(v, 3) for v in info["eye"])} gltf=({info["eye"][0]:.3f}, {info["eye"][2]:.3f}, {-info["eye"][1]:.3f})', flush=True)
    return b, q
