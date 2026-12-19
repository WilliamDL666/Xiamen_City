"""住宅类型楼 · 错层空中花园高低楼。参照与公用构件见 t_housing.py。"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_housing import Home

WIDTH, DEPTH, FLOORS = 33.4, 17.5, 23


def make(lod):
    Home(5, lod, WIDTH, DEPTH, FLOORS).terraces()


if __name__ == '__main__':
    run('t_better_03', make)
