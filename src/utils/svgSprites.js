// Parametric SVG templates & offscreen canvas sprite cache for 60 FPS 2.5D rendering.

export const CUBE_COLORS = {
  2: '#facc15',     // Yellow
  4: '#38bdf8',     // Sky Blue
  8: '#ef4444',     // Red-Orange
  16: '#65a30d',    // Lime Green
  32: '#374151',    // Dark Charcoal
  64: '#c026d3',    // Magenta
  128: '#4f46e5',   // Royal Blue
  256: '#dc2626',   // Crimson
  512: '#15803d',   // Forest Green
  1024: '#b45309',  // Bronze/Gold
  2048: '#7c3aed',  // Violet
  4096: '#0891b2',  // Deep Cyan
  8192: '#be185d',  // Ruby Pink
  16384: '#0f766e', // Emerald Teal
  32768: '#ca8a04', // Royal Gold
  65536: '#1e1b4b', // Midnight Indigo
};

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    ((1 << 24) + (clamp(r) << 16) + (clamp(g) << 8) + clamp(b))
      .toString(16)
      .slice(1)
  );
}

/**
 * Lightens (+pct) or darkens (-pct) a hex color cleanly.
 */
export function shadeHex(hex, pct) {
  const { r, g, b } = hexToRgb(hex);
  if (pct >= 0) {
    return rgbToHex(
      r + (255 - r) * pct,
      g + (255 - g) * pct,
      b + (255 - b) * pct
    );
  }
  const f = 1 + pct;
  return rgbToHex(r * f, g * f, b * f);
}

export function getCubeBaseColor(value) {
  if (CUBE_COLORS[value]) return CUBE_COLORS[value];
  const fallbackKeys = Object.keys(CUBE_COLORS).map(Number);
  const exp = Math.max(1, Math.round(Math.log2(Math.max(2, value))));
  return CUBE_COLORS[fallbackKeys[(exp - 1) % fallbackKeys.length]];
}

export function getCubePalette(value) {
  const base = getCubeBaseColor(value);
  return {
    base,
    topLight: shadeHex(base, 0.24),
    topMid: base,
    topDark: shadeHex(base, -0.07),
    frontMain: shadeHex(base, -0.22),
    frontDark: shadeHex(base, -0.36),
    frontHighlight: shadeHex(base, -0.1),
    rimLight: shadeHex(base, 0.48),
  };
}

function getFontSizeForValue(value) {
  const digits = String(value).length;
  if (digits <= 1) return 60;
  if (digits === 2) return 52;
  if (digits === 3) return 42;
  if (digits === 4) return 34;
  return 27;
}

function getFrontFontSizeForValue(value) {
  const digits = String(value).length;
  if (digits <= 1) return 30;
  if (digits === 2) return 26;
  if (digits === 3) return 22;
  if (digits === 4) return 18;
  return 15;
}

/**
 * Generates a crisp 1:1 square (height === width) 2.5D rounded numbered cube SVG string:
 * foreshortened glossy top face (~72%) + darker extruded front face (~28%) = exact 144x144 square cube.
 * Ground shadow is rendered separately so Fake-Z hops shrink/fade the shadow independently.
 */
