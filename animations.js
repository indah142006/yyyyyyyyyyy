/**
 * 60fps Magical Pixie Dust, Sparkle Bursts & Celebration Fireworks
 * Exposes window.MagicFX for game.js
 */

window.MagicFX = (function () {
  let canvas = null;
  let ctx = null;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let reducedMotion = false;

  const ambientParticles = [];
  const burstParticles = [];

  const PALETTE = [
    "#ffd95a",
    "#ffec99",
    "#ff9f43",
    "#ff6b8b",
    "#7bed9f",
    "#70a1ff",
    "#ffffff"
  ];

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function createAmbientParticle(randomY = false) {
    return {
      x: rand(0, width || 1280),
      y: randomY ? rand(0, height || 720) : (height || 720) + rand(5, 40),
      r: rand(1.2, 3.2),
      vx: rand(-0.25, 0.25),
      vy: rand(-0.55, -0.18),
      alpha: rand(0.25, 0.8),
      twinkleSpeed: rand(0.015, 0.045),
      phase: rand(0, Math.PI * 2),
      color: pick(["#ffd95a", "#ffec99", "#ffffff", "#ffeaa7"])
    };
  }

  function seedAmbient(count = 45) {
    ambientParticles.length = 0;
    for (let i = 0; i < count; i++) {
      ambientParticles.push(createAmbientParticle(true));
    }
  }

  function drawStar(x, y, spikes, outerR, innerR, rotation) {
    let rot = (Math.PI / 2) * 3 + rotation;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(rot) * outerR, y + Math.sin(rot) * outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(x + Math.cos(rot) * outerR, y + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(x + Math.cos(rot) * innerR, y + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fill();
  }

  function spawnSparkles(x, y, count = 20) {
    if (!ctx || reducedMotion) return;
    const safeX = Number.isFinite(x) ? x : width / 2;
    const safeY = Number.isFinite(y) ? y : height / 2;

    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(1.4, 5.8);
      burstParticles.push({
        x: safeX,
        y: safeY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(0.5, 1.8),
        gravity: 0.09,
        drag: 0.97,
        size: rand(2.5, 6.2),
        life: 1,
        decay: rand(0.016, 0.032),
        rotation: rand(0, Math.PI * 2),
        rotSpeed: rand(-0.12, 0.12),
        isStar: Math.random() > 0.35,
        color: pick(PALETTE)
      });
    }
  }

  function spawnCelebration() {
    if (!ctx || reducedMotion) return;
    const bursts = 5;
    for (let b = 0; b < bursts; b++) {
      setTimeout(() => {
        const bx = rand(width * 0.18, width * 0.82);
        const by = rand(height * 0.15, height * 0.52);
        spawnSparkles(bx, by, 30);
      }, b * 140);
    }
  }

  function tick() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    if (!reducedMotion) {
      // Ambient pixie dust
      for (let i = 0; i < ambientParticles.length; i++) {
        const p = ambientParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.phase += p.twinkleSpeed;

        if (p.y < -15 || p.x < -15 || p.x > width + 15) {
          ambientParticles[i] = createAmbientParticle(false);
          continue;
        }

        const alpha = p.alpha * (0.55 + 0.45 * Math.sin(p.phase));
        ctx.save();
        ctx.globalAlpha = Math.max(0.05, alpha);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Burst sparkles & fireworks
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotSpeed;
        p.life -= p.decay;

        if (p.life <= 0) {
          burstParticles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        if (p.isStar) {
          drawStar(p.x, p.y, 4, p.size, p.size * 0.42, p.rotation);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function init(canvasEl) {
    if (!canvasEl) return;
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    reducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    resize();
    seedAmbient(45);
    window.addEventListener("resize", resize);

    if (rafId) {
      window.cancelAnimationFrame(rafId);
    }
    rafId = window.requestAnimationFrame(tick);
  }

  return {
    init,
    spawnSparkles,
    spawnCelebration
  };
})();

/**
 * Interactive SVG Garuda Pancasila Shield Renderer
 * Exposes window.GarudaShieldUI for game.js
 */
window.GarudaShieldUI = (function () {
  const SVG_NS = "http://www.w3.org/2000/svg";

  function renderSymbolMarkup(silaId) {
    switch (silaId) {
      case 1:
        // Bintang Emas (Center, Black background)
        return `
          <g transform="translate(140, 148)">
            <polygon
              points="0,-24 6.8,-8.5 23.5,-7.3 10.7,4.2 14.5,20.5 0,11.6 -14.5,20.5 -10.7,4.2 -23.5,-7.3 -6.8,-8.5"
              fill="#ffd54f"
              stroke="#fff8e1"
              stroke-width="1.6"
              stroke-linejoin="round"
            />
          </g>
        `;
      case 2:
        // Rantai Emas (Bottom-Right, Red background)
        return `
          <g transform="translate(196, 210)" fill="none" stroke="#ffd54f" stroke-width="3.2">
            <circle cx="0" cy="-22" r="7.5" />
            <rect x="13" y="-17" width="13" height="13" rx="2.5" transform="rotate(45 19.5 -10.5)" />
            <circle cx="22" cy="6" r="7.5" />
            <rect x="7" y="16" width="13" height="13" rx="2.5" transform="rotate(45 13.5 22.5)" />
            <circle cx="-10" cy="22" r="7.5" />
            <rect x="-26" y="6" width="13" height="13" rx="2.5" transform="rotate(45 -19.5 12.5)" />
            <circle cx="-20" cy="-12" r="7.5" />
          </g>
        `;
      case 3:
        // Pohon Beringin (Top-Right, White background)
        return `
          <g transform="translate(196, 92)">
            <path d="M-8,28 L-6,4 L6,4 L8,28 Z" fill="#6d4c41" />
            <path d="M-14,4 L-12,24 M12,4 L14,24 M-22,0 L-20,18 M20,0 L22,18" stroke="#8d6e63" stroke-width="2" stroke-linecap="round" />
            <circle cx="0" cy="-14" r="21" fill="#2e7d32" />
            <circle cx="-16" cy="-4" r="15" fill="#388e3c" />
            <circle cx="16" cy="-4" r="15" fill="#388e3c" />
            <circle cx="0" cy="-2" r="16" fill="#43a047" />
          </g>
        `;
      case 4:
        // Kepala Banteng (Top-Left, Red background)
        return `
          <g transform="translate(84, 92)">
            <path d="M-16,-10 C-30,-16 -32,-28 -22,-34 C-24,-24 -18,-18 -10,-15 Z" fill="#fff8e1" stroke="#3e2723" stroke-width="1.2" />
            <path d="M16,-10 C30,-16 32,-28 22,-34 C24,-24 18,-18 10,-15 Z" fill="#fff8e1" stroke="#3e2723" stroke-width="1.2" />
            <path d="M-18,-14 Q0,-22 18,-14 L22,8 Q20,24 0,30 Q-20,24 -22,8 Z" fill="#1e1e24" stroke="#ffd54f" stroke-width="1.4" />
            <circle cx="-9" cy="0" r="2.5" fill="#fffde7" />
            <circle cx="9" cy="0" r="2.5" fill="#fffde7" />
            <ellipse cx="0" cy="18" rx="11" ry="7.5" fill="#32323b" />
            <path d="M-5,22 A5,5 0 1 0 5,22" fill="none" stroke="#ffd54f" stroke-width="2.2" stroke-linecap="round" />
          </g>
        `;
      case 5:
        // Padi dan Kapas (Bottom-Left, White background)
        return `
          <g transform="translate(84, 210)">
            <!-- Padi (left-curving golden stalks) -->
            <path d="M-2,28 Q-20,4 -16,-24" fill="none" stroke="#d97706" stroke-width="2.6" stroke-linecap="round" />
            <ellipse cx="-18" cy="-16" rx="4.5" ry="2.5" transform="rotate(-30 -18 -16)" fill="#f59e0b" />
            <ellipse cx="-21" cy="-6" rx="4.5" ry="2.5" transform="rotate(-25 -21 -6)" fill="#f59e0b" />
            <ellipse cx="-19" cy="4" rx="4.5" ry="2.5" transform="rotate(-20 -19 4)" fill="#f59e0b" />
            <ellipse cx="-14" cy="13" rx="4.5" ry="2.5" transform="rotate(-15 -14 13)" fill="#f59e0b" />
            <!-- Kapas (right-curving cotton bolls) -->
            <path d="M2,28 Q20,4 16,-22" fill="none" stroke="#15803d" stroke-width="2.6" stroke-linecap="round" />
            <circle cx="16" cy="-16" r="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.4" />
            <circle cx="20" cy="-3" r="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.4" />
            <circle cx="17" cy="10" r="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.4" />
          </g>
        `;
      default:
        return "";
    }
  }

  function renderEmptySlotMarkup(silaId) {
    const coords = {
      1: [140, 148],
      2: [196, 210],
      3: [196, 92],
      4: [84, 92],
      5: [84, 210]
    };
    const [cx, cy] = coords[silaId] || [140, 148];
    const stroke = silaId === 3 || silaId === 5 ? "#94a3b8" : "rgba(255, 236, 179, 0.85)";
    const textFill = silaId === 3 || silaId === 5 ? "#475569" : "#fff8e1";
    return `
      <g transform="translate(${cx}, ${cy})">
        <circle cx="0" cy="0" r="22" fill="rgba(255,255,255,0.1)" stroke="${stroke}" stroke-width="2" stroke-dasharray="4 3" />
        <text x="0" y="6" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="20" font-weight="700" fill="${textFill}">?</text>
      </g>
    `;
  }

  function render(opts) {
    const {
      container,
      filledIds = [1, 2, 3, 4, 5],
      activeId = null,
      interactive = false,
      puzzleMode = false,
      onSelectSlot = null
    } = opts || {};

    if (!container) return;

    const uid = "shield-" + Math.random().toString(36).slice(2, 8);
    const slotClass = (id) => {
      const classes = ["shield-slot"];
      if (interactive) classes.push("is-interactive");
      if (activeId === id) classes.push("is-active");
      return classes.join(" ");
    };

    const svgHtml = `
      <svg class="garuda-shield-svg" viewBox="0 0 280 310" xmlns="${SVG_NS}" role="img" aria-label="Perisai Garuda Pancasila">
        <defs>
          <clipPath id="${uid}-clip">
            <path d="M26,28 L254,28 L254,168 C254,234 198,274 140,294 C82,274 26,234 26,168 Z" />
          </clipPath>
          <linearGradient id="${uid}-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffe57f" />
            <stop offset="50%" stop-color="#ffb300" />
            <stop offset="100%" stop-color="#ff8f00" />
          </linearGradient>
        </defs>

        <!-- Outer Shield Shadow & Gold Frame -->
        <path
          d="M20,22 L260,22 L260,170 C260,240 202,282 140,302 C78,282 20,240 20,170 Z"
          fill="url(#${uid}-gold)"
          stroke="#78350f"
          stroke-width="3"
        />

        <!-- 4 Quadrants clipped inside shield -->
        <g clip-path="url(#${uid}-clip)">
          <!-- Sila 4: Top-Left Red -->
          <g class="${slotClass(4)}" data-sila-slot="4" tabindex="${interactive ? "0" : "-1"}" role="${interactive ? "button" : "img"}" aria-label="Slot Kiri Atas: Sila ke-4">
            <rect x="26" y="28" width="114" height="120" fill="#c62828" />
            ${filledIds.includes(4) ? renderSymbolMarkup(4) : renderEmptySlotMarkup(4)}
          </g>

          <!-- Sila 3: Top-Right White -->
          <g class="${slotClass(3)}" data-sila-slot="3" tabindex="${interactive ? "0" : "-1"}" role="${interactive ? "button" : "img"}" aria-label="Slot Kanan Atas: Sila ke-3">
            <rect x="140" y="28" width="114" height="120" fill="#f8fafc" />
            ${filledIds.includes(3) ? renderSymbolMarkup(3) : renderEmptySlotMarkup(3)}
          </g>

          <!-- Sila 5: Bottom-Left White -->
          <g class="${slotClass(5)}" data-sila-slot="5" tabindex="${interactive ? "0" : "-1"}" role="${interactive ? "button" : "img"}" aria-label="Slot Kiri Bawah: Sila ke-5">
            <rect x="26" y="148" width="114" height="148" fill="#f8fafc" />
            ${filledIds.includes(5) ? renderSymbolMarkup(5) : renderEmptySlotMarkup(5)}
          </g>

          <!-- Sila 2: Bottom-Right Red -->
          <g class="${slotClass(2)}" data-sila-slot="2" tabindex="${interactive ? "0" : "-1"}" role="${interactive ? "button" : "img"}" aria-label="Slot Kanan Bawah: Sila ke-2">
            <rect x="140" y="148" width="114" height="148" fill="#c62828" />
            ${filledIds.includes(2) ? renderSymbolMarkup(2) : renderEmptySlotMarkup(2)}
          </g>

          <!-- Garis Khatulistiwa (Horizontal Equator Line) & Vertical Divider -->
          <line x1="140" y1="28" x2="140" y2="294" stroke="#1e293b" stroke-width="3.5" />
          <line x1="26" y1="148" x2="254" y2="148" stroke="#0f172a" stroke-width="7" />
        </g>

        <!-- Inner Shield Border -->
        <path
          d="M26,28 L254,28 L254,168 C254,234 198,274 140,294 C82,274 26,234 26,168 Z"
          fill="none"
          stroke="#1e293b"
          stroke-width="2.5"
          pointer-events="none"
        />

        <!-- Sila 1: Center Black Shield -->
        <g class="${slotClass(1)}" data-sila-slot="1" tabindex="${interactive ? "0" : "-1"}" role="${interactive ? "button" : "img"}" aria-label="Slot Tengah: Sila ke-1">
          <path
            d="M100,108 L180,108 L180,152 C180,178 160,196 140,204 C120,196 100,178 100,152 Z"
            fill="#111827"
            stroke="url(#${uid}-gold)"
            stroke-width="3.5"
          />
          ${filledIds.includes(1) ? renderSymbolMarkup(1) : renderEmptySlotMarkup(1)}
        </g>
      </svg>
    `;

    container.innerHTML = svgHtml;

    if (interactive && typeof onSelectSlot === "function") {
      container.querySelectorAll("[data-sila-slot]").forEach((slotEl) => {
        const silaId = Number(slotEl.getAttribute("data-sila-slot"));
        slotEl.addEventListener("click", (e) => {
          onSelectSlot(silaId, slotEl, e);
        });
        slotEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectSlot(silaId, slotEl, e);
          }
        });
        if (puzzleMode) {
          slotEl.addEventListener("dragover", (e) => e.preventDefault());
          slotEl.addEventListener("drop", (e) => {
            e.preventDefault();
            onSelectSlot(silaId, slotEl, e);
          });
        }
      });
    }
  }

  return { render };
})();
