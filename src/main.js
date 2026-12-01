import "./style.css";
import planeUrl from "./assets/plane.png";
import { FOODS, foodUrl } from "./foods.js";
import { createGame } from "./game.js";

const canvas = document.querySelector("#game");
const ui = {
  wind: document.querySelector("#wind"),
  hint: document.querySelector("#hint"),
  mute: document.querySelector("#mute"),
  bubble: document.querySelector("#bubble"),
  line: document.querySelector("#line"),
  sub: document.querySelector("#sub"),
  again: document.querySelector("#again"),
  overlay: document.querySelector("#overlay"),
  overlayText: document.querySelector("#overlay-text"),
  retry: document.querySelector("#retry"),
  header: document.querySelector("header"),
  rotate: document.querySelector("#rotate"),
  safe: document.querySelector("#safe"),
};

const game = createGame(canvas, ui);

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(url));
    image.src = url;
  });
}

async function boot() {
  try {
    await document.fonts.load('20px "ZCOOL KuaiLe"');
    const entries = await Promise.all(
      FOODS.map(async (food) => [food.id, await loadImage(foodUrl(food.id))]),
    );
    const plane = await loadImage(planeUrl);
    await game.start(new Map(entries), plane);
  } catch (error) {
    console.error(error);
    game.failLoad("食物没端上来");
  }
}

ui.retry.addEventListener("click", () => window.location.reload());
window.addEventListener("resize", () => game.resize());
window.addEventListener("orientationchange", () => game.resize());
window.visualViewport?.addEventListener("resize", () => game.resize());
screen.orientation?.addEventListener("change", () => game.resize());
document.addEventListener("touchmove", (event) => event.preventDefault(), { passive: false });

boot();
