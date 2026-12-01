import { FOODS } from "./foods.js";
import {
  dealFoods,
  failLine,
  layoutScene,
  reflowFoods,
  rollWindN,
  windCopy,
} from "./scene.js";
import { STEP, advance, gravityPx, simulate, speedPx, throwVector } from "./physics.js";
import { draw, makeStars } from "./render.js";
import {
  isMuted,
  resumeAudio,
  setMuted,
  sfxBonk,
  sfxBounce,
  sfxJoke,
  sfxSuccess,
  sfxThrow,
} from "./audio.js";
import { clamp } from "./util.js";

const HINTS = {
  ready: "按住屏幕，往对面划出去",
  aiming: "松手，纸飞机就飞",
  flying: "飞啦",
  success: "",
  fail: "",
};

export function createGame(canvas, ui) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stars = makeStars();
  const ctx = canvas.getContext("2d");
  let dpr = 1;
  let w = 1;
  let h = 1;
  let mode = "loading";
  let foods = [];
  let images = new Map();
  let planeImg = null;
  let windN = 0;
  let placedAspect = 0;
  let placedKey = "";
  let aim = null;
  let preview = null;
  let flight = null;
  let result = null;
  let juice = [];
  let steam = [];
  let shake = 0;
  let time = 0;
  let streak = 0;
  let buttonTimer = 0;
  let shownMode = "";
  let plane = {
    nx: 0.2,
    ny: 0.3,
    vnx: 0,
    vny: 0,
    angle: -0.25,
    squash: 0,
  };

  function readSafe() {
    if (!ui.safe) return { top: 0, right: 0, bottom: 0, left: 0 };
    const style = getComputedStyle(ui.safe);
    const px = (value) => Number.parseFloat(value) || 0;
    return {
      top: px(style.paddingTop),
      right: px(style.paddingRight),
      bottom: px(style.paddingBottom),
      left: px(style.paddingLeft),
    };
  }

  function landscape() {
    return w > h;
  }

  function sceneNow() {
    return layoutScene(w, h, readSafe());
  }

  function pixelWorld() {
    const scene = sceneNow();
    reflowFoods(foods, scene);
    return {
      w,
      h,
      gravity: gravityPx(h),
      wind: windN * w,
      foods,
      pad: scene.pad,
      nose: planeWidth() * 0.42,
      scene,
    };
  }

  function planePixels() {
    return {
      x: plane.nx * w,
      y: plane.ny * h,
      vx: plane.vnx * w,
      vy: plane.vny * h,
    };
  }

  function writePlane(body) {
    plane.nx = body.x / w;
    plane.ny = body.y / h;
    plane.vnx = body.vx / w;
    plane.vny = body.vy / h;
  }

  function planeWidth() {
    return clamp(h * 0.12, 34, 62);
  }

  function restPose() {
    const scene = sceneNow();
    plane.nx = scene.launch.x / w;
    plane.ny = scene.launch.y / h;
    plane.vnx = 0;
    plane.vny = 0;
    const bob = reduce ? 0 : Math.sin(time * 2.1) * 3;
    plane.ny += bob / h;
    plane.angle = -0.28 + Math.sin(time * 1.5) * 0.05;
  }

  function deal() {
    const scene = sceneNow();
    foods = dealFoods(FOODS, images, scene);
    placedAspect = w / Math.max(1, h);
    placedKey = `${scene.rows}x${scene.cols}`;
  }

  function syncHud() {
    ui.wind.textContent = windCopy(windN);
    if (shownMode !== mode) {
      ui.hint.textContent = HINTS[mode] || "";
      shownMode = mode;
    }
    const muted = isMuted();
    ui.mute.textContent = muted ? "开声" : "静音";
    ui.mute.setAttribute("aria-pressed", muted ? "true" : "false");
    ui.mute.setAttribute("aria-label", muted ? "打开声音" : "关闭声音");
  }

  function hideResult() {
    ui.bubble.hidden = true;
    ui.bubble.classList.remove("show");
    ui.again.hidden = true;
    ui.sub.hidden = true;
    ui.line.textContent = "";
    ui.sub.textContent = "";
    window.clearTimeout(buttonTimer);
  }

  function showBubble(text, sub, anchor, preferBelow) {
    ui.line.textContent = text;
    if (sub) {
      ui.sub.hidden = false;
      ui.sub.textContent = sub;
    } else {
      ui.sub.hidden = true;
      ui.sub.textContent = "";
    }
    ui.bubble.hidden = false;
    placeBubble(anchor, preferBelow);
    ui.bubble.classList.remove("show");
    void ui.bubble.offsetWidth;
    ui.bubble.classList.add("show");
    window.clearTimeout(buttonTimer);
    buttonTimer = window.setTimeout(() => {
      if (mode === "success" || mode === "fail") ui.again.hidden = false;
    }, 320);
  }

  function placeBubble(anchor) {
    if (ui.bubble.hidden) return;
    const scene = sceneNow();
    const width = ui.bubble.offsetWidth || 240;
    const headerH = ui.header.getBoundingClientRect().height + 6;
    let center = clamp(anchor?.x ?? w * 0.5, width / 2 + 12, w - width / 2 - 12);
    if (mode === "success") {
      center = clamp(scene.pad.x - width / 2 - 16, width / 2 + 12, w - width / 2 - 12);
    }
    const top = Math.max(headerH + ui.bubble.offsetHeight, scene.street.top - 6);
    ui.bubble.classList.add("above");
    ui.bubble.classList.remove("below");
    ui.bubble.style.left = `${center}px`;
    ui.bubble.style.top = `${top}px`;
  }

  function currentAnchor() {
    const scene = sceneNow();
    if (mode === "success") {
      return { x: scene.pad.x + scene.pad.w / 2, y: scene.pad.y - 18 };
    }
    if (mode === "fail" && result?.food) {
      reflowFoods(foods, scene);
      return { x: result.food.cx, y: result.food.cy - result.food.ry };
    }
    return null;
  }

  function burst(x, y, colors, count, power) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (50 + Math.random() * 180) * power;
      juice.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        r: 2.2 + Math.random() * 3.4,
        color: colors[i % colors.length],
        life: 0.45 + Math.random() * 0.35,
        max: 0.8,
      });
    }
    if (juice.length > 160) juice.splice(0, juice.length - 160);
  }

  function beginRound() {
    if (!landscape()) return;
    windN = rollWindN();
    deal();
    mode = "ready";
    aim = null;
    preview = null;
    flight = null;
    result = null;
    juice = [];
    shake = 0;
    restPose();
    hideResult();
    syncHud();
  }

  function enterFail(food, x) {
    mode = "fail";
    streak = 0;
    const scene = sceneNow();
    reflowFoods(foods, scene);
    const landX = clamp(x, food.cx - food.rx * 0.35, food.cx + food.rx * 0.35);
    const restY = food.cy - food.drawH * 0.18;
    result = {
      type: "fail",
      food,
      x: landX,
      y: restY,
      vy: -Math.min(320, h * 0.4),
      rot: plane.angle,
      vr: (Math.random() < 0.5 ? -1 : 1) * 2.4,
      bounces: 0,
      settled: false,
    };
    food.squash = 1;
    plane.squash = 1;
    shake = reduce ? 0 : 1;
    burst(landX, food.cy - food.ry * 0.2, food.def.juice, 18, 1);
    sfxJoke();
    sfxBounce(0);
    if (navigator.vibrate) navigator.vibrate([16, 28, 12]);
    showBubble(failLine(food.def.name), "", { x: food.cx, y: food.cy - food.ry }, false);
    syncHud();
  }

  function enterSuccess(x, y) {
    mode = "success";
    streak += 1;
    result = { type: "success", x, y, t: 0 };
    plane.nx = x / w;
    plane.ny = y / h;
    plane.vnx = 0;
    plane.vny = 0;
    sfxSuccess();
    if (navigator.vibrate) navigator.vibrate(12);
    const sub = streak >= 2 ? `连续送达 ${streak} 次` : "";
    const scene = sceneNow();
    showBubble("送到啦，稳稳落在对面的小桌上。", sub, {
      x: scene.pad.x + scene.pad.w / 2,
      y: scene.pad.y - 20,
    }, false);
    syncHud();
  }

  function aimVector(point) {
    const dx = point.x - aim.x0;
    const dy = point.y - aim.y0;
    const dist = Math.hypot(dx, dy);
    const full = Math.min(w, h) * 0.46;
    const power = clamp(dist / full, 0, 1);
    const angle = Math.atan2(dy, dx);
    return { dx, dy, dist, power, angle };
  }

  function previewThrow(vector) {
    const world = pixelWorld();
    const scene = world.scene;
    const { vx, vy } = throwVector(vector.angle, w, h, vector.power);
    const sim = simulate(
      { x: scene.launch.x, y: scene.launch.y, vx, vy },
      world,
    );
    preview = sim;
  }

  function onDown(event) {
    if (event.button != null && event.button !== 0) return;
    if (!landscape() || mode !== "ready") return;
    resumeAudio();
    aim = {
      id: event.pointerId,
      x0: event.clientX - canvas.getBoundingClientRect().left,
      y0: event.clientY - canvas.getBoundingClientRect().top,
      x: 0,
      y: 0,
    };
    const point = { x: aim.x0, y: aim.y0 };
    aim.x = point.x;
    aim.y = point.y;
    mode = "aiming";
    syncHud();
    canvas.setPointerCapture?.(event.pointerId);
  }

  function onMove(event) {
    if (!aim || event.pointerId !== aim.id || mode !== "aiming") return;
    const rect = canvas.getBoundingClientRect();
    aim.x = event.clientX - rect.left;
    aim.y = event.clientY - rect.top;
    const vector = aimVector(aim);
    if (vector.dist > 8) previewThrow(vector);
    else preview = null;
  }

  function onUp(event) {
    if (!aim || event.pointerId !== aim.id) return;
    const vector = aimVector(aim);
    aim = null;
    if (mode !== "aiming") return;
    if (vector.dist < 24) {
      mode = "ready";
      preview = null;
      syncHud();
      return;
    }
    const world = pixelWorld();
    const { vx, vy } = throwVector(vector.angle, w, h, vector.power);
    flight = {
      x: world.scene.launch.x,
      y: world.scene.launch.y,
      vx,
      vy,
      t: 0,
      bonk: 0,
    };
    writePlane(flight);
    plane.angle = vector.angle;
    mode = "flying";
    preview = null;
    sfxThrow();
    if (navigator.vibrate) navigator.vibrate(10);
    syncHud();
  }

  function updateFlight(dt) {
    const world = pixelWorld();
    const placed = planePixels();
    flight.x = placed.x;
    flight.y = placed.y;
    flight.vx = placed.vx;
    flight.vy = placed.vy;
    let left = dt;
    while (left > 0 && mode === "flying") {
      const slice = Math.min(STEP, left);
      const event = advance(flight, slice, world);
      left -= slice;
      writePlane(flight);
      plane.angle = Math.atan2(flight.vy, flight.vx) + Math.sin(time * 18) * 0.04;
      if (!event) continue;
      if (event.type === "bonk") {
        sfxBonk();
        shake = Math.max(shake, 0.45);
        continue;
      }
      if (event.type === "success") enterSuccess(event.x, event.y);
      else if (event.food) enterFail(event.food, event.x);
      else enterFail(foods[0], event.x || flight.x);
      break;
    }
  }

  function updateFail(dt) {
    const food = result.food;
    const world = pixelWorld();
    result.vy += world.gravity * dt;
    result.y += result.vy * dt;
    result.rot += result.vr * dt;
    const ground = food.cy - food.drawH * 0.18;
    if (result.y >= ground && !result.settled) {
      result.y = ground;
      result.vy = -result.vy * 0.42;
      result.vr *= 0.55;
      result.bounces += 1;
      food.squash = 1;
      plane.squash = 1;
      shake = Math.max(shake, result.bounces === 1 ? 0.8 : 0.35);
      burst(result.x, ground, food.def.juice, result.bounces === 1 ? 12 : 6, result.bounces === 1 ? 0.8 : 0.45);
      sfxBounce(result.bounces);
      if (Math.abs(result.vy) < h * 0.07 || result.bounces >= 3) {
        result.settled = true;
        result.vy = 0;
        result.vr = 0;
      }
    }
    plane.nx = result.x / w;
    plane.ny = result.y / h;
    plane.angle = result.rot;
  }

  function updateSuccess(dt) {
    const scene = sceneNow();
    const restX = scene.pad.x + scene.pad.w * 0.58;
    const restY = scene.pad.y - planeWidth() * 0.12;
    result.t += dt;
    const hop = Math.sin(Math.min(result.t, 0.42) / 0.42 * Math.PI) * h * 0.018;
    plane.nx += (restX / w - plane.nx) * Math.min(1, dt * 4);
    plane.ny += ((restY - hop) / h - plane.ny) * Math.min(1, dt * 6);
    plane.angle += (-0.18 - plane.angle) * Math.min(1, dt * 4);
  }

  function updateSteam(dt) {
    const world = pixelWorld();
    for (const food of foods) {
      if (!food.def.steam) continue;
      if (Math.random() < dt * 4.5) {
        steam.push({
          x: food.cx + (Math.random() - 0.5) * food.drawW * 0.18,
          y: food.cy - food.drawH * 0.22,
          r: 4 + Math.random() * 5,
          vy: -16 - Math.random() * 20,
          vx: windN * w * 0.04 + (Math.random() - 0.5) * 10,
          life: 0.9 + Math.random() * 0.5,
          max: 1.4,
        });
      }
    }
    for (const puff of steam) {
      puff.life -= dt;
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.r += dt * 12;
    }
    steam = steam.filter((puff) => puff.life > 0);
    if (steam.length > 90) steam.splice(0, steam.length - 90);
    return world;
  }

  function updateJuice(dt) {
    for (const drop of juice) {
      drop.life -= dt;
      drop.vy += gravityPx(h) * 0.55 * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
    }
    juice = juice.filter((drop) => drop.life > 0);
    for (const food of foods) food.squash = Math.max(0, food.squash - dt * 3.4);
    plane.squash = Math.max(0, plane.squash - dt * 4);
    shake = Math.max(0, shake - dt * 2.6);
  }

  function frame(dt) {
    if (!landscape()) return;
    time += dt;
    if (mode === "ready") restPose();
    if (mode === "aiming" && aim) {
      const vector = aimVector(aim);
      const scene = sceneNow();
      const lean = Math.min(vector.dist, 28);
      plane.nx = (scene.launch.x + Math.cos(vector.angle) * lean * 0.18) / w;
      plane.ny = (scene.launch.y + Math.sin(vector.angle) * lean * 0.18) / h;
      plane.angle = vector.angle;
    }
    if (mode === "flying" && flight) updateFlight(dt);
    if (mode === "fail" && result) updateFail(dt);
    if (mode === "success" && result) updateSuccess(dt);
    updateSteam(dt);
    updateJuice(dt);

    const body = planePixels();
    const scene = sceneNow();
    reflowFoods(foods, scene);
    const previewFood = preview?.result?.type === "food" ? preview.result.food : null;
    draw(ctx, {
      w,
      h,
      time,
      windN,
      reduce,
      stars,
      scene,
      foods,
      steam,
      juice,
      shake,
      preview,
      previewFood,
      previewSuccess: preview?.result?.type === "success",
      aim: mode === "aiming" ? aim : null,
      plane: {
        x: body.x,
        y: body.y,
        angle: plane.angle,
        width: planeWidth(),
        squash: plane.squash,
      },
      planeImg,
    });
  }

  function showRotate(show) {
  if (!ui.rotate) return;
  ui.rotate.hidden = !show;
}

