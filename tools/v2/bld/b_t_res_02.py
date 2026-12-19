"""住宅类型楼 · 错层转角平台楼。参照与公用构件见 t_housing.py。"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_housing import Home

WIDTH, DEPTH, FLOORS = 25.6, 14.3, 8


def make(lod):
    Home(1, lod, WIDTH, DEPTH, FLOORS).elbows()


if __name__ == '__main__':
    run('t_res_02', make)
