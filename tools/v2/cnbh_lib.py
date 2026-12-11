"""CNBH 采样工具（地编 2026-12-11）：游戏坐标 ↔ WGS84 ↔ UTM 50N，按楼轮廓取楼高"""
import math, os
import numpy as np

LAT0, LON0 = 24.443, 118.090
KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574


def game2ll(x, z): return LON0 + x / KX, LAT0 - z / KY


def ll2utm(lon, lat, zone=50):
    """WGS84 → UTM（Krüger 级数，误差 < 1 毫米）"""
    a, f = 6378137.0, 1 / 298.257223563
    n = f / (2 - f); A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64)
    al = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240]
    lam0 = math.radians(zone * 6 - 183)
    phi, lam = math.radians(lat), math.radians(lon)
    e = math.sqrt(f * (2 - f))
    t = math.sinh(math.atanh(math.sin(phi)) - e * math.atanh(e * math.sin(phi)))
    xi, eta = math.atan2(t, math.cos(lam - lam0)), math.atanh(math.sin(lam - lam0) / math.sqrt(1 + t * t))
    E = eta + sum(al[j] * math.cos(2 * (j + 1) * xi) * math.sinh(2 * (j + 1) * eta) for j in range(3))
    N = xi + sum(al[j] * math.sin(2 * (j + 1) * xi) * math.cosh(2 * (j + 1) * eta) for j in range(3))
    return 500000 + .9996 * A * E, .9996 * A * N


def game2utm(x, z): return ll2utm(*game2ll(x, z))


class CNBH:
    def __init__(self, path=None):
        path = path or os.path.join(os.path.dirname(__file__), '..', '..', 'raw', 'cnbh', 'xm.npz')
        d = np.load(path)
        self.h, self.e0, self.n0, self.res = d['h'], float(d['e0']), float(d['n0']), float(d['res'])
        # 游戏坐标 → 格子：在游戏范围里 UTM 和游戏坐标近似仿射，用三点拟合（误差 < 1 米）
        P = [(0, 0), (10000, 0), (0, -20000)]
        U = [game2utm(*p) for p in P]
        self.ax = ((U[1][0] - U[0][0]) / 10000, (U[1][1] - U[0][1]) / 10000)
        self.az = ((U[2][0] - U[0][0]) / -20000, (U[2][1] - U[0][1]) / -20000)
        self.u0 = U[0]

    def rc(self, x, z):
        e = self.u0[0] + self.ax[0] * x + self.az[0] * z
        n = self.u0[1] + self.ax[1] * x + self.az[1] * z
        return (self.n0 - n) / self.res, (e - self.e0) / self.res

    def at(self, x, z):
        r, c = self.rc(x, z); r, c = int(r), int(c)
        if 0 <= r < self.h.shape[0] and 0 <= c < self.h.shape[1]: return float(self.h[r, c])
        return float('nan')

    def poly(self, pts, step=5.0):
        """楼轮廓里每 step 米取一个点，返回格子值列表（去掉 nan）"""
        from shapely.geometry import Polygon, Point
        pg = Polygon(pts)
        x0, z0, x1, z1 = pg.bounds
        out = []
        xs = np.arange(x0 + step / 2, x1, step); zs = np.arange(z0 + step / 2, z1, step)
        for x in xs:
            for z in zs:
                if pg.contains(Point(x, z)):
                    v = self.at(x, z)
                    if v == v: out.append(v)
        if not out:
            c = pg.representative_point(); v = self.at(c.x, c.y)
            if v == v: out.append(v)
        return out
