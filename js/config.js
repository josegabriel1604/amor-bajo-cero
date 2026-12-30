/* ============================================================================
   AMOR BAJO CERO — Configuration, Constants & Persistence
   © 2026 Gabu
   ============================================================================ */

(function () {
  'use strict';

  const TILE = 32;

  // Logical game viewport (clean pixel-art 16:9 canvas scaled crisply to fit screen)
  const VIEW_W = 640;
  const VIEW_H = 360;

  // Physics constants — tuned carefully for classic responsive Mario-like feel
  // Maximum normal jump height: v^2 / (2g) = 338^2 / (2 * 960) ≈ 59.5px (~1.86 tiles)?
  // Wait! Let's tune higher so 2.5–3 tile ledges are effortlessly fun and readable!
  // With JUMP_VY = -415 and GRAVITY = 1040: max apex = 415^2 / 2080 ≈ 82.8px (~2.58 tiles).
  // With JUMP_VY = -430 and GRAVITY = 990: max apex = 430^2 / 1980 ≈ 93.4px (~2.92 tiles).
  // Air time = 2 * 430 / 990 ≈ 0.869s
  // Max walk jump distance = 152 * 0.869 ≈ 132px (~4.1 tiles)
  // Max run jump distance  = 238 * 0.869 ≈ 206px (~6.4 tiles)
  const PHYSICS = {
    GRAVITY: 990,
    MAX_FALL: 540,
    JUMP_VY: -432,
    JUMP_CUT: 0.50,        // variable jump height when releasing jump early
    STOMP_BOUNCE_VY: -335,
    STOMP_HIGH_VY: -405,   // when holding jump during stomp
    WALK_SPEED: 152,
    RUN_SPEED: 238,
    GROUND_ACCEL: 1380,
    GROUND_DECEL: 1480,
    ICE_ACCEL: 340,        // authentic fun slippery ice feel!
    ICE_DECEL: 165,
    AIR_ACCEL: 920,
    AIR_DECEL: 240,
    COYOTE_TIME: 0.11,
    JUMP_BUFFER: 0.12,
    INVULN_TIME: 1.45,
    HURT_STUN: 0.28,
    WIND_FORCE: 78,        // storm gust horizontal drift (always easily counterable)
    FIXED_DT: 1 / 60,
    PLAYER_W: 18,
    PLAYER_H: 26,
  };

  // Level metadata (exact 10 levels specified)
  const LEVEL_META = [
    { id: 1, part: 1, name: 'El comienzo del viaje',   theme: 'morning',  music: 'antarctica', wind: false },
    { id: 2, part: 1, name: 'Entre la nieve',          theme: 'snowday',  music: 'antarctica', wind: false },
    { id: 3, part: 1, name: 'Un camino resbaladizo',   theme: 'glacier',  music: 'antarctica', wind: false },
    { id: 4, part: 1, name: 'La gran tormenta',        theme: 'storm',    music: 'storm',      wind: true  },
    { id: 5, part: 1, name: 'Más allá del horizonte',  theme: 'horizon',  music: 'antarctica', wind: true  },
    { id: 6, part: 2, name: 'Bajo el hielo',           theme: 'cavern',   music: 'cavern',     wind: false },
    { id: 7, part: 2, name: 'Cristales de esperanza',  theme: 'crystal',  music: 'cavern',     wind: false },
    { id: 8, part: 2, name: 'El abismo congelado',     theme: 'abyss',    music: 'cavern',     wind: false },
    { id: 9, part: 2, name: 'Un último esfuerzo',      theme: 'deepice',  music: 'storm',      wind: false },
    { id: 10, part: 2, name: 'De vuelta a casa',       theme: 'reunion',  music: 'finale',     wind: false },
  ];

  // Tile codes used in level maps
  const T = {
    EMPTY: 0,
    SNOW: 1,          // solid snow top
    SNOW_DEEP: 2,     // solid deep frozen earth
    ICE: 3,           // solid slippery blue ice
    CAVERN: 4,        // solid cavern top
    CAVERN_DEEP: 5,   // solid deep cavern rock
    BRIDGE: 6,        // one-way wooden snow bridge
    CAV_BRIDGE: 7,    // one-way ice chain bridge
    BREAKABLE: 8,     // cracked breakable ice block (shatters from below or hard stomp)
    CRUMBLE: 9,       // collapsing ice stepping stone (shakes, drops, respawns!)
    SPIKE_UP: 10,     // ice spikes pointing up
    SPIKE_DOWN: 11,   // ice spikes pointing down
    CRYSTAL_SOLID: 12,// decorative glowing crystal solid block
    REUNION_SNOW: 13, // warm aurora-kissed snow ground for level 10 finale
    CAV_SPIKE: 14,    // cavern-tinted spikes
  };

  function isSolidTile(t) {
    return (
      t === T.SNOW ||
      t === T.SNOW_DEEP ||
      t === T.ICE ||
      t === T.CAVERN ||
      t === T.CAVERN_DEEP ||
      t === T.BREAKABLE ||
      t === T.CRUMBLE ||
      t === T.CRYSTAL_SOLID ||
      t === T.REUNION_SNOW
    );
  }

  function isOneWayTile(t) {
    return t === T.BRIDGE || t === T.CAV_BRIDGE;
  }

  function isSlipperyTile(t) {
    return t === T.ICE;
  }

  function isSpikeTile(t) {
    return t === T.SPIKE_UP || t === T.SPIKE_DOWN || t === T.CAV_SPIKE;
  }

  function isSafeCheckpointSurface(t) {
    // Strictly solid, non-breakable, non-crumbling, non-spike surface
    return (
      t === T.SNOW ||
      t === T.SNOW_DEEP ||
      t === T.CAVERN ||
      t === T.CAVERN_DEEP ||
      t === T.REUNION_SNOW ||
      t === T.CRYSTAL_SOLID
    );
  }

  // Save/Load using localStorage (graceful fallback if unavailable)
  const SAVE_KEY = 'amor_bajo_cero_save_v1';
  const DEFAULT_SAVE = {
    unlockedLevel: 1,
    completedLevels: [],
    introSeen: false,
    caveSeen: false,
    gameCompleted: false,
    musicVolume: 0.65,
    sfxVolume: 0.80,
    musicMuted: false,
    sfxMuted: false,
  };

  function loadSave() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_SAVE, { completedLevels: [] });
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.min(10, Math.max(1, Number(parsed.unlockedLevel) || 1)),
        completedLevels: Array.isArray(parsed.completedLevels)
          ? parsed.completedLevels.filter((n) => n >= 1 && n <= 10)
          : [],
        introSeen: Boolean(parsed.introSeen),
        caveSeen: Boolean(parsed.caveSeen),
        gameCompleted: Boolean(parsed.gameCompleted),
        musicVolume: typeof parsed.musicVolume === 'number' ? Math.max(0, Math.min(1, parsed.musicVolume)) : 0.65,
        sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(1, parsed.sfxVolume)) : 0.80,
        musicMuted: Boolean(parsed.musicMuted),
        sfxMuted: Boolean(parsed.sfxMuted),
      };
    } catch (_) {
      return Object.assign({}, DEFAULT_SAVE, { completedLevels: [] });
    }
  }

  function writeSave(data) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota/privacy restrictions
    }
  }

  function resetProgress(save) {
    save.unlockedLevel = 1;
    save.completedLevels = [];
    save.introSeen = false;
    save.caveSeen = false;
    save.gameCompleted = false;
    writeSave(save);
    return save;
  }

  window.ABC = window.ABC || {};
  window.ABC.TILE = TILE;
  window.ABC.VIEW_W = VIEW_W;
  window.ABC.VIEW_H = VIEW_H;
  window.ABC.PHYSICS = PHYSICS;
  window.ABC.LEVEL_META = LEVEL_META;
  window.ABC.T = T;
  window.ABC.isSolidTile = isSolidTile;
  window.ABC.isOneWayTile = isOneWayTile;
  window.ABC.isSlipperyTile = isSlipperyTile;
  window.ABC.isSpikeTile = isSpikeTile;
  window.ABC.isSafeCheckpointSurface = isSafeCheckpointSurface;
  window.ABC.loadSave = loadSave;
  window.ABC.writeSave = writeSave;
  window.ABC.resetProgress = resetProgress;
})();
