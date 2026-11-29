// CrashYard configuration: canvas, physics constants, part catalogue, keys.
// Written fresh for the make.fun physics sandbox bounty; no starter code reused.
(function (global) {
  'use strict';

  var PARTS = [
    { id: 'grab', label: 'Grab', hint: 'Drag parts around', color: '#e8e6df', key: '1' },
    { id: 'plank', label: 'Plank', hint: 'Click to place a wooden plank', color: '#c98f4e', key: '2' },
    { id: 'beam', label: 'Steel Beam', hint: 'Heavy steel beam', color: '#7d8aa0', key: '3' },
    { id: 'ball', label: 'Ball', hint: 'Bouncy ball', color: '#e4572e', key: '4' },
    { id: 'crate', label: 'Crate', hint: 'Stackable crate', color: '#f2b705', key: '5' },
    { id: 'wheel', label: 'Wheel', hint: 'Rolls downhill, builds cars', color: '#3a3f4a', key: '6' },
    { id: 'bomb', label: 'Bomb', hint: 'Explodes on hard impact', color: '#22242a', key: '7' },
    { id: 'wrecker', label: 'Wrecking Ball', hint: 'Hang a heavy ball from the crane', color: '#5b6470', key: '8' },
    { id: 'pin', label: 'Pin', hint: 'Pin a part in place (P)', color: '#8a6fd6', key: '9' },
    { id: 'eraser', label: 'Eraser', hint: 'Click a part to remove it', color: '#ff6b81', key: '0' }
  ];

  var CONFIG = {
    width: 1280,
    height: 720,
    groundTop: 640,
    gravityY: 1,
    stepMs: 1000 / 60,
    maxBodies: 220,
    explosionRadius: 180,
    explosionPower: 0.055,
    bombFuseMs: 4000,
    bombImpactSpeed: 7,
    breakStretch: 26,
    chaosMovePx: 55,
    chaosTurnRad: 0.55,
    particleMax: 400,
    parts: PARTS,
    keys: {
      wreck: ' ',
      bomb: 'b',
      gravity: 'g',
      reset: 'r',
      clear: 'c',
      pin: 'p',
      mute: 'm',
      rotateLeft: 'q',
      rotateRight: 'e'
    }
  };

  global.CrashYard = global.CrashYard || {};
  global.CrashYard.config = CONFIG;
})(window);