export function createCubeSvgString(value) {
  const p = getCubePalette(value);
  const label = String(value);
  const topSize = getFontSizeForValue(value);
  const frontSize = getFrontFontSizeForValue(value);
  const isGoldTier = value >= 1024;
  const uid = `c${value}`;

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <defs>
    <linearGradient id="${uid}_top" x1="0" y1="0" x2="0.18" y2="1">
      <stop offset="0%" stop-color="${p.topLight}" />
      <stop offset="52%" stop-color="${p.topMid}" />
      <stop offset="100%" stop-color="${p.topDark}" />
    </linearGradient>
    <linearGradient id="${uid}_front" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${p.frontDark}" />
      <stop offset="18%" stop-color="${p.frontMain}" />
      <stop offset="50%" stop-color="${p.frontHighlight}" />
      <stop offset="82%" stop-color="${p.frontMain}" />
      <stop offset="100%" stop-color="${p.frontDark}" />
    </linearGradient>
    <linearGradient id="${uid}_frontV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.06" />
      <stop offset="70%" stop-color="#000000" stop-opacity="0.16" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.32" />
    </linearGradient>
    <linearGradient id="${uid}_gloss" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.46" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0" />
    </linearGradient>
    <filter id="${uid}_txtShadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="2.2" stdDeviation="1.3" flood-color="#0f172a" flood-opacity="0.34" />
    </filter>
  </defs>

  <!-- 2.5D Extruded Front Side Face (bottom ~28% of the 1:1 square cube silhouette) -->
  <rect x="8" y="48" width="144" height="104" rx="24" ry="24" fill="url(#${uid}_front)" />
  <rect x="8" y="48" width="144" height="104" rx="24" ry="24" fill="url(#${uid}_frontV)" />

  <!-- Subtle crisp bottom rim highlight on extruded front edge -->
  <path d="M 28 149 Q 80 153 132 149" fill="none" stroke="${p.rimLight}" stroke-opacity="0.22" stroke-width="2.4" stroke-linecap="round" />

  <!-- Foreshortened bold white number printed on the 2.5D front face -->
  <g transform="translate(80, 132) scale(1.04, 0.72)">
    <text
      x="0"
      y="0"
      text-anchor="middle"
      dominant-baseline="central"
      fill="#ffffff"
      fill-opacity="0.92"
      font-family="Arial Black, Trebuchet MS, Segoe UI, sans-serif"
      font-weight="900"
      font-size="${frontSize}"
      letter-spacing="-0.6"
    >${label}</text>
  </g>

  <!-- Bright Rounded Top Face (foreshortened 2.5D plane so total cube height === width) -->
  <rect x="8" y="8" width="144" height="104" rx="24" ry="24" fill="url(#${uid}_top)" />

  <!-- Soft Glossy Specular Highlight across upper top face -->
  <rect x="16" y="12.5" width="128" height="35" rx="16" ry="16" fill="url(#${uid}_gloss)" />

  <!-- Glossy Inner Bevel Rim -->
  <rect
    x="10.5"
    y="10.5"
    width="139"
    height="99"
    rx="21.5"
    ry="21.5"
    fill="none"
    stroke="${p.rimLight}"
    stroke-opacity="0.58"
    stroke-width="3"
  />
  <!-- Front edge crease bevel separating top face from extruded front face -->
  <path
    d="M 24 111 Q 80 116 136 111"
    fill="none"
    stroke="#ffffff"
    stroke-opacity="0.34"
    stroke-width="2.2"
    stroke-linecap="round"
  />

  ${
    isGoldTier
      ? `<g opacity="0.88">
          <path d="M 28 22 L 30.5 28 L 36.5 30.5 L 30.5 33 L 28 39 L 25.5 33 L 19.5 30.5 L 25.5 28 Z" fill="#fef08a" />
          <path d="M 132 22 L 134 26.5 L 138.5 28.5 L 134 30.5 L 132 35 L 130 30.5 L 125.5 28.5 L 130 26.5 Z" fill="#ffffff" />
        </g>`
      : ''
  }

  <!-- Crisp Bold White Number on Top Face -->
  <g transform="translate(80, 61) scale(1, 0.92)">
    <text
      x="0"
      y="0"
      text-anchor="middle"
      dominant-baseline="central"
      fill="#ffffff"
      font-family="Arial Black, Trebuchet MS, Segoe UI, sans-serif"
      font-weight="900"
      font-size="${topSize}"
      letter-spacing="-1.0"
      filter="url(#${uid}_txtShadow)"
    >${label}</text>
  </g>

  <!-- Subtle outer 1:1 contour for crisp separation against wood board -->
  <rect
    x="8"
    y="8"
    width="144"
    height="144"
    rx="24"
    ry="24"
    fill="none"
    stroke="${p.frontDark}"
    stroke-opacity="0.42"
    stroke-width="2"
  />
</svg>`.trim();
}

/**
 * Separate grounded shadow sprite so Z-hops cleanly scale & fade shadow at physicsY.
 */
function createShadowSvgString() {
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="180" height="160" viewBox="0 0 180 160">
  <defs>
    <radialGradient id="sh_g" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#3b1d06" stop-opacity="0.58" />
      <stop offset="68%" stop-color="#3b1d06" stop-opacity="0.36" />
      <stop offset="100%" stop-color="#3b1d06" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect x="14" y="16" width="152" height="128" rx="34" ry="34" fill="url(#sh_g)" />
</svg>`.trim();
}

/**
 * Faceted glossy cyan diamond sprite (matches screenshot diamond burst & counter).
 */
export function createDiamondSvgString() {
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
  <defs>
    <linearGradient id="d_top" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e0f2fe" />
      <stop offset="55%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#0284c7" />
    </linearGradient>
    <linearGradient id="d_left" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#7dd3fc" />
      <stop offset="100%" stop-color="#0369a1" />
    </linearGradient>
    <linearGradient id="d_right" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#075985" />
    </linearGradient>
  </defs>
  <polygon points="24,18 72,18 88,38 48,84 8,38" fill="#0284c7" stroke="#0c4a6e" stroke-width="3.2" stroke-linejoin="round" />
  <polygon points="24,18 72,18 62,38 34,38" fill="#bae6fd" />
  <polygon points="24,18 34,38 8,38" fill="#e0f2fe" />
  <polygon points="72,18 88,38 62,38" fill="#7dd3fc" />
  <polygon points="8,38 34,38 48,84" fill="url(#d_left)" />
  <polygon points="34,38 62,38 48,84" fill="url(#d_top)" />
  <polygon points="62,38 88,38 48,84" fill="url(#d_right)" />
  <polygon points="30,23 48,23 43,33 27,33" fill="#ffffff" fill-opacity="0.72" />
</svg>`.trim();
}

/**
 * Bright cartoon gold star particle sprite for merges & bomb bursts.
 */
function createStarSvgString() {
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="st_g" cx="45%" cy="38%" r="60%">
      <stop offset="0%" stop-color="#fef9c3" />
      <stop offset="48%" stop-color="#facc15" />
      <stop offset="100%" stop-color="#ea580c" />
    </radialGradient>
  </defs>
  <polygon
    points="48,6 60,33 90,36 67,56 74,86 48,70 22,86 29,56 6,36 36,33"
    fill="url(#st_g)"
    stroke="#9a3412"
    stroke-width="3"
    stroke-linejoin="round"
  />
  <polygon
    points="48,16 55,34 73,37 59,49 63,66 48,57 38,63 41,49 30,39 43,37"
    fill="#ffffff"
    fill-opacity="0.34"
  />
</svg>`.trim();
}

