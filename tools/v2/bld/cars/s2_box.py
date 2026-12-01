# 两厢 / SUV / 小车 / 货车车头的参数化模板（第二版笼子，2026-11-30）：和三厢模板同样 13 条特征线，只是车顶一直伸到车尾、尾门几乎竖直
# make(P) 返回一个「车型模块」（spec / face_mat / CREASES / WELLS / X / 尺寸），sedan_parts.shell / build 直接能用
# P 里的长度都是米、x 从车头量：
#   L W AXF WB WR WW TRACK            车长、车宽、前轴离车头、轴距、轮半径、轮宽、轮距
#   zb zs zk zl zlb zcr               车底、门槛、下唇、最宽处、灯下沿、腰线折痕
#   zhf zhr                            引擎盖前沿 / 后沿（前挡底）高度
#   zbelt zbelt_r zrail zroof          窗沿（前 / 后）、车顶边、车顶中
#   cowl a_top b0 b1 c0 c1 c_glass roof_end deck    前挡底、A 柱顶、B 柱、C 柱（没有就不给）、侧窗后端、车顶后端、后挡底
#   shoulder tumble                    窗沿往里收多少、车顶边比车身窄多少
#   rf rb p                            俯视圆角长度、圆角形状
import os, sys, types
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cage import Row as _Row, pchip

def Row(name, xs, xe, lat, z, **kw):
    srt = lambda v: sorted({round(a, 5): (a, b) for a, b in v}.values()) if isinstance(v, list) else v
    return _Row(name, xs, xe, srt(lat), srt(z), **kw)

NAMES = ['bc', 'ub', 'sill', 'rock', 'low', 'lampb', 'cr', 'sh', 'g0', 'g1', 'g1b', 'g2', 'top']


