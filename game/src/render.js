// render.js — every pixel of Starlight Prospector, drawn on one canvas.
import { COLORS } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) { rr(ctx, x + 1, y + 1, Math.max(4, (w - 2) * frac), h - 2, 3); ctx.fill(); }
  ctx.strokeStyle = COLORS.panelEdge;
  rr(ctx, x, y, w, h, 4); ctx.stroke();
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export class Renderer {
  constructor(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize(w, h) {
    this.c.width = w; this.c.height = h;
  }

  draw(state) {
    const { ctx } = this;
    const W = this.c.width, H = this.c.height;
    const cam = state.camera;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, W, H);
    this.drawNebula(cam, W, H);
    this.drawStars(state, cam, W, H);
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    this.drawPlanets(state, cam);
    this.drawStation(state);
    this.drawCaches(state);
    this.drawAsteroids(state);
    this.drawShip(state);
    this.drawParticles(state);
    ctx.restore();
    if (state.screen === 'title') { this.drawTitle(state, W, H); return; }
    this.drawHud(state, W, H);
    this.drawLog(state, W, H);
    this.drawMinimap(state, W, H);
    if (state.screen === 'paused') this.drawOverlay(state, W, H, 'PAUSED', 'Press P to resume · R to restart');
    if (state.screen === 'over') this.drawOverlay(state, W, H, 'SHIP LOST', state.overReason + ' — press R to fly again');
    if (state.screen === 'win') this.drawWin(state, W, H);
    if (state.prompt) this.drawPrompt(state, W, H);
  }

  drawNebula(cam, W, H) {
    const { ctx } = this;
    const blobs = [
      [0.22, 0.28, 420, 'rgba(64, 40, 120, 0.20)'],
      [0.72, 0.62, 520, 'rgba(20, 80, 110, 0.18)'],
      [0.55, 0.15, 380, 'rgba(120, 50, 60, 0.14)'],
    ];
    for (const [fx, fy, r, col] of blobs) {
      const x = ((fx * 5200 - cam.x * 0.08) % (W + 800) + W + 800) % (W + 800) - 400;
      const y = ((fy * 3600 - cam.y * 0.08) % (H + 800) + H + 800) % (H + 800) - 400;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  drawStars(state, cam, W, H) {
    const { ctx } = this;
    const t = state.time;
    for (const s of state.world.stars) {
      const px = s.x - cam.x * (0.25 * s.layer);
      const py = s.y - cam.y * (0.25 * s.layer);
      const sx = ((px % 5200) + 5200) % 5200 - 400;
      const sy = ((py % 3600) + 3600) % 3600 - 300;
      if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
      const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.5 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe4ff';
      ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPlanets(state, cam) {
    const { ctx } = this;
    for (const p of state.world.planets) {
      // atmosphere glow
      const glow = ctx.createRadialGradient(p.x, p.y, p.r * 0.7, p.x, p.y, p.r * 1.5);
      glow.addColorStop(0, p.lite + '44');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.5, 0, Math.PI * 2); ctx.fill();
      // body with terminator shading
      const g = ctx.createRadialGradient(p.x - p.r * 0.4, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
      g.addColorStop(0, p.lite);
      g.addColorStop(0.55, p.base);
      g.addColorStop(1, p.dark);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      // surface bands / craters
      ctx.strokeStyle = p.dark;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const yy = p.y - p.r * 0.5 + i * p.r * 0.5;
        ctx.beginPath();
        ctx.ellipse(p.x, yy, p.r * 0.85, p.r * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // surveyed marker + name label
      ctx.fillStyle = COLORS.text;
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.name.toUpperCase(), p.x, p.y - p.r - 26);
      ctx.font = '11px monospace';
      ctx.fillStyle = COLORS.dim;
      ctx.fillText(p.surveyed ? `✓ SURVEYED — ${p.resource}` : `${p.kind} · press E nearby to survey`, p.x, p.y - p.r - 10);
      if (p.surveyed) {
        ctx.fillStyle = COLORS.good;
        ctx.font = 'bold 12px monospace';
        ctx.fillText('✓', p.x + p.r + 14, p.y - p.r + 4);
      }
      // survey progress ring
      if (p.surveyProgress > 0 && !p.surveyed) {
        ctx.strokeStyle = COLORS.accent;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.surveyProgress);
        ctx.stroke();
      }
    }
  }

  drawStation(state) {
    const { ctx } = this;
    const s = state.world.station;
    ctx.strokeStyle = '#9fd8ff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(s.x, s.y, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.x - s.r, s.y); ctx.lineTo(s.x + s.r, s.y);
    ctx.moveTo(s.x, s.y - s.r); ctx.lineTo(s.x, s.y + s.r);
    ctx.stroke();
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('KESTREL STATION', s.x, s.y - s.r - 24);
    ctx.font = '11px monospace';
    ctx.fillStyle = COLORS.dim;
    ctx.fillText('refuel here · 10 cr a tank', s.x, s.y - s.r - 8);
  }

  drawCaches(state) {
    const { ctx } = this;
    for (const c of state.world.caches) {
      if (c.taken) continue;
      const pulse = 0.6 + 0.4 * Math.sin(state.time * 3 + c.x);
      ctx.fillStyle = `rgba(255, 179, 71, ${pulse})`;
      ctx.beginPath(); ctx.arc(c.x, c.y, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(c.x, c.y, 12 + 3 * Math.sin(state.time * 3), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#1a1206';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('F', c.x, c.y + 3);
    }
  }

  drawAsteroids(state) {
    const { ctx } = this;
    for (const a of state.world.asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      ctx.fillStyle = '#8a7a63';
      ctx.strokeStyle = '#5c5142';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const n = 7;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2;
        const rr2 = a.r * (0.75 + 0.25 * Math.sin(a.seed + i * 2.4));
        const px = Math.cos(ang) * rr2, py = Math.sin(ang) * rr2;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  drawShip(state) {
    const { ctx } = this;
    const s = state.ship;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    if (s.thrusting) {
      const fl = 16 + Math.random() * 10;
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.moveTo(-12, 7); ctx.lineTo(-12 - fl, 0); ctx.lineTo(-12, -7);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(-12, 4); ctx.lineTo(-12 - fl * 0.55, 0); ctx.lineTo(-12, -4);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#e8f1ff';
    ctx.strokeStyle = '#2a4a6b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 0); ctx.lineTo(-12, -10); ctx.lineTo(-6, 0); ctx.lineTo(-12, 10);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#35d0ff';
    ctx.beginPath(); ctx.arc(4, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // nav target line
    if (state.navTarget) {
      ctx.strokeStyle = 'rgba(95, 230, 168, 0.5)';
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(state.navTarget.x, state.navTarget.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  drawParticles(state) {
    const { ctx } = this;
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawHud(state, W, H) {
    const { ctx } = this;
    const s = state.ship;
    ctx.fillStyle = COLORS.panel;
    rr(ctx, 12, 12, 300, 96, 10); ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge; rr(ctx, 12, 12, 300, 96, 10); ctx.stroke();
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('SS KESTREL', 24, 34);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '11px monospace';
    ctx.fillText(`VERIDIA REACH · ${state.clock}`, 24, 52);
    bar(ctx, 24, 60, 276, 16, s.fuel / 100, COLORS.fuel, `FUEL ${Math.ceil(s.fuel)}`);
    bar(ctx, 24, 82, 276, 16, s.hull / 100, s.hull > 30 ? COLORS.hull : COLORS.bad, `HULL ${Math.ceil(s.hull)}`);
    // resources row
    ctx.fillStyle = COLORS.panel;
    rr(ctx, 12, 116, 300, 34, 10); ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge; rr(ctx, 12, 116, 300, 34, 10); ctx.stroke();
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`◈ ${state.credits} cr   ⬡ ${state.ore} ore   ✦ ${state.relics}/${state.relicTotal} relics   ◎ ${state.surveyedCount}/8 worlds`, 24, 138);
    // controls hint
    ctx.fillStyle = 'rgba(8,16,32,0.7)';
    rr(ctx, 12, H - 30, 520, 20, 6); ctx.fill();
    ctx.fillStyle = COLORS.dim;
    ctx.font = '11px monospace';
    ctx.fillText('WASD / arrows fly · E survey · click a planet to set course · P pause · M mute', 22, H - 16);
  }

  drawLog(state, W, H) {
    const { ctx } = this;
    const x = W - 312, y = 12, w = 300;
    // Wrap each entry to ~40 chars so nothing is cut mid-word.
    const lines = [];
    for (const e of state.log.slice(-7)) {
      let rest = e;
      while (rest.length > 40) {
        let cut = rest.lastIndexOf(' ', 40);
        if (cut < 12) cut = 40;
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut).trim();
      }
      if (rest) lines.push(rest);
    }
    const shown = lines.slice(-12);
    const h = 30 + shown.length * 17;
    ctx.fillStyle = COLORS.panel;
    rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge; rr(ctx, x, y, w, h, 10); ctx.stroke();
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('▸ SURVEY LOG', x + 12, y + 20);
    ctx.font = '11px monospace';
    shown.forEach((line, i) => {
      ctx.fillStyle = i >= shown.length - 2 ? COLORS.text : COLORS.dim;
      ctx.fillText(line, x + 12, y + 40 + i * 17);
    });
  }

  drawMinimap(state, W, H) {
    const { ctx } = this;
    const mw = 190, mh = 132, x = W - mw - 12, y = H - mh - 44;
    ctx.fillStyle = COLORS.panel;
    rr(ctx, x, y, mw, mh, 10); ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge; rr(ctx, x, y, mw, mh, 10); ctx.stroke();
    const sx = mw / 5200, sy = mh / 3600;
    ctx.fillStyle = '#9fd8ff';
    ctx.fillRect(x + state.world.station.x * sx - 2, y + state.world.station.y * sy - 2, 4, 4);
    for (const p of state.world.planets) {
      ctx.fillStyle = p.surveyed ? COLORS.good : p.base;
      ctx.beginPath(); ctx.arc(x + p.x * sx, y + p.y * sy, p.surveyed ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    const px = x + state.ship.x * sx, py = y + state.ship.y * sy;
    ctx.save();
    ctx.translate(px, py); ctx.rotate(state.ship.angle);
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -3.5); ctx.lineTo(-4, 3.5); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = COLORS.dim;
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('VERIDIA REACH', x + 8, y + mh - 8);
  }

  drawPrompt(state, W, H) {
    const { ctx } = this;
    const msg = state.prompt;
    ctx.font = 'bold 15px monospace';
    const w = ctx.measureText(msg).width + 36;
    const x = (W - w) / 2, y = H - 108;
    ctx.fillStyle = 'rgba(8, 16, 32, 0.9)';
    rr(ctx, x, y, w, 34, 8); ctx.fill();
    ctx.strokeStyle = COLORS.accent;
    rr(ctx, x, y, w, 34, 8); ctx.stroke();
    ctx.fillStyle = COLORS.accent;
    ctx.textAlign = 'center';
    ctx.fillText(msg, W / 2, y + 22);
  }

  drawTitle(state, W, H) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(3, 5, 10, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 54px monospace';
    ctx.fillText('STARLIGHT', W / 2, H / 2 - 120);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 54px monospace';
    ctx.fillText('PROSPECTOR', W / 2, H / 2 - 60);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '15px monospace';
    ctx.fillText('Chart the Veridia Reach. Survey 8 worlds. Find 5 Precursor relics. Mind your fuel.', W / 2, H / 2 - 24);
    ctx.fillStyle = COLORS.text;
    ctx.font = '13px monospace';
    ctx.fillText('WASD / arrows — fly      E — survey a world      click a planet — set course', W / 2, H / 2 + 8);
    ctx.fillText('Dock at Kestrel Station to refuel · Asteroids hurt · Fuel caches drift in open space', W / 2, H / 2 + 32);
    // start button
    const bw = 240, bh = 48, bx = (W - bw) / 2, by = H / 2 + 62;
    const hover = state.input.mouse.x >= bx && state.input.mouse.x <= bx + bw &&
      state.input.mouse.y >= by && state.input.mouse.y <= by + bh;
    ctx.fillStyle = hover ? '#ffd166' : '#e8a93c';
    rr(ctx, bx, by, bw, bh, 10); ctx.fill();
    ctx.fillStyle = '#1a1206';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('▶  LAUNCH', W / 2, by + 32);
    state.startButton = { x: bx, y: by, w: bw, h: bh };
    ctx.fillStyle = COLORS.dim;
    ctx.font = '11px monospace';
    ctx.fillText('an original game · no network needed · press Enter to launch', W / 2, by + 76);
  }

  drawOverlay(state, W, H, title, sub) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(3, 5, 10, 0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 42px monospace';
    ctx.fillText(title, W / 2, H / 2 - 10);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '15px monospace';
    ctx.fillText(sub, W / 2, H / 2 + 28);
  }

  drawWin(state, W, H) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(3, 5, 10, 0.65)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 44px monospace';
    ctx.fillText('REACH FULLY CHARTED', W / 2, H / 2 - 90);
    ctx.fillStyle = COLORS.text;
    ctx.font = '16px monospace';
    ctx.fillText(`All 8 worlds surveyed · ${state.relics}/5 relics found · ${state.ore} ore · ${state.credits} credits`, W / 2, H / 2 - 52);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '14px monospace';
    ctx.fillText(`Mission time ${state.clock} · press R to fly the Reach again`, W / 2, H / 2 - 22);
    ctx.fillStyle = COLORS.good;
    ctx.font = 'bold 15px monospace';
    ctx.fillText('The Kestrel returns home a legend of the Veridia Reach.', W / 2, H / 2 + 14);
  }
}
