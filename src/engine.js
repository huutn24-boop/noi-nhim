(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NoiThuEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_LEVEL = 9999;

  var DIFFICULTIES = {
    easy: {
      id: 'easy',
      label: 'Dễ',
      subtitle: '6 × 8 ô • 10 loại ảnh',
      rows: 6,
      cols: 8,
      animalCount: 10,
      baseTime: 180,
      minTime: 85,
      initialHints: 6,
      initialShuffles: 4,
      scoreMultiplier: 1
    },
    classic: {
      id: 'classic',
      label: 'Vừa',
      subtitle: '8 × 12 ô • 12 loại ảnh',
      rows: 8,
      cols: 12,
      animalCount: 12,
      baseTime: 280,
      minTime: 140,
      initialHints: 5,
      initialShuffles: 3,
      scoreMultiplier: 1.2
    },
    hard: {
      id: 'hard',
      label: 'Khó',
      subtitle: '8 × 16 ô • 14 loại ảnh',
      rows: 8,
      cols: 16,
      animalCount: 14,
      baseTime: 360,
      minTime: 175,
      initialHints: 4,
      initialShuffles: 3,
      scoreMultiplier: 1.5
    },
    superhard: {
      id: 'superhard',
      label: 'Siêu khó',
      subtitle: '10 × 16 ô • 14 loại ảnh',
      rows: 10,
      cols: 16,
      animalCount: 14,
      baseTime: 340,
      minTime: 175,
      initialHints: 3,
      initialShuffles: 2,
      scoreMultiplier: 2
    }
  };

  var GRAVITY_MODES = [
    { id: 'static', label: 'Giữ nguyên', icon: '•', description: 'Các ô giữ nguyên vị trí sau khi nối.' },
    { id: 'down', label: 'Dồn xuống', icon: '↓', description: 'Các ô phía trên rơi xuống lấp chỗ trống.' },
    { id: 'up', label: 'Dồn lên', icon: '↑', description: 'Các ô phía dưới dồn lên trên.' },
    { id: 'left', label: 'Dồn trái', icon: '←', description: 'Các ô trượt sang trái lấp chỗ trống.' },
    { id: 'right', label: 'Dồn phải', icon: '→', description: 'Các ô trượt sang phải lấp chỗ trống.' },
    { id: 'center', label: 'Tụ giữa ngang', icon: '→←', description: 'Hai nửa trái/phải dồn vào trục giữa.' },
    { id: 'split', label: 'Tách biên ngang', icon: '←→', description: 'Hai nửa trái/phải tách về hai phía biên.' },
    { id: 'center-v', label: 'Tụ giữa dọc', icon: '↓↑', description: 'Hai nửa trên/dưới dồn vào hàng giữa.' },
    { id: 'split-v', label: 'Tách biên dọc', icon: '↑↓', description: 'Hai nửa trên/dưới tách về hai mép trên dưới.' }
  ];

  var GAME_MODES = {
    campaign: { id: 'campaign', label: 'Vượt màn (1–9999)', description: 'Leo tháp từ màn 1 đến 9999 với luật dịch chuyển thay đổi liên tục.' },
    zen: { id: 'zen', label: 'Thư giãn', description: 'Không giới hạn thời gian, thoải mái tìm cặp.' },
    rush: { id: 'rush', label: 'Tốc độ', description: 'Thời gian gắt hơn, ăn điểm thưởng cao theo chuỗi combo.' }
  };

  function clampLevel(level) {
    var num = Math.floor(Number(level) || 1);
    if (num < 1) return 1;
    if (num > MAX_LEVEL) return MAX_LEVEL;
    return num;
  }

  function getResolvedDifficulty(difficultyId, level) {
    if (difficultyId && DIFFICULTIES[difficultyId]) {
      return DIFFICULTIES[difficultyId];
    }
    var safeLevel = clampLevel(level);
    if (safeLevel <= 5) return DIFFICULTIES.easy;
    if (safeLevel <= 20) return DIFFICULTIES.classic;
    if (safeLevel <= 60) return DIFFICULTIES.hard;
    return DIFFICULTIES.superhard;
  }

  function getGravityForLevel(level) {
    var safeLevel = clampLevel(level);
    var index = (safeLevel - 1) % GRAVITY_MODES.length;
    return GRAVITY_MODES[index];
  }

  function getTimeLimitForLevel(difficultyId, level, gameMode) {
    if (gameMode === 'zen') return 0;
    var safeLevel = clampLevel(level);
    var diff = getResolvedDifficulty(difficultyId, safeLevel);
    var decayFactor = Math.exp(-(safeLevel - 1) / 45);
    var base = Math.round(diff.minTime + (diff.baseTime - diff.minTime) * decayFactor);
    if (gameMode === 'rush') {
      return Math.max(45, Math.round(base * 0.68));
    }
    return base;
  }

  function cloneBoard(board) {
    return board.map(function (row) {
      return row.slice();
    });
  }

  function transposeBoard(board) {
    if (!board || !board.length) return [];
    var rows = board.length;
    var cols = board[0].length;
    var out = Array.from({ length: cols }, function () {
      return new Array(rows).fill(null);
    });
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        out[c][r] = board[r][c];
      }
    }
    return out;
  }

  function countRemainingTiles(board) {
    var count = 0;
    for (var r = 0; r < board.length; r++) {
      for (var c = 0; c < board[r].length; c++) {
        if (board[r][c] !== null) count++;
      }
    }
    return count;
  }

  function shuffleArray(arr, rng) {
    var randomFn = typeof rng === 'function' ? rng : Math.random;
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(randomFn() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  /**
   * Finds a valid orthogonal connection path with at most 2 turns (<= 3 segments)
   * on a board surrounded by a 1-cell empty outer margin.
   * Returned path coordinates are in playable-relative space (outer border uses -1 or rows/cols).
   */
  function findPath(board, a, b) {
    if (!board || !board.length || !a || !b) {
      return { valid: false, turns: -1, length: Infinity, path: [] };
    }

    var rows = board.length;
    var cols = board[0].length;
    var r1 = a.r;
    var c1 = a.c;
    var r2 = b.r;
    var c2 = b.c;

    if (
      r1 < 0 || r1 >= rows || c1 < 0 || c1 >= cols ||
      r2 < 0 || r2 >= rows || c2 < 0 || c2 >= cols
    ) {
      return { valid: false, turns: -1, length: Infinity, path: [] };
    }

    if (r1 === r2 && c1 === c2) {
      return { valid: false, turns: -1, length: Infinity, path: [] };
    }

    var typeA = board[r1][c1];
    var typeB = board[r2][c2];
    if (typeA === null || typeA === undefined || typeA !== typeB) {
      return { valid: false, turns: -1, length: Infinity, path: [] };
    }

    var pRows = rows + 2;
    var pCols = cols + 2;
    var pr1 = r1 + 1;
    var pc1 = c1 + 1;
    var pr2 = r2 + 1;
    var pc2 = c2 + 1;

    function isEmptyPadded(pr, pc) {
      if (pr < 0 || pr >= pRows || pc < 0 || pc >= pCols) return false;
      if (pr === 0 || pr === pRows - 1 || pc === 0 || pc === pCols - 1) return true;
      return board[pr - 1][pc - 1] === null;
    }

    function isLineClearPadded(sr, sc, er, ec) {
      if (sr === er) {
        var minC = Math.min(sc, ec);
        var maxC = Math.max(sc, ec);
        for (var c = minC + 1; c < maxC; c++) {
          if (!isEmptyPadded(sr, c)) return false;
        }
        return true;
      }
      if (sc === ec) {
        var minR = Math.min(sr, er);
        var maxR = Math.max(sr, er);
        for (var r = minR + 1; r < maxR; r++) {
          if (!isEmptyPadded(r, sc)) return false;
        }
        return true;
      }
      return false;
    }

    function toPlayable(pr, pc) {
      return { r: pr - 1, c: pc - 1 };
    }

    // 0 turns (straight line)
    if ((pr1 === pr2 || pc1 === pc2) && isLineClearPadded(pr1, pc1, pr2, pc2)) {
      return {
        valid: true,
        turns: 0,
        length: Math.abs(pr1 - pr2) + Math.abs(pc1 - pc2),
        path: [toPlayable(pr1, pc1), toPlayable(pr2, pc2)]
      };
    }

    // 1 turn (L-shape)
    var corners1 = [
      { pr: pr1, pc: pc2 },
      { pr: pr2, pc: pc1 }
    ];
    for (var i = 0; i < corners1.length; i++) {
      var corner = corners1[i];
      if (
        isEmptyPadded(corner.pr, corner.pc) &&
        isLineClearPadded(pr1, pc1, corner.pr, corner.pc) &&
        isLineClearPadded(corner.pr, corner.pc, pr2, pc2)
      ) {
        return {
          valid: true,
          turns: 1,
          length: Math.abs(pr1 - pr2) + Math.abs(pc1 - pc2),
          path: [toPlayable(pr1, pc1), toPlayable(corner.pr, corner.pc), toPlayable(pr2, pc2)]
        };
      }
    }

    // 2 turns (H-V-H or V-H-V), choose shortest Manhattan path
    var best = null;

    if (pr1 !== pr2) {
      for (var col = 0; col < pCols; col++) {
        if (col === pc1 || col === pc2) continue;
        if (
          isEmptyPadded(pr1, col) &&
          isEmptyPadded(pr2, col) &&
          isLineClearPadded(pr1, pc1, pr1, col) &&
          isLineClearPadded(pr1, col, pr2, col) &&
          isLineClearPadded(pr2, col, pr2, pc2)
        ) {
          var lenH = Math.abs(pc1 - col) + Math.abs(pr1 - pr2) + Math.abs(pc2 - col);
          if (!best || lenH < best.length) {
            best = {
              valid: true,
              turns: 2,
              length: lenH,
              path: [
                toPlayable(pr1, pc1),
                toPlayable(pr1, col),
                toPlayable(pr2, col),
                toPlayable(pr2, pc2)
              ]
            };
          }
        }
      }
    }

    if (pc1 !== pc2) {
      for (var row = 0; row < pRows; row++) {
        if (row === pr1 || row === pr2) continue;
        if (
          isEmptyPadded(row, pc1) &&
          isEmptyPadded(row, pc2) &&
          isLineClearPadded(pr1, pc1, row, pc1) &&
          isLineClearPadded(row, pc1, row, pc2) &&
          isLineClearPadded(row, pc2, pr2, pc2)
        ) {
          var lenV = Math.abs(pr1 - row) + Math.abs(pc1 - pc2) + Math.abs(pr2 - row);
          if (!best || lenV < best.length) {
            best = {
              valid: true,
              turns: 2,
              length: lenV,
              path: [
                toPlayable(pr1, pc1),
                toPlayable(row, pc1),
                toPlayable(row, pc2),
                toPlayable(pr2, pc2)
              ]
            };
          }
        }
      }
    }

    if (best) return best;
    return { valid: false, turns: -1, length: Infinity, path: [] };
  }

  function findAllValidMoves(board) {
    if (!board || !board.length) return [];
    var rows = board.length;
    var cols = board[0].length;
    var buckets = Object.create(null);

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var val = board[r][c];
        if (val !== null && val !== undefined) {
          if (!buckets[val]) buckets[val] = [];
          buckets[val].push({ r: r, c: c });
        }
      }
    }

    var moves = [];
    var keys = Object.keys(buckets);
    for (var k = 0; k < keys.length; k++) {
      var list = buckets[keys[k]];
      for (var i = 0; i < list.length; i++) {
        for (var j = i + 1; j < list.length; j++) {
          var res = findPath(board, list[i], list[j]);
          if (res.valid) {
            moves.push({
              a: list[i],
              b: list[j],
              turns: res.turns,
              length: res.length,
              path: res.path
            });
          }
        }
      }
    }
    return moves;
  }

  function findHint(board) {
    var moves = findAllValidMoves(board);
    if (!moves.length) return null;
    moves.sort(function (m1, m2) {
      if (m1.turns !== m2.turns) return m1.turns - m2.turns;
      return m1.length - m2.length;
    });
    return moves[0];
  }

  function compactSegment(items, length, alignEnd) {
    var out = new Array(length).fill(null);
    var offset = alignEnd ? length - items.length : 0;
    for (var i = 0; i < items.length; i++) {
      out[offset + i] = items[i];
    }
    return out;
  }

  function compactLine(line, alignMode) {
    var len = line.length;
    if (alignMode === 'start' || alignMode === 'end') {
      var items = line.filter(function (v) { return v !== null; });
      return compactSegment(items, len, alignMode === 'end');
    }
    var mid = Math.floor(len / 2);
    var first = [];
    var second = [];
    for (var i = 0; i < mid; i++) {
      if (line[i] !== null) first.push(line[i]);
    }
    for (var j = mid; j < len; j++) {
      if (line[j] !== null) second.push(line[j]);
    }
    var isCenter = alignMode === 'center';
    return compactSegment(first, mid, isCenter).concat(
      compactSegment(second, len - mid, !isCenter)
    );
  }

  function applyGravity(board, gravityMode) {
    var rows = board.length;
    if (!rows) return [];
    var cols = board[0].length;
    var next = cloneBoard(board);
    var mode = gravityMode || 'static';

    if (mode === 'static') {
      return next;
    }

    var rowModes = { left: 'start', right: 'end', center: 'center', split: 'split' };
    var colModes = { up: 'start', down: 'end', 'center-v': 'center', 'split-v': 'split' };

    if (rowModes[mode]) {
      for (var r = 0; r < rows; r++) {
        next[r] = compactLine(next[r], rowModes[mode]);
      }
      return next;
    }

    if (colModes[mode]) {
      for (var c = 0; c < cols; c++) {
        var colArr = [];
        for (var r2 = 0; r2 < rows; r2++) {
          colArr.push(next[r2][c]);
        }
        var shiftedCol = compactLine(colArr, colModes[mode]);
        for (var r3 = 0; r3 < rows; r3++) {
          next[r3][c] = shiftedCol[r3];
        }
      }
      return next;
    }

    return next;
  }

  function shuffleRemainingTiles(board, rng) {
    var rows = board.length;
    if (!rows) return [];
    var cols = board[0].length;
    var positions = [];
    var tiles = [];

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (board[r][c] !== null) {
          positions.push({ r: r, c: c });
          tiles.push(board[r][c]);
        }
      }
    }

    if (positions.length <= 1) return cloneBoard(board);

    var candidate = cloneBoard(board);
    for (var attempt = 0; attempt < 40; attempt++) {
      var shuffled = shuffleArray(tiles, rng);
      for (var i = 0; i < positions.length; i++) {
        candidate[positions[i].r][positions[i].c] = shuffled[i];
      }
      if (findHint(candidate) !== null) {
        return candidate;
      }
    }

    // Deterministic safety guarantee: ensure at least one pair is placed in connectable cells
    var byType = Object.create(null);
    for (var p = 0; p < positions.length; p++) {
      var t = candidate[positions[p].r][positions[p].c];
      if (!byType[t]) byType[t] = [];
      byType[t].push(positions[p]);
    }
    var typeKeys = Object.keys(byType);
    for (var tk = 0; tk < typeKeys.length; tk++) {
      if (byType[typeKeys[tk]].length >= 2) {
        var targetType = typeKeys[tk];
        for (var idxA = 0; idxA < positions.length; idxA++) {
          for (var idxB = idxA + 1; idxB < positions.length; idxB++) {
            var posA = positions[idxA];
            var posB = positions[idxB];
            var testBoard = cloneBoard(candidate);
            var secondSrc = byType[targetType][1];
            var firstSrc = byType[targetType][0];
            // Put targetType at posA and posB via swaps
            var tmp1 = testBoard[posA.r][posA.c];
            testBoard[posA.r][posA.c] = testBoard[firstSrc.r][firstSrc.c];
            testBoard[firstSrc.r][firstSrc.c] = tmp1;

            // Find where second copy currently is
            var secondPos = null;
            for (var scan = 0; scan < positions.length; scan++) {
              var sp = positions[scan];
              if ((sp.r !== posA.r || sp.c !== posA.c) && testBoard[sp.r][sp.c] === targetType) {
                secondPos = sp;
                break;
              }
            }
            if (secondPos) {
              var tmp2 = testBoard[posB.r][posB.c];
              testBoard[posB.r][posB.c] = testBoard[secondPos.r][secondPos.c];
              testBoard[secondPos.r][secondPos.c] = tmp2;
            }
            if (findPath(testBoard, posA, posB).valid) {
              return testBoard;
            }
          }
        }
      }
    }

    return candidate;
  }

  function createBoard(rows, cols, animalIds, rng) {
    var totalCells = rows * cols;
    if (totalCells <= 0 || totalCells % 2 !== 0) {
      throw new Error('Board must have a positive even number of cells.');
    }
    if (!Array.isArray(animalIds) || animalIds.length === 0) {
      throw new Error('animalIds must be a non-empty array.');
    }

    var pairCount = totalCells / 2;
    var pool = shuffleArray(animalIds, rng);
    var deck = [];
    for (var i = 0; i < pairCount; i++) {
      var animal = pool[i % pool.length];
      deck.push(animal, animal);
    }

    var board = Array.from({ length: rows }, function () {
      return new Array(cols).fill(null);
    });

    for (var attempt = 0; attempt < 30; attempt++) {
      var shuffledDeck = shuffleArray(deck, rng);
      var idx = 0;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          board[r][c] = shuffledDeck[idx++];
        }
      }
      if (findAllValidMoves(board).length >= 2) {
        return board;
      }
    }

    return shuffleRemainingTiles(board, rng);
  }

  function resolveMove(board, a, b, gravityMode) {
    var pathResult = findPath(board, a, b);
    if (!pathResult.valid) {
      return {
        matched: false,
        pathResult: pathResult,
        board: board,
        shiftedBoard: board,
        remaining: countRemainingTiles(board),
        deadlock: false,
        autoShuffled: false
      };
    }

    var afterClear = cloneBoard(board);
    afterClear[a.r][a.c] = null;
    afterClear[b.r][b.c] = null;

    var shifted = applyGravity(afterClear, gravityMode);
    var remaining = countRemainingTiles(shifted);
    var deadlock = false;
    var finalBoard = shifted;
    var autoShuffled = false;

    if (remaining > 0 && findHint(shifted) === null) {
      deadlock = true;
      finalBoard = shuffleRemainingTiles(shifted);
      autoShuffled = true;
    }

    return {
      matched: true,
      pathResult: pathResult,
      clearedBoard: afterClear,
      shiftedBoard: shifted,
      board: finalBoard,
      remaining: remaining,
      deadlock: deadlock,
      autoShuffled: autoShuffled
    };
  }

  return {
    MAX_LEVEL: MAX_LEVEL,
    DIFFICULTIES: DIFFICULTIES,
    GRAVITY_MODES: GRAVITY_MODES,
    GAME_MODES: GAME_MODES,
    clampLevel: clampLevel,
    getResolvedDifficulty: getResolvedDifficulty,
    getGravityForLevel: getGravityForLevel,
    getTimeLimitForLevel: getTimeLimitForLevel,
    cloneBoard: cloneBoard,
    transposeBoard: transposeBoard,
    countRemainingTiles: countRemainingTiles,
    findPath: findPath,
    findAllValidMoves: findAllValidMoves,
    findHint: findHint,
    applyGravity: applyGravity,
    shuffleRemainingTiles: shuffleRemainingTiles,
    createBoard: createBoard,
    resolveMove: resolveMove
  };
});
