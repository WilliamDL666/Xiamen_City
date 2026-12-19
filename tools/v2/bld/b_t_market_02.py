# 转角超市。尺寸以米为单位，檐口不含机房、标牌或屋脊。
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_retail_market import market

WIDTH, DEPTH = 22, 18
FLOORS, STEP = 2, 4.25
EAVE = 8.5


def make(lod):
    market(2, lod, WIDTH, DEPTH, FLOORS, STEP)


if __name__ == '__main__':
    run('t_market_02', make)
