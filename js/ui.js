/* ============================================================================
   AMOR BAJO CERO — UI Controller, Persistence & Mobile Touch Support
   ============================================================================ */

(function () {
  'use strict';

  const { LEVEL_META, loadSave, writeSave, resetProgress } = window.ABC;

  function initUI(engine) {
    const save = loadSave();
    window.ABC.Audio.initFromSave(save);

    const els = {
      loading: document.getElementById('loading-overlay'),
      loadingFill: document.getElementById('loading-fill'),
      menu: document.getElementById('menu-screen'),
      levels: document.getElementById('levels-screen'),
      settings: document.getElementById('settings-screen'),
      credits: document.getElementById('credits-screen'),
      dedication: document.getElementById('dedication-screen'),
      hud: document.getElementById('hud'),
      hudHearts: document.getElementById('hud-hearts'),
      hudLabel: document.getElementById('hud-level-label'),
      hudFill: document.getElementById('hud-progress-fill'),
      hudMarker: document.getElementById('hud-progress-marker'),
      pause: document.getElementById('pause-overlay'),
      cinematicUi: document.getElementById('cinematic-ui'),
      banner: document.getElementById('level-banner'),
      bannerText: document.getElementById('level-banner-text'),
      touch: document.getElementById('touch-controls'),
      rotate: document.getElementById('rotate-overlay'),
      part1: document.getElementById('levels-part-1'),
      part2: document.getElementById('levels-part-2'),
      sliderMusic: document.getElementById('slider-music'),
      sliderSfx: document.getElementById('slider-sfx'),
      muteMusic: document.getElementById('btn-mute-music'),
      muteSfx: document.getElementById('btn-mute-sfx'),
      confirmReset: document.getElementById('confirm-reset-modal'),
    };

    const isTouchDevice = () =>
      ('ontouchstart' in window) ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
      window.matchMedia('(pointer: coarse)').matches;

    function updateOrientationHint() {
      const mobilePortrait = isTouchDevice() && window.innerHeight > window.innerWidth && window.innerWidth < 760;
      els.rotate.classList.toggle('hidden', !mobilePortrait);
    }
    window.addEventListener('resize', updateOrientationHint);
    window.addEventListener('orientationchange', updateOrientationHint);
    updateOrientationHint();

    function hideAllScreens() {
      els.menu.classList.add('hidden');
      els.levels.classList.add('hidden');
      els.settings.classList.add('hidden');
      els.credits.classList.add('hidden');
      els.dedication.classList.add('hidden');
      els.pause.classList.add('hidden');
      els.hud.classList.add('hidden');
      els.cinematicUi.classList.add('hidden');
      els.banner.classList.add('hidden');
      els.touch.classList.add('hidden');
      els.confirmReset.classList.add('hidden');
    }

    function showMenu() {
      hideAllScreens();
      els.menu.classList.remove('hidden');
      engine.enterMenu();
    }

    function renderLevelGrid() {
      els.part1.innerHTML = '';
      els.part2.innerHTML = '';
      LEVEL_META.forEach((meta) => {
        const unlocked = meta.id <= save.unlockedLevel;
        const done = save.completedLevels.includes(meta.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'level-card' + (done ? ' completed' : '');
        btn.disabled = !unlocked;
        btn.innerHTML =
          `<span class="level-num">${meta.id}</span>` +
          `<span class="level-name">${meta.name}</span>` +
          (done
            ? '<span class="level-badge done" title="Completado"></span>'
            : !unlocked
            ? '<span class="level-badge lock" title="Bloqueado"></span>'
            : '');
        if (unlocked) {
          btn.addEventListener('click', () => {
            window.ABC.Audio.unlock();
            window.ABC.Audio.sfxClick();
            startLevel(meta.id, false);
          });
        }
        (meta.part === 1 ? els.part1 : els.part2).appendChild(btn);
      });
    }

    function showBanner(text, ms) {
      els.bannerText.textContent = text;
      els.banner.classList.remove('hidden');
      setTimeout(() => els.banner.classList.add('hidden'), ms || 1800);
    }

    function enterPlayingUI() {
      hideAllScreens();
      els.hud.classList.remove('hidden');
      if (isTouchDevice()) els.touch.classList.remove('hidden');
    }

    function startLevel(id, playIntroIfNew) {
      hideAllScreens();
      if (playIntroIfNew && !save.introSeen && id === 1) {
        save.introSeen = true;
        writeSave(save);
        engine.playCinematic('intro', () => {
          enterPlayingUI();
          engine.loadLevel(1);
        });
        return;
      }
      enterPlayingUI();
      engine.loadLevel(id);
    }

    function syncAudioControls() {
      els.sliderMusic.value = Math.round(save.musicVolume * 100);
      els.sliderSfx.value = Math.round(save.sfxVolume * 100);
      els.muteMusic.textContent = save.musicMuted ? 'Silenciada' : 'Activa';
      els.muteMusic.classList.toggle('muted', save.musicMuted);
      els.muteSfx.textContent = save.sfxMuted ? 'Silenciados' : 'Activos';
      els.muteSfx.classList.toggle('muted', save.sfxMuted);
    }
    syncAudioControls();

    // ---- Unlock Web Audio on first user interaction ----
    const unlockOnce = () => {
      window.ABC.Audio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);

    // ---- Menu Buttons ----
    document.getElementById('btn-play').addEventListener('click', () => {
      window.ABC.Audio.unlock();
      window.ABC.Audio.sfxClick();
      if (!save.introSeen && save.unlockedLevel === 1 && save.completedLevels.length === 0) {
        startLevel(1, true);
      } else {
        startLevel(save.unlockedLevel, false);
      }
    });

    document.getElementById('btn-levels').addEventListener('click', () => {
      window.ABC.Audio.unlock();
      window.ABC.Audio.sfxClick();
      renderLevelGrid();
      hideAllScreens();
      els.levels.classList.remove('hidden');
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      window.ABC.Audio.unlock();
      window.ABC.Audio.sfxClick();
      syncAudioControls();
      hideAllScreens();
      els.settings.classList.remove('hidden');
    });

    document.getElementById('btn-credits').addEventListener('click', () => {
      window.ABC.Audio.unlock();
      window.ABC.Audio.sfxClick();
      hideAllScreens();
      els.credits.classList.remove('hidden');
    });

    document.querySelectorAll('[data-back="menu"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.ABC.Audio.sfxBack();
        showMenu();
      });
    });

    // ---- Audio Sliders & Mutes ----
    els.sliderMusic.addEventListener('input', () => {
      save.musicVolume = Number(els.sliderMusic.value) / 100;
      if (save.musicVolume > 0) save.musicMuted = false;
      window.ABC.Audio.setMusicVolume(save.musicVolume, save.musicMuted);
      writeSave(save);
      syncAudioControls();
    });
    els.sliderSfx.addEventListener('input', () => {
      save.sfxVolume = Number(els.sliderSfx.value) / 100;
      if (save.sfxVolume > 0) save.sfxMuted = false;
      window.ABC.Audio.setSfxVolume(save.sfxVolume, save.sfxMuted);
      writeSave(save);
      syncAudioControls();
    });
    els.muteMusic.addEventListener('click', () => {
      save.musicMuted = !save.musicMuted;
      window.ABC.Audio.setMusicVolume(save.musicVolume, save.musicMuted);
      writeSave(save);
      syncAudioControls();
      window.ABC.Audio.sfxClick();
    });
    els.muteSfx.addEventListener('click', () => {
      save.sfxMuted = !save.sfxMuted;
      window.ABC.Audio.setSfxVolume(save.sfxVolume, save.sfxMuted);
      writeSave(save);
      syncAudioControls();
      if (!save.sfxMuted) window.ABC.Audio.sfxClick();
    });

    // ---- Reset Progress Modal ----
    document.getElementById('btn-reset-save').addEventListener('click', () => {
      window.ABC.Audio.sfxClick();
      els.confirmReset.classList.remove('hidden');
    });
    document.getElementById('btn-reset-cancel').addEventListener('click', () => {
      window.ABC.Audio.sfxBack();
      els.confirmReset.classList.add('hidden');
    });
    document.getElementById('btn-reset-confirm').addEventListener('click', () => {
      resetProgress(save);
      window.ABC.Audio.sfxClick();
      els.confirmReset.classList.add('hidden');
      renderLevelGrid();
    });

    // ---- Pause & HUD ----
    document.getElementById('btn-pause').addEventListener('click', () => {
      window.ABC.Audio.sfxClick();
      engine.pause();
    });
    document.getElementById('btn-resume').addEventListener('click', () => {
      window.ABC.Audio.sfxClick();
      engine.resume();
    });
    document.getElementById('btn-restart').addEventListener('click', () => {
      window.ABC.Audio.sfxClick();
      els.pause.classList.add('hidden');
      enterPlayingUI();
      engine.restartLevel();
    });
    document.getElementById('btn-quit').addEventListener('click', () => {
      window.ABC.Audio.sfxBack();
      showMenu();
    });

    document.getElementById('btn-skip-cinematic').addEventListener('click', () => {
      engine.skipCinematic();
    });

    // ---- Dedication Screen Buttons ----
    document.getElementById('btn-ded-menu').addEventListener('click', () => {
      window.ABC.Audio.sfxClick();
      showMenu();
    });
    document.getElementById('btn-ded-credits').addEventListener('click', () => {
      window.ABC.Audio.sfxClick();
      hideAllScreens();
      els.credits.classList.remove('hidden');
    });

    // ---- Mobile Touch Controls (multi-touch safe!) ----
    function bindTouch(id, key) {
      const btn = document.getElementById(id);
      const down = (e) => {
        e.preventDefault();
        window.ABC.Audio.unlock();
        btn.classList.add('active');
        engine.setTouchInput(key, true);
      };
      const up = (e) => {
        e.preventDefault();
        btn.classList.remove('active');
        engine.setTouchInput(key, false);
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    }
    bindTouch('touch-left', 'left');
    bindTouch('touch-right', 'right');
    bindTouch('touch-run', 'run');
    bindTouch('touch-jump', 'jump');

    // ---- Engine Callbacks ----
    return {
      els,
      showMenu,
      onHudUpdate(info) {
        // Hearts
        const spans = els.hudHearts.children;
        for (let i = 0; i < spans.length; i++) {
          spans[i].className = 'hud-heart ' + (i < info.hearts ? 'full' : 'empty');
        }
        // Level label & progress bar
        els.hudLabel.textContent = `Nivel ${info.levelId} · ${info.levelName}`;
        const pct = (info.progress * 100).toFixed(1) + '%';
        els.hudFill.style.width = pct;
        els.hudMarker.style.left = pct;
      },
      onPauseChange(paused) {
        els.pause.classList.toggle('hidden', !paused);
        if (isTouchDevice()) els.touch.classList.toggle('hidden', paused);
      },
      onCinematicStart() {
        hideAllScreens();
        els.cinematicUi.classList.remove('hidden');
      },
      onCinematicEnd() {
        els.cinematicUi.classList.add('hidden');
      },
      onLevelComplete(levelId) {
        if (!save.completedLevels.includes(levelId)) {
          save.completedLevels.push(levelId);
        }
        if (levelId < 10 && save.unlockedLevel < levelId + 1) {
          save.unlockedLevel = levelId + 1;
        }
        if (levelId === 10) {
          save.gameCompleted = true;
        }
        writeSave(save);

        if (levelId === 5) {
          save.caveSeen = true;
          writeSave(save);
          engine.playCinematic('cave', () => {
            enterPlayingUI();
            engine.loadLevel(6);
            showBanner('Parte II · Cavernas congeladas', 2200);
          });
        } else if (levelId === 10) {
          engine.playCinematic('ending', () => {
            hideAllScreens();
            window.ABC.Audio.playMusic('finale');
            els.dedication.classList.remove('hidden');
          });
        } else {
          enterPlayingUI();
          engine.loadLevel(levelId + 1);
          showBanner(`Nivel ${levelId + 1} · ${LEVEL_META[levelId].name}`, 2000);
        }
      },
    };
  }

  window.ABC.initUI = initUI;
})();
