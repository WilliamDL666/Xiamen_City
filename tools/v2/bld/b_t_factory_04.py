"""研发楼与生产线 · 米制，朝向 -Y。三档共用参数。"""
import os, sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_export import run
from t_industrial import plant

WIDTH, DEPTH, EAVE = 34, 39, 17.6

def make(lod):
    plant(4, WIDTH, DEPTH, lod)

if __name__=='__main__':
    run('t_factory_04', make)
