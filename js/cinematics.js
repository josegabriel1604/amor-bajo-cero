/* ============================================================================
   AMOR BAJO CERO — Animated Story Cinematics
   1. Intro: Family together -> storm intensifies -> separation -> Mom sets off
   2. Cave Transition (Level 5 -> 6): Entering the glowing Frozen Caverns
   3. Finale (After Level 10): Reunion, babies run to Mom, embrace, gentle snow,
      warm music, smooth transition to Dedication Screen!
   ============================================================================ */

(function () {
  'use strict';

  const { VIEW_W, VIEW_H } = window.ABC;

  class CinematicPlayer {
    constructor(renderer) {
      this.renderer = renderer;
      this.active = false;
      this.kind = null; // 'intro' | 'cave' | 'ending'
      this.t = 0;
      this.duration = 16;
      this.onComplete = null;
      this.hearts = [];
      this.fade = 0;
    }

    start(kind, onComplete) {
      this.active = true;
      this.kind = kind;
      this.t = 0;
      this.onComplete = onComplete;
      this.hearts = [];
      this.fade = 0;
      this.duration = kind === 'intro' ? 16.5 : kind === 'cave' ? 9.5 : 15.5;
    }

    skip() {
      if (!this.active) return;
      const cb = this.onComplete;
      this.active = false;
      this.onComplete = null;
      if (cb) cb();
    }

    update(dt) {
      if (!this.active) return;
      this.t += dt;

      // Floating warm hearts during joyful scenes
      const spawnHearts =
        (this.kind === 'intro' && this.t < 4.5) ||
        (this.kind === 'ending' && this.t > 5.0 && this.t < 14.5);
      if (spawnHearts && Math.random() < dt * 2.4) {
        this.hearts.push({
          x: VIEW_W * 0.5 + (Math.random() - 0.5) * 90,
          y: 232 - Math.random() * 14,
          vy: -18 - Math.random() * 18,
          drift: Math.random() * 6,
          life: 2.2,
          maxLife: 2.2,
        });
      }
      for (let i = this.hearts.length - 1; i >= 0; i--) {
        const h = this.hearts[i];
        h.y += h.vy * dt;
        h.x += Math.sin(this.t * 2 + h.drift) * 14 * dt;
        h.life -= dt;
        if (h.life <= 0) this.hearts.splice(i, 1);
      }

      if (this.t >= this.duration) {
        this.skip();
      }
    }

    _drawCaption(ctx, text, alpha) {
      if (!text || alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = 'rgba(10, 18, 36, 0.72)';
      const boxH = 44;
      const by = VIEW_H - boxH - 18;
      ctx.fillRect(48, by, VIEW_W - 96, boxH);
      ctx.strokeStyle = 'rgba(255, 198, 214, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(48, by, VIEW_W - 96, boxH);
      ctx.fillStyle = '#fff5f8';
      ctx.font = '600 13px "Nunito", "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, VIEW_W / 2, by + boxH / 2);
      ctx.restore();
    }

    _drawPenguin(ctx, img, row, col, x, y, flip, scale) {
      if (!img) return;
      const s = scale || 1;
      ctx.save();
      ctx.translate(Math.floor(x), Math.floor(y));
      ctx.scale((flip ? -1 : 1) * s, s);
      ctx.drawImage(img, col * 32, row * 32, 32, 32, -16, -29, 32, 32);
      ctx.restore();
    }

    _drawHearts(ctx, partImg) {
      if (!partImg) return;
      for (const h of this.hearts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, h.life / h.maxLife);
        ctx.drawImage(partImg, 6 * 16, 0, 16, 16, Math.floor(h.x - 8), Math.floor(h.y - 8), 16, 16);
        ctx.restore();
      }
    }

    _drawGround(ctx, tilesImg, tileStyle, yTop) {
      if (!tilesImg) return;
      const sx = tileStyle === 'reunion' ? 7 * 32 : tileStyle === 'cavern' ? 0 : 0;
      const sy = tileStyle === 'reunion' ? 3 * 32 : tileStyle === 'cavern' ? 2 * 32 : 0;
      const dsy = tileStyle === 'cavern' ? 2 * 32 : 0;
      const dsx = tileStyle === 'cavern' ? 3 * 32 : 4 * 32;
      for (let x = 0; x < VIEW_W + 32; x += 32) {
        ctx.drawImage(tilesImg, sx, sy, 32, 32, x, yTop, 32, 32);
        for (let y = yTop + 32; y < VIEW_H; y += 32) {
          ctx.drawImage(tilesImg, dsx, dsy, 32, 32, x, y, 32, 32);
        }
      }
    }

    render(ctx, assets) {
      if (!this.active) return;
      ctx.imageSmoothingEnabled = false;
      const pImg = assets.get('protagonist');
      const fImg = assets.get('family');
      const tilesImg = assets.get('tiles');
      const propsImg = assets.get('props');
      const partImg = assets.get('particles');
      const groundY = 278;

      if (this.kind === 'intro') {
        const stormMix = Math.max(0, Math.min(1, (this.t - 4.0) / 3.5));
        const calmBack = Math.max(0, Math.min(1, (this.t - 11.5) / 2.2));
        const wind = stormMix * (1 - calmBack * 0.72) * 1.15;
        window.ABC.Audio.setWindIntensity(wind * 0.85);

        const theme = stormMix > 0.45 && calmBack < 0.7 ? 'storm' : 'horizon';
        this.renderer.drawBackdrop(ctx, theme, this.t * (10 + wind * 20), this.t, wind);
        this._drawGround(ctx, tilesImg, 'snow', groundY);
        if (propsImg) {
          ctx.drawImage(propsImg, 0, 0, 64, 48, 72, groundY - 47, 64, 48);
          ctx.drawImage(propsImg, 96, 64, 32, 48, 520, groundY - 45, 32, 48);
          ctx.drawImage(propsImg, 160, 64, 32, 32, 232, groundY - 29, 32, 32);
        }

        const bob = Math.floor(this.t * 2.5) % 2;
        if (this.t < 4.5) {
          // Scene 1: Happy family huddled together under aurora
          this._drawPenguin(ctx, pImg, 0, bob === 0 ? 0 : 3, 288, groundY, false, 1.35);
          this._drawPenguin(ctx, fImg, 0, bob, 350, groundY, true, 1.35);
          this._drawPenguin(ctx, fImg, 1, bob, 314, groundY, false, 1.25);
          this._drawPenguin(ctx, fImg, 2, bob, 329, groundY, true, 1.25);
          this._drawHearts(ctx, partImg);
          this._drawCaption(ctx, 'Bajo la aurora del sur, una pequeña familia vivía en paz...', this._capAlpha(0.3, 4.3));
        } else if (this.t < 8.2) {
          // Scene 2: Storm arrives, everyone shivers tightly
          const sh = Math.floor(this.t * 9) % 2;
          const jx = (sh === 0 ? -1.5 : 1.5);
          this._drawPenguin(ctx, pImg, 2, 3 + sh, 288 + jx, groundY, false, 1.35);
          this._drawPenguin(ctx, fImg, 0, 2, 350 + jx, groundY, true, 1.35);
          this._drawPenguin(ctx, fImg, 1, 7, 314 + jx, groundY, false, 1.25);
          this._drawPenguin(ctx, fImg, 2, 7, 329 + jx, groundY, true, 1.25);
          this._drawCaption(ctx, 'Pero una noche, una feroz tormenta de nieve oscureció el cielo.', this._capAlpha(4.5, 8.0));
        } else if (this.t < 11.8) {
          // Scene 3: Huge gust sweeps dad & babies away to the right, mom slides left!
          const p = (this.t - 8.2) / 3.6;
          const driftR = p * 360;
          const driftL = p * 120;
          this._drawPenguin(ctx, pImg, 2, 0, 288 - driftL, groundY, false, 1.35);
          this._drawPenguin(ctx, fImg, 0, 3 + (Math.floor(this.t * 10) % 4), 350 + driftR, groundY, false, 1.35);
          this._drawPenguin(ctx, fImg, 1, 2 + (Math.floor(this.t * 11) % 4), 314 + driftR, groundY, false, 1.25);
          this._drawPenguin(ctx, fImg, 2, 2 + (Math.floor(this.t * 11) % 4), 329 + driftR, groundY, false, 1.25);
          // White blizzard gust wash
          ctx.fillStyle = `rgba(232,244,255,${(Math.sin(p * Math.PI) * 0.65).toFixed(2)})`;
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          this._drawCaption(ctx, 'El viento los separó en un instante...', this._capAlpha(8.3, 11.5));
        } else {
          // Scene 4: Determined protagonist stands up and steps toward the horizon
          const walk = Math.min(1, Math.max(0, (this.t - 13.0) / 3.0));
          const px = 168 + walk * 190;
          const frame = walk > 0 ? 4 + (Math.floor(this.t * 8) % 4) : 5;
          const row = walk > 0 ? 0 : 2;
          this._drawPenguin(ctx, pImg, row, frame, px, groundY, false, 1.35);
          this._drawCaption(ctx, '«No importa cuán largo sea el camino... volveré con ustedes.»', this._capAlpha(11.9, 16.0));
        }

        // Extra driving snow during storm
        this.renderer.drawSnow(ctx, theme, 0.016, wind, false);

      } else if (this.kind === 'cave') {
        const enter = Math.max(0, Math.min(1, (this.t - 3.0) / 5.5));
        const theme = this.t < 5.5 ? 'horizon' : 'cavern';
        this.renderer.drawBackdrop(ctx, theme, this.t * 16, this.t, (1 - enter) * 0.35);
        this._drawGround(ctx, tilesImg, this.t < 5.5 ? 'snow' : 'cavern', groundY);

        // Colossal cavern archway on right
        if (propsImg) {
          const cx = 420;
          ctx.fillStyle = '#0e1b34';
          ctx.fillRect(cx, 60, 260, groundY - 60);
          ctx.fillStyle = '#1d365c';
          ctx.fillRect(cx - 18, 86, 22, groundY - 86);
          // Soft cyan beckoning glow from inside cavern
          const glow = ctx.createRadialGradient(cx + 30, groundY - 48, 8, cx + 30, groundY - 48, 120);
          glow.addColorStop(0, 'rgba(98,236,255,0.45)');
          glow.addColorStop(1, 'rgba(98,236,255,0)');
          ctx.fillStyle = glow;
          ctx.fillRect(cx - 90, groundY - 170, 240, 180);
          ctx.drawImage(propsImg, 0, 64, 32, 32, cx + 6, groundY - 30, 32, 32);
          ctx.drawImage(propsImg, 32, 64, 32, 32, cx + 74, groundY - 30, 32, 32);
        }

        const px = 110 + Math.min(1, this.t / 7.5) * 380;
        const moving = this.t < 7.8;
        this._drawPenguin(ctx, pImg, 0, moving ? 4 + (Math.floor(this.t * 7) % 4) : 0, px, groundY, false, 1.35);
        this.renderer.drawSnow(ctx, theme, 0.016, 0.08, false);
        if (this.t < 4.5) {
          this._drawCaption(ctx, 'Al fin la tormenta cede... pero el camino continúa bajo el hielo.', this._capAlpha(0.3, 4.4));
        } else {
          this._drawCaption(ctx, 'Una luz cristalina guía sus pasos hacia las cavernas congeladas.', this._capAlpha(4.6, 9.0));
        }

      } else if (this.kind === 'ending') {
        // Emotional Family Reunion under radiant Aurora Borealis!
        this.renderer.drawBackdrop(ctx, 'reunion', this.t * 8, this.t, 0.04);
        this._drawGround(ctx, tilesImg, 'reunion', groundY);
        if (propsImg) {
          ctx.drawImage(propsImg, 96, 64, 32, 48, 48, groundY - 45, 32, 48);
          ctx.drawImage(propsImg, 96, 64, 32, 48, 558, groundY - 45, 32, 48);
          ctx.drawImage(propsImg, 160, 64, 32, 32, 198, groundY - 29, 32, 32);
          ctx.drawImage(propsImg, 160, 64, 32, 32, 422, groundY - 29, 32, 32);
        }

        const t = this.t;
        const bob = Math.floor(t * 2.5) % 2;

        if (t < 2.8) {
          // 1. Mom walks onto the clearing and spots her family
          const p = Math.min(1, t / 2.2);
          const mx = 100 + p * 120;
          this._drawPenguin(ctx, pImg, 0, p < 1 ? 4 + (Math.floor(t * 8) % 4) : 0, mx, groundY, false, 1.4);
          this._drawPenguin(ctx, fImg, 0, bob, 412, groundY, true, 1.4);
          this._drawPenguin(ctx, fImg, 1, bob, 376, groundY, true, 1.28);
          this._drawPenguin(ctx, fImg, 2, bob, 392, groundY, true, 1.28);
          this._drawCaption(ctx, 'Al salir de las cavernas, una silueta conocida la esperaba...', this._capAlpha(0.2, 2.7));
        } else if (t < 4.8) {
          // 2. Both recognize each other! Warm heart bursts above them!
          this._drawPenguin(ctx, pImg, 0, 3, 220, groundY, false, 1.4);
          this._drawPenguin(ctx, fImg, 0, 0, 412, groundY, true, 1.4);
          this._drawPenguin(ctx, fImg, 1, bob, 376, groundY, true, 1.28);
          this._drawPenguin(ctx, fImg, 2, bob, 392, groundY, true, 1.28);
          // Exclamation / recognition sparkles
          if (partImg) {
            const pop = Math.sin((t - 2.8) * 3.0) * 5;
            ctx.drawImage(partImg, 6 * 16, 0, 16, 16, 212, groundY - 58 - pop, 16, 16);
            ctx.drawImage(partImg, 6 * 16, 0, 16, 16, 404, groundY - 58 - pop, 16, 16);
          }
          this._drawCaption(ctx, '¡Por fin se vuelven a encontrar!', this._capAlpha(2.9, 4.7));
        } else if (t < 7.6) {
          // 3. Two babies run eagerly to Mom, husband walks happily forward!
          const p = Math.min(1, (t - 4.8) / 2.2);
          const mx = 220 + p * 74;
          const dx = 412 - p * 70;
          const bx = 376 - p * 74;
          const gx = 392 - p * 68;
          this._drawPenguin(ctx, pImg, 1, p < 1 ? Math.floor(t * 9) % 4 : 0, mx, groundY, false, 1.4);
          this._drawPenguin(ctx, fImg, 0, p < 1 ? 3 + (Math.floor(t * 7) % 4) : 0, dx, groundY, true, 1.4);
          this._drawPenguin(ctx, fImg, 1, p < 1 ? 2 + (Math.floor(t * 12) % 4) : 6, bx, groundY, true, 1.28);
          this._drawPenguin(ctx, fImg, 2, p < 1 ? 2 + (Math.floor(t * 12) % 4) : 6, gx, groundY, true, 1.28);
          this._drawHearts(ctx, partImg);
          this._drawCaption(ctx, 'Sus pequeños corren a abrazarla entre lágrimas de alegría.', this._capAlpha(4.9, 7.5));
        } else {
          // 4. Tight warm family embrace + gentle drifting snow + glowing aurora
          const hBob = Math.floor(t * 2.0) % 2;
          // Soft warm lantern aura behind the embracing family
          const g = ctx.createRadialGradient(320, groundY - 24, 10, 320, groundY - 24, 110);
          g.addColorStop(0, 'rgba(255,198,214,0.34)');
          g.addColorStop(1, 'rgba(255,158,196,0)');
          ctx.fillStyle = g;
          ctx.fillRect(200, groundY - 140, 240, 160);

          this._drawPenguin(ctx, pImg, 2, 1 + hBob, 304, groundY + hBob, false, 1.45);
          this._drawPenguin(ctx, fImg, 0, 7, 336, groundY + hBob, true, 1.45);
          this._drawPenguin(ctx, fImg, 1, 6, 312, groundY + 1, false, 1.26);
          this._drawPenguin(ctx, fImg, 2, 6, 328, groundY + 1, true, 1.26);
          this._drawHearts(ctx, partImg);
          this._drawCaption(ctx, 'El amor siempre encuentra el camino a casa.', this._capAlpha(7.8, 14.0));
        }

        // Gentle soft slow snow
        this.renderer.drawSnow(ctx, 'reunion', 0.012, 0.02, false);
      }

      // Smooth fade-in and fade-out at edges
      let edgeFade = 0;
      if (this.t < 0.7) edgeFade = 1 - this.t / 0.7;
      else if (this.t > this.duration - 1.2) edgeFade = (this.t - (this.duration - 1.2)) / 1.2;
      if (edgeFade > 0.01) {
        ctx.fillStyle = `rgba(10, 16, 34, ${Math.min(1, edgeFade).toFixed(2)})`;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
    }

    _capAlpha(start, end) {
      if (this.t < start || this.t > end) return 0;
      if (this.t < start + 0.5) return (this.t - start) / 0.5;
      if (this.t > end - 0.5) return (end - this.t) / 0.5;
      return 1;
    }
  }

  window.ABC.CinematicPlayer = CinematicPlayer;
})();
