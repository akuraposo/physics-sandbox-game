// CrashYard world: the matter-js engine, the static yard, the seeded demo
// scene, explosions, breakable joints and the collapse ("chaos") score.
(function (global) {
  'use strict';

  var M = window.Matter;
  var CY = global.CrashYard;

  function World(canvas, sound) {
    this.cfg = CY.config;
    this.sound = sound;
    this.engine = M.Engine.create({ enableSleeping: false });
    this.engine.gravity.y = this.cfg.gravityY;
    this.world = this.engine.world;
    this.particles = [];
    this.vehicles = [];
    this.bombs = [];
    this.pins = [];
    this.joints = [];
    this.explosions = 0;
    this.spawnMap = new Map();
    this.gravityMode = 0; // 0 normal, 1 low, 2 zero-g
    this.cranePoint = { x: 1060, y: 150 };
    this.wreckerBall = null;
    this.wreckerChain = null;
    this.rnd = CY.makeRandom(7);
    this._buildYard();
    M.Events.on(this.engine, 'collisionStart', this._onCollisions.bind(this));
  }

  World.prototype._buildYard = function () {
    var W = this.cfg.width, G = this.cfg.groundTop;
    var ground = M.Bodies.rectangle(W / 2, G + 40, W + 400, 80, { isStatic: true, label: 'cy-ground', friction: 0.9 });
    ground.plugin.cy = { kind: 'ground' };
    var wallL = M.Bodies.rectangle(-20, G - 200, 40, 600, { isStatic: true, label: 'cy-wall' });
    var wallR = M.Bodies.rectangle(W + 20, G - 200, 40, 600, { isStatic: true, label: 'cy-wall' });
    var ceiling = M.Bodies.rectangle(W / 2, -40, W + 400, 80, { isStatic: true, label: 'cy-wall' });
    M.Composite.add(this.world, [ground, wallL, wallR, ceiling]);
    this.ground = ground;
    // Crane post + arm (static scenery the wrecker hangs from).
    var post = M.Bodies.rectangle(1060, 470, 26, 340, { isStatic: true, label: 'cy-crane', render: { visible: false } });
    post.plugin.cy = { kind: 'crane' };
    var arm = M.Bodies.rectangle(1000, 140, 190, 18, { isStatic: true, label: 'cy-crane', angle: 0 });
    arm.plugin.cy = { kind: 'crane' };
    M.Composite.add(this.world, [post, arm]);
    this.cranePost = post;
    this.craneArm = arm;
  };

  World.prototype._track = function (body) {
    this.spawnMap.set(body.id, { x: body.position.x, y: body.position.y, angle: body.angle });
  };

  World.prototype.addBody = function (body) {
    if (M.Composite.allBodies(this.world).length > this.cfg.maxBodies + 10) return null;
    M.Composite.add(this.world, body);
    this._track(body);
    if (body.plugin.cy.kind === 'bomb') this.bombs.push(body);
    return body;
  };

  World.prototype.addVehicle = function (x, y) {
    var v = CY.makeVehicle(x, y);
    var self = this;
    v.bodies.forEach(function (b) { M.Composite.add(self.world, b); self._track(b); });
    v.constraints.forEach(function (c) { M.Composite.add(self.world, c); self.joints.push(c); });
    this.vehicles.push(v);
    return v;
  };

  World.prototype.addJoint = function (constraint) {
    M.Composite.add(this.world, constraint);
    this.joints.push(constraint);
    return constraint;
  };

  // The seeded demo scene: a crate tower, a plank bridge, a car and the crane.
  World.prototype.buildDemo = function (seed) {
    var rnd = CY.makeRandom(seed || 1);
    var G = this.cfg.groundTop;
    // Crate tower with plank shelves, left of centre.
    var tx = 330;
    for (var layer = 0; layer < 4; layer++) {
      var n = 3 - Math.min(layer, 2);
      for (var i = 0; i < n; i++) {
        var cx = tx + (i - (n - 1) / 2) * 48 + rnd.range(-2, 2);
        var cy = G - 23 - layer * 48;
        this.addBody(CY.makePart('crate', cx, cy));
      }
      if (layer < 3) {
        var plank = CY.makePart('plank', tx, G - 48 - layer * 48 - 8, rnd.range(-0.03, 0.03));
        this.addBody(plank);
      }
    }
    this.addBody(CY.makePart('ball', tx, G - 4 * 48 - 30));
    // Bridge: two pillars + three planks laid end to end across them, so the
    // deck rests on both pillars and only sags when it is smashed.
    var px1 = 690, px2 = 990;
    [px1, px2].forEach(function (px) {
      for (var s = 0; s < 3; s++) {
        this.addBody(CY.makePart('crate', px, G - 23 - s * 46));
      }
    }, this);
    var prev = null;
    var deckY = G - 3 * 46 - 9;
    [740, 864, 988].forEach(function (plankX) {
      var pl = CY.makePart('plank', plankX, deckY, 0);
      this.addBody(pl);
      if (prev) {
        var joint = M.Constraint.create({
          bodyA: prev, pointA: { x: 62, y: 0 },
          bodyB: pl, pointB: { x: -62, y: 0 },
          stiffness: 0.9, damping: 0.2, length: 0
        });
        joint.plugin.cy = { kind: 'joint', rest: 0 };
        this.addJoint(joint);
      }
      prev = pl;
    }, this);
    this.addBody(CY.makePart('crate', 864, deckY - 32));
    // Loose balls on the ground for instant fun.
    this.addBody(CY.makePart('ball', 180, G - 24));
    this.addBody(CY.makePart('ball', 560, G - 24));
    this.addBody(CY.makePart('ball', 1180, G - 24));
    // The car, parked on the open ground between the tower and the bridge.
    this.addVehicle(540, G - 40);
    // The wrecking ball, chained to the crane arm.
    this.hangWrecker();
  };

  World.prototype.hangWrecker = function () {
    var ball = CY.makePart('wrecker', this.cranePoint.x, this.cranePoint.y + 190);
    this.addBody(ball);
    var chain = M.Constraint.create({
      pointA: { x: this.cranePoint.x, y: this.cranePoint.y },
      bodyB: ball, pointB: { x: 0, y: 0 },
      stiffness: 1, length: 190
    });
    chain.plugin.cy = { kind: 'chain' };
    M.Composite.add(this.world, chain);
    this.wreckerBall = ball;
    this.wreckerChain = chain;
    return ball;
  };

  World.prototype.swingWrecker = function () {
    if (!this.wreckerBall) this.hangWrecker();
    M.Body.applyForce(this.wreckerBall, this.wreckerBall.position, { x: -0.09, y: 0 });
    this.sound.whoosh();
  };

  World.prototype.cutWrecker = function () {
    if (this.wreckerChain) {
      M.Composite.remove(this.world, this.wreckerChain);
      this.wreckerChain = null;
      this.sound.creak();
    }
  };

  World.prototype.dropBomb = function (x, y) {
    var bomb = CY.makePart('bomb', x, y);
    this.addBody(bomb);
    return bomb;
  };

  World.prototype.explode = function (x, y) {
    var self = this;
    this.explosions++;
    this.sound.boom();
    this.spawnBurst(x, y, 26, ['#ff9f1c', '#e4572e', '#3a3f4a', '#ffffff']);
    var bodies = M.Composite.allBodies(this.world);
    bodies.forEach(function (body) {
      if (body.isStatic) return;
      var dx = body.position.x - x, dy = body.position.y - y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < self.cfg.explosionRadius && d > 1) {
        var f = (1 - d / self.cfg.explosionRadius) * self.cfg.explosionPower * body.mass;
        M.Body.applyForce(body, body.position, { x: (dx / d) * f, y: (dy / d) * f - f * 0.35 });
        M.Body.setAngularVelocity(body, body.angularVelocity + (Math.random() - 0.5) * 0.4);
      }
    });
  };

  World.prototype.spawnBurst = function (x, y, n, colors) {
    for (var i = 0; i < n; i++) {
      var a = this.rnd.next() * Math.PI * 2;
      var sp = 1 + Math.abs(this.rnd.gauss()) * 3;
      this.particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
        life: 30 + Math.random() * 30, size: 2 + Math.random() * 5,
        color: colors[(Math.random() * colors.length) | 0]
      });
    }
    if (this.particles.length > this.cfg.particleMax) {
      this.particles.splice(0, this.particles.length - this.cfg.particleMax);
    }
  };

  World.prototype.pinBody = function (body) {
    if (!body || body.isStatic) return false;
    var pin = M.Constraint.create({
      pointA: { x: body.position.x, y: body.position.y },
      bodyB: body, pointB: { x: 0, y: 0 },
      stiffness: 1, length: 0
    });
    pin.plugin.cy = { kind: 'pin' };
    M.Composite.add(this.world, pin);
    this.pins.push(pin);
    body.plugin.cy.pinned = true;
    return true;
  };

  World.prototype.unpinBody = function (body) {
    var self = this;
    this.pins = this.pins.filter(function (pin) {
      if (pin.bodyB === body) { M.Composite.remove(self.world, pin); return false; }
      return true;
    });
    if (body.plugin.cy) body.plugin.cy.pinned = false;
  };

  World.prototype.removeBody = function (body) {
    if (!body) return;
    this.spawnBurst(body.position.x, body.position.y, 10, ['#c9c9c9', '#ffffff']);
    M.Composite.remove(this.world, body);
    this.spawnMap.delete(body.id);
    this.bombs = this.bombs.filter(function (b) { return b !== body; });
    if (body === this.wreckerBall) { this.wreckerBall = null; this.wreckerChain = null; }
  };

  World.prototype.clearDynamic = function () {
    var self = this;
    M.Composite.allBodies(this.world).forEach(function (body) {
      if (!body.isStatic && body.label !== 'cy-ground' && body.label !== 'cy-wall') {
        M.Composite.remove(self.world, body);
      }
    });
    M.Composite.allConstraints(this.world).forEach(function (c) {
      if (c.plugin.cy && (c.plugin.cy.kind === 'joint' || c.plugin.cy.kind === 'pin' || c.plugin.cy.kind === 'chain' || c.plugin.cy.kind === 'axle')) {
        M.Composite.remove(self.world, c);
      }
    });
    this.particles = [];
    this.vehicles = [];
    this.bombs = [];
    this.pins = [];
    this.joints = [];
    this.spawnMap.clear();
    this.wreckerBall = null;
    this.wreckerChain = null;
  };

  World.prototype.cycleGravity = function () {
    this.gravityMode = (this.gravityMode + 1) % 3;
    var g = [1, 0.35, 0][this.gravityMode];
    this.engine.gravity.y = g;
    return ['Normal', 'Low', 'Zero-G'][this.gravityMode];
  };

  World.prototype.driveVehicles = function (dir) {
    this.vehicles.forEach(function (v) {
      v.wheels.forEach(function (w) {
        M.Body.setAngularVelocity(w, dir * 0.55);
      });
    });
  };

  World.prototype._onCollisions = function (event) {
    var self = this;
    event.pairs.forEach(function (pair) {
      var a = pair.bodyA, b = pair.bodyB;
      var speed = Math.max(pair.collision.depth, 0);
      var rel = Math.abs(a.velocity.x - b.velocity.x) + Math.abs(a.velocity.y - b.velocity.y);
      if (rel > 6) self.sound.thud(rel / 14);
      [a, b].forEach(function (body) {
        if (body.plugin.cy && body.plugin.cy.kind === 'bomb' && rel > self.cfg.bombImpactSpeed) {
          self._detonate(body);
        }
      });
      void speed;
    });
  };

  World.prototype._detonate = function (bomb) {
    if (!bomb || bomb.plugin.cy.detonated) return;
    bomb.plugin.cy.detonated = true;
    var x = bomb.position.x, y = bomb.position.y;
    this.removeBody(bomb);
    this.explode(x, y);
  };

  World.prototype._checkJoints = function () {
    var self = this;
    this.joints = this.joints.filter(function (joint) {
      if (!joint.bodyA || !joint.bodyB) return false;
      var ax = joint.bodyA.position.x + (joint.pointA ? joint.pointA.x : 0);
      var ay = joint.bodyA.position.y + (joint.pointA ? joint.pointA.y : 0);
      var bx = joint.bodyB.position.x + (joint.pointB ? joint.pointB.x : 0);
      var by = joint.bodyB.position.y + (joint.pointB ? joint.pointB.y : 0);
      var d = Math.hypot(ax - bx, ay - by);
      var rest = (joint.plugin.cy && joint.plugin.cy.rest) || 0;
      if (d > rest + self.cfg.breakStretch) {
        M.Composite.remove(self.world, joint);
        self.spawnBurst((ax + bx) / 2, (ay + by) / 2, 6, ['#c98f4e', '#8a6d3b']);
        self.sound.creak();
        return false;
      }
      return true;
    });
  };

  World.prototype._checkBombs = function () {
    var now = Date.now();
    var self = this;
    this.bombs.slice().forEach(function (bomb) {
      if (bomb.plugin.cy.fuse && now > bomb.plugin.cy.fuse) self._detonate(bomb);
    });
  };

  World.prototype.step = function () {
    M.Engine.update(this.engine, this.cfg.stepMs);
    this._checkJoints();
    this._checkBombs();
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  };

  // Collapse score: how many placed parts have been knocked from their spawn.
  World.prototype.chaosScore = function () {
    var toppled = 0, total = 0;
    var self = this;
    this.spawnMap.forEach(function (spawn, id) {
      var body = M.Composite.allBodies(self.world).find(function (b) { return b.id === id; });
      if (!body || body.isStatic) return;
      total++;
      var moved = Math.hypot(body.position.x - spawn.x, body.position.y - spawn.y);
      var turned = Math.abs(body.angle - spawn.angle);
      if (moved > self.cfg.chaosMovePx || turned > self.cfg.chaosTurnRad) toppled++;
    });
    return { toppled: toppled, total: total, explosions: this.explosions, chaos: total ? Math.round((toppled / total) * 100) : 0 };
  };

  global.CrashYard.World = World;
})(window);
