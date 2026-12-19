"""双单元条形板楼。实景造型参考见 t_mature.py。"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t_mature import Street, old_slab
from t_export import run

WIDTH, DEPTH, FLOORS = 23.2, 9.2, 5


def make(lod):
    old_slab(Street(lod), WIDTH, DEPTH, FLOORS)


if __name__ == '__main__':
    run('t_oldres_01', make)
