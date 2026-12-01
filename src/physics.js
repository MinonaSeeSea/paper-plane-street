export const GRAVITY_K = 1.18;
export const SPEED_MIN = 0.46;
export const SPEED_SPAN = 0.7;
export const STEP = 1 / 140;

export function gravityPx(h) {
  return h * GRAVITY_K;
}

export function speedPx(w, h, power) {
  const span = SPEED_MIN + power * SPEED_SPAN;
  return Math.max(h, w * 0.78) * span;
}

export function throwVector(angle, w, h, power) {
  const speed = speedPx(w, h, power);
  return {
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
  };
}

export function foodAt(x, y, foods) {
  let best = null;
  let bestD = 1;
  for (const food of foods) {
    const dx = (x - food.cx) / food.rx;
    const dy = (y - food.cy) / food.ry;
    const d = dx * dx + dy * dy;
    if (d <= bestD) {
      best = food;
      bestD = d;
    }
  }
  return best;
}

export function nearestFood(x, y, foods) {
  let best = foods[0] || null;
  let bestD = Infinity;
  for (const food of foods) {
    const dx = food.cx - x;
    const dy = food.cy - food.ry * 0.15 - y;
    const d = dx * dx + dy * dy * 0.25;
    if (d < bestD) {
      best = food;
      bestD = d;
    }
  }
  return best;
}

export function padLanding(prev, curr, pad) {
  if (curr.vy <= 0 && prev.vy <= 0) return null;
  const surface = pad.y;
  if (prev.y > surface + 2 || curr.y < surface - 1) return null;
  const denom = curr.y - prev.y;
  if (Math.abs(denom) < 1e-4) return null;
  const t = (surface - prev.y) / denom;
  if (t < -0.05 || t > 1.05) return null;
  const x = prev.x + (curr.x - prev.x) * clamp01(t);
  if (x < pad.x || x > pad.x + pad.w) return null;
  return { x, y: surface };
}

function clamp01(t) {
  return Math.max(0, Math.min(1, t));
}

function noseOf(body, length) {
  const speed = Math.hypot(body.vx, body.vy) || 1;
  return {
    x: body.x + (body.vx / speed) * length,
    y: body.y + (body.vy / speed) * length,
  };
}

export function advance(body, dt, world) {
  const prev = { x: body.x, y: body.y, vx: body.vx, vy: body.vy };
  body.vx += world.wind * dt;
  body.vy += world.gravity * dt;
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  body.t += dt;
  if (body.bonk > 0) body.bonk -= dt;

  if (body.t > 0.1) {
    const land = padLanding(prev, body, world.pad);
    if (land) return { type: "success", x: land.x, y: land.y };
  }

  if (body.t > 0.16) {
    const nose = noseOf(body, world.nose);
    const belly = { x: body.x, y: body.y + world.nose * 0.45 };
    const hit =
      foodAt(body.x, body.y, world.foods) ||
      foodAt(nose.x, nose.y, world.foods) ||
      foodAt(belly.x, belly.y, world.foods);
    if (hit) return { type: "food", food: hit, x: body.x, y: body.y };
  }

  const wallX = world.pad.x + world.pad.w;
  if (body.bonk <= 0 && body.x >= wallX && body.y < world.pad.y - 2 && prev.x < wallX) {
    body.x = wallX - 1;
    body.vx = -Math.abs(body.vx) * 0.32;
    body.vy = Math.max(body.vy, world.gravity * 0.1);
    body.bonk = 0.45;
    return { type: "bonk" };
  }

  const fell =
    body.y > world.h + 20 ||
    body.x < -30 ||
    (body.x > world.w + 24 && body.y > world.pad.y - 8);
  if (fell) {
    const food = nearestFood(body.x, Math.min(body.y, world.h), world.foods);
    return { type: "food", food, x: body.x, y: body.y, off: true };
  }
  if (body.t > 6) {
    const food = nearestFood(body.x, body.y, world.foods);
    return { type: "food", food, x: body.x, y: body.y, off: true };
  }
  return null;
}

export function simulate(start, world) {
  const body = {
    x: start.x,
    y: start.y,
    vx: start.vx,
    vy: start.vy,
    t: 0,
    bonk: 0,
  };
  const pts = [{ x: body.x, y: body.y }];
  let result = null;
  for (let i = 0; i < 900; i += 1) {
    const event = advance(body, STEP, world);
    if (i % 5 === 0) pts.push({ x: body.x, y: body.y });
    if (event && event.type !== "bonk") {
      result = event;
      pts.push({ x: event.x ?? body.x, y: event.y ?? body.y });
      break;
    }
  }
  if (!result) {
    const food = nearestFood(body.x, body.y, world.foods);
    result = { type: "food", food, x: body.x, y: body.y, off: true };
  }
  return { pts, result };
}
