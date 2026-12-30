/* ============================================================================
   AMOR BAJO CERO — Pixel-Art Renderer & Atmospheric Parallax System
   Themes, animated aurora borealis, snow/blizzard particles, glowing crystals,
   crisp spritesheets, auto-edged tiles, and expressive characters.
   ============================================================================ */

(function () {
  'use strict';

  const { TILE, VIEW_W, VIEW_H, T, isSolidTile } = window.ABC;

  const THEME_PALETTES = {
    morning: {
      skyTop: '#1c3562', skyMid: '#4876a8', skyBot: '#b6dcf4',
      mtnFar: '#5d84b2', mtnMid: '#7fa6ce', mtnNear: '#a8cbe8',
      aurora: 0.45, stars: 0.35, snowRate: 42, cavern: false,
    },
    snowday: {
      skyTop: '#243c6b', skyMid: '#5882b4', skyBot: '#d2e8f8',
      mtnFar: '#6b90ba', mtnMid: '#8fb4d6', mtnNear: '#bcd9f0',
      aurora: 0.35, stars: 0.25, snowRate: 62, cavern: false,
    },
    glacier: {
      skyTop: '#122c56', skyMid: '#2f6a9e', skyBot: '#8fdcf2',
      mtnFar: '#3d74a4', mtnMid: '#5c9ec4', mtnNear: '#92d2ec',
      aurora: 0.70, stars: 0.55, snowRate: 48, cavern: false,
    },
    storm: {
      skyTop: '#0d182e', skyMid: '#213658', skyBot: '#4c6b92',
      mtnFar: '#273c5c', mtnMid: '#375074', mtnNear: '#536f96',
      aurora: 0.12, stars: 0.10, snowRate: 130, cavern: false,
    },
    horizon: {
      skyTop: '#161b48', skyMid: '#5e3c78', skyBot: '#e896a4',
      mtnFar: '#493c74', mtnMid: '#6e588e', mtnNear: '#a88cb4',
      aurora: 0.90, stars: 0.75, snowRate: 52, cavern: false,
    },
    cavern: {
      skyTop: '#070f20', skyMid: '#0d1d3c', skyBot: '#183862',
      mtnFar: '#112546', mtnMid: '#18345c', mtnNear: '#224874',
      aurora: 0.0, stars: 0.0, snowRate: 24, cavern: true,
    },
    crystal: {
      skyTop: '#100c2c', skyMid: '#221a52', skyBot: '#2e3876',
      mtnFar: '#1f1c4d', mtnMid: '#2c2b66', mtnNear: '#3d4588',
      aurora: 0.0, stars: 0.0, snowRate: 30, cavern: true, crystalTint: true,
    },
    abyss: {
      skyTop: '#050814', skyMid: '#0b142a', skyBot: '#162c4e',
      mtnFar: '#0d1a34', mtnMid: '#15284a', mtnNear: '#1e3a62',
      aurora: 0.0, stars: 0.0, snowRate: 36, cavern: true,
    },
    deepice: {
      skyTop: '#080e24', skyMid: '#12284d', skyBot: '#224d78',
      mtnFar: '#112344', mtnMid: '#1c3862', mtnNear: '#285284',
      aurora: 0.0, stars: 0.0, snowRate: 44, cavern: true,
    },
    reunion: {
      skyTop: '#11163d', skyMid: '#3a346e', skyBot: '#f0a6ba',
      mtnFar: '#3d3c74', mtnMid: '#68568e', mtnNear: '#b294ba',
      aurora: 1.0, stars: 0.90, snowRate: 38, cavern: false,
    },
  };

  class Renderer {
    constructor() {
      this.stars = [];
      for (let i = 0; i < 64; i++) {
        this.stars.push({
          x: Math.random() * VIEW_W,
          y: Math.random() * (VIEW_H * 0.62),
          phase: Math.random() * Math.PI * 2,
          size: Math.random() < 0.25 ? 2 : 1,
        });
      }
      this.snowflakes = [];
      for (let i = 0; i < 140; i++) {
        this.snowflakes.push({
          x: Math.random() * VIEW_W,
          y: Math.random() * VIEW_H,
          r: 0.8 + Math.random() * 1.8,
          sp: 18 + Math.random() * 34,
          drift: Math.random() * Math.PI * 2,
        });
      }
    }

    drawBackdrop(ctx, themeName, camX, time, windStrength) {
      const pal = THEME_PALETTES[themeName] || THEME_PALETTES.morning;

      // Sky gradient
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, pal.skyTop);
      grad.addColorStop(0.58, pal.skyMid);
      grad.addColorStop(1, pal.skyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Stars
      if (pal.stars > 0) {
        for (const s of this.stars) {
          const twinkle = 0.45 + 0.55 * Math.sin(time * 2.2 + s.phase);
          ctx.fillStyle = `rgba(255,250,240,${(pal.stars * twinkle).toFixed(2)})`;
          ctx.fillRect(Math.floor((s.x - camX * 0.03 + VIEW_W * 4) % VIEW_W), Math.floor(s.y), s.size, s.size);
        }
      }

      // Shimmering Aurora Borealis ribbons!
      if (pal.aurora > 0) {
        this.drawAurora(ctx, time, pal.aurora, themeName === 'reunion' || themeName === 'horizon');
      }

      if (pal.cavern) {
        // Distant glowing cavern arches & crystalline stalactites
        this.drawCavernParallax(ctx, camX, time, pal);
      } else {
        // Distant snow peaks & glaciers
        this.drawMountainLayer(ctx, camX * 0.10, 210, 56, 150, pal.mtnFar, '#e8f4ff', 0.25);
        this.drawMountainLayer(ctx, camX * 0.22, 245, 48, 118, pal.mtnMid, '#eef6ff', 0.32);
        this.drawMountainLayer(ctx, camX * 0.36, 282, 34, 92, pal.mtnNear, '#ffffff', 0.36);
      }

      // Subtle atmospheric horizon mist
      const mist = ctx.createLinearGradient(0, VIEW_H - 95, 0, VIEW_H);
      mist.addColorStop(0, 'rgba(255,255,255,0)');
      mist.addColorStop(1, pal.cavern ? 'rgba(62,138,204,0.16)' : 'rgba(232,244,255,0.20)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, VIEW_H - 95, VIEW_W, 95);

      // Wind streaks during storms!
      if (Math.abs(windStrength) > 0.15) {
        ctx.save();
        ctx.strokeStyle = `rgba(235,248,255,${Math.min(0.45, Math.abs(windStrength) * 0.4).toFixed(2)})`;
        ctx.lineWidth = 1;
        const dir = windStrength >= 0 ? 1 : -1;
        for (let i = 0; i < 16; i++) {
          const wy = ((i * 29 + time * 14) % VIEW_H);
          const wx = ((i * 97 + time * 420 * dir) % (VIEW_W + 120) + (VIEW_W + 120)) % (VIEW_W + 120) - 60;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + 42 * dir, wy + 5);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    drawAurora(ctx, time, alpha, warm) {
      ctx.save();
      const bands = warm
        ? [
            { y: 74, c1: [104, 248, 216], c2: [255, 148, 196], amp: 18, spd: 0.55 },
            { y: 108, c1: [164, 132, 252], c2: [122, 252, 226], amp: 14, spd: 0.42 },
          ]
        : [
            { y: 78, c1: [96, 246, 214], c2: [138, 162, 255], amp: 16, spd: 0.48 },
            { y: 112, c1: [116, 226, 248], c2: [222, 138, 212], amp: 12, spd: 0.36 },
          ];
      for (const b of bands) {
        for (let x = 0; x < VIEW_W; x += 4) {
          const wave = Math.sin(x * 0.011 + time * b.spd) * b.amp + Math.cos(x * 0.023 - time * 0.32) * 8;
          const h = 42 + Math.sin(x * 0.017 + time * 0.7) * 14;
          const mix = 0.5 + 0.5 * Math.sin(x * 0.008 + time * 0.25);
          const r = Math.round(b.c1[0] + (b.c2[0] - b.c1[0]) * mix);
          const gCol = Math.round(b.c1[1] + (b.c2[1] - b.c1[1]) * mix);
          const bl = Math.round(b.c1[2] + (b.c2[2] - b.c1[2]) * mix);
          const colPrefix = `rgba(${r},${gCol},${bl},`;
          const g = ctx.createLinearGradient(x, b.y + wave - h * 0.4, x, b.y + wave + h);
          g.addColorStop(0, colPrefix + '0)');
          g.addColorStop(0.32, colPrefix + (0.29 * alpha).toFixed(3) + ')');
          g.addColorStop(0.68, colPrefix + (0.13 * alpha).toFixed(3) + ')');
          g.addColorStop(1, colPrefix + '0)');
          ctx.fillStyle = g;
          ctx.fillRect(x, Math.floor(b.y + wave - h * 0.4), 4, Math.floor(h * 1.4));
        }
      }
      ctx.restore();
    }

    drawMountainLayer(ctx, scroll, baseY, amp, span, bodyCol, capCol, capRatio) {
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.moveTo(0, VIEW_H);
      for (let x = 0; x <= VIEW_W + 16; x += 16) {
        const wx = x + scroll;
        const idx = Math.floor(wx / span);
        const f = (wx - idx * span) / span;
        const h0 = Math.abs(Math.sin(idx * 2.13 + 0.7)) * amp + 14;
        const h1 = Math.abs(Math.sin((idx + 1) * 2.13 + 0.7)) * amp + 14;
        // Sharp crystalline glacier silhouette
        const peak = 1 - Math.abs(f * 2 - 1);
        const h = h0 * (1 - f) + h1 * f + peak * amp * 0.45;
        ctx.lineTo(x, Math.floor(baseY - h));
      }
      ctx.lineTo(VIEW_W + 16, VIEW_H);
      ctx.closePath();
      ctx.fill();

      // Snow ridge caps
      ctx.fillStyle = capCol;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      for (let x = 0; x <= VIEW_W + 16; x += 16) {
        const wx = x + scroll;
        const idx = Math.floor(wx / span);
        const f = (wx - idx * span) / span;
        const h0 = Math.abs(Math.sin(idx * 2.13 + 0.7)) * amp + 14;
        const h1 = Math.abs(Math.sin((idx + 1) * 2.13 + 0.7)) * amp + 14;
        const peak = 1 - Math.abs(f * 2 - 1);
        const h = h0 * (1 - f) + h1 * f + peak * amp * 0.45;
        const y = Math.floor(baseY - h);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let x = VIEW_W + 16; x >= 0; x -= 16) {
        const wx = x + scroll;
        const idx = Math.floor(wx / span);
        const f = (wx - idx * span) / span;
        const h0 = Math.abs(Math.sin(idx * 2.13 + 0.7)) * amp + 14;
        const h1 = Math.abs(Math.sin((idx + 1) * 2.13 + 0.7)) * amp + 14;
        const peak = 1 - Math.abs(f * 2 - 1);
        const h = h0 * (1 - f) + h1 * f + peak * amp * 0.45;
        ctx.lineTo(x, Math.floor(baseY - h + h * capRatio));
      }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    drawCavernParallax(ctx, camX, time, pal) {
      // Distant ice pillars
      const pillarSpacing = 128;
      const offset = -((camX * 0.16) % pillarSpacing);
      for (let x = offset - pillarSpacing; x < VIEW_W + pillarSpacing; x += pillarSpacing) {
        const w = 26 + ((Math.abs(Math.round(x)) * 13) % 18);
        const g = ctx.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, pal.mtnFar);
        g.addColorStop(0.5, pal.mtnNear);
        g.addColorStop(1, pal.mtnFar);
        ctx.fillStyle = g;
        ctx.fillRect(Math.floor(x), 0, w, VIEW_H);

        // Hanging faint background crystal glow
        const pulse = 0.25 + 0.18 * Math.sin(time * 1.8 + x * 0.03);
        ctx.fillStyle = pal.crystalTint
          ? `rgba(218,128,255,${pulse.toFixed(2)})`
          : `rgba(110,224,255,${pulse.toFixed(2)})`;
        ctx.fillRect(Math.floor(x + w * 0.3), 120, 8, 22);
      }
      // Subtle stalactite silhouette band along top
      ctx.fillStyle = pal.mtnFar;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let x = 0; x <= VIEW_W + 24; x += 24) {
        const h = 28 + Math.abs(Math.sin((x + camX * 0.28) * 0.04)) * 38;
        ctx.lineTo(x, Math.floor(h));
      }
      ctx.lineTo(VIEW_W + 24, 0);
      ctx.closePath();
      ctx.fill();
    }

    drawSnow(ctx, themeName, dt, windStrength, paused) {
      const pal = THEME_PALETTES[themeName] || THEME_PALETTES.morning;
      const count = Math.min(this.snowflakes.length, pal.snowRate);
      for (let i = 0; i < count; i++) {
        const f = this.snowflakes[i];
        if (!paused) {
          f.drift += dt * 1.6;
          const wx = windStrength * 140 + Math.sin(f.drift) * 16;
          f.x += wx * dt;
          f.y += (f.sp + Math.abs(windStrength) * 28) * dt;
          if (f.y > VIEW_H + 4) { f.y = -4; f.x = Math.random() * VIEW_W; }
          if (f.x > VIEW_W + 4) f.x = -4;
          if (f.x < -4) f.x = VIEW_W + 4;
        }
        const isCrystal = pal.cavern;
        ctx.fillStyle = isCrystal
          ? (i % 3 === 0 ? 'rgba(218,162,255,0.55)' : 'rgba(156,238,255,0.55)')
          : (pal.snowRate > 90 ? 'rgba(244,250,255,0.85)' : 'rgba(255,255,255,0.78)');
        const sz = f.r > 1.7 ? 2 : 1;
        ctx.fillRect(Math.floor(f.x), Math.floor(f.y), sz, sz);
      }
    }

    drawTile(ctx, tilesImg, level, c, r, x, y, crumbleState) {
      const t = level.tiles[r][c];
      if (!t || !tilesImg) return;
      if (t === T.CRUMBLE && crumbleState && crumbleState.gone) return;

      const leftSolid = c > 0 && isSolidTile(level.tiles[r][c - 1]);
      const rightSolid = c < level.cols - 1 && isSolidTile(level.tiles[r][c + 1]);
      let sx = 0, sy = 0;

      if (t === T.SNOW || t === T.REUNION_SNOW) {
        if (t === T.REUNION_SNOW) { sx = 7 * 32; sy = 3 * 32; }
        else if (!leftSolid && !rightSolid) { sx = 3 * 32; sy = 0; }
        else if (!leftSolid) { sx = 1 * 32; sy = 0; }
        else if (!rightSolid) { sx = 2 * 32; sy = 0; }
        else { sx = 0; sy = 0; }
      } else if (t === T.SNOW_DEEP) {
        sx = (!leftSolid ? 5 : !rightSolid ? 6 : 4) * 32;
        sy = 0;
      } else if (t === T.ICE) {
        sx = (!leftSolid && !rightSolid ? 3 : !leftSolid ? 1 : !rightSolid ? 2 : 0) * 32;
        sy = 32;
      } else if (t === T.CAVERN) {
        sx = (!leftSolid ? 1 : !rightSolid ? 2 : 0) * 32;
        sy = 64;
      } else if (t === T.CAVERN_DEEP) {
        sx = 3 * 32; sy = 64;
      } else if (t === T.BRIDGE) {
        sx = 7 * 32; sy = 0;
      } else if (t === T.CAV_BRIDGE) {
        sx = 5 * 32; sy = 64;
      } else if (t === T.BREAKABLE) {
        sx = 6 * 32; sy = 32;
      } else if (t === T.CRUMBLE) {
        sx = 3 * 32; sy = 96;
        if (crumbleState && crumbleState.shaking) {
          x += Math.sin(crumbleState.timer * 55) * 2;
          y += crumbleState.timer > 0.3 ? 1 : 0;
        }
      } else if (t === T.SPIKE_UP) {
        sx = 4 * 32; sy = 32;
      } else if (t === T.SPIKE_DOWN) {
        sx = 5 * 32; sy = 32;
      } else if (t === T.CAV_SPIKE) {
        sx = 7 * 32; sy = 64;
      } else if (t === T.CRYSTAL_SOLID) {
        sx = 4 * 32; sy = 64;
      }
      ctx.drawImage(tilesImg, sx, sy, 32, 32, Math.floor(x), Math.floor(y), 32, 32);
    }

    drawProp(ctx, propsImg, prop, x, y, time) {
      if (!propsImg) return;
      const baseY = Math.floor(y);
      switch (prop.type) {
        case 'igloo':
          ctx.drawImage(propsImg, 0, 0, 64, 48, Math.floor(x), baseY - 47, 64, 48);
          break;
        case 'pine':
          ctx.drawImage(propsImg, 96, 64, 32, 48, Math.floor(x), baseY - 45, 32, 48);
          break;
        case 'sign':
          ctx.drawImage(propsImg, 128, 64, 32, 32, Math.floor(x), baseY - 30, 32, 32);
          break;
        case 'lantern': {
          // Warm glowing halo behind lantern
          const pulse = 0.22 + 0.08 * Math.sin(time * 4.5 + prop.col);
          const g = ctx.createRadialGradient(x + 16, baseY - 14, 2, x + 16, baseY - 14, 36);
          g.addColorStop(0, `rgba(255,212,130,${pulse.toFixed(2)})`);
          g.addColorStop(1, 'rgba(255,190,100,0)');
          ctx.fillStyle = g;
          ctx.fillRect(Math.floor(x - 20), Math.floor(baseY - 50), 72, 72);
          ctx.drawImage(propsImg, 160, 64, 32, 32, Math.floor(x), baseY - 29, 32, 32);
          break;
        }
        case 'mound':
          ctx.drawImage(propsImg, 192, 64, 32, 32, Math.floor(x), baseY - 28, 32, 32);
          break;
        case 'boulder':
          ctx.drawImage(propsImg, 0, 128, 32, 32, Math.floor(x), baseY - 30, 32, 32);
          break;
        case 'crystal_cyan':
        case 'crystal_magenta':
        case 'crystal_gold': {
          const sx = prop.type === 'crystal_cyan' ? 0 : prop.type === 'crystal_magenta' ? 32 : 64;
          const glowCol =
            prop.type === 'crystal_cyan' ? 'rgba(98,236,255,' :
            prop.type === 'crystal_magenta' ? 'rgba(232,120,255,' :
            'rgba(255,212,118,';
          const pulse = 0.20 + 0.09 * Math.sin(time * 3.0 + prop.col * 0.7);
          const g = ctx.createRadialGradient(x + 16, baseY - 14, 2, x + 16, baseY - 14, 38);
          g.addColorStop(0, glowCol + pulse.toFixed(2) + ')');
          g.addColorStop(1, glowCol + '0)');
          ctx.fillStyle = g;
          ctx.fillRect(Math.floor(x - 22), Math.floor(baseY - 52), 76, 76);
          ctx.drawImage(propsImg, sx, 64, 32, 32, Math.floor(x), baseY - 30, 32, 32);
          break;
        }
      }
    }

    drawCheckpoint(ctx, propsImg, cp, camX, camY, time) {
      if (!propsImg) return;
      const x = Math.floor(cp.x - camX - 16);
      const y = Math.floor(cp.y - camY - 62);
      if (cp.active) {
        // Warm rosy beacon aura!
        const pulse = 0.28 + 0.12 * Math.sin(time * 5.0);
        const g = ctx.createRadialGradient(x + 16, y + 24, 2, x + 16, y + 24, 42);
        g.addColorStop(0, `rgba(255,134,174,${pulse.toFixed(2)})`);
        g.addColorStop(1, 'rgba(255,112,158,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 26, y - 18, 84, 84);
        const frame = Math.floor(time * 5) % 2;
        ctx.drawImage(propsImg, 96 + frame * 32, 0, 32, 64, x, y, 32, 64);
      } else {
        ctx.drawImage(propsImg, 64, 0, 32, 64, x, y, 32, 64);
      }
    }

    drawGoalArch(ctx, propsImg, goal, camX, camY, time, isLevel10) {
      if (isLevel10) return; // Level 10 goal is the family waiting in the clearing!
      if (!propsImg) return;
      const x = Math.floor(goal.x - camX - 32);
      const y = Math.floor(goal.y - camY - 60);
      const pulse = 0.24 + 0.10 * Math.sin(time * 3.4);
      const g = ctx.createRadialGradient(x + 32, y + 34, 8, x + 32, y + 34, 54);
      g.addColorStop(0, `rgba(148,255,232,${pulse.toFixed(2)})`);
      g.addColorStop(0.6, `rgba(255,158,204,${(pulse * 0.6).toFixed(2)})`);
      g.addColorStop(1, 'rgba(255,158,204,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 24, y - 20, 112, 112);
      ctx.drawImage(propsImg, 160, 0, 64, 64, x, y, 64, 64);
    }

    drawFamilyIdle(ctx, familyImg, x, y, time, facing) {
      if (!familyImg) return;
      const drawSprite = (row, col, dx, dy, flip) => {
        ctx.save();
        ctx.translate(Math.floor(x + dx), Math.floor(y + dy));
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(familyImg, col * 32, row * 32, 32, 32, -16, -29, 32, 32);
        ctx.restore();
      };
      const bob = Math.floor(time * 2.2) % 2;
      drawSprite(0, bob, 26, 0, facing < 0);   // Husband
      drawSprite(1, bob, 4, 0, facing < 0);    // Baby boy
      drawSprite(2, bob, 16, 0, facing < 0);   // Baby girl
    }

    drawSpriteCell(ctx, img, col, row, sx, sy, flip, alpha) {
      if (!img) return;
      ctx.save();
      if (alpha !== undefined && alpha < 1) ctx.globalAlpha = alpha;
      ctx.translate(Math.floor(sx), Math.floor(sy));
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(img, col * 32, row * 32, 32, 32, -16, -29, 32, 32);
      ctx.restore();
    }

    drawWorld(ctx, state, assets, time) {
      const level = state.level;
      const camX = Math.floor(state.camX);
      const camY = Math.floor(state.camY);

      ctx.imageSmoothingEnabled = false;

      // Backdrop + parallax
      this.drawBackdrop(ctx, level.meta.theme, camX, time, state.windCurrent);

      // Decorative background props (behind tiles/player)
      const propsImg = assets.get('props');
      const tilesImg = assets.get('tiles');
      for (const prop of level.props) {
        const px = prop.col * TILE - camX;
        const py = prop.row * TILE - camY;
        if (px < -80 || px > VIEW_W + 80) continue;
        this.drawProp(ctx, propsImg, prop, px, py, time);
      }

      // Goal glacial arch (or family silhouettes on Level 10!)
      this.drawGoalArch(ctx, propsImg, state.goal, camX, camY, time, level.id === 10);
      if (level.id === 10) {
        this.drawFamilyIdle(ctx, assets.get('family'), state.goal.x + 170 - camX, state.goal.y + 32 - camY, time, -1);
      }

      // Checkpoints
      for (const cp of state.checkpoints) {
        if (cp.x - camX < -60 || cp.x - camX > VIEW_W + 60) continue;
        this.drawCheckpoint(ctx, propsImg, cp, camX, camY, time);
      }

      // Visible tiles
      const c0 = Math.max(0, Math.floor(camX / TILE) - 1);
      const c1 = Math.min(level.cols - 1, Math.ceil((camX + VIEW_W) / TILE) + 1);
      const r0 = Math.max(0, Math.floor(camY / TILE) - 1);
      const r1 = Math.min(level.rows - 1, Math.ceil((camY + VIEW_H) / TILE) + 1);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const t = level.tiles[r][c];
          if (!t) continue;
          const key = `${c},${r}`;
          const crumbleState = t === T.CRUMBLE ? state.crumbleMap.get(key) : null;
          this.drawTile(ctx, tilesImg, level, c, r, c * TILE - camX, r * TILE - camY, crumbleState);
        }
      }

      // Moving platforms
      if (tilesImg) {
        for (const mp of state.movingPlatforms) {
          const mx = Math.floor(mp.x - camX);
          const my = Math.floor(mp.y - camY);
          if (mx + mp.w * TILE < -20 || mx > VIEW_W + 20) continue;
          for (let i = 0; i < mp.w; i++) {
            const tileIdx = i === 0 ? 0 : i === mp.w - 1 ? 2 : 1;
            ctx.drawImage(tilesImg, tileIdx * 32, 96, 32, 16, mx + i * 32, my, 32, 16);
          }
        }
      }

      // Falling icicles
      if (tilesImg) {
        for (const ic of state.icicles) {
          if (ic.state === 'respawn') continue;
          const shake = ic.state === 'shaking' ? Math.sin(ic.timer * 58) * 2 : 0;
          ctx.drawImage(
            tilesImg, 4 * 32, 96, 32, 32,
            Math.floor(ic.x - camX - 16 + shake),
            Math.floor(ic.y - camY),
            32, 32
          );
        }
      }

      // Enemies
      const enemiesImg = assets.get('enemies');
      for (const en of state.enemies) {
        if (en.dead && en.deathTimer <= 0) continue;
        const ex = en.x - camX;
        const ey = en.y - camY;
        if (ex < -48 || ex > VIEW_W + 48) continue;
        const row = en.type === 'seal' ? 0 : en.type === 'crab' ? 1 : en.type === 'skua' ? 2 : 3;
        const col = en.dead ? 4 : Math.floor(en.anim * 6) % 4;
        const alpha = en.dead ? Math.max(0, en.deathTimer / 0.45) : 1;
        this.drawSpriteCell(ctx, enemiesImg, col, row, ex, ey + en.h, en.vx < 0, alpha);
      }

      // Protagonist
      const p = state.player;
      const pImg = assets.get('protagonist');
      let pRow = 0, pCol = 0;
      if (p.hurtTimer > 0) { pRow = 2; pCol = 0; }
      else if (!p.grounded) {
        pRow = 1;
        pCol = p.vy < -60 ? 4 : p.vy > 80 ? 6 : 5;
      } else if (p.landSquash > 0) {
        pRow = 1; pCol = 7;
      } else if (Math.abs(p.vx) > 18) {
        if (p.running && Math.abs(p.vx) > 165) {
          pRow = 1;
          pCol = Math.floor(p.anim * 10) % 4;
        } else {
          pRow = 0;
          pCol = 4 + (Math.floor(p.anim * 8) % 4);
        }
      } else {
        pRow = 0;
        const idleSeq = [0, 0, 1, 2, 0, 1, 0, 3];
        pCol = idleSeq[Math.floor(p.anim * 2.2) % idleSeq.length];
      }
      const blink = p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0;
      this.drawSpriteCell(
        ctx, pImg, pCol, pRow,
        p.x + p.w * 0.5 - camX,
        p.y + p.h - camY,
        p.facing < 0,
        blink ? 0.42 : 1
      );

      // Floating world particles (dust, ice shards, checkpoint hearts!)
      const partImg = assets.get('particles');
      for (const pt of state.particles) {
        const px = Math.floor(pt.x - camX);
        const py = Math.floor(pt.y - camY);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
        if (partImg && pt.sprite !== undefined) {
          const sz = pt.size || 12;
          ctx.drawImage(partImg, pt.sprite * 16, 0, 16, 16, px - sz / 2, py - sz / 2, sz, sz);
        } else {
          ctx.fillStyle = pt.color || '#ffffff';
          ctx.fillRect(px, py, pt.size || 2, pt.size || 2);
        }
        ctx.restore();
      }

      // Snow overlay particles
      this.drawSnow(ctx, level.meta.theme, state.lastDt || 0.016, state.windCurrent, state.paused);
    }
  }

  window.ABC.Renderer = Renderer;
})();
