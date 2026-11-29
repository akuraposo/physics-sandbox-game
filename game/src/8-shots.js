// CrashYard screenshot mode: ?shot=start|play|end&seed=N builds the demo
// scene deterministically and freezes one exact frame, so the maker's
// screenshots are real renders of this game's own code.
(function (global) {
  'use strict';

  function parseShot() {
    var q = new URLSearchParams(window.location.search);
    var shot = q.get('shot');
    if (!shot || ['start', 'play', 'end'].indexOf(shot) === -1) return null;
    var seed = parseInt(q.get('seed') || '1', 10);
    if (!isFinite(seed)) seed = 1;
    document.title = 'CrashYard — shot: ' + shot;
    return { shot: shot, seed: seed };
  }

  // Drive one screenshot scene to its frozen frame. Returns true when the
  // caller should stop the live loop (the frame is already final).
  function runShot(shot, world, renderer, input, hooks) {
    world.buildDemo(shot.seed);
    if (shot.shot === 'start') {
      world.step();
      renderer.draw(input);
      return true;
    }
    if (shot.shot === 'play') {
      // Wrecking ball swings into the tower; a bomb drops on the bridge.
      world.swingWrecker();
      for (var i = 0; i < 150; i++) {
        if (i === 70) world.dropBomb(840, 380);
        if (i === 90) world.driveVehicles(1);
        world.step();
      }
      renderer.draw(input);
      if (hooks.onShot) hooks.onShot('play');
      return true;
    }
    if (shot.shot === 'end') {
      world.swingWrecker();
      for (var j = 0; j < 420; j++) {
        if (j === 60) world.dropBomb(840, 380);
        if (j === 80) world.driveVehicles(1);
        if (j === 200) world.swingWrecker();
        world.step();
      }
      renderer.draw(input);
      if (hooks.onShot) hooks.onShot('end');
      return true;
    }
    renderer.draw(input);
    return true;
  }

  global.CrashYard.parseShot = parseShot;
  global.CrashYard.runShot = runShot;
})(window);
