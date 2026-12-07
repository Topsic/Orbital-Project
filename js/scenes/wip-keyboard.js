// atelier-orbital/js/scenes/wip-keyboard.js
import { createEl, clearElement } from '../core/security.js';
import { playUiTick } from '../core/audio.js';

const KEY_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'"],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/']
];

const LEFT_HAND_CHARS = new Set(['1', '2', '3', '4', '5', 'Q', 'W', 'E', 'R', 'T', 'A', 'S', 'D', 'F', 'G', 'Z', 'X', 'C', 'V', 'B']);

const FINGER_ASSIGNMENT = {
  '1': 0, 'Q': 0, 'A': 0, 'Z': 0,
  '2': 1, 'W': 1, 'S': 1, 'X': 1,
  '3': 2, 'E': 2, 'D': 2, 'C': 2,
  '4': 3, '5': 3, 'R': 3, 'T': 3, 'F': 3, 'G': 3, 'V': 3, 'B': 3,
  '6': 3, '7': 3, 'Y': 3, 'U': 3, 'H': 3, 'J': 3, 'N': 3, 'M': 3,
  '8': 2, 'I': 2, 'K': 2, ',': 2,
  '9': 1, 'O': 1, 'L': 1, '.': 1,
  '0': 0, '-': 0, '=': 0, 'P': 0, '[': 0, ']': 0, ';': 0, "'": 0, '/': 0
};

