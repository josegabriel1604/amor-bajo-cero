/* ============================================================================
   AMOR BAJO CERO — Game Engine, Physics, Collisions & Bulletproof Checkpoints
   Classic 2D side-scrolling platformer (strictly NO double jump, NO attacks,
   NO collectibles, NO coins, NO scores, NO timers).
   ============================================================================ */

(function () {
  'use strict';

  const {
    TILE, VIEW_W, VIEW_H, PHYSICS, T,
    isSolidTile, isOneWayTile, isSlipperyTile, isSpikeTile, isSafeCheckpointSurface,
  } = window.ABC;

  class GameEngine {
    constructor(canvas, uiCallbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.ui = uiCallbacks;

      this.renderer = new window.ABC.Renderer();
      this.cinematic = new window.ABC.CinematicPlayer(this.renderer);

      this.mode = 'menu'; // 'menu' | 'cinematic' | 'playing' | 'paused'
      this.state = null;
      this.menuTime = 0;
      this.lastTime = 0;
      this.accumulator = 0;
      this.rafId = null;

      // Keyboard & Touch input state
      this.input = {
        left: false,
        right: false,
        run: false,
        jump: false,
        jumpPressed: false,
      };

      this._bindKeyboard();
    }

    _bindKeyboard() {
      const onKeyDown = (e) => {
        const k = e.key;
        const code = e.code;

        if (this.mode === 'cinematic') {
          if (k === 'Enter' || k === ' ' || k === 'Escape') {
            e.preventDefault();
            this.cinematic.skip();
          }
          return;
        }

        if (k === 'Escape') {
          if (this.mode === 'playing') {
            e.preventDefault();
            this.pause();
          } else if (this.mode === 'paused') {
            e.preventDefault();
            this.resume();
          }
          return;
        }

        if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
          this.input.left = true;
          e.preventDefault();
        }
        if (k === 'ArrowRight' || k === 'd' || k === 'D') {
          this.input.right = true;
          e.preventDefault();
        }
        if (k === 'Shift' || code === 'ShiftLeft' || code === 'ShiftRight') {
          this.input.run = true;
        }
        if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
          if (!this.input.jump) this.input.jumpPressed = true;
          this.input.jump = true;
          e.preventDefault();
        }
      };

      const onKeyUp = (e) => {
        const k = e.key;
        const code = e.code;
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') this.input.left = false;
        if (k === 'ArrowRight' || k === 'd' || k === 'D') this.input.right = false;
        if (k === 'Shift' || code === 'ShiftLeft' || code === 'ShiftRight') this.input.run = false;
        if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') this.input.jump = false;
      };

      const onBlur = () => this.clearInput();

      window.addEventListener('keydown', onKeyDown, { passive: false });
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
    }

    clearInput() {
      this.input.left = false;
      this.input.right = false;
      this.input.run = false;
      this.input.jump = false;
      this.input.jumpPressed = false;
    }

    setTouchInput(key, pressed) {
      if (key === 'jump') {
        if (pressed && !this.input.jump) this.input.jumpPressed = true;
        this.input.jump = pressed;
      } else {
        this.input[key] = pressed;
      }
    }

    startLoop() {
      if (this.rafId) return;
      this.lastTime = performance.now();
      const loop = (now) => {
        const rawDt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
        this.lastTime = now;
        this._frame(rawDt);
        this.rafId = window.requestAnimationFrame(loop);
      };
      this.rafId = window.requestAnimationFrame(loop);
    }

    // ---- Mode Transitions ----
    enterMenu() {
      this.mode = 'menu';
      this.state = null;
      this.clearInput();
      window.ABC.Audio.setPaused(false);
      window.ABC.Audio.playMusic('menu');
    }

    playCinematic(kind, onDone) {
      this.mode = 'cinematic';
      this.clearInput();
      window.ABC.Audio.setPaused(false);
      if (kind === 'intro') window.ABC.Audio.playMusic('storm');
      else if (kind === 'cave') window.ABC.Audio.playMusic('cavern');
      else if (kind === 'ending') window.ABC.Audio.playMusic('finale');

      if (this.ui.onCinematicStart) this.ui.onCinematicStart(kind);
      this.cinematic.start(kind, () => {
        if (this.ui.onCinematicEnd) this.ui.onCinematicEnd(kind);
        if (onDone) onDone();
      });
    }

    skipCinematic() {
      if (this.mode === 'cinematic') {
        window.ABC.Audio.sfxClick();
        this.cinematic.skip();
      }
    }

    loadLevel(levelId) {
      const level = window.ABC.Levels.getLevel(levelId);
      const spawnX = level.spawn.col * TILE + (TILE - PHYSICS.PLAYER_W) * 0.5;
      const spawnY = (level.spawn.row + 1) * TILE - PHYSICS.PLAYER_H;

      // Verify initial spawn has safe solid surface underneath
      const verifiedSpawn = this._findNearestSafePoint(level, spawnX, spawnY);

      const enemies = level.enemies.map((e) => {
        const h = 22;
        const groundedY = e.type === 'skua' ? e.row * TILE : (e.row + 1) * TILE - h;
        return {
          type: e.type,
          x: e.col * TILE + TILE * 0.5,
          y: groundedY,
          baseY: groundedY,
          w: 22,
          h,
          vx: e.speed,
          minX: e.minCol * TILE + 12,
          maxX: (e.maxCol + 1) * TILE - 12,
          speed: e.speed,
          anim: Math.random() * 6,
          dead: false,
          deathTimer: 0,
        };
      });

      const movingPlatforms = level.movingPlatforms.map((mp) => ({
        baseX: mp.col * TILE,
        baseY: mp.row * TILE,
        x: mp.col * TILE,
        y: mp.row * TILE,
        prevX: mp.col * TILE,
        prevY: mp.row * TILE,
        w: mp.w,
        pxW: mp.w * TILE,
        pxH: 12,
        axis: mp.axis,
        dist: mp.dist * TILE,
        speed: mp.speed,
        phase: mp.phase,
        t: 0,
      }));

      const icicles = level.icicles.map((ic) => ({
        homeX: ic.col * TILE + 16,
        homeY: ic.row * TILE,
        x: ic.col * TILE + 16,
        y: ic.row * TILE,
        vy: 0,
        state: 'hanging', // 'hanging' | 'shaking' | 'falling' | 'respawn'
        timer: 0,
      }));

      const checkpoints = level.checkpoints.map((cp) => {
        // Store grounded coordinates strictly verified on solid platform surface
        const anchorX = cp.col * TILE + (TILE - PHYSICS.PLAYER_W) * 0.5;
        const anchorY = (cp.row + 1) * TILE - PHYSICS.PLAYER_H;
        const safe = this._findNearestSafePoint(level, anchorX, anchorY);
        return {
          x: cp.col * TILE + 16,
          y: (cp.row + 1) * TILE,
          respawnX: safe.x,
          respawnY: safe.y,
          active: false,
        };
      });

      this.state = {
        level,
        time: 0,
        lastDt: 0.016,
        paused: false,
        levelClearing: false,
        clearTimer: 0,
        camX: 0,
        camY: Math.max(0, level.rows * TILE - VIEW_H),
        shake: 0,
        windTimer: 0,
        windCurrent: 0,
        stepTimer: 0,
        player: {
          x: verifiedSpawn.x,
          y: verifiedSpawn.y,
          w: PHYSICS.PLAYER_W,
          h: PHYSICS.PLAYER_H,
          vx: 0,
          vy: 0,
          facing: 1,
          grounded: false,
          onIce: false,
          coyote: 0,
          jumpBuffer: 0,
          running: false,
          landSquash: 0,
          anim: 0,
          hearts: 3,
          maxHearts: 3,
          invuln: 0,
          hurtTimer: 0,
          safeX: verifiedSpawn.x,
          safeY: verifiedSpawn.y,
        },
        goal: {
          x: level.goal.col * TILE + 16,
          y: (level.goal.row + 1) * TILE,
        },
        enemies,
        movingPlatforms,
        icicles,
        checkpoints,
        crumbleMap: new Map(), // 'c,r' -> { shaking, gone, timer }
        particles: [],
      };

      this.mode = 'playing';
      this.clearInput();
      window.ABC.Audio.setPaused(false);
      window.ABC.Audio.playMusic(level.meta.music);
      this._snapCamera();
      this._pushHud();
    }

    restartLevel() {
      if (!this.state) return;
      this.loadLevel(this.state.level.id);
    }

    pause() {
      if (this.mode !== 'playing') return;
      this.mode = 'paused';
      if (this.state) this.state.paused = true;
      window.ABC.Audio.setPaused(true);
      this.clearInput();
      if (this.ui.onPauseChange) this.ui.onPauseChange(true);
    }

    resume() {
      if (this.mode !== 'paused') return;
      this.mode = 'playing';
      if (this.state) this.state.paused = false;
      window.ABC.Audio.setPaused(false);
      if (this.ui.onPauseChange) this.ui.onPauseChange(false);
    }

    // ---- Bulletproof Safe Coordinate Verification ----
    _hasSafeSolidBelow(level, px, py) {
      const footRow = Math.floor((py + PHYSICS.PLAYER_H + 3) / TILE);
      const colL = Math.floor((px + 2) / TILE);
      const colR = Math.floor((px + PHYSICS.PLAYER_W - 2) / TILE);
      if (footRow < 0 || footRow >= level.rows) return false;
      for (let c = colL; c <= colR; c++) {
        if (c < 0 || c >= level.cols) continue;
        const t = level.tiles[footRow][c];
        if (isSafeCheckpointSurface(t)) {
          // Ensure no spike directly occupying player body
          const bodyRow = Math.floor((py + PHYSICS.PLAYER_H - 4) / TILE);
          const bt = level.tiles[bodyRow] && level.tiles[bodyRow][c];
          if (!isSpikeTile(bt)) return true;
        }
      }
      return false;
    }

    _findNearestSafePoint(level, targetX, targetY) {
      const startCol = Math.max(1, Math.min(level.cols - 2, Math.round(targetX / TILE)));
      const startRow = Math.max(1, Math.min(level.rows - 2, Math.round(targetY / TILE)));
      if (this._hasSafeSolidBelow(level, targetX, targetY)) {
        return { x: targetX, y: targetY };
      }
      // Search vertically and gently horizontally for verified solid non-hazard floor
      for (let dr = 0; dr < 6; dr++) {
        for (const rOff of dr === 0 ? [0] : [dr, -dr]) {
          const r = startRow + rOff;
          if (r < 1 || r >= level.rows - 1) continue;
          for (let dc = 0; dc < 5; dc++) {
            for (const cOff of dc === 0 ? [0] : [-dc, dc]) {
              const c = startCol + cOff;
              if (c < 1 || c >= level.cols - 1) continue;
              const below = level.tiles[r + 1][c];
              const here = level.tiles[r][c];
              if (isSafeCheckpointSurface(below) && here === T.EMPTY) {
                return {
                  x: c * TILE + (TILE - PHYSICS.PLAYER_W) * 0.5,
                  y: (r + 1) * TILE - PHYSICS.PLAYER_H,
                };
              }
            }
          }
        }
      }
      return { x: level.spawn.col * TILE + 6, y: (level.spawn.row + 1) * TILE - PHYSICS.PLAYER_H };
    }

    // ---- Main Loop ----
    _frame(dt) {
      if (this.mode === 'menu') {
        this.menuTime += dt;
        this._renderMenuBackground(dt);
        return;
      }

      if (this.mode === 'cinematic') {
        this.cinematic.update(dt);
        this.cinematic.render(this.ctx, window.ABC.Assets);
        return;
      }

      if (!this.state) return;

      if (this.mode === 'playing') {
        this.accumulator += dt;
        const step = PHYSICS.FIXED_DT;
        let substeps = 0;
        while (this.accumulator >= step && substeps < 5) {
          this._update(step);
          this.accumulator -= step;
          substeps++;
        }
        if (substeps === 5) this.accumulator = 0;
      }

      // Render world (even while paused, crisp frozen frame!)
      this.ctx.save();
      if (this.state.shake > 0.01 && this.mode === 'playing') {
        const sx = (Math.random() - 0.5) * this.state.shake * 7;
        const sy = (Math.random() - 0.5) * this.state.shake * 7;
        this.ctx.translate(sx, sy);
      }
      this.renderer.drawWorld(this.ctx, this.state, window.ABC.Assets, this.state.time);
      this.ctx.restore();
    }

    _renderMenuBackground(dt) {
      const ctx = this.ctx;
      ctx.imageSmoothingEnabled = false;
      const t = this.menuTime;
      this.renderer.drawBackdrop(ctx, 'reunion', t * 14, t, 0.06);

      // Gentle snowy foreground ridge
      const tilesImg = window.ABC.Assets.get('tiles');
      const propsImg = window.ABC.Assets.get('props');
      const fImg = window.ABC.Assets.get('family');
      const pImg = window.ABC.Assets.get('protagonist');
      const gy = 294;
      if (tilesImg) {
        for (let x = -32; x < VIEW_W + 64; x += 32) {
          const sx = x - ((t * 14) % 32);
          ctx.drawImage(tilesImg, 7 * 32, 3 * 32, 32, 32, Math.floor(sx), gy, 32, 32);
          ctx.drawImage(tilesImg, 4 * 32, 0, 32, 32, Math.floor(sx), gy + 32, 32, 32);
          ctx.drawImage(tilesImg, 4 * 32, 0, 32, 32, Math.floor(sx), gy + 64, 32, 32);
        }
      }
      if (propsImg) {
        ctx.drawImage(propsImg, 96, 64, 32, 48, 72, gy - 45, 32, 48);
        ctx.drawImage(propsImg, 0, 0, 64, 48, 498, gy - 47, 64, 48);
        ctx.drawImage(propsImg, 160, 64, 32, 32, 462, gy - 29, 32, 32);
      }
      // Subtle animated Mom standing on the snowy ridge gazing toward aurora!
      if (pImg) {
        const frame = Math.floor(t * 2.2) % 2;
        ctx.drawImage(pImg, (5 + frame) * 32, 64, 32, 32, 160, gy - 29, 32, 32);
      }
      if (fImg) {
        const bob = Math.floor(t * 2.1) % 2;
        ctx.save();
        ctx.translate(454, gy);
        ctx.scale(-1, 1);
        ctx.globalAlpha = 0.72;
        ctx.drawImage(fImg, bob * 32, 0, 32, 32, -16, -29, 32, 32);
        ctx.restore();
      }
      this.renderer.drawSnow(ctx, 'reunion', dt, 0.06, false);
    }

    // ---- Simulation Step ----
    _update(dt) {
      const s = this.state;
      const p = s.player;
      const level = s.level;

      s.time += dt;
      s.lastDt = dt;
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 3.2);

      // Update level clear pause before switching
      if (s.levelClearing) {
        s.clearTimer -= dt;
        this._updateParticles(dt);
        if (s.clearTimer <= 0) {
          this.clearInput();
          if (this.ui.onLevelComplete) this.ui.onLevelComplete(level.id);
        }
        return;
      }

      // Dynamic storm wind gusts (telegraphed, fair, always counterable!)
      if (level.meta.wind) {
        s.windTimer += dt;
        const cycle = Math.sin(s.windTimer * 0.65);
        // Periodic smooth gust bursts pushing gently right/left
        const targetWind = cycle > 0.35 ? -0.95 : cycle < -0.55 ? 0.6 : 0;
        s.windCurrent += (targetWind - s.windCurrent) * dt * 2.0;
        window.ABC.Audio.setWindIntensity(Math.abs(s.windCurrent) * 0.9);
      } else {
        s.windCurrent = 0;
      }

      // 1. Update moving platforms
      for (const mp of s.movingPlatforms) {
        mp.prevX = mp.x;
        mp.prevY = mp.y;
        mp.t += dt * mp.speed;
        const wave = 0.5 - 0.5 * Math.cos(mp.t + mp.phase); // smooth ease 0..1
        if (mp.axis === 'x') mp.x = mp.baseX + wave * mp.dist;
        else mp.y = mp.baseY - wave * mp.dist; // moves UP from baseY
      }

      // 2. Update crumbling ice blocks (shake -> drop -> auto-respawn so never softlocks)
      for (const [key, cs] of s.crumbleMap.entries()) {
        cs.timer += dt;
        if (cs.shaking && cs.timer >= 0.62) {
          cs.shaking = false;
          cs.gone = true;
          cs.timer = 0;
          const [cc, rr] = key.split(',').map(Number);
          this._burstIce(cc * TILE + 16, rr * TILE + 16);
          window.ABC.Audio.sfxBreakIce();
        } else if (cs.gone && cs.timer >= 3.0) {
          s.crumbleMap.delete(key);
        }
      }

      // 3. Player timers
      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
      if (p.landSquash > 0) p.landSquash = Math.max(0, p.landSquash - dt);
      if (p.coyote > 0) p.coyote = Math.max(0, p.coyote - dt);
      if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      if (this.input.jumpPressed) {
        p.jumpBuffer = PHYSICS.JUMP_BUFFER;
        this.input.jumpPressed = false;
      }

      // 4. Horizontal acceleration & slippery ice physics
      const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      p.running = this.input.run;
      const maxSpeed = p.running ? PHYSICS.RUN_SPEED : PHYSICS.WALK_SPEED;

      if (p.hurtTimer <= 0) {
        if (moveDir !== 0) {
          p.facing = moveDir;
          const accel = !p.grounded ? PHYSICS.AIR_ACCEL : p.onIce ? PHYSICS.ICE_ACCEL : PHYSICS.GROUND_ACCEL;
          p.vx += moveDir * accel * dt;
          if (Math.abs(p.vx) > maxSpeed) {
            p.vx = Math.sign(p.vx) * Math.max(maxSpeed, Math.abs(p.vx) - (p.onIce ? 200 : 800) * dt);
          }
        } else {
          const decel = !p.grounded ? PHYSICS.AIR_DECEL : p.onIce ? PHYSICS.ICE_DECEL : PHYSICS.GROUND_DECEL;
          if (Math.abs(p.vx) <= decel * dt) p.vx = 0;
          else p.vx -= Math.sign(p.vx) * decel * dt;
        }
        // Gentle wind push (counterable by walking!)
        if (Math.abs(s.windCurrent) > 0.1) {
          p.vx += s.windCurrent * PHYSICS.WIND_FORCE * dt;
        }
      }

      // 5. Jump (NO double jump — strictly single jump with coyote + jump buffer)
      if (p.jumpBuffer > 0 && p.coyote > 0 && p.hurtTimer <= 0) {
        p.vy = PHYSICS.JUMP_VY;
        p.grounded = false;
        p.coyote = 0;
        p.jumpBuffer = 0;
        window.ABC.Audio.sfxJump();
        this._burstDust(p.x + p.w * 0.5, p.y + p.h, 5);
      }
      // Variable jump height cut when releasing jump early
      if (!this.input.jump && p.vy < -120) {
        p.vy += PHYSICS.GRAVITY * dt * 1.65;
      }

      // 6. Gravity & Move X / Move Y with precise tile & platform collisions
      p.vy = Math.min(PHYSICS.MAX_FALL, p.vy + PHYSICS.GRAVITY * dt);

      const wasGrounded = p.grounded;
      p.grounded = false;
      p.onIce = false;

      // Move X
      p.x += p.vx * dt;
      // Keep cleanly inside level horizontal bounds
      if (p.x < 4) { p.x = 4; p.vx = Math.max(0, p.vx); }
      if (p.x + p.w > level.cols * TILE - 4) {
        p.x = level.cols * TILE - 4 - p.w;
        p.vx = Math.min(0, p.vx);
      }
      this._resolveCollisionsX(p, level);

      // Move Y
      const prevBottom = p.y + p.h;
      p.y += p.vy * dt;
      this._resolveCollisionsY(p, level, prevBottom);

      // Ride moving platforms cleanly!
      for (const mp of s.movingPlatforms) {
        const horiz = p.x + p.w > mp.x + 2 && p.x < mp.x + mp.pxW - 2;
        if (horiz && p.vy >= 0 && prevBottom <= mp.prevY + 6 && p.y + p.h >= mp.y) {
          p.y = mp.y - p.h;
          p.vy = 0;
          p.grounded = true;
          p.x += mp.x - mp.prevX;
        }
      }

      if (p.grounded) {
        p.coyote = PHYSICS.COYOTE_TIME;
        if (!wasGrounded) {
          p.landSquash = 0.10;
          window.ABC.Audio.sfxLand();
          this._burstDust(p.x + p.w * 0.5, p.y + p.h, 4);
        }
        // Footstep sound & snow puffs while walking/running
        if (Math.abs(p.vx) > 28) {
          s.stepTimer += dt * (p.running ? 1.45 : 1.0);
          if (s.stepTimer >= 0.28) {
            s.stepTimer = 0;
            window.ABC.Audio.sfxStep(p.onIce);
            this._burstDust(p.x + p.w * 0.5, p.y + p.h, 1);
          }
        }
      }

      p.anim += dt * (p.running ? 1.35 : 1.0);

      // 7. Spike check
      this._checkSpikes(p, level);

      // 8. Checkpoints (strictly safe solid check!)
      this._checkCheckpoints(p);

      // 9. Falling icicles
      this._updateIcicles(dt, p, level);

      // 10. Enemies (stomp-only defeat!)
      this._updateEnemies(dt, p);

      // 11. Precipice fall check (never infinite loop!)
      if (p.y > level.rows * TILE + 64) {
        this._handleFallInPit();
      }

      // 12. Goal check
      if (!s.levelClearing && Math.abs(p.x + p.w * 0.5 - s.goal.x) < 28 && Math.abs(p.y + p.h - s.goal.y) < 56) {
        s.levelClearing = true;
        s.clearTimer = 1.25;
        p.vx = 0;
        window.ABC.Audio.sfxLevelComplete();
        this._burstHearts(s.goal.x, s.goal.y - 34, 12);
      }

      // 13. Particles & Smooth Camera
      this._updateParticles(dt);
      this._updateCamera(dt);
      this._pushHud();
    }

    _tileActiveSolid(level, c, r) {
      if (c < 0 || c >= level.cols || r < 0 || r >= level.rows) return false;
      const t = level.tiles[r][c];
      if (!isSolidTile(t)) return false;
      if (t === T.CRUMBLE) {
        const cs = this.state.crumbleMap.get(`${c},${r}`);
        if (cs && cs.gone) return false;
      }
      return true;
    }

    _resolveCollisionsX(p, level) {
      const topR = Math.floor((p.y + 3) / TILE);
      const botR = Math.floor((p.y + p.h - 3) / TILE);
      if (p.vx > 0) {
        const c = Math.floor((p.x + p.w) / TILE);
        for (let r = topR; r <= botR; r++) {
          if (this._tileActiveSolid(level, c, r)) {
            p.x = c * TILE - p.w;
            p.vx = 0;
            return;
          }
        }
      } else if (p.vx < 0) {
        const c = Math.floor(p.x / TILE);
        for (let r = topR; r <= botR; r++) {
          if (this._tileActiveSolid(level, c, r)) {
            p.x = (c + 1) * TILE;
            p.vx = 0;
            return;
          }
        }
      }
    }

    _resolveCollisionsY(p, level, prevBottom) {
      const leftC = Math.floor((p.x + 2) / TILE);
      const rightC = Math.floor((p.x + p.w - 2) / TILE);

      if (p.vy >= 0) {
        const r = Math.floor((p.y + p.h) / TILE);
        for (let c = leftC; c <= rightC; c++) {
          if (c < 0 || c >= level.cols || r < 0 || r >= level.rows) continue;
          const t = level.tiles[r][c];
          if (this._tileActiveSolid(level, c, r)) {
            p.y = r * TILE - p.h;
            p.vy = 0;
            p.grounded = true;
            if (isSlipperyTile(t)) p.onIce = true;
            if (t === T.CRUMBLE) {
              const key = `${c},${r}`;
              if (!this.state.crumbleMap.has(key)) {
                this.state.crumbleMap.set(key, { shaking: true, gone: false, timer: 0 });
              }
            }
            return;
          }
          if (isOneWayTile(t) && prevBottom <= r * TILE + 6) {
            p.y = r * TILE - p.h;
            p.vy = 0;
            p.grounded = true;
            return;
          }
        }
      } else {
        // Jumping up into ceiling or breakable ice blocks!
        const r = Math.floor(p.y / TILE);
        for (let c = leftC; c <= rightC; c++) {
          if (c < 0 || c >= level.cols || r < 0 || r >= level.rows) continue;
          if (this._tileActiveSolid(level, c, r)) {
            const t = level.tiles[r][c];
            if (t === T.BREAKABLE) {
              level.tiles[r][c] = T.EMPTY;
              this._burstIce(c * TILE + 16, r * TILE + 16);
              window.ABC.Audio.sfxBreakIce();
              this.state.shake = Math.max(this.state.shake, 0.35);
            }
            p.y = (r + 1) * TILE;
            p.vy = 20;
            return;
          }
        }
      }
    }

    _checkSpikes(p, level) {
      if (p.invuln > 0) return;
      const c0 = Math.floor((p.x + 4) / TILE);
      const c1 = Math.floor((p.x + p.w - 4) / TILE);
      const r0 = Math.floor((p.y + 8) / TILE);
      const r1 = Math.floor((p.y + p.h - 2) / TILE);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const t = level.tiles[r] && level.tiles[r][c];
          if (isSpikeTile(t)) {
            this._damagePlayer(p.facing > 0 ? -1 : 1);
            return;
          }
        }
      }
    }

    _checkCheckpoints(p) {
      for (const cp of this.state.checkpoints) {
        if (cp.active) continue;
        // Require player near post AND standing grounded/safe near the platform
        if (Math.abs(p.x + p.w * 0.5 - cp.x) < 28 && Math.abs(p.y + p.h - cp.y) < 36) {
          if (this._hasSafeSolidBelow(this.state.level, cp.respawnX, cp.respawnY)) {
            cp.active = true;
            p.safeX = cp.respawnX;
            p.safeY = cp.respawnY;
            window.ABC.Audio.sfxCheckpoint();
            this._burstHearts(cp.x, cp.y - 44, 7);
          }
        }
      }
    }

    _updateIcicles(dt, p, level) {
      for (const ic of this.state.icicles) {
        if (ic.state === 'hanging') {
          if (Math.abs(p.x + p.w * 0.5 - ic.x) < 62 && p.y > ic.y && p.y - ic.y < 240) {
            ic.state = 'shaking';
            ic.timer = 0;
          }
        } else if (ic.state === 'shaking') {
          ic.timer += dt;
          if (ic.timer >= 0.42) {
            ic.state = 'falling';
            ic.vy = 40;
            window.ABC.Audio.sfxIcicleFall();
          }
        } else if (ic.state === 'falling') {
          ic.vy = Math.min(460, ic.vy + 760 * dt);
          ic.y += ic.vy * dt;
          // Hit player?
          if (p.invuln <= 0 &&
              Math.abs(p.x + p.w * 0.5 - ic.x) < 13 &&
              ic.y + 26 > p.y + 4 && ic.y < p.y + p.h) {
            this._damagePlayer(p.x + p.w * 0.5 < ic.x ? -1 : 1);
            this._burstIce(ic.x, ic.y + 18);
            ic.state = 'respawn';
            ic.timer = 0;
          } else {
            // Hit solid tile or abyss?
            const r = Math.floor((ic.y + 26) / TILE);
            const c = Math.floor(ic.x / TILE);
            if (r >= level.rows || this._tileActiveSolid(level, c, r)) {
              this._burstIce(ic.x, Math.min(ic.y + 22, r * TILE));
              window.ABC.Audio.sfxBreakIce();
              ic.state = 'respawn';
              ic.timer = 0;
            }
          }
        } else if (ic.state === 'respawn') {
          ic.timer += dt;
          if (ic.timer >= 3.6) {
            ic.x = ic.homeX;
            ic.y = ic.homeY;
            ic.vy = 0;
            ic.state = 'hanging';
          }
        }
      }
    }

    _updateEnemies(dt, p) {
      for (const en of this.state.enemies) {
        if (en.dead) {
          en.deathTimer -= dt;
          continue;
        }
        en.anim += dt;
        en.x += en.vx * dt;
        if (en.x < en.minX) { en.x = en.minX; en.vx = Math.abs(en.speed); }
        if (en.x > en.maxX) { en.x = en.maxX; en.vx = -Math.abs(en.speed); }
        if (en.type === 'skua') {
          en.y = en.baseY + Math.sin(en.anim * 2.8) * 14;
        }

        // Collision with player (strict stomp-only defeat!)
        const eLeft = en.x - en.w * 0.5;
        const eRight = en.x + en.w * 0.5;
        const eTop = en.y + 2;
        const eBot = en.y + en.h + 4;
        const pRight = p.x + p.w;
        const pBot = p.y + p.h;

        if (pRight > eLeft && p.x < eRight && pBot > eTop && p.y < eBot) {
          const isStomp = p.vy > 0 && pBot - p.vy * PHYSICS.FIXED_DT <= eTop + 14;
          if (isStomp) {
            en.dead = true;
            en.deathTimer = 0.45;
            p.vy = this.input.jump ? PHYSICS.STOMP_HIGH_VY : PHYSICS.STOMP_BOUNCE_VY;
            p.grounded = false;
            this.state.shake = Math.max(this.state.shake, 0.25);
            window.ABC.Audio.sfxStomp();
            this._burstDust(en.x, en.y + 10, 7);
          } else if (p.invuln <= 0) {
            this._damagePlayer(p.x + p.w * 0.5 < en.x ? -1 : 1);
          }
        }
      }
    }

    _damagePlayer(knockDir) {
      const p = this.state.player;
      p.hearts -= 1;
      p.invuln = PHYSICS.INVULN_TIME;
      p.hurtTimer = PHYSICS.HURT_STUN;
      this.state.shake = 0.65;
      window.ABC.Audio.sfxHurt();
      this._burstDust(p.x + p.w * 0.5, p.y + 12, 6);

      if (p.hearts <= 0) {
        this._respawnAtCheckpoint(true);
      } else {
        p.vx = knockDir * 145;
        p.vy = -210;
        p.grounded = false;
      }
      this._pushHud();
    }

    _handleFallInPit() {
      const p = this.state.player;
      p.hearts -= 1;
      window.ABC.Audio.sfxHurt();
      this.state.shake = 0.7;
      if (p.hearts <= 0) {
        this._respawnAtCheckpoint(true);
      } else {
        this._respawnAtCheckpoint(false);
      }
      this._pushHud();
    }

    _respawnAtCheckpoint(restoreFullHearts) {
      const s = this.state;
      const p = s.player;
      const safe = this._findNearestSafePoint(s.level, p.safeX, p.safeY);
      p.x = safe.x;
      p.y = safe.y;
      p.vx = 0;
      p.vy = 0;
      p.coyote = 0;
      p.jumpBuffer = 0;
      p.hurtTimer = 0;
      p.invuln = PHYSICS.INVULN_TIME;
      p.grounded = true;
      if (restoreFullHearts) {
        p.hearts = p.maxHearts;
      }
      // Reset crumbled blocks & falling icicles so player can never softlock!
      s.crumbleMap.clear();
      for (const ic of s.icicles) {
        ic.x = ic.homeX;
        ic.y = ic.homeY;
        ic.vy = 0;
        ic.state = 'hanging';
      }
      this._burstHearts(p.x + p.w * 0.5, p.y - 6, 5);
      this._snapCamera();
    }

    // ---- Particles ----
    _burstDust(x, y, n) {
      for (let i = 0; i < n; i++) {
        this.state.particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y - Math.random() * 4,
          vx: (Math.random() - 0.5) * 65,
          vy: -18 - Math.random() * 42,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          sprite: Math.random() < 0.5 ? 4 : 5,
          size: 8 + Math.random() * 5,
        });
      }
    }

    _burstIce(x, y) {
      for (let i = 0; i < 9; i++) {
        this.state.particles.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 12,
          vx: (Math.random() - 0.5) * 150,
          vy: -60 - Math.random() * 140,
          grav: 420,
          life: 0.55 + Math.random() * 0.3,
          maxLife: 0.85,
          sprite: Math.random() < 0.5 ? 2 : 3,
          size: 10,
        });
      }
    }

    _burstHearts(x, y, n) {
      for (let i = 0; i < n; i++) {
        this.state.particles.push({
          x: x + (Math.random() - 0.5) * 24,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 44,
          vy: -36 - Math.random() * 42,
          life: 0.9 + Math.random() * 0.5,
          maxLife: 1.4,
          sprite: 6,
          size: 11,
        });
      }
    }

    _updateParticles(dt) {
      const list = this.state.particles;
      for (let i = list.length - 1; i >= 0; i--) {
        const pt = list[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.grav) pt.vy += pt.grav * dt;
        pt.life -= dt;
        if (pt.life <= 0) list.splice(i, 1);
      }
    }

    // ---- Smooth Camera ----
    _snapCamera() {
      const s = this.state;
      const p = s.player;
      const maxX = Math.max(0, s.level.cols * TILE - VIEW_W);
      const maxY = Math.max(0, s.level.rows * TILE - VIEW_H);
      s.camX = Math.max(0, Math.min(maxX, p.x - VIEW_W * 0.35));
      s.camY = Math.max(0, Math.min(maxY, p.y - VIEW_H * 0.58));
    }

    _updateCamera(dt) {
      const s = this.state;
      const p = s.player;
      const maxX = Math.max(0, s.level.cols * TILE - VIEW_W);
      const maxY = Math.max(0, s.level.rows * TILE - VIEW_H);
      const lookAhead = p.facing * 42;
      const targetX = Math.max(0, Math.min(maxX, p.x + lookAhead - VIEW_W * 0.38));
      const targetY = Math.max(0, Math.min(maxY, p.y - VIEW_H * 0.56));
      s.camX += (targetX - s.camX) * Math.min(1, dt * 6.5);
      s.camY += (targetY - s.camY) * Math.min(1, dt * 5.2);
    }

    _pushHud() {
      if (!this.ui.onHudUpdate || !this.state) return;
      const s = this.state;
      const progress = Math.max(0, Math.min(1, s.player.x / Math.max(1, s.goal.x)));
      this.ui.onHudUpdate({
        hearts: s.player.hearts,
        maxHearts: s.player.maxHearts,
        levelId: s.level.id,
        levelName: s.level.meta.name,
        progress,
      });
    }
  }

  window.ABC.GameEngine = GameEngine;
})();
