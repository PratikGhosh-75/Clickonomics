/* ==========================================================================
   CLICKONOMICS 2.0 — The Six Interactive Behavioral Labs
   ========================================================================== */

window.ClickLabs = (function () {
  'use strict';

  const DATA = window.CLICKONOMICS_DATA;

  /* ---------- LAB 01: THE PHANTOM MIDDLE (ANCHORING & UNIT ECON) ---------- */
  function initAnchorLab(ctx) {
    const grid = document.getElementById('pricingGrid');
    const ultraCard = document.getElementById('ultraCard');
    const toggleDecoyBtn = document.getElementById('toggleDecoyBtn');
    const toggleUnitBtn = document.getElementById('toggleUnitEconBtn');
    const decoySlider = document.getElementById('decoyPriceSlider');
    const decoySliderLabel = document.getElementById('decoySliderLabel');
    const meterText = document.getElementById('decoyMeterText');

    const priceStarter = document.getElementById('priceStarter');
    const pricePro = document.getElementById('pricePro');
    const priceUltra = document.getElementById('priceUltra');

    const unitStarter = document.getElementById('unitStarter');
    const unitPro = document.getElementById('unitPro');
    const unitUltra = document.getElementById('unitUltra');

    const reveal = document.getElementById('reveal-chap-1');
    const badge = document.getElementById('badge-chap-1');
    const verdict = document.getElementById('verdict-chap-1');

    function render() {
      const { choice, decoyHidden, billing, showUnitEcon, decoyPrice } = ctx.state.anchor;
      const mult = billing === 'annual' ? 0.67 : 1;

      const sPrice = Math.max(2, Math.round(4 * mult));
      const pPrice = Math.max(8, Math.round(15 * mult));
      const uPrice = Math.max(pPrice + 1, Math.round(decoyPrice * mult));

      priceStarter.textContent = `$${sPrice}`;
      pricePro.textContent = `$${pPrice}`;
      priceUltra.textContent = `$${uPrice}`;

      unitStarter.textContent = `$${(sPrice / 15).toFixed(2)} / GB`;
      unitPro.textContent = `$${(pPrice / 500).toFixed(3)} / GB`;
      unitUltra.textContent = `$${(uPrice / 550).toFixed(3)} / GB`;

      [unitStarter, unitPro, unitUltra].forEach((el) => {
        el.hidden = !showUnitEcon;
      });
      toggleUnitBtn.classList.toggle('is-active', showUnitEcon);
      toggleUnitBtn.textContent = showUnitEcon ? 'Hide $/GB Math' : 'Reveal $/GB Math';

      document.querySelectorAll('[data-billing]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.billing === billing);
      });

      document.querySelectorAll('.plan-card').forEach((card) => {
        card.classList.toggle('is-picked', card.dataset.plan === choice);
      });

      grid.classList.toggle('decoy-hidden', decoyHidden);
      ultraCard.classList.toggle('is-hidden-decoy', decoyHidden);
      toggleDecoyBtn.classList.toggle('is-active', decoyHidden);
      toggleDecoyBtn.textContent = decoyHidden ? 'Show Decoy Card' : 'Hide Decoy Card';

      decoySlider.value = decoyPrice;
      decoySliderLabel.textContent = `$${uPrice}/mo`;

      if (decoyHidden) {
        meterText.innerHTML = `<strong>Framing Check:</strong> Without $${uPrice} beside it, $${pPrice} looks nearly 4× costlier than Starter.`;
      } else {
        const diff = uPrice - pPrice;
        meterText.innerHTML = `<strong>Framing Check:</strong> Studio Ultra sits just $${diff} above Pro Max—making $${pPrice} look generous.`;
      }

      if (choice) {
        reveal.classList.add('is-open');
        if (choice === 'pro') {
          badge.textContent = 'PULLED TO THE MIDDLE';
          verdict.textContent = `You picked Pro Max ($${pPrice}/mo)! Next to a $${uPrice} decoy for only +50 GB, Pro Max looks like an obvious win.`;
        } else if (choice === 'starter') {
          badge.textContent = 'ANCHOR RESISTED';
          verdict.textContent = 'Minimalist instinct! You ignored the highlighted middle magnet and picked only what you truly needed.';
        } else {
          badge.textContent = 'TOP-ANCHOR PICK';
          verdict.textContent = `You went straight for Studio Ultra ($${uPrice}/mo)! Even with weak GB-per-dollar value, top anchors still signal "complete" to many buyers.`;
        }
      } else {
        reveal.classList.remove('is-open');
      }
    }

    document.querySelectorAll('.plan-card').forEach((card) => {
      card.addEventListener('click', () => {
        const firstTime = !ctx.state.anchor.choice;
        ctx.state.anchor.choice = card.dataset.plan;
        ctx.saveState();
        render();
        ctx.updateHUD();
        ctx.audio.play(firstTime ? 'reveal' : 'click');
      });
    });

    document.querySelectorAll('[data-billing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.state.anchor.billing = btn.dataset.billing;
        ctx.saveState();
        render();
        ctx.audio.play('click');
      });
    });

    toggleUnitBtn.addEventListener('click', () => {
      ctx.state.anchor.showUnitEcon = !ctx.state.anchor.showUnitEcon;
      ctx.saveState();
      render();
      ctx.audio.play('xray');
    });

    toggleDecoyBtn.addEventListener('click', () => {
      ctx.state.anchor.decoyHidden = !ctx.state.anchor.decoyHidden;
      ctx.saveState();
      render();
      ctx.audio.play('click');
    });

    decoySlider.addEventListener('input', (e) => {
      ctx.state.anchor.decoyPrice = Number(e.target.value);
      ctx.saveState();
      render();
      ctx.audio.play('tick');
    });

    ctx.registerReset(render);
    render();
  }

  /* ---------- LAB 02: THE 12-BUTTON MAZE (3 ROUNDS) ---------- */
  function initMazeLab(ctx) {
    const stage = document.getElementById('mazeStage');
    const timerEl = document.getElementById('mazeTimer');
    const feedbackEl = document.getElementById('mazeFeedback');
    const reveal = document.getElementById('reveal-chap-2');
    const badge = document.getElementById('badge-chap-2');
    const verdict = document.getElementById('verdict-chap-2');
    const barClutter = document.getElementById('barClutter');
    const barGrouped = document.getElementById('barGrouped');
    const barClarity = document.getElementById('barClarity');
    const timeClutterLabel = document.getElementById('timeClutterLabel');
    const timeGroupedLabel = document.getElementById('timeGroupedLabel');
    const timeClarityLabel = document.getElementById('timeClarityLabel');
    const misclickNote = document.getElementById('mazeMisclickNote');
    const replayBtn = document.getElementById('replayMazeBtn');

    const TONES = ['tone-a', 'tone-b', 'tone-c', 'tone-d'];
    let rafId = null;
    let startPerf = 0;
    let r1Ms = null;
    let r2Ms = null;
    let misclicks = 0;

    function shuffle(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function startTick() {
      cancelAnimationFrame(rafId);
      startPerf = performance.now();
      const tick = () => {
        timerEl.textContent = `${((performance.now() - startPerf) / 1000).toFixed(2)}s`;
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    function stopTick() {
      cancelAnimationFrame(rafId);
      return Math.round(performance.now() - startPerf);
    }

    function startRound1() {
      misclicks = 0;
      feedbackEl.textContent = 'Round 1/3: Scan 12 competing buttons for Export PDF';
      const grid = document.createElement('div');
      grid.className = 'maze-grid-12';

      shuffle(DATA.clutterLabels).forEach((label, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `maze-btn ${TONES[idx % TONES.length]}`;
        btn.textContent = label;
        btn.addEventListener('click', () => {
          if (label === 'Export PDF') {
            r1Ms = stopTick();
            ctx.audio.play('click');
            showBetweenRounds(
              `Round 1 complete: <strong>${(r1Ms / 1000).toFixed(2)}s</strong> in flat chaos.`,
              'Now try the same 12 buttons grouped into 3 smart categories.',
              'Start Round 2 (Grouped) →',
              startRound2
            );
          } else {
            misclicks += 1;
            btn.classList.remove('is-wrong');
            void btn.offsetWidth;
            btn.classList.add('is-wrong');
            feedbackEl.textContent = `Wrong tap ("${label}") — keep scanning for Export PDF!`;
            ctx.audio.play('error');
          }
        });
        grid.appendChild(btn);
      });

      stage.innerHTML = '';
      stage.appendChild(grid);
      startTick();
    }

    function showBetweenRounds(line1, line2, btnText, nextFn) {
      feedbackEl.textContent = '';
      stage.innerHTML = `
        <div class="maze-intro">
          <p>${line1}<br />${line2}</p>
          <button type="button" class="btn-primary" id="mazeNextStepBtn">${btnText}</button>
        </div>
      `;
      document.getElementById('mazeNextStepBtn').addEventListener('click', () => {
        ctx.audio.play('click');
        nextFn();
      });
    }

    function startRound2() {
      feedbackEl.textContent = 'Round 2/3: Same 12 actions, organized into 3 clean groups';
      const groups = [
        { title: 'Document', items: ['Save Draft', 'Rename File', 'Duplicate', 'Archive'] },
        { title: 'Output', items: ['Export CSV', 'Export PDF', 'Print View', 'Compress'] },
        { title: 'Cloud', items: ['Share Link', 'Upload Cloud', 'Sync Now', 'Preview'] }
      ];

      const wrapper = document.createElement('div');
      wrapper.className = 'maze-grouped-grid';

      groups.forEach((grp) => {
        const box = document.createElement('div');
        box.className = 'maze-group-box';
        const heading = document.createElement('div');
        heading.className = 'maze-group-title';
        heading.textContent = grp.title;
        box.appendChild(heading);

        shuffle(grp.items).forEach((label) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'maze-btn';
          btn.textContent = label;
          btn.addEventListener('click', () => {
            if (label === 'Export PDF') {
              r2Ms = stopTick();
              ctx.audio.play('click');
              showBetweenRounds(
                `Round 2 complete: <strong>${(r2Ms / 1000).toFixed(2)}s</strong> with smart chunking.`,
                'Final round: strip away the other 10 buttons completely.',
                'Start Round 3 (2-Btn Clarity) →',
                startRound3
              );
            } else {
              misclicks += 1;
              btn.classList.remove('is-wrong');
              void btn.offsetWidth;
              btn.classList.add('is-wrong');
              feedbackEl.textContent = 'Check under the Output group!';
              ctx.audio.play('error');
            }
          });
          box.appendChild(btn);
        });
        wrapper.appendChild(box);
      });

      stage.innerHTML = '';
      stage.appendChild(wrapper);
      startTick();
    }

    function startRound3() {
      feedbackEl.textContent = 'Round 3/3: Pure 2-button hierarchy';
      const grid = document.createElement('div');
      grid.className = 'maze-grid-2';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'maze-clean-cancel';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.addEventListener('click', () => {
        feedbackEl.textContent = 'Tap the primary Export PDF button!';
        ctx.audio.play('error');
      });

      const primaryBtn = document.createElement('button');
      primaryBtn.type = 'button';
      primaryBtn.className = 'maze-clean-primary';
      primaryBtn.textContent = 'Export PDF';
      primaryBtn.addEventListener('click', () => {
        const r3Ms = stopTick();
        ctx.state.maze = {
          round1Ms: r1Ms,
          round2Ms: r2Ms,
          round3Ms: r3Ms,
          misclicks
        };
        ctx.saveState();
        render();
        ctx.updateHUD();
        ctx.audio.play('reveal');
      });

      grid.appendChild(cancelBtn);
      grid.appendChild(primaryBtn);
      stage.innerHTML = '';
      stage.appendChild(grid);
      startTick();
    }

    function render() {
      const { round1Ms, round2Ms, round3Ms, misclicks: mClicks } = ctx.state.maze;
      if (!round1Ms || !round2Ms || !round3Ms) {
        reveal.classList.remove('is-open');
        timerEl.textContent = '0.00s';
        feedbackEl.textContent = '';
        stage.innerHTML = `
          <div class="maze-intro">
            <p>
              <strong>Round 1:</strong> Unsorted 12-button chaos.<br />
              <strong>Round 2:</strong> Same 12 buttons chunked into 3 groups.<br />
              <strong>Round 3:</strong> Pure 2-button clarity.
            </p>
            <button type="button" class="btn-primary" id="startMazeBtn">
              Start 3-Round Reaction Test
            </button>
          </div>
        `;
        document.getElementById('startMazeBtn').addEventListener('click', () => {
          ctx.audio.play('click');
          startRound1();
        });
        return;
      }

      const s1 = round1Ms / 1000;
      const s2 = round2Ms / 1000;
      const s3 = round3Ms / 1000;
      timerEl.textContent = `${s3.toFixed(2)}s`;
      feedbackEl.textContent = 'All 3 sprints logged below!';

      stage.innerHTML = `
        <div class="maze-intro">
          <p>
            Chaos: <strong>${s1.toFixed(2)}s</strong> &nbsp;•&nbsp;
            Grouped: <strong>${s2.toFixed(2)}s</strong> &nbsp;•&nbsp;
            Clarity: <strong>${s3.toFixed(2)}s</strong>
          </p>
          <button type="button" class="btn-secondary" id="stageReplayBtn">Run Another Sprint ↻</button>
        </div>
      `;
      document.getElementById('stageReplayBtn').addEventListener('click', () => {
        ctx.audio.play('click');
        startRound1();
      });

      reveal.classList.add('is-open');
      const maxMs = Math.max(round1Ms, round2Ms, round3Ms, 1);
      requestAnimationFrame(() => {
        barClutter.style.width = `${Math.max(12, (round1Ms / maxMs) * 100)}%`;
        barGrouped.style.width = `${Math.max(12, (round2Ms / maxMs) * 100)}%`;
        barClarity.style.width = `${Math.max(12, (round3Ms / maxMs) * 100)}%`;
      });

      timeClutterLabel.textContent = `${s1.toFixed(2)}s`;
      timeGroupedLabel.textContent = `${s2.toFixed(2)}s`;
      timeClarityLabel.textContent = `${s3.toFixed(2)}s`;

      const speedup = round1Ms / Math.max(1, round3Ms);
      if (speedup >= 1.2) {
        badge.textContent = `${speedup.toFixed(1)}x FASTER IN CLARITY`;
        verdict.textContent = `Pure 2-button hierarchy ran ${speedup.toFixed(1)}x faster than unsorted clutter (${s1.toFixed(2)}s → ${s3.toFixed(2)}s), while smart grouping scored ${s2.toFixed(2)}s.`;
      } else {
        badge.textContent = 'LIGHTNING REFLEX';
        verdict.textContent = `Fast eyes! You cleared Round 1 in ${s1.toFixed(2)}s and Round 3 in ${s3.toFixed(2)}s—notice how effortless Round 2 and Round 3 felt.`;
      }

      misclickNote.textContent =
        mClicks > 0 ? `Wrong-button slips: ${mClicks}` : 'Zero misclicks across all 3 rounds';
    }

    replayBtn.addEventListener('click', () => {
      ctx.audio.play('click');
      startRound1();
    });

    ctx.registerReset(() => {
      cancelAnimationFrame(rafId);
      r1Ms = null;
      r2Ms = null;
      misclicks = 0;
      render();
    });
    render();
  }

  /* ---------- LAB 03: THE SNEAKY DEFAULT & CONFIRM-SHAMING ---------- */
  function initDefaultsLab(ctx) {
    const mockModal = document.getElementById('mockModal');
    const mockDesignBadge = document.getElementById('mockDesignBadge');
    const mockTitle = document.getElementById('mockModalTitle');
    const mockDesc = document.getElementById('mockModalDesc');
    const darkActions = document.getElementById('darkPatternActions');
    const ethicalActions = document.getElementById('ethicalActions');
    const prefsDrawer = document.getElementById('prefsDrawer');

    const acceptBtn = document.getElementById('acceptAllTrapBtn');
    const openPrefsBtn = document.getElementById('openPrefsBtn');
    const savePrefsBtn = document.getElementById('savePrefsBtn');
    const ethicalEssentialBtn = document.getElementById('ethicalEssentialBtn');
    const ethicalAcceptBtn = document.getElementById('ethicalAcceptBtn');
    const resetModalBtn = document.getElementById('resetModalBtn');

    const frictionCostLabel = document.getElementById('frictionCostLabel');
    const optOutCostLabel = document.getElementById('optOutCostLabel');
    const reveal = document.getElementById('reveal-chap-3');
    const badge = document.getElementById('badge-chap-3');
    const verdict = document.getElementById('verdict-chap-3');

    function render() {
      const { choice, turnedOffCount, variant } = ctx.state.defaults;

      mockModal.classList.toggle('is-ethical', variant === 'ethical');
      darkActions.hidden = variant === 'ethical';
      ethicalActions.hidden = variant !== 'ethical';

      document.querySelectorAll('[data-modal-variant]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.modalVariant === variant);
      });

      if (variant === 'ethical') {
        mockDesignBadge.textContent = 'HONEST DESIGN';
        mockTitle.textContent = 'Choose what you actually want to share';
        mockDesc.textContent =
          'Core app features work either way. Optional extras start OFF unless you toggle them on.';
        prefsDrawer.hidden = false;
        document.querySelectorAll('.sneaky-toggle').forEach((cb) => {
          cb.checked = false;
        });
        frictionCostLabel.textContent = 'Opt-in cost: 1 clear tap';
        optOutCostLabel.textContent = 'Opt-out cost: 1 equal tap';
      } else if (variant === 'shame') {
        mockDesignBadge.textContent = 'CONFIRM-SHAMING';
        mockTitle.textContent = 'Wait—keep your feed supercharged!';
        mockDesc.textContent =
          'Accept everything now so you never fall behind on curated updates and smart tips.';
        acceptBtn.textContent = 'Yes, I want the smartest experience ✨';
        openPrefsBtn.textContent = 'No thanks, I prefer a boring, slower feed';
        frictionCostLabel.textContent = 'Opt-in cost: 1 bright tap';
        optOutCostLabel.textContent = 'Reject style: Guilt-trip copy';
      } else {
        mockDesignBadge.textContent = 'ASYMMETRIC NUDGE';
        mockTitle.textContent = 'Make your feed smarter before entering!';
        mockDesc.textContent =
          'Keep personalized discovery active, unlock instant partner alerts, and let us tune everything automatically for a smoother experience.';
        acceptBtn.textContent = 'Accept All & Continue ✨';
        openPrefsBtn.textContent = 'Manage preferences';
        frictionCostLabel.textContent = 'Opt-in cost: 1 tap';
        optOutCostLabel.textContent = 'Full opt-out cost: 5 taps';
      }

      if (choice) {
        reveal.classList.add('is-open');
        if (choice === 'accepted_all') {
          badge.textContent = 'CAUGHT BY THE GLOW';
          verdict.textContent =
            'High-contrast glow + zero friction nudged you into accepting 3 hidden extras in a single click.';
        } else {
          badge.textContent = 'FRICTION FIGHTER';
          verdict.textContent =
            turnedOffCount > 0
              ? `Sharp eyes! You hunted down the buried link and switched off ${turnedOffCount} of 3 pre-checked defaults.`
              : 'You paused and inspected the hidden settings drawer instead of blindly tapping Accept All!';
        }
      } else {
        reveal.classList.remove('is-open');
      }
    }

    acceptBtn.addEventListener('click', () => {
      const firstTime = !ctx.state.defaults.choice;
      ctx.state.defaults.choice = 'accepted_all';
      ctx.state.defaults.turnedOffCount = 0;
      ctx.saveState();
      render();
      ctx.updateHUD();
      ctx.audio.play(firstTime ? 'reveal' : 'click');
    });

    openPrefsBtn.addEventListener('click', () => {
      if (ctx.state.defaults.variant === 'shame') {
        const firstTime = !ctx.state.defaults.choice;
        ctx.state.defaults.choice = 'customized';
        ctx.state.defaults.turnedOffCount = 3;
        ctx.saveState();
        render();
        ctx.updateHUD();
        ctx.audio.play(firstTime ? 'reveal' : 'click');
        ctx.showToast('You clicked past the guilt-trip copy!');
        return;
      }
      prefsDrawer.hidden = !prefsDrawer.hidden;
      ctx.audio.play('click');
    });

    savePrefsBtn.addEventListener('click', () => {
      const toggles = Array.from(document.querySelectorAll('.sneaky-toggle'));
      const turnedOff = toggles.filter((cb) => !cb.checked).length;
      const firstTime = !ctx.state.defaults.choice;
      ctx.state.defaults.choice = 'customized';
      ctx.state.defaults.turnedOffCount = turnedOff;
      ctx.saveState();
      render();
      ctx.updateHUD();
      ctx.audio.play(firstTime ? 'reveal' : 'click');
    });

    ethicalEssentialBtn.addEventListener('click', () => {
      ctx.showToast('Honest UI: Essential Only saved in 1 tap!');
      ctx.audio.play('click');
    });

    ethicalAcceptBtn.addEventListener('click', () => {
      ctx.showToast('Honest UI: Optional choices saved cleanly!');
      ctx.audio.play('click');
    });

    document.querySelectorAll('[data-modal-variant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.state.defaults.variant = btn.dataset.modalVariant;
        if (ctx.state.defaults.variant !== 'ethical') {
          prefsDrawer.hidden = true;
        }
        ctx.saveState();
        render();
        ctx.audio.play('click');
      });
    });

    resetModalBtn.addEventListener('click', () => {
      ctx.state.defaults.variant = 'darkpattern';
      prefsDrawer.hidden = true;
      document.querySelectorAll('.sneaky-toggle').forEach((cb) => {
        cb.checked = true;
      });
      ctx.saveState();
      render();
      ctx.audio.play('click');
      ctx.showToast('Prompt restored to Dark Pattern mode');
    });

    ctx.registerReset(() => {
      prefsDrawer.hidden = true;
      document.querySelectorAll('.sneaky-toggle').forEach((cb) => {
        cb.checked = true;
      });
      render();
    });
    render();
  }

  /* ---------- LAB 04: SLOT-MACHINE SCROLL (VARIABLE REWARDS) ---------- */
  function initLoopLab(ctx) {
    const pullBtn = document.getElementById('pullCardBtn');
    const pullCounter = document.getElementById('pullCounter');
    const preview = document.getElementById('rewardCardPreview');
    const rarityEl = document.getElementById('rewardRarity');
    const headlineEl = document.getElementById('rewardHeadline');
    const subEl = document.getElementById('rewardSub');
    const sparkEl = document.getElementById('dopamineSpark');
    const liveNote = document.getElementById('loopLiveNote');
    const confettiBox = document.getElementById('confettiBurst');
    const reveal = document.getElementById('reveal-chap-4');
    const badge = document.getElementById('badge-chap-4');
    const verdict = document.getElementById('verdict-chap-4');

    function spawnConfetti() {
      confettiBox.innerHTML = '';
      const palette = ['#22d3ee', '#a78bfa', '#fb7185', '#a3e635', '#fbbf24'];
      for (let i = 0; i < 20; i++) {
        const dot = document.createElement('span');
        dot.className = 'confetti-dot';
        dot.style.left = `${48 + (Math.random() * 20 - 10)}%`;
        dot.style.top = '44%';
        dot.style.background = palette[i % palette.length];
        dot.style.setProperty('--dx', `${(Math.random() - 0.5) * 250}px`);
        dot.style.setProperty('--dy', `${(Math.random() - 0.65) * 185}px`);
        confettiBox.appendChild(dot);
      }
    }

    function render(justPulled) {
      const { pulls, mode, sparkPoints, foundRarities } = ctx.state.loop;

      document.querySelectorAll('[data-feed-mode]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.feedMode === mode);
      });

      document.querySelectorAll('#rarityCollection .coll-badge').forEach((el) => {
        el.classList.toggle('is-found', foundRarities.includes(el.dataset.rarity));
      });

      if (pulls === 0) {
        rarityEl.textContent = 'READY TO PULL';
        headlineEl.textContent = 'Deck waiting for your first pull';
        subEl.textContent =
          'Every pull reveals a micro-drop. Watch how uncertainty keeps thumbs tapping.';
        preview.classList.remove('rarity-jackpot');
        pullCounter.textContent = 'Pulls: 0 (Need 3 to decode)';
        sparkEl.setAttribute('points', '10,74');
        liveNote.textContent = 'Pull #1 starts the anticipation curve...';
        reveal.classList.remove('is-open');
        return;
      }

      const pool = mode === 'predictable' ? DATA.predictableDrops : DATA.variableDrops;
      const drop = pool[(pulls - 1) % pool.length];

      rarityEl.textContent = drop.badge;
      headlineEl.textContent = drop.title;
      subEl.textContent = drop.sub;
      preview.classList.toggle('rarity-jackpot', Boolean(drop.jackpot));

      if (justPulled) {
        preview.classList.remove('is-popping');
        void preview.offsetWidth;
        preview.classList.add('is-popping');
        if (drop.jackpot) spawnConfetti();
      }

      pullCounter.textContent =
        pulls < 3 ? `Pulls: ${pulls} (${3 - pulls} more to decode)` : `Pulls: ${pulls} (Lab decoded ✓)`;

      const recent = sparkPoints.slice(-9);
      const stepX = recent.length > 1 ? 260 / (recent.length - 1) : 0;
      sparkEl.setAttribute(
        'points',
        recent.map((y, idx) => `${(10 + idx * stepX).toFixed(1)},${y}`).join(' ')
      );

      liveNote.textContent =
        mode === 'predictable'
          ? `Predictable Mode (#${pulls}): Steady line, zero spike.`
          : `Variable Mode (#${pulls}): ${drop.badge} plotted!`;

      if (pulls >= 3) {
        reveal.classList.add('is-open');
        badge.textContent = pulls >= 5 ? `${pulls} PULLS — HOOK CONFIRMED` : 'LOOP DECODED';
        verdict.textContent =
          pulls >= 5
            ? `You kept pulling ${pulls} times! Even after seeing the slot-machine pattern, curiosity kept the curve jumping.`
            : 'Contrast between quiet cards and surprise jackpots turns ordinary taps into a habit loop. Switch to Predictable Mode to feel how fast the itch fades!';
      }
    }

    document.querySelectorAll('[data-feed-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.state.loop.mode = btn.dataset.feedMode;
        ctx.saveState();
        render(false);
        ctx.audio.play('click');
      });
    });

    pullBtn.addEventListener('click', () => {
      const prevPulls = ctx.state.loop.pulls;
      ctx.state.loop.pulls += 1;
      const pool =
        ctx.state.loop.mode === 'predictable' ? DATA.predictableDrops : DATA.variableDrops;
      const drop = pool[(ctx.state.loop.pulls - 1) % pool.length];

      ctx.state.loop.sparkPoints.push(drop.spike);
      if (ctx.state.loop.sparkPoints.length > 12) ctx.state.loop.sparkPoints.shift();

      if (drop.rarity && !ctx.state.loop.foundRarities.includes(drop.rarity)) {
        ctx.state.loop.foundRarities.push(drop.rarity);
      }

      ctx.saveState();
      render(true);
      ctx.updateHUD();

      if (drop.jackpot) ctx.audio.play('jackpot');
      else if (prevPulls === 2) ctx.audio.play('reveal');
      else ctx.audio.play('click');
    });

    ctx.registerReset(() => render(false));
    render(false);
  }

  /* ---------- LAB 05: THE TICKING CLOCK (SCARCITY & URGENCY) ---------- */
  function initUrgencyLab(ctx) {
    const card = document.getElementById('scarcityCard');
    const timerPill = document.getElementById('urgentTimerPill');
    const socialPill = document.getElementById('socialProofPill');
    const stockLabel = document.getElementById('stockLabel');
    const stockPctLabel = document.getElementById('stockPercentLabel');
    const stockFill = document.getElementById('stockFill');

    const grabBtn = document.getElementById('grabUrgentBtn');
    const pauseBtn = document.getElementById('pauseInspectBtn');
    const stripTimerBtn = document.getElementById('stripTimerBtn');
    const stripSocialBtn = document.getElementById('stripSocialBtn');
    const stripStockBtn = document.getElementById('stripStockBtn');

    const reveal = document.getElementById('reveal-chap-5');
    const badge = document.getElementById('badge-chap-5');
    const verdict = document.getElementById('verdict-chap-5');

    let secondsLeft = 167;
    setInterval(() => {
      secondsLeft = secondsLeft > 1 ? secondsLeft - 1 : 167;
      const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
      const s = String(secondsLeft % 60).padStart(2, '0');
      const liveClock = document.getElementById('countdownClock');
      if (!ctx.state.urgency.stripTimer && liveClock) {
        liveClock.textContent = `${m}:${s}`;
      }
    }, 1000);

    function render() {
      const { choice, stripTimer, stripSocial, stripStock } = ctx.state.urgency;
      const allStripped = stripTimer && stripSocial && stripStock;

      card.classList.toggle('is-calm', allStripped);
      timerPill.classList.toggle('is-stripped', stripTimer);
      if (stripTimer) {
        timerPill.textContent = '✓ Open enrollment all week';
      } else {
        const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
        const s = String(secondsLeft % 60).padStart(2, '0');
        timerPill.innerHTML = `⏱ ENDS IN <span id="countdownClock">${m}:${s}</span>`;
      }

      socialPill.hidden = stripSocial;
      stockFill.classList.toggle('is-calm', stripStock);
      if (stripStock) {
        stockLabel.style.color = 'var(--accent-4)';
        stockLabel.textContent = 'Seats available • Standard $12 pass';
        stockPctLabel.textContent = '45% Filled';
      } else {
        stockLabel.style.color = 'var(--accent-3)';
        stockLabel.textContent = 'HURRY: Only 2 seats left at $12!';
        stockPctLabel.textContent = '88% Claimed';
      }

      stripTimerBtn.classList.toggle('is-active', stripTimer);
      stripSocialBtn.classList.toggle('is-active', stripSocial);
      stripStockBtn.classList.toggle('is-active', stripStock);

      if (choice) {
        reveal.classList.add('is-open');
        if (choice === 'grabbed') {
          badge.textContent = 'URGENCY TRIGGERED';
          verdict.textContent =
            'You moved fast before the timer ran out! Notice that the countdown quietly loops back to 02:47—a classic manufactured deadline.';
        } else {
          badge.textContent = 'CALM INSPECTOR';
          verdict.textContent =
            'Nice pause! Questioning whether a digital workshop really has "2 seats left" breaks the spell of artificial FOMO.';
        }
      } else {
        reveal.classList.remove('is-open');
      }
    }

    grabBtn.addEventListener('click', () => {
      const first = !ctx.state.urgency.choice;
      ctx.state.urgency.choice = 'grabbed';
      ctx.saveState();
      render();
      ctx.updateHUD();
      ctx.audio.play(first ? 'reveal' : 'click');
    });

    pauseBtn.addEventListener('click', () => {
      const first = !ctx.state.urgency.choice;
      ctx.state.urgency.choice = 'paused';
      ctx.saveState();
      render();
      ctx.updateHUD();
      ctx.audio.play(first ? 'reveal' : 'click');
    });

    stripTimerBtn.addEventListener('click', () => {
      ctx.state.urgency.stripTimer = !ctx.state.urgency.stripTimer;
      ctx.saveState();
      render();
      ctx.audio.play('click');
    });

    stripSocialBtn.addEventListener('click', () => {
      ctx.state.urgency.stripSocial = !ctx.state.urgency.stripSocial;
      ctx.saveState();
      render();
      ctx.audio.play('click');
    });

    stripStockBtn.addEventListener('click', () => {
      ctx.state.urgency.stripStock = !ctx.state.urgency.stripStock;
      ctx.saveState();
      render();
      ctx.audio.play('click');
    });

    ctx.registerReset(render);
    render();
  }

  /* ---------- LAB 06: ENDLESS FEED VS STOPPING CUE ---------- */
  function initScrollLab(ctx) {
    const viewport = document.getElementById('miniPhoneViewport');
    const modeTitle = document.getElementById('phoneModeTitle');
    const cardCountLabel = document.getElementById('phoneCardCount');
    const thumbPxEl = document.getElementById('thumbPx');
    const cardsPassedEl = document.getElementById('cardsPassed');
    const nudgeBtn = document.getElementById('nudgeScrollBtn');

    const reveal = document.getElementById('reveal-chap-6');
    const badge = document.getElementById('badge-chap-6');
    const verdict = document.getElementById('verdict-chap-6');

    function renderFeedItems() {
      const { mode, cardsLoaded, pxTravelled, decoded } = ctx.state.scrollLab;
      const items = [];
      for (let i = 0; i < cardsLoaded; i++) {
        const card = DATA.miniFeedCards[i % DATA.miniFeedCards.length];
        items.push(`
          <div class="mini-feed-item">
            <small>#${i + 1} • ${card.tag} • ${card.read}</small>
            <h4>${card.title}</h4>
          </div>
        `);
      }

      if (mode === 'mindful') {
        items.push(`
          <div class="stopping-cue-card">
            <strong style="display:block; margin-bottom:4px;">You're caught up ✓</strong>
            <span style="font-size:0.8rem; color:var(--ink-secondary); display:block; margin-bottom:10px;">
              Natural stopping cue reached. Take a breath—or intentionally load 4 more.
            </span>
            <button type="button" class="mini-btn" id="mindfulLoadMoreBtn">Load Next 4 Cards</button>
          </div>
        `);
      }

      viewport.innerHTML = items.join('');
      const mindfulBtn = document.getElementById('mindfulLoadMoreBtn');
      if (mindfulBtn) {
        mindfulBtn.addEventListener('click', () => {
          ctx.state.scrollLab.cardsLoaded += 4;
          ctx.state.scrollLab.decoded = true;
          ctx.saveState();
          renderFeedItems();
          ctx.updateHUD();
          ctx.audio.play('click');
        });
      }

      modeTitle.textContent = mode === 'infinite' ? 'FEED: INFINITE LOOP' : 'FEED: MINDFUL PAGE';
      cardCountLabel.textContent = `${cardsLoaded} cards`;
      cardsPassedEl.textContent = String(cardsLoaded);
      thumbPxEl.textContent = `${pxTravelled} px`;

      document.querySelectorAll('[data-scroll-mode]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.scrollMode === mode);
      });

      if (decoded) {
        reveal.classList.add('is-open');
        badge.textContent = mode === 'mindful' ? 'STOPPING CUE ACTIVE' : 'INFINITE GLIDE LOGGED';
        verdict.textContent = `You glided past ${cardsLoaded} cards (${pxTravelled} px inside the mini viewport). Switch between Infinite Scroll and Mindful Page Cue to feel how one intentional break restores control!`;
      } else {
        reveal.classList.remove('is-open');
      }
    }

    viewport.addEventListener('scroll', () => {
      const s = ctx.state.scrollLab;
      const top = Math.round(viewport.scrollTop);
      if (top > s.pxTravelled) {
        s.pxTravelled = top;
      }

      // Auto-append in infinite mode near bottom
      if (
        s.mode === 'infinite' &&
        viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 28 &&
        s.cardsLoaded < 32
      ) {
        s.cardsLoaded += 3;
        const wasDecoded = s.decoded;
        s.decoded = true;
        ctx.saveState();
        renderFeedItems();
        ctx.updateHUD();
        if (!wasDecoded) ctx.audio.play('reveal');
      } else {
        thumbPxEl.textContent = `${s.pxTravelled} px`;
        if (s.pxTravelled >= 120 && !s.decoded) {
          s.decoded = true;
          ctx.saveState();
          renderFeedItems();
          ctx.updateHUD();
          ctx.audio.play('reveal');
        }
      }
    }, { passive: true });

    nudgeBtn.addEventListener('click', () => {
      const s = ctx.state.scrollLab;
      const wasDecoded = s.decoded;
      if (s.mode === 'infinite') {
        s.cardsLoaded = Math.min(32, s.cardsLoaded + 3);
      }
      s.pxTravelled += 180;
      s.decoded = true;
      ctx.saveState();
      renderFeedItems();
      viewport.scrollTop = viewport.scrollHeight;
      ctx.updateHUD();
      ctx.audio.play(wasDecoded ? 'click' : 'reveal');
    });

    document.querySelectorAll('[data-scroll-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.state.scrollLab.mode = btn.dataset.scrollMode;
        ctx.state.scrollLab.decoded = true;
        ctx.saveState();
        renderFeedItems();
        ctx.updateHUD();
        ctx.audio.play('click');
      });
    });

    ctx.registerReset(() => {
      viewport.scrollTop = 0;
      renderFeedItems();
    });
    renderFeedItems();
  }

  return {
    initAll(ctx) {
      initAnchorLab(ctx);
      initMazeLab(ctx);
      initDefaultsLab(ctx);
      initLoopLab(ctx);
      initUrgencyLab(ctx);
      initScrollLab(ctx);
    }
  };
})();
