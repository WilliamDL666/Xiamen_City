"""分类模型共用导出。Blender -b -t 2 -P tools/v2/bld/t_export.py -- factory village oldres
也可单独执行 b_t_*.py。三档共享同一个原点，材质复用 lib.py。"""
from pathlib import Path
import os, sys, re, importlib, ctypes, random
sys.path.insert(0, str(Path(__file__).resolve().parent))
import lib as L
from mathutils import Matrix

MIN_GIB = 2 if os.getenv('XM_BLD_LOW_MEMORY') == '1' else 6

def check_memory():
    if sys.platform=='win32':
        data=(ctypes.c_ulonglong*8)()
        data[0]=64
        if not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(data)):
            raise OSError('GlobalMemoryStatusEx')
        if data[2]<MIN_GIB*1024**3:
            raise MemoryError(f'Free memory under {MIN_GIB} GiB, stopped before next model')

def run(key, make):
    shift = None
    for lod, suffix in enumerate(('', '_lo', '_lo2')):
        check_memory()
        L.reset()
        random.seed(1219)
        make(lod)
        objs=L.build(0)
        corners=[v for ob in objs for v in ob.bound_box]
        if not corners:
            raise ValueError(key)
        if shift is None:
            axes=list(zip(*corners))
            shift=Matrix.Translation((-(min(axes[0])+max(axes[0]))*.5,
                                      -(min(axes[1])+max(axes[1]))*.5, -min(axes[2])))
        for ob in objs:
            ob.data.transform(shift)
        L.export(key+suffix)
        print('EXPORTED',key+suffix,L.tri_count(),flush=True)

if __name__=='__main__':
    for group in L.ARGS:
        if not re.fullmatch('[a-z]+(_[0-9]{2})?',group):
            raise ValueError(group)
        for i in ([''] if '_' in group else ['_%02d'%n for n in range(1,5 if group=='factory' else 4)]):
            key = 't_'+group+i
            run(key,importlib.import_module('b_'+key).make)
