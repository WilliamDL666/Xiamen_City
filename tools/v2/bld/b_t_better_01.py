"""住宅类型楼 · 宽阳台横向板楼。参照与公用构件见 t_housing.py。"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_housing import Home

WIDTH, DEPTH, FLOORS = 31.8, 16.4, 15


def make(lod):
    Home(3, lod, WIDTH, DEPTH, FLOORS).ledges()


if __name__ == '__main__':
    run('t_better_01', make)
