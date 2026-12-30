"""Compile mirror-symmetric boards, valid moves, power rails and CPU traversal graphs."""
WIDTH, HEIGHT = 9, 7
STEP_MS = 200
BEATS = 100
PULSE = 5
# O normal lamp, * double lamp, # insulator. Vertical edge rails belong to each side.
BOARDS = (
    ('Switchyard', (
        '.........',
        '....O....',
        '....#....',
        '..O.*.O..',
        '....#....',
        '....O....',
        '.........',
    )),
    ('High Line', (
        '.........',
        '....*....',
        '..#...#..',
        '..O.O.O..',
        '...#.#...',
        '....O....',
        '.........',
    )),
    ('The Pit', (
        '.........',
        '....O....',
        '...#.#...',
        '..O.O.O..',
        '...###...',
        '....*....',
        '.........',
    )),
)
DELTA = ((0, -1), (1, 0), (0, 1), (-1, 0))


def compile_board(title, design):
    assert len(design) == HEIGHT and all(len(line) == WIDTH for line in design)
    flat = ''.join(design)
    cells = [i for i, value in enumerate(flat) if value != '#']
    exits = []
    for i in range(len(flat)):
        col = i % WIDTH
        steps = []
        for x, y in DELTA:
            nxt = i + x + y * WIDTH
            valid = i in cells and 0 <= col + x < WIDTH and nxt in cells
            steps.append(nxt if valid else -1)
        exits.append(steps)
    rails = [[i for i in cells if i % WIDTH == edge] for edge in (0, WIDTH - 1)]
    lamps = [i for i in cells if flat[i] in '*O']
    return dict(title=title, cells=cells, exits=exits, rails=rails,
                lamps=lamps, crown=flat.index('*'), spawn=[rail[HEIGHT // 2] for rail in rails])


def pack():
    return dict(width=WIDTH, height=HEIGHT, step=STEP_MS, beats=BEATS, pulse=PULSE,
                boards=[compile_board(*item) for item in BOARDS])
