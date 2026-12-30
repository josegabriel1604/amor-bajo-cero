/* ============================================================================
   AMOR BAJO CERO — Asset Loader
   Loads crisp pixel-art spritesheets & dedication illustration.
   ============================================================================ */

(function () {
  'use strict';

  const MANIFEST = {
    protagonist: 'assets/sprites/protagonist.png',
    family: 'assets/sprites/family.png',
    enemies: 'assets/sprites/enemies.png',
    tiles: 'assets/sprites/tiles.png',
    props: 'assets/sprites/props.png',
    hud: 'assets/sprites/hud.png',
    particles: 'assets/effects/particles.png',
    dedication: 'assets/backgrounds/dedication.jpg',
  };

  const images = {};
  let loaded = false;

  function loadAll(onProgress) {
    const keys = Object.keys(MANIFEST);
    let done = 0;
    return Promise.all(
      keys.map(
        (key) =>
          new Promise((resolve) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => {
              images[key] = img;
              done += 1;
              if (onProgress) onProgress(done / keys.length);
              resolve(true);
            };
            img.onerror = () => {
              // Non-fatal: mark null so game still runs even if optional art is missing
              images[key] = null;
              done += 1;
              if (onProgress) onProgress(done / keys.length);
              resolve(false);
            };
            img.src = MANIFEST[key];
          })
      )
    ).then(() => {
      loaded = true;
      return images;
    });
  }

  function get(name) {
    return images[name] || null;
  }

  window.ABC.Assets = {
    loadAll,
    get,
    isLoaded: () => loaded,
    MANIFEST,
  };
})();
