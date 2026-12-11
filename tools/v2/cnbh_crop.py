"""从 CNBH-10m 瓦片里裁出厦门游戏范围（地编 2026-12-11）

数据：CNBH-10m（Wu et al. 2023, Remote Sensing of Environment 291:113578），Zenodo 10.5281/zenodo.7923866，CC BY 4.0。
本地：raw/cnbh/CNBH10m_X117Y25.tif（56,262,646 字节）、CNBH10m_X119Y25.tif（83,899,649 字节），不进仓库。
文件是 UTM 50N、10 米一格、float32、256×256 LZW 瓦片。整张读进来要 1.8 GB，这里只解压游戏范围用到的瓦片（自己解 LZW）。
输出：raw/cnbh/xm.npz —— h（米，float32，行 = 北→南）、e0、n0（左上角 UTM 坐标）、res=10
  python -I tools/v2/cnbh_crop.py
采样：tools/v2/cnbh_lib.py 的 cnbh_at(x, z)（游戏坐标）
"""
import struct, os, sys, math
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
D = os.path.join(ROOT, 'raw', 'cnbh')
sys.path.insert(0, os.path.dirname(__file__))
from cnbh_lib import game2utm


def lzw(data, n_out):
    """TIFF LZW 解码（MSB 先，early change）"""
    out = bytearray(); tab = [bytes([i]) for i in range(256)] + [b'', b'']
    bits, nb, acc, prev, pos = 9, 0, 0, None, 0
    L = len(data)
    while True:
        while nb < bits:
            if pos >= L: return bytes(out)
            acc = (acc << 8) | data[pos]; pos += 1; nb += 8
        code = (acc >> (nb - bits)) & ((1 << bits) - 1); nb -= bits
        if code == 256:
            tab = tab[:258]; bits = 9; prev = None; continue
        if code == 257: break
        if prev is None:
            s = tab[code]; out += s; prev = s; continue
        if code < len(tab): s = tab[code]; tab.append(prev + s[:1])
        else: s = prev + prev[:1]; tab.append(s)
        out += s; prev = s
        if len(tab) + 1 >= (1 << bits) and bits < 12: bits += 1
        if len(out) >= n_out: break
    return bytes(out)


def read_tiff(path):
    f = open(path, 'rb'); b = f.read(8)
    bo = '<' if b[:2] == b'II' else '>'
    off = struct.unpack(bo + 'I', b[4:8])[0]
    f.seek(off); n = struct.unpack(bo + 'H', f.read(2))[0]
    T = {}
    TY = {1: 'B', 2: 's', 3: 'H', 4: 'I', 12: 'd', 16: 'Q'}
    SZ = {1: 1, 2: 1, 3: 2, 4: 4, 12: 8, 16: 8}
    for _ in range(n):
        tag, typ, cnt, val = struct.unpack(bo + 'HHI4s', f.read(12))
        sz = SZ.get(typ, 1) * cnt
        if sz <= 4: raw = val[:sz]
        else:
            here = f.tell(); f.seek(struct.unpack(bo + 'I', val)[0]); raw = f.read(sz); f.seek(here)
        T[tag] = raw if typ == 2 else struct.unpack(bo + TY.get(typ, 'B') * cnt, raw)
    return f, bo, T


def crop(path, e_lo, e_hi, n_lo, n_hi):
    f, bo, T = read_tiff(path)
    W, H = T[256][0], T[257][0]; tw, th = T[322][0], T[323][0]
    assert T[259][0] == 5 and T[258][0] == 32 and T.get(317, (1,))[0] == 1
    sx, sy = T[33550][:2]; E0, N0 = T[33922][3], T[33922][4]
    offs, cnts = T[324], T[325]
    ntx = (W + tw - 1) // tw
    c0 = max(0, int((e_lo - E0) / sx)); c1 = min(W, int((e_hi - E0) / sx) + 1)
    r0 = max(0, int((N0 - n_hi) / sy)); r1 = min(H, int((N0 - n_lo) / sy) + 1)
    if c0 >= c1 or r0 >= r1: return None
    out = np.full((r1 - r0, c1 - c0), np.nan, np.float32)
    k = 0
    for ty in range(r0 // th, (r1 - 1) // th + 1):
        for tx in range(c0 // tw, (c1 - 1) // tw + 1):
            i = ty * ntx + tx
            f.seek(offs[i]); raw = lzw(f.read(cnts[i]), tw * th * 4)
            a = np.frombuffer(raw.ljust(tw * th * 4, b'\0'), dtype=bo + 'f4').reshape(th, tw)
            y0, x0 = ty * th, tx * tw
            ya, yb = max(y0, r0), min(y0 + th, r1); xa, xb = max(x0, c0), min(x0 + tw, c1)
            out[ya - r0:yb - r0, xa - c0:xb - c0] = a[ya - y0:yb - y0, xa - x0:xb - x0]
            k += 1
    print(os.path.basename(path), '瓦片', k, '裁出', out.shape)
    return out, E0 + c0 * sx, N0 - r0 * sy, sx


def main():
    # 游戏范围（含北扩）四角 → UTM，留 500 米
    xs, zs = [-4600, 11800], [-26600, 2600]
    pts = [game2utm(x, z) for x in xs for z in zs]
    e_lo, e_hi = min(p[0] for p in pts) - 500, max(p[0] for p in pts) + 500
    n_lo, n_hi = min(p[1] for p in pts) - 500, max(p[1] for p in pts) + 500
    parts = [r for r in (crop(os.path.join(D, f'CNBH10m_{t}.tif'), e_lo, e_hi, n_lo, n_hi) for t in ('X117Y25', 'X119Y25')) if r is not None]
    E = min(p[1] for p in parts); N = max(p[2] for p in parts); res = parts[0][3]
    E1 = max(p[1] + p[0].shape[1] * res for p in parts); N1 = min(p[2] - p[0].shape[0] * res for p in parts)
    M = np.full((int(round((N - N1) / res)), int(round((E1 - E) / res))), np.nan, np.float32)
    for a, e0, n0, _ in parts:
        r, c = int(round((N - n0) / res)), int(round((e0 - E) / res))
        sub = M[r:r + a.shape[0], c:c + a.shape[1]]
        m = ~np.isnan(a) & ((a > 0) | np.isnan(sub))
        sub[m] = a[m]
    np.savez_compressed(os.path.join(D, 'xm.npz'), h=M, e0=E, n0=N, res=res)
    v = M[~np.isnan(M)]
    print('拼好', M.shape, '有楼格子', int((v > 0).sum()), '最高', float(v.max()), '中位(>0)', float(np.median(v[v > 0])))


if __name__ == '__main__':
    main()
