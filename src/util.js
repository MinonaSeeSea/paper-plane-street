export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function shuffle(list) {
  const copy = list.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
