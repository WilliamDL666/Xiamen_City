"""双脊装卸仓库 · 米制，朝向 -Y。三档共用参数。"""
import os, sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_export import run
from t_industrial import plant

WIDTH, DEPTH, EAVE = 31, 21, 9.2

def make(lod):
    plant(3, WIDTH, DEPTH, lod)

if __name__=='__main__':
    run('t_factory_03', make)
