# 参考图机位反推（生图建模 2026-11-30）：给几个已知 3D 点（轮子接地点、轮顶、轮毂……）在参考图里的像素位置，
# 解 Blender 相机（方位角 az、仰角 el、距离 d、注视点 tx/ty/tz、焦距 f，传感器宽 36mm），结果写进 cams.json 给 cage.py 叠图用
# 坐标：Blender，车头朝 -Y，左舵驾驶座在 +X；x_img 向右、y_img 向下
import json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))

def cam_basis(p):
    az, el, d, tx, ty, tz, f = p
    t = np.array([tx, ty, tz]); c = t + d * np.array([math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)])
    fw = (t - c); fw /= np.linalg.norm(fw)
    rt = np.cross(fw, [0, 0, 1.0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    return c, fw, rt, up

def project(p, X, W, H):
    c, fw, rt, up = cam_basis(p); f = p[6]
    v = np.asarray(X) - c; z = v @ fw
    k = f / 36.0 * max(W, H)
    return np.array([W / 2 + k * (v @ rt) / z, H / 2 - k * (v @ up) / z])

AZR = [0, 7]
def fit(pts, W, H, p0, fixed=()):
    """Levenberg-Marquardt（步子不好就加大阻尼退回去）"""
    p = np.array(p0, float)
    def res(p): return np.concatenate([project(p, X, W, H) - np.array(u) for X, u in pts])
    free = [i for i in range(7) if i not in fixed]
    lam = 1e-2; r = res(p); cost = r @ r
    for it in range(400):
        J = np.zeros((len(r), len(free)))
        for j, i in enumerate(free):
            dp = np.zeros(7); h = 1e-6 * max(1, abs(p[i])); dp[i] = h; J[:, j] = (res(p + dp) - r) / h
        A = J.T @ J; g = J.T @ r
        while True:
            step = np.linalg.solve(A + lam * np.diag(np.diag(A) + 1e-12), -g)
            q = p.copy()
            for j, i in enumerate(free): q[i] += step[j]
            if q[2] > 0.5 and q[6] > 5 and 0 < q[1] < 1.2 and AZR[0] < q[0] < AZR[1]:
                r2 = res(q); c2 = r2 @ r2
                if c2 < cost: p, r, cost = q, r2, c2; lam = max(lam / 3, 1e-9); break
            lam *= 4
            if lam > 1e12: break
        if lam > 1e12 or np.linalg.norm(step) < 1e-10: break
    return p, r.reshape(-1, 2)

def wheel_pts(ax_y, lat, R, ww, out=1):
    """一个轮子的几个点：接地点、轮顶（轮胎外侧面中心线上）、轮毂（外侧面）"""
    xo = lat + out * ww * .35
    return dict(bot=(xo, ax_y, 0.0), top=(xo, ax_y, 2 * R), hub=(lat + out * ww * .5, ax_y, R))

if __name__ == '__main__':
    print('import me')
