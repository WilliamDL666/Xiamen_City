"""红瓦外廊楼。实景造型参考见 t_mature.py。"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t_mature import Street, old_gallery
from t_export import run

WIDTH, DEPTH, FLOORS = 21.7, 8.7, 4


def make(lod):
    old_gallery(Street(lod), WIDTH, DEPTH, FLOORS)


if __name__ == '__main__':
    run('t_oldres_03', make)
