# 灯笼中庭。尺寸以米为单位，檐口不含机房、标牌或屋脊。
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_retail_mall import mall

WIDTH, DEPTH = 61, 43
FLOORS, STEP = 3, 4.9
EAVE = 14.7


def make(lod):
    mall(1, lod, WIDTH, DEPTH, FLOORS, STEP)


if __name__ == '__main__':
    run('t_mall_01', make)
