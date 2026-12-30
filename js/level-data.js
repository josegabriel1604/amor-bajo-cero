/* ============================================================================
   AMOR BAJO CERO — All 10 Handcrafted Levels
   Builder DSL guarantees clean geometry, safe checkpoints, varied set-pieces,
   and rich environmental props across both Antártida and Cavernas congeladas.
   ============================================================================ */

(function () {
  'use strict';

  const T = window.ABC.T;
  const LEVEL_META = window.ABC.LEVEL_META;

  function createGrid(cols, rows) {
    const g = [];
    for (let r = 0; r < rows; r++) {
      g.push(new Array(cols).fill(T.EMPTY));
    }
    return g;
  }

  function LevelBuilder(id, cols, rows) {
    this.meta = LEVEL_META[id - 1];
    this.id = id;
    this.cols = cols;
    this.rows = rows || 14;
    this.tiles = createGrid(this.cols, this.rows);
    this.enemies = [];
    this.movingPlatforms = [];
    this.icicles = [];
    this.checkpoints = [];
    this.props = [];
    this.spawn = { col: 3, row: 10 };
    this.goal = { col: cols - 5, row: 10 };
    this.caveCeiling = this.meta.part === 2;
  }

  LevelBuilder.prototype.set = function (c, r, t) {
    if (c >= 0 && c < this.cols && r >= 0 && r < this.rows) {
      this.tiles[r][c] = t;
    }
  };

  LevelBuilder.prototype.fill = function (c0, r0, w, h, t) {
    for (let r = r0; r < r0 + h; r++) {
      for (let c = c0; c < c0 + w; c++) {
        this.set(c, r, t);
      }
    }
  };

  LevelBuilder.prototype.clear = function (c0, r0, w, h) {
    this.fill(c0, r0, w, h, T.EMPTY);
  };

  LevelBuilder.prototype.ground = function (c0, w, topRow, style) {
    const topTile =
      style === 'ice' ? T.ICE :
      style === 'cavern' ? T.CAVERN :
      style === 'reunion' ? T.REUNION_SNOW :
      style === 'crystal' ? T.CRYSTAL_SOLID :
      T.SNOW;
    const deepTile =
      (style === 'cavern' || style === 'crystal') ? T.CAVERN_DEEP :
      style === 'ice' ? T.ICE :
      T.SNOW_DEEP;

    for (let c = c0; c < c0 + w; c++) {
      this.set(c, topRow, topTile);
      for (let r = topRow + 1; r < this.rows; r++) {
        this.set(c, r, deepTile);
      }
    }
  };

  LevelBuilder.prototype.plat = function (c0, r, w, t) {
    this.fill(c0, r, w, 1, t);
  };

  LevelBuilder.prototype.bridge = function (c0, r, w, cavern) {
    this.plat(c0, r, w, cavern ? T.CAV_BRIDGE : T.BRIDGE);
  };

  LevelBuilder.prototype.spikes = function (c0, r, w, cavern) {
    this.plat(c0, r, w, cavern ? T.CAV_SPIKE : T.SPIKE_UP);
  };

  LevelBuilder.prototype.ceiling = function (c0, w, height, style) {
    const t = style === 'snow' ? T.SNOW_DEEP : T.CAVERN_DEEP;
    const edge = style === 'snow' ? T.SNOW : T.CAVERN;
    for (let c = c0; c < c0 + w; c++) {
      for (let r = 0; r < height; r++) {
        this.set(c, r, r === height - 1 ? edge : t);
      }
    }
  };

  LevelBuilder.prototype.enemy = function (type, col, row, minCol, maxCol, speed) {
    this.enemies.push({
      type,
      col,
      row,
      minCol: minCol !== undefined ? minCol : col - 2,
      maxCol: maxCol !== undefined ? maxCol : col + 2,
      speed: speed || (type === 'seal' ? 46 : type === 'crab' ? 58 : type === 'skua' ? 68 : 40),
    });
  };

  LevelBuilder.prototype.mover = function (col, row, w, axis, dist, speed, phase) {
    this.movingPlatforms.push({
      col,
      row,
      w: w || 3,
      axis: axis || 'x',
      dist: dist || 3,
      speed: speed || 1.15,
      phase: phase || 0,
    });
  };

  LevelBuilder.prototype.icicle = function (col, row) {
    this.icicles.push({ col, row });
  };

  LevelBuilder.prototype.checkpoint = function (col, row) {
    // Ensure solid safe platform directly below the checkpoint
    const below = this.tiles[row + 1] && this.tiles[row + 1][col];
    if (!below || below === T.EMPTY || below === T.SPIKE_UP || below === T.CRUMBLE || below === T.BREAKABLE) {
      this.set(col, row + 1, this.meta.part === 2 ? T.CAVERN : T.SNOW);
    }
    this.checkpoints.push({ col, row });
  };

  LevelBuilder.prototype.prop = function (type, col, row) {
    this.props.push({ type, col, row });
  };

  LevelBuilder.prototype.build = function () {
    return {
      id: this.id,
      meta: this.meta,
      cols: this.cols,
      rows: this.rows,
      tiles: this.tiles,
      enemies: this.enemies,
      movingPlatforms: this.movingPlatforms,
      icicles: this.icicles,
      checkpoints: this.checkpoints,
      props: this.props,
      spawn: this.spawn,
      goal: this.goal,
      caveCeiling: this.caveCeiling,
    };
  };

  // =========================================================================
  // PART 1: ANTÁRTIDA (Niveles 1–5)
  // =========================================================================

  function level1() {
    // 1. El comienzo del viaje — Bright inviting Antarctic morning
    const L = new LevelBuilder(1, 120, 14);
    L.spawn = { col: 3, row: 10 };

    // Opening cozy home mound & igloo
    L.ground(0, 18, 11, 'snow');
    L.prop('igloo', 1, 11);
    L.prop('sign', 6, 11);
    L.prop('pine', 11, 11);
    L.prop('mound', 15, 11);

    // Gentle intro jump (2-tile gap)
    L.ground(20, 14, 11, 'snow');
    L.plat(24, 9, 4, T.BRIDGE);
    L.prop('pine', 29, 11);
    L.enemy('seal', 26, 10, 22, 31, 40);

    // Raised snowy terrace (2-tile step up!)
    L.ground(36, 14, 9, 'snow');
    L.prop('lantern', 38, 9);
    L.checkpoint(42, 8);
    L.enemy('seal', 46, 8, 44, 48, 42);

    // Stepping snow hill down with gentle gap
    L.ground(52, 10, 10, 'snow');
    L.prop('mound', 55, 10);
    L.plat(57, 8, 3, T.SNOW);
    L.ground(64, 14, 11, 'snow');
    L.spikes(68, 10, 2, false);
    L.prop('pine', 74, 11);
    L.enemy('seal', 73, 10, 71, 76, 46);

    // Bridge over calm glacial hollow
    L.ground(80, 10, 11, 'snow');
    L.checkpoint(83, 10);
    L.prop('lantern', 86, 10);
    L.bridge(90, 10, 4, false);
    L.ground(94, 10, 9, 'snow');
    L.enemy('crab', 98, 8, 95, 102, 52);
    L.prop('boulder', 101, 9);

    // Final cheerful stretch to arch
    L.ground(106, 14, 11, 'snow');
    L.prop('pine', 109, 11);
    L.prop('lantern', 112, 11);
    L.prop('mound', 117, 11);
    L.goal = { col: 115, row: 10 };

    return L.build();
  }

  function level2() {
    // 2. Entre la nieve — Deeper snow drifts, elevated bridges, skuas & frost crabs
    const L = new LevelBuilder(2, 132, 14);
    L.spawn = { col: 3, row: 10 };

    L.ground(0, 14, 11, 'snow');
    L.prop('sign', 5, 11);
    L.prop('pine', 8, 11);

    // Multi-level snow shelves
    L.ground(16, 12, 10, 'snow');
    L.plat(20, 8, 4, T.BRIDGE);
    L.enemy('crab', 21, 9, 17, 26, 54);
    L.prop('boulder', 25, 10);

    // First skua patrol across wide scenic ravine
    L.ground(30, 8, 11, 'snow');
    L.enemy('skua', 39, 7, 35, 44, 62);
    L.ground(39, 4, 10, 'snow');
    L.ground(45, 12, 11, 'snow');
    L.checkpoint(49, 10);
    L.prop('lantern', 52, 11);
    L.prop('pine', 54, 11);

    // Snowy staircase & spike gauntlet
    L.ground(59, 16, 11, 'snow');
    L.spikes(62, 10, 2, false);
    L.plat(65, 9, 4, T.BRIDGE);
    L.spikes(69, 10, 2, false);
    L.enemy('seal', 72, 10, 71, 74, 48);

    // Twin elevated ice ledges
    L.ground(77, 12, 9, 'snow');
    L.prop('mound', 80, 9);
    L.bridge(89, 8, 4, false);
    L.enemy('skua', 90, 5, 86, 96, 66);
    L.ground(93, 14, 10, 'snow');
    L.checkpoint(97, 9);
    L.prop('lantern', 100, 10);

    // Crabs & drifting snow mounds toward goal
    L.ground(109, 10, 11, 'snow');
    L.enemy('crab', 113, 10, 110, 117, 58);
    L.plat(111, 9, 3, T.SNOW);
    L.spikes(115, 10, 2, false);

    L.ground(121, 11, 11, 'snow');
    L.prop('pine', 123, 11);
    L.prop('lantern', 126, 11);
    L.goal = { col: 127, row: 10 };

    return L.build();
  }

  function level3() {
    // 3. Un camino resbaladizo — Glossy slippery blue ice, moving floes, falling icicles!
    const L = new LevelBuilder(3, 138, 14);
    L.spawn = { col: 3, row: 10 };

    L.ground(0, 12, 11, 'snow');
    L.prop('sign', 5, 11);
    L.prop('lantern', 9, 11);

    // First slippery glacier slide!
    L.ground(12, 18, 11, 'ice');
    L.enemy('seal', 21, 10, 15, 28, 52);
    L.prop('boulder', 14, 11);

    // Safe snow rest island with mover intro
    L.ground(32, 8, 10, 'snow');
    L.mover(41, 10, 3, 'x', 5, 1.15, 0);
    L.enemy('skua', 45, 6, 40, 50, 62);
    L.ground(50, 12, 10, 'snow');
    L.checkpoint(54, 9);
    L.prop('lantern', 57, 10);

    // Ice bridge with overhead falling icicles from rocky arch
    L.ceiling(64, 22, 2, 'snow');
    L.ground(64, 22, 11, 'ice');
    L.icicle(68, 2);
    L.icicle(74, 2);
    L.icicle(80, 2);
    L.enemy('crab', 76, 10, 70, 84, 56);

    // Stepping glaciers
    L.ground(88, 6, 9, 'ice');
    L.mover(95, 9, 3, 'y', 2.2, 1.2, 0.4);
    L.ground(100, 12, 10, 'snow');
    L.checkpoint(104, 9);
    L.prop('lantern', 107, 10);

    // Final fast glacier run with spikes to hop over
    L.ground(114, 14, 11, 'ice');
    L.spikes(118, 10, 1, false);
    L.spikes(123, 10, 1, false);
    L.plat(120, 9, 2, T.BRIDGE);

    L.ground(129, 9, 11, 'snow');
    L.prop('pine', 131, 11);
    L.goal = { col: 134, row: 10 };

    return L.build();
  }

  function level4() {
    // 4. La gran tormenta — Driving blizzard winds, breakable ice blocks, intense atmosphere!
    const L = new LevelBuilder(4, 144, 14);
    L.spawn = { col: 3, row: 10 };

    L.ground(0, 14, 11, 'snow');
    L.prop('sign', 5, 11);
    L.prop('pine', 9, 11);

    // Breakable ice wall / stepping block showcase
    L.ground(16, 16, 11, 'snow');
    L.plat(20, 8, 4, T.BREAKABLE);
    L.spikes(25, 10, 2, false);
    L.enemy('seal', 29, 10, 27, 31, 56);

    // Windy ridge jumps
    L.ground(34, 8, 9, 'snow');
    L.prop('mound', 36, 9);
    L.ground(45, 8, 9, 'ice');
    L.enemy('skua', 48, 5, 42, 54, 72);
    L.ground(56, 12, 10, 'snow');
    L.checkpoint(60, 9);
    L.prop('lantern', 63, 10);

    // Stormy chasm with moving platform & hanging icicles
    L.ceiling(70, 16, 2, 'snow');
    L.mover(70, 10, 3, 'x', 5, 1.3, 0);
    L.icicle(75, 2);
    L.ground(80, 10, 10, 'snow');
    L.enemy('crab', 85, 9, 81, 88, 62);
    L.plat(84, 7, 3, T.BREAKABLE);

    // Slippery gust ridge
    L.ground(92, 14, 11, 'ice');
    L.spikes(97, 10, 2, false);
    L.plat(96, 8, 4, T.BRIDGE);
    L.ground(108, 12, 10, 'snow');
    L.checkpoint(112, 9);
    L.prop('lantern', 115, 10);

    // Crumbling ice dash out of the storm eye
    L.plat(122, 10, 3, T.CRUMBLE);
    L.plat(127, 9, 3, T.CRUMBLE);
    L.ground(132, 12, 10, 'snow');
    L.prop('pine', 135, 10);
    L.prop('lantern', 137, 10);
    L.goal = { col: 139, row: 9 };

    return L.build();
  }

  function level5() {
    // 5. Más allá del horizonte — Sunset aurora ridge combining Part 1 mechanics -> Cavern entrance!
    const L = new LevelBuilder(5, 152, 14);
    L.spawn = { col: 3, row: 10 };

    L.ground(0, 14, 11, 'snow');
    L.prop('sign', 6, 11);
    L.prop('pine', 10, 11);

    // Slippery climb
    L.ground(16, 10, 11, 'ice');
    L.enemy('crab', 21, 10, 17, 24, 62);
    L.ground(28, 8, 9, 'snow');
    L.plat(31, 7, 3, T.BREAKABLE);
    L.mover(38, 8, 3, 'x', 6, 1.35, 0);
    L.enemy('skua', 42, 4, 37, 48, 72);

    L.ground(48, 12, 9, 'snow');
    L.checkpoint(52, 8);
    L.prop('lantern', 55, 9);

    // Horizon bridge & icicle overhang
    L.ceiling(62, 18, 2, 'snow');
    L.ground(62, 18, 11, 'ice');
    L.icicle(66, 2);
    L.icicle(71, 2);
    L.icicle(76, 2);
    L.spikes(68, 10, 1, false);
    L.spikes(74, 10, 1, false);

    // High snowy vista with crumbling stepping stones
    L.ground(82, 8, 10, 'snow');
    L.plat(92, 9, 3, T.CRUMBLE);
    L.plat(97, 8, 3, T.CRUMBLE);
    L.ground(102, 12, 9, 'snow');
    L.checkpoint(106, 8);
    L.prop('lantern', 109, 9);

    // Final horizon push toward colossal cavern cliff
    L.ground(116, 12, 10, 'ice');
    L.enemy('seal', 122, 9, 117, 126, 58);
    L.bridge(128, 9, 4, false);
    L.enemy('skua', 129, 5, 125, 134, 70);

    // Grand entrance to the Frozen Caverns!
    L.ground(132, 20, 10, 'snow');
    L.fill(143, 0, 9, 7, T.CAVERN_DEEP);
    L.fill(143, 7, 9, 1, T.CAVERN);
    L.prop('crystal_cyan', 141, 10);
    L.prop('crystal_cyan', 148, 10);
    L.prop('lantern', 137, 10);
    L.goal = { col: 145, row: 9 };

    return L.build();
  }

  // =========================================================================
  // PART 2: CAVERNAS CONGELADAS (Niveles 6–10)
  // =========================================================================

  function level6() {
    // 6. Bajo el hielo — Entering the deep icy caverns, crystal golems & stalactites
    const L = new LevelBuilder(6, 142, 14);
    L.spawn = { col: 3, row: 10 };

    L.ceiling(0, 142, 2, 'cavern');
    L.ground(0, 15, 11, 'cavern');
    L.prop('crystal_cyan', 5, 11);
    L.prop('lantern', 10, 11);

    // First cavern golem!
    L.ground(17, 15, 11, 'cavern');
    L.enemy('golem', 24, 10, 19, 30, 42);
    L.prop('crystal_cyan', 29, 11);

    // Low cavern arch with falling icicles
    L.ground(34, 18, 11, 'ice');
    L.icicle(38, 2);
    L.icicle(44, 2);
    L.icicle(49, 2);
    L.plat(40, 9, 4, T.CAV_BRIDGE);

    // Safe glowing crystal chamber (Checkpoint 1)
    L.ground(54, 14, 10, 'cavern');
    L.prop('crystal_cyan', 56, 10);
    L.prop('crystal_magenta', 64, 10);
    L.checkpoint(59, 9);
    L.prop('lantern', 62, 10);

    // Deep icy stepping shelves
    L.ground(70, 8, 11, 'cavern');
    L.spikes(73, 10, 2, true);
    L.mover(80, 10, 3, 'x', 5, 1.25, 0);
    L.ground(89, 12, 10, 'cavern');
    L.enemy('crab', 95, 9, 90, 99, 62);
    L.prop('crystal_cyan', 99, 10);

    // Checkpoint 2 + breakable cavern ceiling path
    L.ground(103, 12, 10, 'cavern');
    L.checkpoint(107, 9);
    L.prop('lantern', 110, 10);
    L.ground(117, 12, 11, 'cavern');
    L.enemy('golem', 123, 10, 118, 127, 46);
    L.plat(120, 8, 4, T.BREAKABLE);

    L.ground(131, 11, 10, 'cavern');
    L.prop('crystal_cyan', 133, 10);
    L.goal = { col: 137, row: 9 };

    return L.build();
  }

  function level7() {
    // 7. Cristales de esperanza — Bioluminescent vertical crystal shafts & lifts!
    const L = new LevelBuilder(7, 148, 14);
    L.spawn = { col: 3, row: 11 };

    L.ceiling(0, 148, 1, 'cavern');
    L.ground(0, 14, 12, 'cavern');
    L.prop('crystal_magenta', 4, 12);
    L.prop('crystal_cyan', 8, 12);
    L.prop('lantern', 11, 12);

    // Vertical crystal ascent!
    L.ground(16, 8, 10, 'crystal');
    L.prop('crystal_gold', 21, 10);
    L.mover(26, 10, 3, 'y', 3, 1.15, 0);
    L.ground(31, 10, 8, 'crystal');
    L.enemy('crab', 36, 7, 32, 39, 60);
    L.prop('crystal_magenta', 33, 8);

    // High crystal bridge overlooking abyss
    L.bridge(41, 8, 6, true);
    L.enemy('skua', 44, 5, 40, 50, 70);
    L.ground(49, 14, 9, 'cavern');
    L.checkpoint(54, 8);
    L.prop('crystal_gold', 57, 9);
    L.prop('lantern', 51, 9);

    // Twin crystal chambers with breakable ice floors
    L.ground(65, 16, 11, 'cavern');
    L.plat(68, 8, 4, T.BREAKABLE);
    L.plat(74, 8, 4, T.BREAKABLE);
    L.spikes(72, 10, 2, true);
    L.enemy('golem', 79, 10, 76, 80, 44);

    // Shimmering crystal lift sequence
    L.ground(83, 8, 10, 'crystal');
    L.mover(93, 10, 3, 'y', 3.2, 1.25, 0.8);
    L.ground(98, 12, 8, 'cavern');
    L.checkpoint(103, 7);
    L.prop('crystal_magenta', 100, 8);
    L.prop('crystal_cyan', 107, 8);

    // Descent & radiant crystal sanctuary exit
    L.ground(112, 10, 9, 'ice');
    L.icicle(116, 1);
    L.icicle(120, 1);
    L.enemy('crab', 117, 8, 113, 121, 64);

    L.ground(124, 10, 11, 'crystal');
    L.plat(127, 9, 3, T.CAV_BRIDGE);
    L.ground(136, 12, 10, 'cavern');
    L.prop('crystal_gold', 138, 10);
    L.prop('crystal_magenta', 145, 10);
    L.goal = { col: 143, row: 9 };

    return L.build();
  }

  function level8() {
    // 8. El abismo congelado — Dramatic wide chasms, moving chains & crumbling stepping blocks!
    const L = new LevelBuilder(8, 154, 14);
    L.spawn = { col: 3, row: 10 };

    L.ceiling(0, 154, 1, 'cavern');
    L.ground(0, 12, 11, 'cavern');
    L.prop('crystal_cyan', 5, 11);
    L.prop('lantern', 9, 11);

    // First abyss crossing: crumbling blocks!
    L.plat(14, 11, 3, T.CRUMBLE);
    L.plat(19, 10, 3, T.CRUMBLE);
    L.plat(24, 9, 3, T.CRUMBLE);
    L.enemy('skua', 21, 6, 16, 28, 72);

    L.ground(29, 10, 10, 'cavern');
    L.enemy('golem', 34, 9, 30, 38, 48);

    // Moving chain over abyss
    L.mover(41, 10, 3, 'x', 5, 1.35, 0);
    L.mover(50, 8, 3, 'x', 5, 1.35, Math.PI);
    L.ground(59, 12, 9, 'cavern');
    L.checkpoint(63, 8);
    L.prop('lantern', 66, 9);
    L.prop('crystal_cyan', 60, 9);

    // Ice islands + falling stalactites
    L.ground(73, 10, 10, 'ice');
    L.icicle(76, 1);
    L.icicle(80, 1);
    L.plat(85, 10, 3, T.CRUMBLE);
    L.ground(90, 8, 11, 'ice');
    L.spikes(93, 10, 2, true);
    L.plat(92, 8, 4, T.CAV_BRIDGE);

    // Mid-abyss sanctuary
    L.ground(100, 12, 10, 'cavern');
    L.checkpoint(104, 9);
    L.prop('lantern', 107, 10);
    L.prop('crystal_magenta', 110, 10);

    // Climactic double chasm run
    L.plat(114, 10, 3, T.CRUMBLE);
    L.mover(119, 10, 3, 'x', 5, 1.4, 0.3);
    L.plat(128, 9, 3, T.CRUMBLE);
    L.enemy('skua', 124, 5, 118, 132, 76);

    L.ground(133, 8, 10, 'cavern');
    L.enemy('crab', 137, 9, 134, 140, 64);

    L.ground(143, 11, 10, 'cavern');
    L.prop('crystal_cyan', 145, 10);
    L.goal = { col: 149, row: 9 };

    return L.build();
  }

  function level9() {
    // 9. Un último esfuerzo — Intense fair synthesis gauntlet before the final climb!
    const L = new LevelBuilder(9, 162, 14);
    L.spawn = { col: 3, row: 10 };

    L.ceiling(0, 162, 2, 'cavern');
    L.ground(0, 12, 11, 'cavern');
    L.prop('lantern', 8, 11);
    L.prop('crystal_magenta', 4, 11);

    // Slippery ice + icicles + crab
    L.ground(14, 16, 11, 'ice');
    L.icicle(18, 2);
    L.icicle(24, 2);
    L.enemy('crab', 22, 10, 16, 28, 66);
    L.spikes(20, 10, 1, true);
    L.spikes(26, 10, 1, true);

    // Vertical shaft lift
    L.ground(32, 8, 10, 'cavern');
    L.mover(42, 10, 3, 'y', 3, 1.35, 0);
    L.ground(47, 10, 8, 'ice');
    L.enemy('golem', 52, 7, 48, 56, 52);

    // Checkpoint 1
    L.ground(59, 12, 9, 'cavern');
    L.checkpoint(63, 8);
    L.prop('lantern', 66, 9);
    L.prop('crystal_cyan', 69, 9);

    // Breakable + crumble combo
    L.plat(73, 9, 3, T.CRUMBLE);
    L.plat(78, 9, 4, T.BREAKABLE);
    L.enemy('skua', 80, 5, 74, 86, 78);
    L.ground(84, 10, 10, 'ice');
    L.spikes(88, 9, 2, true);
    L.plat(87, 7, 4, T.CAV_BRIDGE);

    // Icicle tunnel sprint
    L.ground(96, 16, 11, 'cavern');
    L.icicle(100, 2);
    L.icicle(105, 2);
    L.icicle(109, 2);
    L.enemy('golem', 104, 10, 98, 110, 54);

    // Checkpoint 2
    L.ground(114, 12, 10, 'cavern');
    L.checkpoint(118, 9);
    L.prop('lantern', 121, 10);
    L.prop('crystal_gold', 124, 10);

    // Final cavern stretch: movers + crumble + enemies
    L.mover(128, 10, 3, 'x', 5, 1.4, 0);
    L.plat(137, 9, 3, T.CRUMBLE);
    L.ground(142, 8, 9, 'ice');
    L.enemy('crab', 146, 8, 143, 149, 66);

    L.ground(152, 10, 9, 'cavern');
    L.prop('crystal_gold', 154, 9);
    L.goal = { col: 157, row: 8 };

    return L.build();
  }

  function level10() {
    // 10. De vuelta a casa — Climactic ascent from glowing cavern to warm aurora summit!
    // Ends at a wide open reunion clearing where Dad & the two babies await!
    const L = new LevelBuilder(10, 166, 16);
    L.caveCeiling = false; // Open sky in the second half!
    L.spawn = { col: 3, row: 12 };

    // Underground crystal cavern opening (rows 0..3 ceiling fades out by col 96)
    L.ceiling(0, 96, 2, 'cavern');
    L.ground(0, 14, 13, 'cavern');
    L.prop('crystal_cyan', 4, 13);
    L.prop('crystal_magenta', 9, 13);
    L.prop('lantern', 11, 13);

    // Gradual upward crystal ascent
    L.ground(16, 10, 12, 'crystal');
    L.enemy('golem', 21, 11, 17, 25, 48);
    L.mover(28, 11, 3, 'y', 2.4, 1.2, 0);
    L.ground(33, 10, 10, 'cavern');
    L.prop('crystal_gold', 35, 10);
    L.enemy('crab', 39, 9, 34, 42, 62);

    // Bridge over glowing cavern well
    L.bridge(43, 10, 5, true);
    L.ground(50, 12, 10, 'cavern');
    L.checkpoint(54, 9);
    L.prop('lantern', 57, 10);
    L.prop('crystal_gold', 60, 10);

    // Climbing higher toward the light!
    L.ground(64, 10, 9, 'ice');
    L.icicle(68, 2);
    L.icicle(72, 2);
    L.mover(76, 9, 3, 'y', 2.5, 1.25, 0.5);
    L.ground(81, 12, 8, 'crystal');
    L.enemy('skua', 85, 4, 78, 92, 68);
    L.prop('crystal_magenta', 83, 8);
    L.prop('crystal_cyan', 90, 8);

    // BREACHING THE SURFACE — radiant aurora sky appears!
    L.ground(95, 14, 9, 'reunion');
    L.checkpoint(99, 8);
    L.prop('lantern', 102, 9);
    L.prop('pine', 106, 9);

    // Hopeful twilight snow ridges (gentle joyful rhythm!)
    L.ground(111, 8, 9, 'reunion');
    L.prop('mound', 114, 9);
    L.plat(121, 8, 3, T.CRUMBLE);
    L.ground(126, 8, 9, 'reunion');
    L.enemy('seal', 130, 8, 127, 133, 44);
    L.prop('pine', 127, 9);

    // Grand safe Reunion Summit Clearing!
    L.ground(136, 30, 10, 'reunion');
    L.prop('pine', 139, 10);
    L.prop('lantern', 143, 10);
    L.prop('mound', 148, 10);
    L.prop('lantern', 155, 10);
    L.prop('pine', 162, 10);
    L.goal = { col: 147, row: 9 }; // triggers emotional reunion cinematic right in view of family!

    return L.build();
  }

  const BUILDERS = [
    level1, level2, level3, level4, level5,
    level6, level7, level8, level9, level10,
  ];

  function getLevel(id) {
    const idx = Math.max(1, Math.min(10, id)) - 1;
    return BUILDERS[idx]();
  }

  window.ABC.Levels = {
    count: 10,
    getLevel,
    getAll: () => BUILDERS.map((fn) => fn()),
  };
})();
