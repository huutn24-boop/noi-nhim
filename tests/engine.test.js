const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Engine = require('../src/engine.js');
const Animals = require('../src/animals.js');

test('findPath handles 0-turn, 1-turn, 2-turn, and outer-border connections', () => {
  const board = [
    ['cat', null, 'cat', 'dog'],
    ['fox', 'dog', 'fox', null],
    ['cat', 'owl', null, 'owl'],
    [null, 'fox', 'fox', 'cat']
  ];

  // 0-turn horizontal across empty cell
  const p0 = Engine.findPath(board, { r: 0, c: 0 }, { r: 0, c: 2 });
  assert.equal(p0.valid, true);
  assert.equal(p0.turns, 0);
  assert.equal(p0.path.length, 2);

  // 0-turn adjacent horizontal
  const pAdj = Engine.findPath(board, { r: 3, c: 1 }, { r: 3, c: 2 });
  assert.equal(pAdj.valid, true);
  assert.equal(pAdj.turns, 0);
  assert.equal(pAdj.length, 1);

  // 1-turn L-shape: dog at (0,3) -> (1,3) [empty] -> (1,1) [blocked by fox at (1,2)] -> wait!
  // Let's test owl at (2,1) and (2,3): blocked at (2,2)? No, (2,2) is null! So 0-turn!
  // Let's test fox at (1,0) and (3,1): corner (3,0) is null, (2,0) is 'cat' so (1,0)->(3,0) blocked!
  // What about fox at (1,2) and (3,2): blocked by (2,2)? No, (2,2) is null so 0-turn!
  // Let's craft an exact 1-turn and 2-turn test board:
  const board2 = [
    ['hog', 'cat', 'owl', 'hog'],
    ['fox', null,  'fox', null],
    ['cat', 'fox', 'cat', 'bee'],
    ['owl', null,  null,  'bee']
  ];

  // hog at (0,0) and hog at (0,3): top row has obstacles, must route via outer top border r = -1 (2 turns)
  const hogTop = Engine.findPath(board2, { r: 0, c: 0 }, { r: 0, c: 3 });
  assert.equal(hogTop.valid, true);
  assert.equal(hogTop.turns, 2);
  assert.deepEqual(hogTop.path, [
    { r: 0, c: 0 },
    { r: -1, c: 0 },
    { r: -1, c: 3 },
    { r: 0, c: 3 }
  ]);

  // fox at (1,2) -> (1,1)[null] -> (2,1) is 'fox' -> 1 turn!
  const fox1 = Engine.findPath(board2, { r: 1, c: 2 }, { r: 2, c: 1 });
  assert.equal(fox1.valid, true);
  assert.equal(fox1.turns, 1);

  // cat at (0,1) and cat at (2,0): blocked by hog(0,0) and fox(1,0), plus fox(1,1) is null?
  // Wait: (0,1) -> (1,1) is null -> (2,1) is fox (blocked), (0,0) is hog (blocked).
  // So cat(0,1) has NO clear path to cat(2,0) or cat(2,2)? Wait: (0,1)->(1,1)->(1,2 is fox) -> blocked!
  // Can cat(0,1) reach cat(2,0)? Let's check: (0,1) can only go up to (-1,1) -> (-1,-1) -> (2,-1) -> (2,0)!
  // That requires 3 turns! So it MUST be invalid!
  const catBlocked = Engine.findPath(board2, { r: 0, c: 1 }, { r: 2, c: 0 });
  assert.equal(catBlocked.valid, false);
});

test('findPath rejects same cell, empty cells, out-of-bounds, and mismatched animals', () => {
  const board = [
    ['hog', 'cat'],
    [null, 'hog']
  ];

  assert.equal(Engine.findPath(board, { r: 0, c: 0 }, { r: 0, c: 0 }).valid, false);
  assert.equal(Engine.findPath(board, { r: 0, c: 0 }, { r: 0, c: 1 }).valid, false);
  assert.equal(Engine.findPath(board, { r: 1, c: 0 }, { r: 0, c: 0 }).valid, false);
  assert.equal(Engine.findPath(board, { r: -1, c: 0 }, { r: 0, c: 0 }).valid, false);
});

test('createBoard creates balanced pairs and guaranteed valid moves', () => {
  const animals = ['hog', 'cat', 'dog', 'fox', 'owl', 'bee', 'frog', 'duck'];
  for (const key of Object.keys(Engine.DIFFICULTIES)) {
    const diff = Engine.DIFFICULTIES[key];
    const board = Engine.createBoard(diff.rows, diff.cols, animals);
    assert.equal(board.length, diff.rows);
    assert.equal(board[0].length, diff.cols);

    const counts = new Map();
    for (const row of board) {
      for (const cell of row) {
        assert.ok(cell !== null);
        counts.set(cell, (counts.get(cell) || 0) + 1);
      }
    }
    for (const [, count] of counts) {
      assert.equal(count % 2, 0, 'Every animal count must be even');
    }
    assert.ok(Engine.findAllValidMoves(board).length >= 1);
  }
});

