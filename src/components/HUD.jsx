import React, { useEffect, useState } from 'react';
import { RotateCcw, Trophy, Sparkles, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { getCubePalette } from '../utils/svgSprites';
import { unlockAudio } from '../utils/sound';

/**
 * Crisp inline 2.5D SVG Mini-Cube for the Goal Progress Bar & Game Over modal.
 */
function MiniCubeSvg({ value, mystery = false, size = 34, glowing = false }) {
  const palette = mystery
    ? {
        topLight: '#a855f7',
        topMid: '#7e22ce',
        topDark: '#6b21a8',
        frontMain: '#581c87',
        frontDark: '#3b0764',
        rimLight: '#e9d5ff',
      }
    : getCubePalette(value);

  const label = mystery ? '?' : String(value);
  const digits = label.length;
  const fontSize = digits <= 1 ? 26 : digits === 2 ? 22 : digits === 3 ? 18 : 14;
  const uid = `mini_${mystery ? 'q' : value}_${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={glowing ? 'drop-shadow-[0_0_10px_rgba(255,255,255,0.92)]' : 'drop-shadow-[0_2px_3px_rgba(15,23,42,0.45)]'}
    >
      <defs>
        <linearGradient id={`${uid}_t`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.topLight} />
          <stop offset="100%" stopColor={palette.topDark} />
        </linearGradient>
      </defs>
      {/* Front extruded face (1:1 square silhouette) */}
      <rect x="4" y="18" width="56" height="42" rx="10" fill={palette.frontMain} stroke={palette.frontDark} strokeWidth="2" />
      {/* Top glossy face */}
      <rect x="4" y="4" width="56" height="41" rx="10" fill={`url(#${uid}_t)`} stroke={palette.rimLight} strokeOpacity="0.65" strokeWidth="2" />
      {/* Glossy highlight */}
      <rect x="9" y="6.5" width="46" height="12" rx="6" fill="#ffffff" fillOpacity="0.34" />
      <text
        x="32"
        y="25"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#ffffff"
        fontWeight="900"
        fontSize={fontSize}
        fontFamily="Arial Black, Trebuchet MS, sans-serif"
      >
        {label}
      </text>
      <text
        x="32"
        y="52.5"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#ffffff"
        fillOpacity="0.9"
        fontWeight="900"
        fontSize={Math.max(9, Math.round(fontSize * 0.52))}
        fontFamily="Arial Black, Trebuchet MS, sans-serif"
      >
        {label}
      </text>
    </svg>
  );
}

/**
 * Faceted blue Diamond SVG icon matching the screenshot top-left pill.
 */
function DiamondIconSvg({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="drop-shadow-[0_2px_4px_rgba(12,74,110,0.55)]">
      <polygon points="15,12 49,12 60,26 32,57 4,26" fill="#0284c7" stroke="#0c4a6e" strokeWidth="2.6" strokeLinejoin="round" />
      <polygon points="15,12 49,12 41,26 23,26" fill="#bae6fd" />
      <polygon points="15,12 23,26 4,26" fill="#e0f2fe" />
      <polygon points="49,12 60,26 41,26" fill="#7dd3fc" />
      <polygon points="4,26 23,26 32,57" fill="#0ea5e9" />
      <polygon points="23,26 41,26 32,57" fill="#38bdf8" />
      <polygon points="41,26 60,26 32,57" fill="#0369a1" />
      <polygon points="19,15 32,15 28,22 17,22" fill="#ffffff" fillOpacity="0.78" />
    </svg>
  );
}

/**
 * Golden Cartoon Treasure Chest SVG above the Goal milestones.
 */
function TreasureChestSvg({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 44" className="drop-shadow-[0_2px_3px_rgba(69,26,3,0.45)]">
      {/* Lid */}
      <path d="M 6 19 C 6 9, 42 9, 42 19 Z" fill="#b45309" stroke="#451a03" strokeWidth="2.4" />
      <path d="M 10 17 C 12 12, 36 12, 38 17" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
      {/* Base */}
      <rect x="6" y="18" width="36" height="21" rx="4" fill="#92400e" stroke="#451a03" strokeWidth="2.4" />
      {/* Gold straps */}
      <rect x="11" y="11" width="5" height="28" fill="#facc15" stroke="#713f12" strokeWidth="1.2" />
      <rect x="32" y="11" width="5" height="28" fill="#facc15" stroke="#713f12" strokeWidth="1.2" />
      {/* Center gold lock */}
      <rect x="19" y="16" width="10" height="11" rx="2.5" fill="#fde047" stroke="#713f12" strokeWidth="1.8" />
      <circle cx="24" cy="21.5" r="2" fill="#451a03" />
    </svg>
  );
}

/**
 * Bright green Checkmark SVG above the completed milestone cube.
 */
function CheckmarkSvg({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className="drop-shadow-[0_2px_2px_rgba(15,23,42,0.5)]">
      <path
        d="M 6 19 L 15 28 L 31 9"
        fill="none"
        stroke="#052e16"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 6 19 L 15 28 L 31 9"
        fill="none"
        stroke="#4ade80"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Glossy Purple Speaker Audio Toggle Button SVG matching screenshot.
 */
function SpeakerButtonSvg({ muted }) {
  return (
    <svg width="52" height="52" viewBox="0 0 64 64" className="drop-shadow-[0_4px_6px_rgba(88,28,135,0.45)]">
      <defs>
        <radialGradient id="spk_bg" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#e879f9" />
          <stop offset="48%" stopColor="#c026d3" />
          <stop offset="100%" stopColor="#7e22ce" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="34" r="27" fill="#581c87" />
      <circle cx="32" cy="31" r="27" fill="url(#spk_bg)" stroke="#f5d0fe" strokeOpacity="0.6" strokeWidth="2.5" />
      <ellipse cx="26" cy="17" rx="12" ry="5.5" fill="#ffffff" fillOpacity="0.34" transform="rotate(-18 26 17)" />
      {/* White speaker cone */}
      <path
        d="M 16 25 H 24 L 34 17 V 45 L 24 37 H 16 Z"
        fill="#ffffff"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {muted ? (
        <g stroke="#fde047" strokeWidth="4.2" strokeLinecap="round">
          <line x1="40" y1="24" x2="50" y2="38" />
          <line x1="50" y1="24" x2="40" y2="38" />
        </g>
      ) : (
        <g fill="none" stroke="#ffffff" strokeWidth="3.6" strokeLinecap="round">
          <path d="M 40 24 Q 45 31 40 38" />
          <path d="M 45 19 Q 53 31 45 43" />
        </g>
      )}
    </svg>
  );
}

/**
 * Tilted Cartoon Horseshoe Magnet SVG matching screenshot.
 */
function MagnetIconSvg() {
  return (
    <svg width="56" height="56" viewBox="0 0 72 72" className="drop-shadow-[0_4px_6px_rgba(15,23,42,0.42)]">
      <g transform="rotate(-18 36 36)">
        {/* Left red prong */}
        <path
          d="M 15 16 L 15 41 C 15 54, 25 62, 36 62 L 36 47 C 31 47, 29 44, 29 40 L 29 16 Z"
          fill="#ef4444"
          stroke="#450a0a"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Right sky-blue prong */}
        <path
          d="M 57 16 L 57 41 C 57 54, 47 62, 36 62 L 36 47 C 41 47, 43 44, 43 40 L 43 16 Z"
          fill="#38bdf8"
          stroke="#0c4a6e"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Metallic silver tips */}
        <rect x="15" y="11" width="14" height="10" rx="2.5" fill="#e2e8f0" stroke="#334155" strokeWidth="2.5" />
        <rect x="43" y="11" width="14" height="10" rx="2.5" fill="#e2e8f0" stroke="#334155" strokeWidth="2.5" />
        {/* Gloss highlight */}
        <path d="M 20 26 L 20 39" stroke="#fca5a5" strokeWidth="3" strokeLinecap="round" />
        <path d="M 52 26 L 52 39" stroke="#bae6fd" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * Glossy Purple Star Bomb SVG matching screenshot.
 */
function BombIconSvg() {
  return (
    <svg width="56" height="56" viewBox="0 0 72 72" className="drop-shadow-[0_4px_6px_rgba(15,23,42,0.44)]">
      <defs>
        <radialGradient id="bomb_body" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="42%" stopColor="#9333ea" />
          <stop offset="100%" stopColor="#4c1d95" />
        </radialGradient>
      </defs>
      {/* Fuse */}
      <path d="M 25 19 C 19 11, 24 6, 30 8" fill="none" stroke="#d97706" strokeWidth="4" strokeLinecap="round" />
      {/* Fuse spark */}
      <circle cx="31" cy="8" r="4.5" fill="#fde047" />
      <circle cx="31" cy="8" r="2.2" fill="#ffffff" />
      {/* Cap */}
      <rect
        x="18"
        y="17"
        width="15"
        height="9"
        rx="3"
        transform="rotate(-28 25 21)"
        fill="#78350f"
        stroke="#270e04"
        strokeWidth="2.2"
      />
      {/* Round purple bomb sphere */}
      <circle cx="37" cy="41" r="24" fill="url(#bomb_body)" stroke="#2e1065" strokeWidth="2.8" />
      {/* Glossy rim highlight */}
      <ellipse cx="29" cy="29" rx="7" ry="4" fill="#ffffff" fillOpacity="0.34" transform="rotate(-32 29 29)" />
      {/* Golden star emblem */}
      <polygon
        points="40,26 43.8,35 53.5,36 46.2,42.5 48.2,52 40,47 31.8,52 33.8,42.5 26.5,36 36.2,35"
        fill="#fde047"
        stroke="#b45309"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function HUD({ onActivateMagnet }) {
  const score = useGameStore((s) => s.score);
  const bestScore = useGameStore((s) => s.bestScore);
  const diamonds = useGameStore((s) => s.diamonds);
  const highestCube = useGameStore((s) => s.highestCube);
  const prevMilestone = useGameStore((s) => s.prevMilestone);
  const goalCube = useGameStore((s) => s.goalCube);
  const goalProgress = useGameStore((s) => s.goalProgress);
  const magnetCount = useGameStore((s) => s.magnetCount);
  const bombCount = useGameStore((s) => s.bombCount);
  const bombMode = useGameStore((s) => s.bombMode);
  const muted = useGameStore((s) => s.muted);
  const gameOver = useGameStore((s) => s.gameOver);
  const toast = useGameStore((s) => s.toast);
  const goalBanner = useGameStore((s) => s.goalBanner);

  const toggleBombMode = useGameStore((s) => s.toggleBombMode);
  const cancelBombMode = useGameStore((s) => s.cancelBombMode);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const resetGame = useGameStore((s) => s.resetGame);
  const clearToast = useGameStore((s) => s.clearToast);
  const clearGoalBanner = useGameStore((s) => s.clearGoalBanner);

  // Brief diamond pill pop feedback when diamonds increase
  const [diamondBump, setDiamondBump] = useState(false);
  useEffect(() => {
    if (diamonds === 0) return;
    setDiamondBump(true);
    const id = setTimeout(() => setDiamondBump(false), 260);
    return () => clearTimeout(id);
  }, [diamonds]);

  // Auto-dismiss toast notifications
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => clearToast(toast.id), 2100);
    return () => clearTimeout(id);
  }, [toast, clearToast]);

  // Auto-dismiss goal celebration banner
  useEffect(() => {
    if (!goalBanner) return;
    const id = setTimeout(() => clearGoalBanner(goalBanner.id), 2350);
    return () => clearTimeout(id);
  }, [goalBanner, clearGoalBanner]);

  const progressPct = Math.max(12, Math.min(96, Math.round(goalProgress * 100)));

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between z-20">
      {/* TOP BAR: Diamond Counter (left), Goal Progress Bar (center), Score (right) */}
      <div className="w-full px-3 pt-2.5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          {/* Top-Left Diamond Pill */}
          <div
            className={`relative flex items-center pl-7 pr-4 py-1 rounded-full bg-slate-900/72 border-2 border-white/25 shadow-lg ${
              diamondBump ? 'animate-pop-bump' : ''
            }`}
          >
            <div className="absolute -left-2.5 -top-1">
              <DiamondIconSvg size={38} />
            </div>
            <span className="text-white font-black text-lg tracking-tight tabular-nums game-outline-sm">
              {diamonds}
            </span>
          </div>

          {/* Top-Right Compact Score Pill */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/62 border border-white/20 shadow-md">
            <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="text-white font-extrabold text-sm tabular-nums game-outline-sm">
              {score.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Top-Center Goal Progress Bar (matching screenshot layout) */}
        <div className="w-full flex flex-col items-center mt-0.5">
          <div className="relative w-[84%] max-w-[336px] pt-7 pb-1">
            {/* Progress Track */}
            <div className="relative h-4 w-full rounded-full bg-slate-800/75 border-[2.5px] border-white shadow-md overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-lime-500 via-lime-400 to-green-300 transition-all duration-300 ease-out"
                style={{ width: `${progressPct * 0.55 + 10}%` }}
              />
            </div>

            {/* Left Completed Milestone Cube + Green Checkmark */}
            <div className="absolute left-[6%] top-0 flex flex-col items-center -translate-x-1/2">
              <CheckmarkSvg size={22} />
              <div className="-mt-0.5">
                <MiniCubeSvg value={prevMilestone} size={26} />
              </div>
            </div>

            {/* Center Current Goal Cube + Golden Treasure Chest + Glow */}
            <div className="absolute left-1/2 -top-1.5 flex flex-col items-center -translate-x-1/2">
              <div className="animate-float-slow">
                <TreasureChestSvg size={28} />
              </div>
              <div className="relative -mt-1">
                <div className="absolute inset-0 rounded-full bg-white/75 blur-md scale-125" />
                <div className="relative">
                  <MiniCubeSvg value={goalCube} size={36} glowing />
                </div>
              </div>
              <span className="mt-0.5 text-white font-black text-sm tracking-wide game-outline">
                Goal
              </span>
            </div>

            {/* Right Upcoming Mystery Cube + Smaller Chest */}
            <div className="absolute right-[6%] top-0.5 flex flex-col items-center translate-x-1/2">
              <TreasureChestSvg size={20} />
              <div className="-mt-0.5">
                <MiniCubeSvg value={goalCube * 2} mystery size={25} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LEFT SIDE FLOATING CONTROLS: Audio Mute, Magnet, Bomb */}
      <div className="absolute left-1.5 top-[19%] flex flex-col items-center gap-3 pointer-events-auto">
        {/* Audio Mute / Unmute */}
        <button
          type="button"
          onClick={() => {
            unlockAudio();
            toggleMute();
          }}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          title={muted ? 'Unmute Audio' : 'Mute Audio'}
          className="group transition-transform active:scale-90 hover:scale-105 focus:outline-none cursor-pointer"
        >
          <SpeakerButtonSvg muted={muted} />
        </button>

        {/* Magnet Power-Up */}
        <button
          type="button"
          onClick={onActivateMagnet}
          aria-label="Magnet power-up"
          title="Magnet: Automatically pull & merge a matching pair"
          className={`relative flex flex-col items-center transition-transform active:scale-90 hover:scale-105 focus:outline-none cursor-pointer ${
            magnetCount <= 0 ? 'opacity-65' : ''
          }`}
        >
          <div className="relative">
            <MagnetIconSvg />
            <span className="absolute -top-0.5 -right-1 min-w-[22px] h-[22px] px-1 flex items-center justify-center rounded-full bg-white text-slate-900 font-black text-xs border-2 border-slate-800 shadow">
              {magnetCount}
            </span>
          </div>
          <span className="-mt-1.5 text-white font-black text-[15px] tracking-tight game-outline">
            Magnet
          </span>
        </button>

        {/* Bomb Power-Up */}
        <button
          type="button"
          onClick={() => {
            unlockAudio();
            toggleBombMode();
          }}
          aria-label="Bomb power-up"
          title="Bomb: Tap any cube on the board to destroy it"
          className={`relative flex flex-col items-center transition-transform active:scale-90 hover:scale-105 focus:outline-none cursor-pointer ${
            bombMode ? 'animate-bomb-pulse' : bombCount <= 0 ? 'opacity-65' : ''
          }`}
        >
          <div className="relative">
            <BombIconSvg />
            <span className="absolute -top-0.5 -right-1 min-w-[22px] h-[22px] px-1 flex items-center justify-center rounded-full bg-white text-slate-900 font-black text-xs border-2 border-slate-800 shadow">
              {bombCount}
            </span>
          </div>
          <span className="-mt-1.5 text-white font-black text-[15px] tracking-tight game-outline">
            Bomb
          </span>
        </button>
      </div>

      {/* BOMB MODE ACTIVE BANNER */}
      {bombMode && !gameOver && (
        <div className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2.5 px-4 py-2 rounded-full bg-purple-950/90 border-2 border-amber-300 shadow-xl">
          <span className="text-amber-200 font-extrabold text-sm whitespace-nowrap">
            Tap any cube to blast it!
          </span>
          <button
            type="button"
            onClick={cancelBombMode}
            className="w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer"
            aria-label="Cancel bomb mode"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* GOAL REACHED CELEBRATION BANNER */}
      {goalBanner && !gameOver && (
        <div
          key={goalBanner.id}
          className="animate-goal-banner absolute top-[21%] left-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 border-2 border-white shadow-2xl whitespace-nowrap"
        >
          <Sparkles className="w-5 h-5 text-white" />
          <span className="text-white font-black text-base game-outline-sm">
            GOAL {goalBanner.value}! +{goalBanner.bonus} 💎 +1 Power-ups
          </span>
        </div>
      )}

      {/* SUBTLE FEEDBACK TOAST */}
      {toast && !gameOver && (
        <div
          key={toast.id}
          className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full bg-slate-900/85 border border-white/25 text-white font-bold text-xs shadow-lg whitespace-nowrap"
        >
          {toast.text}
        </div>
      )}

      {/* GAME OVER MODAL */}
      {gameOver && (
        <div className="pointer-events-auto absolute inset-0 z-40 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-5">
          <div className="w-full max-w-[330px] rounded-3xl bg-gradient-to-b from-amber-50 to-orange-100 border-4 border-amber-400 shadow-2xl p-6 flex flex-col items-center text-center">
            <h2 className="text-3xl font-black text-amber-500 game-outline tracking-tight">
              GAME OVER
            </h2>
            <p className="mt-1 text-amber-900/75 font-bold text-sm">
              Cubes crossed the yellow danger line!
            </p>

            {/* Highest Cube Showcase */}
            <div className="mt-4 flex flex-col items-center">
              <MiniCubeSvg value={highestCube} size={62} glowing />
              <span className="mt-1 text-xs font-extrabold uppercase tracking-wider text-amber-800/80">
                Highest Cube
              </span>
            </div>

            {/* Score & Diamonds Stats Grid */}
            <div className="mt-4 w-full grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/85 border border-amber-200 py-2 px-1 flex flex-col items-center shadow-sm">
                <span className="text-[11px] font-bold text-amber-800/70 uppercase">Score</span>
                <span className="text-base font-black text-slate-800 tabular-nums">
                  {score.toLocaleString()}
                </span>
              </div>
              <div className="rounded-2xl bg-white/85 border border-amber-200 py-2 px-1 flex flex-col items-center shadow-sm">
                <span className="text-[11px] font-bold text-amber-800/70 uppercase">Best</span>
                <span className="text-base font-black text-amber-600 tabular-nums">
                  {bestScore.toLocaleString()}
                </span>
              </div>
              <div className="rounded-2xl bg-white/85 border border-amber-200 py-2 px-1 flex flex-col items-center shadow-sm">
                <span className="text-[11px] font-bold text-sky-700/80 uppercase">Gems</span>
                <span className="text-base font-black text-sky-600 tabular-nums">
                  {diamonds}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                unlockAudio();
                resetGame();
              }}
              className="mt-5 w-full py-3.5 px-6 rounded-2xl bg-gradient-to-b from-lime-400 to-green-600 hover:from-lime-300 hover:to-green-500 active:scale-95 border-b-4 border-green-800 text-white font-black text-lg tracking-wide shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <RotateCcw className="w-5 h-5 stroke-[2.8]" />
              <span className="game-outline-sm">Play Again</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
