# 第①批私家车参数（生图建模 2026-12-13）：c7_car.py 建模、doors.py 拆门都读这里；纯数据，不 import bpy
# P = s2_box 车身参数（米，x 从车头量），col = 配色，det = c7_car.details 的样式开关，inner = 内饰，doors = 门的侧视轮廓

BASE = dict(shoulder=.06, tumble=.14, rf=.45, rb=.3, p=2.5, ends=.22, ends_r=.1, lamp=(0, 9), front='closed', clad=False, lower_grille=False,
            fog_vent=False, tail=('cr', 0, 9), pillar_mat='frame', apillar_mat='frame', arch_gap=.05, hood_ridge=.012, roof_crown=.025)

CARS = {
    # 家用轿车：照丰田凯美瑞这一级中型三厢（实车 4.885 × 1.84 × 1.455，轴距 2.825），按游戏目录 4.7 米；红色、镀铬横格栅、斜飞大灯、分体尾灯
    'car_sedan': dict(
        P=dict(L=4.7, W=1.82, AXF=.95, WB=2.76, WR=.34, WW=.22, TRACK=1.57, zb=.17, zs=.3, zk=.38, zl=.56, zlb=.66, zcr=.84, zhf=.83, zhr=.95,
               zbelt=.99, zbelt_r=1.02, zrail=1.37, zroof=1.45, cowl=1.62, sail=1.78, a_top=2.38, b0=2.7, b1=2.78, c_glass=3.62, roof_end=3.42, deck=3.98,
               hw=[(0, .8), (.95, .905), (3.71, .905), (4.7, .83)], tumble=.17, rf=.55, rb=.4, ends=.3, ends_r=.16),
        col=dict(body='#d8342e', rim='#b9bec3', hub='#d4d8db', trim='#c4c9cd', grille_bar='#2a2d31', caliper='#3a3d41', glass='#4f6570',
                 seat='#3a3330', seat2='#a8957c', dash='#2a2d31', itrim='#4a423b', ihead='#3a3330', headliner='#cfc9bf'),
        det=dict(lamp='swept', lamp_lat=(.42, .82), lamp_z=.76, lamp_h=.1, lamp_rise=.04, grille='bars', grille_lat=.4, grille_z=(.48, .76), bars=4,
                 lower_z=(.44, .1), lower_lat=.6, fog=(.72, .45), tail='split', tail_lat=(.42, .88), tail_z=.9, tail_h=.1, chrome_win=True, fin=True, exhaust=(.55,)),
        wheel=dict(spokes=5, style='y', rim=.72),
        inner=dict(seat_x=2.5, hip=.5, floor=.3, rear_x=3.32, lat=.38, dash_x=1.82, steer_r=.18, rear_end=3.8, doors=[(1.68, 2.74), (2.74, 3.64)]),
        doors=('4', 1.62, 2.7, 2.78, 3.64, .38, .99, 1.37, 2.38), roof=(2.38, 3.42, 1.42, .66), budget=6500),
}


