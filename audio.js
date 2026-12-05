/* ==========================================================================
   CLICKONOMICS — Synthesized Tactile Web Audio Engine (Zero Audio Files)
   ========================================================================== */

window.ClickAudio = (function () {
  'use strict';

  let ctx = null;
  let enabled = false;
  let theme = 'dark';

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freqStart, freqEnd, duration, type, peakGain, offset = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const t = audio.currentTime + offset;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(peakGain, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  function play(kind) {
    if (!enabled) return;
    try {
      const isDark = theme === 'dark';
      switch (kind) {
        case 'click':
          tone(isDark ? 580 : 390, isDark ? 760 : 280, 0.055, isDark ? 'sine' : 'triangle', 0.05);
          break;
        case 'tick':
          tone(isDark ? 740 : 520, isDark ? 620 : 410, 0.03, 'sine', 0.03);
          break;
        case 'xray':
          tone(340, 880, 0.14, 'sine', 0.045);
          tone(520, 1040, 0.12, 'triangle', 0.025, 0.04);
          break;
        case 'error':
          tone(195, 130, 0.13, 'sawtooth', 0.045);
          break;
        case 'reveal':
          tone(440, 440, 0.15, 'sine', 0.045, 0);
          tone(554.37, 554.37, 0.17, 'sine', 0.04, 0.055);
          tone(659.25, 659.25, 0.24, 'sine', 0.045, 0.11);
          break;
        case 'jackpot':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
            tone(f, f * 1.02, 0.19, 'triangle', 0.05, idx * 0.055);
          });
          break;
        default:
          tone(480, 520, 0.05, 'sine', 0.04);
      }
    } catch (_) {
      // Fail quietly when audio context is blocked
    }
  }

  return {
    setEnabled(val) {
      enabled = Boolean(val);
      if (enabled) ensureContext();
    },
    setTheme(nextTheme) {
      theme = nextTheme === 'light' ? 'light' : 'dark';
    },
    play
  };
})();