def make(P):
    L = P['L']; W = P['W']; AXF = P['AXF']; WB = P['WB']; AXR = AXF + WB
    X = {k: P[k] for k in ('cowl', 'a_top', 'b0', 'b1', 'c_glass', 'roof_end', 'deck')}
    X['sail'] = P.get('sail', X['cowl'] + .2)
    if 'c0' in P: X['c0'] = P['c0']; X['c1'] = P['c1']
    hw = pchip(P.get('hw', [(0, W / 2 - .04), (AXF, W / 2), (AXR, W / 2), (L, W / 2 - .04)]))
    off = lambda d: (lambda x: hw(x) - d)
    rf, rb, pp = P.get('rf', .35), P.get('rb', .3), P.get('p', 2.6)
    rbt = P.get('rb_top', .1)      # 车顶那几条线车尾几乎不收圆角：后挡玻璃才能占满车宽（两厢车尾门是竖的）
    zb, zs, zk, zl, zlb, zcr = P['zb'], P['zs'], P['zk'], P['zl'], P['zlb'], P['zcr']
    zhf, zhr, zbelt, zbr, zrail, zroof = P['zhf'], P['zhr'], P['zbelt'], P['zbelt_r'], P['zrail'], P['zroof']
    cw, at, re, dk, cg = X['cowl'], X['a_top'], X['roof_end'], X['deck'], X['c_glass']
    sh_in, tb = P.get('shoulder', .07), P.get('tumble', .14)
    e = P.get('ends', .1)          # 车头 / 车尾各行起止的错开量（越大车头越「斜」）
    xs = lambda k: e * k / 12; xe = lambda k: L - P.get('ends_r', e) * k / 12
    hood = lambda dz: [(xs(8), zhf + dz), (cw * .45, (zhf + zhr) / 2 + dz + P.get('hood_bulge', .02)), (cw - .02, zhr + dz)]
    def cab(z0, zr, zbk, dk_):   # 舱段高度：前挡底 z0 → A 柱顶 zr → 车顶 → 车顶后端 → 后挡底 zbk
        return [(cw, z0), (at, zr), ((at + re) / 2, zr + P.get('roof_crown', .015)), (re, zr), (dk_, zbk)]
    rows = [
        Row('bc', xs(0) + .1, xe(0) - .1, 0, [(xs(0) + .1, zb + .1), (AXF, zb), (AXR, zb), (xe(0) - .1, zb + .1)], center=True),
        Row('ub', xs(0) + .06, xe(0) - .06, off(.18), [(xs(0) + .06, zb + .09), (AXF, zb), (AXR, zb), (xe(0) - .06, zb + .09)], rf=rf * .7, rb=rb * .7, p=pp),
        Row('sill', xs(0) + .03, xe(0) - .03, off(.05), [(xs(0) + .03, zs + .05), (AXF, zs), (AXR, zs), (xe(0) - .03, zs + .05)], rf=rf * .72, rb=rb * .72, p=pp),
        Row('rock', xs(0) + .012, xe(0) - .012, off(.014), [(0, zk + .02), (AXF, zk), (AXR, zk), (L, zk + .02)], rf=rf * .75, rb=rb * .75, p=pp),
        Row('low', xs(0), xe(0), hw, [(0, zl), (L, zl)], rf=rf * .78, rb=rb * .78, p=pp),
        Row('lampb', xs(1) * .5, xe(1) * 0 + L - P.get('ends_r', e) * .04, off(.014), [(0, zlb), (L, zlb + .01)], rf=rf * .82, rb=rb * .8, p=pp),
        Row('cr', xs(3), xe(3), off(-.002), [(0, zcr), (AXF, zcr + .02), (L, zcr + .04)], rf=rf * .9, rb=rb * .85, p=pp * .95),
        Row('sh', xs(6), xe(5), off(sh_in * .8), [(0, zhf - .03), (cw, zhr - .02), (AXR, zbr - .03), (L, zbr - .03)], rf=rf, rb=rb * .9),
        Row('g0', xs(8), xe(6), [(0, hw(cw) - sh_in - .04), (cw, hw(cw) - sh_in), (AXR, hw(AXR) - sh_in), (L, hw(L) - sh_in - .02)],
            hood(0) + [(cw + .1, zbelt), (re, zbr), (L - .05, zbr)], rf=rf, rb=rbt),
        Row('g1', xs(9), xe(8), [(0, hw(0) * .7), (cw - .05, hw(cw) * .72), (cw, hw(cw) - sh_in - .02), (at, hw(at) - tb), (cg - .06, hw(cg) - tb), (cg + .04, hw(cg) - sh_in - .02), (L - .03, hw(L) - tb)],
            hood(.008)[:-1] + [(cw - .04, zhr + .005), (cw, zbelt + .03), (at, zrail), ((at + cg) / 2, zrail + .01), (cg - .06, zrail - .01), (cg + .04, zbr + .03), (L - .04, zbr + .01)], rf=rf, rb=rbt),
        Row('g1b', xs(10), xe(9), [(0, hw(0) * .64), (cw - .05, hw(cw) * .66), (cw, hw(cw) - sh_in - .06), (at, hw(at) - tb - .05), (re, hw(re) - tb - .05), (dk, hw(dk) - tb - .02), (L, hw(L) - tb - .05)],
            hood(.012)[:-1] + [(cw - .04, zhr + .01)] + cab(zhr + .03, zrail + .025, zbr + .02, dk)[1:], rf=rf * .95, rb=rbt),
        Row('g2', xs(11), xe(10), [(0, hw(0) * .35), (L, hw(L) * .35)], hood(.016 + P.get('hood_ridge', .012))[:-1] + [(cw - .03, zhr + .016)] + cab(zhr + .04, zroof - .008, zbr + .025, dk + .01)[1:], rf=rf * .7, rb=rbt),
        Row('top', xs(12), xe(11), 0, hood(.02)[:-1] + [(cw - .02, zhr + .02)] + cab(zhr + .045, zroof, zbr + .03, dk + .02)[1:], center=True),
    ]
    st = sorted(set([0, .02, .06, .12, .2, .3, .42, .56, .72, .9, AXF, AXF + .4, AXF + .8, (cw + at) / 2, (at + re) / 2, re - .3,
                     L - .9, L - .6, L - .42, L - .3, L - .2, L - .12, L - .06, L - .025, L] + [v for v in X.values()]))
    st = [v for v in st if 0 <= v <= L]
    RI = {n: i for i, n in enumerate(NAMES)}
    pillars = [(X['b0'], X['b1'])] + ([(X['c0'], X['c1'])] if 'c0' in X else [])
    FM = P.get('face_mat_extra')

    def face_mat(i, j, x, lat, z):
        r = RI
        if FM:
            k = FM(i, j, x, lat, z, r, X)
            if k: return k
        if i <= r['ub']: return 'under'
        if P.get('clad') and i in (r['sill'], r['rock']): return 'black'
        if i == r['g0'] and X['cowl'] <= x <= X['c_glass']:
            if x < X['sail'] or any(a <= x <= b for a, b in pillars): return P.get('pillar_mat', 'frame')
            return 'win'
        if i in (r['g1b'], r['g2']) and (X['cowl'] <= x <= X['a_top'] or X['roof_end'] <= x <= X['deck']): return 'win'
        if i >= r['g1'] and X['a_top'] <= x <= X['roof_end']: return 'roof'
        if i == r['g1'] and (X['cowl'] <= x <= X['a_top'] or X['roof_end'] <= x <= X['deck']): return P.get('apillar_mat', 'roof')
        lamp = P.get('lamp', (.5, .4))
        if i == r['lampb'] and x < lamp[0] and lat > lamp[1]: return 'lamp'
        if P.get('front') == 'grille' and i in P.get('grille_rows', (r['low'], r['lampb'])) and x < .14 and lat < P.get('grille_lat', .42): return 'grille'
        if i == r['rock'] and x < .25 and lat < P.get('lower_lat', .5) and P.get('lower_grille', True): return 'grille'
        if i == r['rock'] and x < .35 and .58 < lat < .84 and P.get('fog_vent', True): return 'black'
        tl = P.get('tail', ('cr', .32, .38))
        if i == r[tl[0]] and x > L - tl[1] and lat > tl[2]: return 'tail'
        if i == r['rock'] and x > L - .2: return P.get('rear_lower', 'black')
        return 'body'

    m = types.SimpleNamespace()
    m.Lc = P.get('Lc', L)
    m.L, m.W, m.AXF, m.WB, m.WR, m.WW, m.TRACK = L, W, AXF, WB, P['WR'], P['WW'], P['TRACK']
    m.X = X; m.xm = lambda x: x; m.FRONT = P.get('front', 'closed'); m.UPPER_CHROME = P.get('upper_chrome', True)
    m.UPPER_BARS = P.get('upper_bars', (zlb - .1, zlb - .05, zlb, zlb + .05)); m.GRILLE_Z = P.get('grille_z', (zk + .04, zk + .08, zk + .12))
    m.GRILLE_LAT = P.get('grille_lat2', .46); m.FOG_LAT = P.get('fog_lat', .72); m.FOG_Z = P.get('fog_z', zk + .07)
    m.LENS = P.get('lens', None); m.TRUNK_SEAM_Z = P.get('trunk_seam_z', zcr + .05)
    m.spec = lambda: dict(L=L, Lc=P.get('Lc', L), W=W, rows=rows, st=st, F=min(.6, AXF * .7), R=min(.45, (L - AXR) * .6, (L - dk) * .9))   # 后挡下沿要在车尾错位区之外，不然玻璃下沿是锯齿
    m.face_mat = face_mat; m.RI = RI
    m.CREASES = [('cr', .4, L - .4, 1.0), ('g2', 0, X['cowl'], .7)] + P.get('creases', [])
    m.ST = st
    m.CREASES += [('@st', st.index(X['cowl']), RI['g1'], RI['top'], 1.0)]
    gap = P.get('arch_gap', .04)
    m.WELLS = [(AXF, P['WR'], P['WR'] + gap, P['TRACK'] / 2 - P['WW'] / 2 - .06, 1.4), (AXR, P['WR'], P['WR'] + gap, P['TRACK'] / 2 - P['WW'] / 2 - .06, 1.4)]
    return m
