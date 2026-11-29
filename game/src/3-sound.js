// CrashYard sound effects: tiny synthesised WebAudio blips, no audio files,
// so the game loads nothing over the network. Silent until the first gesture.
(function (global) {
  'use strict';

  function SoundBank() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  SoundBank.prototype.ensure = function () {
    if (this.ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      return true;
    } catch (e) {
      return false;
    }
  };

  SoundBank.prototype.unlock = function () {
    if (this.ensure() && this.ctx.state === 'suspended') this.ctx.resume();
  };

  SoundBank.prototype.tone = function (freqA, freqB, dur, type, vol) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var t = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t + dur);
    gain.gain.setValueAtTime(vol || 0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };

  SoundBank.prototype.noise = function (dur, vol, cutoff) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    var t = this.ctx.currentTime;
    var len = Math.floor(this.ctx.sampleRate * dur);
    var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = this.ctx.createBufferSource();
    src.buffer = buf;
    var filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff || 800;
    var gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  };

  SoundBank.prototype.thud = function (strength) {
    var v = Math.min(1, Math.max(0.05, strength));
    this.noise(0.09, 0.25 * v, 500);
    this.tone(120, 55, 0.1, 'sine', 0.2 * v);
  };

  SoundBank.prototype.boom = function () {
    this.noise(0.55, 0.6, 420);
    this.tone(160, 28, 0.5, 'sine', 0.5);
  };

  SoundBank.prototype.click = function () { this.tone(660, 520, 0.06, 'square', 0.08); };
  SoundBank.prototype.pop = function () { this.tone(420, 900, 0.09, 'sine', 0.15); };
  SoundBank.prototype.creak = function () { this.tone(180, 140, 0.16, 'sawtooth', 0.06); };
  SoundBank.prototype.whoosh = function () { this.noise(0.28, 0.18, 1200); this.tone(300, 520, 0.22, 'sine', 0.08); };

  SoundBank.prototype.toggleMute = function () {
    this.muted = !this.muted;
    return this.muted;
  };

  global.CrashYard = global.CrashYard || {};
  global.CrashYard.SoundBank = SoundBank;
})(window);
