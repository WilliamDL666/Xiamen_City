"""外挂钢梯砖楼。实景造型参考见 t_mature.py。"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t_mature import Street, village_stair
from t_export import run

WIDTH, DEPTH, FLOORS = 10.1, 8.5, 4


def make(lod):
    village_stair(Street(lod), WIDTH, DEPTH, FLOORS)


if __name__ == '__main__':
    run('t_village_02', make)
