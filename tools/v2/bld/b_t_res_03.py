"""住宅类型楼 · 双翼蓝瓦点式楼。参照与公用构件见 t_housing.py。"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_housing import Home

WIDTH, DEPTH, FLOORS = 18.4, 15.4, 11


def make(lod):
    Home(2, lod, WIDTH, DEPTH, FLOORS).point()


if __name__ == '__main__':
    run('t_res_03', make)
