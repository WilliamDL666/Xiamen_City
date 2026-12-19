"""住宅类型楼 · 坡顶法式石材洋房。参照与公用构件见 t_housing.py。"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_housing import Home

WIDTH, DEPTH, FLOORS = 31.6, 17.6, 6


def make(lod):
    Home(6, lod, WIDTH, DEPTH, FLOORS).manor()


if __name__ == '__main__':
    run('t_lux_01', make)
