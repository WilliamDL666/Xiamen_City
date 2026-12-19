"""错层转角楼。实景造型参考见 t_mature.py。"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t_mature import Street, old_corner
from t_export import run

WIDTH, DEPTH, FLOORS = 15.4, 12.9, 4


def make(lod):
    old_corner(Street(lod), WIDTH, DEPTH, FLOORS)


if __name__ == '__main__':
    run('t_oldres_02', make)
