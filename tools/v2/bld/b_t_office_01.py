# 切角石框。尺寸以米为单位，檐口不含机房、标牌或屋脊。
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_retail_office import office

WIDTH, DEPTH = 22, 20
FLOORS, STEP = 8, 3.65
EAVE = 37.8


def make(lod):
    office(1, lod, WIDTH, DEPTH, FLOORS, STEP)


if __name__ == '__main__':
    run('t_office_01', make)
