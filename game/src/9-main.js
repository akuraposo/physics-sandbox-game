// CrashYard boot: builds the toolbar and HUD, wires the world, input and
// renderer together, and runs the fixed-timestep game loop.
(function (global) {
  'use strict';

  var CY = global.CrashYard;
  var M = window.Matter;

  function $(id) { return document.getElementById(id); }

  function buildToolbar(input) {
    var bar = $('toolbar');
    CY.config.parts.forEach(function (part) {
      var btn = document.createElement('button');
      btn.className = 'tool';
      btn.dataset.tool = part.id;
      btn.title = part.hint + '  [' + part.key + ']';
      var dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = part.color;
      btn.appendChild(dot);
      btn.appendChild(document.createTextNode(part.label));
      btn.addEventListener('click', function () { input.selectTool(part.id); });
      bar.appendChild(btn);
    });
  }

  function setActiveTool(id) {
    document.querySelectorAll('#toolbar .tool').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.tool === id);
    });
    var part = CY.config.parts.find(function (p) { return p.id === id; });
    $('toolHint').textContent = part ? part.hint : '';
  }

  function boot() {
    var canvas = $('game');
    var sound = new CY.SoundBank();
    var world = new CY.World(canvas, sound);
    var renderer = new CY.Renderer(canvas, world);
    var hooks = {
      onTool: setActiveTool,
      onGravity: function (mode) { $('gravityLabel').textContent = 'Gravity: ' + mode; },
      onReset: function () { updateHud(world); },
      onMute: function (muted) { $('muteBtn').textContent = muted ? 'Sound: Off' : 'Sound: On'; },
      onShot: function () { updateHud(world); }
    };
    var input = new CY.Input(canvas, world, sound, hooks);
    buildToolbar(input);
    setActiveTool('grab');

    $('resetBtn').addEventListener('click', function () {
      world.clearDynamic();
      world.buildDemo(1);
      updateHud(world);
      sound.click();
    });
    $('clearBtn').addEventListener('click', function () {
      world.clearDynamic();
      updateHud(world);
      sound.click();
    });
    $('gravityBtn').addEventListener('click', function () {
      hooks.onGravity(world.cycleGravity());
      sound.click();
    });
    $('muteBtn').addEventListener('click', function () {
      hooks.onMute(sound.toggleMute());
    });
    $('wreckBtn').addEventListener('click', function () { world.swingWrecker(); });
    $('helpBtn').addEventListener('click', function () {
      $('help').classList.toggle('hidden');
    });
    $('helpClose').addEventListener('click', function () { $('help').classList.add('hidden'); });
    canvas.addEventListener('mousedown', function () { $('help').classList.add('hidden'); }, { once: true });

    function updateHud(w) {
      var s = w.chaosScore();
      $('scoreToppled').textContent = s.toppled;
      $('scoreTotal').textContent = s.total;
      $('scoreBooms').textContent = s.explosions;
      $('chaosBar').style.width = Math.min(100, s.chaos) + '%';
      $('chaosPct').textContent = s.chaos + '% chaos';
    }

    var shot = CY.parseShot();
    if (shot) {
      document.body.classList.add('shot-mode');
      $('help').classList.add('hidden');
      CY.runShot(shot, world, renderer, input, hooks);
      updateHud(world);
      return;
    }

    world.buildDemo(1);
    var last = performance.now();
    var acc = 0;
    var frames = 0;
    var fpsAt = last;
    function loop(now) {
      var dt = Math.min(100, now - last);
      last = now;
      acc += dt;
      var steps = 0;
      while (acc >= CY.config.stepMs && steps < 4) {
        world.step();
        input.driveHeld();
        acc -= CY.config.stepMs;
        steps++;
      }
      renderer.draw(input);
      frames++;
      if (now - fpsAt >= 500) {
        renderer.fps = Math.round((frames * 1000) / (now - fpsAt));
        frames = 0;
        fpsAt = now;
      }
      if ((renderer.time & 15) === 0) updateHud(world);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    updateHud(world);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  global.CrashYard.updateHud = null;
})(window);
