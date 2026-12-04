"""사다리타기 게임 로직.

- 세로선(참여자 수)과 가로줄(bars)을 무작위로 만들고
- 각 참여자의 시작 위치에서 사다리를 따라 내려가 도착 열(결과)을 계산합니다.
"""

from __future__ import annotations

import random
from typing import Optional, Sequence

MIN_PLAYERS = 2
MAX_PLAYERS = 10
MAX_NAME_LENGTH = 10
MAX_RESULT_LENGTH = 20


def ladder_height(player_count: int) -> int:
    """참여자 수에 따라 가로줄(행) 개수를 정합니다."""
    return 10 + player_count * 2


def generate_bars(
    player_count: int,
    height: int,
    rng: Optional[random.Random] = None,
    density: float = 0.5,
) -> list[list[int]]:
    """가로줄을 생성합니다.

    bars[r] 은 r번째 행에 있는 가로줄의 왼쪽 세로선 인덱스 목록입니다.
    (col 과 col+1 사이를 잇는 가로줄)
    같은 행에서 인접한 가로줄이 겹치지 않도록 간격을 최소 2로 유지합니다.
    """
    rng = rng if rng is not None else random.Random()
    bars: list[list[int]] = []
    for _ in range(height):
        row: list[int] = []
        last = -2
        for col in range(player_count - 1):
            if col - last >= 2 and rng.random() < density:
                row.append(col)
                last = col
        bars.append(row)
    return bars


def trace(start: int, bars: Sequence[Sequence[int]]) -> tuple[int, list[int]]:
    """start 열에서 사다리를 따라 내려갑니다.

    반환값: (최종 열, 각 행을 지난 뒤의 열 목록)
    """
    col = start
    positions: list[int] = []
    for row in bars:
        if col in row:          # 오른쪽으로 이어진 가로줄
            col += 1
        elif col - 1 in row:    # 왼쪽으로 이어진 가로줄
            col -= 1
        positions.append(col)
    return col, positions


def _clean_names(names) -> list[str]:
    if not isinstance(names, list):
        raise ValueError("참여자 이름은 목록(list) 형태여야 합니다.")
    cleaned = ["" if n is None else str(n).strip() for n in names]
    if not MIN_PLAYERS <= len(cleaned) <= MAX_PLAYERS:
        raise ValueError(f"참여자는 {MIN_PLAYERS}~{MAX_PLAYERS}명이어야 합니다.")
    for name in cleaned:
        if not name:
            raise ValueError("빈 이름이 있습니다. 모든 참여자 이름을 입력하세요.")
        if len(name) > MAX_NAME_LENGTH:
            raise ValueError(f"이름은 {MAX_NAME_LENGTH}자 이하로 입력하세요.")
    return cleaned


def _clean_results(results, count: int) -> list[str]:
    """결과 목록을 참여자 수만큼 맞춥니다. 비어 있으면 '결과 N'으로 채웁니다."""
    if results is None:
        results = []
    if not isinstance(results, list):
        raise ValueError("결과는 목록(list) 형태여야 합니다.")
    if len(results) > count:
        raise ValueError("결과 개수가 참여자 수보다 많습니다.")
    cleaned: list[str] = []
    for i in range(count):
        raw = results[i] if i < len(results) else None
        text = "" if raw is None else str(raw).strip()
        if len(text) > MAX_RESULT_LENGTH:
            raise ValueError(f"결과는 {MAX_RESULT_LENGTH}자 이하로 입력하세요.")
        cleaned.append(text or f"결과 {i + 1}")
    return cleaned


def generate_game(names, results=None, rng: Optional[random.Random] = None) -> dict:
    """사다리 게임 한 판을 생성합니다.

    names   : 참여자 이름 목록
    results : 각 열 아래에 놓일 결과 목록 (선택, 없으면 '결과 N')
    rng     : 테스트용 난수 생성기 (선택)
    """
    names = _clean_names(names)
    results = _clean_results(results, len(names))

    height = ladder_height(len(names))
    bars = generate_bars(len(names), height, rng)

    paths = []
    for start, name in enumerate(names):
        end, positions = trace(start, bars)
        paths.append(
            {
                "name": name,
                "start": start,
                "end": end,
                "positions": positions,
                "result": results[end],
            }
        )

    return {
        "players": names,
        "results": results,   # 열(아래쪽) 순서대로의 결과
        "height": height,
        "bars": bars,
        "paths": paths,
    }
