import Matter from 'matter-js';

const { Engine, World, Bodies, Body, Events, Query, Composite } = Matter;

// Shared 2.5D stage & physics geometry (synchronized with BeachBackdrop SVG and GameStage Canvas)
export const STAGE_W = 450;
export const STAGE_H = 800;

// Logical rectangular 2D tabletop board in matter-js coordinates (wider, well-proportioned tray)
export const CUBE_SIZE = 68;
export const PHYS_W = 312; // ~4.6 cubes wide across the tray
export const PHYS_H = 492; // ~7.2 cubes deep (balanced, never skinny/elongated)
export const DANGER_Y = 382; // Dashed yellow danger line
export const LAUNCH_Y = 446; // Ready-to-shoot preview cube center Y

// 2.5D Trapezoidal oblique projection parameters — wider and shorter balanced wooden tray
export const PROJ = {
  CENTER_X: 232,
  TOP_Y: 274,
  BOT_Y: 710,
  SCALE_TOP: 0.78,
  SCALE_BOT: 1.04,
};

const SCALE_DIFF = PROJ.SCALE_BOT - PROJ.SCALE_TOP;
const SCALE_AVG = 0.5 * (PROJ.SCALE_TOP + PROJ.SCALE_BOT);
const SCREEN_SPAN_Y = PROJ.BOT_Y - PROJ.TOP_Y;

/**
 * Projects 2D physics coordinates (px, py) and Fake-Z elevation (z) onto the 450x800 2.5D stage.
 * Uses quadratic depth integration so cube visual height matches scale cleanly at every depth.
 */
export function projectToScreen(px, py, z = 0) {
  const t = py / PHYS_H;
  const scale = PROJ.SCALE_TOP + SCALE_DIFF * t;
  const yNorm = (PROJ.SCALE_TOP * t + 0.5 * SCALE_DIFF * t * t) / SCALE_AVG;
  const groundY = PROJ.TOP_Y + SCREEN_SPAN_Y * yNorm;
  const screenX = PROJ.CENTER_X + (px - PHYS_W / 2) * scale;
  const renderY = groundY - z * scale * 0.78;
  const renderScale = scale * (1 + z * 0.004);
  return { screenX, groundY, renderY, scale, renderScale };
}

/**
 * Inverse projection from stage coordinates (sx, sy) back to physics tabletop coordinates (px, py).
 */
export function screenToPhysics(sx, sy) {
  const yNorm = (sy - PROJ.TOP_Y) / SCREEN_SPAN_Y;
  const disc = Math.max(0, PROJ.SCALE_TOP * PROJ.SCALE_TOP + 2 * SCALE_DIFF * yNorm * SCALE_AVG);
  const t = (-PROJ.SCALE_TOP + Math.sqrt(disc)) / SCALE_DIFF;
  const py = t * PHYS_H;
  const scale = Math.max(0.35, PROJ.SCALE_TOP + SCALE_DIFF * t);
  const px = PHYS_W / 2 + (sx - PROJ.CENTER_X) / scale;
  return { px, py, scale };
}

/**
 * Converts a horizontal pointer stage X directly into clamped launch X at LAUNCH_Y.
 */
export function stageXToLaunchPhysX(stageX) {
  const t = LAUNCH_Y / PHYS_H;
  const scale = PROJ.SCALE_TOP + SCALE_DIFF * t;
  const rawPx = PHYS_W / 2 + (stageX - PROJ.CENTER_X) / scale;
  const pad = CUBE_SIZE / 2 + 4;
  return Math.max(pad, Math.min(PHYS_W - pad, rawPx));
}

// Weighted random launch values (2, 4, 8, 16, 32)
export function pickNextLaunchValue(highestCube = 16) {
  const r = Math.random();
  if (highestCube >= 256) {
    if (r < 0.24) return 2;
    if (r < 0.50) return 4;
    if (r < 0.74) return 8;
    if (r < 0.90) return 16;
    return 32;
  }
  if (highestCube >= 64) {
    if (r < 0.30) return 2;
    if (r < 0.58) return 4;
    if (r < 0.80) return 8;
    if (r < 0.94) return 16;
    return 32;
  }
  if (r < 0.34) return 2;
  if (r < 0.64) return 4;
  if (r < 0.85) return 8;
  if (r < 0.96) return 16;
  return 32;
}