export function mountWipKeyboardScene(containerEl, codeSnippet) {
  clearElement(containerEl);

  const sourceCode = typeof codeSnippet === 'string' && codeSnippet.trim().length > 0
    ? codeSnippet.trim()
    : 'float step_orbit(float dt) { return dt * 60.0f; }';

  const terminalOutput = createEl('code', { className: 'wip-terminal__code', text: '' });
  const terminalCursor = createEl('span', { className: 'wip-terminal__cursor', text: '_' });
  const terminalPre = createEl('pre', {
    className: 'wip-terminal',
    children: [terminalOutput, terminalCursor]
  });
  terminalPre.style.margin = '0';
  terminalPre.style.padding = '0.85rem 1rem';
  terminalPre.style.backgroundColor = '#111215';
  terminalPre.style.border = '1px solid rgba(244, 241, 234, 0.16)';
  terminalPre.style.borderRadius = '4px';
  terminalPre.style.fontFamily = 'var(--font-mono)';
  terminalPre.style.fontSize = '0.8rem';
  terminalPre.style.lineHeight = '1.5';
  terminalPre.style.color = '#F4F1EA';
  terminalPre.style.maxHeight = '175px';
  terminalPre.style.overflowY = 'auto';
  terminalPre.style.whiteSpace = 'pre-wrap';

  const canvas = createEl('canvas', {
    className: 'wip-keyboard-canvas',
    attrs: { 'aria-label': 'Clavier mécanique 2.5D animé par deux mains articulées' }
  });
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '210px';
  canvas.style.borderRadius = '4px';
  canvas.style.border = '1px solid rgba(244, 241, 234, 0.16)';

  const wrapper = createEl('div', {
    className: 'wip-workbench',
    children: [terminalPre, canvas]
  });
  wrapper.style.display = 'flex';
  wrapper.style.flexDirection = 'column';
  wrapper.style.gap = '0.75rem';

  containerEl.appendChild(wrapper);

  const ctx = canvas.getContext('2d');
  let width = 620;
  let height = 210;
  let dpr = 1;
  let rafId = 0;
  let destroyed = false;

  const keyRects = new Map();
  let charIndex = 0;
  let activeKey = null;
  let keyPressAmount = 0;
  let lastTypeTime = 0;

  const leftHand = { x: 185, y: 155, targetX: 185, targetY: 155, activeFinger: -1, press: 0 };
  const rightHand = { x: 435, y: 155, targetX: 435, targetY: 155, activeFinger: -1, press: 0 };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(300, rect.width || 620);
    height = 210;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    computeKeyLayout();
  }

  function computeKeyLayout() {
    keyRects.clear();
    const boardW = Math.min(width - 28, 560);
    const boardX = (width - boardW) * 0.5;
    const boardY = 18;
    const keyGap = 4;
    const keyH = 26;

    KEY_ROWS.forEach((row, rIdx) => {
      const rowOffset = rIdx * 10;
      const keyW = (boardW - 24 - (row.length - 1) * keyGap) / 12;
      row.forEach((label, cIdx) => {
        const kx = boardX + 10 + rowOffset + cIdx * (keyW + keyGap);
        const ky = boardY + 10 + rIdx * (keyH + 6);
        keyRects.set(label, { label, x: kx, y: ky, w: keyW, h: keyH });
      });
    });

    const spaceW = boardW * 0.44;
    const spaceX = boardX + (boardW - spaceW) * 0.5;
    const spaceY = boardY + 10 + 4 * (keyH + 6);
    keyRects.set(' ', { label: 'ESPACE', x: spaceX, y: spaceY, w: spaceW, h: keyH });
  }

  function drawArticulatedHand(handState, isLeft) {
    const sign = isLeft ? 1 : -1;
    const palmX = handState.x;
    const palmY = handState.y;

    ctx.save();

    const palmGrad = ctx.createRadialGradient(palmX - 8 * sign, palmY - 8, 4, palmX, palmY, 34);
    palmGrad.addColorStop(0, 'rgba(244, 241, 234, 0.92)');
    palmGrad.addColorStop(1, 'rgba(182, 176, 165, 0.85)');

    ctx.fillStyle = palmGrad;
    ctx.strokeStyle = '#111215';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(palmX, palmY, 26, 20, -0.15 * sign, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const fingerOffsets = isLeft
      ? [
          { dx: -22, dy: -12, len: 24, angle: -0.22 },
          { dx: -11, dy: -17, len: 30, angle: -0.08 },
          { dx: 1, dy: -19, len: 33, angle: 0.02 },
          { dx: 13, dy: -16, len: 29, angle: 0.12 },
          { dx: 24, dy: -3, len: 22, angle: 0.58 }
        ]
      : [
          { dx: 22, dy: -12, len: 24, angle: 0.22 },
          { dx: 11, dy: -17, len: 30, angle: 0.08 },
          { dx: -1, dy: -19, len: 33, angle: -0.02 },
          { dx: -13, dy: -16, len: 29, angle: -0.12 },
          { dx: -24, dy: -3, len: 22, angle: -0.58 }
        ];

    fingerOffsets.forEach((f, idx) => {
      const isStriking = handState.activeFinger === idx;
      const curl = isStriking ? handState.press * 0.45 : 0.08;
      let jx = palmX + f.dx;
      let jy = palmY + f.dy;

      for (let phalanx = 0; phalanx < 3; phalanx += 1) {
        const segLen = (f.len / 3) * (1 - curl * 0.22);
        const dirAngle = -Math.PI * 0.5 + f.angle * (1 - phalanx * 0.15);
        const nx = jx + Math.cos(dirAngle) * segLen;
        const ny = jy + Math.sin(dirAngle) * segLen + (isStriking ? handState.press * 3.5 : 0);

        ctx.strokeStyle = isStriking && phalanx === 2 ? '#E6482E' : '#F4F1EA';
        ctx.lineWidth = 7.5 - phalanx * 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(jx, jy);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        ctx.strokeStyle = '#111215';
        ctx.lineWidth = 1;
        ctx.stroke();

        jx = nx;
        jy = ny;
      }
    });

    ctx.restore();
  }

  function stepTyping(now) {
    if (now - lastTypeTime > 62) {
      lastTypeTime = now;
      if (charIndex >= sourceCode.length) {
        charIndex = 0;
        terminalOutput.textContent = '';
      }
      const ch = sourceCode[charIndex];
      terminalOutput.textContent += ch;
      terminalPre.scrollTop = terminalPre.scrollHeight;
      charIndex += 1;

      const upper = ch.toUpperCase();
      const targetKey = keyRects.has(upper) ? upper : ' ';
      activeKey = targetKey;
      keyPressAmount = 1;

      const rect = keyRects.get(targetKey);
      if (rect) {
        const cx = rect.x + rect.w * 0.5;
        const cy = rect.y + rect.h * 0.5;
        if (targetKey === ' ') {
          rightHand.targetX = cx + 28;
          rightHand.targetY = cy + 32;
          rightHand.activeFinger = 4;
          rightHand.press = 1;
          leftHand.activeFinger = -1;
        } else if (LEFT_HAND_CHARS.has(targetKey)) {
          leftHand.targetX = cx + 6;
          leftHand.targetY = cy + 44;
          leftHand.activeFinger = FINGER_ASSIGNMENT[targetKey] ?? 3;
          leftHand.press = 1;
          rightHand.activeFinger = -1;
        } else {
          rightHand.targetX = cx - 6;
          rightHand.targetY = cy + 44;
          rightHand.activeFinger = FINGER_ASSIGNMENT[targetKey] ?? 3;
          rightHand.press = 1;
          leftHand.activeFinger = -1;
        }
      }

      if (charIndex % 3 === 0) {
        playUiTick();
      }
    }

    keyPressAmount = Math.max(0, keyPressAmount - 0.08);
    leftHand.x += (leftHand.targetX - leftHand.x) * 0.24;
    leftHand.y += (leftHand.targetY - leftHand.y) * 0.24;
    leftHand.press = Math.max(0, leftHand.press - 0.1);

    rightHand.x += (rightHand.targetX - rightHand.x) * 0.24;
    rightHand.y += (rightHand.targetY - rightHand.y) * 0.24;
    rightHand.press = Math.max(0, rightHand.press - 0.1);
  }

  function render(now) {
    if (destroyed) return;
    stepTyping(now);

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#15171C';
    ctx.fillRect(0, 0, width, height);

    const boardW = Math.min(width - 28, 560);
    const boardX = (width - boardW) * 0.5;
    ctx.fillStyle = '#20232A';
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(boardX, 14, boardW, 174, 6);
    ctx.fill();
    ctx.stroke();

    for (const [keyId, rect] of keyRects.entries()) {
      const isPressed = activeKey === keyId && keyPressAmount > 0.15;
      const pressOffset = isPressed ? 3 * keyPressAmount : 0;

      ctx.fillStyle = '#0D0E11';
      ctx.fillRect(rect.x, rect.y + 4, rect.w, rect.h);

      ctx.fillStyle = isPressed ? '#E6482E' : '#2A2E37';
      ctx.strokeStyle = isPressed ? '#F4F1EA' : 'rgba(244, 241, 234, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y + pressOffset, rect.w, rect.h, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isPressed ? '#111215' : '#F4F1EA';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rect.label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + pressOffset);
    }

    drawArticulatedHand(leftHand, true);
    drawArticulatedHand(rightHand, false);

    ctx.restore();
    rafId = window.requestAnimationFrame(render);
  }

  resize();
  window.addEventListener('resize', resize);
  rafId = window.requestAnimationFrame(render);

  return {
    destroy() {
      destroyed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    }
  };
}