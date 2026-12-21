import React, { useRef } from 'react';
import BeachBackdrop from './components/BeachBackdrop';
import GameStage from './components/GameStage';
import HUD from './components/HUD';

export default function App() {
  const stageRef = useRef(null);

  const handleActivateMagnet = () => {
    stageRef.current?.activateMagnet();
  };

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden flex items-center justify-center bg-gradient-to-b from-sky-300 via-cyan-200 to-amber-200">
      {/* Ambient full-bleed beach shimmer for wide desktop viewports */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 50% 15%, rgba(186,230,253,0.9), transparent 55%), linear-gradient(180deg, #38bdf8 0%, #67e8f9 24%, #fde68a 38%, #fcd34d 100%)',
        }}
      />

      {/* Responsive exact 9:16 2.5D Playfield Stage (guarantees pixel-perfect SVG tray <-> Canvas alignment on every screen) */}
      <div
        style={{
          width: 'min(100vw, calc(100dvh * 9 / 16))',
          height: 'min(100dvh, calc(100vw * 16 / 9))',
        }}
        className="relative overflow-hidden sm:rounded-[28px] sm:shadow-[0_24px_70px_rgba(12,74,110,0.42)] sm:ring-4 sm:ring-white/40 bg-amber-200"
      >
        {/* Layer 1: Crisp Vector Tropical Beach & 2.5D Wooden Game Tray */}
        <BeachBackdrop />

        {/* Layer 2: 60 FPS Retina Canvas (Y-sorted 2.5D Cube Sprites, Aiming Rail, Shadows & VFX) */}
        <GameStage ref={stageRef} />

        {/* Layer 3: Non-blocking Casual SVG HUD & Modals */}
        <HUD onActivateMagnet={handleActivateMagnet} />
      </div>
    </main>
  );
}
