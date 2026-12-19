"""闽南红瓦花砖洋楼。实景造型参考见 t_villas.py。"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t_villas import palette, arcade
from t_export import run

WIDTH, DEPTH = 13.4, 10.47


def make(lod):
    arcade(palette(lod), WIDTH, DEPTH)


if __name__ == '__main__':
    run('t_villa_02', make)
