import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import {
  Physics25DWorld,
  STAGE_W,
  STAGE_H,
  PHYS_W,
  CUBE_SIZE,
  LAUNCH_Y,
  projectToScreen,
  stageXToLaunchPhysX,
  pickNextLaunchValue,
} from '../engine/physics25d';
import {
  preloadSprites,
  getCubeSprite,
  getParticleSprite,
  getCubeBaseColor,
} from '../utils/svgSprites';
import {
  unlockAudio,
  playMergeSound,
  playShootSound,
  playBumpSound,
  playMagnetSound,
  playBombSound,
  playGoalSound,
  playGameOverSound,
} from '../utils/sound';
import { useGameStore } from '../store/useGameStore';

const RELOAD_COOLDOWN_MS = 450;

// Helper to convert pointer clientX/clientY into exact 450x800 logical stage coordinates
function pointerToStage(clientX, clientY, rect) {
  const scaleX = STAGE_W / Math.max(1, rect.width);
  const scaleY = STAGE_H / Math.max(1, rect.height);
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

/**
 * 60 FPS Retina/HiDPI 2.5D Canvas Renderer + Pointer Input Controller.
 */
const GameStage = forwardRef(function GameStage(_props, ref) {
  const canvasRef = useRef(null);
  const worldRef = useRef(null);

  const sessionId = useGameStore((s) => s.sessionId);
  const bombMode = useGameStore((s) => s.bombMode);
  const gameOver = useGameStore((s) => s.gameOver);

  // Mutable animation & input state kept off React render cycle for rock-solid 60 FPS
  const stateRef = useRef({
    aimPhysX: PHYS_W / 2,
    isDragging: false,
    activePointerId: null,
    readyValue: 16,
    reloadRemainingMs: 0,
    readyPopScale: 1,
    particles: [],
    floatingTexts: [],
    shockwaves: [],
    shakeTime: 0,
    shakeIntensity: 0,
    spritesReady: false,
    hoverStagePos: null,
  });

  // Expose imperative power-up triggers to HUD via parent ref
  useImperativeHandle(ref, () => ({
    activateMagnet() {
      unlockAudio();
      const world = worldRef.current;
      if (!world) return;
      const store = useGameStore.getState();
      if (store.gameOver) return;
      if (store.magnetCount <= 0) {
        store.showToast('Reach next Goal for +1 Magnet!');
        return;
      }

      const res = world.triggerMagnetMerge();
      if (!res.ok) {
        if (res.reason === 'no-pair') {
          store.showToast('No matching cubes to magnetize yet!');
        }
        return;
      }

      store.consumeMagnet();
      playMagnetSound(store.muted);
    },
  }));

  useEffect(() => {
    preloadSprites().then(() => {
      stateRef.current.spritesReady = true;
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const st = stateRef.current;
    st.aimPhysX = PHYS_W / 2;
    st.isDragging = false;
    st.activePointerId = null;
    st.readyValue = 16; // Matches starter board so player's very first shot can score a merge!
    st.reloadRemainingMs = 0;
    st.readyPopScale = 1;
    st.particles = [];
    st.floatingTexts = [];
    st.shockwaves = [];
    st.shakeTime = 0;
    st.shakeIntensity = 0;

    // Helper: spawn diamond + star SVG particles with Fake-Z parabolic arcs
    const spawnMergeVfx = ({ x, y, value, combo, isMagnet }) => {
      const proj = projectToScreen(x, y, 10);
      const count = value >= 128 ? 18 : 12;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = 1.6 + Math.random() * 3.4;
        st.particles.push({
          kind: i % 3 === 0 ? 'star' : 'diamond',
          x: proj.screenX + (Math.random() - 0.5) * 14,
          y: proj.groundY + (Math.random() - 0.5) * 10,
          z: 10 + Math.random() * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.72,
          vz: 4.5 + Math.random() * 5.2,
          size: (i % 3 === 0 ? 18 : 22) * proj.scale * (0.8 + Math.random() * 0.5),
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.24,
          alpha: 1,
          life: 0,
          maxLife: 560 + Math.random() * 280,
        });
      }

      // Expanding ring shockwave
      st.shockwaves.push({
        x: proj.screenX,
        y: proj.groundY,
        radius: 14 * proj.scale,
        maxRadius: (value >= 128 ? 92 : 64) * proj.scale,
        color: isMagnet ? '#38bdf8' : getCubeBaseColor(value),
        life: 0,
        maxLife: 340,
      });

      // Floating "+10" diamond popup (plus combo callout on chains)
      st.floatingTexts.push({
        text: '+10',
        subtext: combo >= 2 ? `${combo}x COMBO!` : null,
        x: proj.screenX,
        y: proj.renderY - 26 * proj.scale,
        color: '#fef08a',
        life: 0,
        maxLife: 880,
      });

      // Subtle screen shake on high-value merges (128+)
      if (value >= 128 || isMagnet) {
        st.shakeTime = value >= 512 ? 220 : 140;
        st.shakeIntensity = value >= 512 ? 3.5 : 2.2;
      }
    };

    const spawnBombVfx = ({ x, y, value }) => {
      const proj = projectToScreen(x, y, 8);
      for (let i = 0; i < 22; i++) {
        const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.35;
        const speed = 2.2 + Math.random() * 4.6;
        st.particles.push({
          kind: i % 2 === 0 ? 'flame' : 'star',
          x: proj.screenX,
          y: proj.groundY,
          z: 8 + Math.random() * 12,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.78,
          vz: 4.0 + Math.random() * 6.0,
          size: (i % 2 === 0 ? 28 : 20) * proj.scale * (0.75 + Math.random() * 0.6),
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.32,
          alpha: 1,
          life: 0,
          maxLife: 480 + Math.random() * 260,
        });
      }

      st.shockwaves.push({
        x: proj.screenX,
        y: proj.groundY,
        radius: 16 * proj.scale,
        maxRadius: 115 * proj.scale,
        color: '#fb923c',
        life: 0,
        maxLife: 380,
      });

      st.floatingTexts.push({
        text: 'BOOM!',
        subtext: `-${value}`,
        x: proj.screenX,
        y: proj.renderY - 22 * proj.scale,
        color: '#fde047',
        life: 0,
        maxLife: 760,
      });

      st.shakeTime = 240;
      st.shakeIntensity = 4.5;
    };

    const world = new Physics25DWorld({
      onMerge: ({ x, y, value, combo, isMagnet }) => {
        const store = useGameStore.getState();
        const prevGoal = store.goalCube;
        store.recordMerge(value, combo);
        const afterGoal = useGameStore.getState().goalCube;

        playMergeSound(combo, value, store.muted);
        if (afterGoal > prevGoal) {
          playGoalSound(store.muted);
        }
        spawnMergeVfx({ x, y, value, combo, isMagnet });
      },
      onBump: (impactSpeed) => {
        playBumpSound(impactSpeed, useGameStore.getState().muted);
      },
      onBombExplode: ({ x, y, value }) => {
        playBombSound(useGameStore.getState().muted);
        spawnBombVfx({ x, y, value });
      },
      onDangerProgress: (progress) => {
        useGameStore.getState().setDangerLevel(progress);
      },
      onGameOver: () => {
        const store = useGameStore.getState();
        store.triggerGameOver();
        playGameOverSound(store.muted);
      },
    });

    worldRef.current = world;

    // Retina / HiDPI crisp canvas scaling
    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const targetW = Math.round(STAGE_W * dpr);
      const targetH = Math.round(STAGE_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Draw semi-transparent glowing white aiming rail straight up the perspective board
    const drawAimingRail = (aimPx, isActive) => {
      const halfW = CUBE_SIZE * 0.44;
      const topL = projectToScreen(aimPx - halfW, 2);
      const topR = projectToScreen(aimPx + halfW, 2);
      const botL = projectToScreen(aimPx - halfW, LAUNCH_Y + 6);
      const botR = projectToScreen(aimPx + halfW, LAUNCH_Y + 6);

      ctx.save();
      const grad = ctx.createLinearGradient(0, botL.groundY, 0, topL.groundY);
      grad.addColorStop(0, isActive ? 'rgba(255, 255, 255, 0.56)' : 'rgba(255, 255, 255, 0.34)');
      grad.addColorStop(0.55, isActive ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.18)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.04)');

      ctx.beginPath();
      ctx.moveTo(topL.screenX, topL.groundY);
      ctx.lineTo(topR.screenX, topR.groundY);
      ctx.lineTo(botR.screenX, botR.groundY);
      ctx.lineTo(botL.screenX, botL.groundY);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle center dashed aiming guide while dragging
      if (isActive) {
        const topMid = projectToScreen(aimPx, 10);
        const botMid = projectToScreen(aimPx, LAUNCH_Y - 22);
        ctx.beginPath();
        ctx.setLineDash([8, 8]);
        ctx.moveTo(botMid.screenX, botMid.groundY);
        ctx.lineTo(topMid.screenX, topMid.groundY);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    };

    // Draw a single 2.5D cube (grounded shadow + elevated 1:1 square sprite where height === width)
    const drawCube25D = (px, py, z, angle, value, extraScale = 1, highlightBomb = false, dangerGlow = 0) => {
      const proj = projectToScreen(px, py, z);
      // Visible cube body occupies 144/160 (0.9) of the square SVG viewBox, so drawSize = CUBE_SIZE / 0.9
      const cubeW = CUBE_SIZE * proj.renderScale * extraScale * (160 / 144);
      const cubeH = cubeW; // Exact 1:1 cube height === width

      // 1. Grounded shadow at physicsY (shrinks & fades as Z height increases)
      const shadowSprite = getParticleSprite('shadow');
      const shadowShrink = 1 / (1 + z * 0.012);
      const shadowAlpha = Math.max(0.16, 0.60 - z * 0.008);
      const shadowW = CUBE_SIZE * proj.scale * extraScale * 1.18 * shadowShrink;
      const shadowH = shadowW * 0.80;

      ctx.save();
      ctx.translate(proj.screenX + 3 * proj.scale, proj.groundY + 7 * proj.scale);
      ctx.rotate(angle * 0.55);
      ctx.globalAlpha = shadowAlpha;
      if (shadowSprite) {
        ctx.drawImage(shadowSprite, -shadowW / 2, -shadowH / 2, shadowW, shadowH);
      } else {
        ctx.fillStyle = 'rgba(69, 26, 3, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 0, shadowW * 0.42, shadowH * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2. Elevated 2.5D Cube Sprite (exact 1:1 square)
      const sprite = getCubeSprite(value);
      ctx.save();
      ctx.translate(proj.screenX, proj.renderY - cubeH * 0.04);
      ctx.rotate(angle);

      if (highlightBomb) {
        ctx.shadowColor = 'rgba(250, 204, 21, 0.95)';
        ctx.shadowBlur = 16;
      } else if (dangerGlow > 0.1) {
        ctx.shadowColor = `rgba(239, 68, 68, ${0.4 + dangerGlow * 0.55})`;
        ctx.shadowBlur = 14;
      }

      ctx.drawImage(sprite, -cubeW / 2, -cubeH / 2, cubeW, cubeH);

      // Target reticle overlay when hovered/targeted in Bomb Mode
      if (highlightBomb) {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, -cubeH * 0.04, cubeW * 0.34, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    // Draw glowing energy tether between magnet-pulled cubes
    const drawMagnetPullArcs = (nowMs) => {
      for (const pull of world.magnetPulls) {
        const pA = projectToScreen(pull.bodyA.position.x, pull.bodyA.position.y, pull.bodyA.cubeData?.z || 0);
        const pB = projectToScreen(pull.bodyB.position.x, pull.bodyB.position.y, pull.bodyB.cubeData?.z || 0);
        const midX = (pA.screenX + pB.screenX) * 0.5 + Math.sin(nowMs * 0.03) * 14;
        const midY = (pA.renderY + pB.renderY) * 0.5 - 18 + Math.cos(nowMs * 0.03) * 8;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pA.screenX, pA.renderY);
        ctx.quadraticCurveTo(midX, midY, pB.screenX, pB.renderY);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
    };

    // Main 60 FPS requestAnimationFrame loop
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now) => {
      const dtMs = Math.min(50, Math.max(0, now - lastTs));
      lastTs = now;
      const frameScale = dtMs / (1000 / 60);

      // Step physics
      world.step(dtMs);

      // Reload cooldown timer for ready-to-shoot cube
      if (st.reloadRemainingMs > 0) {
        st.reloadRemainingMs = Math.max(0, st.reloadRemainingMs - dtMs);
        if (st.reloadRemainingMs === 0) {
          st.readyPopScale = 0.25; // Elastic pop-in when next cube spawns
        }
      } else if (st.readyPopScale < 1) {
        st.readyPopScale = Math.min(1, st.readyPopScale + 0.14 * frameScale);
      }

      // Screen shake decay
      let shakeX = 0;
      let shakeY = 0;
      if (st.shakeTime > 0) {
        st.shakeTime = Math.max(0, st.shakeTime - dtMs);
        const mag = st.shakeIntensity * (st.shakeTime / 200);
        shakeX = (Math.random() - 0.5) * 2 * mag;
        shakeY = (Math.random() - 0.5) * 2 * mag;
      }

      // Clear frame
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);
      ctx.save();
      ctx.translate(shakeX, shakeY);

      const storeState = useGameStore.getState();
      const showReadyCube = !storeState.gameOver && !storeState.bombMode && st.reloadRemainingMs <= 0;

      // 1. Aiming rail (drawn on the wooden board under the cubes)
      if (!storeState.gameOver && !storeState.bombMode) {
        drawAimingRail(st.aimPhysX, st.isDragging);
      }

      // 2. Shockwave rings on the wooden surface
      for (let i = st.shockwaves.length - 1; i >= 0; i--) {
        const sw = st.shockwaves[i];
        sw.life += dtMs;
        const p = sw.life / sw.maxLife;
        if (p >= 1) {
          st.shockwaves.splice(i, 1);
          continue;
        }
        const r = sw.radius + (sw.maxRadius - sw.radius) * (1 - Math.pow(1 - p, 2));
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(sw.x, sw.y, r, r * 0.72, 0, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = (1 - p) * 0.75;
        ctx.lineWidth = Math.max(1.5, 6 * (1 - p));
        ctx.stroke();
        ctx.restore();
      }

      // 3. Collect all cubes + ready preview cube and sort via Painter's Algorithm (back-to-front by physicsY, then z)
      const renderItems = world.getCubeBodies().map((body) => {
        const d = body.cubeData;
        const wobble = d.wobbleAmp ? Math.sin(d.wobblePhase) * d.wobbleAmp : 0;
        const pop = 1 + (d.scalePop || 0);
        return {
          px: body.position.x,
          py: body.position.y,
          z: d.z || 0,
          angle: body.angle + wobble,
          value: d.value,
          extraScale: pop,
          isPreview: false,
          dangerGlow: Math.min(1, (d.dangerMs || 0) / 2000),
        };
      });

      if (showReadyCube) {
        // Gentle breathing elastic ease on newly reloaded preview cube
        const popEase =
          st.readyPopScale < 1
            ? 0.5 + 0.5 * Math.sin(st.readyPopScale * Math.PI * 0.72) * 1.15
            : 1;
        renderItems.push({
          px: st.aimPhysX,
          py: LAUNCH_Y,
          z: st.isDragging ? 3 : 0,
          angle: 0,
          value: st.readyValue,
          extraScale: Math.min(1.12, popEase),
          isPreview: true,
          dangerGlow: 0,
        });
      }

      // Painter's Algorithm Y-Sorting (back-to-front by physicsY, then lower-to-higher Z)
      renderItems.sort((a, b) => {
        if (Math.abs(a.py - b.py) > 2) return a.py - b.py;
        return a.z - b.z;
      });

      // Check Bomb Mode hover target
      let bombHoverIdx = -1;
      if (storeState.bombMode && st.hoverStagePos) {
        for (let i = renderItems.length - 1; i >= 0; i--) {
          const item = renderItems[i];
          if (item.isPreview) continue;
          const proj = projectToScreen(item.px, item.py, item.z);
          const half = CUBE_SIZE * proj.renderScale * 0.56 + 8;
          if (
            Math.abs(st.hoverStagePos.x - proj.screenX) <= half &&
            Math.abs(st.hoverStagePos.y - proj.renderY) <= half
          ) {
            bombHoverIdx = i;
            break;
          }
        }
      }

      // Draw Y-sorted cubes
      const pulse = storeState.bombMode ? 1 + Math.sin(now * 0.01) * 0.035 : 1;
      for (let i = 0; i < renderItems.length; i++) {
        const item = renderItems[i];
        const isBombTarget = storeState.bombMode && !item.isPreview && i === bombHoverIdx;
        drawCube25D(
          item.px,
          item.py,
          item.z,
          item.angle,
          item.value,
          item.extraScale * (storeState.bombMode && !item.isPreview ? pulse : 1),
          isBombTarget || (storeState.bombMode && !item.isPreview && !st.hoverStagePos),
          item.dangerGlow
        );
      }

      // 4. Active magnet tether VFX
      if (world.magnetPulls.length > 0) {
        drawMagnetPullArcs(now);
      }

      // 5. Diamond / Star / Flame SVG Particles with Fake-Z arcs
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.life += dtMs;
        if (p.life >= p.maxLife) {
          st.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * frameScale;
        p.y += p.vy * frameScale;
        p.vx *= Math.pow(0.96, frameScale);
        p.vy *= Math.pow(0.96, frameScale);
        p.z += p.vz * frameScale;
        p.vz -= 0.34 * frameScale;
        if (p.z < 0) {
          p.z = 0;
          p.vz *= -0.35;
        }
        p.rotation += p.vRot * frameScale;
        const progress = p.life / p.maxLife;
        p.alpha = progress < 0.65 ? 1 : 1 - (progress - 0.65) / 0.35;

        const img = getParticleSprite(p.kind);
        const drawY = p.y - p.z * 1.15;
        const drawSize = p.size * (1 - progress * 0.25);

        ctx.save();
        ctx.translate(p.x, drawY);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = Math.max(0, p.alpha);
        if (img) {
          ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        } else {
          ctx.fillStyle = p.kind === 'diamond' ? '#38bdf8' : '#facc15';
          ctx.beginPath();
          ctx.arc(0, 0, drawSize * 0.36, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6. Floating "+10" & Combo Text Popups
      for (let i = st.floatingTexts.length - 1; i >= 0; i--) {
        const ft = st.floatingTexts[i];
        ft.life += dtMs;
        const p = ft.life / ft.maxLife;
        if (p >= 1) {
          st.floatingTexts.splice(i, 1);
          continue;
        }

        const rise = p * 54;
        const scale = p < 0.16 ? 0.65 + (p / 0.16) * 0.5 : 1.15 - p * 0.18;
        const alpha = p < 0.68 ? 1 : 1 - (p - 0.68) / 0.32;

        ctx.save();
        ctx.translate(ft.x, ft.y - rise);
        ctx.scale(scale, scale);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Crisp dark stroke + bright fill
        ctx.font = '900 26px "Fredoka", "Arial Black", sans-serif';
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeText(ft.text, 0, 0);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, 0, 0);

        if (ft.subtext) {
          ctx.font = '900 16px "Fredoka", "Arial Black", sans-serif';
          ctx.lineWidth = 4;
          ctx.strokeText(ft.subtext, 0, -24);
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(ft.subtext, 0, -24);
        }
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      world.destroy();
      worldRef.current = null;
    };
  }, [sessionId]);

  // Unified pointer handlers (desktop mouse + mobile touch, touch-action: none)
  const handlePointerDown = (e) => {
    unlockAudio();
    const store = useGameStore.getState();
    if (store.gameOver) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pt = pointerToStage(e.clientX, e.clientY, rect);

    // Bomb Mode: tap any cube directly on the board to destroy it
    if (store.bombMode) {
      const world = worldRef.current;
      if (!world) return;
      const hit = world.destroyCubeAtStagePoint(pt.x, pt.y);
      if (hit.ok) {
        store.consumeBomb();
      } else {
        store.showToast('Tap directly on a cube to blast it!');
      }
      return;
    }

    const st = stateRef.current;
    st.isDragging = true;
    st.activePointerId = e.pointerId;
    st.aimPhysX = stageXToLaunchPhysX(pt.x);

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events without pointer capture support
    }
  };

  const handlePointerMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pt = pointerToStage(e.clientX, e.clientY, rect);
    const st = stateRef.current;
    st.hoverStagePos = pt;

    if (!st.isDragging) return;
    if (st.activePointerId !== null && e.pointerId !== st.activePointerId) return;

    st.aimPhysX = stageXToLaunchPhysX(pt.x);
  };

  const handlePointerUp = (e) => {
    const st = stateRef.current;
    if (!st.isDragging) return;
    if (st.activePointerId !== null && e.pointerId !== st.activePointerId) return;

    st.isDragging = false;
    st.activePointerId = null;

    const canvas = canvasRef.current;
    if (canvas) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    const store = useGameStore.getState();
    if (store.gameOver || store.bombMode) return;
    if (st.reloadRemainingMs > 0) return;

    const world = worldRef.current;
    if (!world) return;

    world.launchCube(st.aimPhysX, st.readyValue);
    playShootSound(store.muted);

    st.reloadRemainingMs = RELOAD_COOLDOWN_MS;
    st.readyValue = pickNextLaunchValue(store.highestCube);
  };

  const handlePointerLeave = () => {
    stateRef.current.hoverStagePos = null;
  };

  const handlePointerCancel = () => {
    stateRef.current.isDragging = false;
    stateRef.current.activePointerId = null;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
      style={{ touchAction: 'none' }}
      className={`absolute inset-0 w-full h-full block ${
        gameOver ? 'cursor-default' : bombMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
      }`}
    />
  );
});

export default GameStage;
