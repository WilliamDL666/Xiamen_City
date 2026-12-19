"""住宅类型楼 · 双单元红瓦板楼。参照与公用构件见 t_housing.py。"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_housing import Home

WIDTH, DEPTH, FLOORS = 28.8, 11.8, 6


def make(lod):
    Home(0, lod, WIDTH, DEPTH, FLOORS).slab()


if __name__ == '__main__':
    run('t_res_01', make)
