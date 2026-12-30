"""Guard mobility, fairness and reconnection options on every board."""
from collections import deque
import unittest
from arena import pack, WIDTH, HEIGHT, DELTA


def distances(board, block=-1, side=0):
    origin = board['spawn'][side]
    queue = deque([origin])
    seen = {origin: 0}
    while queue:
        entry = queue.popleft()
        for dest in board['exits'][entry]:
            if dest < 0 or dest in seen or dest == block or dest in board['rails'][1 - side]:
                continue
            seen[dest] = seen[entry] + 1
            queue.append(dest)
    return seen


class BoardTests(unittest.TestCase):
    def test_each_lamp_has_a_backup_feed(self):
        for b in pack()['boards']:
            for blocked in b['cells']:
                if blocked in sum(b['rails'], []):
                    continue
                available = distances(b, blocked)
                with self.subTest(arena=b['title'], blocked=blocked):
                    self.assertFalse(set(b['lamps']) - set(available) - {blocked})

    def test_fair_reach_and_five_lamps(self):
        def mirror(tile):
            return tile // WIDTH * WIDTH + WIDTH - 1 - tile % WIDTH

        for b in pack()['boards']:
            self.assertEqual(len(b['lamps']), 5)
            self.assertEqual(mirror(b['crown']), b['crown'])
            self.assertEqual(len(b['rails'][0]), HEIGHT)
            left, right = distances(b), distances(b, side=1)
            for i in b['lamps']:
                self.assertEqual(left[i], right[mirror(i)])
                self.assertLessEqual(left[i], 8)

    def test_no_blank_cells_with_only_one_exit(self):
        for b in pack()['boards']:
            for i in b['cells']:
                exits = b['exits'][i]
                with self.subTest(arena=b['title'], tile=i):
                    self.assertGreaterEqual(sum(n >= 0 for n in exits), 2)
                for d, n in enumerate(exits):
                    if n != -1:
                        self.assertEqual(b['exits'][n][(d + 2) % 4], i)
                        self.assertEqual(n - i, DELTA[d][0] + DELTA[d][1] * WIDTH)


class OpponentTests(unittest.TestCase):
    def test_computer_can_break_a_standoff(self):
        from build import engine
        from pathlib import Path
        import subprocess
        import json
        code = engine() + '\n' + Path('tests/duel.cjs').read_text(encoding='utf8')
        result = subprocess.run(['node'], input=code, text=True, capture_output=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        scenarios = json.loads(result.stdout)
        for duel in scenarios:
            if duel['style'] == 'park':
                blue, red = duel['score']
                self.assertGreater(red, blue)