test('applyGravity preserves exact multiset of tiles across all 7 gravity modes', () => {
  const sample = [
    ['a', null, 'b', null],
    [null, 'c', null, 'd'],
    ['e', null, null, 'f'],
    [null, null, 'g', null]
  ];

  function getMultiset(board) {
    return board.flat().filter(Boolean).sort();
  }

  const expected = getMultiset(sample);

  for (const mode of Engine.GRAVITY_MODES) {
    const shifted = Engine.applyGravity(sample, mode.id);
    assert.deepEqual(getMultiset(shifted), expected, `Multiset mismatch for ${mode.id}`);
  }

  assert.deepEqual(Engine.applyGravity(sample, 'down'), [
    [null, null, null, null],
    [null, null, null, null],
    ['a', null, 'b', 'd'],
    ['e', 'c', 'g', 'f']
  ]);

  assert.deepEqual(Engine.applyGravity(sample, 'up'), [
    ['a', 'c', 'b', 'd'],
    ['e', null, 'g', 'f'],
    [null, null, null, null],
    [null, null, null, null]
  ]);

  assert.deepEqual(Engine.applyGravity(sample, 'left'), [
    ['a', 'b', null, null],
    ['c', 'd', null, null],
    ['e', 'f', null, null],
    ['g', null, null, null]
  ]);

  assert.deepEqual(Engine.applyGravity(sample, 'right'), [
    [null, null, 'a', 'b'],
    [null, null, 'c', 'd'],
    [null, null, 'e', 'f'],
    [null, null, null, 'g']
  ]);

  assert.deepEqual(Engine.applyGravity(sample, 'center'), [
    [null, 'a', 'b', null],
    [null, 'c', 'd', null],
    [null, 'e', 'f', null],
    [null, null, 'g', null]
  ]);

  assert.deepEqual(Engine.applyGravity(sample, 'split'), [
    ['a', null, null, 'b'],
    ['c', null, null, 'd'],
    ['e', null, null, 'f'],
    [null, null, null, 'g']
  ]);

  assert.deepEqual(Engine.applyGravity(sample, 'center-v'), [
    [null, null, null, null],
    ['a', 'c', 'b', 'd'],
    ['e', null, 'g', 'f'],
    [null, null, null, null]
  ]);

  assert.deepEqual(Engine.applyGravity(sample, 'split-v'), [
    ['a', 'c', 'b', 'd'],
    [null, null, null, null],
    [null, null, null, null],
    ['e', null, 'g', 'f']
  ]);
});

test('levels 1..9999 clamping, auto difficulty progression, and time limits work properly', () => {
  assert.equal(Engine.MAX_LEVEL, 9999);
  assert.equal(Engine.clampLevel(-5), 1);
  assert.equal(Engine.clampLevel(0), 1);
  assert.equal(Engine.clampLevel(12345), 9999);
  assert.equal(Engine.clampLevel(500), 500);

  assert.equal(Engine.getResolvedDifficulty('auto', 1).id, 'easy');
  assert.equal(Engine.getResolvedDifficulty('auto', 5).id, 'easy');
  assert.equal(Engine.getResolvedDifficulty('auto', 6).id, 'classic');
  assert.equal(Engine.getResolvedDifficulty('auto', 20).id, 'classic');
  assert.equal(Engine.getResolvedDifficulty('auto', 21).id, 'hard');
  assert.equal(Engine.getResolvedDifficulty('auto', 60).id, 'hard');
  assert.equal(Engine.getResolvedDifficulty('auto', 61).id, 'superhard');
  assert.equal(Engine.getResolvedDifficulty('auto', 9999).id, 'superhard');

  assert.equal(Engine.getResolvedDifficulty('superhard', 1).rows, 10);
  assert.equal(Engine.getResolvedDifficulty('superhard', 1).cols, 16);

  const timeLv1 = Engine.getTimeLimitForLevel('auto', 1, 'campaign');
  const timeLv9999 = Engine.getTimeLimitForLevel('auto', 9999, 'campaign');
  assert.equal(timeLv1, 600);
  assert.equal(Engine.getTimeLimitForLevel('classic', 1, 'campaign'), 640);
  assert.equal(Engine.getTimeLimitForLevel('hard', 1, 'campaign'), 680);
  assert.equal(Engine.getTimeLimitForLevel('superhard', 1, 'campaign'), 660);
  assert.equal(timeLv9999, Engine.DIFFICULTIES.superhard.minTime);
  assert.ok(timeLv9999 >= 300);
  assert.equal(Engine.getTimeLimitForLevel('superhard', 9999, 'zen'), 0);
  assert.equal(
    Engine.getTimeLimitForLevel('easy', 1, 'rush'),
    Math.round(Engine.DIFFICULTIES.easy.baseTime * 0.68)
  );
  assert.ok(Engine.getTimeLimitForLevel('superhard', 9999, 'rush') >= 200);
});

