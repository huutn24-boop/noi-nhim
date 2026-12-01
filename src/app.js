(function () {
  'use strict';

  var Engine = window.NoiThuEngine;
  var Animals = window.NoiThuAnimals;
  var AudioFX = window.NoiThuAudio;

  var STORAGE_KEY = 'noi-nhim-save-v2';
  var LEGACY_STORAGE_KEY = 'noi-nhim-save-v1';
  var COMBO_WINDOW_MS = 4500;
  var MATCH_ANIM_MS = 230;
  var VALID_DIFFS = { auto: true, easy: true, classic: true, hard: true, superhard: true };

  var els = {
    lobbyScreen: document.getElementById('lobbyScreen'),
    gameScreen: document.getElementById('gameScreen'),
    lobbyStickers: document.getElementById('lobbyStickers'),
    lobbyBestScore: document.getElementById('lobbyBestScore'),
    lobbyBestLevel: document.getElementById('lobbyBestLevel'),
    lobbyClearedCount: document.getElementById('lobbyClearedCount'),
    lobbyLevelInput: document.getElementById('lobbyLevelInput'),
    lobbyPreview: document.getElementById('lobbyPreview'),
    btnLobbyPlay: document.getElementById('btnLobbyPlay'),
    btnLobbyResume: document.getElementById('btnLobbyResume'),
    btnLobbyRules: document.getElementById('btnLobbyRules'),
    btnLobbySound: document.getElementById('btnLobbySound'),
    lobbySoundText: document.getElementById('lobbySoundText'),
    brandMascot: document.getElementById('brandMascot'),
    levelLabel: document.getElementById('levelLabel'),
    tierBadge: document.getElementById('tierBadge'),
    gravityIcon: document.getElementById('gravityIcon'),
    gravityLabel: document.getElementById('gravityLabel'),
    scoreVal: document.getElementById('scoreVal'),
    bestVal: document.getElementById('bestVal'),
    pairsVal: document.getElementById('pairsVal'),
    timerCard: document.getElementById('timerCard'),
    timerVal: document.getElementById('timerVal'),
    timerFill: document.getElementById('timerFill'),
    comboBadge: document.getElementById('comboBadge'),
    comboVal: document.getElementById('comboVal'),
    comboFill: document.getElementById('comboFill'),
    stageWrapper: document.getElementById('stageWrapper'),
    boardTray: document.getElementById('boardTray'),
    boardGrid: document.getElementById('boardGrid'),
    connectionSvg: document.getElementById('connectionSvg'),
    fxLayer: document.getElementById('fxLayer'),
    toastBanner: document.getElementById('toastBanner'),
    pauseCurtain: document.getElementById('pauseCurtain'),
    btnLobby: document.getElementById('btnLobby'),
    btnHint: document.getElementById('btnHint'),
    hintCount: document.getElementById('hintCount'),
    btnShuffle: document.getElementById('btnShuffle'),
    shuffleCount: document.getElementById('shuffleCount'),
    btnPause: document.getElementById('btnPause'),
    pauseBtnIco: document.getElementById('pauseBtnIco'),
    pauseBtnText: document.getElementById('pauseBtnText'),
    btnResume: document.getElementById('btnResume'),
    btnSound: document.getElementById('btnSound'),
    soundBtnIco: document.getElementById('soundBtnIco'),
    soundBtnText: document.getElementById('soundBtnText'),
    btnRestart: document.getElementById('btnRestart'),
    btnRules: document.getElementById('btnRules'),
    resultModal: document.getElementById('resultModal'),
    resultTitle: document.getElementById('resultTitle'),
    resultStars: document.getElementById('resultStars'),
    resultSubtitle: document.getElementById('resultSubtitle'),
    modalScore: document.getElementById('modalScore'),
    modalExtraLabel: document.getElementById('modalExtraLabel'),
    modalExtraVal: document.getElementById('modalExtraVal'),
    nextRuleNote: document.getElementById('nextRuleNote'),
    btnModalLobby: document.getElementById('btnModalLobby'),
    btnModalRestart: document.getElementById('btnModalRestart'),
    btnModalNext: document.getElementById('btnModalNext'),
    rulesModal: document.getElementById('rulesModal'),
    btnCloseRules: document.getElementById('btnCloseRules'),
    btnOkRules: document.getElementById('btnOkRules'),
    gravityLegend: document.getElementById('gravityLegend')
  };

  var save = loadSave();

  var state = {
    inLobby: true,
    difficulty: save.difficulty,
    mode: save.mode,
    selectedLobbyLevel: save.resumeLevel,
    level: save.resumeLevel,
    resolvedDiff: Engine.getResolvedDifficulty(save.difficulty, save.resumeLevel),
    score: 0,
    bestScore: save.bestScore,
    highestLevel: save.highestLevel,
    clearedCount: save.clearedCount,
    resumeLevel: save.resumeLevel,
    board: [],
    rows: 6,
    cols: 8,
    isTransposed: false,
    gravity: Engine.getGravityForLevel(1),
    hintsLeft: 6,
    shufflesLeft: 4,
    selected: null,
    hintPair: null,
    hintPath: null,
    combo: 0,
    comboExpiresAt: 0,
    timeLimit: 180,
    timeLeft: 180,
    timerRunning: false,
    paused: false,
    gameOver: false,
    levelCleared: false,
    isAnimating: false,
    animTimerId: null,
    hintTimerId: null,
    toastTimerId: null,
    shiftedCells: Object.create(null)
  };

  var tileButtons = [];

  function loadSave() {
    var fallback = {
      bestScore: 0,
      highestLevel: 1,
      clearedCount: 0,
      resumeLevel: 1,
      sound: true,
      difficulty: 'auto',
      mode: 'campaign'
    };
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacy) {
          var legacyParsed = JSON.parse(legacy);
          fallback.bestScore = Number(legacyParsed.bestScore) || 0;
          fallback.sound = legacyParsed.sound !== false;
        }
        return fallback;
      }
      var parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        highestLevel: Engine.clampLevel(parsed.highestLevel || 1),
        clearedCount: Math.max(0, Math.floor(Number(parsed.clearedCount) || 0)),
        resumeLevel: Engine.clampLevel(parsed.resumeLevel || 1),
        sound: parsed.sound !== false,
        difficulty: VALID_DIFFS[parsed.difficulty] ? parsed.difficulty : 'auto',
        mode: Engine.GAME_MODES[parsed.mode] ? parsed.mode : 'campaign'
      };
    } catch (_e) {
      return fallback;
    }
  }

  function persistSave() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          bestScore: state.bestScore,
          highestLevel: state.highestLevel,
          clearedCount: state.clearedCount,
          resumeLevel: state.resumeLevel,
          sound: AudioFX.isEnabled(),
          difficulty: state.difficulty,
          mode: state.mode
        })
      );
    } catch (_e) {
      // Ignore storage errors in restricted environments
    }
  }

  function formatTime(sec) {
    var s = Math.max(0, Math.floor(sec));
    var mins = Math.floor(s / 60);
    var secs = s % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString('vi-VN');
  }

  function initStaticUI() {
    var mascot = Animals.getAnimal('sticker_kiss') || Animals.ANIMALS[0];
    if (mascot && els.brandMascot) {
      els.brandMascot.innerHTML = '<img src="' + mascot.image + '" alt="" draggable="false" />';
    }

    if (els.lobbyStickers) {
      var showcaseIds = ['sticker_icecream', 'sticker_kiss', 'sticker_wink'];
      els.lobbyStickers.innerHTML = showcaseIds
        .map(function (id) {
          var item = Animals.getAnimal(id);
          if (!item) return '';
          return (
            '<div class="lobby-sticker-chip" style="--chip-bg:' + item.bg + '">' +
            '<img src="' + item.image + '" alt="" draggable="false" />' +
            '</div>'
          );
        })
        .join('');
    }

    if (els.gravityLegend) {
      els.gravityLegend.innerHTML = Engine.GRAVITY_MODES.map(function (g, idx) {
        return (
          '<div class="gravity-chip">' +
          '<span>' + g.icon + '</span>' +
          '<div>Màn ' + (idx + 1) + ': ' + g.label + '</div>' +
          '</div>'
        );
      }).join('');
    }

    AudioFX.setEnabled(save.sound);
    updateSoundButtons();
    syncLobbyUI();
  }

  function updateSoundButtons() {
    var on = AudioFX.isEnabled();
    if (els.soundBtnIco) els.soundBtnIco.textContent = on ? '🔊' : '🔇';
    els.soundBtnText.textContent = on ? 'Âm thanh' : 'Tắt tiếng';
    els.lobbySoundText.textContent = on ? '🔊 Âm thanh' : '🔇 Tắt tiếng';
  }

  function renderLobbyPreview(lvl) {
    var previewDiff = Engine.getResolvedDifficulty(state.difficulty, lvl);
    var previewGravity = Engine.getGravityForLevel(lvl);
    var previewTime = Engine.getTimeLimitForLevel(state.difficulty, lvl, state.mode);
    var timeText = state.mode === 'zen' ? 'Không giới hạn giờ' : 'Thời gian ' + formatTime(previewTime);

    els.lobbyPreview.innerHTML =
      '<span class="tier-badge badge-' + previewDiff.id + '">' + previewDiff.label + '</span>' +
      '<span><strong>Màn ' + formatNumber(lvl) + '</strong> (' + previewDiff.rows + '×' + previewDiff.cols + ' ô, ' + previewDiff.animalCount + ' ảnh)</span>' +
      '<span>• ' + previewGravity.icon + ' ' + previewGravity.label + '</span>' +
      '<span>• ' + timeText + '</span>';

    els.btnLobbyPlay.textContent = '▶ Vào chơi Màn ' + formatNumber(lvl);
  }

  function syncLobbyUI() {
    var lvl = Engine.clampLevel(state.selectedLobbyLevel);
    state.selectedLobbyLevel = lvl;
    els.lobbyLevelInput.value = String(lvl);

    els.lobbyBestScore.textContent = formatNumber(state.bestScore);
    els.lobbyBestLevel.textContent = formatNumber(state.highestLevel);
    els.lobbyClearedCount.textContent = formatNumber(state.clearedCount) + ' màn';

    document.querySelectorAll('[data-lobby-diff]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-lobby-diff') === state.difficulty);
    });

    document.querySelectorAll('[data-lobby-mode]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-lobby-mode') === state.mode);
    });

    document.querySelectorAll('[data-quick-level]').forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.getAttribute('data-quick-level')) === lvl);
    });

    renderLobbyPreview(lvl);

    if (state.resumeLevel > 1 && state.resumeLevel !== lvl) {
      els.btnLobbyResume.hidden = false;
      els.btnLobbyResume.textContent = 'Chơi tiếp Màn ' + formatNumber(state.resumeLevel);
    } else {
      els.btnLobbyResume.hidden = true;
    }
  }

  function showLobby() {
    clearTimersAndPaths();
    state.inLobby = true;
    state.timerRunning = false;
    state.paused = false;
    els.resultModal.hidden = true;
    els.pauseCurtain.hidden = true;
    els.gameScreen.hidden = true;
    els.lobbyScreen.hidden = false;
    state.selectedLobbyLevel = state.resumeLevel;
    syncLobbyUI();
  }

  function enterGame(targetLevel) {
    var chosenLevel = Engine.clampLevel(targetLevel);
    state.inLobby = false;
    els.lobbyScreen.hidden = true;
    els.gameScreen.hidden = false;
    startNewGame(chosenLevel, true);
  }

  function pickAnimalPool(animalCount, level) {
    var all = Animals.getAnimalIds();
    if (animalCount >= all.length) return all;
    var offset = (level - 1) % all.length;
    var rotated = all.slice(offset).concat(all.slice(0, offset));
    return rotated.slice(0, animalCount);
  }

  function showToast(msg) {
    if (state.toastTimerId) clearTimeout(state.toastTimerId);
    els.toastBanner.textContent = msg;
    els.toastBanner.classList.add('show');
    state.toastTimerId = setTimeout(function () {
      els.toastBanner.classList.remove('show');
    }, 2200);
  }

  function clearTimersAndPaths() {
    if (state.animTimerId) {
      clearTimeout(state.animTimerId);
      state.animTimerId = null;
    }
    if (state.hintTimerId) {
      clearTimeout(state.hintTimerId);
      state.hintTimerId = null;
    }
    state.isAnimating = false;
    state.hintPath = null;
    els.connectionSvg.innerHTML = '';
    els.fxLayer.innerHTML = '';
  }

  function isPortraitMobile() {
    return window.innerWidth <= 720 && window.innerHeight > window.innerWidth;
  }

  function swapPoint(pt) {
    return { r: pt.c, c: pt.r };
  }

  function syncOrientationTranspose() {
    if (state.inLobby || state.isAnimating || !state.board.length) return;
    var shouldTranspose = isPortraitMobile() && state.resolvedDiff.rows < state.resolvedDiff.cols;
    if (shouldTranspose === state.isTransposed) return;

    state.board = Engine.transposeBoard(state.board);
    state.rows = state.board.length;
    state.cols = state.board[0].length;
    state.isTransposed = shouldTranspose;

    if (state.selected) state.selected = swapPoint(state.selected);
    if (state.hintPair) {
      state.hintPair = [swapPoint(state.hintPair[0]), swapPoint(state.hintPair[1])];
    }
    if (state.hintPath) {
      state.hintPath = state.hintPath.map(swapPoint);
    }

    renderBoard(false);
  }

  function startNewGame(targetLevel, resetScore) {
    clearTimersAndPaths();
    els.resultModal.hidden = true;

    state.level = Engine.clampLevel(targetLevel || state.level);
    var diff = Engine.getResolvedDifficulty(state.difficulty, state.level);
    state.resolvedDiff = diff;

    if (resetScore) {
      state.score = 0;
      state.hintsLeft = diff.initialHints;
      state.shufflesLeft = diff.initialShuffles;
    }

    var portrait = isPortraitMobile() && diff.rows < diff.cols;
    state.isTransposed = portrait;
    state.rows = portrait ? diff.cols : diff.rows;
    state.cols = portrait ? diff.rows : diff.cols;
    state.gravity = Engine.getGravityForLevel(state.level);
    state.timeLimit = Engine.getTimeLimitForLevel(state.difficulty, state.level, state.mode);
    state.timeLeft = state.timeLimit;
    state.timerRunning = false;
    state.paused = false;
    state.gameOver = false;
    state.levelCleared = false;
    state.selected = null;
    state.hintPair = null;
    state.combo = 0;
    state.comboExpiresAt = 0;
    state.shiftedCells = Object.create(null);

    var pool = pickAnimalPool(diff.animalCount, state.level);
    state.board = Engine.createBoard(state.rows, state.cols, pool);

    els.pauseCurtain.hidden = true;
    renderBoard(true);
    updateHud();
    resizeBoard();
  }

  function resizeBoard() {
    if (state.inLobby) return;
    syncOrientationTranspose();

    var cols = state.cols;
    var rows = state.rows;
    var isCompact = window.innerWidth <= 640;
    var stageRect = els.stageWrapper.getBoundingClientRect();
    var availW = Math.max(260, stageRect.width - (isCompact ? 4 : 12));
    var availH = isCompact && stageRect.height > 120
      ? Math.max(200, stageRect.height - 6)
      : Math.max(200, window.innerHeight - stageRect.top - 44);

    var estPadTotal = isCompact ? 24 : 44;
    var estGap = isCompact ? 3 : 5;
    var maxTileW = Math.floor((availW - estPadTotal - (cols - 1) * estGap) / cols);
    var maxTileH = Math.floor((availH - estPadTotal - (rows - 1) * estGap) / rows);
    var tileSize = Math.max(20, Math.min(62, maxTileW, maxTileH));
    var gap = tileSize >= 44 ? 5 : tileSize >= 32 ? 4 : tileSize >= 25 ? 3 : 2;
    var trayPad = isCompact
      ? Math.max(9, Math.min(16, Math.round(tileSize * 0.34)))
      : Math.max(12, Math.min(26, Math.round(tileSize * 0.45)));

    els.boardTray.style.setProperty('--tile-size', tileSize + 'px');
    els.boardTray.style.setProperty('--tile-gap', gap + 'px');
    els.boardTray.style.setProperty('--tray-pad', trayPad + 'px');
    els.boardGrid.style.setProperty('--cols', String(cols));
    els.boardGrid.style.setProperty('--rows', String(rows));

    if (state.hintPath) {
      drawPath(state.hintPath, true);
    }
  }

  function renderBoard(animateEnter) {
    els.boardGrid.innerHTML = '';
    tileButtons = Array.from({ length: state.rows }, function () {
      return new Array(state.cols).fill(null);
    });

    var frag = document.createDocumentFragment();
    for (var r = 0; r < state.rows; r++) {
      for (var c = 0; c < state.cols; c++) {
        var slot = document.createElement('div');
        slot.className = 'tile-slot';
        slot.setAttribute('data-r', String(r));
        slot.setAttribute('data-c', String(c));

        var animalId = state.board[r][c];
        if (animalId) {
          var animal = Animals.getAnimal(animalId);
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tile-btn ' + (animal && animal.kind === 'photo' ? 'is-photo' : 'is-sticker');
          btn.style.setProperty('--tile-bg', animal ? animal.bg : '#fff');
          btn.style.setProperty('--tile-accent', animal ? animal.accent : '#e06d3b');
          btn.setAttribute('data-r', String(r));
          btn.setAttribute('data-c', String(c));
          btn.setAttribute('title', animal ? animal.name : animalId);
          btn.setAttribute(
            'aria-label',
            (animal ? animal.name : animalId) + ' (hàng ' + (r + 1) + ', cột ' + (c + 1) + ')'
          );
          if (animal && animal.image) {
            btn.innerHTML = '<img class="tile-img" src="' + animal.image + '" alt="" draggable="false" />';
          }

          if (animateEnter) {
            btn.classList.add('entering');
            btn.style.animationDelay = Math.min(180, (r + c) * 7) + 'ms';
          }
          if (state.shiftedCells[r + ',' + c]) {
            btn.classList.add('shifted');
          }
          if (state.selected && state.selected.r === r && state.selected.c === c) {
            btn.classList.add('selected');
          }
          if (isHintedCell(r, c)) {
            btn.classList.add('hinted');
          }

          tileButtons[r][c] = btn;
          slot.appendChild(btn);
        }
        frag.appendChild(slot);
      }
    }
    els.boardGrid.appendChild(frag);
    state.shiftedCells = Object.create(null);
  }

  function isHintedCell(r, c) {
    if (!state.hintPair) return false;
    return (
      (state.hintPair[0].r === r && state.hintPair[0].c === c) ||
      (state.hintPair[1].r === r && state.hintPair[1].c === c)
    );
  }

  function updateHud() {
    els.levelLabel.textContent = 'Màn ' + formatNumber(state.level) + ' / 9.999';
    els.tierBadge.textContent = state.resolvedDiff.label;
    els.tierBadge.className = 'tier-badge badge-' + state.resolvedDiff.id;
    els.gravityIcon.textContent = state.gravity.icon;
    els.gravityLabel.textContent = state.gravity.label;
    els.levelLabel.parentElement.title = state.gravity.description;

    els.scoreVal.textContent = formatNumber(state.score);
    els.bestVal.textContent = formatNumber(state.bestScore);

    var remainingPairs = Math.floor(Engine.countRemainingTiles(state.board) / 2);
    els.pairsVal.textContent = remainingPairs + ' cặp';

    els.hintCount.textContent = String(state.hintsLeft);
    els.shuffleCount.textContent = String(state.shufflesLeft);
    els.btnHint.disabled = state.hintsLeft <= 0 || state.gameOver || state.levelCleared || state.paused;
    els.btnShuffle.disabled =
      state.shufflesLeft <= 0 || state.gameOver || state.levelCleared || state.paused || remainingPairs <= 1;

    if (state.mode === 'zen') {
      els.timerVal.textContent = '∞';
      els.timerFill.style.width = '100%';
      els.timerCard.classList.remove('low-time');
    } else {
      els.timerVal.textContent = formatTime(state.timeLeft);
      var pct = state.timeLimit > 0 ? Math.max(0, Math.min(100, (state.timeLeft / state.timeLimit) * 100)) : 0;
      els.timerFill.style.width = pct + '%';
      els.timerCard.classList.toggle('low-time', state.timeLeft > 0 && state.timeLeft <= 20);
    }

    updateComboHud();
    if (els.pauseBtnIco) els.pauseBtnIco.textContent = state.paused ? '▶' : '⏸';
    els.pauseBtnText.textContent = state.paused ? 'Tiếp tục' : 'Tạm dừng';
  }

  function updateComboHud() {
    var now = Date.now();
    if (state.combo >= 2 && now < state.comboExpiresAt) {
      var ratio = Math.max(0, Math.min(100, ((state.comboExpiresAt - now) / COMBO_WINDOW_MS) * 100));
      els.comboBadge.classList.add('active');
      els.comboVal.textContent = 'Combo ×' + state.combo;
      els.comboFill.style.width = ratio + '%';
    } else {
      if (now >= state.comboExpiresAt && state.combo > 0 && !state.paused) {
        state.combo = 0;
      }
      els.comboBadge.classList.remove('active');
      els.comboVal.textContent = 'Combo ×1';
      els.comboFill.style.width = '0%';
    }
  }

  function getOverlayPoint(pt) {
    var slots = els.boardGrid.children;
    if (!slots.length) return { x: 0, y: 0 };

    var slot00 = slots[0];
    var cellW = slot00.offsetWidth;
    var cellH = slot00.offsetHeight;
    var stepX = state.cols > 1 ? slots[1].offsetLeft - slot00.offsetLeft : cellW;
    var stepY = state.rows > 1 ? slots[state.cols].offsetTop - slot00.offsetTop : cellH;

    var gridLeft = els.boardGrid.offsetLeft;
    var gridTop = els.boardGrid.offsetTop;

    var visC = pt.c;
    if (pt.c < 0) visC = -0.66;
    else if (pt.c >= state.cols) visC = state.cols - 1 + 0.66;

    var visR = pt.r;
    if (pt.r < 0) visR = -0.66;
    else if (pt.r >= state.rows) visR = state.rows - 1 + 0.66;

    return {
      x: gridLeft + visC * stepX + cellW / 2,
      y: gridTop + visR * stepY + cellH / 2
    };
  }

  function drawPath(path, isHint) {
    if (!path || path.length < 2) return;
    var pts = path.map(getOverlayPoint);
    var pointsAttr = pts
      .map(function (p) {
        return p.x.toFixed(1) + ',' + p.y.toFixed(1);
      })
      .join(' ');

    var svgNS = 'http://www.w3.org/2000/svg';
    els.connectionSvg.innerHTML = '';

    if (isHint) {
      var hintLine = document.createElementNS(svgNS, 'polyline');
      hintLine.setAttribute('points', pointsAttr);
      hintLine.setAttribute('class', 'path-hint');
      els.connectionSvg.appendChild(hintLine);
      return;
    }

    var glow = document.createElementNS(svgNS, 'polyline');
    glow.setAttribute('points', pointsAttr);
    glow.setAttribute('class', 'path-glow');

    var core = document.createElementNS(svgNS, 'polyline');
    core.setAttribute('points', pointsAttr);
    core.setAttribute('class', 'path-core');

    els.connectionSvg.appendChild(glow);
    els.connectionSvg.appendChild(core);

    [pts[0], pts[pts.length - 1]].forEach(function (endPt) {
      var dot = document.createElementNS(svgNS, 'circle');
      dot.setAttribute('cx', endPt.x.toFixed(1));
      dot.setAttribute('cy', endPt.y.toFixed(1));
      dot.setAttribute('r', '5.5');
      dot.setAttribute('class', 'path-node');
      els.connectionSvg.appendChild(dot);
    });
  }

  function spawnScorePopup(a, b, points, combo) {
    var pa = getOverlayPoint(a);
    var pb = getOverlayPoint(b);
    var cx = (pa.x + pb.x) / 2;
    var cy = (pa.y + pb.y) / 2;

    var el = document.createElement('div');
    el.className = 'score-float';
    el.style.left = cx + 'px';
    el.style.top = cy + 'px';
    el.textContent = combo >= 2 ? '+' + points + ' (×' + combo + ')' : '+' + points;
    els.fxLayer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 820);
  }

  function handleTileClick(r, c) {
    if (state.inLobby || state.paused || state.gameOver || state.levelCleared || state.isAnimating) return;
    if (!state.board[r] || !state.board[r][c]) return;

    if (!state.timerRunning && state.mode !== 'zen') {
      state.timerRunning = true;
    }

    if (state.hintPath) {
      state.hintPath = null;
      els.connectionSvg.innerHTML = '';
    }

    if (!state.selected) {
      state.selected = { r: r, c: c };
      tileButtons[r][c].classList.add('selected');
      AudioFX.playSelect();
      return;
    }

    var first = state.selected;
    if (first.r === r && first.c === c) {
      tileButtons[r][c].classList.remove('selected');
      state.selected = null;
      AudioFX.playDeselect();
      return;
    }

    var firstType = state.board[first.r][first.c];
    var secondType = state.board[r][c];

    if (firstType !== secondType) {
      tileButtons[first.r][first.c].classList.remove('selected');
      state.selected = { r: r, c: c };
      tileButtons[r][c].classList.add('selected');
      AudioFX.playSelect();
      return;
    }

    var outcome = Engine.resolveMove(state.board, first, { r: r, c: c }, state.gravity.id);
    if (!outcome.matched) {
      AudioFX.playMismatch();
      var btnA = tileButtons[first.r][first.c];
      var btnB = tileButtons[r][c];
      btnA.classList.remove('selected');
      btnA.classList.add('mismatch');
      btnB.classList.add('mismatch');
      state.selected = null;
      setTimeout(function () {
        if (btnA) btnA.classList.remove('mismatch');
        if (btnB) btnB.classList.remove('mismatch');
      }, 340);
      return;
    }

    state.isAnimating = true;
    state.selected = null;
    state.hintPair = null;

    var now = Date.now();
    if (now < state.comboExpiresAt) {
      state.combo += 1;
    } else {
      state.combo = 1;
    }
    state.comboExpiresAt = now + COMBO_WINDOW_MS;

    var modeBase = state.mode === 'rush' ? 120 : 100;
    var earned = Math.round(modeBase * (state.resolvedDiff.scoreMultiplier || 1) * state.combo);
    state.score += earned;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      persistSave();
    }

    AudioFX.playMatch(state.combo);
    drawPath(outcome.pathResult.path, false);
    spawnScorePopup(first, { r: r, c: c }, earned, state.combo);

    var matchBtnA = tileButtons[first.r][first.c];
    var matchBtnB = tileButtons[r][c];
    if (matchBtnA) {
      matchBtnA.classList.remove('selected', 'hinted');
      matchBtnA.classList.add('matched');
    }
    if (matchBtnB) {
      matchBtnB.classList.remove('hinted');
      matchBtnB.classList.add('matched');
    }

    updateHud();

    state.animTimerId = setTimeout(function () {
      state.animTimerId = null;
      els.connectionSvg.innerHTML = '';

      state.shiftedCells = Object.create(null);
      if (state.gravity.id !== 'static') {
        for (var rr = 0; rr < state.rows; rr++) {
          for (var cc = 0; cc < state.cols; cc++) {
            if (outcome.clearedBoard[rr][cc] !== outcome.board[rr][cc] && outcome.board[rr][cc] !== null) {
              state.shiftedCells[rr + ',' + cc] = true;
            }
          }
        }
      }

      state.board = outcome.board;
      state.isAnimating = false;
      renderBoard(outcome.autoShuffled);
      updateHud();

      if (outcome.autoShuffled) {
        AudioFX.playShuffle();
        showToast('🔀 Hết nước đi — Đã tự động đảo bài miễn phí!');
      } else if (state.combo >= 3 && state.combo % 2 === 1) {
        showToast('🔥 Chuỗi Combo ×' + state.combo + '!');
      }

      if (outcome.remaining === 0) {
        handleLevelClear();
      }
    }, MATCH_ANIM_MS);
  }

  function handleLevelClear() {
    state.levelCleared = true;
    state.timerRunning = false;

    var timeBonus = state.mode === 'zen' ? 0 : Math.round(state.timeLeft * 10 * (state.resolvedDiff.scoreMultiplier || 1));
    state.score += timeBonus;
    state.clearedCount += 1;
    if (state.score > state.bestScore) state.bestScore = state.score;
    if (state.level > state.highestLevel) state.highestLevel = state.level;
    state.resumeLevel = Math.min(Engine.MAX_LEVEL, state.level + 1);
    persistSave();
    updateHud();
    AudioFX.playLevelClear();

    var stars = '⭐⭐⭐';
    if (state.mode !== 'zen' && state.timeLimit > 0) {
      var ratio = state.timeLeft / state.timeLimit;
      stars = ratio >= 0.5 ? '⭐⭐⭐' : ratio >= 0.2 ? '⭐⭐' : '⭐';
    }

    els.modalScore.textContent = formatNumber(state.score);
    els.modalExtraLabel.textContent = state.mode === 'zen' ? 'Chế độ' : 'Thưởng thời gian';
    els.modalExtraVal.textContent = state.mode === 'zen' ? 'Thư giãn' : '+' + formatNumber(timeBonus);

    if (state.level >= Engine.MAX_LEVEL) {
      els.resultTitle.textContent = '🏆 Chinh phục đỉnh cao Màn 9.999!';
      els.resultStars.textContent = '👑⭐⭐⭐👑';
      els.resultSubtitle.textContent = 'Bạn đã phá đảo toàn bộ hành trình 9.999 màn của Nối Nhím!';
      els.nextRuleNote.hidden = true;
      els.btnModalNext.hidden = true;
    } else {
      var nextLevel = state.level + 1;
      var nextDiff = Engine.getResolvedDifficulty(state.difficulty, nextLevel);
      var nextGravity = Engine.getGravityForLevel(nextLevel);

      els.resultTitle.textContent = 'Xuất sắc! Qua Màn ' + formatNumber(state.level);
      els.resultStars.textContent = stars;
      els.resultSubtitle.textContent = 'Bạn đã nối hết toàn bộ các hình trên bàn chơi!';
      els.nextRuleNote.hidden = false;
      els.nextRuleNote.textContent =
        'Màn ' + formatNumber(nextLevel) + ' • ' + nextDiff.label + ' (' + nextDiff.rows + '×' + nextDiff.cols + ') • ' +
        nextGravity.icon + ' ' + nextGravity.label + ': ' + nextGravity.description + ' (+1 Gợi ý, +1 Đảo bài)';
      els.btnModalNext.textContent = 'Tiếp tục Màn ' + formatNumber(nextLevel) + ' →';
      els.btnModalNext.hidden = false;
    }
    els.resultModal.hidden = false;
  }

  function handleGameOver() {
    state.gameOver = true;
    state.timerRunning = false;
    state.selected = null;
    clearTimersAndPaths();
    updateHud();
    AudioFX.playGameOver();

    els.resultTitle.textContent = 'Hết giờ mất rồi!';
    els.resultStars.textContent = '⏰';
    els.resultSubtitle.textContent = 'Bạn đã dừng chân ở Màn ' + formatNumber(state.level) + '. Thử lại nhé!';
    els.modalScore.textContent = formatNumber(state.score);
    els.modalExtraLabel.textContent = 'Kỷ lục cao nhất';
    els.modalExtraVal.textContent = formatNumber(state.bestScore);
    els.nextRuleNote.hidden = true;
    els.btnModalNext.hidden = true;
    els.resultModal.hidden = false;
  }

  function triggerHint() {
    if (state.inLobby || state.paused || state.gameOver || state.levelCleared || state.isAnimating) return;

    if (state.hintPair) {
      var existing = Engine.findPath(state.board, state.hintPair[0], state.hintPair[1]);
      if (existing.valid) {
        state.hintPath = existing.path;
        drawPath(existing.path, true);
        AudioFX.playHint();
        showToast('💡 Cặp gợi ý đang được tô viền xanh!');
        if (state.hintTimerId) clearTimeout(state.hintTimerId);
        state.hintTimerId = setTimeout(function () {
          state.hintPath = null;
          els.connectionSvg.innerHTML = '';
        }, 2200);
        return;
      }
      state.hintPair = null;
    }

    if (state.hintsLeft <= 0) {
      showToast('Đã hết lượt gợi ý!');
      return;
    }
    var move = Engine.findHint(state.board);
    if (!move) {
      state.board = Engine.shuffleRemainingTiles(state.board);
      renderBoard(true);
      showToast('🔀 Tự động đảo bài để tìm nước đi mới!');
      return;
    }

    if (!state.timerRunning && state.mode !== 'zen') {
      state.timerRunning = true;
    }

    state.hintsLeft -= 1;
    state.hintPair = [move.a, move.b];
    state.hintPath = move.path;

    document.querySelectorAll('.tile-btn.hinted').forEach(function (el) {
      el.classList.remove('hinted');
    });
    if (tileButtons[move.a.r][move.a.c]) tileButtons[move.a.r][move.a.c].classList.add('hinted');
    if (tileButtons[move.b.r][move.b.c]) tileButtons[move.b.r][move.b.c].classList.add('hinted');

    AudioFX.playHint();
    drawPath(move.path, true);
    updateHud();

    if (state.hintTimerId) clearTimeout(state.hintTimerId);
    state.hintTimerId = setTimeout(function () {
      state.hintPath = null;
      els.connectionSvg.innerHTML = '';
    }, 2200);
  }

  function triggerShuffle() {
    if (state.inLobby || state.paused || state.gameOver || state.levelCleared || state.isAnimating) return;
    if (state.shufflesLeft <= 0) {
      showToast('Đã hết lượt đảo bài!');
      return;
    }
    if (Engine.countRemainingTiles(state.board) <= 2) return;

    state.shufflesLeft -= 1;
    state.selected = null;
    state.hintPair = null;
    state.hintPath = null;
    els.connectionSvg.innerHTML = '';

    state.board = Engine.shuffleRemainingTiles(state.board);
    AudioFX.playShuffle();
    renderBoard(true);
    updateHud();
    showToast('🔀 Đã đảo lại vị trí các hình!');
  }

  function togglePause(forceState) {
    if (state.inLobby || state.gameOver || state.levelCleared) return;
    state.paused = typeof forceState === 'boolean' ? forceState : !state.paused;
    els.pauseCurtain.hidden = !state.paused;
    updateHud();
  }

  function toggleSound() {
    AudioFX.setEnabled(!AudioFX.isEnabled());
    updateSoundButtons();
    persistSave();
    if (AudioFX.isEnabled()) AudioFX.playSelect();
  }

  function bindEvents() {
    // Lobby bindings
    document.querySelectorAll('[data-lobby-diff]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var diffId = btn.getAttribute('data-lobby-diff');
        if (!VALID_DIFFS[diffId]) return;
        state.difficulty = diffId;
        persistSave();
        syncLobbyUI();
        AudioFX.playSelect();
      });
    });

    document.querySelectorAll('[data-lobby-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var modeId = btn.getAttribute('data-lobby-mode');
        if (!Engine.GAME_MODES[modeId]) return;
        state.mode = modeId;
        persistSave();
        syncLobbyUI();
        AudioFX.playSelect();
      });
    });

    document.querySelectorAll('[data-level-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var delta = Number(btn.getAttribute('data-level-step')) || 0;
        state.selectedLobbyLevel = Engine.clampLevel(state.selectedLobbyLevel + delta);
        syncLobbyUI();
        AudioFX.playSelect();
      });
    });

    document.querySelectorAll('[data-quick-level]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var qLevel = Number(btn.getAttribute('data-quick-level')) || 1;
        state.selectedLobbyLevel = Engine.clampLevel(qLevel);
        syncLobbyUI();
        AudioFX.playSelect();
      });
    });

    els.lobbyLevelInput.addEventListener('input', function () {
      var raw = Number(els.lobbyLevelInput.value);
      if (!raw || isNaN(raw)) return;
      state.selectedLobbyLevel = Engine.clampLevel(raw);
      renderLobbyPreview(state.selectedLobbyLevel);
    });

    els.lobbyLevelInput.addEventListener('blur', function () {
      state.selectedLobbyLevel = Engine.clampLevel(els.lobbyLevelInput.value);
      syncLobbyUI();
    });

    els.lobbyLevelInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        state.selectedLobbyLevel = Engine.clampLevel(els.lobbyLevelInput.value);
        enterGame(state.selectedLobbyLevel);
      }
    });

    els.btnLobbyPlay.addEventListener('click', function () {
      enterGame(Engine.clampLevel(els.lobbyLevelInput.value));
    });

    els.btnLobbyResume.addEventListener('click', function () {
      enterGame(state.resumeLevel);
    });

    els.btnLobbySound.addEventListener('click', toggleSound);

    // Game board bindings
    els.boardGrid.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.tile-btn');
      if (!btn) return;
      var r = Number(btn.getAttribute('data-r'));
      var c = Number(btn.getAttribute('data-c'));
      handleTileClick(r, c);
    });

    els.btnLobby.addEventListener('click', showLobby);
    els.btnModalLobby.addEventListener('click', showLobby);

    els.btnHint.addEventListener('click', triggerHint);
    els.btnShuffle.addEventListener('click', triggerShuffle);
    els.btnPause.addEventListener('click', function () {
      togglePause();
    });
    els.btnResume.addEventListener('click', function () {
      togglePause(false);
    });

    els.btnSound.addEventListener('click', toggleSound);

    els.btnRestart.addEventListener('click', function () {
      startNewGame(state.level, true);
    });

    els.btnModalRestart.addEventListener('click', function () {
      startNewGame(state.level, true);
    });

    els.btnModalNext.addEventListener('click', function () {
      var nextLvl = Engine.clampLevel(state.level + 1);
      var nextDiff = Engine.getResolvedDifficulty(state.difficulty, nextLvl);
      state.hintsLeft = Math.min(nextDiff.initialHints + 2, state.hintsLeft + 1);
      state.shufflesLeft = Math.min(nextDiff.initialShuffles + 2, state.shufflesLeft + 1);
      startNewGame(nextLvl, false);
    });

    var pausedForRules = false;

    function openRulesModal() {
      if (!state.inLobby && !state.paused && !state.gameOver && !state.levelCleared && state.timerRunning) {
        pausedForRules = true;
        state.paused = true;
        updateHud();
      } else {
        pausedForRules = false;
      }
      els.rulesModal.hidden = false;
    }

    function closeRulesModal() {
      els.rulesModal.hidden = true;
      if (pausedForRules && !state.inLobby && !state.gameOver && !state.levelCleared) {
        state.paused = false;
        updateHud();
      }
      pausedForRules = false;
    }

    els.btnLobbyRules.addEventListener('click', openRulesModal);
    els.btnRules.addEventListener('click', openRulesModal);
    els.btnCloseRules.addEventListener('click', closeRulesModal);
    els.btnOkRules.addEventListener('click', closeRulesModal);
    els.rulesModal.addEventListener('click', function (ev) {
      if (ev.target === els.rulesModal) closeRulesModal();
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
      var key = ev.key.toLowerCase();
      if (key === 'm') {
        ev.preventDefault();
        toggleSound();
        return;
      }
      if (key === 'escape') {
        if (!els.rulesModal.hidden) closeRulesModal();
        else if (!state.inLobby && state.selected) {
          tileButtons[state.selected.r][state.selected.c].classList.remove('selected');
          state.selected = null;
        }
        return;
      }
      if (state.inLobby) return;
      if (key === 'h') {
        ev.preventDefault();
        triggerHint();
      } else if (key === 'r') {
        ev.preventDefault();
        triggerShuffle();
      } else if (key === 'p') {
        ev.preventDefault();
        if (els.rulesModal.hidden) togglePause();
      }
    });

    var resizeRaf = null;
    window.addEventListener('resize', function () {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(function () {
        resizeRaf = null;
        resizeBoard();
      });
    });
  }

  function startLoops() {
    setInterval(function () {
      if (state.inLobby || state.paused || state.gameOver || state.levelCleared || state.mode === 'zen') return;
      if (!state.timerRunning) return;
      state.timeLeft = Math.max(0, state.timeLeft - 1);
      updateHud();
      if (state.timeLeft <= 0) {
        handleGameOver();
      }
    }, 1000);

    setInterval(function () {
      if (state.inLobby || state.paused || state.gameOver || state.levelCleared) return;
      if (state.combo > 0) {
        updateComboHud();
      }
    }, 100);
  }

  initStaticUI();
  bindEvents();
  startLoops();
})();
