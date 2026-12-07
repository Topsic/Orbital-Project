// atelier-orbital/js/scenes/thumbnails.js
import { createEl } from '../core/security.js';

export function createProjectThumbnail(game, width = 480, height = 220) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = createEl('canvas', {
    className: 'project-card__thumb',
    attrs: {
      width: String(Math.floor(width * dpr)),
      height: String(Math.floor(height * dpr)),
      'aria-label': `Aperçu visuel de ${game.title}`
    }
  });

  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '156px';
  canvas.style.borderRadius = '4px';
  canvas.style.marginBottom = '1rem';
  canvas.style.border = '1px solid rgba(244, 241, 234, 0.14)';

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#181A1F');
  bg.addColorStop(1, '#0E0F12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(244, 241, 234, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = 24; gx < width; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 24; gy < height; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  const accent = game.orbitColor || '#E6482E';

  if (game.id === 'kessler-protocol') {
    const glow = ctx.createRadialGradient(width * 0.68, height * 0.5, 8, width * 0.68, height * 0.5, 110);
    glow.addColorStop(0, 'rgba(230, 72, 46, 0.45)');
    glow.addColorStop(1, 'rgba(230, 72, 46, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(244, 241, 234, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(width * 0.68, height * 0.5, 120, 44, -0.28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#F4F1EA';
    ctx.beginPath();
    ctx.arc(width * 0.68, height * 0.5, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E6482E';
    ctx.fillRect(width * 0.68 + 68, height * 0.5 - 32, 14, 14);
  } else if (game.id === 'atelier-gravite-luau') {
    ctx.strokeStyle = '#F4F1EA';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(30, height * 0.72);
    ctx.bezierCurveTo(width * 0.35, height * 0.25, width * 0.65, height * 0.85, width - 30, height * 0.32);
    ctx.stroke();

    for (let i = 0; i < 6; i += 1) {
      const t = (i + 0.5) / 6;
      const cx = 30 + (width - 60) * t;
      const cy = height * (0.52 + Math.sin(t * Math.PI * 2) * 0.16);
      ctx.fillStyle = i % 2 === 0 ? '#E6482E' : '#F4F1EA';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (game.id === 'chronographe-qt') {
    const cx = width * 0.66;
    const cy = height * 0.52;
    [34, 62, 90].forEach((r, idx) => {
      ctx.strokeStyle = idx === 1 ? '#E6482E' : 'rgba(244, 241, 234, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.strokeStyle = '#F4F1EA';
    ctx.beginPath();
    ctx.moveTo(cx - 105, cy);
    ctx.lineTo(cx + 105, cy);
    ctx.moveTo(cx, cy - 105);
    ctx.lineTo(cx, cy + 105);
    ctx.stroke();
  } else if (game.id === 'turbo-anneau-arcade') {
    for (let lane = 0; lane < 4; lane += 1) {
      ctx.strokeStyle = lane === 1 ? '#E6482E' : 'rgba(244, 241, 234, 0.42)';
      ctx.lineWidth = lane === 1 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(20, height * (0.28 + lane * 0.15));
      ctx.quadraticCurveTo(width * 0.55, height * (0.12 + lane * 0.12), width - 20, height * (0.45 + lane * 0.12));
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 42; i += 1) {
      const px = ((i * 73) % (width - 40)) + 20;
      const py = ((i * 41) % (height - 40)) + 20;
      const pr = (i % 4) + 1.5;
      ctx.fillStyle = i % 7 === 0 ? accent : 'rgba(244, 241, 234, 0.72)';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = 'rgba(17, 18, 21, 0.84)';
  ctx.fillRect(14, 14, 150, 26);
  ctx.strokeStyle = 'rgba(244, 241, 234, 0.25)';
  ctx.strokeRect(14, 14, 150, 26);

  ctx.fillStyle = '#F4F1EA';
  ctx.font = '700 11px monospace';
  ctx.fillText(`${game.code} / ${game.status.toUpperCase()}`, 22, 31);

  return canvas;
}