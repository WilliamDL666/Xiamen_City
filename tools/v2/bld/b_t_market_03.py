# 双坡鲜市。尺寸以米为单位，檐口不含机房、标牌或屋脊。
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_retail_market import market

WIDTH, DEPTH = 34, 25
FLOORS, STEP = 1, 5.4
EAVE = 5.4


def make(lod):
    market(3, lod, WIDTH, DEPTH, FLOORS, STEP)


if __name__ == '__main__':
    run('t_market_03', make)
