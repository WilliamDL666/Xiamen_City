"""石柱山花双翼别墅。实景造型参考见 t_villas.py。"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t_villas import palette, limestone
from t_export import run

WIDTH, DEPTH = 16.9, 11.7


def make(lod):
    limestone(palette(lod), WIDTH, DEPTH)


if __name__ == '__main__':
    run('t_villa_01', make)
