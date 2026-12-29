/**
 * Pure workout / set / side progression.
 * Foundation, Express, Complex, Core, and Arms all advance through this cursor
 * so a set can never skip an exercise or finish the session early.
 */

export function blocksFor(exercise) {
  if (!exercise) return 0;
  const sets = Math.max(1, Number(exercise.sets) || 1);
  return exercise.perSide ? sets * 2 : sets;
}

export function createWorkoutCursor(plan) {
  return {
    plan,
    index: 0,
    block: 0,
    phase: "work",
    roundsCompleted: 0,
    finished: false,
    visited: [],
  };
}

export function currentExercise(cursor) {
  if (!cursor || !cursor.plan || !Array.isArray(cursor.plan.exercises)) return null;
  return cursor.plan.exercises[cursor.index] || null;
}

export function plannedExerciseIds(plan) {
  return ((plan && plan.exercises) || []).map((exercise) => exercise.id);
}

export function uniqueVisitedIds(cursor) {
  const ids = [];
  for (const key of (cursor && cursor.visited) || []) {
    const id = String(key).split(":")[0];
    if (id && ids[ids.length - 1] !== id) ids.push(id);
  }
  return ids;
}

function snapshot(cursor, extra = {}) {
  return {
    ...cursor,
    visited: (cursor.visited || []).slice(),
    ...extra,
  };
}

export function advanceAfterSet(cursor, { amrapExpired = false } = {}) {
  if (!cursor || cursor.finished || cursor.phase === "finish") {
    return snapshot(cursor || createWorkoutCursor({ exercises: [] }), { ignored: true });
  }
  const exercise = currentExercise(cursor);
  if (!exercise) {
    const lastIndex = ((cursor.plan && cursor.plan.exercises) || []).length - 1;
    if (cursor.index > lastIndex && lastIndex >= 0) {
      return snapshot(cursor, { phase: "finish", finished: true });
    }
    return snapshot(cursor, { ignored: true });
  }

  const next = snapshot(cursor, {
    visited: (cursor.visited || []).concat([`${exercise.id}:${cursor.block}`]),
    sideSwitch: false,
    ignored: false,
  });

  if (next.block + 1 < blocksFor(exercise)) {
    next.block += 1;
    if (exercise.perSide && next.block % 2 === 1) {
      next.phase = "ready";
      next.sideSwitch = true;
      return next;
    }
    next.phase = "rest";
    return next;
  }

  if (next.plan && next.plan.amrap) {
    if (amrapExpired) {
      next.phase = "finish";
      next.finished = true;
      return next;
    }
    const last = next.index + 1 >= next.plan.exercises.length;
    if (last) {
      next.roundsCompleted = (next.roundsCompleted || 0) + 1;
      next.index = 0;
    } else {
      next.index += 1;
    }
    next.block = 0;
    next.phase = "rest";
    return next;
  }

  const lastExercise = next.index + 1 >= next.plan.exercises.length;
  if (!lastExercise) {
    next.index += 1;
    next.block = 0;
    next.phase = "rest";
    return next;
  }

  next.phase = "finish";
  next.finished = true;
  return next;
}

export function skipExercise(cursor) {
  if (!cursor || cursor.finished || cursor.phase === "finish") {
    return snapshot(cursor || createWorkoutCursor({ exercises: [] }), { ignored: true });
  }
  const exercise = currentExercise(cursor);
  if (!exercise) return snapshot(cursor, { ignored: true });
  const lastBlock = Math.max(0, blocksFor(exercise) - 1);
  const primed = snapshot(cursor, {
    block: lastBlock,
    phase: "work",
    skipped: true,
  });
  const next = advanceAfterSet(primed);
  return snapshot(next, { skipped: true, sideSwitch: false });
}

export function walkPlan(plan, { skipRest = false, finishEarlyAt = null } = {}) {
  let cursor = createWorkoutCursor(plan);
  const seen = [];
  const guard = Math.max(8, ((plan && plan.exercises) || []).reduce((sum, exercise) => sum + blocksFor(exercise), 0) + 4);
  for (let step = 0; step < guard; step += 1) {
    const exercise = currentExercise(cursor);
    if (!exercise || cursor.finished) break;
    seen.push({ id: exercise.id, index: cursor.index, block: cursor.block, phase: cursor.phase });
    if (finishEarlyAt && seen.length >= finishEarlyAt) {
      return { cursor, seen, finishedEarly: cursor.finished, skipRest };
    }
    cursor = advanceAfterSet(cursor);
  }
  return { cursor, seen, finishedEarly: false, skipRest };
}
