"""灯笼中庭 · 紧凑地块五层版。保持 4.9 米层高及首层门窗、雨篷的尺度。"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from t_export import run
from t_retail_mall import mall
from t_retail import Palette, box, spans

WIDTH, DEPTH = 52, 38
FLOORS, STEP = 5, 4.9
EAVE = FLOORS * STEP


def make(lod):
    mall(1, lod, WIDTH, DEPTH, FLOORS, STEP)
    if lod == 2:
        return
    p = Palette(lod)
    # 新增的长侧墙按层分段，铜色格栅下设灯槽。
    for side in (-1, 1):
        for level in (2, 3, 4):
            z = STEP * level
            box(side * 25.66, 2, z - .5, .42, 23, .42, p.bronze)
            if lod == 0:
                box(side * 25.85, 2, z - .5, .12, 22.8, .105, p.lit)
                for y in spans(22.5, 17):
                    box(side * 25.7, 2 + y, z - .08, .24, .15, STEP - .57, p.silver)


if __name__ == '__main__':
    run('t_mall_01_5f', make)
