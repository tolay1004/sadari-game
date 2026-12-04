"""사다리 로직 단위 테스트. 실행: python -m unittest -v"""

import random
import unittest

from ladder import (
    MAX_PLAYERS,
    MIN_PLAYERS,
    generate_bars,
    generate_game,
    ladder_height,
    trace,
)


class LadderTests(unittest.TestCase):
    def test_bars_never_adjacent_in_same_row(self):
        rng = random.Random(1)
        for n in range(MIN_PLAYERS, MAX_PLAYERS + 1):
            for row in generate_bars(n, ladder_height(n), rng):
                for a, b in zip(row, row[1:]):
                    self.assertGreaterEqual(b - a, 2)
                for col in row:
                    self.assertTrue(0 <= col <= n - 2)

    def test_every_start_maps_to_unique_result(self):
        rng = random.Random(7)
        names = ["가", "나", "다", "라", "마"]
        results = ["1등", "2등", "3등", "꽝", "보너스"]
        for _ in range(50):
            game = generate_game(names, results, rng)
            ends = sorted(p["end"] for p in game["paths"])
            self.assertEqual(ends, list(range(len(names))))
            for p in game["paths"]:
                self.assertEqual(p["result"], game["results"][p["end"]])

    def test_trace_moves_one_column_per_bar(self):
        self.assertEqual(trace(0, [[0], [1]]), (2, [1, 2]))
        self.assertEqual(trace(2, [[1]]), (1, [1]))
        self.assertEqual(trace(0, [[], []]), (0, [0, 0]))

    def test_default_results_are_filled(self):
        game = generate_game(["a", "b"])
        self.assertEqual(game["results"], ["결과 1", "결과 2"])

    def test_invalid_input_raises(self):
        with self.assertRaises(ValueError):
            generate_game(["only one"])
        with self.assertRaises(ValueError):
            generate_game(["a", "  "])
        with self.assertRaises(ValueError):
            generate_game(["a"] * (MAX_PLAYERS + 1))
        with self.assertRaises(ValueError):
            generate_game(["a", "b"], ["x", "y", "z"])


if __name__ == "__main__":
    unittest.main()