// Sub-stepping parameters for crisp, tunnel-free rigid-body collisions
const SUB_STEPS = 2;
const FIXED_FRAME_MS = 1000 / 60;
const FIXED_SUB_DT = FIXED_FRAME_MS / SUB_STEPS; // 8.333ms
const SUB_FRICTION_AIR = 0.019; // Equivalent to ~0.037 per 60Hz frame across 2 sub-steps
const LAUNCH_VY_SUB = -11.4; // Equivalent to -22.8 per 60Hz frame
const MAX_SPEED_SUB = 14.5; // Velocity cap per sub-step prevents tunneling

// Fake-Z anti-gravity hop parameters (calibrated per 60Hz frame)
const MERGE_VZ = 9.5;
const Z_GRAVITY = -0.45;
const DANGER_GRACE_MS = 1200;
const DANGER_LIMIT_MS = 2000;
const COMBO_WINDOW_MS = 1000;

export class Physics25DWorld {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.engine = Engine.create({
      gravity: { x: 0, y: 0 },
      positionIterations: 8,
      velocityIterations: 6,
      constraintIterations: 2,
    });
    // Ensure consistent initial delta so sub-stepped Verlet speeds stay exact from frame 0
    this.engine.timing.lastDelta = FIXED_SUB_DT;

    this.world = this.engine.world;
    this.mergingIds = new Set();
    this.pendingMerges = [];
    this.magnetPulls = [];
    this.accumulator = 0;
    this.elapsedMs = 0;
    this.lastMergeTime = -9999;
    this.comboCount = 0;
    this.gameOverTriggered = false;
    this.dangerProgress = 0;
    this.nextCubeUid = 1;

