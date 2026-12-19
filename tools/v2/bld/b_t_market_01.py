# 单层鲜铺。尺寸以米为单位，檐口不含机房、标牌或屋脊。
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from t_export import run
from t_retail_market import market

WIDTH, DEPTH = 16, 12
FLOORS, STEP = 1, 4.16
EAVE = 4.16


def make(lod):
    market(1, lod, WIDTH, DEPTH, FLOORS, STEP)


if __name__ == '__main__':
    run('t_market_01', make)
