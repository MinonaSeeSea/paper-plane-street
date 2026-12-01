const modules = import.meta.glob("./assets/foods/*.png", {
  eager: true,
  import: "default",
});

function urlFor(id) {
  const found = Object.entries(modules).find(([path]) => path.endsWith(`/${id}.png`));
  if (!found) throw new Error(`缺少食物图片：${id}`);
  return found[1];
}

export const FOODS = [
  { id: "xiaolongbao", name: "小笼包", shelf: "mid", steam: true, bulk: 1.05, juice: ["#f4d2a4", "#e8b56a", "#fff3df", "#c9843a"] },
  { id: "duck", name: "烤鸭", shelf: "mid", bulk: 1.16, juice: ["#c4532a", "#e7a15c", "#f6d2a4", "#7a2e16"] },
  { id: "lamb", name: "羊肉串", shelf: "back", bulk: 1.05, juice: ["#d4783a", "#f0c48a", "#8a3e24", "#5a2414"] },
  { id: "tanghulu", name: "糖葫芦", shelf: "back", bulk: 0.95, juice: ["#e23d3d", "#ffd0d0", "#fff6f2", "#a41e24"] },
  { id: "noodles", name: "拉面", shelf: "mid", steam: true, bulk: 1.06, juice: ["#f0d2a0", "#e09a3c", "#fff6e4", "#c45a28"] },
  { id: "pastry", name: "蛋黄酥", shelf: "front", bulk: 1, juice: ["#f0c56a", "#c9843a", "#fff1d4", "#a85a22"] },
  { id: "mango", name: "芒果冰", shelf: "front", bulk: 1.06, juice: ["#ffb12e", "#ffe08a", "#fff", "#f28a1a"] },
  { id: "hotpot", name: "火锅", shelf: "mid", steam: true, bulk: 1.14, juice: ["#d42020", "#ff8a3a", "#ffd2a4", "#7a1010"] },
  { id: "sushi", name: "寿司", shelf: "mid", bulk: 1.1, juice: ["#f08a78", "#fff", "#f2d2a8", "#e4573a"] },
  { id: "tiramisu", name: "提拉米苏", shelf: "front", bulk: 1.02, juice: ["#c9a07a", "#f4efe8", "#6b4226", "#efe2d2"] },
  { id: "cake", name: "草莓蛋糕", shelf: "front", bulk: 1.02, juice: ["#ff6d8c", "#fff", "#ffd4e0", "#e44568"] },
  { id: "icecream", name: "冰淇淋", shelf: "front", bulk: 0.92, juice: ["#fff4ee", "#ffb6c8", "#c9a078", "#f0d2b4"] },
  { id: "jianbing", name: "煎饼果子", shelf: "mid", bulk: 1.08, juice: ["#e8a04a", "#6aaa48", "#f6e2b4", "#c46a28"] },
  { id: "takoyaki", name: "章鱼小丸子", shelf: "mid", steam: true, bulk: 1.02, juice: ["#c46a32", "#f3e2c8", "#e85a48", "#fff"] },
  { id: "milktea", name: "奶茶", shelf: "front", bulk: 0.86, juice: ["#e8c49a", "#6a4228", "#fff", "#d2a06a"] },
  { id: "sweetpotato", name: "烤红薯", shelf: "front", steam: true, bulk: 1.04, juice: ["#e87820", "#f2c07a", "#5a3020", "#ffd2a0"] },
  { id: "shengjian", name: "生煎包", shelf: "mid", steam: true, bulk: 1.08, juice: ["#e8c48a", "#c47a32", "#fff4dc", "#a85a20"] },
  { id: "tofu", name: "臭豆腐", shelf: "back", bulk: 0.92, juice: ["#e8d48a", "#d44830", "#6aaa48", "#f4e2c0"] },
  { id: "chicken", name: "炸鸡", shelf: "front", bulk: 1.1, juice: ["#e8a050", "#f6d8a8", "#a85a28", "#fff2d8"] },
  { id: "dumplings", name: "饺子", shelf: "mid", steam: true, bulk: 1.04, juice: ["#f3e2c4", "#d45030", "#fff", "#e8c48a"] },
];

export function foodUrl(id) {
  return urlFor(id);
}
