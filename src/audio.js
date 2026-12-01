(function (root) {
  'use strict';

  var ctx = null;
  var enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      var AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
      } catch (_e) {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, gainPeak, delay) {
    var audio = ensureContext();
    if (!audio) return;
    var now = audio.currentTime + (delay || 0);
    var osc = audio.createOscillator();
    var gain = audio.createGain();

    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak || 0.12, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (duration || 0.14));

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + (duration || 0.14) + 0.02);
  }

  var PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  root.NoiThuAudio = {
    isEnabled: function () {
      return enabled;
    },
    setEnabled: function (val) {
      enabled = Boolean(val);
    },
    playSelect: function () {
      playTone(460, 0.075, 'sine', 0.08, 0);
    },
    playDeselect: function () {
      playTone(340, 0.07, 'sine', 0.06, 0);
    },
    playMatch: function (combo) {
      var idx = Math.max(0, (combo || 1) - 1) % PENTATONIC.length;
      var rootFreq = PENTATONIC[idx];
      playTone(rootFreq, 0.14, 'triangle', 0.13, 0);
      playTone(rootFreq * 1.25, 0.18, 'sine', 0.1, 0.055);
    },
    playMismatch: function () {
      playTone(210, 0.11, 'triangle', 0.09, 0);
      playTone(165, 0.14, 'triangle', 0.08, 0.06);
    },
    playHint: function () {
      playTone(659.25, 0.11, 'sine', 0.08, 0);
      playTone(880.0, 0.15, 'sine', 0.09, 0.07);
    },
    playShuffle: function () {
      playTone(392.0, 0.08, 'triangle', 0.08, 0);
      playTone(493.88, 0.08, 'triangle', 0.08, 0.05);
      playTone(587.33, 0.1, 'triangle', 0.08, 0.1);
      playTone(783.99, 0.14, 'sine', 0.09, 0.15);
    },
    playLevelClear: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        playTone(notes[i], 0.22, 'triangle', 0.12, i * 0.09);
      }
    },
    playGameOver: function () {
      var notes = [392.0, 349.23, 311.13, 261.63];
      for (var i = 0; i < notes.length; i++) {
        playTone(notes[i], 0.24, 'triangle', 0.1, i * 0.11);
      }
    }
  };
})(typeof self !== 'undefined' ? self : this);