/**
 * Bright radial blast spark particle for bomb explosions.
 */
function createFlameSparkSvgString() {
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="fl_g" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="32%" stop-color="#fde047" />
      <stop offset="68%" stop-color="#f97316" />
      <stop offset="100%" stop-color="#dc2626" stop-opacity="0" />
    </radialGradient>
  </defs>
  <circle cx="48" cy="48" r="42" fill="url(#fl_g)" />
</svg>`.trim();
}

/**
 * Crisp offscreen canvas rasterization from SVG string (safe URI encoding, zero external assets).
 */
function rasterizeSvgToCanvas(svgString, width, height) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas);
    };
    img.onerror = (err) => {
      reject(err);
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
  });
}

// Synchronous canvas vector fallback in case a rare dynamic value (> 8192) is drawn on its very first frame
function createFallbackCubeCanvas(value, width = 256, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const p = getCubePalette(value);
  const r = 36;

  const drawRoundRect = (x, y, w, h, rad) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, rad);
    ctx.closePath();
  };

  drawRoundRect(12, 76, width - 24, height - 88, r);
  ctx.fillStyle = p.frontMain;
  ctx.fill();

  drawRoundRect(12, 12, width - 24, Math.round((height - 24) * 0.72), r);
  ctx.fillStyle = p.base;
  ctx.fill();
  ctx.strokeStyle = p.rimLight;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(getFontSizeForValue(value) * 1.45)}px Arial Black, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), width / 2, Math.round(height * 0.39));

  return canvas;
}

// Module-level caches
const cubeSpriteCache = new Map();
const cubeSpritePending = new Set();
const particleSpriteCache = new Map();
let preloadPromise = null;

const PRELOAD_VALUES = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192];

export function preloadSprites() {
  if (preloadPromise) return preloadPromise;

  const jobs = [];

  for (const val of PRELOAD_VALUES) {
    cubeSpritePending.add(val);
    jobs.push(
      rasterizeSvgToCanvas(createCubeSvgString(val), 256, 256)
        .then((canvas) => {
          cubeSpriteCache.set(val, canvas);
          cubeSpritePending.delete(val);
        })
        .catch(() => {
          cubeSpriteCache.set(val, createFallbackCubeCanvas(val, 256, 256));
          cubeSpritePending.delete(val);
        })
    );
  }

  const particleSpecs = [
    ['shadow', createShadowSvgString(), 220, 196],
    ['diamond', createDiamondSvgString(), 96, 96],
    ['star', createStarSvgString(), 96, 96],
    ['flame', createFlameSparkSvgString(), 96, 96],
  ];

  for (const [key, svg, w, h] of particleSpecs) {
    jobs.push(
      rasterizeSvgToCanvas(svg, w, h)
        .then((canvas) => {
          particleSpriteCache.set(key, canvas);
        })
        .catch(() => {
          // Leave absent; renderer gracefully skips or uses simple fallback
        })
    );
  }

  preloadPromise = Promise.all(jobs).then(() => true);
  return preloadPromise;
}

export function getCubeSprite(value) {
  const cached = cubeSpriteCache.get(value);
  if (cached) return cached;

  // Dynamic value not in initial table (e.g. 16384+): generate immediate fallback and rasterize SVG asynchronously
  const fallback = createFallbackCubeCanvas(value, 256, 256);
  cubeSpriteCache.set(value, fallback);

  if (!cubeSpritePending.has(value)) {
    cubeSpritePending.add(value);
    rasterizeSvgToCanvas(createCubeSvgString(value), 256, 256)
      .then((canvas) => {
        cubeSpriteCache.set(value, canvas);
        cubeSpritePending.delete(value);
      })
      .catch(() => {
        cubeSpritePending.delete(value);
      });
  }

  return fallback;
}

export function getParticleSprite(name) {
  return particleSpriteCache.get(name) || null;
}