function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (mode === "loading" || images.size === 0) return;
    showRotate(!landscape());
    if (!landscape()) {
      if (mode === "aiming") {
        mode = "ready";
        aim = null;
        preview = null;
        syncHud();
      }
      return;
    }
    if (!foods.length) {
      beginRound();
      return;
    }
    const scene = sceneNow();
    const key = `${scene.rows}x${scene.cols}`;
    if (key !== placedKey) {
      const resetRound = foods.length > 0;
      deal();
      if (resetRound && mode !== "ready") {
        mode = "ready";
        result = null;
        flight = null;
        preview = null;
        aim = null;
        hideResult();
      }
      restPose();
      syncHud();
      return;
    }
    reflowFoods(foods, scene);
    if ((mode === "success" || mode === "fail") && !ui.bubble.hidden) {
      placeBubble(currentAnchor(), false);
    }
  }

  function loop(now) {
    const dt = Math.min(0.033, (now - loop.last) / 1000 || 0.016);
    loop.last = now;
    if (mode !== "loading") frame(dt);
    requestAnimationFrame(loop);
  }
  loop.last = performance.now();

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  ui.again.addEventListener("click", () => {
    resumeAudio();
    beginRound();
  });
  ui.mute.addEventListener("click", () => {
    setMuted(!isMuted());
    if (!isMuted()) resumeAudio();
    syncHud();
  });

  return {
    async start(loadedImages, loadedPlane) {
      images = loadedImages;
      planeImg = loadedPlane;
      resize();
      ui.overlay.hidden = true;
      if (landscape()) beginRound();
      else {
        mode = "ready";
        showRotate(true);
        syncHud();
      }
      requestAnimationFrame(loop);
    },
    failLoad(message) {
      ui.overlay.hidden = false;
      ui.overlayText.textContent = message;
      ui.retry.hidden = false;
    },
    resize,
  };
}
