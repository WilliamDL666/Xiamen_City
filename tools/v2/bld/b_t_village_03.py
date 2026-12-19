"""转角退台加建楼。实景造型参考见 t_mature.py。"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t_mature import Street, village_terrace
from t_export import run

WIDTH, DEPTH, FLOORS = 11.8, 8.3, 3


def make(lod):
    village_terrace(Street(lod), WIDTH, DEPTH, FLOORS)


if __name__ == '__main__':
    run('t_village_03', make)