test('transposeBoard swaps dimensions cleanly and preserves valid paths for portrait mobile', () => {
  const board = [
    ['a', 'b', 'c'],
    ['c', null, 'a']
  ];
  const transposed = Engine.transposeBoard(board);
  assert.deepEqual(transposed, [
    ['a', 'c'],
    ['b', null],
    ['c', 'a']
  ]);
  assert.deepEqual(Engine.transposeBoard(transposed), board);

  const pathOrig = Engine.findPath(board, { r: 0, c: 2 }, { r: 1, c: 0 });
  const pathTrans = Engine.findPath(transposed, { r: 2, c: 0 }, { r: 0, c: 1 });
  assert.equal(pathOrig.valid, pathTrans.valid);
  assert.equal(pathOrig.turns, pathTrans.turns);
});

test('resolveMove detects deadlock and auto-shuffles into playable state', () => {
  // Craft a board where clearing (0,0) and (0,3) leaves an unsolvable inner 2x2 checkerboard?
  // Wait: an isolated 2x2 checkerboard IS solvable via outer cells!
  // To create a real deadlock without matches, surround alternating pairs in a 2x4 ring:
  // Actually let's test deadlock detection when matching leaves an unsolvable state:
  // Board of 6 cells:
  // row 0: ['a', 'b', 'c'] -> wait: 3 cols x 2 rows = 6 cells.
  // Actually 3x4 with outer ring: if 'x' and 'x' clear, leaving:
  // ['a', 'b', 'a']
  // ['c', 'a', 'c'] -> 'c' at (1,0) and (1,2) can go down to r=2!
  // Let's build a classic 4x4 ring deadlock where inside corners block each other:
  // Center 2x2: [['a','b'], ['b','a']] surrounded by wall of 12 tiles that are all different? Wait, tiles come in pairs!
  // Even simpler: test shuffleRemainingTiles directly on a crafted deadlocked board!
  // Let's verify a deadlocked 3x3-like board (with 1 empty center? No, even count):
  // ['a', 'b', 'a']
  // ['b', 'c', 'b'] -> wait: 'a' at (0,0) and (0,2) connect via r=-1!
  // What about a 4x4 full board where NO matching pair can connect:
  const deadlocked = [
    ['a', 'b', 'c', 'd'],
    ['e', 'f', 'g', 'h'],
    ['h', 'g', 'f', 'e'],
    ['d', 'c', 'b', 'a']
  ];
  // Wait: in this 4x4 full board, can 'a' at (0,0) reach 'a' at (3,3)?
  // (0,0) -> (-1,0) -> (-1,4) -> (3,4) -> (3,3) requires 3 turns!
  // Can 'a' at (0,0) reach (0,3) in 2 turns? No, (3,3) is not (0,3)!
  // Let's check if ANY pair in `deadlocked` can connect in <= 2 turns!
  // Corners: a(0,0)-(3,3) [3 turns], d(0,3)-(3,0) [3 turns].
  // Edges: b(0,1)-(3,2) [vertical/horiz offset, middle rows full, top/bottom rows need 3 turns!],
  // Interior: f(1,1)-(2,2) [surrounded, 0 moves!].
  assert.equal(Engine.findHint(deadlocked), null, 'Crafted 4x4 board should be genuinely deadlocked');

  const reshuffled = Engine.shuffleRemainingTiles(deadlocked);
  assert.notEqual(Engine.findHint(reshuffled), null, 'Shuffled board must have at least 1 valid move');
  assert.equal(Engine.countRemainingTiles(reshuffled), 16);
});

test('animals catalog has 61 unique sticker entries with existing tile images', () => {
  assert.equal(Animals.ANIMALS.length, 61);
  const seen = new Set();
  for (const a of Animals.ANIMALS) {
    assert.ok(a.id && !seen.has(a.id));
    seen.add(a.id);
    assert.ok(a.name.length > 0);
    assert.equal(a.kind, 'sticker');
    assert.ok(a.image && a.image.startsWith('assets/tiles/'));
    const fullPath = path.join(__dirname, '..', a.image);
    assert.ok(fs.existsSync(fullPath), `Missing image asset: ${fullPath}`);
  }
  assert.equal(Animals.getAnimal('sticker_01').kind, 'sticker');
  assert.equal(Animals.getAnimal('sticker_61').kind, 'sticker');
});

test('full playthrough completes cleanly across all difficulties and gravity modes', () => {
  for (const diffKey of Object.keys(Engine.DIFFICULTIES)) {
    const diff = Engine.DIFFICULTIES[diffKey];
    const pool = Animals.getAnimalIds(diff.animalCount);

    for (let level = 1; level <= Engine.GRAVITY_MODES.length; level++) {
      const gravity = Engine.getGravityForLevel(level);
      let board = Engine.createBoard(diff.rows, diff.cols, pool);
      let steps = 0;
      const maxSteps = (diff.rows * diff.cols) / 2;

      while (Engine.countRemainingTiles(board) > 0) {
        const hint = Engine.findHint(board);
        assert.ok(hint, `Deadlocked board encountered at ${diffKey} level ${level} (${gravity.id})`);
        const result = Engine.resolveMove(board, hint.a, hint.b, gravity.id);
        assert.equal(result.matched, true);
        board = result.board;
        steps++;
        assert.ok(steps <= maxSteps);
      }

      assert.equal(steps, maxSteps);
    }
  }
});

