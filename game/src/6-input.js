// CrashYard input: mouse drag (matter MouseConstraint), click-to-place
// building, eraser, pin, and every keyboard shortcut. Mouse + keyboard only.
(function (global) {
  'use strict';

  var M = window.Matter;
  var CY = global.CrashYard;

  function Input(canvas, world, sound, hooks) {
    this.canvas = canvas;
    this.world = world;
    this.sound = sound;
    this.hooks = hooks || {};
    this.tool = 'grab';
    this.ghostAngle = 0;
    this.mouse = { x: 0, y: 0, down: false };
    this.keys = {};
    var mouse = M.Mouse.create(canvas);
    this.mouseConstraint = M.MouseConstraint.create({
      engine: world.engine,
      mouse: mouse,
      constraint: { stiffness: 0.2, angularStiffness: 0.1, render: { visible: false } }
    });
    M.Composite.add(world.world, this.mouseConstraint);
    this._bind(canvas, mouse);
  }

  Input.prototype._pos = function (evt) {
    var r = this.canvas.getBoundingClientRect();
    return { x: evt.clientX - r.left, y: evt.clientY - r.top };
  };

  Input.prototype._bodyAt = function (x, y) {
    var bodies = M.Composite.allBodies(this.world.world);
    var found = M.Query.point(bodies, { x: x, y: y });
    return found.length ? found[found.length - 1] : null;
  };

  Input.prototype._bind = function (canvas, mouse) {
    var self = this;
    canvas.addEventListener('mousemove', function (evt) {
      var p = self._pos(evt);
      self.mouse.x = p.x; self.mouse.y = p.y;
    });
    canvas.addEventListener('mousedown', function (evt) {
      self.sound.unlock();
      var p = self._pos(evt);
      self.mouse.down = true;
      if (evt.button === 2) { // right click deletes
        var hit = self._bodyAt(p.x, p.y);
        if (hit && !hit.isStatic) { self.world.removeBody(hit); self.sound.pop(); }
        return;
      }
      if (self.tool === 'eraser') {
        var target = self._bodyAt(p.x, p.y);
        if (target && !target.isStatic) { self.world.removeBody(target); self.sound.pop(); }
        return;
      }
      if (self.tool === 'pin') {
        var pinTarget = self._bodyAt(p.x, p.y);
        if (pinTarget && !pinTarget.isStatic) {
          if (pinTarget.plugin.cy.pinned) self.world.unpinBody(pinTarget);
          else self.world.pinBody(pinTarget);
          self.sound.click();
        }
        return;
      }
      if (self.tool === 'wrecker') {
        self.world.hangWrecker();
        self.sound.pop();
        return;
      }
      if (self.tool !== 'grab') {
        var body = CY.makePart(self.tool, p.x, p.y, self.ghostAngle);
        if (body) {
          self.world.addBody(body);
          self.sound.click();
          if (self.hooks.onPlace) self.hooks.onPlace(self.tool);
        }
      }
    });
    canvas.addEventListener('mouseup', function () { self.mouse.down = false; });
    canvas.addEventListener('contextmenu', function (evt) { evt.preventDefault(); });
    canvas.addEventListener('wheel', function (evt) {
      evt.preventDefault();
      self.ghostAngle += (evt.deltaY > 0 ? 1 : -1) * Math.PI / 12;
    }, { passive: false });

    window.addEventListener('keydown', function (evt) {
      if (evt.repeat) return;
      var k = evt.key.toLowerCase();
      self.keys[k] = true;
      var cfg = CY.config.keys;
      if (k === cfg.wreck) { evt.preventDefault(); self.world.swingWrecker(); }
      else if (k === cfg.bomb) { self.world.dropBomb(self.mouse.x, self.mouse.y); self.sound.pop(); }
      else if (k === cfg.gravity) { if (self.hooks.onGravity) self.hooks.onGravity(self.world.cycleGravity()); }
      else if (k === cfg.reset) { if (self.hooks.onReset) self.hooks.onReset(); }
      else if (k === cfg.clear) { self.world.clearDynamic(); self.world.buildDemo(1); if (self.hooks.onReset) self.hooks.onReset(); }
      else if (k === cfg.pin) { self.selectTool('pin'); }
      else if (k === 'v') { self.world.addVehicle(self.mouse.x, self.mouse.y); self.sound.pop(); }
      else if (k === 'x') { self.world.cutWrecker(); }
      else if (k === cfg.mute) { if (self.hooks.onMute) self.hooks.onMute(self.sound.toggleMute()); }
      else if (k === cfg.rotateLeft) { self.ghostAngle -= Math.PI / 12; }
      else if (k === cfg.rotateRight) { self.ghostAngle += Math.PI / 12; }
      else if (k >= '0' && k <= '9') {
        var part = CY.config.parts[parseInt(k, 10) - 1] || CY.config.parts[9];
        if (part) self.selectTool(part.id);
      }
    });
    window.addEventListener('keyup', function (evt) { self.keys[evt.key.toLowerCase()] = false; });
  };

  Input.prototype.selectTool = function (id) {
    this.tool = id;
    this.sound.click();
    if (this.hooks.onTool) this.hooks.onTool(id);
  };

  Input.prototype.driveHeld = function () {
    var dir = 0;
    if (this.keys['arrowleft'] || this.keys['a']) dir -= 1;
    if (this.keys['arrowright'] || this.keys['d']) dir += 1;
    if (dir !== 0) this.world.driveVehicles(dir);
  };

  global.CrashYard.Input = Input;
})(window);
