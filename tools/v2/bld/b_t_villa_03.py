"""悬挑露台平顶别墅。实景造型参考见 t_villas.py。"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t_villas import palette, modern
from t_export import run

WIDTH, DEPTH = 16.9, 11.2


def make(lod):
    modern(palette(lod), WIDTH, DEPTH)


if __name__ == '__main__':
    run('t_villa_03', make)
