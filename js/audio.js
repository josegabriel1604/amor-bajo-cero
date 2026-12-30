/* ============================================================================
   AMOR BAJO CERO — Original Procedural Web Audio Music & SFX Engine
   100% original compositions synthesized in real time. Zero external deps.
   Themes: menu, antarctica, storm, cavern, finale
   ============================================================================ */

(function () {
  'use strict';

  const NOTE_FREQ = {
    C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.0, Ab4: 415.30, A4: 440.0, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51,
  };

  // Original musical patterns (melody + bass + optional arp)
  const THEMES = {
    menu: {
      bpm: 84,
      stepDur: 0.357, // eighth note feel waltz-like
      wave: 'triangle',
      padWave: 'sine',
      melody: [
        'F4', null, 'A4', null, 'C5', null, 'E5', 'D5', 'C5', null, 'A4', null,
        'Bb4', null, 'D5', null, 'F5', null, 'D5', null, 'C5', null, null, null,
        'A4', null, 'C5', null, 'F5', null, 'G5', 'F5', 'E5', null, 'C5', null,
        'D5', null, 'A4', null, 'Bb4', null, 'C5', null, 'F4', null, null, null,
      ],
      bass: [
        'F3', null, null, null, 'C3', null, 'F3', null, null, null, 'A3', null,
        'Bb3', null, null, null, 'D3', null, 'C3', null, null, null, 'G3', null,
        'A3', null, null, null, 'F3', null, 'C3', null, null, null, 'E3', null,
        'D3', null, null, null, 'Bb3', null, 'C3', null, 'F3', null, null, null,
      ],
      windGain: 0.04,
    },
    antarctica: {
      bpm: 124,
      stepDur: 0.24,
      wave: 'triangle',
      padWave: 'sine',
      melody: [
        'C5', null, 'E5', 'G5', 'A5', null, 'G5', null, 'E5', 'D5', 'C5', null, 'D5', null, null, null,
        'E5', null, 'G5', 'A5', 'C6', null, 'A5', 'G5', 'E5', null, 'D5', null, 'G4', null, null, null,
        'A4', null, 'C5', 'E5', 'F5', null, 'E5', 'C5', 'D5', null, 'F5', 'A5', 'G5', null, null, null,
        'E5', null, 'C5', 'D5', 'E5', null, 'G5', 'D5', 'C5', null, null, null, null, null, null, null,
      ],
      bass: [
        'C3', null, 'G3', null, 'C3', null, 'G3', null, 'A3', null, 'E3', null, 'G3', null, 'D3', null,
        'C3', null, 'G3', null, 'F3', null, 'C3', null, 'G3', null, 'D3', null, 'G3', null, 'B3', null,
        'A3', null, 'E3', null, 'F3', null, 'C3', null, 'D3', null, 'A3', null, 'G3', null, 'D3', null,
        'C3', null, 'G3', null, 'G3', null, 'B3', null, 'C3', null, 'G3', null, 'C3', null, null, null,
      ],
      windGain: 0.05,
    },
    storm: {
      bpm: 142,
      stepDur: 0.21,
      wave: 'sawtooth',
      padWave: 'triangle',
      filterFreq: 980,
      melody: [
        'D5', null, 'D5', 'F5', 'E5', null, 'C5', null, 'A4', null, 'C5', 'D5', 'E5', null, null, null,
        'F5', null, 'E5', 'D5', 'A5', null, 'G5', 'F5', 'E5', null, 'D5', 'C5', 'D5', null, null, null,
        'Bb4', null, 'D5', 'F5', 'G5', null, 'F5', 'D5', 'E5', null, 'G5', 'A5', 'E5', null, null, null,
        'D5', null, 'C5', 'Bb4', 'A4', null, 'G4', 'A4', 'D5', null, null, null, null, null, null, null,
      ],
      bass: [
        'D3', 'D3', null, 'A3', 'D3', 'D3', null, 'A3', 'A3', 'A3', null, 'E3', 'A3', 'A3', null, 'E3',
        'Bb3', 'Bb3', null, 'F3', 'C3', 'C3', null, 'G3', 'A3', 'A3', null, 'E3', 'D3', null, 'A3', null,
        'Bb3', null, 'F3', null, 'G3', null, 'D3', null, 'A3', null, 'E3', null, 'A3', null, 'C3', null,
        'Bb3', null, 'G3', null, 'A3', null, 'E3', null, 'D3', 'D3', null, 'D3', null, null, null, null,
      ],
      windGain: 0.16,
    },
    cavern: {
      bpm: 78,
      stepDur: 0.38,
      wave: 'sine',
      padWave: 'triangle',
      melody: [
        'E5', null, null, 'B4', 'C5', null, 'G4', null, 'A4', null, null, 'E5', 'D5', null, null, null,
        'C5', null, 'G4', null, 'F4', null, 'A4', null, 'B4', null, null, 'E4', null, null, null, null,
        'G5', null, null, 'D5', 'E5', null, 'B4', null, 'C5', null, 'A4', null, 'B4', null, null, null,
        'A4', null, 'E4', null, 'F4', null, 'D5', null, 'E5', null, null, null, null, null, null, null,
      ],
      bass: [
        'A3', null, null, null, 'E3', null, null, null, 'F3', null, null, null, 'G3', null, null, null,
        'C3', null, null, null, 'F3', null, null, null, 'E3', null, null, null, 'E3', null, null, null,
        'G3', null, null, null, 'E3', null, null, null, 'A3', null, null, null, 'G3', null, null, null,
        'F3', null, null, null, 'D3', null, null, null, 'A3', null, null, null, null, null, null, null,
      ],
      windGain: 0.025,
      shimmer: true,
    },
    finale: {
      bpm: 92,
      stepDur: 0.32,
      wave: 'triangle',
      padWave: 'sine',
      melody: [
        'F4', 'A4', 'C5', null, 'F5', null, 'E5', 'D5', 'C5', null, 'A4', 'C5', 'D5', null, null, null,
        'Bb4', 'D5', 'F5', null, 'G5', null, 'F5', 'E5', 'C5', null, 'D5', 'E5', 'F5', null, null, null,
        'A5', null, 'G5', 'F5', 'E5', null, 'C5', 'D5', 'F5', null, 'E5', 'D5', 'C5', null, null, null,
        'Bb4', null, 'D5', 'F5', 'G5', null, 'A5', 'G5', 'F5', null, null, null, 'C5', null, 'F5', null,
      ],
      bass: [
        'F3', null, 'C3', null, 'F3', null, 'A3', null, 'D3', null, 'A3', null, 'Bb3', null, 'F3', null,
        'Bb3', null, 'F3', null, 'C3', null, 'G3', null, 'A3', null, 'E3', null, 'F3', null, 'C3', null,
        'F3', null, 'C3', null, 'C3', null, 'G3', null, 'D3', null, 'A3', null, 'A3', null, 'E3', null,
        'Bb3', null, 'F3', null, 'C3', null, 'G3', null, 'F3', null, 'C3', null, 'F3', null, null, null,
      ],
      windGain: 0.02,
      warm: true,
    },
  };

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.windGainNode = null;
      this.windFilter = null;
      this.windSource = null;

      this.musicVolume = 0.65;
      this.sfxVolume = 0.80;
      this.musicMuted = false;
      this.sfxMuted = false;

      this.currentTheme = null;
      this.step = 0;
      this.timer = null;
      this.unlocked = false;
      this.paused = false;
    }

    initFromSave(save) {
      this.musicVolume = save.musicVolume;
      this.sfxVolume = save.sfxVolume;
      this.musicMuted = save.musicMuted;
      this.sfxMuted = save.sfxMuted;
      this.applyVolumes();
    }

    unlock() {
      if (this.unlocked && this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.windGainNode = this.ctx.createGain();
        this.windGainNode.gain.value = 0.0;

        this.musicGain.connect(this.ctx.destination);
        this.sfxGain.connect(this.ctx.destination);
        this.windGainNode.connect(this.musicGain);

        this.applyVolumes();
        this._startWindAmbience();
        this.unlocked = true;

        if (this.currentTheme && !this.timer) {
          this._scheduleLoop();
        }
      } catch (_) {
        // Ignore browsers blocking audio before interaction
      }
    }

    _startWindAmbience() {
      if (!this.ctx || this.windSource) return;
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        // Pink-ish soft winter breeze noise
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.4;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.6;

      src.connect(filter);
      filter.connect(this.windGainNode);
      src.start();

      this.windSource = src;
      this.windFilter = filter;
    }

    applyVolumes() {
      if (this.musicGain && this.ctx) {
        const mv = this.musicMuted ? 0 : this.musicVolume * 0.28;
        this.musicGain.gain.setTargetAtTime(mv, this.ctx.currentTime, 0.05);
      }
      if (this.sfxGain && this.ctx) {
        const sv = this.sfxMuted ? 0 : this.sfxVolume * 0.45;
        this.sfxGain.gain.setTargetAtTime(sv, this.ctx.currentTime, 0.03);
      }
    }

    setMusicVolume(v, muted) {
      this.musicVolume = Math.max(0, Math.min(1, v));
      if (typeof muted === 'boolean') this.musicMuted = muted;
      this.applyVolumes();
    }

    setSfxVolume(v, muted) {
      this.sfxVolume = Math.max(0, Math.min(1, v));
      if (typeof muted === 'boolean') this.sfxMuted = muted;
      this.applyVolumes();
    }

    setWindIntensity(level) {
      if (!this.ctx || !this.windFilter || !this.windGainNode) return;
      const now = this.ctx.currentTime;
      const theme = THEMES[this.currentTheme];
      const base = theme ? theme.windGain : 0.03;
      this.windGainNode.gain.setTargetAtTime(base + level * 0.22, now, 0.25);
      this.windFilter.frequency.setTargetAtTime(340 + level * 680, now, 0.25);
    }

    playMusic(themeName) {
      if (this.currentTheme === themeName && this.timer) return;
      this.currentTheme = themeName;
      this.step = 0;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      if (this.unlocked && this.ctx) {
        this._scheduleLoop();
      }
    }

    setPaused(isPaused) {
      this.paused = isPaused;
      if (this.musicGain && this.ctx) {
        const target = (this.musicMuted ? 0 : this.musicVolume * 0.28) * (isPaused ? 0.35 : 1);
        this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      }
    }

    _scheduleLoop() {
      const theme = THEMES[this.currentTheme];
      if (!theme) return;
      const ms = Math.round(theme.stepDur * 1000);
      this.setWindIntensity(0);
      const tick = () => {
        if (!this.ctx || this.ctx.state !== 'running' || this.paused) return;
        if (this.musicMuted || this.musicVolume <= 0.001) return;
        const mNote = theme.melody[this.step % theme.melody.length];
        const bNote = theme.bass[this.step % theme.bass.length];
        const now = this.ctx.currentTime;
        if (mNote && NOTE_FREQ[mNote]) {
          this._playTone(NOTE_FREQ[mNote], theme.wave, theme.stepDur * (theme.shimmer ? 2.1 : 1.4), 0.34, now, this.musicGain, theme.filterFreq || 2200);
          if (theme.warm || this.currentTheme === 'menu') {
            // Music-box soft octave bell sparkle
            this._playTone(NOTE_FREQ[mNote] * 2, 'sine', theme.stepDur * 1.1, 0.09, now, this.musicGain, 3600);
          }
        }
        if (bNote && NOTE_FREQ[bNote]) {
          this._playTone(NOTE_FREQ[bNote], theme.padWave, theme.stepDur * 1.9, 0.24, now, this.musicGain, 700);
        }
        if (theme.shimmer && Math.random() < 0.08) {
          // Delicate cavern crystal water-drop ping
          const ping = [1046.5, 1318.5, 1567.98, 2093.0][Math.floor(Math.random() * 4)];
          this._playTone(ping, 'sine', 0.45, 0.06, now + 0.04, this.musicGain, 4000);
        }
        this.step = (this.step + 1) % theme.melody.length;
      };
      tick();
      this.timer = setInterval(tick, ms);
    }

    _playTone(freq, type, dur, gainPeak, startTime, dest, cutoff) {
      if (!this.ctx || !dest) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(gainPeak, startTime + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      if (cutoff) {
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = cutoff;
        osc.connect(flt);
        flt.connect(g);
      } else {
        osc.connect(g);
      }
      g.connect(dest);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.02);
    }

    _playSweep(f0, f1, dur, type, gainPeak) {
      if (!this.ctx || this.sfxMuted || this.sfxVolume <= 0.001) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    _playNoiseBurst(dur, freq, gainPeak) {
      if (!this.ctx || this.sfxMuted || this.sfxVolume <= 0.001) return;
      const sr = this.ctx.sampleRate;
      const len = Math.max(1, Math.floor(sr * dur));
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = freq;
      flt.Q.value = 1.2;
      const g = this.ctx.createGain();
      g.gain.value = gainPeak;
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxGain);
      src.start();
    }

    // ---- Sound Effects ----
    sfxStep(onIce) {
      if (!this.ctx || this.sfxMuted) return;
      if (onIce) {
        this._playNoiseBurst(0.045, 2800 + Math.random() * 500, 0.14);
      } else {
        this._playNoiseBurst(0.06, 950 + Math.random() * 280, 0.18);
      }
    }

    sfxJump() {
      this._playSweep(240, 560, 0.16, 'triangle', 0.42);
      this._playSweep(360, 720, 0.10, 'sine', 0.18);
    }

    sfxLand() {
      this._playNoiseBurst(0.07, 420, 0.22);
    }

    sfxStomp() {
      this._playSweep(280, 120, 0.09, 'square', 0.20);
      this._playSweep(340, 680, 0.16, 'triangle', 0.36);
    }

    sfxHurt() {
      this._playSweep(290, 95, 0.24, 'sawtooth', 0.30);
      this._playNoiseBurst(0.16, 360, 0.28);
    }

    sfxBreakIce() {
      this._playNoiseBurst(0.18, 2200, 0.38);
      this._playSweep(980, 260, 0.14, 'triangle', 0.28);
    }

    sfxIcicleFall() {
      this._playSweep(1100, 420, 0.20, 'sine', 0.15);
    }

    sfxCheckpoint() {
      if (!this.ctx || this.sfxMuted) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._playTone(f, 'triangle', 0.34, 0.32, now + i * 0.07, this.sfxGain, 3200);
        this._playTone(f * 2, 'sine', 0.24, 0.12, now + i * 0.07, this.sfxGain, 4500);
      });
    }

    sfxLevelComplete() {
      if (!this.ctx || this.sfxMuted) return;
      const now = this.ctx.currentTime;
      const seq = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
      const times = [0, 0.09, 0.18, 0.28, 0.42, 0.54];
      seq.forEach((f, i) => {
        this._playTone(f, 'triangle', i === seq.length - 1 ? 0.65 : 0.28, 0.34, now + times[i], this.sfxGain, 3400);
      });
    }

    sfxClick() {
      this._playSweep(520, 680, 0.06, 'sine', 0.24);
    }

    sfxBack() {
      this._playSweep(440, 300, 0.07, 'sine', 0.22);
    }

    sfxHeart() {
      this._playSweep(640, 960, 0.14, 'sine', 0.22);
    }
  }

  window.ABC.Audio = new AudioEngine();
})();
