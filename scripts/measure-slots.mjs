import sharp from "sharp";

const file = process.argv[2];
const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const px = (x, y) => {
  const i = (y * W + x) * 3;
  return [data[i], data[i + 1], data[i + 2]];
};
const isSlot = ([r, g, b]) =>
  r > 95 && r < 150 && g > 100 && g < 155 && b > 105 && b < 160 && Math.abs(r - b) < 30;
const runs = (len, get, minLen) => {
  const out = [];
  let s = -1;
  for (let i = 0; i < len; i++) {
    const on = get(i);
    if (on && s < 0) s = i;
    if ((!on || i === len - 1) && s >= 0) {
      if (i - s >= minLen) out.push([s, i - 1]);
      s = -1;
    }
  }
  return out;
};
const rowY = 60;
const colX = Math.round(W * 0.57);
console.log("size", W, H);
console.log("x runs", runs(W, (x) => isSlot(px(x, rowY)), 100));
console.log("y runs", runs(H, (y) => isSlot(px(colX, y)), 100));