def mk(kind, L, W, H, AXF, WB, WR, zhf, zbelt, cowl, rake, doors=4, TRACK=None, WW=None, **over):
    """按车型推算 s2_box 参数、门轮廓、内饰：kind = suv / hatch / sedan / fast / pickup / open"""
    zb = .17 + max(0, WR - .33) * .6; zs = zb + .13; zk = zs + .08; zl = zk + .17
    P = dict(L=L, W=W, AXF=AXF, WB=WB, WR=WR, WW=WW or round(WR * .65, 3), TRACK=TRACK or round(W - .26, 3), zb=zb, zs=zs, zk=zk, zl=zl,
             zlb=zhf - .14, zcr=zbelt - .14, zhf=zhf, zhr=zhf + .14, zbelt=zbelt, zbelt_r=zbelt + (.03 if kind in ('sedan', 'fast', 'open') else .06),
             zrail=H - .08, zroof=H, cowl=cowl, sail=cowl + .16, a_top=cowl + rake,
             hw=[(0, W / 2 - .1), (AXF, W / 2), (AXF + WB, W / 2), (L, W / 2 - .07)])
    if doors == 4:
        P.update(b0=AXF + .64 * WB, b1=AXF + .64 * WB + .08)
        if kind in ('suv', 'hatch', 'pickup'): P.update(c0=AXF + WB - .04, c1=AXF + WB + .04)
        xr = P.get('c0', AXF + WB - .08)
    else:
        P.update(b0=AXF + .78 * WB, b1=AXF + .78 * WB + .08); xr = P['b0']
    if kind == 'suv': P.update(c_glass=L - .62, roof_end=L - .27, deck=L - .13)
    elif kind == 'hatch': P.update(c_glass=L - .6, roof_end=L - .36, deck=L - .18)
    elif kind == 'sedan': P.update(c_glass=AXF + WB - .08, roof_end=AXF + WB - .3, deck=L - .74)
    elif kind == 'fast': P.update(c_glass=AXF + WB + .12, roof_end=AXF + WB - .45, deck=L - .3)
    elif kind == 'open': P.update(c_glass=P['b0'] + .3, roof_end=P['a_top'] + .25, deck=P['b0'] + .7)
    elif kind == 'pickup': P.update(c_glass=xr + .45, roof_end=xr + .45, deck=xr + .55)
    if kind in ('suv', 'hatch'): P.update(pillar_mat='roof', apillar_mat='roof')      # 后柱用车身 / 车顶色：从后窗看进去别是一块黑三角
    P.update(over)
    zr, X = P['zrail'], P
    d = ('4', cowl, X['b0'], X['b1'], X.get('c0', X['c_glass'] if kind != 'sedan' else X['c_glass']), X['zk'], X['zbelt'], zr, X['a_top']) if doors == 4 else \
        ('2', cowl, X['b0'], X['zk'], X['zbelt'], zr, X['a_top'])
    door_end = X.get('c0', X['c_glass']) if doors == 4 else X['b0']
    inner = dict(seat_x=X['b0'] - (.3 if doors == 4 else .42), hip=X['zs'] + .25, floor=X['zs'] + .05, rear_x=door_end - .38, lat=round(W * .21, 3),
                 dash_x=cowl + .2, steer_r=.18, visor_z=zr - .03, rear_end=door_end + .1, doors=[(cowl + .06, X['b0'] + .04)] + ([(X['b0'] + .04, door_end + .04)] if doors == 4 else []))
    if doors == 2: inner.update(rear=kind not in ('open',), rear_x=X['b0'] + .25, rear_end=X['b0'] + .6)
    return dict(P=P, doors=d, roof=(X['a_top'], X['roof_end'], zr + .05, round(W / 2 - .25, 3)), inner=inner)


def car(base, **kw):
    base.update(kw); return base


def _open_top(i, j, x, lat, z, r, X):   # 敞篷：前挡后面窗沿以上全部开口
    if i >= r['g0'] and X['a_top'] + .02 < x < X['deck']: return 'hole'


def _bed(x0):                             # 皮卡货斗：车尾窗沿以上开口（斗底、内壁在 c7_car 里补）
    return lambda i, j, x, lat, z, r, X: 'hole' if i >= r['g1'] and x > x0 else None

LUX_IN = dict(seat='#2b2624', seat2='#c9b79c', dash='#24272b', itrim='#6b5440', ihead='#2b2624', headliner='#d8d0c2')
GRAY_IN = dict(seat='#3a3330', seat2='#a8957c', dash='#2a2d31', itrim='#4a423b', ihead='#3a3330', headliner='#cfc9bf')
LIGHT_IN = dict(seat='#d9cfbf', seat2='#efe7da', dash='#3d4146', itrim='#cfc6b8', ihead='#d9cfbf', headliner='#ece6dc')

