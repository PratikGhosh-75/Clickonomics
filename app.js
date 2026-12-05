/* ==========================================================================
   CLICKONOMICS 2.0 — Core Shell, Hero Console, Radar & PNG Passport Engine
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'clickonomics_session_v2';
  const DATA = window.CLICKONOMICS_DATA;
  const AUDIO = window.ClickAudio;

  const DEFAULT_STATE = {
    theme: 'dark',
    xray: false,
    sfxEnabled: false,
    consoleTab: 'pulse',
    levers: { contrast: true, friction: false, mystery: true, urgency: false },
    anchor: { choice: null, decoyHidden: false, billing: 'monthly', showUnitEcon: false, decoyPrice: 19 },
    maze: { round1Ms: null, round2Ms: null, round3Ms: null, misclicks: 0 },
    defaults: { choice: null, turnedOffCount: 0, variant: 'darkpattern' },
    loop: { pulls: 0, mode: 'variable', sparkPoints: [74], foundRarities: [] },
    urgency: { choice: null, stripTimer: false, stripSocial: false, stripStock: false },
    scrollLab: { mode: 'infinite', cardsLoaded: 4, pxTravelled: 0, decoded: false },
    profileView: 'local'
  };

  let state = loadState();
  let toastTimer = null;
  let totalClicks = 0;
  let maxScrollPct = 0;
  const sessionStartMs = Date.now();
  const resetCallbacks = [];

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return clone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...clone(DEFAULT_STATE),
        ...parsed,
        levers: { ...DEFAULT_STATE.levers, ...(parsed.levers || {}) },
        anchor: { ...DEFAULT_STATE.anchor, ...(parsed.anchor || {}) },
        maze: { ...DEFAULT_STATE.maze, ...(parsed.maze || {}) },
        defaults: { ...DEFAULT_STATE.defaults, ...(parsed.defaults || {}) },
        loop: { ...DEFAULT_STATE.loop, ...(parsed.loop || {}) },
        urgency: { ...DEFAULT_STATE.urgency, ...(parsed.urgency || {}) },
        scrollLab: { ...DEFAULT_STATE.scrollLab, ...(parsed.scrollLab || {}) }
      };
    } catch (_) {
      return clone(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore private-mode storage errors
    }
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-shown'), 2400);
  }

  /* ---------- TICKER RIBBON ---------- */
  function initTicker() {
    const track = document.getElementById('tickerTrack');
    if (!track || !DATA.tickerItems) return;
    const items = [...DATA.tickerItems, ...DATA.tickerItems];
    track.innerHTML = items.map((t) => `<span class="ticker-item">${t}</span>`).join('');
  }

  /* ---------- DUAL THEME, X-RAY & SFX ---------- */
  function applyTheme(nextTheme) {
    state.theme = nextTheme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    AUDIO.setTheme(state.theme);

    document.querySelectorAll('.theme-opt').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.setTheme === state.theme);
    });

    document.querySelectorAll('.mode-copy').forEach((el) => {
      const text = state.theme === 'dark' ? el.dataset.darkText : el.dataset.lightText;
      if (text) el.textContent = text;
    });

    const lensEl = document.getElementById('telLens');
    if (lensEl) lensEl.textContent = state.theme === 'dark' ? 'Midnight' : 'Daylight';
    saveState();
  }

  function applyXray(enabled) {
    state.xray = Boolean(enabled);
    document.documentElement.setAttribute('data-xray', String(state.xray));
    const xrayBtn = document.getElementById('xrayToggle');
    if (xrayBtn) {
      xrayBtn.setAttribute('aria-pressed', String(state.xray));
      xrayBtn.textContent = state.xray ? 'X-RAY: ON' : 'X-RAY';
    }
    saveState();
  }

  function applySfx(enabled) {
    state.sfxEnabled = Boolean(enabled);
    AUDIO.setEnabled(state.sfxEnabled);
    const sfxBtn = document.getElementById('sfxToggle');
    if (sfxBtn) {
      sfxBtn.setAttribute('aria-pressed', String(state.sfxEnabled));
      sfxBtn.textContent = state.sfxEnabled ? 'SFX: ON' : 'SFX: OFF';
    }
    saveState();
  }

  function initGlobalControls() {
    applyTheme(state.theme);
    applyXray(state.xray);
    applySfx(state.sfxEnabled);

    document.querySelectorAll('.theme-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(btn.dataset.setTheme);
        AUDIO.play('click');
        showToast(
          state.theme === 'dark'
            ? 'Midnight Feed active (Dark Futuristic Lens)'
            : 'Daylight Lab active (Editorial Pop Lens)'
        );
      });
    });

    const heroFlipBtn = document.getElementById('heroFlipThemeBtn');
    if (heroFlipBtn) {
      heroFlipBtn.addEventListener('click', () => {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
        AUDIO.play('click');
      });
    }

    const xrayBtn = document.getElementById('xrayToggle');
    const heroXrayBtn = document.getElementById('heroXrayBtn');
    const toggleXray = () => {
      applyXray(!state.xray);
      AUDIO.play('xray');
      showToast(state.xray ? 'X-Ray Blueprint Annotations ON' : 'X-Ray Annotations hidden');
    };
    if (xrayBtn) xrayBtn.addEventListener('click', toggleXray);
    if (heroXrayBtn) heroXrayBtn.addEventListener('click', toggleXray);

    const sfxBtn = document.getElementById('sfxToggle');
    if (sfxBtn) {
      sfxBtn.addEventListener('click', () => {
        applySfx(!state.sfxEnabled);
        if (state.sfxEnabled) {
          AUDIO.play('reveal');
          showToast('Synthesized Web Audio SFX enabled');
        }
      });
    }
  }

  /* ---------- SCROLL PROGRESS, SPOTLIGHT & REVEALS ---------- */
  function initScrollAndTelemetry() {
    const progressBar = document.getElementById('scrollProgressBar');
    const spotlight = document.getElementById('cursorSpotlight');
    let ticking = false;

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.round((window.scrollY / max) * 100)) : 0;
      if (pct > maxScrollPct) maxScrollPct = pct;
      if (progressBar) progressBar.style.width = `${pct}%`;
      const scrollEl = document.getElementById('telScroll');
      if (scrollEl) scrollEl.textContent = `${maxScrollPct}%`;
      ticking = false;
    };

    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(onScroll);
        ticking = true;
      }
    }, { passive: true });
    onScroll();

    if (spotlight) {
      window.addEventListener('mousemove', (e) => {
        spotlight.style.setProperty('--mx', `${e.clientX}px`);
        spotlight.style.setProperty('--my', `${e.clientY}px`);
        spotlight.classList.add('is-active');
      }, { passive: true });
    }

    document.addEventListener('click', () => {
      totalClicks += 1;
      const clicksEl = document.getElementById('telClicks');
      if (clicksEl) clicksEl.textContent = String(totalClicks);
    }, true);

    setInterval(() => {
      const secs = Math.floor((Date.now() - sessionStartMs) / 1000);
      const m = String(Math.floor(secs / 60)).padStart(2, '0');
      const s = String(secs % 60).padStart(2, '0');
      const timeEl = document.getElementById('telTime');
      if (timeEl) timeEl.textContent = `${m}:${s}`;
    }, 1000);

    const cards = document.querySelectorAll('.chapter-card');
    const sections = document.querySelectorAll('[data-section], .chapter-card');

    if ('IntersectionObserver' in window) {
      const revealObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 }
      );
      cards.forEach((c) => revealObs.observe(c));

      const spyObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.getAttribute('id') || entry.target.dataset.section;
              document.querySelectorAll('.nav-pill, .rail-link').forEach((link) => {
                link.classList.toggle('is-active', link.dataset.nav === id);
              });
            }
          });
        },
        { rootMargin: '-28% 0px -56% 0px' }
      );
      sections.forEach((s) => spyObs.observe(s));
    } else {
      cards.forEach((c) => c.classList.add('is-visible'));
    }
  }

  /* ---------- HERO MULTI-TAB CONSOLE ---------- */
  function initHeroConsole() {
    const tabs = document.querySelectorAll('.console-tab');
    const panels = {
      pulse: document.getElementById('consolePanel-pulse'),
      heatmap: document.getElementById('consolePanel-heatmap'),
      session: document.getElementById('consolePanel-session')
    };

    function activateTab(key) {
      state.consoleTab = key;
      tabs.forEach((t) => {
        const active = t.dataset.consoleTab === key;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      Object.entries(panels).forEach(([k, p]) => {
        if (p) p.classList.toggle('is-active', k === key);
      });
      saveState();
    }

    tabs.forEach((t) => {
      t.addEventListener('click', () => {
        activateTab(t.dataset.consoleTab);
        AUDIO.play('click');
      });
    });

    // Tab 1: 4-Lever Nudge Pulse
    const chips = document.querySelectorAll('.lever-chip');
    const scoreEl = document.getElementById('radarScore');
    const labelEl = document.getElementById('radarActiveLabel');
    const captionEl = document.getElementById('radarCaption');
    const wavePath = document.getElementById('radarWavePath');
    const waveFill = document.getElementById('radarWaveFill');

    function renderRadar() {
      const { contrast, friction, mystery, urgency } = state.levers;
      let score = 12;
      const active = [];
      if (contrast) { score += 26; active.push('Contrast'); }
      if (friction) { score += 20; active.push('Friction'); }
      if (mystery) { score += 24; active.push('Mystery'); }
      if (urgency) { score += 18; active.push('Urgency'); }

      if (scoreEl) scoreEl.textContent = `${Math.min(100, score)}%`;
      if (labelEl) labelEl.textContent = active.length ? active.join(' + ') : 'Neutral UI';

      if (captionEl) {
        if (score >= 82) captionEl.textContent = 'Full persuasive stack active—contrast, friction, mystery, and urgency combined.';
        else if (score >= 52) captionEl.textContent = 'Modern consumer feed balance: subtle contrast paired with variable curiosity.';
        else if (score >= 28) captionEl.textContent = 'Light nudge: gentle cues guiding eye flow without trapping attention.';
        else captionEl.textContent = 'Zero nudges active: neutral utility mode where user intent leads.';
      }

      const ampA = (contrast ? 22 : 7) + (urgency ? 10 : 0);
      const ampB = mystery ? 26 : 8;
      const shift = friction ? 20 : 0;

      const pts = [];
      for (let x = 0; x <= 360; x += 20) {
        const y = 58 - Math.sin((x + shift) * 0.032) * ampA * 0.72 - Math.cos(x * 0.056) * ampB * 0.45;
        pts.push(`${x},${Math.max(10, Math.min(96, y)).toFixed(1)}`);
      }

      const dLine = `M ${pts.join(' L ')}`;
      if (wavePath) wavePath.setAttribute('d', dLine);
      if (waveFill) waveFill.setAttribute('d', `${dLine} L 360,104 L 0,104 Z`);

      chips.forEach((chip) => {
        const on = Boolean(state.levers[chip.dataset.lever]);
        chip.classList.toggle('is-on', on);
        chip.setAttribute('aria-pressed', String(on));
      });
    }

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const k = chip.dataset.lever;
        state.levers[k] = !state.levers[k];
        saveState();
        renderRadar();
        AUDIO.play('click');
      });
    });

    // Tab 2: Interactive Eye Heatmap
    const heatmapBox = document.getElementById('heatmapBox');
    const cursorBlob = document.getElementById('heatmapCursorBlob');
    const heatReadout = document.getElementById('heatZoneReadout');
    if (heatmapBox && cursorBlob && heatReadout) {
      heatmapBox.addEventListener('mousemove', (e) => {
        const rect = heatmapBox.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        cursorBlob.style.left = `${x}px`;
        cursorBlob.style.top = `${y}px`;

        const rx = x / rect.width;
        const ry = y / rect.height;
        if (rx > 0.65 && ry < 0.42) heatReadout.textContent = 'CTA HOTSPOT';
        else if (ry < 0.35) heatReadout.textContent = 'TOP F-BAR';
        else if (rx < 0.45) heatReadout.textContent = 'LEFT SCAN STEM';
        else heatReadout.textContent = 'LOW-FOCUS ZONE';
      });
    }

    resetCallbacks.push(renderRadar);
    activateTab(state.consoleTab || 'pulse');
    renderRadar();
  }

  /* ---------- PROGRESS HUD, 6-AXIS RADAR & PASSPORT ---------- */
  function getCompletionMap() {
    return {
      'chap-1': Boolean(state.anchor.choice),
      'chap-2': Boolean(state.maze.round1Ms && state.maze.round2Ms && state.maze.round3Ms),
      'chap-3': Boolean(state.defaults.choice),
      'chap-4': state.loop.pulls >= 3,
      'chap-5': Boolean(state.urgency.choice),
      'chap-6': Boolean(state.scrollLab.decoded)
    };
  }

  function computeMetrics() {
    const map = getCompletionMap();
    const doneCount = Object.values(map).filter(Boolean).length;

    let s1 = null;
    if (state.anchor.choice === 'pro') s1 = 88;
    else if (state.anchor.choice === 'ultra') s1 = 64;
    else if (state.anchor.choice === 'starter') s1 = 24;

    let s2 = null;
    if (map['chap-2']) {
      const ratio = state.maze.round1Ms / Math.max(120, state.maze.round3Ms);
      s2 = Math.max(28, Math.min(98, Math.round(ratio * 28)));
    }

    let s3 = null;
    if (state.defaults.choice === 'accepted_all') s3 = 22;
    else if (state.defaults.choice === 'customized') {
      s3 = Math.min(98, 46 + state.defaults.turnedOffCount * 17);
    }

    let s4 = null;
    if (state.loop.pulls > 0) s4 = Math.min(100, state.loop.pulls * 20);

    let s5 = null;
    if (state.urgency.choice === 'paused') s5 = 92;
    else if (state.urgency.choice === 'grabbed') s5 = 28;

    let s6 = null;
    if (state.scrollLab.decoded) {
      s6 = state.scrollLab.mode === 'mindful' ? 90 : Math.max(30, 82 - Math.min(48, Math.round(state.scrollLab.pxTravelled / 18)));
    }

    return { doneCount, scores: [s1, s2, s3, s4, s5, s6] };
  }

  function getArchetype(metrics) {
    const { doneCount, scores } = metrics;
    const [s1, s2, s3, s4, s5, s6] = scores;

    if (doneCount === 0) return DATA.archetypes.unstarted;
    if (doneCount < 6) {
      return {
        kicker: `CALIBRATING (${doneCount}/6 LABS)`,
        name: `Signal Profile ${Math.round((doneCount / 6) * 100)}% Built`,
        desc: `You completed ${doneCount} of 6 labs. Finish the remaining ${6 - doneCount} labs to lock in your official Clickonomics Archetype.`,
        pills: `${doneCount} of 6 behavioral signals captured`
      };
    }

    if ((s3 ?? 0) >= 70 && (s5 ?? 0) >= 75 && (s1 ?? 100) <= 45) return DATA.archetypes.patternBreaker;
    if ((s4 ?? 0) >= 75 && (s1 ?? 0) >= 70) return DATA.archetypes.instinctSurfer;
    if ((s2 ?? 0) >= 72) return DATA.archetypes.speedArchitect;
    if ((s5 ?? 0) >= 75 && (s6 ?? 0) >= 75) return DATA.archetypes.calmSkeptic;
    return DATA.archetypes.balancedDecoder;
  }

  function pointsForHex(scores) {
    // Center (160,140), max radius 110 across 6 angles starting top (-90 deg)
    const cx = 160;
    const cy = 140;
    const maxR = 110;
    return scores
      .map((val, idx) => {
        const angle = (-Math.PI / 2) + (idx * Math.PI) / 3;
        const ratio = val === null ? 0.14 : Math.max(0.14, val / 100);
        const x = cx + Math.cos(angle) * maxR * ratio;
        const y = cy + Math.sin(angle) * maxR * ratio;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  function renderProfile() {
    const isSim = state.profileView === 'simulated';
    const tabLocal = document.getElementById('tabLocal');
    const tabSim = document.getElementById('tabSimulated');
    const banner = document.getElementById('phase2Banner');
    const simPoly = document.getElementById('hexSimPoly');
    const localPoly = document.getElementById('hexLocalPoly');

    tabLocal.classList.toggle('is-active', !isSim);
    tabLocal.setAttribute('aria-selected', String(!isSim));
    tabSim.classList.toggle('is-active', isSim);
    tabSim.setAttribute('aria-selected', String(isSim));
    banner.hidden = !isSim;

    const m = computeMetrics();
    const arch = getArchetype(m);

    document.getElementById('archetypeKicker').textContent = isSim ? 'PHASE 2 COMPARISON (N = 1,000)' : arch.kicker;
    document.getElementById('archetypeName').textContent = isSim ? 'You vs. Crowd Average' : arch.name;
    document.getElementById('archetypeDesc').textContent = isSim ? DATA.simulatedBenchmarks.summary : arch.desc;
    document.getElementById('archetypePills').textContent = isSim
      ? 'Cyan = Your Local Session • Dashed Coral = Simulated Crowd'
      : `${m.doneCount} of 6 signals logged`;

    if (localPoly) localPoly.setAttribute('points', pointsForHex(m.scores));
    if (simPoly) {
      simPoly.hidden = !isSim;
      if (isSim) simPoly.setAttribute('points', pointsForHex(DATA.simulatedBenchmarks.scores));
    }

    const displayScores = isSim ? DATA.simulatedBenchmarks.scores : m.scores;
    displayScores.forEach((val, idx) => {
      const valEl = document.getElementById(`traitVal${idx + 1}`);
      const fillEl = document.getElementById(`traitFill${idx + 1}`);
      if (val === null) {
        valEl.textContent = '—';
        fillEl.style.width = '0%';
      } else {
        valEl.textContent = `${val}%`;
        fillEl.style.width = `${val}%`;
      }
    });
  }

  function updateHUD() {
    const map = getCompletionMap();
    const doneCount = Object.values(map).filter(Boolean).length;

    const countEl = document.getElementById('playedCount');
    const chipEl = document.getElementById('progressChip');
    if (countEl && countEl.textContent !== String(doneCount)) {
      countEl.textContent = String(doneCount);
      if (chipEl) {
        chipEl.classList.remove('bump');
        void chipEl.offsetWidth;
        chipEl.classList.add('bump');
      }
    }

    Object.entries(map).forEach(([id, isDone]) => {
      const card = document.getElementById(id);
      const statusEl = document.getElementById(`status-${id}`);
      if (card) card.classList.toggle('is-completed', isDone);
      if (statusEl) statusEl.textContent = isDone ? 'Decoded ✓' : 'Unplayed';
      document.querySelectorAll(`[data-nav="${id}"]`).forEach((el) => {
        el.classList.toggle('is-done', isDone);
      });
    });

    const tag = document.getElementById('profileCompletionTag');
    if (tag) tag.textContent = doneCount === 6 ? '6 / 6 Complete ✓' : `${doneCount} / 6 Labs Complete`;

    renderProfile();
  }

  /* ---------- CANVAS PNG PASSPORT EXPORTER ---------- */
  function downloadPassportPng() {
    const m = computeMetrics();
    const arch = getArchetype(m);
    const isDark = state.theme === 'dark';

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const c = canvas.getContext('2d');
    if (!c) {
      showToast('Canvas export not supported in this browser');
      return;
    }

    // Card Background
    c.fillStyle = isDark ? '#070914' : '#fbf6ec';
    c.fillRect(0, 0, 1200, 630);

    // Subtle Grid
    c.strokeStyle = isDark ? 'rgba(148,163,255,0.08)' : 'rgba(17,19,29,0.06)';
    c.lineWidth = 1;
    for (let x = 0; x <= 1200; x += 40) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 630); c.stroke();
    }
    for (let y = 0; y <= 630; y += 40) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(1200, y); c.stroke();
    }

    // Inner Card Frame
    c.fillStyle = isDark ? '#101426' : '#ffffff';
    c.strokeStyle = isDark ? '#22d3ee' : '#11131d';
    c.lineWidth = isDark ? 2 : 4;
    roundRect(c, 48, 44, 1104, 542, 24, true, true);

    // Header Badge
    c.fillStyle = isDark ? '#22d3ee' : '#2563eb';
    c.font = '700 20px monospace';
    c.fillText('CLICKONOMICS 2.0 // BEHAVIORAL PASSPORT', 90, 102);

    c.fillStyle = isDark ? '#a3e635' : '#059669';
    c.fillText(`${m.doneCount}/6 LABS DECODED • ${isDark ? 'MIDNIGHT FEED' : 'DAYLIGHT LAB'}`, 90, 134);

    // Archetype Title
    c.fillStyle = isDark ? '#f4f6ff' : '#11131d';
    c.font = '700 46px sans-serif';
    c.fillText(arch.name, 90, 206);

    // Wrapped Description
    c.fillStyle = isDark ? '#aab3d6' : '#3f465e';
    c.font = '500 21px sans-serif';
    wrapText(c, arch.desc, 90, 252, 540, 30);

    // 6 Metric Bars on Right
    const labels = [
      '01 Anchor Sway',
      '02 Clarity Boost',
      '03 Friction Armor',
      '04 Loop Curiosity',
      '05 Urgency Calm',
      '06 Scroll Control'
    ];
    labels.forEach((lbl, idx) => {
      const y = 165 + idx * 62;
      const val = m.scores[idx];
      c.fillStyle = isDark ? '#f4f6ff' : '#11131d';
      c.font = '700 18px monospace';
      c.fillText(lbl, 690, y);
      c.fillText(val !== null ? `${val}%` : '—', 1055, y);

      c.fillStyle = isDark ? '#1c223d' : '#efe6d5';
      roundRect(c, 690, y + 10, 410, 14, 7, true, false);

      if (val !== null) {
        c.fillStyle = isDark ? '#22d3ee' : '#2563eb';
        roundRect(c, 690, y + 10, Math.max(18, (410 * val) / 100), 14, 7, true, false);
      }
    });

    c.fillStyle = isDark ? '#6f79a1' : '#6c738c';
    c.font = '600 16px monospace';
    c.fillText('Generated locally via Clickonomics — zero backend required', 90, 546);

    const link = document.createElement('a');
    link.download = 'clickonomics-passport.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    AUDIO.play('reveal');
    showToast('Downloaded clickonomics-passport.png!');
  }

  function roundRect(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, curY);
        line = words[n] + ' ';
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line.trim()) ctx.fillText(line.trim(), x, curY);
  }

  /* ---------- PASSPORT ACTIONS & KEYBOARD SHORTCUTS ---------- */
  function initPassportAndShortcuts() {
    document.getElementById('tabLocal').addEventListener('click', () => {
      state.profileView = 'local';
      saveState();
      renderProfile();
      AUDIO.play('click');
    });

    document.getElementById('tabSimulated').addEventListener('click', () => {
      state.profileView = 'simulated';
      saveState();
      renderProfile();
      AUDIO.play('click');
    });

    document.getElementById('downloadPngBtn').addEventListener('click', downloadPassportPng);

    document.getElementById('copyProfileBtn').addEventListener('click', async () => {
      const m = computeMetrics();
      const arch = getArchetype(m);
      const fmt = (v) => (v !== null ? `${v}%` : 'Unplayed');
      const summary = [
        `Clickonomics 2.0 — Behavioral Passport`,
        `Archetype: ${arch.name} (${m.doneCount}/6 labs decoded)`,
        `• 01 Anchor Sway: ${fmt(m.scores[0])}`,
        `• 02 Clarity Boost: ${fmt(m.scores[1])}`,
        `• 03 Friction Armor: ${fmt(m.scores[2])}`,
        `• 04 Loop Curiosity: ${fmt(m.scores[3])}`,
        `• 05 Urgency Resistance: ${fmt(m.scores[4])}`,
        `• 06 Scroll Control: ${fmt(m.scores[5])}`
      ].join('\n');

      try {
        await navigator.clipboard.writeText(summary);
        showToast('Passport summary copied to clipboard!');
        AUDIO.play('reveal');
      } catch (_) {
        showToast('Summary ready! (Clipboard restricted here)');
      }
    });

    document.getElementById('resetAllBtn').addEventListener('click', () => {
      const keepTheme = state.theme;
      const keepXray = state.xray;
      const keepSfx = state.sfxEnabled;
      state = clone(DEFAULT_STATE);
      state.theme = keepTheme;
      state.xray = keepXray;
      state.sfxEnabled = keepSfx;
      saveState();

      resetCallbacks.forEach((fn) => fn());
      updateHUD();
      AUDIO.play('click');
      showToast('All 6 Clickonomics labs reset!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Shortcuts Modal
    const backdrop = document.getElementById('shortcutModalBackdrop');
    const openModalBtn = document.getElementById('shortcutHelpBtn');
    const closeModalBtn = document.getElementById('closeShortcutModalBtn');

    const setModal = (open) => {
      if (backdrop) backdrop.hidden = !open;
    };
    if (openModalBtn) openModalBtn.addEventListener('click', () => setModal(true));
    if (closeModalBtn) closeModalBtn.addEventListener('click', () => setModal(false));
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) setModal(false);
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      const key = e.key.toLowerCase();
      if (key === '?') {
        e.preventDefault();
        setModal(backdrop.hidden);
      } else if (key === 'escape') {
        setModal(false);
      } else if (key === 't') {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
        AUDIO.play('click');
      } else if (key === 'x') {
        applyXray(!state.xray);
        AUDIO.play('xray');
      } else if (key === 'm') {
        applySfx(!state.sfxEnabled);
        if (state.sfxEnabled) AUDIO.play('reveal');
      } else if (/^[1-6]$/.test(key)) {
        const el = document.getElementById(`chap-${key}`);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      } else if (key === '7') {
        const el = document.getElementById('profile');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  /* ---------- BOOTSTRAP ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initTicker();
    initGlobalControls();
    initScrollAndTelemetry();
    initHeroConsole();

    window.ClickLabs.initAll({
      state,
      saveState,
      audio: AUDIO,
      showToast,
      updateHUD,
      registerReset(fn) {
        resetCallbacks.push(fn);
      }
    });

    initPassportAndShortcuts();
    updateHUD();
  });
})();
