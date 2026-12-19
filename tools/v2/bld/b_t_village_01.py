"""窄巷握手楼。实景造型参考见 t_mature.py。"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t_mature import Street, village_pair
from t_export import run

WIDTH, DEPTH, FLOORS = 9.8, 10.1, 4


def make(lod):
    village_pair(Street(lod), WIDTH, DEPTH, FLOORS)


if __name__ == '__main__':
    run('t_village_01', make)