    this._createWallsAndSensor();
    this._bindCollisions();
    this._spawnStarterCubes();
  }

  _createWallsAndSensor() {
    const wallT = 84;
    const wallOpts = {
      isStatic: true,
      restitution: 0.42,
      friction: 0.06,
      label: 'wall',
    };

    const leftWall = Bodies.rectangle(-wallT / 2, PHYS_H / 2, wallT, PHYS_H + 200, wallOpts);
    const rightWall = Bodies.rectangle(PHYS_W + wallT / 2, PHYS_H / 2, wallT, PHYS_H + 200, wallOpts);
    const backWall = Bodies.rectangle(PHYS_W / 2, -wallT / 2, PHYS_W + wallT * 2, wallT, wallOpts);
    const frontWall = Bodies.rectangle(PHYS_W / 2, PHYS_H + wallT / 2 + 12, PHYS_W + wallT * 2, wallT, wallOpts);

    // Static sensor covering the danger zone behind the dashed yellow line
    this.dangerSensor = Bodies.rectangle(
      PHYS_W / 2,
      (DANGER_Y + PHYS_H) / 2,
      PHYS_W - 6,
      PHYS_H - DANGER_Y,
      {
        isStatic: true,
        isSensor: true,
        label: 'danger-sensor',
      }
    );

    World.add(this.world, [leftWall, rightWall, backWall, frontWall, this.dangerSensor]);
  }

  _bindCollisions() {
    const handlePair = (pair) => {
      const { bodyA, bodyB } = pair;
      if (bodyA.label !== 'cube' || bodyB.label !== 'cube') {
        if (
          (bodyA.label === 'cube' && bodyB.label === 'wall') ||
          (bodyB.label === 'cube' && bodyA.label === 'wall')
        ) {
          const cube = bodyA.label === 'cube' ? bodyA : bodyB;
          const speed = Math.hypot(cube.velocity.x, cube.velocity.y);
          if (speed > 2.2) {
            this.callbacks.onBump?.(speed * 2);
          }
        }
        return;
      }

      if (this.mergingIds.has(bodyA.id) || this.mergingIds.has(bodyB.id)) return;
      if (bodyA.isSensor || bodyB.isSensor) return;

      const dataA = bodyA.cubeData;
      const dataB = bodyB.cubeData;
      if (!dataA || !dataB) return;

      if (dataA.value === dataB.value) {
        // Strict deduplication: mark both IDs immediately before queuing merge
        this.mergingIds.add(bodyA.id);
        this.mergingIds.add(bodyB.id);
        this.pendingMerges.push({ bodyA, bodyB });
      } else {
        const relVx = bodyA.velocity.x - bodyB.velocity.x;
        const relVy = bodyA.velocity.y - bodyB.velocity.y;
        const impact = Math.hypot(relVx, relVy);
        if (impact > 1.8) {
          this.callbacks.onBump?.(impact * 2);
        }
      }
    };

    Events.on(this.engine, 'collisionStart', (event) => {
      for (const pair of event.pairs) {
        handlePair(pair);
      }
    });

    // Also catch settled touching identical cubes after a hop or nudge
    Events.on(this.engine, 'collisionActive', (event) => {
      for (const pair of event.pairs) {
        const { bodyA, bodyB } = pair;
        if (bodyA.label !== 'cube' || bodyB.label !== 'cube') continue;
        if (this.mergingIds.has(bodyA.id) || this.mergingIds.has(bodyB.id)) continue;
        if (bodyA.isSensor || bodyB.isSensor) continue;
        if (bodyA.cubeData && bodyB.cubeData && bodyA.cubeData.value === bodyB.cubeData.value) {
          this.mergingIds.add(bodyA.id);
          this.mergingIds.add(bodyB.id);
          this.pendingMerges.push({ bodyA, bodyB });
        }
      }
    });
  }

  _spawnStarterCubes() {
    // Neat inviting row of starter cubes near the back of the wider wooden tray
    const starters = [
      { x: 45, y: 46, value: 4, angle: -0.04 },
      { x: 118, y: 40, value: 16, angle: 0.03 },
      { x: 192, y: 44, value: 8, angle: -0.04 },
      { x: 266, y: 48, value: 2, angle: 0.04 },
    ];
    for (const s of starters) {
      const body = this._createCubeBody(s.x, s.y, s.value, {
        spawnTime: -5000, // already settled
        angle: s.angle,
      });
      World.add(this.world, body);
    }
  }

  _createCubeBody(x, y, value, opts = {}) {
    const body = Bodies.rectangle(x, y, CUBE_SIZE, CUBE_SIZE, {
      chamfer: { radius: 11 },
      friction: 0.075,
      frictionStatic: 0.14,
      frictionAir: SUB_FRICTION_AIR,
      restitution: 0.36,
      density: 0.0022,
      label: 'cube',
    });

    if (opts.angle) {
      Body.setAngle(body, opts.angle);
    }

    body.cubeData = {
      uid: this.nextCubeUid++,
      value,
      z: opts.z ?? 0,
      vz: opts.vz ?? 0,
      wobbleAmp: opts.wobbleAmp ?? 0,
      wobblePhase: opts.wobblePhase ?? 0,
      scalePop: opts.scalePop ?? 0,
      spawnTime: opts.spawnTime ?? this.elapsedMs,
      dangerMs: 0,
      isMagnetPulling: false,
    };

    return body;
  }

  launchCube(physX, value) {
    if (this.gameOverTriggered) return null;
    const pad = CUBE_SIZE / 2 + 4;
    const clampedX = Math.max(pad, Math.min(PHYS_W - pad, physX));
    const body = this._createCubeBody(clampedX, LAUNCH_Y, value, {
      z: 1.5,
      vz: 1.6,
      scalePop: 0.14,
      spawnTime: this.elapsedMs,
    });
    World.add(this.world, body);
    Body.setVelocity(body, { x: 0, y: LAUNCH_VY_SUB });
    return body;
  }

  getCubeBodies() {
    return Composite.allBodies(this.world).filter((b) => b.label === 'cube');
  }

  _executeMerge(bodyA, bodyB, { isMagnet = false } = {}) {
    const allBodies = Composite.allBodies(this.world);
    const hasA = allBodies.includes(bodyA);
    const hasB = allBodies.includes(bodyB);

    if (!hasA || !hasB) {
      this.mergingIds.delete(bodyA.id);
      this.mergingIds.delete(bodyB.id);
      return;
    }

    const oldValue = bodyA.cubeData.value;
    const newValue = oldValue * 2;

    const pad = CUBE_SIZE / 2 + 3;
    const mx = Math.max(
      pad,
      Math.min(PHYS_W - pad, (bodyA.position.x + bodyB.position.x) * 0.5)
    );
    const my = Math.max(
      pad,
      Math.min(PHYS_H - pad, (bodyA.position.y + bodyB.position.y) * 0.5)
    );

    World.remove(this.world, bodyA);
    World.remove(this.world, bodyB);
    this.mergingIds.delete(bodyA.id);
    this.mergingIds.delete(bodyB.id);

    // Track rapid chain combos (merges within 1 second)
    if (this.elapsedMs - this.lastMergeTime <= COMBO_WINDOW_MS) {
      this.comboCount = Math.min(8, this.comboCount + 1);
    } else {
      this.comboCount = 1;
    }
    this.lastMergeTime = this.elapsedMs;

    const mergedBody = this._createCubeBody(mx, my, newValue, {
      z: 3,
      vz: isMagnet ? MERGE_VZ + 1.2 : MERGE_VZ,
      wobbleAmp: 0.24,
      wobblePhase: Math.random() * Math.PI * 2,
      scalePop: 0.30,
      spawnTime: this.elapsedMs, // fresh grace period for newly merged cube
    });

    World.add(this.world, mergedBody);

    // Magnetic Chain Nudge: gently impulse toward an existing matching cube of newValue
    const others = this.getCubeBodies().filter(
      (b) =>
        b.id !== mergedBody.id &&
        !this.mergingIds.has(b.id) &&
        !b.isSensor &&
        b.cubeData?.value === newValue
    );

    if (others.length > 0) {
      let nearest = others[0];
      let bestDistSq = Infinity;
      for (const candidate of others) {
        const dx = candidate.position.x - mx;
        const dy = candidate.position.y - my;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          nearest = candidate;
        }
      }
      const dx = nearest.position.x - mx;
      const dy = nearest.position.y - my;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const nudgeSpeed = dist < 210 ? 4.2 : 3.2; // sub-step velocity (~6.4-8.4 per 60Hz frame)
      Body.setVelocity(mergedBody, {
        x: (dx / dist) * nudgeSpeed,
        y: (dy / dist) * nudgeSpeed,
      });
    } else {
      // Lively upward/sideways micro-hop nudge so merges feel snappy
      Body.setVelocity(mergedBody, {
        x: (Math.random() - 0.5) * 1.6,
        y: -1.1 - Math.random() * 0.9,
      });
    }

    this.callbacks.onMerge?.({
      x: mx,
      y: my,
      value: newValue,
      combo: this.comboCount,
      isMagnet,
    });
  }

  /**
   * Finds the highest-value matching pair on the board and starts a magnetic pull merge.
   */
  triggerMagnetMerge() {
    if (this.gameOverTriggered) return { ok: false, reason: 'gameover' };

    const candidates = this.getCubeBodies().filter(
      (b) => !this.mergingIds.has(b.id) && !b.isSensor && b.cubeData
    );

    const byValue = new Map();
    for (const body of candidates) {
      const v = body.cubeData.value;
      if (!byValue.has(v)) byValue.set(v, []);
      byValue.get(v).push(body);
    }

    let bestPair = null;
    let bestValue = -1;
    let bestDistSq = Infinity;

    for (const [val, list] of byValue.entries()) {
      if (list.length < 2) continue;
      if (val < bestValue) continue;

      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const dx = list[i].position.x - list[j].position.x;
          const dy = list[i].position.y - list[j].position.y;
          const dSq = dx * dx + dy * dy;
          if (val > bestValue || dSq < bestDistSq) {
            bestValue = val;
            bestDistSq = dSq;
            bestPair = [list[i], list[j]];
          }
        }
      }
    }

    if (!bestPair) {
      return { ok: false, reason: 'no-pair' };
    }

    const [bodyA, bodyB] = bestPair;
    this.mergingIds.add(bodyA.id);
    this.mergingIds.add(bodyB.id);
    bodyA.isSensor = true;
    bodyB.isSensor = true;
    bodyA.cubeData.isMagnetPulling = true;
    bodyB.cubeData.isMagnetPulling = true;
    Body.setVelocity(bodyA, { x: 0, y: 0 });
    Body.setVelocity(bodyB, { x: 0, y: 0 });

    const targetX = (bodyA.position.x + bodyB.position.x) * 0.5;
    const targetY = (bodyA.position.y + bodyB.position.y) * 0.5;

    this.magnetPulls.push({
      bodyA,
      bodyB,
      startAx: bodyA.position.x,
      startAy: bodyA.position.y,
      startBx: bodyB.position.x,
      startBy: bodyB.position.y,
      targetX,
      targetY,
      elapsed: 0,
      duration: 290,
    });

    return { ok: true, value: bestValue };
  }

  /**
   * Hit-tests cubes in reverse painter's order (front-to-back & highest Z first) for Bomb mode.
   */
  destroyCubeAtStagePoint(stageX, stageY) {
    if (this.gameOverTriggered) return { ok: false };

    const cubes = this.getCubeBodies().filter(
      (b) => !this.mergingIds.has(b.id) && b.cubeData
    );

    // Reverse painter's order: closest (largest py) and highest z tested first
    cubes.sort((a, b) => {
      if (Math.abs(b.position.y - a.position.y) > 4) {
        return b.position.y - a.position.y;
      }
      return (b.cubeData.z || 0) - (a.cubeData.z || 0);
    });

    let hitBody = null;
    for (const body of cubes) {
      const proj = projectToScreen(body.position.x, body.position.y, body.cubeData.z);
      const half = (CUBE_SIZE * proj.renderScale) * 0.56 + 8;
      if (
        Math.abs(stageX - proj.screenX) <= half &&
        Math.abs(stageY - proj.renderY) <= half
      ) {
        hitBody = body;
        break;
      }
    }

    if (!hitBody) return { ok: false };

    const { x, y } = hitBody.position;
    const value = hitBody.cubeData.value;
    World.remove(this.world, hitBody);
    this.mergingIds.delete(hitBody.id);

    // Fun radial shockwave jostle to nearby cubes
    const remaining = this.getCubeBodies();
    for (const other of remaining) {
      if (other.isSensor) continue;
      const dx = other.position.x - x;
      const dy = other.position.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < 170) {
        const push = (1 - dist / 170) * 4.8;
        Body.setVelocity(other, {
          x: other.velocity.x + (dx / dist) * push,
          y: other.velocity.y + (dy / dist) * push,
        });
        if (other.cubeData) {
          other.cubeData.vz = Math.max(other.cubeData.vz, 3.8 * (1 - dist / 170));
        }
      }
    }

    this.callbacks.onBombExplode?.({ x, y, value });
    return { ok: true, x, y, value };
  }

  _updateMagnetPulls(dtMs) {
    for (let i = this.magnetPulls.length - 1; i >= 0; i--) {
      const pull = this.magnetPulls[i];
      pull.elapsed += dtMs;
      const t = Math.min(1, pull.elapsed / pull.duration);
      // Snappy ease-in-out cubic pull
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const liftZ = Math.sin(t * Math.PI) * 26;

      Body.setPosition(pull.bodyA, {
        x: pull.startAx + (pull.targetX - pull.startAx) * ease,
        y: pull.startAy + (pull.targetY - pull.startAy) * ease,
      });
      Body.setPosition(pull.bodyB, {
        x: pull.startBx + (pull.targetX - pull.startBx) * ease,
        y: pull.startBy + (pull.targetY - pull.startBy) * ease,
      });
      Body.setVelocity(pull.bodyA, { x: 0, y: 0 });
      Body.setVelocity(pull.bodyB, { x: 0, y: 0 });

      if (pull.bodyA.cubeData) pull.bodyA.cubeData.z = liftZ;
      if (pull.bodyB.cubeData) pull.bodyB.cubeData.z = liftZ;

      if (t >= 1) {
        this.magnetPulls.splice(i, 1);
        this._executeMerge(pull.bodyA, pull.bodyB, { isMagnet: true });
      }
    }
  }

  step(rawDtMs) {
    if (this.gameOverTriggered) return;

    const dtMs = Math.min(50, Math.max(0, rawDtMs));
    this.elapsedMs += dtMs;
    this.accumulator += dtMs;

    // 1. Sub-stepped rigid-body simulation (prevents tunneling)
    let subCount = 0;
    while (this.accumulator >= FIXED_SUB_DT && subCount < 6) {
      this.accumulator -= FIXED_SUB_DT;
      subCount++;

      // Cap velocities and apply gentle upright angular stability so 2.5D cubes tilt playfully without flipping
      const cubes = this.getCubeBodies();
      for (const body of cubes) {
        if (body.isSensor) continue;

        const speed = Math.hypot(body.velocity.x, body.velocity.y);
        if (speed > MAX_SPEED_SUB) {
          const factor = MAX_SPEED_SUB / speed;
          Body.setVelocity(body, {
            x: body.velocity.x * factor,
            y: body.velocity.y * factor,
          });
        }

        // Softly settle rotation toward upright while letting collisions tilt cubes up to ±22°
        let angle = body.angle;
        if (angle > 0.38) {
          Body.setAngle(body, 0.38);
          angle = 0.38;
        } else if (angle < -0.38) {
          Body.setAngle(body, -0.38);
          angle = -0.38;
        }
        const dampedAv = body.angularVelocity * 0.86 - angle * 0.028;
        Body.setAngularVelocity(body, dampedAv);
      }

      Engine.update(this.engine, FIXED_SUB_DT);

      // Process queued deduplicated merges immediately after each sub-step
      if (this.pendingMerges.length > 0) {
        const batch = this.pendingMerges.splice(0, this.pendingMerges.length);
        for (const { bodyA, bodyB } of batch) {
          this._executeMerge(bodyA, bodyB);
        }
      }
    }

    // 2. Update active Magnet Power-up animations
    if (this.magnetPulls.length > 0) {
      this._updateMagnetPulls(dtMs);
    }

    // 3. Update Fake-Z anti-gravity hop & elastic squash/stretch per cube
    const frameScale = dtMs / FIXED_FRAME_MS;
    const allCubes = this.getCubeBodies();
    for (const body of allCubes) {
      const d = body.cubeData;
      if (!d) continue;

      if (!d.isMagnetPulling) {
        if (d.z > 0 || d.vz !== 0) {
          d.z += d.vz * frameScale;
          d.vz += Z_GRAVITY * frameScale;
          if (d.z <= 0) {
            d.z = 0;
            if (Math.abs(d.vz) > 2.6) {
              d.vz = -d.vz * 0.32;
              d.scalePop = Math.max(d.scalePop, 0.08);
            } else {
              d.vz = 0;
            }
          }
        }
      }

      // Playful airborne wobble decay
      if (d.wobbleAmp > 0.002) {
        d.wobblePhase += 0.34 * frameScale;
        d.wobbleAmp *= Math.pow(d.z > 0.5 ? 0.96 : 0.84, frameScale);
      } else {
        d.wobbleAmp = 0;
      }

      // Elastic merge/landing pop decay
      if (d.scalePop > 0.003) {
        d.scalePop *= Math.pow(0.84, frameScale);
      } else {
        d.scalePop = 0;
      }
    }

    // 4. Danger zone sensor check (ignore newly launched cubes for 1.2s; trigger after 2s overlap)
    const sensorCandidates = allCubes.filter((b) => !b.isSensor && b.cubeData);
    const collisions = Query.collides(this.dangerSensor, sensorCandidates);
    const overlappingIds = new Set();
    for (const col of collisions) {
      const other = col.bodyA === this.dangerSensor ? col.bodyB : col.bodyA;
      overlappingIds.add(other.id);
    }

    let maxDangerMs = 0;
    for (const body of sensorCandidates) {
      const d = body.cubeData;
      const ageMs = this.elapsedMs - d.spawnTime;
      const inDanger = overlappingIds.has(body.id) && ageMs >= DANGER_GRACE_MS && d.z < 12;

      if (inDanger) {
        d.dangerMs += dtMs;
      } else {
        d.dangerMs = Math.max(0, d.dangerMs - dtMs * 2.5);
      }
      if (d.dangerMs > maxDangerMs) {
        maxDangerMs = d.dangerMs;
      }
    }

    this.dangerProgress = Math.min(1, maxDangerMs / DANGER_LIMIT_MS);
    this.callbacks.onDangerProgress?.(this.dangerProgress);

    if (maxDangerMs >= DANGER_LIMIT_MS && !this.gameOverTriggered) {
      this.gameOverTriggered = true;
      this.callbacks.onGameOver?.();
    }
  }

  destroy() {
    Events.off(this.engine);
    World.clear(this.world, false);
    Engine.clear(this.engine);
  }
}
