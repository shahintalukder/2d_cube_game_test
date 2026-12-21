import React, { useMemo } from 'react';
import {
  STAGE_W,
  STAGE_H,
  PHYS_W,
  PHYS_H,
  DANGER_Y,
  projectToScreen,
} from '../engine/physics25d';
import { useGameStore } from '../store/useGameStore';

/**
 * Full-bleed tropical beach SVG backdrop + exact 2.5D perspective wooden game tray.
 * All tray edge coordinates derive directly from projectToScreen() so visual walls match matter-js walls.
 */
export default function BeachBackdrop() {
  const dangerLevel = useGameStore((s) => s.dangerLevel);

  const tray = useMemo(() => {
    const tl = projectToScreen(0, 0);
    const tr = projectToScreen(PHYS_W, 0);
    const bl = projectToScreen(0, PHYS_H);
    const br = projectToScreen(PHYS_W, PHYS_H);

    const dl = projectToScreen(0, DANGER_Y);
    const dr = projectToScreen(PHYS_W, DANGER_Y);

    // Outer raised wooden rim offsets (wider near the front for 2.5D perspective thickness)
    const rimTop = 10;
    const rimBot = 16;
    const wallRaiseTop = 10;
    const wallRaiseBot = 14;
    const frontLipH = 19;

    const floorPts = `${tl.screenX},${tl.groundY} ${tr.screenX},${tr.groundY} ${br.screenX},${br.groundY} ${bl.screenX},${bl.groundY}`;

    // Outer yellow-gold rim polygon
    const outTL = { x: tl.screenX - rimTop, y: tl.groundY - wallRaiseTop };
    const outTR = { x: tr.screenX + rimTop, y: tr.groundY - wallRaiseTop };
    const outBR = { x: br.screenX + rimBot, y: br.groundY + 7 };
    const outBL = { x: bl.screenX - rimBot, y: bl.groundY + 7 };

    // Inner recessed vertical wall faces (left, right, back) for unmistakable 2.5D depth
    const inTL = { x: tl.screenX - 2, y: tl.groundY - wallRaiseTop + 5 };
    const inTR = { x: tr.screenX + 2, y: tr.groundY - wallRaiseTop + 5 };
    const inBL = { x: bl.screenX - 4, y: bl.groundY - wallRaiseBot + 6 };
    const inBR = { x: br.screenX + 4, y: br.groundY - wallRaiseBot + 6 };

    const outerPts = `${outTL.x},${outTL.y} ${outTR.x},${outTR.y} ${outBR.x},${outBR.y} ${outBL.x},${outBL.y}`;
    const leftInnerWallPts = `${inTL.x},${inTL.y} ${tl.screenX},${tl.groundY} ${bl.screenX},${bl.groundY} ${inBL.x},${inBL.y}`;
    const rightInnerWallPts = `${inTR.x},${inTR.y} ${tr.screenX},${tr.groundY} ${br.screenX},${br.groundY} ${inBR.x},${inBR.y}`;
    const backInnerWallPts = `${inTL.x},${inTL.y} ${inTR.x},${inTR.y} ${tr.screenX},${tr.groundY} ${tl.screenX},${tl.groundY}`;

    // Front extruded dark mahogany apron beneath the bottom rim
    const frontApronPts = `${outBL.x + 2},${outBL.y - 2} ${outBR.x - 2},${outBR.y - 2} ${outBR.x - 8},${outBR.y + frontLipH} ${outBL.x + 8},${outBL.y + frontLipH}`;

    // Subtle board shadow on sand
    const boardShadowPts = `${outTL.x - 4},${outTL.y + 10} ${outTR.x + 10},${outTR.y + 10} ${outBR.x + 14},${outBR.y + frontLipH + 10} ${outBL.x - 6},${outBL.y + frontLipH + 10}`;

    // Perspective wood grain lines converging gently toward the top
    const grainLines = [0.14, 0.28, 0.43, 0.58, 0.72, 0.86].map((frac) => {
      const pTop = projectToScreen(PHYS_W * frac, 0);
      const pBot = projectToScreen(PHYS_W * frac, PHYS_H);
      return {
        x1: pTop.screenX,
        y1: pTop.groundY,
        x2: pBot.screenX,
        y2: pBot.groundY,
      };
    });

    return {
      tl,
      tr,
      bl,
      br,
      dl,
      dr,
      outTL,
      outTR,
      outBL,
      outBR,
      floorPts,
      outerPts,
      leftInnerWallPts,
      rightInnerWallPts,
      backInnerWallPts,
      frontApronPts,
      boardShadowPts,
      grainLines,
    };
  }, []);

  const dangerColor = dangerLevel > 0.15 ? '#ef4444' : '#facc15';
  const dangerGlowOpacity = dangerLevel > 0.15 ? 0.25 + dangerLevel * 0.45 : 0;

  return (
    <svg
      viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        {/* Sky & Tropical Ocean Gradients */}
        <linearGradient id="bg_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#93c5fd" />
          <stop offset="48%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#67e8f9" />
        </linearGradient>

        <linearGradient id="bg_ocean" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#7dd3fc" />
        </linearGradient>

        {/* Warm Sunny Beach Sand */}
        <linearGradient id="bg_sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="18%" stopColor="#fde68a" />
          <stop offset="68%" stopColor="#fde047" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#fcd34d" />
        </linearGradient>

        <linearGradient id="bg_sand_wet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#fcd34d" stopOpacity="0" />
        </linearGradient>

        {/* Wooden Tray Gradients */}
        <linearGradient id="wood_floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e9ac5a" />
          <stop offset="32%" stopColor="#f6c478" />
          <stop offset="85%" stopColor="#f4bc6b" />
          <stop offset="100%" stopColor="#e5a651" />
        </linearGradient>

        <linearGradient id="wood_rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="45%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#eab308" />
        </linearGradient>

        <linearGradient id="wood_wall_left" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>

        <linearGradient id="wood_wall_right" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#713f12" />
        </linearGradient>

        <linearGradient id="wood_front_lip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="65%" stopColor="#713f12" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>

        <linearGradient id="inner_shadow_left" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#78350f" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#78350f" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="inner_shadow_right" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor="#78350f" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#78350f" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="inner_shadow_top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#78350f" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#78350f" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="palm_leaf_1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="60%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>

        <linearGradient id="palm_leaf_2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="100%" stopColor="#22c55e" />
        </linearGradient>

        <clipPath id="tray_floor_clip">
          <polygon points={tray.floorPts} />
        </clipPath>

        <filter id="sand_shadow" x="-12%" y="-12%" width="124%" height="124%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>

      {/* 1. Sky & Ocean Horizon */}
      <rect x="0" y="0" width={STAGE_W} height="240" fill="url(#bg_sky)" />

      {/* Distant gentle turquoise ocean band */}
      <path
        d="M 0 88 Q 115 74 235 90 T 450 86 L 450 235 L 0 235 Z"
        fill="url(#bg_ocean)"
      />

      {/* Stylized ocean wave highlights & seafoam */}
      <path
        d="M 150 112 Q 260 98 370 118 T 465 110 L 465 190 L 150 190 Z"
        fill="#bae6fd"
        fillOpacity="0.45"
      />
      <path
        d="M 188 134 Q 290 120 455 142"
        fill="none"
        stroke="#ffffff"
        strokeWidth="6"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      <path
        d="M 275 162 Q 365 152 455 168"
        fill="none"
        stroke="#ffffff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />

      {/* 2. Sweeping Warm Sandy Shoreline (inspired by the reference beach curve) */}
      <path
        d="M -10 86 C 85 95, 165 140, 268 168 C 350 190, 415 186, 465 174 L 465 815 L -10 815 Z"
        fill="#ffffff"
        fillOpacity="0.78"
      />
      <path
        d="M -10 96 C 82 104, 160 152, 266 180 C 348 202, 415 196, 465 184 L 465 815 L -10 815 Z"
        fill="url(#bg_sand)"
      />
      {/* Wet sand shoreline glow */}
      <path
        d="M -10 96 C 82 104, 160 152, 266 180 C 348 202, 415 196, 465 184 L 465 232 C 385 245, 290 235, 195 204 C 110 176, 42 135, -10 126 Z"
        fill="url(#bg_sand_wet)"
      />

      {/* Subtle warm sandy contour highlights on left & right beach */}
      <ellipse cx="38" cy="365" rx="95" ry="130" fill="#fef9c3" fillOpacity="0.45" />
      <ellipse cx="428" cy="480" rx="85" ry="155" fill="#fef08a" fillOpacity="0.52" />
      <ellipse cx="35" cy="650" rx="85" ry="110" fill="#fbbf24" fillOpacity="0.22" />

      {/* 3. Tropical Palm Fronds & Beach Accents framing the left & right edges */}
      {/* Right palm tree trunk & lush fronds peeking in */}
      <g transform="translate(415, 210)">
        {/* Palm shadow on sand */}
        <ellipse cx="-8" cy="145" rx="44" ry="22" fill="#d97706" fillOpacity="0.16" />
        {/* Stylized curved trunk hint */}
        <path
          d="M 28 34 C 14 78, 12 128, 22 172"
          fill="none"
          stroke="#b45309"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M 28 34 C 14 78, 12 128, 22 172"
          fill="none"
          stroke="#d97706"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray="10 8"
        />
        {/* Lush fronds */}
        <path
          d="M 32 22 C 6 -8, -14 2, -26 32 C -8 24, 10 26, 32 22 Z"
          fill="url(#palm_leaf_1)"
        />
        <path
          d="M 32 22 C 2 8, -24 22, -28 54 C -10 40, 8 36, 32 22 Z"
          fill="url(#palm_leaf_2)"
        />
        <path
          d="M 34 24 C 12 -18, 2 -32, -16 -24 C 0 -8, 12 6, 34 24 Z"
          fill="url(#palm_leaf_2)"
        />
        <path
          d="M 30 28 C 6 38, -10 56, -4 84 C 8 64, 18 48, 30 28 Z"
          fill="url(#palm_leaf_1)"
        />
      </g>

      {/* Left lower tropical leaf accent peeking in */}
      <g transform="translate(-8, 345)">
        <path
          d="M 0 10 C 32 2, 54 24, 48 64 C 28 48, 12 40, 0 42 Z"
          fill="url(#palm_leaf_2)"
          opacity="0.88"
        />
        <path
          d="M 0 26 C 26 28, 42 48, 30 82 C 16 64, 8 54, 0 54 Z"
          fill="url(#palm_leaf_1)"
          opacity="0.92"
        />
      </g>

      {/* Small cute starfish accent on right beach sand */}
      <g transform="translate(414, 650) rotate(18) scale(0.55)" opacity="0.82">
        <polygon
          points="0,-24 7,-7 24,-5 11,6 15,23 0,14 -15,23 -11,6 -24,-5 -7,-7"
          fill="#fb7185"
          stroke="#e11d48"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="0" r="3" fill="#ffe4e6" />
      </g>

      {/* 4. 2.5D Wooden Game Tray */}
      {/* Grounded sand shadow under the raised wooden tray */}
      <polygon
        points={tray.boardShadowPts}
        fill="#78350f"
        fillOpacity="0.28"
        filter="url(#sand_shadow)"
      />

      {/* Front extruded dark mahogany lip */}
      <polygon
        points={tray.frontApronPts}
        fill="url(#wood_front_lip)"
        stroke="#451a03"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Outer bright yellow-gold wooden tray frame */}
      <polygon
        points={tray.outerPts}
        fill="url(#wood_rim)"
        stroke="#a16207"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Inner recessed 2.5D dark wood side & back walls */}
      <polygon points={tray.backInnerWallPts} fill="#78350f" />
      <polygon points={tray.leftInnerWallPts} fill="url(#wood_wall_left)" />
      <polygon points={tray.rightInnerWallPts} fill="url(#wood_wall_right)" />

      {/* Main light-wood playing surface */}
      <polygon points={tray.floorPts} fill="url(#wood_floor)" />

      {/* Clipped wood-grain paths & inner depth shadows */}
      <g clipPath="url(#tray_floor_clip)">
        {tray.grainLines.map((line, idx) => (
          <line
            key={idx}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke="#b45309"
            strokeOpacity={idx % 2 === 0 ? '0.13' : '0.08'}
            strokeWidth={idx % 2 === 0 ? '2' : '1.2'}
          />
        ))}
        {/* Subtle curved wood grain rings */}
        <path
          d={`M ${tray.tl.screenX + 22} ${tray.tl.groundY + 75} Q ${STAGE_W / 2} ${tray.tl.groundY + 130} ${tray.tr.screenX - 18} ${tray.tl.groundY + 95}`}
          fill="none"
          stroke="#a16207"
          strokeOpacity="0.09"
          strokeWidth="2"
        />
        <path
          d={`M ${tray.bl.screenX + 20} ${tray.bl.groundY - 190} Q ${STAGE_W / 2 - 20} ${tray.bl.groundY - 145} ${tray.br.screenX - 24} ${tray.bl.groundY - 170}`}
          fill="none"
          stroke="#a16207"
          strokeOpacity="0.09"
          strokeWidth="2"
        />

        {/* Inner depth drop shadows from left, right, and back wooden walls */}
        <polygon
          points={`${tray.tl.screenX},${tray.tl.groundY} ${tray.tl.screenX + 18},${tray.tl.groundY} ${tray.bl.screenX + 26},${tray.bl.groundY} ${tray.bl.screenX},${tray.bl.groundY}`}
          fill="url(#inner_shadow_left)"
        />
        <polygon
          points={`${tray.tr.screenX - 18},${tray.tr.groundY} ${tray.tr.screenX},${tray.tr.groundY} ${tray.br.screenX},${tray.br.groundY} ${tray.br.screenX - 26},${tray.br.groundY}`}
          fill="url(#inner_shadow_right)"
        />
        <polygon
          points={`${tray.tl.screenX},${tray.tl.groundY} ${tray.tr.screenX},${tray.tr.groundY} ${tray.tr.screenX},${tray.tr.groundY + 24} ${tray.tl.screenX},${tray.tl.groundY + 24}`}
          fill="url(#inner_shadow_top)"
        />

        {/* Danger Zone red warning tint when a settled cube lingers over the dashed line */}
        {dangerGlowOpacity > 0 && (
          <polygon
            points={`${tray.dl.screenX},${tray.dl.groundY} ${tray.dr.screenX},${tray.dr.groundY} ${tray.br.screenX},${tray.br.groundY} ${tray.bl.screenX},${tray.bl.groundY}`}
            fill="#ef4444"
            fillOpacity={dangerGlowOpacity}
          />
        )}
      </g>

      {/* Crisp inner edge highlight along the golden top rim */}
      <polyline
        points={`${tray.outBL.x + 2},${tray.outBL.y - 2} ${tray.outTL.x + 2},${tray.outTL.y + 2} ${tray.outTR.x - 2},${tray.outTR.y + 2} ${tray.outBR.x - 2},${tray.outBR.y - 2}`}
        fill="none"
        stroke="#fef9c3"
        strokeOpacity="0.65"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Dashed Yellow Danger Line near the front launch zone */}
      <line
        x1={tray.dl.screenX + 14}
        y1={tray.dl.groundY}
        x2={tray.dr.screenX - 14}
        y2={tray.dr.groundY}
        stroke={dangerColor}
        strokeWidth={dangerLevel > 0.15 ? '5.5' : '4.5'}
        strokeDasharray="16 12"
        strokeLinecap="round"
        opacity="0.95"
      />
    </svg>
  );
}
