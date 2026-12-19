"""住宅类型楼 · 退台石材阶冠公寓。参照与公用构件见 t_housing.py。"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_housing import Home

WIDTH, DEPTH, FLOORS = 33.8, 19.6, 10


def make(lod):
    Home(7, lod, WIDTH, DEPTH, FLOORS).deco()


if __name__ == '__main__':
    run('t_lux_02', make)
