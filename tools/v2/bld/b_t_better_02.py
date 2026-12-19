"""住宅类型楼 · 切角弧形双阳台塔。参照与公用构件见 t_housing.py。"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_housing import Home

WIDTH, DEPTH, FLOORS = 24.6, 20.2, 19


def make(lod):
    Home(4, lod, WIDTH, DEPTH, FLOORS).bays()


if __name__ == '__main__':
    run('t_better_02', make)
