"""拾级花园 · 米制，朝向 -Y。三档共用参数。"""
import os, sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_export import run
from t_seafront import sea_home

WIDTH, DEPTH, EAVE = 32, 24, 38.48

def make(lod):
    sea_home(3, WIDTH, DEPTH, lod)

if __name__=='__main__':
    run('t_seaview_03', make)
