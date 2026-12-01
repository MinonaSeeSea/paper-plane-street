import { lerp } from "./util.js";

const SIGNS = ["面", "串", "甜", "锅", "煎", "冰"];

let noiseCanvas = null;

function noisePattern() {
  if (noiseCanvas) return noiseCanvas;
  const canvas = document.createElement("canvas");
  canvas.width = 140;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(140, 140);
  for (let i = 0; i < image.data.length; i += 4) {
    const shade = 210 + Math.random() * 45;
    image.data[i] = shade;
    image.data[i + 1] = shade;
    image.data[i + 2] = shade;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  noiseCanvas = canvas;
  return canvas;
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function draw(ctx, view) {
  const { w, h } = view;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  if (view.shake > 0 && !view.reduce) {
    const mag = view.shake * 5;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawSky(ctx, view);
  drawStreetGlow(ctx, view);
  drawStringLights(ctx, view);
  drawWalls(ctx, view);
  drawAwnings(ctx, view);
  drawShelves(ctx, view);
  drawLanterns(ctx, view);
  drawTable(ctx, view);
  drawFoods(ctx, view);
  drawSteam(ctx, view);
  drawTrajectory(ctx, view);
  drawPlaneShadow(ctx, view);
  drawPlane(ctx, view);
  drawJuice(ctx, view);
  drawVignette(ctx, view);
  ctx.restore();
}

function drawSky(ctx, view) {
  const { w, h, time } = view;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#120c24");
  sky.addColorStop(0.26, "#3c215c");
  sky.addColorStop(0.46, "#c85b4a");
  sky.addColorStop(0.6, "#f0a15c");
  sky.addColorStop(0.76, "#6a3428");
  sky.addColorStop(1, "#160e0c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const moon = ctx.createRadialGradient(w * 0.78, h * 0.16, 4, w * 0.78, h * 0.16, w * 0.22);
  moon.addColorStop(0, "rgba(255, 236, 206, 0.9)");
  moon.addColorStop(0.18, "rgba(255, 214, 170, 0.28)");
  moon.addColorStop(1, "rgba(255, 214, 170, 0)");
  ctx.fillStyle = moon;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  for (const star of view.stars) {
    const twinkle = 0.35 + Math.sin(time * 2.2 + star.p) * 0.28;
    ctx.globalAlpha = Math.max(0, twinkle);
    ctx.fillStyle = "#fff6e6";
    ctx.fillRect(star.nx * w, star.ny * h, star.s, star.s);
  }
  ctx.restore();
}

function drawStreetGlow(ctx, view) {
  const { w, h, scene } = view;
  const glow = ctx.createLinearGradient(0, scene.shelves.back - h * 0.08, 0, h);
  glow.addColorStop(0, "rgba(255, 186, 96, 0)");
  glow.addColorStop(0.22, "rgba(180, 64, 36, 0.18)");
  glow.addColorStop(1, "rgba(20, 8, 6, 0.38)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, scene.shelves.back - h * 0.08, w, h);
}

function lightPoint(t, y0, sag, y1) {
  const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag) + t * t * y1;
  return y;
}

function drawStringLights(ctx, view) {
  const { w, h, time } = view;
  const y0 = h * 0.11;
  const sag = h * 0.045;
  const y1 = h * 0.13;
  ctx.strokeStyle = "rgba(48, 28, 18, 0.55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(w * 0.04, y0);
  ctx.quadraticCurveTo(w * 0.5, y0 + sag, w * 0.96, y1);
  ctx.stroke();
  const count = view.w < 700 ? 12 : 18;
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const x = lerp(w * 0.04, w * 0.96, t);
    const y = lightPoint(t, y0, sag, y1);
    const flicker = 0.72 + Math.sin(time * 3.1 + i * 1.7) * 0.28;
    ctx.fillStyle = `rgba(255, 214, 140, ${0.9 * flicker})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 170, 70, ${0.16 * flicker})`;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWalls(ctx, view) {
  const { w, h, scene } = view;
  const launch = scene.launch;
  const wallW = Math.max(48, Math.min(84, w * 0.1));
  const right = scene.pad.x + scene.pad.w;

  const leftWall = ctx.createLinearGradient(0, 0, wallW, 0);
  leftWall.addColorStop(0, "#24162f");
  leftWall.addColorStop(1, "#3c2a4a");
  ctx.fillStyle = leftWall;
  ctx.fillRect(0, 0, wallW, h);

  const winX = wallW * 0.14;
  const winY = Math.max(56, h * 0.09);
  const winW = wallW * 0.72;
  const winH = Math.max(84, launch.y - winY - 22);
  roundRect(ctx, winX - 5, winY - 5, winW + 10, winH + 10, 8);
  ctx.fillStyle = "#1a1022";
  ctx.fill();
  const interior = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  interior.addColorStop(0, "#ffe3b8");
  interior.addColorStop(0.55, "#ffb15a");
  interior.addColorStop(1, "#e36d3a");
  roundRect(ctx, winX, winY, winW, winH, 4);
  ctx.fillStyle = interior;
  ctx.fill();
  ctx.fillStyle = "rgba(90, 36, 28, 0.35)";
  ctx.fillRect(winX, winY, winW * 0.22, winH);
  ctx.fillStyle = "rgba(60, 28, 24, 0.45)";
  ctx.fillRect(winX + winW * 0.48, winY, 3, winH);

  const sillY = launch.y + 14;
  const sillW = Math.max(36, launch.x - wallW + 46);
  const sill = ctx.createLinearGradient(0, sillY, 0, sillY + 16);
  sill.addColorStop(0, "#f0d2aa");
  sill.addColorStop(1, "#8a5a3a");
  roundRect(ctx, wallW - 16, sillY, sillW, 16, 5);
  ctx.fillStyle = sill;
  ctx.fill();

  const rightWall = ctx.createLinearGradient(right, 0, w, 0);
  rightWall.addColorStop(0, "#463052");
  rightWall.addColorStop(1, "#241628");
  ctx.fillStyle = rightWall;
  ctx.fillRect(right, 0, w - right, h);

  ctx.fillStyle = "rgba(255, 214, 170, 0.16)";
  ctx.fillRect(wallW - 2, 0, 3, h * 0.72);
  ctx.fillRect(right, 0, 3, h * 0.7);
}

function drawAwnings(ctx, view) {
  const { w, h, scene } = view;
  const y = (scene.street?.top ?? scene.shelves.back) - Math.min(18, h * 0.04);
  const colors = ["#c4372f", "#e07a32", "#1f6f68", "#d2a24a", "#a8323c"];
  const left = 8;
  const right = w - 8;
  const span = right - left;
  const count = w < 520 ? 4 : 6;
  const width = span / count;
  for (let i = 0; i < count; i += 1) {
    const x = left + i * width;
    const cloth = ctx.createLinearGradient(x, y - 18, x, y + 26);
    cloth.addColorStop(0, colors[i % colors.length]);
    cloth.addColorStop(1, "#4a2018");
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + width, y);
    const scallops = 4;
    const sw = width / scallops;
    const drop = Math.min(12, h * 0.03);
    for (let s = scallops; s >= 1; s -= 1) {
      const sx = x + s * sw;
      ctx.quadraticCurveTo(sx - sw * 0.5, y + drop, sx - sw, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  ctx.font = `${Math.max(11, Math.min(15, h * 0.04))}px "ZCOOL KuaiLe", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const signCount = w < 700 ? 4 : SIGNS.length;
  SIGNS.slice(0, signCount).forEach((char, index) => {
    const t = (index + 0.5) / signCount;
    const x = lerp(w * 0.32, w * 0.68, t);
    const boardY = h * 0.1;
    roundRect(ctx, x - 10, boardY, 20, 22, 3);
    ctx.fillStyle = "rgba(92, 42, 28, 0.88)";
    ctx.fill();
    ctx.fillStyle = "#ffe7c4";
    ctx.fillText(char, x, boardY + 11);
  });
}

function drawShelves(ctx, view) {
  const { w, scene } = view;
  const lines = scene.shelfYs || [scene.shelves.back, scene.shelves.mid, scene.shelves.front];
  lines.forEach((y, index) => {
    const thick = index === lines.length - 1 ? 12 : 9;
    const wood = ctx.createLinearGradient(0, y - 4, 0, y + thick);
    wood.addColorStop(0, "#c4895c");
    wood.addColorStop(0.35, "#7a4630");
    wood.addColorStop(1, "#3a2016");
    ctx.fillStyle = wood;
    ctx.fillRect(0, y, w, thick);
    ctx.fillStyle = "rgba(255, 226, 190, 0.28)";
    ctx.fillRect(0, y, w, 2);
  });
}

function drawLantern(ctx, x, y, size, sway) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.strokeStyle = "rgba(60, 32, 18, 0.7)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.9);
  ctx.lineTo(0, 0);
  ctx.stroke();
  const body = ctx.createLinearGradient(-size * 0.4, 0, size * 0.4, 0);
  body.addColorStop(0, "#9d1d14");
  body.addColorStop(0.45, "#ff6840");
  body.addColorStop(1, "#8e1a12");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.42, size * 0.34, size * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd27a";
  ctx.fillRect(-size * 0.16, size * 0.02, size * 0.32, size * 0.08);
  ctx.strokeStyle = "#ffd27a";
  ctx.beginPath();
  ctx.moveTo(0, size * 0.88);
  ctx.lineTo(0, size * 1.25);
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 170, 80, 0.22)";
  ctx.beginPath();
  ctx.ellipse(0, size * 0.42, size * 0.7, size * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLanterns(ctx, view) {
  const { w, h, time, windN } = view;
  const count = w < 700 ? 4 : 6;
  const size = Math.max(11, Math.min(18, h * 0.04));
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const x = lerp(w * 0.18, w * 0.82, t);
    const y = h * 0.05 + Math.sin(t * Math.PI) * h * 0.012;
    const sway = Math.sin(time * 1.25 + i) * (0.06 + Math.abs(windN) * 0.9);
    drawLantern(ctx, x, y, size, sway);
  }
}

function drawTable(ctx, view) {
  const { scene, previewSuccess } = view;
  const pad = scene.pad;
  const cx = pad.x + pad.w / 2;
  const rx = pad.w / 2;
  const ry = Math.max(10, pad.h * 0.55);

  ctx.fillStyle = "#6a3d28";
  ctx.fillRect(cx - 6, pad.y + 8, 12, 28);

  ctx.beginPath();
  ctx.ellipse(cx, pad.y + 6, rx, ry + 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#8a5436";
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, pad.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  const cell = Math.max(7, rx / 4.5);
  for (let y = -ry - cell; y < ry + cell; y += cell) {
    for (let x = -rx - cell; x < rx + cell; x += cell) {
      const checker = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0;
      ctx.fillStyle = checker ? "#e24b3c" : "#f6ead8";
      ctx.fillRect(cx + x, pad.y + y, cell + 0.5, cell + 0.5);
    }
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(cx, pad.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = previewSuccess ? "rgba(255, 236, 190, 0.95)" : "rgba(255, 220, 180, 0.45)";
  ctx.lineWidth = previewSuccess ? 4 : 2;
  ctx.stroke();

  if (previewSuccess) {
    ctx.fillStyle = "rgba(255, 214, 140, 0.28)";
    ctx.beginPath();
    ctx.ellipse(cx, pad.y, rx + 10, ry + 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = `${Math.max(11, Math.min(15, scene.h * 0.04))}px "ZCOOL KuaiLe", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillStyle = "rgba(255, 244, 228, 0.92)";
  ctx.fillText("送到这儿", cx, pad.y - ry - 8);
}

function drawFoods(ctx, view) {
  const ordered = view.foods.slice().sort((a, b) => a.cy - b.cy);
  for (const food of ordered) drawFood(ctx, food, view);
}

function drawFood(ctx, food, view) {
  const bob = view.reduce ? 0 : Math.sin(view.time * 1.25 + food.phase) * 1.5;
  const squash = food.squash || 0;
  const highlight = view.previewFood === food;
  ctx.save();
  ctx.translate(food.cx, food.cy + bob);
  ctx.scale(1 + squash * 0.06, 1 - squash * 0.09);
  ctx.fillStyle = "rgba(24, 8, 6, 0.3)";
  ctx.beginPath();
  ctx.ellipse(0, food.drawH * 0.46, Math.max(8, food.drawW * 0.28), Math.max(3, food.drawH * 0.035), 0, 0, Math.PI * 2);
  ctx.fill();

  const radius = Math.max(food.drawW, food.drawH) * 0.38;
  const pool = ctx.createRadialGradient(0, food.drawH * 0.1, 6, 0, 0, radius);
  pool.addColorStop(0, "rgba(255, 186, 96, 0.3)");
  pool.addColorStop(1, "rgba(255, 160, 60, 0)");
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.drawImage(food.img, -food.drawW / 2, -food.drawH / 2, food.drawW, food.drawH);
  if (highlight) {
    ctx.strokeStyle = "rgba(255, 248, 230, 0.95)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, food.rx * 0.92, food.ry * 0.92, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSteam(ctx, view) {
  ctx.save();
  for (const puff of view.steam) {
    const alpha = Math.max(0, puff.life / puff.max) * 0.35;
    ctx.fillStyle = `rgba(255, 248, 240, ${alpha})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTrajectory(ctx, view) {
  const pts = view.preview?.pts;
  if (!pts || pts.length < 2) return;
  const success = view.preview.result?.type === "success";
  for (let i = 0; i < pts.length; i += 1) {
    const t = i / (pts.length - 1);
    const point = pts[i];
    ctx.globalAlpha = 0.9 - t * 0.55;
    ctx.fillStyle = success ? "#ffe3a8" : "#fff7ee";
    ctx.beginPath();
    ctx.arc(point.x, point.y, 3.3 - t * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (view.aim) {
    ctx.strokeStyle = "rgba(255, 244, 228, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(view.aim.x, view.aim.y, 16, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPlaneShadow(ctx, view) {
  const { plane, scene, h } = view;
  if (!plane) return;
  const street = scene.shelves.mid;
  const rise = Math.max(0, Math.min(1, (street - plane.y) / (h * 0.45)));
  ctx.fillStyle = `rgba(20, 8, 6, ${0.28 * (1 - rise * 0.75)})`;
  ctx.beginPath();
  ctx.ellipse(plane.x, street + 8, 16 + rise * 14, 5 + rise * 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlane(ctx, view) {
  const { plane, planeImg } = view;
  if (!plane || !planeImg) return;
  const squash = plane.squash || 0;
  const width = plane.width;
  const height = width / (planeImg.naturalWidth / planeImg.naturalHeight);
  ctx.save();
  ctx.translate(plane.x, plane.y);
  ctx.rotate(plane.angle);
  ctx.scale(1 + squash * 0.18, 1 - squash * 0.22);
  ctx.shadowColor = "rgba(36, 14, 8, 0.55)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  ctx.drawImage(planeImg, -width / 2, -height / 2, width, height);
  ctx.restore();
}

function drawJuice(ctx, view) {
  for (const drop of view.juice) {
    const alpha = Math.max(0, drop.life / drop.max);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = drop.color;
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, drop.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.arc(drop.x - drop.r * 0.25, drop.y - drop.r * 0.25, drop.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx, view) {
  const { w, h } = view;
  const vignette = ctx.createRadialGradient(w / 2, h * 0.45, w * 0.2, w / 2, h * 0.5, w * 0.78);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(12, 6, 16, 0.42)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.globalAlpha = 0.045;
  ctx.fillStyle = ctx.createPattern(noisePattern(), "repeat");
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function makeStars(count = 28) {
  const stars = [];
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i += 1) {
    stars.push({
      nx: rand() * 0.92 + 0.04,
      ny: rand() * 0.28 + 0.03,
      s: rand() > 0.8 ? 2.2 : 1.4,
      p: rand() * Math.PI * 2,
    });
  }
  return stars;
}
