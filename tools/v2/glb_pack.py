# 把 glb 的法线从 float32 存成 int8（KHR_mesh_quantization，three 的 GLTFLoader 自带支持），每个顶点省 8 字节，样子不变。
# 用法：python -X utf8 tools/v2/glb_pack.py assets/tripo/out/zhonghua.glb
import sys, json, struct
import numpy as np
for fn in sys.argv[1:]:
    b = open(fn, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; V = j['bufferViews']; A = j['accessors']
    nor = {p['attributes']['NORMAL'] for m in j['meshes'] for p in m['primitives'] if 'NORMAL' in p['attributes']}; todo = {A[i]['bufferView']: i for i in nor if A[i]['componentType'] == 5126}
    if not todo: print(fn, '已经压过'); continue
    out = b''
    for k, v in enumerate(V):
        o = v.get('byteOffset', 0); d = B[o:o + v['byteLength']]
        if k in todo:
            a = A[todo[k]]; assert a.get('byteOffset', 0) == 0 and 'byteStride' not in v and a['count'] * 12 == len(d)
            f = np.frombuffer(d, '<f4').reshape(-1, 3); q = np.zeros((len(f), 4), np.int8); q[:, :3] = np.round(np.clip(f, -1, 1) * 127); d = q.tobytes(); a['componentType'] = 5120; a['normalized'] = True; a.pop('min', 0); a.pop('max', 0); v['byteStride'] = 4
        out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
    out += b'\0' * (-len(out) % 4); j['buffers'][0]['byteLength'] = len(out)
    for e in ('extensionsUsed', 'extensionsRequired'): j[e] = sorted(set(j.get(e, [])) | {'KHR_mesh_quantization'})
    t = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(fn, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(out)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(out), 0x004E4942) + out); print(fn, len(b) // 1024, '→', (28 + len(t) + len(out)) // 1024, 'KB')
