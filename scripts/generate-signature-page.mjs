import path from "node:path";
import sharp from "sharp";

const assets = path.resolve("assets");
const WIDTH = 2400;
const HEIGHT = 1400;
const PAGE = 1200;
const ICE = "#dce4ee";
const GREEN = "#3f7a1a";
const LINE = "#6e757c";
const INK = "#2a0f0d";
const COLUMNS = 3;
const FIRST_X = 100;
const STEP_X = 340;
const CELL_WIDTH = 320;
const AREAS = [
  { firstY: 230, stepY: 190, rubricHeight: 112, rows: 3 },
  { firstY: 910, stepY: 140, rubricHeight: 84, rows: 3 },
];

const lines = AREAS.flatMap((area) =>
  Array.from({ length: COLUMNS * area.rows }, (_, i) => {
    const x = FIRST_X + (i % COLUMNS) * STEP_X;
    const y = area.firstY + Math.floor(i / COLUMNS) * area.stepY + area.rubricHeight;
    return `<rect x="${x}" y="${y}" width="${CELL_WIDTH}" height="3" rx="1.5" fill="${LINE}"/>`;
  }),
).join("");

const base = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="${ICE}"/>
  <rect y="${HEIGHT - 70}" width="${WIDTH}" height="70" fill="${GREEN}"/>
  <rect x="${PAGE - 3}" width="6" height="${HEIGHT}" fill="#9aa5b3" opacity="0.6"/>
  ${lines}
</svg>`;

const text = (markup, size, extra = {}) =>
  sharp({ text: { text: `<span foreground="${INK}" font_size="${size * 1024}">${markup}</span>`, font: "Fredoka", fontfile: path.join(assets, "fonts/Fredoka.ttf"), rgba: true, ...extra } })
    .png()
    .toBuffer();

const title = await text("Assinaturas da staff", 78);
const subtitle = await text("Quem conferiu este álbum", 34);
const memberTitle = await text("Assinaturas de amigos", 52);
const memberSubtitle = await text("Quem o dono aprovou", 30);
const pageNumber = await sharp({
  text: { text: '<span foreground="#fff3d6" font_size="40960">02</span>', font: "Fredoka", fontfile: path.join(assets, "fonts/Fredoka.ttf"), rgba: true },
})
  .png()
  .toBuffer();

await sharp(Buffer.from(base))
  .composite([
    { input: title, left: FIRST_X, top: 60 },
    { input: subtitle, left: FIRST_X, top: 160 },
    { input: memberTitle, left: FIRST_X, top: 800 },
    { input: memberSubtitle, left: FIRST_X, top: 865 },
    { input: pageNumber, left: 60, top: HEIGHT - 62 },
  ])
  .png({ compressionLevel: 9 })
  .toFile(path.join(assets, "natal-26/paginas/02.png"));

console.log("assets/natal-26/paginas/02.png gerado");
