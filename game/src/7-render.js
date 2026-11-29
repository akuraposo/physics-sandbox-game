// CrashYard renderer: a hand-drawn 2D canvas scene — warm sky, hills, the
// wooden yard, and every part with its own look. No library render used.
(function (global) {
  'use strict';

  var M = window.Matter;

  function Renderer(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = world;
    this.time = 0;
    this.clouds = [
      { x: 120, y: 90, s: 1.1, v: 0.12 }, { x: 520, y: 60, s: 0.8, v: 0.09 },
      { x: 900, y: 120, s: 1.3, v: 0.07 }, { x: 1120, y: 70, s: 0.7, v: 0.11 }
    ];
  }

  Renderer.prototype._sky = function () {
    var ctx = this.ctx, W = 1280, H = 720;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7ec8e3');
    g.addColorStop(0.55, '#a8d8ea');
    g.addColorStop(0.85, '#f6d9a8');
    g.addColorStop(1, '#f2c184');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Sun.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(1120, 96, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,196,0.35)';
    ctx.beginPath(); ctx.arc(1120, 96, 62, 0, Math.PI * 2); ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    this.clouds.forEach(function (c) {
      var x = (c.x + this.time * c.v) % 1400 - 60;
      ctx.beginPath();
      ctx.ellipse(x, c.y, 52 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 34 * c.s, c.y + 6, 36 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 36 * c.s, c.y + 8, 32 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }, this);
    // Distant hills.
    ctx.fillStyle = '#8fbf7f';
    ctx.beginPath();
    ctx.moveTo(0, 640);
    ctx.quadraticCurveTo(220, 540, 480, 628);
    ctx.quadraticCurveTo(760, 560, 1000, 630);
    ctx.quadraticCurveTo(1160, 580, 1280, 622);
    ctx.lineTo(1280, 640); ctx.lineTo(0, 640);
    ctx.fill();
  };

  Renderer.prototype._ground = function () {
    var ctx = this.ctx, G = 640;
    ctx.fillStyle = '#b07a45';
    ctx.fillRect(0, G, 1280, 80);
    ctx.fillStyle = '#9c6a38';
    for (var x = 0; x < 1280; x += 64) ctx.fillRect(x, G + 26, 1280, 2);
    ctx.fillStyle = '#6fae5e';
    ctx.fillRect(0, G, 1280, 12);
    ctx.fillStyle = '#5d9c4e';
    for (var gx = 12; gx < 1280; gx += 46) {
      ctx.beginPath();
      ctx.moveTo(gx, G); ctx.lineTo(gx + 4, G - 7); ctx.lineTo(gx + 8, G);
      ctx.fill();
    }
    // Yard sign.
    ctx.fillStyle = '#5b4636';
    ctx.fillRect(36, G - 64, 6, 64);
    ctx.fillStyle = '#fff8e7';
    ctx.fillRect(14, G - 104, 116, 44);
    ctx.strokeStyle = '#5b4636'; ctx.lineWidth = 3;
    ctx.strokeRect(14, G - 104, 116, 44);
    ctx.fillStyle = '#5b4636';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CRASHYARD', 72, G - 88);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('build it. break it.', 72, G - 70);
  };

  Renderer.prototype._body = function (body) {
    var ctx = this.ctx;
    var p = body.plugin.cy || {};
    if (!p.kind) return;
    if (p.kind === 'ground' || p.kind === 'crane') return;
    ctx.save();
    ctx.translate(body.position.x, body.position.y);
    ctx.rotate(body.angle);
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    if (p.kind === 'plank' || p.kind === 'beam' || p.kind === 'crate' || p.kind === 'chassis') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
      if (p.kind === 'plank') {
        ctx.strokeStyle = 'rgba(120,70,20,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-p.w / 2 + 6, 0); ctx.lineTo(p.w / 2 - 6, 0); ctx.stroke();
      }
      if (p.kind === 'crate') {
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.moveTo(-p.w / 2, -p.h / 2); ctx.lineTo(p.w / 2, p.h / 2);
        ctx.moveTo(p.w / 2, -p.h / 2); ctx.lineTo(-p.w / 2, p.h / 2);
        ctx.stroke();
      }
      if (p.kind === 'chassis') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-p.w / 2 + 10, -p.h / 2 + 4, 26, 10);
      }
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.stroke();
      if (p.kind === 'ball') {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(-6, -7, 8, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
      }
      if (p.kind === 'wheel') {
        ctx.fillStyle = '#dfe3e8';
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3a3f4a';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.r - 3, 0); ctx.stroke();
      }
      if (p.kind === 'bomb') {
        ctx.strokeStyle = '#ffb347';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.quadraticCurveTo(6, -p.r - 10, 12, -p.r - 8); ctx.stroke();
        var flick = 3 + Math.sin(this.time * 0.5) * 2;
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath(); ctx.arc(12, -p.r - 8, flick, 0, Math.PI * 2); ctx.fill();
      }
      if (p.kind === 'wrecker') {
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(-10, -11, 9, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (p.pinned) {
      ctx.rotate(-body.angle);
      var pinY = p.h ? -p.h / 2 - 12 : -p.r - 12;
      ctx.fillStyle = '#8a6fd6';
      ctx.beginPath(); ctx.arc(0, pinY, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PIN', 0, pinY + 3);
    }
    ctx.restore();
  };

  Renderer.prototype._constraints = function () {
    var ctx = this.ctx;
    var list = M.Composite.allConstraints(this.world.world);
    list.forEach(function (c) {
      var kind = (c.plugin.cy && c.plugin.cy.kind) || '';
      if (kind === 'chain') {
        var a = c.pointA, b = c.bodyB.position;
        ctx.strokeStyle = '#4a4a4a';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = '#8a8a8a';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      } else if (kind === 'joint') {
        var ax = c.bodyA.position.x + c.pointA.x, ay = c.bodyA.position.y + c.pointA.y;
        var bx = c.bodyB.position.x + c.pointB.x, by = c.bodyB.position.y + c.pointB.y;
        ctx.strokeStyle = '#6b4f2a';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      } else if (kind === 'pin') {
        ctx.strokeStyle = '#8a6fd6';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(c.pointA.x, c.pointA.y); ctx.lineTo(c.bodyB.position.x, c.bodyB.position.y); ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  };

  Renderer.prototype._crane = function () {
    var ctx = this.ctx;
    ctx.fillStyle = '#e8a33d';
    ctx.fillRect(1047, 300, 26, 340);
    ctx.fillStyle = '#d18f2a';
    ctx.fillRect(1000, 132, 190, 18);
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(1000, 132, 14, 18);
    ctx.fillStyle = '#333';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CRANE', 1060, 128);
    ctx.fillStyle = '#e8a33d';
    ctx.fillRect(1030, 640, 60, 10);
  };

  Renderer.prototype._particles = function () {
    var ctx = this.ctx;
    this.world.particles.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, p.life / 45);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    });
    ctx.globalAlpha = 1;
  };

  Renderer.prototype._ghost = function (input) {
    if (!input || input.tool === 'grab' || input.tool === 'eraser' || input.tool === 'pin' || input.tool === 'wrecker') return;
    var ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(input.mouse.x, input.mouse.y);
    ctx.rotate(input.ghostAngle);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2e86ab';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    var dims = { plank: [124, 18], beam: [148, 16], crate: [46, 46] };
    if (dims[input.tool]) {
      var d = dims[input.tool];
      ctx.fillRect(-d[0] / 2, -d[1] / 2, d[0], d[1]);
      ctx.strokeRect(-d[0] / 2, -d[1] / 2, d[0], d[1]);
    } else {
      var r = { ball: 22, wheel: 26, bomb: 20 }[input.tool] || 22;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  };

  Renderer.prototype.draw = function (input) {
    this.time += 1;
    var ctx = this.ctx;
    ctx.clearRect(0, 0, 1280, 720);
    this._sky();
    this._ground();
    this._crane();
    this._constraints();
    var bodies = M.Composite.allBodies(this.world.world);
    var self = this;
    bodies.forEach(function (b) { self._body(b); });
    this._particles();
    this._ghost(input);
    if (this.fps) {
      ctx.fillStyle = 'rgba(16,21,28,0.75)';
      ctx.fillRect(1208, 60, 62, 22);
      ctx.fillStyle = '#9fe870';
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.fps + ' fps', 1239, 75);
    }
  };

  global.CrashYard.Renderer = Renderer;
})(window);
