"""住宅类型楼 · 弧形双翼冠邸。参照与公用构件见 t_housing.py。"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_housing import Home

WIDTH, DEPTH, FLOORS = 26.4, 21.6, 16


def make(lod):
    Home(8, lod, WIDTH, DEPTH, FLOORS).sky()


if __name__ == '__main__':
    run('t_lux_03', make)
