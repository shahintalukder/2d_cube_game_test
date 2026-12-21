import { create } from 'zustand';

const BEST_SCORE_KEY = 'cube_merge_25d_best_score_v1';

function loadBestScore() {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

const INITIAL_PREV_MILESTONE = 16;
const INITIAL_GOAL_CUBE = 64;

export const useGameStore = create((set, get) => ({
  score: 0,
  bestScore: loadBestScore(),
  diamonds: 0,
  highestCube: 16,
  prevMilestone: INITIAL_PREV_MILESTONE,
  goalCube: INITIAL_GOAL_CUBE,
  goalProgress: 0,
  mergeCount: 0,
  combo: 0,
  magnetCount: 3,
  bombCount: 3,
  bombMode: false,
  muted: false,
  gameOver: false,
  dangerLevel: 0,
  sessionId: 1,
  toast: null,
  goalBanner: null,

  recordMerge: (newValue, comboCount = 1) => {
    set((state) => {
      if (state.gameOver) return state;

      const scoreGain = newValue * Math.max(1, comboCount);
      const nextScore = state.score + scoreGain;
      const nextBest = Math.max(state.bestScore, nextScore);
      if (nextBest > state.bestScore) {
        saveBestScore(nextBest);
      }

      const nextHighest = Math.max(state.highestCube, newValue);
      let nextDiamonds = state.diamonds + 10;
      let nextPrev = state.prevMilestone;
      let nextGoal = state.goalCube;
      let nextMagnet = state.magnetCount;
      let nextBomb = state.bombCount;
      let nextGoalBanner = state.goalBanner;

      // Advance goal milestone(s) if the player reaches or surpasses goalCube
      let achievedGoal = null;
      while (nextHighest >= nextGoal) {
        achievedGoal = nextGoal;
        nextPrev = nextGoal;
        nextGoal = nextGoal * 2;
        nextDiamonds += 50;
        nextMagnet += 1;
        nextBomb += 1;
      }

      if (achievedGoal !== null) {
        nextGoalBanner = {
          id: Date.now() + Math.random(),
          value: achievedGoal,
          bonus: 50,
        };
      }

      // Compute smooth visual progress between prevMilestone and goalCube
      const prevExp = Math.log2(Math.max(2, nextPrev));
      const goalExp = Math.log2(Math.max(4, nextGoal));
      const curExp = Math.log2(Math.max(2, nextHighest));
      const rawStepProgress = Math.max(
        0,
        Math.min(0.96, (curExp - prevExp) / Math.max(1, goalExp - prevExp))
      );
      // Add subtle incremental progress from merges toward the goal so the bar visibly fills
      const nextMergeCount = state.mergeCount + 1;
      const microBoost = Math.min(0.88, ((nextScore % nextGoal) / nextGoal) * 0.45);
      const computedProgress = Math.max(rawStepProgress, Math.min(0.92, rawStepProgress + microBoost * (1 - rawStepProgress)));

      return {
        score: nextScore,
        bestScore: nextBest,
        diamonds: nextDiamonds,
        highestCube: nextHighest,
        prevMilestone: nextPrev,
        goalCube: nextGoal,
        goalProgress: computedProgress,
        mergeCount: nextMergeCount,
        combo: comboCount,
        magnetCount: nextMagnet,
        bombCount: nextBomb,
        goalBanner: nextGoalBanner,
      };
    });
  },

  setDangerLevel: (level) => {
    const clamped = Math.max(0, Math.min(1, level));
    if (Math.abs(get().dangerLevel - clamped) > 0.02 || clamped === 0 || clamped === 1) {
      set({ dangerLevel: clamped });
    }
  },

  consumeMagnet: () => {
    const { magnetCount } = get();
    if (magnetCount <= 0) return false;
    set({ magnetCount: magnetCount - 1, bombMode: false });
    return true;
  },

  toggleBombMode: () => {
    set((state) => {
      if (state.gameOver) return state;
      if (state.bombMode) {
        return { bombMode: false };
      }
      if (state.bombCount <= 0) {
        return {
          toast: { id: Date.now() + Math.random(), text: 'Reach next Goal for +1 Bomb!' },
        };
      }
      return { bombMode: true };
    });
  },

  cancelBombMode: () => set({ bombMode: false }),

  consumeBomb: () => {
    const { bombCount } = get();
    if (bombCount <= 0) return false;
    set({ bombCount: bombCount - 1, bombMode: false });
    return true;
  },

  toggleMute: () => set((state) => ({ muted: !state.muted })),

  triggerGameOver: () => set({ gameOver: true, bombMode: false, dangerLevel: 1 }),

  showToast: (text) => set({ toast: { id: Date.now() + Math.random(), text } }),

  clearToast: (id) =>
    set((state) => (state.toast && state.toast.id === id ? { toast: null } : state)),

  clearGoalBanner: (id) =>
    set((state) => (state.goalBanner && state.goalBanner.id === id ? { goalBanner: null } : state)),

  resetGame: () =>
    set((state) => ({
      score: 0,
      diamonds: 0,
      highestCube: 16,
      prevMilestone: INITIAL_PREV_MILESTONE,
      goalCube: INITIAL_GOAL_CUBE,
      goalProgress: 0,
      mergeCount: 0,
      combo: 0,
      magnetCount: 3,
      bombCount: 3,
      bombMode: false,
      gameOver: false,
      dangerLevel: 0,
      toast: null,
      goalBanner: null,
      sessionId: state.sessionId + 1,
    })),
}));
