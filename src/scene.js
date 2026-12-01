import { clamp, shuffle } from "./util.js";

export function isLandscapeSize(w, h) {
  return w > h;
}

export function layoutScene(w, h, insets = {}) {
  const safe = {
    left: Math.max(10, insets.left || 0),
    right: Math.max(10, insets.right || 0),
    top: Math.max(0, insets.top || 0),
    bottom: Math.max(6, insets.bottom || 0),
  };
  const launch = {
    x: safe.left + clamp(w * 0.11, 64, 120),
    y: safe.top + h * 0.34,
  };
  const padW = clamp(w * 0.13, 72, 128);
  const pad = {
    x: w - safe.right - padW - 4,
    y: safe.top + h * 0.3,
    w: padW,
    h: Math.max(10, h * 0.024),
  };
  const street = {
    left: safe.left + 8,
    right: w - safe.right - 8,
    top: safe.top + h * 0.48,
    bottom: h - safe.bottom - 4,
  };
  const streetW = Math.max(40, street.right - street.left);
  const streetH = Math.max(40, street.bottom - street.top);
  const rows = h >= 560 ? 3 : 2;
  const colTarget = rows === 2 ? 112 : 132;
  const cols = clamp(Math.round(streetW / colTarget), rows === 2 ? 5 : 4, rows === 2 ? 8 : 6);
  const cellW = streetW / cols;
  const cellH = streetH / rows;
  const maxSprite = Math.min(cellW * 0.76, cellH * 0.76, h * 0.2, 108);
  const shelfYs = [];
  for (let row = 0; row < rows; row += 1) {
    shelfYs.push(street.top + (row + 1) * cellH - Math.min(8, cellH * 0.08));
  }
  return {
    w,
    h,
    safe,
    launch,
    pad,
    street,
    rows,
    cols,
    cellW,
    cellH,
    maxSprite,
    base: maxSprite,
    shelfYs,
    shelves: {
      back: shelfYs[0],
      mid: shelfYs[Math.min(1, shelfYs.length - 1)],
      front: shelfYs[shelfYs.length - 1],
    },
  };
}

export function fitSprite(maxW, maxH, aspect) {
  let drawW = maxW;
  let drawH = drawW / aspect;
  if (drawH > maxH) {
    drawH = maxH;
    drawW = drawH * aspect;
  }
  return { drawW, drawH };
}

export function measureFood(food, scene) {
  const cellW = food.slotNw * scene.w;
  const cellH = food.slotNh * scene.h;
  const maxW = Math.min(cellW * 0.76, scene.maxSprite);
  const maxH = Math.min(cellH * 0.76, scene.maxSprite);
  const { drawW, drawH } = fitSprite(Math.max(12, maxW), Math.max(12, maxH), food.aspect);
  food.drawW = drawW;
  food.drawH = drawH;
  food.cx = food.slotNx * scene.w;
  food.cy = food.slotNy * scene.h;
  food.nx = food.cx / scene.w;
  food.ny = food.cy / scene.h;
  food.rx = Math.max(10, drawW * 0.4);
  food.ry = Math.max(10, drawH * 0.4);
}

export function reflowFoods(foods, scene) {
  for (const food of foods) measureFood(food, scene);
}

export function dealFoods(catalog, images, scene) {
  const need = scene.rows * scene.cols;
  const picked = shuffle(catalog).slice(0, Math.min(need, catalog.length));
  while (picked.length < need) picked.push(catalog[picked.length % catalog.length]);
  const foods = [];
  picked.forEach((def, index) => {
    const row = Math.floor(index / scene.cols);
    const col = index % scene.cols;
    const shelf = row === 0 ? "back" : row === scene.rows - 1 ? "front" : "mid";
    const img = images.get(def.id);
    const jitterX = (Math.random() - 0.5) * scene.cellW * 0.06;
    const jitterY = (Math.random() - 0.5) * scene.cellH * 0.06;
    const food = {
      def,
      img,
      shelf,
      aspect: img.naturalWidth / img.naturalHeight,
      phase: Math.random() * Math.PI * 2,
      squash: 0,
      nx: 0,
      ny: 0,
      cx: 0,
      cy: 0,
      drawW: 1,
      drawH: 1,
      rx: 1,
      ry: 1,
      slotNx: (scene.street.left + (col + 0.5) * scene.cellW + jitterX) / scene.w,
      slotNy: (scene.street.top + (row + 0.5) * scene.cellH + jitterY) / scene.h,
      slotNw: scene.cellW / scene.w,
      slotNh: scene.cellH / scene.h,
    };
    measureFood(food, scene);
    foods.push(food);
  });
  return foods;
}

export function rollWindN() {
  const bell = (Math.random() + Math.random() + Math.random()) / 3;
  return (bell - 0.4) * 0.3;
}

export function windCopy(windN) {
  if (Math.abs(windN) < 0.035) return "今晚几乎没风";
  if (windN > 0.12) return "顺风，会托着纸飞机";
  if (windN > 0) return "顺风，轻轻托一把";
  if (windN < -0.12) return "逆风，要划得再用力一点";
  return "有一点逆风";
}

export function failLine(name) {
  return `哈哈，我看你是想吃${name}了吧？`;
}
