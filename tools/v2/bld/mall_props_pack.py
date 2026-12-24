# 收拾 mall_props.py 导出的 GLB：Blender 会多写一份全白的 COLOR_0，真颜色在 COLOR_1；这里只留真颜色，法线压成字节。
# 用法：python -X utf8 tools/v2/bld/mall_props_pack.py assets/mall/wd_props.glb
import json, struct, sys


def pack(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j, B = json.loads(b[20:20 + n]), b[20 + n + 8:]
    out, views, accs = bytearray(), [], []
    CT = {5120: 'b', 5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}

    def read(i):
        a = j['accessors'][i]
        v, k, w = j['bufferViews'][a['bufferView']], CT[a['componentType']], {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return a, struct.unpack_from(f"<{a['count'] * w}{k}", B, v.get('byteOffset', 0) + a.get('byteOffset', 0))

    def put(data, target, stride, **acc):
        while len(out) % 4:
            out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data), 'target': target, **({'byteStride': stride} if stride else {})})
        out.extend(data)
        accs.append({'bufferView': len(views) - 1, **acc})
        return len(accs) - 1
    for m in j['meshes']:
        p = m['primitives'][0]
        A = p['attributes']
        if 'COLOR_1' not in A:
            raise SystemExit(m['name'] + '：没有 COLOR_1，可能已经收拾过')
        a, pos = read(A['POSITION'])
        c = a['count']
        q = {'POSITION': put(struct.pack(f'<{len(pos)}f', *pos), 34962, 12, componentType=5126, count=c, type='VEC3', min=a['min'], max=a['max'])}
        nor = read(A['NORMAL'])[1]
        q['NORMAL'] = put(b''.join(struct.pack('<4b', *(round(max(-1, min(1, x)) * 127) for x in nor[i * 3:i * 3 + 3]), 0) for i in range(c)), 34962, 4, componentType=5120, normalized=True, count=c, type='VEC3')
        col = read(A['COLOR_1'])[1]
        q['COLOR_0'] = put(b''.join(struct.pack('<4H', *col[i * 4:i * 4 + 4]) for i in range(c)), 34962, 8, componentType=5123, normalized=True, count=c, type='VEC4')
        ix = read(p['indices'])[1]
        big = c > 65535
        p['indices'] = put(struct.pack(f"<{len(ix)}{'I' if big else 'H'}", *ix), 34963, 0, componentType=5125 if big else 5123, count=len(ix), type='SCALAR')
        p['attributes'] = q
    for m in j['materials']:
        m['doubleSided'] = False
    while len(out) % 4:
        out.append(0)
    j.update(bufferViews=views, accessors=accs, buffers=[{'byteLength': len(out)}], extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])
    J = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode()
    J += b' ' * (-len(J) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J) + len(out)) + struct.pack('<I4s', len(J), b'JSON') + J + struct.pack('<I4s', len(out), b'BIN\0') + out)
    return len(b), 28 + len(J) + len(out)


if __name__ == '__main__':
    print('%d → %d 字节' % pack(sys.argv[1]))
