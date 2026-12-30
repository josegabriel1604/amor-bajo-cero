/* ============================================================================
   AMOR BAJO CERO — Bootstrap Entry Point
   © 2026 Gabu
   ============================================================================ */

(function () {
  'use strict';

  function boot() {
    const canvas = document.getElementById('game-canvas');
    const loadingOverlay = document.getElementById('loading-overlay');
    const loadingFill = document.getElementById('loading-fill');

    const callbacks = {};
    const engine = new window.ABC.GameEngine(canvas, callbacks);
    const ui = window.ABC.initUI(engine);
    Object.assign(callbacks, ui);

    // Expose safe reference only for debugging/automated QA verification
    window.AMOR_BAJO_CERO = { engine, ui };

    window.ABC.Assets.loadAll((progress) => {
      loadingFill.style.width = Math.round(progress * 100) + '%';
    }).then(() => {
      setTimeout(() => {
        loadingOverlay.classList.add('hidden');
        ui.showMenu();
        engine.startLoop();
      }, 220);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
