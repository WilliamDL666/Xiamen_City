# 滨海弧角。尺寸以米为单位，檐口不含机房、标牌或屋脊。
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_retail_office import office

WIDTH, DEPTH = 33, 28
FLOORS, STEP = 13, 3.75
EAVE = 57.85


def make(lod):
    office(2, lod, WIDTH, DEPTH, FLOORS, STEP)


if __name__ == '__main__':
    run('t_office_02', make)
