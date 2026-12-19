# 露台里坊。尺寸以米为单位，檐口不含机房、标牌或屋脊。
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_retail_mall import mall

WIDTH, DEPTH = 142, 93
FLOORS, STEP = 6, 5.2
EAVE = 31.2


def make(lod):
    mall(3, lod, WIDTH, DEPTH, FLOORS, STEP)


if __name__ == '__main__':
    run('t_mall_03', make)
