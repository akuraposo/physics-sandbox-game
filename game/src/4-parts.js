// CrashYard part factory: every buildable part is one matter-js body with a
// kind, a colour and a small set of material properties. Nothing here copies
// a commercial game; all shapes are original primitives.
(function (global) {
  'use strict';

  var M = window.Matter;

  function baseOptions(kind, color, extra) {
    var opt = {
      label: 'cy-' + kind,
      friction: 0.5,
      frictionStatic: 0.6,
      restitution: 0.1,
      density: 0.001,
      chamfer: { radius: 4 }
    };
    if (extra) for (var k in extra) opt[k] = extra[k];
    var body = null;
    return { opt: opt, color: color };
  }

  function makePlank(x, y, angle) {
    var b = baseOptions('plank', '#c98f4e', { friction: 0.55, density: 0.0011 });
    var body = M.Bodies.rectangle(x, y, 124, 18, b.opt);
    body.plugin.cy = { kind: 'plank', color: b.color, w: 124, h: 18 };
    M.Body.setAngle(body, angle || 0);
    return body;
  }

  function makeBeam(x, y, angle) {
    var b = baseOptions('beam', '#7d8aa0', { friction: 0.35, density: 0.004, restitution: 0.05 });
    var body = M.Bodies.rectangle(x, y, 148, 16, b.opt);
    body.plugin.cy = { kind: 'beam', color: b.color, w: 148, h: 16 };
    M.Body.setAngle(body, angle || 0);
    return body;
  }

  var BALL_COLORS = ['#e4572e', '#2e86ab', '#7fb069'];
  var ballCount = 0;

  function makeBall(x, y) {
    var color = BALL_COLORS[ballCount++ % BALL_COLORS.length];
    var b = baseOptions('ball', color, { friction: 0.05, restitution: 0.78, density: 0.0015 });
    var body = M.Bodies.circle(x, y, 22, b.opt);
    body.plugin.cy = { kind: 'ball', color: color, r: 22 };
    return body;
  }

  function makeCrate(x, y) {
    var b = baseOptions('crate', '#f2b705', { friction: 0.6, density: 0.0012 });
    var body = M.Bodies.rectangle(x, y, 46, 46, b.opt);
    body.plugin.cy = { kind: 'crate', color: b.color, w: 46, h: 46 };
    return body;
  }

  function makeWheel(x, y) {
    var b = baseOptions('wheel', '#3a3f4a', { friction: 0.9, frictionStatic: 1, restitution: 0.2, density: 0.002 });
    var body = M.Bodies.circle(x, y, 26, b.opt);
    body.plugin.cy = { kind: 'wheel', color: b.color, r: 26 };
    return body;
  }

  function makeBomb(x, y) {
    var b = baseOptions('bomb', '#22242a', { friction: 0.4, restitution: 0.3, density: 0.001 });
    var body = M.Bodies.circle(x, y, 20, b.opt);
    body.plugin.cy = { kind: 'bomb', color: b.color, r: 20, fuse: Date.now() + 4000, lit: true };
    return body;
  }

  function makeWrecker(x, y) {
    var b = baseOptions('wrecker', '#5b6470', { friction: 0.3, restitution: 0.15, density: 0.01 });
    var body = M.Bodies.circle(x, y, 34, b.opt);
    body.plugin.cy = { kind: 'wrecker', color: b.color, r: 34 };
    return body;
  }

  function makeChassis(x, y) {
    var b = baseOptions('chassis', '#2e86ab', { friction: 0.4, density: 0.0016, chamfer: { radius: 8 } });
    var body = M.Bodies.rectangle(x, y, 132, 26, b.opt);
    body.plugin.cy = { kind: 'chassis', color: b.color, w: 132, h: 26 };
    return body;
  }

  // Build one part of the given toolbar id at (x, y). Returns the body or null.
  function makePart(id, x, y, angle) {
    switch (id) {
      case 'plank': return makePlank(x, y, angle || 0);
      case 'beam': return makeBeam(x, y, angle || 0);
      case 'ball': return makeBall(x, y);
      case 'crate': return makeCrate(x, y);
      case 'wheel': return makeWheel(x, y);
      case 'bomb': return makeBomb(x, y);
      case 'wrecker': return makeWrecker(x, y);
      default: return null;
    }
  }

  // A vehicle: chassis + two wheels joined by axle constraints. Drive it by
  // setting the wheels' angular velocity while arrow keys are held.
  function makeVehicle(x, y) {
    var chassis = makeChassis(x, y);
    var wheelA = makeWheel(x - 42, y + 22);
    var wheelB = makeWheel(x + 42, y + 22);
    var axleA = M.Constraint.create({ bodyA: chassis, pointA: { x: -42, y: 8 }, bodyB: wheelA, pointB: { x: 0, y: 0 }, stiffness: 0.9, damping: 0.2, length: 0 });
    var axleB = M.Constraint.create({ bodyA: chassis, pointA: { x: 42, y: 8 }, bodyB: wheelB, pointB: { x: 0, y: 0 }, stiffness: 0.9, damping: 0.2, length: 0 });
    axleA.plugin.cy = { kind: 'axle' };
    axleB.plugin.cy = { kind: 'axle' };
    return { bodies: [chassis, wheelA, wheelB], constraints: [axleA, axleB], wheels: [wheelA, wheelB], chassis: chassis };
  }

  global.CrashYard = global.CrashYard || {};
  global.CrashYard.makePart = makePart;
  global.CrashYard.makeVehicle = makeVehicle;
})(window);
