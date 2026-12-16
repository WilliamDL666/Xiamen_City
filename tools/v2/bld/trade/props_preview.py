# 用 numpy 画 trade_props.js 的预览（软件光栅，不开浏览器、不用显卡）；先跑 props_dump.mjs 导出几何体
# 用法：python tools/v2/bld/trade/props_preview.py <几何体目录> <输出目录>
import sys, os, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]


def persp(P, az, el, d, ctr):
    a, e = np.radians(az), np.radians(el); f = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); r = np.array([np.cos(a), 0, -np.sin(a)]); u = np.cross(f, r)
    q = P - ctr; z = d - q @ f; return (q @ r) / z * d, (q @ u) / z * d, z


def raster(tri, W, H, az, el, ctr, span, cull=True):
    """tri: (n, 3, 9) 位置、法线、线性颜色 → RGBA；带一盏太阳的阴影图"""
    P, N, C = tri[..., :3].reshape(-1, 3), tri[..., 3:6], tri[..., 6:]; sun = np.array([-.5, .78, .55]); sun /= np.linalg.norm(sun)
    def zbuf(X, Y, Z, W, H, shade, facing=None):
        zb = np.full((H, W), 1e9); img = np.zeros((H, W, 3)); idx = np.zeros((H, W), bool)
        for t in range(len(X)):
            if facing is not None and facing[t] <= 0: continue
            x, y, z = X[t], Y[t], Z[t]; x0, x1 = max(0, int(x.min())), min(W - 1, int(x.max()) + 1); y0, y1 = max(0, int(y.min())), min(H - 1, int(y.max()) + 1)
            if x1 < x0 or y1 < y0: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); D = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
            if abs(D) < 1e-9: continue
            a = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / D; b = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / D; c = 1 - a - b
            zz = a * z[0] + b * z[1] + c * z[2]; s = zb[y0:y1 + 1, x0:x1 + 1]; m = (a >= -1e-6) & (b >= -1e-6) & (c >= -1e-6) & (zz < s)
            if not m.any(): continue
            s[m] = zz[m]
            if shade is not None: img[y0:y1 + 1, x0:x1 + 1][m] = shade(t, a[m], b[m], c[m]); idx[y0:y1 + 1, x0:x1 + 1][m] = True
        return zb, img, idx
    # 阴影图
    r = np.cross([0, 1, 0], sun); r /= np.linalg.norm(r); u = np.cross(sun, r); S = 900; k = S / (span * 2.4); q = P - ctr
    sx, sy, sz = (q @ r * k + S / 2).reshape(-1, 3), (q @ u * k + S / 2).reshape(-1, 3), (-(q @ sun)).reshape(-1, 3); sm, _, _ = zbuf(sx, sy, sz, S, S, None)
    d = span * 3.2; x, y, z = persp(P, az, el, d, ctr); k2 = min(W, H) / span; X, Y, Z = (x * k2 + W / 2).reshape(-1, 3), (H / 2 - y * k2).reshape(-1, 3), z.reshape(-1, 3)
    face = -((X[:, 1] - X[:, 0]) * (Y[:, 2] - Y[:, 0]) - (X[:, 2] - X[:, 0]) * (Y[:, 1] - Y[:, 0])) if cull else None
    def lit(pos, n, c):
        n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6); l = np.clip(n @ sun, 0, 1); q = pos + n * span * .006 - ctr; h = np.zeros(len(q)); px, py, pz = q @ r * k + S / 2, q @ u * k + S / 2, -(q @ sun)
        for ox in (-1.2, 0, 1.2):
            for oy in (-1.2, 0, 1.2): i, j = np.clip((px + ox).astype(int), 0, S - 1), np.clip((py + oy).astype(int), 0, S - 1); h += (pz < sm[j, i] + span * .006)
        hemi = .5 + .5 * n[:, 1]; return c * ((l * h / 9)[:, None] * np.array([1.0, .95, .86]) * .78 + hemi[:, None] * np.array([.42, .46, .5]) + (1 - hemi)[:, None] * np.array([.34, .3, .26]))
    def shade(t, a, b, c): w = np.stack([a, b, c], 1); return lit(w @ tri[t, :, :3], w @ N[t], w @ C[t])
    _, img, idx = zbuf(X, Y, Z, W, H, shade, face)
    # 地面：只留影子
    gx, gy = np.meshgrid(np.arange(W) + .5, np.arange(H) + .5); a, e = np.radians(az), np.radians(el); f = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); rr = np.array([np.cos(a), 0, -np.sin(a)]); uu = np.cross(f, rr)
    ray = ((gx - W / 2) / k2)[..., None] * rr + ((H / 2 - gy) / k2)[..., None] * uu - d * f; eye = ctr + d * f; tt = -eye[1] / np.minimum(ray[..., 1], -1e-6); G = eye + ray * tt[..., None]; q = G - ctr; px, py, pz = q @ r * k + S / 2, q @ u * k + S / 2, -(q @ sun)
    sh = np.zeros((H, W))
    for ox in (-3, -1, 1, 3):
        for oy in (-3, -1, 1, 3): i, j = (px + ox).astype(int), (py + oy).astype(int); ok = (i >= 0) & (i < S) & (j >= 0) & (j < S); sh += ok & (pz > sm[np.clip(j, 0, S - 1), np.clip(i, 0, S - 1)] + .004)
    al = np.where(idx, 1, sh / 16 * .3); rgb = np.where(idx[..., None], np.clip(img, 0, 1), .05); rgb = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - .055)
    return Image.fromarray((np.dstack([rgb, al]) * 255).astype('uint8'), 'RGBA')


VIEW = dict(board=(2.9, 1.1), stall=(3.9, 1.22), cart=(1.9, .42))
if __name__ == '__main__':
    for f in sorted(os.listdir(SRC)):
        if not (f.startswith('prop_') and f.endswith('.bin')): continue
        k = f[5:-4]; t = np.fromfile(os.path.join(SRC, f), 'f4').astype(float).reshape(-1, 3, 9); span, cy = VIEW.get(k, (.72, .14))
        for v, (az, el) in dict(a=(-28, 20), b=(150, 24)).items(): raster(t, 1040, 1040, az, el if span > 1 else el + 16, np.array([0, cy, 0]), span).resize((520, 520), Image.LANCZOS).save(os.path.join(OUT, f'pv_{k}_{v}.png'))
