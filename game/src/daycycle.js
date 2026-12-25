// daycycle.js — 6-minute day/night cycle, weather, and synthesized WebAudio (exports LR.day, LR.audio).
(function () {
  'use strict';
  var LR = window.LR = window.LR || {};

  // One full day every 6 real minutes; the game opens at golden hour, 16:40.
  var DAY_SECONDS = 360;
  var day = LR.day = {
    minutes: 16 * 60 + 40,       // minutes since midnight
    weather: 'clear',            // clear | cloudy | rain
    weatherTimer: 50,
    rainDrops: []
  };
  for (var i = 0; i < 220; i++) {
    day.rainDrops.push({ x: Math.random() * 1280, y: Math.random() * 720, v: 520 + Math.random() * 260 });
  }

  day.update = function (dt, rng) {
    day.minutes = (day.minutes + dt * (1440 / DAY_SECONDS)) % 1440;
    day.weatherTimer -= dt;
    if (day.weatherTimer <= 0) {
      day.weatherTimer = 40 + rng() * 40;
      var roll = rng();
      day.weather = roll < 0.55 ? 'clear' : roll < 0.82 ? 'cloudy' : 'rain';
    }
  };
  day.setTime = function (h, m) { day.minutes = h * 60 + m; };
  day.clockText = function () {
    var h = Math.floor(day.minutes / 60), m = Math.floor(day.minutes % 60);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  };
  day.phaseName = function () {
    var h = day.minutes / 60;
    if (h < 5.5 || h >= 20.5) return 'Night';
    if (h < 7.5) return 'Dawn';
    if (h < 11.5) return 'Morning';
    if (h < 15.5) return 'Afternoon';
    if (h < 18.5) return 'Golden Hour';
    return 'Dusk';
  };
  day.weatherText = function () {
    return day.weather === 'rain' ? 'Light Rain' : day.weather === 'cloudy' ? 'Cloudy' : 'Clear';
  };
  // 0 = full day, 1 = full night. Night tint is capped at 40% in the renderer.
  day.darkness = function () {
    var h = day.minutes / 60;
    if (h >= 7.5 && h <= 17.5) return 0;
    if (h > 17.5 && h < 20.5) return (h - 17.5) / 3;
    if (h >= 20.5 || h < 4.5) return 1;
    return 1 - (h - 4.5) / 3;
  };
  // Warm golden-hour wash strength, peaking around 17:30 and 06:30.
  day.golden = function () {
    var h = day.minutes / 60;
    var dusk = Math.max(0, 1 - Math.abs(h - 17.6) / 1.6);
    var dawn = Math.max(0, 1 - Math.abs(h - 6.6) / 1.4);
    return Math.max(dusk, dawn);
  };

  // --- Tiny synthesized audio: no files, starts after the first user gesture.
  var audio = LR.audio = { ctx: null, engineOsc: null, engineGain: null };
  audio.init = function () {
    if (audio.ctx || typeof window.AudioContext === 'undefined') return;
    try { audio.ctx = new window.AudioContext(); } catch (e) { audio.ctx = null; }
  };
  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!audio.ctx) return;
    var t0 = audio.ctx.currentTime + (delay || 0);
    var osc = audio.ctx.createOscillator();
    var gain = audio.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(audio.ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  audio.chime = function () { tone(1318, 0.28, 'sine', 0.1); tone(1975, 0.34, 'sine', 0.07, 0.06); };
  audio.quest = function () { tone(659, 0.2, 'triangle', 0.12); tone(880, 0.24, 'triangle', 0.12, 0.12); tone(1174, 0.4, 'triangle', 0.12, 0.24); };
  audio.beacon = function () { tone(392, 0.7, 'sine', 0.14, 0, 784); tone(1568, 0.9, 'sine', 0.06, 0.15); };
  audio.thud = function () { tone(140, 0.14, 'sine', 0.1, 0, 80); };
  audio.setEngine = function (on, speedFrac) {
    if (!audio.ctx) return;
    if (on && !audio.engineOsc) {
      audio.engineOsc = audio.ctx.createOscillator();
      audio.engineGain = audio.ctx.createGain();
      audio.engineOsc.type = 'sawtooth';
      audio.engineGain.gain.value = 0.015;
      var filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      audio.engineOsc.connect(filter); filter.connect(audio.engineGain);
      audio.engineGain.connect(audio.ctx.destination);
      audio.engineOsc.start();
    }
    if (audio.engineOsc) {
      audio.engineOsc.frequency.value = 55 + speedFrac * 75;
      audio.engineGain.gain.value = on ? 0.012 + speedFrac * 0.02 : 0;
    }
  };
})();