CARS.update({
    # 奔驰 G 级：照 W463A（4.82 × 1.93 × 1.97，轴距 2.89）；方盒子、竖直挡风、圆灯带日行灯圈、三道横格栅、外挂备胎、侧踏板、宽轮眉；石墨灰，不画星标
    'car_benz_g': car(mk('suv', 4.82, 1.93, 1.97, .86, 2.89, .4, 1.12, 1.28, 1.58, .3, shoulder=.02, tumble=.03, rf=.06, rb=.06, p=6.0, ends=.03, ends_r=.02,
                         roof_crown=.004, hood_ridge=.002, zbelt_r=1.3, c_glass=4.4, roof_end=4.76, deck=4.79),
        col=dict(body='#4a4d52', rim='#2b2d30', hub='#9aa0a6', trim='#c9ced2', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3f5059', **LUX_IN),
        det=dict(lamp='round', lamp_lat=(.66, .82), lamp_z=1.0, lamp_r=.09, lamp_pod=.09, grille='bars', grille_lat=.44, grille_z=(.78, 1.08), bars=3, bar_w=.03,
                 bar_chrome=False, lower=False, bumper='black', fog=(.76, .58), tail='vert', tail_z=.9, tail_v=.22, spare=1.05, spare_cover='body', step=True,
                 arch=.1, arch_sq=True, fender_ledge=True, mirror='black', handle='chrome', handle_box=True, rear_black=False, exhaust=(.7,)),
        wheel=dict(spokes=5, style='y', rim=.7), budget=7500, planar=4.0),
    # 奔驰 S 级：照 W223（5.29 × 1.92 × 1.5，轴距 3.21）；长车身、竖条镀铬大格栅、细长大灯、窗沿镀铬、隐藏门把；曜岩黑
    'car_benz_s': car(mk('sedan', 5.29, 1.92, 1.5, .98, 3.21, .36, .84, 1.0, 1.86, .74, rf=.55, rb=.42, ends=.3, ends_r=.16, tumble=.17, deck=4.56),
        col=dict(body='#141518', rim='#c0c5ca', hub='#d6dade', trim='#d4d8dc', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3c4a52', **LUX_IN),
        det=dict(lamp='slim', lamp_lat=(.46, .84), lamp_z=.76, lamp_h=.07, lamp_rise=.03, grille='vert', grille_lat=.36, grille_z=(.5, .8), slats=15,
                 lower_z=(.44, .08), lower_lat=.62, tail='split', tail_lat=(.38, .9), tail_z=.9, tail_h=.07, chrome_win=True, sill='chrome', handle='body',
                 rear_chrome=.5, exhaust=(.62,), fin=True),
        wheel=dict(spokes=10, style='multi', rim=.74), budget=7500),
    # 中大型 SUV：照丰田兰德酷路泽 LC300（4.985 × 1.98 × 1.92，轴距 2.85）；大镀铬横格栅、方灯、镀铬行李架、侧踏板；深灰
    'car_bigsuv': car(mk('suv', 5.0, 1.98, 1.9, .95, 2.85, .4, 1.06, 1.22, 1.72, .56, shoulder=.05, tumble=.1, rf=.3, rb=.2, p=3.0, ends=.12),
        col=dict(body='#3c3f44', rim='#9aa0a6', hub='#c3c8cc', trim='#d0d4d8', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3f5059', **GRAY_IN),
        det=dict(lamp='slim', lamp_lat=(.64, .94), lamp_z=.99, lamp_h=.055, lamp_rise=.02, grille='bars', grille_lat=.62, grille_z=(.58, 1.02), bars=6, bar_w=.034,
                 lower_z=(.5, .08), lower_lat=.7, fog=(.82, .54), tail='vert', tail_z=1.06, tail_v=.26, rails='chrome', step=True, arch=.08, sill='black',
                 mirror='body', lip='chrome'),
        wheel=dict(spokes=6, style='y', rim=.72), budget=7500, planar=3.5),
    # 敞篷车：照马自达 MX-5（3.915 × 1.735 × 1.235，轴距 2.31）；敞开不带顶、两座、椭圆下格栅、细长大灯；薄荷绿、棕色座椅
    'car_convert': car(mk('open', 4.0, 1.74, 1.24, .8, 2.31, .32, .72, .86, 1.62, .42, doors=2, rf=.6, rb=.45, p=2.2, ends=.28, tumble=.12, FACE=1),
        col=dict(body='#8fd3b5', rim='#c0c5ca', hub='#d6dade', trim='#c9ced2', grille_bar='#2a2d31', caliper='#3a3d41', glass='#5f7680',
                 seat='#b98a5c', seat2='#c99a6a', dash='#2a2d31', itrim='#b98a5c', ihead='#b98a5c', headliner='#cfc9bf'),
        det=dict(lamp='slim', lamp_lat=(.42, .76), lamp_z=.66, lamp_h=.06, lamp_rise=.04, grille='mesh', grille_lat=.32, grille_z=(.36, .54), surround=False,
                 lower=False, tail='split', tail_lat=(.48, .8), tail_z=.76, tail_h=.06, mirror='body', handle='body', door2_x=2.6, exhaust=(.3,)),
        wheel=dict(spokes=10, style='multi', rim=.72), budget=6000, no_liner=True),
    # 网约街车：照埃安 Y 这一级紧凑纯电跨界（4.41 × 1.8 × 1.6，轴距 2.75）；封闭前脸贯穿灯带、黑轮眉、贯穿尾灯；珍珠白
    'car_ev_ride': car(mk('suv', 4.4, 1.8, 1.6, .86, 2.72, .35, .86, 1.02, 1.46, .64, rf=.5, rb=.3, ends=.26, ends_r=.08, tumble=.13),
        col=dict(body='#ecebe6', rim='#3a3e43', hub='#c3c8cc', trim='#c4c9cd', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3f5059', roof='#ecebe6', **GRAY_IN),
        det=dict(lamp='slim', lamp_lat=(.5, .8), lamp_z=.8, lamp_h=.05, lamp_rise=.02, grille='closed', grille_lat=.5, lower_z=(.46, .14), lower_lat=.52,
                 tail='bar', tail_lat=(.4, .84), tail_z=.98, tail_h=.06, arch=.07, sill='black', spoiler='body', handle='body', mirror='body'),
        wheel=dict(spokes=5, style='y', rim=.72), budget=6500),
    # 新能源轿跑：照比亚迪海豹这一级溜背纯电（4.8 × 1.875 × 1.46，轴距 2.92）；封闭前脸、细长大灯、大下进气、黑色玻璃顶、贯穿尾灯；冰川蓝
    'car_evsedan': car(mk('fast', 4.8, 1.875, 1.44, .9, 2.9, .35, .74, .96, 1.7, .76, rf=.6, rb=.45, p=2.3, ends=.34, ends_r=.12, tumble=.18),
        col=dict(body='#8ec5e8', roof='#2c3138', rim='#3a3e43', hub='#9aa0a6', trim='#c4c9cd', grille_bar='#2a2d31', caliper='#d0d4d8', glass='#3c4a52', **LIGHT_IN),
        det=dict(lamp='slim', lamp_lat=(.5, .84), lamp_z=.66, lamp_h=.045, lamp_rise=.05, grille='closed', grille_lat=.4, lower_z=(.42, .13), lower_lat=.5,
                 tail='bar', tail_lat=(.3, .9), tail_z=.88, tail_h=.05, handle='body', mirror='body', ducktail=True),
        wheel=dict(spokes=10, style='multi', rim=.74), budget=6500),
    # 行政轿车：照红旗 H9（5.137 × 1.904 × 1.493，轴距 3.06）；高大竖条镀铬格栅、窗沿镀铬、镀铬门槛、尾部镀铬条；黑色
    'car_exec': car(mk('sedan', 5.1, 1.9, 1.5, .98, 3.04, .36, .9, 1.02, 1.82, .72, rf=.45, rb=.38, ends=.2, ends_r=.14, tumble=.16),
        col=dict(body='#16171a', rim='#c0c5ca', hub='#d6dade', trim='#d4d8dc', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3c4a52', **LUX_IN),
        det=dict(lamp='swept', lamp_lat=(.46, .84), lamp_z=.8, lamp_h=.08, lamp_rise=.02, grille='vert', grille_lat=.3, grille_z=(.46, .88), slats=11,
                 lower_z=(.44, .07), lower_lat=.62, tail='split', tail_lat=(.42, .9), tail_z=.94, tail_h=.07, chrome_win=True, sill='chrome', rear_chrome=.56,
                 exhaust=(.6,), fin=True),
        wheel=dict(spokes=10, style='spoke', rim=.74), budget=7500),
    # 街车两厢：照丰田雅力士（Vitz，3.94 × 1.695 × 1.5，轴距 2.51）；圆润车头、大眼灯、小格栅、圆雾灯；明黄
    'car_hatch': car(mk('hatch', 4.0, 1.72, 1.52, .82, 2.5, .32, .8, .96, 1.36, .66, rf=.6, rb=.35, p=2.2, ends=.3, ends_r=.06, tumble=.15),
        col=dict(body='#f2d33a', rim='#b9bec3', hub='#d4d8db', trim='#c4c9cd', grille_bar='#2a2d31', caliper='#3a3d41', glass='#4f6570', **GRAY_IN),
        det=dict(lamp='swept', lamp_lat=(.38, .76), lamp_z=.72, lamp_h=.15, lamp_rise=.05, grille='bars', grille_lat=.26, grille_z=(.6, .72), bars=2, surround=False,
                 lower_z=(.44, .12), lower_lat=.44, fog=(.62, .44), tail='vert', tail_z=.98, tail_v=.2, fin=True, mirror='body', handle='body'),
        wheel=dict(spokes=5, style='y', rim=.68), budget=6000),
    # 性能两厢：照丰田 GR Yaris（3.995 × 1.805 × 1.455，轴距 2.56）；黑车顶、大尾翼、蜂窝大格栅、红卡钳、黑轮毂；亮黄
    'car_hothatch': car(mk('hatch', 4.1, 1.86, 1.44, .82, 2.56, .35, .74, .94, 1.42, .66, doors=2, TRACK=1.62, rf=.5, rb=.3, ends=.24, tumble=.17, c_glass=3.5, roof_end=3.36, deck=3.92),
        col=dict(body='#f4c51a', roof='#1c1d20', rim='#4a3d2e', hub='#2a2622', trim='#c4c9cd', grille_bar='#2a2d31', caliper='#d8302a', glass='#3c4a52', **GRAY_IN),
        det=dict(lamp='slim', lamp_lat=(.5, .84), lamp_z=.7, lamp_h=.05, lamp_rise=.06, grille='mesh', grille_lat=.6, grille_z=(.3, .64), surround=False, cell=.05,
                 lower=False, lip='black', side_intake=True, tail='bar', tail_lat=(.38, .86), tail_z=.96, tail_h=.05, wing='big', flare=.11, mirror='black',
                 door2_x=2.36, exhaust=(.3, .42)),
        wheel=dict(spokes=6, style='spoke', rim=.78), budget=6500),
    # 小型 SUV：照铃木 Ignis 这一级小跨界（L 4.2 × 1.76 × 1.62）；粉色车身、白车顶和白行李架、黑轮眉、银色下护板
    'car_mini_suv': car(mk('suv', 4.2, 1.76, 1.62, .82, 2.6, .35, .9, 1.04, 1.42, .6, rf=.4, rb=.25, ends=.18, tumble=.12),
        col=dict(body='#f0a8c0', roof='#f4f1ea', rim='#3a3e43', hub='#c3c8cc', trim='#d0d4d8', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3f5059', **LIGHT_IN),
        det=dict(lamp='rect', lamp_lat=(.5, .78), lamp_z=.84, lamp_h=.06, grille='bars', grille_lat=.38, grille_z=(.66, .82), bars=2, surround=False, bar_chrome=False,
                 lower_z=(.5, .12), lower_lat=.5, lip='chrome', fog=(.7, .5), tail='vert', tail_z=1.0, tail_v=.2, rails='roof', arch=.08, sill='black', mirror='roof'),
        wheel=dict(spokes=5, style='y', rim=.7), budget=6500),
    # 薄荷小圆车：照欧拉白猫这一级小车（3.6 × 1.66 × 1.55，轴距 2.45）；大圆灯带日行灯圈、白车顶、竖条小灯、圆尾灯；薄荷绿
    'car_mint': car(mk('hatch', 3.6, 1.66, 1.55, .66, 2.42, .3, .84, .98, 1.18, .6, rf=.7, rb=.45, p=2.0, ends=.24, ends_r=.1, tumble=.14, roof_crown=.04),
        col=dict(body='#9fd8b8', roof='#f4f1ea', rim='#e8e8e2', hub='#f4f4ee', trim='#d0d4d8', grille_bar='#2a2d31', caliper='#3a3d41', glass='#4f6570', **LIGHT_IN),
        det=dict(lamp='round', lamp_lat=(.5, .66), lamp_z=.8, lamp_r=.08, lamp_drl=True, grille='bars', grille_lat=.3, grille_z=(.42, .54), bars=2, surround=False,
                 bar_chrome=False, lower=False, tail='round', tail_rounds=(.62,), tail_r=.06, tail_z=.92, mirror='roof', handle='body', fog=(.66, .44)),
        wheel=dict(spokes=4, style='steel', rim=.66), budget=6000),
    # 七座 MPV：照别克 GL8 这一级（5.1 × 1.9 × 1.8，轴距 3.07）；大镀铬横格栅、斜飞大灯、窗沿镀铬、长车顶；香槟金
    'car_mpv': car(mk('suv', 5.1, 1.9, 1.78, .92, 3.06, .35, .96, 1.02, 1.3, .92, pillar_mat='body', rf=.5, rb=.25, ends=.26, ends_r=.06, tumble=.12),
        col=dict(body='#d8c3a0', rim='#b9bec3', hub='#d4d8db', trim='#d4d8dc', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3c4a52', **LIGHT_IN),
        det=dict(lamp='swept', lamp_lat=(.5, .86), lamp_z=.86, lamp_h=.07, lamp_rise=.05, grille='trap', grille_lat=(.34, .6), grille_z=(.46, .82), bars=5, bar_w=.02,
                 lower=False, tail='vert', tail_z=1.04, tail_v=.3, chrome_win=True, rear_chrome=1.0, fin=True, slide_rail=True),
        wheel=dict(spokes=5, style='y', rim=.7), budget=7500),
    # 硬派越野：照坦克 300（4.76 × 1.93 × 1.9，轴距 2.75）；方正车身、大圆灯、黑色竖条大格栅、前护杠、外挂备胎、粗轮眉；沙漠黄
    'car_offroad': car(mk('suv', 4.7, 1.93, 1.9, .88, 2.75, .42, 1.08, 1.22, 1.62, .42, shoulder=.04, tumble=.08, rf=.16, rb=.12, p=3.8, ends=.06, ends_r=.04,
                          roof_crown=.012, c_glass=4.12, roof_end=4.62, deck=4.66),
        col=dict(body='#c8ad7f', rim='#2b2d30', hub='#5a5e63', trim='#a9aeb3', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3f5059', **GRAY_IN),
        det=dict(lamp='rect', lamp_lat=(.62, .86), lamp_z=.96, lamp_h=.1, grille='box', grille_lat=.54, grille_z=(.72, 1.06), slats=8, surround=True, slat_black=False,
                 lower_z=(.6, .12), lower_lat=.7, bullbar=True, fog=(.72, .6), tail='vert', tail_z=.95, tail_v=.22, spare=1.02, spare_cover='black', step=True,
                 arch=.12, arch_sq=True, sill='black', rear_black=False, mirror='black', rails='black'),
        wheel=dict(spokes=6, style='y', rim=.64), budget=7500, planar=4.0),
    # 皮卡：照长城炮这一级双排座皮卡（5.36 × 1.88 × 1.88，轴距 3.23）；黑色蜂窝格栅、方灯、敞开货斗 + 防滚架、黑轮眉、侧踏板；橙色
    'car_pickup': car(mk('pickup', 5.3, 1.88, 1.86, .9, 3.2, .4, 1.06, 1.2, 1.66, .56, shoulder=.05, tumble=.1, rf=.3, rb=.12, p=3.2, ends=.12, ends_r=.03,
                         zbelt_r=1.2, c_glass=3.42, roof_end=3.4, deck=3.48, FACE=2),
        col=dict(body='#e8762c', rim='#2b2d30', hub='#7a7e83', trim='#c4c9cd', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3f5059', **GRAY_IN),
        det=dict(lamp='rect', lamp_lat=(.7, .9), lamp_z=1.02, lamp_h=.05, grille='vert', grille_lat=.68, grille_z=(.56, 1.08), slats=15, slat_w=.034, surround=True,
                 lower_z=(.54, .1), lower_lat=.66, fog=(.78, .56), tail='vert', tail_z=1.0, tail_v=.3, arch=.09, step=True, mirror='black',
                 bed=(3.52, 5.2), bed_depth=.44, rollbar=True),
        wheel=dict(spokes=6, style='y', rim=.68), budget=7500, planar=3.5),
    # 复古小圆车：照经典 Mini 这一级（3.7 × 1.6 × 1.48）；大圆灯镀铬圈、镀铬保险杠、小镀铬格栅、白车顶、奶白钢圈；天蓝，两门
    'car_retro': car(mk('hatch', 3.7, 1.62, 1.48, .66, 2.36, .3, .8, .94, 1.2, .5, doors=2, rf=.75, rb=.6, p=2.0, ends=.26, ends_r=.2, tumble=.16, roof_crown=.05,
                        c_glass=3.0, roof_end=3.16, deck=3.38),
        col=dict(body='#a8cfe8', roof='#f4f1ea', rim='#f2ead6', hub='#d8d2c0', trim='#d9dde0', grille_bar='#2a2d31', caliper='#3a3d41', glass='#5f7680', **LIGHT_IN),
        det=dict(lamp='round', lamp_lat=(.5, .7), lamp_z=.74, lamp_r=.085, grille='bars', grille_lat=.26, grille_z=(.5, .66), bars=4, bar_w=.012, lower=False,
                 bumper='chrome', tail='round', tail_rounds=(.62,), tail_r=.05, tail_z=.82, mirror='chrome', handle='chrome', rear_black=False, door2_x=2.3),
        wheel=dict(spokes=4, style='steel', rim=.64), budget=6000),
    # 红色跑车：照丰田 GR86 这一级前置后驱跑车（4.265 × 1.775 × 1.31，轴距 2.575）；黑车顶、大蜂窝下格栅、细长大灯、鸭尾、双排气；赛车红
    'car_sport': car(mk('fast', 4.4, 1.8, 1.3, .86, 2.56, .33, .68, .88, 1.62, .62, doors=2, rf=.65, rb=.45, p=2.2, ends=.34, ends_r=.14, tumble=.2,
                        c_glass=3.22, roof_end=3.02, deck=3.74),
        col=dict(body='#d8282a', roof='#1c1d20', rim='#25272a', hub='#3a3d41', trim='#c4c9cd', grille_bar='#2a2d31', caliper='#d0d4d8', glass='#3c4a52', **GRAY_IN),
        det=dict(lamp='slim', lamp_lat=(.46, .82), lamp_z=.6, lamp_h=.05, lamp_rise=.06, grille='mesh', grille_lat=.5, grille_z=(.3, .52), surround=False, cell=.05,
                 lower=False, lip='black', tail='split', tail_lat=(.46, .86), tail_z=.8, tail_h=.05, ducktail=True, mirror='body', handle='body', door2_x=2.62,
                 exhaust=(.42, .5)),
        wheel=dict(spokes=10, style='multi', rim=.74), budget=6500),
    # 越野 SUV：照丰田 RAV4 荣放 Adventure（4.6 × 1.86 × 1.69，轴距 2.69）；黑蜂窝格栅、方灯、粗黑轮眉、银行李架、银下护板；墨绿
    'car_suv': car(mk('suv', 4.5, 1.86, 1.7, .9, 2.68, .37, .98, 1.1, 1.56, .6, shoulder=.05, tumble=.11, rf=.36, rb=.22, p=2.8, ends=.16),
        col=dict(body='#3f6b3c', rim='#3a3e43', hub='#9aa0a6', trim='#c4c9cd', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3f5059', **GRAY_IN),
        det=dict(lamp='slim', lamp_lat=(.5, .9), lamp_z=.92, lamp_h=.045, lamp_rise=.07, grille='octa', grille_lat=.56, grille_z=(.5, .84), cell=.05, slot_lat=.5,
                 lower=False, lip='chrome', fog=(.76, .52), tail='vert', tail_z=1.04, tail_v=.24, rails='chrome', arch=.1, sill='black',
                 mirror='black'),
        wheel=dict(spokes=5, style='y', rim=.7), budget=7000),
    # 旅行车：照九十年代丰田佳美旅行版这一级（4.8 × 1.76 × 1.48）；镀铬横格栅、方灯、木纹腰带、镀铬行李架；奶油白
    'car_wagon': car(mk('suv', 4.8, 1.78, 1.5, .92, 2.72, .33, .82, .96, 1.6, .68, rf=.32, rb=.2, p=2.8, ends=.16, ends_r=.04, tumble=.13),
        col=dict(body='#efe6cc', rim='#c9c4b4', hub='#e4dfcf', trim='#d4d8dc', grille_bar='#2a2d31', caliper='#3a3d41', glass='#4f6570', accent='#b5763a', **LIGHT_IN),
        det=dict(lamp='rect', lamp_lat=(.5, .82), lamp_z=.76, lamp_h=.06, grille='bars', grille_lat=.38, grille_z=(.62, .8), bars=4, bar_w=.012,
                 lower_z=(.46, .07), lower_lat=.6, bumper='chrome', tail='vert', tail_z=.94, tail_v=.22, rails='chrome', chrome_win=True, mirror='black', rear_black=False, stripe=(.76, .045, '#b5763a')),
        wheel=dict(spokes=5, style='spoke', rim=.68), budget=6500),
    # 警车：照大众帕萨特 B8（4.948 × 1.836 × 1.469，轴距 2.871），按车库 4.8 米；白车身、深蓝 + 浅蓝腰带、车顶红蓝警灯排、镀铬横格栅；不画警徽和字
    'car_police': car(mk('sedan', 4.8, 1.84, 1.47, .94, 2.8, .34, .82, .98, 1.68, .72, rf=.5, rb=.38, ends=.26, ends_r=.14, tumble=.16, deck=4.12),
        col=dict(body='#f4f5f3', rim='#c0c5ca', hub='#d6dade', trim='#c9ced2', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3c4a52', **GRAY_IN),
        # 帕萨特脸：宽镀铬横格栅一直通到两边细长大灯里（格栅和大灯连成一条），下面宽进气口带网格；车尾贯穿尾灯
        det=dict(lamp='slim', lamp_lat=(.5, .86), lamp_z=.7, lamp_h=.075, lamp_rise=.0, grille='bars', grille_lat=.52, grille_z=(.62, .76), bars=4, bar_w=.018,
                 lower_z=(.42, .14), lower_lat=.64, lower_mesh=True, fog=(.76, .44), tail='bar', tail_lat=(.42, .88), tail_z=.9, tail_h=.08, lightbar=True,
                 stripes=[(.6, .16, '#1f4fa8'), (.72, .035, '#5fa8e8')], mirror='body', handle='body', fin=True),
        wheel=dict(spokes=5, style='y', rim=.7), budget=6500),
    # 鹭岛出租车：照丰田卡罗拉（4.635 × 1.78 × 1.455，轴距 2.7）；白车身、绿色下腰、车顶灯、镀铬横格栅（沿用原来厦门出租车的白绿配色）
    'car_taxi': car(mk('sedan', 4.64, 1.78, 1.46, .9, 2.7, .33, .8, .97, 1.62, .7, rf=.5, rb=.38, ends=.28, ends_r=.14, tumble=.16, deck=4.0),
        col=dict(body='#f4f5f3', rim='#b9bec3', hub='#d4d8db', trim='#c4c9cd', grille_bar='#2a2d31', caliper='#3a3d41', glass='#3c4a52', sign='#fff2c8', **GRAY_IN),
        # 卡罗拉脸：上扬的尖细大灯、中间只有一道细黑槽，下面一张大的黑色蜂窝梯形格栅；尾灯是往侧面包的分体灯
        det=dict(lamp='swept', lamp_lat=(.3, .84), lamp_z=.76, lamp_h=.1, lamp_rise=.08, grille='hex', grille_lat=.52, grille_z=(.36, .6), surround=False, cell=.045,
                 slot=(.3, .74), lower=False, fog=(.74, .42), tail='split', tail_lat=(.36, .9), tail_z=.9, tail_h=.11, roofsign=True,
                 stripes=[(.5, .22, '#3aa66a'), (.64, .03, '#2a7a4c')], mirror='body', handle='chrome'),
        wheel=dict(spokes=5, style='y', rim=.68), budget=6500),
})

_h = CARS['car_hothatch']; _h['roof'] = (_h['roof'][0] + .1, _h['roof'][1] - .3, _h['roof'][2] - .08, _h['roof'][3] - .12)      # 车顶后段往下收，顶棚短一点别穿出来
for _k, _v in (('car_sport', dict(hip=.36, floor=.2, rear=False)), ('car_convert', dict(hip=.3, floor=.16, bucket=True)), ('car_sport', dict(bucket=True))): CARS[_k]['inner'].update(_v)


def params(key):
    P = dict(BASE); P.update(CARS[key]['P']); f = P.pop('FACE', 0)
    if f == 1: P['face_mat_extra'] = _open_top
    elif f == 2: P['face_mat_extra'] = _bed(P['deck'] + .02)
    return P


def door_specs(sedan4, coupe2):
    """给 doors.py：{key: dict(doors=..., roof=...)}"""
    out = {}
    for k, v in CARS.items():
        d = v['doors']
        out[k] = dict(doors=sedan4(*d[1:]) if d[0] == '4' else coupe2(*d[1:]), roof=v['roof'], headliner=v['col'].get('headliner', '#cfc9bf'), no_liner=v.get('no_liner', False))
    for k in ('truck_light', 'car_van'):     # 第②批小货车：平头单排驾驶室（c3_truck_light 的笼子），两扇门
        out[k] = dict(doors=coupe2(.1, 1.36, .68, 1.28, 1.93, .52), roof=(.56, 1.6, 1.88, .62), headliner='#cfd2d4')
    return out
